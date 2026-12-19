/* ================================================================
   OVERLAP — js/components/monthView.js
   Renders the Month view. Reads geometry from CSS variables so
   Design Tuner sliders reflow rows on change.
=============================================================== */

import { el, isoWeek, pad2 } from '../utils.js';
import { MONTHS, MONTHS_SHORT, WEEKDAYS, t } from '../i18n/en.js';
import {
  buildMonthWeeks,
  layoutSegments,
  visibleEvents,
  eventsInRange,
  matchesSearch,
  monthPeak,
} from './layout.js';
import { buildPill } from './pill.js';

export function renderMonthView(root, ctx, state) {
  const year = state.cursor.getFullYear();
  const month = state.cursor.getMonth();
  const monthStart = new Date(year, month, 1);
  const monthEnd = new Date(year, month + 1, 0);

  const filtered = visibleEvents(ctx.events, state);
  const monthEvents = eventsInRange(monthStart, monthEnd, filtered)
    .sort((a, b) => a.vs - b.vs || b.lenDays - a.lenDays);

  /* read geometry from CSS (tuner-aware) */
  const cs = getComputedStyle(document.documentElement);
  const num = (name, fb) => {
    const v = parseFloat(cs.getPropertyValue(name));
    return Number.isFinite(v) ? v : fb;
  };
  const pillH = num('--pillh', 28);
  const gap = num('--gap', 6);
  const rowMin = num('--row-min-h', 92);
  const rowBase = num('--row-base', 44);

  const wrap = el('section', 'calendar-section');

  const wd = el('div', 'weekdays');
  wd.appendChild(el('span', 'weeknum-spacer'));
  WEEKDAYS.forEach((name, i) => {
    wd.appendChild(el('span', 'wd' + (i >= 5 ? ' wend' : ''), name));
  });
  wrap.appendChild(wd);

  const grid = el('div', 'month-grid');
  const weeks = buildMonthWeeks(year, month);
  const clip = { from: monthStart, to: monthEnd };
  const peak = monthPeak(monthEvents, year, month, 2);

  weeks.forEach(week => {
    const weekStart = week[0].date;
    const row = el('div', 'week-row');
    row.appendChild(el('div', 'weeknum', String(isoWeek(weekStart))));

    week.forEach(cell => {
      const cls = 'day'
        + (cell.weekend ? ' wend' : '')
        + (cell.inMonth ? '' : ' outside')
        + (ctx.isToday(cell.date) ? ' today' : '');
      const day = el('div', cls);
      day.appendChild(el('span', 'dnum', String(cell.date.getDate())));
      if (peak && sameDayKey(cell.date, peak.date)) {
        const badge = el('span', 'x-peak', '×' + peak.n);
        badge.title = t('peak.title', { n: peak.n });
        day.appendChild(badge);
      }
      row.appendChild(day);
    });

    const res = layoutSegments(monthEvents, weekStart, { clipTo: clip });
    const minH = Math.max(rowMin, rowBase + res.maxTracks * (pillH + gap + 2));
    row.style.minHeight = minH + 'px';

    const layer = el('div', 'ev-layer');
    res.segments.forEach(seg => {
      const pill = buildPill(seg, {
        sport: ctx.sports[seg.ev.sport],
        state,
      });
      if (state.q && !matchesSearch(seg.ev, state.q)) {
        pill.classList.add('is-dimmed-soft');
      }
      layer.appendChild(pill);
    });
    row.appendChild(layer);

    grid.appendChild(row);
  });

  wrap.appendChild(grid);

  if (!monthEvents.length) {
    wrap.appendChild(emptyState(state, ctx));
  }

  root.textContent = '';
  root.appendChild(wrap);

  return { periodEvents: monthEvents, from: monthStart, to: monthEnd };
}

/* ---------- empty state ----------
   When the month is empty and no filters are active, explain why and
   offer a real jump. The link uses the hash contract, so state.js
   picks it up through hashchange — no extra handler is needed.
--------------------------------- */
function emptyState(state, ctx) {
  const box = el('div', 'cal-empty');
  box.appendChild(el('div', 'ce-title', t('month.empty.title')));

  const hasFilters = (state.sportFilters && state.sportFilters.length) || state.q;
  if (hasFilters) {
    box.appendChild(el('div', 'ce-desc', t('month.empty.desc.filtered')));
    return box;
  }

  const now = new Date();
  const todayText = now.getDate() + ' ' + MONTHS_SHORT[now.getMonth()] + ' ' + now.getFullYear();
  const inSeason = state.cursor.getFullYear() === ctx.config.year;

  box.appendChild(el('div', 'ce-desc',
    inSeason
      ? t('month.empty.desc.empty')
      : t('month.empty.desc.outOfSeason', { today: todayText, year: ctx.config.year })
  ));

  const nearest = nearestEvent(ctx.events, state.cursor);
  if (!nearest) return box;

  const target = new Date(nearest.sDate.getFullYear(), nearest.sDate.getMonth(), 1);
  const href = '#view=month&date='
    + target.getFullYear() + '-' + pad2(target.getMonth() + 1) + '-' + pad2(target.getDate());

  const jumpLine = el('p', 'ce-desc');
  const link = el('a', 'sbtn ghost', t('month.empty.jump', {
    month: MONTHS[target.getMonth()],
    year: target.getFullYear(),
  }));
  link.href = href;
  jumpLine.appendChild(link);
  box.appendChild(jumpLine);

  box.appendChild(el('div', 'ce-desc', t('month.empty.nearest', {
    title: nearest.title,
    date: nearest.sDate.getDate() + ' ' + MONTHS_SHORT[nearest.sDate.getMonth()]
      + ' ' + nearest.sDate.getFullYear(),
  })));

  return box;
}

/* ---------- local helpers ---------- */
function nearestEvent(events, cursor) {
  if (!events || !events.length) return null;
  const target = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate()).getTime();
  let best = null;
  let bestDist = Infinity;
  events.forEach(ev => {
    const s = ev.sDate.getTime();
    const e = ev.eDate.getTime();
    const dist = target < s ? s - target : (target > e ? target - e : 0);
    if (dist < bestDist) { bestDist = dist; best = ev; }
  });
  return best;
}

function sameDayKey(a, b) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}