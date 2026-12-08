import { isSiteUrl, isReplayUrl } from "./config.js";
import { collectReplayData } from "./fast-data.js";
import { normalizeReplay } from "./replay-model.js";

const KEY = "appleWrappedPendingImport";
const MAX_AGE = 30 * 60 * 1000;
const validId = (value) =>
  typeof value === "string" && /^[a-f0-9]{32}$/.test(value);
const topFrame = (sender) =>
  sender.frameId === undefined || sender.frameId === 0;
export function createImportService(api) {
  // Serialize state changes, but leave network collection outside the queue so
  // cancellation can immediately invalidate an in-flight result.
  let queue = Promise.resolve();
  const exclusive = (fn) => {
    const task = queue.then(fn);
    queue = task.catch(() => {});
    return task;
  };
  const save = (value) => api.storage.session.set({ [KEY]: value });
  const clear = () => api.storage.session.remove(KEY);
  const closeReplay = async (session) => {
    if (!session?.replayTabId) return;
    try {
      const tab = await api.tabs.get(session.replayTabId);
      if (isReplayUrl(tab?.pendingUrl || tab?.url))
        await api.tabs.remove(session.replayTabId);
    } catch {
      /* The user may already have closed the tab. */
    }
  };
  const load = async () => {
    const session = (await api.storage.session.get(KEY))[KEY];
    if (session && Date.now() - session.createdAt > MAX_AGE) {
      await clear();
      await closeReplay(session);
      return;
    }
    return session;
  };
  const notify = async (session) => {
    try {
      const tab = await api.tabs.get(session.sourceTabId);
      if (
        !isSiteUrl(tab?.url) ||
        new URL(tab.url).origin !== session.sourceOrigin
      )
        return;
      const options = session.sourceDocumentId
        ? { documentId: session.sourceDocumentId }
        : { frameId: 0 };
      await api.tabs.sendMessage(
        session.sourceTabId,
        {
          type: "APPLE_WRAPPED_IMPORT_UPDATE",
          requestId: session.requestId,
          status: session.status,
          data: session.data,
          error: session.error,
        },
        options,
      );
    } catch {
      /* A reloaded page can recover through RESUME. */
    }
  };
  const isOwner = (session, sender) =>
    topFrame(sender) &&
    session?.sourceTabId === sender.tab?.id &&
    isSiteUrl(sender.url) &&
    new URL(sender.url).origin === session.sourceOrigin;
  const collect = async (session) => {
    try {
      const cookie = await api.cookies.get({
        url: "https://music.apple.com/",
        name: "media-user-token",
      });
      const [injection] = await api.scripting.executeScript({
        target: { tabId: session.replayTabId },
        world: "MAIN",
        func: collectReplayData,
        args: [
          cookie?.value || null,
          { year: session.year, includeMemory: false },
        ],
      });
      if (!injection?.result || injection.error)
        throw new Error("Replay unavailable");
      const data = normalizeReplay(injection.result);
      return await exclusive(async () => {
        const current = await load();
        if (
          !current ||
          current.requestId !== session.requestId ||
          current.status !== "collecting"
        )
          return { ok: true, status: "cancelled" };
        current.data = data;
        current.status = "ready";
        await save(current);
        const tab = await api.tabs.get(current.sourceTabId);
        if (
          isSiteUrl(tab?.url) &&
          new URL(tab.url).origin === current.sourceOrigin
        ) {
          await api.tabs.update(current.sourceTabId, { active: true });
          try {
            if (api.windows && tab.windowId)
              await api.windows.update(tab.windowId, { focused: true });
          } catch {}
        }
        await notify(current);
        return { ok: true, status: "ready" };
      });
    } catch {
      return exclusive(async () => {
        const current = await load();
        if (
          !current ||
          current.requestId !== session.requestId ||
          current.status !== "collecting"
        )
          return { ok: true, status: "cancelled" };
        current.status = "error";
        current.error =
          "Could not import Replay. Check that you have an active Apple Music subscription and a released Replay year, then reconnect.";
        await save(current);
        await notify(current);
        return { ok: false, error: current.error };
      });
    }
  };
  return {
    handleTabClosed(tabId) {
      return exclusive(async () => {
        const session = await load();
        if (!session) return;
        if (session.sourceTabId === tabId) {
          await clear();
          await closeReplay(session);
        } else if (
          session.replayTabId === tabId &&
          session.status !== "ready"
        ) {
          session.status = "error";
          session.error =
            "The Apple Music tab was closed before import finished. Reconnect to try again.";
          await save(session);
          await notify(session);
        }
      });
    },
    handleTabNavigated(tabId, url) {
      return exclusive(async () => {
        const session = await load();
        if (
          session?.sourceTabId === tabId &&
          (!isSiteUrl(url) || new URL(url).origin !== session.sourceOrigin)
        ) {
          await clear();
          await closeReplay(session);
        }
      });
    },
    async handle(message, sender) {
      const result = await exclusive(async () => {
        const type = message?.type;
        const session = await load();
        if (type === "APPLE_WRAPPED_GET_STATUS") {
          if (
            sender.url !== api.runtime?.getURL("companion.html") ||
            !topFrame(sender)
          )
            throw new Error("Unapproved popup");
          return {
            ok: true,
            status: session?.status || "idle",
            year: session?.year,
          };
        }
        if (type === "APPLE_WRAPPED_START_IMPORT") {
          if (
            !topFrame(sender) ||
            !isSiteUrl(sender.url) ||
            !sender.tab?.id ||
            !validId(message.requestId) ||
            !Number.isInteger(message.year) ||
            message.year < 2000 ||
            message.year > 2100
          )
            throw new Error(
              "Import request is not from an approved Apple Wrapped page.",
            );
          if (session && session.sourceTabId !== sender.tab.id)
            throw new Error(
              "Another Apple Wrapped import is open. Finish it or close it before starting another.",
            );
          if (session?.requestId === message.requestId)
            return { ok: true, status: session.status };
          await clear();
          await closeReplay(session);
          const next = {
            requestId: message.requestId,
            sourceTabId: sender.tab.id,
            sourceDocumentId: sender.documentId,
            sourceOrigin: new URL(sender.url).origin,
            year: message.year,
            createdAt: Date.now(),
            status: "waiting-for-apple",
          };
          await save(next);
          try {
            const tab = await api.tabs.create({
              url: "https://music.apple.com/us/replay?l=en-US",
              active: true,
            });
            next.replayTabId = tab.id;
            await save(next);
          } catch {
            await clear();
            throw new Error("Could not open Apple Music");
          }
          return { ok: true, status: next.status };
        }
        if (type === "APPLE_WRAPPED_REPLAY_READY") {
          if (
            !topFrame(sender) ||
            !session ||
            sender.tab?.id !== session.replayTabId ||
            !isReplayUrl(sender.url)
          )
            return { ok: true, status: "idle" };
          if (session.status !== "waiting-for-apple")
            return { ok: true, status: session.status };
          session.status = "collecting";
          await save(session);
          await notify(session);
          return { collect: session };
        }
        if (
          !validId(message?.requestId) ||
          session?.requestId !== message.requestId ||
          !isOwner(session, sender)
        )
          throw new Error("This import does not belong to the current page.");
        if (type === "APPLE_WRAPPED_RESUME_IMPORT") {
          session.sourceDocumentId = sender.documentId;
          await save(session);
          await notify(session);
          return { ok: true, status: session.status };
        }
        if (
          session.sourceDocumentId &&
          session.sourceDocumentId !== sender.documentId
        )
          throw new Error("This import does not belong to the current page.");
        if (
          type === "APPLE_WRAPPED_ACK_IMPORT" ||
          type === "APPLE_WRAPPED_CANCEL_IMPORT"
        ) {
          if (type === "APPLE_WRAPPED_ACK_IMPORT" && session.status !== "ready")
            throw new Error("Import is not ready.");
          await clear();
          await closeReplay(session);
          return {
            ok: true,
            status: type === "APPLE_WRAPPED_ACK_IMPORT" ? "done" : "cancelled",
          };
        }
        return { ok: false, error: "Unknown import action" };
      });
      return result.collect ? collect(result.collect) : result;
    },
  };
}
