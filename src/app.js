/**
 * Cboard Wrapped 2026 — Main Static Experience Entrypoint
 * Loads precomputed ./data/wrapped-2026.json (zero runtime GitHub API calls).
 */

import { escapeHtml, renderMonthlyChart, renderMonthlyTable } from './charts.js?v=13';
// Raise ?v= here, in story.js and in index.html together, so a cached file never meets a newer one.
import { initPersonalWrapped, linkMentions, recapLink, renderRecognitionAndWall } from './personal.js?v=24';
import { initStoryMode } from './story.js?v=24';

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
  const firstMerges = data.recognition.firstEverMergedPrClass;
  const december = firstMerges.filter(c => c.firstMergedPr.date.startsWith('2026-12')).length;
  subtitle.textContent = `${firstMerges.length} people had their first Cboard pull request merged this year. For ${december} of them, it happened in December.`;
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
      label: 'New technical guides',
      to: tc.docsFiles.cutoff - tc.docsFiles.baseline,
      delta: 'Sync engine, sync telemetry and adding a language'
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
          ${c.from != null ? `<span class="ba-from">${escapeHtml(c.from)}</span>
          <span class="ba-arrow" aria-hidden="true">${escapeHtml(c.sep || '→')}</span>` : ''}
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
  if (x < 0.42 && y > 0.36) {
    if (y < 0.57) return 'tip';
    return y < 0.77 ? 'tail' : 'base';
  }
  if (y < 0.34) return x < 0.57 ? 'left' : 'right';
  if (y < 0.59) return x < 0.665 ? 'leftEye' : 'rightEye';
  return 'chest';
}

