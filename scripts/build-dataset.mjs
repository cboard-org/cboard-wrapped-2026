#!/usr/bin/env node
/**
 * Cboard Wrapped 2026 — Deterministic Dataset Builder
 *
 * Transforms cached raw public GitHub & Git data from `.cache/` into:
 *   - `data/wrapped-2026.json`     (public, validated dataset consumed by the web experience)
 *   - `data/discovery-audit.json`  (supporting verification breakdown for audits)
 *
 * Contains zero credentials, zero private data, and runs completely offline.
 */

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { RECAP_CURATED } from './recap-curated.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = resolve(__dirname, '..');
const CACHE_DIR = resolve(PROJECT_ROOT, '.cache');
const DATA_DIR = resolve(PROJECT_ROOT, 'data');

const readCache = (f) => JSON.parse(readFileSync(resolve(CACHE_DIR, f), 'utf8'));

const { metadata, repoMeta } = readCache('metadata.json');
const prIndex = readCache('prs-index.json');
const prsDeep = readCache('prs-deep.json');
const issueIndex = readCache('issues-index.json');
const issuesDeep = readCache('issues-deep.json');
const bulkComments = readCache('bulk-comments.json');
const ghCommits = readCache('github-commits.json');
const extras = readCache('extras.json');
const localGit = readCache('local-git.json');

const START_ISO = metadata.windowStart;
const END_ISO = metadata.windowEnd;
const START_MS = Date.parse(START_ISO);
const END_MS = Date.parse(END_ISO);

function inWin(iso) {
  if (!iso) return false;
  const t = Date.parse(iso);
  return Number.isFinite(t) && t >= START_MS && t <= END_MS;
}

function beforeWin(iso) {
  if (!iso) return false;
  const t = Date.parse(iso);
  return Number.isFinite(t) && t < START_MS;
}

function toUtcIso(iso) {
  return new Date(Date.parse(iso)).toISOString().replace(/\.\d{3}Z$/, 'Z');
}

function toUtcDay(iso) {
  return toUtcIso(iso).slice(0, 10);
}

function toUtcMonth(iso) {
  return toUtcIso(iso).slice(0, 7);
}

// Audited automated/bot accounts observed in cboard-org/cboard
const BOT_LOGINS = new Set([
  'dependabot',
  'dependabot[bot]',
  'copilot',
  'copilot-pull-request-reviewer',
  'copilot-swe-agent',
  'chatgpt-codex-connector',
  'chatgpt-codex-connector[bot]',
  'github-advanced-security',
  'github-advanced-security[bot]',
  'github-actions',
  'github-actions[bot]',
  'claude',
  'renovate',
  'renovate[bot]',
  'codecov',
  'codecov[bot]',
  'allcontributors',
  'allcontributors[bot]',
  'cboard-bot'
]);

// Only these five commits in cboard-org/cboard#2149 lacked a GitHub author login.
const LOGIN_BY_COMMIT_SHA = new Map([
  ['2e98b9f0f7c393620e8b3f1b6dde636439d51a49', 'emjlinn'],
  ['c5ef5215f49a1caf8f9405a01635f10c52ef4bb7', 'emjlinn'],
  ['1178ae08e969e7367b8cb47c20c94381c1d964cc', 'emjlinn'],
  ['7747c95e2697f3c21bc60d624f1af6400044461b', 'emjlinn'],
  ['526c64f18794d14d43ecdc53b13a015a7871a6ec', 'emjlinn']
]);

// Only use publicly visible merge or release activity for this grouping.
const CORE_MAINTAINERS = new Set([
  'shayc',
  'martinbedouret',
  'RodriSanchez1',
  'tomivm',
  'magush27'
]);

// Issues closed with stateReason=COMPLETED during the Dec 11, Dec 17 and Dec 20, 2026 backlog triage
// whose closing comments explicitly document that they had already been resolved in prior years (2019-2025).
const HISTORICAL_HOUSEKEEPING_ISSUES = new Set([
  950,  // Hash routing (2019) avoids the reload 404
  758,  // Done in #757 (2020)
  1296, // Norwegian already in app
  1337, // Shipped in #1348 (2023)
  1420, // Fixed by #1570 (2023)
  1461, // Moved to Firebase plugin in 2023
  1508, // Cordova env vars and debug build via craco (2024)
  1578, // Macedonian plugin shipped in #1582 (2023)
  1579, // Macedonian RHVoice already on Google Play
  1580, // Macedonian voice already downloadable in Settings
  1810, // Fixed by #1831 (2025)
  1843, // Rebuilt dialog already has clear button
  2001  // ElevenLabs voices shipped in 2025 (#2015-#2046)
]);

function isBot(login, type) {
  if (!login) return false;
  if (type === 'Bot') return true;
  const low = login.toLowerCase();
  if (low.endsWith('[bot]')) return true;
  return BOT_LOGINS.has(low);
}

function isGeneratedOrLockFile(path) {
  return /package-lock\.json$|yarn\.lock$|^src\/translations\/(?!src\/)|\.snap$|public\/symbols\//.test(path);
}

