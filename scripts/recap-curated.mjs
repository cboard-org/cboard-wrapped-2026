/**
 * Hand-picked personal recaps: everyone who merged code in 2026, plus people whose work
 * reached Cboard another way (co-authored commits, proofreading, audits, testing).
 *
 * Each entry was chosen by reading the person's PRs, issues or comments and judging
 * the impact on people who use Cboard and on maintainers.
 * Comment counts, line counts and reverted PRs are never used to pick a highlight.
 *
 * Fields:
 *   role:      { name, line } shown on the recap, story and PNG. On the PNG the name captions the
 *              portrait and the line is the one achievement sentence, so it must stand alone.
 *   focus:     replaces the automatic "Mostly worked on" area
 *   highlight: { number, summary } a merged PR; title, URL and date are filled in from GitHub data.
 *              Anything else must name its kind: 'pr_closed', 'issue' or 'translation'
 *   stats:     optional [{ num, label }] replacing the automatic numbers (max 4)
 *
 * Code reviews count only reviews of other people's PRs (replies on your own PR are not reviews).
 * Stats are distinct achievements, not filler: no count of 1 other than a merged PR,
 * no subset that repeats the highlight, no totals the person shares with others.
 * Grouped counts (e.g. "PRs strengthening tests") list their PRs in a comment so they can be re-checked.
 */

