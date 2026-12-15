// Fitts's law tap test. Measures time from the start circle to each target,
// counts misses, fits T = a + b * log2(D/W + 1), and plots the taps.
(() => {
  const $ = s => document.querySelector(s);
  const t = (k, v) => window.i18n.t(k, v);
  const CONDS = ['link', 'btn', 'chip', 'full'];
  const COLOR = { link: 'var(--s1)', btn: 'var(--s2)', chip: 'var(--s3)', full: 'var(--s4)' };
  const EACH = 3;
  const EX = { a: 200, b: 150 }; // example numbers before the user has data

  const phone = $('#phone'), go = $('#go'), status = $('#status'), prog = $('#prog');
  const targets = Object.fromEntries(CONDS.map(c => [c, phone.querySelector(`.tg[data-c="${c}"]`)]));
  const g24 = $('#g24'), g44 = $('#g44');

  let trials = [], idx = -1, phase = 'idle', t0 = 0, misses = 0, startPt = null;
  let results = [], fit = null, device = 'mouse';
  let pinned = null, hover = null, pressed = false; // results highlight state

  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const center = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; };
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const round = (v, d = 0) => Number(v.toFixed(d));
  const sec = v => (v / 1000).toLocaleString(window.i18n.lang === 'id' ? 'id-ID' : 'en-US', { minimumFractionDigits: 1, maximumFractionDigits: 2 });
  const dec = v => v.toLocaleString(window.i18n.lang === 'id' ? 'id-ID' : 'en-US', { maximumFractionDigits: 2 });
  const fmt = v => Math.round(v).toLocaleString(window.i18n.lang === 'id' ? 'id-ID' : 'en-US');

  function setStatus() {
    if (phase === 'idle') status.textContent = t('idle');
    else if (phase === 'ready') status.textContent = t('tapStart', { n: idx + 1, total: trials.length });
    else if (phase === 'aim') status.textContent = t('tapTarget');
    else status.textContent = t('done');
  }

  function hideTargets() {
    CONDS.forEach(c => targets[c].classList.remove('on'));
    g24.classList.remove('on'); g44.classList.remove('on');
  }

  function start() {
    trials = shuffle(CONDS.flatMap(c => Array(EACH).fill(c)));
    idx = -1; results = []; pinned = hover = null; pressed = false; paintHl();
    phone.classList.add('live');
    $('#startBtn').hidden = true;
    $('.stage').scrollIntoView({ block: innerWidth <= 700 ? 'start' : 'center', behavior: reduced() ? 'auto' : 'smooth' });
    next();
  }

  function next() {
    idx++;
    prog.style.width = (idx / trials.length * 100) + '%';
    hideTargets();
    if (idx >= trials.length) return finish();
    phase = 'ready';
    go.classList.add('on');
    setStatus();
  }

  function aim(e) {
    startPt = center(go);
    go.classList.remove('on');
    const el = targets[trials[idx]];
    el.classList.add('on');
    placeGuides(el);
    misses = 0;
    phase = 'aim';
    t0 = e.timeStamp || performance.now();
    setStatus();
  }

  function placeGuides(el) {
    const p = phone.getBoundingClientRect(), c = center(el);
    const bw = parseFloat(getComputedStyle(phone).borderLeftWidth) || 0;
    [[g24, 24], [g44, 44]].forEach(([g, s]) => {
      g.style.width = g.style.height = s + 'px';
      g.style.left = (c.x - p.left - bw - s / 2) + 'px';
      g.style.top = (c.y - p.top - bw - s / 2) + 'px';
      g.classList.add('on');
    });
  }

  function hit(e, el) {
    const mt = (e.timeStamp || performance.now()) - t0;
    const c = center(el);
    const D = Math.hypot(c.x - startPt.x, c.y - startPt.y);
    const W = Math.min(c.w, c.h);
    device = e.pointerType || 'mouse';
    results.push({ c: el.dataset.c, mt, misses, D, W, ID: Math.log2(D / W + 1) });
    next();
  }

  function miss(e) {
    misses++;
    const p = phone.getBoundingClientRect();
    const bw = parseFloat(getComputedStyle(phone).borderLeftWidth) || 0;
    const m = document.createElement('div');
    m.className = 'miss';
    m.style.left = (e.clientX - p.left - bw) + 'px';
    m.style.top = (e.clientY - p.top - bw) + 'px';
    phone.appendChild(m);
    m.addEventListener('animationend', () => m.remove());
  }

  phone.addEventListener('pointerdown', e => {
    if (phase === 'ready' && e.target.closest('#go')) { e.preventDefault(); aim(e); }
    else if (phase === 'aim') {
      e.preventDefault();
      const el = e.target.closest('.tg.on');
      if (el) hit(e, el); else miss(e);
    }
  });
  $('#startBtn').addEventListener('click', start);
  $('#again').addEventListener('click', start);
  $('#guides').addEventListener('change', e => phone.classList.toggle('guides', e.target.checked));

  // Least squares: mt = a + b * ID
  function fitLine(rs) {
    const n = rs.length;
    const mx = rs.reduce((s, r) => s + r.ID, 0) / n, my = rs.reduce((s, r) => s + r.mt, 0) / n;
    let sxy = 0, sxx = 0, syy = 0;
    rs.forEach(r => { sxy += (r.ID - mx) * (r.mt - my); sxx += (r.ID - mx) ** 2; syy += (r.mt - my) ** 2; });
    if (!sxx || !syy) return null;
    const b = sxy / sxx, a = my - b * mx, r2 = (sxy * sxy) / (sxx * syy);
    return { a, b, r2 };
  }

  const mean = (c, k = 'mt') => { const rs = results.filter(r => r.c === c); return rs.reduce((s, r) => s + r[k], 0) / (k === 'mt' ? rs.length : 1); };

  function finish() {
    phase = 'done';
    phone.classList.remove('live');
    $('#startBtn').hidden = false;
    setStatus();
    fit = fitLine(results);
    if (fit && fit.b <= 0) fit = null;
    $('#results').hidden = false;
    renderResults();
    renderCalc();
    renderMorph();
    $('#resH').focus({ preventScroll: true });
    $('#resH').scrollIntoView({ block: 'start', behavior: reduced() ? 'auto' : 'smooth' });
  }

  function renderResults() {
    if (!results.length) return;
    const full = mean('full'), link = mean('link');
    const pct = Math.round((1 - full / link) * 100);
    // The verdict sentence is wrapped in <b> in the i18n strings; the values are numbers only.
    $('#summary').innerHTML = pct >= 10 ? t('sumFaster', { full: sec(full), link: sec(link), pct })
      : pct >= 1 ? t('sumClose', { full: sec(full), link: sec(link) })
      : t('sumNot');
    $('#results').dataset.share = t('shareScore', { full: sec(full), link: sec(link) });

    $('#stats').innerHTML = CONDS.map(c => `
      <div class="stat" data-c="${c}" style="--c:${COLOR[c]}" tabindex="0" role="button" aria-pressed="false">
      <div class="k">${miniPhone(c)}<span>${t('c_' + c)}</span></div>
      <div class="v num">${t('ms', { v: sec(mean(c)) })}</div>
      <div class="k">${t('avg')} · ${t('misses', { n: mean(c, 'misses') })}</div></div>`).join('');

    $('#legend').innerHTML = CONDS.map(c => `<button type="button" data-c="${c}" aria-pressed="false"><i style="background:${COLOR[c]}"></i>${t('c_' + c)}</button>`).join('')
      + (fit ? `<span><i class="ln"></i>${t('fitLegend')}</span>` : '');

    renderChart();

    $('#fitNote').textContent = fit
      ? t('fitOk', { dev: t('dev_' + (['touch', 'pen'].includes(device) ? device : 'mouse')) })
      : t('fitBad');

    $('#table').innerHTML = `<table><thead><tr><th>${t('thN')}</th><th>${t('thT')}</th><th class="r">${t('thD')}</th><th class="r">${t('thW')}</th><th class="r">${t('thID')}</th><th class="r">${t('thMT')}</th><th class="r">${t('thM')}</th></tr></thead><tbody>`
      + results.map((r, i) => `<tr><td>${i + 1}</td><td>${t('c_' + r.c)}</td><td class="r num">${fmt(r.D)}</td><td class="r num">${fmt(r.W)}</td><td class="r num">${dec(r.ID)}</td><td class="r num">${sec(r.mt)}</td><td class="r num">${r.misses}</td></tr>`).join('')
      + '</tbody></table>';
  }

  function nice(v) { const p = 10 ** Math.floor(Math.log10(v)); const m = v / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p; }

  function renderChart() {
    const box = $('#chart'), W = Math.max(300, Math.round(box.clientWidth || 640)), H = W < 500 ? 260 : 320, L = 56, R = 16, T = 12, B = 44;
    const xMax = Math.ceil(Math.max(...results.map(r => r.ID)) + 0.5);
    const yStep = nice(Math.max(...results.map(r => r.mt)) / 4), yMax = yStep * Math.ceil(Math.max(...results.map(r => r.mt)) / yStep);
    const x = v => L + v / xMax * (W - L - R), y = v => H - B - v / yMax * (H - T - B);
    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${t('axX')} / ${t('axY')}">`;
    for (let v = 0; v <= yMax + 1e-9; v += yStep) s += `<line class="ax" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${sec(v)}</text>`;
    for (let v = 0; v <= xMax; v++) s += `<text x="${x(v)}" y="${H - B + 18}" text-anchor="middle">${v}</text>`;
    s += `<text x="${(L + W - R) / 2}" y="${H - 4}" text-anchor="middle">${t('axX')}</text>`;
    s += `<text transform="translate(14 ${(T + H - B) / 2}) rotate(-90)" text-anchor="middle">${t('axY')}</text>`;
    if (fit) {
      const ids = results.map(r => r.ID), x0 = Math.min(...ids) - 0.3, x1 = Math.max(...ids) + 0.3;
      const cl = v => Math.max(0, Math.min(yMax, v));
      s += `<line class="fit" x1="${x(x0)}" y1="${y(cl(fit.a + fit.b * x0))}" x2="${x(x1)}" y2="${y(cl(fit.a + fit.b * x1))}"/>`;
    }
    results.forEach((r, i) => {
      const tip = t('tipDot', { c: t('c_' + r.c), mt: sec(r.mt), id: dec(r.ID) });
      s += `<circle class="dot" data-c="${r.c}" tabindex="0" r="6" cx="${x(r.ID)}" cy="${y(r.mt)}" fill="${COLOR[r.c]}" data-tip="${tip}" aria-label="${tip}"><title>${tip}</title></circle>`;
    });
    s += '</svg><div class="tip" id="tip"></div>';
    box.innerHTML = s;
    const tipEl = box.querySelector('#tip');
    const show = el => {
      const b = box.getBoundingClientRect(), c = el.getBoundingClientRect();
      tipEl.textContent = el.dataset.tip;
      tipEl.style.left = (c.left + c.width / 2 - b.left) + 'px';
      tipEl.style.top = (c.top - b.top) + 'px';
      tipEl.style.display = 'block';
    };
    box.querySelectorAll('.dot').forEach(d => {
      d.querySelector('title').remove(); // custom tooltip replaces the native one
      ['pointerenter', 'focus'].forEach(ev => d.addEventListener(ev, () => show(d)));
      ['pointerleave', 'blur'].forEach(ev => d.addEventListener(ev, () => { tipEl.style.display = 'none'; }));
    });
    paintHl();
  }

  // Mini phone for a result card: where the button sat and how big it was, in its chart colour.
  // Boxes are in the demo phone's inner coordinates (304 x 584).
  const BOX = { link: [248, 20, 40, 20, 0], btn: [248, 8, 44, 44, 22], chip: [16, 198, 64, 24, 12], full: [16, 516, 272, 52, 12] };
  function miniPhone(c) {
    const [x, y, w, h, r] = BOX[c], col = COLOR[c];
    const shape = c === 'link'
      ? `<rect x="${x}" y="${y + 4}" width="${w}" height="10" rx="3" fill="${col}"/><rect x="${x}" y="${y + 17}" width="${w}" height="4" fill="${col}"/><rect x="${x - 14}" y="${y - 10}" width="${w + 28}" height="${h + 20}" rx="20" fill="none" stroke="${col}" stroke-width="6"/>`
      : c === 'chip'
        ? `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="#fff" stroke="${col}" stroke-width="7"/>`
        : `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${col}"/>`;
    return `<svg class="mini" width="40" height="76" viewBox="-14 -14 332 612" aria-hidden="true"><rect x="-10" y="-10" width="324" height="604" rx="44" fill="#fff" stroke="#1c1b19" stroke-width="16"/>`
      + `<circle cx="152" cy="380" r="30" fill="none" stroke="#94a3b8" stroke-width="5" stroke-dasharray="10 8"/>${shape}</svg>`;
  }

  // Linked highlight: hovering (or tapping) a card, a legend item or a dot shows only that button's data.
  // A tap or click pins the highlight; tapping the same item again clears it.
  function paintHl() {
    const c = hover || pinned;
    document.querySelectorAll('#results [data-c]').forEach(el => {
      const on = el.dataset.c === c;
      el.classList.toggle('is-hl', !!c && on);
      el.classList.toggle('is-dim', !!c && !on);
      if (el.hasAttribute('aria-pressed')) el.setAttribute('aria-pressed', String(pinned === el.dataset.c));
    });
  }
  const res = $('#results');
  res.addEventListener('pointerover', e => { const el = e.target.closest('[data-c]'); if (e.pointerType === 'mouse' && el) { hover = el.dataset.c; paintHl(); } });
  res.addEventListener('pointerout', e => { if (e.pointerType === 'mouse' && hover && !e.relatedTarget?.closest?.('[data-c]')) { hover = null; paintHl(); } });
  // Only a press that starts inside the results counts: the last test tap scrolls the page here,
  // and its trailing click must not pin a card.
  res.addEventListener('pointerdown', () => { pressed = true; });
  res.addEventListener('click', e => {
    if (!pressed && e.detail !== 0) return;
    pressed = false;
    const el = e.target.closest('[data-c]');
    if (!el) { if (pinned) { pinned = null; paintHl(); } return; }
    pinned = pinned === el.dataset.c ? null : el.dataset.c; hover = null; paintHl();
  });
  res.addEventListener('keydown', e => { const el = e.target.closest('.stat[data-c], .dot[data-c]'); if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); el.dispatchEvent(new MouseEvent('click', { bubbles: true })); } });

  function renderCalc() {
    const w = +$('#w').value, d = +$('#d').value;
    const id = Math.log2(d / w + 1), m = fit || EX;
    $('#wv').textContent = w + ' px';
    $('#dv').textContent = d + ' px';
    $('#idv').textContent = t('bits', { v: dec(id) });
    $('#tv').textContent = t('ms', { v: sec(m.a + m.b * id) });
    $('#cSrc').textContent = fit ? t('srcYou') : t('srcEx');
    const h = Math.min(w, 64);
    $('#calcSvg').innerHTML = `<circle cx="20" cy="40" r="8" fill="none" stroke="var(--ink)" stroke-width="2" stroke-dasharray="3 3"/>`
      + `<line x1="28" y1="40" x2="${20 + d - w / 2}" y2="40" stroke="var(--line)" stroke-width="2"/>`
      + `<rect x="${20 + d - w / 2}" y="${40 - h / 2}" width="${w}" height="${h}" rx="6" fill="var(--accent)"/>`;
  }
  $('#w').addEventListener('input', renderCalc);
  $('#d').addEventListener('input', renderCalc);

  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => results.length && phase === 'done' && renderChart(), 150); });
  // Scroll story ("One dot, three stories"): the shape on the left follows the step in view.
  // Step 3 shows the visitor's own link vs full-width averages, or sample numbers before the test.
  const SAMPLE = { link: 710, full: 460 };
  function renderMorph() {
    const own = results.length && phase === 'done';
    const link = own ? mean('link') : SAMPLE.link, full = own ? mean('full') : SAMPLE.full;
    const top = Math.max(link, full);
    $('#mBar1').style.height = Math.round(link / top * 240) + 'px';
    $('#mBar2').style.height = Math.round(full / top * 240) + 'px';
    $('#mLbl1').textContent = t('lblSmall', { v: sec(link) });
    $('#mLbl2').textContent = t('lblBig', { v: sec(full) });
    $('#m3').textContent = t(own ? 'm3You' : 'm3Ex', { link: sec(link), full: sec(full) });
  }
  const mvis = $('#mvis'), steps = document.querySelectorAll('.msteps li');
  function setStep(i) {
    mvis.dataset.step = i;
    steps.forEach(li => li.classList.toggle('on', li.dataset.step === String(i)));
  }
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && setStep(e.target.dataset.step)),
      { rootMargin: '-45% 0px -45% 0px' });
    steps.forEach(li => io.observe(li));
  }
  setStep(0);

  document.addEventListener('langchange', () => { setStatus(); renderResults(); renderCalc(); renderMorph(); });
  setStatus();
  renderCalc();
  renderMorph();
})();
