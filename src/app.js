/**
 * Cboard Wrapped 2026 — Main Static Experience Entrypoint
 * Loads precomputed ./data/wrapped-2026.json (zero runtime GitHub API calls).
 */

import { escapeHtml, renderHeatmap, renderHorizontalBars, renderMonthlyChart, renderMonthlyTable } from './charts.js';
import { initPersonalWrapped, renderRecognitionAndWall } from './personal.js';
import { buildMarkdownSummary, downloadCanvasPng, renderCommunityShareCard } from './share-card.js';

const REACTION_EMOJI = {
  THUMBS_UP: { symbol: '👍', label: 'Thumbs Up' },
  HEART: { symbol: '❤️', label: 'Heart' },
  ROCKET: { symbol: '🚀', label: 'Rocket' },
  LAUGH: { symbol: '😄', label: 'Laugh' },
  EYES: { symbol: '👀', label: 'Eyes' },
  HOORAY: { symbol: '🎉', label: 'Hooray' },
  CONFUSED: { symbol: '😕', label: 'Confused' },
  THUMBS_DOWN: { symbol: '👎', label: 'Thumbs Down' }
};

function fmt(n) {
  return Number(n).toLocaleString('en-US');
}

function formatUtcDatePretty(iso) {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC'
  });
}

function formatPathWithBreaks(path) {
  return escapeHtml(path).replace(/\//g, '/<wbr>');
}

function initThemeToggle() {
  const btn = document.getElementById('theme-toggle');
  const labelEl = btn.querySelector('.theme-label');

  const applyTheme = (theme) => {
    document.documentElement.setAttribute('data-theme', theme);
    const isDark = theme === 'dark';
    btn.setAttribute('aria-pressed', String(isDark));
    btn.setAttribute('aria-label', isDark ? 'Switch to light theme' : 'Switch to dark theme');
    labelEl.textContent = isDark ? 'Light' : 'Dark';
    const logoSrc = isDark ? './assets/logo-white.svg' : './assets/logo-violet.svg';
    document.querySelectorAll('img[data-theme-logo]').forEach((img) => {
      img.setAttribute('src', logoSrc);
    });
  };

  let saved = null;
  try {
    saved = window.localStorage.getItem('cboard-wrapped-theme');
  } catch {
    // Ignore storage restriction
  }
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  applyTheme(saved || (prefersDark ? 'dark' : 'light'));

  btn.addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    try {
      window.localStorage.setItem('cboard-wrapped-theme', next);
    } catch {
      // Ignore
    }
  });
}

function initScrollSpy() {
  const navLinks = [...document.querySelectorAll('.chapter-pill')];
  const targets = navLinks
    .map((a) => ({ link: a, el: document.querySelector(a.getAttribute('href')) }))
    .filter((x) => x.el);

  if (targets.length === 0) return;

  let ticking = false;
  const updateActive = () => {
    ticking = false;
    const probeY = window.scrollY + 130;
    let current = null;
    for (const item of targets) {
      if (item.el.offsetTop <= probeY) {
        current = item;
      }
    }
    for (const item of targets) {
      if (item === current) item.link.setAttribute('aria-current', 'true');
      else item.link.removeAttribute('aria-current');
    }
  };

  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateActive);
      }
    },
    { passive: true }
  );
  updateActive();
}

