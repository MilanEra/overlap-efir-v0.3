/* ================================================================
   OVERLAP — js/state.js
   Single source of truth for runtime state.
   Syncs with location.hash and localStorage (theme + UI).
   Sport filter is multi-select: sportFilters: string[].
   ================================================================ */

import { STORAGE_KEYS } from './config.js';
import { pad2 } from './utils.js';

function safeStorageGet(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function safeStorageSet(key, val) {
  try { localStorage.setItem(key, val); } catch { /* ignore */ }
}

function parseSports(str) {
  if (!str) return [];
  return String(str).split(',').map(s => s.trim()).filter(Boolean);
}

function parseHash() {
  const raw = location.hash.replace(/^#/, '');
  const params = new URLSearchParams(raw);
  return {
    view: params.get('view'),
    date: params.get('date'),
    sports: params.get('sports') || params.get('sport'),
    q: params.get('q'),
    tz: params.get('tz'),
  };
}

function formatDateKey(d) {
  return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
}

function parseDateKey(str) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) return null;
  const [y, m, d] = str.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function buildHash(state) {
  const p = new URLSearchParams();
  p.set('view', state.view);
  p.set('date', formatDateKey(state.cursor));
  if (state.sportFilters && state.sportFilters.length) {
    p.set('sports', state.sportFilters.join(','));
  }
  if (state.q) p.set('q', state.q);
  if (state.tzMode && state.tzMode !== 'event') p.set('tz', state.tzMode);
  return '#' + p.toString();
}

/* ---------- start cursor ----------
   Priority:
   1. explicit date in the URL hash (deep links always win)
   2. config.startMode
        'today' — literally today, even outside the dataset year
        'auto'  — today when inside the dataset year, otherwise
                  the first event of the season
   3. legacy config.defaultDate, then 1 Jan of the dataset year
   All dates are built from local getters — never toISOString().
----------------------------------- */
function resolveStartCursor(config, events, hash) {
  if (hash.date) {
    const fromHash = parseDateKey(hash.date);
    if (fromHash) return fromHash;
  }

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const mode = config.startMode === 'auto' ? 'auto' : 'today';

  if (mode === 'today') return today;

  if (today.getFullYear() === config.year) return today;

  if (Array.isArray(events) && events.length) {
    const first = events[0];
    if (first && first.sDate instanceof Date && !Number.isNaN(first.sDate.getTime())) {
      return new Date(first.sDate.getFullYear(), first.sDate.getMonth(), first.sDate.getDate());
    }
  }

  if (config.defaultDate) {
    const legacy = parseDateKey(config.defaultDate);
    if (legacy) return legacy;
  }

  return new Date(config.year, 0, 1);
}

export function createStore(config, events = []) {
  const listeners = new Set();
  const hash = parseHash();
  const cursor = resolveStartCursor(config, events, hash);

  const savedTheme = safeStorageGet(STORAGE_KEYS.theme);
  const theme = ['dark', 'light', 'auto'].includes(savedTheme)
    ? savedTheme
    : (config.theme && config.theme.id) || 'dark';

const UI_DEFAULTS = {
  pillHeight: 28,
  dayGap: 6,
  dimStrength: 50,
  showTitles: true,
  showMarkers: true,
  weekendTint: true,
  dayGrid: true,
  weekNumbers: true,
  barCollapsed: false,
};

function loadSavedUi() {
  const raw = safeStorageGet(STORAGE_KEYS.ui);
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed;
    }
  } catch { /* ignore broken JSON */ }
  return {};
}

const ui = { ...UI_DEFAULTS, ...loadSavedUi() };

let state = {
  view: ['year', 'month', 'week'].includes(hash.view) ? hash.view : 'month',
  cursor,
  sportFilters: parseSports(hash.sports),
  q: hash.q || '',
  tzMode: ['event', 'local', 'custom'].includes(hash.tz) ? hash.tz : 'event',
  customTz: null,
  theme,
  ui,
};

  let syncingHash = false;

  function notify() {
    listeners.forEach(fn => {
      try { fn(state); } catch (e) { console.error('[overlap] listener error', e); }
    });
  }

  function syncHash() {
    syncingHash = true;
    const next = buildHash(state);
    if (location.hash !== next) {
      history.replaceState(null, '', next);
    }
    syncingHash = false;
  }

  function patch(partial) {
    const prev = state;
    state = { ...state, ...partial };
    if (partial.ui) state.ui = { ...prev.ui, ...partial.ui };
    if (partial.theme && partial.theme !== prev.theme) {
      safeStorageSet(STORAGE_KEYS.theme, partial.theme);
    }
    if (partial.ui) {
      safeStorageSet(STORAGE_KEYS.ui, JSON.stringify(state.ui));
    }
    syncHash();
    notify();
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function get() {
    return state;
  }

  window.addEventListener('hashchange', () => {
    if (syncingHash) return;
    const h = parseHash();
    const p = {};
    if (h.view && ['year', 'month', 'week'].includes(h.view)) p.view = h.view;
    if (h.date && parseDateKey(h.date)) p.cursor = parseDateKey(h.date);
    p.sportFilters = parseSports(h.sports);
    p.q = h.q || '';
    if (h.tz && ['event', 'local', 'custom'].includes(h.tz)) p.tzMode = h.tz;
    patch(p);
  });

  return { get, patch, subscribe };
}