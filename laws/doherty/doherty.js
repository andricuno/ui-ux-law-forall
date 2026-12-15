// Doherty threshold. The balance appears after a fixed delay (100, 400, 1000 or 2500 ms).
// The user says if it felt instant or slow. The chart shows the share of "instant" per delay.
(() => {
  const $ = s => document.querySelector(s);
  const t = (k, v) => window.i18n.t(k, v);
  const DELAYS = [100, 400, 1000, 2500], EACH = 2;
  const phone = $('#phone'), go = $('#go'), bal = $('#bal'), q = $('#q'), rate = $('#rate'), status = $('#status'), prog = $('#prog');
  let trials = [], idx = -1, phase = 'idle', results = [], timer = 0;
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const MASK = 'Rp ••••••', AMOUNT = 'Rp2.450.000';

  function setStatus() {
    status.textContent = t({ idle: 'idle', ready: 'ready', wait: 'wait', rate: 'rateS', done: 'done' }[phase], { n: idx + 1, total: trials.length });
    go.hidden = phase !== 'ready' && phase !== 'idle' && phase !== 'done';
    go.classList.toggle('off', phase !== 'ready');
    rate.hidden = phase !== 'rate';
    q.textContent = phase === 'rate' ? t('q') : '';
  }
  function start() {
    trials = shuffle(DELAYS.flatMap(d => Array(EACH).fill(d))); idx = -1; results = [];
    $('#startBtn').hidden = true;
    $('.stage').scrollIntoView({ block: innerWidth <= 700 ? 'start' : 'center', behavior: reduced() ? 'auto' : 'smooth' });
    next();
  }
  function next() {
    idx++; prog.style.width = (idx / trials.length * 100) + '%';
    bal.textContent = MASK;
    if (idx >= trials.length) return finish();
    phase = 'ready'; setStatus();
  }
  phone.addEventListener('pointerdown', e => {
    if (phase === 'ready' && e.target.closest('#go')) {
      e.preventDefault();
      phase = 'wait'; setStatus();
      bal.innerHTML = '<span class="mi-spin" aria-hidden="true"></span>';
      timer = setTimeout(() => { bal.textContent = AMOUNT; phase = 'rate'; setStatus(); }, trials[idx]);
    } else if (phase === 'rate') {
      const b = e.target.closest('[data-r]'); if (!b) return;
      e.preventDefault();
      results.push({ d: trials[idx], fast: b.dataset.r === '1' });
      phase = 'gap'; setTimeout(next, 300);
    }
  });
  $('#startBtn').addEventListener('click', start);
  $('#again').addEventListener('click', start);

  function finish() {
    phase = 'done'; $('#startBtn').hidden = false; setStatus();
    $('#results').hidden = false; render();
    $('#resH').focus({ preventScroll: true });
    $('#resH').scrollIntoView({ block: 'start', behavior: reduced() ? 'auto' : 'smooth' });
  }
  const pct = f => { const rs = results.filter(f); return rs.length ? Math.round(rs.filter(r => r.fast).length / rs.length * 100) : 0; };
  function render() {
    if (!results.length) return;
    const under = pct(r => r.d <= 400), over = pct(r => r.d > 400);
    $('#summary').textContent = t('sum', { a: under, b: over }) + ' ' + t(under >= 75 && under > over ? 'sumYes' : 'sumNo');
    const slowAt = DELAYS.find(d => pct(r => r.d === d) < 50);
    $('#results').dataset.share = slowAt === DELAYS[0] ? t('shareAll') : slowAt ? t('shareAt', { v: (slowAt / 1000).toLocaleString(window.i18n.lang === 'id' ? 'id-ID' : 'en-US') }) : t('shareNone');
    renderBars($('#chart'), DELAYS.map(d => ({ label: t('ms', { v: (d / 1000).toLocaleString(window.i18n.lang === 'id' ? 'id-ID' : 'en-US') }), value: pct(r => r.d === d), color: d <= 400 ? 'var(--s1)' : 'var(--s2)', text: pct(r => r.d === d) + '%' })),
      { max: 100, step: 25, fmt: v => v + '%', axis: t('axX') });
  }
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => phase === 'done' && render(), 150); });
  document.addEventListener('langchange', () => { setStatus(); if (phase === 'done') render(); });
  setStatus();
})();
