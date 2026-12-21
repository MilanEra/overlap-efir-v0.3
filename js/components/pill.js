/* ================================================================
   OVERLAP — js/components/pill.js
   Tint-pill (SOFT pattern on EFIR graphite):
   title + optional time + continuation edges.
   Dot removed 2026-12-21 by user decision — no p-dot anywhere.
================================================================ */

import { el, esc, applyVars, tintVars, fmtShort, fmtTimeInTZ, pad2 } from '../utils.js';

export function buildPill(seg, opts) {
  const { sport, state } = opts;
  const ev = seg.ev;

  const pill = el('div', 'pill');
  if (!seg.actualStart) pill.classList.add('cl');
  if (!seg.actualEnd) pill.classList.add('cr');
  pill.dataset.eventId = ev.id;
  pill.tabIndex = 0;
  pill.setAttribute('role', 'button');
  pill.setAttribute('aria-label', ev.title + ' — ' + ev.loc);
  applyVars(pill, tintVars(sport.color, sport.ink));

  /* left continuation date */
  if (!seg.actualStart) {
    pill.appendChild(el('span', 'p-head', '‹ ' + fmtShort(ev.sDate)));
  }

  pill.appendChild(el('span', 'p-t', esc(ev.title)));

  /* time if event has time */
  if (ev.hasTime) {
    let timeText = '';
    if (state && state.tzMode === 'event' && ev.tz) {
      timeText = fmtTimeInTZ(ev.sDate, ev.tz);
    } else {
      timeText = pad2(ev.sDate.getHours()) + ':' + pad2(ev.sDate.getMinutes());
    }
    pill.appendChild(el('span', 'p-time', timeText));
  }

  /* right continuation date */
  if (!seg.actualEnd) {
    pill.appendChild(el('span', 'p-tail', fmtShort(ev.eDate) + ' ›'));
  }

  /* grid placement */
  pill.style.gridColumn = seg.cs + ' / ' + (seg.ce + 1);
  pill.style.gridRow = String(seg.track);

  return pill;
}
