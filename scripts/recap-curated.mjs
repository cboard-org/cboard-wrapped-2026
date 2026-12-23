/**
 * Hand-written personal recaps for everyone who took part in 2026: merged code first, then
 * proofreading, co-authored commits, audits and testing, then proposals, reports and comments.
 * The dataset build lists anyone who still needs one.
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
 *              Anything else must name its kind: 'pr' (not merged; open or closed is read from
 *              GitHub), 'issue', 'comment' (their first comment, on that issue) or 'translation'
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
    highlight: { number: 2435, summary: 'Readable guided tours in dark mode' }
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
    highlight: { number: 2388, summary: 'The remove button sits on the correct side in right-to-left languages' }
  },
  kalongol: {
    role: { name: 'First merged PR', line: 'Made board import accept only files that hold a real board.' },
    focus: 'Board import',
    highlight: { number: 2472, summary: 'Board imports check for a real board first' }
  },
  jay23606: {
    role: { name: 'First merged PR', line: 'Kept board collections tidy when someone deletes a board.' },
    focus: 'Board management',
    highlight: { number: 2600, summary: 'Board collections stay tidy when a board is deleted' }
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
    highlight: { number: 2710, summary: 'Offline pictures keep loading without an app restart' }
  },
  searchformyusername: {
    role: { name: 'First merged PR', line: 'Made sure folders still open the right board after a sync.' },
    focus: 'Board sync',
    highlight: { number: 2727, summary: 'Folders open the right board after a sync' }
  },
  'Yosr-Bejaoui': {
    role: { name: 'First merged PR', line: 'Made keyboard navigation skip greyed-out buttons.' },
    focus: 'Keyboard access',
    highlight: { number: 2729, summary: 'Keyboard navigation skips unavailable buttons' }
  },
  DeepakMeena77: {
    role: { name: 'First merged PR', line: 'Named the navigation buttons for screen readers and improved voice recording.' },
    focus: 'Accessibility and stability',
    highlight: { number: 2451, summary: 'Navigation buttons with names for screen readers' }
  },
  mdabydeen: {
    role: { name: 'First merged PR', line: 'Made sure a single-board backup imports, even if it links to a deleted board.' },
    focus: 'Board backups',
    highlight: { number: 2723, summary: 'Single-board backups import cleanly' }
  },
  'eddyflores100-lang': {
    role: { name: 'First merged PR', line: 'Gave the Scanning and Speech settings names that screen readers can use.' },
    focus: 'Accessibility',
    highlight: { number: 2733, summary: 'Scanning and Speech settings with names for screen readers' }
  },
  FawwazLawal: {
    role: { name: 'First merged PR', line: 'Made sure you can still choose which board a folder opens when the server is down.' },
    focus: 'Board loading',
    highlight: { number: 2734, summary: 'Choose a folder’s board from those saved on the device' }
  },
  'Abdullah-5603': {
    role: { name: 'First merged PR', line: 'Sorted out mobile exports for boards with names like “Home/Food”.' },
    focus: 'Mobile export',
    highlight: { number: 2756, summary: 'Export boards with names like “Home/Food” on mobile' }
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
    highlight: { number: 2341, kind: 'pr', summary: 'A proofread of 1,000 Japanese translations' }
  },
  // WCAG 2.1 AA audit: #2437-#2443. #2439 and #2443 are fixed.
  hectoritr: {
    role: { name: 'Accessibility', line: 'Audited the board view for accessibility and reported seven issues.' },
    focus: 'Accessibility',
    highlight: { number: 2439, kind: 'issue', summary: 'Keyboard focus you can see around the board' }
  },
  // Found #2755 (reported on #2751, fixed in #2756) and choosing the same import file twice (fixed in #2757).
  rafinskipg: {
    role: { name: 'Tester', line: 'Tested other people’s fixes and caught two more problems, both now fixed.' },
    focus: 'Testing',
    highlight: { number: 2755, kind: 'issue', summary: 'Mobile exports for boards with slashes or colons in their names' }
  },
  // ----- Proposals, reports, offers and comments. Lines say what the person did, without implying it was merged. -----
  '12somyasahu': {
    role: { name: 'Contributor', line: 'Proposed a one-word change so board sync carries on past a deleted board.' },
    highlight: { number: 2131, kind: 'pr', summary: 'Board sync carries on past a deleted board' }
  },
  Adarsha231: {
    role: { name: 'Contributor', line: 'Proposed naming tile sound files by their real audio format, with a test to check it.' },
    highlight: { number: 2376, kind: 'pr', summary: 'Tile sounds named by their real format' }
  },
  ahmadfadhil621: {
    role: { name: 'Translator', line: 'Volunteered to proofread Cboard’s Indonesian translation.' },
    highlight: { number: 89, kind: 'translation', summary: 'Proofreading the Indonesian translation' }
  },
  'ajinkya-nit': {
    role: { name: 'Contributor', line: 'Proposed a two-step sign-up with a few questions about who Cboard is for.' },
    highlight: { number: 2256, kind: 'pr', summary: 'A sign-up that asks who Cboard is for' }
  },
  AkhilVipparla: {
    role: { name: 'Contributor', line: 'Proposed reusing stored pictures, so boards do less work offline.' },
    highlight: { number: 2350, kind: 'pr', summary: 'Stored pictures loaded once and reused' }
  },
  alarizpe: {
    role: { name: 'Translator', line: 'Offered to improve the Spanish translation, and asked whether it should say “tú” or “usted”.' },
    highlight: { number: 89, kind: 'translation', summary: 'Improving the Spanish translation' }
  },
  Anandb71: {
    role: { name: 'Issue reporter', line: 'Suggested that Cboard follow your device’s region, so Portugal gets European Portuguese.' },
    highlight: { number: 2378, kind: 'issue', summary: 'A first language that follows the device’s region' }
  },
  Aniket000k: {
    role: { name: 'Contributor', line: 'Proposed a rewrite of the Export page in current React style, with updated tests.' },
    highlight: { number: 2192, kind: 'pr', summary: 'An Export page in current React style' }
  },
  'Auren-Innovation': {
    role: { name: 'Translator', line: 'Proposed 45 corrections to the Simplified Chinese translation, starting with the word for “board”.' },
    highlight: { number: 2236, kind: 'pr', summary: '45 corrections to the Simplified Chinese translation' }
  },
  AWEsome639: {
    role: { name: 'Community member', line: 'Shared a lesson from an 18-language app on checking translations automatically.' },
    highlight: { number: 2527, kind: 'comment', summary: 'Checking translations automatically' }
  },
  Baagheera: {
    role: { name: 'Contributor', line: 'Proposed keeping the real file type when a recorded tile sound is uploaded.' },
    highlight: { number: 2251, kind: 'pr', summary: 'Tile sounds keep their real file type' }
  },
  breitbarth: {
    role: { name: 'Issue reporter', line: 'Reported how greyed-out buttons respond to the keyboard, then handed the fix to @Yosr-Bejaoui.' },
    highlight: { number: 2680, kind: 'issue', summary: 'Keyboard behavior for greyed-out buttons' }
  },
  CannibalKush: {
    role: { name: 'Contributor', line: 'Proposed page-by-page boards for people who can’t easily swipe, with video demos.' },
    highlight: { number: 2346, kind: 'pr', summary: 'Boards you can page through without scrolling' }
  },
  chethu14hub: {
    role: { name: 'Community member', line: 'Offered to help Settings fit small screens, as a first open-source contribution.' },
    highlight: { number: 1827, kind: 'comment', summary: 'Settings on small screens' }
  },
  debkrm: {
    role: { name: 'Community member', line: 'Offered to build a simpler retry for board sync.' },
    highlight: { number: 2263, kind: 'comment', summary: 'A simpler retry for board sync' }
  },
  devbasilmartin: {
    role: { name: 'Contributor', line: 'Proposed a “Skip to board” link that takes keyboard users straight to the first tile.' },
    highlight: { number: 2452, kind: 'pr', summary: 'A “Skip to board” link for keyboard users' }
  },
  fallen76: {
    role: { name: 'Contributor', line: 'Proposed a place for Cboard Access in the communicator builder.' },
    highlight: { number: 2224, kind: 'pr', summary: 'A Cboard Access tab in the communicator builder' }
  },
  flaviomartil: {
    role: { name: 'Contributor', line: 'Proposed a row of basic and emergency phrases that stays in view as you scroll.' },
    highlight: { number: 2586, kind: 'pr', summary: 'Basic and emergency phrases always in view' }
  },
  'Ghalia-AbuNowar': {
    role: { name: 'Community member', line: 'Offered to help the guided tour point at the right tab.' },
    highlight: { number: 2368, kind: 'comment', summary: 'Guided tour highlights' }
  },
  giri256: {
    role: { name: 'Contributor', line: 'Proposed saving recorded tile sounds in the format they were recorded in.' },
    highlight: { number: 2275, kind: 'pr', summary: 'Tile sounds saved as recorded' }
  },
  givi588: {
    role: { name: 'Community member', line: 'Offered to help with screen-reader support, after building a Georgian AAC app.' },
    highlight: { number: 2442, kind: 'comment', summary: 'Screen-reader announcements for the output bar' }
  },
  goosfrabba: {
    role: { name: 'Contributor', line: 'Proposed syncing boards that were imported while signed out, and steadier focus on fixed boards.' },
    highlight: { number: 2265, kind: 'pr', summary: 'Sync for boards imported while signed out' }
  },
  gsel001: {
    role: { name: 'Contributor', line: 'Proposed attaching your own audio files to tiles, and kept improving it after review.' },
    highlight: { number: 2431, kind: 'pr', summary: 'Your own audio files on tiles' }
  },
  handyhermit: {
    role: { name: 'Contributor', line: 'Proposed an optional pause between taps, so a tile isn’t selected twice by accident.' },
    highlight: { number: 2089, kind: 'pr', summary: 'An optional pause between tile taps' }
  },
  hiSandog: {
    role: { name: 'Community member', line: 'Suggested how sync should treat a board deleted on another device, and how to test it.' },
    highlight: { number: 2259, kind: 'comment', summary: 'Sync and boards deleted elsewhere' }
  },
  jains99: {
    role: { name: 'Contributor', line: 'Proposed a fuller guide for AI coding agents that work on Cboard.' },
    highlight: { number: 2582, kind: 'pr', summary: 'A fuller guide for coding agents' }
  },
  jberon: {
    role: { name: 'Community member', line: 'Took on a clearer message for Community boards that can only be partly copied.' },
    highlight: { number: 2689, kind: 'comment', summary: 'A clearer message when a board is partly copied' }
  },
  johns70: {
    role: { name: 'Community member', line: 'Offered to add filtering to the board lists.' },
    highlight: { number: 2117, kind: 'issue', summary: 'An offer to add filters to the board lists' }
  },
  'jonathanwxh-cell': {
    role: { name: 'Contributor', line: 'Proposed five changes, from guided-tour highlights to steadier sync and symbol search on phones.' },
    highlight: { number: 2369, kind: 'pr', summary: 'Guided tours that point at the right setting' }
  },
  KashmirAwana: {
    role: { name: 'Community member', line: 'Weighed in on loading each stored picture only once.' },
    highlight: { number: 2348, kind: 'comment', summary: 'Reusing stored symbol pictures' }
  },
  Kui0s: {
    role: { name: 'Community member', line: 'Offered to plan simpler board navigation in small, tested steps.' },
    highlight: { number: 2352, kind: 'comment', summary: 'Simpler board navigation' }
  },
  'kumaranurag00748-byte': {
    role: { name: 'Community member', line: 'Offered to work on a new “add tile” dialog.' },
    highlight: { number: 1061, kind: 'comment', summary: 'A new “add tile” dialog' }
  },
  'kumarayush08740-rgb': {
    role: { name: 'Contributor', line: 'Proposed a way to bring the repeat-last-spoken shortcut to the Windows app, with a test.' },
    highlight: { number: 2695, kind: 'pr', summary: 'Repeat last spoken in the Windows app' }
  },
  lightcoloror: {
    role: { name: 'Contributor', line: 'Proposed turning text into symbols, so families can answer people with aphasia in pictures.' },
    highlight: { number: 2191, kind: 'pr', summary: 'Text into symbols, for the other side of the conversation' }
  },
  Luizz97: {
    role: { name: 'Contributor', line: 'Proposed tests for how a board decides when it needs to scroll.' },
    highlight: { number: 2387, kind: 'pr', summary: 'Tests for board scrolling' }
  },
  MatthiasK31: {
    role: { name: 'Contributor', line: 'Proposed tiles that stay easy to tap with larger iOS text, plus tests for loading voices.' },
    highlight: { number: 2158, kind: 'pr', summary: 'Tiles that stay easy to tap with larger iOS text' }
  },
  mixa2010: {
    role: { name: 'Contributor', line: 'Proposed keeping stored symbols ready in memory, so repeated ones load once.' },
    highlight: { number: 2381, kind: 'pr', summary: 'Repeated symbols load once' }
  },
  MrC8559: {
    role: { name: 'Translator', line: 'Checked Cboard’s Hungarian and volunteered to proofread it.' },
    highlight: { number: 89, kind: 'translation', summary: 'Proofreading the Hungarian translation' }
  },
  NandiniSingh0023: {
    role: { name: 'Community member', line: 'Set up Cboard locally and offered to improve printing, as a first contribution.' },
    highlight: { number: 2479, kind: 'comment', summary: 'Print ready again after a failed export' }
  },
  NginxL: {
    role: { name: 'Contributor', line: 'Proposed headings and landmarks to help screen-reader users move around Cboard Access.' },
    highlight: { number: 2469, kind: 'pr', summary: 'Headings and landmarks for Cboard Access' }
  },
  Nickalverst: {
    role: { name: 'Translator', line: 'Volunteered to proofread Cboard’s Brazilian Portuguese translation.' },
    highlight: { number: 89, kind: 'translation', summary: 'Proofreading the Brazilian Portuguese translation' }
  },
  ojplc: {
    role: { name: 'Contributor', line: 'Proposed keeping every board when an import shares IDs with boards you already have.' },
    highlight: { number: 2217, kind: 'pr', summary: 'Imports that keep every board' }
  },
  rustforrecess: {
    role: { name: 'Contributor', line: 'Proposed updated speech tests for ElevenLabs voices and refined them in review.' },
    highlight: { number: 2135, kind: 'pr', summary: 'Speech tests for ElevenLabs voices' }
  },
  sahithinalamothu: {
    role: { name: 'Contributor', line: 'Worked with fellow students on headings and landmarks for screen-reader users.' },
    highlight: { number: 2557, kind: 'pr', summary: 'Headings and landmarks for the board view' }
  },
  saisathwikpeddireddy: {
    role: { name: 'Contributor', line: 'Proposed moving the Export page to React hooks and updated its tests to match.' },
    highlight: { number: 2182, kind: 'pr', summary: 'React hooks for the Export page' }
  },
  shekar50: {
    role: { name: 'Contributor', line: 'Proposed a new order for the skin tone options in symbol search.' },
    highlight: { number: 2225, kind: 'pr', summary: 'A new order for skin tone options' }
  },
  Sumanth015: {
    role: { name: 'Contributor', line: 'Proposed a shorter version of the Export page’s code, with unused parts removed.' },
    highlight: { number: 2357, kind: 'pr', summary: 'A simpler Export page under the hood' }
  },
  thr1sha: {
    role: { name: 'Contributor', line: 'Proposed sending each board change to the server once instead of twice.' },
    highlight: { number: 2555, kind: 'pr', summary: 'Board changes sent once' }
  },
  TiagoSTdeLyra: {
    role: { name: 'Contributor', line: 'Proposed an optional tile border for PDF exports, with tests.' },
    highlight: { number: 2389, kind: 'pr', summary: 'Optional tile borders in PDF exports' }
  },
  udaysrisai: {
    role: { name: 'Contributor', line: 'Proposed a People screen that fits small phones.' },
    highlight: { number: 2356, kind: 'pr', summary: 'A People screen for small phones' }
  },
  vaishnavijha12: {
    role: { name: 'Contributor', line: 'Proposed keeping communication history on the device until it can be sent.' },
    highlight: { number: 2190, kind: 'pr', summary: 'Communication history that waits for a connection' }
  },
  Vanshikakhiyani: {
    role: { name: 'Community member', line: 'Offered to modernize the Export page’s code.' },
    highlight: { number: 2150, kind: 'comment', summary: 'Modernizing the Export page' }
  },
  vuloc080611: {
    role: { name: 'Contributor', line: 'Proposed taking first-time visitors straight to a board when they close the sign-in screen.' },
    highlight: { number: 2728, kind: 'pr', summary: 'From the sign-in screen straight to a board' }
  },
  'yucheng-du': {
    role: { name: 'Community member', line: 'Tracked down the cause of an off-target highlight in the guided tour.' },
    highlight: { number: 2368, kind: 'comment', summary: 'Guided tour highlights' }
  },
  zigzagdev: {
    role: { name: 'Translator', line: 'Read through Cboard’s Japanese and offered to proofread it.' },
    highlight: { number: 2383, kind: 'issue', summary: 'Proofreading the Japanese translation' }
  }
};
