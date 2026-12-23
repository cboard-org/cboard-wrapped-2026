/**
 * Community Recognition, Contributor Wall, and Personal Contributor Wrapped.
 * Inclusive of both heavy code maintainers and single-comment translators / issue reporters.
 */

import { escapeHtml } from './charts.js';
import { downloadCanvasPng, loadContributorAvatar, personalStats, renderPersonalShareCard } from './share-card.js';

export function recapLink(login, className = '') {
  const name = escapeHtml(login);
  return `<a${className ? ` class="${className}"` : ''} href="?contributor=${encodeURIComponent(login)}#personal" data-pick-contributor="${name}">@${name}</a>`;
}

/** Escape text and turn each @name in it into a link to that person's recap. */
export function linkMentions(text) {
  return escapeHtml(text).replace(/@([a-z\d-]+)/gi, (_, login) => recapLink(login));
}

/** "2026-09-11" -> "September 11, 2026" */
export function longDate(date) {
  return new Date(date).toLocaleDateString('en-US', { dateStyle: 'long', timeZone: 'UTC' });
}

function makeFallbackAvatar(login) {
  const letter = escapeHtml((login || '?').slice(0, 2).toUpperCase());
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="32" fill="#5D3BCB"/><text x="32" y="40" text-anchor="middle" font-family="Montserrat,sans-serif" font-weight="800" font-size="24" fill="#FFFFFF">${letter}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function attachAvatarFallbacks(root) {
  root.querySelectorAll('img[data-fallback-login]').forEach((img) => {
    if (img.dataset.fallbackBound) return;
    img.dataset.fallbackBound = '1';
    img.addEventListener('error', () => {
      img.src = makeFallbackAvatar(img.dataset.fallbackLogin);
    });
  });
}

function summarizeRoleLine(c) {
  const parts = [];
  if (c.prsMergedCount > 0) parts.push(`${c.prsMergedCount} merged PR${c.prsMergedCount === 1 ? '' : 's'}`);
  else if (c.prsOpenedCount > 0) parts.push(`${c.prsOpenedCount} PR${c.prsOpenedCount === 1 ? '' : 's'} opened`);
  if (c.reviewsSubmitted > 0) parts.push(`${c.reviewsSubmitted} review${c.reviewsSubmitted === 1 ? '' : 's'}`);
  if (c.issuesOpenedCount > 0) parts.push(`${c.issuesOpenedCount} issue${c.issuesOpenedCount === 1 ? '' : 's'}`);
  if (c.issue89Comments > 0) parts.push('Translation proofreader');
  const cmts = c.issueComments + c.prComments + c.reviewComments;
  if (parts.length === 0 && cmts > 0) parts.push(`${cmts} comment${cmts === 1 ? '' : 's'}`);
  return parts.slice(0, 2).join(' · ') || '2026 participant';
}

export function renderRecognitionAndWall(data, onSelectContributor) {
  // Core maintainers: maintainers with a curated recap, alphabetical (no ranking).
  const coreGrid = document.getElementById('core-team-grid');
  if (coreGrid) {
    const core = data.contributors
      .filter((c) => c.isCoreMaintainer && c.recap)
      .sort((a, b) => a.login.toLowerCase().localeCompare(b.login.toLowerCase()));
    coreGrid.innerHTML = core
      .map(
        (c) => `
        <article class="core-card">
          <img src="${escapeHtml(c.avatarUrl)}" alt="" class="avatar" width="44" height="44" loading="lazy" data-fallback-login="${escapeHtml(c.login)}" />
          <div>
            ${recapLink(c.login, 'core-login')}
            <p class="core-line">${escapeHtml(c.recap.role.line)}</p>
          </div>
        </article>`
      )
      .join('');
    attachAvatarFallbacks(coreGrid);
  }

  // First-time PR contributors
  const leadEl = document.getElementById('first-pr-lead');
  const wave = data.greatestHits.find((h) => h.id === 'newcomer-wave');
  if (leadEl) {
    const n = data.recognition.firstEverMergedPrClass.length;
    const words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
      'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty',
      'twenty-one', 'twenty-two', 'twenty-three', 'twenty-four', 'twenty-five', 'twenty-six', 'twenty-seven', 'twenty-eight', 'twenty-nine', 'thirty'];
    const say = (k) => words[k] || String(k);
    const waveCount = wave?.newcomers || 0;
    const people = n === 1 ? 'person' : 'people';
    leadEl.textContent = waveCount
      ? `${say(n)[0].toUpperCase()}${say(n).slice(1)} ${people} got their first Cboard PR merged in 2026, ${say(waveCount)} of them in ${say(wave.days)} days in December.`
      : `${say(n)[0].toUpperCase()}${say(n).slice(1)} ${people} got their first Cboard PR merged in 2026.`;
  }

  const firstPrCountEl = document.getElementById('first-pr-count');
  const firstPrGrid = document.getElementById('first-pr-grid');
  if (firstPrCountEl) firstPrCountEl.textContent = String(data.recognition.firstEverMergedPrClass.length);

  firstPrGrid.innerHTML = data.recognition.firstEverMergedPrClass
    .map((item) => {
      const pr = item.firstMergedPr;
      return `
        <article class="first-pr-card">
          <img
            src="${escapeHtml(item.avatarUrl)}"
            alt=""
            class="avatar"
            width="44"
            height="44"
            loading="lazy"
            data-fallback-login="${escapeHtml(item.login)}"
          />
          <div class="first-pr-body">
            ${recapLink(item.login, 'first-pr-login')}
            ${
              pr
                ? `<p class="first-pr-title">
                     <a href="${escapeHtml(pr.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(pr.summary || pr.title)}&nbsp;↗</a>
                   </p>${pr.availability ? `<p class="pr-availability">${escapeHtml(pr.availability)}</p>` : ''}`
                : ''
            }
          </div>
        </article>
      `;
    })
    .join('');

  // Contributor wall, listed alphabetically
  const wallTotalEl = document.getElementById('wall-total');
  const wallGrid = document.getElementById('contributor-wall');
  const wallStatus = document.getElementById('wall-count-status');
  const filterBar = document.getElementById('wall-filters');

  if (wallTotalEl) wallTotalEl.textContent = String(data.contributors.length);
  // Filters show how people took part; each button gets its count.
  const FILTERS = {
    all: () => true,
    prs: (c) => c.prsOpenedCount > 0 || c.prsMergedCount > 0,
    review: (c) => c.roles.includes('review'),
    issues: (c) => c.issuesOpenedCount > 0,
    translations: (c) => c.issue89Comments > 0 || c.topAreas.includes('Internationalization & Languages'),
    comments: (c) => c.issueComments + c.prComments + c.reviewComments + c.discussionsCount > 0
  };
  filterBar.querySelectorAll('button[data-filter]').forEach((b) => {
    const test = FILTERS[b.dataset.filter];
    if (test) b.textContent = `${b.textContent.trim()} (${data.contributors.filter(test).length})`;
  });

  let currentFilter = 'all';

  const matchesFilter = (c) => (FILTERS[currentFilter] || FILTERS.all)(c);

  const renderWall = () => {
    const list = data.contributors.filter(matchesFilter);

    // Only report a count while a filter narrows the list. Every filter matches someone.
    wallStatus.textContent = currentFilter !== 'all' ? `Showing ${list.length} of ${data.contributors.length} contributors.` : '';

    wallGrid.innerHTML = list
      .map(
        (c) => `
        <button type="button" class="wall-tile" data-pick-contributor="${escapeHtml(c.login)}" aria-label="View 2026 personal recap for ${escapeHtml(c.login)}: ${escapeHtml(summarizeRoleLine(c))}">
          <img
            src="${escapeHtml(c.avatarUrl)}"
            alt=""
            class="avatar avatar--sm"
            width="34"
            height="34"
            loading="lazy"
            data-fallback-login="${escapeHtml(c.login)}"
          />
          <span class="wall-tile-info">
            <span class="wall-tile-login">@${escapeHtml(c.login)}</span>
            <span class="wall-tile-meta">${escapeHtml(summarizeRoleLine(c))}</span>
          </span>
        </button>
      `
      )
      .join('');

    attachAvatarFallbacks(wallGrid);
  };

  filterBar.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-filter]');
    if (!btn) return;
    currentFilter = btn.dataset.filter;
    filterBar.querySelectorAll('button[data-filter]').forEach((b) => {
      const active = b === btn;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    renderWall();
  });

  wallGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-pick-contributor]');
    if (btn) onSelectContributor(btn.dataset.pickContributor, true);
  });

  renderWall();
  attachAvatarFallbacks(firstPrGrid);
}

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** PR and issue numbers the rest of the page already celebrates, most user-facing first. */
function featuredNumbers(data) {
  const nums = [];
  const add = (url) => {
    const m = /\/(?:pull|issues)\/(\d+)/.exec(url || '');
    if (m) nums.push(Number(m[1]));
  };
  data.missionHighlights.forEach((m) => m.links.forEach((l) => add(l.url)));
  data.greatestHits.forEach((h) => {
    add(h.url);
    add(h.secondaryUrl);
  });
  data.invisibleWork.milestones.forEach((m) => m.links.forEach((l) => add(l.url)));
  return nums;
}

