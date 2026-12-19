/* ================================================================
   OVERLAP — js/components/header.js
   Period navigation, view switcher, period label, search, share.
================================================================ */

import { $, debounce, isoWeek } from '../utils.js';
import { MONTHS, MONTHS_SHORT, t } from '../i18n/en.js';

export function initHeader(store, actions) {
  $('#prevBtn').addEventListener('click', () => actions.onPeriod(-1));
  $('#nextBtn').addEventListener('click', () => actions.onPeriod(1));
  $('#todayBtn').addEventListener('click', actions.onToday);

  const shareBtn = $('#shareBtn');
  if (shareBtn) shareBtn.addEventListener('click', () => actions.onShare());

  document.querySelectorAll('.view-btn').forEach(btn => {
    btn.addEventListener('click', () => actions.onView(btn.dataset.view));
  });

  /* search */
  const input = document.getElementById('searchInput');
  const clear = document.getElementById('searchClear');

  if (input) {
    const debouncedPatch = debounce(() => {
      store.patch({ q: input.value.trim() });
    }, 160);

    input.addEventListener('input', () => {
      if (clear) clear.hidden = !input.value.trim();
      debouncedPatch();
    });

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (input.value) {
          input.value = '';
          if (clear) clear.hidden = true;
          store.patch({ q: '' });
        } else {
          input.blur();
        }
      }
    });

    /* '/' globally focuses search */
    document.addEventListener('keydown', (e) => {
      if (e.key !== '/') return;
      const active = document.activeElement;
      const tag = active && active.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      e.preventDefault();
      input.focus();
      input.select();
    });
  }

  if (clear && input) {
    clear.addEventListener('click', () => {
      input.value = '';
      clear.hidden = true;
      store.patch({ q: '' });
      input.focus();
    });
  }

  store.subscribe((s) => {
    renderPeriodLabel(s);
    renderViewButtons(s);

    /* sync input value from state — but don't clobber while typing */
    if (input && document.activeElement !== input && input.value !== s.q) {
      input.value = s.q || '';
    }
    if (clear) clear.hidden = !s.q;
  });

  const s0 = store.get();
  renderPeriodLabel(s0);
  renderViewButtons(s0);
  if (input) input.value = s0.q || '';
  if (clear) clear.hidden = !s0.q;
}

function renderPeriodLabel(s) {
  const node = document.getElementById('periodLabel');
  if (!node) return;

  const m = s.cursor.getMonth();
  const y = s.cursor.getFullYear();

  if (s.view === 'month') {
    node.textContent = MONTHS[m] + ' · ' + y;
  } else if (s.view === 'week') {
    node.textContent = t('period.week', {
      n: isoWeek(s.cursor),
      month: MONTHS_SHORT[m],
      year: y,
    });
  } else {
    node.textContent = t('period.year', { year: y });
  }
}

function renderViewButtons(s) {
  document.querySelectorAll('.view-btn').forEach(btn => {
    const active = btn.dataset.view === s.view;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
}