function renderHero(data) {
  const { meta, headline } = data;
  const ytdPill = document.getElementById('hero-ytd-pill');
  const prettyEnd = formatUtcDatePretty(meta.windowEndUtc);
  const cutoffTime = meta.windowEndUtc.slice(11, 16);
  ytdPill.textContent = meta.isYearToDate
    ? `Year-to-Date Snapshot · Jan 1 – ${prettyEnd} (${cutoffTime} UTC)`
    : `Full Year · Jan 1 – Dec 31, ${meta.year} UTC`;

  const numbersIntro = document.getElementById('numbers-intro');
  if (numbersIntro) {
    numbersIntro.innerHTML = `Every figure below counts verified human activity on <code>${escapeHtml(meta.repository)}</code> between January 1 and ${escapeHtml(prettyEnd)} (${escapeHtml(cutoffTime)} UTC). Automated bots are separated transparently rather than inflating community totals.`;
  }
  const themesIntro = document.getElementById('themes-intro');
  if (themesIntro) {
    themesIntro.textContent = `Rather than trusting sparse labels, every one of ${meta.year}’s ${fmt(headline.humanPrsMerged)} merged human pull requests was categorized by its primary change type (left) and every product area it touched (right — a single PR often improves multiple areas).`;
  }
  const changeTypeCaption = document.getElementById('change-type-caption');
  if (changeTypeCaption) {
    changeTypeCaption.textContent = `Mutually exclusive classification summing to ${fmt(headline.humanPrsMerged)} merged human PRs.`;
  }
  const personalIntro = document.getElementById('personal-intro');
  if (personalIntro) {
    personalIntro.textContent = `No login, no tracking, no runtime API calls. Pick any of the ${fmt(headline.uniqueHumanContributors)} contributors from ${meta.year} — whether you shipped pull requests, reported an accessibility bug, or proofread translations — to view and export your personal recap card.`;
  }

  const heroTiles = document.getElementById('hero-tiles');
  const cards = [
    {
      num: fmt(headline.uniqueHumanContributors),
      label: 'Human Contributors',
      sub: `${headline.firstTimeContributors} first-time · ${headline.returningContributors} returning`,
      tone: 'sky'
    },
    {
      num: fmt(headline.humanPrsMerged),
      label: 'Human PRs Merged',
      sub: `${headline.firstEverMergedPrContributors} first-ever Cboard PRs`,
      tone: 'yellow'
    },
    {
      num: fmt(headline.humanCommits),
      label: 'Human Commits',
      sub: `${fmt(headline.humanNonMergeCommits)} non-merge on master`,
      tone: 'lavender'
    },
    {
      num: fmt(headline.releasesPublished),
      label: 'GitHub Releases',
      sub: `+${headline.newStars} stars · ${headline.issuesResolvedBy2026Work} issues resolved`,
      tone: 'green'
    }
  ];

  heroTiles.innerHTML = cards
    .map(
      (c) => `
      <div class="hero-aac-tile hero-aac-tile--${c.tone}">
        <span class="hero-tile-num">${escapeHtml(c.num)}</span>
        <span class="hero-tile-label">${escapeHtml(c.label)}</span>
        <span class="hero-tile-sub">${escapeHtml(c.sub)}</span>
      </div>
    `
    )
    .join('');
}

function renderNumbers(data) {
  const h = data.headline;
  const grid = document.getElementById('numbers-grid');

  const items = [
    {
      accent: 'sky',
      kicker: 'People',
      value: fmt(h.uniqueHumanContributors),
      label: 'Unique human contributors',
      detail: `${h.firstTimeContributors} first-time contributors, ${h.returningContributors} returning, and ${h.multiRoleContributors} contributing across multiple roles.`
    },
    {
      accent: 'lavender',
      kicker: 'Pull Requests',
      value: fmt(h.humanPrsMerged),
      label: 'Human PRs merged',
      detail: `Out of ${fmt(h.humanPrsOpened)} human PRs opened in 2026, including ${h.firstEverMergedPrContributors} people landing their first-ever merged Cboard PR.`
    },
    {
      accent: 'yellow',
      kicker: 'Issues',
      value: fmt(h.issuesResolvedBy2026Work),
      label: 'Issues resolved by 2026 work',
      detail: `${fmt(h.issuesClosed)} closed total (${h.issuesHistoricalHousekeeping} prior-year housekeeping closures and ${h.issuesClosedNotPlannedOrDuplicate} not planned/duplicate); ${fmt(h.issuesOpened)} opened.`
    },
    {
      accent: 'green',
      kicker: 'Code & History',
      value: fmt(h.humanCommits),
      label: 'Human commits on master',
      detail: `${fmt(h.humanNonMergeCommits)} non-merge commits across ${h.uniqueCodeAuthors} code authors.`
    },
    {
      accent: 'coral',
      kicker: 'Collaboration',
      value: fmt(h.humanReviews),
      label: 'Human code reviews',
      detail: `By ${h.uniqueReviewers} reviewers, alongside ${fmt(h.humanCommentsTotal)} human comments (${h.humanIssueComments} issue, ${h.humanPrComments} PR, ${h.humanInlineReviewComments} inline review).`
    },
    {
      accent: 'sky',
      kicker: 'Releases & Reach',
      value: `${h.releasesPublished} releases`,
      label:
        data.rhythm.releases.length >= 2
          ? `${data.rhythm.releases[0].tag} → ${data.rhythm.releases[data.rhythm.releases.length - 1].tag}`
          : 'Published on GitHub',
      detail: `+${h.newStars} new GitHub stars (${fmt(h.totalStars)} total) and +${h.newPublicForksExisting} existing public forks created in 2026.`
    }
  ];

  grid.innerHTML = items
    .map(
      (it) => `
      <article class="aac-folder-card stat-tile accent-${it.accent}">
        <span class="folder-kicker">${escapeHtml(it.kicker)}</span>
        <span class="stat-value">${escapeHtml(it.value)}</span>
        <span class="stat-label">${escapeHtml(it.label)}</span>
        <p class="stat-detail">${escapeHtml(it.detail)}</p>
      </article>
    `
    )
    .join('');

  const b = h.botsExcluded;
  document.getElementById('bots-disclosure').innerHTML = `
    <strong>Transparent bot separation:</strong> Automated accounts (Dependabot, Copilot, Codex, GitHub Advanced Security, and Claude) accounted for
    <strong>${b.prsOpened}</strong> opened PRs (<strong>${b.prsMerged}</strong> merged), <strong>${b.commits}</strong> commits, <strong>${b.reviews}</strong> reviews, and <strong>${b.comments}</strong> comments.
    All automated activity is excluded from the human community metrics above. Note also that GitHub’s fork API only reports currently existing public forks, and repository activity does not capture Crowdin or Discord participation.
  `;
}

