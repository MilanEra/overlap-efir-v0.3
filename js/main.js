/* ================================================================
   OVERLAP — js/main.js
   Brick #7 + Design Tuner + Week view. CSS geometry vars are
   managed by tokens.css / tuner; applyUi only toggles body classes.
================================================================ */

import { DATA_URLS } from './config.js';
import { t, MONTHS_SHORT } from './i18n/en.js';
import { loadAllData, DataError } from './dataService.js';
import { createStore } from './state.js';
import { el, addDays, pad2, isoWeek } from './utils.js';
import { initClock } from './components/clock.js';
import {
  makeIsToday,
  visibleEvents,
  eventsInRange,
  buildWeekDays,
} from './components/layout.js';
import { renderMonthView } from './components/monthView.js';
import { renderWeekView } from './components/weekView.js';
import { initHeader } from './components/header.js';
import { updateHero } from './components/hero.js';
import { initFilters } from './components/filters.js';
import { initSidebar, renderSidebar } from './components/sidebar.js';
import { initModal } from './components/modal.js';
import { initTicker } from './components/ticker.js';
import { toast } from './components/toast.js';
import { initDesignTuner } from './components/designTuner.js';

async function bootstrap() {
  const gridRoot = document.getElementById('gridRoot');
  const brandBadge = document.getElementById('brandBadge');
  const footNote = document.getElementById('footNote');
  const brandTitle = document.getElementById('brandTitle');
  const periodLabel = document.getElementById('periodLabel');

  initClock();
  gridRoot.textContent = t('app.loading');

  let data;
  try {
    data = await loadAllData(DATA_URLS);
  } catch (err) {
    renderError(gridRoot, err);
    console.error('[overlap] data load failed', err);
    return;
  }

  const { config, sports, events, ticker } = data;

  document.title = config.calendarName;
  if (brandTitle) brandTitle.textContent = t('brand.title');
  if (brandBadge) brandBadge.textContent = t('brand.badge', { year: config.year });
  if (footNote) footNote.textContent = t('foot.note', { year: config.year });

  const store = createStore(config, events);

  const ctx = {
    config,
    sports,
    events,
    isToday: makeIsToday(),
  };

  function getPeriodInfo(state) {
    const filtered = visibleEvents(ctx.events, state);
    const y = state.cursor.getFullYear();
    const m = state.cursor.getMonth();

    let from, to;
    if (state.view === 'month') {
      from = new Date(y, m, 1);
      to = new Date(y, m + 1, 0);
    } else if (state.view === 'week') {
      const offset = (state.cursor.getDay() + 6) % 7;
      from = addDays(state.cursor, -offset);
      to = addDays(from, 6);
    } else {
      from = new Date(y, 0, 1);
      to = new Date(y, 11, 31);
    }

    const periodEvents = eventsInRange(from, to, filtered)
      .sort((a, b) => a.vs - b.vs || b.lenDays - a.lenDays);

    return { periodEvents, from, to };
  }

  function applyTheme(state) {
    document.documentElement.dataset.theme = state.theme;
  }

  function applyUi(state) {
    const ui = state.ui;
    /* Geometry CSS vars are owned by tokens.css + Design Tuner.
       Only body classes are applied here. */
    document.body.classList.toggle('no-titles', !ui.showTitles);
    document.body.classList.toggle('no-weekends', !ui.weekendTint);
    document.body.classList.toggle('no-grid', !ui.dayGrid);
    document.body.classList.toggle('no-weeknums', !ui.weekNumbers);
  }

  /* Week period caption lives here until header.js owns it natively.
     For month/year header.js writes the label; we only override week. */
  function updatePeriodLabel(state) {
    if (!periodLabel) return;
    if (state.view !== 'week') return;
    const days = buildWeekDays(state.cursor);
    const a = days[0];
    const b = days[6];
    /* ISO week number = ISO week of the Thursday of this week */
    const thu = new Date(a.getFullYear(), a.getMonth(), a.getDate() + 3);
    periodLabel.textContent =
      fmtWeekRange(a, b) + ' · ' + t('week.label', { n: isoWeek(thu) });
  }

    function renderCurrentView(state) {
    setHot(null); /* DOM rebuilt — drop stale hover highlight */
    if (state.view === 'month') {
      renderMonthView(gridRoot, ctx, state);
    } else if (state.view === 'week') {
      renderWeekView(gridRoot, ctx, state);
    } else {
      gridRoot.textContent = '';
      const box = el('div', 'cal-empty');
      box.appendChild(el('div', 'ce-title', state.view.toUpperCase()));
      box.appendChild(el('div', 'ce-desc', t('view.placeholder', { view: state.view })));
      gridRoot.appendChild(box);
    }

    const periodInfo = getPeriodInfo(state);
    renderSidebar(ctx, state, periodInfo);
    updateHero(state, periodInfo);
    updatePeriodLabel(state);
  }

  const actions = {
    onPeriod(dir) {
      const s = store.get();
      let cursor;
      if (s.view === 'month') {
        cursor = new Date(s.cursor.getFullYear(), s.cursor.getMonth() + dir, 1);
      } else if (s.view === 'week') {
        cursor = addDays(s.cursor, dir * 7);
      } else {
        cursor = new Date(s.cursor.getFullYear() + dir, s.cursor.getMonth(), 1);
      }
      store.patch({ cursor });
    },

    onToday() {
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      store.patch({ cursor: today });
    },

    onView(view) {
      if (store.get().view === view) return;
      store.patch({ view });
    },

    async onShare() {
      const url = location.href;
      try {
        await navigator.clipboard.writeText(url);
        toast(t('toast.linkCopied'));
      } catch {
        window.prompt('Copy link:', url);
      }
    },

    gotoEvent(ev) {
      const s = store.get();
      const cursor = new Date(ev.sDate.getFullYear(), ev.sDate.getMonth(), ev.sDate.getDate());
      const view = s.view === 'year' ? 'month' : s.view;
      store.patch({ cursor, view });
    },

    gotoDate(dateStr) {
      if (!dateStr) return;
      const parts = String(dateStr).split('-').map(Number);
      if (parts.length !== 3 || parts.some(isNaN)) return;
      const d = new Date(parts[0], parts[1] - 1, parts[2]);
      const s = store.get();
      const view = s.view === 'year' ? 'month' : s.view;
      store.patch({ cursor: d, view });
    },
  };

  /* components */
  initHeader(store, actions);
  initFilters(ctx, store);
  initSidebar(ctx, store, getPeriodInfo);
  const modal = initModal(ctx, store, actions);
  initTicker(ticker, {
    openEvent: (id) => modal.open(id),
    gotoDate: actions.gotoDate,
  });

  /* TEMPORARY HIDDEN (2026-12-21): tuner values are baked into
     tokens.css (see BAKED FROM DESIGN TUNER block).
     To restore the panel: uncomment the three lines below. */
  // initDesignTuner(() => {
  //   renderCurrentView(store.get());
  // });

  document.addEventListener('click', (e) => {
    const target = e.target.closest('[data-event-id]');
    if (!target) return;
    modal.open(target.dataset.eventId);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const target = e.target && e.target.closest && e.target.closest('[data-event-id]');
    if (!target) return;
    e.preventDefault();
    modal.open(target.dataset.eventId);
  });

  /* Hover: highlight the WHOLE event — every segment across all
     week rows / day columns — not just the piece under cursor. */
  let hotId = null;
  function setHot(id) {
    if (id === hotId) return;
    hotId = id;
    gridRoot.querySelectorAll('[data-event-id]').forEach((n) => {
      n.classList.toggle('is-hot', n.dataset.eventId === hotId);
    });
  }
  document.addEventListener('mouseover', (e) => {
    const target = e.target && e.target.closest
      ? e.target.closest('[data-event-id]')
      : null;
    setHot(target ? target.dataset.eventId : null);
  });
  gridRoot.addEventListener('mouseleave', () => setHot(null));
   
  store.subscribe((state) => {
    applyTheme(state);
    applyUi(state);
    renderCurrentView(state);
  });

  const s0 = store.get();
  applyTheme(s0);
  applyUi(s0);
  renderCurrentView(s0);

  window.__overlap = {
    store,
    data,
    patch: (p) => store.patch(p),
    openEvent: (id) => modal.open(id),
    toast,
  };

  console.log('[overlap] ready', {
    events: events.length,
    sports: Object.keys(sports).length,
    ticker: ticker.length,
  });
}

