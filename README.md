# Cboard Wrapped 2026 — A Year in Open Source

> **Every contribution counts.**

A standalone, zero-dependency, accessible static web experience celebrating the people, milestones, assistive-technology improvements, and open-source community health of [`cboard-org/cboard`](https://github.com/cboard-org/cboard) during 2026.

## Highlights

- **Community recap** with a Cboard tile summary, communication improvements, project highlights, monthly activity, trivia, contributor recognition and a tenth anniversary thank-you. Expand the calendar, engineering notes, health metrics or contributor wall for details.
- **Accessible by design (WCAG AA+):** semantic HTML landmarks, switch-scanning-inspired focus indicators, color + shape heatmap encoding, `<details>` accessible data tables for every chart, full keyboard support, and `prefers-reduced-motion` compliance.
- **Personal Contributor Wrapped:** select any of the 71 contributors from 2026 (or deep-link via `?contributor=<login>`) to view and download a personalized 1200×630 PNG recap card — zero login, zero tracking, zero runtime API calls.
- **Shareable Community Summary Studio:** client-side HTML5 Canvas PNG export (Landscape 1200×630 & Square 1080×1080) and one-click Markdown summary copy for GitHub and Discord.
- **Reproducible, verified dataset:** precomputed JSON snapshot (`data/wrapped-2026.json`) validated against independent `git` and GitHub Search cross-checks (`METHODOLOGY.md`).

## Project Structure

```text
cboard-wrapped-2026/
├── index.html                   # Static web entrypoint
├── src/
│   ├── styles.css               # Design system, light/dark themes, WCAG AA+ styles
│   ├── app.js                   # Main application & chapter renderers
│   ├── charts.js                # Responsive monthly chart and keyboard-accessible calendar
│   ├── personal.js              # Recognition wall & Personal Contributor Wrapped
│   └── share-card.js            # Client-side Canvas PNG & Markdown exporter
├── assets/                      # Cboard SVG logos & favicon
├── data/
│   ├── wrapped-2026.json        # Public, validated statistical snapshot
│   └── discovery-audit.json     # Verification audit summary
├── scripts/
│   ├── extract-raw.mjs          # Authenticated `gh` + read-only `git` extractor
│   ├── build-dataset.mjs        # Deterministic offline dataset builder
│   ├── verify-dataset.mjs       # Independent invariant & cross-check verifier
│   └── serve.mjs                # Zero-dependency local HTTP preview server
├── announcements/               # Draft posts for Discord, GitHub, and LinkedIn
├── research/                    # Design research and brand notes
├── METHODOLOGY.md               # Metric definitions, bot exclusions & limitations
└── package.json                 # Zero runtime dependencies
```

## Local Preview

Requires Node.js 18+ (or any static file server — no `npm install` is needed).

```bash
npm run dev
# Opens local static server at http://127.0.0.1:4173
```

You can also serve the folder with Python (`python3 -m http.server 4173`) or any static web server.

## Regenerating the Dataset (e.g. After December 31, 2026)

Because this snapshot was captured year-to-date through `2026-12-15T15:57:00Z`, regenerating the complete full-year 2026 report after December 31 takes one command.

### Prerequisites
- Authenticated GitHub CLI (`gh auth status`)
- Node.js 18+
- Optional: up-to-date read-only local checkout of `cboard-org/cboard` (defaults to `../cboard`, override with `--repo-path /path/to/cboard`)

### Refresh Pipeline

```bash
# 1. Extract fresh public GitHub + read-only git data into .cache/ (gitignored)
node scripts/extract-raw.mjs --year 2026 --repo-path ../cboard

# 2. Rebuild data/wrapped-2026.json deterministically
npm run build-data

# 3. Verify all statistical invariants (add --live to cross-check live GitHub Search)
npm run verify:live
```

Or run all three steps together:

```bash
npm run refresh
```

After the numbers change, regenerate the link-preview image (`assets/og-card.png`, used by `og:image`). This needs Google Chrome installed; set `CHROME_PATH` if it isn't in the usual place:

```bash
npm run og-image
```

When run on or after `2027-01-01T00:00:00Z`, the extraction script automatically caps `windowEndUtc` at `2026-12-31T23:59:59Z`, sets `meta.isYearToDate = false`, and the header shows the full date range.

## Deployment

This project is a 100% static site with no backend, database, environment variables, or build step. Deploy the repository root (`index.html`, `src/`, `assets/`, `data/`, `METHODOLOGY.md`) to:

- **GitHub Pages:** Publish directly from the branch root (ensure `.cache/` remains gitignored).
- **Cloudflare Pages / Netlify / Vercel:** Set build command to empty and publish directory to `.`.

## Security & Privacy

- Zero tracking scripts, cookies, analytics, or external API calls at runtime.
- No GitHub tokens or credentials are read or persisted by the extraction scripts (`gh` uses its own secure keyring).
- `scripts/verify-dataset.mjs` explicitly asserts that no token patterns or email addresses appear in `data/wrapped-2026.json`.
