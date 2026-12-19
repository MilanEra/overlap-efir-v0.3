
# OVERLAP — Architecture

One page. Reference, not essay. Read this before adding code.

## What This Is

A sports calendar for the 2027 season. Static site, no build step.
Data is the product. UI is a projection of data.

Three views: Year / Month / Week. Sport filter chips, search, event
modal, `.ics` export, LIVE ticker, clock.

---

## Layers

```
index.html              semantic skeleton
css/
  tokens.css            theme seam + all geometry (CSS variables)
  base.css              reset, a11y, atmosphere
  layout.css            header, ticker, search, share, hero, chips
  calendar.css          month grid, pills, body classes
  panels.css            workspace grid, sidebar, modal, toast
  tuner.css             TEMPORARY — design tuner styles

js/
  main.js               bootstrap: load → store → components → subscribe
  config.js             DATA_URLS, STORAGE_KEYS (no domain data)
  utils.js              pure helpers (no DOM, no state)
  state.js              store + pub/sub + hash + localStorage
  dataService.js        fetch + validate + normalize
  ics.js                buildIcs / exportIcs / gcalUrl
  i18n/en.js            UI strings + t() + MONTHS + WEEKDAYS
  components/
    clock.js            HH:MM clock in header
    header.js           nav, search, share, view switcher
    hero.js             scoreboard hero (month/year + N days)
    filters.js          SPORT chips + More dropdown (multi-select)
    layout.js           PURE: weeks, tracks, filtering, peak
    pill.js             tint pill
    monthView.js        month grid view
    sidebar.js          period event list + export
    modal.js            event detail card
    ticker.js           LIVE ticker
    toast.js            toast notification
    designTuner.js      TEMPORARY — do not remove until design is finalised

data/
  config.json           dataset metadata: year, ids, theme, file URLs
  sports.json           dictionary of sports (key → label/icon/color)
  events.json           array of events
  ticker.json           array of ticker items
```

---

## Boundaries

- `components/*` import from `utils`, `state`, `i18n`, `config`,
  `dataService`. **Never from each other directly.** Communication
  via `state`, or via `actions`/`ctx` objects passed in `main.js`.
- `utils.js` — pure functions. No DOM queries by ID. No state.
- `state.js` — the only owner of runtime state. Exposes `get()`,
  `patch()`, `subscribe()`, `createStore(config, events)`.
  Syncs with `location.hash` and `localStorage`.
- `dataService.js` — fetch + validate + normalize. Returns
  `{ config, sports, events, ticker }` or throws `DataError` with
  a `details` array. No DOM.
- `css/*` — read only variables from `tokens.css`. No hardcoded
  colours. Temporary exception: `tuner.css` (also via variables).

---

## Data Model

Raw event in `data/events.json` (before normalization):

```
id              string, unique
title           string
sport           string, key in sports.‬json
start           string, ISO date "2027-01-18"
                or ISO datetime "2027-02-19T19:00:00-08:00"
end             string, same format
loc             string, location
flag            string, emoji flag (optional)
desc            string, description
tz              string, IANA timezone (optional)
officialUrl     string, source URL (optional)
lastVerified    string, "YYYY-MM-DD" (optional)
```

Computed by `dataService.js` during normalization:

```
sDate           Date, local start date/time
eDate           Date, local end date/time
hasTime         boolean, true if start or end contains time
vs              number, start timestamp (for range-overlap)
ve              number, end timestamp; all-day = 23:59:59.999
lenDays         number, days (minimum 1)
idx             number, 1-based index after date sort
```

**No `st` field (tentative/confirmed).** Removed from model and UI.
Replaced by trust signals: `lastVerified` + `officialUrl`.

`data/sports.json` — dictionary. Four featured sports: football,
tennis, basketball, ice hockey. The remaining 14 are in the "More"
dropdown.

---

## Themes

Three modes: `dark`, `light`, `auto`.

- `:root` and `html[data-theme="dark"]` — dark (default).
- `html[data-theme="light"]` — light.
- `html[data-theme="auto"]` — resolved via `prefers-color-scheme`
  media query.

Theme is read from `localStorage[STORAGE_KEYS.theme]`. Default comes
from `config.theme.id` (currently `"dark"`).

No UI theme switcher yet. Console only:

```javascript
__overlap.patch({ theme: 'light' })
```

Engine reads `var(--*)`,︉ never raw colours.︋ Switch = change
`data-theme` on `<html>` + persist to localStorage.︍

---

## i18n

All UI strings live in `js/i18n/en.js`.‭ English first.

