// Run looping animations only while they are on screen.
// Mark a block with data-anim; CSS pauses everything inside it until .is-on is set.
(function () {
  const els = document.querySelectorAll('[data-anim]');
  if (!('IntersectionObserver' in window)) { els.forEach(el => el.classList.add('is-on')); return; }
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => e.target.classList.toggle('is-on', e.isIntersecting));
  }, { threshold: 0.15 });
  els.forEach(el => io.observe(el));
})();
