/* Backup and transfer for the work log.
   The file is made and read only on the phone. Nothing goes to a server. */
(() => {
  'use strict';

  const I18n = window.SantehnikI18n;
  const t = (key, params) => I18n.t(key, params);

  const STORAGE_KEY = 'santehnik.v1';
  const BACKUP_APP = 'santehnik-work-log';
  const BACKUP_VERSION = 5;
  const RESTORE_FILE_ID = 'restore-file';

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
      worklog: {
        preset: worklog.preset,
        custom: worklog.custom
      },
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

  async function saveBackup() {
    const fileName = backupFileName();
    const data = readData();
    const json = JSON.stringify(buildBackup(data), null, 2);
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
    return { ok: true, workTypes: workTypes, entries: entries, sites: sites, exportedAt: exportedAt, worklog: worklog, lang: lang, theme: theme };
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

  function openDataSheet() {
    const data = readData();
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

  function confirmRestore() {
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
    // Reload so the whole app shows the imported data with the saved prices, name, language and theme.
    location.reload();
  }

  document.addEventListener('click', (event) => {
    const target = event.target.closest && event.target.closest('[data-backup-action]');
    if (target) {
      const action = target.dataset.backupAction;
      if (action === 'close') closeSheet();
      else if (action === 'save') saveBackup();
      else if (action === 'pick') startRestore();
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
})();
