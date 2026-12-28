// Runs before the first paint, so the page never flashes in the wrong theme or direction.
// The saved values are written by ThemeStore and LanguageStore.
(function () {
  var root = document.documentElement;

  function saved(key) {
    try {
      return localStorage.getItem('halden.' + key);
    } catch {
      return null;
    }
  }

  var language = saved('language');
  if (language !== 'en' && language !== 'ar') {
    language = /^ar\b/i.test(navigator.language) ? 'ar' : 'en';
  }
  root.lang = language;
  root.dir = language === 'ar' ? 'rtl' : 'ltr';

  var theme = saved('theme');
  if (theme !== 'light' && theme !== 'dark') {
    theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  root.dataset.bsTheme = theme;

  var brand = saved('brand');
  if (/^#[0-9a-f]{6}$/i.test(brand || '')) {
    var value = parseInt(brand.slice(1), 16);
    root.style.setProperty('--app-brand', brand);
    root.style.setProperty(
      '--app-brand-rgb',
      [(value >> 16) & 255, (value >> 8) & 255, value & 255].join(', '),
    );
  }
})();