function renderRhythm(data) {
  const r = data.rhythm;
  const highlightsEl = document.getElementById('rhythm-highlights');

  highlightsEl.innerHTML = `
    <div class="mini-highlight">
      <div class="mini-highlight-val">${r.activeHumanDays} / ${r.totalDaysInWindow}</div>
      <div class="mini-highlight-label">Days with human activity</div>
      <div class="mini-highlight-sub">${r.activeHumanDaysPct}% of UTC days in the reporting window</div>
    </div>
    <div class="mini-highlight">
      <div class="mini-highlight-val">${r.longestCommunityStreak.days} days</div>
      <div class="mini-highlight-label">Longest community streak</div>
      <div class="mini-highlight-sub">${escapeHtml(r.longestCommunityStreak.startDate)} → ${escapeHtml(r.longestCommunityStreak.endDate)}</div>
    </div>
    <div class="mini-highlight">
      <div class="mini-highlight-val">${escapeHtml(r.peakMonthByMergedPrs.label)} (${r.peakMonthByMergedPrs.count})</div>
      <div class="mini-highlight-label">Busiest month by merged PRs</div>
      <div class="mini-highlight-sub">Testing overhaul, modernization &amp; external PR wave</div>
    </div>
    <div class="mini-highlight">
      <div class="mini-highlight-val">${escapeHtml(r.peakMonthByStars.label)} (+${r.peakMonthByStars.count})</div>
      <div class="mini-highlight-label">Peak month for new stars</div>
      <div class="mini-highlight-sub">Coincided with Eye Control &amp; offline symbol caching</div>
    </div>
  `;

  const subtitleEl = document.getElementById('monthly-chart-subtitle');
  if (!data.meta.isYearToDate) {
    subtitleEl.textContent = 'Full-year monthly totals across January – December 2026 (UTC). Dots mark GitHub release months.';
  }

  const chartWrap = document.getElementById('monthly-chart-wrap');
  const tabs = document.getElementById('monthly-metric-tabs');
  let activeMetric = 'prsMerged';
  renderMonthlyChart(chartWrap, r.monthly, activeMetric);

  tabs.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-metric]');
    if (!btn) return;
    activeMetric = btn.dataset.metric;
    tabs.querySelectorAll('button[data-metric]').forEach((b) => {
      const on = b === btn;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    renderMonthlyChart(chartWrap, r.monthly, activeMetric);
  });

  // Releases timeline rail
  const railEl = document.getElementById('releases-rail');
  railEl.innerHTML =
    `<span class="releases-rail-label">2026 GitHub Releases (${r.releases.length}):</span>` +
    r.releases
      .map(
        (rel) => `
        <a class="release-chip" href="${escapeHtml(rel.url)}" target="_blank" rel="noopener noreferrer" title="Published ${escapeHtml(rel.date)} by @${escapeHtml(rel.author || 'maintainer')}">
          <span>${escapeHtml(rel.tag)}</span>
          <span aria-hidden="true">· ${escapeHtml(rel.date.slice(5))}</span>
        </a>
      `
      )
      .join('');

  renderMonthlyTable(document.getElementById('monthly-data-table'), r.monthly);
  renderHeatmap(
    document.getElementById('heatmap-grid'),
    document.getElementById('heatmap-inspector'),
    document.getElementById('heatmap-summary-table'),
    r.calendarDays
  );
}

