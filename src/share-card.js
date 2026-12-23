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
 * The 1200×630 link-preview image (assets/og-card.png). Mirrors the page hero:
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

  const highlights = data.missionHighlights.slice(0, 3).map((m) => m.title).join('  ·  ');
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

/**
 * Numbers for the personal recap, card and story. A stat earns its place by saying something
 * the words don't: a merged PR always counts, other counts of 1 are left to the words, comments only count
 * when they are someone's whole contribution, and nothing is ranked or compared.
 */
export function personalStats(contributor) {
  // Hand-picked impact numbers (scripts/recap-curated.mjs).
  if (contributor.recap?.stats) return contributor.recap.stats.slice(0, 4);

  const pl = (n, s, p) => (n === 1 ? s : p);
  const stats = [];
  const add = (n, one, many, min = 2) => {
    if (n >= min) stats.push({ num: String(n), label: pl(n, one, many) });
  };
  // PRs opened only when none were merged, so the card never reads as an acceptance rate.
  if (contributor.prsMergedCount > 0) add(contributor.prsMergedCount, 'PR merged', 'PRs merged', 1);
  else add(contributor.prsOpenedCount, 'PR opened', 'PRs opened');
  add(contributor.reviewsSubmitted, 'Code review', 'Code reviews');
  add(contributor.issuesOpenedCount, 'Issue reported', 'Issues reported');
  const other = contributor.prsOpenedCount + contributor.reviewsSubmitted + contributor.issuesOpenedCount + contributor.issue89Comments;
  if (other === 0) add(contributor.issueComments + contributor.prComments + contributor.reviewComments, 'Comment', 'Comments');
  return stats.slice(0, 4);
}

// ----- Personal share card -----

const AVATAR_PX = 256;
const avatarImages = new Map();
const avatarLoads = new Map();

/**
 * Loads the GitHub avatar for the card (CORS-enabled, so the canvas stays exportable).
 * Resolves to null on error or timeout; the card then draws initials instead.
 */
export function loadContributorAvatar(contributor, timeoutMs = 4000) {
  const src = contributor.avatarUrl;
  if (!src || typeof Image === 'undefined') return Promise.resolve(null);
  if (!avatarLoads.has(src)) {
    avatarLoads.set(
      src,
      new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        const done = (ok) => {
          clearTimeout(timer);
          if (ok) avatarImages.set(src, img);
          resolve(ok ? img : null);
        };
        const timer = setTimeout(() => done(false), timeoutMs);
        img.onload = () => done(true);
        img.onerror = () => done(false);
        const url = new URL(src);
        url.searchParams.set('s', String(AVATAR_PX * 2));
        img.src = url.href;
      })
    );
  }
  return avatarLoads.get(src);
}

/** Tile colours follow how someone took part, like the colour-coded tiles on a Cboard board. */
function tileFill(roleName) {
  if (roleName === 'Translator') return '#B9F0C5';
  if (roleName === 'Issue reporter') return '#BBDEFB';
  if (roleName === 'Reviewer' || roleName === 'Community member') return '#E1C6FF';
  return '#FFF176';
}

