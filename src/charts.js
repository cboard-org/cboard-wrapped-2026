/** Monthly contributor chart and accessible data table. */

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const METRIC_CONFIG = {
  prsMerged: {
    label: 'Merged PRs per month',
    unit: 'merged PRs',
    colorVar: '--brand'
  },
  activeHumans: {
    label: 'Unique active contributors per month',
    unit: 'active people',
    colorVar: '--sky-bar'
  },
  commits: {
    label: 'Commits on master per month',
    unit: 'commits',
    colorVar: '--lavender-bar'
  },
  stars: {
    label: 'New GitHub stars per month',
    unit: 'new stars',
    colorVar: '--yellow-bar'
  },
  reviews: {
    label: 'Pull request reviews per month',
    unit: 'reviews',
    colorVar: '--green-bar'
  }
};

export function renderMonthlyChart(containerEl, monthly, metricKey) {
  const cfg = METRIC_CONFIG[metricKey] || METRIC_CONFIG.prsMerged;
  const values = monthly.map((m) => m[metricKey] || 0);
  const maxVal = Math.max(1, ...values);

  const W = 760;
  const H = 198;
  const padTop = 34;
  const padBottom = 36;
  const padLeft = 18;
  const padRight = 18;
  const plotW = W - padLeft - padRight;
  const plotH = H - padTop - padBottom;
  const slotW = plotW / monthly.length;
  const barW = Math.min(42, slotW * 0.62);

  // Subtle horizontal guide lines
  const gridLines = [0, 0.5, 1]
    .map((ratio) => {
      const y = padTop + plotH * (1 - ratio);
      return `<line x1="${padLeft}" y1="${y.toFixed(1)}" x2="${W - padRight}" y2="${y.toFixed(1)}" stroke="var(--border)" stroke-dasharray="${ratio === 0 ? 'none' : '4 4'}" stroke-width="1" />`;
    })
    .join('');

  const bars = monthly
    .map((m, idx) => {
      const val = m[metricKey] || 0;
      const barH = Math.max(val > 0 ? 6 : 2, (val / maxVal) * plotH);
      const x = padLeft + idx * slotW + (slotW - barW) / 2;
      const y = padTop + plotH - barH;
      const cx = x + barW / 2;
      const hasRelease = m.releases && m.releases.length > 0;
      const fill = `var(${cfg.colorVar})`;

      return `
        <g>
          <title>${escapeHtml(m.label)} 2026${m.isPartial ? ' (partial month)' : ''}: ${val} ${cfg.unit}${hasRelease ? ` · Releases: ${m.releases.map((r) => r.tag).join(', ')}` : ''}</title>
          <rect
            x="${x.toFixed(1)}"
            y="${y.toFixed(1)}"
            width="${barW.toFixed(1)}"
            height="${barH.toFixed(1)}"
            rx="7"
            fill="${fill}"
            opacity="${val === 0 ? '0.22' : '0.94'}"
            stroke="${m.isPartial ? 'var(--ink)' : 'none'}"
            stroke-width="${m.isPartial ? '1.5' : '0'}"
            stroke-dasharray="${m.isPartial ? '4 2' : 'none'}"
          />
          <text
            x="${cx.toFixed(1)}"
            y="${(y - 8).toFixed(1)}"
            text-anchor="middle"
            font-family="var(--font-mono)"
            font-size="12"
            font-weight="700"
            fill="var(--ink)"
          >${val}</text>
          <text
            x="${cx.toFixed(1)}"
            y="${H - 12}"
            text-anchor="middle"
            font-family="var(--font-body)"
            font-size="12"
            font-weight="700"
            fill="var(--ink-secondary)"
          >${escapeHtml(m.label)}${m.isPartial ? '*' : ''}</text>
        </g>
      `;
    })
    .join('');

  // Use horizontal bars at narrow widths so all twelve labels remain legible.
  const rows = monthly.map((m, index) => `
    <div class="month-row">
      <span>${escapeHtml(m.label)}${m.isPartial ? '*' : ''}</span>
      <span class="month-track">
        <span style="width: ${100 * values[index] / maxVal}%; background: var(${cfg.colorVar})"></span>
      </span>
      <strong>${values[index]}</strong>
    </div>
  `).join('');

  containerEl.innerHTML = `
    <div class="monthly-rows" role="img" aria-label="${escapeHtml(cfg.label)}. Peak value: ${maxVal} ${cfg.unit}.">${rows}</div>
    <svg
      class="monthly-svg"
      viewBox="0 0 ${W} ${H}"
      role="img"
      aria-label="${escapeHtml(cfg.label)}. Peak value: ${maxVal} ${cfg.unit}."
    >
      ${gridLines}
      ${bars}
    </svg>
  `;
}

export function renderMonthlyTable(containerEl, monthly) {
  const rows = monthly
    .map(
      (m) => `
      <tr>
        <th scope="row">${escapeHtml(m.label)} 2026${m.isPartial ? ' (YTD)' : ''}</th>
        <td>${m.activeHumans}</td>
        <td>${m.commits}</td>
        <td>${m.prsOpened}</td>
        <td>${m.prsMerged}</td>
        <td>${m.issuesOpened}</td>
        <td>${m.issuesResolved}</td>
        <td>${m.reviews}</td>
        <td>${m.stars}</td>
        <td>${m.releases.length ? m.releases.map((r) => escapeHtml(r.tag)).join(', ') : '—'}</td>
      </tr>`
    )
    .join('');

  containerEl.innerHTML = `
    <table class="data-table">
      <thead>
        <tr>
          <th scope="col">Month</th>
          <th scope="col">Active people</th>
          <th scope="col">Commits</th>
          <th scope="col">PRs opened</th>
          <th scope="col">PRs merged</th>
          <th scope="col">Issues opened</th>
          <th scope="col">Issues resolved</th>
          <th scope="col">Reviews</th>
          <th scope="col">New stars</th>
          <th scope="col">Releases</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}