function initXena() {
  const xena = document.querySelector('.quiz-xena');
  const action = document.getElementById('xena-action');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const wash = new Image();
  const poke = new Image();
  const ear = new Image();
  const leftEar = new Image();
  const warmUp = () => {
    wash.src ||= './assets/xena-wash.webp';
    poke.src ||= './assets/xena-tail.webp';
    ear.src ||= './assets/xena-ear.svg';
    leftEar.src ||= './assets/xena-left-ear.svg';
  };
  xena.addEventListener('pointerenter', warmUp, { once: true });
  xena.addEventListener('focus', warmUp, { once: true });

  // Each drawing holds for its own number of milliseconds. The still is
  // the single contact pose shown when reduced motion is requested.
  const spots = {
    left: [leftEar, 3, 'Xena licks her paw and rubs the ear on the left.',
      [[0, 150], [1, 260], [2, 95], [3, 220], [2, 150], [3, 125], [2, 170], [0, 160]]],
    leftEye: [poke, 1, 'Xena squeezes the left eye shut. The other eye investigates.',
      [[1, 245], [2, 175], [3, 450]]],
    rightEye: [poke, 5, 'Xena shuts the right eye and gives you a long, suspicious look.',
      [[4, 95], [5, 265], [6, 130], [7, 510]]],
    right: [wash, 'ear', 'Xena licks her paw and rubs the ear on the right.',
      [[0, 120], [13, 235], [14, 115], [15, 90], ['ear', 200], [15, 145], ['ear', 130], [15, 190], [14, 130]]],
    tip: [poke, 10, 'The tip of Xena’s tail flicks twice. She glares at it.',
      [[9, 110], [10, 155], [9, 85], [10, 285], [11, 460]]],
    tail: [wash, 5, 'Xena turns to lick her tail.',
      [[4, 225], [5, 165], [6, 115], [5, 135], [6, 210], [7, 410]]],
    base: [poke, 15, 'Xena wraps her tail around her paws and narrows her eyes.',
      [[13, 185], [14, 145], [15, 625], [14, 110], [13, 120]]],
    chest: [wash, 10, 'Xena washes her chest and leaves her tongue out.',
      [[8, 180], [9, 135], [10, 185], [9, 105], [10, 125], [9, 90], [11, 480]]]
  };
  const targets = Object.keys(spots);
  // R = right, M = miss. A comeback deserves a different look from a late miss.
  const poses = {
    R: 1, M: 2, RR: 3, RM: 4, MR: 5, MM: 6,
    RRM: 8, RMR: 9, RMM: 10, MRR: 11, MRM: 12, MMR: 13, MMM: 14, RRR: 15
  };
  const master = './assets/xena-master.webp';
  const closed = './assets/xena-blink.webp';
  const curtain = new Image();
  // Play the take, then let the resting expression above deliver the punchline.
  const takes = {
    RR: [[1, 95, closed]],                         // Wind up before the eyes pop.
    MR: [[1, 185]],                               // Caught taking an interest.
    RRM: [[7, 310], [4, 185]],                    // She was starting to believe.
    RMR: [[5, 150], [1, 240]],
    RMM: [[4, 245, closed]],                      // A sigh, then chin in paw.
    MRR: [[1, 125], [3, 290]],
    MRM: [[4, 315]],                              // Stare, then look away.
    MMR: [[5, 250]],
    MMM: [[6, 210, closed], [14, 345, closed]]   // Hit the floor, then peek.
  };
  const finales = [
    // Reluctant applause. Make them wait for the second clap.
    [[12, 235], [13, 130], [0, 290], [1, 160], [2, 490], [3, 215], [14, 480]],
    // Read that again. Closer. Still correct.
    [[12, 220], [4, 200], [5, 310], [6, 440], [7, 270], [13, 130], [14, 475]],
    // Caught mid-strut. Deny everything.
    [[12, 225], [8, 305], [9, 155], [10, 130], [9, 145], [10, 105], [11, 560], [14, 460]]
  ];
  let keyboardSpot = 0;
  let nextFinale = 0;
  let animation;

  function position(i, sheet) {
    // Keep the feet planted during the two leaning inspection poses (280px cells).
    const offset = sheet === curtain.src ? ({ 5: 2, 6: 11 }[i] || 0) : 0;
    return ((i % 4 - offset / 280) * 100 / 3) + '% ' + (Math.floor(i / 4) * 100 / 3) + '%';
  }

  function play(sheet, frames) {
    const duration = frames.reduce((sum, [, ms]) => sum + ms, 0);
    let elapsed = 0;
    const keys = frames.map(([i, ms, source = sheet]) => {
      const offset = elapsed / duration;
      elapsed += ms;
      const rub = i === 'ear';
      return {
        offset,
        backgroundImage: rub ? `url("${ear.src}"), url("${source}")` : `url("${source}")`,
        backgroundSize: rub ? '100% 100%, 400% 400%' : '400% 400%',
        backgroundPosition: position(rub ? 15 : i, source),
        easing: 'steps(1, end)'
      };
    });
    keys.push({ ...keys[keys.length - 1], offset: 1 });
    animation = xena.animate(keys, duration);
  }

  function stop() {
    curtain.onload = curtain.onerror = null;
    wash.onload = null;
    poke.onload = null;
    leftEar.onload = null;
    ear.onload = null;
    // Keep the automatic blink out of the first read of a new expression.
    const blink = xena.getAnimations().find(a => a.animationName === 'xena-blink');
    if (blink) blink.currentTime = 0;
    animation?.cancel();
    action.textContent = '';
  }

  xena.addEventListener('click', event => {
    if (animation?.playState === 'running') return;
    const spot = event.detail ? xenaSpot(xena, event) : targets[keyboardSpot++ % targets.length];
    const [sheet, still, description, frames] = spots[spot];
    stop();
    warmUp();
    function respond() {
      if (!sheet.naturalWidth) sheet.onload = respond;
      else if (spot === 'right' && !ear.naturalWidth) ear.onload = respond;
      else {
        action.textContent = description;
        play(sheet.src, reduced.matches ? [[still, 950]] : frames);
      }
    }
    respond();
  });

  function react(path) {
    // Apply the new blink interval before stop() resets its clock. Changing
    // it afterwards can flash the idle sheet over the first pose in Chromium.
    if (!reduced.matches) xena.style.setProperty('--pause', (4.9 + Math.random() * 1.7) + 's');
    stop();
    xena.disabled = true;
    xena.dataset.pose = path;
    xena.style.backgroundPosition = position(poses[path]);
    if (reduced.matches) return;
    if (path === 'RR' || path === 'RRR') curtain.src ||= './assets/xena-curtain.webp';
    if (path === 'RRR') {
      const frames = finales[nextFinale];
      nextFinale = (nextFinale + 1) % finales.length;
      if (curtain.naturalWidth) play(curtain.src, frames);
      else if (!curtain.complete) {
        // On a slow connection, save the deadpan face for after the gag.
        xena.style.backgroundPosition = position(poses.RR);
        curtain.onload = curtain.onerror = () => {
          xena.style.backgroundPosition = position(poses.RRR);
          if (curtain.naturalWidth && !reduced.matches) play(curtain.src, frames);
        };
      }
    } else if (takes[path]) {
      play(master, takes[path]);
    }
  }

  function reset() {
    xena.style.removeProperty('--pause');
    stop();
    xena.disabled = false;
    delete xena.dataset.pose;
    xena.style.removeProperty('background-position');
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
          <p id="quiz-answer-${i}"><strong><span inert>Spot on!</span><span inert>Not quite.</span></strong> ${linkMentions(q.explanation)}</p>
          <div class="quiz-actions">
            <a class="artifact-link" href="${escapeHtml(q.linkUrl)}" target="_blank" rel="noopener noreferrer">
              ${escapeHtml(q.linkLabel)}&nbsp;↗
            </a>
            ${i === quiz.length - 1
              ? '<span class="quiz-result"></span>'
              : `<button type="button" class="btn btn--primary" data-quiz-next aria-describedby="quiz-answer-${i}">Next question</button>`}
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
    // Enter can advance immediately. The explanation describes Next, and
    // Shift+Tab still reaches the source and contributor links.
    const next = fb.querySelector('[data-quiz-next]');
    const focusTarget = e.detail === 0 && next ? next : fb;
    focusTarget.focus({ preventScroll: true });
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
    const res = await fetch('./data/wrapped-2026.json?v=19');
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
