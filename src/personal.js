/**
 * Community Recognition, Contributor Wall, and Personal Contributor Wrapped.
 * Inclusive of both heavy code maintainers and single-comment translators / issue reporters.
 */

import { escapeHtml } from './charts.js?v=10';
import { downloadCanvasPng, loadContributorAvatar, personalStats, renderPersonalShareCard } from './share-card.js?v=10';

export function recapLink(login, className = '') {
  const name = escapeHtml(login);
  return `<a${className ? ` class="${className}"` : ''} href="?contributor=${encodeURIComponent(login)}#personal" data-pick-contributor="${name}">@${name}</a>`;
}

/** Escape text and turn each @name in it into a link to that person's recap. */
export function linkMentions(text) {
  return escapeHtml(text).replace(/@([a-z\d-]+)/gi, (_, login) => recapLink(login));
}

export function longDate(date, dateStyle = 'long') {
  return new Date(date).toLocaleDateString('en-US', { dateStyle, timeZone: 'UTC' });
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
  if (c.recap?.highlight.summary) return c.recap.highlight.summary;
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

function renderContributorHeart(contributors) {
  const heart = document.querySelector('.anniversary-heart');
  const rows = [6, 10, 12, 13, 13, 11, 9, 7, 5, 3, 1];
  const fits = contributors.length === rows.reduce((n, count) => n + count, 0);
  const faces = contributors.map(({login, avatarUrl}) =>
    `<img src="${escapeHtml(avatarUrl)}" width="36" height="36" loading="lazy" decoding="async" aria-hidden="true" alt="" data-fallback-login="${escapeHtml(login)}">`
  );
  heart.setAttribute('aria-label', `${fits ? 'A heart made from the' : 'The'} GitHub avatars of all ${faces.length} Cboard contributors in 2026.`);
  // If the roster changes, show everyone in a grid until the shape is rebalanced.
  heart.innerHTML = fits
    ? rows.map(n => `<div>${faces.splice(0, n).join('')}</div>`).join('')
    : `<div>${faces.join('')}</div>`;
  attachAvatarFallbacks(heart);
}

export function renderRecognitionAndWall(data, onSelectContributor) {
  renderContributorHeart(data.contributors);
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
            <p class="core-line">${escapeHtml(c.recap.focus || c.recap.role.line)}</p>
          </div>
        </article>`
      )
      .join('');
    attachAvatarFallbacks(coreGrid);
  }

  // First-time PR contributors
  const firsts = data.recognition.firstEverMergedPrClass;
  document.getElementById('first-pr-count').textContent = firsts.length;

  const mosaic = document.getElementById('newcomer-mosaic');
  mosaic.innerHTML = firsts.map(({ login, avatarUrl }) => `
    <a href="?contributor=${encodeURIComponent(login)}#personal" data-pick-contributor="${escapeHtml(login)}" title="@${escapeHtml(login)}">
      <img src="${escapeHtml(avatarUrl)}" alt="View @${escapeHtml(login)}’s recap" class="avatar" width="56" height="56" loading="lazy" data-fallback-login="${escapeHtml(login)}" />
    </a>`).join('');
  attachAvatarFallbacks(mosaic);

  const firstPrGrid = document.getElementById('first-pr-grid');
  firstPrGrid.innerHTML = firsts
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
    translations: (c) => c.recap?.role.name === 'Translator' || c.issue89Comments > 0 || c.topAreas.includes('Internationalization & Languages'),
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
  const stats = personalStats(c);

  if (c.recap) {
    return { role: c.recap.role, stats, highlight: c.recap.highlight };
  }

  const featured = featuredNumbers(data);
  const ranked = c.highlights
    .map((h) => ({ h, at: featured.indexOf(h.number) }))
    .filter((x) => x.at >= 0)
    .sort((a, b) => a.at - b.at);
  const highlight = ranked.length ? ranked[0].h : c.highlights[0] || null;

  return { role: pickRole(c), stats, highlight };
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
    url.searchParams.delete('story');
    url.hash = 'personal';
    return url.href;
  };

  // ----- Combobox -----
  const GOOD_FIRST_ISSUES =
    'https://github.com/cboard-org/cboard/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22';
  // Show several ways to take part, including proofreading and testing.
  const suggestions = ['eturino', 'mrCabez', 'rafinskipg', 'hectoritr', 'Yosr-Bejaoui', 'devbasilmartin']
    .map((login) => byLogin.get(login))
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
      // Offer a few paths into the community when the search box is empty.
      matches = suggestions;
      openList(
        `<li class="combo-heading" role="presentation">Meet a contributor</li>${matches.map(optionHtml).join('')}`,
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
          <a href="${GOOD_FIRST_ISSUES}" target="_blank" rel="noopener noreferrer">Browse good first issues ↗</a></li>`,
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

  const renderEmpty = (missingLogin = null) => {
    hostEl.innerHTML = missingLogin
      ? `<p class="personal-empty-notice">There’s no 2026 recap for @${escapeHtml(missingLogin)}.</p>`
      : '';
  };

  document.getElementById('meet-contributor').addEventListener('click', () => {
    const others = data.contributors.filter(c => c.login !== currentLogin);
    if (!others.length) return;
    renderRecap(others[Math.floor(Math.random() * others.length)].login);
  });

  // ----- Recap card -----
  function renderRecap(login, scrollIntoView = false, updateUrl = true) {
    const c = byLogin.get(login);
    if (!c) return;
    closeList();
    currentLogin = c.login;
    inputEl.value = c.login;
    statusEl.textContent = `Showing @${c.login}’s recap.`;
    const directLink = recapUrl(c.login);
    if (updateUrl && directLink !== location.href) {
      if (scrollIntoView) history.pushState(null, '', directLink);
      else history.replaceState(null, '', directLink);
    }

    const insights = contributorInsights(c, data);
    const { stats, highlight } = insights;
    const kindLabel = {
      pr_merged: 'Merged PR',
      pr_open: 'Open PR',
      pr_closed: 'Proposal',
      issue: 'Issue',
      comment: 'Comment on',
      discussion: 'Discussion',
      translation: 'Translation on'
    };
    const highlightLabel = highlight && `${kindLabel[highlight.kind] || 'Contribution'} #${highlight.number}`;
    const highlightTitle = highlight && `${highlightLabel} — ${highlight.summary || highlight.title}`;
    const availability = highlight?.availability?.replace(/^Merged, coming/, 'Coming');

    hostEl.innerHTML = `
      <article class="personal-card">
        <div class="personal-profile">
          <img src="${escapeHtml(c.avatarUrl)}" alt="" class="avatar"
            width="150" height="150" data-fallback-login="${escapeHtml(c.login)}" />
          <div class="personal-identity">
            <h3 class="${c.login.length > 15 ? 'long-handle' : ''}"><a href="${escapeHtml(c.url)}" target="_blank" rel="noopener noreferrer">@${escapeHtml(c.login)}</a></h3>
            <p class="personal-byline">
              <span>${escapeHtml(insights.role.name)}</span>
              ${stats.map(({ num, label }) => `
                <span>${Number(num).toLocaleString('en-US')} ${escapeHtml(label.toLowerCase().replace(/\bpr(s?)\b/g, 'PR$1'))}</span>`).join('')}
            </p>
          </div>
          <p class="personal-role">${linkMentions(insights.role.line)}</p>
          <div class="personal-highlight">
            ${highlight
              ? `<a href="${escapeHtml(highlight.url)}" aria-label="${escapeHtml(highlightTitle)}" target="_blank" rel="noopener noreferrer">
                   ${escapeHtml(c.recap ? highlightLabel : highlightTitle)}&nbsp;↗
                 </a>
                 <time datetime="${escapeHtml(highlight.date)}">${longDate(highlight.date, 'medium')}</time>
                 ${availability ? `<span>${escapeHtml(availability)}</span>` : ''}`
              : escapeHtml(c.firstEventDesc || 'Participated in cboard-org/cboard discussions in 2026.')}
          </div>
        </div>
        <div class="personal-actions">
          ${onPlayStory ? '<button type="button" class="btn btn--primary btn-play" id="play-personal-story">Play story</button>' : ''}
          <button type="button" class="personal-tool" id="download-personal-png">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></svg>
            Download card
          </button>
          <button type="button" class="personal-tool" id="copy-personal-link">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 15 6-6m-5-2 2.5-2.5a5 5 0 1 1 7 7L17 14m-3 3-2.5 2.5a5 5 0 1 1-7-7L7 10"/></svg>
            Copy link
          </button>
        </div>
        <p class="sr-only" id="personal-feedback" aria-live="polite"></p>
      </article>
    `;

    attachAvatarFallbacks(hostEl);

    const feedbackEl = document.getElementById('personal-feedback');
    const confirmAction = (button, message) => {
      feedbackEl.className = 'sr-only';
      feedbackEl.textContent = message;
      button.classList.add('is-confirmed');
      setTimeout(() => button.classList.remove('is-confirmed'), 2000);
    };
    const download = document.getElementById('download-personal-png');
    download.addEventListener('click', async () => {
      await loadContributorAvatar(c);
      const offscreen = document.createElement('canvas');
      renderPersonalShareCard(offscreen, c, data.meta, insights);
      downloadCanvasPng(offscreen, `cboard-wrapped-2026-${c.login}.png`);
      confirmAction(download, `Downloaded personal card for @${c.login} (1200×630 PNG).`);
    });

    document.getElementById('play-personal-story')?.addEventListener('click', () => onPlayStory(c));

    const copy = document.getElementById('copy-personal-link');
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(directLink);
        confirmAction(copy, `Copied direct link to @${c.login}’s 2026 Wrapped.`);
      } catch {
        feedbackEl.className = 'share-feedback';
        feedbackEl.textContent = directLink;
      }
    });

    if (scrollIntoView) {
      const section = document.getElementById('personal');
      section?.scrollIntoView({ behavior: 'instant' });
      hostEl.querySelector('h3 a')?.focus({ preventScroll: true });
    }
  }

  // Let the browser restore the scroll position on Back and Forward.
  window.addEventListener('popstate', () => {
    const login = new URLSearchParams(location.search).get('contributor');
    if (login === currentLogin) return;
    const person = login && byLower.get(normalize(login));
    if (person) {
      renderRecap(person.login, false, false);
      if (location.hash === '#personal') hostEl.querySelector('h3 a')?.focus({ preventScroll: true });
    } else {
      currentLogin = null;
      closeList();
      inputEl.value = '';
      statusEl.textContent = '';
      renderEmpty();
    }
  });

  // Preserve old contributor-only links and normalize stale chapter fragments.
  const url = new URL(location.href);
  const requested = (url.searchParams.get('contributor') || '').trim().replace(/^@/, '');
  const found = requested ? byLower.get(requested.toLowerCase()) : null;
  if (found) {
    renderRecap(found.login);
    if (url.searchParams.get('story') === '1') onPlayStory?.(found);
  } else {
    // Old community story links now land on the page.
    if (url.searchParams.has('story')) {
      url.searchParams.delete('story');
      history.replaceState(null, '', url.href);
    }
    // Only echo values shaped like GitHub usernames.
    renderEmpty(/^[a-z\d](?:[a-z\d-]{0,38})$/i.test(requested) ? requested : null);
  }
  return renderRecap;
}
