#!/usr/bin/env node
/**
 * Cboard Wrapped 2026 — Raw Public Data Extractor
 *
 * Extracts public GitHub & Git data exclusively for cboard-org/cboard.
 * Uses the authenticated `gh` CLI (no credentials are read or persisted)
 * and read-only `git` commands against a local checkout when available.
 *
 * Usage:
 *   node scripts/extract-raw.mjs [--year 2026] [--repo-path ../cboard] [--cutoff ISO_UTC]
 */

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = resolve(__dirname, '..');
const CACHE_DIR = resolve(PROJECT_ROOT, '.cache');

const OWNER = 'cboard-org';
const REPO = 'cboard';
const FULL_REPO = `${OWNER}/${REPO}`;

function parseArgs(argv) {
  const opts = {
    year: 2026,
    repoPath: resolve(PROJECT_ROOT, '..', 'cboard'),
    cutoff: null,
    reuseIndex: false,
    resume: false
  };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--year' && argv[i + 1]) {
      opts.year = Number(argv[++i]);
    } else if (argv[i] === '--repo-path' && argv[i + 1]) {
      opts.repoPath = resolve(argv[++i]);
    } else if (argv[i] === '--cutoff' && argv[i + 1]) {
      opts.cutoff = argv[++i];
    } else if (argv[i] === '--reuse-index') {
      opts.reuseIndex = true;
    } else if (argv[i] === '--resume') {
      opts.resume = true;
    }
  }
  return opts;
}

function sleepMs(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

function ghExec(args, { maxBuffer = 64 * 1024 * 1024, retries = 4 } = {}) {
  let lastErr;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      return execFileSync('gh', args, {
        encoding: 'utf8',
        maxBuffer,
        stdio: ['pipe', 'pipe', 'pipe']
      });
    } catch (err) {
      const stderr = err.stderr ? err.stderr.toString() : '';
      lastErr = new Error(`gh ${args.slice(0, 4).join(' ')} failed: ${stderr || err.message}`);
      const isTransient = /HTTP 50[0234]|secondary rate|timeout|ECONNRESET|ETIMEDOUT|Something went wrong/i.test(
        stderr + ' ' + err.message
      );
      if (isTransient && attempt < retries) {
        const wait = attempt * 3000;
        console.warn(`   Transient GitHub API error (attempt ${attempt}/${retries}), retrying in ${wait}ms...`);
        sleepMs(wait);
        continue;
      }
      throw lastErr;
    }
  }
  throw lastErr;
}

function ghGraphQL(query, variables = {}, opts = {}) {
  const args = ['api', 'graphql', '-f', `query=${query}`];
  for (const [k, v] of Object.entries(variables)) {
    if (v === null || v === undefined) continue;
    if (typeof v === 'number' || typeof v === 'boolean') {
      args.push('-F', `${k}=${v}`);
    } else {
      args.push('-f', `${k}=${v}`);
    }
  }
  const raw = ghExec(args, opts);
  const parsed = JSON.parse(raw);
  if (parsed.errors && parsed.errors.length > 0) {
    throw new Error(`GraphQL errors: ${JSON.stringify(parsed.errors)}`);
  }
  return parsed.data;
}

function ghRestPaginate(endpoint, headers = []) {
  const all = [];
  let page = 1;
  while (true) {
    const sep = endpoint.includes('?') ? '&' : '?';
    const url = `${endpoint}${sep}per_page=100&page=${page}`;
    const args = ['api', url];
    for (const h of headers) {
      args.push('-H', h);
    }
    const raw = ghExec(args);
    const items = JSON.parse(raw);
    if (!Array.isArray(items)) {
      throw new Error(`Expected array from ${url}, got ${typeof items}`);
    }
    all.push(...items);
    if (items.length < 100) break;
    page++;
  }
  return all;
}

function gitExec(repoPath, args, { maxBuffer = 64 * 1024 * 1024 } = {}) {
  return execFileSync('git', ['-C', repoPath, ...args], {
    encoding: 'utf8',
    maxBuffer,
    stdio: ['pipe', 'pipe', 'pipe']
  });
}

function writeJson(filename, data) {
  const fullPath = resolve(CACHE_DIR, filename);
  writeFileSync(fullPath, JSON.stringify(data, null, 2) + '\n', 'utf8');
  return fullPath;
}

function readJsonIfExists(filename) {
  const fullPath = resolve(CACHE_DIR, filename);
  if (!existsSync(fullPath)) return null;
  return JSON.parse(readFileSync(fullPath, 'utf8'));
}

function fetchRepoMetadata() {
  console.log('1/11 Fetching repository metadata...');
  const data = ghGraphQL(`
    query($owner: String!, $repo: String!) {
      repository(owner: $owner, name: $repo) {
        nameWithOwner
        url
        description
        createdAt
        stargazerCount
        forkCount
        hasDiscussionsEnabled
        licenseInfo { spdxId name }
        defaultBranchRef {
          name
          target {
            oid
            ... on Commit { committedDate }
          }
        }
        issues { totalCount }
        openIssues: issues(states: OPEN) { totalCount }
        pullRequests { totalCount }
        openPRs: pullRequests(states: OPEN) { totalCount }
        releases { totalCount }
        discussions { totalCount }
        labels(first: 100) {
          totalCount
          nodes { name color description }
        }
      }
      rateLimit { limit remaining resetAt }
    }
  `, { owner: OWNER, repo: REPO });
  console.log(`   Default branch: ${data.repository.defaultBranchRef.name} @ ${data.repository.defaultBranchRef.target.oid.slice(0, 9)}`);
  console.log(`   GraphQL rate limit remaining: ${data.rateLimit.remaining}/${data.rateLimit.limit}`);
  return data.repository;
}