function renderThemes(data) {
  const wb = data.workBreakdown;
  renderHorizontalBars(
    document.getElementById('change-type-bars'),
    wb.byChangeType,
    wb.totalMergedHumanPrs,
    ['var(--brand)', 'var(--sky-bar)', 'var(--green-bar)', 'var(--lavender-bar)', 'var(--yellow-bar)', 'var(--coral-bar)']
  );
  renderHorizontalBars(
    document.getElementById('product-area-bars'),
    wb.byProductArea,
    wb.totalMergedHumanPrs,
    ['var(--sky-bar)', 'var(--brand)', 'var(--green-bar)', 'var(--lavender-bar)', 'var(--coral-bar)', 'var(--yellow-bar)']
  );
}

function renderMission(data) {
  const grid = document.getElementById('mission-grid');
  grid.innerHTML = data.missionHighlights
    .map(
      (m) => `
      <article class="aac-folder-card mission-card accent-${escapeHtml(m.accent)}">
        <span class="folder-kicker">${escapeHtml(m.category)}</span>
        <h3>${escapeHtml(m.title)}</h3>
        <p>${escapeHtml(m.benefit)}</p>
        <div class="artifact-links">
          ${m.links
            .map(
              (l) => `
            <a class="artifact-link" href="${escapeHtml(l.url)}" target="_blank" rel="noopener noreferrer">
              ${escapeHtml(l.label)} ↗
            </a>
          `
            )
            .join('')}
        </div>
        <div class="mission-contributors">
          Contributors: ${m.contributors.map((u) => `@${escapeHtml(u)}`).join(', ')}
        </div>
      </article>
    `
    )
    .join('');
}

function renderInvisibleWork(data) {
  const iw = data.invisibleWork;
  const tc = iw.treeComparison;

  const baCards = [
    {
      label: 'Unit Test Files (src/)',
      from: tc.unitTestFiles.baseline,
      to: tc.unitTestFiles.cutoff,
      delta: `+${tc.unitTestFiles.cutoff - tc.unitTestFiles.baseline} files (+${Math.round(((tc.unitTestFiles.cutoff - tc.unitTestFiles.baseline) / tc.unitTestFiles.baseline) * 100)}%)`
    },
    {
      label: 'Playwright E2E Specs',
      from: tc.e2eTestFiles.baseline,
      to: tc.e2eTestFiles.cutoff,
      delta: `+${tc.e2eTestFiles.cutoff - tc.e2eTestFiles.baseline} spec suites`
    },
    {
      label: 'Architecture Docs (docs/)',
      from: tc.docsFiles.baseline,
      to: tc.docsFiles.cutoff,
      delta: 'Sync engine & telemetry specs added'
    },
    {
      label: 'Dependencies Evolved',
      from: `+${iw.dependencies.addedCount}`,
      to: `−${iw.dependencies.removedCount}`,
      delta: `${iw.dependencies.updatedCount} packages updated`
    }
  ];

  document.getElementById('before-after-grid').innerHTML = baCards
    .map(
      (c) => `
      <div class="ba-card">
        <div class="ba-label">${escapeHtml(c.label)}</div>
        <div class="ba-numbers">
          <span class="ba-from">${escapeHtml(c.from)}</span>
          <span class="ba-arrow" aria-hidden="true">→</span>
          <span class="ba-to">${escapeHtml(c.to)}</span>
        </div>
        <div class="ba-delta">${escapeHtml(c.delta)}</div>
      </div>
    `
    )
    .join('');

  document.getElementById('invisible-milestones').innerHTML = iw.milestones
    .map(
      (m) => `
      <article class="surface-card milestone-card">
        <h3>${escapeHtml(m.title)}</h3>
        <p>${escapeHtml(m.detail)}</p>
        <div class="artifact-links">
          ${m.links
            .map(
              (l) => `
            <a class="artifact-link" href="${escapeHtml(l.url)}" target="_blank" rel="noopener noreferrer">
              PR ${escapeHtml(l.label)} ↗
            </a>
          `
            )
            .join('')}
        </div>
      </article>
    `
    )
    .join('');

  document.getElementById('deps-panel').innerHTML = `
    <h3>Package Ledger (Jan 1 → ${escapeHtml(data.meta.windowEndUtc.slice(0, 10))})</h3>
    <p class="card-caption">Comparing <code>package.json</code> at baseline commit <code>${escapeHtml(data.meta.baselineCommitSha.slice(0, 8))}</code> against <code>${escapeHtml(data.meta.snapshotCommitSha.slice(0, 8))}</code>.</p>
    <div class="deps-columns">
      <div>
        <strong>Added (${iw.dependencies.addedCount})</strong>
        <div class="dep-chip-list">
          ${iw.dependencies.added.map((d) => `<span class="dep-chip dep-chip--added">+ ${escapeHtml(d)}</span>`).join('')}
        </div>
      </div>
      <div>
        <strong>Retired / Removed (${iw.dependencies.removedCount})</strong>
        <div class="dep-chip-list">
          ${iw.dependencies.removed.map((d) => `<span class="dep-chip dep-chip--removed">− ${escapeHtml(d)}</span>`).join('')}
        </div>
      </div>
    </div>
  `;
}

