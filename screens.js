/* Screens for the work log: Sites, Settings and the form sheets.
   app.js passes its shared helpers and state in ctx on every call. */
(() => {
  'use strict';

  let C = null;

  /* =========================================================
     Sites screen
     ========================================================= */

  function renderSites(ctx) {
    C = ctx;
    const { state, findSiteGroup } = C;
    if (state.siteView === 'detail' && state.siteDetailKey) {
      const group = findSiteGroup(state.siteDetailKey, state.entries);
      if (group) return renderSiteDetail(group);
    }
    return renderSitesList();
  }

  function renderSitesList() {
    const { t, esc, icon, state, currentPeriodEntries, getSiteGroups, totalCostGr, periodTitle, renderPeriodToolbar, formatMoney, sitesCountLabel } = C;
    const head = `
      <section class="page-head">
        <h2>${esc(t('sites.title'))}</h2>
        <p>${esc(t('sites.desc'))}</p>
      </section>`;
    const rawPeriodEntries = currentPeriodEntries();
    const groups = getSiteGroups(rawPeriodEntries);
    const savedGroups = groups.filter((group) => group.saved);
    const otherGroups = groups.filter((group) => !group.saved);
    const totalGr = totalCostGr(rawPeriodEntries);
    const isMonth = state.mode === 'month';
    const title = periodTitle();
    const toolbar = renderPeriodToolbar();

    const summary = `
      <article class="summary-card sites-summary-card" aria-labelledby="sites-period-title">
        <div class="summary-orbit" aria-hidden="true"></div>
        <div class="period-nav">
          <button type="button" class="period-arrow" data-action="prev-period" aria-label="${esc(isMonth ? t('home.prevMonth') : t('home.prevYear'))}">${icon('chevronLeft')}</button>
          <div class="period-heading">
            <span class="period-kicker">${esc(isMonth ? t('home.month') : t('home.year'))}</span>
            <h2 id="sites-period-title">${esc(title)}</h2>
          </div>
          <button type="button" class="period-arrow" data-action="next-period" aria-label="${esc(isMonth ? t('home.nextMonth') : t('home.nextYear'))}">${icon('chevronRight')}</button>
        </div>
        <p class="summary-label">${esc(t('sites.summaryLabel'))}</p>
        <p class="summary-total">${formatMoney(totalGr)}</p>
        <div class="summary-stats">
          <div class="stat-box"><span>${esc(t('sites.mySites'))}</span><strong>${state.sites.length}</strong></div>
          <div class="stat-box"><span>${esc(t('home.jobs'))}</span><strong>${rawPeriodEntries.length}</strong></div>
        </div>
      </article>`;

    const hasList = savedGroups.length || otherGroups.length;
    const emptySites = !savedGroups.length ? `
      <div class="empty-card">
        <div class="empty-icon">${icon('pin')}</div>
        <h3>${esc(t('sites.emptyTitle'))}</h3>
        <p>${esc(t('sites.emptyText'))}</p>
      </div>` : '';

    const listHtml = hasList ? `
      <section aria-labelledby="sites-list-title">
        <div class="section-head">
          <h2 id="sites-list-title">${esc(t('sites.listTitle'))}</h2>
          <span class="count-pill">${esc(sitesCountLabel(state.sites.length))}</span>
        </div>
        <div class="site-list">${savedGroups.concat(otherGroups).map(renderSiteCard).join('')}</div>
        <p class="form-note sites-note">${icon('info')}<span>${esc(t('sites.note'))}</span></p>
      </section>` : '';

    return `
      ${head}
      <button type="button" class="btn btn-primary btn-block sites-add-btn" data-action="open-site-form">${icon('plus')} ${esc(t('sites.add'))}</button>
      ${toolbar}
      ${summary}
      ${emptySites}
      ${listHtml}`;
  }

  function renderSiteCard(group) {
    const { t, esc, icon, entriesCountLabel, typesCountLabel, formatMoney } = C;
    const hasEntries = group.entries.length > 0;
    const meta = hasEntries
      ? `${entriesCountLabel(group.entries.length)} · ${typesCountLabel(group.workGroups.length)}`
      : t('sites.noEntriesPeriod');
    const tag = group.deleted ? `<span class="site-deleted-tag">${esc(t('sites.deletedTag'))}</span>` : '';
    const classes = ['site-card'];
    if (!hasEntries) classes.push('is-empty');
    if (!group.saved) classes.push('is-other');
    const aria = `${group.name}: ${meta}, ${formatMoney(group.totalGr)}`;
    return `
      <button type="button" class="${classes.join(' ')}" data-action="open-site" data-key="${esc(group.key)}" aria-label="${esc(aria)}">
        <span class="site-card-icon" aria-hidden="true">${icon('pin')}</span>
        <span class="site-card-main">
          <span class="site-card-name">${esc(group.name)}${tag}</span>
          <span class="site-card-meta">${esc(meta)}</span>
        </span>
        <span class="site-card-side">
          <strong>${formatMoney(group.totalGr)}</strong>
          ${icon('chevronRight', 'month-chevron')}
        </span>
      </button>`;
  }

  function renderSiteDetail(group) {
    const { state, currentPeriodEntries, entrySiteFilterKey, buildGroups, totalCostGr, periodTitle, renderPeriodToolbar, t, esc, icon, formatMoney, renderSummaryRow, entriesCountLabel, renderEntriesByDate } = C;
    const isMonth = state.mode === 'month';
    const entries = currentPeriodEntries().filter((entry) => entrySiteFilterKey(entry) === group.key);
    const groups = buildGroups(entries);
    const totalGr = totalCostGr(entries);
    const title = periodTitle();
    const toolbar = renderPeriodToolbar();
    const siteId = group.site ? group.site.id : '';
    const tag = group.deleted ? `<span class="site-deleted-tag">${esc(t('sites.deletedTag'))}</span>` : '';
    const actions = group.saved ? `
      <div class="site-detail-actions">
        <button type="button" class="btn btn-primary btn-small" data-action="add-work-for-site" data-id="${esc(siteId)}">${icon('plus')} ${esc(t('sites.addWorkHere'))}</button>
        <button type="button" class="btn btn-ghost btn-small" data-action="open-site-form" data-id="${esc(siteId)}" aria-label="${esc(t('sites.editAria', { name: group.name }))}">${icon('edit')} ${esc(t('common.edit'))}</button>
        <button type="button" class="icon-btn danger-ghost" data-action="ask-delete-site" data-id="${esc(siteId)}" aria-label="${esc(t('sites.deleteAria', { name: group.name }))}">${icon('trash')}</button>
      </div>` : '';

    const summary = `
      <article class="summary-card sites-summary-card" aria-labelledby="site-period-title">
        <div class="summary-orbit" aria-hidden="true"></div>
        <div class="period-nav">
          <button type="button" class="period-arrow" data-action="prev-period" aria-label="${esc(isMonth ? t('home.prevMonth') : t('home.prevYear'))}">${icon('chevronLeft')}</button>
          <div class="period-heading">
            <span class="period-kicker">${esc(isMonth ? t('home.month') : t('home.year'))}</span>
            <h2 id="site-period-title">${esc(title)}</h2>
          </div>
          <button type="button" class="period-arrow" data-action="next-period" aria-label="${esc(isMonth ? t('home.nextMonth') : t('home.nextYear'))}">${icon('chevronRight')}</button>
        </div>
        <p class="summary-label">${esc(t('sites.summaryLabel'))}</p>
        <p class="summary-total">${formatMoney(totalGr)}</p>
        <div class="summary-stats">
          <div class="stat-box"><span>${esc(t('home.jobs'))}</span><strong>${entries.length}</strong></div>
          <div class="stat-box"><span>${esc(t('home.workTypes'))}</span><strong>${groups.length}</strong></div>
        </div>
        <div class="breakdown">
          <div class="breakdown-head"><span>${esc(t('home.done'))}</span><span>${esc(t('home.amount'))}</span></div>
          ${groups.length
            ? groups.map(renderSummaryRow).join('')
            : `<p class="breakdown-empty">${esc(t('sites.emptyPeriodTitle'))}</p>`}
        </div>
      </article>`;

    const entriesSection = entries.length
      ? `<section aria-labelledby="site-entries-title">
           <div class="section-head">
             <h2 id="site-entries-title">${esc(t('sites.entriesTitle'))}</h2>
             <span class="count-pill">${esc(entriesCountLabel(entries.length))}</span>
           </div>
           ${renderEntriesByDate(entries, { hideSite: true })}
         </section>`
      : `<div class="empty-card">
           <div class="empty-icon">${icon('pin')}</div>
           <h3>${esc(t('sites.emptyPeriodTitle'))}</h3>
           <p>${esc(t('sites.emptyPeriodText'))}</p>
           ${group.saved ? `<button type="button" class="btn btn-primary" data-action="add-work-for-site" data-id="${esc(siteId)}">${icon('plus')} ${esc(t('sites.addWorkHere'))}</button>` : ''}
         </div>`;

    return `
      <button type="button" class="back-link" data-action="sites-back">${icon('chevronLeft')} ${esc(t('sites.back'))}</button>
      <section class="site-detail-head">
        <div class="site-detail-icon" aria-hidden="true">${icon('pin')}</div>
        <div class="site-detail-main">
          <span class="sheet-kicker">${esc(t('field.site'))}</span>
          <h2>${esc(group.name)}</h2>
          ${tag ? `<p class="site-detail-sub">${tag}</p>` : ''}
        </div>
      </section>
      ${actions}
      ${toolbar}
      ${summary}
      ${entriesSection}`;
  }

  /* =========================================================
     Settings screen
     ========================================================= */

  const THEME_ICONS = {
    light: '<circle cx="12" cy="12" r="4"/><path d="M12 2.6v2.2M12 19.2v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.6 12h2.2M19.2 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6"/>',
    dark: '<path d="M20.2 14.2A8.3 8.3 0 0 1 9.8 3.8a8.4 8.4 0 1 0 10.4 10.4Z"/>',
    auto: '<circle cx="12" cy="12" r="8.2"/><path d="M12 3.8a8.2 8.2 0 0 1 0 16.4Z" fill="currentColor" stroke="none"/>'
  };

  function themeIcon(name) {
    return `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${THEME_ICONS[name] || ''}</svg>`;
  }

  function renderSettings(ctx) {
    C = ctx;
    const { state, t, esc, icon, I18n } = C;
    const current = state.worklog;
    const presetButtons = I18n.worklogPresets().map((id) => {
      const active = !state.customOpen && current.preset === id;
      return `
        <button type="button" class="lang-option worklog-option${active ? ' is-active' : ''}" data-action="pick-worklog" data-preset="${esc(id)}" aria-pressed="${active}">
          <span class="worklog-option-label">${esc(t('worklog.' + id))}</span>
          <span class="lang-option-check" aria-hidden="true">✓</span>
        </button>`;
    }).join('');

    const customActive = state.customOpen;
    const customEditor = customActive
      ? `<form id="worklog-form" class="worklog-custom" novalidate>
          <label class="worklog-custom-label" for="worklog-custom">${esc(t('settings.customLabel'))}</label>
          <input type="text" id="worklog-custom" name="worklog" maxlength="${I18n.worklogMax}" autocomplete="off" enterkeyhint="done" placeholder="${esc(t('settings.customPlaceholder'))}" value="${esc(state.worklogDraft)}" aria-describedby="worklog-custom-hint"${state.worklogError ? ' aria-invalid="true"' : ''}>
          <p class="hint" id="worklog-custom-hint">${esc(t('settings.customHint'))}</p>
          <p class="field-error" id="err-worklog-custom" role="alert"${state.worklogError ? '' : ' hidden'}>${esc(state.worklogError)}</p>
          <button type="submit" class="btn btn-primary">${esc(t('settings.customApply'))}</button>
        </form>`
      : '';

    const langButtons = I18n.supported().map((lang) => {
      const active = lang === I18n.getLang();
      return `
        <button type="button" class="lang-option${active ? ' is-active' : ''}" data-action="pick-lang" data-lang="${esc(lang)}" lang="${esc(lang)}" aria-pressed="${active}">
          <span>${esc(I18n.languageName(lang))}</span>
          <span class="lang-option-check" aria-hidden="true">✓</span>
        </button>`;
    }).join('');

    const themeNow = window.SantehnikTheme ? window.SantehnikTheme.get() : 'light';
    const themeTiles = ['light', 'dark', 'auto'].map((id) => {
      const active = themeNow === id;
      return `
        <button type="button" class="theme-tile${active ? ' is-active' : ''}" data-action="pick-theme" data-theme="${id}" aria-pressed="${active}">
          <span class="theme-tile-check" aria-hidden="true">✓</span>
          <span class="theme-tile-icon" aria-hidden="true">${themeIcon(id)}</span>
          <span class="theme-tile-label">${esc(t('theme.' + id))}</span>
        </button>`;
    }).join('');

    return `
      <section class="page-head">
        <h2>${esc(t('settings.title'))}</h2>
        <p>${esc(t('settings.desc'))}</p>
      </section>
      <div class="settings-list">
        <section class="settings-card" aria-labelledby="settings-name-title">
          <div class="settings-card-head">
            <span class="settings-card-icon" aria-hidden="true">${icon('user')}</span>
            <div>
              <h3 class="settings-card-title" id="settings-name-title">${esc(t('settings.nameTitle'))}</h3>
              <p class="settings-card-desc">${esc(t('settings.nameDesc'))}</p>
            </div>
          </div>
          <div class="worklog-preview" aria-live="polite">
            <span class="worklog-preview-kicker">${esc(t('brand.kicker'))}</span>
            <strong class="worklog-preview-name">${esc(I18n.worklogName())}</strong>
          </div>
          <p class="settings-group-label">${esc(t('settings.professionLabel'))}</p>
          <div class="option-list" role="group" aria-label="${esc(t('settings.professionLabel'))}">
            ${presetButtons}
            <button type="button" class="lang-option worklog-option worklog-custom-option${customActive ? ' is-active' : ''}" data-action="pick-worklog-custom" aria-pressed="${customActive}">
              <span class="worklog-option-label">${esc(t('settings.customLabel'))}</span>
              <span class="lang-option-check" aria-hidden="true">✓</span>
            </button>
            ${customEditor}
          </div>
          <p class="form-note settings-note">${icon('info')}<span>${esc(t('settings.homeIconNote'))}</span></p>
        </section>

        <section class="settings-card" aria-labelledby="settings-theme-title">
          <div class="settings-card-head">
            <span class="settings-card-icon" aria-hidden="true">${themeIcon('auto')}</span>
            <div>
              <h3 class="settings-card-title" id="settings-theme-title">${esc(t('theme.title'))}</h3>
              <p class="settings-card-desc">${esc(t('settings.themeDesc'))}</p>
            </div>
          </div>
          <div class="theme-tiles" role="group" aria-label="${esc(t('theme.title'))}">${themeTiles}</div>
        </section>

        <section class="settings-card" aria-labelledby="settings-lang-title">
          <div class="settings-card-head">
            <span class="settings-card-icon" aria-hidden="true">${icon('globe')}</span>
            <div>
              <h3 class="settings-card-title" id="settings-lang-title">${esc(t('lang.kicker'))}</h3>
              <p class="settings-card-desc">${esc(t('settings.langDesc'))}</p>
            </div>
          </div>
          <div class="lang-list">${langButtons}</div>
        </section>

        <section class="settings-card" aria-labelledby="settings-data-title">
          <div class="settings-card-head">
            <span class="settings-card-icon" aria-hidden="true">${icon('backup')}</span>
            <div>
              <h3 class="settings-card-title" id="settings-data-title">${esc(t('data.button'))}</h3>
              <p class="settings-card-desc">${esc(t('settings.dataDesc'))}</p>
            </div>
          </div>
          <button type="button" class="settings-row-btn" data-action="open-data">
            <span class="settings-row-icon" aria-hidden="true">${icon('backup')}</span>
            <span class="settings-row-main">
              <strong>${esc(t('settings.dataRow'))}</strong>
              <span>${esc(t('settings.dataRowDesc'))}</span>
            </span>
            ${icon('chevronRight', 'month-chevron')}
          </button>
        </section>
      </div>`;
  }

  function renderTypeFormModal(ctx, editId) {
    C = ctx;
    const { state, I18n, t, esc, icon, formatPriceInput } = C;
    const editing = editId ? state.workTypes.find((item) => item.id === editId) : null;
    const nameValue = editing ? I18n.typeName(editing) : '';
    const unitValue = editing ? I18n.unitLabel(editing.unit) : '';
    const priceValue = editing ? formatPriceInput(editing.priceGr) : '';
    const activeUnit = I18n.unitKey(unitValue);

    return `
      <div class="modal-backdrop" data-action="close-modal"></div>
      <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <form id="type-form" novalidate>
          <div class="sheet-handle" aria-hidden="true"></div>
          <div class="sheet-head">
            <div>
              <span class="sheet-kicker">${esc(editing ? t('common.edit') : t('modal.new'))}</span>
              <h2 id="modal-title">${esc(editing ? t('modal.editTypeTitle') : t('modal.newTypeTitle'))}</h2>
            </div>
            <button type="button" class="icon-btn" data-action="close-modal" aria-label="${esc(t('modal.close'))}">${icon('close')}</button>
          </div>

          <input type="hidden" name="typeId" value="${editing ? esc(editing.id) : ''}">

          <div class="field">
            <label for="type-name">${esc(t('field.workName'))}</label>
            <input type="text" id="type-name" name="name" maxlength="60" autocomplete="off" placeholder="${esc(t('type.namePlaceholder'))}" value="${esc(nameValue)}" required>
            <p class="field-error" id="err-type-name" role="alert" hidden></p>
          </div>

          <div class="field">
            <label for="type-unit">${esc(t('field.unit'))}</label>
            <input type="text" id="type-unit" name="unit" maxlength="24" autocomplete="off" list="unit-list" placeholder="${esc(t('type.unitPlaceholder'))}" value="${esc(unitValue)}" required>
            <datalist id="unit-list">
              ${I18n.unitSuggestions().map((unit) => `<option value="${esc(unit)}"></option>`).join('')}
            </datalist>
            <div class="chip-row" role="group" aria-label="${esc(t('unit.popular'))}">
              ${I18n.unitChips().map((key) => `<button type="button" class="chip${activeUnit === key ? ' is-active' : ''}" data-action="pick-unit" data-unit="${esc(key)}">${esc(I18n.unitLabel(key))}</button>`).join('')}
            </div>
            <p class="field-error" id="err-type-unit" role="alert" hidden></p>
          </div>

          <div class="field">
            <label for="type-price">${esc(t('field.pricePerUnit'))}</label>
            <div class="input-affix">
              <input type="text" id="type-price" name="price" inputmode="decimal" autocomplete="off" enterkeyhint="done" placeholder="0,00" value="${esc(priceValue)}" required>
              <span aria-hidden="true">zł</span>
            </div>
            <p class="hint">${esc(t('type.priceHint'))}</p>
            <p class="field-error" id="err-type-price" role="alert" hidden></p>
          </div>

          ${editing ? `<p class="form-note">${icon('info')}<span>${esc(t('modal.editNote'))}</span></p>` : ''}

          <div class="sheet-actions">
            <button type="button" class="btn btn-secondary" data-action="close-modal">${esc(t('common.cancel'))}</button>
            <button type="submit" class="btn btn-primary">${esc(t('common.save'))}</button>
          </div>
        </form>
      </div>`;
  }

  function renderSiteFormModal(ctx, editId) {
    C = ctx;
    const { siteById, t, esc, icon } = C;
    const editing = editId ? siteById(editId) : null;
    const nameValue = editing ? editing.name : '';
    return `
      <div class="modal-backdrop" data-action="close-modal"></div>
      <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <form id="site-form" novalidate>
          <div class="sheet-handle" aria-hidden="true"></div>
          <div class="sheet-head">
            <div>
              <span class="sheet-kicker">${esc(editing ? t('common.edit') : t('modal.new'))}</span>
              <h2 id="modal-title">${esc(editing ? t('modal.editSiteTitle') : t('modal.newSiteTitle'))}</h2>
            </div>
            <button type="button" class="icon-btn" data-action="close-modal" aria-label="${esc(t('modal.close'))}">${icon('close')}</button>
          </div>

          <input type="hidden" name="siteId" value="${editing ? esc(editing.id) : ''}">

          <div class="field">
            <label for="site-name">${esc(t('field.siteName'))}</label>
            <input type="text" id="site-name" name="name" maxlength="80" autocomplete="off" placeholder="${esc(t('site.namePlaceholder'))}" value="${esc(nameValue)}" required>
            <p class="field-error" id="err-site-name" role="alert" hidden></p>
          </div>

          ${editing ? `<p class="form-note">${icon('info')}<span>${esc(t('modal.editSiteNote'))}</span></p>` : ''}

          <div class="sheet-actions">
            <button type="button" class="btn btn-secondary" data-action="close-modal">${esc(t('common.cancel'))}</button>
            <button type="submit" class="btn btn-primary">${esc(t('common.save'))}</button>
          </div>
        </form>
      </div>`;
  }

  function renderConfirmModal(ctx, { title, text, confirmLabel, action, id }) {
    C = ctx;
    const { t, esc, icon } = C;
    return `
      <div class="modal-backdrop" data-action="close-modal"></div>
      <div class="sheet sheet-confirm" role="alertdialog" aria-modal="true" aria-labelledby="modal-title" aria-describedby="modal-desc">
        <div class="confirm-icon" aria-hidden="true">${icon('trash')}</div>
        <h2 id="modal-title">${esc(title)}</h2>
        <p class="confirm-text" id="modal-desc">${text}</p>
        <div class="sheet-actions">
          <button type="button" class="btn btn-secondary" data-action="close-modal">${esc(t('common.cancel'))}</button>
          <button type="button" class="btn btn-danger" data-action="${esc(action)}" data-id="${esc(id)}">${esc(confirmLabel)}</button>
        </div>
      </div>`;
  }

  /* =========================================================
     Entry detail sheet
     ========================================================= */

  const OTHER_ENTRIES_LIMIT = 20;

  function formatShortDate(dateStr) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr || ''));
    return match ? `${match[3]}.${match[2]}.${match[1]}` : String(dateStr || '');
  }

  function renderOtherEntry(entry) {
    const { t, esc, icon, I18n, formatMoney, formatQty, costGrFor, entryDisplayName, colorForType } = C;
    const name = entryDisplayName(entry);
    const unit = I18n.unitQtyLabel(entry.unit, entry.qtyMilli);
    const costGr = costGrFor(entry.qtyMilli, entry.priceGr);
    const aria = t('home.openEntryAria', { name, qty: formatQty(entry.qtyMilli), unit });
    return `
      <button type="button" class="other-entry" data-action="open-entry" data-id="${esc(entry.id)}" aria-label="${esc(aria)}">
        <span class="type-dot" style="--dot:${colorForType(entry.typeId)}" aria-hidden="true"></span>
        <span class="other-main">
          <span class="other-name">${esc(name)}</span>
          <span class="other-meta">${esc(formatShortDate(entry.date))} · ${formatQty(entry.qtyMilli)} ${esc(unit)}</span>
        </span>
        <span class="other-side">
          <strong>${formatMoney(costGr)}</strong>
          ${icon('chevronRight', 'month-chevron')}
        </span>
      </button>`;
  }

  function renderEntryDetailModal(ctx, id) {
    C = ctx;
    const { state, t, esc, icon, I18n, formatMoney, formatQty, costGrFor, entryDisplayName, entrySiteLabel, entrySiteFilterKey, formatDateLong, entriesCountLabel } = C;
    const entry = state.entries.find((item) => item.id === id);
    if (!entry) return '';

    const name = entryDisplayName(entry);
    const unit = I18n.unitQtyLabel(entry.unit, entry.qtyMilli);
    const costGr = costGrFor(entry.qtyMilli, entry.priceGr);
    const siteName = entrySiteLabel(entry);
    const comment = String(entry.comment || '').trim();
    const dateLong = formatDateLong(entry.date);

    const editing = state.modal && state.modal.kind === 'entry-detail' ? state.modal.edit : null;
    const draft = (state.modal && state.modal.draft) || null;
    const currentSiteId = draft ? draft.siteId : (entry.siteId || '');

    const editActions = (disabled) => `
      <div class="detail-edit-actions">
        <button type="button" class="btn btn-secondary btn-small" data-action="cancel-entry-edit">${esc(t('common.cancel'))}</button>
        <button type="button" class="btn btn-primary btn-small" data-action="save-entry-edit"${disabled ? ' disabled' : ''}>${esc(t('common.save'))}</button>
      </div>`;

    const editRow = (field, label, value) => `
      <button type="button" class="detail-row detail-edit-row" data-action="edit-entry-field" data-field="${field}" aria-label="${esc(t('entry.editAria', { field: label }))}">
        <span class="detail-edit-label">${esc(label)}</span>
        <span class="detail-edit-value"><span>${esc(value)}</span>${icon('edit', 'detail-edit-icon')}</span>
      </button>`;

    const dateRow = editing === 'date'
      ? `<div class="detail-edit-field">
          <label class="detail-edit-label" for="edit-date">${esc(t('field.date'))}</label>
          <input type="date" class="detail-edit-input" id="edit-date" value="${esc((draft && draft.date) || entry.date)}">
          ${editActions(false)}
        </div>`
      : editRow('date', t('field.date'), dateLong);

    const siteOptions = [
      `<option value=""${currentSiteId ? '' : ' selected'}>${esc(t('site.none'))}</option>`,
      ...state.sites.slice()
        .sort((a, b) => a.name.localeCompare(b.name, I18n.locale()))
        .map((site) => `<option value="${esc(site.id)}"${currentSiteId === site.id ? ' selected' : ''}>${esc(site.name)}</option>`),
      `<option value="__new__">${esc(t('site.newOption'))}</option>`
    ].join('');

    const siteRow = editing === 'site'
      ? `<div class="detail-edit-field">
          <label class="detail-edit-label" for="edit-site">${esc(t('field.site'))}</label>
          <select class="detail-edit-input" id="edit-site">${siteOptions}</select>
          ${editActions(false)}
        </div>`
      : editRow('site', t('field.site'), siteName || t('site.none'));

    const qtyRow = editing === 'qty'
      ? `<div class="detail-edit-field">
          <label class="detail-edit-label" for="edit-qty">${esc(t('field.quantity'))}</label>
          <div class="detail-edit-qty">
            <input type="text" class="detail-edit-input" id="edit-qty" inputmode="decimal" autocomplete="off" enterkeyhint="done" value="${esc((draft && draft.qty) || '')}">
            <span class="detail-edit-unit">${esc(unit)}</span>
          </div>
          <p class="hint">${esc(t('add.qtyHelp'))}</p>
          <p class="detail-edit-error" id="edit-qty-error" role="alert" hidden></p>
          ${editActions(false)}
        </div>`
      : editRow('qty', t('field.quantity'), `${formatQty(entry.qtyMilli)} ${unit}`);

    const commentEditor = editing === 'comment'
      ? `<textarea class="detail-edit-input" id="edit-comment" rows="3" maxlength="500" placeholder="${esc(t('add.commentPlaceholder'))}">${esc((draft && draft.comment) || '')}</textarea>
         <p class="hint">${esc(t('add.commentHint'))}</p>
         ${editActions(false)}`
      : `<button type="button" class="detail-comment-btn" data-action="edit-entry-field" data-field="comment" aria-label="${esc(t('entry.editAria', { field: t('entry.commentTitle') }))}">
          ${comment
            ? `<span class="detail-comment-text">${esc(comment)}</span>`
            : `<span class="detail-comment-text is-empty">${esc(t('entry.noComment'))}</span>`}
          ${icon('edit', 'detail-edit-icon')}
        </button>`;

    const row = (label, value) => `
      <div class="detail-row">
        <dt>${esc(label)}</dt>
        <dd>${esc(value)}</dd>
      </div>`;

    const siteKey = entrySiteFilterKey(entry);
    let othersHtml = '';
    if (siteKey !== 'none') {
      const others = state.entries
        .filter((item) => item.id !== entry.id && entrySiteFilterKey(item) === siteKey)
        .sort((a, b) => {
          if (a.date !== b.date) return a.date < b.date ? 1 : -1;
          return (b.createdAt || 0) - (a.createdAt || 0);
        });
      const shown = others.slice(0, OTHER_ENTRIES_LIMIT);
      const restCount = others.length - shown.length;
      othersHtml = `
        <section class="detail-others" aria-labelledby="others-title">
          <div class="section-head">
            <h2 id="others-title">${esc(t('entry.otherTitle'))}</h2>
            <span class="count-pill">${esc(entriesCountLabel(others.length))}</span>
          </div>
          ${shown.length
            ? `<div class="others-list">${shown.map(renderOtherEntry).join('')}</div>`
            : `<p class="detail-empty">${esc(t('entry.othersEmpty'))}</p>`}
          ${restCount > 0 ? `<p class="form-note detail-others-note">${icon('info')}<span>${esc(t('entry.othersMore', { more: entriesCountLabel(restCount) }))}</span></p>` : ''}
        </section>`;
    }

    return `
      <div class="modal-backdrop" data-action="close-modal"></div>
      <div class="sheet sheet-entry" role="dialog" aria-modal="true" aria-labelledby="entry-title">
        <div class="sheet-handle" aria-hidden="true"></div>
        <div class="sheet-head">
          <div>
            <span class="sheet-kicker">${esc(t('entry.kicker'))}</span>
            <h2 id="entry-title">${esc(name)}</h2>
          </div>
          <button type="button" class="icon-btn" data-action="close-modal" data-autofocus aria-label="${esc(t('modal.close'))}">${icon('close')}</button>
        </div>

        <div class="detail-hero">
          <span class="detail-hero-label">${esc(t('entry.amount'))}</span>
          <strong class="detail-hero-amount">${formatMoney(costGr)}</strong>
          <span class="detail-hero-date">${icon('clipboard')}<span>${esc(dateLong)}</span></span>
        </div>

        <p class="detail-edit-hint">${icon('edit')}<span>${esc(t('entry.editHint'))}</span></p>

        <dl class="detail-list">
          ${row(t('field.workType'), name)}
          ${dateRow}
          ${siteRow}
          ${qtyRow}
          ${row(t('field.pricePerUnit'), formatMoney(entry.priceGr))}
        </dl>

        <section class="detail-comment" aria-labelledby="entry-comment-title">
          <h3 id="entry-comment-title">${icon('note')}<span>${esc(t('entry.commentTitle'))}</span></h3>
          ${commentEditor}
        </section>

        <button type="button" class="btn btn-ghost btn-block detail-delete" data-action="ask-delete-entry" data-id="${esc(entry.id)}">${icon('trash')} ${esc(t('entry.delete'))}</button>

        ${othersHtml}
      </div>`;
  }

  window.SantehnikScreens = {
    renderSites,
    renderSettings,
    renderTypeFormModal,
    renderSiteFormModal,
    renderConfirmModal,
    renderEntryDetailModal
  };
})();
