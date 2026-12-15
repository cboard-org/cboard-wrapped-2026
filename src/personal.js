/**
 * Community Recognition, 71-Contributor Wall, and Personal Contributor Wrapped.
 * Inclusive of both heavy code maintainers and single-comment translators / issue reporters.
 */

import { escapeHtml } from './charts.js';
import { downloadCanvasPng, personalStats, renderPersonalShareCard } from './share-card.js';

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
  // First merged PRs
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
            <a class="first-pr-login" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">
              @${escapeHtml(item.login)}
            </a>
            ${
              pr
                ? `<p class="first-pr-title">
                     <a href="${escapeHtml(pr.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(pr.summary || pr.title)}&nbsp;↗</a>
                   </p>`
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
  const searchInput = document.getElementById('wall-search');
  const filterBar = document.getElementById('wall-filters');

  if (wallTotalEl) wallTotalEl.textContent = String(data.contributors.length);
  const allBtn = filterBar.querySelector('[data-filter="all"]');
  if (allBtn) allBtn.textContent = `All (${data.contributors.length})`;

  let currentFilter = 'all';
  let currentQuery = '';

  const matchesFilter = (c) => {
    if (currentFilter === 'first-time') return c.isFirstTime;
    if (currentFilter === 'first-merged') return c.isFirstEverMergedPr;
    if (currentFilter === 'code') return c.prsMergedCount > 0 || c.commits > 0;
    if (currentFilter === 'review') return c.reviewsSubmitted > 0 || c.reviewComments > 0;
    if (currentFilter === 'issues') return c.issuesOpenedCount > 0;
    if (currentFilter === 'translations') return c.issue89Comments > 0 || c.topAreas.includes('Internationalization & Languages');
    return true;
  };

  const renderWall = () => {
    const q = currentQuery.trim().replace(/^@/, '').toLowerCase();
    const list = data.contributors.filter(
      (c) => matchesFilter(c) && (!q || c.login.toLowerCase().includes(q))
    );

    wallStatus.textContent = `Showing ${list.length} of ${data.contributors.length} contributors.`;

    if (list.length === 0) {
      wallGrid.innerHTML = `
        <div class="card-caption" style="grid-column: 1 / -1;">
          No contributors match this combination of search and filter.
          <button type="button" class="btn btn--secondary" id="reset-wall-filters" style="margin-left:8px;">Show all ${data.contributors.length} contributors</button>
        </div>
      `;
      document.getElementById('reset-wall-filters')?.addEventListener('click', () => {
        currentFilter = 'all';
        currentQuery = '';
        searchInput.value = '';
        filterBar.querySelectorAll('button[data-filter]').forEach((b) => {
          const active = b.dataset.filter === 'all';
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });
        renderWall();
      });
      return;
    }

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

  searchInput.addEventListener('input', () => {
    currentQuery = searchInput.value;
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

function activityScore(c) {
  return (
    c.prsOpenedCount +
    c.issuesOpenedCount +
    c.reviewsSubmitted +
    c.issueComments +
    c.prComments +
    c.reviewComments +
    c.discussionsCount +
    c.issue89Comments
  );
}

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
  if (c.issue89Comments > 0 && c.prsMergedCount === 0) return { name: 'Translator', line: 'Helped Cboard speak more languages.' };
  if (c.prsMergedCount >= 10) return { name: 'Builder', line: 'Shipped a large share of the code that went out in 2026.' };
  if (c.reviewsSubmitted > c.prsMergedCount && c.reviewsSubmitted > 0) return { name: 'Reviewer', line: 'Helped other people’s code land safely.' };
  if (c.prsMergedCount > 0) return { name: 'Contributor', line: 'Got code merged into Cboard.' };
  if (c.issuesOpenedCount > 0) return { name: 'Bug reporter', line: 'Spotted problems so they could be fixed.' };
  if (c.prsOpenedCount > 0) return { name: 'Contributor', line: 'Opened pull requests to improve Cboard.' };
  if (comments > 0) return { name: 'Voice in the conversation', line: 'Shared ideas and feedback on issues and PRs.' };
  return { name: 'Participant', line: 'Took part in Cboard’s 2026.' };
}

/** Plain-language facts for one person's recap. Only positive framing: no bottom ranks. */
export function contributorInsights(c, data) {
  const scores = data.contributors.map(activityScore);
  const mine = activityScore(c);
  const rank = scores.filter((s) => s > mine).length + 1;
  const total = data.contributors.length;
  const pct = (rank / total) * 100;
  let standing = null;
  if (rank === 1) standing = 'Most active contributor of 2026';
  else if (rank <= 3) standing = `#${rank} most active of ${total} contributors`;
  else {
    const bucket = [5, 10, 25].find((b) => pct <= b);
    if (bucket) standing = `Top ${bucket}% of ${total} contributors`;
  }

  const monthIdx = c.mostActiveMonth ? Number(c.mostActiveMonth.slice(5, 7)) - 1 : -1;
  const busiestMonth = MONTH_NAMES[monthIdx] || null;
  const monthLine = busiestMonth ? `${c.activeDaysCount > 1 ? 'Busiest' : 'Active'} in ${busiestMonth}` : null;
  const focus = c.topAreas && c.topAreas.length ? c.topAreas[0] : null;

  const featured = featuredNumbers(data);
  const ranked = c.highlights
    .map((h) => ({ h, at: featured.indexOf(h.number) }))
    .filter((x) => x.at >= 0)
    .sort((a, b) => a.at - b.at);
  const highlight = ranked.length ? ranked[0].h : c.highlights[0] || null;

  return { role: pickRole(c), standing, busiestMonth, monthLine, focus, highlight };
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
  let matches = [];
  let activeIdx = -1;

  const closeList = () => {
    listEl.hidden = true;
    inputEl.setAttribute('aria-expanded', 'false');
    inputEl.removeAttribute('aria-activedescendant');
    activeIdx = -1;
  };

  const setActive = (idx) => {
    activeIdx = idx;
    listEl.querySelectorAll('[role="option"]').forEach((el, i) => {
      const on = i === idx;
      el.setAttribute('aria-selected', String(on));
      el.classList.toggle('is-active', on);
      if (on) el.scrollIntoView({ block: 'nearest' });
    });
    if (idx >= 0) inputEl.setAttribute('aria-activedescendant', `contributor-opt-${idx}`);
    else inputEl.removeAttribute('aria-activedescendant');
  };

  const renderList = () => {
    const q = inputEl.value.trim().replace(/^@/, '').toLowerCase();
    if (!q) {
      matches = [];
      statusEl.textContent = '';
      closeList();
      return;
    }
    const starts = data.contributors.filter((c) => c.login.toLowerCase().startsWith(q));
    const contains = data.contributors.filter((c) => !c.login.toLowerCase().startsWith(q) && c.login.toLowerCase().includes(q));
    matches = [...starts, ...contains].slice(0, 8);
    if (matches.length === 0) {
      listEl.innerHTML = `<li class="combo-empty" role="presentation">No 2026 contributor matches “${escapeHtml(q)}”.</li>`;
    } else {
      listEl.innerHTML = matches
        .map(
          (c, i) => `
          <li id="contributor-opt-${i}" role="option" aria-selected="false" class="combo-option" data-login="${escapeHtml(c.login)}">
            <img src="${escapeHtml(c.avatarUrl)}" alt="" class="avatar avatar--sm" width="28" height="28" loading="lazy" data-fallback-login="${escapeHtml(c.login)}" />
            <span>@${escapeHtml(c.login)}</span>
          </li>`
        )
        .join('');
      attachAvatarFallbacks(listEl);
    }
    statusEl.textContent = matches.length
      ? `${matches.length} match${matches.length === 1 ? '' : 'es'}. Use the up and down arrows to choose.`
      : 'No matches.';
    listEl.hidden = false;
    inputEl.setAttribute('aria-expanded', 'true');
    setActive(matches.length ? 0 : -1);
  };

  inputEl.addEventListener('input', renderList);
  inputEl.addEventListener('focus', () => {
    if (inputEl.value.trim() && !byLower.has(inputEl.value.trim().replace(/^@/, '').toLowerCase())) renderList();
  });
  inputEl.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') {
      if (listEl.hidden) renderList();
      else if (matches.length) setActive((activeIdx + 1) % matches.length);
      e.preventDefault();
    } else if (e.key === 'ArrowUp') {
      if (matches.length) setActive((activeIdx - 1 + matches.length) % matches.length);
      e.preventDefault();
    } else if (e.key === 'Enter') {
      const exact = byLower.get(inputEl.value.trim().replace(/^@/, '').toLowerCase());
      const pick = !listEl.hidden && activeIdx >= 0 ? matches[activeIdx] : exact;
      if (pick) {
        e.preventDefault();
        renderRecap(pick.login);
      }
    } else if (e.key === 'Escape') {
      closeList();
    }
  });
  // mousedown keeps focus in the input so the list doesn't close before the click lands.
  listEl.addEventListener('mousedown', (e) => e.preventDefault());
  listEl.addEventListener('click', (e) => {
    const opt = e.target.closest('[data-login]');
    if (opt) renderRecap(opt.dataset.login);
  });
  inputEl.addEventListener('blur', () => setTimeout(closeList, 120));

  // ----- Empty state -----
  const renderEmpty = () => {
    const suggestions = data.recognition.firstEverMergedPrClass.slice(0, 6);
    hostEl.innerHTML = `
      <div class="personal-empty">
        <p class="personal-empty-title">Every 2026 contributor has a recap, from a single comment to a hundred PRs.</p>
        <p class="personal-empty-sub">Type your GitHub username above, or start with someone from this year’s first-PR class:</p>
        <div class="personal-suggestions">
          ${suggestions
            .map(
              (s) => `<button type="button" class="filter-pill personal-suggestion" data-suggest="${escapeHtml(s.login)}">@${escapeHtml(s.login)}</button>`
            )
            .join('')}
        </div>
      </div>
    `;
    hostEl.querySelectorAll('[data-suggest]').forEach((b) =>
      b.addEventListener('click', () => renderRecap(b.dataset.suggest))
    );
  };

  // ----- Recap card -----
  function renderRecap(login, scrollIntoView = false, updateUrl = true) {
    const c = byLogin.get(login);
    if (!c) return;
    closeList();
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
      discussion: 'Discussion',
      translation: 'Translations'
    };
    const facts = [
      insights.standing ? { text: insights.standing, cls: 'is-standing' } : null,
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
            <p class="personal-role"><span class="personal-role-name">${escapeHtml(insights.role.name)}</span> ${escapeHtml(insights.role.line)}</p>
          </div>
        </div>
        ${facts.length ? `<ul class="personal-facts">${facts.map((f) => `<li${f.cls ? ` class="${f.cls}"` : ''}>${escapeHtml(f.text)}</li>`).join('')}</ul>` : ''}
        <div class="personal-stats-grid">
          ${stats.map((stat) => `
            <div class="personal-stat-box">
              <div class="personal-stat-num">${Number(stat.num).toLocaleString('en-US')}</div>
              <div class="personal-stat-label">${escapeHtml(stat.label)}</div>
            </div>
          `).join('')}
        </div>
        <div class="personal-highlight">
          <h4>2026 highlight</h4>
          ${highlight
            ? `<strong>${escapeHtml(kindLabel[highlight.kind] || 'Contribution')}:</strong>
               <a href="${escapeHtml(highlight.url)}" target="_blank" rel="noopener noreferrer">
                 #${highlight.number} — ${escapeHtml(highlight.summary || highlight.title)} ↗
               </a>
               <time>${escapeHtml(highlight.date)}</time>`
            : escapeHtml(c.firstEventDesc || 'Participated in cboard-org/cboard discussions in 2026.')}
        </div>
        <div class="personal-actions">
          ${onPlayStory ? '<button type="button" class="btn btn--primary btn-play" id="play-personal-story">Play your story</button>' : ''}
          <button type="button" class="btn ${onPlayStory ? 'btn--secondary' : 'btn--primary'}" id="download-personal-png">Download Personal PNG</button>
          <button type="button" class="btn btn--secondary" id="copy-personal-link">Copy Direct Link</button>
        </div>
        <p class="share-feedback" id="personal-feedback" aria-live="polite"></p>
      </article>
    `;

    attachAvatarFallbacks(hostEl);

    const feedbackEl = document.getElementById('personal-feedback');
    document.getElementById('download-personal-png').addEventListener('click', () => {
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
  const requested = new URLSearchParams(location.search).get('contributor');
  if (byLogin.has(requested)) renderRecap(requested);
  else renderEmpty();
  return renderRecap;
}
