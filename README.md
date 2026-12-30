# Cboard Wrapped 2026

A static, dependency-free thank-you to the people who contributed to [Cboard](https://github.com/cboard-org/cboard) in 2026.

**Live:** https://cboard-org.github.io/cboard-wrapped-2026

## What's on the page

- Choose a portrait in the heart to read a contributor’s recap.
- Use the arrows to browse all 108 contributors. Close the card or press Escape to return to the last portrait you viewed.
- Link directly to a recap with `?contributor=<login>`.

No tracking, cookies or runtime API calls. The page reads one precomputed file, `data/wrapped-2026.json`.

## Structure

```text
index.html              Page
src/                    app.js, personal.js, styles.css, share-card.js (link preview only)
data/                   wrapped-2026.json (the dataset), discovery-audit.json
scripts/                extract-raw, build-dataset, verify-dataset, og-image, serve
assets/                 Logos, favicon, Cboard Symbols, og-card.png (link preview)
METHODOLOGY.md          How every number is defined and checked
```

## Run locally

Node.js 18+, no install needed.

```bash
npm run dev    # http://127.0.0.1:4173
```

## Refresh the data

Needs an authenticated GitHub CLI (`gh auth status`) and a local checkout of `cboard-org/cboard` (default `../cboard`, or pass `--repo-path`).

```bash
npm run refresh       # extract → build-data → verify
npm run verify:live   # also cross-check against live GitHub Search
npm run og-image      # redraw assets/og-card.png (needs Chrome; set CHROME_PATH if needed)
```

Edit the credits in `scripts/recap-curated.mjs`. Check each person’s work and discussion before writing the line, and distinguish proposals, testing and merged changes. The build flags missing credits and changes in merge status. Run `npm run build-data` and `npm run verify` to rebuild and check the cached snapshot.

Run after 2026-12-31 and the window closes at the end of the year automatically. Raw data goes to `.cache/`, which is gitignored.

## Deploy

Static files only. GitHub Pages publishes the repository root from `main`.
