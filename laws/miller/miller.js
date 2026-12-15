// Miller's law. A 12-digit number shows for 4 s, either as one block or in groups of 4.
// The user types it from memory. Score = digits in the right position.
(() => {
  const $ = s => document.querySelector(s);
  const t = (k, v) => window.i18n.t(k, v);
  const SHOW = 4000, EACH = 3;
  const COLOR = { chunk: 'var(--s1)', block: 'var(--s2)' };
  const cd = $('#cd'), cdBar = cd.querySelector('b'), cdTxt = cd.querySelector('span');
  let cdTick = 0;
  const phone = $('#phone'), go = $('#go'), va = $('#va'), ans = $('#ans'), keys = $('#keys'), q = $('#q'), status = $('#status'), prog = $('#prog');
  let trials = [], idx = -1, phase = 'idle', num = '', results = [];
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const MASK = '•••• •••• ••••';

  function setStatus() {
    status.textContent = t({ idle: 'idle', ready: 'ready', show: 'show', type: 'type', done: 'done', gap: 'type' }[phase], { n: idx + 1, total: trials.length, kind: t('k_' + (trials[idx] || 'chunk')) });
    go.textContent = t(phase === 'type' ? 'check' : 'goTxt');
    go.classList.toggle('off', !(phase === 'ready' || phase === 'type'));
  }
  function start() {
    const first = Math.random() < .5 ? 'chunk' : 'block', other = first === 'chunk' ? 'block' : 'chunk';
    trials = Array.from({ length: EACH * 2 }, (_, i) => i % 2 ? other : first); idx = -1; results = [];
    $('#startBtn').hidden = true;
    $('.stage').scrollIntoView({ block: innerWidth <= 700 ? 'start' : 'center', behavior: reduced() ? 'auto' : 'smooth' });
    next();
  }
  function next() {
    idx++; prog.style.width = (idx / trials.length * 100) + '%';
    stopCountdown(); va.textContent = MASK; ans.value = ''; ans.disabled = true; keys.classList.add('off'); q.textContent = '';
    if (idx >= trials.length) return finish();
    phase = 'ready'; setStatus();
  }
  function show() {
    num = Array.from({ length: 12 }, () => Math.floor(Math.random() * 10)).join('');
    va.textContent = trials[idx] === 'chunk' ? num.replace(/(\d{4})(?=\d)/g, '$1 ') : num;
    phase = 'show'; setStatus(); countdown();
    setTimeout(() => { stopCountdown(); va.textContent = MASK; ans.disabled = false; keys.classList.remove('off'); phase = 'type'; setStatus(); }, SHOW);
  }
  // Visible countdown: a bar that drains over SHOW ms plus whole seconds left.
  function countdown() {
    let left = SHOW / 1000;
    cdTxt.textContent = t('cd', { n: left }); cd.hidden = false;
    cdBar.style.transition = 'none'; cdBar.style.transform = 'scaleX(1)'; cdBar.offsetWidth;
    if (!reduced()) { cdBar.style.transition = `transform ${SHOW}ms linear`; cdBar.style.transform = 'scaleX(0)'; }
    clearInterval(cdTick);
    cdTick = setInterval(() => {
      left--; cdTxt.textContent = t('cd', { n: Math.max(left, 0) });
      if (reduced()) cdBar.style.transform = `scaleX(${Math.max(left, 0) * 1000 / SHOW})`;
    }, 1000);
  }
  function stopCountdown() { clearInterval(cdTick); cd.hidden = true; }
  function check() {
    const typed = ans.value.replace(/\D/g, '');
    let ok = 0; for (let i = 0; i < 12; i++) if (typed[i] === num[i]) ok++;
    results.push({ k: trials[idx], ok });
    q.textContent = t('score', { n: ok });
    phase = 'gap'; setStatus(); ans.disabled = true; keys.classList.add('off');
    setTimeout(next, 1200);
  }
  go.addEventListener('click', () => { if (phase === 'ready') show(); else if (phase === 'type') check(); });
  // In-phone number pad, so no system keyboard covers the screen. Hardware keys work too.
  const groups = d => d.replace(/(\d{4})(?=\d)/g, '$1 ');
  function press(k) {
    if (phase !== 'type') return;
    const d = ans.value.replace(/\D/g, '');
    ans.value = groups(k === 'del' ? d.slice(0, -1) : d.length < 12 ? d + k : d);
  }
  keys.addEventListener('pointerdown', e => { const b = e.target.closest('[data-d]'); if (b) { e.preventDefault(); press(b.dataset.d); } });
  document.addEventListener('keydown', e => {
    if (phase !== 'type' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^\d$/.test(e.key)) { e.preventDefault(); press(e.key); }
    else if (e.key === 'Backspace') { e.preventDefault(); press('del'); }
    else if (e.key === 'Enter' && e.target.id !== 'go') { e.preventDefault(); check(); }
  });
  $('#startBtn').addEventListener('click', start);
  $('#again').addEventListener('click', start);

  function finish() {
    phase = 'done'; $('#startBtn').hidden = false; setStatus();
    $('#results').hidden = false; render();
    $('#resH').focus({ preventScroll: true });
    $('#resH').scrollIntoView({ block: 'start', behavior: reduced() ? 'auto' : 'smooth' });
  }
  const avg = k => { const rs = results.filter(r => r.k === k); return rs.reduce((s, r) => s + r.ok, 0) / rs.length; };
  const f1 = v => (Math.round(v * 10) / 10).toLocaleString(window.i18n.lang === 'id' ? 'id-ID' : 'en-US');
  function render() {
    if (results.length < 2) return;
    const c = avg('chunk'), b = avg('block');
    const d = c - b, v = { c: f1(c), b: f1(b) };
    $('#summary').textContent = d >= 0.5 ? t('sum', v) + ' ' + t('sumYes')
      : d > -0.5 ? t('sumTie', v) + ' ' + t('sumNo') : t('sumUp', v) + ' ' + t('sumNo');
    $('#results').dataset.share = t('shareScore', { c: f1(Math.max(c, b)) });
    renderBars($('#chart'), ['chunk', 'block'].map(k => ({ label: t('k_' + k), value: avg(k), color: COLOR[k], text: f1(avg(k)), dots: results.filter(r => r.k === k).map(r => r.ok) })),
      { max: 12, step: 3, axis: t('axX') });
  }
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => phase === 'done' && render(), 150); });
  document.addEventListener('langchange', () => { setStatus(); if (phase === 'done') render(); });
  setStatus();
})();
