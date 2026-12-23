/* Noise field: draws an image (or nothing) that dissolves into coloured static.
   level 0 = resolved, 1 = pure noise. The pointer adds local noise that heals. */
(function () {
  const VERT = `#version 300 es
  void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0, 1); }`;

  const FRAG = `#version 300 es
  precision highp float;
  uniform vec2 uRes; uniform float uCell, uLevel, uSeed; uniform vec3 uBg;
  uniform vec4 uRect; uniform bool uHasImage;
  uniform sampler2D uTrail, uTex;
  out vec4 o;
  vec3 h3(vec3 p){ p = fract(p * vec3(.1031,.1030,.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
  void main(){
    vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
    vec2 cell = floor(p / uCell), c = (cell + .5) * uCell;
    vec3 fixedR = h3(vec3(cell, 7.));
    float s = clamp(max(uLevel, texture(uTrail, c / uRes).r), 0., 1.);
    s = clamp(s + (fixedR.x - .5) * 1.2 * s * (1. - s), 0., 1.);
    vec3 eps = h3(vec3(cell, uSeed)) + h3(vec3(cell.yx + 91., uSeed + 3.)) - 1.;
    eps = mix(eps, vec3(dot(eps, vec3(.333))), .3);
    vec3 stat = clamp(.55 + eps * 1.05, 0., 1.);
    if (!uHasImage) { float a = smoothstep(fixedR.y * .85, fixedR.y * .85 + .15, s); o = vec4(stat * a, a); return; }
    vec3 x0 = uBg;
    vec2 uv = ((s > .015 ? c : p) - uRect.xy) / uRect.zw;
    vec2 g = 1. / vec2(textureSize(uTex, 0));
    if (all(greaterThan(uv, vec2(0))) && all(lessThan(uv, vec2(1)))) {
      vec4 t = s > .015 ? textureLod(uTex, uv, 1. + s * 5.) : textureLod(uTex, uv, max(0., log2(1. / (uRect.z * g.x))));
      x0 = mix(uBg, t.rgb, t.a);
    }
    float k = smoothstep(0., 1., s);
    o = vec4(clamp(mix(x0, stat, k) + eps * .55 * s * (1. - s), 0., 1.), 1.);
  }`;

  const GW = 80, GH = 48;

  function parse(c) {
    const m = c.trim().match(/^#(..)(..)(..)$/);
    return m ? m.slice(1).map(h => parseInt(h, 16) / 255) : [1, 1, 1];
  }

  window.createNoise = function (canvas, opts) {
    const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) return null;
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.useProgram(prog);
    gl.bindVertexArray(gl.createVertexArray());
    const U = {};
    for (const n of ['uRes', 'uCell', 'uLevel', 'uSeed', 'uBg', 'uRect', 'uHasImage', 'uTrail', 'uTex']) U[n] = gl.getUniformLocation(prog, n);
    gl.uniform1i(U.uTrail, 0); gl.uniform1i(U.uTex, 1);

    const trail = new Float32Array(GW * GH), bytes = new Uint8Array(GW * GH);
    function texture(unit, min) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
    texture(1, gl.LINEAR_MIPMAP_LINEAR);
    if (opts.image) {
      try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, opts.image); }
      catch (e) { return null; }           // image not readable, e.g. opened from disk
      gl.generateMipmap(gl.TEXTURE_2D);
    } else {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    }
    texture(0, gl.LINEAR);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);

    let level = 0, energy = 0, raf = 0, last = 0, visible = true, dead = false;

    function draw(now) {
      raf = 0;
      if (dead) return;
      const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
      energy = 0;
      const fade = Math.exp(-dt * 2.2);
      for (let i = 0; i < trail.length; i++) {
        trail[i] = trail[i] * fade - dt * .08;
        if (trail[i] < 0) trail[i] = 0;
        if (trail[i] > energy) energy = trail[i];
        bytes[i] = trail[i] * 255;
      }
      const dpr = Math.min(devicePixelRatio || 1, 2);
      const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
      if (!w || !h) return;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.activeTexture(gl.TEXTURE0);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, GW, GH, 0, gl.RED, gl.UNSIGNED_BYTE, bytes);
      gl.uniform2f(U.uRes, w, h);
      gl.uniform1f(U.uCell, Math.round((opts.cell || 4) * dpr));
      gl.uniform1f(U.uLevel, level);
      gl.uniform1f(U.uSeed, Math.floor(now / 90) % 512);
      gl.uniform3fv(U.uBg, parse(getComputedStyle(document.documentElement).getPropertyValue('--page')));
      gl.uniform1i(U.uHasImage, opts.image ? 1 : 0);
      if (opts.slot) {
        const a = canvas.getBoundingClientRect(), b = opts.slot.getBoundingClientRect();
        gl.uniform4f(U.uRect, (b.left - a.left) * dpr, (b.top - a.top) * dpr, b.width * dpr, b.height * dpr);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (visible && (level > 0 || energy > 0)) wake();
    }
    function wake() { if (!raf && !dead) raf = requestAnimationFrame(draw); }

    canvas.addEventListener('webglcontextlost', () => { dead = true; if (opts.onlost) opts.onlost(); });
    new IntersectionObserver(e => { visible = e[0].isIntersecting; if (visible) wake(); }).observe(canvas);
    new ResizeObserver(wake).observe(canvas);

    return {
      set level(v) { level = v; if (visible) wake(); },
      get level() { return level; },
      redraw: wake,
      stir(clientX, clientY, strength) {
        const r = canvas.getBoundingClientRect(), R = opts.radius || 100;
        const cx = clientX - r.left, cy = clientY - r.top;
        const sx = r.width / GW, sy = r.height / GH;
        const x0 = Math.max(0, Math.floor((cx - R) / sx)), x1 = Math.min(GW - 1, Math.ceil((cx + R) / sx));
        const y0 = Math.max(0, Math.floor((cy - R) / sy)), y1 = Math.min(GH - 1, Math.ceil((cy + R) / sy));
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const d = Math.hypot((x + .5) * sx - cx, (y + .5) * sy - cy) / R;
          if (d < 1) { const i = y * GW + x, v = (1 - d * d) * strength; trail[i] = Math.min(.95, Math.max(trail[i], trail[i] * .9 + v * .35)); }
        }
        wake();
      }
    };
  };
})();
