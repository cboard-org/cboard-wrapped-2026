# GitHub Discussions / Release Announcement Draft

**Title:** Cboard Wrapped 2026 — A Year in Open Source

---

We just published **Cboard Wrapped 2026** — a community recap celebrating the people, milestones, and engineering craft behind `cboard-org/cboard` this year (year-to-date snapshot through December 15, 2026 UTC; we will refresh it for the full year in January).

**Explore the interactive report:** `<LINK_TO_CBOARD_WRAPPED_2026>`

### 2026 at a Glance (Human Activity Only)

- **71 unique human contributors** (65 first-time, 6 returning)
- **9 contributors** landed their **first-ever merged Cboard PR**
- **212 human PRs merged** across **948 human commits** on `master`
- **102 issues resolved by 2026 work** — including **#707** (OBZ backup image paths), resolved **2,389 days (6.5 years)** after it was opened
- **150 human code reviews**, **518 human comments**, **10 GitHub releases** (`1.38.4` → `1.42.5`), and **+51 new stars**
- **Engineering foundations:** retired Enzyme & snapshot tests for React Testing Library, expanded unit test files from **75 → 114 (+52%)**, moved from Yarn v1 to npm and Node 26 LTS, and evicted `mongoose` from a frontend PWA (`#2644`)

### Making Communication Better
- **Eye Control (blink-as-switch)** and improved row scanning (`#2330`, `#2335`)
- **Offline reliability:** IndexedDB migration (`#2102`), on-device remote symbol caching (`#2244`), and storage-read safeguards (`#2581`)
- **Privacy:** analytics no longer include the words people speak with Cboard (`#2658`)
- **Accessibility:** dark-mode guided tours (`#2435`), keyboard/ARIA fixes (`#2583`, `#2603`), and a 7-issue WCAG audit (`#2437`–`#2443`)

### Open-Source Health (Transparent CHAOSS Metrics)
Alongside the celebration, the report includes candid CHAOSS observability metrics — including our high core concentration (Contributor Absence Factor of 1 for merged PRs / 2 for commits) and **25 open community PRs** still awaiting a first human review. Helping triage and review incoming community PRs is one of our biggest opportunities heading into Cboard’s 10th anniversary on **February 10, 2027**.

### Get Your Personal 2026 Recap
If you participated in `cboard-org/cboard` in 2026 — through code, reviews, issue reports, or proofreading on `#89` — select your GitHub username in the **Personal Contributor Wrapped** section to view and download your own 2026 summary card.

Full metric definitions, bot exclusions, and raw JSON snapshot are published alongside the report in `METHODOLOGY.md` and `data/wrapped-2026.json`.

Thank you to every contributor — every contribution counts.
