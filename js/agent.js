/* Semantic cache demo. Similarity is genuinely computed, but from word overlap. */
(function () {
  const chips = document.getElementById('agent-chips');
  if (!chips) return;
  const $ = id => document.getElementById(id);
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const QA = [
    ['Which city had the most late parcels last week?', 'Leeds, with 212 late parcels. Bristol was next with 148.'],
    ['Where were deliveries most delayed last week?', 0],
    ['What age group orders most often?', 'Customers aged 25 to 34, who placed 38% of all orders.'],
    ['Which customers order most, by age?', 2],
    ['How many parcels were returned in May?', '1,306 parcels, or about 2% of everything sent that month.'],
    ['What was the total for May returns?', 4]
  ];
  const SAME = { where: 'city', deliveries: 'parcel', parcels: 'parcel', delayed: 'late', often: 'most', orders: 'order', returned: 'return', returns: 'return', many: 'count', total: 'count', group: 'age' };
  const SKIP = new Set('which what where had the were was in by for how of a is'.split(' '));
  const words = q => q.toLowerCase().match(/[a-z]+/g);
  const ideas = q => new Set(words(q).map(w => SAME[w] || (SKIP.has(w) ? '' : w)).filter(Boolean));
  const cos = (a, b) => [...a].filter(x => b.has(x)).length / Math.sqrt(a.size * b.size);
  const similar = (a, b) => .85 * cos(ideas(a), ideas(b)) + .15 * cos(new Set(words(a)), new Set(words(b)));

  const cache = []; let asked = 0, hits = 0, calls = 0, busy = false;
  const packet = $('packet');
  const wait = ms => new Promise(r => setTimeout(r, still.matches ? 0 : ms));

  function travel(id, from, to, ms) {
    const path = $(id);
    path.classList.add('on');
    if (still.matches || !path.getClientRects().length) return Promise.resolve();   // window closed: just finish
    return new Promise(done => {
      let t0;
      (function f(now) {
        if (!path.getClientRects().length) return done();
        t0 = t0 || now;
        const t = Math.min(1, (now - t0) / ms || 0), p = path.getPointAtLength(path.getTotalLength() * (from + (to - from) * t));
        packet.setAttribute('cx', p.x); packet.setAttribute('cy', p.y);
        t < 1 ? requestAnimationFrame(f) : done();
      })();
    });
  }
  const light = id => $(id).classList.add('on');

  async function ask(i) {
    if (busy) return; busy = true;
    const q = QA[i][0];
    [...chips.children].forEach((b, j) => { b.setAttribute('aria-pressed', j === i); b.disabled = true; });
    document.querySelectorAll('#agent .on').forEach(n => n.classList.remove('on'));
    $('agent-answer').textContent = ''; $('agent-trace').textContent = 'Checking the cache for a similar question.';
    asked++; $('t-asked').textContent = asked;
    light('n-q'); packet.classList.toggle('on', !still.matches);
    await travel('wire-in', 0, 1, 350); light('n-c'); await wait(350);

    let best = null, score = 0;
    for (const c of cache) { const s = similar(q, c.q); if (s > score) { score = s; best = c; } }
    let answer;
    if (best && score >= .75) {
      hits++; answer = best.answer;
      $('agent-trace').textContent = best.q === q ? 'Asked before, so no model call.' : `${Math.round(score * 100)}% match with “${best.q}” No model call.`;
      await travel('wire-hit', 0, 1, 350);
    } else {
      $('agent-trace').textContent = 'Nothing similar yet. Fetching records and calling the model.';
      const len = 387;                                            // length of the long wire, in drawing units
      await travel('wire-miss', 0, 98 / len, 450); light('n-r'); await wait(450);
      await travel('wire-miss', 98 / len, 214 / len, 450); light('n-m'); await wait(800);
      await travel('wire-miss', 214 / len, 1, 550);
      calls++; answer = typeof QA[i][1] === 'number' ? QA[QA[i][1]][1] : QA[i][1];
      cache.push({ q, answer });
      $('agent-trace').textContent = 'New question. The model answered it, and the answer is now cached.';
    }
    packet.classList.remove('on'); light('n-a');
    $('agent-answer').textContent = answer;
    $('t-hit').textContent = hits; $('t-call').textContent = calls;
    [...chips.children].forEach(b => { b.disabled = false; });
    busy = false;
  }

  QA.forEach(([q], i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = q; b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => ask(i));
    chips.append(b);
  });
})();