function fetchPublicOrgMembers() {
  console.log('2/11 Fetching public org members...');
  const members = ghRestPaginate(`orgs/${OWNER}/public_members`);
  return members.map((m) => ({
    login: m.login,
    avatarUrl: m.avatar_url,
    url: m.html_url,
    type: m.type
  }));
}

function fetchAllPullRequestsIndex(reuse) {
  if (reuse) {
    const cached = readJsonIfExists('prs-index.json');
    if (cached) {
      console.log(`3/11 Reusing cached PR index (${cached.length} PRs).`);
      return cached;
    }
  }
  console.log('3/11 Fetching complete lightweight PR index...');
  const nodes = [];
  let cursor = null;
  let page = 0;
  while (true) {
    page++;
    const data = ghGraphQL(`
      query($owner: String!, $repo: String!, $cursor: String) {
        repository(owner: $owner, name: $repo) {
          pullRequests(first: 100, after: $cursor, orderBy: { field: CREATED_AT, direction: ASC }) {
            pageInfo { hasNextPage endCursor }
            nodes {
              number
              title
              state
              isDraft
              createdAt
              updatedAt
              closedAt
              mergedAt
              authorAssociation
              url
              author { login __typename avatarUrl url }
              mergedBy { login __typename }
              labels(first: 15) { nodes { name color } }
            }
          }
        }
      }
    `, { owner: OWNER, repo: REPO, cursor });
    const conn = data.repository.pullRequests;
    nodes.push(...conn.nodes);
    if (!conn.pageInfo.hasNextPage) break;
    cursor = conn.pageInfo.endCursor;
  }
  console.log(`   Fetched ${nodes.length} PRs across ${page} pages.`);
  return nodes;
}

function fetchAllIssuesIndex(reuse) {
  if (reuse) {
    const cached = readJsonIfExists('issues-index.json');
    if (cached) {
      console.log(`4/11 Reusing cached Issue index (${cached.length} issues).`);
      return cached;
    }
  }
  console.log('4/11 Fetching complete lightweight Issue index...');
  const nodes = [];
  let cursor = null;
  let page = 0;
  while (true) {
    page++;
    const data = ghGraphQL(`
      query($owner: String!, $repo: String!, $cursor: String) {
        repository(owner: $owner, name: $repo) {
          issues(first: 100, after: $cursor, orderBy: { field: CREATED_AT, direction: ASC }) {
            pageInfo { hasNextPage endCursor }
            nodes {
              number
              title
              state
              stateReason
              createdAt
              updatedAt
              closedAt
              authorAssociation
              url
              author { login __typename avatarUrl url }
              labels(first: 15) { nodes { name color } }
            }
          }
        }
      }
    `, { owner: OWNER, repo: REPO, cursor });
    const conn = data.repository.issues;
    nodes.push(...conn.nodes);
    if (!conn.pageInfo.hasNextPage) break;
    cursor = conn.pageInfo.endCursor;
  }
  console.log(`   Fetched ${nodes.length} issues across ${page} pages.`);
  return nodes;
}

function paginatePrConnection(prNumber, fieldName, fragmentBody) {
  const all = [];
  let cursor = null;
  while (true) {
    const data = ghGraphQL(`
      query($owner: String!, $repo: String!, $number: Int!, $cursor: String) {
        repository(owner: $owner, name: $repo) {
          pullRequest(number: $number) {
            ${fieldName}(first: 100, after: $cursor) {
              pageInfo { hasNextPage endCursor }
              nodes { ${fragmentBody} }
            }
          }
        }
      }
    `, { owner: OWNER, repo: REPO, number: prNumber, cursor });
    const conn = data.repository.pullRequest[fieldName];
    all.push(...conn.nodes);
    if (!conn.pageInfo.hasNextPage) break;
    cursor = conn.pageInfo.endCursor;
  }
  return all;
}

function paginateIssueConnection(issueNumber, fieldName, fragmentBody, extraArgs = '') {
  const all = [];
  let cursor = null;
  while (true) {
    const argStr = extraArgs ? `${extraArgs}, first: 100, after: $cursor` : `first: 100, after: $cursor`;
    const data = ghGraphQL(`
      query($owner: String!, $repo: String!, $number: Int!, $cursor: String) {
        repository(owner: $owner, name: $repo) {
          issue(number: $number) {
            ${fieldName}(${argStr}) {
              pageInfo { hasNextPage endCursor }
              nodes { ${fragmentBody} }
            }
          }
        }
      }
    `, { owner: OWNER, repo: REPO, number: issueNumber, cursor });
    const conn = data.repository.issue[fieldName];
    all.push(...conn.nodes);
    if (!conn.pageInfo.hasNextPage) break;
    cursor = conn.pageInfo.endCursor;
  }
  return all;
}

