/**
 * Cboard Wrapped 2026 — Main Static Experience Entrypoint
 * Loads precomputed ./data/wrapped-2026.json (zero runtime GitHub API calls).
 */

import { escapeHtml, renderHeatmap, renderMonthlyChart, renderMonthlyTable } from './charts.js';
import { initPersonalWrapped, renderRecognitionAndWall } from './personal.js';
import { initStoryMode } from './story.js';
import { buildMarkdownSummary, downloadCanvasPng, renderCommunityShareCard } from './share-card.js';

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
    const probeY = window.scrollY + 100;
    let current = null;
    for (const item of targets) {
      if (item.el.offsetTop <= probeY && probeY < item.el.offsetTop + item.el.offsetHeight) {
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
  document.getElementById('hero-date').textContent = `Jan 1 – ${formatUtcDatePretty(meta.windowEndUtc)}`;

  const heroTiles = document.getElementById('hero-tiles');
  const cards = [
    {
      num: fmt(headline.uniqueHumanContributors),
      label: 'Contributors',
      tone: 'sky'
    },
    {
      num: fmt(headline.humanPrsMerged),
      label: 'PRs Merged',
      tone: 'yellow'
    },
    {
      num: fmt(headline.humanCommits),
      label: 'Commits',
      tone: 'lavender'
    },
    {
      num: fmt(headline.releasesPublished),
      label: 'GitHub Releases',
      tone: 'green'
    }
  ];

  heroTiles.innerHTML = cards
    .map(
      (c) => `
      <div class="hero-aac-tile hero-aac-tile--${c.tone}">
        <span class="hero-tile-num">${escapeHtml(c.num)}</span>
        <span class="hero-tile-label">${escapeHtml(c.label)}</span>
      </div>
    `
    )
    .join('');
}

function renderRhythm(data) {
  const r = data.rhythm;

  const subtitle = document.getElementById('monthly-chart-subtitle');
  const footnote = data.meta.isYearToDate
    ? `* Through ${formatUtcDatePretty(data.meta.windowEndUtc)} UTC. Dots mark releases.`
    : 'Dots mark releases.';

  const metricNames = {
    prsMerged: 'merged PRs',
    activeHumans: 'active people',
    commits: 'commits',
    stars: 'new stars',
    reviews: 'reviews'
  };
  // Name the busiest month so a single tall bar reads as a story, not a glitch.
  const describePeak = (metric) => {
    const values = r.monthly.map((m) => Number(m[metric]) || 0);
    const total = values.reduce((a, b) => a + b, 0);
    const peak = Math.max(...values);
    if (!total || !peak) return '';
    const idx = values.indexOf(peak);
    const monthName = new Date(`${r.monthly[idx].month}-01T00:00:00Z`).toLocaleDateString('en-US', { month: 'long', timeZone: 'UTC' });
    // Distinct people can't be summed across months, so only show a share for countable metrics.
    if (metric === 'activeHumans') return `${monthName} was the busiest month, with ${fmt(peak)} active people.`;
    const share = Math.round((peak / total) * 100);
    if (share >= 50) return `${share === 50 ? 'Half' : `${share}%`} of the year’s ${metricNames[metric]} (${fmt(peak)} of ${fmt(total)}) came in ${monthName}.`;
    return `${monthName} was the busiest month: ${fmt(peak)} of ${fmt(total)} ${metricNames[metric]} (${share}%).`;
  };
  const updateSubtitle = (metric) => {
    const peakLine = describePeak(metric);
    subtitle.innerHTML = `${peakLine ? `<strong class="viz-peak">${escapeHtml(peakLine)}</strong><br />` : ''}${escapeHtml(footnote)}`;
  };

  const chartWrap = document.getElementById('monthly-chart-wrap');
  const tabs = document.getElementById('monthly-metric-tabs');
  let activeMetric = 'prsMerged';
  renderMonthlyChart(chartWrap, r.monthly, activeMetric);
  updateSubtitle(activeMetric);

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
    updateSubtitle(activeMetric);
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

function renderMission(data) {
  const grid = document.getElementById('mission-grid');
  grid.innerHTML = data.missionHighlights.slice(0, 3)
    .map(
      (m) => `
      <article class="mission-card">
        <h3>${escapeHtml(m.title)}</h3>
        <p>${escapeHtml(m.benefit)}</p>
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
  const featured = new Set([
    'better-late-than-never', 'nine-year-thread', 'small-but-mighty', 'community-breakthrough'
  ]);
  grid.innerHTML = data.greatestHits
    .filter((hit) => featured.has(hit.id))
    .map(
      (hit) => `
      <article class="hit-card">
        <div class="hit-stat">${escapeHtml(hit.stat)}</div>
        <div class="hit-stat-sub">${escapeHtml(hit.statLabel)}</div>
        <h3>${escapeHtml(hit.title)}</h3>
        <p>${escapeHtml(hit.description)}</p>
        <div class="artifact-links">
          <a class="artifact-link" aria-label="Open on GitHub: ${escapeHtml(hit.title)}" href="${escapeHtml(hit.url)}" target="_blank" rel="noopener noreferrer">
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

function renderQuiz(data) {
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
}

function renderHealth(data) {
  const ch = data.chaoss;
  const grid = document.getElementById('health-grid');
  const pr = ch.peerReviewCoverage;
  const intro = document.getElementById('health-intro');
  if (intro) {
    intro.textContent = `These are the numbers maintainers watch to keep Cboard welcoming. ${
      pr.externalAnyPeerInteraction === pr.externalTotal ? 'Every one' : `${pr.externalAnyPeerInteraction}`
    } of the ${pr.externalTotal} community PRs merged in 2026 got a review, comment, or merge from another person. The rest show where we can do better in 2027.`;
  }

  const cards = [
    {
      tag: 'CHAOSS · Contributor Absence Factor',
      metric: `${ch.contributorAbsenceFactor.mergedHumanPrs.factor} person / ${ch.contributorAbsenceFactor.humanCommits.factor} people`,
      title: 'Work concentrated among a few people (50% threshold)',
      body: `One person authored ${ch.contributorAbsenceFactor.mergedHumanPrs.top1SharePct}% of merged human PRs, and two people authored ${ch.contributorAbsenceFactor.humanCommits.top2SharePct}% of commits. Community contributors authored ${ch.coreVsExternalMergedPrs.externalSharePct}% of merged PRs (${ch.coreVsExternalMergedPrs.external} of ${data.headline.humanPrsMerged}), accelerating sharply in December.`
    },
    {
      tag: 'CHAOSS · Peer Review Coverage',
      metric: `${ch.peerReviewCoverage.withFormalPeerReviewPct}%`,
      title: `${ch.peerReviewCoverage.withFormalPeerReview} of ${ch.peerReviewCoverage.totalMergedHumanPrs} merged PRs formally reviewed`,
      body: `${ch.peerReviewCoverage.externalAnyPeerInteraction} of ${ch.peerReviewCoverage.externalTotal} merged community PRs got a review, comment, or merge from another person (${ch.peerReviewCoverage.externalFormalPeerReview} formal reviews). ${ch.peerReviewCoverage.coreTotal - ch.peerReviewCoverage.coreFormalPeerReview} of ${ch.peerReviewCoverage.coreTotal} core PRs, many of them small test and docs changes, merged without formal review.`
    },
    {
      tag: 'CHAOSS · Time to First Human Response (PRs)',
      metric: `${ch.timeToFirstHumanResponse.externalPrs.medianHours}h`,
      title: 'Median first response on community PRs (when answered)',
      body: `Of ${ch.timeToFirstHumanResponse.externalPrs.total} community PRs opened in 2026, ${ch.timeToFirstHumanResponse.externalPrs.responded} received a human response, ${ch.timeToFirstHumanResponse.externalPrs.openWithoutResponse} remain open awaiting review, and ${ch.timeToFirstHumanResponse.externalPrs.closedWithoutResponse} closed without another human commenting.`
    },
    {
      tag: 'CHAOSS · PR Merge Speed',
      metric: `${ch.timeToMergeHours.allHuman.median}h`,
      title: `Median PR time to merge (IQR ${ch.timeToMergeHours.allHuman.p25}h – ${ch.timeToMergeHours.allHuman.p75}h)`,
      body: `Core PRs merged in a median of ${ch.timeToMergeHours.core.median}h (${ch.timeToMergeHours.core.n} PRs); community PRs in ${ch.timeToMergeHours.external.median}h (${ch.timeToMergeHours.external.n} PRs).`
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

  // Lead with how newcomers were received, then the harder numbers.
  const order = [2, 3, 1, 0, 4, 5];
  grid.innerHTML = order
    .map((i) => cards[i])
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
      `Shareable visual summary card for Cboard Wrapped ${data.meta.year} showing ${h.uniqueHumanContributors} contributors, ${h.humanPrsMerged} merged PRs, ${h.humanCommits} commits, ${h.releasesPublished} releases, and ${h.firstEverMergedPrContributors} first-ever merged PR authors`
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

async function boot() {
  initThemeToggle();
  const statusEl = document.getElementById('app-status');

  try {
    const res = await fetch('./data/wrapped-2026.json');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    renderHero(data);
    renderMission(data);
    renderGreatestHits(data);
    renderRhythm(data);
    renderInvisibleWork(data);
    renderQuiz(data);
    renderHealth(data);

    let story = null;
    const selectContributor = initPersonalWrapped(data, { onPlayStory: (login) => story?.open(login) });
    renderRecognitionAndWall(data, selectContributor);
    initShareStudio(data);
    initScrollSpy();

    story = initStoryMode(data, {
      onFindRecap: () => {
        document.getElementById('personal')?.scrollIntoView({ behavior: 'auto' });
        document.getElementById('contributor-search')?.focus({ preventScroll: true });
      }
    });
    document.querySelectorAll('[data-play-story]').forEach((btn) => btn.addEventListener('click', () => story.open(null)));

    statusEl.textContent = '';
    statusEl.classList.add('is-hidden');

    // Resolve the landing position after the dynamic sections have their final height.
    const target = location.hash && document.getElementById(location.hash.slice(1));
    if (target) {
      if (target instanceof HTMLDetailsElement) target.open = true;
      target.scrollIntoView({ behavior: 'instant' });
    }
  } catch (err) {
    statusEl.classList.add('is-error');
    statusEl.textContent = `Could not load data/wrapped-2026.json (${err.message}). Please serve this directory via a static HTTP server (e.g. "npm run dev").`;
  }
}

boot();
