import { SITE_URL, SITE_ORIGINS } from './config.js';
document.getElementById('open').onclick = async () => {
  try {
    const tabs = await chrome.tabs.query({ url: SITE_ORIGINS.map(origin => `${origin}/*`) });
    if (tabs[0]) { await chrome.tabs.update(tabs[0].id, { active: true }); if (tabs[0].windowId) await chrome.windows.update(tabs[0].windowId, { focused: true }); }
    else await chrome.tabs.create({ url: SITE_URL });
    window.close();
  }
  catch { document.getElementById('status').textContent = 'Could not open Apple Wrapped. Try again.'; }
};
