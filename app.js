(() => {
  'use strict';

  const I18n = window.SantehnikI18n;
  const t = (key, params) => I18n.t(key, params);

  /* =========================================================
     Constants
     ========================================================= */

  const STORAGE_KEY = 'santehnik.v1';
  const MONEY_LOCALE = 'pl-PL';
  const TYPE_COLORS = [
    '#5B9BFF', '#FFB454', '#4FD1B5', '#B794F6', '#F68BC2', '#4CC9E8', '#FF9A6B', '#A8B6CC'
  ];

  // Ready examples. Prices are only a starting point: Artem can edit or delete them.
  // The name and unit are kept in Ukrainian in the saved data; i18n.js shows them in the chosen language.
  const SEED_TYPES = [
    { id: 'seed-pipe-16', name: 'Труба 16 мм', unit: 'метр', priceGr: 1200 },
    { id: 'seed-pipe-20', name: 'Труба 20 мм', unit: 'метр', priceGr: 1500 },
    { id: 'seed-pipe-25', name: 'Труба 25 мм', unit: 'метр', priceGr: 2000 },
    { id: 'seed-battery', name: 'Батарея', unit: 'штука', priceGr: 15000 },
    { id: 'seed-water-point', name: 'Точка води', unit: 'штука', priceGr: 25000 },
    { id: 'seed-sewer-point', name: 'Точка каналізації', unit: 'штука', priceGr: 30000 }
  ];

  /* =========================================================
     Small helpers
     ========================================================= */

  const ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const pad2 = (n) => String(n).padStart(2, '0');
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ESC_MAP[ch]);

  const moneyFormatter = new Intl.NumberFormat(MONEY_LOCALE, {
    style: 'currency',
    currency: 'PLN',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  const qtyFormatter = new Intl.NumberFormat(MONEY_LOCALE, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 3
  });

  // Money is kept in grosze (1 zł = 100 grosze). Quantity is kept in thousandths.
  function formatMoney(grosze) {
    return moneyFormatter.format((Number(grosze) || 0) / 100);
  }
  function formatQty(qtyMilli) {
    return qtyFormatter.format((Number(qtyMilli) || 0) / 1000);
  }
  function formatPriceInput(priceGr) {
    return (priceGr / 100).toFixed(2).replace('.', ',');
  }
  // Quantity for an input field: no thousands groups, a comma for decimals.
  function formatQtyInput(qtyMilli) {
    const whole = Math.floor((Number(qtyMilli) || 0) / 1000);
    const frac = String((Number(qtyMilli) || 0) % 1000).padStart(3, '0').replace(/0+$/, '');
    return frac ? `${whole},${frac}` : String(whole);
  }
  function costGrFor(qtyMilli, priceGr) {
    return Math.round((qtyMilli * priceGr) / 1000);
  }

  function uid() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return window.crypto.randomUUID();
    }
    return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  }

  function entriesCountLabel(n) {
    return t('count.entries', { n });
  }
  function typesCountLabel(n) {
    return t('count.types', { n });
  }
  function sitesCountLabel(n) {
    return t('count.sites', { n });
  }

  /* =========================================================
     Icons
     ========================================================= */

  const ICONS = {
    home: '<path d="M3 10.8 12 3.5l9 7.3"/><path d="M5.5 9.6V20a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V9.6"/><path d="M9.5 21v-6.5h5V21"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    tag: '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13.2V3h10.2l7.4 7.4a2 2 0 0 1 0 3Z"/><circle cx="7.6" cy="7.6" r="1.2" fill="currentColor" stroke="none"/>',
    pin: '<path d="M12 21s7-6.1 7-11.5a7 7 0 1 0-14 0C5 14.9 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/>',
    sites: '<path d="M4 21V5.5A1.5 1.5 0 0 1 5.5 4h7A1.5 1.5 0 0 1 14 5.5V21"/><path d="M14 10h4.5A1.5 1.5 0 0 1 20 11.5V21"/><path d="M2.5 21h19"/><path d="M7 8h3M7 12h3M7 16h3M17 14h.01M17 17.5h.01"/>',
    chevronLeft: '<path d="m15 18-6-6 6-6"/>',
    chevronRight: '<path d="m9 18 6-6-6-6"/>',
    trash: '<path d="M4 7h16"/><path d="M9.5 7V4.5h5V7"/><path d="m6.5 7 .9 12.2a1.3 1.3 0 0 0 1.3 1.2h6.6a1.3 1.3 0 0 0 1.3-1.2L17.5 7"/><path d="M10 11v5.5M14 11v5.5"/>',
    edit: '<path d="M4 20h4.2L19 9.2a2.2 2.2 0 0 0-3.1-3.1L5 16.9 4 20Z"/><path d="m14.5 7.5 3 3"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 7.6h.01"/>',
    clipboard: '<rect x="5" y="4" width="14" height="17" rx="3"/><path d="M9 4.6V3.5h6v1.1"/><path d="M9 10h6M9 14h6M9 18h3"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20c.8-4 3.9-6.2 7.5-6.2s6.7 2.2 7.5 6.2"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.8 3 2.8 15 0 18M12 3c-2.8 3-2.8 15 0 18"/>',
    backup: '<path d="M12 3v12"/><path d="m7.5 10.5 4.5 4.5 4.5-4.5"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
    note: '<path d="M5.5 3.5h9.2L19 7.8v12.7a1 1 0 0 1-1 1H5.5a1 1 0 0 1-1-1v-16a1 1 0 0 1 1-1Z"/><path d="M14.7 3.5v4.3H19"/><path d="M8 12h8M8 15.5h6"/>'
  };

  function icon(name, extraClass = '') {
    const cls = extraClass ? `icon ${extraClass}` : 'icon';
    return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
  }

  /* =========================================================
     Dates and number parsing
     ========================================================= */

  function localDateString(date = new Date()) {
    return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
  }

  function parseDateParts(dateStr) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr || ''));
    if (!match) return null;
    const y = Number(match[1]);
    const m = Number(match[2]);
    const d = Number(match[3]);
    if (m < 1 || m > 12 || d < 1 || d > 31) return null;
    const date = new Date(y, m - 1, d);
    if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return null;
    return { y, m, d, weekday: date.getDay() };
  }
  function isValidDateStr(dateStr) {
    return parseDateParts(dateStr) !== null;
  }

  function dateHeading(dateStr) {
    return I18n.formatDateHeading(dateStr);
  }

  function formatDateLong(dateStr) {
    return I18n.formatDateLong(dateStr);
  }

  // Accepts "12", "12,5" or "12.5" and returns thousandths, or null when invalid.
  function parseQtyMilli(raw) {
    const s = String(raw ?? '').trim().replace(/\s+/g, '').replace(',', '.');
    if (!/^\d{1,6}(\.\d{1,3})?$/.test(s)) return null;
    const [whole, frac = ''] = s.split('.');
    const value = Number(whole) * 1000 + Number((frac + '000').slice(0, 3));
    if (value <= 0 || value > 100000000) return null; // up to 100 000 units
    return value;
  }

  // Accepts "15", "15,5" or "15.50" and returns grosze, or null when invalid.
  function parsePriceGr(raw) {
    const s = String(raw ?? '').trim().replace(/\s+/g, '').replace(',', '.');
    if (!/^\d{1,6}(\.\d{1,2})?$/.test(s)) return null;
    const [whole, frac = ''] = s.split('.');
    const value = Number(whole) * 100 + Number((frac + '00').slice(0, 2));
    if (value <= 0 || value > 10000000) return null; // up to 100 000 zł
    return value;
  }

  /* =========================================================
     Saved data
     ========================================================= */

  function seedWorkTypes() {
    const createdAt = Date.now();
    return SEED_TYPES.map((type) => ({ ...type, createdAt }));
  }

  function normalizeType(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const name = String(raw.name ?? '').trim().replace(/\s+/g, ' ').slice(0, 60);
    const unit = String(raw.unit ?? '').trim().replace(/\s+/g, ' ').slice(0, 24);
    const priceGr = Number(raw.priceGr);
    if (!name || !unit || !Number.isInteger(priceGr) || priceGr <= 0 || priceGr > 10000000) return null;
    return {
      id: raw.id != null ? String(raw.id).slice(0, 100) : uid(),
      name,
      unit,
      priceGr,
      createdAt: Number.isFinite(Number(raw.createdAt)) ? Number(raw.createdAt) : 0
    };
  }

  function normalizeSite(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const name = String(raw.name ?? '').trim().replace(/\s+/g, ' ').slice(0, 80);
    if (!name) return null;
    return {
      id: raw.id != null ? String(raw.id).slice(0, 100) : uid(),
      name,
      createdAt: Number.isFinite(Number(raw.createdAt)) ? Number(raw.createdAt) : 0
    };
  }

  function normalizeEntry(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const name = String(raw.name ?? '').trim().slice(0, 60);
    const unit = String(raw.unit ?? '').trim().slice(0, 24);
    const qtyMilli = Number(raw.qtyMilli);
    const priceGr = Number(raw.priceGr);
    if (raw.id == null || raw.typeId == null) return null;
    if (!name || !unit || !isValidDateStr(raw.date)) return null;
    if (!Number.isInteger(qtyMilli) || qtyMilli <= 0 || qtyMilli > 100000000) return null;
    if (!Number.isInteger(priceGr) || priceGr <= 0 || priceGr > 10000000) return null;
    return {
      id: String(raw.id).slice(0, 100),
      typeId: String(raw.typeId).slice(0, 100),
      date: raw.date,
      qtyMilli,
      priceGr,
      name,
      unit,
      siteId: raw.siteId != null ? String(raw.siteId).slice(0, 100) : '',
      siteName: String(raw.siteName ?? '').trim().replace(/\s+/g, ' ').slice(0, 80),
      comment: normalizeComment(raw.comment),
      createdAt: Number.isFinite(Number(raw.createdAt)) ? Number(raw.createdAt) : 0
    };
  }

  function normalizeComment(raw) {
    return String(raw ?? '').replace(/\r\n?/g, '\n').trim().slice(0, 500);
  }

  function writeDataRaw(workTypes, entries, sites, worklog) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 5, workTypes, entries, sites, worklog: I18n.normalizeWorklog(worklog) }));
      return true;
    } catch (error) {
      console.warn('Could not save the data', error);
      return false;
    }
  }

  function loadData() {
    let raw = null;
    try {
      raw = localStorage.getItem(STORAGE_KEY);
    } catch (error) {
      console.warn('Could not read the data', error);
    }

    if (raw !== null) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.workTypes) && Array.isArray(parsed.entries)) {
          return {
            workTypes: parsed.workTypes.map(normalizeType).filter(Boolean),
            entries: parsed.entries.map(normalizeEntry).filter(Boolean),
            sites: Array.isArray(parsed.sites) ? parsed.sites.map(normalizeSite).filter(Boolean) : [],
            worklog: I18n.normalizeWorklog(parsed.worklog)
          };
        }
      } catch (error) {
        console.warn('Saved data is damaged', error);
      }
    }

    const seeded = seedWorkTypes();
    if (raw === null) writeDataRaw(seeded, [], [], I18n.normalizeWorklog(null));
    return { workTypes: seeded, entries: [], sites: [], worklog: I18n.normalizeWorklog(null) };
  }

  /* =========================================================
     State
     ========================================================= */

  const initialNow = new Date();
  const initialData = loadData();

  const state = {
    workTypes: initialData.workTypes,
    entries: initialData.entries,
    sites: initialData.sites,
    worklog: initialData.worklog,
    worklogDraft: initialData.worklog.custom || '',
    worklogError: '',
    customOpen: initialData.worklog.preset === 'custom',
    tab: 'home',                 // home | add | sites | types | settings
    mode: 'month',               // month | year
    homeYear: initialNow.getFullYear(),
    homeMonth: initialNow.getMonth() + 1, // 1..12
    siteFilter: 'all',
    siteView: 'list',            // list | detail
    siteDetailKey: null,
    add: {
      date: localDateString(initialNow),
      typeId: '',
      siteId: '',
      qty: '',
      comment: ''
    },
    modal: null,
    toast: null
  };

  let lastFocused = null;
  let toastTimer = null;

  /* =========================================================
     Calculations for the summary
     ========================================================= */

  function entriesForMonth(year, month) {
    const prefix = `${year}-${pad2(month)}`;
    return state.entries.filter((entry) => entry.date.slice(0, 7) === prefix);
  }
  function entriesForYear(year) {
    const prefix = String(year);
    return state.entries.filter((entry) => entry.date.slice(0, 4) === prefix);
  }
  function totalCostGr(entries) {
    return entries.reduce((sum, entry) => sum + costGrFor(entry.qtyMilli, entry.priceGr), 0);
  }
  function entryDisplayName(entry) {
    const type = state.workTypes.find((item) => item.id === entry.typeId);
    return type ? I18n.typeName(type) : entry.name;
  }

  // Same work type (and same unit) is added together: quantity and cost.
  // Entries keep their own price, so an old entry never changes when a price is edited.
  function buildGroups(entries) {
    const map = new Map();
    for (const entry of entries) {
      const key = `${entry.typeId}|${I18n.unitKey(entry.unit)}`;
      let group = map.get(key);
      if (!group) {
        group = {
          key,
          typeId: entry.typeId,
          name: entryDisplayName(entry),
          unit: entry.unit,
          qtyMilli: 0,
          costGr: 0,
          count: 0
        };
        map.set(key, group);
      }
      group.qtyMilli += entry.qtyMilli;
      group.costGr += costGrFor(entry.qtyMilli, entry.priceGr);
      group.count += 1;
    }
    return Array.from(map.values()).sort((a, b) => b.costGr - a.costGr || a.name.localeCompare(b.name, I18n.locale()));
  }

  function colorForType(id) {
    const text = String(id || '');
    let hash = 0;
    for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
    return TYPE_COLORS[hash % TYPE_COLORS.length];
  }

  /* =========================================================
     Sites: saved list, entry snapshots and period groups
     ========================================================= */

  function currentPeriodEntries() {
    return state.mode === 'month'
      ? entriesForMonth(state.homeYear, state.homeMonth)
      : entriesForYear(state.homeYear);
  }

  function siteById(id) {
    return state.sites.find((site) => site.id === id) || null;
  }

  function sortedSites() {
    return state.sites.slice().sort((a, b) => a.name.localeCompare(b.name, I18n.locale()));
  }

  function entrySiteLabel(entry) {
    if (!entry) return '';
    if (entry.siteName) return entry.siteName;
    const site = siteById(entry.siteId);
    return site ? site.name : '';
  }

  // The key keeps entries tied to a saved site by id. If the site was deleted,
  // the saved name snapshot and id still form a separate history group.
  function entrySiteFilterKey(entry) {
    if (entry.siteId) return 'site:' + entry.siteId;
    if (entry.siteName) return 'name:' + entry.siteName;
    return 'none';
  }

  function filterEntriesBySite(entries, filterKey) {
    if (!filterKey || filterKey === 'all') return entries;
    return entries.filter((entry) => entrySiteFilterKey(entry) === filterKey);
  }

  function getSiteFilterOptions() {
    const options = [{ key: 'all', label: t('home.allSites') }];
    const savedIds = new Set(state.sites.map((site) => site.id));
    for (const site of sortedSites()) {
      options.push({ key: 'site:' + site.id, label: site.name });
    }
    const seen = new Set();
    for (const entry of state.entries) {
      const key = entrySiteFilterKey(entry);
      if (key === 'none' || seen.has(key)) continue;
      if (key.startsWith('site:') && savedIds.has(key.slice(5))) continue;
      seen.add(key);
      options.push({ key, label: entrySiteLabel(entry) || t('site.deletedName') });
    }
    if (state.entries.some((entry) => entrySiteFilterKey(entry) === 'none')) {
      options.push({ key: 'none', label: t('site.none') });
    }
    return options;
  }

  function makeSiteGroup(key, name, options, entries) {
    const workGroups = buildGroups(entries);
    return {
      key,
      name,
      saved: Boolean(options.saved),
      unsited: Boolean(options.unsited),
      deleted: Boolean(options.deleted),
      site: options.site || null,
      entries,
      workGroups,
      totalGr: totalCostGr(entries)
    };
  }

  function getSiteGroups(entries) {
    const savedIds = new Set(state.sites.map((site) => site.id));
    const savedGroups = sortedSites().map((site) => {
      const siteEntries = entries.filter((entry) => entry.siteId === site.id);
      return makeSiteGroup('site:' + site.id, site.name, { saved: true, site }, siteEntries);
    });

    const otherMap = new Map();
    for (const entry of entries) {
      const key = entrySiteFilterKey(entry);
      if (key.startsWith('site:') && savedIds.has(key.slice(5))) continue;
      let group = otherMap.get(key);
      if (!group) {
        const unsited = key === 'none';
        const name = unsited ? t('site.none') : (entrySiteLabel(entry) || t('site.deletedName'));
        group = { key, name, unsited, deleted: !unsited, entries: [] };
        otherMap.set(key, group);
      }
      group.entries.push(entry);
    }
    const others = Array.from(otherMap.values())
      .map((group) => makeSiteGroup(group.key, group.name, { unsited: group.unsited, deleted: group.deleted }, group.entries))
      .sort((a, b) => b.totalGr - a.totalGr || a.name.localeCompare(b.name, I18n.locale()));

    const active = savedGroups.filter((group) => group.entries.length)
      .sort((a, b) => b.totalGr - a.totalGr || a.name.localeCompare(b.name, I18n.locale()));
    const empty = savedGroups.filter((group) => !group.entries.length)
      .sort((a, b) => a.name.localeCompare(b.name, I18n.locale()));
    return active.concat(empty, others);
  }

  function findSiteGroup(key, entries) {
    return getSiteGroups(entries || state.entries).find((group) => group.key === key) || null;
  }

  /* =========================================================
     Main render
     ========================================================= */

  const mainEl = document.getElementById('main');
  const navEl = document.getElementById('bottom-nav');
  const modalRoot = document.getElementById('modal-root');
  const toastRoot = document.getElementById('toast-root');

  // Shared helpers and state for the screens in screens.js.
  function screenCtx() {
    return {
      state, t, esc, icon, I18n,
      findSiteGroup, currentPeriodEntries, getSiteGroups, totalCostGr,
      periodTitle, renderPeriodToolbar, formatMoney, sitesCountLabel,
      entriesCountLabel, typesCountLabel, buildGroups, entrySiteFilterKey,
      renderSummaryRow, renderEntriesByDate, formatPriceInput, siteById,
      formatQty, costGrFor, entryDisplayName, entrySiteLabel, formatDateLong,
      colorForType
    };
  }

  function ensureAddType() {
    if (state.add.typeId && !state.workTypes.some((type) => type.id === state.add.typeId)) {
      state.add.typeId = '';
    }
  }

  function ensureAddSite() {
    if (state.add.siteId && !state.sites.some((site) => site.id === state.add.siteId)) {
      state.add.siteId = '';
    }
  }

  function ensureSiteFilter() {
    if (state.siteFilter === 'all') return;
    if (!getSiteFilterOptions().some((option) => option.key === state.siteFilter)) {
      state.siteFilter = 'all';
    }
  }

  function ensureSiteDetail() {
    if (state.tab !== 'sites' || state.siteView !== 'detail' || !state.siteDetailKey) return;
    if (!findSiteGroup(state.siteDetailKey, state.entries)) {
      state.siteView = 'list';
      state.siteDetailKey = null;
    }
  }

  function render() {
    ensureAddType();
    ensureAddSite();
    ensureSiteFilter();
    ensureSiteDetail();

    if (state.tab === 'home') {
      mainEl.innerHTML = renderHome();
    } else if (state.tab === 'add') {
      mainEl.innerHTML = renderAdd();
    } else if (state.tab === 'sites') {
      mainEl.innerHTML = window.SantehnikScreens.renderSites(screenCtx());
    } else if (state.tab === 'settings') {
      mainEl.innerHTML = window.SantehnikScreens.renderSettings(screenCtx());
    } else {
      mainEl.innerHTML = renderTypes();
    }
    renderNav();
    updateSettingsButton();
  }

  function updateSettingsButton() {
    const btn = document.getElementById('settings-open-btn');
    if (!btn) return;
    const active = state.tab === 'settings';
    btn.classList.toggle('is-active', active);
    if (active) btn.setAttribute('aria-current', 'page');
    else btn.removeAttribute('aria-current');
    btn.setAttribute('aria-label', t('settings.buttonAria'));
  }

  function renderNav() {
    const tabs = [
      { id: 'home', label: t('nav.home'), icon: 'home' },
      { id: 'add', label: t('nav.add'), icon: 'plus' },
      { id: 'sites', label: t('nav.sites'), icon: 'sites' },
      { id: 'types', label: t('nav.types'), icon: 'tag' }
    ];
    navEl.innerHTML = tabs.map((tab) => {
      const active = state.tab === tab.id;
      return `<button type="button" class="nav-item${active ? ' is-active' : ''}" data-action="go-tab" data-tab="${tab.id}"${active ? ' aria-current="page"' : ''}>
        <span class="nav-icon">${icon(tab.icon)}</span>
        <span class="nav-label">${esc(tab.label)}</span>
      </button>`;
    }).join('');
  }

  /* =========================================================
     Home screen
     ========================================================= */

  function periodTitle() {
    const isMonth = state.mode === 'month';
    return isMonth
      ? `${I18n.monthName(state.homeMonth - 1)} ${state.homeYear}`
      : t('home.yearTitle', { year: state.homeYear });
  }

  function renderPeriodToolbar() {
    const isMonth = state.mode === 'month';
    const nowDate = new Date();
    const isCurrentPeriod = isMonth
      ? (state.homeYear === nowDate.getFullYear() && state.homeMonth === nowDate.getMonth() + 1)
      : state.homeYear === nowDate.getFullYear();
    return `
      <div class="home-toolbar">
        <div class="segmented" role="group" aria-label="${esc(t('home.modeGroup'))}">
          <button type="button" class="seg-btn${isMonth ? ' is-active' : ''}" data-action="set-mode" data-mode="month" aria-pressed="${isMonth}">${esc(t('home.month'))}</button>
          <button type="button" class="seg-btn${!isMonth ? ' is-active' : ''}" data-action="set-mode" data-mode="year" aria-pressed="${!isMonth}">${esc(t('home.year'))}</button>
        </div>
        ${isCurrentPeriod ? '' : `<button type="button" class="today-btn" data-action="go-today" aria-label="${esc(isMonth ? t('home.goCurrentMonth') : t('home.goCurrentYear'))}">${esc(t('home.now'))}</button>`}
      </div>`;
  }

  function renderHomeSiteFilter() {
    const options = getSiteFilterOptions();
    if (options.length <= 1) return '';
    return `
      <div class="site-filter-row">
        <span class="site-filter-icon" aria-hidden="true">${icon('pin')}</span>
        <select id="home-site-filter" aria-label="${esc(t('home.siteFilterAria'))}">
          ${options.map((option) => `<option value="${esc(option.key)}"${option.key === state.siteFilter ? ' selected' : ''}>${esc(option.label)}</option>`).join('')}
        </select>
      </div>`;
  }

  function renderHome() {
    const isMonth = state.mode === 'month';
    const { homeYear: year } = state;
    const rawPeriodEntries = currentPeriodEntries();
    const periodEntries = filterEntriesBySite(rawPeriodEntries, state.siteFilter);
    const groups = buildGroups(periodEntries);
    const totalGr = totalCostGr(periodEntries);

    const title = periodTitle();
    const emptySummaryText = isMonth ? t('home.emptyMonth') : t('home.emptyYear');
    const toolbar = renderPeriodToolbar();
    const siteFilterHtml = renderHomeSiteFilter();

    const summary = `
      <article class="summary-card" aria-labelledby="period-title">
        <div class="summary-orbit" aria-hidden="true"></div>
        <div class="period-nav">
          <button type="button" class="period-arrow" data-action="prev-period" aria-label="${esc(isMonth ? t('home.prevMonth') : t('home.prevYear'))}">${icon('chevronLeft')}</button>
          <div class="period-heading">
            <span class="period-kicker">${esc(isMonth ? t('home.month') : t('home.year'))}</span>
            <h2 id="period-title">${esc(title)}</h2>
          </div>
          <button type="button" class="period-arrow" data-action="next-period" aria-label="${esc(isMonth ? t('home.nextMonth') : t('home.nextYear'))}">${icon('chevronRight')}</button>
        </div>

        <p class="summary-label">${esc(isMonth ? t('home.earnedMonth') : t('home.earnedYear'))}</p>
        <p class="summary-total">${formatMoney(totalGr)}</p>

        <div class="summary-stats">
          <div class="stat-box"><span>${esc(t('home.jobs'))}</span><strong>${periodEntries.length}</strong></div>
          <div class="stat-box"><span>${esc(t('home.workTypes'))}</span><strong>${groups.length}</strong></div>
        </div>

        <div class="breakdown">
          <div class="breakdown-head"><span>${esc(t('home.done'))}</span><span>${esc(t('home.amount'))}</span></div>
          ${groups.length
            ? groups.map(renderSummaryRow).join('')
            : `<p class="breakdown-empty">${esc(emptySummaryText)}</p>`}
        </div>
      </article>`;

    if (isMonth) {
      return `
        ${toolbar}
        ${siteFilterHtml}
        ${summary}
        <section aria-labelledby="entries-title">
          <div class="section-head">
            <h2 id="entries-title">${esc(t('home.monthEntries'))}</h2>
            <span class="count-pill">${esc(entriesCountLabel(periodEntries.length))}</span>
          </div>
          ${renderMonthEntries(periodEntries)}
        </section>`;
    }

    return `
      ${toolbar}
      ${siteFilterHtml}
      ${summary}
      <section aria-labelledby="months-title">
        <div class="section-head">
          <h2 id="months-title">${esc(t('home.monthsOfYear', { year }))}</h2>
        </div>
        <div class="month-list">
          ${renderYearMonths(year)}
        </div>
      </section>`;
  }

  function renderSummaryRow(group) {
    return `
      <div class="breakdown-row">
        <span class="type-dot" style="--dot:${colorForType(group.typeId)}" aria-hidden="true"></span>
        <div class="breakdown-info">
          <span class="breakdown-name">${esc(group.name)}</span>
          <span class="breakdown-qty">${formatQty(group.qtyMilli)} ${esc(I18n.unitQtyLabel(group.unit, group.qtyMilli))}</span>
        </div>
        <span class="breakdown-cost">${formatMoney(group.costGr)}</span>
      </div>`;
  }

  function renderMonthEntries(entries) {
    if (!entries.length) {
      return `
        <div class="empty-card">
          <div class="empty-icon">${icon('clipboard')}</div>
          <h3>${esc(t('home.emptyTitle'))}</h3>
          <p>${esc(t('home.emptyText'))}</p>
          <button type="button" class="btn btn-primary" data-action="go-tab" data-tab="add">${icon('plus')} ${esc(t('home.addWork'))}</button>
        </div>`;
    }
    return renderEntriesByDate(entries);
  }

  function renderEntriesByDate(entries, options = {}) {
    const sorted = entries.slice().sort((a, b) => {
      if (a.date !== b.date) return a.date < b.date ? 1 : -1;
      return (b.createdAt || 0) - (a.createdAt || 0);
    });

    const byDate = new Map();
    for (const entry of sorted) {
      if (!byDate.has(entry.date)) byDate.set(entry.date, []);
      byDate.get(entry.date).push(entry);
    }

    return Array.from(byDate.entries()).map(([date, dayEntries]) => `
      <section class="day-group" aria-label="${esc(dateHeading(date))}">
        <h3 class="day-title">${esc(dateHeading(date))}</h3>
        <div class="entry-list">
          ${dayEntries.map((entry) => renderEntryCard(entry, options)).join('')}
        </div>
      </section>`).join('');
  }

  function renderEntryCard(entry, options = {}) {
    const name = entryDisplayName(entry);
    const unit = I18n.unitQtyLabel(entry.unit, entry.qtyMilli);
    const costGr = costGrFor(entry.qtyMilli, entry.priceGr);
    const siteName = options.hideSite ? '' : entrySiteLabel(entry);
    const comment = String(entry.comment || '').trim();
    const commentPreview = comment.replace(/\s+/g, ' ');
    const openAria = t('home.openEntryAria', { name, qty: formatQty(entry.qtyMilli), unit });
    return `
      <article class="entry-card is-tappable" style="--dot:${colorForType(entry.typeId)}" data-action="open-entry" data-id="${esc(entry.id)}" role="button" tabindex="0" aria-label="${esc(openAria)}">
        <span class="entry-bar" aria-hidden="true"></span>
        <div class="entry-body">
          <div class="entry-top">
            <span class="entry-name">${esc(name)}</span>
            <span class="entry-cost">${formatMoney(costGr)}</span>
          </div>
          ${siteName ? `<div class="entry-site">${icon('pin')}<span>${esc(siteName)}</span></div>` : ''}
          ${comment ? `<div class="entry-comment">${icon('note')}<span>${esc(commentPreview)}</span></div>` : ''}
          <div class="entry-bottom">
            <span class="entry-meta">${formatQty(entry.qtyMilli)} ${esc(unit)} × ${formatMoney(entry.priceGr)}</span>
            <button type="button" class="icon-btn entry-delete" data-action="ask-delete-entry" data-id="${esc(entry.id)}" aria-label="${esc(t('home.deleteEntryAria', { name, qty: formatQty(entry.qtyMilli), unit }))}">${icon('trash')}</button>
          </div>
        </div>
      </article>`;
  }

  function renderYearMonths(year) {
    const nowDate = new Date();
    const rows = [];

    for (let month = 1; month <= 12; month++) {
      const monthEntries = filterEntriesBySite(entriesForMonth(year, month), state.siteFilter);
      const groups = buildGroups(monthEntries);
      const totalGr = totalCostGr(monthEntries);
      const isCurrent = year === nowDate.getFullYear() && month === nowDate.getMonth() + 1;
      const monthLabel = I18n.monthName(month - 1);
      const meta = monthEntries.length
        ? `${entriesCountLabel(monthEntries.length)} · ${typesCountLabel(groups.length)}`
        : t('home.noEntries');
      const rowAria = `${monthLabel}: ${meta}, ${formatMoney(totalGr)}${isCurrent ? ', ' + t('home.currentMonth') : ''}`;

      rows.push(`
        <button type="button" class="month-row${isCurrent ? ' is-current' : ''}${monthEntries.length ? '' : ' is-empty'}" data-action="open-month" data-month="${month}" aria-label="${esc(rowAria)}">
          <span class="month-row-main">
            <span class="month-name">${esc(monthLabel)}${isCurrent ? `<span class="current-tag">${esc(t('home.now'))}</span>` : ''}</span>
            <span class="month-meta">${esc(meta)}</span>
          </span>
          <span class="month-row-side">
            <strong>${formatMoney(totalGr)}</strong>
            ${icon('chevronRight', 'month-chevron')}
          </span>
        </button>`);
    }

    return rows.join('');
  }

  /* =========================================================
     Add work screen
     ========================================================= */

  function getAddPreview() {
    const type = state.workTypes.find((item) => item.id === state.add.typeId) || null;
    const qtyMilli = parseQtyMilli(state.add.qty);
    const costGr = type && qtyMilli ? costGrFor(qtyMilli, type.priceGr) : 0;
    return { type, qtyMilli, costGr };
  }

  function renderAdd() {
    const head = `
      <section class="page-head">
        <h2>${esc(t('add.title'))}</h2>
        <p>${esc(t('add.desc'))}</p>
      </section>`;

    if (!state.workTypes.length) {
      return `
        ${head}
        <div class="empty-card">
          <div class="empty-icon">${icon('tag')}</div>
          <h3>${esc(t('add.noTypesTitle'))}</h3>
          <p>${esc(t('add.noTypesText'))}</p>
          <button type="button" class="btn btn-primary" data-action="open-type-form">${icon('plus')} ${esc(t('add.createType'))}</button>
        </div>`;
    }

    const preview = getAddPreview();
    const unitHtml = preview.type ? esc(I18n.unitLabel(preview.type.unit)) : esc(t('add.defaultUnit'));
    const qtyUnitHtml = preview.type
      ? esc(preview.qtyMilli ? I18n.unitQtyLabel(preview.type.unit, preview.qtyMilli) : I18n.unitLabel(preview.type.unit))
      : esc(t('add.defaultUnit'));
    const hintText = preview.type
      ? t('add.price', { price: formatMoney(preview.type.priceGr), unit: unitHtml })
      : esc(t('add.chooseTypeFirst'));
    const formulaText = !preview.type
      ? esc(t('add.chooseTypeFromList'))
      : (preview.qtyMilli
        ? `${formatQty(preview.qtyMilli)} ${qtyUnitHtml} × ${formatMoney(preview.type.priceGr)}`
        : esc(t('add.enterQty')));

    const options = [
      `<option value="">${esc(t('add.typePlaceholder'))}</option>`,
      ...state.workTypes.map((type) => `<option value="${esc(type.id)}"${type.id === state.add.typeId ? ' selected' : ''}>${esc(I18n.typeName(type))} — ${formatMoney(type.priceGr)} / ${esc(I18n.unitLabel(type.unit))}</option>`)
    ].join('');
    const siteOptions = [
      `<option value="">${esc(t('site.none'))}</option>`,
      ...sortedSites().map((site) => `<option value="${esc(site.id)}"${site.id === state.add.siteId ? ' selected' : ''}>${esc(site.name)}</option>`),
      `<option value="__new__">${esc(t('site.newOption'))}</option>`
    ].join('');

    return `
      ${head}
      <form id="add-form" class="form-card" novalidate>
        <div class="field">
          <label for="add-date">${esc(t('field.date'))}</label>
          <input type="date" id="add-date" name="date" value="${esc(state.add.date)}" required>
          <p class="field-error" id="err-add-date" role="alert" hidden></p>
        </div>

        <div class="field">
          <label for="add-type">${esc(t('field.workType'))}</label>
          <select id="add-type" name="typeId" required>${options}</select>
          <p class="hint" id="add-price-hint">${hintText}</p>
          <p class="field-error" id="err-add-type" role="alert" hidden></p>
        </div>

        <div class="field">
          <label for="add-site">${esc(t('field.site'))}</label>
          <select id="add-site" name="siteId">${siteOptions}</select>
          <p class="hint">${esc(t('add.siteHint'))}</p>
        </div>

        <div class="field">
          <label for="add-qty">${esc(t('field.quantity'))}</label>
          <div class="qty-wrap">
            <input type="text" id="add-qty" name="qty" inputmode="decimal" autocomplete="off" enterkeyhint="done" placeholder="0" value="${esc(state.add.qty)}" aria-describedby="add-qty-help">
            <span class="qty-unit" id="add-unit" aria-hidden="true">${qtyUnitHtml}</span>
          </div>
          <p class="hint" id="add-qty-help">${esc(t('add.qtyHelp'))}</p>
          <p class="field-error" id="err-add-qty" role="alert" hidden></p>
        </div>

        <div class="field">
          <label for="add-comment">${esc(t('field.comment'))}</label>
          <textarea id="add-comment" name="comment" rows="3" maxlength="500" placeholder="${esc(t('add.commentPlaceholder'))}" aria-describedby="add-comment-hint">${esc(state.add.comment)}</textarea>
          <p class="hint" id="add-comment-hint">${esc(t('add.commentHint'))}</p>
        </div>

        <div class="calc-box" aria-live="polite">
          <div class="calc-info">
            <span class="calc-label">${esc(t('add.cost'))}</span>
            <span class="calc-formula" id="calc-formula">${formulaText}</span>
          </div>
          <strong class="calc-total" id="calc-total">${formatMoney(preview.costGr)}</strong>
        </div>

        <button type="submit" class="btn btn-primary btn-xl btn-block">${icon('plus')} ${esc(t('add.submit'))}</button>

        <p class="form-note">${icon('info')}<span>${esc(t('add.note'))}</span></p>
      </form>`;
  }

  function updateAddPreview() {
    const hint = document.getElementById('add-price-hint');
    const unit = document.getElementById('add-unit');
    const formula = document.getElementById('calc-formula');
    const total = document.getElementById('calc-total');
    if (!hint || !unit || !formula || !total) return;

    const preview = getAddPreview();
    hint.textContent = preview.type
      ? t('add.price', { price: formatMoney(preview.type.priceGr), unit: I18n.unitLabel(preview.type.unit) })
      : t('add.chooseTypeFirst');
    unit.textContent = preview.type
      ? (preview.qtyMilli ? I18n.unitQtyLabel(preview.type.unit, preview.qtyMilli) : I18n.unitLabel(preview.type.unit))
      : t('add.defaultUnit');
    formula.textContent = !preview.type
      ? t('add.chooseTypeFromList')
      : (preview.qtyMilli
        ? `${formatQty(preview.qtyMilli)} ${I18n.unitQtyLabel(preview.type.unit, preview.qtyMilli)} × ${formatMoney(preview.type.priceGr)}`
        : t('add.enterQty'));
    total.textContent = formatMoney(preview.costGr);
  }



  /* =========================================================
     Work types screen
     ========================================================= */

  function renderTypes() {
    const head = `
      <section class="page-head">
        <h2>${esc(t('types.title'))}</h2>
        <p>${esc(t('types.desc'))}</p>
      </section>`;

    const list = state.workTypes.length
      ? `<p class="types-count">${esc(typesCountLabel(state.workTypes.length))}</p>
         <div class="type-list">${state.workTypes.map(renderTypeCard).join('')}</div>
         <p class="form-note types-note">${icon('info')}<span>${esc(t('types.note'))}</span></p>`
      : `<div class="empty-card">
           <div class="empty-icon">${icon('tag')}</div>
           <h3>${esc(t('types.emptyTitle'))}</h3>
           <p>${esc(t('types.emptyText'))}</p>
         </div>`;

    return `
      ${head}
      <button type="button" class="btn btn-primary btn-block types-add-btn" data-action="open-type-form">${icon('plus')} ${esc(t('types.add'))}</button>
      ${list}`;
  }

  function renderTypeCard(type) {
    const name = I18n.typeName(type);
    const unit = I18n.unitLabel(type.unit);
    return `
      <article class="type-card">
        <div class="type-card-head">
          <span class="type-dot" style="--dot:${colorForType(type.id)}" aria-hidden="true"></span>
          <div class="type-card-main">
            <h3>${esc(name)}</h3>
            <p><strong>${formatMoney(type.priceGr)}</strong> / ${esc(unit)}</p>
          </div>
        </div>
        <div class="type-card-actions">
          <button type="button" class="btn btn-ghost btn-small" data-action="open-type-form" data-id="${esc(type.id)}" aria-label="${esc(t('types.editAria', { name }))}">${icon('edit')} ${esc(t('common.edit'))}</button>
          <button type="button" class="icon-btn danger-ghost" data-action="ask-delete-type" data-id="${esc(type.id)}" aria-label="${esc(t('types.deleteAria', { name }))}">${icon('trash')}</button>
        </div>
      </article>`;
  }

  /* =========================================================
     Modals (bottom sheets)
     ========================================================= */

  function renderModal() {
    if (!state.modal) {
      modalRoot.innerHTML = '';
      document.body.classList.remove('modal-open');
      return;
    }

    document.body.classList.add('modal-open');
    const modal = state.modal;

    if (modal.kind === 'site-form') {
      if (modal.id && !siteById(modal.id)) {
        state.modal = null;
        renderModal();
        return;
      }
      modalRoot.innerHTML = window.SantehnikScreens.renderSiteFormModal(screenCtx(), modal.id);
    } else if (modal.kind === 'type-form') {
      modalRoot.innerHTML = window.SantehnikScreens.renderTypeFormModal(screenCtx(), modal.id);
    } else if (modal.kind === 'delete-site') {
      const site = siteById(modal.id);
      if (!site) {
        state.modal = null;
        renderModal();
        return;
      }
      const usedCount = state.entries.filter((entry) => entry.siteId === site.id).length;
      const text = usedCount
        ? t('modal.deleteSiteUsed', { name: site.name, count: entriesCountLabel(usedCount) })
        : t('modal.deleteSiteText', { name: site.name });
      modalRoot.innerHTML = window.SantehnikScreens.renderConfirmModal(screenCtx(), {
        title: t('modal.deleteSiteTitle'),
        text: esc(text),
        confirmLabel: t('modal.delete'),
        action: 'confirm-delete-site',
        id: site.id
      });
    } else if (modal.kind === 'delete-type') {
      const type = state.workTypes.find((item) => item.id === modal.id);
      if (!type) {
        state.modal = null;
        renderModal();
        return;
      }
      const name = I18n.typeName(type);
      modalRoot.innerHTML = window.SantehnikScreens.renderConfirmModal(screenCtx(), {
        title: t('modal.deleteTypeTitle'),
        text: esc(t('modal.deleteTypeText', { name })),
        confirmLabel: t('modal.delete'),
        action: 'confirm-delete-type',
        id: type.id
      });
    } else if (modal.kind === 'delete-entry') {
      const entry = state.entries.find((item) => item.id === modal.id);
      if (!entry) {
        state.modal = null;
        renderModal();
        return;
      }
      const name = entryDisplayName(entry);
      const unit = I18n.unitQtyLabel(entry.unit, entry.qtyMilli);
      const costGr = costGrFor(entry.qtyMilli, entry.priceGr);
      modalRoot.innerHTML = window.SantehnikScreens.renderConfirmModal(screenCtx(), {
        title: t('modal.deleteEntryTitle'),
        text: `<strong>${esc(name)}</strong><br>${formatQty(entry.qtyMilli)} ${esc(unit)} · ${esc(formatDateLong(entry.date))}<br>${esc(t('modal.deleteEntryLine', { money: formatMoney(costGr) }))}`,
        confirmLabel: t('modal.delete'),
        action: 'confirm-delete-entry',
        id: entry.id
      });
    } else if (modal.kind === 'entry-detail') {
      const entry = state.entries.find((item) => item.id === modal.id);
      if (!entry) {
        state.modal = null;
        renderModal();
        return;
      }
      modalRoot.innerHTML = window.SantehnikScreens.renderEntryDetailModal(screenCtx(), modal.id);
    }
  }

  // Open the detail sheet of one entry. Tapping another entry in the sheet keeps the same modal.
  function openEntryDetail(id) {
    if (!state.modal) lastFocused = document.activeElement;
    state.modal = { kind: 'entry-detail', id, edit: null, draft: null };
    renderModal();
    const sheet = modalRoot.querySelector('.sheet');
    if (sheet) sheet.scrollTop = 0;
    const focusEl = modalRoot.querySelector('.sheet [data-autofocus]');
    if (focusEl) focusEl.focus({ preventScroll: true });
  }

  const ENTRY_EDIT_FIELDS = ['date', 'site', 'qty', 'comment'];

  // Turn one field of the open entry into an editor. Only these four fields can change.
  function startEntryEdit(field) {
    if (!state.modal || state.modal.kind !== 'entry-detail' || !ENTRY_EDIT_FIELDS.includes(field)) return;
    const entry = state.entries.find((item) => item.id === state.modal.id);
    if (!entry) return;
    state.modal = {
      kind: 'entry-detail',
      id: entry.id,
      edit: field,
      draft: {
        date: entry.date,
        siteId: entry.siteId || '',
        qty: formatQtyInput(entry.qtyMilli),
        comment: entry.comment || ''
      }
    };
    renderModal();

    if (field === 'date') {
      const input = document.getElementById('edit-date');
      if (!input) return;
      input.focus({ preventScroll: true });
      if (typeof input.showPicker === 'function') {
        try { input.showPicker(); } catch (error) { /* the field stays ready for a tap */ }
      }
      return;
    }

    const input = document.getElementById(field === 'qty' ? 'edit-qty' : 'edit-' + field);
    if (!input) return;
    input.focus({ preventScroll: true });
    if (input.setSelectionRange && input.type !== 'date') {
      const end = input.value.length;
      input.setSelectionRange(end, end);
    }
  }

  function cancelEntryEdit() {
    if (!state.modal || state.modal.kind !== 'entry-detail') return;
    state.modal = { kind: 'entry-detail', id: state.modal.id, edit: null, draft: null };
    renderModal();
  }

  function setEditError(inputId, message) {
    const errorEl = document.getElementById(inputId + '-error');
    const inputEl = document.getElementById(inputId);
    if (errorEl) {
      errorEl.textContent = message;
      errorEl.hidden = false;
    }
    if (inputEl) inputEl.setAttribute('aria-invalid', 'true');
  }

  function clearEditError(inputId) {
    const errorEl = document.getElementById(inputId + '-error');
    const inputEl = document.getElementById(inputId);
    if (errorEl) {
      errorEl.textContent = '';
      errorEl.hidden = true;
    }
    if (inputEl) inputEl.removeAttribute('aria-invalid');
  }

  // The save button stays off while the quantity is not a positive number.
  function updateEditQtyState() {
    const input = document.getElementById('edit-qty');
    if (!input) return;
    const valid = parseQtyMilli(input.value) !== null;
    const saveBtn = modalRoot.querySelector('[data-action="save-entry-edit"]');
    if (saveBtn) saveBtn.disabled = !valid;
    if (valid) clearEditError('edit-qty');
  }

  function saveEntryEdit() {
    if (!state.modal || state.modal.kind !== 'entry-detail' || !state.modal.edit) return;
    const entry = state.entries.find((item) => item.id === state.modal.id);
    if (!entry) return;
    const field = state.modal.edit;

    if (field === 'date') {
      const input = document.getElementById('edit-date');
      const value = input ? input.value : '';
      if (!isValidDateStr(value)) {
        setEditError('edit-date', t('err.chooseDate'));
        if (input) input.focus({ preventScroll: true });
        return;
      }
      entry.date = value;
    } else if (field === 'qty') {
      const input = document.getElementById('edit-qty');
      const qtyMilli = parseQtyMilli(input ? input.value : '');
      if (!qtyMilli) {
        setEditError('edit-qty', t('err.qty'));
        if (input) input.focus({ preventScroll: true });
        return;
      }
      entry.qtyMilli = qtyMilli;
    } else if (field === 'site') {
      const input = document.getElementById('edit-site');
      const site = siteById(input ? input.value : '');
      entry.siteId = site ? site.id : '';
      entry.siteName = site ? site.name : '';
    } else if (field === 'comment') {
      const input = document.getElementById('edit-comment');
      entry.comment = normalizeComment(input ? input.value : '');
    }

    // The cost always follows the work type's current price.
    const type = state.workTypes.find((item) => item.id === entry.typeId);
    if (type) entry.priceGr = type.priceGr;

    const saved = persist();
    state.modal = { kind: 'entry-detail', id: entry.id, edit: null, draft: null };
    render();
    renderModal();
    if (saved) showToast(t('entry.saved'));
  }


  function openModal(modal) {
    lastFocused = document.activeElement;
    state.modal = modal;
    renderModal();

    requestAnimationFrame(() => {
      const preferred = modalRoot.querySelector('input:not([type="hidden"]), .sheet-actions .btn-secondary, .sheet [data-autofocus]');
      if (preferred) preferred.focus({ preventScroll: true });
    });
  }

  function closeModal() {
    const closing = state.modal;
    state.modal = null;
    if (closing && closing.kind === 'site-form' && closing.entryEdit) {
      // A new site was cancelled: go back to the open entry with the site picker.
      state.modal = { kind: 'entry-detail', id: closing.entryEdit, edit: 'site', draft: closing.entryDraft || null };
    }
    renderModal();
    if (!state.modal && lastFocused && document.contains(lastFocused)) {
      lastFocused.focus({ preventScroll: true });
    }
    if (!state.modal) lastFocused = null;
  }

  /* =========================================================
     Toast
     ========================================================= */

  function renderToast() {
    const toast = state.toast;
    if (!toast) {
      toastRoot.innerHTML = '';
      return;
    }
    toastRoot.innerHTML = `
      <div class="toast${toast.tone === 'error' ? ' is-error' : ''}">
        <span class="toast-msg">${esc(toast.message)}</span>
        ${toast.action ? `<button type="button" class="toast-btn" data-action="toast-action">${esc(toast.label || t('common.show'))}</button>` : ''}
      </div>`;
  }

  function showToast(message, options = {}) {
    state.toast = {
      message,
      tone: options.tone || 'success',
      action: options.action || null,
      label: options.label || '',
      year: options.year,
      month: options.month
    };
    renderToast();
    window.clearTimeout(toastTimer);
    const duration = options.duration || (options.action ? 6000 : 4000);
    toastTimer = window.setTimeout(() => {
      state.toast = null;
      renderToast();
    }, duration);
  }

  function hideToast() {
    window.clearTimeout(toastTimer);
    state.toast = null;
    renderToast();
  }

  /* =========================================================
     Saving and changing data
     ========================================================= */

  function persist() {
    const ok = writeDataRaw(state.workTypes, state.entries, state.sites, state.worklog);
    if (!ok) {
      showToast(t('err.saveFailed'), { tone: 'error', duration: 7000 });
    }
    return ok;
  }

  function showFieldError(fieldId, message) {
    const errorEl = document.getElementById('err-' + fieldId);
    const inputEl = document.getElementById(fieldId);
    if (errorEl) {
      errorEl.textContent = message;
      errorEl.hidden = false;
    }
    if (inputEl) {
      inputEl.setAttribute('aria-invalid', 'true');
      inputEl.setAttribute('aria-describedby', 'err-' + fieldId);
    }
  }

  function clearFieldError(fieldId) {
    const errorEl = document.getElementById('err-' + fieldId);
    const inputEl = document.getElementById(fieldId);
    if (errorEl) {
      errorEl.textContent = '';
      errorEl.hidden = true;
    }
    if (inputEl) {
      inputEl.removeAttribute('aria-invalid');
      if (fieldId === 'add-qty' || fieldId === 'add-type') {
        inputEl.setAttribute('aria-describedby', fieldId === 'add-qty' ? 'add-qty-help' : 'add-price-hint');
      } else {
        inputEl.removeAttribute('aria-describedby');
      }
    }
  }

  function focusFirstInvalid() {
    const first = mainEl.querySelector('[aria-invalid="true"]') || modalRoot.querySelector('[aria-invalid="true"]');
    if (first) first.focus({ preventScroll: false });
  }

  function handleAddSubmit() {
    const dateInput = document.getElementById('add-date');
    const typeInput = document.getElementById('add-type');
    const siteInput = document.getElementById('add-site');
    const qtyInput = document.getElementById('add-qty');
    const commentInput = document.getElementById('add-comment');
    if (!dateInput || !typeInput || !qtyInput) return;

    state.add.date = dateInput.value;
    state.add.typeId = typeInput.value;
    if (siteInput && siteInput.value !== '__new__') state.add.siteId = siteInput.value;
    state.add.qty = qtyInput.value;
    state.add.comment = commentInput ? commentInput.value : '';

    ['add-date', 'add-type', 'add-qty'].forEach(clearFieldError);

    let valid = true;
    if (!isValidDateStr(state.add.date)) {
      showFieldError('add-date', t('err.chooseDate'));
      valid = false;
    }

    const type = state.workTypes.find((item) => item.id === state.add.typeId);
    if (!type) {
      showFieldError('add-type', t('err.chooseType'));
      valid = false;
    }

    const qtyMilli = parseQtyMilli(state.add.qty);
    if (!qtyMilli) {
      showFieldError('add-qty', t('err.qty'));
      valid = false;
    }

    if (!valid || !type || !qtyMilli) {
      focusFirstInvalid();
      return;
    }

    const selectedSite = siteById(state.add.siteId);
    const entry = {
      id: uid(),
      typeId: type.id,
      date: state.add.date,
      qtyMilli,
      priceGr: type.priceGr, // the price at the moment the work is added
      name: type.name,
      unit: type.unit,
      siteId: selectedSite ? selectedSite.id : '',
      siteName: selectedSite ? selectedSite.name : '',
      comment: normalizeComment(state.add.comment),
      createdAt: Date.now()
    };

    state.entries.push(entry);
    const saved = persist();
    state.add.qty = ''; // keep date, work type and site for fast repeated adding
    state.add.comment = '';

    render();
    const qtyAfter = document.getElementById('add-qty');
    if (qtyAfter) qtyAfter.focus({ preventScroll: true });

    if (saved) {
      const parts = parseDateParts(entry.date);
      showToast(t('add.added', {
        name: I18n.typeName(type),
        qty: formatQty(qtyMilli),
        unit: I18n.unitQtyLabel(type.unit, qtyMilli)
      }), {
        action: 'show-month',
        label: t('common.show'),
        year: parts.y,
        month: parts.m
      });
    }
  }

  function handleTypeSubmit() {
    const form = document.getElementById('type-form');
    if (!form) return;

    const idInput = form.querySelector('input[name="typeId"]');
    const nameInput = document.getElementById('type-name');
    const unitInput = document.getElementById('type-unit');
    const priceInput = document.getElementById('type-price');
    if (!idInput || !nameInput || !unitInput || !priceInput) return;

    const editId = idInput.value || null;
    const rawName = nameInput.value.trim().replace(/\s+/g, ' ');
    const name = editId ? I18n.canonicalTypeName(editId, rawName) : rawName;
    const rawUnit = unitInput.value.trim().replace(/\s+/g, ' ');
    const unit = I18n.canonicalUnit(rawUnit);
    const priceGr = parsePriceGr(priceInput.value);

    ['type-name', 'type-unit', 'type-price'].forEach(clearFieldError);

    let valid = true;
    if (!rawName) {
      showFieldError('type-name', t('err.nameRequired'));
      valid = false;
    } else if (rawName.length > 60) {
      showFieldError('type-name', t('err.nameLong'));
      valid = false;
    } else {
      const lowerRaw = rawName.toLocaleLowerCase(I18n.locale());
      const duplicate = state.workTypes.some((item) => item.id !== editId && (
        I18n.typeName(item).toLocaleLowerCase(I18n.locale()) === lowerRaw ||
        item.name.toLocaleLowerCase(I18n.locale()) === lowerRaw
      ));
      if (duplicate) {
        showFieldError('type-name', t('err.nameExists'));
        valid = false;
      }
    }

    if (!rawUnit) {
      showFieldError('type-unit', t('err.unitRequired'));
      valid = false;
    } else if (rawUnit.length > 24) {
      showFieldError('type-unit', t('err.unitLong'));
      valid = false;
    }

    if (!priceGr) {
      showFieldError('type-price', t('err.price'));
      valid = false;
    }

    if (!valid || !priceGr) {
      focusFirstInvalid();
      return;
    }

    if (editId) {
      const existing = state.workTypes.find((item) => item.id === editId);
      if (!existing) {
        closeModal();
        showToast(t('toast.typeDeletedAlready'), { tone: 'error' });
        return;
      }
      existing.name = name;
      existing.unit = unit;
      existing.priceGr = priceGr;
      const saved = persist();
      closeModal();
      render();
      if (saved) showToast(t('toast.typeUpdated'));
      return;
    }

    const newType = { id: uid(), name: rawName, unit, priceGr, createdAt: Date.now() };
    state.workTypes.push(newType);
    if (!state.add.typeId) state.add.typeId = newType.id;
    const saved = persist();
    closeModal();
    render();
    if (saved) showToast(t('toast.typeAdded'));
  }

  function handleSiteSubmit() {
    const form = document.getElementById('site-form');
    if (!form) return;

    const idInput = form.querySelector('input[name="siteId"]');
    const nameInput = document.getElementById('site-name');
    if (!idInput || !nameInput) return;

    const modal = state.modal && state.modal.kind === 'site-form' ? state.modal : null;
    const editId = idInput.value || null;
    const rawName = nameInput.value.trim().replace(/\s+/g, ' ');

    clearFieldError('site-name');

    let valid = true;
    if (!rawName) {
      showFieldError('site-name', t('err.siteNameRequired'));
      valid = false;
    } else if (rawName.length > 80) {
      showFieldError('site-name', t('err.siteNameLong'));
      valid = false;
    } else {
      const lower = rawName.toLocaleLowerCase(I18n.locale());
      const duplicate = state.sites.some((site) => site.id !== editId && site.name.toLocaleLowerCase(I18n.locale()) === lower);
      if (duplicate) {
        showFieldError('site-name', t('err.siteNameExists'));
        valid = false;
      }
    }

    if (!valid) {
      focusFirstInvalid();
      return;
    }

    if (editId) {
      const existing = siteById(editId);
      if (!existing) {
        closeModal();
        showToast(t('toast.siteDeletedAlready'), { tone: 'error' });
        return;
      }
      existing.name = rawName;
      const saved = persist();
      closeModal();
      render();
      if (saved) showToast(t('toast.siteUpdated'));
      return;
    }

    const newSite = { id: uid(), name: rawName, createdAt: Date.now() };
    state.sites.push(newSite);
    if (modal && modal.fromAdd) state.add.siteId = newSite.id;
    const saved = persist();
    const returnEntry = modal && modal.entryEdit ? modal.entryEdit : '';
    const returnDraft = modal && modal.entryDraft ? modal.entryDraft : null;
    closeModal();
    render();
    if (returnEntry) {
      // Back to the open entry: the new site is already chosen in its picker.
      state.modal = {
        kind: 'entry-detail',
        id: returnEntry,
        edit: 'site',
        draft: { ...(returnDraft || {}), siteId: newSite.id }
      };
      renderModal();
    }
    if (saved) showToast(t('toast.siteAdded'));
  }

  function deleteSite(id) {
    const index = state.sites.findIndex((site) => site.id === id);
    if (index === -1) {
      closeModal();
      return;
    }
    state.sites.splice(index, 1);
    if (state.add.siteId === id) state.add.siteId = '';
    const saved = persist();
    closeModal();
    render();
    if (saved) showToast(t('toast.siteDeleted'));
  }

  function deleteType(id) {
    const index = state.workTypes.findIndex((item) => item.id === id);
    if (index === -1) {
      closeModal();
      return;
    }
    const [removed] = state.workTypes.splice(index, 1);
    if (state.add.typeId === id) state.add.typeId = '';
    const saved = persist();
    closeModal();
    render();
    if (saved) showToast(t('toast.typeDeleted', { name: I18n.typeName(removed) }));
  }

  function deleteEntry(id) {
    const index = state.entries.findIndex((item) => item.id === id);
    if (index === -1) {
      closeModal();
      return;
    }
    state.entries.splice(index, 1);
    const saved = persist();
    closeModal();
    render();
    if (saved) showToast(t('toast.entryDeleted'));
  }

  function applyWorklog(next, toastKey) {
    state.worklog = I18n.normalizeWorklog(next);
    state.customOpen = state.worklog.preset === 'custom';
    state.worklogDraft = state.worklog.custom || '';
    state.worklogError = '';
    I18n.setWorklog(state.worklog);
    const saved = persist();
    render();
    if (saved) showToast(t(toastKey));
  }

  function handleWorklogSubmit() {
    const input = document.getElementById('worklog-custom');
    if (!input) return;
    const value = input.value.trim().replace(/\s+/g, ' ');
    state.worklogDraft = input.value;
    state.worklogError = '';
    clearFieldError('worklog-custom');

    if (!value) {
      state.worklogError = t('err.worklogEmpty');
      showFieldError('worklog-custom', state.worklogError);
      return;
    }

    applyWorklog({ preset: 'custom', custom: value }, 'settings.nameToast');
  }

  function setTab(tab) {
    if (!['home', 'add', 'sites', 'types', 'settings'].includes(tab)) return;
    state.tab = tab;
    if (tab !== 'sites') {
      state.siteView = 'list';
      state.siteDetailKey = null;
    }
    render();
    window.scrollTo(0, 0);
  }

  function shiftPeriod(direction) {
    if (state.mode === 'month') {
      let month = state.homeMonth + direction;
      let year = state.homeYear;
      if (month < 1) { month = 12; year -= 1; }
      if (month > 12) { month = 1; year += 1; }
      state.homeMonth = month;
      state.homeYear = year;
    } else {
      state.homeYear += direction;
    }
    render();
  }

  function goToCurrentPeriod() {
    const nowDate = new Date();
    state.homeYear = nowDate.getFullYear();
    if (state.mode === 'month') state.homeMonth = nowDate.getMonth() + 1;
    render();
  }

  /* =========================================================
     Events
     ========================================================= */

  document.addEventListener('click', (event) => {
    const target = event.target.closest('[data-action]');
    if (!target) return;
    const action = target.dataset.action;

    switch (action) {
      case 'go-tab':
        setTab(target.dataset.tab);
        break;

      case 'open-settings':
        setTab('settings');
        break;

      case 'pick-worklog': {
        const preset = target.dataset.preset || '';
        if (I18n.worklogPresets().includes(preset)) {
          applyWorklog({ preset, custom: state.worklog.custom }, 'settings.nameToast');
        }
        break;
      }

      case 'pick-worklog-custom': {
        state.customOpen = true;
        state.worklogError = '';
        if (state.worklog.preset === 'custom') state.worklogDraft = state.worklog.custom;
        render();
        const input = document.getElementById('worklog-custom');
        if (input) {
          input.focus({ preventScroll: true });
          input.scrollIntoView({ block: 'nearest' });
        }
        break;
      }

      case 'pick-lang': {
        const lang = target.dataset.lang || '';
        if (I18n.setLang(lang)) showToast(t('settings.langToast'));
        break;
      }

      case 'open-data':
        if (window.SantehnikBackup && typeof window.SantehnikBackup.openDataSheet === 'function') {
          window.SantehnikBackup.openDataSheet();
        }
        break;

      case 'set-mode':
        state.mode = target.dataset.mode === 'year' ? 'year' : 'month';
        render();
        break;

      case 'prev-period':
        shiftPeriod(-1);
        break;

      case 'next-period':
        shiftPeriod(1);
        break;

      case 'go-today':
        goToCurrentPeriod();
        break;

      case 'open-month':
        state.mode = 'month';
        state.homeMonth = Number(target.dataset.month);
        render();
        window.scrollTo(0, 0);
        break;

      case 'open-type-form': {
        const id = target.dataset.id || null;
        openModal({ kind: 'type-form', id });
        break;
      }

      case 'open-site-form': {
        const id = target.dataset.id || null;
        openModal({ kind: 'site-form', id, fromAdd: false });
        break;
      }

      case 'ask-delete-site': {
        const id = target.dataset.id;
        if (state.sites.some((site) => site.id === id)) openModal({ kind: 'delete-site', id });
        break;
      }

      case 'confirm-delete-site':
        deleteSite(target.dataset.id);
        break;

      case 'open-site': {
        const key = target.dataset.key;
        if (key && findSiteGroup(key, state.entries)) {
          state.siteView = 'detail';
          state.siteDetailKey = key;
          render();
          window.scrollTo(0, 0);
        }
        break;
      }

      case 'sites-back':
        state.siteView = 'list';
        state.siteDetailKey = null;
        render();
        window.scrollTo(0, 0);
        break;

      case 'add-work-for-site': {
        const id = target.dataset.id || '';
        state.add.siteId = siteById(id) ? id : '';
        setTab('add');
        break;
      }

      case 'ask-delete-type': {
        const id = target.dataset.id;
        if (state.workTypes.some((item) => item.id === id)) openModal({ kind: 'delete-type', id });
        break;
      }

      case 'open-entry': {
        const id = target.dataset.id;
        if (id && state.entries.some((item) => item.id === id)) openEntryDetail(id);
        break;
      }

      case 'edit-entry-field':
        startEntryEdit(target.dataset.field || '');
        break;

      case 'cancel-entry-edit':
        cancelEntryEdit();
        break;

      case 'save-entry-edit':
        saveEntryEdit();
        break;

      case 'ask-delete-entry': {
        const id = target.dataset.id;
        if (state.entries.some((item) => item.id === id)) openModal({ kind: 'delete-entry', id });
        break;
      }

      case 'confirm-delete-type':
        deleteType(target.dataset.id);
        break;

      case 'confirm-delete-entry':
        deleteEntry(target.dataset.id);
        break;

      case 'close-modal':
        closeModal();
        break;

      case 'pick-unit': {
        const input = document.getElementById('type-unit');
        if (!input) break;
        input.value = I18n.unitLabel(target.dataset.unit || '');
        clearFieldError('type-unit');
        modalRoot.querySelectorAll('.chip').forEach((chip) => {
          chip.classList.toggle('is-active', chip === target);
        });
        break;
      }

      case 'toast-action': {
        const toast = state.toast;
        hideToast();
        if (toast && toast.action === 'show-month' && toast.year && toast.month) {
          state.tab = 'home';
          state.mode = 'month';
          state.homeYear = toast.year;
          state.homeMonth = toast.month;
          render();
          window.scrollTo(0, 0);
        }
        break;
      }

      default:
        break;
    }
  });

  document.addEventListener('input', (event) => {
    const target = event.target;
    if (!target || !target.id) return;

    switch (target.id) {
      case 'add-qty':
        state.add.qty = target.value;
        clearFieldError('add-qty');
        updateAddPreview();
        break;

      case 'add-date':
        state.add.date = target.value;
        clearFieldError('add-date');
        break;

      case 'add-comment':
        state.add.comment = target.value;
        break;

      case 'type-name':
        clearFieldError('type-name');
        break;

      case 'type-unit': {
        clearFieldError('type-unit');
        const value = I18n.unitKey(target.value);
        modalRoot.querySelectorAll('.chip').forEach((chip) => {
          chip.classList.toggle('is-active', chip.dataset.unit === value);
        });
        break;
      }

      case 'type-price':
        clearFieldError('type-price');
        break;

      case 'site-name':
        clearFieldError('site-name');
        break;

      case 'worklog-custom':
        state.worklogDraft = target.value;
        state.worklogError = '';
        clearFieldError('worklog-custom');
        target.setAttribute('aria-describedby', 'worklog-custom-hint');
        break;

      case 'edit-qty':
        if (state.modal && state.modal.draft) state.modal.draft.qty = target.value;
        updateEditQtyState();
        break;

      case 'edit-date':
        if (state.modal && state.modal.draft) state.modal.draft.date = target.value;
        clearEditError('edit-date');
        break;

      case 'edit-comment':
        if (state.modal && state.modal.draft) state.modal.draft.comment = target.value;
        break;

      default:
        break;
    }
  });

  document.addEventListener('change', (event) => {
    const target = event.target;
    if (!target || !target.id) return;

    if (target.id === 'add-type') {
      state.add.typeId = target.value;
      clearFieldError('add-type');
      updateAddPreview();
    } else if (target.id === 'add-date') {
      state.add.date = target.value;
      clearFieldError('add-date');
    } else if (target.id === 'add-site') {
      if (target.value === '__new__') {
        target.value = state.add.siteId || '';
        openModal({ kind: 'site-form', id: null, fromAdd: true });
      } else {
        state.add.siteId = target.value;
      }
    } else if (target.id === 'edit-site') {
      if (target.value === '__new__') {
        const entryId = state.modal && state.modal.kind === 'entry-detail' ? state.modal.id : '';
        const entryDraft = state.modal && state.modal.draft ? state.modal.draft : null;
        if (!entryId) return;
        openModal({ kind: 'site-form', id: null, fromAdd: false, entryEdit: entryId, entryDraft });
      } else if (state.modal && state.modal.draft) {
        state.modal.draft.siteId = target.value;
      }
    } else if (target.id === 'home-site-filter') {
      state.siteFilter = target.value || 'all';
      render();
    }
  });

  document.addEventListener('submit', (event) => {
    const formId = event.target.getAttribute && event.target.getAttribute('id');
    if (formId === 'add-form') {
      event.preventDefault();
      handleAddSubmit();
    } else if (formId === 'type-form') {
      event.preventDefault();
      handleTypeSubmit();
    } else if (formId === 'site-form') {
      event.preventDefault();
      handleSiteSubmit();
    } else if (formId === 'worklog-form') {
      event.preventDefault();
      handleWorklogSubmit();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && state.modal) {
      if (state.modal.kind === 'entry-detail' && state.modal.edit) cancelEntryEdit();
      else closeModal();
    }
    if (event.key === 'Enter' && event.target && event.target.id === 'edit-qty') {
      event.preventDefault();
      saveEntryEdit();
    }
    if ((event.key === 'Enter' || event.key === ' ') && event.target && event.target.matches && event.target.matches('[data-action="open-entry"]')) {
      event.preventDefault();
      const id = event.target.dataset.id;
      if (id && state.entries.some((item) => item.id === id)) openEntryDetail(id);
    }
  });

  window.addEventListener('santehnik:langchange', () => {
    // The toast text is already made in the old language: hide it and show the screen in the new one.
    hideToast();
    state.worklogError = '';
    render();
    if (state.modal) renderModal();
  });

  /* =========================================================
     Start
     ========================================================= */

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch((error) => {
        console.warn('Offline mode did not start', error);
      });
    });
  }

  I18n.setWorklog(state.worklog);
  render();
  renderModal();
  renderToast();
  registerServiceWorker();
})();
