/* Theme for the work log: light (default), dark, auto (follows the phone theme).
   The choice is saved on the phone in localStorage and never goes to a server. */
(() => {
  'use strict';

  const THEME_KEY = 'santehnik.theme';
  const THEMES = ['light', 'dark', 'auto'];
  const DEFAULT_THEME = 'light';

  // Theme text in Ukrainian, English and Polish. I18n.t() below uses these keys too.
  const DICTS = {
    uk: {
      'theme.title': 'Тема',
      'settings.themeDesc': 'Оформлення застосунку. Варіант «Автоматично» повторює тему телефону.',
      'theme.light': 'Світла',
      'theme.dark': 'Темна',
      'theme.auto': 'Автоматично',
      'data.restoreTheme': 'Тема у файлі: {theme}.'
    },
    en: {
      'theme.title': 'Theme',
      'settings.themeDesc': 'Look of the app. “Auto” follows the theme of your phone.',
      'theme.light': 'Light',
      'theme.dark': 'Dark',
      'theme.auto': 'Auto',
      'data.restoreTheme': 'Theme in the file: {theme}.'
    },
    pl: {
      'theme.title': 'Motyw',
      'settings.themeDesc': 'Wygląd aplikacji. Opcja „Automatycznie” powtarza motyw telefonu.',
      'theme.light': 'Jasny',
      'theme.dark': 'Ciemny',
      'theme.auto': 'Automatycznie',
      'data.restoreTheme': 'Motyw w pliku: {theme}.'
    }
  };

  const I18n = window.SantehnikI18n;
  const translate = (key, params) => {
    const lang = I18n && typeof I18n.getLang === 'function' ? I18n.getLang() : 'uk';
    const dict = DICTS[lang] || DICTS.uk;
    if (Object.prototype.hasOwnProperty.call(dict, key)) {
      return String(dict[key]).replace(/\{(\w+)\}/g, (match, name) => (
        params && params[name] != null ? String(params[name]) : match
      ));
    }
    return I18n ? I18n.t(key, params) : key;
  };

  if (I18n && typeof I18n.t === 'function') {
    const baseT = I18n.t;
    I18n.t = (key, params) => {
      const lang = I18n.getLang();
      const dict = DICTS[lang] || DICTS.uk;
      if (Object.prototype.hasOwnProperty.call(dict, key)) return translate(key, params);
      return baseT(key, params);
    };
  }

  function normalize(value) {
    return THEMES.includes(value) ? value : DEFAULT_THEME;
  }

  function readStored() {
    try {
      return normalize(localStorage.getItem(THEME_KEY));
    } catch (error) {
      return DEFAULT_THEME;
    }
  }

  let current = readStored();
  const media = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function systemTheme() {
    return media && media.matches ? 'dark' : 'light';
  }

  function resolved() {
    if (current === 'auto') return systemTheme();
    return current;
  }

  function apply() {
    const mode = resolved();
    document.documentElement.setAttribute('data-theme', mode);
    document.documentElement.style.colorScheme = mode;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', mode === 'dark' ? '#0d1420' : '#f3f5f8');
  }

  function syncTiles() {
    document.querySelectorAll('[data-action="pick-theme"]').forEach((btn) => {
      const active = btn.dataset.theme === current;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function set(value) {
    current = normalize(value);
    try {
      localStorage.setItem(THEME_KEY, current);
    } catch (error) {
      console.warn('Could not save the theme');
    }
    apply();
    syncTiles();
    window.dispatchEvent(new CustomEvent('santehnik:themechange', { detail: { theme: current, resolved: resolved() } }));
    return current;
  }

  if (media) {
    const onSystemChange = () => {
      if (current === 'auto') apply();
    };
    if (typeof media.addEventListener === 'function') media.addEventListener('change', onSystemChange);
    else if (typeof media.addListener === 'function') media.addListener(onSystemChange);
  }

  document.addEventListener('click', (event) => {
    const target = event.target.closest && event.target.closest('[data-action="pick-theme"]');
    if (!target) return;
    set(target.dataset.theme);
  });

  apply();

  window.SantehnikTheme = {
    themes: () => THEMES.slice(),
    normalize: normalize,
    get: () => current,
    resolved: resolved,
    set: set
  };
})();
