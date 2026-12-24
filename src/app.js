/**
 * Cboard Wrapped 2026 — Main Static Experience Entrypoint
 * Loads precomputed ./data/wrapped-2026.json (zero runtime GitHub API calls).
 */

import { escapeHtml, renderMonthlyChart, renderMonthlyTable } from './charts.js?v=13';
// Raise ?v= here, in story.js and in index.html together, so a cached file never meets a newer one.
import { initPersonalWrapped, linkMentions, recapLink, renderRecognitionAndWall } from './personal.js?v=13';
import { initStoryMode } from './story.js?v=13';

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
    ? `* ${endMonth} 1–${end.getUTCDate()}` : '';

  document.getElementById('year-summary').textContent =
    `${fmt(data.headline.humanPrsMerged)} pull requests merged · ${fmt(data.headline.issuesResolvedBy2026Work)} issues resolved`;
  subtitle.textContent = `${fmt(r.monthly[0].activeHumans)} people contributed in January and ${fmt(r.monthly[11].activeHumans)} in December.`;
  renderMonthlyChart(document.getElementById('monthly-chart-wrap'), r.monthly, 'activeHumans');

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
}

function renderMission(data) {
  const titles = {
    'eye-control': 'Blink to choose a symbol',
    'offline-resilience': 'Use Global Symbols offline',
    'board-sync': 'Sync boards across devices'
  };
  const grid = document.getElementById('mission-grid');
  grid.innerHTML = data.missionHighlights.slice(0, 3)
    .map(
      (m) => `
      <article class="mission-card" data-feature="${escapeHtml(m.id)}">
        <h3>${escapeHtml(titles[m.id])}</h3>
        <div class="mission-contributors">
          Built by ${m.contributors.map((u) => recapLink(u)).join(', ')}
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
      label: 'Unit test files',
      from: tc.unitTestFiles.baseline,
      to: tc.unitTestFiles.cutoff,
      delta: `+${Math.round(((tc.unitTestFiles.cutoff - tc.unitTestFiles.baseline) / tc.unitTestFiles.baseline) * 100)}%`
    },
    {
      label: 'Playwright specs',
      from: tc.e2eTestFiles.baseline,
      to: tc.e2eTestFiles.cutoff,
      delta: 'End-to-end tests'
    },
    {
      label: 'Architecture docs',
      from: tc.docsFiles.baseline,
      to: tc.docsFiles.cutoff,
      delta: 'Sync engine and sync telemetry'
    },
    {
      label: 'Dependencies',
      from: `+${iw.dependencies.addedCount}`,
      to: `−${iw.dependencies.removedCount}`,
      sep: '/',
      delta: `${iw.dependencies.updatedCount} updated`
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
      <article class="milestone-card">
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

function renderQuiz({ trivia: { quiz } }) {
  const grid = document.getElementById('quiz-grid');
  const title = document.getElementById('trivia-heading');
  const initialTitle = title.textContent;
  const replay = document.getElementById('quiz-replay');
  const score = document.getElementById('quiz-score');
  const progress = document.getElementById('quiz-progress');
  const xena = document.querySelector('.quiz-xena');
  progress.max = quiz.length;
  const answers = [];
  const dances = ['knead', 'rave', 'jig'];
  let nextDance = 0;

  // Only swap reactions with the same meaning. The crouch and its payoff stay together.
  const variants = [
    ['R', 'MR'],          // skeptical double takes
    ['M', 'RM', 'MRM'],   // knowing looks
    ['RMR', 'MRR']        // two right, finishing on a win
  ];
  const lastPoseByQuestion = [];

  function react(path, index) {
    let pose = path;
    if (lastPoseByQuestion[index]) {
      // On replay, skip this question's previous pose and any already shown this round.
      const group = variants.find(group => group.includes(path));
      const fresh = group?.filter(option => !lastPoseByQuestion.includes(option));
      if (fresh?.length) pose = fresh[Math.floor(Math.random() * fresh.length)];
    }
    lastPoseByQuestion[index] = pose;
    xena.dataset.pose = pose;
  }

  // Both first answers use this sheet.
  new Image().src = './assets/xena-shrug.webp?v=15';

  // The dance plays once. Removing it reveals the looping high five.
  xena.addEventListener('animationend', () => {
    if (xena.dataset.dance) delete xena.dataset.dance;
  });

  // All rounds share the same grid rows so the longest content sets the size.
  function roundMarkup(q, i) {
    return `
      <div class="quiz-round" inert>
        <h3 class="quiz-question" tabindex="-1">${escapeHtml(q.question)}</h3>
        <div class="quiz-options">
          ${q.options.map((opt) => `
            <button type="button" class="quiz-opt-btn" data-opt="${escapeHtml(opt.id)}">
              ${escapeHtml(opt.label)}
            </button>`).join('')}
        </div>
        <div class="quiz-feedback" tabindex="-1" inert>
          <p><strong><span inert>Spot on!</span><span inert>Not quite.</span></strong> ${linkMentions(q.explanation)}</p>
          <div class="quiz-actions">
            <a class="artifact-link" href="${escapeHtml(q.linkUrl)}" target="_blank" rel="noopener noreferrer">
              ${escapeHtml(q.linkLabel)}&nbsp;↗
            </a>
            ${i === quiz.length - 1
              ? '<span class="quiz-result"></span>'
              : '<button type="button" class="btn btn--primary" data-quiz-next>Next question</button>'}
          </div>
        </div>
      </div>`;
  }

  function showQuestion(moveFocus = true) {
    const index = answers.length;
    if (index === 0) grid.innerHTML = quiz.map(roundMarkup).join('');
    else grid.children[index - 1].setAttribute('inert', '');
    grid.children[index].removeAttribute('inert');
    score.textContent = `Question ${index + 1} of ${quiz.length}`;
    progress.value = index;
    if (moveFocus) {
      const heading = grid.children[index].querySelector('.quiz-question');
      heading.focus({ preventScroll: true });
      heading.scrollIntoView({ block: 'nearest' });
    }
  }

  showQuestion(false);
  replay.addEventListener('click', () => {
    answers.length = 0;
    delete xena.dataset.pose;
    delete xena.dataset.dance;
    title.textContent = initialTitle;
    replay.hidden = true;
    score.classList.remove('sr-only');
    showQuestion();
  });

  grid.addEventListener('click', (e) => {
    if (e.target.closest('[data-quiz-next]')) {
      showQuestion();
      return;
    }

    const btn = e.target.closest('button.quiz-opt-btn');
    if (!btn || btn.disabled) return;
    const index = answers.length;
    const q = quiz[index];
    const isRight = btn.dataset.opt === q.correctId;
    answers.push(isRight);
    progress.value = answers.length;
    const path = answers.map(right => right ? 'R' : 'M').join('');
    react(path, index);

    // Warm up only the drawings reachable from this answer.
    if (index === 0) {
      new Image().src = './assets/xena-reactions.webp?v=15';
      if (isRight) new Image().src = './assets/xena-pounce.webp?v=15';
    } else if (path === 'RR' && dances[nextDance] !== 'jig') {
      new Image().src = './assets/xena-dances.webp';
    }

    const round = grid.children[index];
    if (answers.length === quiz.length) {
      // Finish where Next used to be. Only a separate, deliberate replay can restart the quiz.
      const correct = answers.filter(Boolean).length;
      const perfect = correct === quiz.length;
      const result = round.querySelector('.quiz-result');
      result.textContent = `${correct} of ${quiz.length} correct`;
      title.textContent = perfect ? 'Perfect score!' : 'Quiz complete';
      score.classList.add('sr-only');
      score.textContent = `${title.textContent} ${result.textContent}.`;
      if (perfect) {
        result.classList.add('is-perfect');
        xena.dataset.dance = dances[nextDance];
        nextDance = (nextDance + 1) % dances.length;
      }
      replay.hidden = false;
    }

    // A mark and a spoken label, so the result does not rely on colour alone.
    const mark = (b, symbol, label) =>
      b.insertAdjacentHTML('beforeend', `<span class="quiz-mark" aria-hidden="true">${symbol}</span><span class="sr-only">${label}</span>`);
    round.querySelectorAll('button.quiz-opt-btn').forEach((b) => {
      b.disabled = true;
      if (b.dataset.opt === q.correctId) {
        b.classList.add('is-correct');
        mark(b, '✓', b === btn ? ' (your answer, correct)' : ' (correct answer)');
      } else if (b === btn) {
        b.classList.add('is-wrong');
        mark(b, '✕', ' (your answer)');
      }
    });

    const fb = round.querySelector('.quiz-feedback');
    fb.querySelectorAll('strong span')[isRight ? 0 : 1].removeAttribute('inert');
    fb.removeAttribute('inert');
    // The options are now disabled, so move focus to the answer instead of losing it to the page.
    fb.focus({ preventScroll: true });
    if (e.detail === 0) fb.scrollIntoView({ block: 'nearest' });
  });
}

function renderStories(data) {
  const featured = ['community-breakthrough', 'nine-year-thread', 'small-but-mighty'];
  document.getElementById('hits-grid').innerHTML = data.greatestHits
    .filter((hit) => featured.includes(hit.id))
    .map((hit) => `
      <article class="hit-card">
        <h3 class="hit-answer">${escapeHtml(hit.stat)}</h3>
        <p>${linkMentions(hit.description)}</p>
        <div class="artifact-links">
          <a class="artifact-link" aria-label="${escapeHtml(hit.primaryLabel)} — ${escapeHtml(hit.title)}" href="${escapeHtml(hit.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(hit.primaryLabel)} ↗</a>
          ${hit.proofreaders ? `
            <details class="hit-credits">
              <summary>Meet the proofreaders</summary>
              <ul>${Object.entries(hit.proofreaders).map(([login, language]) => `<li>${recapLink(login)} <span>${escapeHtml(language)}</span></li>`).join('')}</ul>
            </details>` : ''}
        </div>
      </article>`)
    .join('');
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
  const main = document.getElementById('main-content');
  const statusEl = document.getElementById('app-status');

  try {
    const res = await fetch('./data/wrapped-2026.json?v=14');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    // Everything below runs before the next paint, so the page appears already filled.
    delete main.dataset.state;

    document.getElementById('community-size').textContent = fmt(data.headline.uniqueHumanContributors) + ' people';
    renderMission(data);
    renderStories(data);
    renderQuiz(data);
    renderRhythm(data);
    renderInvisibleWork(data);

    const story = initStoryMode(data);
    const selectContributor = initPersonalWrapped(data, { onPlayStory: story.open });
    renderRecognitionAndWall(data, selectContributor);
    // Names open that person's recap in place; modified clicks keep the link's default.
    document.addEventListener('click', (e) => {
      const link = e.target.closest('a[data-pick-contributor]');
      if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      story.close();
      selectContributor(link.dataset.pickContributor, true);
    });
    initScrollSpy();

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
