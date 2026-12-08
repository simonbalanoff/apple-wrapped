(() => {
  const channel = "apple-wrapped-replay-v1";
  const patterns = chrome.runtime
    .getManifest()
    .content_scripts.filter((script) => script.js.includes("site-bridge.js"))
    .flatMap((script) => script.matches);
  const approved = patterns.some((pattern) => {
    const url = new URL(pattern.slice(0, -1));
    return (
      url.origin === location.origin &&
      location.pathname.startsWith(url.pathname)
    );
  });
  if (!approved || window.top !== window) return;
  try {
    globalThis.__appleWrappedBridgeDispose?.();
  } catch {
    /* An older extension context may already be gone. */
  }
  const send = (detail) =>
    window.postMessage(
      { channel, source: "extension", ...detail },
      location.origin,
    );
  const onPageMessage = async (event) => {
    const message = event.data;
    if (
      event.source !== window ||
      event.origin !== location.origin ||
      message?.channel !== channel ||
      message.source !== "website"
    )
      return;
    if (message.type === "HELLO") {
      try {
        send({ type: "READY", version: chrome.runtime.getManifest().version });
      } catch {
        send({ type: "UNAVAILABLE" });
      }
      return;
    }
    const actions = {
      START_IMPORT: "APPLE_WRAPPED_START_IMPORT",
      RESUME_IMPORT: "APPLE_WRAPPED_RESUME_IMPORT",
      ACK_IMPORT: "APPLE_WRAPPED_ACK_IMPORT",
      CANCEL_IMPORT: "APPLE_WRAPPED_CANCEL_IMPORT",
    };
    if (
      !actions[message.type] ||
      !/^[a-f0-9]{32}$/.test(message.requestId || "")
    )
      return;
    try {
      const result = await chrome.runtime.sendMessage({
        type: actions[message.type],
        requestId: message.requestId,
        year: message.year,
      });
      send({
        type: "ACTION_RESULT",
        action: message.type,
        requestId: message.requestId,
        ...result,
      });
    } catch {
      send({
        type: "ACTION_RESULT",
        requestId: message.requestId,
        ok: false,
        error: "Companion was reloaded. Refresh Apple Wrapped and reconnect.",
      });
    }
  };
  window.addEventListener("message", onPageMessage);
  const onExtensionMessage = (message, sender, respond) => {
    if (
      sender.id !== chrome.runtime.id ||
      message?.type !== "APPLE_WRAPPED_IMPORT_UPDATE"
    )
      return;
    send({
      type: "IMPORT_UPDATE",
      requestId: message.requestId,
      status: message.status,
      data: message.data,
      error: message.error,
    });
    respond({ ok: true });
  };
  chrome.runtime.onMessage.addListener(onExtensionMessage);
  globalThis.__appleWrappedBridgeDispose = () => {
    window.removeEventListener("message", onPageMessage);
    try {
      chrome.runtime.onMessage.removeListener(onExtensionMessage);
    } catch {}
  };
  send({ type: "READY", version: chrome.runtime.getManifest().version });
})();