function renderGreatestHits(data) {
  const grid = document.getElementById('hits-grid');
  grid.innerHTML = data.greatestHits
    .map(
      (hit) => `
      <article class="aac-folder-card hit-card accent-${escapeHtml(hit.accent)}">
        <span class="folder-kicker">${escapeHtml(hit.award)}</span>
        <div class="hit-stat">${escapeHtml(hit.stat)}</div>
        <div class="hit-stat-sub">${escapeHtml(hit.statLabel)}</div>
        <h3>${escapeHtml(hit.title)}</h3>
        <p>${escapeHtml(hit.description)}</p>
        <div class="artifact-links">
          <a class="artifact-link" href="${escapeHtml(hit.url)}" target="_blank" rel="noopener noreferrer">
            Open on GitHub ↗
          </a>
          ${
            hit.secondaryUrl
              ? `<a class="artifact-link" href="${escapeHtml(hit.secondaryUrl)}" target="_blank" rel="noopener noreferrer">
                  ${escapeHtml(hit.secondaryLabel || 'Related PR')} ↗
                </a>`
              : ''
          }
        </div>
      </article>
    `
    )
    .join('');
}

function renderTriviaAndQuiz(data) {
  const t = data.trivia;
  const quizGrid = document.getElementById('quiz-grid');
  const scoreEl = document.getElementById('quiz-score');
  const answered = new Map();

  const updateScore = () => {
    let correct = 0;
    for (const v of answered.values()) if (v) correct++;
    scoreEl.textContent = `${answered.size} / ${t.quiz.length} answered · ${correct} correct`;
  };

  quizGrid.innerHTML = t.quiz
    .map(
      (q, idx) => `
      <article class="quiz-card" data-qid="${escapeHtml(q.id)}">
        <p class="quiz-question">Q${idx + 1}. ${escapeHtml(q.question)}</p>
        <div class="quiz-options">
          ${q.options
            .map(
              (opt) => `
            <button type="button" class="quiz-opt-btn" data-opt="${escapeHtml(opt.id)}">
              ${escapeHtml(opt.label)}
            </button>
          `
            )
            .join('')}
        </div>
        <div class="quiz-feedback" aria-live="polite" hidden></div>
      </article>
    `
    )
    .join('');

  quizGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('button.quiz-opt-btn');
    if (!btn || btn.disabled) return;
    const card = btn.closest('.quiz-card');
    const q = t.quiz.find((item) => item.id === card.dataset.qid);
    if (!q || answered.has(q.id)) return;

    const picked = btn.dataset.opt;
    const isRight = picked === q.correctId;
    answered.set(q.id, isRight);

    card.querySelectorAll('button.quiz-opt-btn').forEach((b) => {
      b.disabled = true;
      if (b.dataset.opt === q.correctId) b.classList.add('is-correct');
      else if (b === btn && !isRight) b.classList.add('is-wrong');
    });

    const fb = card.querySelector('.quiz-feedback');
    fb.hidden = false;
    const isExternal = /^https?:\/\//.test(q.linkUrl);
    fb.innerHTML = `
      <strong>${isRight ? 'Spot on!' : 'Good guess!'}</strong> ${escapeHtml(q.explanation)}
      <div style="margin-top:8px;">
        <a class="artifact-link" href="${escapeHtml(q.linkUrl)}"${isExternal ? ' target="_blank" rel="noopener noreferrer"' : ''}>
          ${escapeHtml(q.linkLabel)}${isExternal ? ' ↗' : ''}
        </a>
      </div>
    `;
    updateScore();
  });

  // Trivia cards shelf
  const triviaGrid = document.getElementById('trivia-grid');
  triviaGrid.innerHTML = `
    <article class="surface-card">
      <h3>Most Modified Production Source Files</h3>
      <p class="card-caption">Excluding tests, lockfiles, and translation strings (ranked by merged human PRs).</p>
      <ol class="file-rank-list">
        ${t.mostModifiedFiles
          .slice(0, 6)
          .map(
            (f) => `
          <li class="file-rank-item">
            <span class="file-path">${formatPathWithBreaks(f.path)}</span>
            <span class="file-badge">${f.mergedPrs} PRs · ${f.commits} commits</span>
          </li>
        `
          )
          .join('')}
      </ol>
    </article>

    <article class="surface-card">
      <h3>GitHub Reactions &amp; Most Updated Deps</h3>
      <p class="card-caption">${t.totalReactions} total GitHub reactions recorded across 2026 PRs, issues, and comments.</p>
      <div class="reaction-pill-grid">
        ${t.reactions
          .map((r) => {
            const meta = REACTION_EMOJI[r.type] || { symbol: '✨', label: r.type };
            return `<span class="reaction-pill" aria-label="${escapeHtml(meta.label)}: ${r.count}">
              <span aria-hidden="true">${meta.symbol}</span>
              <span>${r.count}</span>
            </span>`;
          })
          .join('')}
      </div>
      <h4 style="margin:20px 0 6px;font-family:var(--font-display);font-size:0.96rem;">Most Frequently Updated Dependencies</h4>
      <ul class="file-rank-list">
        ${t.mostUpdatedDeps
          .slice(0, 4)
          .map(
            (d) => `
          <li class="file-rank-item">
            <span class="file-path">${formatPathWithBreaks(d.name)}</span>
            <span class="file-badge">${d.updates}× updated</span>
          </li>
        `
          )
          .join('')}
      </ul>
    </article>

    <article class="surface-card">
      <h3>Largest Non-Revert Cleanups</h3>
      <p class="card-caption">Meaningful net line removals in production, test, and documentation files (excluding lockfiles).</p>
      <ul class="file-rank-list">
        ${t.largestNonRevertCleanups
          .map(
            (c) => `
          <li class="file-rank-item">
            <div>
              <a href="${escapeHtml(c.url)}" target="_blank" rel="noopener noreferrer" style="font-weight:700;">#${c.number}</a>
              <span> ${escapeHtml(c.title)}</span>
            </div>
            <span class="file-badge">${c.netLines} lines</span>
          </li>
        `
          )
          .join('')}
      </ul>
      <div class="disclosure-strip" style="margin-top:16px;">
        <strong>Repo milestone ahead:</strong> Cboard’s first commit landed on <code>2017-02-10</code> — meaning the project turns <strong>10 years old</strong> on <strong>February 10, 2027</strong>.
      </div>
    </article>
  `;
}

