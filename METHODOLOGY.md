# Cboard Wrapped 2026 — Methodology & Statistical Integrity

This document defines every metric published in **Cboard Wrapped 2026**, describes its exact data source, documents how edge cases were handled, and discloses known limitations.

The full dataset behind the page is available as [`data/wrapped-2026.json`](./data/wrapped-2026.json).

## 1. Scope & Reporting Window

- **Repository:** Exclusively [`cboard-org/cboard`](https://github.com/cboard-org/cboard).
- **Reporting window (UTC):** `2026-01-01T00:00:00Z` through `2026-12-30T00:13:24Z` (364 calendar days, **Year-to-Date**).
- **Baseline & snapshot commits (`master`):** `3b2dcfeca5fd24e3eb0be5222906820e9b52530e` (last commit before 2026-01-01 UTC) through `f4e69b29dd29799da517a8c18702f44f24a5c49a`.
- **Historical context:** Pre-2026 repository records (complete PR index, complete issue index, and pre-2026 git log) are consulted strictly to establish whether a contributor participated before 2026, whether a merged PR was a contributor’s first-ever merged Cboard PR, the age of resolved issues, and open backlog counts on January 1, 2026.
- **Out of scope:** Other Cboard repositories (public or private), Crowdin translation counts, Discord activity, app-store download/crash analytics, and production user telemetry.

All timestamps are normalized to UTC epoch milliseconds (`Date.parse`) before comparison so local git timezone offsets (such as `+02:00` or `-03:00`) cannot skew boundary inclusion.

## 2. Data Sources & Extraction

Data is extracted via `scripts/extract-raw.mjs` using the authenticated GitHub CLI (`gh`) and read-only `git` commands, then deterministically transformed into [`data/wrapped-2026.json`](./data/wrapped-2026.json) by `scripts/build-dataset.mjs`:

1. **GitHub GraphQL API:** Complete historical PR index (1,918 PRs) and issue index (923 issues); deep metadata, files, reviews, reactions, and `CLOSED_EVENT`/`REOPENED_EVENT` timelines for every PR (626) and issue (661) created, updated, closed, merged, or open in 2026; GitHub Discussions (switched off in the repository when this snapshot was taken, so none are counted). All nested connections check `pageInfo.hasNextPage` and paginate if >100 items.
2. **GitHub REST API:** Bulk 2026 issue/PR comments (`issues/comments`) and inline review comments (`pulls/comments`) with reactions; `master` commits with GitHub login resolution; stargazers with `starred_at` (`Accept: application/vnd.github.star+json`); forks; published GitHub releases; public organization members; and strictly `state=published` public security advisories (0 in 2026).
3. **Read-only local Git:** Commit `--numstat` for file-touch and non-lockfile cleanup calculations, `package.json` diffs across `master`, and baseline-vs-cutoff file tree counts (`src/`, `tests/`, `docs/`).

No GitHub credentials, tokens, emails, or unpublished security advisories are written to `data/wrapped-2026.json`.

## 3. Bot Separation & Identity Deduplication

### Automated Accounts Excluded from Human Metrics
Every account active in 2026 was audited manually. Accounts with `type === 'Bot'`, a `[bot]` suffix, or confirmed automation identities (`dependabot`, `dependabot[bot]`, `Copilot`, `copilot-pull-request-reviewer`, `copilot-swe-agent`, `chatgpt-codex-connector`, `chatgpt-codex-connector[bot]`, `github-advanced-security`, `github-advanced-security[bot]`, `github-actions`, `claude`) are excluded from all human metrics and reported transparently in `headline.botsExcluded`:

- **Bot PRs opened:** 80 (3 merged)
- **Bot commits on `master`:** 9
- **Bot PR reviews:** 29
- **Bot comments (issue/PR + inline review):** 136

### AI-Assisted Commits
Commits that people wrote with AI tools count as their own: `320` of the `1,055` human commits on `master` carry an AI co-author line (`Co-Authored-By:` Claude or Copilot). Not every tool adds that line, so read it as a minimum. Commits authored by the AI accounts themselves are excluded as listed above.

### Identity Resolution
- Commits are matched to verified GitHub logins via GitHub’s commits API (`author.login`).
- GitHub returned no author login for five commits in [PR #2149](https://github.com/cboard-org/cboard/pull/2149). The builder credits those five commits to `@emjlinn` by their full commit IDs.

## 4. Metric Definitions

| Metric | Exact Definition |
| --- | --- |
| **Unique human contributors (108)** | Distinct non-bot GitHub users who performed at least one 2026 action in the window: authored a 2026 commit on `master`, opened or had a PR merged, merged a PR, submitted a PR review, opened an issue, posted an issue/PR/review comment, published a release, or participated in a GitHub Discussion. Authors whose pre-2026 PRs were only closed by someone else during 2026 stale cleanup are **not** counted unless they acted in 2026. |
| **First-time vs. returning contributors (102 / 6)** | Checked against actual pre-2026 timestamps (`< 2026-01-01T00:00:00Z`) across all PRs, issues, pre-2026 comments/reviews, and git commit history. Importantly, commenting for the first time in 2026 on an older issue (such as 2017’s `#89`) is classified as **first-time**, not returning. |
| **First-ever merged PR contributors (29)** | Human contributors with ≥1 merged PR in 2026 and **0** merged PRs on `cboard-org/cboard` before `2026-01-01T00:00:00Z`. |
| **Commits on `master` (1,055 human; 902 non-merge)** | Commits reachable from the cutoff commit whose `committerDate` falls inside the UTC window (`1055` human + `9` bot = `1064`, matching `git rev-list --count --since=2026-01-01T00:00:00Z`). |
| **Code reviews (115)** | GitHub PR reviews submitted in the window by a human on **someone else’s** PR. Replying in a review thread on your own PR also creates a GitHub “review”; those 68 replies are not counted as reviews. Five people reviewed other contributors’ pull requests. |
| **Issues closed vs. resolved (207 / 152)** | GitHub issues (strictly excluding PRs) closed during 2026: `42` closed as `NOT_PLANNED` (33) or `DUPLICATE` (9); `165` closed as `COMPLETED`. During manual inspection of the December 11, December 17 and December 20 backlog triage, `13` `COMPLETED` issues (`#758`, `#950`, `#1296`, `#1337`, `#1420`, `#1461`, `#1508`, `#1578`, `#1579`, `#1580`, `#1810`, `#1843`, `#2001`) were explicitly noted as having been resolved in prior years (2019–2025) and are separated as **historical housekeeping closures**, leaving **152** issues resolved by 2026 work. |
| **Open backlog (Jan 1 → Dec 30)** | Reconstructed from each issue/PR’s `createdAt`, `CLOSED_EVENT`, and `REOPENED_EVENT` timeline timestamps so reopened items are counted accurately at both boundaries. |
| **PR change types & product areas** | Deterministic rule-based classification combining PR titles, conventional commit prefixes, labels, and changed file paths. **Change types** are mutually exclusive (sum = 317); **Product areas** are multi-label (a single PR can touch multiple areas). |
| **New technical guides (3)** | Net increase in Markdown files under `docs/` between the baseline and snapshot commits. Images are excluded. |
| **Dependency changes (20 added / 19 removed / 28 updated)** | `dependencies` and `devDependencies` in `package.json` compared between the baseline commit (`3b2dcfec`) and the snapshot commit (`f4e69b29`). |
| **CHAOSS Contributor Absence Factor** | Minimum number of distinct human contributors accounting for ≥50% of merged human PRs (1) or human commits (2). |
| **CHAOSS Time to First Human Response** | Elapsed hours from item creation to the first comment, review, or merge event by a **different human** (strictly excluding bots and self-comments). Reported as medians and interquartile ranges (IQR) rather than means. |
| **CHAOSS Peer Review Coverage** | Share of merged human PRs with at least one GitHub Review submitted by a different human (`44/317 = 13.9%`), reported alongside broader peer interaction (reviews, comments, or merges by another human: `46/46` for merged community PRs). |

### Contributor credits

Each [personal credit](./scripts/recap-curated.mjs) describes a specific contribution from the public record. A person can build and test a fix even if their pull request never merges. The dataset records merge status separately. The dataset keeps one example under `recap.highlight`, including the URL of the relevant comment for translation and discussion work. A person's year can span several threads. For example, [#2667](https://github.com/cboard-org/cboard/pull/2667) combined backup fixes by multiple authors.

The heart includes each of the 108 contributors once, in alphabetical order by GitHub handle. Select any avatar to read that contributor’s recap.

- The 500-board example illustrates [how sync downloads new and changed boards](https://github.com/cboard-org/cboard/pull/2214) on a device that already has the other boards.
- @magush27’s recap covers [retrying pending board updates](https://github.com/cboard-org/cboard/pull/2210) and [showing when edits have synced](https://github.com/cboard-org/cboard/pull/2101).
- The [failed recording](https://github.com/cboard-org/cboard/pull/2474#issuecomment-7969120694) was a synthetic test of proposed code.
- [@paytida’s pull request](https://github.com/cboard-org/cboard/pull/2430#issuecomment-7723373244) and [@yasiraj’s pull request](https://github.com/cboard-org/cboard/pull/2434#issuecomment-7723374068) closed after [#2667](https://github.com/cboard-org/cboard/pull/2667) incorporated both fixes. The [combined commit](https://github.com/cboard-org/cboard/commit/0a97ae0f5) is in the [1.43 release](https://github.com/cboard-org/cboard/releases/tag/prod-v1.43.0).
- The Thai mouse label and 138 proposed or upvoted translations come from [the proofreader’s report](https://github.com/cboard-org/cboard/issues/89#issuecomment-8046468236).

### Features and engineering

The four tiles use local copies of Cboard Symbols for [look](https://cboardsymbols.blob.core.windows.net/generated-pictograms/695d26dd1a686290ffe04106.png), [large](https://cboardsymbols.blob.core.windows.net/generated-pictograms/697b91eaf7e5da1112b9453a.png), [photo](https://cboardsymbols.blob.core.windows.net/generated-pictograms/6acc76fc8565107019076bc3.png) and [technology](https://cboardsymbols.blob.core.windows.net/generated-pictograms/69aef6da8141cc96495013f3.png).

Blink selection, offline Global Symbols and board sync shipped by 1.42.5. Bigger tiles ([#2821](https://github.com/cboard-org/cboard/pull/2821), [#2822](https://github.com/cboard-org/cboard/pull/2822)) were merged after the 1.43 branch point. Engineering highlights include merged work awaiting release.

Build time and memory are approximate before-and-after measurements on one Mac from [#2791](https://github.com/cboard-org/cboard/pull/2791). The [Rstest comparison](https://github.com/cboard-org/cboard/pull/2799) also measures a local run. CI time was unchanged. The [precache change](https://github.com/cboard-org/cboard/pull/2836) covers 113 previously uncached PicSeePal images.

## 5. Independent Verification

`scripts/verify-dataset.mjs` runs local checks for personal credits and references, plus integrity checks and two optional live checks covering secret/email hygiene, zero bots in human lists, exact arithmetic rollups across monthly and category breakdowns, and exact cross-checks against local `git rev-list` (`1064` total / `911` non-merge) and independent live GitHub Search queries (`320` total merged PRs, `226` opened issues).

## 6. Metrics Intentionally Avoided

We deliberately omit lines-of-code rankings, commit-count leaderboards, individual PR acceptance rates, estimated hours worked, late-night/weekend work celebrations, estimated AI-authored code percentages, contributor demographics, and arbitrary composite productivity scores.

## 7. Known Limitations

1. **Year-to-date cutoff:** This snapshot ends `2026-12-30T00:13:24Z`. Re-run `npm run refresh` after `2026-12-31T23:59:59Z` to publish the complete calendar year.
2. **Fork counts:** GitHub’s REST forks endpoint returns only currently existing public forks; forks created and later deleted in 2026 are not observable.
3. **GitHub Releases ≠ verified store rollouts:** The 11 GitHub releases represent tagged repository releases, not verified Google Play, App Store, or Microsoft Store rollout dates.
4. **Off-GitHub community work:** Independent Crowdin totals, Discord support, user advocacy, and speech-therapist feedback are vital to Cboard but live outside `cboard-org/cboard` GitHub data.
5. **Core vs. community grouping:** Core maintainers (`shayc`, `martinbedouret`, `RodriSanchez1`, `tomivm`, `magush27`) are grouped by publicly visible merges and releases. Everyone else is counted as a community contributor. This grouping does not imply employment.
