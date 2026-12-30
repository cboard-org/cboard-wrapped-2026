/**
 * Cboard Wrapped 2026 — Main Static Experience Entrypoint
 * Loads precomputed ./data/wrapped-2026.json (zero runtime GitHub API calls).
 */

import { initPersonalWrapped, renderContributorHeart } from './personal.js?v=54.1';

async function boot() {
  const main = document.getElementById('main-content');
  const statusEl = document.getElementById('app-status');

  try {
    const res = await fetch('./data/wrapped-2026.json?v=49');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    // Everything below runs before the next paint, so the page appears already filled.
    delete main.dataset.state;

    const cutoff = new Date(data.meta.windowEndUtc).toLocaleDateString('en-US', { dateStyle: 'medium', timeZone: 'UTC' });
    document.getElementById('data-cutoff').textContent = 'Data through ' + cutoff;
    renderContributorHeart(data.contributors);
    initPersonalWrapped(data);

    statusEl.textContent = '';
    statusEl.classList.add('is-hidden');
  } catch (err) {
    main.dataset.state = 'error';
    main.prepend(statusEl);
    statusEl.classList.add('is-error');
    statusEl.textContent = `Could not load data/wrapped-2026.json (${err.message}). Please serve this directory via a static HTTP server (e.g. "npm run dev").`;
  }
}

boot();
