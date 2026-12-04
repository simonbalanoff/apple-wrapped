import { createImportService } from './import-service.js';
import { SITE_ORIGINS } from './config.js';
const service = createImportService(chrome);
chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (!message?.type?.startsWith('APPLE_WRAPPED_')) return;
  service.handle(message, sender).then(respond).catch(error => respond({ ok: false, error: error.message }));
  return true;
});
chrome.runtime.onInstalled.addListener(async () => {
  const tabs = await chrome.tabs.query({ url: SITE_ORIGINS.map(origin => `${origin}/*`) });
  await Promise.allSettled(tabs.map(tab => chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['site-bridge.js'] })));
});
chrome.tabs.onRemoved.addListener(tabId => { service.handleTabClosed(tabId).catch(() => {}); });
