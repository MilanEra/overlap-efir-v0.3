/* ================================================================
   OVERLAP — js/utils.js
   Pure helpers only: DOM, dates, timezones, formatting, colors.
================================================================ */

/* ---------- DOM ---------- */

export function $(sel, root = document) {
  return root.querySelector(sel);
}

export function $$(sel, root = document) {
  return Array.from(root.querySelectorAll(sel));
}

export function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

export function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function debounce(fn, ms = 150) {
  let timer = null;
  return function debounced(...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), ms);
  };
}

export function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

export function pad2(n) {
  return String(n).padStart(2, '0');
}

/* ---------- Dates ---------- */

/* Local ISO-like date key (YYYY-MM-DD) from local getters only.
   NEVER toISOString() here: it shifts the date in positive UTC
   offsets (UTC+2 and beyond return the previous day). */
export function fmtIsoDate(d) {
  return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
}

export function startOfDay(d) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function addDays(d, n) {
  const r = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  r.setDate(r.getDate() + n);
  return r;
}

export function dayDiff(a, b) {
  const ms = startOfDay(b).getTime() - startOfDay(a).getTime();
  return Math.round(ms / 86400000);
}

export function sameDay(a, b) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function isoWeek(date) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
  const week1 = new Date(d.getFullYear(), 0, 4);
  return 1 + Math.round(
    ((d - week1) / 86400000 - 3 + ((week1.getDay() + 6) % 7)) / 7
  );
}

export function parseDateOrDateTime(str) {
  if (typeof str !== 'string') {
    throw new Error('Date must be a string');
  }
  const s = str.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const [y, m, d] = s.split('-').map(Number);
    return { date: new Date(y, m - 1, d, 0, 0, 0, 0), hasTime: false };
  }
  const dt = new Date(s);
  if (Number.isNaN(dt.getTime())) {
    throw new Error('Invalid date: ' + s);
  }
  return { date: dt, hasTime: true };
}

export function fmtShort(d) {
  return pad2(d.getDate()) + '.' + pad2(d.getMonth() + 1);
}

export function fmtTimeInTZ(date, tz) {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: tz || undefined,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(date);
  } catch {
    return pad2(date.getHours()) + ':' + pad2(date.getMinutes());
  }
}

export function fmtDateInTZ(date, tz) {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: tz || undefined,
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(date);
  } catch {
    return date.toDateString();
  }
}

export function isValidTimeZone(tz) {
  if (!tz) return true;
  try {
    new Intl.DateTimeFormat('en-GB', { timeZone: tz }).format(new Date());
    return true;
  } catch {
    return false;
  }
}

export function fmtDays(n) {
  if (n === 1) return '1 day';
  return n + ' days';
}

/* ---------- Colors ---------- */

export function hexToRgba(hex, alpha = 1) {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map(c => c + c).join('') : h;
  const num = parseInt(full, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function applyVars(node, vars) {
  Object.keys(vars).forEach(k => node.style.setProperty(k, vars[k]));
}

/* Tint vars: only --c and --cd. Alpha is applied in CSS via color-mix
   and the --pill-bg-a / --pill-edge-a / --chip-bg-a tokens, so the
   Design Tuner can change alphas live without re-rendering. */
export function tintVars(color, ink) {
  return {
    '--c': color,
    '--cd': ink || '#F2F5FA',
  };
}
