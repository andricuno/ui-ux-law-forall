// Test onboarding: the "how to play" lines (data-i18n="try1/try2") move from the hero into the
// demo phone. The first tap on Start shows them as a short intro card; its button starts the test.
// Later starts (Try again) skip the card.
(function () {
  const phone = document.getElementById('phone'), startBtn = document.getElementById('startBtn');
  const tries = document.querySelectorAll('.lhero .copy [data-i18n^="try"]');
  if (!phone || !startBtn || !tries.length) return;
  const T = { id: { k: 'Cara main', go: 'Oke, mulai' }, en: { k: 'How to play', go: 'Got it, start' } };
  const lang = () => (window.i18n && window.i18n.lang === 'en' ? 'en' : 'id');

  const card = document.createElement('div');
  card.className = 'phone-intro'; card.hidden = true;
  card.innerHTML = '<p class="kick"></p><div class="txt"></div><button type="button" class="b pri"></button>';
  tries.forEach(p => card.querySelector('.txt').appendChild(p));
  phone.appendChild(card);
  const label = () => { card.querySelector('.kick').textContent = T[lang()].k; card.querySelector('button').textContent = T[lang()].go; };
  label(); document.addEventListener('langchange', label);

  const stage = phone.closest('.stage') || phone;
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tok = n => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(n)) || 0;

  // After the card: the coloured band first grows to make room for the instruction and progress
  // bar, then they fade in.
  function grow() {
    stage.classList.remove('ob-intro');
    if (calm() || !stage.animate) return;
    const gap = parseFloat(getComputedStyle(stage).rowGap) || 0;
    const dur = tok('--dur-slow') || 300, fade = tok('--dur-base') || 220;
    const ease = getComputedStyle(document.documentElement).getPropertyValue('--ease-move').trim() || 'ease';
    stage.querySelectorAll('.status, .progress').forEach(el => {
      if (getComputedStyle(el).display === 'none') return;
      const h = el.getBoundingClientRect().height;
      el.style.overflow = 'hidden';
      el.animate([{ height: '0px', minHeight: '0px', marginBottom: -gap + 'px' }, { height: h + 'px', minHeight: '0px', marginBottom: '0px' }],
        { duration: dur, easing: ease }).finished.then(() => { el.style.overflow = ''; }, () => {});
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: fade, delay: dur, easing: 'ease-out', fill: 'backwards' });
    });
  }

  let seen = false;
  document.addEventListener('click', e => {
    if (seen || !e.target.closest('#startBtn')) return;
    e.stopPropagation(); e.preventDefault();
    startBtn.hidden = true; card.hidden = false;
    stage.classList.add('ob-intro'); // no empty status band above the phone while the card shows
    // Bring the whole test area into view (on phones the stage fills the screen from the top).
    stage.scrollIntoView({ block: innerWidth <= 760 ? 'start' : 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    card.querySelector('button').focus({ preventScroll: true });
  }, true);
  card.querySelector('button').addEventListener('click', () => {
    seen = true; card.hidden = true; startBtn.hidden = false; startBtn.click(); grow();
  });

  // Keyboard play: the tests listen for pointerdown, so Enter or Space on a focused
  // control inside the phone sends one. Native clicks still fire for click handlers.
  phone.addEventListener('keydown', e => {
    if ((e.key !== 'Enter' && e.key !== ' ') || e.repeat) return;
    const el = e.target.closest('button, [role="button"]');
    if (!el || !phone.contains(el) || el.closest('.phone-intro') || el.id === 'startBtn') return;
    if (el.tagName !== 'BUTTON') e.preventDefault();
    el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'keyboard' }));
  });
})();
