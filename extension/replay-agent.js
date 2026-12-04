(() => {
  if (window.top !== window || !/^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?replay(?:\/|$)/i.test(location.pathname) && location.hostname !== 'replay.music.apple.com') return;
  let pending = false;
  const began = Date.now();
  const timer = setInterval(async () => {
    if (pending || Date.now() - began > 600000) { if (Date.now() - began > 600000) clearInterval(timer); return; }
    const host = document.querySelector('apple-music-replay');
    const text = host?.shadowRoot ? [...host.shadowRoot.children].map(element => element.innerText || '').join('\n') : '';
    if (!/Your Top (Artists|Songs)|You listened for/.test(text)) return;
    pending = true;
    try {
      const result = await chrome.runtime.sendMessage({ type: 'APPLE_WRAPPED_REPLAY_READY' });
      if (['ready','error','cancelled','collecting'].includes(result?.status) || result?.ok === false) clearInterval(timer);
    } catch { clearInterval(timer); }
    finally { pending = false; }
  }, 600);
})();