export const RECAP_CURATED = {
  shayc: {
    role: { name: 'Reliability', line: 'Modernized Cboard’s tests and teamed up on backups that keep every picture.' },
    focus: 'Backups, testing and reliability',
    highlight: { number: 2667, summary: 'Backups that keep every picture' },
    stats: [
      { num: '129', label: 'PRs merged' },
      // Test-suite PRs: 2556 2564 2567 2568 2570 2571 2572 2574 2575 2576 2577 2578 2580 2607 2609 2614 2615 2620
      // 2621 2622 2623 2624 2625 2627 2628 2629 2630 2631 2632 2633 2634 2635 2649 2650 2652 2654
      // 2713 2747 2752
      { num: '39', label: 'PRs strengthening tests' },
      { num: '24', label: 'Code reviews' }
    ]
  },
  RodriSanchez1: {
    role: { name: 'Sync lead', line: 'Shipped board sync across devices and moved storage to IndexedDB.' },
    focus: 'Board sync and storage',
    highlight: { number: 2114, summary: 'Boards that follow you across devices' },
    stats: [
      { num: '51', label: 'PRs merged' },
      // Issues closed by these PRs
      { num: '28', label: 'Issues resolved' },
      { num: '31', label: 'Code reviews' }
    ]
  },
  martinbedouret: {
    role: { name: 'Access', line: 'Built blink to speak, so people can select symbols by blinking.' },
    focus: 'Accessibility and installed apps',
    highlight: { number: 2330, summary: 'Blink to speak: select symbols by blinking at a camera' },
    stats: [
      { num: '20', label: 'PRs merged' },
      { num: '3', label: 'Code reviews' }
    ]
  },
  magush27: {
    role: { name: 'Sync & safety', line: 'Made board sync clearer and editing safer with PIN protection.' },
    focus: 'Sync and caregiver tools',
    highlight: { number: 2101, summary: 'A sync button that shows where your boards stand' },
    stats: [
      { num: '15', label: 'PRs merged' },
      { num: '18', label: 'Code reviews' }
    ]
  },
  tomivm: {
    role: { name: 'Sync architecture', line: 'Designed the sync engine and added a fourth symbol library.' },
    focus: 'Sync architecture and symbols',
    // Merged into the sync branch that shipped through #2114.
    highlight: { number: 2120, summary: 'A cleaner architecture for board sync' },
    stats: [
      { num: '13', label: 'PRs merged' },
      { num: '25', label: 'Code reviews' }
    ]
  },
  eturino: {
    role: { name: 'First merged PR', line: 'Asked for offline Global Symbols, then built it with @RodriSanchez1.' },
    focus: 'Offline symbols',
    highlight: { number: 2244, summary: 'Symbols stay visible offline' }
  },
  MikeFTV: {
    role: { name: 'First merged PR', line: 'Kept people’s boards safe when storage is slow.' },
    focus: 'Saving and storage',
    highlight: { number: 2581, summary: 'Boards stay safe when storage is slow' }
  },
  'pando-b': {
    role: { name: 'First merged PR', line: 'Kept people signed in when other services fail.' },
    focus: 'Sign-in',
    highlight: { number: 2585, summary: 'Boards stay put when other services fail' }
  },
  emjlinn: {
    role: { name: 'First merged PR', line: 'Made board export clearer, with its own buttons.' },
    focus: 'Board export',
    highlight: { number: 2149, summary: 'A clearer Export page with its own buttons' }
  },
  ctalegre: {
    role: { name: 'First merged PR', line: 'Brought the guided tours into dark mode.' },
    focus: 'Guided tours',
    highlight: { number: 2435, summary: 'Guided tours that work in dark mode' }
  },
  '1sh22': {
    role: { name: 'First merged PR', line: 'Made keyboard navigation and symbol-pack imports dependable.' },
    focus: 'Keyboard navigation and symbol imports',
    highlight: { number: 2603, summary: 'Smooth arrow-key navigation on fixed boards' }
  },
  TafsirFaiyaz: {
    role: { name: 'First merged PR', line: 'Made a language dialog work for keyboard and screen-reader users.' },
    focus: 'Accessibility',
    highlight: { number: 2583, summary: 'A language dialog for keyboards and screen readers' }
  },
  Cat441: {
    role: { name: 'First merged PR', line: 'Made printing and tile sound uploads more dependable.' },
    focus: 'Printing and tile sounds',
    highlight: { number: 2611, summary: 'Print is ready again after a failed export' }
  },
  'Subhadip-Paul2006': {
    role: { name: 'First merged PR', line: 'Fixed the sync status, then made it easier to see where you are when using a keyboard.' },
    focus: 'Sync and project health',
    highlight: { number: 2610, summary: 'The sync button shows the right status after a restart' }
  },
  Basheer009: {
    role: { name: 'First merged PR', line: 'Proofread Cboard’s Arabic, then fixed a button for right-to-left languages.' },
    focus: 'Arabic and right-to-left languages',
    highlight: { number: 2388, summary: 'Remove buttons that follow right-to-left layouts' }
  },
  kalongol: {
    role: { name: 'First merged PR', line: 'Made board import accept only files that hold a real board.' },
    focus: 'Board import',
    highlight: { number: 2472, summary: 'Imports that accept only real boards' }
  },
  jay23606: {
    role: { name: 'First merged PR', line: 'Kept communicators tidy when someone deletes a board.' },
    focus: 'Board management',
    highlight: { number: 2600, summary: 'Communicators stay tidy when a board is deleted' }
  },
  'Puneet-S16': {
    role: { name: 'First merged PR', line: 'Kept people’s symbol searches out of app telemetry.' },
    focus: 'Privacy',
    highlight: { number: 2693, summary: 'Symbol searches stay out of telemetry' }
  },
  'pranaykhodade1922-dot': {
    role: { name: 'First merged PR', line: 'Brought the repeat-last-spoken shortcut to the Windows app.' },
    focus: 'Windows app',
    highlight: { number: 2694, summary: 'Repeat last spoken works in the Windows app' }
  },
  slvs26: {
    role: { name: 'First merged PR', line: 'Made exports keep empty boards and print every tile.' },
    focus: 'Board export and printing',
    highlight: { number: 2698, summary: 'Exports keep empty boards and print every tile' }
  },
  lkienkle11: {
    role: { name: 'First merged PR', line: 'Kept offline pictures loading, then came back to make copying boards more reliable.' },
    focus: 'Offline pictures',
    highlight: { number: 2710, summary: 'Offline pictures keep loading when the cache restarts' }
  },
  searchformyusername: {
    role: { name: 'First merged PR', line: 'Made sure folders still open the right board after a sync.' },
    focus: 'Board sync',
    highlight: { number: 2727, summary: 'Folders that open the right board after a sync' }
  },
  'Yosr-Bejaoui': {
    role: { name: 'First merged PR', line: 'Made keyboard navigation skip greyed-out buttons.' },
    focus: 'Keyboard access',
    highlight: { number: 2729, summary: 'Keyboard navigation that skips unavailable buttons' }
  },
  DeepakMeena77: {
    role: { name: 'First merged PR', line: 'Named the navigation buttons for screen readers and improved voice recording.' },
    focus: 'Accessibility and stability',
    highlight: { number: 2451, summary: 'Navigation buttons with names for screen readers' }
  },
  mdabydeen: {
    role: { name: 'First merged PR', line: 'Made sure a single-board backup imports, even if it links to a deleted board.' },
    focus: 'Board backups',
    highlight: { number: 2723, summary: 'Single-board backups that import cleanly' }
  },
  'eddyflores100-lang': {
    role: { name: 'First merged PR', line: 'Gave the Scanning and Speech settings names that screen readers can use.' },
    focus: 'Accessibility',
    highlight: { number: 2733, summary: 'Scanning and Speech settings with names for screen readers' }
  },
  FawwazLawal: {
    role: { name: 'First merged PR', line: 'Made sure you can still choose which board a folder opens when the server is down.' },
    focus: 'Board loading',
    highlight: { number: 2734, summary: 'A folder picker that can list boards saved on the device' }
  },
  'Abdullah-5603': {
    role: { name: 'First merged PR', line: 'Sorted out mobile exports for boards with names like “Home/Food”.' },
    focus: 'Mobile export',
    highlight: { number: 2756, summary: 'Mobile exports that handle symbols in board names' }
  },
  'peteti-avinash': {
    role: { name: 'First merged PR', line: 'Made it easy to just try again when a board import doesn’t work.' },
    focus: 'Board import',
    highlight: { number: 2757, summary: 'Try a board import again without leaving the page' }
  },
  // Co-authors of #2667; their own PRs (#2430, #2434) were closed because it carries their work.
  paytida: {
    role: { name: 'Co-author', line: 'Co-wrote the fix that keeps pictures in backups.' },
    focus: 'Board backups',
    highlight: { number: 2667, summary: 'Backups that keep every picture' }
  },
  yasiraj: {
    role: { name: 'Co-author', line: 'Co-wrote the fix that keeps pictures in backups.' },
    focus: 'Board backups',
    highlight: { number: 2667, summary: 'Backups that keep every picture' }
  },
  // Their Nov 13 update on #89: full Italian pass done, over 5,000 strings corrected.
  mrCabez: {
    role: { name: 'Translator', line: 'Proofread all of Cboard’s Italian, with over 5,000 corrections.' },
    focus: 'Italian translation',
    highlight: { number: 89, kind: 'translation', summary: 'A full proofread of the Italian translation' }
  },
  // #2341 covers items 1-1000; it was closed because the file was uploaded to Crowdin instead.
  'tasu-tasuku': {
    role: { name: 'Translator', line: 'Proofread 1,000 of Cboard’s Japanese translations.' },
    focus: 'Japanese translation',
    highlight: { number: 2341, kind: 'pr_closed', summary: 'A proofread of 1,000 Japanese translations' }
  },
  // WCAG 2.1 AA audit: #2437-#2443. #2439 and #2443 are fixed.
  hectoritr: {
    role: { name: 'Accessibility', line: 'Audited the board view for accessibility and reported seven improvements.' },
    focus: 'Accessibility',
    highlight: { number: 2439, kind: 'issue', summary: 'Keyboard focus you can see around the board' }
  },
  // Found #2755 (reported on #2751, fixed in #2756) and choosing the same import file twice (fixed in #2757).
  rafinskipg: {
    role: { name: 'Tester', line: 'Tested other people’s fixes and caught two more problems, both now fixed.' },
    focus: 'Testing',
    highlight: { number: 2755, kind: 'issue', summary: 'Mobile exports that handle symbols in board names' }
  }
};
