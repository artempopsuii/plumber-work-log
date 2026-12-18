/* Motion: sheet open/close, swipe down to close a sheet, swipe left/right between tabs,
   screen fade and list stagger. Loaded after app.js and backup.js.
   It only adds motion: all app logic stays in app.js, screens.js and backup.js. */
(() => {
  'use strict';

  const EASE_OUT = 'cubic-bezier(0.2, 0.8, 0.2, 1)';
  const EASE_IN = 'cubic-bezier(0.4, 0, 1, 1)';
  const STAGGER_SELECTOR = '.entry-list > .entry-card, .site-list > .site-card, .month-list > .month-row, .type-list > .type-card, .breakdown-row';
  const TAP_SELECTOR = 'input, textarea, select, button, a, label, [contenteditable], [data-no-swipe]';

  const mainEl = document.getElementById('main');
  const navEl = document.getElementById('bottom-nav');
  const modalRoot = document.getElementById('modal-root');
  const toastRoot = document.getElementById('toast-root');
  if (!mainEl || !navEl || !modalRoot || !toastRoot) return;

  const motionQuery = typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;
  const reduce = () => !!(motionQuery && motionQuery.matches);

  // iOS shows :active styles only after the page has a touch listener.
  document.addEventListener('touchstart', () => {}, { passive: true });

  function animate(el, frames, options) {
    if (!el || reduce() || typeof el.animate !== 'function') return null;
    try {
      return el.animate(frames, options);
    } catch (error) {
      return null;
    }
  }

  function stripClone(clone) {
    clone.classList.add('motion-clone');
    clone.querySelectorAll('[id]').forEach((node) => node.removeAttribute('id'));
    return clone;
  }

  const ghostLayer = document.createElement('div');
  ghostLayer.className = 'motion-ghost-layer';
  ghostLayer.setAttribute('aria-hidden', 'true');
  document.body.appendChild(ghostLayer);

  /* =========================================================
     Touch press feedback
     :active is enough on desktop; a class makes the press state
     show at once on phones too.
     ========================================================= */

  const PRESS_SELECTOR = '.btn, .icon-btn, .nav-item, .seg-btn, .today-btn, .chip, .theme-tile, .lang-option, .settings-row-btn, .month-row, .site-card, .other-entry, .entry-card.is-tappable, .back-link, .toast-btn, .period-arrow';
  let pressedEl = null;

  function clearPressed() {
    if (!pressedEl) return;
    pressedEl.classList.remove('is-pressed');
    pressedEl = null;
  }

  document.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse') return;
    const target = event.target;
    const el = target && target.closest ? target.closest(PRESS_SELECTOR) : null;
    if (!el) return;
    clearPressed();
    pressedEl = el;
    el.classList.add('is-pressed');
  }, true);
  document.addEventListener('pointerup', clearPressed, true);
  document.addEventListener('pointercancel', clearPressed, true);
  document.addEventListener('scroll', clearPressed, true);
  window.addEventListener('blur', clearPressed);

  /* =========================================================
     Sheets: open, close, swipe down
     ========================================================= */

  const boundSheets = new WeakSet();
  let swipe = null;
  let swipeDismissing = null;
  let suppressClickUntil = 0;

  // A drag on a sheet must not turn into a tap on the item under the finger.
  document.addEventListener('click', (event) => {
    if (Date.now() < suppressClickUntil) {
      suppressClickUntil = 0;
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);

  function findBackdrop(sheet) {
    const prev = sheet.previousElementSibling;
    if (prev && prev.classList.contains('modal-backdrop')) return prev;
    const parent = sheet.parentNode;
    return parent ? parent.querySelector(':scope > .modal-backdrop') : null;
  }

  function bindSheetSwipe(sheet) {
    if (boundSheets.has(sheet)) return;
    boundSheets.add(sheet);
    sheet.addEventListener('touchstart', onSheetTouchStart, { passive: true });
    sheet.addEventListener('touchmove', onSheetTouchMove, { passive: false });
    sheet.addEventListener('touchend', onSheetTouchEnd);
    sheet.addEventListener('touchcancel', onSheetTouchEnd);
  }

  function onSheetTouchStart(event) {
    swipe = null;
    if (event.touches.length !== 1) return;
    const sheet = event.currentTarget;
    const target = event.target;
    if (target && target.closest && target.closest(TAP_SELECTOR)) return;
    const touch = event.touches[0];
    swipe = {
      sheet: sheet,
      backdrop: findBackdrop(sheet),
      startX: touch.clientX,
      startY: touch.clientY,
      prevY: touch.clientY,
      prevT: Date.now(),
      vy: 0,
      dy: 0,
      active: false,
      scrollTop: sheet.scrollTop || 0
    };
  }

  function onSheetTouchMove(event) {
    if (!swipe || event.touches.length !== 1) return;
    const touch = event.touches[0];
    const dx = touch.clientX - swipe.startX;
    const dy = touch.clientY - swipe.startY;
    const now = Date.now();

    if (!swipe.active) {
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
        swipe = null;
        return;
      }
      if (dy <= 0) {
        // Moving up: let the sheet scroll as usual.
        if (dy < -6) swipe = null;
        return;
      }
      if (swipe.scrollTop > 0) {
        swipe = null;
        return;
      }
      if (dy < 6) return;
      if (!swipe.sheet.isConnected) {
        swipe = null;
        return;
      }
      swipe.active = true;
      swipe.sheet.classList.add('is-dragging');
    }

    if (event.cancelable) event.preventDefault();
    const travel = Math.max(0, dy);
    swipe.vy = (touch.clientY - swipe.prevY) / Math.max(1, now - swipe.prevT);
    swipe.prevY = touch.clientY;
    swipe.prevT = now;
    swipe.dy = travel;
    swipe.sheet.style.transform = 'translate(-50%, ' + travel + 'px)';
    if (swipe.backdrop) {
      const height = swipe.sheet.offsetHeight || 400;
      swipe.backdrop.style.opacity = String(Math.max(0, 1 - travel / Math.max(260, height * 0.85)));
    }
  }

  function onSheetTouchEnd() {
    if (!swipe) return;
    const state = swipe;
    swipe = null;
    if (!state.active) return;
    suppressClickUntil = Date.now() + 400;
    const sheet = state.sheet;
    const backdrop = state.backdrop;
    sheet.classList.remove('is-dragging');
    if (!sheet.isConnected) return;

    const height = sheet.offsetHeight || 400;
    const distance = state.dy;
    const shouldClose = distance > Math.min(120, height * 0.22)
      || distance > height * 0.55
      || (state.vy > 0.6 && distance > 24)
      || (state.vy > 1.1 && distance > 12);
    if (shouldClose) dismissSheet(sheet, backdrop);
    else snapSheetBack(sheet, backdrop);
  }

  function snapSheetBack(sheet, backdrop) {
    if (reduce()) {
      sheet.style.transform = '';
      if (backdrop) backdrop.style.opacity = '';
      return;
    }
    sheet.style.transition = 'transform 210ms ' + EASE_OUT;
    sheet.style.transform = 'translate(-50%, 0)';
    if (backdrop) {
      backdrop.style.transition = 'opacity 210ms ease-out';
      backdrop.style.opacity = '1';
    }
    window.setTimeout(() => {
      if (!sheet.isConnected) return;
      sheet.style.transition = '';
      sheet.style.transform = '';
      if (backdrop && backdrop.isConnected) {
        backdrop.style.transition = '';
        backdrop.style.opacity = '';
      }
    }, 230);
  }

  function dismissSheet(sheet, backdrop) {
    swipeDismissing = sheet;
    const finish = () => {
      suppressClickUntil = 0;
      if (!sheet.isConnected) {
        if (swipeDismissing === sheet) swipeDismissing = null;
        return;
      }
      const liveBackdrop = backdrop && backdrop.isConnected ? backdrop : findBackdrop(sheet);
      if (liveBackdrop) {
        liveBackdrop.click();
        return;
      }
      const closeBtn = sheet.querySelector('[data-action="close-modal"], [data-backup-action="close"]');
      if (closeBtn) closeBtn.click();
      else if (swipeDismissing === sheet) swipeDismissing = null;
    };
    if (reduce()) {
      finish();
      return;
    }
    sheet.style.transition = 'transform 190ms ' + EASE_IN;
    sheet.style.transform = 'translate(-50%, 100%)';
    if (backdrop) {
      backdrop.style.transition = 'opacity 190ms ease-out';
      backdrop.style.opacity = '0';
    }
    window.setTimeout(finish, 190);
  }

  function animateGhostSheet(sheet, backdrop) {
    if (backdrop) {
      const backdropClone = stripClone(backdrop.cloneNode(true));
      ghostLayer.appendChild(backdropClone);
      animate(backdropClone, [{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: 'ease-out', fill: 'forwards' });
      window.setTimeout(() => backdropClone.remove(), 230);
    }
    const clone = stripClone(sheet.cloneNode(true));
    clone.style.transition = 'none';
    ghostLayer.appendChild(clone);
    animate(clone, [
      { opacity: 1, transform: 'translate(-50%, 0)' },
      { opacity: 1, transform: 'translate(-50%, 100%)' }
    ], { duration: 210, easing: EASE_IN, fill: 'forwards' });
    window.setTimeout(() => clone.remove(), 240);
  }

  const modalObserver = new MutationObserver((records) => {
    let addedSheet = null;
    let addedBackdrop = null;
    let removedSheet = null;
    let removedBackdrop = null;
    let hadAdd = false;
    let hadRemove = false;

    records.forEach((record) => {
      record.addedNodes.forEach((node) => {
        if (node.nodeType !== 1) return;
        hadAdd = true;
        const sheet = node.classList.contains('sheet') ? node : node.querySelector('.sheet');
        const backdrop = node.classList.contains('modal-backdrop') ? node : node.querySelector('.modal-backdrop');
        if (sheet) addedSheet = sheet;
        if (backdrop) addedBackdrop = backdrop;
      });
      record.removedNodes.forEach((node) => {
        if (node.nodeType !== 1) return;
        hadRemove = true;
        const sheet = node.classList.contains('sheet') ? node : node.querySelector('.sheet');
        const backdrop = node.classList.contains('modal-backdrop') ? node : node.querySelector('.modal-backdrop');
        if (sheet) removedSheet = sheet;
        if (backdrop) removedBackdrop = backdrop;
      });
    });

    if (addedSheet) {
      bindSheetSwipe(addedSheet);
      if (hadRemove) {
        // The sheet replaced another sheet (an entry opened from the list, or a confirm step):
        // a short fade instead of a full slide keeps the change calm.
        animate(addedBackdrop, [{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: 'ease-out' });
        animate(addedSheet, [
          { opacity: 0, transform: 'translate(-50%, 10px)' },
          { opacity: 1, transform: 'translate(-50%, 0)' }
        ], { duration: 180, easing: EASE_OUT });
      } else {
        animate(addedBackdrop, [{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' });
        animate(addedSheet, [
          { opacity: 0, transform: 'translate(-50%, 100%)' },
          { opacity: 1, transform: 'translate(-50%, 0)' }
        ], { duration: 250, easing: EASE_OUT });
      }
    }

    if (removedSheet && !hadAdd) {
      if (removedSheet === swipeDismissing) {
        swipeDismissing = null;
        return;
      }
      if (reduce()) return;
      animateGhostSheet(removedSheet, removedBackdrop);
    }
  });
  modalObserver.observe(modalRoot, { childList: true });

  /* =========================================================
     Swipe left/right between the bottom tabs
     ========================================================= */

  let tabSwipe = null;
  let pendingSwipeDir = null;

  mainEl.addEventListener('touchstart', (event) => {
    tabSwipe = null;
    if (event.touches.length !== 1) return;
    if (document.body.classList.contains('modal-open')) return;
    const target = event.target;
    if (target && target.closest && target.closest(TAP_SELECTOR)) return;
    const touch = event.touches[0];
    tabSwipe = { x: touch.clientX, y: touch.clientY, t: Date.now() };
  }, { passive: true });

  mainEl.addEventListener('touchend', (event) => {
    if (!tabSwipe) return;
    const start = tabSwipe;
    tabSwipe = null;
    if (!event.changedTouches || !event.changedTouches.length) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Date.now() - start.t > 800) return;
    if (Math.abs(dx) < 64) return;
    if (Math.abs(dy) > 50 || Math.abs(dy) > Math.abs(dx) * 0.7) return;
    const items = Array.from(navEl.querySelectorAll('.nav-item'));
    const currentIndex = items.findIndex((item) => item.classList.contains('is-active'));
    if (currentIndex === -1) return;
    const step = dx < 0 ? 1 : -1;
    const nextItem = items[currentIndex + step];
    if (!nextItem) return;
    pendingSwipeDir = step > 0 ? 'next' : 'prev';
    nextItem.click();
  }, { passive: true });

  mainEl.addEventListener('touchcancel', () => { tabSwipe = null; }, { passive: true });

  /* =========================================================
     Screen changes, list stagger and period fade
     ========================================================= */

  let pendingMotion = null;
  const SCREEN_ACTIONS = ['go-tab', 'open-settings', 'sites-back', 'open-site', 'add-work-for-site'];
  const PERIOD_ACTIONS = ['prev-period', 'next-period', 'go-today', 'set-mode', 'open-month', 'toast-action'];

  function setPending(motion) {
    pendingMotion = motion;
    window.setTimeout(() => {
      if (pendingMotion === motion) pendingMotion = null;
    }, 0);
  }

  document.addEventListener('click', (event) => {
    const target = event.target.closest && event.target.closest('[data-action]');
    if (!target) return;
    const action = target.dataset.action;
    if (SCREEN_ACTIONS.indexOf(action) !== -1) {
      const direction = pendingSwipeDir;
      pendingSwipeDir = null;
      setPending(direction || 'screen');
    } else if (PERIOD_ACTIONS.indexOf(action) !== -1) {
      setPending('period');
    } else if (action === 'pick-worklog-custom') {
      setPending('expand');
    } else if (action === 'pick-lang') {
      setPending('fade');
    }
  }, true);

  function currentScreen() {
    const active = navEl.querySelector('.nav-item.is-active');
    if (active) return active.dataset.tab || 'home';
    const settingsBtn = document.getElementById('settings-open-btn');
    if (settingsBtn && settingsBtn.classList.contains('is-active')) return 'settings';
    return 'home';
  }

  function listSignature() {
    const ids = [];
    mainEl.querySelectorAll('.entry-card[data-id], .site-card[data-key], .month-row[data-month]').forEach((item) => {
      ids.push(item.dataset.id || item.dataset.key || item.dataset.month || '');
    });
    return currentScreen() + '|' + ids.length + '|' + mainEl.querySelectorAll('.type-card').length + '|' + ids.join(',');
  }

  function visibleItems(selector) {
    const list = [];
    const viewport = window.innerHeight || 700;
    mainEl.querySelectorAll(selector).forEach((el) => {
      if (list.length >= 16) return;
      const rect = el.getBoundingClientRect();
      if (rect.top < viewport + 180 && rect.bottom > -120) list.push(el);
    });
    return list;
  }

  function staggerItems(selector, duration, step, maxDelay) {
    visibleItems(selector).forEach((el, index) => {
      animate(el, [
        { opacity: 0, transform: 'translateY(6px)' },
        { opacity: 1, transform: 'none' }
      ], {
        duration: duration,
        delay: Math.min(index * step, maxDelay),
        easing: EASE_OUT,
        fill: 'backwards'
      });
    });
  }

  function animateScreen(x, y) {
    animate(mainEl, [
      { opacity: 0, transform: 'translate3d(' + x + 'px, ' + y + 'px, 0)' },
      { opacity: 1, transform: 'translate3d(0, 0, 0)' }
    ], { duration: 190, easing: EASE_OUT });
  }

  function animatePeriod() {
    const total = mainEl.querySelector('.summary-total');
    animate(total, [
      { opacity: .25, transform: 'translateY(6px)' },
      { opacity: 1, transform: 'none' }
    ], { duration: 230, easing: EASE_OUT });
    mainEl.querySelectorAll('.stat-box strong').forEach((el) => {
      animate(el, [{ opacity: .25 }, { opacity: 1 }], { duration: 210, easing: 'ease-out' });
    });
    staggerItems('.breakdown-row, .month-row, .entry-list > .entry-card', 170, 10, 90);
  }

  let lastScreen = currentScreen();
  let lastListSig = listSignature();

  const mainObserver = new MutationObserver(() => {
    const motion = pendingMotion;
    pendingMotion = null;
    const screen = currentScreen();
    const changedScreen = screen !== lastScreen;
    lastScreen = screen;
    const signature = listSignature();
    const listChanged = signature !== lastListSig;
    lastListSig = signature;

    if (motion === 'period') {
      animatePeriod();
      return;
    }
    if (motion === 'expand') {
      const editor = mainEl.querySelector('.worklog-custom');
      animate(editor, [
        { opacity: 0, transform: 'translateY(-6px)' },
        { opacity: 1, transform: 'none' }
      ], { duration: 170, easing: EASE_OUT });
      return;
    }
    if (motion === 'fade') {
      animate(mainEl, [{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'ease-out' });
      return;
    }
    if (motion === 'next' || motion === 'prev') {
      animateScreen(motion === 'next' ? 18 : -18, 0);
      staggerItems(STAGGER_SELECTOR, 170, 16, 120);
      return;
    }
    if (motion === 'screen' || changedScreen) {
      animateScreen(0, 6);
      staggerItems(STAGGER_SELECTOR, 170, 16, 120);
      return;
    }
    if (listChanged) {
      // Same screen, new list content (add, delete, filter): a light fade, no stagger.
      visibleItems('.entry-list > .entry-card, .site-list > .site-card, .month-list > .month-row, .type-list > .type-card').forEach((el) => {
        animate(el, [
          { opacity: .45, transform: 'translateY(4px)' },
          { opacity: 1, transform: 'none' }
        ], { duration: 150, easing: 'ease-out' });
      });
    }
  });
  mainObserver.observe(mainEl, { childList: true });

  /* =========================================================
     Bottom navigation: sliding active pill and icon pop
     ========================================================= */

  function activeNavTab() {
    const active = navEl.querySelector('.nav-item.is-active');
    return active ? active.dataset.tab : null;
  }

  function navTabItem(tab) {
    return navEl.querySelector('.nav-item[data-tab="' + tab + '"]');
  }

  const navIndicator = document.createElement('span');
  navIndicator.className = 'nav-indicator';
  navIndicator.setAttribute('aria-hidden', 'true');
  document.documentElement.classList.add('nav-motion');

  let lastNavTab = activeNavTab();
  let indicatorAt = null;

  // Put the pill behind the active icon. With move, it slides from the old tab.
  function placeIndicator(tab, move) {
    const item = tab ? navTabItem(tab) : null;
    const icon = item ? item.querySelector('.nav-icon') : null;
    if (!icon) {
      navIndicator.classList.add('is-hidden');
      return;
    }
    const navRect = navEl.getBoundingClientRect();
    const iconRect = icon.getBoundingClientRect();
    if (!iconRect.width || !iconRect.height) return;
    const x = Math.round(iconRect.left - navRect.left - navEl.clientLeft);
    const y = Math.round(iconRect.top - navRect.top - navEl.clientTop);
    const from = indicatorAt;
    navIndicator.style.width = Math.round(iconRect.width) + 'px';
    navIndicator.style.height = Math.round(iconRect.height) + 'px';
    navIndicator.style.transform = 'translate3d(' + x + 'px, ' + y + 'px, 0)';
    navIndicator.classList.remove('is-hidden');
    indicatorAt = { x: x, y: y };
    if (move && from && (from.x !== x || from.y !== y)) {
      animate(navIndicator, [
        { transform: 'translate3d(' + from.x + 'px, ' + from.y + 'px, 0)' },
        { transform: 'translate3d(' + x + 'px, ' + y + 'px, 0)' }
      ], { duration: 230, easing: EASE_OUT });
    }
  }

  function popActiveIcon(tab) {
    const item = tab ? navTabItem(tab) : null;
    const icon = item ? item.querySelector('.nav-icon .icon') : null;
    animate(icon, [
      { transform: 'scale(.7)' },
      { transform: 'scale(1.12)', offset: .55 },
      { transform: 'scale(1)' }
    ], { duration: 240, easing: EASE_OUT });
  }

  // app.js rebuilds the nav on each render, so the pill is put back each time.
  function refreshNavIndicator(slide) {
    if (!navIndicator.isConnected) navEl.appendChild(navIndicator);
    const tab = activeNavTab();
    if (!tab) {
      // Settings is open: the pill waits, hidden, at its last tab.
      navIndicator.classList.add('is-hidden');
      return;
    }
    placeIndicator(tab, slide);
    lastNavTab = tab;
  }

  const navObserver = new MutationObserver(() => {
    const tab = activeNavTab();
    if (!tab) {
      refreshNavIndicator(false);
      return;
    }
    const changed = !!lastNavTab && tab !== lastNavTab;
    refreshNavIndicator(changed);
    if (changed) popActiveIcon(tab);
  });
  navObserver.observe(navEl, { childList: true });

  // Width changes (resize, small screen, new label length) just re-place the pill.
  window.addEventListener('resize', () => refreshNavIndicator(false));
  window.addEventListener('orientationchange', () => refreshNavIndicator(false));
  if (typeof ResizeObserver === 'function') {
    new ResizeObserver(() => refreshNavIndicator(false)).observe(navEl);
  }
  refreshNavIndicator(false);

  function animateToastOut(toast) {
    if (reduce()) return;
    const wrap = document.createElement('div');
    wrap.className = 'motion-toast-ghost';
    wrap.setAttribute('aria-hidden', 'true');
    const clone = stripClone(toast.cloneNode(true));
    wrap.appendChild(clone);
    ghostLayer.appendChild(wrap);
    animate(clone, [
      { opacity: 1, transform: 'none' },
      { opacity: 0, transform: 'translateY(8px) scale(.98)' }
    ], { duration: 150, easing: 'ease-in', fill: 'forwards' });
    window.setTimeout(() => wrap.remove(), 180);
  }

  const toastObserver = new MutationObserver((records) => {
    let added = null;
    let removed = null;
    let hadAdd = false;
    records.forEach((record) => {
      record.addedNodes.forEach((node) => {
        if (node.nodeType !== 1) return;
        hadAdd = true;
        const toast = node.classList.contains('toast') ? node : node.querySelector('.toast');
        if (toast) added = toast;
      });
      record.removedNodes.forEach((node) => {
        if (node.nodeType !== 1) return;
        const toast = node.classList.contains('toast') ? node : node.querySelector('.toast');
        if (toast) removed = toast;
      });
    });
    if (added) {
      animate(added, [
        { opacity: 0, transform: 'translateY(12px) scale(.97)' },
        { opacity: 1, transform: 'none' }
      ], { duration: 200, easing: EASE_OUT });
    }
    if (removed && !hadAdd) animateToastOut(removed);
  });
  toastObserver.observe(toastRoot, { childList: true });

  /* =========================================================
     Small live changes: the add form total
     ========================================================= */

  function pulse(element) {
    animate(element, [
      { opacity: .35, transform: 'translateY(2px) scale(.98)' },
      { opacity: 1, transform: 'none' }
    ], { duration: 140, easing: 'ease-out' });
  }

  document.addEventListener('input', (event) => {
    if (event.target && event.target.id === 'add-qty') pulse(document.getElementById('calc-total'));
  });

  document.addEventListener('change', (event) => {
    if (event.target && event.target.id === 'add-type') pulse(document.getElementById('calc-total'));
  });

  /* =========================================================
     Start: first render gets the same light fade and stagger
     ========================================================= */

  lastNavTab = activeNavTab();
  window.requestAnimationFrame(() => {
    if (reduce()) return;
    animate(mainEl, [
      { opacity: 0, transform: 'translateY(6px)' },
      { opacity: 1, transform: 'none' }
    ], { duration: 190, easing: EASE_OUT });
    staggerItems(STAGGER_SELECTOR, 170, 16, 120);
  });
})();
