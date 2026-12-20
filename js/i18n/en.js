/* ================================================================
   OVERLAP — js/i18n/en.js
=============================================================== */

export const strings = {
  'brand.title': 'OVERLAP',
  'brand.badge': 'sports calendar · {year}',
  'app.skipLink': 'Skip to calendar',
  'app.loading': 'Loading…',
  'app.ready': 'Ready.',
  'app.error': 'Failed to load data: {msg}',
  'clock.aria': 'Local time',
  'foot.note': 'Data is demo · season {year}',
  'nav.today': 'Today',
  'nav.prev': 'Previous period',
  'nav.next': 'Next period',
  'view.year': 'Year',
  'view.month': 'Month',
  'view.week': 'Week',
  'view.placeholder': 'View “{view}” is coming in the next brick.',
  'period.week': 'Week {n} · {month} {year}',
  'period.year': 'Year · {year}',
  'hero.days': '· {n} days',
  'hero.weekRange': '· {from}–{to}',
  'hero.event': 'event',
  'hero.events': 'events',
  'hero.weekNote': '{from} – {to} · {n} {events}',
  'hero.yearNote': '· {n} {events}',
  'filters.label': 'Sport:',
  'filters.all': 'All',
  'filters.more': 'More',
  'filters.moreActive': 'More: {label}',
  'filters.moreCount': 'More: {n}',
  'search.placeholder': 'Search events…',
  'search.aria': 'Search events',
  'search.clear': 'Clear search',
  'share.button': 'Link',
  'share.title': 'Copy link to current view',
  'ticker.live': 'LIVE',
  'ticker.empty': '…',
  'ticker.openEvent': 'Open event',
  'ticker.showOnCalendar': 'Show on calendar',
  'toast.linkCopied': 'Link copied',
  'toast.periodExported': 'Period exported',
  'toast.yearExported': 'Year exported',
  'toast.downloaded': 'Downloaded: {name}',
  'week.label': 'W{n}',
  'week.today': 'Today',
  'week.quietDay': 'Quiet day',
  'week.allDay': 'All day',
  'week.more': '+{n} more on this day',
  'week.less': '− show less',
  'week.dow1': 'Mon',
  'week.dow2': 'Tue',
  'week.dow3': 'Wed',
  'week.dow4': 'Thu',
  'week.dow5': 'Fri',
  'week.dow6': 'Sat',
  'week.dow7': 'Sun',
  'month.empty.title': 'Nothing found',
  'month.empty.desc.filtered': 'No events in this month match the current filters.',
  'month.empty.desc.empty': 'No events in this month.',
  'month.empty.desc.outOfSeason': 'Today is {today}. This calendar covers the {year} season only.',
  'month.empty.jump': 'Go to {month} {year}',
  'month.empty.nearest': 'Nearest event: {title} · {date}',
  'peak.title': 'Overlap peak: {n} events in parallel',
  'sb.title.month': 'Month events',
  'sb.title.week': 'Week events',
  'sb.title.year': 'Year events',
  'sb.empty': 'No events in this period.',
  'sb.empty.query': 'No events match “{q}”.',
  'modal.close': 'Close',
  'modal.sport': 'Sport',
  'modal.when': 'When',
  'modal.where': 'Where',
  'modal.duration': 'Duration',
  'modal.week': 'Week № {n}',
  'modal.verified': 'Last verified',
  'modal.source': 'Official source',
  'modal.noSource': '—',
  'modal.gcal': 'Google Calendar',
  'modal.ics': 'Download .ics',
  'modal.goto': 'Show on calendar',
  'modal.history': 'History',
  'modal.localTz': 'local time',
  'modal.allDay': 'All-day',
};

export const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function t(key, vars) {
  const s = strings[key];
  if (s === undefined) return key;
  if (!vars) return s;
  return s.replace(/\{(\w+)\}/g, (_, k) =>
    Object.prototype.hasOwnProperty.call(vars, k) ? String(vars[k]) : `{${k}}`
  );
}
