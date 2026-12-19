# OVERLAP — Architecture

One page. Reference, not essay. Read this before adding code.

## What this is

A sports calendar for the 2027 season. Static site, no build step.
Data is the product. UI is a projection of data.

## Layers

```
index.html        structure
css/tokens.css    theme seam — all colors & geometry
css/base.css      reset, a11y, atmosphere
css/*.css         layout, calendar, panels (added per brick)

js/main.js        bootstrap
js/config.js      data URLs, storage keys (no domain data)
js/i18n/en.js     UI strings + t()
js/utils.js       pure helpers (added in brick #2)
js/state.js       store + pub/sub + hash + localStorage (brick #2)
js/dataService.js fetch + validate JSON (brick #2)
js/components/*   one file per component (brick #3+)
```

## Boundaries

- `components/*` — import from `utils`, `state`, `i18n`, `config`,
  `dataService`. Never from each other directly. Communication
  via `state`.
- `utils.js` — pure functions, no DOM, no state.
- `state.js` — the only owner of runtime state. Exposes `get()`,
  `patch()`, `subscribe()`, plus hash + localStorage sync.
- `dataService.js` — fetch + validate. Returns typed data or throws
  a structured error. No DOM.
- `css/*` — read only variables from `tokens.css`. No hardcoded
  colors.

## Themes

Three: `dark`, `light`, `auto`.

- `:root` and `html[data-theme="dark"]` — dark (EFIR).
- `html[data-theme="light"]` — light.
- `html[data-theme="auto"]` — resolved via `prefers-color-scheme`.

Engine reads `var(--*)`, never colors. Switch = change `data-theme`
on `<html>` + persist to `localStorage[STORAGE_KEYS.theme]`.

## i18n

All UI strings in `js/i18n/en.js`. `t('key', vars)` interpolates
`{name}` → `vars.name`. Adding a language = new file + switch.
Never hardcode a visible string in JS or HTML.

## Data

- `data/config.json` — dataset metadata: year, ids, theme, file URLs.
- `data/events.json` — array of events (schema: brick #2).
- `data/sports.json` — dictionary of sports (key → label/icon/color).
- `data/ticker.json` — array of ticker items.

Validated on load (`dataService.js`), errors shown as UI panel.
`demoToday` removed — real dates only. `st` (status) removed —
replaced by trust signals: `lastVerified`, `officialUrl`.

## No-build rule

- Zero dependencies. No npm in the runtime.
- ES modules via `<script type="module">`. Relative imports only.
- Served by any static server (`python3 -m http.server`).

## Triggers for change

- **A → B (Vite):** first unit test on core logic (Vitest),
  or a second person joins, or build-time minification needed.
- **B → C (feature-based):** two or more entry points
  (`index.html`, `widget.html`, `admin.html`), or independent
  deploys, or a team of 2+.

Until trigger fires — stay in A.