/* Personal projects: a wireframe scan of whichever project is locked on. */
(function () {
  const canvas = document.getElementById('scan-canvas'); if (!canvas) return;
  const ctx = canvas.getContext('2d'), items = [...document.querySelectorAll('#targets > li')], label = document.getElementById('scan-name');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const poly = (pts, closed) => pts.slice(0, closed ? undefined : -1).map((p, i) => [p, pts[(i + 1) % pts.length]]);
  function box(x, y, z, w, h, d) {                                   // centre, then size; y points up
    const c = (a, b, e) => [x + a * w / 2, y + b * h / 2, z + e * d / 2], lo = [c(-1, -1, -1), c(1, -1, -1), c(1, -1, 1), c(-1, -1, 1)], hi = [c(-1, 1, -1), c(1, 1, -1), c(1, 1, 1), c(-1, 1, 1)];
    return [...poly(lo, 1), ...poly(hi, 1), ...lo.map((p, i) => [p, hi[i]])];
  }
  const ring = (f, n) => poly(Array.from({ length: n }, (_, i) => f(i / n * Math.PI * 2)), 1);
  function lathe(prof, n) {                                          // [radius, height] turned around the upright axis
    const out = []; prof.forEach(([r, y]) => { if (r > .02) out.push(...ring(a => [Math.cos(a) * r, y, Math.sin(a) * r], n)); });
    for (let i = 0; i < n; i += 2) { const a = i / n * Math.PI * 2; out.push(...poly(prof.map(([r, y]) => [Math.cos(a) * r, y, Math.sin(a) * r]))); }
    return out;
  }
  const flat = (pts, z, closed = 1) => poly(pts.map(([x, y]) => [x, y, z]), closed);
  const coin = (x, y, z, r, h) => lathe([[r, y], [r, y + h]], 20).map(s => s.map(p => [p[0] + x, p[1], p[2] + z]));
  const MODELS = [
    [...box(0, -.92, 0, 2.1, .1, 1.5), ...box(-.7, -1.05, 0, .2, .14, 1.5), ...box(0, -1.05, 0, .2, .14, 1.5), ...box(.7, -1.05, 0, .2, .14, 1.5), ...box(-.55, -.47, 0, 1, .8, 1.4), ...box(.55, -.57, -.36, 1, .6, .66), ...box(.55, -.57, .36, 1, .6, .66), ...box(-.55, .28, -.3, .9, .7, .75), ...box(.5, .05, 0, .8, .64, 1), ...box(-.5, .22, .42, .6, .58, .5)],
    [...coin(-.55, -1, 0, .62, .2), ...coin(-.5, -.78, .04, .62, .2), ...coin(-.58, -.56, -.03, .62, .2), ...coin(-.52, -.34, .02, .62, .2), ...ring(a => [.62 + Math.cos(a) * .82, -.18 + Math.sin(a) * .82, .1], 28), ...ring(a => [.62 + Math.cos(a) * .82, -.18 + Math.sin(a) * .82, -.1], 28), ...ring(a => [.62 + Math.cos(a) * .62, -.18 + Math.sin(a) * .62, .1], 28), ...flat([[.36, -.2], [.56, -.42], [.92, .1]], .1, 0)],
    [...box(-.35, .05, 0, 1.1, 2.1, 1), ...[-.65, -.3, .05, .4, .75].flatMap(y => [...flat([[-.8, y], [.1, y]], .5, 0), ...flat([[-.8, y], [.1, y]], -.5, 0), [[-.9, y, -.4], [-.9, y, .4]]]), ...flat([[-.35, -.65], [-.35, 1.1]], .5, 0), ...box(.65, -.4, 0, .9, 1.2, 1), ...flat([[.45, -1], [.45, -.6], [.85, -.6], [.85, -1]], .5), ...flat([[.3, -.2], [1, -.2]], .5, 0)],
    [...lathe([[.02, .82], [.45, .76], [.82, .56], [1.02, .24], [1.02, .12]], 20), ...lathe([[1.12, .04], [1.12, -.04]], 20), ...lathe([[1.05, -.14], [1.05, -.4]], 20), ...lathe([[1.02, -.48], [1, -.74], [.85, -.86], [.02, -.86]], 20)],
    [...box(-.25, -.05, 0, 1.1, 2, .75), ...box(-.25, -1.1, 0, 1.4, .12, 1), ...flat([[-.62, .3], [.12, .3], [.12, .75], [-.62, .75]], .38), ...flat([[-.62, .05], [.12, .05]], .38, 0), ...poly([[.3, .6, 0], [.62, .75, 0], [.9, .5, 0], [.95, -.2, 0], [.8, -.7, 0], [.55, -.72, 0], [.45, -.4, 0], [.42, .1, 0]]), ...box(.45, .22, 0, .2, .4, .16), ...box(.6, .42, 0, .34, .1, .1)],
    [...box(0, 0, 0, 1.15, 2.2, .16), ...flat([[-.48, -.8], [.48, -.8], [.48, .85], [-.48, .85]], .08), ...ring(a => [Math.cos(a) * .2, .38 + Math.sin(a) * .2, .08], 16), ...flat([[-.34, -.2], [-.28, .02], [-.12, .12], [.12, .12], [.28, .02], [.34, -.2]], .08), ...flat([[-.34, -.42], [.34, -.42]], .08, 0), ...flat([[-.34, -.6], [.14, -.6]], .08, 0), ...ring(a => [Math.cos(a) * .07, -.95 + Math.sin(a) * .07, .08], 10)],
    [...box(0, -.15, 0, 2, 1.35, .8), ...poly([[-.4, .53, 0], [-.4, .85, 0], [.4, .85, 0], [.4, .53, 0]]), ...poly([[-.3, .53, 0], [-.3, .75, 0], [.3, .75, 0], [.3, .53, 0]]), ...[.4, -.4].flatMap(z => flat([[-.14, .25], [.14, .25], [.14, -.01], [.4, -.01], [.4, -.29], [.14, -.29], [.14, -.55], [-.14, -.55], [-.14, -.29], [-.4, -.29], [-.4, -.01], [-.14, -.01]], z)), ...flat([[-1, .22], [-.45, .22]], .4, 0), ...flat([[.45, .22], [1, .22]], .4, 0)]
  ];
  let at = -1, since = 0, raf = 0, on = false, turn = .5, last = 0;
  function draw(now) {
    raf = 0; const dpr = Math.min(devicePixelRatio || 1, 2), w = canvas.clientWidth, h = canvas.clientHeight; if (!w || at < 0) return;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    if (!still) turn += Math.min(.05, (now - last) / 1000 || 0) * .45; last = now;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    const s = Math.min(w * .30, h * .33), c = Math.cos(turn), n = Math.sin(turn), seg = MODELS[at], prog = still ? 1 : Math.min(1, (now - since) / 700);
    const pt = ([x, y, z]) => { const X = x * c - z * n, Z = x * n + z * c, Y = y * .95 + Z * .3, k = 4.6 / (4.6 - Z); return [w / 2 + X * s * k, h / 2 - Y * s * k, Z]; };
    ctx.strokeStyle = getComputedStyle(canvas).color; ctx.lineCap = 'round';
    seg.forEach(([a, b], i) => {
      const q = Math.min(1, Math.max(0, prog * 1.6 - i / seg.length * .6)); if (!q) return;
      const A = pt(a), Bb = pt(b), z = (A[2] + Bb[2]) / 2;
      ctx.globalAlpha = .38 + .62 * Math.min(1, Math.max(0, (z + 1.1) / 2.2)); ctx.lineWidth = 1 + .7 * Math.max(0, z);
      ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(A[0] + (Bb[0] - A[0]) * q, A[1] + (Bb[1] - A[1]) * q); ctx.stroke();
    });
    ctx.globalAlpha = 1; if (on && !still) wake();
  }
  const wake = () => { if (!raf) raf = requestAnimationFrame(draw); };
  function lock(i) {
    if (i === at) return; at = i; since = performance.now();
    items.forEach((li, j) => li.classList.toggle('on', j === i)); label.textContent = items[i].querySelector('h3').textContent; wake();
  }
  items.forEach((li, i) => { li.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') lock(i); }); li.addEventListener('focusin', () => lock(i)); });
  let queued = false;
  addEventListener('scroll', () => {                                 // otherwise the item nearest the middle is locked
    if (queued) return; queued = true;
    requestAnimationFrame(() => {
      queued = false; const box = items[0].parentNode.getBoundingClientRect(); if (box.bottom < 0 || box.top > innerHeight) return;
      const mid = innerHeight * (innerWidth < 960 ? .62 : .5); let best = 0, d = 1e9;
      items.forEach((li, i) => { const r = li.getBoundingClientRect(), k = Math.abs((r.top + r.bottom) / 2 - mid); if (k < d) { d = k; best = i; } }); lock(best);
    });
  }, { passive: true });
  new IntersectionObserver(e => { on = e[0].isIntersecting; if (on) wake(); }).observe(canvas); new ResizeObserver(wake).observe(canvas);
  document.addEventListener('themechange', () => requestAnimationFrame(wake)); lock(0);
})();
