/**
 * Story mode: a full-screen, tap-through "Wrapped" player.
 * Each contributor has a shareable personal story (?contributor=x&story=1).
 *
 * Controls: tap right / → for next, tap left / ← for back, hold or Space to pause, Esc to close.
 * Slides auto-advance unless the person prefers reduced motion; a Pause button is always shown.
 */

import { escapeHtml } from './charts.js?v=10';
import { attachAvatarFallbacks, contributorInsights, longDate, recapLink } from './personal.js?v=10';
import { downloadCanvasPng, loadContributorAvatar, renderPersonalShareCard } from './share-card.js?v=10';

const DURATION = 6500;
const HOLD_MS = 220;

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmt = (n) => Number(n).toLocaleString('en-US');
/** "PRs Merged" -> "PRs merged": sentence case that keeps the PR acronym. */
const sentence = (label) => label.toLowerCase().replace(/\bpr(s?)\b/g, 'PR$1');

function avatar(c) {
  return `<img src="${escapeHtml(c.avatarUrl)}" alt="" width="120" height="120" class="story-avatar" data-fallback-login="${escapeHtml(c.login)}" />`;
}

/** A big number that counts up when its slide appears. */
function countUp(n) {
  // Screen readers get the final number once; the animating copy is hidden so it isn't read digit by digit.
  return `<span class="story-count" data-count="${Number(n)}" aria-hidden="true">${fmt(n)}</span><span class="sr-only">${fmt(n)}</span>`;
}

function personalSlides(data, c) {
  const insights = contributorInsights(c, data);
  const [lead, ...rest] = insights.stats;
  const hl = insights.highlight;
  const kind = { pr_merged: 'Merged PR', pr_open: 'Open PR', pr_closed: 'Proposal', issue: 'Issue', comment: 'Comment on', discussion: 'Discussion', translation: 'Translation on' };
  const moment = c.recap?.story;
  const text = moment?.body || insights.role.line;
  const related = new Set(Array.from(text.matchAll(/@([a-z\d-]+)/gi), match => match[1]));
  related.delete(c.login);
  const links = Array.from(related, login => recapLink(login));
  if (hl) {
    links.unshift(`<a href="${escapeHtml(hl.url)}" target="_blank" rel="noopener noreferrer">${kind[hl.kind] || 'Contribution'} #${hl.number}<span class="sr-only"> on GitHub</span>&nbsp;↗</a>`);
  }

  const slides = [
    {
      tone: 'hero',
      label: 'Intro',
      duration: 3200,
      html: `
        ${avatar(c)}
        <p class="story-title"><span class="story-fit">@${escapeHtml(c.login)}</span></p>
        <p class="story-lead">2026 contributor recap</p>`
    },
    {
      tone: 'lavender',
      label: 'Contribution',
      duration: moment ? 9000 : DURATION,
      links: links.join(''),
      html: `
        <p class="story-kicker">${escapeHtml(insights.role.name)}</p>
        <p class="story-title story-title--sm">${escapeHtml(moment?.title || text)}</p>
        ${moment ? `<p class="story-body">${escapeHtml(text)}</p>` : ''}
        ${hl ? `
          <p class="story-meta">${longDate(hl.date)}</p>
          ${hl.availability ? `<p class="story-meta">${escapeHtml(hl.availability)}</p>` : ''}` : ''}`
    },
    lead && {
      tone: 'yellow',
      label: 'Contributions in numbers',
      html: `
        <p class="story-mega">${countUp(lead.num)}</p>
        <p class="story-lead">${escapeHtml(sentence(lead.label))}.</p>
        ${rest.length ? `<ul class="story-chips">${rest.map((s) => `<li><strong>${fmt(s.num)}</strong> ${escapeHtml(sentence(s.label))}</li>`).join('')}</ul>` : ''}`
    },
    {
      tone: 'hero',
      label: 'Share this card',
      final: true,
      html: `
        <p class="story-title story-title--sm">Thank you, <span class="story-fit">@${escapeHtml(c.login)}.</span></p>
        <canvas class="story-card" data-story-card width="1200" height="630" role="img" aria-label="Cboard Wrapped 2026 card for @${escapeHtml(c.login)}"></canvas>
        <div class="story-actions">
          <button type="button" class="story-btn story-btn--primary" data-story-action="download">Download card</button>
          <button type="button" class="story-btn" data-story-action="copy">Copy link</button>
        </div>
        <p class="story-feedback" aria-live="polite"></p>`,
      onShow: (el) => {
        const canvas = el.querySelector('[data-story-card]');
        if (!canvas) return;
        renderPersonalShareCard(canvas, c, data.meta, insights);
        // Redraw with the photo once it arrives (first time only; later it is cached).
        loadContributorAvatar(c).then((img) => {
          if (img && canvas.isConnected) renderPersonalShareCard(canvas, c, data.meta, insights);
        });
      }
    }
  ];
  return slides.filter(Boolean);
}

