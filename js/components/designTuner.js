/* ================================================================
   OVERLAP — js/components/designTuner.js
   TEMPORARY panel for tuning CSS variables live. Remove when done.
   The panel always starts collapsed; saved values still apply.
=============================================================== */

import { el, debounce } from '../utils.js';
import { toast } from './toast.js';

const STORAGE_KEY = 'overlap-tuner';

const RANGE_CONTROLS = [
  { section: 'Grid', varName: '--wn', label: 'Week col width', min: 24, max: 80, step: 1, unit: 'px', def: 44 },
  { section: 'Grid', varName: '--head', label: 'Day head height', min: 20, max: 80, step: 1, unit: 'px', def: 36 },
  { section: 'Grid', varName: '--row-min-h', label: 'Row min height', min: 60, max: 240, step: 2, unit: 'px', def: 92 },
  { section: 'Grid', varName: '--row-base', label: 'Row base offset', min: 20, max: 140, step: 2, unit: 'px', def: 44 },
  { section: 'Grid', varName: '--grid-bw', label: 'Grid line width', min: 0, max: 2, step: 0.5, unit: 'px', def: 1 },
  { section: 'Grid', varName: '--layer-pad-x', label: 'Layer pad X', min: 0, max: 16, step: 1, unit: 'px', def: 6 },
  { section: 'Grid', varName: '--wend-alpha', label: 'Weekend tint alpha', min: 0, max: 0.12, step: 0.002, unit: '', def: 0.015 },
  { section: 'Grid', varName: '--day-pad-y', label: 'Day pad Y', min: 2, max: 20, step: 1, unit: 'px', def: 9 },
  { section: 'Grid', varName: '--day-pad-x', label: 'Day pad X', min: 4, max: 24, step: 1, unit: 'px', def: 10 },
  { section: 'Grid', varName: '--dnum-size', label: 'Day number size', min: 10, max: 24, step: 0.5, unit: 'px', def: 14 },
  { section: 'Grid', varName: '--wd-size', label: 'Weekday label size', min: 8, max: 16, step: 0.5, unit: 'px', def: 11 },
  { section: 'Pills', varName: '--pillh', label: 'Pill height', min: 18, max: 44, step: 1, unit: 'px', def: 28 },
  { section: 'Pills', varName: '--gap', label: 'Vertical gap', min: 0, max: 16, step: 0.5, unit: 'px', def: 6 },
  { section: 'Pills', varName: '--pill-gap-x', label: 'Horizontal gap', min: 0, max: 14, step: 0.5, unit: 'px', def: 4 },
  { section: 'Pills', varName: '--pill-r', label: 'Pill radius', min: 0, max: 30, step: 1, unit: 'px', def: 30 },
  { section: 'Pills', varName: '--pill-pad-x', label: 'Pill pad X', min: 4, max: 24, step: 1, unit: 'px', def: 12 },
  { section: 'Pills', varName: '--pill-inner-gap', label: 'Pill inner gap', min: 2, max: 14, step: 0.5, unit: 'px', def: 7 },
  { section: 'Pills', varName: '--pill-border-w', label: 'Pill border width', min: 0, max: 2, step: 0.5, unit: 'px', def: 1 },
  { section: 'Pills', varName: '--pill-bg-a', label: 'Pill bg alpha', min: 0, max: 0.5, step: 0.01, unit: '', def: 0.14 },
  { section: 'Pills', varName: '--pill-edge-a', label: 'Pill edge alpha', min: 0, max: 1, step: 0.01, unit: '', def: 0.45 },
  { section: 'Pills', varName: '--pill-title-size', label: 'Pill title size', min: 7, max: 16, step: 0.5, unit: 'px', def: 10.5 },
  { section: 'Pills', varName: '--pill-idx-size', label: 'Pill index size', min: 6, max: 14, step: 0.5, unit: 'px', def: 10 },
  { section: 'Pills', varName: '--pill-time-size', label: 'Pill time/edge size', min: 6, max: 12, step: 0.5, unit: 'px', def: 9 },
  { section: 'Pills', varName: '--pill-dot-size', label: 'Pill dot size', min: 4, max: 12, step: 0.5, unit: 'px', def: 7 },
  { section: 'Pills', varName: '--dim-alpha', label: 'Continuation fade', min: 0, max: 1, step: 0.05, unit: '', def: 0.5 },
  { section: 'Pills', varName: '--xpeak-size', label: 'Peak badge size', min: 8, max: 16, step: 0.5, unit: 'px', def: 10.5 },
  { section: 'Pills', varName: '--chip-bg-a', label: 'Chip bg alpha', min: 0, max: 0.4, step: 0.01, unit: '', def: 0.13 },
  { section: 'Typography', varName: '--hero-month-size', label: 'Hero month size', min: 28, max: 96, step: 1, unit: 'px', def: 56 },
  { section: 'Typography', varName: '--hero-year-size', label: 'Hero year size', min: 28, max: 96, step: 1, unit: 'px', def: 56 },
  { section: 'Typography', varName: '--period-label-size', label: 'Period label size', min: 14, max: 36, step: 1, unit: 'px', def: 22 },
];

