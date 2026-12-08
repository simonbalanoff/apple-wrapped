import { createImportService } from "./import-service.js";
import { SITE_URL } from "./config.js";
const service = createImportService(chrome);
chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (
    sender.id !== chrome.runtime.id ||
    typeof message?.type !== "string" ||
    !message.type.startsWith("APPLE_WRAPPED_")
  )
    return;
  service
    .handle(message, sender)
    .then(respond)
    .catch(() =>
      respond({
        ok: false,
        error:
          "Could not continue this import. Return to Apple Wrapped and reconnect.",
      }),
    );
  return true;
});
chrome.runtime.onInstalled.addListener(async () => {
  const tabs = await chrome.tabs.query({
    url: [`${SITE_URL.replace(/\/?$/, "/")}*`],
  });
  await Promise.allSettled(
    tabs.map((tab) =>
      chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ["site-bridge.js"],
      }),
    ),
  );
});
chrome.tabs.onRemoved.addListener((tabId) => {
  service.handleTabClosed(tabId).catch(() => {});
});
chrome.tabs.onUpdated.addListener((tabId, change, tab) => {
  // Outside our host grants Chrome may hide the URL; that is also a reason to
  // discard an import owned by this tab, without requesting the tabs permission.
  if (change.url || change.status === "complete") {
    service
      .handleTabNavigated(tabId, change.url || tab.url || "")
      .catch(() => {});
  }
});
