export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function recapAttributes(login) {
  return `href="?contributor=${encodeURIComponent(login)}" data-pick-contributor="${escapeHtml(login)}" aria-haspopup="dialog"`;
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
    }, { once: true });
  });
}

function avatarTile(person, placement) {
  if (!person) return `<span style="${placement}"></span>`;
  const { login, avatarUrl } = person;
  const name = escapeHtml(login);
  const thumbnail = new URL(avatarUrl);
  thumbnail.searchParams.set('s', '112');
  return `<a ${recapAttributes(login)} style="${placement}">
    <img src="${escapeHtml(thumbnail.href)}" alt="View @${name}’s recap" class="avatar" width="56" height="56" loading="lazy" data-fallback-login="${name}">
  </a>`;
}

// The heart is a single Tab stop. The links still work with touch and screen readers.
function initAvatarGroup(group) {
  group.addEventListener('load', ({ target }) => target.classList.add('is-loaded'), true);
  attachAvatarFallbacks(group);
  group.setAttribute('aria-describedby', 'avatar-help');
  const links = [...group.querySelectorAll('a')];
  const name = document.getElementById('portrait-name');
  let clearNameTimer;
  function showName(event) {
    clearTimeout(clearNameTimer);
    const link = group.querySelector('a:focus-visible') || group.querySelector('a:hover');
    // Keep the last name while the pointer crosses a gap between portraits.
    if (!link && event?.type === 'pointerover') {
      clearNameTimer = setTimeout(() => { name.textContent = ''; }, 100);
      return;
    }
    name.textContent = link ? '@' + link.dataset.pickContributor : '';
  }
  group.addEventListener('pointerover', showName);
  group.addEventListener('pointerleave', showName);
  group.addEventListener('focusout', showName);
  links.forEach((link, i) => { link.tabIndex = i ? -1 : 0; });
  group.addEventListener('focusin', event => {
    showName();
    links.forEach(link => { link.tabIndex = link === event.target ? 0 : -1; });
  });
  let prefix = '';
  let lastTyped = 0;
  group.addEventListener('keydown', event => {
    if (event.altKey || event.metaKey || event.ctrlKey) return;
    if (/^[a-z0-9-]$/i.test(event.key)) {
      if (event.timeStamp - lastTyped > 1000) prefix = '';
      lastTyped = event.timeStamp;
      prefix += event.key.toLowerCase();
      links.find(link => link.dataset.pickContributor.toLowerCase().startsWith(prefix))?.focus();
      return;
    }
    prefix = '';
    const i = links.indexOf(event.target);
    const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: links.length - 1 };
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      const down = event.key === 'ArrowDown';
      const row = links.filter(link => down ? link.offsetTop > event.target.offsetTop : link.offsetTop < event.target.offsetTop);
      const y = (down ? row[0] : row[row.length - 1])?.offsetTop;
      const distance = link => Math.abs(link.offsetLeft - event.target.offsetLeft);
      const nearest = row.filter(link => link.offsetTop === y).sort((a, b) => distance(a) - distance(b))[0];
      next[event.key] = links.indexOf(nearest);
    }
    if (!Object.hasOwn(next, event.key)) return;
    event.preventDefault();
    links[next[event.key]]?.focus();
  });
}

function heartLayout(total, rowEnds) {
  // Scale the 108-person pixel heart if the roster changes. Keep both lobes
  // symmetrical and reserve one square for the tip.
  const ends = rowEnds.map((end, i) => {
    const scaled = total * end / 108;
    return i < 2 ? 2 * Math.round(scaled / 2) : Math.round(scaled);
  });
  ends.push(total - 1, total);
  const rows = ends.map((end, i) => end - (ends[i - 1] || 0));
  const columns = Math.max(...rows);
  const cells = rows.flatMap((length, i) => {
    const gap = i === 0 ? 5 : i === 1 ? 1 : 0;
    const start = 1 + Math.floor((columns - length - gap) / 2);
    return Array.from({ length }, (_, j) => `${i + 1} / ${start + j + (j >= length / 2 ? gap : 0)}`);
  });
  return { columns, cells };
}

