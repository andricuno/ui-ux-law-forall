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

  let seen = false;
  document.addEventListener('click', e => {
    if (seen || !e.target.closest('#startBtn')) return;
    e.stopPropagation(); e.preventDefault();
    startBtn.hidden = true; card.hidden = false;
    // Bring the whole test area into view (on phones the stage fills the screen from the top).
    const stage = phone.closest('.stage') || phone;
    stage.scrollIntoView({ block: innerWidth <= 760 ? 'start' : 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    card.querySelector('button').focus({ preventScroll: true });
  }, true);
  card.querySelector('button').addEventListener('click', () => {
    seen = true; card.hidden = true; startBtn.hidden = false; startBtn.click();
  });
})();
