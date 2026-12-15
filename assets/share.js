// Share button on a law's result screen. Each law's render() puts its share line
// in #results[data-share]; this file adds the button and sends the line with the page link.
// Phones get the native share sheet; elsewhere the text and link are copied.
(function () {
  const res = document.getElementById('results'), again = document.getElementById('again');
  if (!res || !again) return;
  const T = { id: { btn: 'Bagikan hasilmu', copied: 'Link disalin' }, en: { btn: 'Share your result', copied: 'Link copied' } };
  const lang = () => (window.i18n && window.i18n.lang === 'en' ? 'en' : 'id');
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'b js-share-res';
  again.after(b);
  const label = () => { b.textContent = T[lang()].btn; };
  label(); document.addEventListener('langchange', label);
  b.addEventListener('click', async () => {
    const url = location.origin + location.pathname + '?lang=' + lang();
    const text = res.dataset.share || document.title;
    try {
      if (navigator.share) { await navigator.share({ title: document.title, text, url }); return; }
      await navigator.clipboard.writeText(text + ' ' + url);
      b.textContent = T[lang()].copied;
      setTimeout(label, 2000);
    } catch (_) { /* share sheet closed */ }
  });
})();
