/**
 * Community Recognition, 71-Contributor Wall, and Personal Contributor Wrapped.
 * Inclusive of both heavy code maintainers and single-comment translators / issue reporters.
 */

import { escapeHtml } from './charts.js';
import { downloadCanvasPng, renderPersonalShareCard } from './share-card.js';

const MONTH_NAMES = {
  '2026-01': 'January 2026',
  '2026-02': 'February 2026',
  '2026-03': 'March 2026',
  '2026-04': 'April 2026',
  '2026-05': 'May 2026',
  '2026-06': 'June 2026',
  '2026-07': 'July 2026',
  '2026-08': 'August 2026',
  '2026-09': 'September 2026',
  '2026-10': 'October 2026',
  '2026-11': 'November 2026',
  '2026-12': 'December 2026'
};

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
  const byLogin = new Map(data.contributors.map((c) => [c.login, c]));

  // 1. First-Ever Merged PR Showcase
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
                ? `<p class="first-pr-title">${escapeHtml(pr.title)}</p>
                   <div class="artifact-links">
                     <a class="artifact-link" href="${escapeHtml(pr.url)}" target="_blank" rel="noopener noreferrer">
                       PR #${pr.number} ↗
                     </a>
                     ${
                       item.prsMergedCount > 1
                         ? `<span class="meta-tag">${item.prsMergedCount} PRs merged</span>`
                         : ''
                     }
                   </div>`
                : ''
            }
          </div>
        </article>
      `;
    })
    .join('');

  // 2. Non-exclusive Recognition Categories
  const recGrid = document.getElementById('recognition-grid');
  recGrid.innerHTML = data.recognition.categories
    .map((cat) => {
      const chips = cat.members
        .map((login) => {
          const c = byLogin.get(login);
          if (!c) return '';
          return `
            <button type="button" class="member-chip-btn" data-pick-contributor="${escapeHtml(login)}">
              <img
                src="${escapeHtml(c.avatarUrl)}"
                alt=""
                width="24"
                height="24"
                loading="lazy"
                data-fallback-login="${escapeHtml(login)}"
              />
              <span>@${escapeHtml(login)}</span>
            </button>
          `;
        })
        .join('');

      return `
        <article class="aac-folder-card recognition-card accent-${escapeHtml(cat.accent)}">
          <span class="folder-kicker">${cat.members.length} contributors</span>
          <h3>${escapeHtml(cat.title)}</h3>
          <p>${escapeHtml(cat.description)}</p>
          <div class="member-chip-list">${chips}</div>
        </article>
      `;
    })
    .join('');

  recGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-pick-contributor]');
    if (btn) onSelectContributor(btn.dataset.pickContributor, true);
  });

  // 3. Contributor Wall (all 71 humans, alphabetical)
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
    const q = currentQuery.trim().toLowerCase();
    const list = data.contributors.filter(
      (c) => matchesFilter(c) && (!q || c.login.toLowerCase().includes(q) || c.theme.toLowerCase().includes(q))
    );

    wallStatus.textContent = `Showing ${list.length} of ${data.contributors.length} human contributors.`;

    if (list.length === 0) {
      wallGrid.innerHTML = `
        <div class="card-caption" style="grid-column: 1 / -1;">
          No contributors match this combination of search and filter.
          <button type="button" class="quick-pick-btn" id="reset-wall-filters" style="margin-left:8px;">Show all ${data.contributors.length} contributors</button>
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
  attachAvatarFallbacks(recGrid);
}

