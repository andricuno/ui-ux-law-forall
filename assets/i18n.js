// Language switch. Each page sets window.I18N = {en:{...}, id:{...}} before this file loads.
// Text keys: data-i18n (plain text) or data-i18n-html (text with simple markup).
// The language is kept in the URL (?lang=id). Nothing is stored on the device.
(function () {
  const dict = window.I18N || { en: {}, id: {} };
  const q = new URLSearchParams(location.search).get('lang');
  let lang = q === 'en' ? 'en' : 'id'; // Bahasa is the default; English only with ?lang=en

  // English text lives in the HTML. Copy it into the dictionary once.
  dict.en = dict.en || {};
  document.querySelectorAll('[data-i18n]').forEach(el => { dict.en[el.dataset.i18n] ??= el.textContent; });
  document.querySelectorAll('[data-i18n-html]').forEach(el => { dict.en[el.dataset.i18nHtml] ??= el.innerHTML; });
  document.querySelectorAll('[data-i18n-label]').forEach(el => { dict.en[el.dataset.i18nLabel] ??= el.getAttribute('aria-label'); });
  dict.en.title ??= document.title;

  function t(key, vars) {
    let s = (dict[lang] && dict[lang][key]) ?? dict.en[key] ?? key;
    if (vars) for (const k in vars) s = s.replaceAll('{' + k + '}', vars[k]);
    return s;
  }

  function apply() {
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
    document.querySelectorAll('[data-i18n-html]').forEach(el => { el.innerHTML = t(el.dataset.i18nHtml); });
    document.querySelectorAll('[data-i18n-label]').forEach(el => { el.setAttribute('aria-label', t(el.dataset.i18nLabel)); });
    if (dict[lang] && dict[lang].title) document.title = dict[lang].title;
    document.querySelectorAll('.lang button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
    document.querySelectorAll('a[data-keep-lang]').forEach(a => {
      const u = new URL(a.getAttribute('href'), location.href);
      u.searchParams.set('lang', lang);
      a.href = u.origin === location.origin ? u.pathname + u.search : u.href;
    });
    document.dispatchEvent(new CustomEvent('langchange', { detail: lang }));
  }

  document.querySelectorAll('.lang button').forEach(b => b.addEventListener('click', () => {
    lang = b.dataset.lang;
    const u = new URL(location.href);
    u.searchParams.set('lang', lang);
    history.replaceState(null, '', u);
    apply();
  }));

  window.i18n = { t, get lang() { return lang; } };
  apply();
})();
