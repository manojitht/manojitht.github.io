(function () {
  const root = document.documentElement, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const rad = d => d * Math.PI / 180;

  /* theme */
  const themeBtn = $('#theme');
  let night = root.dataset.theme === 'dark' ? 1 : 0, wantNight = night;
  const nameTheme = () => { themeBtn.textContent = wantNight ? 'Day' : 'Night'; themeBtn.setAttribute('aria-label', wantNight ? 'Switch to day' : 'Switch to night'); };
  nameTheme();
  themeBtn.addEventListener('click', () => {
    wantNight = wantNight ? 0 : 1; root.dataset.theme = wantNight ? 'dark' : 'light';
    try { localStorage.setItem('theme', root.dataset.theme); } catch (e) {}
    nameTheme(); document.dispatchEvent(new Event('themechange'));
  });

  /* dialogs */
  const viewer = $('#viewer'), img = $('#viewer-img');
  $$('[data-open]').forEach(b => b.addEventListener('click', () => $('#' + b.dataset.open).showModal()));
  $$('[data-cert]').forEach(b => b.addEventListener('click', () => {
    img.src = 'assets/certs/' + b.dataset.cert + '.webp'; img.alt = 'Certificate: ' + b.firstChild.textContent.trim();
    img.decode().catch(() => {}).then(() => { if (!viewer.open) viewer.showModal(); });
  }));
  $$('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));

  const copy = $('#copy');
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(copy.dataset.copy); copy.textContent = 'Copied'; } catch (e) { copy.textContent = 'Couldn’t copy'; }
    setTimeout(() => { copy.textContent = 'Copy email'; }, 1800);
  });

  /* places on the map: [name, section, tools used there] */
  const MAP = {
    shore: ['Virtusa', 'shore', 'Python, JavaScript, Salesforce'],
    press: ['Innodata', 'press', 'Python, JavaScript, FastAPI, Laravel, React, MySQL, GPT, SonarQube'],
    harbour: ['Container packing', 'harbour', 'Python, FastAPI, React, Docker, AWS'],
    reservoir: ['Caching agent', 'reservoir', 'Python, FastAPI, MongoDB, Pinecone, Claude, Llama, LangChain, React, AWS'],
    village: ['Résumé ranking', 'village', 'Python, FastAPI, PostgreSQL, PGVector, Qwen, LangChain, AWS'],
    flags: ['Awards', 'flags', ''],
    camp: ['Colleagues', 'camp', ''],
    summit: ['LSEG', 'summit', ''],
    lighthouse: ['Contact', 'contact', ''],
    arivom: ['Arivom', 'islets', 'Python, Django, PostgreSQL, JavaScript, AWS'],
    fuel: ['Power Fuel', 'islets', 'Python, Django, MongoDB, Flutter, Firebase, AWS'],
    medi: ['Medi-App', 'islets', 'Firebase, React, AWS']
  };
  const uses = k => MAP[k][2] ? MAP[k][2].split(', ') : [];
  const labels = $('#labels'), tags = {};
  for (const k in MAP) { const a = document.createElement('a'); a.href = '#' + MAP[k][1]; a.textContent = MAP[k][0]; labels.append(a); tags[k] = a; }

  const kit = $('#kit'), kitNote = $('#kit-note');
  let picked = null;
  'Python, FastAPI, LangChain, Claude, GPT, Llama, Qwen, Pinecone, PGVector, PostgreSQL, MongoDB, MySQL, Django, Laravel, React, JavaScript, Docker, AWS, Firebase, Flutter, Salesforce, SonarQube'.split(', ').forEach(name => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = name; b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => {
      picked = picked === name ? null : name;
      [...kit.children].forEach(c => c.setAttribute('aria-pressed', c.textContent === picked));
      const hits = Object.keys(MAP).filter(k => picked && uses(k).includes(picked));
      for (const k in tags) tags[k].classList.toggle('hit', hits.includes(k));
      kitNote.textContent = picked ? `${picked}: ${hits.map(k => MAP[k][0]).join(', ')}.` : '';
    });
    kit.append(b);
  });

  /* camera stops, in page order: place, distance, compass angle, tilt */
  const STOPS = {
    top: { over: true, az: 0, el: 46 },
    shore: { d: 8, az: -28, el: 36 }, press: { d: 7.6, az: -8, el: 36 }, harbour: { d: 9, az: 22, el: 34 },
    reservoir: { d: 8.4, az: 48, el: 40 }, village: { d: 8.2, az: 78, el: 33 }, flags: { d: 8.4, az: 128, el: 33 },
    camp: { d: 7.8, az: 208, el: 37 }, summit: { d: 9.5, az: 322, el: 27 },
    toolkit: { over: true, az: 360, el: 50 }, islets: { d: 15, az: 378, el: 38, at: { x: 5.4, y: .2, z: 3.4 } }, contact: { place: 'lighthouse', d: 8.6, az: 334, el: 27 }
  };
  const stops = $$('.stop').map(node => ({ node, id: node.id, ...STOPS[node.id] }));
  const links = $$('.top nav a'), GROUP = { shore: 'shore', press: 'shore', harbour: 'harbour', reservoir: 'harbour', village: 'harbour', toolkit: 'toolkit', contact: 'contact' };
  let centres = [], narrow = false, progress = 0, current = -1;

  function measure() {
    narrow = matchMedia('(max-width: 60rem), (max-aspect-ratio: 1)').matches;
    centres = stops.map(s => {
      const r = (s.node.querySelector('.panel, .intro')).getBoundingClientRect(), top = r.top + scrollY;
      // first and last scroll positions at which the panel is comfortably in view
      const a = s.id === 'top' ? 0 : top - innerHeight * (narrow ? .62 : Math.max(.12, .5 - r.height / innerHeight / 2));
      return [a, Math.max(a, s.id === 'top' ? 0 : top + r.height - innerHeight * .8)];
    });
  }
  function where() {
    const y = scrollY;
    for (let i = 0; i < stops.length; i++) {
      if (y <= centres[i][1]) {
        if (y >= centres[i][0] || !i) return i;
        const a = centres[i - 1][1], t = (y - a) / Math.max(1, centres[i][0] - a);
        return i - 1 + Math.min(1, Math.max(0, t));
      }
    }
    return stops.length - 1;
  }
  /* links land where the panel is settled, not at the section's top edge */
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'); if (!a || a.classList.contains('skip')) return;
    const i = stops.findIndex(s => '#' + s.id === a.hash); if (i < 0) return;
    e.preventDefault(); measure();
    scrollTo({ top: Math.max(0, centres[i][0] + 2), behavior: still.matches ? 'auto' : 'smooth' });
    history.replaceState(null, '', a.hash);
    const h = stops[i].node.querySelector('h1, h2'); h.tabIndex = -1; h.style.outline = 'none'; h.focus({ preventScroll: true });
  });

  const canvas = $('#island');
  let isle = null;
  try { isle = window.createIsland(canvas); } catch (e) { console.error(e); }
  if (!isle) { root.classList.add('no-island'); }

  function pose(s) {
    const aspect = innerWidth / innerHeight, a = rad(s.az), e = rad(s.el);
    if (s.over) {
      const hero = s.id === 'top';
      return narrow ? { x: 0, y: 0, z: .3, d: Math.max(26, 31 / (aspect + .02)) * (hero ? .98 : 1.05), az: a, el: e, ox: 0, oy: hero ? -.08 : .42 }
        : { x: 0, y: 0, z: .3, d: Math.max(29, 46 / aspect), az: a, el: e, ox: .42, oy: -.03 };
    }
    const p = s.at || isle.places[s.place || s.id], y = s.at ? s.at.y : p.l * isle.step + .25;
    return narrow ? { x: p.x, y, z: p.z, d: s.d * Math.max(1.15, .72 / aspect), az: a, el: e, ox: 0, oy: .4 }
      : { x: p.x, y, z: p.z, d: s.d, az: a, el: e, ox: .3, oy: 0 };
  }
  const ease = t => { t = Math.min(1, Math.max(0, (t - .04) / .92)); return t * t * (3 - 2 * t); };

  function setCurrent(i) {
    if (i === current) return; current = i;
    const id = stops[i].id;
    links.forEach(l => l.hash === '#' + GROUP[id] ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current'));
  }

  const ptr = { x: 0, y: 0, sx: 0, sy: 0 };
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { ptr.x = e.clientX / innerWidth - .5; ptr.y = e.clientY / innerHeight - .5; } }, { passive: true });

  let last = 0, time = 0, skip = false, slow = 0, quality = 1.75, dirty = 2;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000 || 0);
    if (document.querySelector('dialog[open]')) { last = now; return; }
    const target = where(), quiet = still.matches;
    setCurrent(Math.round(target));
    if (!isle) return;
    const moving = Math.abs(target - progress) > .0004 || Math.abs(wantNight - night) > .004 || Math.abs(ptr.x - ptr.sx) + Math.abs(ptr.y - ptr.sy) > .002;
    if (quiet && !moving && !dirty) { last = now; return; }
    if (!moving && !dirty && (skip = !skip)) return;                     // ambient motion runs at half rate
    last = now; if (dirty) dirty--;
    // drop resolution on slower graphics
    if (moving && dt > .034) { if (++slow > 24 && quality > .8) { quality = Math.max(.8, quality - .35); slow = 0; } } else if (slow) slow -= .5;
    if (!quiet) time += dt;
    progress = quiet ? Math.round(target) : progress + (target - progress) * (1 - Math.exp(-dt * 5.5));
    night = quiet ? wantNight : night + (wantNight - night) * (1 - Math.exp(-dt * 4));
    ptr.sx += (ptr.x - ptr.sx) * (1 - Math.exp(-dt * 3)); ptr.sy += (ptr.y - ptr.sy) * (1 - Math.exp(-dt * 3));

    const i = Math.min(stops.length - 2, Math.floor(progress)), t = ease(progress - i), A = pose(stops[i]), B = pose(stops[i + 1]), cam = {};
    for (const k in A) cam[k] = A[k] + (B[k] - A[k]) * t;
    if (!A.over && Math.abs(A.d - B.d) < 6) cam.d += Math.sin(t * Math.PI) * 2.2;   // rise a little between stops
    if (!quiet) { cam.az -= ptr.sx * .1; cam.el += ptr.sy * .06; }

    const at = s => s.id === 'top' ? 0 : isle.trailAt[s.id] !== undefined && s.id !== 'contact' ? isle.trailAt[s.id] : 1;
    const a = at(stops[i]), b = at(stops[i + 1]);
    isle.render(cam, time, night, stops[i].id === 'top' ? b * t : a + (b - a) * t, quality);

    const near = Math.round(progress), on = !!stops[near].over && Math.abs(progress - near) < .12;
    const textRight = on ? stops[near].node.querySelector('.panel, .actions').getBoundingClientRect().right : 0;
    labels.classList.toggle('on', on); labels.classList.toggle('filter', !!picked && stops[near].id === 'toolkit');
    for (const k in tags) {
      const p = isle.places[k], lift = k === 'summit' ? 1.0 : k === 'lighthouse' ? 1.5 : 1.05, q = isle.project(p.x, p.l * isle.step + lift, p.z);
      if (!on) continue;
      const hide = narrow ? MAP[k][1] === 'islets' && !tags[k].classList.contains('hit') : q[0] < textRight + 50 || q[0] > innerWidth - 50;
      tags[k].style.visibility = hide ? 'hidden' : '';
      if (narrow) q[0] = Math.min(innerWidth - 62, Math.max(40, q[0]));
      tags[k].style.transform = `translate(${q[0].toFixed(1)}px, ${q[1].toFixed(1)}px) translate(-50%, -130%)`;
    }
  }
  const remeasure = () => { measure(); dirty = 2; };
  addEventListener('resize', remeasure); new ResizeObserver(remeasure).observe($('main'));
  document.addEventListener('visibilitychange', () => { last = 0; dirty = 2; });
  canvas.addEventListener('webglcontextlost', () => { isle = null; root.classList.add('no-island'); labels.classList.remove('on'); });
  measure(); progress = where();
  if (location.hash) { const i = stops.findIndex(s => '#' + s.id === location.hash); if (i > 0) { scrollTo({ top: centres[i][0] + 2, behavior: 'instant' }); progress = i; } }
  requestAnimationFrame(frame);
  window.islandReady = true;
})();
