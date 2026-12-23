/* Résumé screening demo: weighted ranking, scored in parallel or in sequence. */
(function () {
  const list = document.getElementById('ranks');
  if (!list) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const SKILLS = [['Python and APIs', 70], ['LLM experience', 90], ['Cloud', 40], ['Leadership', 20]];
  const PEOPLE = [[92, 48, 70, 35], [60, 94, 52, 28], [74, 70, 88, 50], [55, 38, 62, 95], [84, 82, 34, 40], [40, 66, 95, 62], [68, 30, 45, 80], [78, 58, 60, 72]];
  const COST = [620, 940, 710, 560, 860, 780, 520, 690];           // milliseconds per résumé
  const weights = document.getElementById('weights'), note = document.getElementById('screen-note');
  const buttons = [document.getElementById('run-par'), document.getElementById('run-seq')];
  const ROW = 44; let running = false;

  const inputs = SKILLS.map(([name, v]) => {
    const l = document.createElement('label'), i = document.createElement('input');
    i.type = 'range'; i.min = 0; i.max = 100; i.value = v; l.append(name, i); weights.append(l);
    i.addEventListener('input', () => { if (!running) rank(); });
    return i;
  });
  const rows = PEOPLE.map((p, i) => {
    const li = document.createElement('li');
    li.innerHTML = `<span class="n"></span><span>Candidate ${'ABCDEFGH'[i]}</span><span class="bar"><i></i></span><span class="s"></span>`;
    list.append(li);
    return { li, p, n: li.querySelector('.n'), bar: li.querySelector('i'), s: li.querySelector('.s') };
  });
  list.style.height = rows.length * ROW + 'px';

  const score = p => { const w = inputs.map(i => +i.value), t = w.reduce((a, b) => a + b, 0); return t ? p.reduce((a, v, i) => a + v * w[i], 0) / t : 0; };
  const show = (r, v) => { r.bar.style.transform = `scaleX(${v / 100})`; r.s.textContent = Math.round(v); };
  function rank() {
    rows.map(r => ({ r, v: score(r.p) })).sort((a, b) => b.v - a.v).forEach(({ r, v }, i) => {
      show(r, v); r.n.textContent = i + 1;
      r.li.style.transform = `translateY(${i * ROW}px)`;
      r.li.classList.toggle('top3', i < 3 && v > 0);
      list.append(r.li);                                            // keep reading order right
    });
  }
  function run(parallel) {
    if (running) return;
    const sum = COST.reduce((a, b) => a + b, 0), total = parallel ? Math.max(...COST) : sum;
    const done = () => {
      running = false; rank(); buttons.forEach(b => { b.disabled = false; });
      note.textContent = parallel ? `Eight résumés in ${(total / 1000).toFixed(1)} seconds. One by one takes ${(sum / 1000).toFixed(1)}.` : `Eight résumés in ${(total / 1000).toFixed(1)} seconds. All at once takes ${(Math.max(...COST) / 1000).toFixed(1)}.`;
    };
    if (still.matches) return done();
    running = true; buttons.forEach(b => { b.disabled = true; });
    note.textContent = parallel ? 'Scoring all eight at once.' : 'Scoring one by one.';
    let acc = 0; const from = COST.map(c => { const s = parallel ? 0 : acc; acc += c; return s; });
    rows.forEach((r, i) => { r.li.style.transform = `translateY(${i * ROW}px)`; r.n.textContent = ''; r.li.classList.remove('top3'); });
    const t0 = performance.now();
    (function f(now) {
      const t = Math.max(0, now - t0);
      rows.forEach((r, i) => { const q = Math.min(1, Math.max(0, (t - from[i]) / COST[i])); show(r, score(r.p) * q); if (!q) r.s.textContent = ''; });
      t < total ? requestAnimationFrame(f) : done();
    })(t0);
  }
  buttons[0].addEventListener('click', () => run(true));
  buttons[1].addEventListener('click', () => run(false));
  rank();
})();
