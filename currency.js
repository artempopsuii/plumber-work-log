/* Currency of the work log.
   The chosen currency is a label only: the app never converts the saved amounts.
   It is kept in localStorage and travels inside the backup file. */
(() => {
  'use strict';

  const I18n = window.SantehnikI18n;
  const t = (key, params) => I18n.t(key, params);

  const KEY = 'santehnik.currency';
  const DEFAULT_CURRENCY = 'PLN';
  // The app makes its money formatter before this file changes it.
  const NativeNumberFormat = Intl.NumberFormat;
  const POPULAR = ['UAH', 'PLN', 'EUR', 'USD'];

  // Short signs for the money that people use most. Other money is shown by its code.
  const SYMBOLS = {
    PLN: 'zł', UAH: '₴', EUR: '€', USD: '$', GBP: '£', CHF: 'CHF', CZK: 'Kč', HUF: 'Ft',
    RON: 'lei', BGN: 'лв', MDL: 'L', TRY: '₺', SEK: 'kr', NOK: 'kr', DKK: 'kr', ISK: 'kr',
    JPY: '¥', CNY: '¥', KRW: '₩', INR: '₹', BRL: 'R$', CAD: 'CA$', AUD: 'A$', NZD: 'NZ$',
    MXN: 'MX$', ARS: 'AR$', CLP: 'CLP', ZAR: 'R', ILS: '₪', AED: 'د.إ', SAR: 'ر.س',
    THB: '฿', VND: '₫', IDR: 'Rp', MYR: 'RM', PHP: '₱', SGD: 'S$', HKD: 'HK$', TWD: 'NT$',
    GEL: '₾', AMD: '֏', AZN: '₼', KZT: '₸', BYN: 'Br', RSD: 'дин', MKD: 'ден',
    ALL: 'L', BAM: 'KM', HRK: 'kn', EGP: 'E£', NGN: '₦', KES: 'KSh', PKR: '₨', BDT: '৳'
  };

  // Used only when the phone has no Intl.supportedValuesOf.
  const FALLBACK_CODES = [
    'AED', 'AMD', 'ARS', 'AUD', 'AZN', 'BAM', 'BDT', 'BGN', 'BRL', 'BYN', 'CAD', 'CHF',
    'CLP', 'CNY', 'CZK', 'DKK', 'EGP', 'EUR', 'GBP', 'GEL', 'HKD', 'HRK', 'HUF', 'IDR',
    'ILS', 'INR', 'ISK', 'JPY', 'KES', 'KRW', 'KZT', 'MDL', 'MKD', 'MXN', 'MYR', 'NGN',
    'NOK', 'NZD', 'PHP', 'PKR', 'PLN', 'RON', 'RSD', 'SAR', 'SEK', 'SGD', 'THB', 'TRY',
    'TWD', 'UAH', 'USD', 'VND', 'ZAR'
  ];

  const TEXT = {
    uk: {
      title: 'Валюта',
      desc: 'Знак валюти показується в цінах, підсумках і записах. Суми не перераховуються.',
      popular: 'Найчастіші',
      all: 'Усі валюти',
      search: 'Знайти валюту',
      custom: 'Інша валюта',
      customPlaceholder: 'Код, наприклад CHF',
      apply: 'Застосувати',
      notFound: 'Нічого не знайдено',
      toast: 'Валюта змінена: {name}',
      errCode: 'Введіть код із трьох латинських літер.',
      errUnknown: 'Такої валюти немає. Перевірте код.'
    },
    en: {
      title: 'Currency',
      desc: 'The currency sign appears in prices, totals and entries. Amounts are not converted.',
      popular: 'Common',
      all: 'All currencies',
      search: 'Find a currency',
      custom: 'Other currency',
      customPlaceholder: 'Code, for example CHF',
      apply: 'Apply',
      notFound: 'Nothing found',
      toast: 'Currency changed: {name}',
      errCode: 'Enter a code of three Latin letters.',
      errUnknown: 'No such currency. Check the code.'
    },
    pl: {
      title: 'Waluta',
      desc: 'Znak waluty pokazuje się w cenach, podsumowaniach i wpisach. Kwoty nie są przeliczane.',
      popular: 'Najczęstsze',
      all: 'Wszystkie waluty',
      search: 'Znajdź walutę',
      custom: 'Inna waluta',
      customPlaceholder: 'Kod, na przykład CHF',
      apply: 'Zastosuj',
      notFound: 'Nic nie znaleziono',
      toast: 'Waluta zmieniona: {name}',
      errCode: 'Wpisz kod z trzech liter łacińskich.',
      errUnknown: 'Nie ma takiej waluty. Sprawdź kod.'
    }
  };

  function text(key, params) {
    const lang = I18n.getLang();
    const map = TEXT[lang] || TEXT.uk;
    let value = map[key] || TEXT.uk[key] || '';
    if (params) {
      Object.keys(params).forEach((name) => { value = value.split('{' + name + '}').join(String(params[name])); });
    }
    return value;
  }

  const esc = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));

  /* ---------- The chosen currency ---------- */

  function isValid(code) {
    const clean = String(code || '').trim().toUpperCase();
    if (!/^[A-Z]{3}$/.test(clean)) return false;
    try {
      new NativeNumberFormat('en', { style: 'currency', currency: clean });
      return true;
    } catch (error) {
      return false;
    }
  }

  function readCode() {
    let saved = '';
    try { saved = localStorage.getItem(KEY) || ''; } catch (error) { saved = ''; }
    return isValid(saved) ? saved.toUpperCase() : DEFAULT_CURRENCY;
  }

  function get() {
    return readCode();
  }

  function set(code) {
    const clean = String(code || '').trim().toUpperCase();
    if (!isValid(clean)) return false;
    try { localStorage.setItem(KEY, clean); } catch (error) { return false; }
    // app.js shows every screen again on this event, so all prices change at once.
    window.dispatchEvent(new CustomEvent('santehnik:langchange', { detail: { currency: clean } }));
    return true;
  }

  /* ---------- Names and signs ---------- */

  const displayCache = {};

  function nameIn(code, lang) {
    if (!displayCache[lang]) {
      try {
        displayCache[lang] = new Intl.DisplayNames([lang], { type: 'currency' });
      } catch (error) {
        displayCache[lang] = null;
      }
    }
    const names = displayCache[lang];
    if (names) {
      try {
        const name = names.of(code);
        if (name && name !== code) return name;
      } catch (error) { /* use the code */ }
    }
    return code;
  }

  function nameOf(code) {
    return nameIn(code, I18n.getLang());
  }

  // The search looks in the code, in the name of the app language and in English too.
  function searchText(code) {
    return (code + ' ' + nameIn(code, I18n.getLang()) + ' ' + nameIn(code, 'en')).toLowerCase();
  }

  function symbolOf(code) {
    return SYMBOLS[code] || code;
  }

  function allCodes() {
    let list = null;
    try {
      if (typeof Intl.supportedValuesOf === 'function') list = Intl.supportedValuesOf('currency');
    } catch (error) { list = null; }
    const codes = Array.isArray(list) && list.length ? list.slice() : FALLBACK_CODES.slice();
    if (!codes.includes(DEFAULT_CURRENCY)) codes.push(DEFAULT_CURRENCY);
    return codes.filter(isValid).sort();
  }

  /* ---------- Money text ---------- */

  function numberLocale() {
    const lang = I18n.getLang();
    if (lang === 'uk') return 'uk-UA';
    if (lang === 'en') return 'en-GB';
    return 'pl-PL';
  }

  const formatterCache = {};

  function numberFormatter(locale) {
    if (!formatterCache[locale]) {
      formatterCache[locale] = new NativeNumberFormat(locale, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      });
    }
    return formatterCache[locale];
  }

  // Amount in main units (1590.5), not in cents.
  function format(amount) {
    const value = Number(amount) || 0;
    const code = get();
    const number = numberFormatter(numberLocale()).format(value);
    const sign = symbolOf(code);
    // English puts the sign in front, Ukrainian and Polish after the number.
    return I18n.getLang() === 'en' ? sign + number : number + '\u00A0' + sign;
  }

  function formatCents(cents) {
    return format((Number(cents) || 0) / 100);
  }

  /* ---------- Settings card ---------- */

  const CARD_ICON = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M14.8 9.2c-.6-.8-1.6-1.2-2.8-1.2-1.7 0-3 .9-3 2.1 0 2.7 6 1.5 6 4.1 0 1.2-1.3 2.1-3 2.1-1.3 0-2.4-.4-3-1.3"/><path d="M12 6.5v11"/></svg>';

  function optionButton(code, compact) {
    const active = code === get();
    const name = nameOf(code);
    return '<button type="button" class="currency-option' + (compact ? ' currency-option-popular' : '') + (active ? ' is-active' : '') + '"' +
      ' data-currency-code="' + esc(code) + '" aria-pressed="' + active + '"' +
      ' data-currency-search="' + esc(searchText(code)) + '">' +
      '<span class="currency-option-sign" aria-hidden="true">' + esc(symbolOf(code)) + '</span>' +
      '<span class="currency-option-code">' + esc(code) + '</span>' +
      (compact ? '' : '<span class="currency-option-name">' + esc(name) + '</span>') +
      '<span class="lang-option-check" aria-hidden="true">✓</span>' +
      '</button>';
  }

  function settingsCard() {
    const code = get();
    const popular = POPULAR.map((item) => optionButton(item, true)).join('');
    const list = allCodes().map((item) => optionButton(item, false)).join('');
    return '' +
      '<section class="settings-card" aria-labelledby="settings-currency-title">' +
        '<div class="settings-card-head">' +
          '<span class="settings-card-icon" aria-hidden="true">' + CARD_ICON + '</span>' +
          '<div>' +
            '<h3 class="settings-card-title" id="settings-currency-title">' + esc(text('title')) + '</h3>' +
            '<p class="settings-card-desc">' + esc(text('desc')) + '</p>' +
          '</div>' +
        '</div>' +
        '<p class="currency-now" aria-live="polite">' +
          '<span class="currency-now-sign" aria-hidden="true">' + esc(symbolOf(code)) + '</span>' +
          '<span class="currency-now-code">' + esc(code) + '</span>' +
          '<span class="currency-now-name">' + esc(nameOf(code)) + '</span>' +
        '</p>' +
        '<p class="settings-group-label">' + esc(text('popular')) + '</p>' +
        '<div class="currency-popular" role="group" aria-label="' + esc(text('popular')) + '">' + popular + '</div>' +
        '<p class="settings-group-label">' + esc(text('all')) + '</p>' +
        '<input type="search" id="currency-search" class="currency-search" autocomplete="off" enterkeyhint="search"' +
          ' placeholder="' + esc(text('search')) + '" aria-label="' + esc(text('search')) + '">' +
        '<p class="currency-empty" id="currency-empty" hidden>' + esc(text('notFound')) + '</p>' +
        '<div class="currency-list" id="currency-list" role="group" aria-label="' + esc(text('all')) + '">' + list + '</div>' +
        '<form id="currency-custom" class="currency-custom" novalidate>' +
          '<label class="worklog-custom-label" for="currency-custom-code">' + esc(text('custom')) + '</label>' +
          '<div class="currency-custom-row">' +
            '<input type="text" id="currency-custom-code" name="code" maxlength="3" autocomplete="off" enterkeyhint="done"' +
              ' placeholder="' + esc(text('customPlaceholder')) + '">' +
            '<button type="submit" class="btn btn-secondary">' + esc(text('apply')) + '</button>' +
          '</div>' +
          '<p class="field-error" id="err-currency-code" role="alert" hidden></p>' +
        '</form>' +
      '</section>';
  }

  /* ---------- Page events ---------- */

  function showToast(message, isError) {
    const root = document.getElementById('toast-root');
    if (!root) return;
    root.innerHTML = '<div class="toast' + (isError ? ' is-error' : '') + '"><span class="toast-msg">' + esc(message) + '</span></div>';
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => { root.innerHTML = ''; }, isError ? 7000 : 4000);
  }

  function filterList(query) {
    const list = document.getElementById('currency-list');
    if (!list) return;
    const needle = String(query || '').trim().toLowerCase();
    let shown = 0;
    Array.from(list.querySelectorAll('[data-currency-search]')).forEach((button) => {
      const match = !needle || button.getAttribute('data-currency-search').includes(needle);
      button.hidden = !match;
      if (match) shown += 1;
    });
    const empty = document.getElementById('currency-empty');
    if (empty) empty.hidden = shown !== 0;
  }

  document.addEventListener('click', (event) => {
    const target = event.target.closest('[data-currency-code]');
    if (!target) return;
    const code = target.getAttribute('data-currency-code');
    if (!set(code)) return;
    showToast(text('toast', { name: nameOf(code) + ' (' + code + ')' }));
  });

  document.addEventListener('input', (event) => {
    if (event.target && event.target.id === 'currency-search') filterList(event.target.value);
  });

  document.addEventListener('submit', (event) => {
    const form = event.target;
    if (!form || form.id !== 'currency-custom') return;
    event.preventDefault();
    const input = document.getElementById('currency-custom-code');
    const error = document.getElementById('err-currency-code');
    const code = String(input ? input.value : '').trim().toUpperCase();
    if (!/^[A-Z]{3}$/.test(code)) {
      if (error) { error.textContent = text('errCode'); error.hidden = false; }
      return;
    }
    if (!isValid(code)) {
      if (error) { error.textContent = text('errUnknown'); error.hidden = false; }
      return;
    }
    if (error) { error.hidden = true; error.textContent = ''; }
    if (set(code)) showToast(text('toast', { name: nameOf(code) + ' (' + code + ')' }));
  });

  /* ---------- Hooks into the app ----------
     app.js, screens.js and i18n.js stay as they are. This file gives
     the app its money formatter, its settings card and its money example. */

  function installHooks() {
    // app.js asks Intl for one money formatter: this one follows the chosen currency.
    function MoneyNumberFormat() {
      return {
        format(value) { return format(Number(value) || 0); },
        resolvedOptions() { return { style: 'currency', currency: get(), minimumFractionDigits: 2, maximumFractionDigits: 2 }; }
      };
    }
    function PatchedNumberFormat(locales, options) {
      if (options && options.style === 'currency') return MoneyNumberFormat();
      return new NativeNumberFormat(locales, options);
    }
    PatchedNumberFormat.supportedLocalesOf = NativeNumberFormat.supportedLocalesOf.bind(NativeNumberFormat);
    PatchedNumberFormat.prototype = NativeNumberFormat.prototype;
    Intl.NumberFormat = PatchedNumberFormat;

    // The work-types hint says “150 zł”: show the example in the chosen currency.
    const baseT = I18n.t.bind(I18n);
    I18n.t = function (key, params) {
      const value = baseT(key, params);
      return key === 'types.emptyText' ? value.replace(/150\s*zł/, formatCents(15000)) : value;
    };

    const screens = window.SantehnikScreens;
    if (!screens) return;

    // The currency card lives on the Settings screen, before the data card.
    const baseSettings = screens.renderSettings;
    screens.renderSettings = function (ctx) {
      const html = baseSettings(ctx);
      const marker = '<section class="settings-card" aria-labelledby="settings-data-title">';
      return html.indexOf(marker) === -1 ? html + settingsCard() : html.replace(marker, settingsCard() + marker);
    };

    // The price field of the work-type form shows the sign after the number.
    const baseTypeForm = screens.renderTypeFormModal;
    screens.renderTypeFormModal = function (ctx) {
      return baseTypeForm(ctx).split('<span aria-hidden="true">zł</span>')
        .join('<span aria-hidden="true">' + esc(symbolOf(get())) + '</span>');
    };
  }

  installHooks();

  window.SantehnikCurrency = {
    KEY,
    DEFAULT_CURRENCY,
    popular: POPULAR.slice(),
    get,
    set,
    isValid,
    format,
    formatCents,
    symbol: () => symbolOf(get()),
    name: nameOf,
    codeOf: readCode,
    allCodes,
    settingsCard
  };
})();
