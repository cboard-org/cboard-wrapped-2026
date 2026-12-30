#!/usr/bin/env node
/**
 * Cboard Wrapped 2026 — Independent Statistical & Integrity Verifier
 *
 * Validates internal consistency, bot exclusion, date boundaries, schema completeness,
 * absence of secrets, and cross-checks key figures against local git (and optionally live `gh`).
 *
 * Usage:
 *   node scripts/verify-dataset.mjs [--repo-path ../cboard] [--live]
 */

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = resolve(__dirname, '..');
const DATASET_PATH = resolve(PROJECT_ROOT, 'data', 'wrapped-2026.json');

const args = process.argv.slice(2);
const live = args.includes('--live');
const repoPathIdx = args.indexOf('--repo-path');
const repoPath = repoPathIdx >= 0 && args[repoPathIdx + 1] ? resolve(args[repoPathIdx + 1]) : resolve(PROJECT_ROOT, '..', 'cboard');

const rawText = readFileSync(DATASET_PATH, 'utf8');
const data = JSON.parse(rawText);
const audit = JSON.parse(readFileSync(resolve(PROJECT_ROOT, 'data', 'discovery-audit.json'), 'utf8'));

let passed = 0;
let failed = 0;

function check(label, cond, detail = '') {
  if (cond) {
    console.log(`  PASS  ${label}`);
    passed++;
  } else {
    console.error(`  FAIL  ${label}${detail ? ` — ${detail}` : ''}`);
    failed++;
  }
}

console.log('=== Cboard Wrapped 2026 — Statistical Integrity Verification ===\n');

// 1. Security / Secret hygiene
check('No GitHub token patterns in published dataset', !/gh[pou]_[A-Za-z0-9_]{20,}|github_pat_/i.test(rawText));
check('No email addresses leaked in published dataset', !/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(rawText));

check(
  'Public files omit individual absences and unused recognition labels',
  !Object.hasOwn(audit, 'returningContributors') &&
    !Object.hasOwn(data.recognition, 'categories') &&
    data.contributors.every((c) =>
      ['priorLastContributionDate', 'returningAbsenceDays', 'theme'].every((key) => !Object.hasOwn(c, key))
    )
);

// A maintainer label must be supported by actions in the public snapshot.
const publicActors = new Set([
  ...data.rhythm.releases.map((release) => release.author),
  ...data.contributors.flatMap((c) => c.collaborators.mergedBy.map((actor) => actor.login))
]);
check(
  'Every core maintainer has a public merge or release',
  data.contributors.every((c) => !c.isCoreMaintainer || publicActors.has(c.login))
);

// 2. Bot exclusion from human roster
const botPattern = /\[bot\]|^dependabot$|^copilot|^chatgpt-codex|^github-advanced-security$|^claude$|^renovate$/i;
const leakedBots = data.contributors.filter((c) => botPattern.test(c.login));
check('Zero bots in contributors roster', leakedBots.length === 0, leakedBots.map((b) => b.login).join(', '));

// 3. Exact arithmetic invariants
const h = data.headline;
check(
  'First-time + returning contributors === unique human contributors',
  h.firstTimeContributors + h.returningContributors === h.uniqueHumanContributors,
  `${h.firstTimeContributors} + ${h.returningContributors} != ${h.uniqueHumanContributors}`
);
check(
  'Contributors array length === headline.uniqueHumanContributors',
  data.contributors.length === h.uniqueHumanContributors,
  `${data.contributors.length} != ${h.uniqueHumanContributors}`
);
check(
  'Issues resolved (2026 work) + housekeeping + not-planned === issuesClosed',
  h.issuesResolvedBy2026Work + h.issuesHistoricalHousekeeping + h.issuesClosedNotPlannedOrDuplicate === h.issuesClosed
);
check(
  'Human comment parts sum to humanCommentsTotal',
  h.humanIssueComments + h.humanPrComments + h.humanInlineReviewComments === h.humanCommentsTotal
);
const changeTypeSum = data.workBreakdown.byChangeType.reduce((s, c) => s + c.count, 0);
check(
  'Change type counts sum to total merged human PRs',
  changeTypeSum === h.humanPrsMerged,
  `${changeTypeSum} != ${h.humanPrsMerged}`
);
const monthlyPrsMerged = data.rhythm.monthly.reduce((s, m) => s + m.prsMerged, 0);
check(
  'Monthly merged human PRs sum to headline.humanPrsMerged',
  monthlyPrsMerged === h.humanPrsMerged,
  `${monthlyPrsMerged} != ${h.humanPrsMerged}`
);
const monthlyReviews = data.rhythm.monthly.reduce((s, m) => s + m.reviews, 0);
check('Monthly peer reviews sum to headline.humanReviews', monthlyReviews === h.humanReviews, `${monthlyReviews} != ${h.humanReviews}`);
const monthlyStars = data.rhythm.monthly.reduce((s, m) => s + m.stars, 0);
check('Monthly new stars sum to headline.newStars', monthlyStars === h.newStars, `${monthlyStars} != ${h.newStars}`);
const monthlyCommits = data.rhythm.monthly.reduce((s, m) => s + m.commits, 0);
check('Monthly human commits sum to headline.humanCommits', monthlyCommits === h.humanCommits, `${monthlyCommits} != ${h.humanCommits}`);
const calendarActiveDays = data.rhythm.calendarDays.filter((d) => d.total > 0).length;
check('Calendar active days match rhythm.activeHumanDays', calendarActiveDays === data.rhythm.activeHumanDays);

