# Cboard Wrapped 2026

A static, dependency-free recap of 2026 in [`cboard-org/cboard`](https://github.com/cboard-org/cboard): what's new, the people behind it, and how the community worked together.

**Live:** https://cboard-org.github.io/cboard-wrapped-2026

## What's on the page

- What's new in Cboard, contributor stories, a three-question quiz, ways to contribute and monthly activity with optional engineering details
- A short story mode ("Play our story")
- Every contributor, each with a personal recap and a downloadable 1200×630 card (`?contributor=<login>`)
- Accessible throughout: keyboard support, data tables behind every chart, non-colour heatmap cues, light and dark themes, reduced motion

No tracking, cookies or runtime API calls. The page reads one precomputed file, `data/wrapped-2026.json`.

## Structure

```text
index.html              Page
src/                    app.js, charts.js, personal.js, story.js, share-card.js, styles.css
data/                   wrapped-2026.json (the dataset), discovery-audit.json
scripts/                extract-raw, build-dataset, verify-dataset, og-image, serve
assets/                 Logos, favicon, Mulberry and ARASAAC symbols, og-card.png (link preview)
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

Run after 2026-12-31 and the window closes at the end of the year automatically. Raw data goes to `.cache/`, which is gitignored.

## Deploy

Static files only. GitHub Pages publishes the repository root from `main`.
