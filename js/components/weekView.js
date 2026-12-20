/* ================================================================
   OVERLAP — js/components/weekView.js
   Week grid: seven day columns (Mon–Sun), stacked event cards,
   per-day counters, quiet-day placeholder, peak-day highlight,
   in-place overflow expansion.
   Pure projection of ctx + state. No store import, no DOM-by-id.
================================================================ */

import {
  el, pad2, fmtIsoDate, fmtTimeInTZ, tintVars, applyVars,
} from '../utils.js';
import { t } from '../i18n/en.js';
import { buildWeekDays, visibleEvents } from './layout.js';

/* Cards shown before "+N more" kicks in */
const MAX_CARDS = 6;

/* Date keys expanded in-place during this session */
const expanded = new Set();

export function renderWeekView(root, ctx, state) {
  root.textContent = '';

  const days = buildWeekDays(state.cursor);
  const filtered = visibleEvents(ctx.events, state);

  const perDay = days.map((day) => {
    const from = day.getTime();
    const to = new Date(
      day.getFullYear(), day.getMonth(), day.getDate(), 23, 59, 59, 999
    ).getTime();
    const list = filtered
      .filter(ev => ev.vs <= to && ev.ve >= from)
      .sort(sortDayCards);
    return { day, list };
  });

  /* peak day = first day with the max visible event count */
  let peakKey = null;
  let peakCount = 0;
  perDay.forEach(({ day, list }) => {
    if (list.length > peakCount) {
      peakCount = list.length;
      peakKey = fmtIsoDate(day);
    }
  });

  const todayKey = fmtIsoDate(new Date());

  const wrap = el('div', 'wk-wrap');
  const grid = el('div', 'wk-grid');

  perDay.forEach(({ day, list }) => {
    const key = fmtIsoDate(day);
    const dow = (day.getDay() + 6) % 7; /* 0 = Monday */

    const col = el('section', 'wk-day');
    col.setAttribute('aria-label', key);
    if (dow >= 5) col.classList.add('is-weekend');
    if (key === todayKey) col.classList.add('is-today');
    if (peakCount > 0 && key === peakKey) col.classList.add('is-peak');

    /* ---- head ---- */
    const head = el('header', 'wk-head');
    head.appendChild(el('span', 'wk-dow', t('week.dow' + (dow + 1))));
    head.appendChild(el('span', 'wk-num', String(day.getDate())));
    if (key === todayKey) head.appendChild(el('span', 'wk-today', t('week.today')));
    head.appendChild(el('span', 'wk-count', String(list.length)));
    col.appendChild(head);

    /* ---- stack ---- */
    const stack = el('div', 'wk-stack');

    if (!list.length) {
      stack.appendChild(el('div', 'wk-quiet', t('week.quietDay')));
    } else {
      list.forEach(ev => stack.appendChild(makeCard(ev, day, state, ctx)));

      if (list.length > MAX_CARDS) {
        const more = el('button', 'wk-more');
        more.type = 'button';
        more.appendChild(el('span', 'wk-more-plus',
          t('week.more', { n: list.length - MAX_CARDS })));
        more.appendChild(el('span', 'wk-more-minus', t('week.less')));
        more.addEventListener('click', () => {
          if (expanded.has(key)) expanded.delete(key);
          else expanded.add(key);
          col.classList.toggle('is-collapsed', !expanded.has(key));
        });
        stack.appendChild(more);
        if (!expanded.has(key)) col.classList.add('is-collapsed');
      }
    }

    col.appendChild(stack);
    grid.appendChild(col);
  });

  wrap.appendChild(grid);
  root.appendChild(wrap);
}

/* ---------- card ---------- */

function makeCard(ev, day, state, ctx) {
  const sp = ctx.sports[ev.sport] || {
    label: ev.sport, icon: '•', color: '#888', ink: '#fff',
  };

  const card = el('button', 'wk-card');
  card.type = 'button';
  card.dataset.eventId = ev.id;
  applyVars(card, tintVars(sp.color, sp.ink));

  const dayStart = new Date(day.getFullYear(), day.getMonth(), day.getDate());
  const dayEnd = new Date(
    day.getFullYear(), day.getMonth(), day.getDate(), 23, 59, 59, 999
  );
  if (ev.sDate < dayStart) card.classList.add('cont-from');
  if (ev.eDate > dayEnd) card.classList.add('cont-to');

  card.appendChild(el('span', 'wk-title', ev.title));

  const meta = el('span', 'wk-meta');
  meta.appendChild(el('span', 'wk-time mono',
    ev.hasTime ? fmtTimeByMode(ev, state) : t('week.allDay')));
  meta.appendChild(el('span', 'wk-sport', sp.label));
  card.appendChild(meta);

  return card;
}

/* ---------- helpers ---------- */

function fmtTimeByMode(ev, state) {
  if (state.tzMode === 'event' && ev.tz) {
    return fmtTimeInTZ(ev.sDate, ev.tz);
  }
  return pad2(ev.sDate.getHours()) + ':' + pad2(ev.sDate.getMinutes());
}

/* all-day first, then chronological, longer first, then alpha */
function sortDayCards(a, b) {
  if (a.hasTime !== b.hasTime) return a.hasTime ? 1 : -1;
  return a.vs - b.vs || b.lenDays - a.lenDays ||
    String(a.title).localeCompare(String(b.title));
}