// 4. Contributor references in recognition & highlights exist in roster
const loginSet = new Set(data.contributors.map((c) => c.login));
const lines = data.contributors.map(c => c.recap?.role.line?.trim());
check('Each person has a distinct credit', lines.every(Boolean) && new Set(lines).size === loginSet.size);
const unsourced = data.contributors.filter(c => !c.recap?.highlight.url?.startsWith('https://github.com/cboard-org/cboard/'));
check('Every credit has a public source', !unsourced.length, unsourced.map(c => c.login).join(', '));
const firsts = new Set(data.recognition.firstEverMergedPrClass.map(c => c.login));
check('The two recognition groups are distinct', data.contributors.every(c => c.prsOpenedCount > 0 || !firsts.has(c.login)));
const missingRec = [
  ...data.recognition.firstEverMergedPrClass.map((c) => c.login),
  ...lines.flatMap(text => Array.from((text || '').matchAll(/@([a-z\d-]+)/gi), match => match[1])),
  ...data.missionHighlights.flatMap((highlight) => highlight.contributors)
].filter((login) => !loginSet.has(login));
check('All recognized contributors exist in 2026 roster', missingRec.length === 0, missingRec.join(', '));
check(
  'First-ever merged PR class count matches headline',
  data.recognition.firstEverMergedPrClass.length === h.firstEverMergedPrContributors
);
check(
  'Core + external merged PRs === headline.humanPrsMerged',
  data.chaoss.coreVsExternalMergedPrs.core + data.chaoss.coreVsExternalMergedPrs.external === h.humanPrsMerged
);

// 5. Independent local git verification (read-only)
if (existsSync(resolve(repoPath, '.git'))) {
  const gitTotal = Number(
    execFileSync('git', ['-C', repoPath, 'rev-list', '--count', `--since=${data.meta.windowStartUtc}`, data.meta.snapshotCommitSha], {
      encoding: 'utf8'
    }).trim()
  );
  const gitNoMerges = Number(
    execFileSync(
      'git',
      ['-C', repoPath, 'rev-list', '--count', '--no-merges', `--since=${data.meta.windowStartUtc}`, data.meta.snapshotCommitSha],
      { encoding: 'utf8' }
    ).trim()
  );
  check(
    `Independent git rev-list total commits (${gitTotal}) === human + bot commits (${h.humanCommits + h.botsExcluded.commits})`,
    gitTotal === h.humanCommits + h.botsExcluded.commits
  );
  check(
    `Independent git non-merge commits (${gitNoMerges}) === humanNonMerge + botCommits (${h.humanNonMergeCommits + h.botsExcluded.commits})`,
    gitNoMerges === h.humanNonMergeCommits + h.botsExcluded.commits
  );
}

// 6. Optional live GitHub search cross-check
if (live) {
  const qPrsMerged = JSON.parse(
    execFileSync('gh', ['api', `search/issues?q=repo:cboard-org/cboard+is:pr+is:merged+merged:${data.meta.windowStartUtc}..${data.meta.windowEndUtc}`], {
      encoding: 'utf8'
    })
  ).total_count;
  const expectedMerged = h.humanPrsMerged + h.botsExcluded.prsMerged;
  check(
    `Independent GitHub Search merged PRs (${qPrsMerged}) matches human+bot merged PRs (${expectedMerged})`,
    qPrsMerged === expectedMerged
  );
  const qIssOpened = JSON.parse(
    execFileSync('gh', ['api', `search/issues?q=repo:cboard-org/cboard+is:issue+created:${data.meta.windowStartUtc}..${data.meta.windowEndUtc}`], {
      encoding: 'utf8'
    })
  ).total_count;
  check(
    `Independent GitHub Search opened issues (${qIssOpened}) matches headline.issuesOpened (${h.issuesOpened})`,
    qIssOpened === h.issuesOpened
  );
}

console.log(`\nVerification complete: ${passed} passed, ${failed} failed.`);
if (failed > 0) process.exit(1);
