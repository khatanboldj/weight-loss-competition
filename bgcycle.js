/* Арын коллаж: 4 сек тутам хэсэг зургууд зөөлөн солигдоно (1→19 дарааллаар, хөрш зурагтай давхцахгүй) */
(function () {
  const t = document.getElementById('tilt'); if (!t) return;
  // Зохион байгуулагчийн хүсэлтээр: компьютерын «хөдөлгөөн багасгах» тохиргооноос үл хамааран ажиллана
  const N = 19, EVERY = 4000, FADE = 1400;
  const css = document.createElement('style');
  css.textContent = `.tilt>div{position:relative;overflow:hidden}.tilt>div>i{position:absolute;inset:0;background-size:cover;background-position:center;opacity:0;transition:opacity ${FADE}ms ease}`;
  document.head.appendChild(css);
  const tiles = [...t.children];
  const cols = getComputedStyle(t).gridTemplateColumns.split(' ').length || 6;
  const img = tiles.map(d => { const m = /bg(\d+)\.jpg/.exec(d.style.backgroundImage); return m ? +m[1] - 1 : 0; });
  // хөрш (2 нүдний радиус) зургууд
  function near(i) {
    const r = Math.floor(i / cols), c = i % cols, s = new Set();
    for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) {
      if (!dr && !dc) continue; const rr = r + dr, cc = c + dc;
      if (rr < 0 || cc < 0 || cc >= cols) continue; const k = rr * cols + cc; if (k < tiles.length) s.add(img[k]);
    }
    return s;
  }
  // солих дараалал: дэлгэц даяар тархсан, бүх нүд ээлжээр
  const order = tiles.map((_, i) => i).sort((a, b) => ((a * 37) % 101) - ((b * 37) % 101));
  let pos = 0, seq = 0;
  // зөвхөн дэлгэцэнд харагдаж буй нүднүүдээс солино (харагдахгүй нүдийг солих нь утгагүй)
  function visible(i) {
    const r = tiles[i].getBoundingClientRect();
    return r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight;
  }
  function tick() {
    if (document.hidden) return;
    const vis = order.filter(visible);
    const k = Math.max(3, Math.round(vis.length / 3));
    for (let n = 0; n < k && vis.length; n++) {
      const i = vis[pos++ % vis.length], d = tiles[i], bad = near(i); bad.add(img[i]);
      let j = -1; for (let k = 0; k < N; k++) { const c = (seq + k) % N; if (!bad.has(c)) { j = c; seq = c + 1; break; } }
      if (j < 0) continue;
      img[i] = j;
      const o = document.createElement('i'); o.style.backgroundImage = `url(bg${j + 1}.jpg)`; d.appendChild(o);
      setTimeout(() => { o.style.opacity = '1'; }, 30 + n * 120);
      setTimeout(() => { d.style.backgroundImage = `url(bg${j + 1}.jpg)`; o.remove(); }, FADE + 200 + n * 120);
    }
  }
  // зургуудыг урьдчилан ачаална
  for (let k = 1; k <= N; k++) { const p = new Image(); p.src = `bg${k}.jpg`; }
  setInterval(tick, EVERY);
})();
