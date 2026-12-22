/* Name of the tab where the user keeps the places of work.
   The word is a label only: the saved site names never change.
   The choice is kept in localStorage and travels inside the backup file. */
(() => {
  'use strict';

  const I18n = window.SantehnikI18n;
  const KEY = 'santehnik.tabname';
  const CUSTOM_MAX = 40;
  const DEFAULT_PRESET = 'site';

  // Short word for the list of ready names. The forms are lowercase;
  // the app puts a capital letter where the text needs one.
  const PRESETS = ['site', 'object', 'flat', 'salon', 'office', 'shop', 'house', 'client'];

  const FORMS = {
    uk: {
      site: { one: 'будова', gen: 'будови', acc: 'будову', loc: 'будові', instr: 'будовою', many: 'будови', manyGen: 'будов', manyInstr: 'будовами' },
      object: { one: 'обʼєкт', gen: 'обʼєкта', acc: 'обʼєкт', loc: 'обʼєкті', instr: 'обʼєктом', many: 'обʼєкти', manyGen: 'обʼєктів', manyInstr: 'обʼєктами' },
      flat: { one: 'квартира', gen: 'квартири', acc: 'квартиру', loc: 'квартирі', instr: 'квартирою', many: 'квартири', manyGen: 'квартир', manyInstr: 'квартирами' },
      salon: { one: 'салон', gen: 'салону', acc: 'салон', loc: 'салоні', instr: 'салоном', many: 'салони', manyGen: 'салонів', manyInstr: 'салонами' },
      office: { one: 'офіс', gen: 'офісу', acc: 'офіс', loc: 'офісі', instr: 'офісом', many: 'офіси', manyGen: 'офісів', manyInstr: 'офісами' },
      shop: { one: 'магазин', gen: 'магазину', acc: 'магазин', loc: 'магазині', instr: 'магазином', many: 'магазини', manyGen: 'магазинів', manyInstr: 'магазинами' },
      house: { one: 'будинок', gen: 'будинку', acc: 'будинок', loc: 'будинку', instr: 'будинком', many: 'будинки', manyGen: 'будинків', manyInstr: 'будинками' },
      client: { one: 'клієнт', gen: 'клієнта', acc: 'клієнта', loc: 'клієнті', instr: 'клієнтом', many: 'клієнти', manyGen: 'клієнтів', manyInstr: 'клієнтами' }
    },
    pl: {
      site: { one: 'budowa', gen: 'budowy', acc: 'budowę', loc: 'budowie', instr: 'budową', many: 'budowy', manyGen: 'budów', manyInstr: 'budowami' },
      object: { one: 'obiekt', gen: 'obiektu', acc: 'obiekt', loc: 'obiekcie', instr: 'obiektem', many: 'obiekty', manyGen: 'obiektów', manyInstr: 'obiektami' },
      flat: { one: 'mieszkanie', gen: 'mieszkania', acc: 'mieszkanie', loc: 'mieszkaniu', instr: 'mieszkaniem', many: 'mieszkania', manyGen: 'mieszkań', manyInstr: 'mieszkaniami' },
      salon: { one: 'salon', gen: 'salonu', acc: 'salon', loc: 'salonie', instr: 'salonem', many: 'salony', manyGen: 'salonów', manyInstr: 'salonami' },
      office: { one: 'biuro', gen: 'biura', acc: 'biuro', loc: 'biurze', instr: 'biurem', many: 'biura', manyGen: 'biur', manyInstr: 'biurami' },
      shop: { one: 'sklep', gen: 'sklepu', acc: 'sklep', loc: 'sklepie', instr: 'sklepem', many: 'sklepy', manyGen: 'sklepów', manyInstr: 'sklepami' },
      house: { one: 'dom', gen: 'domu', acc: 'dom', loc: 'domu', instr: 'domem', many: 'domy', manyGen: 'domów', manyInstr: 'domami' },
      client: { one: 'klient', gen: 'klienta', acc: 'klienta', loc: 'kliencie', instr: 'klientem', many: 'klienci', manyGen: 'klientów', manyInstr: 'klientami' }
    },
    en: {
      site: { one: 'site', many: 'sites' },
      object: { one: 'object', many: 'objects' },
      flat: { one: 'flat', many: 'flats' },
      salon: { one: 'salon', many: 'salons' },
      office: { one: 'office', many: 'offices' },
      shop: { one: 'shop', many: 'shops' },
      house: { one: 'house', many: 'houses' },
      client: { one: 'client', many: 'clients' }
    }
  };

  // The case of the default word inside each text. Other keys use the genitive.
  const CASES = {
    'nav.sites': 'many',
    'count.sites': 'many',
    'home.siteFilterAria': 'instr',
    'home.allSites': 'many',
    'field.site': 'one',
    'add.siteHint': 'acc',
    'site.none': 'gen',
    'site.newOption': 'one',
    'site.deletedName': 'one',
    'err.siteNameRequired': 'gen',
    'err.siteNameExists': 'one',
    'sites.title': 'many',
    'sites.desc': 'acc',
    'sites.add': 'acc',
    'sites.addWorkHere': 'acc',
    'sites.emptyTitle': 'manyGen',
    'sites.emptyText': 'acc',
    'sites.note': 'gen',
    'sites.editAria': 'acc',
    'sites.deleteAria': 'acc',
    'sites.mySites': 'many',
    'sites.listTitle': 'many',
    'sites.entriesTitle': 'loc',
    'sites.emptyPeriodTitle': 'loc',
    'sites.emptyPeriodText': 'acc',
    'sites.back': 'manyGen',
    'modal.newSiteTitle': 'one',
    'modal.editSiteTitle': 'acc',
    'field.siteName': 'gen',
    'modal.editSiteNote': 'gen',
    'modal.deleteSiteTitle': 'acc',
    'modal.deleteSiteText': 'manyGen',
    'modal.deleteSiteUsed': 'acc',
    'toast.siteAdded': 'acc',
    'toast.siteUpdated': 'acc',
    'toast.siteDeleted': 'acc',
    'toast.siteDeletedAlready': 'acc',
    'data.sitesStat': 'many',
    'data.note': 'many',
    'entry.editHint': 'acc',
    'entry.otherTitle': 'gen',
    'entry.othersEmpty': 'gen',
    'entry.othersMore': 'gen'
  };

  const TEXT = {
    uk: {
      title: 'Назва вкладки',
      desc: 'Слово для місця робіт: будова, салон, обʼєкт, клієнт. Воно показується у вкладці, формі запису, фільтрі та підсумках. Назви вже доданих місць не змінюються.',
      group: 'Готові назви',
      custom: 'Своя назва',
      placeholder: 'Наприклад: Студія',
      hint: 'До 40 знаків. Своє слово показується як є, множину застосунок утворює сам.',
      apply: 'Застосувати',
      reset: 'Скинути',
      preview: 'Вкладка: {name}',
      errEmpty: 'Напишіть назву.'
    },
    en: {
      title: 'Tab name',
      desc: 'The word for the place of work: site, salon, object, client. It shows in the tab, the entry form, the filter and the totals. Names of saved places do not change.',
      group: 'Ready names',
      custom: 'Your own name',
      placeholder: 'For example: Studio',
      hint: 'Up to 40 characters. Your word shows as you type it; the app makes the plural itself.',
      apply: 'Apply',
      reset: 'Reset',
      preview: 'Tab: {name}',
      errEmpty: 'Enter a name.'
    },
    pl: {
      title: 'Nazwa zakładki',
      desc: 'Słowo na miejsce pracy: budowa, salon, obiekt, klient. Pokazuje się w zakładce, formularzu wpisu, filtrze i podsumowaniach. Nazwy zapisanych miejsc się nie zmieniają.',
      group: 'Gotowe nazwy',
      custom: 'Własna nazwa',
      placeholder: 'Na przykład: Studio',
      hint: 'Do 40 znaków. Własne słowo pokazuje się bez zmian, liczbę mnogą tworzy aplikacja.',
      apply: 'Zastosuj',
      reset: 'Wyczyść',
      preview: 'Zakładka: {name}',
      errEmpty: 'Wpisz nazwę.'
    }
  };

  const esc = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));

  function lang() {
    return I18n.getLang();
  }

  function text(key, params) {
    const map = TEXT[lang()] || TEXT.uk;
    let value = map[key] || TEXT.uk[key] || '';
    if (params) {
      Object.keys(params).forEach((name) => { value = value.split('{' + name + '}').join(String(params[name])); });
    }
    return value;
  }

  /* ---------- The chosen word ---------- */

  function pluralUk(word) {
    if (/[а]$/.test(word)) return word.slice(0, -1) + 'и';
    if (/[я]$/.test(word)) return word.slice(0, -1) + 'ї';
    if (/[о]$/.test(word)) return word.slice(0, -1) + 'а';
    return word + 'и';
  }

  function pluralPl(word) {
    if (/a$/.test(word)) return word.slice(0, -1) + 'y';
    if (/o$/.test(word)) return word.slice(0, -1) + 'a';
    if (/[sxz]$|[cs]h$/.test(word)) return word + 'e';
    return word + 'y';
  }

  function customForms(word) {
    if (lang() === 'en') {
      const many = /s$/i.test(word) ? word : word + 's';
      return { one: word, many: many };
    }
    if (lang() === 'pl') {
      const many = pluralPl(word);
      return { one: word, gen: word, acc: word, loc: word, instr: word, many: many, manyGen: many, manyInstr: many };
    }
    const many = pluralUk(word);
    return { one: word, gen: word, acc: word, loc: word, instr: word, many: many, manyGen: many, manyInstr: many };
  }

  function normalize(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const custom = String(src.custom == null ? '' : src.custom).replace(/\s+/g, ' ').trim().slice(0, CUSTOM_MAX);
    let preset = src.preset == null ? '' : String(src.preset);
    if (preset === 'custom') {
      if (!custom) preset = DEFAULT_PRESET;
    } else if (!PRESETS.includes(preset)) {
      preset = DEFAULT_PRESET;
    }
    return { preset: preset, custom: custom };
  }

  function readStored() {
    let raw = '';
    try { raw = localStorage.getItem(KEY) || ''; } catch (error) { raw = ''; }
    if (!raw) return normalize(null);
    try {
      const parsed = JSON.parse(raw);
      if (typeof parsed === 'string') return normalize({ preset: 'custom', custom: parsed });
      return normalize(parsed);
    } catch (error) {
      return normalize({ preset: 'custom', custom: raw });
    }
  }

  let current = readStored();

  function get() {
    return { preset: current.preset, custom: current.custom };
  }

  // A backup file may have no tab name: then the app keeps the one on the phone.
  function parse(raw) {
    if (raw == null || raw === '') return null;
    if (typeof raw !== 'object' && typeof raw !== 'string') return null;
    return normalize(raw);
  }

  function set(value) {
    current = normalize(value);
    try {
      localStorage.setItem(KEY, JSON.stringify(current));
    } catch (error) {
      return false;
    }
    // app.js shows the app again on this event, so the new word shows at once.
    window.dispatchEvent(new CustomEvent('santehnik:langchange', { detail: { tabName: current.preset } }));
    return true;
  }

  function reset() {
    return set({ preset: DEFAULT_PRESET, custom: '' });
  }

  function forms() {
    if (current.preset === 'custom' && current.custom) return customForms(current.custom);
    const map = FORMS[lang()] || FORMS.uk;
    return map[current.preset] || map[DEFAULT_PRESET];
  }

  /* ---------- Text ---------- */

  // The word takes the case of the text: “Будова” stays a heading, “будова” stays mid-sentence.
  function cap(word, sample) {
    const first = String(sample || '').charAt(0);
    if (!first || !word) return word;
    if (first === first.toUpperCase() && first !== first.toLowerCase()) {
      return word.charAt(0).toUpperCase() + word.slice(1);
    }
    if (first === first.toLowerCase() && first !== first.toUpperCase()) {
      return word.charAt(0).toLowerCase() + word.slice(1);
    }
    return word;
  }

  function pick(kind, base, sample) {
    const f = forms();
    if (kind === 'base') kind = base;
    const word = f[kind] || f.one || '';
    return cap(word, sample);
  }

  const UK_SUFFIX = {
    '': 'manyGen', 'а': 'one', 'и': 'base', 'у': 'acc', 'і': 'loc', 'ою': 'instr',
    'ами': 'manyInstr', 'ах': 'many'
  };
  const PL_SUFFIX = {
    '': 'manyGen', 'a': 'one', 'y': 'base', 'ę': 'acc', 'ie': 'loc', 'ą': 'instr',
    'ami': 'manyInstr', 'ach': 'many', 'ów': 'manyGen'
  };

  // The word “нова/новий/нове” in front of the name must agree with its gender.
  const GENDER = { site: 'f', flat: 'f', object: 'm', salon: 'm', office: 'm', shop: 'm', house: 'm', client: 'm' };

  function gender() {
    if (current.preset === 'custom' && current.custom) {
      if (/[ая]$/.test(current.custom) || /a$/i.test(current.custom)) return 'f';
      if (/[ое]$/.test(current.custom) || /o$/i.test(current.custom)) return 'n';
      return 'm';
    }
    return GENDER[current.preset] || 'f';
  }

  function agree(value) {
    const g = gender();
    if (g === 'f') return value;
    if (lang() === 'pl') {
      const word = g === 'n' ? 'Nowe' : 'Nowy';
      return value.replace(/Nowa|Nową/g, word);
    }
    if (lang() !== 'uk') return value;
    const word = g === 'n' ? 'Нове' : 'Новий';
    return value.replace(/Нова|Нову/g, word).replace(/нова|нову/g, word.toLowerCase());
  }

  // Polish phrases need other cases than Ukrainian ones.
  const CASE_OVERRIDES = {
    pl: {
      'home.siteFilterAria': 'gen',
      'sites.back': 'many'
    }
  };

  function baseCase(key) {
    const over = CASE_OVERRIDES[lang()];
    if (over && over[key]) return over[key];
    return CASES[key] || 'gen';
  }

  function localize(value, key) {
    const base = baseCase(key);
    if (CASES[key] && /Нов|Now/.test(value)) value = agree(value);
    if (lang() === 'en') {
      if (!/sites?\b/i.test(value)) return value;
      return value.replace(/\b(sites?)\b/gi, (match) => pick(/s$/i.test(match) ? 'many' : 'one', base, match));
    }
    if (lang() === 'pl') {
      if (!/budow|budów/i.test(value)) return value;
      return value.replace(/([Bb])udow(ami|ach|a|ę|ie|ą|y)?|([Bb])udów/g, (match, letter, suffix) => {
        if (/budów$/.test(match)) return pick('manyGen', base, match);
        return pick(PL_SUFFIX[suffix || ''] || 'base', base, match);
      });
    }
    if (!/будов/i.test(value)) return value;
    return value.replace(/([Бб])удов(ою|ами|ах|а|и|у|і)?/g, (match, letter, suffix) =>
      pick(UK_SUFFIX[suffix || ''] || 'base', base, match));
  }

  function label(preset) {
    const map = FORMS[lang()] || FORMS.uk;
    const f = map[preset] || map[DEFAULT_PRESET];
    return cap(f.one, 'A');
  }

  /* ---------- Settings card ---------- */

  const CARD_ICON = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 21V6.5A2.5 2.5 0 0 1 6.5 4h5A2.5 2.5 0 0 1 14 6.5V21"/><path d="M14 10h3.5A2.5 2.5 0 0 1 20 12.5V21"/><path d="M2.5 21h19"/><path d="M7.5 8h2M7.5 12h2M7.5 16h2"/></svg>';

  function settingsCard() {
    const chosen = current.preset === 'custom' && current.custom
      ? current.custom + ' / ' + (forms().many || current.custom)
      : cap(forms().many || forms().one, 'A');

    const buttons = PRESETS.map((id) => {
      const active = current.preset === id;
      return '<button type="button" class="lang-option worklog-option' + (active ? ' is-active' : '') + '"' +
        ' data-tabname-preset="' + esc(id) + '" aria-pressed="' + active + '">' +
        '<span class="worklog-option-label">' + esc(label(id)) + '</span>' +
        '<span class="lang-option-check" aria-hidden="true">✓</span>' +
        '</button>';
    }).join('');

    const customActive = current.preset === 'custom';

    return '' +
      '<section class="settings-card" aria-labelledby="settings-tabname-title">' +
        '<div class="settings-card-head">' +
          '<span class="settings-card-icon" aria-hidden="true">' + CARD_ICON + '</span>' +
          '<div>' +
            '<h3 class="settings-card-title" id="settings-tabname-title">' + esc(text('title')) + '</h3>' +
            '<p class="settings-card-desc">' + esc(text('desc')) + '</p>' +
          '</div>' +
        '</div>' +
        '<p class="settings-group-label">' + esc(text('group')) + '</p>' +
        '<div class="option-list" role="group" aria-label="' + esc(text('group')) + '">' + buttons + '</div>' +
        '<form id="tabname-form" class="worklog-custom" novalidate>' +
          '<label class="worklog-custom-label" for="tabname-custom">' + esc(text('custom')) + '</label>' +
          '<input type="text" id="tabname-custom" name="tabname" maxlength="' + CUSTOM_MAX + '" autocomplete="off"' +
            ' enterkeyhint="done" placeholder="' + esc(text('placeholder')) + '"' +
            ' value="' + esc(customActive ? current.custom : '') + '">' +
          '<p class="hint">' + esc(text('hint')) + '</p>' +
          '<p class="field-error" id="err-tabname" role="alert" hidden></p>' +
          '<button type="submit" class="btn btn-primary">' + esc(text('apply')) + '</button>' +
        '</form>' +
        '<p class="form-note settings-note" aria-live="polite">' + esc(text('preview', { name: chosen })) + '</p>' +
        '<button type="button" class="btn btn-ghost" data-tabname-reset>' + esc(text('reset')) + '</button>' +
      '</section>';
  }

  /* ---------- Events ---------- */

  function showError(message) {
    const error = document.getElementById('err-tabname');
    const input = document.getElementById('tabname-custom');
    if (error) { error.textContent = message || ''; error.hidden = !message; }
    if (input) input.setAttribute('aria-invalid', message ? 'true' : 'false');
  }

  document.addEventListener('click', (event) => {
    const target = event.target.closest && event.target.closest('[data-tabname-preset]');
    if (target) {
      showError('');
      set({ preset: target.getAttribute('data-tabname-preset'), custom: current.custom });
      return;
    }
    if (event.target.closest && event.target.closest('[data-tabname-reset]')) {
      showError('');
      reset();
    }
  });

  document.addEventListener('submit', (event) => {
    const form = event.target;
    if (!form || form.id !== 'tabname-form') return;
    event.preventDefault();
    const input = document.getElementById('tabname-custom');
    const word = String(input ? input.value : '').replace(/\s+/g, ' ').trim();
    if (!word) {
      showError(text('errEmpty'));
      if (input) input.focus();
      return;
    }
    showError('');
    set({ preset: 'custom', custom: word });
  });

  /* ---------- Hook into the app ---------- */

  const baseT = I18n.t.bind(I18n);
  I18n.t = function (key, params) {
    const value = baseT(key, params);
    if (typeof value !== 'string' || !value) return value;
    return localize(value, key);
  };

  const screens = window.SantehnikScreens;
  if (screens && typeof screens.renderSettings === 'function') {
    const baseSettings = screens.renderSettings;
    screens.renderSettings = function (ctx) {
      const html = baseSettings(ctx);
      const marker = '<section class="settings-card" aria-labelledby="settings-theme-title">';
      return html.indexOf(marker) === -1 ? html.replace('</div>', settingsCard() + '</div>') : html.replace(marker, settingsCard() + marker);
    };
  }

  window.SantehnikTabName = {
    KEY,
    DEFAULT_PRESET,
    presets: () => PRESETS.slice(),
    max: CUSTOM_MAX,
    get,
    set,
    reset,
    normalize,
    parse,
    label,
    forms,
    gender,
    settingsCard
  };
})();
