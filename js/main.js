(function () {
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = s => document.querySelector(s);
  let hero = null, contact = null;

  /* theme */
  $('#theme').addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('theme', root.dataset.theme); } catch (e) {}
    document.dispatchEvent(new Event('themechange'));
    if (hero) hero.redraw();
  });

  /* current section in the nav */
  const links = [...document.querySelectorAll('.top nav a')];
  const spy = new IntersectionObserver(es => es.forEach(e => {
    const a = links.find(l => l.hash === '#' + e.target.id);
    if (a) e.isIntersecting ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
  }), { rootMargin: '-45% 0px -54% 0px' });
  links.forEach(l => spy.observe($(l.hash)));

  /* certificates */
  const viewer = $('#viewer'), img = $('#viewer-img');
  document.querySelectorAll('[data-cert]').forEach(b => b.addEventListener('click', () => {
    img.src = 'assets/certs/' + b.dataset.cert + '.webp';
    img.alt = 'Certificate: ' + b.firstChild.textContent.trim();
    img.decode().catch(() => {}).then(() => { if (!viewer.open) viewer.showModal(); });
  }));
  viewer.addEventListener('click', e => { if (e.target === viewer) viewer.close(); });

  /* copy email */
  const copy = $('#copy');
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(copy.dataset.copy); copy.textContent = 'Copied'; }
    catch (e) { copy.textContent = 'Couldn’t copy'; }
    setTimeout(() => { copy.textContent = 'Copy email'; }, 1800);
  });

  /* name: each letter wanders in width and weight, then settles */
  const letters = [];
  document.querySelectorAll('[data-resolve]').forEach(el => {
    const wdth = +el.dataset.wdth, wght = +el.dataset.wght;
    const chars = [...el.textContent];
    el.textContent = '';
    chars.forEach(ch => { const i = document.createElement('i'); i.textContent = ch; el.append(i); letters.push({ i, wdth, wght, a: 0, b: 0 }); });
  });
  let lastSeed = -1;
  function setName(level, now) {
    const seed = Math.floor(now / 90);
    if (seed !== lastSeed || !level) {
      lastSeed = seed;
      letters.forEach(l => {
        l.a = Math.random(); l.b = Math.random();
        const wd = l.wdth + (62 + l.a * 63 - l.wdth) * level * .8, wg = l.wght + (100 + l.b * 800 - l.wght) * level;
        l.i.style.fontVariationSettings = `"wdth" ${wd.toFixed(1)}, "wght" ${wg.toFixed(0)}`;
      });
    }
  }

  if (still) return;

  /* hero */
  const section = $('.hero'), photo = $('#portrait img'), slider = $('#noise');
  let user = 0, opened = false, nameLoop = 0;
  function apply() {
    hero.level = user;
    cancelAnimationFrame(nameLoop);
    (function f(now) { setName(user * .8, now || performance.now()); if (user > 0) nameLoop = requestAnimationFrame(f); })(performance.now());
  }
  photo.decode().then(() => {
    hero = window.createNoise($('#hero-noise'), {
      image: photo, slot: $('#portrait'), cell: 4, radius: 120,
      onlost: () => { section.classList.remove('live'); $('#noise-control').hidden = true; }
    });
    if (!hero) return;
    hero.level = 1;
    section.classList.add('opening');
    $('#noise-control').hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => section.classList.add('live')));
    const t0 = performance.now(), STEPS = 24, MS = 2000;
    (function f(now) {
      if (opened) return;
      const t = Math.min(1, Math.max(0, (now - t0) / MS)), step = Math.floor(t * STEPS) / STEPS;
      const level = Math.pow(1 - step, 1.5);
      hero.level = level; setName(level * .8, now); slider.value = level * 100;
      if (level < .3) section.classList.remove('opening');
      if (t < 1) requestAnimationFrame(f); else opened = true;
    })(t0);
    slider.addEventListener('input', () => { opened = true; section.classList.remove('opening'); user = slider.value / 100; apply(); });
    section.addEventListener('pointermove', e => { if (opened) hero.stir(e.clientX, e.clientY, 1); });
  }).catch(() => {});

  /* contact: clears as it scrolls into view, once */
  const end = $('#contact');
  contact = window.createNoise($('#contact-noise'), { cell: 7, radius: 90 });
  if (contact) {
    contact.level = 1;
    new IntersectionObserver((es, io) => {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      (function f(now) {
        const t = Math.min(1, Math.max(0, (now - t0) / 1800));
        contact.level = Math.pow(1 - t, 1.4);
        if (t < 1) requestAnimationFrame(f);
      })(t0);
    }, { threshold: .3 }).observe(end);
  }
})();