// Lean GraphQL fields (no deep nested triples -> ~15-20 PRs per batch, ~1-2 pts per query!)
const PR_DEEP_FIELDS = `
  number
  title
  body
  state
  isDraft
  createdAt
  updatedAt
  closedAt
  mergedAt
  authorAssociation
  additions
  deletions
  changedFiles
  url
  author { login __typename avatarUrl url }
  mergedBy { login __typename avatarUrl url }
  labels(first: 15) { nodes { name color } }
  commits { totalCount }
  closingIssuesReferences(first: 10) {
    nodes { number title state stateReason createdAt closedAt }
  }
  files(first: 50) {
    totalCount
    pageInfo { hasNextPage endCursor }
    nodes { path additions deletions changeType }
  }
  comments(first: 25) {
    totalCount
    pageInfo { hasNextPage endCursor }
    nodes {
      id
      author { login __typename avatarUrl url }
      authorAssociation
      createdAt
      body
    }
  }
  reviews(first: 25) {
    totalCount
    pageInfo { hasNextPage endCursor }
    nodes {
      id
      author { login __typename avatarUrl url }
      authorAssociation
      state
      submittedAt
      body
      comments { totalCount }
    }
  }
  reactions(first: 30) {
    totalCount
    pageInfo { hasNextPage endCursor }
    nodes { content createdAt user { login } }
  }
  timelineItems(first: 20, itemTypes: [CLOSED_EVENT, REOPENED_EVENT, READY_FOR_REVIEW_EVENT, CONVERT_TO_DRAFT_EVENT]) {
    totalCount
    pageInfo { hasNextPage endCursor }
    nodes {
      __typename
      ... on ClosedEvent { createdAt actor { login } }
      ... on ReopenedEvent { createdAt actor { login } }
      ... on ReadyForReviewEvent { createdAt }
      ... on ConvertToDraftEvent { createdAt }
    }
  }
`;

function hydratePrPagination(pr) {
  if (pr.files?.pageInfo?.hasNextPage) {
    pr.files.nodes = paginatePrConnection(pr.number, 'files', 'path additions deletions changeType');
  }
  if (pr.comments?.pageInfo?.hasNextPage) {
    pr.comments.nodes = paginatePrConnection(
      pr.number,
      'comments',
      'id author { login __typename avatarUrl url } authorAssociation createdAt body'
    );
  }
  if (pr.reviews?.pageInfo?.hasNextPage) {
    pr.reviews.nodes = paginatePrConnection(
      pr.number,
      'reviews',
      'id author { login __typename avatarUrl url } authorAssociation state submittedAt body comments { totalCount }'
    );
  }
  if (pr.reactions?.pageInfo?.hasNextPage) {
    pr.reactions.nodes = paginatePrConnection(pr.number, 'reactions', 'content createdAt user { login }');
  }
  return pr;
}

function fetchDeepPullRequests(prNumbers) {
  console.log(`5/11 Fetching deep details for ${prNumbers.length} PRs touching the reporting window...`);
  const results = [];
  const batchSize = 15;

  for (let i = 0; i < prNumbers.length; i += batchSize) {
    const batch = prNumbers.slice(i, i + batchSize);
    const aliases = batch
      .map((num, idx) => `pr_${idx}: pullRequest(number: ${num}) { ${PR_DEEP_FIELDS} }`)
      .join('\n');
    try {
      const data = ghGraphQL(`
        query($owner: String!, $repo: String!) {
          repository(owner: $owner, name: $repo) {
            ${aliases}
          }
        }
      `, { owner: OWNER, repo: REPO });

      for (let idx = 0; idx < batch.length; idx++) {
        const pr = data.repository[`pr_${idx}`];
        if (pr) results.push(hydratePrPagination(pr));
      }
    } catch (batchErr) {
      console.warn(`   Batch PR fetch failed (${batch.join(',')}); splitting to single fetches: ${batchErr.message.slice(0, 120)}`);
      for (const num of batch) {
        const data = ghGraphQL(`
          query($owner: String!, $repo: String!, $num: Int!) {
            repository(owner: $owner, name: $repo) {
              pullRequest(number: $num) { ${PR_DEEP_FIELDS} }
            }
          }
        `, { owner: OWNER, repo: REPO, num });
        if (data.repository.pullRequest) {
          results.push(hydratePrPagination(data.repository.pullRequest));
        }
      }
    }
    if ((i + batchSize) % 90 === 0 || i + batchSize >= prNumbers.length) {
      console.log(`   PR deep details: ${Math.min(i + batchSize, prNumbers.length)}/${prNumbers.length}`);
    }
  }
  return results;
}

const ISSUE_DEEP_FIELDS = `
  number
  title
  body
  state
  stateReason
  createdAt
  updatedAt
  closedAt
  authorAssociation
  url
  author { login __typename avatarUrl url }
  labels(first: 15) { nodes { name color } }
  comments(first: 30) {
    totalCount
    pageInfo { hasNextPage endCursor }
    nodes {
      id
      author { login __typename avatarUrl url }
      authorAssociation
      createdAt
      body
    }
  }
  reactions(first: 30) {
    totalCount
    pageInfo { hasNextPage endCursor }
    nodes { content createdAt user { login } }
  }
  timelineItems(first: 30, itemTypes: [CLOSED_EVENT, REOPENED_EVENT, CROSS_REFERENCED_EVENT, CONNECTED_EVENT]) {
    totalCount
    pageInfo { hasNextPage endCursor }
    nodes {
      __typename
      ... on ClosedEvent {
        createdAt
        stateReason
        actor { login __typename }
        closer {
          __typename
          ... on PullRequest { number merged mergedAt title url }
          ... on Commit { oid committedDate }
        }
      }
      ... on ReopenedEvent {
        createdAt
        actor { login __typename }
      }
      ... on CrossReferencedEvent {
        createdAt
        willCloseTarget
        source {
          __typename
          ... on PullRequest { number state merged mergedAt title url }
        }
      }
      ... on ConnectedEvent {
        createdAt
        subject {
          __typename
          ... on PullRequest { number state merged mergedAt title url }
        }
      }
    }
  }
`;