`t('key', vars)` interpolates `{name}` → `vars.name`.︇

Never hardcode a visible string in JS or HTML.⁭

Adding a language = new file + switcher.⁫ RU is planned as the
second language.

---

## Hash Contract

```
#view=month&date=2027-06-15&sports=tennis,football&q=open&tz=local
```

- `view` — `year` | `month` | `week`
- `date` — `YYYY-MM-DD` (**local**, not UTC)
- `sports` — comma-separated sport keys (multi-select)
- `q` — search string
- `tz` — `event` | `local` | `custom` (read, not yet exposed in UI)

On `patch()` — `history.replaceState`.︆ On external `hashchange` →
`patch()`.⁤

---

## localStorage Keys

| Key | Purpose |
|---|---|
| `overlap-theme` | Theme: dark / light / auto |
| `overlap-ui` | JSON of `state.ui` object |
| `overlap-tuner` | TEMPORARY — design tuner values |
| `overlap-last-date` | Discussed, **deferred**, not implemented |

`state.ui` shape:

```
{ pillHeight, dayGap, dimStrength, showTitles, showMarkers,
  weekendTint, dayGrid, weekNumbers, barCollapsed }
```

Note: `pillHeight`,⁬ `dayGap`,⁬ `dimStrength` are currently not in use
(geometry lives in CSS variables managed by Tuner).︇ `showMarkers`
is unused (status markers removed together with `st`).︊

---

## Critical Rule: Dates

**Never use `toISOString()` for calendar dates.⁡**

Only local getters via `fmtIsoDate(d)` from `utils.js`:
`getFullYear()` / `getMonth()` / `getDate()`.︅

`toISOString()` is allowed only for UTC transmission: server APIs,
`.ics` UTC timestamps, Google Calendar URLs.︊

Known bug this prevents:
`new Date(2027, 5, 15).toISOString().slice(0, 10)` returns
`2027-06-14` in positive UTC offsets (UTC+2 and beyond).‎
We hit this once.⁭ Do not repeat.‌

---

## Click / Keyboard Delegation

- Single delegated `click` listener in `main.js` on
  `[data-event-id]` opens the modal.​
- Same for `keydown` (`Enter` / `Space`) on `[data-event-id]`.‭
- Inside search: `/` focuses the input,︍ `Esc` clears it.
- Global hotkeys (`Y`,‬ `M`,‬ `W`,‬ `←`,‬ `→`,‬ `T`,‬ `V`,‬ `?`) —
  **not implemented yet**.﻿

---

## Debug Handle

`window.__overlap` is set after bootstrap:

```javascript
__overlap.store.get()       // current state
__overlap.patch({ ... })    // patch state
__overlap.openEvent('id')   // open modal by event id
__overlap.toast('msg')      // show toast
```

---

## No-Build Rule

- Zero dependencies. No npm in the runtime.⁢
- ES modules via `<script type="module">`.⁪ Relative imports only.︍
- Served by any static server:
  `python -m http.server 8000` → `http://localhost:8000`.︌
- Port **8000**, not 3000.
- Opening `index.html` via `file://` does not work — fetch is
  blocked by the browser.︃

---

## Triggers for Change

**A → B (add Vite / Vitest):**
first unit test on core logic,︄ or a second person joins,︋
or build-time minification is needed.⁠

**B → C (feature-based architecture):**
two or more entry points (`index.html`,︃ `widget.html`,︃ `admin.html`),︃
or independent deploys,⁠ or a team of 2+.︃

Until a trigger fires — stay in A.﻿

---

## Temporary Artifacts

**Design Tuner** (`js/components/designTuner.js`,︃ `css/tuner.css`):
a panel with ~35 range sliders + 9 color pickers.⁪ Values are written
as inline styles on `<html>` and persisted to
`localStorage['overlap-tuner']`.︌

`monthView.js` reads geometry from `getComputedStyle` on every render
so the Tuner can change `--pillh`,︋ `--gap`,︋ `--row-min-h`,︋ `--row-base`
and the grid rebuilds.‬

**Do not remove** until the user expressly says to bake the values.‬
Bake procedure: copy Tuner values into `tokens.css` `:root`,​ delete
`tuner.css`,⁯ `designTuner.js`,⁯ the import in `main.js`,‍ and the
`<link>` in `index.html`.⁤

---

## Current Phase

Design polish. Feature development is paused.‍ Work with what exists.︈
Do not propose new features until the design iteration is closed.⁤
```


7. **Триггеры** — без изменений, уже были точными

Файл готов к копированию поверх `ARCHITECTURE.md`.
