// Home hero: a 6-tap Fitts test (3 big dots, 3 small dots, random order and spot).
(function () {
  const $ = s => document.querySelector(s);
  const t = (k, v) => window.i18n.t(k, v);
  const mini = $('#mini'), st = $('#miniSt'), idle = $('#miniIdle'), pg = $('#miniPg'), res = $('#miniRes');
  const starts = document.querySelectorAll('.js-start');
  const BIG = 64, SMALL = 28, N = 6;
  let sizes = [], times = [], dot = null, shown = 0, phase = 'idle';

  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const mean = a => a.reduce((x, y) => x + y, 0) / Math.max(a.length, 1);
  const fmt = n => n.toLocaleString(window.i18n.lang === 'id' ? 'id-ID' : 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  function setStatus() {
    if (phase === 'run') st.textContent = t('stRound', { n: times.length + 1 });
    else if (phase === 'done') st.textContent = t('stDone');
    else st.textContent = t('ready');
    starts.forEach(b => {
      if (b.closest('.result')) return;
      b.disabled = phase === 'run';
      b.textContent = phase === 'run' ? t('running') : phase === 'done' ? t('again') : t('start');
    });
  }

  function start() {
    sizes = shuffle([BIG, SMALL, BIG, SMALL, BIG, SMALL]);
    times = []; phase = 'run';
    idle.hidden = true; res.hidden = true;
    mini.querySelector('.cta-in').hidden = true;
    pg.style.width = '0';
    setStatus();
    place();
  }

  function place() {
    const s = sizes[times.length];
    const w = mini.clientWidth, h = mini.clientHeight;
    if (!dot) {
      dot = document.createElement('button');
      dot.type = 'button'; dot.className = 'dot';
      dot.addEventListener('click', hit);
      mini.appendChild(dot);
    }
    dot.setAttribute('aria-label', t('stRound', { n: times.length + 1 }));
    dot.style.width = dot.style.height = s + 'px';
    dot.style.left = Math.round(16 + Math.random() * (w - 32 - s)) + 'px';
    dot.style.top = Math.round(48 + Math.random() * (h - 48 - 40 - s)) + 'px';
    dot.style.animation = 'none'; void dot.offsetWidth; dot.style.animation = '';
    dot.hidden = false;
    shown = performance.now();
  }

  function hit(e) {
    const dt = ((e.timeStamp || performance.now()) - shown) / 1000;
    times.push({ s: sizes[times.length], dt: dt > 0 && dt < 30 ? dt : (performance.now() - shown) / 1000 });
    pg.style.width = Math.round(times.length / N * 100) + '%';
    if (times.length < N) { setStatus(); place(); return; }
    phase = 'done'; dot.hidden = true; idle.hidden = false; // "Try again" lives in the result card only
    setStatus(); show();
    res.hidden = false;
    if (res.getBoundingClientRect().top > innerHeight - 80) res.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' });
  }

  const MAKER = 0.6; // seconds per tap, the site maker's average
  let score = null;

  function show() {
    if (phase !== 'done') return;
    const small = mean(times.filter(x => x.s === SMALL).map(x => x.dt));
    const big = mean(times.filter(x => x.s === BIG).map(x => x.dt));
    const pct = big > 0 ? Math.round((small / big - 1) * 100) : 0;
    const avg = mean(times.map(x => x.dt));
    score = fmt(avg);
    $('#miniAvg').textContent = score;
    $('#miniLesson').textContent = pct >= 10 ? t('lessonY', { pct }) : pct >= 1 ? t('lessonC', { pct }) : t('lessonN');
    // Benchmark: the site maker's own average (Erland, 0.60 s per tap).
    const d = Math.round((avg - MAKER) * 100) / 100;
    $('#miniVs').textContent = d === 0 ? t('vsTie', { me: fmt(MAKER) })
      : d < 0 ? t('vsWin', { me: fmt(MAKER) }) : t('vsLose', { me: fmt(MAKER), d: fmt(d) });
  }

  starts.forEach(b => b.addEventListener('click', start));
  idle.addEventListener('click', () => { if (phase === 'idle') start(); }); // the blue dot the status line points at starts the test too
  document.addEventListener('langchange', () => { setStatus(); show(); });

  // Share: native sheet on phones, copy the link elsewhere.
  document.querySelectorAll('.js-share').forEach(b => b.addEventListener('click', async () => {
    const url = location.origin + location.pathname + '?lang=' + window.i18n.lang;
    try {
      const text = phase === 'done' && score ? t('shareScore', { sec: score }) : t('shareT');
      if (navigator.share) { await navigator.share({ title: t('shareT'), text, url }); return; }
      await navigator.clipboard.writeText(text + ' ' + url);
      const label = b.querySelector('span') || b;
      const old = label.textContent; label.textContent = t('copied');
      setTimeout(() => { label.textContent = old; }, 2000);
    } catch (_) { /* user closed the share sheet */ }
  }));

  setStatus();
})();
