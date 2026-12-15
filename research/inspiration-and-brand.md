# Cboard Wrapped 2026 — Research & Brand Notes

*Internal working notes — separate from the public-facing experience.*

## 1. 2025–2026 Year-in-Review Landscape & Lessons

### What Works Across Leading Experiences
- **Spotify Wrapped (2025/2026 turnaround):** After backlash against opaque AI-generated buzzword genres in 2024, returned to tactile, analog/DIY craft, visual warmth, and unmistakable clarity in numbers users immediately verify and recognize.
- **Apple Music Replay:** Strong narrative rhythm with "Discovery", "Loyalty", and "Comebacks" framing; clean editorial polish and monthly pacing.
- **Discord Checkpoint (2025/2026):** Turned stats into identity and community belonging rather than cold tables; frictionless, directly shareable summary cards.
- **YouTube Recap (2025/2026):** Broke eclectic activity into coherent thematic chapters (~12 cards) and behavioral archetypes grounded in actual patterns.
- **Strava Year in Sport:** Connected individual effort to collective community energy; kinetic pacing, strong visual focus.
- **GitHub Octoverse (2025/2026) & CHAOSS:** Highlighted that in an era of high commit volume and automated tooling, raw commit/LOC volume is no longer a valid measure of human community health. Real health lives in CHAOSS indicators: **Time to First Response**, **Change Request Closure Ratio**, **Contributor Absence Factor** (renamed from Bus Factor), review participation, newcomer retention, and maintenance sustainability.

### What People Dislike (Anti-Patterns to Strictly Avoid)
1. **Inaccurate or inflated numbers** — counting bots as humans, double-counting PRs as issues, confusing closed issues with resolved issues, hiding missing data.
2. **Gimmicky buzzword labels** — arbitrary personality archetypes or "productivity scores" unsupported by real evidence.
3. **Style over substance / excessive animation** — unskippable timed stories, autoplay carousels, laggy transitions, or walls of vanity metrics that look slick but say nothing real.
4. **Hustle-culture glorification** — celebrating late-night commits, weekend sprints, or ranking humans by commit/LOC counts.
5. **Corporate marketing tone** — hollow superlatives instead of specific, linkable artifacts and candid observability.

## 2. Cboard Authentic Brand & Visual Identity

Inspected directly from `cboard-org/cboard`:
- **Logo (`public/images/logo-violet.svg` & `logo-white.svg`):** Wordmark `cboard` paired with the iconic rounded speech-bubble-with-hand-C emblem.
- **Core Brand Palette:**
  - Cboard Brand Violet: `#5D3BCB`
  - Welcome Gradient Spectrum: `#2D16FE` → `#7916FE` → `#8D5CFF`
  - Dark UI Surface: `#222222` (Navbar), `#444444` (dark board tiles)
- **AAC Tile Palette (`src/components/UI/ColorSelect/ColorSelect.js`):**
  - Cboard & Fitzgerald Key colors used on real communication boards:
    - Sky Blue `#BBDEFB` / `#2196F3`
    - Warm Yellow `#FFF176`
    - Soft Lavender `#CE93D8`
    - Fresh Green `#4CAF50`
    - Coral Red `#E57373`
  - Note: For text on light pastels and dark surfaces, derive WCAG AA-compliant ink/accent pairings (minimum 4.5:1 normal text, 3:1 large text & UI components).
- **Signature AAC Visual Motifs:**
  - **Communication Tiles & Folder Flap Shape** (`TileShape--folder` with its unmistakable top-left rounded folder tab and tactile drop-edge shadow).
  - **Utterance / Sentence Strip** (the horizontal symbol bar at the top of Cboard where chosen tiles assemble a message — a natural metaphor for chapter navigation or the hero tagline *"Every contribution counts."*).
  - **Switch-Scanning Focus Frame** — crisp, unmistakable high-visibility keyboard focus rings inspired by assistive switch scanning.
- **Typography (`ThemeProvider.constants.js`):**
  - Default Cboard typeface: **Montserrat** (geometric, open, friendly), paired with clean sans-serif body (`Inter` / `Roboto` / system fallback) and tabular numerals for data precision.

## 3. Design Direction Synthesis
- **Aesthetic:** Tactile AAC Communication Board meets Editorial Almanac — warm off-white paper canvas (`#FAF8FF` / `#F5F3FB`) punctuated by deep Cboard Violet (`#1E1248` / `#5D3BCB`) hero/feature bands and authentic Fitzgerald-inspired pastel/vivid tile accents, plus a full accessible **Dark Mode** toggle (honoring Cboard's beloved dark mode for photosensitive users).
- **Structure:** 12–15 curated, cohesive storytelling chapters — no mandatory timed autoplay, smooth scroll + chapter jump bar + keyboard arrow/tab support, reduced-motion first.
- **Editorial Voice:** Warm, specific, candid, dryly playful where data earns it, grounded in direct GitHub links to every artifact cited.
