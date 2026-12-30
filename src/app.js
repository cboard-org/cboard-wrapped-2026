/**
 * Cboard Wrapped 2026 — Main Static Experience Entrypoint
 * Loads precomputed ./data/wrapped-2026.json (zero runtime GitHub API calls).
 */

import { initPersonalWrapped, renderContributorHeart } from './personal.js?v=55';

const credits = document.getElementById('credits');
document.addEventListener('focusin', event => {
  if (credits.hidePopover && !event.target.closest('.site-footer')) credits.hidePopover();
});

async function boot() {
  const main = document.getElementById('main-content');
  const statusEl = document.getElementById('app-status');

  try {
    renderContributorHeart();
    const res = await fetch('./data/wrapped-2026.json?v=49');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    // Everything below runs before the next paint, so the page appears already filled.
    delete main.dataset.state;

    const cutoff = new Date(data.meta.windowEndUtc).toLocaleDateString('en-US', { dateStyle: 'medium', timeZone: 'UTC' });
    document.getElementById('data-cutoff').textContent = cutoff;
    statusEl.textContent = '';
    renderContributorHeart(data.contributors);
    initPersonalWrapped(data);
  } catch (err) {
    console.error(err);
    main.dataset.state = 'error';
    statusEl.textContent = 'We couldn’t load the contributors. Check your connection and try again.';
    const retry = document.getElementById('retry');
    retry.hidden = false;
    retry.onclick = () => location.reload();
  }
}

boot();
