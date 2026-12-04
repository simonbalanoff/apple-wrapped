// Keep startup diagnostics independent of module loading so a failed import
// cannot leave a permanently disabled button with no explanation.
(() => {
  const button = document.getElementById('capture');
  const status = document.getElementById('status');
  button.onclick = () => location.reload();
  const report = error => {
    button.disabled = false;
    button.textContent = 'Retry connecting';
    status.textContent = `Extension startup failed: ${error?.message || String(error)}. Reload the extension at chrome://extensions, refresh Replay, and try again.`;
  };
  window.addEventListener('error', event => report(event.error || event.message));
  window.addEventListener('unhandledrejection', event => report(event.reason));
  const timer = setTimeout(() => report(new Error('Startup timed out')), 10000);
  import('./popup.js').then(() => clearTimeout(timer)).catch(error => { clearTimeout(timer); report(error); });
})();
