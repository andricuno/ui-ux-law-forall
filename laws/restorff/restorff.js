// Von Restorff effect. Find a named service in a grid of 12. Three cases:
// no highlight, the target is highlighted, another tile is highlighted.
// People scan from the top, so the target's spot is balanced: the 12 tiles
// split into 3 bands of 4 in reading order (top, middle, bottom) and every
// case puts the target once in each band. The exact tile stays random.
(() => {
  const $ = s => document.querySelector(s);
  const t = (k, v) => window.i18n.t(k, v);
  const CASES = ['none', 'target', 'other'], BANDS = 3, PER = 12 / BANDS;
  const COLOR = { none: 'var(--s3)', target: 'var(--s1)', other: 'var(--s2)' };
  const SVC = ['pulsa', 'data', 'listrik', 'bpjs', 'pdam', 'internet', 'tv', 'asuransi', 'game', 'donasi', 'pajak', 'tiket'];
  const phone = $('#phone'), go = $('#go'), grid = $('#grid'), ask = $('#ask'), status = $('#status'), prog = $('#prog');
  let trials = [], idx = -1, phase = 'idle', t0 = 0, want = '', results = [];
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sec = v => (v / 1000).toLocaleString(window.i18n.lang === 'id' ? 'id-ID' : 'en-US', { minimumFractionDigits: 1, maximumFractionDigits: 2 });
  const fmt = v => Math.round(v).toLocaleString(window.i18n.lang === 'id' ? 'id-ID' : 'en-US');
  const median = a => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const tile = (s, hl) => `<button type="button" class="vr-tile${hl ? ' hl' : ''}" data-s="${s}"><i aria-hidden="true"><svg><use href="../../assets/svc-icons.svg#i-${s === 'pdam' ? 'air' : s}"/></svg></i><span>${t('s_' + s)}</span>${hl ? `<b>${t('promo')}</b>` : ''}</button>`;

  function setStatus() {
    status.textContent = t({ idle: 'idle', ready: 'ready', aim: 'aim', done: 'done', gap: 'aim' }[phase], { n: idx + 1, total: trials.length });
    go.classList.toggle('off', phase !== 'ready');
  }
  function preview() { grid.innerHTML = SVC.map((s, i) => tile(s, i === 4)).join(''); grid.classList.add('idle'); ask.textContent = ''; }
  function start() {
    trials = shuffle(CASES.flatMap(c => [...Array(BANDS).keys()].map(band => ({ c, band })))); idx = -1; results = [];
    $('#startBtn').hidden = true;
    $('.stage').scrollIntoView({ block: innerWidth <= 700 ? 'start' : 'center', behavior: reduced() ? 'auto' : 'smooth' });
    next();
  }
  function next() {
    idx++; prog.style.width = (idx / trials.length * 100) + '%';
    grid.innerHTML = ''; grid.classList.remove('idle'); ask.textContent = '';
    if (idx >= trials.length) return finish();
    phase = 'ready'; setStatus();
  }
  function show(e) {
    const order = shuffle([...SVC]), { c, band } = trials[idx];
    want = order[band * PER + Math.floor(Math.random() * PER)];
    const others = order.filter(s => s !== want), hl = c === 'target' ? want : c === 'other' ? others[Math.floor(Math.random() * others.length)] : null;
    ask.textContent = t('ask', { v: t('s_' + want) });
    grid.innerHTML = order.map(s => tile(s, s === hl)).join('');
    phase = 'aim'; setStatus();
    t0 = e.timeStamp || performance.now();
  }
  phone.addEventListener('pointerdown', e => {
    if (phase === 'ready' && e.target.closest('#go')) { e.preventDefault(); show(e); return; }
    if (phase !== 'aim') return;
    const b = e.target.closest('.vr-tile'); if (!b) return;
    e.preventDefault();
    const ok = b.dataset.s === want;
    results.push({ c: trials[idx].c, ms: (e.timeStamp || performance.now()) - t0, ok });
    if (!ok) b.classList.add('bad');
    phase = 'gap'; setStatus(); setTimeout(next, ok ? 150 : 500);
  });
  $('#startBtn').addEventListener('click', start);
  $('#again').addEventListener('click', start);

  function finish() {
    phase = 'done'; $('#startBtn').hidden = false; preview(); setStatus();
    $('#results').hidden = false; render();
    $('#resH').focus({ preventScroll: true });
    $('#resH').scrollIntoView({ block: 'start', behavior: reduced() ? 'auto' : 'smooth' });
  }
  const ms = c => { const rs = results.filter(r => r.c === c && r.ok).map(r => r.ms); return rs.length ? median(rs) : 0; };
  function render() {
    if (!results.length) return;
    const errs = results.filter(r => !r.ok).length;
    $('#summary').textContent = t('sum', { a: sec(ms('target')), b: sec(ms('none')), c: sec(ms('other')) }) + ' ' + t(ms('target') < ms('none') && ms('other') > ms('none') ? 'sumYes' : 'sumNo') + (errs ? ' ' + t('errs', { n: errs }) : '');
    if (ms('target')) $('#results').dataset.share = t('shareScore', { a: sec(ms('target')) });
    const top = Math.max(...results.filter(r => r.ok).map(r => r.ms), 1000), step = top > 3000 ? 1000 : 500;
    renderBars($('#chart'), CASES.map(c => ({ label: t('c_' + c), value: ms(c), color: COLOR[c], text: t('msv', { v: sec(ms(c)) }), dots: results.filter(r => r.c === c && r.ok).map(r => r.ms) })),
      { max: step * Math.ceil(top / step), step, fmt: v => sec(v), axis: t('axX') });
  }
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => phase === 'done' && render(), 150); });
  document.addEventListener('langchange', () => { setStatus(); if (phase === 'done') { preview(); render(); } else if (phase === 'idle') preview(); });
  preview(); setStatus();
})();
