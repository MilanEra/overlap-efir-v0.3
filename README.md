# OVERLAP — Sports Calendar 2027

Static sports calendar for the 2027 season. HTML + CSS + ES modules.
No build, no dependencies.

## Run

Data loads via fetch, so a static server is required:

    python3 -m http.server 8000

Open http://localhost:8000. Opening index.html directly via file://
will not work — the browser blocks local JSON fetches.

## Structure

    index.html              semantic skeleton
    css/
      tokens.css            theme seam (dark / light / auto)
      base.css              reset, a11y, atmosphere
    data/
      config.json           dataset metadata, file URLs
    js/
      main.js               bootstrap
      config.js             DATA_URLS, STORAGE_KEYS
      i18n/en.js            UI strings + t()
    ARCHITECTURE.md         layers, boundaries, seams

## Status

Brick #1 (walking skeleton): config loads, theme applies, brand
renders, console logs. No calendar, no data beyond config yet.

See ARCHITECTURE.md for layers, boundaries, and triggers.
