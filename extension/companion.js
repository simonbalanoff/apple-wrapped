import { SITE_URL } from "./config.js";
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
      url: [`${SITE_URL.replace(/\/?$/, "/")}*`],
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

// Status is available only to this packaged popup; no listening data is exposed.
if (chrome.runtime?.sendMessage) {
  chrome.runtime
    .sendMessage({ type: "APPLE_WRAPPED_GET_STATUS" })
    .then((result) => {
      const label = document.getElementById("import-state");
      const descriptions = {
        "waiting-for-apple":
          "Your import is waiting for sign-in on Apple Music.",
        collecting: "Importing your Replay. Keep the Apple Music tab open.",
        ready: "Your Replay is ready. Return to Apple Wrapped to continue.",
        error: "Your import needs another try. Reconnect on Apple Wrapped.",
      };
      if (result?.ok && descriptions[result.status]) {
        label.textContent = descriptions[result.status];
        label.hidden = false;
      }
    })
    .catch(() => {});
}
