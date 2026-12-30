// The brand's white horizontal logo (assets/logo-white.svg; never redrawn). Drawn once it has loaded.
const brandLogo = typeof Image === 'undefined' ? null : new Image();
export const brandLogoReady = brandLogo
  ? new Promise((resolve) => {
      brandLogo.onload = resolve;
      brandLogo.onerror = resolve;
      brandLogo.src = new URL('../assets/logo-white.svg', import.meta.url).href;
    })
  : Promise.resolve();

/** Draws the logo at (x, top) with the given height and returns its width. Falls back to the word if it has not loaded. */
function drawBrandLogo(ctx, x, top, height) {
  if (brandLogo?.complete && brandLogo.naturalWidth) {
    const w = height * (brandLogo.naturalWidth / brandLogo.naturalHeight);
    ctx.drawImage(brandLogo, x, top, w, height);
    return w;
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 ${height}px Montserrat, -apple-system, sans-serif`;
  ctx.fillText('cboard', x, top + height * 0.85);
  return ctx.measureText('cboard').width;
}

function drawGridBackground(ctx, w, h, gridAlpha = 0.065) {
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#180E3B');
  grad.addColorStop(0.55, '#371E91');
  grad.addColorStop(1, '#5D3BCB');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = `rgba(255, 255, 255, ${gridAlpha})`;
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

/**
 * The 1200×630 link-preview image (assets/og-card.png) includes the
 * title, the four headline stats as plain text, and the three impact-card titles.
 */
export function renderLinkPreviewCard(canvas, data) {
  const W = 1200;
  const H = 630;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  drawGridBackground(ctx, W, H);

  const h = data.headline;
  const pad = 72;
  const end = new Date(data.meta.windowEndUtc).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

  drawBrandLogo(ctx, pad, pad, 38);

  ctx.fillStyle = '#E4DDFF';
  ctx.font = '700 22px "Plus Jakarta Sans", -apple-system, sans-serif';
  const dateLabel = `Jan 1 – ${end}`;
  ctx.fillText(dateLabel, W - pad - ctx.measureText(dateLabel).width, pad + 28);

  const titleY = 236;
  ctx.font = '900 84px Montserrat, -apple-system, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('Cboard Wrapped ', pad, titleY);
  ctx.fillStyle = '#FFF176';
  ctx.fillText('2026', pad + ctx.measureText('Cboard Wrapped ').width, titleY);

  const stats = [
    { num: h.uniqueHumanContributors, label: 'contributors' },
    { num: h.humanPrsMerged, label: 'PRs merged' },
    { num: h.humanCommits, label: 'commits' },
    { num: h.releasesPublished, label: 'releases' }
  ];
  const colW = (W - pad * 2) / stats.length;
  stats.forEach((s, i) => {
    const x = pad + i * colW;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 72px Montserrat, -apple-system, sans-serif';
    ctx.fillText(Number(s.num).toLocaleString('en-US'), x, 390);
    ctx.fillStyle = '#E4DDFF';
    ctx.font = '700 24px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillText(s.label, x, 430);
  });

  const highlights = data.missionHighlights.filter(feature => !feature.upcoming).map((m) => m.title).join('  ·  ');
  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.fillRect(pad, 500, W - pad * 2, 1.5);
  ctx.fillStyle = '#D7CBFF';
  ctx.font = '700 18px "Plus Jakarta Sans", -apple-system, sans-serif';
  ctx.fillText('NEW THIS YEAR', pad, 540);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 24px "Plus Jakarta Sans", -apple-system, sans-serif';
  const lines = wrapText(ctx, highlights, W - pad * 2);
  ctx.fillText(lines[0], pad, 574);
}
