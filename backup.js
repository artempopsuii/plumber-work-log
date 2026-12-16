/* Backup and transfer for the plumber work log.
   The file is made and read only on the phone. Nothing goes to a server. */
(() => {
  'use strict';

  const STORAGE_KEY = 'santehnik.v1';
  const BACKUP_APP = 'santehnik-work-log';
  const BACKUP_VERSION = 1;
  const RESTORE_FILE_ID = 'restore-file';
  const MONTHS_GEN = [
    'січня', 'лютого', 'березня', 'квітня', 'травня', 'червня',
    'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня'
  ];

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

  function plural(n, one, few, many) {
    const abs = Math.abs(Number(n) || 0);
    const mod10 = abs % 10;
    const mod100 = abs % 100;
    if (mod10 === 1 && mod100 !== 11) return one;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
    return many;
  }
  function typesLabel(n) { return n + ' ' + plural(n, 'вид робіт', 'види робіт', 'видів робіт'); }
  function entriesLabel(n) { return n + ' ' + plural(n, 'запис', 'записи', 'записів'); }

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
            entries: parsed.entries.map(normalizeEntry).filter(Boolean)
          };
        }
      } catch (error) { /* fall through to empty data */ }
    }
    return { workTypes: [], entries: [] };
  }

  function backupFileName() {
    return 'santehnik-' + localDateString() + '.json';
  }

  function buildBackup(data) {
    return {
      app: BACKUP_APP,
      version: BACKUP_VERSION,
      exportedAt: new Date().toISOString(),
      workTypes: data.workTypes.map((type) => ({
        id: type.id,
        name: type.name,
        unit: type.unit,
        priceGr: type.priceGr,
        createdAt: type.createdAt || 0
      })),
      entries: data.entries.map((entry) => ({
        id: entry.id,
        typeId: entry.typeId,
        date: entry.date,
        name: entry.name,
        unit: entry.unit,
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
        showToast('Файл «' + fileName + '» готовий');
        return;
      } catch (error) {
        if (error && error.name === 'AbortError') return; // user closed the share sheet
        // If sharing did not work, fall back to a normal download.
      }
    }

    downloadBlob(blob, fileName);
    showToast('Файл «' + fileName + '» завантажено');
  }

  function parseBackupText(text) {
    let parsed;
    try {
      parsed = JSON.parse(String(text || ''));
    } catch (error) {
      return { ok: false, error: 'Це не файл резервної копії. Виберіть файл santehnik-…json.' };
    }
    if (!parsed || typeof parsed !== 'object' || parsed.app !== BACKUP_APP || !Array.isArray(parsed.workTypes) || !Array.isArray(parsed.entries)) {
      return { ok: false, error: 'Це не файл резервної копії застосунку «Сантехнік».' };
    }
    if (Number(parsed.version) > BACKUP_VERSION) {
      return { ok: false, error: 'Цей файл створено новішою версією застосунку. Оновіть застосунок.' };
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
      return { ok: false, error: 'У файлі немає правильних видів робіт.' };
    }
    if (parsed.entries.length && !entries.length) {
      return { ok: false, error: 'У файлі немає правильних записів робіт.' };
    }

    const exportedAt = typeof parsed.exportedAt === 'string' ? parsed.exportedAt : '';
    return { ok: true, workTypes: workTypes, entries: entries, exportedAt: exportedAt };
  }

  function formatBackupDate(isoText) {
    const date = isoText ? new Date(isoText) : null;
    if (!date || Number.isNaN(date.getTime())) return 'Дата невідома';
    return date.getDate() + ' ' + MONTHS_GEN[date.getMonth()] + ' ' + date.getFullYear() + ' року';
  }

  function writeData(workTypes, entries) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, workTypes: workTypes, entries: entries }));
      return true;
    } catch (error) {
      return false;
    }
  }

  /* ---------- UI ---------- */

  let sheetNodes = [];
  let pendingRestore = null;

  function closeSheet() {
    if (!sheetNodes.length) return;
    sheetNodes.forEach((node) => node.remove());
    sheetNodes = [];
    document.body.classList.remove('modal-open');
  }

  function mountSheet(html, focusSelector) {
    closeSheet();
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
    mountSheet(
      '<div class="modal-backdrop" data-backup-action="close"></div>' +
      '<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="backup-title">' +
        '<div class="sheet-handle" aria-hidden="true"></div>' +
        '<div class="sheet-head">' +
          '<div>' +
            '<span class="sheet-kicker">Дані</span>' +
            '<h2 id="backup-title">Зберегти або перенести</h2>' +
          '</div>' +
          '<button type="button" class="icon-btn" data-backup-action="close" aria-label="Закрити">✕</button>' +
        '</div>' +
        '<div class="data-stats">' +
          '<div class="data-stat"><strong>' + data.workTypes.length + '</strong><span>видів робіт</span></div>' +
          '<div class="data-stat"><strong>' + data.entries.length + '</strong><span>записів робіт</span></div>' +
        '</div>' +
        '<div class="data-actions">' +
          '<button type="button" class="btn btn-primary btn-xl" data-backup-action="save">Зберегти дані</button>' +
          '<button type="button" class="btn btn-ghost btn-xl" data-backup-action="pick">Перенести дані</button>' +
        '</div>' +
        '<p class="form-note data-note"><span>«Зберегти дані» створить один файл із усіма видами робіт і записами. «Перенести дані» прочитає такий файл. Файл не йде в інтернет.</span></p>' +
      '</div>',
      '[data-backup-action="save"]'
    );
  }

  function openRestoreConfirm(parsed, fileName) {
    const data = readData();
    pendingRestore = parsed;
    mountSheet(
      '<div class="modal-backdrop" data-backup-action="close"></div>' +
      '<div class="sheet" role="alertdialog" aria-modal="true" aria-labelledby="backup-title" aria-describedby="backup-desc">' +
        '<div class="sheet-handle" aria-hidden="true"></div>' +
        '<div class="sheet-head">' +
          '<div>' +
            '<span class="sheet-kicker">Перенести дані</span>' +
            '<h2 id="backup-title">Замінити дані в телефоні?</h2>' +
          '</div>' +
          '<button type="button" class="icon-btn" data-backup-action="close" aria-label="Закрити">✕</button>' +
        '</div>' +
        '<div class="data-stats">' +
          '<div class="data-stat"><strong>' + parsed.workTypes.length + '</strong><span>видів робіт</span></div>' +
          '<div class="data-stat"><strong>' + parsed.entries.length + '</strong><span>записів робіт</span></div>' +
        '</div>' +
        '<p class="data-backup-date">Дата збереження: ' + esc(formatBackupDate(parsed.exportedAt)) + '</p>' +
        '<p class="confirm-text" id="backup-desc">Файл: ' + esc(fileName || 'без назви') + '. Зараз у телефоні: ' + esc(typesLabel(data.workTypes.length)) + ' і ' + esc(entriesLabel(data.entries.length)) + '. Якщо натиснути «Замінити», вони зникнуть, і залишаться дані з файлу.</p>' +
        '<div class="sheet-actions">' +
          '<button type="button" class="btn btn-secondary" data-backup-action="close">Скасувати</button>' +
          '<button type="button" class="btn btn-primary" data-backup-action="confirm">Замінити</button>' +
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
      showToast('Не вдалося прочитати файл. Спробуйте ще раз.', true);
    };
    reader.readAsText(file);
  }

  function confirmRestore() {
    const parsed = pendingRestore;
    if (!parsed) return;
    const saved = writeData(parsed.workTypes.map((t) => ({ ...t })), parsed.entries.map((e) => ({ ...e })));
    pendingRestore = null;
    closeSheet();
    if (!saved) {
      showToast('Не вдалося зберегти дані. Перевірте пам’ять телефона.', true);
      return;
    }
    // Reload so the whole app shows the imported data with the saved prices.
    location.reload();
  }

  document.addEventListener('click', (event) => {
    const target = event.target.closest && event.target.closest('[data-backup-action]');
    if (target) {
      const action = target.dataset.backupAction;
      if (action === 'close') { pendingRestore = null; closeSheet(); }
      else if (action === 'save') saveBackup();
      else if (action === 'pick') startRestore();
      else if (action === 'confirm') confirmRestore();
      return;
    }
    if (event.target.closest && event.target.closest('#backup-open-btn')) {
      openDataSheet();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && sheetNodes.length) { pendingRestore = null; closeSheet(); }
  });

  function mountButton() {
    const topbar = document.querySelector('.topbar');
    if (!topbar || document.getElementById('backup-open-btn')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'backup-open-btn';
    btn.className = 'topbar-btn';
    btn.textContent = 'Дані';
    topbar.appendChild(btn);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountButton);
  } else {
    mountButton();
  }
})();
