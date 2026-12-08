import { useEffect, useState } from "react";
import { CHROME_WEB_STORE_URL } from "../project.js";
import { FilePicker } from "../insights/components.jsx";
import { installEnvironment } from "./install-environment.js";
import "./ExtensionInstall.css";
const PROGRESS = "apple-wrapped.install-step.v1";
function savedStep() {
  try {
    const value = Number(sessionStorage.getItem(PROGRESS));
    return Number.isInteger(value) && value >= 0 && value <= 3 ? value : 0;
  } catch {
    return 0;
  }
}
function BrowserExample({ step, page }) {
  return (
    <div
      className="install-example"
      role="img"
      aria-label={
        step === 1
          ? "Unzip the download to get a folder containing manifest.json."
          : "Example extensions page: Developer mode is at the upper right; Load unpacked is below the heading."
      }
    >
      <div aria-hidden="true">
        <div className="install-example-bar">
          <span />
          {page}
        </div>
        {step === 1 ? (
          <div className="install-folder">
            <svg viewBox="0 0 48 40" width="50" height="42" fill="none">
              <path
                d="M3 10a4 4 0 0 1 4-4h12l5 5h17a4 4 0 0 1 4 4v17a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"
                fill="#bba0d1"
                fillOpacity=".25"
                stroke="#d6bee9"
              />
            </svg>
            <div>
              <strong>Extracted extension folder</strong>
              <span>manifest.json + extension files</span>
            </div>
          </div>
        ) : (
          <>
            <div className="install-browser-heading">
              <strong>Extensions</strong>
              <span className={step === 2 ? "install-example-highlight" : ""}>
                Developer mode <i />
              </span>
            </div>
            <div className="install-browser-toolbar">
              <span className={step === 3 ? "install-example-highlight" : ""}>
                Load unpacked
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
export default function ExtensionInstall({
  replay,
  storeUrl = CHROME_WEB_STORE_URL,
}) {
  const environment = installEnvironment(
    typeof navigator === "undefined" ? {} : navigator,
  );
  const [step, setStep] = useState(savedStep);
  const [manual, setManual] = useState(false);
  const [storeOpened, setStoreOpened] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  useEffect(() => {
    try {
      sessionStorage.setItem(PROGRESS, String(step));
    } catch {}
  }, [step]);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 3000);
    return () => clearTimeout(timer);
  }, [copied]);
  const copy = async (value) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setCopyError(false);
    } catch {
      setCopyError(true);
    }
  };
  if (!environment.supported)
    return (
      <div className="extension-install">
        <p className="install-step-label">Your recap works here</p>
        <h2 id="setup-heading">
          {environment.mobile
            ? "Import on your computer."
            : "Import in Chrome or Edge."}
        </h2>
        <p>
          Use desktop Chrome or Edge for the extension. Once you’ve imported
          your Replay, save a recap file from Settings and open it here.
        </p>
        <div className="install-device-note">
          <strong>Already have your recap file?</strong>
          <p>Restore it to watch your own Wrapped on this device.</p>
          <FilePicker
            label="Open my recap file"
            onRead={(value) => replay.restore(value)}
          />
        </div>
        <button
          className="text-button install-copy-site"
          onClick={() => copy(window.location.href)}
        >
          <span aria-live="polite">
            {copied ? "Link copied ✓" : "Copy this site’s link"}
          </span>
        </button>
        {copyError && (
          <p className="install-inline-note" role="status">
            Copy the address from your browser’s address bar.
          </p>
        )}
      </div>
    );
  if (storeUrl && !manual)
    return (
      <div className="extension-install">
        <p className="install-step-label">Chrome Web Store</p>
        <h2 id="setup-heading">
          {storeOpened ? "Ready to connect?" : "Add the extension"}
        </h2>
        <p>
          {storeOpened
            ? "After adding Apple Wrapped, return to this page and reload to connect your Replay."
            : "Add Apple Wrapped from the Chrome Web Store, then return here to import your Replay."}
        </p>
        <div className="install-store-preview" aria-hidden="true">
          <span className="install-store-mark">AW</span>
          <div>
            <strong>Apple Wrapped</strong>
            <span>Apple Music companion</span>
          </div>
        </div>
        {storeOpened ? (
          <button
            className="button primary"
            onClick={() => window.location.reload()}
          >
            Reload and connect
          </button>
        ) : (
          <a
            className="button primary"
            href={storeUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setStoreOpened(true)}
          >
            {environment.browser === "Chrome"
              ? "Add to Chrome"
              : "Open Chrome Web Store"}
          </a>
        )}
        <button
          className="text-button install-secondary"
          onClick={() => setManual(true)}
        >
          Install manually instead
        </button>
      </div>
    );
  const headings = [
    "Install the extension",
    "Unzip the download",
    "Open your extensions",
    "Load the extension folder",
  ];
  const descriptions = [
    "Bring your Apple Music Replay stats into your Wrapped.",
    "Find apple-wrapped-companion.zip in Downloads and extract it. Keep the folder that appears.",
    `Paste ${environment.page} into a new tab, then turn on Developer mode in the upper-right corner.`,
    "Choose Load unpacked, then select the extracted folder containing manifest.json. Return here when it’s loaded.",
  ];
  return (
    <div className="extension-install" data-install-step={step}>
      <div className="install-step-header">
        <span className="install-step-label">
          {environment.browser} · {step + 1} of 4
        </span>
        {step > 0 && (
          <button
            className="text-button"
            onClick={() => setStep((value) => value - 1)}
          >
            Back
          </button>
        )}
      </div>
      <h2 id="setup-heading">{headings[step]}</h2>
      <p>{descriptions[step]}</p>
      <BrowserExample step={step} page={environment.page} />
      {step === 2 && (
        <button
          className="install-address"
          onClick={() => copy(environment.page)}
          aria-label={`Copy ${environment.page}`}
        >
          <code>{environment.page}</code>
          <span aria-live="polite">{copied ? "Copied ✓" : "Copy address"}</span>
        </button>
      )}
      {copyError && (
        <p className="install-inline-note" role="status">
          Select the address above and copy it into a new tab.
        </p>
      )}
      {step === 0 ? (
        <a
          className="button primary"
          href="/apple-wrapped-companion.zip"
          download
          onClick={() => setStep(1)}
        >
          Download extension
        </a>
      ) : (
        <button
          className="button primary"
          onClick={() =>
            step === 3
              ? window.location.reload()
              : setStep((value) => value + 1)
          }
        >
          {step === 1
            ? "I’ve unzipped it"
            : step === 2
              ? "Developer mode is on"
              : "Reload and connect"}
        </button>
      )}
      {step === 0 ? (
        <button
          className="text-button install-secondary"
          onClick={() => window.location.reload()}
        >
          Already installed? Reload page
        </button>
      ) : (
        <a
          className="text-button install-secondary"
          href="/apple-wrapped-companion.zip"
          download
        >
          Download again
        </a>
      )}
      {step === 3 && (
        <p className="install-inline-note">
          If Load unpacked is missing, check that Developer mode is on.
        </p>
      )}
    </div>
  );
}