function hydrateIssuePagination(iss) {
  if (iss.comments?.pageInfo?.hasNextPage) {
    iss.comments.nodes = paginateIssueConnection(
      iss.number,
      'comments',
      'id author { login __typename avatarUrl url } authorAssociation createdAt body'
    );
  }
  if (iss.reactions?.pageInfo?.hasNextPage) {
    iss.reactions.nodes = paginateIssueConnection(iss.number, 'reactions', 'content createdAt user { login }');
  }
  if (iss.timelineItems?.pageInfo?.hasNextPage) {
    iss.timelineItems.nodes = paginateIssueConnection(
      iss.number,
      'timelineItems',
      `__typename
      ... on ClosedEvent { createdAt stateReason actor { login __typename } closer { __typename ... on PullRequest { number merged mergedAt title url } ... on Commit { oid committedDate } } }
      ... on ReopenedEvent { createdAt actor { login __typename } }
      ... on CrossReferencedEvent { createdAt willCloseTarget source { __typename ... on PullRequest { number state merged mergedAt title url } } }
      ... on ConnectedEvent { createdAt subject { __typename ... on PullRequest { number state merged mergedAt title url } } }`,
      'itemTypes: [CLOSED_EVENT, REOPENED_EVENT, CROSS_REFERENCED_EVENT, CONNECTED_EVENT]'
    );
  }
  return iss;
}

function fetchDeepIssues(issueNumbers) {
  console.log(`6/11 Fetching deep details for ${issueNumbers.length} issues touching the reporting window...`);
  const results = [];
  const batchSize = 20;

  for (let i = 0; i < issueNumbers.length; i += batchSize) {
    const batch = issueNumbers.slice(i, i + batchSize);
    const aliases = batch
      .map((num, idx) => `iss_${idx}: issue(number: ${num}) { ${ISSUE_DEEP_FIELDS} }`)
      .join('\n');
    try {
      const data = ghGraphQL(`
        query($owner: String!, $repo: String!) {
          repository(owner: $owner, name: $repo) {
            ${aliases}
          }
        }
      `, { owner: OWNER, repo: REPO });

      for (let idx = 0; idx < batch.length; idx++) {
        const iss = data.repository[`iss_${idx}`];
        if (iss) results.push(hydrateIssuePagination(iss));
      }
    } catch (batchErr) {
      console.warn(`   Batch Issue fetch failed (${batch.join(',')}); splitting to single fetches...`);
      for (const num of batch) {
        const data = ghGraphQL(`
          query($owner: String!, $repo: String!, $num: Int!) {
            repository(owner: $owner, name: $repo) {
              issue(number: $num) { ${ISSUE_DEEP_FIELDS} }
            }
          }
        `, { owner: OWNER, repo: REPO, num });
        if (data.repository.issue) {
          results.push(hydrateIssuePagination(data.repository.issue));
        }
      }
    }
    if ((i + batchSize) % 100 === 0 || i + batchSize >= issueNumbers.length) {
      console.log(`   Issue deep details: ${Math.min(i + batchSize, issueNumbers.length)}/${issueNumbers.length}`);
    }
  }
  return results;
}

function fetchBulkRestComments(windowStart) {
  console.log('7/11 Fetching bulk 2026 issue/PR comments and inline review comments via REST...');
  const issueCommentsRaw = ghRestPaginate(
    `repos/${FULL_REPO}/issues/comments?since=${encodeURIComponent(windowStart)}`
  );
  const pullReviewCommentsRaw = ghRestPaginate(
    `repos/${FULL_REPO}/pulls/comments?since=${encodeURIComponent(windowStart)}`
  );
  const issueComments = issueCommentsRaw.map((c) => {
    const numMatch = (c.issue_url || '').match(/\/(\d+)$/);
    return {
      id: c.id,
      nodeId: c.node_id,
      number: numMatch ? Number(numMatch[1]) : null,
      authorLogin: c.user?.login || null,
      authorType: c.user?.type || null,
      authorAvatarUrl: c.user?.avatar_url || null,
      authorProfileUrl: c.user?.html_url || null,
      authorAssociation: c.author_association,
      createdAt: c.created_at,
      updatedAt: c.updated_at,
      reactions: c.reactions || null,
      htmlUrl: c.html_url
    };
  });
  const pullReviewComments = pullReviewCommentsRaw.map((c) => {
    const numMatch = (c.pull_request_url || '').match(/\/(\d+)$/);
    return {
      id: c.id,
      nodeId: c.node_id,
      prNumber: numMatch ? Number(numMatch[1]) : null,
      pullRequestReviewId: c.pull_request_review_id,
      authorLogin: c.user?.login || null,
      authorType: c.user?.type || null,
      authorAvatarUrl: c.user?.avatar_url || null,
      authorProfileUrl: c.user?.html_url || null,
      authorAssociation: c.author_association,
      createdAt: c.created_at,
      updatedAt: c.updated_at,
      path: c.path,
      reactions: c.reactions || null,
      htmlUrl: c.html_url
    };
  });
  console.log(`   Fetched ${issueComments.length} issue/PR comments and ${pullReviewComments.length} inline review comments.`);
  return { issueComments, pullReviewComments };
}

