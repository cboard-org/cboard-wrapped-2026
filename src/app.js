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

function xenaSpot(xena, event) {
  const box = xena.getBoundingClientRect();
  const x = (event.clientX - box.left) / box.width;
  const y = (event.clientY - box.top) / box.height;
  // Broad regions in the seated drawing, with left and right as seen on screen.
  if (x < 0.39 && y > 0.32) {
    if (y < 0.57) return 'tip';
    return y < 0.77 ? 'tail' : 'base';
  }
  if (y < 0.34) return x < 0.57 ? 'left' : 'right';
  if (y < 0.59) return x < 0.67 ? 'leftEye' : 'rightEye';
  return 'chest';
}

function initXena() {
  const xena = document.querySelector('.quiz-xena');
  const action = document.getElementById('xena-action');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const wash = new Image();
  const poke = new Image();
  const warmUp = () => {
    wash.src ||= './assets/xena-groom.webp';
    poke.src ||= './assets/xena-pokes.webp';
  };
  xena.addEventListener('pointerenter', warmUp, { once: true });
  xena.addEventListener('focus', warmUp, { once: true });

  // Read the sheets left to right. Repeated frames hold a beat.
  const spots = {
    left:     [wash, [0, 1, 0, 1, 2, 3, 2, 3, 0], 'Xena licks her paw and rubs the ear on the left.'],
    leftEye:  [poke, [0, 1, 1, 2, 2, 2, 3, 3], 'Xena squeezes the left eye shut. The other eye investigates.', 95],
    rightEye: [poke, [4, 5, 5, 6, 6, 6, 7, 7], 'Xena shuts the right eye and gives you a long, suspicious look.', 130],
    right:    [wash, [12, 13, 12, 13, 14, 15, 14, 15, 12], 'Xena licks her paw and rubs the ear on the right.'],
    tip:      [poke, [8, 9, 10, 8, 9, 10, 11, 11, 11, 11], 'The tip of Xena’s tail flicks twice. She glares at it.', 100],
    tail:     [wash, [4, 4, 5, 6, 7, 5, 6, 7, 4], 'Xena turns to lick her tail.'],
    base:     [poke, [12, 13, 14, 15, 15, 15, 15, 15, 14, 13, 12], 'Xena tucks her tail around her paws and looks away.', 115],
    chest:    [wash, [8, 8, 9, 10, 9, 10, 9, 11, 11], 'Xena washes her chest and leaves her tongue out.']
  };
  const targets = Object.keys(spots);
  const dances = [
    [0, 1, 1, 2, 3, 3, 0, 1, 2, 3, 3], // disco point
    [5, 4, 4, 5, 6, 6, 7, 4, 5, 6, 7], // stiff-legged strut
    [8, 8, 9, 9, 8, 8, 9, 9, 10, 11, 11, 10] // slow clap
  ];
  const finale = './assets/xena-finale.webp';
  const endings = './assets/xena-endings.webp';
  const objection = './assets/xena-objection.webp';
  const comebacks = './assets/xena-comebacks.webp';
  const reactions = './assets/xena-reactions.webp?v=15';
  let keyboardSpot = 0;
  let nextDance = 0;
  let animation;

  // A temporary action covers the ongoing reaction without resetting its timing.
  function play(sheet, frames, beat, columns = 4, rows = 4) {
    // Register the idle interactions against the seated paws at any screen size.
    let transform = 'none';
    if (sheet === wash.src) transform = 'translate(-3%, -1.55%)';
    if (sheet === poke.src) transform = 'translate(-4.3%, -5.3%)';
    const keys = frames.map(i => ({
      backgroundImage: `url("${sheet}")`,
      backgroundSize: `${columns * 100}% ${rows * 100}%`,
      backgroundPosition: `${i % columns * 100 / (columns - 1)}% ${Math.floor(i / columns) * 100 / (rows - 1)}%`,
      transform: sheet === poke.src && i >= 12 ? 'translate(-4.3%, -5.7%)' : transform,
      easing: 'steps(1, end)'
    }));
    keys.push(keys[keys.length - 1]);
    animation = xena.animate(keys, frames.length * beat);
  }

  function stop() {
    wash.onload = null;
    poke.onload = null;
    animation?.cancel();
    action.textContent = '';
  }

  xena.addEventListener('click', event => {
    if (animation?.playState === 'running') return;
    const spot = event.detail ? xenaSpot(xena, event) : targets[keyboardSpot++ % targets.length];
    const [sheet, frames, description, beat = 145] = spots[spot];
    stop();
    function respond() {
      action.textContent = description;
      if (reduced.matches) play(sheet.src, [frames[4]], 950);
      else play(sheet.src, frames, beat);
    }
    if (sheet.naturalWidth) respond();
    else {
      sheet.onload = respond;
      warmUp();
    }
  });

  new Image().src = './assets/xena-shrug.webp?v=15';

  // Play the punchline once. CSS keeps just a blink or a twitch after it.
  function finish(path) {
    if (path === 'RRR') {
      play(finale, [12, 12, ...dances[nextDance], 12, 13, 13], 140);
      nextDance = (nextDance + 1) % dances.length;
    } else if (path === 'RMR') {
      play(endings, [1, 0, 0, 1, 1, 1], 135); // Check twice before conceding.
    } else if (path === 'MRM') {
      play(endings, [4, 4, 5, 5, 5], 165); // Slow blink before looking away.
    } else if (path === 'RRM') {
      play(objection, [2], 520, 2, 2);
    } else if (path === 'MRR' || path === 'MMR') {
      play(comebacks, [path === 'MRR' ? 0 : 6], 520, 4, 2);
    } else if (path === 'RMM') {
      play(reactions, [8], 520);
    }
  }

  function react(path) {
    stop();
    xena.disabled = true;
    xena.dataset.pose = path;
    const last = path.length === 3;
    const flick = Math.random() < 0.5 ? 'xena-twitch' : 'xena-double-twitch';
    xena.style.setProperty('--flick', last ? 'xena-rest' : flick);
    xena.style.setProperty('--pause', `${(last ? 1800 : 0) + Math.round(Math.random() * 1400)}ms`);
    if (path.length === 1) {
      new Image().src = reactions;
      new Image().src = path === 'R' ? objection : comebacks;
    } else if (path.length === 2) {
      new Image().src = endings;
      if (path === 'RR' && !reduced.matches) new Image().src = finale;
    } else if (!reduced.matches) {
      finish(path);
    }
  }

  function reset() {
    stop();
    xena.disabled = false;
    delete xena.dataset.pose;
  }
  return { react, reset };
}

function renderQuiz({ trivia: { quiz } }) {
  const grid = document.getElementById('quiz-grid');
  const title = document.getElementById('trivia-heading');
  const initialTitle = title.textContent;
  const replay = document.getElementById('quiz-replay');
  const score = document.getElementById('quiz-score');
  const progress = document.getElementById('quiz-progress');
  const xena = initXena();
  progress.max = quiz.length;
  const answers = [];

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
    xena.reset();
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
    xena.react(answers.map(right => right ? 'R' : 'M').join(''));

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
      if (perfect) result.classList.add('is-perfect');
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
