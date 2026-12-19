
# OVERLAP — Sports Calendar 2027

Static sports calendar for the 2027 season. All major sports events on a single grid. See overlaps, plan accordingly.

**Not a portfolio piece.** A product with platform potential. The calendar is data; the UI is a projection of data.

---

## Stack

- Pure HTML + CSS + ES modules
- Zero build step. Zero runtime dependencies. No npm in the runtime.
- Any static server will do. No Node, no bundler, no framework.

---

## Run Locally

```bash
python -m http.server 8000
```

Open `http://localhost:8000`.︃

> **Port 8000, not 3000.**
> Opening `index.html` directly via `file://` will NOT work — the browser blocks local JSON fetches.﻿

---

## What Works Now

| Feature | Status |
|---|---|
| Month view (grid, pills, tracks, peak badges) | ✅ Done |
| Week view | 🚧 Placeholder |
| Year view | 🚧 Placeholder |
| Sidebar (period events + export) | ✅ Done |
| Event modal (metadata, .ics, Google Calendar) | ✅ Done |
| Filters (18 sports, 4 featured + More) | ✅ Done |
| Search (debounced) | ✅ Done |
| LIVE ticker | ✅ Done |
| Toast notifications | ✅ Done |
| Theme engine (dark / light / auto) | ✅ Tokens ready, no UI toggle yet |
| i18n layer (`t(key, vars)`) | ✅ English first |
| .ics export (period / year / single event) | ✅ Done |
| Design Tuner (temporary) | ✅ Active |
| history.html | ❌ Not created |
| Keyboard shortcuts (Y/M/W, ←/→, T, V, ?) | ❌ Not done |
| Theme / TZ switcher in UI | ❌ Console only |
| JSON-LD, OG, sitemap, RSS | ❌ Not done |
| Mobile-first CSS pass | ❌ Desktop-first currently |

---

## Data

- **18 sports** (4 featured: Football, Tennis, Basketball, Ice Hockey; 14 in "More")
- **19 events** for 2027 (real-world fixtures)
- **8 ticker items**

Files: `data/config.json`,⁯ `data/sports.json`,⁯ `data/events.json`,⁯ `data/ticker.json`.⁯

No `st` (tentative/confirmed) field. Replaced by trust signals: `lastVerified` + `officialUrl`.⁢

---

## Architecture

```text
├── index.html
├── README.md
├── ARCHITECTURE.md          ← layers, boundaries, seams (authoritative)
├── css/
│   ├── tokens.css           theme + all geometry (CSS variables)
│   ├── base.css             reset, a11y, atmosphere
│   ├── layout.css           header, ticker, search, share, hero, chips
│   ├── calendar.css         month grid, pills, body-classes
│   ├── panels.css           workspace grid, sidebar, modal, toast
│   └── tuner.css            TEMPORARY design tuner styles
├── data/
│   ├── config.json          2027, startMode, theme, file URLs
│   ├── sports.json          18 sports; 4 featured + 14 in More
│   ├── events.json          19 events for 2027
│   └── ticker.json          8 ticker strings
└── js/
    ├── main.js              bootstrap: load → store → components → subscribe
    ├── config.js            DATA_URLS, STORAGE_KEYS
    ├── utils.js             pure helpers (no DOM, no state)
    ├── state.js             store + pub/sub + hash + localStorage
    ├── dataService.js       fetch + validate + normalize
    ├── ics.js               buildIcs / exportIcs / gcalUrl
    ├── i18n/en.js           UI strings + t() + MONTHS + WEEKDAYS
    └── components/
        ├── clock.js
        ├── header.js
        ├── hero.js
        ├── filters.js
        ├── layout.js        PURE: weeks, tracks, filtering, peak
        ├── pill.js
        ├── monthView.js
        ├── sidebar.js
        ├── modal.js
        ├── ticker.js
        ├── toast.js
        └── designTuner.js   TEMPORARY — do not remove until design is finalised
```

### Boundaries

- `components/*` import from `utils`,︈ `state`,︈ `i18n`,︈ `config`,︈ `dataService`.︈ **Never from each other.‬** Communication via `state` or `actions`/`ctx` passed in `main.js`.︃
- `utils.js` — pure functions. No DOM queries by ID.‪ No state.
- `state.js` — sole owner of runtime state.⁬ `get()`,⁬ `patch()`,⁬ `subscribe()`.⁬
- `dataService.js` — fetch + validate. Returns typed data or throws `DataError`.‬ No DOM.
- `css/*` — read only variables from `tokens.css`.︃ No hardcoded colours.︂

### Hash Contract

```text
#view=month&date=2027-06-15&sports=tennis,football&q=open&tz=local
```

### Critical Rule: Dates

**Never use `toISOString()` for calendar dates.⁡** Only local `getFullYear / getMonth / getDate` via `fmtIsoDate(d)` from `utils.js`.⁪ `toISOString()` — only for UTC transmission (server, `.ics` UTC, Google Calendar).

---

## Themes

Three modes: `dark` (default), `light`,︅ `auto` (via `prefers-color-scheme`).︅

Toggle via console:

```javascript
__overlap.patch({ theme: 'light' })
```

UI switcher not yet built.‎

---

## Debug API

```javascript
__overlap.store.get()       // current state
__overlap.patch({ ... })    // patch state
__overlap.openEvent('id')   // open modal
__overlap.toast('msg')      // show toast
```

---

## Current Phase: DESIGN

Feature development is paused.‍ The focus is on polishing the existing UI until the visual and interaction model is locked.⁠

**Design Tuner** (temporary panel, bottom-left) is active. Do not remove until the user says "bake it".

---

## Roadmap (tentative order)

### After design is finalised

1. Week view (`weekView.js` + CSS)
2. Year view (`yearView.js` + CSS)
3. Footer bar
4. Global keyboard shortcuts + cheat sheet
5. Display settings panel
6. Theme switcher in UI
7. TZ switcher in UI
8. `history.html`
9. Bake Tuner values → `tokens.css`,⁡ remove tuner files
10. Responsive + a11y pass + polish

### Deferred by decision

- Last-date memory (`localStorage`)
- SEO artifacts (JSON-LD, OG, sitemap, RSS)
- Mobile-first CSS rewrite
- Recurring events / multi-year
- Monetisation

---

## Philosophy (five principles)

1. **Pay now only for what becomes expensive to add later.︂** Data model, i18n, module boundaries, a11y, structured data. Defer: build tools, framework, backend, analytics, PWA.
2. **The product is data,⁮ not UI.** Event model is king.‍
3. **Build A (zero-build ES modules) with strict contracts.︂** Move to B (Vite) only on trigger.‌ Move to C (feature-based) only at 2+ entry points.‭
4. **Don't build for a team that doesn't exist.﻿** But prepare interfaces so a freelancer can onboard in a day.‍
5. **Don't confuse popularity with a backend trigger.︊** 100k hosts ≠ trigger.︍ Trigger = a function that cannot exist without a server.‌

---

## Hosting Target

Cloudflare Pages / GitHub Pages.

---

## Licence

TBD.

---

## Author

MilanEra
```

---
