import { SITE_URL } from "./config.js";
const button = document.getElementById("open");
const buttonLabel = document.getElementById("open-label");
const status = document.getElementById("status");
const states = {
  idle: [
    "Ready when you are",
    "Start with your Replay.",
    "Open Apple Wrapped to connect your Apple Music and bring your listening stats over.",
    "Open Apple Wrapped",
  ],
  "waiting-for-apple": [
    "Waiting for Apple Music",
    "Finish signing in.",
    "Sign in on the Apple Music tab. Your Replay will appear on Apple Wrapped when it’s ready.",
    "Return to Apple Wrapped",
  ],
  collecting: [
    "Import in progress",
    "Bringing your year over.",
    "Keep the Apple Music tab open. Your listening stats are being added to Apple Wrapped.",
    "Return to Apple Wrapped",
  ],
  ready: [
    "Import complete",
    "Your Replay is ready.",
    "Your listening stats are in. Head back to Apple Wrapped to see your year.",
    "See my Wrapped",
  ],
  error: [
    "Import interrupted",
    "Let’s try that again.",
    "Check that your Replay is available, then reconnect your Apple Music on Apple Wrapped.",
    "Reconnect on Apple Wrapped",
  ],
};
let currentState = "idle";
let lastRender = "";
function renderState(result) {
  const key = Object.hasOwn(states, result?.status) ? result.status : "idle";
  const signature = `${key}:${result?.year ?? ""}`;
  if (signature === lastRender) return;
  lastRender = signature;
  const [label, heading, description, action] = states[key];
  currentState = key;
  document.body.dataset.state = key;
  document.getElementById("state-label").textContent = label;
  document.getElementById("connection-heading").textContent = heading;
  document.getElementById("connection-description").textContent = description;
  document.getElementById("year").textContent = Number.isInteger(result?.year)
    ? result.year
    : "";
  if (!button.disabled) buttonLabel.textContent = action;
}
button.onclick = async () => {
  if (button.disabled) return;
  button.disabled = true;
  button.setAttribute("aria-busy", "true");
  buttonLabel.textContent = "Opening…";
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
    button.removeAttribute("aria-busy");
    buttonLabel.textContent = states[currentState][3];
    status.hidden = false;
    status.textContent = "Could not open Apple Wrapped. Please try again.";
  }
};
// The popup receives only import status and year, never listening data.
async function refreshStatus() {
  if (!chrome.runtime?.sendMessage) return;
  try {
    const result = await chrome.runtime.sendMessage({
      type: "APPLE_WRAPPED_GET_STATUS",
    });
    if (result?.ok) renderState(result);
  } catch {
    /* The website can reconnect after an extension update. */
  }
}
refreshStatus();
window.setInterval?.(refreshStatus, 2000);
