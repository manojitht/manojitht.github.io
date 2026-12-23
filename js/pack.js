/* Container packing demo. Boxes sit on a height map; the optimiser tries many
   loading orders and keeps the fullest result. */
(function () {
  const canvas = document.getElementById('pack-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const L = 24, W = 10, H = 10, VOL = L * W * H;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const fillEl = document.getElementById('pack-fill'), noteEl = document.getElementById('pack-note');
  const modes = [...document.querySelectorAll('#pack [data-mode]')];

  let cargo = [], plans = {}, mode = 'best', yaw = .62, start = 0, raf = 0, seen = false;
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

  function shipment() {
    cargo = []; let v = 0;
    while (v < VOL * 1.04) {
      const b = { l: rnd(2, 6), w: rnd(2, 5), h: rnd(2, 5), tone: rnd(0, 3) };
      cargo.push(b); v += b.l * b.w * b.h;
    }
    plans = { arrival: arrival(cargo), best: optimise(cargo) };
  }

  // Load boxes as they come: rows across, then layers up, then along the container.
  function arrival(list) {
    const placed = []; let x = 0, y = 0, z = 0, row = 0, wall = 0;
    for (const b of list) {
      if (y + b.w > W) { y = 0; z += row; row = 0; }
      if (z + b.h > H) { z = 0; y = 0; row = 0; x += wall; wall = 0; }
      if (x + b.l > L) continue;
      placed.push({ x, y, z, l: b.l, w: b.w, h: b.h, tone: b.tone });
      y += b.w; row = Math.max(row, b.h); wall = Math.max(wall, b.l);
    }
    return finish(placed, list);
  }

  function build(order) {
    const map = new Uint8Array(L * W), placed = [];
    for (const b of order) {
      let best = null, score = Infinity;
      for (let r = 0; r < 2; r++) {
        const l = r ? b.w : b.l, w = r ? b.l : b.w;
        if (r && l === w) break;
        for (let x = 0; x + l <= L; x++) for (let y = 0; y + w <= W; y++) {
          let top = 0, sum = 0;
          for (let i = x; i < x + l; i++) for (let j = y; j < y + w; j++) { const m = map[i * W + j]; sum += m; if (m > top) top = m; }
          if (top + b.h > H) continue;
          const gap = top * l * w - sum;                 // empty space trapped below
          if (gap > l * w * .5) continue;
          const s = gap * 3 + x * 2 + top * 1.5 + y * .2;
          if (s < score) { score = s; best = { x, y, z: top, l, w, h: b.h, tone: b.tone }; }
        }
      }
      if (!best) continue;
      placed.push(best);
      for (let i = best.x; i < best.x + best.l; i++) for (let j = best.y; j < best.y + best.w; j++) map[i * W + j] = best.z + best.h;
    }
    return placed;
  }

  function optimise(list) {
    let best = null;
    const until = performance.now() + 140;
    for (let t = 0; t < 60 && (t < 4 || performance.now() < until); t++) {
      const jitter = t ? .7 : 0;
      const order = list.map(b => ({ b, k: b.l * b.w * b.h * (1 + (Math.random() - .5) * jitter) })).sort((p, q) => q.k - p.k).map(o => o.b);
      const r = finish(build(order), list);
      if (!best || r.fill > best.fill) best = r;
    }
    return best;
  }

  function finish(placed, list) {
    placed.sort((a, b) => a.x - b.x || a.z - b.z || a.y - b.y);
    // a box must never arrive before the ones beneath it
    const out = [], left = placed.slice();
    while (left.length) {
      const i = left.findIndex(b => !left.some(o => o !== b && o.z < b.z && o.x < b.x + b.l && b.x < o.x + o.l && o.y < b.y + b.w && b.y < o.y + o.w));
      out.push(left.splice(i, 1)[0]);
    }
    const v = out.reduce((s, b) => s + b.l * b.w * b.h, 0);
    return { boxes: out, fill: v / VOL, left: list.length - out.length };
  }

  // Back-to-front order for the current angle.
  function sorted(boxes, sx, sy) {
    const n = boxes.length, state = new Uint8Array(n), res = [];
    const before = (a, b) => {
      if (a.x + a.l <= b.x) return sx > 0; if (b.x + b.l <= a.x) return sx < 0;
      if (a.y + a.w <= b.y) return sy > 0; if (b.y + b.w <= a.y) return sy < 0;
      return a.z + a.h <= b.z;
    };
    const visit = i => {
      if (state[i]) return; state[i] = 1;
      for (let j = 0; j < n; j++) if (j !== i && !state[j] && before(boxes[j], boxes[i])) visit(j);
      res.push(boxes[i]);
    };
    for (let i = 0; i < n; i++) visit(i);
    return res;
  }

  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const css = c => `rgb(${c})`;
  function render(now) {
    raf = 0;
    const dpr = Math.min(devicePixelRatio || 1, 2), cw = canvas.clientWidth, ch = canvas.clientHeight;
    if (!cw) return;
    if (canvas.width !== Math.round(cw * dpr)) canvas.width = Math.round(cw * dpr);
    if (canvas.height !== Math.round(ch * dpr)) canvas.height = Math.round(ch * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, cw, ch);

    const dark = document.documentElement.dataset.theme === 'dark';
    const ink = dark ? [238, 241, 245] : [16, 21, 28];
    const tones = dark ? [[154, 168, 255], [103, 120, 240], [198, 207, 218], [122, 134, 150]] : [[31, 61, 255], [112, 132, 255], [58, 68, 82], [186, 196, 207]];
    const edge = dark ? 'rgb(29,35,43)' : 'rgb(246,248,250)';

    const c = Math.cos(yaw), s = Math.sin(yaw), P = .52, sp = Math.sin(P), cp = Math.cos(P);
    // fixed scale: the longest diagonal always fits
    const diag = Math.hypot(L, W), k = Math.min(cw * .97 / diag, ch * .96 / (diag * sp * .92 + H * cp + 1));
    const ox = cw / 2, oy = ch / 2 + H * cp * k / 2;
    const pt = (x, y, z) => { const X = x - L / 2, Y = y - W / 2; return [ox + (X * c - Y * s) * k, oy + ((X * s + Y * c) * sp - z * cp) * k]; };
    const poly = (ps, fill, stroke) => { ctx.beginPath(); ps.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); } };

    const nx = s > 0 ? L : 0, ny = c > 0 ? W : 0, fx = L - nx, fy = W - ny;
    ctx.lineJoin = 'round'; ctx.lineWidth = 1.5;
    const line = css(mix(ink, dark ? [39, 46, 56] : [246, 248, 250], .55));
    poly([pt(0, 0, 0), pt(L, 0, 0), pt(L, W, 0), pt(0, W, 0)], `rgba(${ink},.08)`, line);
    poly([pt(fx, 0, 0), pt(fx, W, 0), pt(fx, W, H), pt(fx, 0, H)], `rgba(${ink},.05)`, line);
    poly([pt(0, fy, 0), pt(L, fy, 0), pt(L, fy, H), pt(0, fy, H)], `rgba(${ink},.03)`, line);

    const plan = plans[mode], step = 34, drop = 420, t = still.matches ? 1e9 : now - start;
    let vol = 0, busy = false;
    plan.boxes.forEach((b, i) => {
      const q = Math.min(1, Math.max(0, (t - i * step) / drop));
      b.q = q; if (q < 1) busy = true; if (q > .6) vol += b.l * b.w * b.h;
    });
    ctx.lineWidth = 1.25;
    for (const b of sorted(plan.boxes, s, c)) {
      if (!b.q) continue;
      const e = 1 - Math.pow(1 - b.q, 3), z0 = b.z + (1 - e) * 5, z1 = z0 + b.h, col = tones[b.tone];
      ctx.globalAlpha = Math.min(1, b.q * 3);
      const X = s > 0 ? b.x + b.l : b.x, Y = c > 0 ? b.y + b.w : b.y;
      poly([pt(X, b.y, z0), pt(X, b.y + b.w, z0), pt(X, b.y + b.w, z1), pt(X, b.y, z1)], css(mix(col, [0, 0, 0], .34)), edge);
      poly([pt(b.x, Y, z0), pt(b.x + b.l, Y, z0), pt(b.x + b.l, Y, z1), pt(b.x, Y, z1)], css(mix(col, [0, 0, 0], .14)), edge);
      poly([pt(b.x, b.y, z1), pt(b.x + b.l, b.y, z1), pt(b.x + b.l, b.y + b.w, z1), pt(b.x, b.y + b.w, z1)], css(mix(col, [255, 255, 255], .2)), edge);
    }
    ctx.globalAlpha = 1; ctx.lineWidth = 1.5;
    ctx.strokeStyle = line; ctx.beginPath();
    for (const [a, b] of [[pt(nx, 0, H), pt(nx, W, H)], [pt(0, ny, H), pt(L, ny, H)], [pt(nx, ny, 0), pt(nx, ny, H)]]) { ctx.moveTo(...a); ctx.lineTo(...b); }
    ctx.stroke();
    fillEl.textContent = Math.round(vol / VOL * 100);
    if (busy) queue();
  }
  function queue() { if (!raf) raf = requestAnimationFrame(render); }

  function play() {
    start = performance.now();
    const p = plans[mode], other = plans[mode === 'best' ? 'arrival' : 'best'];
    const left = p.left ? `${p.left} of ${cargo.length} boxes left behind.` : `All ${cargo.length} boxes on board.`;
    noteEl.textContent = `${left} ${mode === 'best' ? 'Arrival order fills' : 'The optimiser fills'} ${Math.round(other.fill * 100)}%.`;
    modes.forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === mode));
    queue();
  }

  modes.forEach(b => b.addEventListener('click', () => { mode = b.dataset.mode; play(); }));
  document.getElementById('pack-new').addEventListener('click', () => { shipment(); play(); });
  let drag = null;
  canvas.addEventListener('pointerdown', e => { drag = e.clientX; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (drag === null) return; yaw -= (e.clientX - drag) * .008; drag = e.clientX; queue(); });
  ['pointerup', 'pointercancel'].forEach(n => canvas.addEventListener(n, () => { drag = null; }));
  canvas.addEventListener('keydown', e => {
    const d = { ArrowLeft: .12, ArrowRight: -.12 }[e.key];
    if (d) { yaw += d; e.preventDefault(); queue(); }
  });

  new IntersectionObserver((es, io) => {
    if (es[0].isIntersecting) { io.disconnect(); seen = true; shipment(); play(); }
  }, { threshold: .25 }).observe(canvas);
  const again = () => { if (seen) queue(); };
  new ResizeObserver(again).observe(canvas);
  document.addEventListener('themechange', again);
})();
