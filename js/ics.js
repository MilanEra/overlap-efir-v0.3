/* ================================================================
   OVERLAP — js/ics.js
   iCal (.ics) generation and Google Calendar link.
   No dependencies. Pure string builders + Blob download.
================================================================ */

import { pad2, addDays } from './utils.js';

function escapeIcs(str) {
  return String(str || '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function fmtIcsDate(d) {
  return d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate());
}

function fmtIcsUtc(d) {
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function eventToVevent(ev, config) {
  const lines = [];
  lines.push('BEGIN:VEVENT');
  lines.push('UID:' + ev.id + '@' + (config.icsUidDomain || 'overlap.demo'));
  lines.push('DTSTAMP:' + fmtIcsUtc(new Date()));

  if (ev.hasTime) {
    lines.push('DTSTART:' + fmtIcsUtc(ev.sDate));
    lines.push('DTEND:' + fmtIcsUtc(ev.eDate));
  } else {
    lines.push('DTSTART;VALUE=DATE:' + fmtIcsDate(ev.sDate));
    /* iCal all-day DTEND is exclusive */
    lines.push('DTEND;VALUE=DATE:' + fmtIcsDate(addDays(ev.eDate, 1)));
  }

  lines.push('SUMMARY:' + escapeIcs(ev.title));
  if (ev.loc) lines.push('LOCATION:' + escapeIcs(ev.loc + (ev.flag ? ' ' + ev.flag : '')));
  if (ev.desc) lines.push('DESCRIPTION:' + escapeIcs(ev.desc));
  if (ev.officialUrl) lines.push('URL:' + ev.officialUrl);

  lines.push('END:VEVENT');
  return lines.join('\r\n');
}

export function buildIcs(events, config) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//OVERLAP//Sports Calendar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:' + escapeIcs(config.calendarName || 'OVERLAP'),
  ];

  events.forEach(ev => {
    lines.push(eventToVevent(ev, config));
  });

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function exportIcs(events, config, fileBaseName) {
  const ics = buildIcs(events, config);
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = (fileBaseName || config.exportFileName || 'overlap') + '.ics';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* Google Calendar link — used later in event modal */
export function gcalUrl(ev, config) {
  const dates = ev.hasTime
    ? fmtIcsUtc(ev.sDate) + '/' + fmtIcsUtc(ev.eDate)
    : fmtIcsDate(ev.sDate) + '/' + fmtIcsDate(addDays(ev.eDate, 1));

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: ev.title,
    dates,
    details: (ev.desc || '') + ' — ' + (config.gcalDetailsSuffix || 'OVERLAP'),
    location: (ev.loc || '') + (ev.flag ? ' ' + ev.flag : ''),
  });

  return 'https://calendar.google.com/calendar/render?' + params.toString();
}