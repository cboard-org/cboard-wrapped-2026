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

// Issues closed with stateReason=COMPLETED during the Dec 11, 2026 backlog triage
// whose closing comments explicitly document that they had already been resolved in prior years (2020-2025).
const HISTORICAL_HOUSEKEEPING_ISSUES = new Set([
  758,  // Done in #757 (2020)
  1296, // Norwegian already in app
  1337, // Shipped in #1348 (2023)
  1461, // Moved to Firebase plugin in 2023
  1579, // Macedonian RHVoice already on Google Play
  1580, // Macedonian voice already downloadable in Settings
  1810, // Fixed by #1831 (2025)
  1843  // Rebuilt dialog already has clear button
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
const pre2026LastDate = new Map();
const notePre2026 = (login, iso) => {
  if (!login || !beforeWin(iso)) return;
  const utc = toUtcIso(iso);
  const cur = pre2026LastDate.get(login);
  if (!cur || utc > cur) pre2026LastDate.set(login, utc);
};

for (const p of prIndex) {
  if (beforeWin(p.createdAt)) notePre2026(p.author?.login, p.createdAt);
  if (beforeWin(p.mergedAt)) notePre2026(p.author?.login, p.mergedAt);
  if (beforeWin(p.mergedAt)) notePre2026(p.mergedBy?.login, p.mergedAt);
}
for (const i of issueIndex) {
  if (beforeWin(i.createdAt)) notePre2026(i.author?.login, i.createdAt);
}
for (const p of prsDeep) {
  for (const c of p.comments?.nodes || []) if (beforeWin(c.createdAt)) notePre2026(c.author?.login, c.createdAt);
  for (const r of p.reviews?.nodes || []) if (beforeWin(r.submittedAt)) notePre2026(r.author?.login, r.submittedAt);
}
for (const i of issuesDeep) {
  for (const c of i.comments?.nodes || []) if (beforeWin(c.createdAt)) notePre2026(c.author?.login, c.createdAt);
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
    humanReviewsCount++;
    const rev = ensureHuman(r.author.login, r.author.avatarUrl, r.author.url, r.authorAssociation);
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

for (let dt = new Date('2026-01-01T00:00:00Z'); dt <= new Date('2026-12-15T00:00:00Z'); dt.setUTCDate(dt.getUTCDate() + 1)) {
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
// 8. FINALIZE CONTRIBUTOR PROFILES (with evidence-based themes & highlights)
// ============================================================================
function inferContributorTheme(c) {
  if (c.isCoreMaintainer) {
    if (c.login === 'shayc') return 'Modernization & Quality Architect';
    if (c.login === 'RodriSanchez1') return 'Sync & Board Systems Lead';
    if (c.login === 'martinbedouret') return 'Assistive Access & Release Steward';
    if (c.login === 'tomivm') return 'Core Architecture & Review Partner';
    if (c.login === 'magush27') return 'Product Craft & Reliability Builder';
  }
  if (c.isFirstEverMergedPr) {
    if (c.prsMergedCount >= 3) return 'Breakout Open-Source Contributor';
    if (c.topAreas.includes('Accessibility & Assistive Input')) return 'Accessibility Fix Pioneer';
    if (c.topAreas.includes('Offline, Storage & Sync')) return 'Offline Reliability Builder';
    return 'First-Time Merged PR Milestone';
  }
  if (c.issue89Comments > 0) return 'Translation Proofreader';
  if (c.reviewsSubmitted > 0) return 'Community Code Reviewer';
  if (c.prsOpenedCount > 0 && c.issuesOpenedCount > 0) return 'Bug Reporter & Patch Author';
  if (c.prsOpenedCount > 0) return 'Open-Source Patch Contributor';
  if (c.issuesOpenedCount > 0) return 'Community Bug & Idea Reporter';
  return 'Community Discussion Participant';
}

function buildContributorHighlights(raw) {
  const items = [];
  // Merged PRs first (prioritize largest/most impactful non-trivial)
  const mergedObjs = raw.prsMerged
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
    const issObjs = raw.issuesOpened.map((n) => issueDeepMap.get(n)).filter(Boolean);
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

const contributorsList = [...humansMap.values()]
  .map((raw) => {
    const priorLastDate = pre2026LastDate.get(raw.login) || null;
    const isFirstTime = !priorLastDate;
    const isFirstEverMergedPr = raw.prsMerged.length > 0 && !preMergedPrAuthors.has(raw.login);
    const absenceDays =
      priorLastDate && raw.firstEventAt
        ? Math.round((Date.parse(raw.firstEventAt) - Date.parse(priorLastDate)) / 86400000)
        : null;

    const topAreas = [...raw.areas.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([name]) => name)
      .slice(0, 4);

    const monthEntries = Object.entries(raw.monthlyActivity).sort((a, b) => b[1] - a[1]);
    const mostActiveMonth = monthEntries.length > 0 ? monthEntries[0][0] : null;

    const roles = [];
    if (raw.prsMerged.length > 0 || raw.commits > 0) roles.push('code');
    else if (raw.prsOpened.length > 0) roles.push('pr');
    if (raw.reviewsSubmitted > 0 || raw.reviewComments > 0) roles.push('review');
    if (raw.issuesOpened.length > 0) roles.push('issues');
    if (raw.issue89Comments > 0) roles.push('translations');
    if (raw.issueComments > 0 || raw.prComments > 0 || raw.discussionsParticipated.length > 0) roles.push('discussion');

    const profile = {
      login: raw.login,
      avatarUrl: raw.avatarUrl,
      url: raw.url,
      isCoreMaintainer: raw.isCoreMaintainer,
      isFirstTime,
      isFirstEverMergedPr,
      priorLastContributionDate: priorLastDate ? priorLastDate.slice(0, 10) : null,
      returningAbsenceDays: absenceDays,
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
      firstEventDesc: raw.firstEventDesc,
      mostActiveMonth,
      topAreas,
      collaborators: {
        reviewed: [...raw.reviewedAuthors.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([login, count]) => ({ login, count })),
        reviewedBy: [...raw.reviewedBy.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([login, count]) => ({ login, count })),
        mergedBy: [...raw.mergedBy.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([login, count]) => ({ login, count }))
      },
      highlights: buildContributorHighlights(raw)
    };
    profile.theme = inferContributorTheme(profile);
    return profile;
  })
  .sort((a, b) => a.login.toLowerCase().localeCompare(b.login.toLowerCase()));

const firstTimeContributorsCount = contributorsList.filter((c) => c.isFirstTime).length;
const returningContributorsCount = contributorsList.filter((c) => !c.isFirstTime).length;
const firstEverMergedPrClass = contributorsList
  .filter((c) => c.isFirstEverMergedPr)
  .sort((a, b) => (a.firstEventDate || '').localeCompare(b.firstEventDate || ''));

const uniqueReviewersCount = contributorsList.filter((c) => c.reviewsSubmitted > 0 || c.reviewComments > 0).length;
const uniqueIssueReportersCount = contributorsList.filter((c) => c.issuesOpenedCount > 0).length;
const uniqueCodeAuthorsCount = contributorsList.filter((c) => c.prsMergedCount > 0 || c.commits > 0).length;
const multiRoleContributorsCount = contributorsList.filter((c) => {
  let activeTypes = 0;
  if (c.prsOpenedCount > 0 || c.commits > 0) activeTypes++;
  if (c.reviewsSubmitted > 0 || c.reviewComments > 0) activeTypes++;
  if (c.issuesOpenedCount > 0) activeTypes++;
  if (c.issueComments > 0 || c.prComments > 0 || c.discussionsCount > 0) activeTypes++;
  return activeTypes >= 2;
}).length;

// ============================================================================
// 9. GREATEST HITS & CURATED MILESTONES (All verified & directly linked!)
// ============================================================================
const pr2159 = prDeepMap.get(2159);
const pr2293 = prDeepMap.get(2293);
const pr2244 = prDeepMap.get(2244);
const pr2355 = prDeepMap.get(2355);
const pr2644 = prDeepMap.get(2644);
const pr2667 = prDeepMap.get(2667);
const iss707 = issueDeepMap.get(707);
const iss1004 = issueDeepMap.get(1004);
const iss89 = issueDeepMap.get(89);

const iss707AgeDays = Math.round((Date.parse(iss707.closedAt) - Date.parse(iss707.createdAt)) / 86400000);
const iss1004AgeDays = Math.round((Date.parse(iss1004.closedAt) - Date.parse(iss1004.createdAt)) / 86400000);

const greatestHits = [
  {
    id: 'better-late-than-never',
    award: 'Better Late Than Never',
    subtitle: 'Oldest issue genuinely resolved by 2026 code',
    stat: `${iss707AgeDays.toLocaleString('en-US')} days`,
    statLabel: '6 years, 6 months from report to fix',
    title: 'OBZ backups finally preserve every tile image (#707)',
    description:
      'Reported May 31, 2020 and resolved Dec 15, 2026 via PR #2667, ensuring OpenBoard (.obz) backups keep each image with consistent paths across web, iOS, and Android. Honorable mention: dark-mode guided tours (#1004, 1,936 days) solved by first-time contributor @ctalegre.',
    url: iss707.url,
    secondaryUrl: pr2667.url,
    secondaryLabel: 'View fix PR #2667',
    accent: 'yellow'
  },
  {
    id: 'hot-topic-pr',
    award: 'The Hot Topic',
    subtitle: 'Most discussed pull request of 2026',
    stat: '35 comments',
    statLabel: '31 inline code comments · 26 review rounds',
    title: 'Cboard Access frontend (#2159)',
    description:
      'Authored by @RodriSanchez1 with deep, iterative code reviews from @magush27 and @tomivm before shipping in release 1.41.0.',
    url: pr2159.url,
    accent: 'lavender'
  },
  {
    id: 'team-effort',
    award: 'The Team Effort',
    subtitle: 'Most distinct human participants on a PR',
    stat: '4 humans',
    statLabel: '@RodriSanchez1, @magush27, @shayc, @tomivm',
    title: 'Communicator Board Management Dashboard (#2293)',
    description:
      'Rebuilt Cboard’s communicator builder into a cleaner board management dashboard, backed by dedicated end-to-end Playwright coverage.',
    url: pr2293.url,
    accent: 'sky'
  },
  {
    id: 'nine-year-thread',
    award: 'The 9-Year Thread',
    subtitle: 'Most discussed issue of 2026',
    stat: '17 comments',
    statLabel: '7 participants · opened Oct 11, 2017',
    title: 'Global volunteers proofreading translations (#89)',
    description:
      'Five native speakers stepped up on Cboard’s 2017 translation thread to proofread Japanese, Hungarian, Arabic (470/825 strings refined), Brazilian Portuguese, and Italian on Crowdin.',
    url: iss89.url,
    accent: 'green'
  },
  {
    id: 'small-but-mighty',
    award: 'Small but Mighty',
    subtitle: 'Smallest merged PR with outsized real-world impact',
    stat: '−1 line',
    statLabel: '+0 / −1 across 1 file · @martinbedouret',
    title: 'Keeping Cboard compliant on Google Play (#2355)',
    description:
      'Deleting a single line stopped requesting READ_MEDIA_IMAGES on Android to comply with Google Play’s photo picker policy.',
    url: pr2355.url,
    accent: 'coral'
  },
  {
    id: 'community-breakthrough',
    award: 'Community Breakthrough',
    subtitle: 'Standout first-time contributor feature',
    stat: '+947 lines',
    statLabel: '11 files · 17 comments · @eturino',
    title: 'On-device caching for remote symbol images (#2244)',
    description:
      'First-time contributor @eturino reported offline Global Symbols missing (#2243), then built and landed full IndexedDB media caching with @RodriSanchez1 and @shayc.',
    url: pr2244.url,
    accent: 'sky'
  },
  {
    id: 'wait-why-mongoose',
    award: 'Plot Twist of the Year',
    subtitle: 'Unexpected dependency eviction',
    stat: '−1 package',
    statLabel: 'chore(deps): remove mongoose (#2644)',
    title: 'Evicting MongoDB’s ODM from a client-side PWA',
    description:
      'In a single-line cleanup during December’s modernization pass, @shayc deleted mongoose — a Node.js MongoDB ODM — from Cboard’s browser application dependencies.',
    url: pr2644.url,
    accent: 'yellow'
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
      title: 'Blink to Speak: Eye Control & Row Scanning',
      benefit:
        'People who cannot use touchscreens or physical switches can now trigger switch scanning by blinking into a standard camera via MediaPipe Vision — including inside the Android, iOS, and Windows apps.',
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
      category: 'Offline Reliability',
      title: 'Boards & Symbols That Stay Available Offline',
      benefit:
        'Migrated board storage from size-limited localStorage to IndexedDB (solving a 2.6-year quota issue), cached remote Global Symbols images on-device, and prevented slow or failed storage reads from wiping boards.',
      contributors: ['RodriSanchez1', 'eturino', 'MikeFTV', 'shayc'],
      links: [
        { label: 'PR #2102', url: 'https://github.com/cboard-org/cboard/pull/2102' },
        { label: 'PR #2244', url: 'https://github.com/cboard-org/cboard/pull/2244' },
        { label: 'PR #2581', url: 'https://github.com/cboard-org/cboard/pull/2581' }
      ],
      accent: 'sky'
    },
    {
      id: 'spoken-privacy',
      category: 'Privacy & Safety',
      title: 'Keeping Spoken Words Private',
      benefit:
        'Stopped analytics events from transmitting the words AAC users choose and speak, and prevented third-party HTTP 403 errors from unexpectedly logging communicators out mid-session.',
      contributors: ['shayc', 'pando-b'],
      links: [
        { label: 'PR #2658', url: 'https://github.com/cboard-org/cboard/pull/2658' },
        { label: 'PR #2585', url: 'https://github.com/cboard-org/cboard/pull/2585' }
      ],
      accent: 'green'
    },
    {
      id: 'caregiver-boards',
      category: 'Communication Boards',
      title: 'PIN Lock, Board Dashboard & Crash Protection',
      benefit:
        'Added PIN protection to lock communicator editing, rebuilt the communicator builder into a board management dashboard, introduced Cboard Symbols as a 4th provider, and added a root error boundary to prevent white screens.',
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
      title: 'Dark-Mode Tours, Keyboard Safety & a 7-Point WCAG Audit',
      benefit:
        'Made guided tours legible in dark mode, fixed Escape-key crashes and missing ARIA labels in language dialogs, repaired fixed-grid arrow-key navigation, and cataloged 7 specific WCAG improvements for 2027.',
      contributors: ['ctalegre', 'TafsirFaiyaz', '1sh22', 'hectoritr'],
      links: [
        { label: 'PR #2435', url: 'https://github.com/cboard-org/cboard/pull/2435' },
        { label: 'PR #2583', url: 'https://github.com/cboard-org/cboard/pull/2583' },
        { label: 'PR #2603', url: 'https://github.com/cboard-org/cboard/pull/2603' },
        { label: 'Issue #2437', url: 'https://github.com/cboard-org/cboard/issues/2437' }
      ],
      accent: 'coral'
    },
    {
      id: 'backups-and-platforms',
      category: 'Portability & Native Apps',
      title: 'Reliable OBZ Backups & Packaged App Stability',
      benefit:
        'Fixed 6.5-year-old OpenBoard (.obz) image export/restore across platforms, stabilized file:// routing and images on Android/iOS/Windows, fixed Android keyboard resizing, and complied with Google Play’s photo picker rules.',
      contributors: ['shayc', 'martinbedouret', 'tomivm', 'emjlinn'],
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
        title: 'Retired Enzyme & Snapshot Testing',
        detail: 'Ported component tests to React Testing Library, removed Enzyme, react-test-renderer, and jest-mock-axios, and added ESLint rules enforcing real assertions.',
        links: [
          { label: '#2578', url: 'https://github.com/cboard-org/cboard/pull/2578' },
          { label: '#2580', url: 'https://github.com/cboard-org/cboard/pull/2580' },
          { label: '#2625', url: 'https://github.com/cboard-org/cboard/pull/2625' }
        ]
      },
      {
        title: 'Modernized Runtime, Package Manager & Formatter',
        detail: 'Replaced Yarn v1 with npm, upgraded Node.js to 26 LTS, adopted Prettier 3 with a clean .git-blame-ignore-revs baseline, and upgraded Playwright.',
        links: [
          { label: '#2312', url: 'https://github.com/cboard-org/cboard/pull/2312' },
          { label: '#2316', url: 'https://github.com/cboard-org/cboard/pull/2316' },
          { label: '#2589', url: 'https://github.com/cboard-org/cboard/pull/2589' }
        ]
      },
      {
        title: 'Stronger CI & Contributor Guardrails',
        detail: 'Added PR production build checks, i18n message key verification in CI, SECURITY.md, issue/PR templates, sync architecture docs, and AGENTS.md.',
        links: [
          { label: '#2539', url: 'https://github.com/cboard-org/cboard/pull/2539' },
          { label: '#2675', url: 'https://github.com/cboard-org/cboard/pull/2675' },
          { label: '#2544', url: 'https://github.com/cboard-org/cboard/pull/2544' }
        ]
      },
      {
        title: 'Deleted Dead Code & Stale Artifacts',
        detail: 'Removed unused files, exports, scripts, stale root docs, no-op tests (-622 net lines in #2609), dead Board/API code (-252 net lines in #2677), and mongoose.',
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
        question: 'Which production source file appeared in the most merged PRs during 2026?',
        options: [
          { id: 'a', label: 'src/components/Board/Board.actions.js' },
          { id: 'b', label: 'src/providers/SpeechProvider/tts.js' },
          { id: 'c', label: 'src/components/App/App.container.js' },
          { id: 'd', label: 'src/api/api.js' }
        ],
        correctId: 'a',
        explanation: 'Board.actions.js was modified in 25 merged PRs (and 74 non-merge commits!) as Cboard built its offline-first sync engine and board management updates.',
        linkLabel: 'View Board.actions.js',
        linkUrl: 'https://github.com/cboard-org/cboard/blob/master/src/components/Board/Board.actions.js'
      },
      {
        id: 'q2',
        question: 'How old was the oldest bug genuinely fixed by 2026 code?',
        options: [
          { id: 'a', label: '1 year, 4 months (480 days)' },
          { id: 'b', label: '3 years, 2 months (1,150 days)' },
          { id: 'c', label: '6 years, 6 months (2,389 days)' },
          { id: 'd', label: '8 years, 1 month (2,950 days)' }
        ],
        correctId: 'c',
        explanation: 'Issue #707 (OBZ backups missing tile images) was opened on May 31, 2020 and resolved on Dec 15, 2026 by PR #2667 — 2,389 days later!',
        linkLabel: 'View Issue #707',
        linkUrl: 'https://github.com/cboard-org/cboard/issues/707'
      },
      {
        id: 'q3',
        question: 'Which surprising server-side package was evicted from Cboard’s frontend dependencies in a single-line PR?',
        options: [
          { id: 'a', label: 'express' },
          { id: 'b', label: 'mongoose' },
          { id: 'c', label: 'pg (PostgreSQL client)' },
          { id: 'd', label: 'redis' }
        ],
        correctId: 'b',
        explanation: 'PR #2644 deleted mongoose — MongoDB’s Node.js ODM — from the browser PWA’s package.json in a clean −1 line removal.',
        linkLabel: 'View PR #2644',
        linkUrl: 'https://github.com/cboard-org/cboard/pull/2644'
      },
      {
        id: 'q4',
        question: 'How many contributors earned their very first merged Cboard PR in 2026?',
        options: [
          { id: 'a', label: '3 contributors' },
          { id: 'b', label: '6 contributors' },
          { id: 'c', label: '9 contributors' },
          { id: 'd', label: '15 contributors' }
        ],
        correctId: 'c',
        explanation: 'Nine external contributors landed their first-ever merged Cboard PR in 2026: @emjlinn, @eturino, @ctalegre, @TafsirFaiyaz, @pando-b, @Cat441, @MikeFTV, @1sh22, and @Subhadip-Paul2006!',
        linkLabel: 'Jump to First-Time Class',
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
      firstMergedPr: c.highlights.find((h) => h.kind === 'pr_merged') || c.highlights[0] || null
    })),
    categories: [
      {
        id: 'newcomers',
        title: 'The Newcomers',
        description: 'Earned their very first merged Cboard PR in 2026, shipping fixes from offline image caching to storage protection.',
        accent: 'sky',
        members: firstEverMergedPrClass.map((c) => c.login)
      },
      {
        id: 'accessibility',
        title: 'The Accessibility Champions',
        description: 'Advanced blink-as-switch eye control, dark-mode tours, keyboard/ARIA dialog fixes, and a 7-issue WCAG audit.',
        accent: 'lavender',
        members: ['martinbedouret', 'hectoritr', 'ctalegre', 'TafsirFaiyaz', '1sh22']
      },
      {
        id: 'bridge-builders',
        title: 'The Bridge Builders',
        description: 'Proofread translations across Japanese, Hungarian, Arabic, Brazilian Portuguese, and Italian, and hardened i18n checks.',
        accent: 'green',
        members: ['tasu-tasuku', 'MrC8559', 'Basheer009', 'Nickalverst', 'mrCabez', 'Auren-Innovation', 'zigzagdev', 'Anandb71', 'martinbedouret', 'RodriSanchez1', 'shayc']
      },
      {
        id: 'guardians',
        title: 'The Guardians',
        description: 'Protected user boards in IndexedDB, modernized the test suite to React Testing Library, removed dead code, and patched security updates.',
        accent: 'yellow',
        members: ['shayc', 'RodriSanchez1', 'tomivm', 'magush27', 'MikeFTV', 'pando-b', 'Subhadip-Paul2006', 'Cat441']
      },
      {
        id: 'builders',
        title: 'The Builders',
        description: 'Delivered offline-first board sync, Cboard Access, the Communicator Dashboard, on-device symbol caching, and Export UI upgrades.',
        accent: 'coral',
        members: ['RodriSanchez1', 'tomivm', 'magush27', 'martinbedouret', 'eturino', 'emjlinn']
      },
      {
        id: 'unsung-heroes',
        title: 'Reviewers, Reporters & Welcome Back',
        description: 'Reviewed peers’ code, filed actionable bug reports, answered Q&A, or returned after a long absence (@hectoritr returned after 445 days).',
        accent: 'sky',
        members: ['RodriSanchez1', 'tomivm', 'magush27', 'shayc', 'martinbedouret', 'hectoritr', 'eturino', 'ctalegre', 'rustforrecess', 'kalongol', 'jonathanwxh-cell']
      }
    ]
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
  firstEverMergedPrClass: dataset.recognition.firstEverMergedPrClass.map((c) => c.login),
  returningContributors: contributorsList
    .filter((c) => !c.isFirstTime)
    .map((c) => ({ login: c.login, priorLastContributionDate: c.priorLastContributionDate, returningAbsenceDays: c.returningAbsenceDays }))
};
writeFileSync(resolve(DATA_DIR, 'discovery-audit.json'), JSON.stringify(audit, null, 2) + '\n', 'utf8');

console.log('Built data/wrapped-2026.json successfully!');
console.log(JSON.stringify(audit.headline, null, 2));
console.log('\nChange types:', dataset.workBreakdown.byChangeType);
console.log('\nProduct areas:', dataset.workBreakdown.byProductArea);
console.log('\nReturning contributors:', audit.returningContributors);
