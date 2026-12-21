/* Background music: looping clips (fade in/out baked into the mp3 files) + corner on/off button */
(function () {
  const tracks = {};
  let cur = null, muted = false;
  try { muted = localStorage.getItem('wl_mute') === '1'; } catch (e) {}

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'music-btn';
  btn.setAttribute('aria-pressed', String(!muted));
  document.addEventListener('DOMContentLoaded', () => document.body.appendChild(btn));
  if (document.body) document.body.appendChild(btn);

  const css = document.createElement('style');
  css.textContent = `.music-btn{position:fixed;left:clamp(12px,2.5vw,28px);bottom:clamp(12px,2.5vw,24px);z-index:60;display:flex;align-items:center;gap:8px;min-height:46px;padding:10px 16px;font:600 14px Inter,system-ui,sans-serif;color:#fff;background:rgba(14,15,17,.55);border:1px solid rgba(255,255,255,.45);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);cursor:pointer;text-shadow:none}
.music-btn:hover{border-color:#a4e34f}
.music-btn .eq{display:inline-flex;gap:2px;align-items:flex-end;height:14px}
.music-btn .eq i{width:3px;background:#a4e34f;height:4px}
.music-btn.on .eq i{animation:eq .9s ease-in-out infinite}
.music-btn.on .eq i:nth-child(2){animation-delay:.2s}.music-btn.on .eq i:nth-child(3){animation-delay:.4s}
.music-btn.off .eq i{background:rgba(255,255,255,.5)}
@keyframes eq{0%,100%{height:4px}50%{height:14px}}
@media (prefers-reduced-motion:reduce){.music-btn.on .eq i{animation:none;height:10px}}`;
  document.head.appendChild(css);

  function render() {
    const playing = cur && !cur.paused;
    btn.className = 'music-btn ' + (muted ? 'off' : 'on');
    const label = (!muted && playing) ? 'Хөгжим унтраах' : 'Хөгжим тоглуулах';
    btn.innerHTML = `<span class="eq" aria-hidden="true"><i></i><i></i><i></i></span><span>${label}</span>`;
    btn.setAttribute('aria-pressed', String(!muted && !!playing));
  }
  function get(src) {
    if (!tracks[src]) {
      const a = new Audio(src);
      a.loop = true; a.preload = 'auto';
      a.addEventListener('play', render); a.addEventListener('pause', render);
      tracks[src] = a;
    }
    return tracks[src];
  }
  function tryPlay() { if (cur && !muted && cur.paused) cur.play().catch(() => {}); render(); }

  window.WLMusic = {
    play(src, fromStart, vol) {
      const a = get(src);
      a.volume = vol == null ? 1 : vol;
      if (cur && cur !== a) { cur.pause(); }
      if (fromStart) a.currentTime = 0;
      cur = a; tryPlay();
    },
    stop() { if (cur) { cur.pause(); cur.currentTime = 0; } cur = null; render(); }
  };

  btn.addEventListener('click', e => {
    e.stopPropagation();
    if (!muted && cur && cur.paused) { tryPlay(); return; }   // first tap just starts it
    muted = !muted;
    try { localStorage.setItem('wl_mute', muted ? '1' : '0'); } catch (err) {}
    if (muted && cur) cur.pause(); else tryPlay();
    render();
  });
  // Browsers block sound until the first tap: start the pending track then
  ['pointerdown', 'keydown'].forEach(t => addEventListener(t, () => tryPlay(), { capture: true }));
  render();
})();