function fetchGithubCommits(defaultBranch, windowStart, windowEnd) {
  console.log('8/11 Fetching GitHub API commits for reporting window...');
  const raw = ghRestPaginate(
    `repos/${FULL_REPO}/commits?sha=${encodeURIComponent(defaultBranch)}&since=${encodeURIComponent(windowStart)}&until=${encodeURIComponent(windowEnd)}`
  );
  console.log(`   Fetched ${raw.length} commits from GitHub API.`);
  return raw.map((c) => ({
    sha: c.sha,
    url: c.html_url,
    parents: (c.parents || []).map((p) => p.sha),
    authorLogin: c.author?.login || null,
    authorType: c.author?.type || null,
    authorAvatarUrl: c.author?.avatar_url || null,
    authorProfileUrl: c.author?.html_url || null,
    committerLogin: c.committer?.login || null,
    committerType: c.committer?.type || null,
    gitAuthorName: c.commit?.author?.name || null,
    gitAuthorEmail: c.commit?.author?.email || null,
    gitAuthorDate: c.commit?.author?.date || null,
    gitCommitterName: c.commit?.committer?.name || null,
    gitCommitterEmail: c.commit?.committer?.email || null,
    gitCommitterDate: c.commit?.committer?.date || null,
    message: c.commit?.message || ''
  }));
}

function fetchStarsForksReleasesDiscussions() {
  console.log('9/11 Fetching stargazers, forks, releases, discussions, and published security advisories...');
  const stargazersRaw = ghRestPaginate(`repos/${FULL_REPO}/stargazers`, [
    'Accept: application/vnd.github.star+json'
  ]);
  const stargazers = stargazersRaw.map((s) => ({
    starredAt: s.starred_at,
    login: s.user?.login || null,
    type: s.user?.type || null
  }));

  const forksRaw = ghRestPaginate(`repos/${FULL_REPO}/forks?sort=newest`);
  const forks = forksRaw.map((f) => ({
    createdAt: f.created_at,
    login: f.owner?.login || null,
    type: f.owner?.type || null,
    fullName: f.full_name
  }));

  const releasesRaw = ghRestPaginate(`repos/${FULL_REPO}/releases`);
  const releases = releasesRaw.map((r) => ({
    id: r.id,
    tagName: r.tag_name,
    name: r.name,
    draft: r.draft,
    prerelease: r.prerelease,
    createdAt: r.created_at,
    publishedAt: r.published_at,
    url: r.html_url,
    authorLogin: r.author?.login || null,
    authorType: r.author?.type || null,
    body: r.body || ''
  }));

  const discData = ghGraphQL(`
    query($owner: String!, $repo: String!) {
      repository(owner: $owner, name: $repo) {
        discussions(first: 25, orderBy: { field: CREATED_AT, direction: ASC }) {
          totalCount
          nodes {
            number
            title
            url
            createdAt
            updatedAt
            closedAt
            category { name }
            author { login __typename avatarUrl url }
            reactions(first: 25) { totalCount nodes { content createdAt user { login } } }
            comments(first: 50) {
              totalCount
              nodes {
                author { login __typename avatarUrl url }
                createdAt
                reactions(first: 20) { totalCount nodes { content createdAt user { login } } }
                replies(first: 20) {
                  nodes {
                    author { login __typename avatarUrl url }
                    createdAt
                  }
                }
              }
            }
          }
        }
      }
    }
  `, { owner: OWNER, repo: REPO });

  // Strictly published public security advisories only
  let publishedAdvisories = [];
  try {
    const advRaw = ghRestPaginate(`repos/${FULL_REPO}/security-advisories?state=published`);
    publishedAdvisories = advRaw
      .filter((a) => a.state === 'published')
      .map((a) => ({
        ghsaId: a.ghsa_id,
        cveId: a.cve_id,
        summary: a.summary,
        severity: a.severity,
        publishedAt: a.published_at,
        updatedAt: a.updated_at,
        url: a.html_url
      }));
  } catch (err) {
    console.warn(`   Note: Could not query published security advisories (${err.message}); continuing.`);
  }

  console.log(
    `   Fetched ${stargazers.length} stars, ${forks.length} forks, ${releases.length} releases, ${discData.repository.discussions.totalCount} discussions, ${publishedAdvisories.length} published advisories.`
  );
  return {
    stargazers,
    forks,
    releases,
    discussions: discData.repository.discussions.nodes,
    publishedAdvisories
  };
}

