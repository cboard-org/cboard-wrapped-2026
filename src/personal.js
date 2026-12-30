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

function avatarLink({ login, avatarUrl }, column) {
  const name = escapeHtml(login);
  return `<a ${recapAttributes(login)}
    style="grid-column:${column}" title="@${name}">
    <img src="${escapeHtml(avatarUrl)}" alt="View @${name}’s recap" class="avatar" width="56" height="56" loading="lazy" data-fallback-login="${name}">
  </a>`;
}

// The heart is a single Tab stop. The links still work with touch and screen readers.
function initAvatarGroup(group) {
  attachAvatarFallbacks(group);
  group.setAttribute('aria-describedby', 'avatar-help');
  const links = [...group.querySelectorAll('a')];
  links.forEach((link, i) => { link.tabIndex = i ? -1 : 0; });
  group.addEventListener('focusin', event => {
    links.forEach(link => { link.tabIndex = link === event.target ? 0 : -1; });
  });
  group.addEventListener('keydown', event => {
    if (event.altKey || event.metaKey || event.ctrlKey) return;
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

export function renderContributorHeart(contributors) {
  const heart = document.querySelector('.anniversary-heart');
  const total = contributors.length;
  document.getElementById('thanks-count').textContent = total;
  // Scale the 108-person pixel heart if the roster changes. Keep both lobes
  // symmetrical and reserve one square for the tip.
  const ends = [6, 18, 33, 48, 61, 72, 83, 92, 99, 104].map((end, i) => {
    const scaled = total * end / 108;
    return i < 2 ? 2 * Math.round(scaled / 2) : Math.round(scaled);
  });
  ends.push(total - 1, total);
  const rows = ends.map((end, i) => contributors.slice(ends[i - 1] || 0, end));
  const columns = Math.max(...rows.map(row => row.length));
  heart.style.setProperty('--columns', columns);
  heart.setAttribute('aria-label', `A heart made from the GitHub avatars of all ${total} Cboard contributors in 2026.`);
  heart.innerHTML = rows.map((row, i) => {
    const gap = i === 0 ? 5 : i === 1 ? 1 : 0;
    const start = 1 + Math.floor((columns - row.length - gap) / 2);
    const faces = row.map((person, j) =>
      avatarLink(person, start + j + (j >= row.length / 2 ? gap : 0))
    );
    return `<div>${faces.join('')}</div>`;
  }).join('');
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
  const heart = document.querySelector('.anniversary-heart');
  const group = [...heart.querySelectorAll('a[data-pick-contributor]')];
  let index;
  let returnY;

  function openPreview(login, trigger) {
    const person = byLower.get(normalize(login));
    if (!person) return;
    if (trigger) history.pushState({ preview: true }, '', recapUrl(login));
    index = data.contributors.indexOf(person);
    returnY = window.scrollY;
    updatePreview();
    preview.showModal();
  }

  function updatePreview() {
    const c = data.contributors[index];
    position.textContent = `${index + 1} of ${group.length}`;
    content.innerHTML = `
      <article class="personal-card">
        <img class="avatar" width="128" height="128" src="${escapeHtml(c.avatarUrl)}" alt="" data-fallback-login="${escapeHtml(c.login)}">
        <h2 id="preview-name">@${escapeHtml(c.login)}</h2>
        <p id="preview-line">${escapeHtml(c.recap.role.line)}</p>
      </article>`;
    attachAvatarFallbacks(content);
    preview.scrollTop = 0;
  }

  function stepBy(delta) {
    index = (index + delta + group.length) % group.length;
    history.replaceState(history.state, '', recapUrl(data.contributors[index].login));
    updatePreview();
  }

  function dismissPreview() {
    preview.close();
    window.scrollTo(0, returnY);
    group[index].focus({ preventScroll: true });
    group[index].scrollIntoView({ block: 'nearest' });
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
