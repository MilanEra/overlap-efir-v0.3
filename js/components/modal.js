/* ================================================================
   OVERLAP — js/components/modal.js
   Event detail modal + History link + .ics toast.
================================================================ */

import {
  el, applyVars, tintVars, pad2, isoWeek,
  sameDay, fmtDays, fmtTimeInTZ,
} from '../utils.js';
import { MONTHS_SHORT, t } from '../i18n/en.js';
import { gcalUrl, exportIcs } from '../ics.js';
import { toast } from './toast.js';

let lastFocused = null;

export function initModal(ctx, store, actions) {
  const backdrop = document.getElementById('eventModalBackdrop');
  const modal = document.getElementById('eventModal');
  const closeBtn = document.getElementById('closeModalBtn');
  if (!backdrop || !modal) return { open() {}, close() {} };

  closeBtn.addEventListener('click', close);
  backdrop.addEventListener('mousedown', (e) => {
    if (e.target === backdrop) close();
  });

  document.addEventListener('keydown', (e) => {
    if (backdrop.hidden) return;

    if (e.key === 'Escape') {
      e.preventDefault();
      close();
      return;
    }

    if (e.key === 'Tab') {
      trapFocus(e, modal);
    }
  });

  function close() {
    backdrop.hidden = true;
    if (lastFocused && typeof lastFocused.focus === 'function') {
      lastFocused.focus();
    }
    lastFocused = null;
  }

  function open(eventId) {
    const ev = ctx.events.find(item => item.id === eventId);
    if (!ev) return;

    lastFocused = document.activeElement;
    const state = store.get();
    const sp = ctx.sports[ev.sport] || {
      label: ev.sport, icon: '•', color: '#888', ink: '#fff',
    };

    /* hero */
    const hero = document.getElementById('modalHero');
    hero.textContent = '';
    applyVars(hero, tintVars(sp.color, sp.ink));

    hero.appendChild(el('span', 'mh-icon', sp.icon));

    const main = el('span', 'mh-main');
    main.appendChild(el('span', 'mh-sport', sp.label));
    main.appendChild(el('span', 'mh-dates', fmtEventWhen(ev, state.tzMode)));
    hero.appendChild(main);

    /* badges */
    const badges = document.getElementById('modalBadges');
    badges.textContent = '';

    /* title */
    document.getElementById('modalTitle').textContent = ev.title;

    /* meta grid */
    const grid = document.getElementById('modalMetaGrid');
    grid.textContent = '';

    const whenText = fmtEventWhen(ev, state.tzMode);
    const durationText = fmtDays(ev.lenDays) + ' · ' + t('modal.week', { n: isoWeek(ev.sDate) });
    const verifiedText = fmtVerified(ev.lastVerified);

    const cells = [
      [t('modal.sport'), sp.icon + ' ' + sp.label, false],
      [t('modal.when'), whenText, true],
      [t('modal.where'), ev.loc + (ev.flag ? ' ' + ev.flag : ''), false],
      [t('modal.duration'), durationText, true],
      [t('modal.verified'), verifiedText, true],
    ];

    cells.forEach(([k, v, mono]) => {
      const cell = el('div', 'mm');
      cell.appendChild(el('span', 'mm-k', k));
      cell.appendChild(el('span', 'mm-v' + (mono ? ' mono' : ''), v));
      grid.appendChild(cell);
    });

    /* source cell */
    const sourceCell = el('div', 'mm');
    sourceCell.appendChild(el('span', 'mm-k', t('modal.source')));
    const sourceVal = el('span', 'mm-v mono');
    if (ev.officialUrl) {
      const link = document.createElement('a');
      link.href = ev.officialUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = shortUrl(ev.officialUrl);
      sourceVal.appendChild(link);
    } else {
      sourceVal.textContent = t('modal.noSource');
    }
    sourceCell.appendChild(sourceVal);
    grid.appendChild(sourceCell);

    /* description */
    document.getElementById('modalDesc').textContent = ev.desc || '';

    /* actions */
    const actionsBox = document.getElementById('modalActions');
    actionsBox.textContent = '';

    const gcal = el('a', 'sbtn primary', t('modal.gcal'));
    gcal.href = gcalUrl(ev, ctx.config);
    gcal.target = '_blank';
    gcal.rel = 'noopener noreferrer';
    actionsBox.appendChild(gcal);

    const icsBtn = el('button', 'sbtn ghost', t('modal.ics'));
    icsBtn.type = 'button';
    icsBtn.addEventListener('click', () => {
      exportIcs([ev], ctx.config, ev.id);
      toast(t('toast.downloaded', { name: ev.title }));
    });
    actionsBox.appendChild(icsBtn);

    const gotoBtn = el('button', 'sbtn ghost', t('modal.goto'));
    gotoBtn.type = 'button';
    gotoBtn.addEventListener('click', () => {
      close();
      if (actions.gotoEvent) actions.gotoEvent(ev);
    });
    actionsBox.appendChild(gotoBtn);

    const historyLink = el('a', 'sbtn ghost', t('modal.history'));
    historyLink.href = 'history.html?id=' + encodeURIComponent(ev.id);
    actionsBox.appendChild(historyLink);

    backdrop.hidden = false;
    closeBtn.focus();
  }

  return { open, close };
}

