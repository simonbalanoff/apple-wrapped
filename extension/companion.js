import { SITE_URL, SITE_ORIGINS } from "./config.js";
const button = document.getElementById("open");
const status = document.getElementById("status");
button.onclick = async () => {
  if (button.disabled) return;
  button.disabled = true;
  button.textContent = "Opening…";
  status.hidden = true;
  status.textContent = "";
  try {
    const tabs = await chrome.tabs.query({
      url: SITE_ORIGINS.map((origin) => `${origin}/*`),
    });
    if (tabs[0]) {
      await chrome.tabs.update(tabs[0].id, { active: true });
      if (tabs[0].windowId)
        await chrome.windows.update(tabs[0].windowId, { focused: true });
    } else await chrome.tabs.create({ url: SITE_URL });
    window.close();
  } catch {
    button.disabled = false;
    button.textContent = "Open Apple Wrapped";
    status.hidden = false;
    status.textContent = "Could not open Apple Wrapped. Please try again.";
  }
};
