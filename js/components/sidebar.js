/* ================================================================
   OVERLAP — js/components/sidebar.js
   Right-hand sidebar: events of period + .ics export (+ toast).
================================================================ */

import { el, esc, fmtTimeInTZ, pad2, sameDay } from '../utils.js';
import { MONTHS_SHORT, t } from '../i18n/en.js';
import { visibleEvents, eventsInRange, matchesSearch } from './layout.js';
import { exportIcs } from '../ics.js';
import { toast } from './toast.js';

const TITLE_KEY = {
  month: 'sb.title.month',
  week: 'sb.title.week',
  year: 'sb.title.year',
};

export function initSidebar(ctx, store, getPeriodInfo) {
  const exportPeriodBtn = document.getElementById('exportPeriod');
  const exportYearBtn = document.getElementById('exportYear');

  if (exportPeriodBtn) {
    exportPeriodBtn.addEventListener('click', () => {
      const state = store.get();
      const { periodEvents } = getPeriodInfo(state);
      exportIcs(periodEvents, ctx.config, ctx.config.exportFileName + '-period');
      toast(t('toast.periodExported'));
    });
  }

  if (exportYearBtn) {
    exportYearBtn.addEventListener('click', () => {
      const state = store.get();
      const year = state.cursor.getFullYear();
      const filtered = visibleEvents(ctx.events, state);
      const yearEvents = eventsInRange(new Date(year, 0, 1), new Date(year, 11, 31), filtered)
        .sort((a, b) => a.vs - b.vs || b.lenDays - a.lenDays);
      exportIcs(yearEvents, ctx.config, ctx.config.exportFileName + '-' + year);
      toast(t('toast.yearExported'));
    });
  }
}

export function renderSidebar(ctx, state, periodInfo) {
  const list = document.getElementById('sbList');
  const title = document.getElementById('sbTitle');
  if (!list || !title) return;

  title.textContent = t(TITLE_KEY[state.view] || 'sb.title.month');
  list.textContent = '';

  const shown = periodInfo.periodEvents
    .filter(ev => matchesSearch(ev, state.q))
    .sort((a, b) => a.vs - b.vs || a.ve - b.ve);

  if (!shown.length) {
    list.appendChild(el('div', 'sb-empty',
      state.q
        ? t('sb.empty.query', { q: state.q })
        : t('sb.empty')
    ));
    return;
  }

  shown.forEach(ev => {
    const sp = ctx.sports[ev.sport];
    const item = el('article', 'sb-item');
    item.dataset.eventId = ev.id;
    item.tabIndex = 0;
    item.setAttribute('role', 'button');
    item.setAttribute('aria-label', ev.title + ' — ' + ev.loc);

    const bar = el('i', 'sb-bar');
    bar.style.background = sp.color;
    item.appendChild(bar);

    const main = el('span', 'sb-main');
    main.appendChild(el('span', 'sb-t', esc(ev.title)));

    const sportSpan = el('span', 'sb-m');
    const sportName = el('b');
    sportName.style.color = sp.ink || '#F2F5FA';
    sportName.textContent = sp.label;
    sportSpan.appendChild(sportName);
    sportSpan.appendChild(document.createTextNode(
      ' · ' + ev.loc + (ev.flag ? ' ' + ev.flag : '')
    ));
    main.appendChild(sportSpan);

    let dateText = fmtRangeEn(ev.sDate, ev.eDate);
    if (ev.hasTime) {
      const timeStr = (state.tzMode === 'event' && ev.tz)
        ? fmtTimeInTZ(ev.sDate, ev.tz)
        : pad2(ev.sDate.getHours()) + ':' + pad2(ev.sDate.getMinutes());
      const tzShort = ev.tz ? ' ' + ev.tz.split('/').pop().replace(/_/g, ' ') : '';
      dateText += ' · ' + timeStr + tzShort;
    }
    main.appendChild(el('span', 'sb-d', esc(dateText)));

    item.appendChild(main);
    list.appendChild(item);
  });
}

function fmtDateFull(d) {
  return d.getDate() + ' ' + MONTHS_SHORT[d.getMonth()] + ' ' + d.getFullYear();
}

function fmtRangeEn(s, e) {
  if (sameDay(s, e)) return fmtDateFull(s);

  const sameY = s.getFullYear() === e.getFullYear();
  const sameM = s.getMonth() === e.getMonth();

  if (sameY && sameM) {
    return s.getDate() + '–' + e.getDate() + ' ' + MONTHS_SHORT[s.getMonth()] + ' ' + s.getFullYear();
  }
  if (sameY) {
    return s.getDate() + ' ' + MONTHS_SHORT[s.getMonth()] +
      ' – ' + e.getDate() + ' ' + MONTHS_SHORT[e.getMonth()] + ' ' + s.getFullYear();
  }
  return fmtDateFull(s) + ' – ' + fmtDateFull(e);
}