export function initStoryMode(data) {
  let root = null;
  let slides = [];
  let idx = 0;
  let elapsed = 0;
  let last = 0;
  let raf = 0;
  let paused = false;
  let holding = false;
  let held = false;
  let holdTimer = 0;
  let current = null;
  let opener = null;

  const build = () => {
    root = document.createElement('div');
    root.className = 'story';
    root.hidden = true;
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.innerHTML = `
      <div class="story-frame">
        <div class="story-progress" aria-hidden="true"></div>
        <div class="story-topbar">
          <span class="story-brand">cboard · Wrapped 2026</span>
          <button type="button" class="story-icon-btn" data-story-pause aria-label="Pause story">❚❚</button>
          <button type="button" class="story-icon-btn" data-story-close aria-label="Close story">✕</button>
        </div>
        <div class="story-stage">
          <button type="button" class="story-zone story-zone--prev" aria-label="Previous slide"></button>
          <button type="button" class="story-zone story-zone--next" aria-label="Next slide"></button>
          <div class="story-slide" role="group" aria-live="polite"></div>
        </div>
        <div class="story-links"></div>
        <p class="story-hint" aria-hidden="true">
          <span class="story-hint-touch">Tap left or right to navigate · Hold to pause</span>
          <span class="story-hint-keys">← → to navigate · Space to pause</span>
        </p>
      </div>`;
    document.body.appendChild(root);

    root.querySelector('[data-story-close]').addEventListener('click', close);
    root.querySelector('[data-story-pause]').addEventListener('click', () => setPaused(!paused));

    const zones = [
      [root.querySelector('.story-zone--prev'), () => go(idx - 1)],
      [root.querySelector('.story-zone--next'), () => go(idx + 1)]
    ];
    zones.forEach(([zone, action]) => {
      zone.addEventListener('pointerdown', () => {
        held = false;
        holdTimer = setTimeout(() => {
          held = true;
          holding = true;
          root.classList.add('is-holding');
        }, HOLD_MS);
      });
      const release = () => {
        clearTimeout(holdTimer);
        holding = false;
        root.classList.remove('is-holding');
      };
      zone.addEventListener('pointerup', release);
      zone.addEventListener('pointerleave', release);
      zone.addEventListener('pointercancel', release);
      zone.addEventListener('click', () => {
        if (held) {
          held = false;
          return;
        }
        action();
      });
    });

    root.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-story-action]');
      if (btn) handleAction(btn.dataset.storyAction, btn);
    });

    window.addEventListener('resize', () => {
      if (!root.hidden) fitSlide(root);
    });

    // Listen on the document: focus can sit outside the dialog right after a deep link opens it.
    document.addEventListener('keydown', (e) => {
      if (root.hidden) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        close();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        go(idx + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        go(idx - 1);
      } else if ((e.key === ' ' || e.code === 'Space') && !e.target.closest?.('.story-actions')) {
        // Space always pauses, even with focus on Close or a tap zone (otherwise it would "click" them).
        e.preventDefault();
        if (!e.repeat) setPaused(!paused);
      }
    });
    document.addEventListener('keyup', (e) => {
      if (root.hidden) return;
      if ((e.key === ' ' || e.code === 'Space') && !e.target.closest?.('.story-actions')) e.preventDefault();
    });

    // Pause while the tab is hidden, and resume on return only if we were the ones who paused it.
    let autoPaused = false;
    document.addEventListener('visibilitychange', () => {
      if (root.hidden) return;
      if (document.hidden && !paused) {
        autoPaused = true;
        setPaused(true);
      } else if (!document.hidden && autoPaused) {
        autoPaused = false;
        setPaused(false);
      }
    });
  };

  const setPaused = (value) => {
    paused = value;
    const btn = root.querySelector('[data-story-pause]');
    btn.textContent = paused ? '▶' : '❚❚';
    btn.setAttribute('aria-label', paused ? 'Play story' : 'Pause story');
    root.classList.toggle('is-paused', paused);
  };

  const duration = () => slides[idx].duration || DURATION;
  const autoAdvances = () => !reduceMotion() && idx < slides.length - 1;
  /** True while keyboard focus is on a link or button inside the slide: the story waits so focus isn't lost. */
  const focusInSlide = () => document.activeElement?.closest('.story-slide, .story-links');

  const paintProgress = () => {
    const fills = root.querySelectorAll('.story-progress-fill');
    fills.forEach((f, i) => {
      let v = 0;
      if (i < idx) v = 1;
      else if (i === idx) v = autoAdvances() ? Math.min(1, elapsed / duration()) : 1;
      f.style.transform = `scaleX(${v})`;
    });
  };

  const tick = (t) => {
    if (!last) last = t;
    if (!paused && !holding && !focusInSlide() && autoAdvances()) elapsed += t - last;
    last = t;
    paintProgress();
    if (elapsed >= duration()) go(idx + 1);
    raf = requestAnimationFrame(tick);
  };

  const fitSlide = (el) => {
    // Keep a featured GitHub handle on one line.
    el.querySelectorAll('.story-fit').forEach((span) => {
      span.style.fontSize = '';
      const base = parseFloat(getComputedStyle(span).fontSize);
      const ratio = span.clientWidth / span.scrollWidth;
      if (ratio < 1) span.style.fontSize = `${Math.max(14, Math.floor(base * ratio * 0.98))}px`;
    });
  };

  const animateCounts = (el) => {
    el.querySelectorAll('[data-count]').forEach((span) => {
      const target = Number(span.dataset.count);
      if (reduceMotion() || target < 2) return;
      const start = performance.now();
      const step = (now) => {
        const p = Math.max(0, Math.min(1, (now - start) / 900));
        const eased = 1 - Math.pow(1 - p, 3);
        span.textContent = fmt(Math.round(target * eased));
        if (p < 1 && span.isConnected) requestAnimationFrame(step);
      };
      span.textContent = '0';
      requestAnimationFrame(step);
    });
  };

  const go = (next) => {
    if (next >= slides.length) return; // stay on the last slide
    idx = Math.max(0, next);
    elapsed = 0;
    const slide = slides[idx];
    const frame = root.querySelector('.story-frame');
    frame.dataset.tone = slide.tone;
    frame.scrollTop = 0;
    const el = root.querySelector('.story-slide');
    // If focus was on something in the old slide, keep it in the dialog instead of letting it drop to the page.
    const hadFocus = focusInSlide();
    el.setAttribute('aria-label', `${slide.label}, ${idx + 1} of ${slides.length}`);
    el.innerHTML = `<div class="story-content">${slide.html}</div>`;
    root.querySelector('.story-links').innerHTML = slide.links || '';
    [...el.querySelector('.story-content').children].forEach((child, i) => child.style.setProperty('--i', i));
    attachAvatarFallbacks(el);
    fitSlide(el);
    document.fonts?.ready.then(() => el.isConnected && fitSlide(el));
    animateCounts(el);
    slide.onShow?.(el);
    if (hadFocus) root.querySelector('[data-story-close]').focus({ preventScroll: true });
    root.classList.toggle('is-final', !!slide.final);
    paintProgress();
  };

  const setUrl = (on) => {
    const url = new URL(window.location.href);
    if (on) {
      url.searchParams.set('story', '1');
      url.searchParams.set('contributor', current.login);
    } else {
      url.searchParams.delete('story');
    }
    window.history.replaceState(null, '', url.href);
  };

  function open(contributor) {
    if (!root) build();
    current = contributor;
    slides = personalSlides(data, current);
    root.setAttribute('aria-label', `@${current.login}’s 2026 Cboard story`);
    root.querySelector('.story-progress').innerHTML = slides
      .map(() => '<span class="story-progress-seg"><span class="story-progress-fill"></span></span>')
      .join('');

    if (root.hidden) {
      opener = document.activeElement;
      root.hidden = false;
      document.documentElement.classList.add('story-open');
      [...document.body.children].forEach((child) => {
        if (child !== root) child.inert = true;
      });
      last = 0;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(tick);
    }
    setPaused(false);
    go(0);
    setUrl(true);
    root.querySelector('[data-story-close]').focus({ preventScroll: true });
  }

  function close() {
    if (!root || root.hidden) return;
    cancelAnimationFrame(raf);
    root.hidden = true;
    document.documentElement.classList.remove('story-open');
    [...document.body.children].forEach((child) => {
      child.inert = false;
    });
    setUrl(false);
    // After a deep link there is no opener, so land on the nearest Play button instead of <body>.
    const fallback = document.getElementById('play-personal-story');
    const target = opener && opener.isConnected && opener !== document.body ? opener : fallback;
    target?.focus({ preventScroll: true });
  }

  async function handleAction(action, btn) {
    const feedback = root.querySelector('.story-feedback');
    if (action === 'download' && current) {
      const canvas = root.querySelector('[data-story-card]');
      await loadContributorAvatar(current);
      renderPersonalShareCard(canvas, current, data.meta, contributorInsights(current, data));
      downloadCanvasPng(canvas, `cboard-wrapped-2026-${current.login}.png`);
      if (feedback) feedback.textContent = 'Card downloaded.';
    } else if (action === 'copy' && current) {
      const url = new URL(window.location.href);
      url.search = '';
      url.hash = '';
      url.searchParams.set('contributor', current.login);
      url.searchParams.set('story', '1');
      try {
        await navigator.clipboard.writeText(url.href);
        if (feedback) feedback.textContent = 'Story link copied.';
      } catch {
        if (feedback) feedback.textContent = url.href;
      }
    }
    btn.blur?.();
  }

  return { open, close };
}
