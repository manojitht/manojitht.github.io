/* Case files: a card locks on under the pointer, then grows into a window.
   The address holds the open file, so links and the back button work. */
(function () {
  const box = document.getElementById('file'), body = document.getElementById('file-body'), count = document.getElementById('file-count');
  const files = [...box.querySelectorAll('.case')], still = matchMedia('(prefers-reduced-motion: reduce)');
  const cards = files.map(f => document.querySelector(`.card a[href="#${f.id}"]`).closest('.card'));
  const wanted = () => files.findIndex(f => '#' + f.id === location.hash);
  let leaving = false, now = -1;                                    // index of the open file, -1 when closed
  files.forEach(f => { f.hidden = true; });

  /* lock on under the mouse or keyboard focus */
  cards.forEach(card => {
    card.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { cards.forEach(c => c.classList.remove('aimed')); card.classList.add('aimed'); } });
    card.addEventListener('pointerleave', () => card.classList.remove('aimed'));
    const link = card.querySelector('a');
    link.addEventListener('focus', () => { if (link.matches(':focus-visible')) { cards.forEach(c => c.classList.remove('aimed')); card.classList.add('aimed'); } });
    link.addEventListener('blur', () => card.classList.remove('aimed'));
    link.addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault(); history.scrollRestoration = 'manual'; history.pushState({ file: true }, '', link.hash); sync();
    });
  });
  if (matchMedia('(hover: none)').matches) {                        // touch: lock on to the card in the middle of the screen
    const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('near', e.isIntersecting)), { rootMargin: '-49% 0px -50% 0px' });
    cards.forEach(c => io.observe(c));
  }

  function fill(i) {
    files.forEach((f, j) => { f.hidden = j !== i; });
    box.setAttribute('aria-labelledby', 't-' + files[i].id); count.textContent = `File ${i + 1} of ${files.length}`; body.scrollTop = 0;
  }
  function morph(from, to, change) {
    if (still.matches || !document.startViewTransition) return change();
    from.style.viewTransitionName = 'casefile';
    const t = document.startViewTransition(() => { from.style.viewTransitionName = ''; to.style.viewTransitionName = 'casefile'; change(); });
    t.ready.catch(() => {}); t.finished.finally(() => { to.style.viewTransitionName = ''; });
  }
  function sync(first) {
    const i = wanted(), was = now; if (i === was) return; now = i; leaving = false;
    if (i < 0) {
      const card = cards[was]; history.scrollRestoration = 'auto';
      return morph(box, card, () => { box.close(); card.scrollIntoView({ block: 'nearest', behavior: 'instant' }); card.querySelector('a').focus({ preventScroll: true }); });
    }
    if (was >= 0) return fill(i);
    const open = () => { fill(i); if (!box.open) box.showModal(); body.focus({ preventScroll: true }); };
    if (first === true) { cards[i].scrollIntoView({ block: 'center', behavior: 'instant' }); open(); } else morph(cards[i], box, open);
  }
  function close() {
    if (leaving || now < 0) return;
    if (history.state && history.state.file) { leaving = true; return history.back(); }
    history.replaceState(null, '', location.pathname + location.search); sync();
  }
  const step = d => { history.replaceState(history.state, '', '#' + files[(now + d + files.length) % files.length].id); sync(); };
  document.getElementById('file-prev').addEventListener('click', () => step(-1));
  document.getElementById('file-next').addEventListener('click', () => step(1));
  document.getElementById('file-close').addEventListener('click', close);
  box.addEventListener('click', e => { if (e.target === box) close(); });
  box.addEventListener('cancel', e => { e.preventDefault(); close(); });
  box.addEventListener('close', () => { if (now >= 0) close(); });  // the browser can force a second Esc through
  addEventListener('popstate', sync); sync(true);
})();