function renderHealth(data) {
  const ch = data.chaoss;
  const grid = document.getElementById('health-grid');

  const cards = [
    {
      tag: 'CHAOSS · Contributor Absence Factor',
      metric: `${ch.contributorAbsenceFactor.mergedHumanPrs.factor} person / ${ch.contributorAbsenceFactor.humanCommits.factor} people`,
      title: 'High core concentration (50% threshold)',
      body: `1 maintainer authored ${ch.contributorAbsenceFactor.mergedHumanPrs.top1SharePct}% of merged human PRs (2 people authored ${ch.contributorAbsenceFactor.humanCommits.top2SharePct}% of commits). External contributors authored ${ch.coreVsExternalMergedPrs.external}/${data.headline.humanPrsMerged} (${ch.coreVsExternalMergedPrs.externalSharePct}%) merged PRs, accelerating sharply in December.`
    },
    {
      tag: 'CHAOSS · Peer Review Coverage',
      metric: `${ch.peerReviewCoverage.withFormalPeerReviewPct}%`,
      title: `${ch.peerReviewCoverage.withFormalPeerReview} of ${ch.peerReviewCoverage.totalMergedHumanPrs} merged PRs formally reviewed`,
      body: `All ${ch.peerReviewCoverage.externalAnyPeerInteraction}/${ch.peerReviewCoverage.externalTotal} merged external PRs were reviewed or merged by a core maintainer (${ch.peerReviewCoverage.externalFormalPeerReview} formal reviews), while many rapid core test/docs PRs in December were self-merged.`
    },
    {
      tag: 'CHAOSS · Time to First Human Response (PRs)',
      metric: `${ch.timeToFirstHumanResponse.externalPrs.medianHours}h`,
      title: 'Median response on external PRs (when answered)',
      body: `Of ${ch.timeToFirstHumanResponse.externalPrs.total} external PRs opened in 2026, ${ch.timeToFirstHumanResponse.externalPrs.responded} received a human response, ${ch.timeToFirstHumanResponse.externalPrs.openWithoutResponse} remain open awaiting review, and ${ch.timeToFirstHumanResponse.externalPrs.closedWithoutResponse} closed without another human commenting.`
    },
    {
      tag: 'CHAOSS · PR Merge Speed',
      metric: `${ch.timeToMergeHours.allHuman.median}h`,
      title: `Median PR time to merge (IQR ${ch.timeToMergeHours.allHuman.p25}h – ${ch.timeToMergeHours.allHuman.p75}h)`,
      body: `Core PRs merged quickly (median ${ch.timeToMergeHours.core.median}h across ${ch.timeToMergeHours.core.n} PRs); external PRs took a median of ${ch.timeToMergeHours.external.median}h across ${ch.timeToMergeHours.external.n} merged PRs.`
    },
    {
      tag: 'CHAOSS · Issue Resolution & Response',
      metric: `${ch.issueResolutionDays.allResolvedBy2026Work.median} days`,
      title: 'Median resolution duration (2026 resolved issues)',
      body: `${ch.issueResolutionDays.openedAndResolvedIn2026.median} days for issues both opened and resolved in 2026. Across ${ch.timeToFirstHumanResponse.allHumanIssues.total} issues opened, ${ch.timeToFirstHumanResponse.allHumanIssues.responded} received a comment from another human (median ${Math.round(ch.timeToFirstHumanResponse.allHumanIssues.medianHours / 24 * 10) / 10} days).`
    },
    {
      tag: 'CHAOSS · Open Backlog Trend',
      metric: `${ch.backlog.issues.startOfYear} → ${ch.backlog.issues.atCutoff}`,
      title: `Open issues (+${ch.backlog.issues.netChange}) · Open PRs ${ch.backlog.pullRequests.startOfYear} → ${ch.backlog.pullRequests.atCutoff}`,
      body: `Open issues rose by ${ch.backlog.issues.netChange} over the window (including systematic accessibility and engineering-health tracking issues opened in Nov–Dec).`
    }
  ];

  grid.innerHTML = cards
    .map(
      (c) => `
      <article class="health-card">
        <span class="health-tag">${escapeHtml(c.tag)}</span>
        <div class="health-metric">${escapeHtml(c.metric)}</div>
        <h3>${escapeHtml(c.title)}</h3>
        <p>${escapeHtml(c.body)}</p>
      </article>
    `
    )
    .join('');

  document.getElementById('candid-takeaways').innerHTML = `
    <h3>What these numbers tell us heading into 2027</h3>
    <ul>
      <li><strong>External onboarding works when maintainers have bandwidth:</strong> Once contributors got fast feedback in December, 6 brand-new external authors landed 12 merged PRs in 4 days — yet <strong>${ch.timeToFirstHumanResponse.externalPrs.openWithoutResponse} external PRs opened in 2026 are still open without a human response</strong>, representing ready-made community goodwill waiting for triage (<a href="https://github.com/cboard-org/cboard/pulls?q=is%3Apr+is%3Aopen+sort%3Aupdated-asc" target="_blank" rel="noopener noreferrer">view open PRs ↗</a>).</li>
      <li><strong>Bus-factor concentration remains real:</strong> A Contributor Absence Factor of 1 (merged PRs) and 2 (commits) highlights how heavily Cboard depends on a small core team. Growing trusted reviewers and spreading merge/review ownership would materially reduce sustainability risk.</li>
      <li><strong>Stronger automated guardrails complement lean peer review:</strong> With only ${ch.peerReviewCoverage.withFormalPeerReviewPct}% of merged PRs receiving a formal peer review, 2026’s investments in React Testing Library (+52% unit test files), ESLint assertion enforcement, PR production build checks, and i18n CI checks act as vital safety nets — though formal peer reviews remain irreplaceable for architectural changes.</li>
    </ul>
  `;
}

