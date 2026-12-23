/* A paper-relief island in WebGL2. Heights are measured in paper layers:
   layer 0 is the shoreline, negative layers are sea. No libraries. */
(function () {
  const STEP = .2, LOW = -4, HIGH = 13, SIZE = 20, G = 400;

  const PLACES = {
    shore:      { x: -5.3, z: 2.3, l: 1, r: 1.0 },
    press:      { x: -3.5, z: .3, l: 3, r: .9 },
    harbour:    { x: .6, z: 4.3, l: 1, r: 1.25 },
    reservoir:  { x: 4.1, z: 1.7, l: 3, r: 1.25 },
    village:    { x: 5.1, z: -1.1, l: 4, r: 1.0 },
    flags:      { x: 3.1, z: -3.3, l: 6, r: .85 },
    camp:       { x: -1.9, z: -2.7, l: 7, r: .85 },
    summit:     { x: .7, z: -1.2, l: 13, r: .55 },
    lighthouse: { x: -6.4, z: -2.0, l: 2, r: .7 },
    arivom:     { x: -3.9, z: 7.0, l: 1, r: .7 },
    fuel:       { x: 6.8, z: 5.6, l: 1, r: .75 },
    medi:       { x: 7.3, z: -5.2, l: 1, r: .7 }
  };
  const TRAIL = [[-5.9, 2.9], [-5.3, 2.3], [-4.3, 1.5], [-3.5, .7], [-2.4, 1.6], [-1.1, 3.1], [.4, 3.9], [2.1, 3.6], [3.2, 2.7], [4.5, 2.6], [5.1, 1.3], [4.9, .1], [5.0, -.8], [4.5, -2.2], [3.3, -3.0], [1.6, -3.6], [-.2, -3.5], [-1.7, -2.9], [-1.7, -1.6], [-.9, -.5], [.2, -.4], [.7, -1.0]];

  /* ---------- terrain ---------- */
  const rand = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(91);
  const perm = Array.from({ length: 4096 }, () => rand());
  const lattice = (i, j) => perm[((i * 73 + j * 1031) % 4096 + 4096) % 4096];
  function noise(x, y) {
    const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j;
    u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    return (lattice(i, j) * (1 - u) + lattice(i + 1, j) * u) * (1 - v) + (lattice(i, j + 1) * (1 - u) + lattice(i + 1, j + 1) * u) * v;
  }
  const fbm = (x, y) => noise(x, y) * .55 + noise(x * 2.1 + 9, y * 2.1) * .28 + noise(x * 4.3, y * 4.3 + 5) * .12 - .475;
  const bump = (x, z, cx, cz, s) => Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (2 * s * s));

  function heightAt(x, z) {
    const n = fbm(x * .42 + 20, z * .42 + 20), n2 = fbm(x * .9 + 50, z * .9 + 3);
    const d = Math.hypot(x / 7.3, z / 5.7) + n * .42;
    let f = d < 1 ? (1 - d) * 6.2 + .15 : (1 - d) * 11 + .15;
    f += 7.4 * bump(x, z, .7, -1.2, 1.35) + 1.9 * bump(x, z, 3.2, -2.9, 1.2) + 2 * bump(x, z, -1.8, -2.4, 1.1) + n2 * 1.7;
    for (const k in PLACES) {
      const p = PLACES[k], q = Math.hypot(x - p.x, z - p.z) / p.r;
      if (q < 2.3) { let t = Math.min(1, Math.max(0, (2.3 - q) / 1.45)); t = t * t * (3 - 2 * t); f += (p.l + .5 + n2 * .3 - f) * t; }
    }
    return Math.min(HIGH + .9, Math.max(LOW - .9, f));
  }

  const field = new Float32Array(G * G * 4);
  const at = (i, j) => field[(j * G + i) * 4];
  const toWorld = i => (i + .5) / G * SIZE - SIZE / 2;
  const toGrid = x => (x + SIZE / 2) / SIZE * G - .5;
  function f(x, z) {
    const u = Math.min(G - 2, Math.max(0, toGrid(x))), v = Math.min(G - 2, Math.max(0, toGrid(z))), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j;
    return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
  }
  const ground = (x, z) => Math.max(LOW - 1, Math.floor(f(x, z))) * STEP;

  function splat(x, z, r, fn) {
    const u = toGrid(x), v = toGrid(z), R = r / SIZE * G;
    for (let j = Math.max(0, Math.floor(v - R)); j <= Math.min(G - 1, v + R); j++) for (let i = Math.max(0, Math.floor(u - R)); i <= Math.min(G - 1, u + R); i++) {
      const d = Math.hypot(i - u, j - v) / R; if (d < 1) fn((j * G + i) * 4, d);
    }
  }
  function spline(pts, n) {
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const p = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
      for (let k = 0; k < n; k++) {
        const t = k / n, c = a => .5 * (2 * p[1][a] + (p[2][a] - p[0][a]) * t + (2 * p[0][a] - 5 * p[1][a] + 4 * p[2][a] - p[3][a]) * t * t + (3 * p[1][a] - p[0][a] - 3 * p[2][a] + p[3][a]) * t * t * t);
        out.push([c(0), c(1)]);
      }
    }
    return out;
  }

  /* ---------- geometry ---------- */
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  function Mesh() { this.v = []; }
  Mesh.prototype = {
    tri(a, b, c, col, glow, n) {
      if (!n) { const u = a.map((v, i) => b[i] - v), w = a.map((v, i) => c[i] - v); n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...n) || 1; n = n.map(k => k / l); }
      for (const p of [a, b, c]) this.v.push(p[0], p[1], p[2], n[0], n[1], n[2], col[0], col[1], col[2], glow || 0);
    },
    quad(a, b, c, d, col, glow, n) { this.tri(a, b, c, col, glow, n); this.tri(a, c, d, col, glow, n); },
    box(x, y, z, w, h, d, color, rot, glow) {
      const col = hex(color), c = Math.cos(rot || 0), s = Math.sin(rot || 0);
      const P = (a, b, e) => [x + (a * c + e * s), y + b, z + (-a * s + e * c)], N = (a, e) => [a * c + e * s, 0, -a * s + e * c];
      const X = w / 2, Z = d / 2;
      this.quad(P(-X, h, -Z), P(X, h, -Z), P(X, h, Z), P(-X, h, Z), col, 0, [0, 1, 0]);
      this.quad(P(-X, 0, Z), P(X, 0, Z), P(X, h, Z), P(-X, h, Z), col, glow, N(0, 1));
      this.quad(P(-X, 0, -Z), P(X, 0, -Z), P(X, h, -Z), P(-X, h, -Z), col, glow, N(0, -1));
      this.quad(P(X, 0, -Z), P(X, 0, Z), P(X, h, Z), P(X, h, -Z), col, glow, N(1, 0));
      this.quad(P(-X, 0, -Z), P(-X, 0, Z), P(-X, h, Z), P(-X, h, -Z), col, glow, N(-1, 0));
    },
    cone(x, y, z, r0, r1, h, n, color, glow) {
      const col = hex(color);
      for (let i = 0; i < n; i++) {
        const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, m = (a + b) / 2, N = [Math.cos(m) * .9, .3, Math.sin(m) * .9];
        const p = (t, r, q) => [x + Math.cos(t) * r, y + q, z + Math.sin(t) * r];
        this.quad(p(a, r0, 0), p(b, r0, 0), p(b, r1, h), p(a, r1, h), col, glow, N);
        if (r1 > 0) this.tri([x, y + h, z], p(a, r1, h), p(b, r1, h), col, 0, [0, 1, 0]);
      }
    },
    house(x, y, z, w, h, d, wall, roof, rot) {
      this.box(x, y, z, w, h, d, wall, rot, .75);
      const c = Math.cos(rot || 0), s = Math.sin(rot || 0), col = hex(roof), X = w / 2 + .02, Z = d / 2 + .02, k = Math.min(w, d) * .55;
      const P = (a, b, e) => [x + (a * c + e * s), y + h + b, z + (-a * s + e * c)];
      this.quad(P(-X, 0, Z), P(X, 0, Z), P(X, k, 0), P(-X, k, 0), col, 0, [s * .7, .7, c * .7]);
      this.quad(P(-X, 0, -Z), P(X, 0, -Z), P(X, k, 0), P(-X, k, 0), col, 0, [-s * .7, .7, -c * .7]);
      this.tri(P(X, 0, -Z), P(X, 0, Z), P(X, k, 0), hex(wall), 0, [c, 0, -s]); this.tri(P(-X, 0, -Z), P(-X, 0, Z), P(-X, k, 0), hex(wall), 0, [-c, 0, s]);
    }
  };

  function walls() {
    const m = new Mesh(), cols = window.ISLAND_SIDES.map(hex);
    for (let j = 0; j < G - 1; j++) for (let i = 0; i < G - 1; i++) {
      const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1);
      const lo = Math.min(a, b, c, d), hi = Math.max(a, b, c, d);
      for (let l = Math.max(LOW, Math.ceil(lo)); l <= Math.min(HIGH, Math.floor(hi)); l++) {
        const pts = [], x = toWorld(i), z = toWorld(j), s = SIZE / G;
        if ((a < l) !== (b < l)) pts.push([x + s * (l - a) / (b - a), z]);
        if ((b < l) !== (c < l)) pts.push([x + s, z + s * (l - b) / (c - b)]);
        if ((d < l) !== (c < l)) pts.push([x + s * (l - d) / (c - d), z + s]);
        if ((a < l) !== (d < l)) pts.push([x, z + s * (l - a) / (d - a)]);
        let gx = b + c - a - d, gz = c + d - a - b; const g = Math.hypot(gx, gz) || 1;
        const n = [-gx / g, 0, -gz / g], y1 = l * STEP, y0 = y1 - STEP;
        for (let k = 0; k + 1 < pts.length; k += 2) { const p = pts[k], q = pts[k + 1]; m.quad([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], cols[l - LOW], 0, n); }
      }
    }
    return m;
  }

  const CORAL = '#ef5a3c', PAPER = '#fbf8ef', INK = '#12414d', YEL = '#f4bd3f', BLUE = '#3f8fc4', ROOF = '#d9583b';
  function flag(m, x, y, z, h, c) { m.box(x, y, z, .035, h, .035, PAPER); m.box(x + .17, y + h - .24, z, .32, .22, .02, c); }

  function props(trailPts) {
    const m = new Mesh(), P = PLACES, y = k => P[k].l * STEP;
    // shore: pier, huts, a landed boat
    { const p = P.shore, b = y('shore');
      m.house(p.x + .25, b, p.z - .35, .5, .26, .36, PAPER, ROOF, .4); m.house(p.x - .4, b, p.z - .5, .36, .2, .3, '#f3dfb4', '#2f7f8c', .1); m.house(p.x + .75, b, p.z + .15, .32, .2, .3, PAPER, YEL, -.3);
      for (let i = 0; i < 9; i++) m.box(p.x - .55 - i * .13, b - .08, p.z + .75 + i * .13, .1, .05, .34, '#b98555', -.78);
      flag(m, p.x - .55, b, p.z + .45, .7, CORAL); }
    // press: a building shaped like a stack of pages
    { const p = P.press, b = y('press');
      for (let i = 0; i < 9; i++) m.box(p.x + (i % 3 - 1) * .03, b + i * .085, p.z - .15, .85 - (i > 6 ? .1 : 0), .065, .62, i % 4 === 3 ? CORAL : PAPER, .25 + (i % 2) * .06, .5);
      m.house(p.x + .75, b, p.z + .2, .34, .22, .3, PAPER, ROOF, .5); m.house(p.x - .7, b, p.z + .25, .3, .2, .28, PAPER, YEL, -.2); }
    // harbour: containers, crane, ship
    { const p = P.harbour, b = y('harbour'), cs = [CORAL, BLUE, YEL, PAPER, '#2f7f8c'];
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const n = 1 + (i * 7 + j * 5) % 4; for (let k = 0; k < n; k++) m.box(p.x - .8 + i * .52, b + k * .17, p.z - .62 + j * .27, .46, .16, .2, cs[(i * 3 + j * 2 + k) % 5]); }
      const cx = p.x + .95, cz = p.z + .55; m.box(cx - .16, b, cz, .06, 1.1, .06, YEL); m.box(cx + .16, b, cz, .06, 1.1, .06, YEL); m.box(cx, b + 1.1, cz + .35, .4, .08, 1.7, YEL); m.box(cx, b + 1.18, cz - .1, .16, .2, .2, CORAL); m.box(cx, b + .75, cz + .95, .02, .35, .02, INK);
      const sx = p.x + .75, sz = p.z + 1.95, sy = ground(sx, sz); m.box(sx, sy, sz, 2.1, .24, .5, INK); m.box(sx, sy + .24, sz, 2.0, .04, .46, CORAL);
      for (let i = 0; i < 4; i++) for (let k = 0; k < 1 + (i * 2 + 1) % 3; k++) for (let j = 0; j < 2; j++) m.box(sx - .72 + i * .36, sy + .28 + k * .15, sz - .11 + j * .22, .33, .14, .2, cs[(i + k * 2 + j) % 5]);
      m.box(sx + .85, sy + .28, sz, .26, .5, .4, PAPER, 0, .8); }
    // reservoir: water, dam, pump house
    { const p = P.reservoir, b = y('reservoir') + .012, col = hex('#4fb3c6'), hi = hex('#8fd3d8'), ring = (r, c, h) => { for (let i = 0; i < 40; i++) { const q = t => { const w = r * (1 + .13 * Math.sin(t * 2 + 1) + .08 * Math.sin(t * 3)); return [p.x + Math.cos(t) * w * 1.15, b + h, p.z + Math.sin(t) * w * .85]; }; m.tri([p.x, b + h, p.z], q(i / 40 * 6.2832), q((i + 1) / 40 * 6.2832), c, 0, [0, 1, 0]); } };
      ring(.98, hex('#d7e3b0'), 0); ring(.9, col, .008); ring(.55, hi, .016);
      m.box(p.x + 1.02, b, p.z + .1, .13, .24, 1.15, PAPER, .1); m.box(p.x + 1.02, b, p.z - .42, .24, .42, .22, PAPER, .1, .8); m.house(p.x - .75, b, p.z - .85, .34, .2, .28, PAPER, ROOF, .5); }
    // village: eight towers side by side, like a ranked chart
    { const p = P.village, b = y('village');
      [.35, .62, .48, .95, .55, .8, .42, .7].forEach((h, i) => { const a = -.95 + i * .27; m.box(p.x - .1 + .1 * Math.cos(i), b, p.z + a, .24, h, .2, i === 3 || i === 5 || i === 7 ? CORAL : PAPER, 0, .85); });
      m.house(p.x + .55, b, p.z + .45, .32, .2, .28, PAPER, YEL, 1.2); m.house(p.x + .55, b, p.z - .4, .32, .2, .28, PAPER, ROOF, 1.7); }
    // flags
    { const p = P.flags, b = y('flags'); m.cone(p.x - .25, b, p.z, .3, .24, .16, 20, PAPER); m.cone(p.x + .4, b, p.z + .1, .24, .19, .1, 20, PAPER); flag(m, p.x - .25, b + .16, p.z, 1.15, '#f2b52c'); flag(m, p.x + .4, b + .1, p.z + .1, .9, '#c9d4da'); m.house(p.x - .05, b, p.z - .6, .5, .3, .34, PAPER, '#2f7f8c', 0); }
    // camp: four tents round a fire
    { const p = P.camp, b = y('camp'); [CORAL, YEL, '#2f7f8c', BLUE].forEach((c, i) => { const a = i * 1.571 + .5; m.cone(p.x + Math.cos(a) * .5, b, p.z + Math.sin(a) * .5, .26, 0, .4, 4, c, .7); }); m.cone(p.x, b, p.z, .07, 0, .2, 5, '#ffb93b', 1); }
    // summit marker
    { const p = P.summit, b = y('summit'); m.cone(p.x, b, p.z, .16, .08, .22, 6, '#c9b9a6'); flag(m, p.x, b + .2, p.z, .6, CORAL); }
    // lighthouse
    { const p = P.lighthouse, b = y('lighthouse'); m.cone(p.x, b, p.z, .24, .2, .42, 16, PAPER); m.cone(p.x, b + .42, p.z, .2, .17, .3, 16, CORAL); m.cone(p.x, b + .72, p.z, .17, .14, .3, 16, PAPER); m.cone(p.x, b + 1.02, p.z, .1, .1, .16, 10, '#ffd36a', 1); m.cone(p.x, b + 1.18, p.z, .17, 0, .16, 16, CORAL); m.house(p.x + .5, b, p.z + .2, .36, .22, .3, PAPER, ROOF, .4); }
    // islets
    { let p = P.arivom, b = y('arivom'); m.box(p.x, b, p.z, .42, .75, .36, PAPER, .3, .85); m.box(p.x + .38, b, p.z + .12, .3, .4, .3, YEL, .3, .8);
      p = P.fuel; b = y('fuel'); for (const o of [-.25, .1]) { m.box(p.x + o, b, p.z + .1, .16, .34, .14, CORAL); m.box(p.x + o, b + .2, p.z + .18, .1, .08, .02, PAPER, 0, 1); } m.box(p.x - .5, b, p.z - .12, .05, .62, .05, PAPER); m.box(p.x + .38, b, p.z - .12, .05, .62, .05, PAPER); m.box(p.x - .06, b + .62, p.z, 1.1, .07, .6, YEL);
      p = P.medi; b = y('medi'); m.box(p.x, b, p.z, .56, .42, .42, PAPER, .2, .85); m.box(p.x, b + .42, p.z, .32, .05, .1, CORAL, .2); m.box(p.x, b + .42, p.z, .1, .051, .32, CORAL, .2); }
    // trees
    const greens = ['#2f7a55', '#3f8f5b', '#276a52', '#58a05f'];
    for (let i = 0, n = 0; i < 6000 && n < 520; i++) {
      const x = rand() * 15 - 7.5, z = rand() * 12 - 6, h = f(x, z), l = Math.floor(h);
      if (l < 1 || l > 8 || h - l < .22 || h - l > .85 || fbm(x * .8 + 70, z * .8) < -.05) continue;
      if (Object.values(P).some(p => Math.hypot(x - p.x, z - p.z) < p.r * 1.12) || trailPts.some(t => Math.hypot(x - t[0], z - t[1]) < .17)) continue;
      const s = .75 + rand() * .6, c = greens[Math.floor(rand() * 4)];
      m.cone(x, l * STEP, z, .1 * s, 0, .3 * s, 6, c); n++;
      splat(x + .07, z + .06, .17 * s, (k, d) => { field[k + 3] = Math.max(field[k + 3], (1 - d) * .55); });
    }
    return m;
  }

  function cloud(seed) {
    const m = new Mesh(), r = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(seed);
    for (let k = 0; k < 2; k++) for (let i = 0; i < 6 - k * 2; i++) m.cone((i - 2.5 + k) * .36, k * .11, (r() - .5) * .3, (.42 - Math.abs(i - 2.5 + k) * .07) * (1 - k * .15), (.42 - Math.abs(i - 2.5 + k) * .07) * (1 - k * .15), .1, 26, k ? '#ffffff' : '#edf3f2');
    return m;
  }
  function boat() { const m = new Mesh(); m.box(0, 0, 0, .56, .1, .2, INK); m.box(0, .1, 0, .5, .03, .16, PAPER); m.box(0, .1, 0, .025, .6, .025, PAPER); m.tri([.03, .16, 0], [.03, .68, 0], [.36, .16, 0], hex(PAPER), 0, [0, .5, .85]); m.tri([-.03, .16, 0], [-.03, .56, 0], [-.27, .16, 0], hex(CORAL), 0, [0, .5, .85]); return m; }

  /* ---------- shaders ---------- */
  const LIGHTING = `
  uniform float uNight; uniform vec3 uGlow[9]; uniform vec4 uBeam;
  vec3 night(vec3 c, vec3 w){
    vec3 n = c * vec3(.17,.27,.44) + vec3(.005,.012,.03);
    float g = 0.; for (int i = 0; i < 9; i++) { vec2 d = w.xz - uGlow[i].xy; g += exp(-dot(d, d) / uGlow[i].z); }
    vec2 b = w.xz - uBeam.xy; float r = length(b);
    float beam = smoothstep(.975, 1., dot(b / max(r, .001), uBeam.zw)) * smoothstep(9., .4, r) * .55;
    n += c * vec3(1., .68, .3) * min(g, 1.) * .8 + vec3(1., .85, .5) * beam * .5;
    return mix(c, n, uNight);
  }`;
  const TOP_V = `#version 300 es
  uniform mat4 uM; uniform float uY; out vec2 vW;
  void main(){ vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; vW = q * ${(SIZE / 2).toFixed(1)}; gl_Position = uM * vec4(vW.x, uY, vW.y, 1.); }`;
  const TOP_F = `#version 300 es
  precision highp float; in vec2 vW; out vec4 o;
  uniform sampler2D uF; uniform float uL, uY, uTrail; uniform vec3 uC; ${LIGHTING}
  void main(){
    vec2 uv = vW / ${SIZE.toFixed(1)} + .5; vec4 t = texture(uF, uv);
    float e = max(fwidth(t.r), .0001), a = clamp((t.r - uL) / e + .5, 0., 1.);
    if (a <= 0.) discard;
    float s = 0.;
    for (int i = 1; i <= 16; i++) {
      float d = float(i) * float(i) * .0068 + .012;
      float need = ceil((uY + d * .72) / ${STEP} - .001);
      s = max(s, smoothstep(0., .1, texture(uF, uv + vec2(-.76, -.65) * d / ${SIZE.toFixed(1)}).r - need));
    }
    vec3 c = uC;
    if (uL > -.5) {
      float walked = step(t.b, uTrail), dash = step(fract(t.b * 95.), .62);
      c = mix(c, mix(vec3(1., .98, .92), vec3(.937, .353, .235), walked), smoothstep(.45, .62, t.g) * max(dash, walked));
    }
    c *= 1. - .3 * max(s, t.a * step(-.5, uL));
    c *= mix(1.04, 1., smoothstep(0., .12, t.r - uL));
    o = vec4(night(c, vec3(vW.x, uY, vW.y)), a);
  }`;
  const MESH_V = `#version 300 es
  layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 c; layout(location=3) in float g;
  uniform mat4 uM; uniform vec4 uAt; uniform float uS; out vec3 vN, vC, vP; out float vG;
  void main(){ float s = sin(uAt.w), k = cos(uAt.w); mat3 R = mat3(k,0.,-s, 0.,1.,0., s,0.,k);
    vP = R * p * uS + uAt.xyz; vN = R * n; vC = c; vG = g; gl_Position = uM * vec4(vP, 1.); }`;
  const MESH_F = `#version 300 es
  precision highp float; in vec3 vN, vC, vP; in float vG; out vec4 o; ${LIGHTING}
  void main(){ vec3 n = normalize(vN); float l = .74 + .3 * max(0., n.y) + .2 * dot(n.xz, vec2(-.76, -.65));
    vec3 c = night(vC * l, vP); o = vec4(mix(c, vC * vec3(1., .82, .5) * 1.05, vG * uNight), 1.); }`;

  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };

  window.createIsland = function (canvas) {
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
    if (!gl) return null;

    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const k = (j * G + i) * 4; field[k] = heightAt(toWorld(i), toWorld(j)); field[k + 2] = 9; }
    const pts = spline(TRAIL, 26);
    const best = new Float32Array(G * G).fill(9);
    pts.forEach((p, n) => splat(p[0], p[1], .19, (k, d) => { if (d < best[k / 4]) { best[k / 4] = d; field[k + 1] = 1 - d; field[k + 2] = n / pts.length; } }));
    const trailAt = {};
    for (const k in PLACES) { let b = 9; pts.forEach((p, n) => { const d = Math.hypot(p[0] - PLACES[k].x, p[1] - PLACES[k].z); if (d < b) { b = d; trailAt[k] = n / pts.length; } }); }

    const program = (v, fr) => {
      const p = gl.createProgram();
      for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, fr]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
      gl.linkProgram(p); const U = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
      for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name; U[a.replace('[0]', '')] = gl.getUniformLocation(p, a); }
      return { p, U };
    };
    const top = program(TOP_V, TOP_F), mesh = program(MESH_V, MESH_F);
    const buffer = m => {
      const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.v), gl.STATIC_DRAW);
      [[3, 0], [3, 12], [3, 24], [1, 36]].forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 40, o); });
      return { vao, n: m.v.length / 10 };
    };
    const solid = [buffer(walls()), buffer(props(pts))], clouds = [buffer(cloud(5)), buffer(cloud(77)), buffer(cloud(431))], sail = buffer(boat()), empty = gl.createVertexArray();
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, G, G, 0, gl.RGBA, gl.FLOAT, field);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const tops = window.ISLAND_TOPS.map(hex), deep = hex(window.ISLAND_DEEP);
    const glow = new Float32Array(['shore', 'press', 'harbour', 'reservoir', 'village', 'camp', 'arivom', 'fuel', 'medi'].flatMap(k => [PLACES[k].x, PLACES[k].z, k === 'harbour' ? .7 : .42]));
    // [x, height, z, scale, sway]
    const CLOUDS = [[.2, 2.5, -.5, 1.15, 0], [1.5, 2.72, -.9, 1, 1], [.5, 2.95, -1.5, 1.2, 2], [1.2, 2.45, -2.1, 1, 3], [-.3, 2.7, -1.7, .85, 4]];

    let M = new Float32Array(16), boatY = -1, W = 1, H = 1;
    const api = {
      places: PLACES, trailAt, step: STEP,
      render(cam, time, night, trail, maxDpr) {
        const dpr = Math.min(devicePixelRatio || 1, maxDpr); W = canvas.clientWidth; H = canvas.clientHeight;
        const w = Math.round(W * dpr), h = Math.round(H * dpr);
        if (!w || !h) return;
        if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
        const ce = Math.cos(cam.el), se = Math.sin(cam.el), ca = Math.cos(cam.az), sa = Math.sin(cam.az);
        const b = [sa * ce, se, ca * ce], r = [ca, 0, -sa], u = [-sa * se, ce, -ca * se], e = [cam.x + b[0] * cam.d, cam.y + b[1] * cam.d, cam.z + b[2] * cam.d], D = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
        const view = [r[0], u[0], b[0], 0, r[1], u[1], b[1], 0, r[2], u[2], b[2], 0, -D(r, e), -D(u, e), -D(b, e), 1];
        const F = 1 / Math.tan(.262), n = 1, fr = 90;
        M = mul([F * h / w, 0, 0, 0, 0, F, 0, 0, -cam.ox, -cam.oy, (fr + n) / (n - fr), -1, 0, 0, 2 * fr * n / (n - fr), 0], view);

        gl.viewport(0, 0, w, h); gl.enable(gl.DEPTH_TEST);
        const N = deep.map((v, i) => v + (v * [.17, .27, .44][i] + [.005, .012, .03][i] - v) * night);
        gl.clearColor(N[0], N[1], N[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        const lh = PLACES.lighthouse, ang = time * .5;
        const common = P => { gl.useProgram(P.p); gl.uniformMatrix4fv(P.U.uM, false, M); gl.uniform1f(P.U.uNight, night); gl.uniform3fv(P.U.uGlow, glow); gl.uniform4f(P.U.uBeam, lh.x, lh.z, Math.cos(ang), Math.sin(ang)); };
        common(mesh);
        const put = (m, x, y, z, a, s) => { gl.uniform4f(mesh.U.uAt, x, y, z, a); gl.uniform1f(mesh.U.uS, s); gl.bindVertexArray(m.vao); gl.drawArrays(gl.TRIANGLES, 0, m.n); };
        solid.forEach(m => put(m, 0, 0, 0, 0, 1));
        CLOUDS.forEach((c, i) => put(clouds[i % 3], c[0] + Math.sin(time * .16 + c[4] * 2) * .28, c[1], c[2] + Math.cos(time * .12 + c[4]) * .1, c[4] * .35, c[3]));
        const t = time * .045 + 1.1, bx = Math.cos(t) * 9.2, bz = Math.sin(t) * 7.6, by = Math.abs(bx) > 9.9 ? (LOW - 1) * STEP : ground(bx, bz);
        boatY += (by - boatY) * .06; put(sail, bx, boatY + Math.sin(time * 1.4) * .015, bz, -t - 1.571, 1);
        common(top); gl.uniform1f(top.U.uTrail, trail); gl.bindVertexArray(empty); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
        for (let l = HIGH; l >= LOW; l--) { gl.uniform1f(top.U.uL, l); gl.uniform1f(top.U.uY, l * STEP); gl.uniform3fv(top.U.uC, tops[l - LOW]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
        gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
      },
      project(x, y, z) { const q = i => M[i] * x + M[4 + i] * y + M[8 + i] * z + M[12 + i], w = q(3); return [(q(0) / w * .5 + .5) * W, (.5 - q(1) / w * .5) * H]; }
    };
    return api;
  };

  // Layer colours, from the deepest sea layer to the summit.
  window.ISLAND_DEEP = '#0d5666';
  window.ISLAND_TOPS = ['#126677', '#1a7c89', '#2f979b', '#62b7ad', '#f3dda6', '#c5d183', '#9fc26d', '#7db163', '#5f9f5c', '#4b8d57', '#8fa257', '#c9ab59', '#d98f4e', '#c96f48', '#a9553f', '#cdb5a0', '#e9dfd3', '#ffffff'];
  window.ISLAND_SIDES = window.ISLAND_TOPS.map(h => '#' + hex(h).map((v, i) => Math.round(v * 255 * [.8, .84, .88][i]).toString(16).padStart(2, '0')).join(''));
})();
