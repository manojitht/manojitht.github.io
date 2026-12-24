(function () {
  const root = document.documentElement, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* machine or human vision; the first switch to the machine plays its startup */
  const mode = $('#mode'), name = () => { mode.textContent = root.dataset.theme === 'dark' ? 'Human vision' : 'Machine vision'; };
  let wakeMachine = null;
  mode.addEventListener('click', () => {
    const dark = root.dataset.theme !== 'dark';
    if (dark && wakeMachine && !session('booted') && scrollY < innerHeight * .6) wakeMachine();
    root.dataset.theme = dark ? 'dark' : 'light'; name();
    try { localStorage.setItem('view', root.dataset.theme); } catch (e) {}
    document.dispatchEvent(new Event('themechange'));
  }); name();
  function session(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }

  /* startup lids: once per visit, and any input skips them */
  const boot = $('#boot'), SKIP = ['pointerdown', 'keydown', 'wheel', 'touchstart'];
  const awake = () => { root.classList.remove('booting'); boot.hidden = true; SKIP.forEach(n => removeEventListener(n, awake)); };
  const lids = () => {
    boot.hidden = false; root.classList.add('booting'); SKIP.forEach(n => addEventListener(n, awake, { passive: true })); setTimeout(awake, 1900);
    try { sessionStorage.setItem('booted', '1'); } catch (e) {}
  };
  if (root.classList.contains('booting')) lids(); else boot.hidden = true;

  /* opening scan, then lock */
  const hero = $('.hero'), slot = $('#portrait'), photo = $('#portrait img');
  let startTyping = () => {};
  const lock = () => { hero.classList.add('locked'); startTyping(); };
  const cool = (v, on) => { root.classList.toggle('hunter', !on); if (v) v.cold = on ? 1 : 0; document.dispatchEvent(new Event('themechange')); };
  photo.decode().then(() => {
    const v = window.createVision($('#vision'), photo, slot, still);
    if (!v) { cool(null, true); return lock(); }
    hero.classList.add('live'); v.onlost = () => { wakeMachine = null; hero.classList.remove('live'); cool(null, true); hero.classList.add('read'); lock(); };
    hero.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') v.look(e.clientX, e.clientY); });
    hero.addEventListener('pointerleave', () => v.look(-1, -1));
    if (still) { v.cold = 1; return lock(); }
    /* the pattern is on the face first; the scan wipes it; then the tag and the readouts arrive, and mustard takes over from red */
    let run = 0;
    const open = () => {
      const me = ++run, red = root.classList.contains('hunter'), later = (ms, on) => setTimeout(() => { if (me === run) cool(v, on); }, ms);
      let spent = root.classList.contains('booting') ? -2300 : -1300, before = 0;
      v.cold = red ? 0 : 1; hero.classList.remove('mapped', 'read', 'locked');
      (function f(now) {
        if (me !== run) return;
        spent += Math.min(50, now - (before || now)); before = now; const t = Math.min(1, Math.max(0, spent / 1700)); v.scan = t; hero.style.setProperty('--s', t.toFixed(3));
        if (spent > -1250) hero.classList.add('mapped');
        if (t < 1) return requestAnimationFrame(f);
        hero.classList.add('read'); lock();
        if (red) { later(900, true); later(1170, false); later(1570, true); }   // red fights back once, then mustard holds
      })(performance.now());
    };
    wakeMachine = () => { root.classList.add('hunter'); lids(); open(); };
    open();
  }).catch(() => { cool(null, true); lock(); });

  /* once the scan has locked, the name, role and introduction type themselves, one time per load.
     Screen readers get the full text straight away. */
  if (root.classList.contains('typing')) {
    const el = (c, t = '') => { const s = document.createElement('i'); s.className = c; s.textContent = t; return s; };
    const caret = el('caret'), pace = [60, 60, 32, 26];             // milliseconds per letter
    const lines = [...$$('h1 span'), $('.role'), $('.lede')].map(box => {
      const text = box.textContent, show = el('show'), typed = el('typed'), rest = el('rest', text);
      show.setAttribute('aria-hidden', 'true'); show.append(typed, rest); box.replaceChildren(el('sr', text), show);
      return { box, text, typed, rest };
    });
    root.classList.remove('typing');
    const type = i => {
      const { box, text, typed, rest } = lines[i], from = performance.now(); let n = 0; typed.after(caret);
      const step = now => {
        const want = Math.min(text.length, Math.max(0, Math.floor((now - from) / pace[i])));
        if (want !== n) { n = want; typed.textContent = text.slice(0, n); rest.textContent = text.slice(n); }
        if (n < text.length) return requestAnimationFrame(step);
        if (i + 1 < lines.length) { type(i + 1); box.textContent = text; }
        else { caret.classList.add('done'); setTimeout(() => { box.textContent = text; }, 2500); }
      };
      requestAnimationFrame(step);
    };
    let begun = false;
    startTyping = () => {
      if (begun) return; begun = true;
      new IntersectionObserver((es, io) => { if (es.some(e => e.isIntersecting)) { io.disconnect(); setTimeout(type, 350, 0); } }, { threshold: .2 }).observe($('.hero-text'));
    };
    setTimeout(startTyping, 8000);                                  // a slow portrait must not hold the name back
  }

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
  const blink = () => { clearTimeout(shut); shut = setTimeout(() => { shut = 0; move(); }, 1300); move(); };   // the eye closes, then opens again
  replies.forEach(r => r.addEventListener('click', blink));
  replies.forEach((r, i) => r.addEventListener('keydown', e => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); replies[(i + d + replies.length) % replies.length].focus(); } }));
  const copy = $('#copy'), copied = $('#copied'); let quiet = 0;
  copy.addEventListener('click', async () => {
    blink(); clearTimeout(quiet);
    try { await navigator.clipboard.writeText(copy.dataset.copy); copy.classList.add('ok'); copied.textContent = 'Copied'; } catch (e) { copied.textContent = 'Couldn’t copy'; }
    quiet = setTimeout(() => { copy.classList.remove('ok'); copied.textContent = ''; }, 1800);
  });
  $('#year').textContent = new Date().getFullYear();

  /* query form: delivered by Web3Forms, or handed to the visitor's email app until a key is set */
  const form = $('#query'), note = $('#query-note'), send = form.querySelector('.btn');
  const tell = (text, bad) => { note.textContent = text; note.classList.toggle('bad', !!bad); };
  form.addEventListener('submit', async e => {
    e.preventDefault(); if (send.disabled) return;
    const d = Object.fromEntries(new FormData(form)), blank = ['name', 'message'].find(k => !d[k].trim());
    if (blank) { form.elements[blank].focus(); return tell(`Please add your ${blank}.`, true); }
    if (!form.dataset.key) {
      location.href = `mailto:${copy.dataset.copy}?subject=${encodeURIComponent('Portfolio query from ' + d.name)}&body=${encodeURIComponent(d.message + '\n\n' + d.name + '\n' + d.email)}`;
      return tell('Your email app should open with this message ready to send.');
    }
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 15000);
    send.disabled = true; form.setAttribute('aria-busy', 'true'); tell('Sending your message.');
    try {
      const r = await fetch('https://api.web3forms.com/submit', {
        method: 'POST', signal: stop.signal, headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ access_key: form.dataset.key, subject: 'Portfolio query from ' + d.name, from_name: 'Portfolio website', name: d.name, email: d.email, message: d.message, botcheck: !!d.botcheck })
      });
      if (!r.ok || !(await r.json()).success) throw new Error(r.status);
      form.reset(); blink(); tell('Message received. I’ll reply to your email address.');
    } catch (err) {
      tell(err.message === '429' ? 'Too many messages right now. Please try again in a few minutes.' : 'Your message didn’t send, and it’s still here. Try again, or use my email address below.', true);
    }
    clearTimeout(timer); send.disabled = false; form.removeAttribute('aria-busy');
  });
})();
