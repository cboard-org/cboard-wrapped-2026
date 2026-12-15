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
                     <a href="${escapeHtml(pr.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(pr.title)}&nbsp;↗</a>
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

export function initPersonalWrapped(data) {
  const selectEl = document.getElementById('contributor-select');
  const hostEl = document.getElementById('personal-recap-card');
  const byLogin = new Map(data.contributors.map((c) => [c.login, c]));

  selectEl.innerHTML = data.contributors
    .map((c) => `<option value="${escapeHtml(c.login)}">@${escapeHtml(c.login)}</option>`)
    .join('');

  const recapUrl = (login) => {
    const url = new URL(window.location.href);
    url.searchParams.set('contributor', login);
    url.hash = 'personal';
    return url.href;
  };

  const renderRecap = (login, scrollIntoView = false, updateUrl = true) => {
    const c = byLogin.get(login);
    if (!c) return;
    selectEl.value = c.login;
    const directLink = recapUrl(c.login);
    if (updateUrl) window.history.replaceState(null, '', directLink);

    const stats = personalStats(c);
    const highlight = c.highlights[0];
    const kindLabel = {
      pr_merged: 'Merged PR',
      pr_open: 'Open PR',
      pr_closed: 'PR',
      issue: 'Issue',
      discussion: 'Discussion',
      translation: 'Translations'
    };

    hostEl.innerHTML = `
      <article class="personal-card">
        <div class="personal-identity">
          <img src="${escapeHtml(c.avatarUrl)}" alt="" class="avatar avatar--lg"
            width="68" height="68" data-fallback-login="${escapeHtml(c.login)}" />
          <h3><a href="${escapeHtml(c.url)}" target="_blank" rel="noopener noreferrer">@${escapeHtml(c.login)}</a></h3>
        </div>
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
                 #${highlight.number} — ${escapeHtml(highlight.title)} ↗
               </a>
               <time>${escapeHtml(highlight.date)}</time>`
            : escapeHtml(c.firstEventDesc || 'Participated in cboard-org/cboard discussions in 2026.')}
        </div>
        <div class="personal-actions">
          <button type="button" class="btn btn--primary" id="download-personal-png">Download Personal PNG</button>
          <button type="button" class="btn btn--secondary" id="copy-personal-link">Copy Direct Link</button>
        </div>
        <p class="share-feedback" id="personal-feedback" aria-live="polite"></p>
      </article>
    `;

    attachAvatarFallbacks(hostEl);

    const feedbackEl = document.getElementById('personal-feedback');
    document.getElementById('download-personal-png').addEventListener('click', () => {
      const offscreen = document.createElement('canvas');
      renderPersonalShareCard(offscreen, c, data.meta);
      downloadCanvasPng(offscreen, `cboard-wrapped-2026-${c.login}.png`);
      feedbackEl.textContent = `Downloaded personal card for @${c.login} (1200×630 PNG).`;
    });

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
      selectEl.focus({ preventScroll: true });
    }
  };

  selectEl.addEventListener('change', () => renderRecap(selectEl.value, false));

  // Preserve old contributor-only links and normalize stale chapter fragments.
  const requested = new URLSearchParams(location.search).get('contributor');
  if (byLogin.has(requested)) {
    renderRecap(requested);
  } else {
    renderRecap(byLogin.has('eturino') ? 'eturino' : data.contributors[0].login, false, false);
  }
  return renderRecap;
}