function initShareStudio(data) {
  const canvas = document.getElementById('community-share-canvas');
  const formatTabs = document.getElementById('share-format-tabs');
  const feedbackEl = document.getElementById('share-feedback');
  let currentFormat = 'landscape';

  const draw = () => {
    renderCommunityShareCard(canvas, data, currentFormat);
    const h = data.headline;
    canvas.setAttribute(
      'aria-label',
      `Shareable visual summary card for Cboard Wrapped ${data.meta.year} showing ${h.uniqueHumanContributors} human contributors, ${h.humanPrsMerged} merged PRs, ${h.humanCommits} commits, ${h.releasesPublished} releases, and ${h.firstEverMergedPrContributors} first-ever merged PR authors`
    );
  };
  draw();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(draw).catch(() => {});
  }

  formatTabs.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-format]');
    if (!btn) return;
    currentFormat = btn.dataset.format;
    formatTabs.querySelectorAll('button[data-format]').forEach((b) => {
      const on = b === btn;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    draw();
  });

  document.getElementById('download-community-png').addEventListener('click', () => {
    draw();
    downloadCanvasPng(canvas, `cboard-wrapped-2026-${currentFormat}.png`);
    feedbackEl.textContent = `Downloaded cboard-wrapped-2026-${currentFormat}.png.`;
  });

  document.getElementById('copy-markdown-summary').addEventListener('click', async () => {
    const md = buildMarkdownSummary(data);
    try {
      await navigator.clipboard.writeText(md);
      feedbackEl.textContent = 'Copied Markdown summary to your clipboard — ready for GitHub or Discord.';
    } catch {
      feedbackEl.textContent = 'Clipboard permission unavailable in this browser context.';
    }
  });
}