/** A raw PR or issue title, tidied for the card; null when it would not read as a sentence. */
function readableTitle(title) {
  const s = String(title || '')
    .replace(/^\s*\([^)]*\)\s*:\s*/, '') // "(ja): "
    .replace(/^\s*[a-z0-9]+(?:\([^)]*\))?!?\s*:\s*/i, '') // "fix(a11y): "
    .replace(/^\s*(?:fix(?:es)?|close[sd]?|resolve[sd]?)\s+#\d+\s*:?\s*/i, '') // "Fix #1786: "
    .replace(/\(\s*#\d+\s*\)/g, '')
    .replace(/\b(?:task|issue)\s+#?\d+\b/gi, '')
    .replace(/#\d+/g, '')
    .replace(/\s+/g, ' ')
    .replace(/[\s.,:;-]+$/, '')
    .trim();
  const words = s.split(' ');
  // Skip code-shaped words (updateApiMarkedBoards, Fix/import), stray letters and too-short titles.
  const plain = (w) => !w.includes('/') && !/[a-z][A-Z]/.test(w.slice(1)) && (w.length > 1 || /^[aAI&]$/.test(w));
  const ok = words.length >= 3 && s.length <= 100 && words.every(plain);
  return ok ? s[0].toUpperCase() + s.slice(1) : null;
}

/** The one concrete thing the card leads with, grounded in the highlight. */
export function cardStatement(highlight) {
  if (!highlight) return null;
  // The role line already says this; leading with it too would repeat the sentence.
  if (highlight.kind === 'translation') return null;
  return highlight.summary || readableTitle(highlight.title);
}

function initials(login) {
  return (login.match(/[a-z]/gi) || ['?']).slice(0, 2).join('').toUpperCase();
}

function heartPath(ctx, x, y, size) {
  // The finale's heart (index.html), on a 24-unit grid.
  const k = size / 24;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.fill(new Path2D('M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z'));
  ctx.restore();
}

/** Lines at `font`, stepping down to `minPx` only if they would need more than `maxLines`. */
function fitLines(ctx, text, maxWidth, maxLines, px, minPx, fontFor) {
  for (let size = px; size >= minPx; size -= 2) {
    ctx.font = fontFor(size);
    const lines = wrapText(ctx, text, maxWidth);
    if (lines.length <= maxLines) return { lines, size };
  }
  ctx.font = fontFor(minPx);
  const lines = wrapText(ctx, text, maxWidth).slice(0, maxLines);
  let last = lines[maxLines - 1];
  while (ctx.measureText(`${last}…`).width > maxWidth && last.includes(' ')) last = last.slice(0, last.lastIndexOf(' '));
  lines[maxLines - 1] = `${last}…`;
  return { lines, size: minPx };
}

const DISPLAY = (px, w = 900) => `${w} ${px}px Montserrat, -apple-system, sans-serif`;
const TEXT = (px, w = 600) => `${w} ${px}px "Plus Jakarta Sans", -apple-system, sans-serif`;

/**
 * The downloadable 1200×630 personal card: who (avatar tile, name), what (the highlight),
 * why (the role line), and up to four numbers that support it. Call loadContributorAvatar first
 * for the photo; without it the tile shows initials.
 */
export function renderPersonalShareCard(canvas, contributor, meta, insights = null) {
  const W = 1200;
  const H = 630;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  drawGridBackground(ctx, W, H, 0.035);
  const pad = 64;

  // Brand
  const logoW = drawBrandLogo(ctx, pad, pad - 4, 30);
  ctx.font = DISPLAY(22, 800);
  ctx.fillStyle = '#FFFFFF';
  const wrappedX = pad + logoW + 14;
  ctx.fillText('Wrapped', wrappedX, pad + 22);
  ctx.fillStyle = '#FFF176';
  ctx.fillText('2026', wrappedX + ctx.measureText('Wrapped ').width, pad + 22);

  // Tile: the contributor as a symbol on a Cboard board, labelled with their role.
  const role = insights?.role || { name: 'Contributor', line: '' };
  const tileW = 300;
  const tileH = 372;
  const tileX = W - pad - tileW;
  const tileY = 128;
  ctx.fillStyle = tileFill(role.name);
  drawRoundedRect(ctx, tileX, tileY, tileW, tileH, 28);
  ctx.fill();

  const inset = 26;
  const photo = tileW - inset * 2;
  const img = avatarImages.get(contributor.avatarUrl);
  ctx.save();
  drawRoundedRect(ctx, tileX + inset, tileY + inset, photo, photo, 18);
  ctx.clip();
  if (img) {
    ctx.drawImage(img, tileX + inset, tileY + inset, photo, photo);
  } else {
    ctx.fillStyle = '#5D3BCB';
    ctx.fillRect(tileX + inset, tileY + inset, photo, photo);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = DISPLAY(96);
    ctx.textAlign = 'center';
    ctx.fillText(initials(contributor.login), tileX + tileW / 2, tileY + inset + photo / 2 + 34);
    ctx.textAlign = 'left';
  }
  ctx.restore();

  const labelTop = tileY + inset + photo;
  const label = fitLines(ctx, role.name, tileW - 40, 2, 26, 20, (px) => DISPLAY(px, 800));
  ctx.fillStyle = '#150E30';
  ctx.textAlign = 'center';
  const labelLead = label.size * 1.15;
  const labelY = labelTop + (tileY + tileH - labelTop) / 2 - ((label.lines.length - 1) * labelLead) / 2 + label.size * 0.36;
  label.lines.forEach((line, i) => ctx.fillText(line, tileX + tileW / 2, labelY + i * labelLead));
  ctx.textAlign = 'left';

  // Words: name, what they did, why it mattered. Measured first, then centred beside the tile.
  const colW = tileX - pad - 56;
  // Hand-picked recaps have one sentence that already says what and why; others pair the
  // highlight with the role line, or use the role line alone when there is no readable highlight.
  const curated = Boolean(contributor.recap);
  const statement = curated ? null : cardStatement(insights?.highlight);
  const lead = curated || !statement ? role.line.replace(/\.$/, '') : statement;
  const support = statement ? role.line : null;

  let nameSize = 64;
  ctx.font = DISPLAY(nameSize);
  const name = `@${contributor.login}`;
  // Only very long logins step down (GitHub allows 39 characters).
  while (nameSize > 30 && ctx.measureText(name).width > colW) ctx.font = DISPLAY((nameSize -= 2));

  const leadFit = lead ? fitLines(ctx, lead, colW, 3, 34, 28, (px) => DISPLAY(px, 800)) : null;
  const supportFit = support ? fitLines(ctx, support, colW, 3, 23, 20, (px) => TEXT(px, 500)) : null;
  const stats = personalStats(contributor);

  const blocks = [];
  blocks.push({ h: nameSize * 0.78, draw: (y) => { ctx.font = DISPLAY(nameSize); ctx.fillStyle = '#FFFFFF'; ctx.fillText(name, pad, y + nameSize * 0.78); } });
  if (leadFit) {
    const lh = leadFit.size * 1.2;
    blocks.push({ gap: 38, h: lh * (leadFit.lines.length - 1) + leadFit.size * 0.74, draw: (y) => {
      ctx.font = DISPLAY(leadFit.size, 800);
      ctx.fillStyle = '#FFFFFF';
      leadFit.lines.forEach((l, i) => ctx.fillText(l, pad, y + leadFit.size * 0.74 + i * lh));
    } });
  }
  if (supportFit) {
    const lh = supportFit.size * 1.4;
    blocks.push({ gap: 20, h: lh * (supportFit.lines.length - 1) + supportFit.size * 0.74, draw: (y) => {
      ctx.font = TEXT(supportFit.size, 500);
      ctx.fillStyle = '#DCD3FF';
      supportFit.lines.forEach((l, i) => ctx.fillText(l, pad, y + supportFit.size * 0.74 + i * lh));
    } });
  }
  if (stats.length) {
    const statGap = 44;
    const labelFont = TEXT(22, 600);
    const maxLabelW = Math.min(220, (colW - statGap * (stats.length - 1)) / stats.length);
    const cols = stats.map((s) => {
      const num = Number(s.num).toLocaleString('en-US');
      ctx.font = labelFont;
      const lines = wrapText(ctx, s.label, maxLabelW).slice(0, 2);
      const labelW = Math.max(...lines.map((l) => ctx.measureText(l).width));
      ctx.font = DISPLAY(56);
      return { num, lines, w: Math.max(ctx.measureText(num).width, labelW) };
    });
    const twoLines = cols.some((c) => c.lines.length > 1);
    blocks.push({ gap: 44, h: 41 + 34 + 16 + (twoLines ? 27 : 0), draw: (y) => {
      let x = pad;
      cols.forEach((c) => {
        ctx.font = DISPLAY(56);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(c.num, x, y + 41);
        ctx.font = labelFont;
        ctx.fillStyle = '#DCD3FF';
        c.lines.forEach((l, i) => ctx.fillText(l, x, y + 41 + 34 + i * 27));
        x += c.w + statGap;
      });
    } });
  }
  const total = blocks.reduce((sum, b) => sum + (b.gap || 0) + b.h, 0);
  let y = tileY + (tileH - total) / 2;
  blocks.forEach((b) => {
    y += b.gap || 0;
    b.draw(y);
    y += b.h;
  });

  // Footer: when, and a hint of what Cboard is.
  const end = new Date(meta.windowEndUtc).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  const footY = H - 52;
  ctx.font = TEXT(16, 600);
  ctx.fillStyle = '#B9ADEB';
  ctx.fillText(`Through ${end}`, pad, footY);
  const mission = 'Open-source AAC · cboard.io';
  const mW = ctx.measureText(mission).width;
  ctx.fillText(mission, W - pad - mW, footY);
  ctx.fillStyle = '#FFF176';
  heartPath(ctx, W - pad - mW - 26, footY - 15, 18);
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
