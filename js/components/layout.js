/* ================================================================
   OVERLAP — js/components/layout.js
   Pure layout engine: filtering, month weeks, overlap tracks,
   peak calculation. No DOM here.
================================================================ */

import { addDays, startOfDay, sameDay, dayDiff } from '../utils.js';

/* ---------- filtering ---------- */

export function visibleEvents(events, state) {
  const list = state.sportFilters || [];
  if (!list.length) return events;
  const set = new Set(list);
  return events.filter(ev => set.has(ev.sport));
}

export function matchesSearch(ev, q) {
  if (!q) return true;
  const s = q.toLowerCase();
  return (
    (ev.title && ev.title.toLowerCase().includes(s)) ||
    (ev.loc && ev.loc.toLowerCase().includes(s)) ||
    (ev.desc && ev.desc.toLowerCase().includes(s))
  );
}

export function eventsInRange(from, to, events) {
  const f = startOfDay(from).getTime();
  const t = startOfDay(to).getTime();
  return events.filter(ev => {
    const s = startOfDay(ev.sDate).getTime();
    const e = startOfDay(ev.eDate).getTime();
    return s <= t && e >= f;
  });
}

/* ---------- month weeks (Monday-first) ---------- */

export function buildMonthWeeks(year, month) {
  const first = new Date(year, month, 1);
  const last = new Date(year, month + 1, 0);
  const gridStart = addDays(first, -((first.getDay() + 6) % 7));

  const weeks = [];
  let cur = gridStart;
  while (cur <= last) {
    const week = [];
    for (let i = 0; i < 7; i++) {
      const d = addDays(cur, i);
      week.push({
        date: d,
        inMonth: d.getMonth() === month,
        weekend: i >= 5,
      });
    }
    weeks.push(week);
    cur = addDays(cur, 7);
  }
  return weeks;
}

/* ---------- overlap track layout ---------- */

export function layoutSegments(weekEvents, weekStart, opts = {}) {
  const maxCol = opts.maxCol || 7;
  const weekEnd = addDays(weekStart, maxCol - 1);
  const period = opts.clipTo || null;

  const wStart = startOfDay(weekStart);
  const wEnd = startOfDay(weekEnd);

  const tracks = [];
  const segments = [];

  weekEvents.forEach(ev => {
    let vs = startOfDay(ev.sDate);
    let ve = startOfDay(ev.eDate);

    if (vs < wStart) vs = wStart;
    if (ve > wEnd) ve = wEnd;
    if (ve < vs) return;

    if (period) {
      const pFrom = startOfDay(period.from);
      const pTo = startOfDay(period.to);
      if (vs < pFrom) vs = pFrom;
      if (ve > pTo) ve = pTo;
      if (ve < vs) return;
    }

    const cs = dayDiff(wStart, vs) + 1;
    const ce = dayDiff(wStart, ve) + 1;
    if (cs < 1 || ce > maxCol || ce < cs) return;

    let trackIdx = tracks.findIndex(track =>
      !track.some(iv => !(ce < iv.cs || cs > iv.ce))
    );
    if (trackIdx === -1) {
      trackIdx = tracks.length;
      tracks.push([]);
    }
    tracks[trackIdx].push({ cs, ce });

    const evS = startOfDay(ev.sDate);
    const evE = startOfDay(ev.eDate);

    const actualStart = period
      ? evS >= startOfDay(period.from) && vs.getTime() === evS.getTime()
      : vs.getTime() === evS.getTime();

    const actualEnd = period
      ? evE <= startOfDay(period.to) && ve.getTime() === evE.getTime()
      : ve.getTime() === evE.getTime();

    segments.push({
      ev,
      cs,
      ce,
      track: trackIdx + 1,
      actualStart,
      actualEnd,
    });
  });

  return { segments, maxTracks: tracks.length };
}

/* ---------- peak calculation ---------- */

function countByDay(events, from, to) {
  const map = new Map();
  const f = startOfDay(from);
  const t = startOfDay(to);

  for (let d = new Date(f); d <= t; d = addDays(d, 1)) {
    const dTime = d.getTime();
    let n = 0;
    events.forEach(ev => {
      const s = startOfDay(ev.sDate).getTime();
      const e = startOfDay(ev.eDate).getTime();
      if (s <= dTime && e >= dTime) n++;
    });
    if (n > 0) map.set(dTime, n);
  }
  return map;
}

export function monthPeak(events, year, month, minPeak = 2) {
  const from = new Date(year, month, 1);
  const to = new Date(year, month + 1, 0);
  const map = countByDay(events, from, to);

  let best = null;
  map.forEach((n, timeKey) => {
    if (n >= minPeak && (!best || n > best.n)) {
      best = { date: new Date(timeKey), n };
    }
  });
  return best;
}

/* ---------- today helper (real date) ---------- */

export function makeIsToday() {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return d => sameDay(d, today);
}

/* ---------- week grid ----------
   Monday-first array of 7 local-midnight Dates for the week
   containing cursor. Local getters only — never toISOString().
----------------------------------- */
export function buildWeekDays(cursor) {
  const offset = (cursor.getDay() + 6) % 7;
  const monday = new Date(
    cursor.getFullYear(), cursor.getMonth(), cursor.getDate() - offset
  );
  const days = [];
  for (let i = 0; i < 7; i++) {
    days.push(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i));
  }
  return days;
}
