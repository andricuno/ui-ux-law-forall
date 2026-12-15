// Peak-end rule. Two progress bars. Check S is shorter but stalls at the end.
// Check L is longer but speeds up at the end. The user picks the one that felt shorter.
(() => {
  const $ = s => document.querySelector(s);
  const t = (k, v) => window.i18n.t(k, v);
  // p(x): progress for x in 0..1 of the duration
  const RUNS = {
    S: { ms: 6000, p: x => x < .5 ? .9 * (1 - (1 - x / .5) ** 2) : .9 + .1 * ((x - .5) / .5) ** 3 }, // fast start, crawls at the end
    L: { ms: 7500, p: x => x ** 2.2 }                                                               // slow start, fast end
  };
  const phone = $('#phone'), go = $('#go'), bar = $('#pbar'), pct = $('#ppct'), pname = $('#pname'), q = $('#q'), rate = $('#rate'), status = $('#status'), prog = $('#prog');
  let order = [], idx = -1, phase = 'idle', pick = null, raf = 0;
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sec = v => (v / 1000).toLocaleString(window.i18n.lang === 'id' ? 'id-ID' : 'en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  function setStatus() {
    status.textContent = t({ idle: 'idle', ready: 'ready', run: 'run', pick: 'pickS', done: 'done' }[phase], { n: idx + 1 });
    go.hidden = phase === 'run' || phase === 'pick';
    go.textContent = t(phase === 'ready' ? 'goN' : 'goTxt', { n: idx + 1 });
    go.classList.toggle('off', phase !== 'ready');
    rate.hidden = phase !== 'pick';
    q.textContent = phase === 'pick' ? t('q') : '';
    pname.textContent = idx >= 0 && idx < 2 ? t('pick' + (idx + 1)) : '';
  }
  function setBar(v) { bar.style.width = (v * 100) + '%'; pct.textContent = Math.round(v * 100) + '%'; }
  function start() {
    order = Math.random() < .5 ? ['S', 'L'] : ['L', 'S']; idx = -1; pick = null;
    $('#startBtn').hidden = true;
    $('.stage').scrollIntoView({ block: innerWidth <= 700 ? 'start' : 'center', behavior: reduced() ? 'auto' : 'smooth' });
    next();
  }
  function next() {
    idx++; prog.style.width = (idx / 3 * 100) + '%'; setBar(0);
    if (idx >= 2) { phase = 'pick'; idx = 2; setBar(1); return setStatus(); }
    phase = 'ready'; setStatus();
  }
  function run() {
    const r = RUNS[order[idx]], t0 = performance.now();
    phase = 'run'; setStatus();
    const step = now => {
      const x = Math.min(1, (now - t0) / r.ms); setBar(r.p(x));
      if (x < 1) raf = requestAnimationFrame(step); else setTimeout(next, 600);
    };
    raf = requestAnimationFrame(step);
  }
  phone.addEventListener('pointerdown', e => {
    if (phase === 'ready' && e.target.closest('#go')) { e.preventDefault(); run(); }
    else if (phase === 'pick') { const b = e.target.closest('[data-r]'); if (!b) return; e.preventDefault(); pick = +b.dataset.r; finish(); }
  });
  $('#startBtn').addEventListener('click', start);
  $('#again').addEventListener('click', start);

  function finish() {
    phase = 'done'; prog.style.width = '100%'; $('#startBtn').hidden = false; setStatus();
    $('#results').hidden = false; render();
    $('#resH').focus({ preventScroll: true });
    $('#resH').scrollIntoView({ block: 'start', behavior: reduced() ? 'auto' : 'smooth' });
  }
  function render() {
    if (pick === null) return;
    const iL = order.indexOf('L'), iS = order.indexOf('S'), fooled = pick === iL;
    $('#summary').textContent = t('sum', { l: iL + 1, s: iS + 1, d: sec(RUNS.L.ms - RUNS.S.ms) }) + ' ' + t(fooled ? 'sumYes' : 'sumNo', { p: pick + 1 });
    $('#results').dataset.share = t(fooled ? 'shareYes' : 'shareNo');
    renderBars($('#chart'), [0, 1].map(i => ({ label: t('pick' + (i + 1)), value: RUNS[order[i]].ms, color: order[i] === 'L' ? 'var(--s1)' : 'var(--s2)', text: t('sv', { v: sec(RUNS[order[i]].ms) }) + (pick === i ? ' ✓' : '') })),
      { max: 10000, step: 2000, fmt: v => sec(v), axis: t('axX') });
  }
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => phase === 'done' && render(), 150); });
  document.addEventListener('langchange', () => { setStatus(); if (phase === 'done') render(); });
  setStatus();
})();