function fetchPreWindowInvolvement(logins, year) {
  console.log(`10/11 Checking exact pre-${year} GitHub participation history for ${logins.length} 2026 accounts...`);
  const history = {};
  const beforeDate = `${year}-01-01`;
  // Respect Search rate limit cleanly: batch 5 users per GraphQL call (10 searches per call) with small pause
  const batchSize = 5;
  for (let i = 0; i < logins.length; i += batchSize) {
    const batch = logins.slice(i, i + batchSize);
    const aliases = batch
      .map((login, idx) => {
        const safe = login.replace(/"/g, '');
        return `
          u_${idx}_involves: search(query: "repo:${FULL_REPO} involves:${safe} created:<${beforeDate}", type: ISSUE, first: 1) {
            issueCount
            nodes {
              ... on Issue { number createdAt updatedAt }
              ... on PullRequest { number createdAt updatedAt mergedAt }
            }
          }
          u_${idx}_merged: search(query: "repo:${FULL_REPO} is:pr is:merged author:${safe} merged:<${beforeDate}", type: ISSUE, first: 1) {
            issueCount
            nodes {
              ... on PullRequest { number createdAt mergedAt }
            }
          }
        `;
      })
      .join('\n');
    const data = ghGraphQL(`query { ${aliases} }`);
    for (let idx = 0; idx < batch.length; idx++) {
      const login = batch[idx];
      history[login] = {
        priorInvolvementCount: data[`u_${idx}_involves`]?.issueCount || 0,
        priorInvolvementSample: data[`u_${idx}_involves`]?.nodes?.[0] || null,
        priorMergedPrCount: data[`u_${idx}_merged`]?.issueCount || 0,
        priorMergedPrSample: data[`u_${idx}_merged`]?.nodes?.[0] || null
      };
    }
    if (i + batchSize < logins.length) sleepMs(400);
  }
  return history;
}

function extractLocalGitData(repoPath, defaultBranch, windowStart, windowEnd) {
  console.log(`11/11 Extracting read-only local git analysis from ${repoPath}...`);
  if (!existsSync(resolve(repoPath, '.git'))) {
    console.warn('   Local git repo not found; skipping local git numstat/package extraction.');
    return null;
  }

  const headOid = gitExec(repoPath, ['rev-parse', defaultBranch]).trim();
  const baselineOid = gitExec(repoPath, [
    'rev-list',
    '-n',
    '1',
    `--before=${windowStart}`,
    defaultBranch
  ]).trim();
  const cutoffOid = gitExec(repoPath, [
    'rev-list',
    '-n',
    '1',
    `--before=${windowEnd}`,
    defaultBranch
  ]).trim();

  // Pre-2026 commit authors
  const preAuthorsRaw = gitExec(repoPath, [
    'log',
    baselineOid,
    '--format=%aN%x09%aE%x09%aI'
  ]);
  const preAuthorMap = new Map();
  for (const line of preAuthorsRaw.split('\n')) {
    if (!line.trim()) continue;
    const [name, email, date] = line.split('\t');
    const key = (email || name || '').toLowerCase().trim();
    if (!key) continue;
    const prev = preAuthorMap.get(key);
    if (!prev) {
      preAuthorMap.set(key, { name, email: email?.toLowerCase(), firstDate: date, lastDate: date, count: 1 });
    } else {
      if (date < prev.firstDate) prev.firstDate = date;
      if (date > prev.lastDate) prev.lastDate = date;
      prev.count++;
    }
  }

  // 2026 commits with full numstat
  const logRaw = gitExec(repoPath, [
    'log',
    `${baselineOid}..${cutoffOid}`,
    '--numstat',
    '--format=COMMIT_START%n%H%x09%P%x09%aN%x09%aE%x09%aI%x09%cN%x09%cE%x09%cI%x09%s'
  ]);
  const commits = [];
  let current = null;
  for (const line of logRaw.split('\n')) {
    if (line === 'COMMIT_START') {
      if (current) commits.push(current);
      current = null;
      continue;
    }
    if (current === null) {
      if (!line.trim()) continue;
      const parts = line.split('\t');
      if (parts.length >= 9) {
        current = {
          sha: parts[0],
          parents: parts[1] ? parts[1].split(' ') : [],
          isMerge: parts[1] ? parts[1].split(' ').length > 1 : false,
          authorName: parts[2],
          authorEmail: parts[3].toLowerCase(),
          authorDate: parts[4],
          committerName: parts[5],
          committerEmail: parts[6].toLowerCase(),
          committerDate: parts[7],
          subject: parts.slice(8).join('\t'),
          files: []
        };
      }
      continue;
    }
    if (!line.trim()) continue;
    const m = line.match(/^(-|\d+)\t(-|\d+)\t(.+)$/);
    if (m) {
      current.files.push({
        additions: m[1] === '-' ? null : Number(m[1]),
        deletions: m[2] === '-' ? null : Number(m[2]),
        binary: m[1] === '-',
        path: m[3]
      });
    }
  }
  if (current) commits.push(current);

  const readJsonAt = (oid, filePath) => {
    try {
      return JSON.parse(gitExec(repoPath, ['show', `${oid}:${filePath}`]));
    } catch {
      return null;
    }
  };
  const pkgBaseline = readJsonAt(baselineOid, 'package.json');
  const pkgCutoff = readJsonAt(cutoffOid, 'package.json');

  const pkgCommitsRaw = gitExec(repoPath, [
    'log',
    `${baselineOid}..${cutoffOid}`,
    '--first-parent',
    '--reverse',
    '--format=%H%x09%cI%x09%s',
    '--',
    'package.json'
  ]);
  const packageHistory = [];
  let prevPkg = pkgBaseline;
  for (const line of pkgCommitsRaw.split('\n')) {
    if (!line.trim()) continue;
    const [sha, date, ...subj] = line.split('\t');
    const curPkg = readJsonAt(sha, 'package.json');
    if (curPkg && prevPkg) {
      const changes = [];
      for (const section of ['dependencies', 'devDependencies']) {
        const prevDeps = prevPkg[section] || {};
        const curDeps = curPkg[section] || {};
        const allNames = new Set([...Object.keys(prevDeps), ...Object.keys(curDeps)]);
        for (const dep of allNames) {
          if (!(dep in prevDeps)) {
            changes.push({ name: dep, section, type: 'added', from: null, to: curDeps[dep] });
          } else if (!(dep in curDeps)) {
            changes.push({ name: dep, section, type: 'removed', from: prevDeps[dep], to: null });
          } else if (prevDeps[dep] !== curDeps[dep]) {
            changes.push({ name: dep, section, type: 'updated', from: prevDeps[dep], to: curDeps[dep] });
          }
        }
      }
      packageHistory.push({ sha, date, subject: subj.join('\t'), changes });
      prevPkg = curPkg;
    }
  }

  const tagsRaw = gitExec(repoPath, [
    'for-each-ref',
    '--sort=-creatordate',
    '--format=%(refname:short)%09%(creatordate:iso-strict)%09%(objectname:short)',
    'refs/tags'
  ]);
  const tags = tagsRaw
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      const [name, date, sha] = line.split('\t');
      return { name, date, sha };
    });

  const listTree = (oid, prefix) =>
    gitExec(repoPath, ['ls-tree', '-r', '--name-only', oid, prefix])
      .split('\n')
      .filter(Boolean);

  const baselineSrc = listTree(baselineOid, 'src');
  const cutoffSrc = listTree(cutoffOid, 'src');
  const baselineTests = listTree(baselineOid, 'tests');
  const cutoffTests = listTree(cutoffOid, 'tests');
  const baselineDocs = listTree(baselineOid, 'docs');
  const cutoffDocs = listTree(cutoffOid, 'docs');

  const isTestFile = (p) => /\.(test|spec)\.(js|jsx|ts|tsx)$/.test(p);
  const isDoc = (p) => p.endsWith('.md'); // docs/ also holds images
  const isLocaleJson = (p) => /^src\/translations\/[a-zA-Z0-9_-]+\.json$/.test(p);

  const treeComparison = {
    baselineOid,
    cutoffOid,
    unitTestFiles: {
      baseline: baselineSrc.filter(isTestFile).length,
      cutoff: cutoffSrc.filter(isTestFile).length
    },
    e2eTestFiles: {
      baseline: baselineTests.filter(isTestFile).length,
      cutoff: cutoffTests.filter(isTestFile).length
    },
    localeFiles: {
      baseline: baselineSrc.filter(isLocaleJson).length,
      cutoff: cutoffSrc.filter(isLocaleJson).length
    },
    docsFiles: {
      baseline: baselineDocs.filter(isDoc).length,
      cutoff: cutoffDocs.filter(isDoc).length
    },
    tsFiles: {
      baseline:
        baselineSrc.filter((p) => /\.(ts|tsx)$/.test(p)).length +
        baselineTests.filter((p) => /\.(ts|tsx)$/.test(p)).length,
      cutoff:
        cutoffSrc.filter((p) => /\.(ts|tsx)$/.test(p)).length +
        cutoffTests.filter((p) => /\.(ts|tsx)$/.test(p)).length
    }
  };

  console.log(`   Local git: ${commits.length} commits in range ${baselineOid.slice(0, 8)}..${cutoffOid.slice(0, 8)}`);
  return {
    headOid,
    baselineOid,
    cutoffOid,
    preAuthors: Array.from(preAuthorMap.values()),
    commits,
    packageBaseline: pkgBaseline,
    packageCutoff: pkgCutoff,
    packageHistory,
    tags,
    treeComparison
  };
}

