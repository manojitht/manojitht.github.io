/* Machine vision: draws the portrait as heat, edges and a scan line.
   createVision returns null without WebGL2, and the page then shows the photo with a CSS filter. */
window.createVision = function (canvas, photo, slot, still) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const VS = `#version 300 es
  void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0, 1); }`;
  const FS = `#version 300 es
  precision highp float;
  uniform sampler2D uTex; uniform vec2 uRes, uMouse; uniform vec4 uRect; uniform float uScan, uTime, uDpr, uHuman, uCold; out vec4 o;
  float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
  // explicit level of detail: implicit derivatives are undefined next to the early return, and some GPUs draw the photo's edges as lines
  vec2 tap(vec2 uv){ if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) return vec2(0); vec4 t = textureLod(uTex, uv, max(0., log2(800. / uRect.z))); return vec2(t.r * t.a, t.a); }
  float mass(vec2 uv){ vec2 t = tap(uv); return t.x + t.y * .55; }
  float edge(vec2 uv, float w){
    vec2 e = vec2(w) / vec2(800., 658.);
    float a = mass(uv + e * vec2(-1,-1)), b = mass(uv + e * vec2(0,-1)), c = mass(uv + e * vec2(1,-1)), d = mass(uv + e * vec2(-1,0)),
          f = mass(uv + e * vec2(1,0)), g = mass(uv + e * vec2(-1,1)), i = mass(uv + e * vec2(0,1)), j = mass(uv + e * vec2(1,1));
    return length(vec2(c + 2. * f + j - a - 2. * d - g, g + 2. * i + j - a - 2. * b - c));
  }
  vec3 heat(float l){ vec3 c = mix(vec3(.07,.008,.01), vec3(.50,.03,.025), smoothstep(.02, .38, l)); c = mix(c, vec3(1.,.20,.13), smoothstep(.34, .68, l)); return mix(c, vec3(1.,.86,.78), smoothstep(.68, 1., l)); }
  vec3 cold(float l){ vec3 c = mix(vec3(.036,.028,.012), vec3(.33,.20,.025), smoothstep(.02, .38, l)); c = mix(c, vec3(.91,.67,.17), smoothstep(.34, .72, l)); return mix(c, vec3(1.,.97,.87), smoothstep(.70, 1., l)); }
  void main(){
    vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y), uv = (p - uRect.xy) / uRect.zw;
    float near = uScan < 1. ? exp(-abs(uv.y - uScan) * 60.) : 0.;                 // the scan runs once, then the line is gone
    float row = floor(p.y / (6. * uDpr));
    uv.x += (h(vec2(row, floor(uTime * 14.))) - .5) * near * .10 * (1. - uHuman);               // the picture tears where it is being read
    vec2 t = tap(uv); float l = t.y > 0. ? t.x / max(t.y, .001) : 0., a = smoothstep(.2, .8, t.y);
    float e = smoothstep(.22, 1.1, edge(uv, 1.6)), read = step(uv.y, uScan);
    float d = length(p - uMouse) / uDpr, lens = (1. - smoothstep(92., 94., d)) * step(0., uMouse.x), ring = smoothstep(2.4, .8, abs(d - 93.)) * step(0., uMouse.x);
    vec2 q = (uv - vec2(.5, .42)) * vec2(1.2, 1.);
    // machine
    vec3 tint = mix(vec3(1.,.33,.22), vec3(.95,.73,.24), uCold);
    vec3 bg = mix(mix(vec3(.040,.014,.016), vec3(.038,.034,.024), uCold), mix(vec3(.30,.024,.018), vec3(.24,.165,.035), uCold), exp(-dot(q, q) * 3.4));
    vec3 wire = bg * .55 + tint * e;
    vec3 seen = mix(bg, mix(heat(pow(l, .88)), cold(pow(l, .92)), uCold) + tint * e * .16, a);
    vec3 m = mix(wire, seen, read * (1. - lens));
    m += mix(tint, vec3(1.,.25,.18), uCold) * near * .55 * step(0., uv.y) + tint * ring * .8;
    m *= .90 + .10 * sin(p.y * 2.0944 / uDpr); m += (h(p + uTime) - .5) * .028;
    // human
    vec3 hb = mix(vec3(.875,.898,.914), vec3(.96,.97,.976), exp(-dot(q, q) * 3.)), hs = mix(hb, vec3(pow(l, .95)), a);
    vec3 n = mix(hs, mix(vec3(.95), vec3(.50,.35,.02), e), lens * .96); n = mix(n, vec3(.50,.35,.02), ring);
    n = mix(n, vec3(.89,.65,.14), exp(-abs(uv.y - uScan) * 220.) * step(.001, uScan) * step(uScan, .999));
    o = vec4(mix(m, n, uHuman), 1);
  }`;
  const prog = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(prog, x); }
  gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog); gl.bindVertexArray(gl.createVertexArray());
  const u = n => gl.getUniformLocation(prog, n), U = {}; for (const n of ['uRes', 'uMouse', 'uRect', 'uScan', 'uTime', 'uDpr', 'uHuman', 'uCold']) U[n] = u(n);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, photo); } catch (e) { return null; }   // blocked when opened from disk
  gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE);

  let scan = still ? 1 : 0, cold = still ? 1 : 0, mouse = [-1, -1], human = document.documentElement.dataset.theme === 'light' ? 1 : 0, raf = 0, on = false, dead = false, last = 0;
  function draw(now) {
    raf = 0; if (dead) return;
    const dpr = Math.min(devicePixelRatio || 1, 1.75), w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr); if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const goal = document.documentElement.dataset.theme === 'light' ? 1 : 0, dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    human = still ? goal : human + (goal - human) * Math.min(1, dt * 9);
    const c = canvas.getBoundingClientRect(), b = slot.getBoundingClientRect();
    gl.viewport(0, 0, w, h); gl.uniform2f(U.uRes, w, h); gl.uniform4f(U.uRect, (b.left - c.left) * dpr, (b.top - c.top) * dpr, b.width * dpr, b.height * dpr);
    gl.uniform2f(U.uMouse, mouse[0] < 0 ? -1e4 : (mouse[0] - c.left) * dpr, (mouse[1] - c.top) * dpr);
    gl.uniform1f(U.uScan, scan); gl.uniform1f(U.uCold, cold); gl.uniform1f(U.uTime, still ? 1 : now / 1000 % 1000); gl.uniform1f(U.uDpr, dpr); gl.uniform1f(U.uHuman, human);
    gl.drawArrays(gl.TRIANGLES, 0, 3); if (on && !still) wake();
  }
  const wake = () => { if (!raf && !dead) raf = requestAnimationFrame(draw); };
  new IntersectionObserver(e => { on = e[0].isIntersecting; if (on) wake(); }).observe(canvas); new ResizeObserver(wake).observe(canvas);
  document.addEventListener('themechange', wake);
  const api = { set scan(v) { scan = v; wake(); }, set cold(v) { cold = v; wake(); }, look(x, y) { mouse = [x, y]; wake(); }, onlost: null };
  canvas.addEventListener('webglcontextlost', () => { dead = true; if (api.onlost) api.onlost(); });
  return api;
};
