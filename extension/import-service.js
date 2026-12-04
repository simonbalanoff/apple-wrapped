import { SITE_URL, isSiteUrl, isReplayUrl } from './config.js';
import { collectReplayData } from './fast-data.js';
import { normalizeReplay } from './replay-model.js';

const KEY = 'appleWrappedPendingImport';
const validId = value => typeof value === 'string' && /^[a-f0-9]{32}$/.test(value);
export function createImportService(api) {
  const load = async () => (await api.storage.session.get(KEY))[KEY];
  const save = async value => api.storage.session.set({ [KEY]: value });
  const clear = async () => api.storage.session.remove(KEY);
  const notify = async session => {
    try {
      const tab = await api.tabs.get(session.sourceTabId);
      if (new URL(tab.url).origin !== session.sourceOrigin) return;
      await api.tabs.sendMessage(session.sourceTabId, { type: 'APPLE_WRAPPED_IMPORT_UPDATE', requestId: session.requestId, status: session.status, data: session.data, error: session.error });
    } catch { /* Data remains available through RESUME until acknowledged. */ }
  };
  const isOwner = (session, sender) => session?.sourceTabId === sender.tab?.id && isSiteUrl(sender.url) && new URL(sender.url).origin === session.sourceOrigin;
  return {
    async handleTabClosed(tabId) {
      const session = await load();
      if (!session) return;
      if (session.sourceTabId === tabId) {
        await clear();
        if (session.replayTabId) { try { await api.tabs.remove(session.replayTabId); } catch {} }
      } else if (session.replayTabId === tabId && session.status !== 'ready') {
        session.status = 'error';
        session.error = 'The Apple Music tab was closed before import finished. Reconnect to try again.';
        await save(session); await notify(session);
      }
    },
    async handle(message, sender) {
      const type = message?.type;
      if (type === 'APPLE_WRAPPED_OPEN_SITE') { await api.tabs.create({ url: SITE_URL }); return { ok: true }; }
      if (type === 'APPLE_WRAPPED_START_IMPORT') {
        if (!isSiteUrl(sender.url) || !sender.tab?.id || !validId(message.requestId) || !Number.isInteger(message.year) || message.year < 2000 || message.year > 2100) throw new Error('Import request is not from an approved Apple Wrapped page.');
        const previous = await load();
        if (previous && previous.sourceTabId !== sender.tab.id && Date.now() - previous.createdAt < 600000) throw new Error('Another Apple Wrapped import is open. Finish it or close it before starting another.');
        if (previous?.requestId === message.requestId) return { ok: true, status: previous.status };
        if (previous?.replayTabId) { try { await api.tabs.remove(previous.replayTabId); } catch {} }
        const session = { requestId: message.requestId, sourceTabId: sender.tab.id, sourceOrigin: new URL(sender.url).origin, year: message.year, createdAt: Date.now(), status: 'waiting-for-apple' };
        await save(session);
        const tab = await api.tabs.create({ url: 'https://music.apple.com/us/replay?l=en-US', active: true });
        session.replayTabId = tab.id;
        await save(session);
        return { ok: true, status: session.status };
      }
      const session = await load();
      if (type === 'APPLE_WRAPPED_REPLAY_READY') {
        if (!session || sender.tab?.id !== session.replayTabId || !isReplayUrl(sender.url)) return { ok: true, status: 'idle' };
        if (session.status !== 'waiting-for-apple') return { ok: true, status: session.status };
        session.status = 'collecting'; await save(session); await notify(session);
        try {
          const cookie = await api.cookies.get({ url: 'https://music.apple.com/', name: 'media-user-token' });
          const [injection] = await api.scripting.executeScript({ target: { tabId: session.replayTabId }, world: 'MAIN', func: collectReplayData, args: [cookie?.value || null, { year: session.year, includeMemory: false }] });
          if (!injection?.result || injection.error) throw new Error('Apple did not return Replay data. Sign in and try connecting again.');
          const data = normalizeReplay(injection.result);
          const current = await load();
          if (!current || current.requestId !== session.requestId) return { ok: true, status: 'cancelled' };
          session.data = data; session.status = 'ready'; await save(session);
          await api.tabs.update(session.sourceTabId, { active: true });
          try { const tab = await api.tabs.get(session.sourceTabId); if (api.windows && tab.windowId) await api.windows.update(tab.windowId, { focused: true }); } catch {}
          await notify(session);
          return { ok: true, status: 'ready' };
        } catch {
          session.status = 'error'; session.error = 'Could not import Replay. Check that you have an active Apple Music subscription and a released Replay year, then reconnect.';
          const current = await load();
          if (current?.requestId === session.requestId) { await save(session); await notify(session); }
          return { ok: false, error: session.error };
        }
      }
      if (!validId(message?.requestId) || session?.requestId !== message.requestId || !isOwner(session, sender)) throw new Error('This import does not belong to the current page.');
      if (type === 'APPLE_WRAPPED_RESUME_IMPORT') { await notify(session); return { ok: true, status: session.status }; }
      if (type === 'APPLE_WRAPPED_ACK_IMPORT' || type === 'APPLE_WRAPPED_CANCEL_IMPORT') {
        if (type === 'APPLE_WRAPPED_ACK_IMPORT' && session.status !== 'ready') throw new Error('Import is not ready.');
        await clear();
        if (session.replayTabId) { try { await api.tabs.remove(session.replayTabId); } catch {} }
        return { ok: true, status: type === 'APPLE_WRAPPED_ACK_IMPORT' ? 'done' : 'cancelled' };
      }
      return { ok: false, error: 'Unknown import action' };
    },
  };
}