function collectActiveLogins(deepPRs, deepIssues, bulkComments, githubCommits, discussions, windowStart, windowEnd) {
  const inWin = (d) => d && d >= windowStart && d <= windowEnd;
  const logins = new Set();
  const add = (actor) => {
    if (actor && actor.login && actor.__typename !== 'Bot') logins.add(actor.login);
  };
  for (const pr of deepPRs) {
    if (inWin(pr.createdAt) || inWin(pr.mergedAt) || inWin(pr.closedAt)) add(pr.author);
    if (inWin(pr.mergedAt)) add(pr.mergedBy);
    for (const c of pr.comments?.nodes || []) if (inWin(c.createdAt)) add(c.author);
    for (const r of pr.reviews?.nodes || []) if (inWin(r.submittedAt)) add(r.author);
  }
  for (const iss of deepIssues) {
    if (inWin(iss.createdAt)) add(iss.author);
    for (const c of iss.comments?.nodes || []) if (inWin(c.createdAt)) add(c.author);
  }
  for (const c of bulkComments.issueComments) {
    if (inWin(c.createdAt) && c.authorLogin && c.authorType !== 'Bot') logins.add(c.authorLogin);
  }
  for (const c of bulkComments.pullReviewComments) {
    if (inWin(c.createdAt) && c.authorLogin && c.authorType !== 'Bot') logins.add(c.authorLogin);
  }
  for (const c of githubCommits) {
    if (c.authorLogin && c.authorType !== 'Bot') logins.add(c.authorLogin);
  }
  for (const d of discussions) {
    if (inWin(d.createdAt)) add(d.author);
    for (const c of d.comments?.nodes || []) {
      if (inWin(c.createdAt)) add(c.author);
      for (const r of c.replies?.nodes || []) if (inWin(r.createdAt)) add(r.author);
    }
  }
  return Array.from(logins).sort();
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const year = opts.year;
  const windowStart = `${year}-01-01T00:00:00Z`;
  const yearEnd = `${year}-12-31T23:59:59Z`;
  const extractedAt = opts.cutoff || new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
  const windowEnd = extractedAt < yearEnd ? extractedAt : yearEnd;
  const isYearToDate = extractedAt < yearEnd;

  mkdirSync(CACHE_DIR, { recursive: true });

  console.log(`=== Cboard Wrapped ${year} Raw Data Extraction ===`);
  console.log(`Window: ${windowStart} -> ${windowEnd} (YTD: ${isYearToDate})`);

  const repoMeta = fetchRepoMetadata();
  const defaultBranch = repoMeta.defaultBranchRef.name;
  const publicOrgMembers = fetchPublicOrgMembers();

  const prIndex = fetchAllPullRequestsIndex(opts.reuseIndex || opts.resume);
  writeJson('prs-index.json', prIndex);

  const issueIndex = fetchAllIssuesIndex(opts.reuseIndex || opts.resume);
  writeJson('issues-index.json', issueIndex);

  const touchesWindow = (item) =>
    item.state === 'OPEN' ||
    (item.createdAt && item.createdAt >= windowStart) ||
    (item.updatedAt && item.updatedAt >= windowStart) ||
    (item.closedAt && item.closedAt >= windowStart) ||
    (item.mergedAt && item.mergedAt >= windowStart);

  const prNumbersToDeepFetch = prIndex.filter(touchesWindow).map((p) => p.number);
  const issueNumbersToDeepFetch = issueIndex.filter(touchesWindow).map((i) => i.number);

  const cachedDeepPRs = opts.resume ? readJsonIfExists('prs-deep.json') : null;
  const deepPRs = cachedDeepPRs || fetchDeepPullRequests(prNumbersToDeepFetch);
  if (!cachedDeepPRs) writeJson('prs-deep.json', deepPRs);
  else console.log(`5/11 Reusing cached deep PRs (${deepPRs.length}).`);

  const cachedDeepIssues = opts.resume ? readJsonIfExists('issues-deep.json') : null;
  const deepIssues = cachedDeepIssues || fetchDeepIssues(issueNumbersToDeepFetch);
  if (!cachedDeepIssues) writeJson('issues-deep.json', deepIssues);
  else console.log(`6/11 Reusing cached deep issues (${deepIssues.length}).`);

  const cachedBulkComments = opts.resume ? readJsonIfExists('bulk-comments.json') : null;
  const bulkComments = cachedBulkComments || fetchBulkRestComments(windowStart);
  if (!cachedBulkComments) writeJson('bulk-comments.json', bulkComments);
  else console.log(`7/11 Reusing cached bulk comments.`);

  const cachedGithubCommits = opts.resume ? readJsonIfExists('github-commits.json') : null;
  const githubCommits = cachedGithubCommits || fetchGithubCommits(defaultBranch, windowStart, windowEnd);
  if (!cachedGithubCommits) writeJson('github-commits.json', githubCommits);
  else console.log(`8/11 Reusing cached GitHub commits (${githubCommits.length}).`);

  const extras = fetchStarsForksReleasesDiscussions();
  writeJson('extras.json', extras);

  const activeLogins = collectActiveLogins(
    deepPRs,
    deepIssues,
    bulkComments,
    githubCommits,
    extras.discussions,
    windowStart,
    windowEnd
  );
  const preWindowHistory = fetchPreWindowInvolvement(activeLogins, year);
  writeJson('pre-window-history.json', preWindowHistory);

  const localGit = extractLocalGitData(opts.repoPath, defaultBranch, windowStart, windowEnd);
  if (localGit) {
    writeJson('local-git.json', localGit);
  }

  const metadata = {
    repo: FULL_REPO,
    year,
    windowStart,
    windowEnd,
    extractedAt,
    isYearToDate,
    defaultBranch,
    defaultBranchHeadOid: repoMeta.defaultBranchRef.target.oid,
    defaultBranchHeadDate: repoMeta.defaultBranchRef.target.committedDate,
    counts: {
      totalHistoricalPRs: prIndex.length,
      deepFetchedPRs: deepPRs.length,
      totalHistoricalIssues: issueIndex.length,
      deepFetchedIssues: deepIssues.length,
      restIssueCommentsSinceStart: bulkComments.issueComments.length,
      restPullReviewCommentsSinceStart: bulkComments.pullReviewComments.length,
      githubCommitsInWindow: githubCommits.length,
      localGitCommitsInWindow: localGit ? localGit.commits.length : null,
      activeAccountsCheckedForHistory: activeLogins.length,
      stargazers: extras.stargazers.length,
      forks: extras.forks.length,
      releases: extras.releases.length,
      discussions: extras.discussions.length,
      publishedAdvisories: extras.publishedAdvisories.length
    }
  };

  writeJson('metadata.json', { metadata, repoMeta, publicOrgMembers });

  console.log('\nExtraction complete! Summary:');
  console.log(JSON.stringify(metadata.counts, null, 2));
}

try {
  main();
} catch (err) {
  console.error('Extraction failed:', err);
  process.exit(1);
}