/* ---------- helpers ---------- */

function fmtEventWhen(ev, tzMode) {
  if (!ev.hasTime) {
    return fmtDateRange(fmtAllDayStart(ev.sDate), fmtAllDayEnd(ev.eDate));
  }

  const useEventTz = tzMode === 'event' && ev.tz;
  const tz = useEventTz ? ev.tz : null;

  const sDateStr = fmtDateInTzOrLocal(ev.sDate, tz);
  const eDateStr = fmtDateInTzOrLocal(ev.eDate, tz);

  const sTimeStr = fmtTimeByMode(ev.sDate, ev, tzMode);
  const eTimeStr = fmtTimeByMode(ev.eDate, ev, tzMode);

  const tzLabel = tz ? ' (' + tz + ')' : ' (' + t('modal.localTz') + ')';

  if (sDateStr === eDateStr) {
    return sDateStr + ' · ' + sTimeStr + '–' + eTimeStr + tzLabel;
  }
  return sDateStr + ' · ' + sTimeStr + ' – ' + eDateStr + ' · ' + eTimeStr + tzLabel;
}

function fmtAllDayStart(d) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}
function fmtAllDayEnd(d) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function fmtDateInTzOrLocal(date, tz) {
  if (tz) {
    try {
      return new Intl.DateTimeFormat('en-GB', {
        timeZone: tz,
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }).format(date);
    } catch {
      /* fallback */
    }
  }
  return pad2(date.getDate()) + ' ' + MONTHS_SHORT[date.getMonth()] + ' ' + date.getFullYear();
}

function fmtTimeByMode(date, ev, tzMode) {
  if (tzMode === 'event' && ev.tz) {
    return fmtTimeInTZ(date, ev.tz);
  }
  return pad2(date.getHours()) + ':' + pad2(date.getMinutes());
}

function fmtDateRange(s, e) {
  if (sameDay(s, e)) {
    return pad2(s.getDate()) + ' ' + MONTHS_SHORT[s.getMonth()] + ' ' + s.getFullYear();
  }
  const sameY = s.getFullYear() === e.getFullYear();
  const sameM = s.getMonth() === e.getMonth();

  if (sameY && sameM) {
    return pad2(s.getDate()) + '–' + pad2(e.getDate()) + ' ' +
      MONTHS_SHORT[s.getMonth()] + ' ' + s.getFullYear();
  }
  if (sameY) {
    return pad2(s.getDate()) + ' ' + MONTHS_SHORT[s.getMonth()] +
      ' – ' + pad2(e.getDate()) + ' ' + MONTHS_SHORT[e.getMonth()] + ' ' + s.getFullYear();
  }
  return pad2(s.getDate()) + ' ' + MONTHS_SHORT[s.getMonth()] + ' ' + s.getFullYear() +
    ' – ' + pad2(e.getDate()) + ' ' + MONTHS_SHORT[e.getMonth()] + ' ' + e.getFullYear();
}

function fmtVerified(str) {
  if (!str || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return str || '—';
  const [y, m, d] = str.split('-').map(Number);
  return pad2(d) + ' ' + MONTHS_SHORT[m - 1] + ' ' + y;
}

function shortUrl(url) {
  return String(url)
    .replace(/^https?:\/\/(www\.)?/, '')
    .replace(/\/$/, '');
}

function trapFocus(e, container) {
  const focusables = Array.from(container.querySelectorAll(
    'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])'
  )).filter(node => node.offsetParent !== null);

  if (!focusables.length) return;

  const first = focusables[0];
  const last = focusables[focusables.length - 1];

  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    first.focus();
  }
}