function pickRole(c) {
  const comments = c.issueComments + c.prComments + c.reviewComments;
  if (c.isFirstEverMergedPr) return { name: 'First merged PR', line: 'Landed a first-ever Cboard pull request this year.' };
  if (c.issue89Comments > 0 && c.prsMergedCount === 0) return { name: 'Translator', line: 'Volunteered to proofread a Cboard translation.' };
  if (c.prsMergedCount >= 10) return { name: 'Builder', line: 'Shipped a large share of the code that went out in 2026.' };
  if (c.reviewsSubmitted > c.prsMergedCount && c.reviewsSubmitted > 0) return { name: 'Reviewer', line: 'Helped other people’s code land safely.' };
  if (c.prsMergedCount > 0) return { name: 'Contributor', line: 'Got code merged into Cboard.' };
  // PRs before issues, so the role matches the "PRs opened" number shown beside it.
  if (c.prsOpenedCount === 1) return { name: 'Contributor', line: 'Opened a pull request to improve Cboard.' };
  if (c.prsOpenedCount > 1) return { name: 'Contributor', line: 'Opened pull requests to improve Cboard.' };
  if (c.issuesOpenedCount > 0) return { name: 'Issue reporter', line: 'Reported issues and suggested improvements.' };
  if (comments === 1) return { name: 'Community member', line: 'Joined a Cboard discussion.' };
  if (comments > 1) return { name: 'Community member', line: 'Shared ideas and feedback on issues and pull requests.' };
  return { name: 'Participant', line: 'Contributed to Cboard in 2026.' };
}

