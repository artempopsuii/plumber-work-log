/* Backup and transfer for the work log.
   The file is made and read only on the phone. Nothing goes to a server. */
(() => {
  'use strict';

  const I18n = window.SantehnikI18n;
  const t = (key, params) => I18n.t(key, params);

  const STORAGE_KEY = 'santehnik.v1';
  const BACKUP_APP = 'santehnik-work-log';
  const BACKUP_VERSION = 7;
  const RESTORE_FILE_ID = 'restore-file';

  /* Automatic backup: one copy inside the app, replaced on every save. */
  const AUTO_KEY = 'santehnik.autobackup';
  const AUTO_FILE_KEY = 'santehnik.autobackup.file';
  const AUTO_DB = 'santehnik-backup';
  const AUTO_STORE = 'copy';
  const AUTO_ID = 'latest';
  const AUTO_PERIODS = ['weekly', 'monthly'];
  const AUTO_DEFAULT_PERIOD = 'monthly';

  // Texts of the automatic backup, in the three languages of the app.
  const AUTO_TEXT = {
    uk: {
      title: 'Автозбереження',
      weekly: 'Щотижня',
      monthly: 'Щомісяця',
      last: 'Остання копія: {date}',
      none: 'Копії ще немає',
      export: 'Зберегти файл копії',
      note: 'Застосунок тримає тільки останню копію. Стару копію він видаляє. Копія лежить у пам’яті застосунку. Файл не зберігається сам: натисніть «Зберегти файл копії» і виберіть «Зберегти у Файли».',
      failed: 'Не вдалося зберегти копію в телефоні.'
    },
    en: {
      title: 'Auto save',
      weekly: 'Every week',
      monthly: 'Every month',
      last: 'Latest copy: {date}',
      none: 'No copy yet',
      export: 'Save copy file',
      note: 'The app keeps the latest copy only and deletes the old one. The copy stays inside the app. The file does not save by itself: press “Save copy file” and choose “Save to Files”.',
      failed: 'Could not save the copy on the phone.'
    },
    pl: {
      title: 'Autozapis',
      weekly: 'Co tydzień',
      monthly: 'Co miesiąc',
      last: 'Ostatnia kopia: {date}',
      none: 'Nie ma jeszcze kopii',
      export: 'Zapisz plik kopii',
      note: 'Aplikacja trzyma tylko ostatnią kopię i usuwa starą. Kopia zostaje w aplikacji. Plik nie zapisuje się sam: naciśnij „Zapisz plik kopii” i wybierz „Zapisz w Plikach”.',
      failed: 'Nie udało się zapisać kopii w telefonie.'
    }
  };

  function autoText(key, params) {
    const lang = I18n.getLang();
    const map = AUTO_TEXT[lang] || AUTO_TEXT.uk;
    let text = map[key] || AUTO_TEXT.uk[key] || '';
    if (params) {
      Object.keys(params).forEach((name) => { text = text.split('{' + name + '}').join(String(params[name])); });
    }
    return text;
  }

  const pad2 = (n) => String(n).padStart(2, '0');
  const esc = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

  function uid() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') return window.crypto.randomUUID();
    return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  }

  function localDateString(date) {
    const d = date || new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function isValidDateStr(dateStr) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr || ''));
    if (!match) return false;
    const y = Number(match[1]);
    const m = Number(match[2]);
    const d = Number(match[3]);
    if (m < 1 || m > 12 || d < 1 || d > 31) return false;
    const date = new Date(y, m - 1, d);
    return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
  }

  function typesLabel(n) { return t('count.types', { n: n }); }
  function entriesLabel(n) { return t('count.entries', { n: n }); }
  function sitesLabel(n) { return t('count.sites', { n: n }); }

  function normalizeType(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const name = String(raw.name == null ? '' : raw.name).trim().replace(/\s+/g, ' ').slice(0, 60);
    const unit = String(raw.unit == null ? '' : raw.unit).trim().replace(/\s+/g, ' ').slice(0, 24);
    const priceGr = Number(raw.priceGr);
    if (!name || !unit || !Number.isInteger(priceGr) || priceGr <= 0 || priceGr > 10000000) return null;
    return {
      id: raw.id != null ? String(raw.id).slice(0, 100) : uid(),
      name: name,
      unit: unit,
      priceGr: priceGr,
      createdAt: Number.isFinite(Number(raw.createdAt)) ? Number(raw.createdAt) : 0
    };
  }

  function normalizeSite(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const name = String(raw.name == null ? '' : raw.name).trim().replace(/\s+/g, ' ').slice(0, 80);
    if (!name) return null;
    return {
      id: raw.id != null ? String(raw.id).slice(0, 100) : uid(),
      name: name,
      createdAt: Number.isFinite(Number(raw.createdAt)) ? Number(raw.createdAt) : 0
    };
  }

  function normalizeEntry(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const name = String(raw.name == null ? '' : raw.name).trim().slice(0, 60);
    const unit = String(raw.unit == null ? '' : raw.unit).trim().slice(0, 24);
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
      qtyMilli: qtyMilli,
      priceGr: priceGr,
      name: name,
      unit: unit,
      siteId: raw.siteId != null ? String(raw.siteId).slice(0, 100) : '',
      siteName: String(raw.siteName == null ? '' : raw.siteName).trim().replace(/\s+/g, ' ').slice(0, 80),
      comment: String(raw.comment == null ? '' : raw.comment).replace(/\r\n?/g, '\n').trim().slice(0, 500),
      createdAt: Number.isFinite(Number(raw.createdAt)) ? Number(raw.createdAt) : 0
    };
  }

  function readData() {
    let raw = null;
    try { raw = localStorage.getItem(STORAGE_KEY); } catch (error) { raw = null; }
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
      } catch (error) { /* fall through to empty data */ }
    }
    return { workTypes: [], entries: [], sites: [], worklog: I18n.normalizeWorklog(null) };
  }

  function backupFileName() {
    return 'santehnik-' + localDateString() + '.json';
  }

  function buildBackup(data) {
    const worklog = I18n.normalizeWorklog(data.worklog);
    return {
      app: BACKUP_APP,
      version: BACKUP_VERSION,
      exportedAt: new Date().toISOString(),
      lang: I18n.getLang(),
      theme: window.SantehnikTheme ? window.SantehnikTheme.get() : 'light',
      currency: window.SantehnikCurrency ? window.SantehnikCurrency.get() : 'PLN',
      worklog: {
        preset: worklog.preset,
        custom: worklog.custom
      },
      tabName: window.SantehnikTabName ? window.SantehnikTabName.get() : null,
      workTypes: data.workTypes.map((type) => ({
        id: type.id,
        name: type.name,
        unit: type.unit,
        priceGr: type.priceGr,
        createdAt: type.createdAt || 0
      })),
      sites: data.sites.map((site) => ({
        id: site.id,
        name: site.name,
        createdAt: site.createdAt || 0
      })),
      entries: data.entries.map((entry) => ({
        id: entry.id,
        typeId: entry.typeId,
        date: entry.date,
        name: entry.name,
        unit: entry.unit,
        siteId: entry.siteId || '',
        siteName: entry.siteName || '',
        comment: entry.comment || '',
        qtyMilli: entry.qtyMilli,
        priceGr: entry.priceGr,
        createdAt: entry.createdAt || 0
      }))
    };
  }


  function downloadBlob(blob, fileName) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  function showToast(message, isError) {
    const root = document.getElementById('toast-root');
    if (!root) return;
    root.innerHTML = '<div class="toast' + (isError ? ' is-error' : '') + '"><span class="toast-msg">' + esc(message) + '</span></div>';
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => { root.innerHTML = ''; }, isError ? 7000 : 4000);
  }

  async function shareJson(json, fileName) {
    const blob = new Blob([json], { type: 'application/json' });
    const file = new File([blob], fileName, { type: 'application/json' });

    if (navigator.canShare && navigator.share && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: fileName });
        showToast(t('data.fileReady', { fileName: fileName }));
        return;
      } catch (error) {
        if (error && error.name === 'AbortError') return; // user closed the share sheet
        // If sharing did not work, fall back to a normal download.
      }
    }

    downloadBlob(blob, fileName);
    showToast(t('data.fileDownloaded', { fileName: fileName }));
  }

  /* ---------- Automatic backup ---------- */

  function readAutoMeta() {
    let meta = null;
    try { meta = JSON.parse(localStorage.getItem(AUTO_KEY) || 'null'); } catch (error) { meta = null; }
    if (!meta || typeof meta !== 'object') meta = {};
    return {
      period: AUTO_PERIODS.includes(meta.period) ? meta.period : AUTO_DEFAULT_PERIOD,
      lastAt: Number(meta.lastAt) > 0 ? Number(meta.lastAt) : 0,
      fileName: typeof meta.fileName === 'string' ? meta.fileName : ''
    };
  }

  function writeAutoMeta(meta) {
    try {
      localStorage.setItem(AUTO_KEY, JSON.stringify({ period: meta.period, lastAt: meta.lastAt, fileName: meta.fileName }));
      return true;
    } catch (error) {
      return false;
    }
  }

  // The next save time: 7 days later, or the same day of the next month.
  function nextSaveAt(period, lastAt) {
    if (!lastAt) return 0;
    const date = new Date(lastAt);
    if (period === 'weekly') {
      date.setDate(date.getDate() + 7);
      return date.getTime();
    }
    const day = date.getDate();
    date.setDate(1);
    date.setMonth(date.getMonth() + 1);
    const daysInMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
    date.setDate(Math.min(day, daysInMonth));
    return date.getTime();
  }

  function autoIsDue() {
    const meta = readAutoMeta();
    return Date.now() >= nextSaveAt(meta.period, meta.lastAt);
  }

  function openAutoDb() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) { reject(new Error('No IndexedDB')); return; }
      const request = window.indexedDB.open(AUTO_DB, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(AUTO_STORE)) db.createObjectStore(AUTO_STORE);
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('IndexedDB error'));
      request.onblocked = () => reject(new Error('IndexedDB blocked'));
    });
  }

  // Keep one copy only: clear the store and write the new copy.
  async function writeAutoCopy(json, fileName) {
    const record = { json: json, fileName: fileName, savedAt: new Date().toISOString() };
    try {
      const db = await openAutoDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(AUTO_STORE, 'readwrite');
        const store = tx.objectStore(AUTO_STORE);
        store.clear();
        store.put(record, AUTO_ID);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      });
      db.close();
      try { localStorage.removeItem(AUTO_FILE_KEY); } catch (error) { /* nothing to clean */ }
      return true;
    } catch (error) {
      // Some browsers block IndexedDB: keep the copy in localStorage instead.
      try {
        localStorage.setItem(AUTO_FILE_KEY, JSON.stringify(record));
        return true;
      } catch (error2) {
        return false;
      }
    }
  }

  async function readAutoCopy() {
    try {
      const db = await openAutoDb();
      const record = await new Promise((resolve, reject) => {
        const tx = db.transaction(AUTO_STORE, 'readonly');
        const request = tx.objectStore(AUTO_STORE).get(AUTO_ID);
        request.onsuccess = () => resolve(request.result || null);
        request.onerror = () => reject(request.error);
      });
      db.close();
      if (record && typeof record.json === 'string') return record;
    } catch (error) { /* fall back to localStorage */ }
    try {
      const raw = localStorage.getItem(AUTO_FILE_KEY);
      if (raw) {
        const record = JSON.parse(raw);
        if (record && typeof record.json === 'string') return record;
      }
    } catch (error) { /* no copy */ }
    return null;
  }

  async function saveAutoCopy(data) {
    const fileName = backupFileName();
    const json = JSON.stringify(buildBackup(data || readData()), null, 2);
    const written = await writeAutoCopy(json, fileName);
    if (!written) return { ok: false };
    const meta = readAutoMeta();
    writeAutoMeta({ period: meta.period, lastAt: Date.now(), fileName: fileName });
    return { ok: true, fileName: fileName, json: json };
  }

  let autoRunning = false;

  async function maybeAutoSave() {
    if (autoRunning || !autoIsDue()) return;
    const data = readData();
    if (!data.workTypes.length && !data.entries.length && !data.sites.length) return;
    autoRunning = true;
    try { await saveAutoCopy(data); } finally { autoRunning = false; }
  }

  function setAutoPeriod(period) {
    if (!AUTO_PERIODS.includes(period)) return;
    const meta = readAutoMeta();
    if (meta.period === period) return;
    writeAutoMeta({ period: period, lastAt: meta.lastAt, fileName: meta.fileName });
    if (autoIsDue()) maybeAutoSave();
  }

  async function shareAutoCopy() {
    let copy = await readAutoCopy();
    if (!copy) {
      const saved = await saveAutoCopy();
      if (!saved.ok) {
        showToast(autoText('failed'), true);
        return;
      }
      copy = { json: saved.json, fileName: saved.fileName };
    }
    await shareJson(copy.json, copy.fileName || backupFileName());
  }

  async function saveBackup() {
    // A manual save also replaces the automatic copy, so only the latest copy remains.
    const saved = await saveAutoCopy();
    if (saved.ok) {
      await shareJson(saved.json, saved.fileName);
      return;
    }
    await shareJson(JSON.stringify(buildBackup(readData()), null, 2), backupFileName());
  }

  function parseBackupText(text) {
    let parsed;
    try {
      parsed = JSON.parse(String(text || ''));
    } catch (error) {
      return { ok: false, error: t('data.errNotBackupFile') };
    }
    if (!parsed || typeof parsed !== 'object' || parsed.app !== BACKUP_APP || !Array.isArray(parsed.workTypes) || !Array.isArray(parsed.entries)) {
      return { ok: false, error: t('data.errNotAppBackup', { name: I18n.worklogName() }) };
    }
    if (Number(parsed.version) > BACKUP_VERSION) {
      return { ok: false, error: t('data.errNewerVersion') };
    }

    const workTypes = [];
    const seenTypes = new Set();
    for (const raw of parsed.workTypes) {
      const type = normalizeType(raw);
      if (!type) continue;
      if (seenTypes.has(type.id)) type.id = uid();
      seenTypes.add(type.id);
      workTypes.push(type);
    }

    const sites = [];
    const seenSites = new Set();
    const rawSites = Array.isArray(parsed.sites) ? parsed.sites : [];
    for (const raw of rawSites) {
      const site = normalizeSite(raw);
      if (!site) continue;
      if (seenSites.has(site.id)) site.id = uid();
      seenSites.add(site.id);
      sites.push(site);
    }

    const entries = [];
    const seenEntries = new Set();
    for (const raw of parsed.entries) {
      const entry = normalizeEntry(raw);
      if (!entry) continue;
      if (seenEntries.has(entry.id)) entry.id = uid();
      seenEntries.add(entry.id);
      entries.push(entry);
    }

    if (parsed.workTypes.length && !workTypes.length) {
      return { ok: false, error: t('data.errNoTypes') };
    }
    if (parsed.entries.length && !entries.length) {
      return { ok: false, error: t('data.errNoEntries') };
    }

    const exportedAt = typeof parsed.exportedAt === 'string' ? parsed.exportedAt : '';
    // Old backups have no work-log name, language, theme or comments: keep the ones on this phone.
    const worklog = parsed.worklog ? I18n.normalizeWorklog(parsed.worklog) : null;
    const lang = parsed.lang && I18n.supported().includes(parsed.lang) ? parsed.lang : null;
    const theme = window.SantehnikTheme && parsed.theme && window.SantehnikTheme.themes().includes(parsed.theme) ? parsed.theme : null;
    // Backups made before version 6 have no currency: keep the one on this phone (złoty by default).
    const currency = window.SantehnikCurrency && typeof parsed.currency === 'string' && window.SantehnikCurrency.isValid(parsed.currency)
      ? parsed.currency.toUpperCase()
      : null;
    // Backups made before version 7 have no tab name: keep the one on this phone.
    const tabName = window.SantehnikTabName ? window.SantehnikTabName.parse(parsed.tabName) : null;
    return { ok: true, workTypes: workTypes, entries: entries, sites: sites, exportedAt: exportedAt, worklog: worklog, lang: lang, theme: theme, currency: currency, tabName: tabName };
  }

  function writeData(workTypes, entries, sites, worklog) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        version: 5,
        workTypes: workTypes,
        entries: entries,
        sites: sites,
        worklog: I18n.normalizeWorklog(worklog)
      }));
      return true;
    } catch (error) {
      return false;
    }
  }

  /* ---------- UI ---------- */

  let sheetNodes = [];
  let pendingRestore = null;
  let activeSheet = null;

  function clearSheetNodes() {
    if (!sheetNodes.length) return;
    sheetNodes.forEach((node) => node.remove());
    sheetNodes = [];
    document.body.classList.remove('modal-open');
  }

  function closeSheet() {
    clearSheetNodes();
    activeSheet = null;
    pendingRestore = null;
  }

  function mountSheet(html, focusSelector) {
    clearSheetNodes();
    const root = document.getElementById('modal-root') || document.body;
    const wrap = document.createElement('div');
    wrap.innerHTML = html;
    // Append the nodes as direct children so fixed positioning and z-index work.
    sheetNodes = Array.from(wrap.children);
    sheetNodes.forEach((node) => root.appendChild(node));
    document.body.classList.add('modal-open');
    if (focusSelector) {
      const el = root.querySelector(focusSelector);
      if (el) el.focus({ preventScroll: true });
    }
  }

  function autoPeriodButtons(meta) {
    return [['weekly', autoText('weekly')], ['monthly', autoText('monthly')]].map(([id, label]) => {
      const active = meta.period === id;
      return '<button type="button" class="lang-option auto-period' + (active ? ' is-active' : '') + '" data-backup-action="auto-period" data-period="' + id + '" aria-pressed="' + active + '">' +
        '<span>' + esc(label) + '</span>' +
        '<span class="lang-option-check" aria-hidden="true">✓</span>' +
        '</button>';
    }).join('');
  }

  function openDataSheet() {
    const data = readData();
    const meta = readAutoMeta();
    pendingRestore = null;
    activeSheet = { type: 'data' };
    mountSheet(
      '<div class="modal-backdrop" data-backup-action="close"></div>' +
      '<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="backup-title">' +
        '<div class="sheet-handle" aria-hidden="true"></div>' +
        '<div class="sheet-head">' +
          '<div>' +
            '<span class="sheet-kicker">' + esc(t('data.kicker')) + '</span>' +
            '<h2 id="backup-title">' + esc(t('data.title')) + '</h2>' +
          '</div>' +
          '<button type="button" class="icon-btn" data-backup-action="close" aria-label="' + esc(t('modal.close')) + '">✕</button>' +
        '</div>' +
        '<div class="data-stats data-stats-3">' +
          '<div class="data-stat"><strong>' + data.workTypes.length + '</strong><span>' + esc(t('data.typesStat')) + '</span></div>' +
          '<div class="data-stat"><strong>' + data.sites.length + '</strong><span>' + esc(t('data.sitesStat')) + '</span></div>' +
          '<div class="data-stat"><strong>' + data.entries.length + '</strong><span>' + esc(t('data.entriesStat')) + '</span></div>' +
        '</div>' +
        '<div class="data-actions">' +
          '<button type="button" class="btn btn-primary btn-xl" data-backup-action="save">' + esc(t('data.save')) + '</button>' +
          '<button type="button" class="btn btn-ghost btn-xl" data-backup-action="pick">' + esc(t('data.transfer')) + '</button>' +
        '</div>' +
        '<div class="data-auto">' +
          '<p class="settings-group-label">' + esc(autoText('title')) + '</p>' +
          '<div class="auto-periods" role="group" aria-label="' + esc(autoText('title')) + '">' +
            autoPeriodButtons(meta) +
          '</div>' +
          '<p class="auto-last" aria-live="polite">' + esc(meta.lastAt
            ? autoText('last', { date: I18n.formatBackupDate(new Date(meta.lastAt).toISOString()) })
            : autoText('none')) + '</p>' +
          '<button type="button" class="btn btn-secondary btn-xl auto-export" data-backup-action="auto-file">' + esc(autoText('export')) + '</button>' +
          '<p class="form-note data-note"><span>' + esc(autoText('note')) + '</span></p>' +
        '</div>' +
        '<p class="form-note data-note"><span>' + esc(t('data.note')) + '</span></p>' +
      '</div>',
      '[data-backup-action="save"]'
    );
  }

  function openRestoreConfirm(parsed, fileName) {
    const data = readData();
    pendingRestore = parsed;
    activeSheet = { type: 'restore', parsed: parsed, fileName: fileName };
    mountSheet(
      '<div class="modal-backdrop" data-backup-action="close"></div>' +
      '<div class="sheet" role="alertdialog" aria-modal="true" aria-labelledby="backup-title" aria-describedby="backup-desc">' +
        '<div class="sheet-handle" aria-hidden="true"></div>' +
        '<div class="sheet-head">' +
          '<div>' +
            '<span class="sheet-kicker">' + esc(t('data.restoreKicker')) + '</span>' +
            '<h2 id="backup-title">' + esc(t('data.restoreTitle')) + '</h2>' +
          '</div>' +
          '<button type="button" class="icon-btn" data-backup-action="close" aria-label="' + esc(t('modal.close')) + '">✕</button>' +
        '</div>' +
        '<div class="data-stats data-stats-3">' +
          '<div class="data-stat"><strong>' + parsed.workTypes.length + '</strong><span>' + esc(t('data.typesStat')) + '</span></div>' +
          '<div class="data-stat"><strong>' + parsed.sites.length + '</strong><span>' + esc(t('data.sitesStat')) + '</span></div>' +
          '<div class="data-stat"><strong>' + parsed.entries.length + '</strong><span>' + esc(t('data.entriesStat')) + '</span></div>' +
        '</div>' +
        '<p class="data-backup-date">' + esc(t('data.backupDate', { date: I18n.formatBackupDate(parsed.exportedAt) })) + '</p>' +
        (parsed.worklog && parsed.lang ? '<p class="data-backup-date">' + esc(t('data.restoreSettings', {
          name: I18n.worklogName(parsed.worklog),
          language: I18n.languageName(parsed.lang)
        })) + '</p>' : '') +
        (parsed.theme ? '<p class="data-backup-date">' + esc(t('data.restoreTheme', { theme: t('theme.' + parsed.theme) })) + '</p>' : '') +
        '<p class="confirm-text" id="backup-desc">' + esc(t('data.restoreDesc', {
          fileName: fileName || t('data.noName'),
          types: typesLabel(data.workTypes.length),
          entries: entriesLabel(data.entries.length),
          sites: sitesLabel(data.sites.length)
        })) + '</p>' +
        '<div class="sheet-actions">' +
          '<button type="button" class="btn btn-secondary" data-backup-action="close">' + esc(t('common.cancel')) + '</button>' +
          '<button type="button" class="btn btn-primary" data-backup-action="confirm">' + esc(t('data.replace')) + '</button>' +
        '</div>' +
      '</div>',
      '.sheet-actions .btn-secondary'
    );
    pendingRestore = parsed;
  }

  function startRestore() {
    let input = document.getElementById(RESTORE_FILE_ID);
    if (!input) {
      input = document.createElement('input');
      input.type = 'file';
      input.id = RESTORE_FILE_ID;
      input.accept = '.json,application/json';
      input.hidden = true;
      input.addEventListener('change', handleRestoreFile);
      document.body.appendChild(input);
    }
    input.value = '';
    input.click();
  }

  function handleRestoreFile() {
    const input = document.getElementById(RESTORE_FILE_ID);
    const file = input && input.files && input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseBackupText(reader.result);
      if (!parsed.ok) {
        showToast(parsed.error, true);
        return;
      }
      openRestoreConfirm(parsed, file.name);
    };
    reader.onerror = () => {
      showToast(t('data.readError'), true);
    };
    reader.readAsText(file);
  }

  async function confirmRestore() {
    const parsed = pendingRestore || (activeSheet && activeSheet.type === 'restore' ? activeSheet.parsed : null);
    if (!parsed) return;
    const current = readData();
    const worklog = parsed.worklog || current.worklog;
    const saved = writeData(parsed.workTypes.map((t) => ({ ...t })), parsed.entries.map((e) => ({ ...e })), parsed.sites.map((s) => ({ ...s })), worklog);
    pendingRestore = null;
    closeSheet();
    if (!saved) {
      showToast(t('err.saveFailed'), true);
      return;
    }
    if (parsed.lang) I18n.setLang(parsed.lang);
    if (parsed.theme && window.SantehnikTheme) window.SantehnikTheme.set(parsed.theme);
    if (parsed.currency && window.SantehnikCurrency) window.SantehnikCurrency.set(parsed.currency);
    if (parsed.tabName && window.SantehnikTabName) window.SantehnikTabName.set(parsed.tabName);
    // The new data replaces the old copy too, then reload so the whole app shows it.
    await saveAutoCopy();
    location.reload();
  }

  document.addEventListener('click', (event) => {
    const target = event.target.closest && event.target.closest('[data-backup-action]');
    if (target) {
      const action = target.dataset.backupAction;
      if (action === 'close') closeSheet();
      else if (action === 'save') saveBackup();
      else if (action === 'pick') startRestore();
      else if (action === 'auto-period') {
        setAutoPeriod(target.dataset.period || '');
        if (activeSheet && activeSheet.type === 'data') openDataSheet();
      } else if (action === 'auto-file') shareAutoCopy();
      else if (action === 'confirm') confirmRestore();
      return;
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && sheetNodes.length) closeSheet();
  });

  window.addEventListener('santehnik:langchange', () => {
    if (activeSheet && activeSheet.type === 'data') openDataSheet();
    else if (activeSheet && activeSheet.type === 'restore') openRestoreConfirm(activeSheet.parsed, activeSheet.fileName);
  });

  // The Settings screen opens the data sheet with this function.
  window.SantehnikBackup = {
    openDataSheet: openDataSheet
  };

  /* ---------- Start ---------- */

  maybeAutoSave();

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') maybeAutoSave();
  });

  window.setInterval(maybeAutoSave, 10 * 60 * 1000);
})();
