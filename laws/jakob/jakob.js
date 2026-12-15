// Jakob's law test. The user types 6 PINs: 3 on a phone keypad (1 2 3 on top)
// and 3 on a calculator keypad (7 8 9 on top). Measures the time from
// "Show PIN" to the last correct digit, and counts wrong keys.
(() => {
  const $ = s => document.querySelector(s);
  const t = (k, v) => window.i18n.t(k, v);
  const LAYOUT = { phone: [1, 2, 3, 4, 5, 6, 7, 8, 9, null, 0, null], calc: [7, 8, 9, 4, 5, 6, 1, 2, 3, null, 0, null] };
  const COLOR = { phone: 'var(--s1)', calc: 'var(--s2)' };
  const EACH = 3;

  const phone = $('#phone'), go = $('#go'), keys = $('#keys'), pinEl = $('#pin'), dots = [...document.querySelectorAll('#dots span')];
  const status = $('#status'), prog = $('#prog');
  let trials = [], idx = -1, phase = 'idle', t0 = 0, pin = '', pos = 0, errs = 0, results = [];

  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sec = v => (v / 1000).toLocaleString(window.i18n.lang === 'id' ? 'id-ID' : 'en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const avg = (k, f = 'ms') => { const rs = results.filter(r => r.k === k); return rs.reduce((s, r) => s + r[f], 0) / rs.length; };
  const sum = (k, f) => results.filter(r => r.k === k).reduce((s, r) => s + r[f], 0);

  function setStatus() {
    status.textContent = phase === 'idle' ? t('idle')
      : phase === 'ready' ? t('ready', { n: idx + 1, total: trials.length, kp: t('kp_' + trials[idx]) })
      : phase === 'type' ? t('type') : t('done');
    go.hidden = phase !== 'ready';
  }
  const box = $('#dots');
  function paintDots() { dots.forEach((d, i) => { d.className = i < pos ? 'is-fill' : (i === pos && phase === 'type' ? 'is-cur' : ''); }); }

  function drawKeys(k) {
    keys.innerHTML = LAYOUT[k].map(d => d === null ? '<span></span>' : `<button type="button" class="jk-key num" data-d="${d}">${d}</button>`).join('');
  }

  function start() {
    const first = Math.random() < .5 ? 'phone' : 'calc', other = first === 'phone' ? 'calc' : 'phone';
    trials = Array.from({ length: EACH * 2 }, (_, i) => i % 2 ? other : first);
    idx = -1; results = [];
    phone.classList.add('live');
    $('#startBtn').hidden = true;
    $('.stage').scrollIntoView({ block: innerWidth <= 700 ? 'start' : 'center', behavior: reduced() ? 'auto' : 'smooth' });
    next();
  }

  function next() {
    idx++;
    prog.style.width = (idx / trials.length * 100) + '%';
    pinEl.textContent = ''; pos = 0; paintDots();
    if (idx >= trials.length) return finish();
    drawKeys(trials[idx]);
    keys.classList.remove('idle');
    keys.classList.add('off');
    phase = 'ready';
    setStatus();
  }

  function show(e) {
    keys.classList.remove('off');
    pin = Array.from({ length: 6 }, () => Math.floor(Math.random() * 10)).join('');
    pinEl.textContent = t('hint', { v: pin.split('').join(' ') });
    pos = 0; errs = 0;
    phase = 'type';
    paintDots();
    t0 = e.timeStamp || performance.now();
    setStatus();
  }

  phone.addEventListener('pointerdown', e => {
    if (phase === 'ready' && e.target.closest('#go')) { e.preventDefault(); show(e); return; }
    if (phase !== 'type') return;
    const key = e.target.closest('.jk-key');
    if (!key) return;
    e.preventDefault();
        if (key.dataset.d === pin[pos]) {
      pos++;
      paintDots();
      if (pos === 6) {
        results.push({ k: trials[idx], ms: (e.timeStamp || performance.now()) - t0, errs });
        phase = 'wait';
        setTimeout(next, 250);
      }
    } else {
      errs++;
      key.classList.add('bad');
      setTimeout(() => key.classList.remove('bad'), 300);
      box.classList.remove('mi-shake'); void box.offsetWidth;
      box.classList.add('mi-shake'); box.dataset.st = 'err';
      setTimeout(() => { box.classList.remove('mi-shake'); delete box.dataset.st; }, 320);
    }
  });
  $('#startBtn').addEventListener('click', start);
  $('#again').addEventListener('click', start);

  function preview() { drawKeys('phone'); keys.classList.remove('off'); keys.classList.add('idle'); }

  function finish() {
    phase = 'done';
    preview();
    phone.classList.remove('live');
    $('#startBtn').hidden = false;
    setStatus();
    $('#results').hidden = false;
    renderResults();
    $('#resH').focus({ preventScroll: true });
    $('#resH').scrollIntoView({ block: 'start', behavior: reduced() ? 'auto' : 'smooth' });
  }

  function renderResults() {
    if (results.length < 2) return;
    const p = avg('phone'), c = avg('calc');
    let s = t('sumBase', { p: sec(p), c: sec(c) }) + ' ';
    const pct = Math.round((c / p - 1) * 100);
    s += pct >= 10 ? t('sumSlow', { pct }) : pct >= 1 ? t('sumClose', { pct }) : t('sumNot');
    $('#results').dataset.share = t('shareScore', { p: sec(p), c: sec(c) });
    s += ' ' + t('sumErr', { p: sum('phone', 'errs'), c: sum('calc', 'errs') });
    $('#summary').textContent = s;
    renderChart();
  }

  // Two rows. A bar for the average time, and a dot for each PIN.
  function renderChart() {
    const box = $('#chart'), W = Math.max(300, Math.round(box.clientWidth || 640)), L = W < 500 ? 96 : 150, R = 24, row = 56, T = 8, H = T + row * 2 + 40;
    const top = Math.max(...results.map(r => r.ms)), step = top > 8000 ? 2000 : 1000, xMax = step * Math.ceil(top / step);
    const x = v => L + v / xMax * (W - L - R);
    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${t('axX')}">`;
    for (let v = 0; v <= xMax; v += step) s += `<line class="ax" x1="${x(v)}" x2="${x(v)}" y1="${T}" y2="${T + row * 2}"/><text x="${x(v)}" y="${T + row * 2 + 18}" text-anchor="middle">${sec(v)}</text>`;
    s += `<text x="${(L + W - R) / 2}" y="${H - 4}" text-anchor="middle">${t('axX')}</text>`;
    ['phone', 'calc'].forEach((k, i) => {
      const cy = T + row * i + row / 2, m = avg(k);
      s += `<text x="${L - 10}" y="${cy + 4}" text-anchor="end" style="fill:var(--ink)">${t('kp_' + k)}</text>`;
      s += `<rect x="${L}" y="${cy - 14}" width="${x(m) - L}" height="28" rx="4" fill="${COLOR[k]}" opacity=".85"><title>${t('tipAvg', { s: sec(m) })}</title></rect>`;
      results.filter(r => r.k === k).forEach(r => { s += `<circle r="5" cx="${x(r.ms)}" cy="${cy}" fill="var(--panel)" stroke="var(--ink)" stroke-width="2"><title>${t('tipOne', { s: sec(r.ms) })}</title></circle>`; });
    });
    box.innerHTML = s + '</svg>';
  }

  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => phase === 'done' && results.length && renderChart(), 150); });
  document.addEventListener('langchange', () => { setStatus(); renderResults(); if (phase === 'type') pinEl.textContent = t('hint', { v: pin.split('').join(' ') }); });
  preview();
  setStatus();
})();