function median(arr) {
  if (!arr.length) return null;
  const s = [...arr].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

function percentile(arr, p) {
  if (!arr.length) return null;
  const s = [...arr].sort((a, b) => a - b);
  const idx = (p / 100) * (s.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  return lo === hi ? s[lo] : s[lo] + (s[hi] - s[lo]) * (idx - lo);
}

function round1(n) {
  return n === null || n === undefined ? null : Math.round(n * 10) / 10;
}

// ============================================================================
// 1. RECONCILE COMMITS (strictly committerDate in [START_MS, END_MS] on master)
// ============================================================================
const ghCommitBySha = new Map(ghCommits.map((c) => [c.sha, c]));

const commitsInWindow = localGit.commits
  .filter((c) => inWin(c.committerDate))
  .map((c) => {
    const gh = ghCommitBySha.get(c.sha);
    const rawLogin = gh?.authorLogin || LOGIN_BY_COMMIT_SHA.get(c.sha) || null;
    const rawType = gh?.authorType || null;
    const bot =
      isBot(rawLogin, rawType) ||
      /\[bot\]|dependabot|copilot|claude/i.test(`${c.authorName} ${c.authorEmail}`);
    return {
      sha: c.sha,
      isMerge: c.isMerge,
      authorLogin: rawLogin,
      authorType: rawType,
      authorAvatarUrl: gh?.authorAvatarUrl || null,
      authorProfileUrl: gh?.authorProfileUrl || null,
      authorName: c.authorName,
      committerDateUtc: toUtcIso(c.committerDate),
      authorDateUtc: toUtcIso(c.authorDate),
      subject: c.subject,
      files: c.files,
      isBot: bot
    };
  });

const humanCommits = commitsInWindow.filter((c) => !c.isBot);
const botCommits = commitsInWindow.filter((c) => c.isBot);

// ============================================================================
// 2. PULL REQUESTS & ISSUES CLASSIFICATION
// ============================================================================
const prDeepMap = new Map(prsDeep.map((p) => [p.number, p]));
const issueDeepMap = new Map(issuesDeep.map((i) => [i.number, i]));
const prNumberSet = new Set(prIndex.map((p) => p.number));
const prAuthorByNumber = new Map(prIndex.map((p) => [p.number, p.author?.login]));

const prsOpened2026 = prsDeep.filter((p) => inWin(p.createdAt));
const prsMerged2026 = prsDeep.filter((p) => inWin(p.mergedAt));
const prsClosed2026 = prsDeep.filter((p) => inWin(p.closedAt));

const humanPrsOpened = prsOpened2026.filter((p) => p.author?.login && !isBot(p.author.login, p.author.__typename));
const botPrsOpened = prsOpened2026.filter((p) => !p.author?.login || isBot(p.author.login, p.author.__typename));
const humanPrsMerged = prsMerged2026.filter((p) => p.author?.login && !isBot(p.author.login, p.author.__typename));
const botPrsMerged = prsMerged2026.filter((p) => !p.author?.login || isBot(p.author.login, p.author.__typename));

const issuesOpened2026 = issuesDeep.filter((i) => inWin(i.createdAt));
const issuesClosed2026 = issuesDeep.filter((i) => inWin(i.closedAt) && i.state === 'CLOSED');

const issuesCompleted2026 = issuesClosed2026.filter((i) => i.stateReason === 'COMPLETED');
const issuesHousekeeping2026 = issuesCompleted2026.filter((i) => HISTORICAL_HOUSEKEEPING_ISSUES.has(i.number));
const issuesResolvedBy2026Work = issuesCompleted2026.filter((i) => !HISTORICAL_HOUSEKEEPING_ISSUES.has(i.number));
const issuesClosedNotPlanned = issuesClosed2026.filter((i) => i.stateReason !== 'COMPLETED');

// Reconstruct exact backlog open at START and END using timeline events
function wasOpenAt(item, deepItem, cutoffMs) {
  if (!item.createdAt || Date.parse(item.createdAt) >= cutoffMs) return false;
  const tl = deepItem?.timelineItems?.nodes || [];
  const stateEvents = tl
    .filter((e) => (e.__typename === 'ClosedEvent' || e.__typename === 'ReopenedEvent') && Date.parse(e.createdAt) < cutoffMs)
    .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
  if (stateEvents.length > 0) {
    let open = true;
    for (const e of stateEvents) {
      if (e.__typename === 'ClosedEvent') open = false;
      else if (e.__typename === 'ReopenedEvent') open = true;
    }
    return open;
  }
  if (item.state === 'OPEN') return true;
  return Boolean(item.closedAt && Date.parse(item.closedAt) >= cutoffMs);
}

const backlog = {
  issues: {
    startOfYear: issueIndex.filter((i) => wasOpenAt(i, issueDeepMap.get(i.number), START_MS)).length,
    atCutoff: issueIndex.filter((i) => wasOpenAt(i, issueDeepMap.get(i.number), END_MS)).length
  },
  pullRequests: {
    startOfYear: prIndex.filter((p) => wasOpenAt(p, prDeepMap.get(p.number), START_MS)).length,
    atCutoff: prIndex.filter((p) => wasOpenAt(p, prDeepMap.get(p.number), END_MS)).length
  }
};
backlog.issues.netChange = backlog.issues.atCutoff - backlog.issues.startOfYear;
backlog.pullRequests.netChange = backlog.pullRequests.atCutoff - backlog.pullRequests.startOfYear;

// Classify change type (mutually exclusive) & product areas (multi-label) for all merged human PRs
function classifyPrChangeType(pr) {
  const t = pr.title.trim();
  const tl = t.toLowerCase();
  const files = (pr.files?.nodes || []).map((f) => f.path);

  if (/^revert\b/i.test(tl)) return 'Maintenance & Tooling';
  if (/^test(\(|:|\s)/i.test(tl) || /add playwright tests/i.test(tl)) return 'Testing & Quality';
  if (/^docs(\(|:|\s)/i.test(tl) || /^update readme/i.test(tl)) return 'Docs & Governance';
  if (/^feat(\(|:|\s)/i.test(tl) || /^(implement|add |pin to unlock|cboard access|improve export|handle paypal|manage missing paypal|abstract dashboard)/i.test(tl)) {
    // Distinguish test feats / i18n feats carefully
    if (/^feat\(tests\)/i.test(tl)) return 'Testing & Quality';
    return 'Features & UX';
  }
  if (/^refactor(\(|:|\s)/i.test(tl) || /^memoize board selectors/i.test(tl)) {
    if (/^refactor\(tests\)/i.test(tl)) return 'Testing & Quality';
    return 'Refactoring & Architecture';
  }
  if (/^fix(\(|:|\s)/i.test(tl) || /^(fix |solves problems|clean pin|sync and discard|sync markto|update login|use browser crypto)/i.test(tl)) {
    if (/^fix\(ci\)/i.test(tl) || /^fix yaml/i.test(tl) || /^fix lint/i.test(tl)) return 'Maintenance & Tooling';
    return 'Bug Fixes & Reliability';
  }
  if (/^(chore|ci)(\(|:|\s)/i.test(tl) || /^(replace yarn|upgrade node|remove unused|update low-risk|update version|faster build|skip failed-install)/i.test(tl)) {
    return 'Maintenance & Tooling';
  }
  if (/updated translations|update translations/i.test(tl)) return 'Features & UX';
  if (/cleaner arch sync|prepare appcontainer/i.test(tl)) return 'Refactoring & Architecture';
  // File fallback
  if (files.length > 0 && files.every((f) => /\.(test|spec)\.(js|ts)/.test(f) || f.startsWith('tests/'))) return 'Testing & Quality';
  if (files.length > 0 && files.every((f) => /\.(md)$/.test(f) || f.startsWith('docs/'))) return 'Docs & Governance';
  return 'Bug Fixes & Reliability';
}

function classifyPrAreas(pr) {
  const tl = `${pr.title} ${(pr.labels?.nodes || []).map((l) => l.name).join(' ')}`.toLowerCase();
  const files = (pr.files?.nodes || []).map((f) => f.path);
  const fStr = files.join(' ').toLowerCase();
  const areas = new Set();

  if (
    /sync|localforage|indexeddb|storage|offline|idb|reconcile|pending|untracked|navhistory/i.test(tl) ||
    /src\/idb\/|sync-engine|sync-telemetry|syncbutton/i.test(fStr)
  ) {
    areas.add('Offline, Storage & Sync');
  }
  if (
    /board|communicator|tile|symbol|export|import|obz|obf|grid|printboard|scrollbuttons|copyboardtree|pin to unlock|cbuilder/i.test(tl) ||
    /src\/components\/board\/|src\/components\/communicator\/|src\/components\/fixedgrid\/|settings\/(export|import)/i.test(fStr)
  ) {
    areas.add('Communication Boards & Editing');
  }
  if (
    /eye control|blink|scan|gaze|dark theme|joyride|aria|escape crash|arrow-key|a11y|accessibility/i.test(tl) ||
    /gazeswitch|scanner|joyride/i.test(fStr)
  ) {
    areas.add('Accessibility & Assistive Input');
  }
  if (
    /android|ios|cordova|packaged app|file:\/\/|electron|play photo picker|docker|nginx|wasm|webassembly/i.test(tl) ||
    /cordova-util|dockerfile|nginx|rootfs/i.test(fStr)
  ) {
    areas.add('Native & Packaged Apps');
  }
  if (
    /tts|speech|voice|sound|audio|elevenlabs|rhvoice|media upload/i.test(tl) ||
    /speechprovider|elevenlabs/i.test(fStr)
  ) {
    areas.add('Speech, Voice & Media');
  }
  if (
    /i18n|translation|crowdin|language|locale|cboard\.json/i.test(tl) ||
    /translations\/|settings\/language|languageprovider/i.test(fStr)
  ) {
    areas.add('Internationalization & Languages');
  }
  if (
    /test|enzyme|rtl|testing library|playwright|snapshot|eslint|prettier|yarn|node\.js|node from|ci:|circleci|dependabot|mongoose|dead code|unused|docs|readme|contributing|agents\.md|security policy|template|errorboundary/i.test(tl) ||
    /\.circleci\/|\.github\/|playwright|jest|package\.json|agents\.md|readme\.md/i.test(fStr)
  ) {
    areas.add('Testing, CI & Engineering Health');
  }
  if (
    /analytics|telemetry|app insights|security|audit|403|privacy|pin|logout|login|access|paypal|subscription/i.test(tl) ||
    /accessviewer|subscription|security\.md|appinsights/i.test(fStr)
  ) {
    areas.add('Privacy, Security & Access');
  }

  if (areas.size === 0) areas.add('Testing, CI & Engineering Health');
  return [...areas];
}

const changeTypeCounts = {};
const productAreaCounts = {};
const prClassificationMap = new Map();
for (const p of humanPrsMerged) {
  const changeType = classifyPrChangeType(p);
  const areas = classifyPrAreas(p);
  prClassificationMap.set(p.number, { changeType, areas });
  changeTypeCounts[changeType] = (changeTypeCounts[changeType] || 0) + 1;
  for (const a of areas) {
    productAreaCounts[a] = (productAreaCounts[a] || 0) + 1;
  }
}

// ============================================================================
// 3. EXACT PRE-2026 HISTORY CHECK (strictly timestamp < START_MS!)
// ============================================================================
// First-time status only requires knowing whether someone participated before the window.
const priorContributors = new Set();
const notePre2026 = (login, iso) => {
  if (login && beforeWin(iso)) priorContributors.add(login);
};

for (const p of prIndex) {
  notePre2026(p.author?.login, p.createdAt);
  notePre2026(p.author?.login, p.mergedAt);
  notePre2026(p.mergedBy?.login, p.mergedAt);
}
for (const i of issueIndex) {
  notePre2026(i.author?.login, i.createdAt);
}
for (const p of prsDeep) {
  for (const c of p.comments?.nodes || []) notePre2026(c.author?.login, c.createdAt);
  for (const r of p.reviews?.nodes || []) notePre2026(r.author?.login, r.submittedAt);
}
for (const i of issuesDeep) {
  for (const c of i.comments?.nodes || []) notePre2026(c.author?.login, c.createdAt);
}

const preMergedPrAuthors = new Set(
  prIndex.filter((p) => beforeWin(p.mergedAt) && p.author?.login).map((p) => p.author.login)
);

// ============================================================================
// 4. BUILD HUMAN CONTRIBUTOR ROSTER & PERSONAL WRAPPED PROFILES
// ============================================================================
const humansMap = new Map();
function ensureHuman(login, avatarUrl, url, assoc) {
  if (!login || isBot(login)) return null;
  if (!humansMap.has(login)) {
    humansMap.set(login, {
      login,
      avatarUrl: avatarUrl || `https://github.com/${login}.png`,
      url: url || `https://github.com/${login}`,
      isCoreMaintainer: CORE_MAINTAINERS.has(login),
      assocs: new Set(),
      commits: 0,
      nonMergeCommits: 0,
      prsOpened: [],
      prsMerged: [],
      prMergesPerformed: 0,
      reviewsSubmitted: 0,
      distinctPrsReviewed: new Set(),
      reviewComments: 0,
      reviewCommentsOnOthers: 0,
      issuesOpened: [],
      issueComments: 0,
      prComments: 0,
      releasesPublished: 0,
      discussionsParticipated: [],
      issue89Comments: 0,
      monthlyActivity: {},
      activeDates: new Set(),
      firstEventAt: null,
      firstEventDesc: null,
      lastEventAt: null,
      areas: new Map(),
      reviewedAuthors: new Map(),
      reviewedBy: new Map(),
      mergedBy: new Map(),
      highlights: []
    });
  }
  const h = humansMap.get(login);
  if (avatarUrl && avatarUrl.includes('avatars.githubusercontent.com')) h.avatarUrl = avatarUrl;
  if (assoc) h.assocs.add(assoc);
  return h;
}

function recordActivity(h, iso, desc) {
  if (!h || !inWin(iso)) return;
  const utc = toUtcIso(iso);
  const day = utc.slice(0, 10);
  const month = utc.slice(0, 7);
  h.activeDates.add(day);
  h.monthlyActivity[month] = (h.monthlyActivity[month] || 0) + 1;
  if (!h.firstEventAt || utc < h.firstEventAt) {
    h.firstEventAt = utc;
    h.firstEventDesc = desc;
  }
  if (!h.lastEventAt || utc > h.lastEventAt) {
    h.lastEventAt = utc;
  }
}

// Daily community events for heatmap & streak
const dailyMap = new Map();
function recordCommunityDay(iso, kind) {
  if (!inWin(iso)) return;
  const day = toUtcDay(iso);
  if (!dailyMap.has(day)) {
    dailyMap.set(day, { date: day, total: 0, commits: 0, prs: 0, issues: 0, reviews: 0, comments: 0 });
  }
  const d = dailyMap.get(day);
  d.total++;
  d[kind]++;
}

// 4a. Commits
for (const c of humanCommits) {
  recordCommunityDay(c.committerDateUtc, 'commits');
  if (c.authorLogin) {
    const h = ensureHuman(c.authorLogin, c.authorAvatarUrl, c.authorProfileUrl);
    h.commits++;
    if (!c.isMerge) h.nonMergeCommits++;
    recordActivity(h, c.committerDateUtc, `Committed "${c.subject.slice(0, 72)}"`);
  }
}

// 4b. PRs opened, merged, reviewed
for (const p of humanPrsOpened) {
  const h = ensureHuman(p.author.login, p.author.avatarUrl, p.author.url, p.authorAssociation);
  h.prsOpened.push(p.number);
  recordActivity(h, p.createdAt, `Opened PR #${p.number}: ${p.title}`);
  recordCommunityDay(p.createdAt, 'prs');
}

for (const p of humanPrsMerged) {
  const h = ensureHuman(p.author.login, p.author.avatarUrl, p.author.url, p.authorAssociation);
  h.prsMerged.push(p.number);
  recordActivity(h, p.mergedAt, `Merged PR #${p.number}: ${p.title}`);
  const cls = prClassificationMap.get(p.number);
  for (const a of cls?.areas || []) {
    h.areas.set(a, (h.areas.get(a) || 0) + 1);
  }
  if (p.mergedBy?.login && p.mergedBy.login !== p.author.login && !isBot(p.mergedBy.login, p.mergedBy.__typename)) {
    h.mergedBy.set(p.mergedBy.login, (h.mergedBy.get(p.mergedBy.login) || 0) + 1);
  }
}

for (const p of prsMerged2026) {
  if (p.mergedBy?.login && !isBot(p.mergedBy.login, p.mergedBy.__typename)) {
    const h = ensureHuman(p.mergedBy.login, p.mergedBy.avatarUrl, p.mergedBy.url);
    h.prMergesPerformed++;
    recordActivity(h, p.mergedAt, `Merged PR #${p.number}`);
  }
}

let humanReviewsCount = 0;
let botReviewsCount = 0;
for (const p of prsDeep) {
  const author = p.author?.login;
  const authorIsHuman = Boolean(author && !isBot(author, p.author?.__typename));
  const reviewersSeenOnPr = new Set();
  for (const r of p.reviews?.nodes || []) {
    if (!inWin(r.submittedAt)) continue;
    if (!r.author?.login || isBot(r.author.login, r.author.__typename)) {
      botReviewsCount++;
      continue;
    }
    const rev = ensureHuman(r.author.login, r.author.avatarUrl, r.author.url, r.authorAssociation);
    // Replying in a review thread on your own PR creates a "review" on GitHub. It is a reply, not a review.
    if (r.author.login === author) {
      recordActivity(rev, r.submittedAt, `Replied to review on PR #${p.number}: ${p.title}`);
      continue;
    }
    humanReviewsCount++;
    rev.reviewsSubmitted++;
    recordActivity(rev, r.submittedAt, `Reviewed PR #${p.number}: ${p.title}`);
    recordCommunityDay(r.submittedAt, 'reviews');
    if (authorIsHuman && r.author.login !== author) {
      rev.distinctPrsReviewed.add(p.number);
      if (!reviewersSeenOnPr.has(r.author.login)) {
        reviewersSeenOnPr.add(r.author.login);
        rev.reviewedAuthors.set(author, (rev.reviewedAuthors.get(author) || 0) + 1);
        const target = ensureHuman(author, p.author.avatarUrl, p.author.url);
        target.reviewedBy.set(r.author.login, (target.reviewedBy.get(r.author.login) || 0) + 1);
      }
    }
  }
}

// 4c. Issues opened
let humanIssuesOpenedCount = 0;
for (const i of issuesOpened2026) {
  if (!i.author?.login || isBot(i.author.login, i.author.__typename)) continue;
  humanIssuesOpenedCount++;
  const h = ensureHuman(i.author.login, i.author.avatarUrl, i.author.url, i.authorAssociation);
  h.issuesOpened.push(i.number);
  recordActivity(h, i.createdAt, `Opened issue #${i.number}: ${i.title}`);
  recordCommunityDay(i.createdAt, 'issues');
  if (/a11y|wcag|contrast|focus|screen reader|aria/i.test(i.title)) {
    h.areas.set('Accessibility & Assistive Input', (h.areas.get('Accessibility & Assistive Input') || 0) + 1);
  }
  if (/translation|language|crowdin|locale/i.test(i.title)) {
    h.areas.set('Internationalization & Languages', (h.areas.get('Internationalization & Languages') || 0) + 1);
  }
  if (/offline|sync|obf|obz|board/i.test(i.title)) {
    h.areas.set('Communication Boards & Editing', (h.areas.get('Communication Boards & Editing') || 0) + 1);
  }
}

// 4d. Bulk REST comments
let humanIssueCommentsCount = 0;
let humanPrCommentsCount = 0;
let botIssuePrCommentsCount = 0;
for (const c of bulkComments.issueComments) {
  if (!inWin(c.createdAt)) continue;
  if (!c.authorLogin || isBot(c.authorLogin, c.authorType)) {
    botIssuePrCommentsCount++;
    continue;
  }
  const h = ensureHuman(c.authorLogin, c.authorAvatarUrl, c.authorProfileUrl, c.authorAssociation);
  if (prNumberSet.has(c.number)) {
    humanPrCommentsCount++;
    h.prComments++;
    recordActivity(h, c.createdAt, `Commented on PR #${c.number}`);
  } else {
    humanIssueCommentsCount++;
    h.issueComments++;
    recordActivity(h, c.createdAt, `Commented on issue #${c.number}`);
    if (c.number === 89) {
      h.issue89Comments++;
      h.areas.set('Internationalization & Languages', (h.areas.get('Internationalization & Languages') || 0) + 1);
    }
  }
  recordCommunityDay(c.createdAt, 'comments');
}

let humanReviewCommentsCount = 0;
let botReviewCommentsCount = 0;
for (const c of bulkComments.pullReviewComments) {
  if (!inWin(c.createdAt)) continue;
  if (!c.authorLogin || isBot(c.authorLogin, c.authorType)) {
    botReviewCommentsCount++;
    continue;
  }
  humanReviewCommentsCount++;
  const h = ensureHuman(c.authorLogin, c.authorAvatarUrl, c.authorProfileUrl, c.authorAssociation);
  h.reviewComments++;
  if (prAuthorByNumber.get(c.prNumber) !== c.authorLogin) h.reviewCommentsOnOthers++;
  recordActivity(h, c.createdAt, `Reviewed code on PR #${c.prNumber}`);
  recordCommunityDay(c.createdAt, 'comments');
}

// 4e. Releases
const releases2026 = extras.releases
  .filter((r) => !r.draft && inWin(r.publishedAt || r.createdAt))
  .sort((a, b) => Date.parse(a.publishedAt || a.createdAt) - Date.parse(b.publishedAt || b.createdAt));

for (const r of releases2026) {
  if (r.authorLogin && !isBot(r.authorLogin, r.authorType)) {
    const h = ensureHuman(r.authorLogin);
    h.releasesPublished++;
    recordActivity(h, r.publishedAt || r.createdAt, `Published release ${r.tagName}`);
  }
}

// 4f. Discussions in 2026
const discussions2026 = [];
for (const d of extras.discussions) {
  let active = inWin(d.createdAt);
  const participants = new Set();
  if (inWin(d.createdAt) && d.author?.login && !isBot(d.author.login, d.author.__typename)) {
    const h = ensureHuman(d.author.login, d.author.avatarUrl, d.author.url);
    h.discussionsParticipated.push({ number: d.number, title: d.title, url: d.url });
    recordActivity(h, d.createdAt, `Started discussion #${d.number}: ${d.title}`);
    participants.add(d.author.login);
  }
  for (const c of d.comments?.nodes || []) {
    if (inWin(c.createdAt) && c.author?.login && !isBot(c.author.login, c.author.__typename)) {
      active = true;
      const h = ensureHuman(c.author.login, c.author.avatarUrl, c.author.url);
      if (!h.discussionsParticipated.some((x) => x.number === d.number)) {
        h.discussionsParticipated.push({ number: d.number, title: d.title, url: d.url });
      }
      recordActivity(h, c.createdAt, `Replied in discussion #${d.number}`);
      participants.add(c.author.login);
    }
    for (const r of c.replies?.nodes || []) {
      if (inWin(r.createdAt) && r.author?.login && !isBot(r.author.login, r.author.__typename)) {
        active = true;
        const h = ensureHuman(r.author.login, r.author.avatarUrl, r.author.url);
        if (!h.discussionsParticipated.some((x) => x.number === d.number)) {
          h.discussionsParticipated.push({ number: d.number, title: d.title, url: d.url });
        }
        recordActivity(h, r.createdAt, `Replied in discussion #${d.number}`);
        participants.add(r.author.login);
      }
    }
  }
  if (active) {
    discussions2026.push({
      number: d.number,
      title: d.title,
      url: d.url,
      category: d.category?.name || 'General',
      createdAt: toUtcIso(d.createdAt),
      participants: [...participants],
      commentCount: d.comments?.totalCount || 0
    });
  }
}

// ============================================================================
// 5. RHYTHM OF 2026 (Daily calendar, streak, monthly series, stars & forks)
// ============================================================================
const stars2026 = extras.stargazers.filter((s) => inWin(s.starredAt));
const forks2026 = extras.forks.filter((f) => inWin(f.createdAt));

const calendarDays = [];
let activeDays = 0;
let curStreak = 0;
let maxStreak = 0;
let curStreakStart = null;
let maxStreakStart = null;
let maxStreakEnd = null;

for (let dt = new Date('2026-01-01T00:00:00Z'); dt.toISOString().slice(0, 10) <= END_ISO.slice(0, 10); dt.setUTCDate(dt.getUTCDate() + 1)) {
  const key = dt.toISOString().slice(0, 10);
  const entry = dailyMap.get(key) || { date: key, total: 0, commits: 0, prs: 0, issues: 0, reviews: 0, comments: 0 };
  calendarDays.push(entry);
  if (entry.total > 0) {
    activeDays++;
    if (curStreak === 0) curStreakStart = key;
    curStreak++;
    if (curStreak > maxStreak) {
      maxStreak = curStreak;
      maxStreakStart = curStreakStart;
      maxStreakEnd = key;
    }
  } else {
    curStreak = 0;
  }
}

const busiestDay = [...calendarDays].sort((a, b) => b.total - a.total)[0];

// Monthly timeline
const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const monthlySeries = MONTH_LABELS.map((label, idx) => {
  const ym = `2026-${String(idx + 1).padStart(2, '0')}`;
  return {
    month: ym,
    label,
    isPartial: idx === 11 && metadata.isYearToDate,
    commits: 0,
    prsOpened: 0,
    prsMerged: 0,
    issuesOpened: 0,
    issuesResolved: 0,
    reviews: 0,
    comments: 0,
    stars: 0,
    releases: [],
    activeHumans: new Set()
  };
});
const mByYm = new Map(monthlySeries.map((m) => [m.month, m]));

for (const c of humanCommits) {
  const m = mByYm.get(toUtcMonth(c.committerDateUtc));
  if (m) {
    m.commits++;
    if (c.authorLogin) m.activeHumans.add(c.authorLogin);
  }
}
for (const p of humanPrsOpened) {
  const m = mByYm.get(toUtcMonth(p.createdAt));
  if (m) {
    m.prsOpened++;
    m.activeHumans.add(p.author.login);
  }
}
for (const p of humanPrsMerged) {
  const m = mByYm.get(toUtcMonth(p.mergedAt));
  if (m) {
    m.prsMerged++;
    m.activeHumans.add(p.author.login);
  }
}
for (const i of issuesOpened2026) {
  if (!i.author?.login || isBot(i.author.login, i.author.__typename)) continue;
  const m = mByYm.get(toUtcMonth(i.createdAt));
  if (m) {
    m.issuesOpened++;
    m.activeHumans.add(i.author.login);
  }
}
for (const i of issuesResolvedBy2026Work) {
  const m = mByYm.get(toUtcMonth(i.closedAt));
  if (m) m.issuesResolved++;
}
for (const p of prsDeep) {
  for (const r of p.reviews?.nodes || []) {
    if (!inWin(r.submittedAt) || !r.author?.login || isBot(r.author.login, r.author.__typename)) continue;
    const m = mByYm.get(toUtcMonth(r.submittedAt));
    if (m) {
      m.reviews++;
      m.activeHumans.add(r.author.login);
    }
  }
}
for (const c of bulkComments.issueComments) {
  if (!inWin(c.createdAt) || !c.authorLogin || isBot(c.authorLogin, c.authorType)) continue;
  const m = mByYm.get(toUtcMonth(c.createdAt));
  if (m) {
    m.comments++;
    m.activeHumans.add(c.authorLogin);
  }
}
for (const c of bulkComments.pullReviewComments) {
  if (!inWin(c.createdAt) || !c.authorLogin || isBot(c.authorLogin, c.authorType)) continue;
  const m = mByYm.get(toUtcMonth(c.createdAt));
  if (m) {
    m.comments++;
    m.activeHumans.add(c.authorLogin);
  }
}
for (const s of stars2026) {
  const m = mByYm.get(toUtcMonth(s.starredAt));
  if (m) m.stars++;
}
for (const r of releases2026) {
  const m = mByYm.get(toUtcMonth(r.publishedAt || r.createdAt));
  if (m) m.releases.push({ tag: r.tagName, name: r.name, date: toUtcDay(r.publishedAt || r.createdAt), url: r.url });
}

const monthlyFinal = monthlySeries.map((m) => ({
  ...m,
  activeHumans: m.activeHumans.size
}));

const peakStarsMonth = [...monthlyFinal].sort((a, b) => b.stars - a.stars)[0];
const peakPrMonth = [...monthlyFinal].sort((a, b) => b.prsMerged - a.prsMerged)[0];

// ============================================================================
// 6. REACTIONS, FILES, DEPENDENCIES & DEVELOPER TRIVIA
// ============================================================================
const reactionCounts = {};
const addRx = (name, count = 1) => {
  if (!name || !count) return;
  const map = {
    '+1': 'THUMBS_UP',
    '-1': 'THUMBS_DOWN',
    laugh: 'LAUGH',
    hooray: 'HOORAY',
    confused: 'CONFUSED',
    heart: 'HEART',
    rocket: 'ROCKET',
    eyes: 'EYES'
  };
  const norm = map[name] || name;
  reactionCounts[norm] = (reactionCounts[norm] || 0) + count;
};
for (const p of prsDeep) for (const r of p.reactions?.nodes || []) if (inWin(r.createdAt)) addRx(r.content);
for (const i of issuesDeep) for (const r of i.reactions?.nodes || []) if (inWin(r.createdAt)) addRx(r.content);
for (const c of bulkComments.issueComments) {
  if (!inWin(c.createdAt) || !c.reactions) continue;
  for (const k of ['+1', '-1', 'laugh', 'hooray', 'confused', 'heart', 'rocket', 'eyes']) {
    if (c.reactions[k]) addRx(k, c.reactions[k]);
  }
}
for (const c of bulkComments.pullReviewComments) {
  if (!inWin(c.createdAt) || !c.reactions) continue;
  for (const k of ['+1', '-1', 'laugh', 'hooray', 'confused', 'heart', 'rocket', 'eyes']) {
    if (c.reactions[k]) addRx(k, c.reactions[k]);
  }
}

// Most frequently modified production source files (excluding tests, messages, translations, lockfiles)
const filePrTouches = new Map();
const fileCommitTouches = new Map();
for (const p of humanPrsMerged) {
  for (const f of p.files?.nodes || []) {
    if (!f.path.startsWith('src/') || isGeneratedOrLockFile(f.path)) continue;
    if (/\.(test|spec)\.(js|jsx|ts|tsx)$/.test(f.path) || /\.messages\.js$/.test(f.path) || f.path.startsWith('src/translations/')) continue;
    if (!filePrTouches.has(f.path)) filePrTouches.set(f.path, new Set());
    filePrTouches.get(f.path).add(p.number);
  }
}
for (const c of humanCommits) {
  if (c.isMerge) continue;
  for (const f of c.files) {
    if (!f.path.startsWith('src/') || isGeneratedOrLockFile(f.path)) continue;
    if (/\.(test|spec)\.(js|jsx|ts|tsx)$/.test(f.path) || /\.messages\.js$/.test(f.path) || f.path.startsWith('src/translations/')) continue;
    fileCommitTouches.set(f.path, (fileCommitTouches.get(f.path) || 0) + 1);
  }
}
const topModifiedFiles = [...filePrTouches.entries()]
  .map(([path, prSet]) => ({ path, mergedPrs: prSet.size, commits: fileCommitTouches.get(path) || 0 }))
  .sort((a, b) => b.mergedPrs - a.mergedPrs || b.commits - a.commits)
  .slice(0, 8);

// Dependencies evolution (baseline vs cutoff)
const pkgBaseDeps = { ...(localGit.packageBaseline?.dependencies || {}), ...(localGit.packageBaseline?.devDependencies || {}) };
const pkgCutDeps = { ...(localGit.packageCutoff?.dependencies || {}), ...(localGit.packageCutoff?.devDependencies || {}) };
const depsAdded = Object.keys(pkgCutDeps).filter((k) => !(k in pkgBaseDeps)).sort();
const depsRemoved = Object.keys(pkgBaseDeps).filter((k) => !(k in pkgCutDeps)).sort();
const depsUpdated = Object.keys(pkgCutDeps)
  .filter((k) => k in pkgBaseDeps && pkgBaseDeps[k] !== pkgCutDeps[k])
  .sort();

const depUpdateFreq = new Map();
for (const entry of localGit.packageHistory) {
  for (const ch of entry.changes) {
    if (ch.type === 'updated') depUpdateFreq.set(ch.name, (depUpdateFreq.get(ch.name) || 0) + 1);
  }
}
const mostUpdatedDeps = [...depUpdateFreq.entries()]
  .map(([name, updates]) => ({ name, updates }))
  .sort((a, b) => b.updates - a.updates || a.name.localeCompare(b.name))
  .slice(0, 6);

// ============================================================================
// 7. CHAOSS COMMUNITY HEALTH METRICS (Transparent & Candid!)
// ============================================================================
function calcPrFirstResponse(prs) {
  const hrs = [];
  let openNoResponse = 0;
  let closedNoResponse = 0;
  for (const p of prs) {
    const author = p.author.login;
    const times = [];
    for (const c of p.comments?.nodes || []) {
      if (c.author?.login && c.author.login !== author && !isBot(c.author.login, c.author.__typename) && Date.parse(c.createdAt) >= Date.parse(p.createdAt) && Date.parse(c.createdAt) <= END_MS) {
        times.push(Date.parse(c.createdAt));
      }
    }
    for (const r of p.reviews?.nodes || []) {
      if (r.author?.login && r.author.login !== author && !isBot(r.author.login, r.author.__typename) && Date.parse(r.submittedAt) >= Date.parse(p.createdAt) && Date.parse(r.submittedAt) <= END_MS) {
        times.push(Date.parse(r.submittedAt));
      }
    }
    if (p.mergedBy?.login && p.mergedBy.login !== author && !isBot(p.mergedBy.login, p.mergedBy.__typename) && inWin(p.mergedAt)) {
      times.push(Date.parse(p.mergedAt));
    }
    times.sort((a, b) => a - b);
    if (times.length > 0) {
      hrs.push((times[0] - Date.parse(p.createdAt)) / 3600000);
    } else if (p.state === 'OPEN') {
      openNoResponse++;
    } else {
      closedNoResponse++;
    }
  }
  return {
    total: prs.length,
    responded: hrs.length,
    openWithoutResponse: openNoResponse,
    closedWithoutResponse: closedNoResponse,
    medianHours: round1(median(hrs)),
    p25Hours: round1(percentile(hrs, 25)),
    p75Hours: round1(percentile(hrs, 75))
  };
}

function calcIssueFirstResponse(issues) {
  const hrs = [];
  let within24h = 0;
  let within7d = 0;
  for (const i of issues) {
    const author = i.author?.login;
    if (!author || isBot(author, i.author?.__typename)) continue;
    const times = (i.comments?.nodes || [])
      .filter((c) => c.author?.login && c.author.login !== author && !isBot(c.author.login, c.author.__typename) && Date.parse(c.createdAt) >= Date.parse(i.createdAt) && Date.parse(c.createdAt) <= END_MS)
      .map((c) => Date.parse(c.createdAt))
      .sort((a, b) => a - b);
    if (times.length > 0) {
      const h = (times[0] - Date.parse(i.createdAt)) / 3600000;
      hrs.push(h);
      if (h <= 24) within24h++;
      if (h <= 168) within7d++;
    }
  }
  return {
    total: issues.length,
    responded: hrs.length,
    within24h,
    within7d,
    medianHours: round1(median(hrs)),
    p25Hours: round1(percentile(hrs, 25)),
    p75Hours: round1(percentile(hrs, 75))
  };
}

const externalPrsOpened = humanPrsOpened.filter((p) => !CORE_MAINTAINERS.has(p.author.login));
const corePrsOpened = humanPrsOpened.filter((p) => CORE_MAINTAINERS.has(p.author.login));
const externalPrsMerged = humanPrsMerged.filter((p) => !CORE_MAINTAINERS.has(p.author.login));
const corePrsMerged = humanPrsMerged.filter((p) => CORE_MAINTAINERS.has(p.author.login));

const hasFormalPeerReview = (p) =>
  (p.reviews?.nodes || []).some(
    (r) => r.author?.login && r.author.login !== p.author.login && !isBot(r.author.login, r.author.__typename)
  );
const hasAnyPeerTouch = (p) =>
  hasFormalPeerReview(p) ||
  (p.comments?.nodes || []).some((c) => c.author?.login && c.author.login !== p.author.login && !isBot(c.author.login, c.author.__typename)) ||
  (p.mergedBy?.login && p.mergedBy.login !== p.author.login && !isBot(p.mergedBy.login, p.mergedBy.__typename));

const mergeHoursAll = humanPrsMerged.map((p) => (Date.parse(p.mergedAt) - Date.parse(p.createdAt)) / 3600000);
const mergeHoursCore = corePrsMerged.map((p) => (Date.parse(p.mergedAt) - Date.parse(p.createdAt)) / 3600000);
const mergeHoursExternal = externalPrsMerged.map((p) => (Date.parse(p.mergedAt) - Date.parse(p.createdAt)) / 3600000);

const resolvedDurationDaysAll = issuesResolvedBy2026Work.map((i) => (Date.parse(i.closedAt) - Date.parse(i.createdAt)) / 86400000);
const resolvedDurationDaysOpened2026 = issuesResolvedBy2026Work
  .filter((i) => inWin(i.createdAt))
  .map((i) => (Date.parse(i.closedAt) - Date.parse(i.createdAt)) / 86400000);

function calcAbsenceFactor(counts) {
  const sorted = [...counts].filter((n) => n > 0).sort((a, b) => b - a);
  const total = sorted.reduce((s, v) => s + v, 0);
  let acc = 0;
  let factor = 0;
  for (let i = 0; i < sorted.length; i++) {
    acc += sorted[i];
    if (acc >= total * 0.5) {
      factor = i + 1;
      break;
    }
  }
  return {
    factor,
    total,
    top1SharePct: total ? round1((sorted[0] / total) * 100) : 0,
    top2SharePct: total ? round1(((sorted[0] + (sorted[1] || 0)) / total) * 100) : 0,
    top5SharePct: total ? round1((sorted.slice(0, 5).reduce((s, v) => s + v, 0) / total) * 100) : 0
  };
}

const humanPrsClosedIn2026 = prsClosed2026.filter((p) => p.author?.login && !isBot(p.author.login, p.author.__typename));

const externalIssuesOpened = issuesOpened2026.filter(
  (i) => i.author?.login && !isBot(i.author.login, i.author.__typename) && !CORE_MAINTAINERS.has(i.author.login)
);
const humanIssuesOpened = issuesOpened2026.filter(
  (i) => i.author?.login && !isBot(i.author.login, i.author.__typename)
);

const chaoss = {
  contributorAbsenceFactor: {
    mergedHumanPrs: calcAbsenceFactor([...humansMap.values()].map((h) => h.prsMerged.length)),
    humanCommits: calcAbsenceFactor([...humansMap.values()].map((h) => h.commits))
  },
  coreVsExternalMergedPrs: {
    core: corePrsMerged.length,
    external: externalPrsMerged.length,
    externalSharePct: round1((externalPrsMerged.length / humanPrsMerged.length) * 100)
  },
  peerReviewCoverage: {
    totalMergedHumanPrs: humanPrsMerged.length,
    withFormalPeerReview: humanPrsMerged.filter(hasFormalPeerReview).length,
    withFormalPeerReviewPct: round1((humanPrsMerged.filter(hasFormalPeerReview).length / humanPrsMerged.length) * 100),
    withAnyPeerInteraction: humanPrsMerged.filter(hasAnyPeerTouch).length,
    externalFormalPeerReview: externalPrsMerged.filter(hasFormalPeerReview).length,
    externalAnyPeerInteraction: externalPrsMerged.filter(hasAnyPeerTouch).length,
    externalTotal: externalPrsMerged.length,
    coreFormalPeerReview: corePrsMerged.filter(hasFormalPeerReview).length,
    coreTotal: corePrsMerged.length
  },
  timeToMergeHours: {
    allHuman: {
      n: mergeHoursAll.length,
      median: round1(median(mergeHoursAll)),
      p25: round1(percentile(mergeHoursAll, 25)),
      p75: round1(percentile(mergeHoursAll, 75))
    },
    core: { n: mergeHoursCore.length, median: round1(median(mergeHoursCore)) },
    external: { n: mergeHoursExternal.length, median: round1(median(mergeHoursExternal)) }
  },
  timeToFirstHumanResponse: {
    allHumanPrs: calcPrFirstResponse(humanPrsOpened),
    externalPrs: calcPrFirstResponse(externalPrsOpened),
    corePrs: calcPrFirstResponse(corePrsOpened),
    allHumanIssues: calcIssueFirstResponse(humanIssuesOpened),
    externalIssues: calcIssueFirstResponse(externalIssuesOpened)
  },
  changeRequestClosureRatio: {
    humanPrsOpened: humanPrsOpened.length,
    humanPrsClosedOrMerged: humanPrsClosedIn2026.length,
    humanPrsMerged: humanPrsMerged.length,
    ratio: round1(humanPrsClosedIn2026.length / humanPrsOpened.length)
  },
  issueResolutionDays: {
    allResolvedBy2026Work: {
      n: resolvedDurationDaysAll.length,
      median: round1(median(resolvedDurationDaysAll)),
      p25: round1(percentile(resolvedDurationDaysAll, 25)),
      p75: round1(percentile(resolvedDurationDaysAll, 75))
    },
    openedAndResolvedIn2026: {
      n: resolvedDurationDaysOpened2026.length,
      median: round1(median(resolvedDurationDaysOpened2026))
    }
  },
  backlog
};

// ============================================================================
// 8. FINALIZE CONTRIBUTOR PROFILES & HIGHLIGHTS
// ============================================================================
// PRs kept out of public contributor highlights (still counted in totals).
const HIGHLIGHT_EXCLUDED_PRS = new Set([2658]);
// Issues whose title means nothing to a reader ("task #628").
const HIGHLIGHT_EXCLUDED_ISSUES = new Set([2117]);

function buildContributorHighlights(raw) {
  const items = [];
  // Merged PRs first (prioritize largest/most impactful non-trivial)
  const mergedObjs = raw.prsMerged
    .filter((n) => !HIGHLIGHT_EXCLUDED_PRS.has(n))
    .map((n) => prDeepMap.get(n))
    .filter(Boolean)
    .sort((a, b) => (b.comments?.totalCount || 0) + (b.reviews?.totalCount || 0) - ((a.comments?.totalCount || 0) + (a.reviews?.totalCount || 0)));

  for (const p of mergedObjs.slice(0, 4)) {
    items.push({ kind: 'pr_merged', number: p.number, title: p.title, date: toUtcDay(p.mergedAt), url: p.url });
  }
  // Open/other PRs if fewer than 3 highlights
  if (items.length < 3) {
    const otherPrs = raw.prsOpened
      .filter((n) => !raw.prsMerged.includes(n))
      .map((n) => prDeepMap.get(n))
      .filter(Boolean);
    for (const p of otherPrs.slice(0, 3 - items.length)) {
      items.push({ kind: p.state === 'OPEN' ? 'pr_open' : 'pr_closed', number: p.number, title: p.title, date: toUtcDay(p.createdAt), url: p.url });
    }
  }
  // Issues opened
  if (items.length < 4) {
    const issObjs = raw.issuesOpened
      .filter((n) => !HIGHLIGHT_EXCLUDED_ISSUES.has(n))
      .map((n) => issueDeepMap.get(n))
      .filter(Boolean);
    for (const i of issObjs.slice(0, 4 - items.length)) {
      items.push({ kind: 'issue', number: i.number, title: i.title, date: toUtcDay(i.createdAt), url: i.url });
    }
  }
  // Discussions
  for (const d of raw.discussionsParticipated) {
    if (items.length < 4) {
      items.push({ kind: 'discussion', number: d.number, title: d.title, date: raw.firstEventAt?.slice(0, 10) || '2026', url: d.url });
    }
  }
  // #89 Proofreading highlight
  if (raw.issue89Comments > 0 && items.length < 4) {
    items.push({
      kind: 'translation',
      number: 89,
      title: 'Volunteered to proofread translations on #89',
      date: raw.firstEventAt?.slice(0, 10) || '2026',
      url: 'https://github.com/cboard-org/cboard/issues/89'
    });
  }
  return items;
}

// Plain-language summaries shown in place of raw PR titles in the first-PR
// list and personal recaps. Raw titles are engineering records and stay on
// GitHub (every summary still links to its PR); these say what changed for
// people without leading with what used to go wrong.
const PR_SUMMARIES = {
  2149: 'A cleaner Export page with new buttons',
  2244: 'Global Symbols pictures that work offline',
  2435: 'Guided tours that read clearly in dark mode',
  2587: 'Tile sounds saved with the right file type',
  2581: 'Boards stay safe when storage is slow',
  2585: 'Boards stay put when other services fail',
  2583: 'A language dialog that works with keyboards and screen readers',
  2602: 'More reliable ARASAAC symbol imports',
  2603: 'Smoother keyboard navigation in fixed grids',
  2619: 'Security updates for dependencies'
};

function withPrSummary(item) {
  if (!item || item.kind === 'issue') return item;
  const summary = PR_SUMMARIES[item.number];
  return summary ? { ...item, summary } : item;
}

// Highlighted PRs merged to master after release/1.43 branched, so 1.43 does not include them.
// Checked by commit ancestry against qa-v1.43.0-rc.7. Remove each one once a release ships it.
const MERGED_AFTER_1_43 = new Set([2388, 2451, 2472, 2600, 2698, 2710, 2723, 2727, 2729, 2733, 2734, 2756, 2757]);

/** Hand-picked recap (scripts/recap-curated.mjs), with the highlight's title, URL and date taken from GitHub data. */
function buildCuratedRecap(raw) {
  const { login } = raw;
  const entry = RECAP_CURATED[login];
  if (!entry) return null;
  const { number, kind: named = 'pr_merged' } = entry.highlight;
  const isPr = named === 'pr_merged' || named === 'pr';
  const item = (isPr ? prDeepMap : issueDeepMap).get(number);
  // A 'pr' that has since been merged needs a new line: the current one says it was only proposed.
  if (!item || (isPr && (named === 'pr_merged') !== Boolean(item.mergedAt))) {
    throw new Error(`Curated highlight #${number} for ${login} is not a ${named}`);
  }
  const kind = named === 'pr' ? (item.state === 'OPEN' ? 'pr_open' : 'pr_closed') : named;
  // Commenters and translators joined threads that others started, so the thread's own date would mislead.
  const joined = kind === 'translation' || kind === 'comment';
  const date = kind === 'pr_merged' ? item.mergedAt : joined ? raw.firstEventAt : item.createdAt;
  if (entry.stats && entry.stats.length > 4) throw new Error(`Curated recap for ${login} has more than 4 stats`);
  return {
    role: entry.role,
    focus: entry.focus || null,
    stats: entry.stats || null,
    highlight: {
      kind,
      number,
      title: item.title,
      summary: entry.highlight.summary,
      date: toUtcDay(date),
      url: item.url,
      ...(kind === 'pr_merged' && MERGED_AFTER_1_43.has(number) ? { availability: 'Merged, coming after 1.43' } : {})
    }
  };
}

function summarizeEventDesc(desc) {
  if (!desc) return desc;
  const issue = desc.match(/^(.*issue #(\d+)): .*$/);
  if (issue && HIGHLIGHT_EXCLUDED_ISSUES.has(Number(issue[2]))) return issue[1];
  return desc.replace(/^(.*PR #(\d+)): .*$/, (whole, prefix, num) =>
    PR_SUMMARIES[num] ? `${prefix}: ${PR_SUMMARIES[num]}` : whole
  );
}

const contributorsList = [...humansMap.values()]
  .map((raw) => {
    const isFirstEverMergedPr = raw.prsMerged.length > 0 && !preMergedPrAuthors.has(raw.login);

    const topAreas = [...raw.areas.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([name]) => name)
      .slice(0, 4);

    const monthEntries = Object.entries(raw.monthlyActivity).sort((a, b) => b[1] - a[1]);
    const mostActiveMonth = monthEntries.length > 0 ? monthEntries[0][0] : null;

    const roles = [];
    if (raw.prsMerged.length > 0 || raw.commits > 0) roles.push('code');
    else if (raw.prsOpened.length > 0) roles.push('pr');
    // Only reviewing someone else's PR counts as review; replies on your own PR do not.
    if (raw.reviewsSubmitted > 0 || raw.reviewCommentsOnOthers > 0) roles.push('review');
    if (raw.issuesOpened.length > 0) roles.push('issues');
    if (raw.issue89Comments > 0) roles.push('translations');
    if (raw.issueComments > 0 || raw.prComments > 0 || raw.discussionsParticipated.length > 0) roles.push('discussion');

    return {
      login: raw.login,
      avatarUrl: raw.avatarUrl,
      url: raw.url,
      isCoreMaintainer: raw.isCoreMaintainer,
      isFirstTime: !priorContributors.has(raw.login),
      isFirstEverMergedPr,
      roles,
      commits: raw.commits,
      nonMergeCommits: raw.nonMergeCommits,
      prsOpenedCount: raw.prsOpened.length,
      prsMergedCount: raw.prsMerged.length,
      prsMergedNumbers: [...raw.prsMerged].sort((a, b) => a - b),
      prMergesPerformed: raw.prMergesPerformed,
      reviewsSubmitted: raw.reviewsSubmitted,
      distinctPrsReviewed: raw.distinctPrsReviewed.size,
      reviewComments: raw.reviewComments,
      issuesOpenedCount: raw.issuesOpened.length,
      issueComments: raw.issueComments,
      prComments: raw.prComments,
      releasesPublished: raw.releasesPublished,
      issue89Comments: raw.issue89Comments,
      discussionsCount: raw.discussionsParticipated.length,
      activeDaysCount: raw.activeDates.size,
      firstEventDate: raw.firstEventAt ? raw.firstEventAt.slice(0, 10) : null,
      firstEventDesc: summarizeEventDesc(raw.firstEventDesc),
      mostActiveMonth,
      topAreas,
      collaborators: {
        reviewed: [...raw.reviewedAuthors.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([login, count]) => ({ login, count })),
        reviewedBy: [...raw.reviewedBy.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([login, count]) => ({ login, count })),
        mergedBy: [...raw.mergedBy.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([login, count]) => ({ login, count }))
      },
      highlights: buildContributorHighlights(raw).map(withPrSummary),
      recap: buildCuratedRecap(raw)
    };
  })
  .sort((a, b) => a.login.toLowerCase().localeCompare(b.login.toLowerCase()));

const withoutRecap = contributorsList.filter((c) => !c.recap).map((c) => c.login);
if (withoutRecap.length) {
  console.warn(`Needs a hand-written recap in scripts/recap-curated.mjs (${withoutRecap.length}): ${withoutRecap.join(', ')}`);
}

const firstTimeContributorsCount = contributorsList.filter((c) => c.isFirstTime).length;
const returningContributorsCount = contributorsList.filter((c) => !c.isFirstTime).length;
const firstEverMergedPrClass = contributorsList
  .filter((c) => c.isFirstEverMergedPr)
  .sort((a, b) => (a.firstEventDate || '').localeCompare(b.firstEventDate || ''));

const uniqueReviewersCount = contributorsList.filter((c) => c.roles.includes('review')).length;
const uniqueIssueReportersCount = contributorsList.filter((c) => c.issuesOpenedCount > 0).length;
const uniqueCodeAuthorsCount = contributorsList.filter((c) => c.prsMergedCount > 0 || c.commits > 0).length;
const multiRoleContributorsCount = contributorsList.filter((c) => {
  let activeTypes = 0;
  if (c.prsOpenedCount > 0 || c.commits > 0) activeTypes++;
  if (c.roles.includes('review')) activeTypes++;
  if (c.issuesOpenedCount > 0) activeTypes++;
  if (c.issueComments > 0 || c.prComments > 0 || c.discussionsCount > 0) activeTypes++;
  return activeTypes >= 2;
}).length;

// ============================================================================
// 9. GREATEST HITS & CURATED MILESTONES (All verified & directly linked!)
// ============================================================================
const pr2159 = prDeepMap.get(2159);
const pr2581 = prDeepMap.get(2581);
const pr2244 = prDeepMap.get(2244);
const pr2355 = prDeepMap.get(2355);
const iss89 = issueDeepMap.get(89);


// December newcomer wave: first-ever merged PRs that all landed in one short burst.
const waveLogins = new Set(
  firstEverMergedPrClass.map((c) => c.login)
);
const wavePrs = humanPrsMerged
  .filter((p) => waveLogins.has(p.author.login) && p.mergedAt.startsWith('2026-12'))
  .sort((a, b) => a.mergedAt.localeCompare(b.mergedAt));
const waveAuthors = [...new Set(wavePrs.map((p) => p.author.login))];
const waveFirstDay = toUtcDay(wavePrs[0].mergedAt);
const waveLastDay = toUtcDay(wavePrs[wavePrs.length - 1].mergedAt);
const waveDays = Math.round((Date.parse(waveLastDay) - Date.parse(waveFirstDay)) / 86400000) + 1;
const fmtDay = (d) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
// The description below names what these PRs improved; re-check it if the authors change.
const expectedWaveAuthors = [
  'pando-b', 'TafsirFaiyaz', 'Cat441', 'MikeFTV', '1sh22', 'Subhadip-Paul2006',
  'Puneet-S16', 'pranaykhodade1922-dot', 'slvs26', 'Basheer009', 'kalongol', 'jay23606', 'lkienkle11',
  'searchformyusername', 'Yosr-Bejaoui', 'DeepakMeena77', 'mdabydeen', 'eddyflores100-lang', 'FawwazLawal',
  'Abdullah-5603', 'peteti-avinash'
];
if (waveAuthors.length !== expectedWaveAuthors.length || !expectedWaveAuthors.every((a) => waveAuthors.includes(a))) {
  throw new Error(`Newcomer wave copy assumes ${expectedWaveAuthors.join(', ')}; got ${waveAuthors.join(', ')}`);
}
// GitHub ANDs repeated author: filters, so group them with OR.
const waveSearchUrl =
  `https://github.com/cboard-org/cboard/pulls?q=${encodeURIComponent(
    `is:pr is:merged merged:${waveFirstDay}..${waveLastDay} (${waveAuthors.map((a) => `author:${a}`).join(' OR ')})`
  )}`;
const numberWords = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty',
  'twenty-one', 'twenty-two', 'twenty-three', 'twenty-four', 'twenty-five', 'twenty-six', 'twenty-seven', 'twenty-eight', 'twenty-nine', 'thirty'];
const capWord = (n) => { const w = numberWords[n] || String(n); return w[0].toUpperCase() + w.slice(1); };

// Busiest-day quiz fact; the rest of the page does not show it.
const quizBusiestDay = busiestDay;
// Count by each newcomer's earliest merged PR, not their recap highlight (which may be a later PR).
const quizBusiestDayNewcomers = firstEverMergedPrClass.filter((c) => {
  const firstMerge = humanPrsMerged
    .filter((p) => p.author.login === c.login)
    .map((p) => p.mergedAt)
    .sort()[0];
  return firstMerge && toUtcDay(firstMerge) === quizBusiestDay.date;
}).length;
// The answer names who did most of that day's work, so the total doesn't read as a crowd.
const quizBusiestDayTop = (() => {
  const count = (logins) => {
    const by = new Map();
    logins.forEach((l) => by.set(l, (by.get(l) || 0) + 1));
    return [...by.entries()].sort((a, b) => b[1] - a[1])[0];
  };
  const [committer, commits] = count(humanCommits.filter((c) => toUtcDay(c.committerDateUtc) === quizBusiestDay.date).map((c) => c.authorLogin));
  const [opener, prs] = count(humanPrsOpened.filter((p) => toUtcDay(p.createdAt) === quizBusiestDay.date).map((p) => p.author.login));
  if (committer !== opener || commits * 2 <= quizBusiestDay.commits || prs * 2 <= quizBusiestDay.prs) {
    throw new Error(`Quiz q2 copy assumes one person made most commits and PRs that day; got ${committer} (${commits}) and ${opener} (${prs})`);
  }
  return committer;
})();
if (!quizBusiestDay.date.startsWith('2026-12') || quizBusiestDayNewcomers < 2) {
  throw new Error(`Quiz q2 copy assumes a December busiest day with newcomers; got ${quizBusiestDay.date} (${quizBusiestDayNewcomers})`);
}

// Languages volunteers took on in the 2017 thread (#89) during 2026, in the order they joined.
const proofreadLanguages = ['Japanese', 'Hungarian', 'Arabic', 'Brazilian Portuguese', 'Italian', 'Spanish', 'Indonesian'];
const proofreaders = contributorsList.filter((c) => c.issue89Comments > 0 && !c.isCoreMaintainer);
if (proofreaders.length !== proofreadLanguages.length) {
  throw new Error(`Translation copy assumes one volunteer per language; got ${proofreaders.map((c) => c.login).join(', ')}`);
}

const greatestHits = [
  {
    id: 'newcomer-wave',
    award: 'The Newcomer Wave',
    subtitle: '',
    stat: `${waveAuthors.length} newcomers`,
    statLabel: `${wavePrs.length} merged PRs · ${fmtDay(waveFirstDay)}–${fmtDay(waveLastDay).replace(/^[A-Za-z]+ /, '')}`,
    title: `${capWord(waveAuthors.length)} new contributors in ${numberWords[waveDays] || waveDays} days`,
    description:
      `${waveAuthors.map((a) => '@' + a).join(', ').replace(/, ([^,]*)$/, ' and $1')} landed their first Cboard PRs in just ${numberWords[waveDays] || waveDays} days, improving saving, sync, sign-in, symbol downloads, offline pictures, printing, board import, export and deletion, keyboard and screen-reader access, right-to-left layouts, search privacy and the Windows app.`,
    newcomers: waveAuthors.length,
    days: waveDays,
    url: waveSearchUrl,
    primaryLabel: 'See their PRs',
    // Not shown on the hit; it marks #2581 as @MikeFTV's recap highlight.
    secondaryUrl: pr2581.url,
    accent: 'yellow'
  },
  {
    id: 'community-breakthrough',
    award: 'From Idea to Impact',
    subtitle: '',
    stat: 'Asked for it. Then built it.',
    statLabel: '',
    title: 'From requesting a feature to building it',
    description:
      '@eturino asked for Global Symbols pictures to work without a connection (#2243), then built on-device image caching with @RodriSanchez1.',
    url: pr2244.url,
    primaryLabel: 'See how it was built',
    accent: 'sky'
  },
  {
    id: 'nine-year-thread',
    award: 'The 9-Year Thread',
    subtitle: '',
    stat: '9 years later',
    statLabel: '',
    title: 'Volunteers proofreading translations',
    description:
      `${capWord(proofreaders.length)} volunteers joined a 2017 translation thread to proofread ${proofreadLanguages.join(', ').replace(/, ([^,]*)$/, ' and $1')}.`,
    languages: proofreadLanguages,
    url: iss89.url,
    primaryLabel: 'Read the thread',
    accent: 'green'
  },
  {
    id: 'small-but-mighty',
    award: 'Small but Mighty',
    subtitle: '',
    stat: '−1 line',
    statLabel: '',
    title: 'Meeting Google Play’s photo policy',
    description:
      '@martinbedouret dropped a broad photo permission from the Android app, bringing Cboard in line with Google Play’s photo picker policy.',
    url: pr2355.url,
    primaryLabel: 'See the one-line change',
    accent: 'coral'
  },
  {
    id: 'hot-topic-pr',
    award: 'The Hot Topic',
    subtitle: 'Most review rounds on a pull request',
    stat: '26 review rounds',
    statLabel: '@RodriSanchez1 with @magush27 and @tomivm',
    title: 'Cboard Access frontend (#2159)',
    description:
      'Shaped through iterative code reviews from @magush27 and @tomivm before shipping in release 1.41.0.',
    url: pr2159.url,
    accent: 'lavender'
  },
  {
    id: 'peak-starlight',
    award: 'Peak Starlight',
    subtitle: 'Month with the most new GitHub stars',
    stat: `${peakStarsMonth.stars} stars`,
    statLabel: `September 2026 (${round1((peakStarsMonth.stars / stars2026.length) * 100)}% of 2026’s new stars)`,
    title: 'A September surge around Eye Control & offline symbols',
    description:
      'New GitHub stars peaked in September right alongside Eye Control (blink-as-switch), on-device symbol caching, and releases 1.42.2 and 1.42.5.',
    url: 'https://github.com/cboard-org/cboard/stargazers',
    accent: 'lavender'
  }
];

// ============================================================================
// 10. ASSEMBLE FINAL PUBLIC DATASET
// ============================================================================
const dataset = {
  schemaVersion: '1.0.0',
  meta: {
    title: 'Cboard Wrapped 2026',
    tagline: 'Every contribution counts.',
    repository: metadata.repo,
    repositoryUrl: repoMeta.url,
    repositoryCreatedAt: repoMeta.createdAt,
    tenthAnniversaryDate: '2027-02-10',
    year: metadata.year,
    windowStartUtc: START_ISO,
    windowEndUtc: END_ISO,
    extractedAtUtc: metadata.extractedAt,
    isYearToDate: metadata.isYearToDate,
    daysInWindow: calendarDays.length,
    defaultBranch: metadata.defaultBranch,
    snapshotCommitSha: localGit.cutoffOid,
    baselineCommitSha: localGit.baselineOid,
    license: repoMeta.licenseInfo?.spdxId || 'GPL-3.0'
  },
  headline: {
    uniqueHumanContributors: contributorsList.length,
    firstTimeContributors: firstTimeContributorsCount,
    returningContributors: returningContributorsCount,
    firstEverMergedPrContributors: firstEverMergedPrClass.length,
    uniqueCodeAuthors: uniqueCodeAuthorsCount,
    uniqueReviewers: uniqueReviewersCount,
    uniqueIssueReporters: uniqueIssueReportersCount,
    multiRoleContributors: multiRoleContributorsCount,
    humanPrsOpened: humanPrsOpened.length,
    humanPrsMerged: humanPrsMerged.length,
    humanCommits: humanCommits.length,
    humanNonMergeCommits: humanCommits.filter((c) => !c.isMerge).length,
    issuesOpened: humanIssuesOpenedCount,
    issuesClosed: issuesClosed2026.length,
    issuesResolvedBy2026Work: issuesResolvedBy2026Work.length,
    issuesHistoricalHousekeeping: issuesHousekeeping2026.length,
    issuesClosedNotPlannedOrDuplicate: issuesClosedNotPlanned.length,
    humanReviews: humanReviewsCount,
    humanCommentsTotal: humanIssueCommentsCount + humanPrCommentsCount + humanReviewCommentsCount,
    humanIssueComments: humanIssueCommentsCount,
    humanPrComments: humanPrCommentsCount,
    humanInlineReviewComments: humanReviewCommentsCount,
    releasesPublished: releases2026.length,
    discussionsActive: discussions2026.length,
    newStars: stars2026.length,
    totalStars: repoMeta.stargazerCount,
    newPublicForksExisting: forks2026.length,
    totalPublicForksExisting: extras.forks.length,
    botsExcluded: {
      prsOpened: botPrsOpened.length,
      prsMerged: botPrsMerged.length,
      commits: botCommits.length,
      reviews: botReviewsCount,
      comments: botIssuePrCommentsCount + botReviewCommentsCount
    }
  },
  rhythm: {
    totalDaysInWindow: calendarDays.length,
    activeHumanDays: activeDays,
    activeHumanDaysPct: round1((activeDays / calendarDays.length) * 100),
    longestCommunityStreak: {
      days: maxStreak,
      startDate: maxStreakStart,
      endDate: maxStreakEnd
    },
    busiestDay: {
      date: busiestDay.date,
      totalEvents: busiestDay.total,
      commits: busiestDay.commits,
      prs: busiestDay.prs,
      issues: busiestDay.issues,
      reviews: busiestDay.reviews,
      comments: busiestDay.comments
    },
    peakMonthByMergedPrs: { month: peakPrMonth.month, label: peakPrMonth.label, count: peakPrMonth.prsMerged },
    peakMonthByStars: { month: peakStarsMonth.month, label: peakStarsMonth.label, count: peakStarsMonth.stars },
    monthly: monthlyFinal,
    calendarDays,
    releases: releases2026.map((r) => ({
      tag: r.tagName,
      name: r.name,
      date: toUtcDay(r.publishedAt || r.createdAt),
      author: r.authorLogin,
      url: r.url
    }))
  },
  workBreakdown: {
    totalMergedHumanPrs: humanPrsMerged.length,
    byChangeType: Object.entries(changeTypeCounts)
      .map(([name, count]) => ({ name, count, pct: round1((count / humanPrsMerged.length) * 100) }))
      .sort((a, b) => b.count - a.count),
    byProductArea: Object.entries(productAreaCounts)
      .map(([name, count]) => ({ name, count, pct: round1((count / humanPrsMerged.length) * 100) }))
      .sort((a, b) => b.count - a.count)
  },
  missionHighlights: [
    {
      id: 'eye-control',
      category: 'Assistive Access',
      title: 'Blink to speak',
      benefit:
        'Select symbols by blinking at a regular camera as Cboard scans through the board. Available on the web and Android.',
      contributors: ['martinbedouret'],
      links: [
        { label: 'PR #2330', url: 'https://github.com/cboard-org/cboard/pull/2330' },
        { label: 'PR #2335', url: 'https://github.com/cboard-org/cboard/pull/2335' },
        { label: 'PR #2333', url: 'https://github.com/cboard-org/cboard/pull/2333' }
      ],
      accent: 'lavender'
    },
    {
      id: 'offline-resilience',
      category: 'Storage & Offline',
      title: 'Symbols that work offline',
      benefit:
        'Global Symbols already loaded on your boards now show without an internet connection, and Cboard can store many more boards and pictures.',
      contributors: ['eturino', 'RodriSanchez1', 'MikeFTV', 'shayc'],
      links: [
        { label: 'PR #2102', url: 'https://github.com/cboard-org/cboard/pull/2102' },
        { label: 'PR #2244', url: 'https://github.com/cboard-org/cboard/pull/2244' },
        { label: 'PR #2581', url: 'https://github.com/cboard-org/cboard/pull/2581' }
      ],
      accent: 'sky'
    },
    {
      id: 'board-sync',
      category: 'Board Sync',
      title: 'Your boards across devices',
      benefit:
        'Signed-in users can edit a board on one device and find their changes on another. A sync indicator shows the current status.',
      contributors: ['RodriSanchez1', 'magush27', 'tomivm', 'Subhadip-Paul2006'],
      links: [
        { label: 'PR #2114', url: 'https://github.com/cboard-org/cboard/pull/2114' },
        { label: 'PR #2101', url: 'https://github.com/cboard-org/cboard/pull/2101' },
        { label: 'PR #2214', url: 'https://github.com/cboard-org/cboard/pull/2214' }
      ],
      accent: 'yellow'
    },
    {
      id: 'caregiver-boards',
      category: 'Communication Boards',
      title: 'PIN lock and board dashboard',
      benefit:
        'Caregivers can lock editing behind a PIN and manage every board from one new dashboard, and Cboard Symbols joins as a fourth symbol library.',
      contributors: ['magush27', 'RodriSanchez1', 'tomivm', 'shayc'],
      links: [
        { label: 'PR #2133', url: 'https://github.com/cboard-org/cboard/pull/2133' },
        { label: 'PR #2293', url: 'https://github.com/cboard-org/cboard/pull/2293' },
        { label: 'PR #2147', url: 'https://github.com/cboard-org/cboard/pull/2147' },
        { label: 'PR #2664', url: 'https://github.com/cboard-org/cboard/pull/2664' }
      ],
      accent: 'yellow'
    },
    {
      id: 'a11y-details',
      category: 'Accessibility Craft',
      title: 'Accessibility details',
      benefit:
        'Guided tours read clearly in dark mode, language dialogs work smoothly with keyboards and screen readers, arrow keys move cleanly across fixed grids, and board navigation buttons show keyboard focus and have names screen readers can announce.',
      contributors: ['ctalegre', 'TafsirFaiyaz', '1sh22', 'DeepakMeena77', 'Subhadip-Paul2006', 'hectoritr'],
      links: [
        { label: 'PR #2435', url: 'https://github.com/cboard-org/cboard/pull/2435' },
        { label: 'PR #2583', url: 'https://github.com/cboard-org/cboard/pull/2583' },
        { label: 'PR #2603', url: 'https://github.com/cboard-org/cboard/pull/2603' },
        { label: 'PR #2597', url: 'https://github.com/cboard-org/cboard/pull/2597' },
        { label: 'PR #2451', url: 'https://github.com/cboard-org/cboard/pull/2451' }
      ],
      accent: 'coral'
    },
    {
      id: 'backups-and-platforms',
      category: 'Portability & Native Apps',
      title: 'Backups that keep every picture',
      benefit:
        'OpenBoard (.obz) backups now carry every tile image between web, Android, iOS, and Windows, and the installed apps feel steadier, from on-screen keyboards to Google Play’s photo picker.',
      contributors: ['shayc', 'paytida', 'yasiraj', 'martinbedouret', 'tomivm', 'emjlinn'],
      links: [
        { label: 'PR #2667', url: 'https://github.com/cboard-org/cboard/pull/2667' },
        { label: 'PR #2322', url: 'https://github.com/cboard-org/cboard/pull/2322' },
        { label: 'PR #2344', url: 'https://github.com/cboard-org/cboard/pull/2344' },
        { label: 'PR #2355', url: 'https://github.com/cboard-org/cboard/pull/2355' }
      ],
      accent: 'sky'
    }
  ],
  invisibleWork: {
    treeComparison: localGit.treeComparison,
    dependencies: {
      addedCount: depsAdded.length,
      removedCount: depsRemoved.length,
      updatedCount: depsUpdated.length,
      added: depsAdded,
      removed: depsRemoved,
      mostUpdated: mostUpdatedDeps
    },
    milestones: [
      {
        title: 'Retired Enzyme and snapshot testing',
        detail: 'Component tests now use React Testing Library, and lint rules keep their assertions meaningful.',
        links: [
          { label: '#2578', url: 'https://github.com/cboard-org/cboard/pull/2578' },
          { label: '#2580', url: 'https://github.com/cboard-org/cboard/pull/2580' },
          { label: '#2625', url: 'https://github.com/cboard-org/cboard/pull/2625' }
        ]
      },
      {
        title: 'Modernized developer tooling',
        detail: 'Moved from Yarn v1 to npm on Node.js 26 LTS, with Prettier 3 formatting the whole codebase.',
        links: [
          { label: '#2312', url: 'https://github.com/cboard-org/cboard/pull/2312' },
          { label: '#2316', url: 'https://github.com/cboard-org/cboard/pull/2316' },
          { label: '#2589', url: 'https://github.com/cboard-org/cboard/pull/2589' }
        ]
      },
      {
        title: 'More checks on every PR',
        detail: 'Every PR now runs a production build and a translation-key check, and contributors get templates and clearer guides.',
        links: [
          { label: '#2539', url: 'https://github.com/cboard-org/cboard/pull/2539' },
          { label: '#2675', url: 'https://github.com/cboard-org/cboard/pull/2675' },
          { label: '#2544', url: 'https://github.com/cboard-org/cboard/pull/2544' }
        ]
      },
      {
        title: 'Cleaned up unused code',
        detail: 'Removed unused code, old docs, duplicate tests and dependencies the app no longer needs.',
        links: [
          { label: '#2609', url: 'https://github.com/cboard-org/cboard/pull/2609' },
          { label: '#2677', url: 'https://github.com/cboard-org/cboard/pull/2677' },
          { label: '#2653', url: 'https://github.com/cboard-org/cboard/pull/2653' }
        ]
      }
    ]
  },
  greatestHits,
  trivia: {
    mostModifiedFiles: topModifiedFiles,
    mostUpdatedDeps,
    reactions: Object.entries(reactionCounts)
      .map(([type, count]) => ({ type, count }))
      .sort((a, b) => b.count - a.count),
    totalReactions: Object.values(reactionCounts).reduce((s, v) => s + v, 0),
    largestNonRevertCleanups: [
      { number: 2609, title: 'Remove redundant/no-op tests and merge duplicates', netLines: -622, author: 'shayc', url: 'https://github.com/cboard-org/cboard/pull/2609' },
      { number: 2552, title: 'Retire stale root docs and fix README/CONTRIBUTING facts', netLines: -405, author: 'shayc', url: 'https://github.com/cboard-org/cboard/pull/2552' },
      { number: 2677, title: 'Delete dead code in Board and API files', netLines: -252, author: 'shayc', url: 'https://github.com/cboard-org/cboard/pull/2677' }
    ],
    quiz: [
      {
        id: 'q1',
        question: 'Who made Global Symbols work offline?',
        options: [
          { id: 'a', label: 'The core team on its own' },
          { id: 'b', label: 'The person who asked for it' },
          { id: 'c', label: 'A company partner' },
          { id: 'd', label: 'A translation volunteer' }
        ],
        correctId: 'b',
        explanation: '@eturino asked for offline symbols, then built them with @RodriSanchez1. It was their first merged Cboard PR.',
        linkLabel: 'See the PR',
        linkUrl: 'https://github.com/cboard-org/cboard/pull/2244'
      },
      {
        id: 'q2',
        question: 'How much GitHub activity did Cboard see on its busiest day of 2026?',
        options: [
          { id: 'a', label: '30' },
          { id: 'b', label: '60' },
          { id: 'c', label: String(quizBusiestDay.total) },
          { id: 'd', label: '300' }
        ],
        correctId: 'c',
        explanation: `On ${fmtDay(quizBusiestDay.date).replace(/^Dec /, 'December ')} there were ${quizBusiestDay.commits} commits and ${quizBusiestDay.prs} pull requests, most of them by @${quizBusiestDayTop}, plus reviews, comments and issues. ${capWord(quizBusiestDayNewcomers)} newcomers had their first PR merged that day.`,
        linkLabel: 'See the activity calendar',
        linkUrl: '#rhythm'
      },
      {
        id: 'q3',
        question: 'How many lines of code did Cboard remove to meet Google Play’s photo permission rules?',
        options: [
          { id: 'a', label: '1 line' },
          { id: 'b', label: '12 lines' },
          { id: 'c', label: '140 lines' },
          { id: 'd', label: '900 lines' }
        ],
        correctId: 'a',
        explanation: '@martinbedouret removed a single line to drop an unnecessary Android photo permission.',
        linkLabel: 'See the one-line change',
        linkUrl: 'https://github.com/cboard-org/cboard/pull/2355'
      },
      {
        id: 'q4',
        question: 'How many people got their first Cboard PR merged in 2026?',
        options: [
          { id: 'a', label: '3 people' },
          { id: 'b', label: '9 people' },
          { id: 'c', label: `${firstEverMergedPrClass.length} people` },
          { id: 'd', label: '40 people' }
        ],
        correctId: 'c',
        explanation: `${capWord(waveAuthors.length)} of them had a PR merged between ${fmtDay(waveFirstDay).replace(/^Dec /, 'December ')} and ${fmtDay(waveLastDay).replace(/^Dec /, '')}.`,
        linkLabel: 'See the first merged PRs',
        linkUrl: '#recognition'
      }
    ]
  },
  recognition: {
    firstEverMergedPrClass: firstEverMergedPrClass.map((c) => ({
      login: c.login,
      avatarUrl: c.avatarUrl,
      url: c.url,
      prsMergedCount: c.prsMergedCount,
      firstMergedPr: c.recap?.highlight || c.highlights.find((h) => h.kind === 'pr_merged') || c.highlights[0] || null
    }))
  },
  chaoss,
  contributors: contributorsList
};

mkdirSync(DATA_DIR, { recursive: true });
writeFileSync(resolve(DATA_DIR, 'wrapped-2026.json'), JSON.stringify(dataset, null, 2) + '\n', 'utf8');

// Also write an ES module wrapper / data bundle or let the app load data/wrapped-2026.json via fetch
// Plus save a concise audit summary for independent verification
const audit = {
  generatedAtUtc: new Date().toISOString(),
  window: { start: START_ISO, end: END_ISO },
  headline: dataset.headline,
  chaoss: dataset.chaoss,
  workBreakdown: dataset.workBreakdown,
  firstEverMergedPrClass: dataset.recognition.firstEverMergedPrClass.map((c) => c.login)
};
writeFileSync(resolve(DATA_DIR, 'discovery-audit.json'), JSON.stringify(audit, null, 2) + '\n', 'utf8');

console.log('Built data/wrapped-2026.json successfully!');
console.log(JSON.stringify(audit.headline, null, 2));
console.log('\nChange types:', dataset.workBreakdown.byChangeType);
console.log('\nProduct areas:', dataset.workBreakdown.byProductArea);