function renderFooter(data) {
  const m = data.meta;
  document.getElementById('footer-scope-note').innerHTML = `
    Generated from public repository data for <code>${escapeHtml(m.repository)}</code>
    covering <code>${escapeHtml(m.windowStartUtc)}</code> to <code>${escapeHtml(m.windowEndUtc)}</code>
    (snapshot commit <code>${escapeHtml(m.snapshotCommitSha.slice(0, 9))}</code>).
    ${m.isYearToDate ? 'This is a year-to-date snapshot and can be regenerated cleanly after December 31, 2026.' : 'Full-year 2026 verified snapshot.'}
  `;
}

async function boot() {
  initThemeToggle();
  const statusEl = document.getElementById('app-status');

  try {
    const res = await fetch('./data/wrapped-2026.json');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    renderHero(data);
    renderNumbers(data);
    renderRhythm(data);
    renderThemes(data);
    renderMission(data);
    renderInvisibleWork(data);
    renderGreatestHits(data);
    renderTriviaAndQuiz(data);
    renderHealth(data);

    const selectContributor = initPersonalWrapped(data);
    renderRecognitionAndWall(data, selectContributor);
    initShareStudio(data);
    renderFooter(data);
    initScrollSpy();

    statusEl.textContent = '';
    statusEl.classList.add('is-hidden');
  } catch (err) {
    statusEl.classList.add('is-error');
    statusEl.textContent = `Could not load data/wrapped-2026.json (${err.message}). Please serve this directory via a static HTTP server (e.g. "npm run dev").`;
  }
}

boot();
