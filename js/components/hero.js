/* ================================================================
   OVERLAP — js/components/hero.js
   Hero scoreboard: big period label + note.
     month → MONTH YEAR · N days
     week  → Wnn YEAR · range · N events
     year  → YEAR yyyy · N events
   Event counts come from periodInfo (filtered + search-aware).
================================================================ */

import { MONTHS, MONTHS_SHORT, t } from '../i18n/en.js';
import { isoWeek, addDays } from '../utils.js';

export function updateHero(state, periodInfo) {
  const m = document.getElementById('heroMonth');
  const y = document.getElementById('heroYear');
  const note = document.getElementById('heroNote');
  if (!m || !y) return;

  const count = periodInfo && Array.isArray(periodInfo.periodEvents)
    ? periodInfo.periodEvents.length
    : null;

  const mo = state.cursor.getMonth();
  const year = state.cursor.getFullYear();

  if (state.view === 'month') {
    m.textContent = MONTHS[mo];
    y.textContent = String(year);
    const days = new Date(year, mo + 1, 0).getDate();
    note.textContent = t('hero.days', { n: days });

  } else if (state.view === 'week') {
    m.textContent = 'W' + isoWeek(state.cursor);
    y.textContent = String(year);
    const weekStart = addDays(state.cursor, -((state.cursor.getDay() + 6) % 7));
    const weekEnd = addDays(weekStart, 6);
    const from = weekStart.getDate() + ' ' + MONTHS_SHORT[weekStart.getMonth()];
    const to = weekEnd.getDate() + ' ' + MONTHS_SHORT[weekEnd.getMonth()];
    if (count === null) {
      note.textContent = t('hero.weekRange', { from, to });
    } else {
      note.textContent = t('hero.weekNote', {
        from, to, n: count, events: eventsWord(count),
      });
    }

  } else {
    m.textContent = 'YEAR';
    y.textContent = String(year);
    if (count === null) {
      const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
      note.textContent = t('hero.days', { n: leap ? 366 : 365 });
    } else {
      note.textContent = t('hero.yearNote', {
        n: count, events: eventsWord(count),
      });
    }
  }
}

/* Plural word via i18n — never hardcoded in JS */
function eventsWord(n) {
  return n === 1 ? t('hero.event') : t('hero.events');
}
