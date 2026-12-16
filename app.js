(() => {
  'use strict';

  /* =========================================================
     Constants
     ========================================================= */

  const STORAGE_KEY = 'santehnik.v1';
  const MONEY_LOCALE = 'pl-PL';

  const MONTHS = [
    'Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень',
    'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень'
  ];
  const MONTHS_GEN = [
    'січня', 'лютого', 'березня', 'квітня', 'травня', 'червня',
    'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня'
  ];
  const WEEKDAYS = [
    'Неділя', 'Понеділок', 'Вівторок', 'Середа', 'Четвер', 'П\u2019ятниця', 'Субота'
  ];
  const UNIT_SUGGESTIONS = [
    'метр', 'штука', 'точка', 'комплект', 'секція', 'квадратний метр', 'погонний метр'
  ];
  const UNIT_CHIPS = ['метр', 'штука', 'точка', 'комплект'];
  const TYPE_COLORS = [
    '#5B9BFF', '#FFB454', '#4FD1B5', '#B794F6', '#F68BC2', '#4CC9E8', '#FF9A6B', '#A8B6CC'
  ];

  // Ready examples. Prices are only a starting point: Artem can edit or delete them.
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
  function costGrFor(qtyMilli, priceGr) {
    return Math.round((qtyMilli * priceGr) / 1000);
  }

  function uid() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return window.crypto.randomUUID();
    }
    return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  }

  function plural(n, one, few, many) {
    const abs = Math.abs(Number(n) || 0);
    const mod10 = abs % 10;
    const mod100 = abs % 100;
    if (mod10 === 1 && mod100 !== 11) return one;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
    return many;
  }
  function entriesCountLabel(n) {
    return `${n} ${plural(n, 'запис', 'записи', 'записів')}`;
  }
  function typesCountLabel(n) {
    return `${n} ${plural(n, 'вид робіт', 'види робіт', 'видів робіт')}`;
  }

  /* =========================================================
     Icons
     ========================================================= */

  const ICONS = {
    home: '<path d="M3 10.8 12 3.5l9 7.3"/><path d="M5.5 9.6V20a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V9.6"/><path d="M9.5 21v-6.5h5V21"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    tag: '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13.2V3h10.2l7.4 7.4a2 2 0 0 1 0 3Z"/><circle cx="7.6" cy="7.6" r="1.2" fill="currentColor" stroke="none"/>',
    chevronLeft: '<path d="m15 18-6-6 6-6"/>',
    chevronRight: '<path d="m9 18 6-6-6-6"/>',
    trash: '<path d="M4 7h16"/><path d="M9.5 7V4.5h5V7"/><path d="m6.5 7 .9 12.2a1.3 1.3 0 0 0 1.3 1.2h6.6a1.3 1.3 0 0 0 1.3-1.2L17.5 7"/><path d="M10 11v5.5M14 11v5.5"/>',
    edit: '<path d="M4 20h4.2L19 9.2a2.2 2.2 0 0 0-3.1-3.1L5 16.9 4 20Z"/><path d="m14.5 7.5 3 3"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 7.6h.01"/>',
    clipboard: '<rect x="5" y="4" width="14" height="17" rx="3"/><path d="M9 4.6V3.5h6v1.1"/><path d="M9 10h6M9 14h6M9 18h3"/>'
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
    const nowDate = new Date();
    const today = localDateString(nowDate);
    const yesterday = localDateString(new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate() - 1));
    const parts = parseDateParts(dateStr);
    if (!parts) return dateStr;
    const dayMonth = `${parts.d} ${MONTHS_GEN[parts.m - 1]}`;
    if (dateStr === today) return `Сьогодні, ${dayMonth}`;
    if (dateStr === yesterday) return `Вчора, ${dayMonth}`;
    return `${WEEKDAYS[parts.weekday]}, ${dayMonth}`;
  }

  function formatDateLong(dateStr) {
    const parts = parseDateParts(dateStr);
    if (!parts) return dateStr;
    return `${parts.d} ${MONTHS_GEN[parts.m - 1]} ${parts.y} року`;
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
      createdAt: Number.isFinite(Number(raw.createdAt)) ? Number(raw.createdAt) : 0
    };
  }

  function writeDataRaw(workTypes, entries) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, workTypes, entries }));
      return true;
    } catch (error) {
      console.warn('Не вдалося зберегти дані', error);
      return false;
    }
  }

  function loadData() {
    let raw = null;
    try {
      raw = localStorage.getItem(STORAGE_KEY);
    } catch (error) {
      console.warn('Не вдалося прочитати дані', error);
    }

    if (raw !== null) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.workTypes) && Array.isArray(parsed.entries)) {
          return {
            workTypes: parsed.workTypes.map(normalizeType).filter(Boolean),
            entries: parsed.entries.map(normalizeEntry).filter(Boolean)
          };
        }
      } catch (error) {
        console.warn('Збережені дані пошкоджені', error);
      }
    }

    const seeded = seedWorkTypes();
    if (raw === null) writeDataRaw(seeded, []);
    return { workTypes: seeded, entries: [] };
  }

  /* =========================================================
     State
     ========================================================= */

  const initialNow = new Date();
  const initialData = loadData();

  const state = {
    workTypes: initialData.workTypes,
    entries: initialData.entries,
    tab: 'home',                 // home | add | types
    mode: 'month',               // month | year
    homeYear: initialNow.getFullYear(),
    homeMonth: initialNow.getMonth() + 1, // 1..12
    add: {
      date: localDateString(initialNow),
      typeId: '',
      qty: ''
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
    return type ? type.name : entry.name;
  }

  // Same work type (and same unit) is added together: quantity and cost.
  // Entries keep their own price, so an old entry never changes when a price is edited.
  function buildGroups(entries) {
    const map = new Map();
    for (const entry of entries) {
      const key = `${entry.typeId}|${entry.unit}`;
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
    return Array.from(map.values()).sort((a, b) => b.costGr - a.costGr || a.name.localeCompare(b.name, 'uk'));
  }

  function colorForType(id) {
    const text = String(id || '');
    let hash = 0;
    for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
    return TYPE_COLORS[hash % TYPE_COLORS.length];
  }

  /* =========================================================
     Main render
     ========================================================= */

  const mainEl = document.getElementById('main');
  const navEl = document.getElementById('bottom-nav');
  const modalRoot = document.getElementById('modal-root');
  const toastRoot = document.getElementById('toast-root');

  function ensureAddType() {
    if (state.add.typeId && !state.workTypes.some((type) => type.id === state.add.typeId)) {
      state.add.typeId = '';
    }
  }

  function render() {
    ensureAddType();

    if (state.tab === 'home') {
      mainEl.innerHTML = renderHome();
    } else if (state.tab === 'add') {
      mainEl.innerHTML = renderAdd();
    } else {
      mainEl.innerHTML = renderTypes();
    }
    renderNav();
  }

  function renderNav() {
    const tabs = [
      { id: 'home', label: 'Головна', icon: 'home' },
      { id: 'add', label: 'Додати', icon: 'plus' },
      { id: 'types', label: 'Види робіт', icon: 'tag' }
    ];
    navEl.innerHTML = tabs.map((tab) => {
      const active = state.tab === tab.id;
      return `<button type="button" class="nav-item${active ? ' is-active' : ''}" data-action="go-tab" data-tab="${tab.id}"${active ? ' aria-current="page"' : ''}>
        <span class="nav-icon">${icon(tab.icon)}</span>
        <span class="nav-label">${tab.label}</span>
      </button>`;
    }).join('');
  }

  /* =========================================================
     Home screen
     ========================================================= */

  function renderHome() {
    const isMonth = state.mode === 'month';
    const { homeYear: year, homeMonth: month } = state;
    const periodEntries = isMonth ? entriesForMonth(year, month) : entriesForYear(year);
    const groups = buildGroups(periodEntries);
    const totalGr = totalCostGr(periodEntries);

    const nowDate = new Date();
    const isCurrentPeriod = isMonth
      ? (year === nowDate.getFullYear() && month === nowDate.getMonth() + 1)
      : year === nowDate.getFullYear();

    const title = isMonth ? `${MONTHS[month - 1]} ${year}` : `${year} рік`;
    const emptySummaryText = isMonth ? 'За цей місяць робіт ще немає.' : 'За цей рік робіт ще немає.';

    const toolbar = `
      <div class="home-toolbar">
        <div class="segmented" role="group" aria-label="Як показати">
          <button type="button" class="seg-btn${isMonth ? ' is-active' : ''}" data-action="set-mode" data-mode="month" aria-pressed="${isMonth}">Місяць</button>
          <button type="button" class="seg-btn${!isMonth ? ' is-active' : ''}" data-action="set-mode" data-mode="year" aria-pressed="${!isMonth}">Рік</button>
        </div>
        ${isCurrentPeriod ? '' : `<button type="button" class="today-btn" data-action="go-today" aria-label="Перейти до поточного ${isMonth ? 'місяця' : 'року'}">Зараз</button>`}
      </div>`;

    const summary = `
      <article class="summary-card" aria-labelledby="period-title">
        <div class="summary-orbit" aria-hidden="true"></div>
        <div class="period-nav">
          <button type="button" class="period-arrow" data-action="prev-period" aria-label="${isMonth ? 'Попередній місяць' : 'Попередній рік'}">${icon('chevronLeft')}</button>
          <div class="period-heading">
            <span class="period-kicker">${isMonth ? 'Місяць' : 'Рік'}</span>
            <h2 id="period-title">${title}</h2>
          </div>
          <button type="button" class="period-arrow" data-action="next-period" aria-label="${isMonth ? 'Наступний місяць' : 'Наступний рік'}">${icon('chevronRight')}</button>
        </div>

        <p class="summary-label">${isMonth ? 'Зароблено за місяць' : 'Зароблено за рік'}</p>
        <p class="summary-total">${formatMoney(totalGr)}</p>

        <div class="summary-stats">
          <div class="stat-box"><span>Робіт</span><strong>${periodEntries.length}</strong></div>
          <div class="stat-box"><span>Видів робіт</span><strong>${groups.length}</strong></div>
        </div>

        <div class="breakdown">
          <div class="breakdown-head"><span>Скільки зроблено</span><span>Сума</span></div>
          ${groups.length
            ? groups.map(renderSummaryRow).join('')
            : `<p class="breakdown-empty">${emptySummaryText}</p>`}
        </div>
      </article>`;

    if (isMonth) {
      return `
        ${toolbar}
        ${summary}
        <section aria-labelledby="entries-title">
          <div class="section-head">
            <h2 id="entries-title">Записи за місяць</h2>
            <span class="count-pill">${entriesCountLabel(periodEntries.length)}</span>
          </div>
          ${renderMonthEntries(periodEntries)}
        </section>`;
    }

    return `
      ${toolbar}
      ${summary}
      <section aria-labelledby="months-title">
        <div class="section-head">
          <h2 id="months-title">Місяці ${year} року</h2>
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
          <span class="breakdown-qty">${formatQty(group.qtyMilli)} ${esc(group.unit)}</span>
        </div>
        <span class="breakdown-cost">${formatMoney(group.costGr)}</span>
      </div>`;
  }

  function renderMonthEntries(entries) {
    if (!entries.length) {
      return `
        <div class="empty-card">
          <div class="empty-icon">${icon('clipboard')}</div>
          <h3>Тут з’являться ваші роботи</h3>
          <p>Додайте перший запис за цей місяць. Кількість і вартість порахуємо самі.</p>
          <button type="button" class="btn btn-primary" data-action="go-tab" data-tab="add">${icon('plus')} Додати роботу</button>
        </div>`;
    }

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
          ${dayEntries.map(renderEntryCard).join('')}
        </div>
      </section>`).join('');
  }

  function renderEntryCard(entry) {
    const name = entryDisplayName(entry);
    const costGr = costGrFor(entry.qtyMilli, entry.priceGr);
    return `
      <article class="entry-card" style="--dot:${colorForType(entry.typeId)}">
        <span class="entry-bar" aria-hidden="true"></span>
        <div class="entry-body">
          <div class="entry-top">
            <span class="entry-name">${esc(name)}</span>
            <span class="entry-cost">${formatMoney(costGr)}</span>
          </div>
          <div class="entry-bottom">
            <span class="entry-meta">${formatQty(entry.qtyMilli)} ${esc(entry.unit)} × ${formatMoney(entry.priceGr)}</span>
            <button type="button" class="icon-btn entry-delete" data-action="ask-delete-entry" data-id="${esc(entry.id)}" aria-label="Видалити запис: ${esc(name)}, ${formatQty(entry.qtyMilli)} ${esc(entry.unit)}">${icon('trash')}</button>
          </div>
        </div>
      </article>`;
  }

  function renderYearMonths(year) {
    const nowDate = new Date();
    const rows = [];

    for (let month = 1; month <= 12; month++) {
      const monthEntries = entriesForMonth(year, month);
      const groups = buildGroups(monthEntries);
      const totalGr = totalCostGr(monthEntries);
      const isCurrent = year === nowDate.getFullYear() && month === nowDate.getMonth() + 1;
      const meta = monthEntries.length
        ? `${entriesCountLabel(monthEntries.length)} · ${typesCountLabel(groups.length)}`
        : 'Немає записів';

      rows.push(`
        <button type="button" class="month-row${isCurrent ? ' is-current' : ''}${monthEntries.length ? '' : ' is-empty'}" data-action="open-month" data-month="${month}" aria-label="${esc(MONTHS[month - 1])}: ${esc(meta)}, ${formatMoney(totalGr)}${isCurrent ? ', поточний місяць' : ''}">
          <span class="month-row-main">
            <span class="month-name">${MONTHS[month - 1]}${isCurrent ? '<span class="current-tag">Зараз</span>' : ''}</span>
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
        <h2>Додати роботу</h2>
        <p>Виберіть роботу, вкажіть кількість — вартість порахується сама.</p>
      </section>`;

    if (!state.workTypes.length) {
      return `
        ${head}
        <div class="empty-card">
          <div class="empty-icon">${icon('tag')}</div>
          <h3>Ще немає видів робіт</h3>
          <p>Створіть перший вид робіт: назву, одиницю і ціну. Наприклад, «Труба 16 мм».</p>
          <button type="button" class="btn btn-primary" data-action="open-type-form">${icon('plus')} Створити вид робіт</button>
        </div>`;
    }

    const preview = getAddPreview();
    const hintText = preview.type
      ? `Ціна: ${formatMoney(preview.type.priceGr)} / ${esc(preview.type.unit)}`
      : 'Спочатку виберіть вид роботи.';
    const formulaText = !preview.type
      ? 'Виберіть вид роботи зі списку'
      : (preview.qtyMilli
        ? `${formatQty(preview.qtyMilli)} ${esc(preview.type.unit)} × ${formatMoney(preview.type.priceGr)}`
        : 'Вкажіть кількість');
    const unitText = preview.type ? esc(preview.type.unit) : 'од.';

    const options = [
      '<option value="">Оберіть вид роботи</option>',
      ...state.workTypes.map((type) => `<option value="${esc(type.id)}"${type.id === state.add.typeId ? ' selected' : ''}>${esc(type.name)} — ${formatMoney(type.priceGr)} / ${esc(type.unit)}</option>`)
    ].join('');

    return `
      ${head}
      <form id="add-form" class="form-card" novalidate>
        <div class="field">
          <label for="add-date">Дата</label>
          <input type="date" id="add-date" name="date" value="${esc(state.add.date)}" required>
          <p class="field-error" id="err-add-date" role="alert" hidden></p>
        </div>

        <div class="field">
          <label for="add-type">Вид роботи</label>
          <select id="add-type" name="typeId" required>${options}</select>
          <p class="hint" id="add-price-hint">${hintText}</p>
          <p class="field-error" id="err-add-type" role="alert" hidden></p>
        </div>

        <div class="field">
          <label for="add-qty">Кількість</label>
          <div class="qty-wrap">
            <input type="text" id="add-qty" name="qty" inputmode="decimal" autocomplete="off" enterkeyhint="done" placeholder="0" value="${esc(state.add.qty)}" aria-describedby="add-qty-help">
            <span class="qty-unit" id="add-unit" aria-hidden="true">${unitText}</span>
          </div>
          <p class="hint" id="add-qty-help">Наприклад: 12 або 12,5</p>
          <p class="field-error" id="err-add-qty" role="alert" hidden></p>
        </div>

        <div class="calc-box" aria-live="polite">
          <div class="calc-info">
            <span class="calc-label">Вартість роботи</span>
            <span class="calc-formula" id="calc-formula">${formulaText}</span>
          </div>
          <strong class="calc-total" id="calc-total">${formatMoney(preview.costGr)}</strong>
        </div>

        <button type="submit" class="btn btn-primary btn-xl btn-block">${icon('plus')} Додати запис</button>

        <p class="form-note">${icon('info')}<span>Ціна запам’ятається в записі. Якщо потім змінити ціну виду робіт, старі записи не зміняться.</span></p>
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
      ? `Ціна: ${formatMoney(preview.type.priceGr)} / ${preview.type.unit}`
      : 'Спочатку виберіть вид роботи.';
    unit.textContent = preview.type ? preview.type.unit : 'од.';
    formula.textContent = !preview.type
      ? 'Виберіть вид роботи зі списку'
      : (preview.qtyMilli
        ? `${formatQty(preview.qtyMilli)} ${preview.type.unit} × ${formatMoney(preview.type.priceGr)}`
        : 'Вкажіть кількість');
    total.textContent = formatMoney(preview.costGr);
  }

  /* =========================================================
     Work types screen
     ========================================================= */

  function renderTypes() {
    const head = `
      <section class="page-head">
        <h2>Види робіт</h2>
        <p>Назва, одиниця і ціна за одну одиницю. Ціну можна змінювати будь-коли.</p>
      </section>`;

    const list = state.workTypes.length
      ? `<p class="types-count">${typesCountLabel(state.workTypes.length)}</p>
         <div class="type-list">${state.workTypes.map(renderTypeCard).join('')}</div>
         <p class="form-note types-note">${icon('info')}<span>Ціна в уже доданих записах не змінюється. Нова ціна діє тільки для нових записів.</span></p>`
      : `<div class="empty-card">
           <div class="empty-icon">${icon('tag')}</div>
           <h3>Видів робіт ще немає</h3>
           <p>Натисніть «Додати вид робіт» і вкажіть назву, одиницю та ціну. Наприклад: «Батарея», штука, 150 zł.</p>
         </div>`;

    return `
      ${head}
      <button type="button" class="btn btn-primary btn-block types-add-btn" data-action="open-type-form">${icon('plus')} Додати вид робіт</button>
      ${list}`;
  }

  function renderTypeCard(type) {
    return `
      <article class="type-card">
        <div class="type-card-head">
          <span class="type-dot" style="--dot:${colorForType(type.id)}" aria-hidden="true"></span>
          <div class="type-card-main">
            <h3>${esc(type.name)}</h3>
            <p><strong>${formatMoney(type.priceGr)}</strong> / ${esc(type.unit)}</p>
          </div>
        </div>
        <div class="type-card-actions">
          <button type="button" class="btn btn-ghost btn-small" data-action="open-type-form" data-id="${esc(type.id)}" aria-label="Змінити вид робіт: ${esc(type.name)}">${icon('edit')} Змінити</button>
          <button type="button" class="icon-btn danger-ghost" data-action="ask-delete-type" data-id="${esc(type.id)}" aria-label="Видалити вид робіт: ${esc(type.name)}">${icon('trash')}</button>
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

    if (modal.kind === 'type-form') {
      modalRoot.innerHTML = renderTypeFormModal(modal.id);
    } else if (modal.kind === 'delete-type') {
      const type = state.workTypes.find((item) => item.id === modal.id);
      if (!type) {
        state.modal = null;
        renderModal();
        return;
      }
      modalRoot.innerHTML = renderConfirmModal({
        title: 'Видалити вид робіт?',
        text: `«${esc(type.name)}» зникне зі списку. Записи, які вже додані, залишаться, але додати цю роботу знову буде неможливо.`,
        confirmLabel: 'Видалити',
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
      const costGr = costGrFor(entry.qtyMilli, entry.priceGr);
      modalRoot.innerHTML = renderConfirmModal({
        title: 'Видалити запис?',
        text: `<strong>${esc(name)}</strong><br>${formatQty(entry.qtyMilli)} ${esc(entry.unit)} · ${formatDateLong(entry.date)}<br>Сума ${formatMoney(costGr)} зникне з підсумку.`,
        confirmLabel: 'Видалити',
        action: 'confirm-delete-entry',
        id: entry.id
      });
    }
  }

  function renderTypeFormModal(editId) {
    const editing = editId ? state.workTypes.find((item) => item.id === editId) : null;
    const nameValue = editing ? editing.name : '';
    const unitValue = editing ? editing.unit : '';
    const priceValue = editing ? formatPriceInput(editing.priceGr) : '';
    const activeUnit = unitValue.trim().toLowerCase();

    return `
      <div class="modal-backdrop" data-action="close-modal"></div>
      <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <form id="type-form" novalidate>
          <div class="sheet-handle" aria-hidden="true"></div>
          <div class="sheet-head">
            <div>
              <span class="sheet-kicker">${editing ? 'Змінити' : 'Новий'}</span>
              <h2 id="modal-title">${editing ? 'Змінити вид робіт' : 'Новий вид робіт'}</h2>
            </div>
            <button type="button" class="icon-btn" data-action="close-modal" aria-label="Закрити">${icon('close')}</button>
          </div>

          <input type="hidden" name="typeId" value="${editing ? esc(editing.id) : ''}">

          <div class="field">
            <label for="type-name">Назва роботи</label>
            <input type="text" id="type-name" name="name" maxlength="60" autocomplete="off" placeholder="Наприклад, Труба 16 мм" value="${esc(nameValue)}" required>
            <p class="field-error" id="err-type-name" role="alert" hidden></p>
          </div>

          <div class="field">
            <label for="type-unit">Одиниця</label>
            <input type="text" id="type-unit" name="unit" maxlength="24" autocomplete="off" list="unit-list" placeholder="Наприклад, метр" value="${esc(unitValue)}" required>
            <datalist id="unit-list">
              ${UNIT_SUGGESTIONS.map((unit) => `<option value="${esc(unit)}"></option>`).join('')}
            </datalist>
            <div class="chip-row" role="group" aria-label="Популярні одиниці">
              ${UNIT_CHIPS.map((unit) => `<button type="button" class="chip${activeUnit === unit ? ' is-active' : ''}" data-action="pick-unit" data-unit="${esc(unit)}">${esc(unit)}</button>`).join('')}
            </div>
            <p class="field-error" id="err-type-unit" role="alert" hidden></p>
          </div>

          <div class="field">
            <label for="type-price">Ціна за одну одиницю</label>
            <div class="input-affix">
              <input type="text" id="type-price" name="price" inputmode="decimal" autocomplete="off" enterkeyhint="done" placeholder="0,00" value="${esc(priceValue)}" required>
              <span aria-hidden="true">zł</span>
            </div>
            <p class="hint">Наприклад: 15 або 15,50</p>
            <p class="field-error" id="err-type-price" role="alert" hidden></p>
          </div>

          ${editing ? `<p class="form-note">${icon('info')}<span>Старі записи збережуть свою ціну. Нова ціна діятиме тільки для нових записів.</span></p>` : ''}

          <div class="sheet-actions">
            <button type="button" class="btn btn-secondary" data-action="close-modal">Скасувати</button>
            <button type="submit" class="btn btn-primary">Зберегти</button>
          </div>
        </form>
      </div>`;
  }

  function renderConfirmModal({ title, text, confirmLabel, action, id }) {
    return `
      <div class="modal-backdrop" data-action="close-modal"></div>
      <div class="sheet sheet-confirm" role="alertdialog" aria-modal="true" aria-labelledby="modal-title" aria-describedby="modal-desc">
        <div class="confirm-icon" aria-hidden="true">${icon('trash')}</div>
        <h2 id="modal-title">${title}</h2>
        <p class="confirm-text" id="modal-desc">${text}</p>
        <div class="sheet-actions">
          <button type="button" class="btn btn-secondary" data-action="close-modal">Скасувати</button>
          <button type="button" class="btn btn-danger" data-action="${action}" data-id="${esc(id)}">${confirmLabel}</button>
        </div>
      </div>`;
  }

  function openModal(modal) {
    lastFocused = document.activeElement;
    state.modal = modal;
    renderModal();

    requestAnimationFrame(() => {
      const preferred = modalRoot.querySelector('input:not([type="hidden"]), .sheet-actions .btn-secondary');
      if (preferred) preferred.focus({ preventScroll: true });
    });
  }

  function closeModal() {
    state.modal = null;
    renderModal();
    if (lastFocused && document.contains(lastFocused)) {
      lastFocused.focus({ preventScroll: true });
    }
    lastFocused = null;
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
        ${toast.action ? `<button type="button" class="toast-btn" data-action="toast-action">${esc(toast.label || 'Показати')}</button>` : ''}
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
    const ok = writeDataRaw(state.workTypes, state.entries);
    if (!ok) {
      showToast('Не вдалося зберегти дані. Перевірте пам’ять телефона.', { tone: 'error', duration: 7000 });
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
    const qtyInput = document.getElementById('add-qty');
    if (!dateInput || !typeInput || !qtyInput) return;

    state.add.date = dateInput.value;
    state.add.typeId = typeInput.value;
    state.add.qty = qtyInput.value;

    ['add-date', 'add-type', 'add-qty'].forEach(clearFieldError);

    let valid = true;
    if (!isValidDateStr(state.add.date)) {
      showFieldError('add-date', 'Виберіть дату.');
      valid = false;
    }

    const type = state.workTypes.find((item) => item.id === state.add.typeId);
    if (!type) {
      showFieldError('add-type', 'Виберіть вид роботи.');
      valid = false;
    }

    const qtyMilli = parseQtyMilli(state.add.qty);
    if (!qtyMilli) {
      showFieldError('add-qty', 'Вкажіть кількість більше нуля. Наприклад: 12,5.');
      valid = false;
    }

    if (!valid || !type || !qtyMilli) {
      focusFirstInvalid();
      return;
    }

    const entry = {
      id: uid(),
      typeId: type.id,
      date: state.add.date,
      qtyMilli,
      priceGr: type.priceGr, // the price at the moment the work is added
      name: type.name,
      unit: type.unit,
      createdAt: Date.now()
    };

    state.entries.push(entry);
    const saved = persist();
    state.add.qty = ''; // keep date and work type for fast repeated adding

    render();
    const qtyAfter = document.getElementById('add-qty');
    if (qtyAfter) qtyAfter.focus({ preventScroll: true });

    if (saved) {
      const parts = parseDateParts(entry.date);
      showToast(`Додано: ${type.name}, ${formatQty(qtyMilli)} ${type.unit}`, {
        action: 'show-month',
        label: 'Показати',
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
    const name = nameInput.value.trim().replace(/\s+/g, ' ');
    const unit = unitInput.value.trim().replace(/\s+/g, ' ');
    const priceGr = parsePriceGr(priceInput.value);

    ['type-name', 'type-unit', 'type-price'].forEach(clearFieldError);

    let valid = true;
    if (!name) {
      showFieldError('type-name', 'Напишіть назву роботи.');
      valid = false;
    } else if (name.length > 60) {
      showFieldError('type-name', 'Назва задовга. Скоротіть її до 60 символів.');
      valid = false;
    } else if (state.workTypes.some((item) => item.id !== editId && item.name.toLocaleLowerCase('uk') === name.toLocaleLowerCase('uk'))) {
      showFieldError('type-name', 'Такий вид робіт уже є. Змініть назву або відредагуйте наявний.');
      valid = false;
    }

    if (!unit) {
      showFieldError('type-unit', 'Напишіть одиницю. Наприклад: метр, штука, точка.');
      valid = false;
    } else if (unit.length > 24) {
      showFieldError('type-unit', 'Назва одиниці задовга. Скоротіть її до 24 символів.');
      valid = false;
    }

    if (!priceGr) {
      showFieldError('type-price', 'Вкажіть ціну більше нуля. Наприклад: 15 або 15,50.');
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
        showToast('Цей вид робіт уже видалено.', { tone: 'error' });
        return;
      }
      existing.name = name;
      existing.unit = unit;
      existing.priceGr = priceGr;
      const saved = persist();
      closeModal();
      render();
      if (saved) showToast('Вид робіт змінено');
      return;
    }

    const newType = { id: uid(), name, unit, priceGr, createdAt: Date.now() };
    state.workTypes.push(newType);
    if (!state.add.typeId) state.add.typeId = newType.id;
    const saved = persist();
    closeModal();
    render();
    if (saved) showToast('Вид робіт додано');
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
    if (saved) showToast(`Вид робіт «${removed.name}» видалено`);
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
    if (saved) showToast('Запис видалено');
  }

  /* =========================================================
     Navigation helpers
     ========================================================= */

  function setTab(tab) {
    if (!['home', 'add', 'types'].includes(tab)) return;
    state.tab = tab;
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

      case 'ask-delete-type': {
        const id = target.dataset.id;
        if (state.workTypes.some((item) => item.id === id)) openModal({ kind: 'delete-type', id });
        break;
      }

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
        input.value = target.dataset.unit || '';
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

      case 'type-name':
        clearFieldError('type-name');
        break;

      case 'type-unit': {
        clearFieldError('type-unit');
        const value = target.value.trim().toLowerCase();
        modalRoot.querySelectorAll('.chip').forEach((chip) => {
          chip.classList.toggle('is-active', chip.dataset.unit === value);
        });
        break;
      }

      case 'type-price':
        clearFieldError('type-price');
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
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && state.modal) closeModal();
  });

  /* =========================================================
     Start
     ========================================================= */

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch((error) => {
        console.warn('Офлайн-режим не запущено', error);
      });
    });
  }

  render();
  renderModal();
  renderToast();
  registerServiceWorker();
})();
