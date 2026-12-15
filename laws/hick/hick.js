// Hick's law test. Shows 2, 4 or 8 tenor options and asks for one.
// Measures the time from the options appearing to the tap, then fits
// T = a + b * log2(n + 1) to the median time for each n and plots it.
(() => {
  const $ = s => document.querySelector(s);
  const t = (k, v) => window.i18n.t(k, v);
  const NS = [2, 4, 8];
  const EACH = 4;
  const POOL = [1, 2, 3, 4, 6, 9, 12, 18, 24]; // tenor in months

  const phone = $('#phone'), go = $('#go'), chips = $('#chips'), ask = $('#ask'), status = $('#status'), prog = $('#prog');
  let trials = [], idx = -1, phase = 'idle', t0 = 0, cur = null, results = [], fit = null;

  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sec = v => (v / 1000).toLocaleString(window.i18n.lang === 'id' ? 'id-ID' : 'en-US', { minimumFractionDigits: 1, maximumFractionDigits: 2 });
  const fmt = v => Math.round(v).toLocaleString(window.i18n.lang === 'id' ? 'id-ID' : 'en-US');
  const tenor = m => t(m === 1 ? 'month1' : 'months', { n: m });
  const rp = v => 'Rp' + Math.round(v).toLocaleString('id-ID');
  const monthly = m => Math.round(2400000 * (1 + 0.0175 * m) / m / 1000) * 1000; // example flat rate, 1.75% a month
  const row = (m, tag) => `<li class="mi-opt" data-m="${m}" tabindex="0" role="button"><span class="ck"></span><span class="lb">${tenor(m)}</span><span class="n">${t('perMo', { v: rp(monthly(m)) })}</span></li>`;
  const median = a => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

  function setStatus() {
    status.textContent = phase === 'idle' ? t('idle')
      : phase === 'ready' ? t('tapStart', { n: idx + 1, total: trials.length })
      : phase === 'aim' ? t('tapTarget') : t('done');
    go.textContent = phase === 'ready' ? t('goTxt') : t('cta');
    go.classList.toggle('off', phase !== 'ready');
  }

  function start() {
    trials = shuffle(NS.flatMap(n => Array(EACH).fill(n)));
    idx = -1; results = [];
    phone.classList.add('live');
    $('#startBtn').hidden = true;
    $('.stage').scrollIntoView({ block: innerWidth <= 700 ? 'start' : 'center', behavior: reduced() ? 'auto' : 'smooth' });
    next();
  }

  function next() {
    idx++;
    prog.style.width = (idx / trials.length * 100) + '%';
    chips.innerHTML = ''; ask.textContent = ''; chips.classList.remove('idle');
    if (idx >= trials.length) return finish();
    phase = 'ready';
    // Placeholder rows while waiting for "Show options": blurred, text-free and always 4,
    // so they give away neither the tenors nor how many options are coming.
    chips.innerHTML = '<li class="hk-skel"><i></i><i></i></li>'.repeat(4);
    chips.classList.add('idle');
    setStatus();
  }

  function show(e) {
    const n = trials[idx];
    const opts = shuffle([...POOL]).slice(0, n).sort((a, b) => a - b);
    cur = { n, want: opts[Math.floor(Math.random() * n)] };
    ask.textContent = t('ask', { v: tenor(cur.want) });
    chips.innerHTML = opts.map(m => row(m)).join(''); chips.classList.remove('idle');
    phase = 'aim';
    t0 = e.timeStamp || performance.now();
    setStatus();
  }

  phone.addEventListener('pointerdown', e => {
    if (phase === 'ready' && e.target.closest('#go')) { e.preventDefault(); show(e); return; }
    if (phase !== 'aim') return;
    const chip = e.target.closest('.mi-opt');
    if (!chip) return;
    e.preventDefault();
    const ok = +chip.dataset.m === cur.want;
    results.push({ n: cur.n, rt: (e.timeStamp || performance.now()) - t0, ok });
    phase = 'wait';
    if (ok) chip.setAttribute('aria-selected', 'true'); else chip.classList.add('is-bad');
    setTimeout(next, ok ? 150 : 500);
  });
  $('#startBtn').addEventListener('click', start);
  $('#again').addEventListener('click', start);

  // Before and after the test: a sample screen with 4 common tenors.
  function preview() { chips.innerHTML = [1, 3, 6, 12].map(m => row(m)).join(''); chips.classList.add('idle'); }

  function finish() {
    phase = 'done';
    preview();
    phone.classList.remove('live');
    $('#startBtn').hidden = false;
    setStatus();
    const med = NS.map(n => { const rs = results.filter(r => r.n === n && r.ok).map(r => r.rt); return rs.length ? { n, x: Math.log2(n + 1), y: median(rs) } : null; }).filter(Boolean);
    fit = null;
    if (med.length >= 2) {
      const mx = med.reduce((s, p) => s + p.x, 0) / med.length, my = med.reduce((s, p) => s + p.y, 0) / med.length;
      let sxy = 0, sxx = 0; med.forEach(p => { sxy += (p.x - mx) * (p.y - my); sxx += (p.x - mx) ** 2; });
      const b = sxy / sxx;
      if (b > 0) fit = { a: my - b * mx, b };
    }
    $('#results').hidden = false;
    renderResults();
    $('#resH').focus({ preventScroll: true });
    $('#resH').scrollIntoView({ block: 'start', behavior: reduced() ? 'auto' : 'smooth' });
  }

  const medOf = n => { const rs = results.filter(r => r.n === n && r.ok).map(r => r.rt); return rs.length ? median(rs) : NaN; };

  function renderResults() {
    if (!results.length) return;
    const m2 = medOf(2), m8 = medOf(8), errs = results.filter(r => !r.ok).length;
    const pct = Math.round((m8 / m2 - 1) * 100);
    let s = pct >= 10 ? t('sum', { a: sec(m2), b: sec(m8), pct }) : pct >= 1 ? t('sumClose', { a: sec(m2), b: sec(m8) }) : t('sumNot');
    if (!isNaN(m8)) $('#results').dataset.share = t('shareScore', { b: sec(m8) });
    if (errs) s += ' ' + t('errs', { n: errs });
    $('#summary').textContent = s;
    $('#legend').innerHTML = `<span><i style="background:var(--s1);opacity:.4"></i>${t('lgTap')}</span><span><i style="background:var(--s1)"></i>${t('lgMed')}</span>`
      + (fit ? `<span><i class="ln"></i>${t('lgFit')}</span>` : '');
    renderChart();
    $('#fitNote').textContent = fit && NS.every(n => !isNaN(medOf(n))) ? t('fitOk', { s1: sec(medOf(4) - m2), s2: sec(m8 - medOf(4)) }) : t('fitBad');
  }

  function nice(v) { const p = 10 ** Math.floor(Math.log10(v)); const m = v / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p; }

  function renderChart() {
    const box = $('#chart'), W = Math.max(300, Math.round(box.clientWidth || 640)), H = W < 500 ? 240 : 300, L = 56, R = 16, T = 12, B = 44;
    const ok = results.filter(r => r.ok), top = Math.max(...ok.map(r => r.rt), 1);
    const yStep = nice(top / 4), yMax = yStep * Math.ceil(top / yStep), xMax = 9;
    const x = v => L + v / xMax * (W - L - R), y = v => H - B - v / yMax * (H - T - B);
    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${t('axX')} / ${t('axY')}">`;
    for (let v = 0; v <= yMax + 1e-9; v += yStep) s += `<line class="ax" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${sec(v)}</text>`;
    NS.forEach(n => { s += `<text x="${x(n)}" y="${H - B + 18}" text-anchor="middle">${n}</text>`; });
    s += `<text x="${(L + W - R) / 2}" y="${H - 4}" text-anchor="middle">${t('axX')}</text>`;
    s += `<text transform="translate(14 ${(T + H - B) / 2}) rotate(-90)" text-anchor="middle">${t('axY')}</text>`;
    if (fit) {
      let d = '';
      for (let n = 2; n <= 8.001; n += 0.25) d += (d ? 'L' : 'M') + x(n).toFixed(1) + ' ' + y(Math.max(0, Math.min(yMax, fit.a + fit.b * Math.log2(n + 1)))).toFixed(1);
      s += `<path class="fit" d="${d}"/>`;
    }
    ok.forEach(r => { s += `<circle r="4" cx="${x(r.n)}" cy="${y(r.rt)}" fill="var(--s1)" opacity=".4"/>`; });
    NS.forEach(n => {
      const m = medOf(n); if (isNaN(m)) return;
      const tip = t('tip', { n, ms: sec(m) });
      s += `<circle class="dot" tabindex="0" r="7" cx="${x(n)}" cy="${y(m)}" fill="var(--s1)" aria-label="${tip}"><title>${tip}</title></circle>`;
    });
    box.innerHTML = s + '</svg>';
  }

  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => phase === 'done' && results.length && renderChart(), 150); });
  document.addEventListener('langchange', () => {
    setStatus(); renderResults();
    if (phase === 'aim' || chips.classList.contains('idle')) { if (phase === 'aim') ask.textContent = t('ask', { v: tenor(cur.want) }); chips.querySelectorAll('.mi-opt').forEach(c => { c.querySelector('.lb').textContent = tenor(+c.dataset.m); c.querySelector('.n').textContent = t('perMo', { v: rp(monthly(+c.dataset.m)) }); }); }
  });
  preview();
  setStatus();
})();
