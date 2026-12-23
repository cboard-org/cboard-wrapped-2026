/**
 * Cboard Wrapped 2026 — Main Static Experience Entrypoint
 * Loads precomputed ./data/wrapped-2026.json (zero runtime GitHub API calls).
 */

import { escapeHtml, renderHeatmap, renderMonthlyChart, renderMonthlyTable } from './charts.js';
import { initPersonalWrapped, renderRecognitionAndWall } from './personal.js';
import { initStoryMode } from './story.js';

function fmt(n) {
  return Number(n).toLocaleString('en-US');
}

function initThemeToggle() {
  const btn = document.getElementById('theme-toggle');
  const labelEl = btn.querySelector('.theme-label');

  const applyTheme = (theme) => {
    document.documentElement.setAttribute('data-theme', theme);
    const isDark = theme === 'dark';
    btn.setAttribute('aria-label', isDark ? 'Switch to light theme' : 'Switch to dark theme');
    labelEl.textContent = isDark ? 'Light' : 'Dark';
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

/** Shows the header wordmark once the hero title has scrolled out of view. */
function initHeaderTitle() {
  const brand = document.querySelector('[data-header-title]');
  const heroTitle = document.getElementById('hero-heading');
  if (!brand || !heroTitle || !('IntersectionObserver' in window)) {
    brand?.classList.add('is-visible');
    return;
  }
  const headerHeight = document.querySelector('.utterance-header')?.offsetHeight || 64;
  new IntersectionObserver(
    ([entry]) => brand.classList.toggle('is-visible', !entry.isIntersecting),
    { rootMargin: `-${headerHeight}px 0px 0px 0px` },
  ).observe(heroTitle);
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

function renderHero({ headline }) {
  const list = document.getElementById('hero-stats');
  list.querySelectorAll('[data-stat]').forEach((el) => { el.textContent = fmt(headline[el.dataset.stat]); });
  list.removeAttribute('aria-busy');
}

function renderRhythm(data) {
  const r = data.rhythm;

  const subtitle = document.getElementById('monthly-chart-subtitle');
  // The last month is partial; the exact UTC cutoff lives in the methodology.
  const end = new Date(data.meta.windowEndUtc);
  const endMonth = end.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
  const cutoffEl = document.getElementById('data-cutoff');
  if (cutoffEl) {
    const endDay = end.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
    cutoffEl.textContent = `Data through ${endDay}`;
  }
  document.getElementById('monthly-chart-footnote').textContent = data.meta.isYearToDate
    ? `* ${endMonth} 1–${end.getUTCDate()} · Dots mark releases`
    : 'Dots mark releases';

  const metricNames = {
    prsMerged: 'merged PRs',
    activeHumans: 'active people',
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
    return `${fmt(total)} ${metricNames[metric]} this year; ${monthName} was the busiest month.`;
  };
  const updateSubtitle = (metric) => {
    const peakLine = describePeak(metric);
    subtitle.innerHTML = peakLine ? `<strong class="viz-peak">${escapeHtml(peakLine)}</strong>` : '';
  };

  const chartWrap = document.getElementById('monthly-chart-wrap');
  const tabs = document.getElementById('monthly-metric-tabs');
  let activeMetric = 'activeHumans';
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
          Built by ${m.contributors
            .map((u) => `<a href="?contributor=${encodeURIComponent(u)}#personal" data-pick-contributor="${escapeHtml(u)}">@${escapeHtml(u)}</a>`)
            .join(', ')}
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
      label: 'Unit test files (src/)',
      from: tc.unitTestFiles.baseline,
      to: tc.unitTestFiles.cutoff,
      delta: `+${Math.round(((tc.unitTestFiles.cutoff - tc.unitTestFiles.baseline) / tc.unitTestFiles.baseline) * 100)}%`
    },
    {
      label: 'Playwright end-to-end specs',
      from: tc.e2eTestFiles.baseline,
      to: tc.e2eTestFiles.cutoff,
      delta: `+${tc.e2eTestFiles.cutoff - tc.e2eTestFiles.baseline} spec suites`
    },
    {
      label: 'Architecture docs (docs/)',
      from: tc.docsFiles.baseline,
      to: tc.docsFiles.cutoff,
      delta: 'Sync engine and sync telemetry'
    },
    {
      label: 'Dependencies',
      from: `+${iw.dependencies.addedCount}`,
      to: `−${iw.dependencies.removedCount}`,
      sep: '/',
      delta: `${iw.dependencies.addedCount} added, ${iw.dependencies.removedCount} removed, ${iw.dependencies.updatedCount} updated`
    }
  ];

  document.getElementById('before-after-grid').innerHTML = baCards
    .map(
      (c) => `
      <div class="ba-card">
        <div class="ba-label">${escapeHtml(c.label)}</div>
        <div class="ba-numbers">
          <span class="ba-from">${escapeHtml(c.from)}</span>
          <span class="ba-arrow" aria-hidden="true">${escapeHtml(c.sep || '→')}</span>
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
    <h3>Dependency changes</h3>
    <div class="deps-columns">
      <div>
        <strong>Added (${iw.dependencies.addedCount})</strong>
        <div class="dep-chip-list">
          ${iw.dependencies.added.map((d) => `<span class="dep-chip dep-chip--added">+ ${escapeHtml(d)}</span>`).join('')}
        </div>
      </div>
      <div>
        <strong>Removed (${iw.dependencies.removedCount})</strong>
        <div class="dep-chip-list">
          ${iw.dependencies.removed.map((d) => `<span class="dep-chip dep-chip--removed">− ${escapeHtml(d)}</span>`).join('')}
        </div>
      </div>
    </div>
  `;
}

/** "6 newcomers" → a large number and a smaller word; other stats stay as one phrase. */
function splitStat(stat) {
  const m = /^(\d[\d,]*)\s+(.+)$/.exec(stat || '');
  if (!m) return escapeHtml(stat);
  return `<span class="hit-stat-num">${escapeHtml(m[1])}</span> <span class="hit-stat-word">${escapeHtml(m[2])}</span>`;
}

function renderGreatestHits(data) {
  const grid = document.getElementById('hits-grid');
  const featured = new Set([
    // The newcomer wave is told in "First-time PR contributors".
    'community-breakthrough', 'nine-year-thread', 'small-but-mighty'
  ]);
  grid.innerHTML = data.greatestHits
    .filter((hit) => featured.has(hit.id))
    .map((hit, i) => {
      // Each story leads with its statistic, which doubles as its heading.
      // The featured story adds a line of supporting numbers.
      const head = `<h3 class="hit-stat">${i === 0 ? splitStat(hit.stat) : escapeHtml(hit.stat)}</h3>
        ${i === 0 && hit.statLabel ? `<div class="hit-stat-sub">${escapeHtml(hit.statLabel)}</div>` : ''}`;
      const label = hit.primaryLabel || 'Open on GitHub';
      return `
      <article class="hit-card">
        ${head}
        <p>${escapeHtml(hit.description)}</p>
        <div class="artifact-links">
          <a class="artifact-link" aria-label="${escapeHtml(label)}: ${escapeHtml(hit.title)}" href="${escapeHtml(hit.url)}" target="_blank" rel="noopener noreferrer">
            ${escapeHtml(label)} ↗
          </a>
        </div>
      </article>`;
    })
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
    scoreEl.textContent =
      answered.size === t.quiz.length
        ? `${correct} of ${t.quiz.length} correct`
        : `${answered.size} of ${t.quiz.length} answered`;
  };

  quizGrid.innerHTML = t.quiz
    .map(
      (q) => `
      <article class="quiz-card" data-qid="${escapeHtml(q.id)}">
        <p class="quiz-question">${escapeHtml(q.question)}</p>
        <div class="quiz-options">
          ${q.options
            .map(
              (opt) => `
            <button type="button" class="quiz-opt-btn" data-opt="${escapeHtml(opt.id)}">
              <span>${escapeHtml(opt.label)}</span>
            </button>
          `
            )
            .join('')}
        </div>
        <div class="quiz-feedback" tabindex="-1" hidden></div>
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

    // A mark and a spoken label, so the result does not rely on colour alone.
    const mark = (b, symbol, label) =>
      b.insertAdjacentHTML('beforeend', `<span class="quiz-mark" aria-hidden="true">${symbol}</span><span class="sr-only">${label}</span>`);
    card.querySelectorAll('button.quiz-opt-btn').forEach((b) => {
      b.disabled = true;
      if (b.dataset.opt === q.correctId) {
        b.classList.add('is-correct');
        mark(b, '✓', b === btn ? ' (your answer, correct)' : ' (correct answer)');
      } else if (b === btn) {
        b.classList.add('is-wrong');
        mark(b, '✕', ' (your answer)');
      }
    });

    const fb = card.querySelector('.quiz-feedback');
    fb.hidden = false;
    const isExternal = /^https?:\/\//.test(q.linkUrl);
    fb.innerHTML = `
      <p><strong>${isRight ? 'Spot on!' : 'Not quite.'}</strong> ${escapeHtml(q.explanation)}</p>
      <a class="artifact-link" href="${escapeHtml(q.linkUrl)}"${isExternal ? ' target="_blank" rel="noopener noreferrer"' : ''}>
        ${escapeHtml(q.linkLabel)}${isExternal ? ' ↗' : ''}
      </a>
    `;
    updateScore();
    // The options are now disabled, so move focus to the answer instead of losing it to the page.
    fb.focus();
  });
}

// The page is short until its data arrives, so the browser can't restore the reader's place itself.
const SCROLL_KEY = 'cboard-wrapped-scroll';

function restoreScroll() {
  window.addEventListener('pagehide', () => {
    try { sessionStorage.setItem(SCROLL_KEY, String(window.scrollY)); } catch { /* storage blocked */ }
  });
  const [nav] = performance.getEntriesByType('navigation');
  if (nav?.type !== 'reload' && nav?.type !== 'back_forward') return;
  try { window.scrollTo({ top: Number(sessionStorage.getItem(SCROLL_KEY)) || 0, behavior: 'instant' }); } catch { /* storage blocked */ }
}

async function boot() {
  initThemeToggle();
  initHeaderTitle();
  const main = document.getElementById('main-content');
  const statusEl = document.getElementById('app-status');

  try {
    const res = await fetch('./data/wrapped-2026.json');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    // Everything below runs before the next paint, so the page appears already filled.
    delete main.dataset.state;

    renderHero(data);
    renderMission(data);
    renderGreatestHits(data);
    renderRhythm(data);
    renderInvisibleWork(data);
    renderQuiz(data);

    let story = null;
    const selectContributor = initPersonalWrapped(data, { onPlayStory: (login) => story?.open(login) });
    renderRecognitionAndWall(data, selectContributor);
    // "Built by" names open that person's recap in place; modified clicks keep the link's default.
    document.getElementById('mission-grid').addEventListener('click', (e) => {
      const link = e.target.closest('a[data-pick-contributor]');
      if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      selectContributor(link.dataset.pickContributor, true);
    });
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
    } else {
      restoreScroll();
    }
  } catch (err) {
    main.dataset.state = 'error';
    main.prepend(statusEl);
    statusEl.classList.add('is-error');
    statusEl.textContent = `Could not load data/wrapped-2026.json (${err.message}). Please serve this directory via a static HTTP server (e.g. "npm run dev").`;
  }
}

boot();
