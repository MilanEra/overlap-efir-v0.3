/* ================================================================
   OVERLAP — js/dataService.js
   Fetches all JSON files in parallel, validates and normalizes.
   Throws DataError with a human-readable list of reasons.
================================================================ */

import {
  parseDateOrDateTime,
  isValidTimeZone,
  startOfDay,
} from './utils.js';

export class DataError extends Error {
  constructor(message, details = []) {
    super(message);
    this.name = 'DataError';
    this.details = details;
  }
}

async function fetchJson(url) {
  let res;
  try {
    res = await fetch(url);
  } catch (err) {
    throw new DataError('Network error while loading ' + url, [err.message]);
  }
  if (!res.ok) {
    throw new DataError('HTTP ' + res.status + ' while loading ' + url, [
      'Check that the file exists: ' + url,
    ]);
  }
  try {
    return await res.json();
  } catch (err) {
    throw new DataError('Invalid JSON in ' + url, [err.message]);
  }
}

export async function loadAllData(urls) {
  const [config, sportsDoc, eventsDoc, tickerDoc] = await Promise.all([
    fetchJson(urls.config),
    fetchJson(urls.sports),
    fetchJson(urls.events),
    fetchJson(urls.ticker),
  ]);

  const errors = [];

  /* ---- config ---- */
  if (!config || typeof config !== 'object') {
    errors.push('config.json: root must be an object');
  } else {
    if (typeof config.year !== 'number') errors.push('config.year must be a number');
    if (!config.theme || typeof config.theme.id !== 'string') {
      errors.push('config.theme.id must be a string');
    }
  }

  /* ---- sports ---- */
  const sports = sportsDoc && sportsDoc.sports;
  if (!sports || typeof sports !== 'object') {
    errors.push('sports.json: missing "sports" object');
  } else {
    Object.entries(sports).forEach(([key, sp]) => {
      if (!sp.label) errors.push(`sports.${key}: missing label`);
      if (!sp.icon) errors.push(`sports.${key}: missing icon`);
      if (!sp.color) errors.push(`sports.${key}: missing color`);
    });
  }

  /* ---- events ---- */
  const rawEvents = eventsDoc && eventsDoc.events;
  if (!Array.isArray(rawEvents)) {
    errors.push('events.json: missing "events" array');
  }

  /* ---- ticker ---- */
  const ticker = tickerDoc && tickerDoc.ticker;
  if (!Array.isArray(ticker)) {
    errors.push('ticker.json: missing "ticker" array');
  }

  if (errors.length) {
    throw new DataError('Data validation failed', errors);
  }

  /* ---- normalize events ---- */
  const seenIds = new Set();
  const events = [];

  rawEvents.forEach((ev, i) => {
    const prefix = `events[${i}]`;
    if (!ev || typeof ev !== 'object') {
      errors.push(`${prefix}: must be an object`);
      return;
    }
    if (!ev.id || typeof ev.id !== 'string') {
      errors.push(`${prefix}: missing id`);
      return;
    }
    if (seenIds.has(ev.id)) {
      errors.push(`${prefix}: duplicate id "${ev.id}"`);
      return;
    }
    seenIds.add(ev.id);

    if (!ev.title) errors.push(`${ev.id}: missing title`);
    if (!ev.sport) errors.push(`${ev.id}: missing sport`);
    else if (!sports[ev.sport]) errors.push(`${ev.id}: unknown sport "${ev.sport}"`);

    let sParsed, eParsed;
    try {
      sParsed = parseDateOrDateTime(ev.start);
    } catch (e) {
      errors.push(`${ev.id}: invalid start (${e.message})`);
    }
    try {
      eParsed = parseDateOrDateTime(ev.end);
    } catch (e) {
      errors.push(`${ev.id}: invalid end (${e.message})`);
    }
    if (!sParsed || !eParsed) return;

    if (eParsed.date < sParsed.date) {
      errors.push(`${ev.id}: end is before start`);
      return;
    }

    if (ev.tz && !isValidTimeZone(ev.tz)) {
      errors.push(`${ev.id}: invalid timezone "${ev.tz}"`);
    }

    const sDate = sParsed.date;
    const eDate = eParsed.date;
    const hasTime = sParsed.hasTime || eParsed.hasTime;

    /* vs / ve — numeric timestamps for range overlap */
    const vs = sDate.getTime();
    const ve = eParsed.hasTime
      ? eDate.getTime()
      : new Date(eDate.getFullYear(), eDate.getMonth(), eDate.getDate(), 23, 59, 59, 999).getTime();

    const lenDays = Math.max(1, Math.round((startOfDay(eDate) - startOfDay(sDate)) / 86400000) + 1);

    events.push({
      ...ev,
      sDate,
      eDate,
      hasTime,
      vs,
      ve,
      lenDays,
      tz: ev.tz || null,
    });
  });

  if (errors.length) {
    throw new DataError('Data validation failed', errors);
  }

  /* sort by start, then longer events first */
  events.sort((a, b) => a.vs - b.vs || b.lenDays - a.lenDays);

  return {
    config,
    sports,
    events,
    ticker,
  };
}