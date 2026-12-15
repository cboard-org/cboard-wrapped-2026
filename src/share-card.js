/**
 * Pure client-side HTML5 Canvas card generator & Markdown summary exporter.
 * Zero external services, zero tainted-canvas CORS issues, crisp 2x export.
 */

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawFolderTile(ctx, x, y, w, h, fill, flapWidthRatio = 0.44) {
  const flapH = 14;
  const flapW = w * flapWidthRatio;

  // Drop shadow edge (sharp top-left matching folder body)
  ctx.save();
  ctx.fillStyle = 'rgba(11, 7, 28, 0.36)';
  ctx.beginPath();
  ctx.moveTo(x, y + flapH + 6);
  ctx.lineTo(x + w - 18, y + flapH + 6);
  ctx.quadraticCurveTo(x + w, y + flapH + 6, x + w, y + flapH + 24);
  ctx.lineTo(x + w, y + h - 12);
  ctx.quadraticCurveTo(x + w, y + h + 6, x + w - 18, y + h + 6);
  ctx.lineTo(x + 18, y + h + 6);
  ctx.quadraticCurveTo(x, y + h + 6, x, y + h - 12);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Folder flap
  ctx.save();
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(x + 12, y);
  ctx.lineTo(x + flapW - 14, y);
  ctx.quadraticCurveTo(x + flapW, y, x + flapW + 10, y + flapH + 2);
  ctx.lineTo(x, y + flapH + 2);
  ctx.lineTo(x, y + 12);
  ctx.quadraticCurveTo(x, y, x + 12, y);
  ctx.closePath();
  ctx.fill();

  // Main body
  ctx.beginPath();
  ctx.moveTo(x, y + flapH);
  ctx.lineTo(x + w - 18, y + flapH);
  ctx.quadraticCurveTo(x + w, y + flapH, x + w, y + flapH + 18);
  ctx.lineTo(x + w, y + h - 18);
  ctx.quadraticCurveTo(x + w, y + h, x + w - 18, y + h);
  ctx.lineTo(x + 18, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - 18);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCboardMark(ctx, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  // Iconic rounded speech-bubble silhouette (flat bottom-left corner)
  const r = size / 2;
  ctx.fillStyle = '#FFF176';
  ctx.beginPath();
  ctx.moveTo(r, 0);
  ctx.arcTo(size, 0, size, size, r);
  ctx.arcTo(size, size, 0, size, r);
  ctx.lineTo(0, size);
  ctx.lineTo(0, r);
  ctx.arcTo(0, 0, r, 0, r);
  ctx.closePath();
  ctx.fill();

  // Stylized C inside speech bubble
  ctx.strokeStyle = '#1E1248';
  ctx.lineWidth = size * 0.14;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(size * 0.54, size * 0.52, size * 0.24, Math.PI * 0.3, Math.PI * 1.7, false);
  ctx.stroke();
  ctx.restore();
}

function drawGridBackground(ctx, w, h) {
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#180E3B');
  grad.addColorStop(0.55, '#371E91');
  grad.addColorStop(1, '#5D3BCB');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.065)';
  ctx.lineWidth = 1;
  const step = 48;
  for (let gx = 0; gx < w; gx += step) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, h);
    ctx.stroke();
  }
  for (let gy = 0; gy < h; gy += step) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(w, gy);
    ctx.stroke();
  }
}