/** Plain-language facts for one person's recap. No rankings: every contribution counts the same. */
export function contributorInsights(c, data) {
  const monthIdx = c.mostActiveMonth ? Number(c.mostActiveMonth.slice(5, 7)) - 1 : -1;
  const busiestMonth = MONTH_NAMES[monthIdx] || null;
  const monthLine = busiestMonth ? `${c.activeDaysCount > 1 ? 'Busiest' : 'Active'} in ${busiestMonth}` : null;

  if (c.recap) {
    return { role: c.recap.role, busiestMonth, monthLine, focus: c.recap.focus, highlight: c.recap.highlight };
  }

  const featured = featuredNumbers(data);
  const ranked = c.highlights
    .map((h) => ({ h, at: featured.indexOf(h.number) }))
    .filter((x) => x.at >= 0)
    .sort((a, b) => a.at - b.at);
  const highlight = ranked.length ? ranked[0].h : c.highlights[0] || null;

  return { role: pickRole(c), busiestMonth, monthLine, focus: null, highlight };
}

export function initPersonalWrapped(data, { onPlayStory } = {}) {
  const inputEl = document.getElementById('contributor-search');
  const listEl = document.getElementById('contributor-results');
  const statusEl = document.getElementById('contributor-search-status');
  const hostEl = document.getElementById('personal-recap-card');
  const byLogin = new Map(data.contributors.map((c) => [c.login, c]));
  const byLower = new Map(data.contributors.map((c) => [c.login.toLowerCase(), c]));

  const recapUrl = (login) => {
    const url = new URL(window.location.href);
    url.searchParams.set('contributor', login);
    url.hash = 'personal';
    return url.href;
  };

  // ----- Combobox -----
  const GOOD_FIRST_ISSUES =
    'https://github.com/cboard-org/cboard/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22';
  const suggestions = data.recognition.firstEverMergedPrClass
    .slice(0, 6)
    .map((s) => byLogin.get(s.login))
    .filter(Boolean);
  const normalize = (v) => v.trim().replace(/^@/, '').toLowerCase();
  let matches = [];
  let activeIdx = -1;
  let currentLogin = null;

  const closeList = () => {
    listEl.hidden = true;
    inputEl.setAttribute('aria-expanded', 'false');
    inputEl.removeAttribute('aria-activedescendant');
    activeIdx = -1;
  };

  const setActive = (idx, scroll = true) => {
    activeIdx = idx;
    listEl.querySelectorAll('[role="option"]').forEach((el, i) => {
      const on = i === idx;
      el.setAttribute('aria-selected', String(on));
      el.classList.toggle('is-active', on);
      if (on && scroll) el.scrollIntoView({ block: 'nearest' });
    });
    if (idx >= 0) inputEl.setAttribute('aria-activedescendant', `contributor-opt-${idx}`);
    else inputEl.removeAttribute('aria-activedescendant');
  };

  const optionHtml = (c, i) => `
          <li id="contributor-opt-${i}" role="option" aria-selected="false" class="combo-option" data-login="${escapeHtml(c.login)}">
            <img src="${escapeHtml(c.avatarUrl)}" alt="" class="avatar avatar--sm" width="28" height="28" loading="lazy" data-fallback-login="${escapeHtml(c.login)}" />
            <span>@${escapeHtml(c.login)}</span>
          </li>`;

  const openList = (html, status, firstActive) => {
    listEl.innerHTML = html;
    attachAvatarFallbacks(listEl);
    statusEl.textContent = status;
    listEl.hidden = false;
    inputEl.setAttribute('aria-expanded', 'true');
    setActive(firstActive);
  };

  const renderList = () => {
    const q = normalize(inputEl.value);
    if (!q) {
      // Empty box: offer this year's first-PR class as a starting point.
      matches = suggestions;
      openList(
        `<li class="combo-heading" role="presentation">First merged PRs this year</li>${matches.map(optionHtml).join('')}`,
        `${matches.length} suggestions. Use the up and down arrows to choose.`,
        -1
      );
      return;
    }
    const starts = data.contributors.filter((c) => c.login.toLowerCase().startsWith(q));
    const contains = data.contributors.filter((c) => !c.login.toLowerCase().startsWith(q) && c.login.toLowerCase().includes(q));
    matches = [...starts, ...contains].slice(0, 8);
    if (matches.length === 0) {
      openList(
        `<li class="combo-empty" role="presentation">No 2026 contributor matches “${escapeHtml(q)}”.<br />
          <a href="${GOOD_FIRST_ISSUES}" target="_blank" rel="noopener noreferrer">Join us next year: browse good first issues ↗</a></li>`,
        'No matches.',
        -1
      );
      return;
    }
    openList(
      matches.map(optionHtml).join(''),
      `${matches.length} match${matches.length === 1 ? '' : 'es'}. Use the up and down arrows to choose.`,
      0
    );
  };

  /** Clearing the box returns to the starting state and drops the contributor from the link. */
  const clearRecap = () => {
    if (!currentLogin) return;
    currentLogin = null;
    const url = new URL(window.location.href);
    url.searchParams.delete('contributor');
    window.history.replaceState(null, '', url.href);
    renderEmpty();
  };

  inputEl.addEventListener('input', () => {
    if (!normalize(inputEl.value)) clearRecap();
    renderList();
  });
  inputEl.addEventListener('focus', () => {
    if (!currentLogin || normalize(inputEl.value) !== currentLogin.toLowerCase()) renderList();
  });
  inputEl.addEventListener('click', () => {
    if (listEl.hidden && !normalize(inputEl.value)) renderList();
  });
  inputEl.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') {
      if (listEl.hidden) renderList();
      else if (matches.length) setActive((activeIdx + 1) % matches.length);
      e.preventDefault();
    } else if (e.key === 'ArrowUp') {
      if (!listEl.hidden && matches.length) setActive((activeIdx - 1 + matches.length) % matches.length);
      e.preventDefault();
    } else if (e.key === 'Enter') {
      const exact = byLower.get(normalize(inputEl.value));
      const pick = !listEl.hidden && activeIdx >= 0 ? matches[activeIdx] : exact;
      if (pick) {
        e.preventDefault();
        renderRecap(pick.login);
      }
    } else if (e.key === 'Tab') {
      // Tab accepts the highlighted name, then lets focus move on as usual.
      if (!listEl.hidden && activeIdx >= 0 && matches[activeIdx]) renderRecap(matches[activeIdx].login);
    } else if (e.key === 'Escape') {
      if (!listEl.hidden) closeList();
      else if (currentLogin) inputEl.value = currentLogin;
    }
  });
  // mousedown keeps focus in the input so the list doesn't close before the click lands.
  listEl.addEventListener('mousedown', (e) => {
    if (!e.target.closest('a')) e.preventDefault();
  });
  listEl.addEventListener('click', (e) => {
    const opt = e.target.closest('[data-login]');
    if (opt) renderRecap(opt.dataset.login);
  });
  // Hover and keyboard share one highlight, so only one row is ever marked.
  listEl.addEventListener('mousemove', (e) => {
    const opt = e.target.closest('[role="option"]');
    if (!opt) return;
    const idx = Number(opt.id.replace('contributor-opt-', ''));
    if (idx !== activeIdx) setActive(idx, false);
  });
  inputEl.addEventListener('blur', () =>
    setTimeout(() => {
      closeList();
      // Leaving the box with unfinished text puts back the name of the recap on screen.
      if (currentLogin && normalize(inputEl.value) !== currentLogin.toLowerCase()) inputEl.value = currentLogin;
    }, 120)
  );

  // ----- Empty state -----
  const renderEmpty = (missingLogin = null) => {
    hostEl.innerHTML = `
      <div class="personal-empty">
        ${missingLogin ? `<p class="personal-empty-notice">There’s no 2026 recap for @${escapeHtml(missingLogin)}.</p>` : ''}
        <h3 class="personal-empty-title" id="newcomer-heading">Explore a newcomer’s story</h3>
        <ul class="personal-suggestions" aria-labelledby="newcomer-heading">
          ${suggestions
            .map(
              (s) => `<li><button type="button" class="personal-suggestion" data-suggest="${escapeHtml(s.login)}">
                <img src="${escapeHtml(s.avatarUrl)}" alt="" class="avatar" width="32" height="32" loading="lazy" data-fallback-login="${escapeHtml(s.login)}" />
                <span>@${escapeHtml(s.login)}</span>
              </button></li>`
            )
            .join('')}
        </ul>
      </div>
    `;
    hostEl.querySelectorAll('[data-suggest]').forEach((b) =>
      b.addEventListener('click', () => renderRecap(b.dataset.suggest))
    );
    attachAvatarFallbacks(hostEl);
  };

  // ----- Recap card -----
  function renderRecap(login, scrollIntoView = false, updateUrl = true) {
    const c = byLogin.get(login);
    if (!c) return;
    closeList();
    currentLogin = c.login;
    inputEl.value = c.login;
    statusEl.textContent = `Showing @${c.login}’s recap.`;
    const directLink = recapUrl(c.login);
    if (updateUrl) window.history.replaceState(null, '', directLink);

    const stats = personalStats(c);
    const insights = contributorInsights(c, data);
    const highlight = insights.highlight;
    const kindLabel = {
      pr_merged: 'Merged PR',
      pr_open: 'Open PR',
      pr_closed: 'PR',
      issue: 'Issue',
      comment: 'Comment',
      discussion: 'Discussion',
      translation: 'Translations'
    };
    const facts = [
      insights.monthLine ? { text: insights.monthLine } : null,
      insights.focus ? { text: `Mostly worked on ${insights.focus}` } : null
    ].filter(Boolean);

    hostEl.innerHTML = `
      <article class="personal-card">
        <div class="personal-identity">
          <img src="${escapeHtml(c.avatarUrl)}" alt="" class="avatar avatar--lg"
            width="68" height="68" data-fallback-login="${escapeHtml(c.login)}" />
          <div>
            <h3><a href="${escapeHtml(c.url)}" target="_blank" rel="noopener noreferrer">@${escapeHtml(c.login)}</a></h3>
            <p class="personal-role"><span class="personal-role-name">${escapeHtml(insights.role.name)}</span> ${linkMentions(insights.role.line)}</p>
          </div>
        </div>
        ${facts.length ? `<ul class="personal-facts">${facts.map((f) => `<li${f.cls ? ` class="${f.cls}"` : ''}>${escapeHtml(f.text)}</li>`).join('')}</ul>` : ''}
        ${stats.length ? `<div class="personal-stats-grid">
          ${stats.map((stat) => `
            <div class="personal-stat-box">
              <div class="personal-stat-num">${Number(stat.num).toLocaleString('en-US')}</div>
              <div class="personal-stat-label">${escapeHtml(stat.label)}</div>
            </div>
          `).join('')}
        </div>` : ''}
        <div class="personal-highlight">
          <h4>2026 highlight</h4>
          ${highlight
            ? `<strong>${escapeHtml(kindLabel[highlight.kind] || 'Contribution')}:</strong>
               <a href="${escapeHtml(highlight.url)}" target="_blank" rel="noopener noreferrer">
                 #${highlight.number} — ${escapeHtml(highlight.summary || highlight.title)} ↗
               </a>
               <time datetime="${escapeHtml(highlight.date)}">${longDate(highlight.date)}</time>${highlight.availability ? `
               <span class="pr-availability">${escapeHtml(highlight.availability)}</span>` : ''}`
            : escapeHtml(c.firstEventDesc || 'Participated in cboard-org/cboard discussions in 2026.')}
        </div>
        <div class="personal-actions">
          ${onPlayStory ? '<button type="button" class="btn btn--primary btn-play" id="play-personal-story">Play your story</button>' : ''}
          <button type="button" class="btn ${onPlayStory ? 'btn--secondary' : 'btn--primary'}" id="download-personal-png">Download your card</button>
          <button type="button" class="btn btn--secondary" id="copy-personal-link">Copy link</button>
        </div>
        <p class="share-feedback" id="personal-feedback" aria-live="polite"></p>
      </article>
    `;

    attachAvatarFallbacks(hostEl);

    const feedbackEl = document.getElementById('personal-feedback');
    document.getElementById('download-personal-png').addEventListener('click', async () => {
      await loadContributorAvatar(c);
      const offscreen = document.createElement('canvas');
      renderPersonalShareCard(offscreen, c, data.meta, insights);
      downloadCanvasPng(offscreen, `cboard-wrapped-2026-${c.login}.png`);
      feedbackEl.textContent = `Downloaded personal card for @${c.login} (1200×630 PNG).`;
    });

    document.getElementById('play-personal-story')?.addEventListener('click', () => onPlayStory(c.login));

    document.getElementById('copy-personal-link').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(directLink);
        feedbackEl.textContent = `Copied direct link to @${c.login}’s 2026 Wrapped.`;
      } catch {
        feedbackEl.textContent = directLink;
      }
    });

    if (scrollIntoView) {
      const section = document.getElementById('personal');
      section?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      inputEl.focus({ preventScroll: true });
    }
  }

  // Preserve old contributor-only links and normalize stale chapter fragments.
  const requested = (new URLSearchParams(location.search).get('contributor') || '').trim().replace(/^@/, '');
  const found = requested ? byLower.get(requested.toLowerCase()) : null;
  if (found) renderRecap(found.login);
  // Only echo values shaped like GitHub usernames, so a crafted link can't put arbitrary text on the page.
  else renderEmpty(/^[a-z\d](?:[a-z\d-]{0,38})$/i.test(requested) ? requested : null);
  return renderRecap;
}
