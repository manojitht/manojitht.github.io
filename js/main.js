(function () {
  const root = document.documentElement, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* machine or human vision */
  const mode = $('#mode'), name = () => { mode.textContent = root.dataset.theme === 'dark' ? 'Human vision' : 'Machine vision'; };
  mode.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'; name();
    try { localStorage.setItem('vision', root.dataset.theme); } catch (e) {}
    document.dispatchEvent(new Event('themechange'));
  }); name();

  /* startup: once per visit, and any input skips it */
  const boot = $('#boot'), SKIP = ['pointerdown', 'keydown', 'wheel', 'touchstart'];
  const awake = () => { root.classList.remove('booting'); boot.hidden = true; SKIP.forEach(n => removeEventListener(n, awake)); };
  if (root.classList.contains('booting')) {
    SKIP.forEach(n => addEventListener(n, awake, { passive: true })); setTimeout(awake, 1900);
    try { sessionStorage.setItem('booted', '1'); } catch (e) {}
  } else boot.hidden = true;

  /* opening scan, then lock */
  const hero = $('.hero'), slot = $('#portrait'), photo = $('#portrait img');
  const lock = () => hero.classList.add('locked');
  const cool = (v, on) => { root.classList.toggle('hunter', !on); if (v) v.cold = on ? 1 : 0; document.dispatchEvent(new Event('themechange')); };
  photo.decode().then(() => {
    const v = window.createVision($('#vision'), photo, slot, still);
    if (!v) { cool(null, true); return lock(); }
    hero.classList.add('live'); v.onlost = () => { hero.classList.remove('live'); cool(null, true); hero.classList.add('read'); };
    hero.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') v.look(e.clientX, e.clientY); });
    hero.addEventListener('pointerleave', () => v.look(-1, -1));
    const takeover = root.classList.contains('hunter'); if (!takeover) v.cold = 1;
    if (still) return lock();
    /* the pattern is on the face first; the scan wipes it; then the tag and the readouts arrive, and blue takes over */
    let spent = root.classList.contains('booting') ? -2300 : -1300, before = 0;
    (function f(now) {
      spent += Math.min(50, now - (before || now)); before = now; const t = Math.min(1, Math.max(0, spent / 1700)); v.scan = t; hero.style.setProperty('--s', t.toFixed(3));
      if (spent > -1250) hero.classList.add('mapped');
      if (t < 1) return requestAnimationFrame(f);
      hero.classList.add('read'); lock();
      if (takeover) { setTimeout(cool, 900, v, true); setTimeout(cool, 1170, v, false); setTimeout(cool, 1570, v, true); }   // red fights back once, then blue holds
    })(performance.now());
  }).catch(() => { cool(null, true); lock(); });

  /* true readouts: Colombo time, pointer position, place on the page */
  const clock = $('#clock'), fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Colombo', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const tick = () => { clock.textContent = fmt.format(new Date()); }; tick(); setInterval(tick, 1000);
  const aim = $('#aim'), pad = n => String(Math.round(n)).padStart(4, '0');
  hero.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') aim.textContent = `X ${pad(e.clientX)}  Y ${pad(e.clientY)}`; });
  const gauge = $('.gauge'), eye = $('.eye'), end = $('#contact'); let shut = 0;
  const move = () => {
    const p = Math.min(1, scrollY / Math.max(1, root.scrollHeight - innerHeight)); gauge.style.setProperty('--p', p.toFixed(4)); gauge.firstElementChild.textContent = Math.round(p * 100);
    const seen = innerHeight - end.getBoundingClientRect().top; eye.style.setProperty('--open', still || shut ? (shut ? .04 : 1) : Math.min(1, Math.max(.04, seen / innerHeight * 1.7 - .35)).toFixed(3));
  };
  addEventListener('scroll', move, { passive: true }); addEventListener('resize', move); move();

  /* current section in the nav */
  const links = $$('.top nav a'), spy = new IntersectionObserver(es => es.forEach(e => {
    const a = links.find(l => l.hash === '#' + e.target.id); if (e.isIntersecting) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
  }), { rootMargin: '-45% 0px -54% 0px' }); links.forEach(l => spy.observe($(l.hash)));

  /* skills: a callout and its part light up together */
  $$('[data-skill]').forEach(c => { const g = $$(`[data-part="${c.dataset.skill}"]`); ['pointerenter', 'pointerleave'].forEach((n, i) => { c.addEventListener(n, () => { c.classList.toggle('on', !i); g.forEach(x => x.classList.toggle('on', !i)); }); g.forEach(x => x.addEventListener(n, () => { c.classList.toggle('on', !i); g.forEach(y => y.classList.toggle('on', !i)); })); }); });

  /* certificates */
  const viewer = $('#viewer'), img = $('#viewer-img');
  $$('[data-cert]').forEach(b => b.addEventListener('click', () => {
    img.src = 'assets/certs/' + b.dataset.cert + '.webp'; img.alt = 'Certificate: ' + b.firstChild.textContent.trim();
    img.decode().catch(() => {}).then(() => { if (!viewer.open) viewer.showModal(); });
  }));
  viewer.addEventListener('click', e => { if (e.target === viewer) viewer.close(); });

  /* replies: arrow keys move through the list */
  const replies = $$('#replies a, #replies button');
  replies.forEach(r => r.addEventListener('click', () => { clearTimeout(shut); shut = setTimeout(() => { shut = 0; move(); }, 1300); move(); }));   // the eye closes, then opens again
  replies.forEach((r, i) => r.addEventListener('keydown', e => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); replies[(i + d + replies.length) % replies.length].focus(); } }));
  const copy = $('#copy'), said = copy.textContent;
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(copy.dataset.copy); copy.textContent = 'Address copied'; } catch (e) { copy.textContent = 'Couldn’t copy'; }
    setTimeout(() => { copy.textContent = said; }, 1800);
  });
})();