export function initPersonalWrapped(data) {
  const selectEl = document.getElementById('contributor-select');
  const hostEl = document.getElementById('personal-recap-card');
  const byLogin = new Map(data.contributors.map((c) => [c.login, c]));

  selectEl.innerHTML = data.contributors
    .map((c) => `<option value="${escapeHtml(c.login)}">@${escapeHtml(c.login)} — ${escapeHtml(c.theme)}</option>`)
    .join('');

  const plural = (n, singular, pluralWord) => (n === 1 ? singular : pluralWord);

  const renderRecap = (login, scrollIntoView = false, updateUrl = true) => {
    const c = byLogin.get(login) || data.contributors[0];
    if (!c) return;
    selectEl.value = c.login;

    if (updateUrl) {
      try {
        const u = new URL(window.location.href);
        u.searchParams.set('contributor', c.login);
        window.history.replaceState(null, '', u.toString());
      } catch {
        // Ignore in restricted contexts
      }
    }

    const stats = [];
    if (c.prsMergedCount > 0) stats.push({ num: c.prsMergedCount, label: plural(c.prsMergedCount, 'PR Merged', 'PRs Merged') });
    if (c.prsOpenedCount > 0) stats.push({ num: c.prsOpenedCount, label: plural(c.prsOpenedCount, 'PR Opened', 'PRs Opened') });
    if (c.commits > 0) stats.push({ num: c.commits, label: plural(c.commits, 'Commit on master', 'Commits on master') });
    if (c.reviewsSubmitted > 0) stats.push({ num: c.reviewsSubmitted, label: plural(c.reviewsSubmitted, 'Code Review', 'Code Reviews') });
    if (c.distinctPrsReviewed > 0) stats.push({ num: c.distinctPrsReviewed, label: plural(c.distinctPrsReviewed, 'Peer’s PR Reviewed', 'Peers’ PRs Reviewed') });
    if (c.issuesOpenedCount > 0) stats.push({ num: c.issuesOpenedCount, label: plural(c.issuesOpenedCount, 'Issue Opened', 'Issues Opened') });
    if (c.issue89Comments > 0) stats.push({ num: c.issue89Comments, label: plural(c.issue89Comments, 'Translation Post (#89)', 'Translation Posts (#89)') });
    const commentsTotal = c.issueComments + c.prComments + c.reviewComments;
    if (commentsTotal > 0) stats.push({ num: commentsTotal, label: plural(commentsTotal, 'Comment', 'Comments') });
    if (c.releasesPublished > 0) stats.push({ num: c.releasesPublished, label: plural(c.releasesPublished, 'Release Published', 'Releases Published') });
    stats.push({ num: c.activeDaysCount, label: plural(c.activeDaysCount, 'Active Day in 2026', 'Active Days in 2026') });

    const milestoneBadges = [];
    if (c.isFirstEverMergedPr) milestoneBadges.push('First-ever merged Cboard PR in 2026');
    if (c.isFirstTime) milestoneBadges.push('First-time Cboard GitHub contributor in 2026');
    else if (c.returningAbsenceDays && c.returningAbsenceDays >= 180) {
      milestoneBadges.push(`Returned after ${c.returningAbsenceDays.toLocaleString('en-US')} days away`);
    } else {
      milestoneBadges.push('Returning contributor');
    }
    if (c.mostActiveMonth && MONTH_NAMES[c.mostActiveMonth]) {
      milestoneBadges.push(`Most active month: ${MONTH_NAMES[c.mostActiveMonth]}`);
    }
    if (c.firstEventDate) {
      milestoneBadges.push(`First 2026 activity: ${c.firstEventDate}`);
    }

    const collabLines = [];
    if (c.collaborators.reviewed.length > 0) {
      collabLines.push(
        `Reviewed PRs by ${c.collaborators.reviewed.map((x) => `@${x.login} (${x.count})`).join(', ')}`
      );
    }
    if (c.collaborators.reviewedBy.length > 0) {
      collabLines.push(
        `Received code reviews from ${c.collaborators.reviewedBy.map((x) => `@${x.login} (${x.count})`).join(', ')}`
      );
    }
    if (c.collaborators.mergedBy.length > 0) {
      collabLines.push(
        `PRs merged by ${c.collaborators.mergedBy.map((x) => `@${x.login} (${x.count})`).join(', ')}`
      );
    }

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
        <div class="personal-head">
          <div class="personal-identity">
            <img
              src="${escapeHtml(c.avatarUrl)}"
              alt=""
              class="avatar avatar--lg"
              width="68"
              height="68"
              data-fallback-login="${escapeHtml(c.login)}"
            />
            <div>
              <h3>
                <a href="${escapeHtml(c.url)}" target="_blank" rel="noopener noreferrer">@${escapeHtml(c.login)}</a>
              </h3>
              <span class="personal-theme-pill">${escapeHtml(c.theme)}</span>
            </div>
          </div>
          <div class="personal-actions">
            <button type="button" class="btn btn--primary" id="download-personal-png">Download Personal PNG</button>
            <button type="button" class="btn btn--secondary" id="copy-personal-link">Copy Direct Link</button>
          </div>
        </div>

        <div class="personal-meta-tags">
          ${milestoneBadges.map((b) => `<span class="meta-tag">${escapeHtml(b)}</span>`).join('')}
        </div>

        <div class="personal-stats-grid">
          ${stats
            .slice(0, 6)
            .map(
              (s) => `
            <div class="personal-stat-box">
              <div class="personal-stat-num">${Number(s.num).toLocaleString('en-US')}</div>
              <div class="personal-stat-label">${escapeHtml(s.label)}</div>
            </div>
          `
            )
            .join('')}
        </div>

        <div class="personal-details-grid">
          <div>
            <h4>Selected 2026 Highlights</h4>
            ${
              c.highlights.length > 0
                ? `<ul class="personal-list">
                    ${c.highlights
                      .map(
                        (hl) => `
                      <li>
                        <strong>${escapeHtml(kindLabel[hl.kind] || 'Artifact')}:</strong>
                        <a href="${escapeHtml(hl.url)}" target="_blank" rel="noopener noreferrer">
                          #${hl.number} — ${escapeHtml(hl.title)} ↗
                        </a>
                        <span class="bar-count">(${escapeHtml(hl.date)})</span>
                      </li>
                    `
                      )
                      .join('')}
                  </ul>`
                : `<p class="card-caption">${escapeHtml(c.firstEventDesc || 'Participated in cboard-org/cboard discussions in 2026.')}</p>`
            }
          </div>

          <div>
            <h4>Areas &amp; Collaboration</h4>
            ${
              c.topAreas.length > 0
                ? `<div class="personal-meta-tags" style="margin-bottom:12px;">
                    ${c.topAreas.map((a) => `<span class="folder-kicker" style="margin:0;">${escapeHtml(a)}</span>`).join('')}
                  </div>`
                : ''
            }
            ${
              collabLines.length > 0
                ? `<ul class="personal-list">${collabLines.map((ln) => `<li>${escapeHtml(ln)}</li>`).join('')}</ul>`
                : `<p class="card-caption">Every issue report, translation offer, and comment strengthens Cboard’s community knowledge base.</p>`
            }
          </div>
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
        await navigator.clipboard.writeText(window.location.href);
        feedbackEl.textContent = `Copied direct link to @${c.login}’s 2026 Wrapped.`;
      } catch {
        feedbackEl.textContent = `Link ready in your address bar: ?contributor=${c.login}`;
      }
    });

    if (scrollIntoView) {
      const section = document.getElementById('personal');
      section?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      selectEl.focus({ preventScroll: true });
    }
  };

  selectEl.addEventListener('change', () => renderRecap(selectEl.value, false));

  document.querySelectorAll('.quick-pick-btn').forEach((btn) => {
    btn.addEventListener('click', () => renderRecap(btn.dataset.login, false));
  });

  // Initial selection from URL ?contributor=<login> or featured external contributor @eturino
  const params = new URLSearchParams(window.location.search);
  const requested = params.get('contributor');
  const initialLogin = requested && byLogin.has(requested) ? requested : byLogin.has('eturino') ? 'eturino' : data.contributors[0]?.login;
  renderRecap(initialLogin, false, Boolean(requested && byLogin.has(requested)));

  return renderRecap;
}