function wrapText(ctx, text, maxWidth) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function renderCommunityShareCard(canvas, data, format = 'landscape') {
  const isSquare = format === 'square';
  const W = isSquare ? 1080 : 1200;
  const H = isSquare ? 1080 : 630;
  canvas.width = W;
  canvas.height = H;

  const ctx = canvas.getContext('2d');
  drawGridBackground(ctx, W, H);

  const h = data.headline;
  const cutoffLabel = data.meta.isYearToDate
    ? `YEAR-TO-DATE · THROUGH ${data.meta.windowEndUtc.slice(0, 10)} UTC`
    : 'FULL YEAR · JAN 1 – DEC 31, 2026 UTC';

  const pad = isSquare ? 64 : 56;

  // Header brand + badge
  drawCboardMark(ctx, pad, pad - 4, 46);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 28px Montserrat, -apple-system, sans-serif';
  ctx.fillText('cboard', pad + 60, pad + 29);

  // Cutoff pill on right
  ctx.font = '700 15px "JetBrains Mono", monospace';
  const pillW = ctx.measureText(cutoffLabel).width + 30;
  ctx.fillStyle = 'rgba(255, 241, 118, 0.18)';
  drawRoundedRect(ctx, W - pad - pillW, pad + 2, pillW, 34, 17);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 241, 118, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#FFF59D';
  ctx.fillText(cutoffLabel, W - pad - pillW + 15, pad + 24);

  // Title + Tagline
  const titleY = pad + (isSquare ? 128 : 106);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 ${isSquare ? 66 : 54}px Montserrat, -apple-system, sans-serif`;
  ctx.fillText('Cboard Wrapped ', pad, titleY);
  const titleWidth = ctx.measureText('Cboard Wrapped ').width;
  ctx.fillStyle = '#FFF176';
  ctx.fillText('2026', pad + titleWidth, titleY);

  ctx.fillStyle = '#E5DEFF';
  ctx.font = `700 ${isSquare ? 28 : 23}px "Plus Jakarta Sans", -apple-system, sans-serif`;
  ctx.fillText('Every contribution counts.  ·  github.com/cboard-org/cboard', pad, titleY + (isSquare ? 46 : 38));

  // Four AAC Folder Stat Tiles
  const tc = data.invisibleWork?.treeComparison?.unitTestFiles;
  const oldestHit = data.greatestHits?.[0];
  const tiles = [
    { num: String(h.uniqueHumanContributors), label: 'Contributors', sub: `${h.firstTimeContributors} first-time · ${h.firstEverMergedPrContributors} first PRs merged`, fill: '#BBDEFB' },
    { num: String(h.humanPrsMerged), label: 'PRs Merged', sub: `${h.humanCommits.toLocaleString('en-US')} commits on master`, fill: '#FFF176' },
    { num: String(h.issuesResolvedBy2026Work), label: 'Issues Resolved', sub: oldestHit ? `Oldest fixed: ${oldestHit.stat}` : `${h.issuesClosed} closed total`, fill: '#E1C6FF' },
    { num: String(h.releasesPublished), label: 'GitHub Releases', sub: `+${h.newStars} stars · ${tc ? `${tc.baseline} → ${tc.cutoff} unit tests` : `${h.humanReviews} reviews`}`, fill: '#B9F0C5' }
  ];

  if (isSquare) {
    const cols = 2;
    const gap = 26;
    const tileW = (W - pad * 2 - gap) / cols;
    const tileH = 228;
    const startY = titleY + 96;

    tiles.forEach((t, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const tx = pad + col * (tileW + gap);
      const ty = startY + row * (tileH + gap);
      drawFolderTile(ctx, tx, ty, tileW, tileH, t.fill);

      ctx.fillStyle = '#150E30';
      ctx.font = '900 72px Montserrat, -apple-system, sans-serif';
      ctx.fillText(t.num, tx + 28, ty + 114);

      ctx.fillStyle = '#201745';
      ctx.font = '800 24px Montserrat, -apple-system, sans-serif';
      ctx.fillText(t.label, tx + 28, ty + 154);

      ctx.fillStyle = '#382D63';
      ctx.font = '600 18px "Plus Jakarta Sans", -apple-system, sans-serif';
      ctx.fillText(t.sub, tx + 28, ty + 188);
    });

    // Bottom highlight strip
    const footY = H - 150;
    ctx.fillStyle = 'rgba(15, 10, 36, 0.56)';
    drawRoundedRect(ctx, pad, footY, W - pad * 2, 86, 16);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 20px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillText('2026 Highlights: Blink-as-switch Eye Control · IndexedDB & Offline Symbols · Privacy First', pad + 26, footY + 38);
    ctx.fillStyle = '#D7CBFF';
    ctx.font = '600 17px "JetBrains Mono", monospace';
    ctx.fillText('Next up: Cboard turns 10 on Feb 10, 2027', pad + 26, footY + 68);
  } else {
    // Landscape 1200x630
    const gap = 20;
    const tileW = (W - pad * 2 - gap * 3) / 4;
    const tileH = 230;
    const startY = titleY + 76;

    tiles.forEach((t, idx) => {
      const tx = pad + idx * (tileW + gap);
      drawFolderTile(ctx, tx, startY, tileW, tileH, t.fill);

      ctx.fillStyle = '#150E30';
      ctx.font = '900 58px Montserrat, -apple-system, sans-serif';
      ctx.fillText(t.num, tx + 22, startY + 106);

      ctx.fillStyle = '#201745';
      ctx.font = '800 19px Montserrat, -apple-system, sans-serif';
      ctx.fillText(t.label, tx + 22, startY + 144);

      ctx.fillStyle = '#382D63';
      ctx.font = '600 15px "Plus Jakarta Sans", -apple-system, sans-serif';
      const lines = wrapText(ctx, t.sub, tileW - 44);
      lines.slice(0, 2).forEach((ln, li) => {
        ctx.fillText(ln, tx + 22, startY + 174 + li * 21);
      });
    });

    // Bottom strip
    const footY = H - 102;
    ctx.fillStyle = 'rgba(15, 10, 36, 0.56)';
    drawRoundedRect(ctx, pad, footY, W - pad * 2, 56, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 17px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillText('Eye Control (blink-as-switch)  ·  Offline Symbol Cache  ·  React Testing Library  ·  Privacy-First Analytics', pad + 22, footY + 34);
  }
}

export function personalStats(contributor) {
  // Build up to 4 relevant non-zero stat tiles
  const pl = (n, s, p) => (n === 1 ? s : p);
  const stats = [];
  if (contributor.prsMergedCount > 0) stats.push({ num: String(contributor.prsMergedCount), label: pl(contributor.prsMergedCount, 'PR Merged', 'PRs Merged'), fill: '#FFF176' });
  if (contributor.prsOpenedCount > 0) {
    stats.push({ num: String(contributor.prsOpenedCount), label: pl(contributor.prsOpenedCount, 'PR Opened', 'PRs Opened'), fill: '#BBDEFB' });
  }
  if (contributor.commits > 0) stats.push({ num: String(contributor.commits), label: pl(contributor.commits, 'Commit', 'Commits'), fill: '#B9F0C5' });
  if (contributor.reviewsSubmitted > 0) stats.push({ num: String(contributor.reviewsSubmitted), label: pl(contributor.reviewsSubmitted, 'Code Review', 'Code Reviews'), fill: '#E1C6FF' });
  if (contributor.issuesOpenedCount > 0) stats.push({ num: String(contributor.issuesOpenedCount), label: pl(contributor.issuesOpenedCount, 'Issue Reported', 'Issues Reported'), fill: '#BBDEFB' });
  if (contributor.issue89Comments > 0) stats.push({ num: String(contributor.issue89Comments), label: pl(contributor.issue89Comments, 'Translation Post', 'Translation Posts'), fill: '#B9F0C5' });
  const totalCmts = contributor.issueComments + contributor.prComments + contributor.reviewComments;
  if (totalCmts > 0 && stats.length < 4) stats.push({ num: String(totalCmts), label: pl(totalCmts, 'Comment', 'Comments'), fill: '#E1C6FF' });
  if (stats.length < 4) stats.push({ num: String(contributor.activeDaysCount), label: pl(contributor.activeDaysCount, 'Active Day', 'Active Days'), fill: '#BBDEFB' });

  return stats.slice(0, 4);
}

export function renderPersonalShareCard(canvas, contributor, meta, insights = null) {
  const W = 1200;
  const H = 630;
  canvas.width = W;
  canvas.height = H;

  const ctx = canvas.getContext('2d');
  drawGridBackground(ctx, W, H);
  const pad = 56;

  drawCboardMark(ctx, pad, pad - 4, 44);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 24px Montserrat, -apple-system, sans-serif';
  ctx.fillText('CBOARD WRAPPED 2026', pad + 58, pad + 26);

  const rightLabel = contributor.isFirstEverMergedPr
    ? 'FIRST-EVER MERGED PR IN 2026'
    : contributor.isFirstTime
      ? 'FIRST-TIME 2026 CONTRIBUTOR'
      : 'RETURNING COMMUNITY MEMBER';
  ctx.font = '700 14px "JetBrains Mono", monospace';
  const pw = ctx.measureText(rightLabel).width + 28;
  ctx.fillStyle = 'rgba(255, 241, 118, 0.18)';
  drawRoundedRect(ctx, W - pad - pw, pad + 2, pw, 32, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 241, 118, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#FFF59D';
  ctx.fillText(rightLabel, W - pad - pw + 14, pad + 23);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 54px Montserrat, -apple-system, sans-serif';
  ctx.fillText(`@${contributor.login}`, pad, pad + 132, W - pad * 2);

  if (insights) {
    // The corner badge already says "first-ever merged PR", so skip that role here.
    const role = contributor.isFirstEverMergedPr ? null : insights.role.name;
    const parts = [role, insights.standing, insights.monthLine].filter(Boolean);
    ctx.fillStyle = '#FFF59D';
    ctx.font = '700 22px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillText(parts.join('  ·  '), pad, pad + 176, W - pad * 2);
  }

  const shown = personalStats(contributor);
  const gap = 20;
  const tileW = (W - pad * 2 - gap * (shown.length - 1)) / shown.length;
  const tileY = pad + 206;
  const tileH = 180;

  shown.forEach((s, idx) => {
    const tx = pad + idx * (tileW + gap);
    drawFolderTile(ctx, tx, tileY, tileW, tileH, s.fill);
    ctx.fillStyle = '#150E30';
    ctx.font = '900 56px Montserrat, -apple-system, sans-serif';
    ctx.fillText(s.num, tx + 24, tileY + 104);
    ctx.fillStyle = '#241B4A';
    ctx.font = '800 19px Montserrat, -apple-system, sans-serif';
    ctx.fillText(s.label, tx + 24, tileY + 144);
  });

  // Footer highlight
  const footY = H - 134;
  ctx.fillStyle = 'rgba(15, 10, 36, 0.56)';
  drawRoundedRect(ctx, pad, footY, W - pad * 2, 82, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.stroke();

  const hl = insights ? insights.highlight : contributor.highlights[0];
  const hlText = hl ? `Highlight: ${hl.title} (#${hl.number})` : `First 2026 contribution: ${contributor.firstEventDate || '2026'}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 19px "Plus Jakarta Sans", -apple-system, sans-serif';
  ctx.fillText(hlText.length > 88 ? hlText.slice(0, 87) + '…' : hlText, pad + 24, footY + 35);

  ctx.fillStyle = '#D7CBFF';
  ctx.font = '600 16px "JetBrains Mono", monospace';
  ctx.fillText(
    `Every contribution counts. · cboard-org/cboard · Snapshot through ${meta.windowEndUtc.slice(0, 10)} UTC`,
    pad + 24,
    footY + 64
  );
}

export function downloadCanvasPng(canvas, filename) {
  const url = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export function buildMarkdownSummary(data) {
  const h = data.headline;
  const cutoff = data.meta.windowEndUtc.slice(0, 10);
  return [
    `## Cboard Wrapped 2026 — A Year in Open Source`,
    `> *Every contribution counts.* (\`cboard-org/cboard\`, Jan 1 – ${cutoff} UTC${data.meta.isYearToDate ? ', Year-to-Date' : ''})`,
    ``,
    `- **${h.uniqueHumanContributors}** unique contributors (**${h.firstTimeContributors}** first-time, **${h.returningContributors}** returning)`,
    `- **${h.firstEverMergedPrContributors}** contributors earned their **first-ever merged Cboard PR**`,
    `- **${h.humanPrsMerged}** pull requests merged (**${h.humanCommits.toLocaleString('en-US')}** commits on \`master\`)`,
    `- **${h.issuesResolvedBy2026Work}** issues resolved by 2026 work (including **#707**, fixed after **2,389 days / 6.5 years**!)`,
    `- **${h.humanReviews}** code reviews and **${h.humanCommentsTotal}** comments`,
    `- **${h.releasesPublished}** GitHub releases (\`1.38.4\` → \`1.42.5\`) and **+${h.newStars}** new GitHub stars`,
    `- Unit test files grew **75 → 114 (+52%)** as Enzyme was retired for React Testing Library`,
    ``,
    `**2026 Assistive-Tech Highlights:** Blink-as-switch Eye Control (#2330), IndexedDB storage migration (#2102), on-device offline symbol caching (#2244), privacy-first analytics scrubbing (#2658), Communicator Board Management Dashboard (#2293), and a 7-point WCAG accessibility audit (#2437–#2443).`
  ].join('\n');
}
