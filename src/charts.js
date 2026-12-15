/**
 * Accessible, zero-dependency data visualizations for Cboard Wrapped 2026:
 * - Interactive Monthly Pulse SVG Bar Chart + accessible data table
 * - Interactive 2026 Community Activity Heatmap (color + inner shape cues + keyboard inspector)
 */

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
  const H = 264;
  const padTop = 34;
  const padBottom = 46;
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
            y="${H - 22}"
            text-anchor="middle"
            font-family="var(--font-body)"
            font-size="12"
            font-weight="700"
            fill="var(--ink-secondary)"
          >${escapeHtml(m.label)}${m.isPartial ? '*' : ''}</text>
          ${
            hasRelease
              ? `<circle cx="${cx.toFixed(1)}" cy="${H - 8}" r="4" fill="var(--brand)" aria-hidden="true" />`
              : ''
          }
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
      <span class="release-dot">${m.releases.length ? '●' : ''}</span>
    </div>
  `).join('');

  containerEl.innerHTML = `
    <div class="monthly-rows" role="img" aria-label="${escapeHtml(cfg.label)}. Peak value: ${maxVal} ${cfg.unit}. Dots mark releases.">${rows}</div>
    <svg
      class="monthly-svg"
      viewBox="0 0 ${W} ${H}"
      role="img"
      aria-label="${escapeHtml(cfg.label)}. Peak value: ${maxVal} ${cfg.unit}. Dots below months mark GitHub releases."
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
          <th scope="col">Active People</th>
          <th scope="col">Commits</th>
          <th scope="col">PRs Opened</th>
          <th scope="col">PRs Merged</th>
          <th scope="col">Issues Opened</th>
          <th scope="col">Issues Resolved</th>
          <th scope="col">Reviews</th>
          <th scope="col">New Stars</th>
          <th scope="col">Releases</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

function heatmapLevel(total) {
  if (total === 0) return 0;
  if (total <= 3) return 1;
  if (total <= 10) return 2;
  if (total <= 25) return 3;
  return 4;
}

export function renderHeatmap(gridEl, inspectorEl, summaryTableEl, calendarDays) {
  if (!calendarDays.length) return;

  // Jan 1, 2026 is a Thursday (UTC day 4: Sun=0..Sat=6)
  const firstDow = new Date(calendarDays[0].date + 'T00:00:00Z').getUTCDay();
  const padded = [];
  for (let i = 0; i < firstDow; i++) padded.push(null);
  for (const d of calendarDays) padded.push(d);

  const numWeeks = Math.ceil(padded.length / 7);
  const monthLabels = new Array(numWeeks).fill('');
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  let lastMonth = -1;
  for (let w = 0; w < numWeeks; w++) {
    for (let dow = 0; dow < 7; dow++) {
      const cell = padded[w * 7 + dow];
      if (!cell) continue;
      const m = Number(cell.date.slice(5, 7)) - 1;
      if (m !== lastMonth) {
        monthLabels[w] = MONTHS[m];
        lastMonth = m;
        break;
      }
    }
  }

  const monthHeaderHtml = `
    <div class="heatmap-months-row" style="grid-template-columns: 36px repeat(${numWeeks}, var(--day-size));" aria-hidden="true">
      <span></span>
      ${monthLabels.map((lbl) => `<span>${lbl}</span>`).join('')}
    </div>
  `;

  const cellsHtml = padded
    .map((d) => {
      if (!d) return `<span class="hm-cell hm-cell--pad" aria-hidden="true"></span>`;
      const lvl = heatmapLevel(d.total);
      const label = `${d.date}: ${d.total} human ${d.total === 1 ? 'event' : 'events'} (${d.commits} commits, ${d.prs} PRs, ${d.issues} issues, ${d.reviews} reviews, ${d.comments} comments)`;
      return `<button
        type="button"
        class="hm-cell hm-l${lvl}"
        tabindex="-1"
        data-date="${d.date}"
        aria-label="${escapeHtml(label)}"
        title="${escapeHtml(label)}"
      ></button>`;
    })
    .join('');

  gridEl.innerHTML = `
    ${monthHeaderHtml}
    <div class="heatmap-body">
      <div class="heatmap-dow-labels" aria-hidden="true">
        <span></span><span>Mon</span><span></span><span>Wed</span><span></span><span>Fri</span><span></span>
      </div>
      <div class="heatmap-weeks">${cellsHtml}</div>
    </div>
  `;

  const byDate = new Map(calendarDays.map((d) => [d.date, d]));
  let selectedBtn = null;

  const inspectDay = (btn) => {
    const date = btn?.dataset?.date;
    if (!date || !byDate.has(date)) return;
    const d = byDate.get(date);
    if (selectedBtn) selectedBtn.classList.remove('is-selected');
    selectedBtn = btn;
    selectedBtn.classList.add('is-selected');

    const prettyDate = new Date(date + 'T00:00:00Z').toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      timeZone: 'UTC'
    });
    if (d.total === 0) {
      inspectorEl.textContent = `${prettyDate} (UTC) — Quiet day (0 recorded GitHub events).`;
    } else {
      inspectorEl.textContent = `${prettyDate} (UTC) — ${d.total} events: ${d.commits} commits · ${d.prs} PRs opened · ${d.issues} issues · ${d.reviews} reviews · ${d.comments} comments`;
    }
  };

  // Days run vertically within each week. Keep exactly one date in the Tab order.
  const days = Array.from(gridEl.querySelectorAll('button.hm-cell'));
  let current = days[0];
  current.tabIndex = 0;
  const activate = (btn) => {
    current.tabIndex = -1;
    current = btn;
    current.tabIndex = 0;
    inspectDay(btn);
  };
  gridEl.addEventListener('keydown', (event) => {
    if (event.altKey || event.metaKey || event.ctrlKey) return;
    const step = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 }[event.key];
    if (!step) return;
    event.preventDefault();
    const index = days.indexOf(current) + step;
    if (index >= 0 && index < days.length) days[index].focus();
  });

  gridEl.addEventListener('mouseover', (e) => {
    const btn = e.target.closest('button.hm-cell');
    if (btn) inspectDay(btn);
  });
  gridEl.addEventListener('focusin', (e) => {
    const btn = e.target.closest('button.hm-cell');
    if (btn) activate(btn);
  });
  gridEl.addEventListener('click', (e) => {
    const btn = e.target.closest('button.hm-cell');
    if (btn) activate(btn);
  });

  // Top 8 active days accessible summary table
  const topDays = [...calendarDays].sort((a, b) => b.total - a.total).slice(0, 8);
  summaryTableEl.innerHTML = `
    <table class="data-table">
      <thead>
        <tr>
          <th scope="col">Date (UTC)</th>
          <th scope="col">Total Events</th>
          <th scope="col">Commits</th>
          <th scope="col">PRs Opened</th>
          <th scope="col">Issues Opened</th>
          <th scope="col">Reviews</th>
          <th scope="col">Comments</th>
        </tr>
      </thead>
      <tbody>
        ${topDays
          .map(
            (d) => `
          <tr>
            <th scope="row">${d.date}</th>
            <td>${d.total}</td>
            <td>${d.commits}</td>
            <td>${d.prs}</td>
            <td>${d.issues}</td>
            <td>${d.reviews}</td>
            <td>${d.comments}</td>
          </tr>`
          )
          .join('')}
      </tbody>
    </table>
  `;
}