/* ---------- week range caption ---------- */

function fmtWeekRange(a, b) {
  const sameM = a.getMonth() === b.getMonth();
  const sameY = a.getFullYear() === b.getFullYear();
  if (sameM) {
    return pad2(a.getDate()) + '–' + pad2(b.getDate()) + ' ' +
      MONTHS_SHORT[b.getMonth()] + ' ' + b.getFullYear();
  }
  if (sameY) {
    return pad2(a.getDate()) + ' ' + MONTHS_SHORT[a.getMonth()] +
      ' – ' + pad2(b.getDate()) + ' ' + MONTHS_SHORT[b.getMonth()] + ' ' +
      b.getFullYear();
  }
  return pad2(a.getDate()) + ' ' + MONTHS_SHORT[a.getMonth()] + ' ' + a.getFullYear() +
    ' – ' + pad2(b.getDate()) + ' ' + MONTHS_SHORT[b.getMonth()] + ' ' + b.getFullYear();
}

function renderError(root, err) {
  root.textContent = '';
  const box = el('div', 'data-error');
  box.style.cssText = 'border:1px solid var(--line);border-left:3px solid var(--red);background:var(--panel);padding:22px 26px;max-width:720px;';

  const title = el('h2', '', t('app.error', { msg: err.message || 'Unknown error' }));
  title.style.cssText = 'font-family:var(--font-display);font-size:18px;text-transform:uppercase;color:var(--red);';
  box.appendChild(title);

  if (err instanceof DataError && err.details && err.details.length) {
    const ul = el('ul');
    ul.style.cssText = 'margin:12px 0 0 18px;color:#C6D0DE;font-size:12.5px;line-height:1.7;';
    err.details.forEach(d => ul.appendChild(el('li', '', d)));
    box.appendChild(ul);
  }

  root.appendChild(box);
}

bootstrap();