export function renderContributorHeart(contributors) {
  const heart = document.querySelector('.anniversary-heart');
  const count = document.getElementById('thanks-count');
  const people = contributors ?? Array.from({ length: Number(count.textContent) });
  const total = people.length;
  // Fewer columns keep targets spaced on small phones without replacing focused links on resize.
  const regular = heartLayout(total, [6, 18, 33, 48, 61, 72, 83, 92, 99, 104]);
  const narrow = heartLayout(total, [6, 16, 29, 42, 55, 68, 79, 90, 99, 104]);
  heart.style.setProperty('--columns', regular.columns);
  heart.style.setProperty('--narrow-columns', narrow.columns);
  heart.innerHTML = people.map((person, i) =>
    avatarTile(person, `--cell:${regular.cells[i]};--narrow-cell:${narrow.cells[i]}`)
  ).join('');
  if (!contributors) return;
  count.textContent = total;
  heart.setAttribute('aria-label', `A heart made from the GitHub avatars of all ${total} Cboard contributors in 2026.`);
  initAvatarGroup(heart);
}

export function initPersonalWrapped(data) {
  const byLower = new Map(data.contributors.map((c) => [c.login.toLowerCase(), c]));

  const recapUrl = (login) => {
    const url = new URL(window.location.href);
    if (login) url.searchParams.set('contributor', login);
    else url.searchParams.delete('contributor');
    url.searchParams.delete('story');
    url.hash = '';
    return url.href;
  };

  const normalize = (v) => v.trim().replace(/^@/, '').toLowerCase();
  const preview = document.getElementById('recap-preview');
  const position = document.getElementById('preview-position');
  const content = document.getElementById('preview-content');
  const announcement = document.getElementById('preview-announcement');
  const heart = document.querySelector('.anniversary-heart');
  const group = [...heart.querySelectorAll('a[data-pick-contributor]')];
  const status = document.getElementById('app-status');
  let index;

  // WebKit needs a keyboard stop for a scrollable region.
  function syncScrollFocus() {
    content.tabIndex = content.scrollHeight > content.clientHeight ? 0 : -1;
  }
  new ResizeObserver(syncScrollFocus).observe(content);

  function openPreview(login, trigger) {
    const person = byLower.get(normalize(login));
    if (!person) {
      status.textContent = 'We couldn’t find that contributor. Try another portrait.';
      history.replaceState(null, '', recapUrl(null));
      return;
    }
    status.textContent = '';
    if (trigger) history.pushState({ preview: true }, '', recapUrl(person.login));
    index = data.contributors.indexOf(person);
    updatePreview();
    announcement.textContent = '';
    preview.showModal();
  }

  function updatePreview() {
    const c = data.contributors[index];
    const line = escapeHtml(c.recap.role.line).replace(/\b(?:Ctrl\+Y|Enter|Escape|Tab|arrow keys)\b/g, '<kbd>$&</kbd>');
    position.textContent = `${index + 1} of ${group.length}`;
    content.innerHTML = `
      <article class="personal-card">
        <img class="avatar" width="128" height="128" src="${escapeHtml(c.avatarUrl)}" alt="" data-fallback-login="${escapeHtml(c.login)}">
        <h2 id="preview-name">@${escapeHtml(c.login)}</h2>
        <p id="preview-line">${line}</p>
      </article>`;
    attachAvatarFallbacks(content);
    content.scrollTop = 0;
    if (preview.open) syncScrollFocus();
  }

  function stepBy(delta) {
    index = (index + delta + group.length) % group.length;
    history.replaceState(history.state, '', recapUrl(data.contributors[index].login));
    updatePreview();
    // Keep the live region mounted while the visible card is replaced.
    const person = data.contributors[index];
    announcement.textContent = `@${person.login}, ${position.textContent}. ${person.recap.role.line}`;
  }

  function dismissPreview() {
    preview.close();
    // Let Back finish restoring the scroll position first.
    requestAnimationFrame(() => {
      if (preview.open) return;
      group[index].focus({ preventScroll: true });
      group[index].scrollIntoView({ block: 'nearest' });
    });
  }

  function requestClose() {
    // Direct links have no underlying visit to return to.
    if (history.state?.preview) history.back();
    else {
      history.replaceState(null, '', recapUrl(null));
      dismissPreview();
    }
  }

  heart.addEventListener('click', event => {
    const link = event.target.closest('a[data-pick-contributor]');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openPreview(link.dataset.pickContributor, link);
  });

  preview.addEventListener('keydown', event => {
    if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      stepBy(event.key === 'ArrowRight' ? 1 : -1);
    }
  });
  preview.addEventListener('click', event => {
    if (event.target.dataset.step) stepBy(Number(event.target.dataset.step));
    else if (event.target === preview || event.target.matches('.close-preview')) requestClose();
  });
  preview.addEventListener('cancel', event => {
    event.preventDefault();
    requestClose();
  });

  function restorePreview() {
    const login = new URL(location.href).searchParams.get('contributor');
    if (login) openPreview(login);
    else if (preview.open) dismissPreview();
  }

  window.addEventListener('popstate', restorePreview);
  restorePreview();
}