const COLOR_CONTROLS = [
  { section: 'Colors', type: 'color', varName: '--pitch', label: 'Pitch bg', def: '#0c1017' },
  { section: 'Colors', type: 'color', varName: '--panel', label: 'Panel bg', def: '#121824' },
  { section: 'Colors', type: 'color', varName: '--panel2', label: 'Panel2 bg', def: '#0a0e14' },
  { section: 'Colors', type: 'color', varName: '--line', label: 'Line color', def: '#1e2a3e' },
  { section: 'Colors', type: 'color', varName: '--ink', label: 'Ink text', def: '#f2f5fa' },
  { section: 'Colors', type: 'color', varName: '--sec', label: 'Secondary text', def: '#7e8ca0' },
  { section: 'Colors', type: 'color', varName: '--gold', label: 'Gold accent', def: '#ffc72c' },
  { section: 'Colors', type: 'color', varName: '--led', label: 'LED green', def: '#19e68c' },
  { section: 'Colors', type: 'color', varName: '--red', label: 'Red live', def: '#ff3b45' },
];

export function initDesignTuner(onChange) {
  const root = document.documentElement;

  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {}; } catch { saved = {}; }

  /* Always collapsed on load. Reset / Copy JSON stay reachable in the head. */
  const panel = el('aside', 'tuner collapsed');
  panel.id = 'designTuner';

  const head = el('header', 'tuner-head');
  head.appendChild(el('span', 'tuner-title', 'Design tuner'));

  const actionsBox = el('div', 'tuner-actions');
  const resetBtn = el('button', 'tuner-btn', 'Reset'); resetBtn.type = 'button';
  const copyBtn = el('button', 'tuner-btn', 'Copy JSON'); copyBtn.type = 'button';
  const hideBtn = el('button', 'tuner-btn', '+'); hideBtn.type = 'button';
  hideBtn.title = 'Expand panel';
  hideBtn.setAttribute('aria-expanded', 'false');
  hideBtn.setAttribute('aria-controls', 'designTunerBody');
  actionsBox.append(resetBtn, copyBtn, hideBtn);
  head.appendChild(actionsBox);
  panel.appendChild(head);

  const body = el('div', 'tuner-body');
  body.id = 'designTunerBody';
  panel.appendChild(body);

  const controls = [];

  function readComputed(varName) {
    return getComputedStyle(root).getPropertyValue(varName).trim();
  }

  function normalizeHex(v, fallback) {
    let s = (v || '').trim();
    if (/^#[0-9a-f]{6}$/i.test(s)) return s.toLowerCase();
    if (/^#[0-9a-f]{3}$/i.test(s)) {
      const h = s.slice(1);
      return ('#' + h.split('').map(c => c + c).join('')).toLowerCase();
    }
    const m = s.match(/^rgba?\(([^)]+)\)$/i);
    if (m) {
      const parts = m[1].split(',').map(x => parseFloat(x));
      if (parts.length >= 3) {
        const toHex = n => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
        return '#' + toHex(parts[0]) + toHex(parts[1]) + toHex(parts[2]);
      }
    }
    return fallback;
  }

  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(saved)); } catch { /* ignore */ }
  }

  const notify = debounce(() => {
    if (typeof onChange === 'function') onChange();
  }, 60);

  function buildRangeRow(def) {
    const row = el('div', 'tuner-row');
    const label = el('label', 'tuner-label', def.label);
    label.title = def.varName;

    const input = document.createElement('input');
    input.type = 'range';
    input.min = String(def.min);
    input.max = String(def.max);
    input.step = String(def.step);

    const valEl = el('span', 'tuner-val');

    let initialCss = saved[def.varName];
    if (initialCss === undefined || initialCss === null || initialCss === '') {
      initialCss = readComputed(def.varName) || (def.unit ? def.def + def.unit : String(def.def));
    }
    const initialNum = Number.parseFloat(initialCss);
    input.value = String(Number.isFinite(initialNum) ? initialNum : def.def);
    valEl.textContent = input.value + (def.unit || '');

    input.addEventListener('input', () => {
      const num = Number(input.value);
      const cssVal = def.unit ? num + def.unit : String(num);
      valEl.textContent = cssVal;
      root.style.setProperty(def.varName, cssVal);
      saved[def.varName] = cssVal;
      save();
      notify();
    });

    row.append(label, input, valEl);
    controls.push({ def, input, valEl, isColor: false });
    return row;
  }

  function buildColorRow(def) {
    const row = el('div', 'tuner-row');
    const label = el('label', 'tuner-label', def.label);
    label.title = def.varName;

    const input = document.createElement('input');
    input.type = 'color';
    const valEl = el('span', 'tuner-val');

    let initial = saved[def.varName];
    if (!initial) initial = normalizeHex(readComputed(def.varName), def.def);
    else initial = normalizeHex(initial, def.def);
    input.value = initial;
    valEl.textContent = initial;

    input.addEventListener('input', () => {
      const v = input.value;
      valEl.textContent = v;
      root.style.setProperty(def.varName, v);
      saved[def.varName] = v;
      save();
      notify();
    });

    row.append(label, input, valEl);
    controls.push({ def, input, valEl, isColor: true });
    return row;
  }

  /* build sections */
  const allDefs = [...RANGE_CONTROLS, ...COLOR_CONTROLS];
  const sections = [];
  allDefs.forEach(def => {
    let sec = sections.find(s => s.name === def.section);
    if (!sec) { sec = { name: def.section, items: [] }; sections.push(sec); }
    sec.items.push(def);
  });

  sections.forEach(sec => {
    body.appendChild(el('div', 'tuner-section', sec.name));
    sec.items.forEach(def => {
      const isColor = def.type === 'color';
      body.appendChild(isColor ? buildColorRow(def) : buildRangeRow(def));
    });
  });

  /* apply saved values to root (only for known controls) */
  controls.forEach(({ def }) => {
    if (saved[def.varName]) {
      root.style.setProperty(def.varName, saved[def.varName]);
    }
  });

  resetBtn.addEventListener('click', () => {
    allDefs.forEach(def => {
      root.style.removeProperty(def.varName);
      delete saved[def.varName];
    });
    try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }

    controls.forEach(({ def, input, valEl, isColor }) => {
      const css = readComputed(def.varName) || (def.unit ? def.def + def.unit : String(def.def));
      if (isColor) {
        const hex = normalizeHex(css, def.def);
        input.value = hex;
        valEl.textContent = hex;
      } else {
        const num = Number.parseFloat(css);
        input.value = String(Number.isFinite(num) ? num : def.def);
        valEl.textContent = input.value + (def.unit || '');
      }
    });
    notify();
    toast('Tuner reset');
  });

  copyBtn.addEventListener('click', async () => {
    const out = {};
    allDefs.forEach(def => {
      const inline = root.style.getPropertyValue(def.varName).trim();
      const val = inline || readComputed(def.varName) || (def.unit ? def.def + def.unit : String(def.def));
      out[def.varName] = val;
    });
    const text = JSON.stringify(out, null, 2);
    console.log('[tuner] values', out);
    try {
      await navigator.clipboard.writeText(text);
      toast('Tuner JSON copied');
    } catch {
      window.prompt('Copy tuner JSON:', text);
    }
  });

  hideBtn.addEventListener('click', () => {
    panel.classList.toggle('collapsed');
    const collapsed = panel.classList.contains('collapsed');
    hideBtn.textContent = collapsed ? '+' : '—';
    hideBtn.title = collapsed ? 'Expand panel' : 'Collapse panel';
    hideBtn.setAttribute('aria-expanded', String(!collapsed));
  });

  document.body.appendChild(panel);
}