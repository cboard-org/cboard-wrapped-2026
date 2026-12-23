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
 *              portrait. Write a short credit under the name for anyone reading the recap.
 *              A single linked example can support a broader summary of the year.
 *   focus:     short topic for the maintainer list and the public dataset
 *   highlight: { number, summary } a merged PR; title, URL and date are filled in from GitHub data.
 *              Anything else must name its kind: 'pr' (not merged; open or closed is read from
 *              GitHub), 'issue', 'comment' or 'translation'.
 *              Those link to the first comment on the thread unless commentId selects a later update.
 *   stats:     optional [{ num, label }] replacing the automatic numbers (max 4)
 *
 * Code reviews count only reviews of other people's PRs (replies on your own PR are not reviews).
 * Stats are distinct achievements, not filler: no count of 1 other than a merged PR,
 * no subset that repeats the highlight, no totals the person shares with others.
 * Grouped counts (e.g. "PRs strengthening tests") list their PRs in a comment so they can be re-checked.
 */

export const RECAP_CURATED = {
  shayc: {
    // First merges credited to shayc by GitHub mergedBy on 21 of the 24 first pull requests.
    role: { name: 'Maintainer', line: 'Overhauled Cboard’s tests, improved board backups and merged 21 contributors’ first pull requests.' },
    focus: 'testing, board backups and contributor support',
    highlight: { number: 2667, summary: 'Restoring the right picture to each tile' },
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
    role: { name: 'Sync lead', line: 'Helped sync boards across devices and built a dashboard to manage them in one place.' },
    focus: 'board sync, storage and the dashboard',
    highlight: { number: 2114, summary: 'Boards that follow you across devices' },
    stats: [
      { num: '51', label: 'PRs merged' },
      // Issues closed by these PRs
      { num: '28', label: 'Issues resolved' },
      { num: '31', label: 'Code reviews' }
    ]
  },
  martinbedouret: {
    role: { name: 'Access', line: 'Turned a blink into a way to choose a word and published eight Cboard releases.' },
    focus: 'accessibility and installed apps',
    highlight: { number: 2330, summary: 'Blink to select a symbol' },
    stats: [
      { num: '20', label: 'PRs merged' },
      { num: '3', label: 'Code reviews' }
    ]
  },
  magush27: {
    role: { name: 'Sync & safety', line: 'Made it easier to see when boards are syncing and added a PIN to protect edits.' },
    focus: 'sync and caregiver tools',
    highlight: { number: 2101, summary: 'A way to see when board changes are still waiting to sync' },
    stats: [
      { num: '15', label: 'PRs merged' },
      { num: '18', label: 'Code reviews' }
    ]
  },
  tomivm: {
    role: { name: 'Sync architecture', line: 'Helped design board sync and added Cboard Symbols as a fourth picture library.' },
    focus: 'sync architecture and symbols',
    // Merged into the sync branch that shipped through #2114.
    highlight: { number: 2120, summary: 'Tracking which boards need to sync' },
    stats: [
      { num: '13', label: 'PRs merged' },
      { num: '25', label: 'Code reviews' }
    ]
  },
  eturino: {
    role: { name: 'First merged PR', line: 'Asked for offline support for Global Symbols, then built it with @RodriSanchez1.' },
    focus: 'offline symbols',
    highlight: { number: 2244, summary: 'Global Symbols available offline' }
  },
  MikeFTV: {
    role: { name: 'First merged PR', line: 'Protected saved boards on devices that take longer to load them.' },
    focus: 'saving and storage',
    highlight: { number: 2581, summary: 'Keeping saved boards intact during a slow start' }
  },
  'pando-b': {
    role: { name: 'First merged PR', line: 'Kept people signed in to Cboard when a voice service was unavailable.' },
    focus: 'sign-in',
    highlight: { number: 2585, summary: 'Staying signed in across voice requests' }
  },
  emjlinn: {
    role: { name: 'First merged PR', line: 'Gave each export option its own button for one board or all boards.' },
    focus: 'board export',
    highlight: { number: 2149, summary: 'A clearer choice between one board and all boards' }
  },
  ctalegre: {
    role: { name: 'First merged PR', line: 'Brought dark mode to Cboard’s guided tours.' },
    focus: 'guided tours',
    highlight: { number: 2435, summary: 'Dark mode for the guided tour' }
  },
  '1sh22': {
    role: { name: 'New contributor', line: 'Improved symbol imports and made it easier to move between tiles with the arrow keys.' },
    focus: 'keyboard navigation and symbol imports',
    highlight: { number: 2603, summary: 'Arrow keys that work on the board and in text fields' }
  },
  TafsirFaiyaz: {
    role: { name: 'First merged PR', line: 'Made the language download dialog easier to use with a keyboard or screen reader.' },
    focus: 'accessibility',
    highlight: { number: 2583, summary: 'Keyboard and screen reader access in the language dialog' }
  },
  Cat441: {
    role: { name: 'New contributor', line: 'Made printing and uploading recorded sounds more reliable.' },
    focus: 'printing and tile sounds',
    highlight: { number: 2611, summary: 'An easier way to retry printing' }
  },
  'Subhadip-Paul2006': {
    role: { name: 'First merged PR', line: 'Improved sync status and made it easier to see which button has keyboard focus.' },
    focus: 'sync and project health',
    highlight: { number: 2610, summary: 'Sync status after a restart' }
  },
  Basheer009: {
    role: { name: 'First merged PR', line: 'Proofread Cboard’s Arabic and moved the × on pictures for right-to-left readers.' },
    focus: 'Arabic and right-to-left languages',
    highlight: { number: 2388, summary: 'An × that sits on the correct corner of the picture' }
  },
  kalongol: {
    role: { name: 'First merged PR', line: 'Added a check that a file contains a board before Cboard imports it.' },
    focus: 'board import',
    highlight: { number: 2472, summary: 'Checking board files before import' }
  },
  jay23606: {
    role: { name: 'First merged PR', line: 'Made it possible to bring back a featured board after deleting a copy.' },
    focus: 'board management',
    highlight: { number: 2600, summary: 'Opening a featured board again after deleting a copy' }
  },
  'Puneet-S16': {
    role: { name: 'First merged PR', line: 'Protected the privacy of searches in two symbol libraries.' },
    focus: 'privacy',
    highlight: { number: 2693, summary: 'More privacy for symbol searches' }
  },
  'pranaykhodade1922-dot': {
    role: { name: 'First merged PR', line: 'Made Ctrl+Y repeat the last spoken message on Windows.' },
    focus: 'Windows app',
    highlight: { number: 2694, summary: 'Repeat a message with Ctrl+Y' }
  },
  slvs26: {
    role: { name: 'First merged PR', line: 'Kept empty boards in backups and made sure every tile prints.' },
    focus: 'board export and printing',
    highlight: { number: 2698, summary: 'Backups that keep empty boards and their links' }
  },
  lkienkle11: {
    role: { name: 'First merged PR', line: 'Made offline pictures load more reliably and kept copied boards independent of the originals.' },
    focus: 'offline pictures',
    highlight: { number: 2710, summary: 'Automatic access to saved pictures offline' }
  },
  searchformyusername: {
    role: { name: 'First merged PR', line: 'Kept folders linked to the right boards after a sync.' },
    focus: 'board sync',
    highlight: { number: 2727, summary: 'A test that follows both folder links after syncing' }
  },
  'Yosr-Bejaoui': {
    role: { name: 'First merged PR', line: 'Made the Tab key skip disabled buttons after @breitbarth spotted the issue.' },
    focus: 'keyboard access',
    highlight: { number: 2729, summary: 'Tab skips greyed-out navigation buttons' }
  },
  DeepakMeena77: {
    role: { name: 'New contributor', line: 'Improved voice recording and gave four buttons spoken labels like “Go back” and “Scroll up.”' },
    focus: 'accessibility and stability',
    highlight: { number: 2451, summary: 'Four navigation buttons with spoken labels' }
  },
  mdabydeen: {
    role: { name: 'First merged PR', line: 'Made it possible to restore a board even if a folder links to a deleted one.' },
    focus: 'board backups',
    highlight: { number: 2723, summary: 'Restoring a single board from a backup' }
  },
  'eddyflores100-lang': {
    role: { name: 'First merged PR', line: 'Added screen reader labels to eight speech and scanning controls.' },
    focus: 'accessibility',
    highlight: { number: 2733, summary: 'Names for three checkboxes and five sliders' }
  },
  FawwazLawal: {
    role: { name: 'First merged PR', line: 'Made it possible to choose which board a folder opens, even offline.' },
    focus: 'board loading',
    highlight: { number: 2734, summary: 'Choosing a folder’s destination from boards on the device' }
  },
  'Abdullah-5603': {
    role: { name: 'First merged PR', line: 'Made sure “Home/Food” and “School/Food” each get their own backup.' },
    focus: 'mobile export',
    highlight: { number: 2756, summary: 'Separate backups for boards with slashes in their names' }
  },
  'peteti-avinash': {
    role: { name: 'First merged PR', line: 'Made it easier to retry a board import with the same file.' },
    focus: 'board import',
    highlight: { number: 2757, summary: 'A second try with the same file' }
  },
  // Co-authors of #2667; their own PRs (#2430, #2434) were closed because it carries their work.
  paytida: {
    role: { name: 'Co-author', line: 'Helped restore the right picture to each tile in older backups.' },
    focus: 'board backups',
    highlight: { number: 2667, summary: 'Recovering pictures from older backups' }
  },
  yasiraj: {
    role: { name: 'Co-author', line: 'Kept both photos in a backup even when two tiles have the same name.' },
    focus: 'board backups',
    highlight: { number: 2667, summary: 'Different photos for tiles with the same label' }
  },
  // Their Nov 13 update on #89: full Italian pass done, over 5,000 strings corrected.
  mrCabez: {
    role: { name: 'Translator', line: 'Proofread Cboard’s Italian translation, making over 5,000 corrections.' },
    focus: 'Italian translation',
    highlight: { number: 89, kind: 'translation', commentId: 6849028375, summary: 'The same Italian terms on the board and in the guide' }
  },
  // #2341 covers items 1-1000; it was closed because the file was uploaded to Crowdin instead.
  'tasu-tasuku': {
    role: { name: 'Translator', line: 'Reviewed 1,000 Japanese translations in batches of 100 so others could follow along.' },
    focus: 'Japanese translation',
    highlight: { number: 2341, kind: 'pr', summary: 'Japanese corrections shared with the translation team' }
  },
  // WCAG 2.1 AA audit: #2437-#2443. #2439 and #2443 are fixed.
  hectoritr: {
    role: { name: 'Accessibility', line: 'Audited board accessibility, from keyboard navigation to what screen readers announce.' },
    focus: 'accessibility',
    highlight: { number: 2443, kind: 'issue', summary: 'Screen reader labels for four navigation buttons' }
  },
  // Found #2755 (reported on #2751, fixed in #2756) and choosing the same import file twice (fixed in #2757).
  rafinskipg: {
    role: { name: 'Tester', line: 'Caught two backup issues and tested both fixes, from saving boards to restoring them.' },
    focus: 'testing',
    highlight: { number: 2751, kind: 'comment', summary: 'Testing separate backups for similarly named boards' }
  },
  // ----- Proposals, reports, offers and comments. Lines say what the person did, without implying it was merged. -----
  '12somyasahu': {
    role: { name: 'Contributor', line: 'Proposed a one-word change to keep other boards syncing after a deletion.' },
    highlight: { number: 2131, kind: 'pr', summary: 'One word to keep the rest of the boards syncing' }
  },
  Adarsha231: {
    role: { name: 'Contributor', line: 'Wrote a test to check that WebM recordings keep their file type.' },
    highlight: { number: 2376, kind: 'pr', summary: 'A test for WebM recordings' }
  },
  ahmadfadhil621: {
    role: { name: 'Translator', line: 'Volunteered to proofread Cboard’s Indonesian translation.' },
    highlight: { number: 89, kind: 'translation', summary: 'An offer to review Cboard in Indonesian' }
  },
  'ajinkya-nit': {
    role: { name: 'Contributor', line: 'Proposed a two-step sign-up to tailor Cboard to the person using it.' },
    highlight: { number: 2256, kind: 'pr', summary: 'A sign-up that asks who Cboard is for' }
  },
  AkhilVipparla: {
    role: { name: 'Contributor', line: 'Found a way to load a picture once and reuse it across a board.' },
    highlight: { number: 2350, kind: 'pr', summary: 'Stored pictures loaded once and reused' }
  },
  alarizpe: {
    role: { name: 'Translator', line: 'Asked whether Cboard should say “tú” or “usted” in Spanish.' },
    highlight: { number: 89, kind: 'translation', summary: 'A friendlier way to say “you” in Spanish' }
  },
  Anandb71: {
    role: { name: 'Issue reporter', line: 'Suggested matching Cboard’s language to the region set on the device.' },
    highlight: { number: 2378, kind: 'issue', summary: 'Matching the language and region on a device' }
  },
  Aniket000k: {
    role: { name: 'Contributor', line: 'Proposed a simpler way to build the Export page and updated its tests.' },
    highlight: { number: 2192, kind: 'pr', summary: 'A React update for the Export page' }
  },
  'Auren-Innovation': {
    role: { name: 'Translator', line: 'Suggested clearer Chinese terms for boards, tiles and communicators.' },
    highlight: { number: 2236, kind: 'pr', summary: 'A proposal to use the word for a communication panel' }
  },
  AWEsome639: {
    role: { name: 'Community member', line: 'Shared a way to check translations, drawing on experience with an app in 18 languages.' },
    highlight: { number: 2527, kind: 'comment', summary: 'A simpler way to catch missing translations' }
  },
  Baagheera: {
    role: { name: 'Contributor', line: 'Tested a way to match each recording’s filename to its audio format.' },
    highlight: { number: 2251, kind: 'pr', summary: 'The right file extension for a recording' }
  },
  breitbarth: {
    role: { name: 'Issue reporter', line: 'Showed how keyboard users could reach Back without stopping on a disabled button.' },
    highlight: { number: 2680, kind: 'issue', summary: 'Keyboard navigation for disabled buttons' }
  },
  CannibalKush: {
    role: { name: 'Contributor', line: 'Made three demos showing how to reach every picture without swiping.' },
    highlight: { number: 2346, kind: 'pr', summary: 'Next and Previous buttons for a long board' }
  },
  chethu14hub: {
    role: { name: 'Community member', line: 'Offered to help the Settings screen fit smaller phones.' },
    highlight: { number: 1827, kind: 'comment', summary: 'Making room for the sign-in button' }
  },
  debkrm: {
    role: { name: 'Community member', line: 'Offered to simplify how Cboard retries a sync.' },
    highlight: { number: 2263, kind: 'comment', summary: 'A simpler retry for board sync' }
  },
  devbasilmartin: {
    role: { name: 'Contributor', line: 'Proposed a “Skip to board” link so keyboard users could go straight to the first tile.' },
    highlight: { number: 2452, kind: 'pr', summary: 'A “Skip to board” link for keyboard users' }
  },
  fallen76: {
    role: { name: 'Contributor', line: 'Suggested giving Cboard Access its own tab in the board builder.' },
    highlight: { number: 2224, kind: 'pr', summary: 'A Cboard Access tab in the communicator builder' }
  },
  flaviomartil: {
    role: { name: 'Contributor', line: 'Proposed keeping essential phrases in view as the board scrolls.' },
    highlight: { number: 2586, kind: 'pr', summary: 'Basic and emergency phrases always in view' }
  },
  'Ghalia-AbuNowar': {
    role: { name: 'Community member', line: 'Offered to help the guided tour point at the right tab.' },
    highlight: { number: 2368, kind: 'comment', summary: 'A closer look at the guided tour' }
  },
  giri256: {
    role: { name: 'Contributor', line: 'Proposed saving voice clips in the format they were recorded in.' },
    highlight: { number: 2275, kind: 'pr', summary: 'Tile sounds saved as recorded' }
  },
  givi588: {
    role: { name: 'Community member', line: 'Offered to check that VoiceOver and Cboard wouldn’t say the same thing twice.' },
    highlight: { number: 2442, kind: 'comment', summary: 'A check on how VoiceOver and Cboard work together' }
  },
  goosfrabba: {
    role: { name: 'Contributor', line: 'Proposed syncing boards imported before sign-in.' },
    highlight: { number: 2265, kind: 'pr', summary: 'Sync for boards imported while signed out' }
  },
  gsel001: {
    role: { name: 'Contributor', line: 'Built a prototype for adding prerecorded sounds to tiles.' },
    highlight: { number: 2431, kind: 'pr', summary: 'A recording that plays on the first tap offline' }
  },
  handyhermit: {
    role: { name: 'Contributor', line: 'Proposed a short pause between taps to avoid repeating a word by accident.' },
    highlight: { number: 2089, kind: 'pr', summary: 'An optional pause between tile taps' }
  },
  hiSandog: {
    role: { name: 'Community member', line: 'Suggested a test for edits on one device when a board is deleted on another.' },
    highlight: { number: 2259, kind: 'comment', summary: 'Two devices, one deleted board' }
  },
  jains99: {
    role: { name: 'Contributor', line: 'Drafted a guide to help coding assistants follow the team’s conventions.' },
    highlight: { number: 2582, kind: 'pr', summary: 'A proposed checklist for coding tools' }
  },
  jberon: {
    role: { name: 'Community member', line: 'Offered to make it clear which folders were left out of a board copy.' },
    highlight: { number: 2689, kind: 'comment', summary: 'A warning when some folders don’t copy' }
  },
  johns70: {
    role: { name: 'Community member', line: 'Offered to help people find a board in a long list.' },
    highlight: { number: 2117, kind: 'issue', summary: 'Filters for the public board list' }
  },
  'jonathanwxh-cell': {
    role: { name: 'Contributor', line: 'Proposed improvements to guided tours, board sync and picture search on phones.' },
    highlight: { number: 2369, kind: 'pr', summary: 'A spotlight that points to Language settings' }
  },
  KashmirAwana: {
    role: { name: 'Community member', line: 'Suggested checking how much work Cboard could save by loading each picture once.' },
    highlight: { number: 2348, kind: 'comment', summary: 'Fewer trips to storage for the same picture' }
  },
  Kui0s: {
    role: { name: 'Community member', line: 'Outlined how to test the Back button across nested folders.' },
    highlight: { number: 2352, kind: 'comment', summary: 'A test plan for navigating between boards' }
  },
  'kumaranurag00748-byte': {
    role: { name: 'Community member', line: 'Offered to work on the window for adding a tile.' },
    highlight: { number: 1061, kind: 'comment', summary: 'An offer to work on adding tiles' }
  },
  'kumarayush08740-rgb': {
    role: { name: 'Contributor', line: 'Proposed a way to repeat the last message on Windows without retyping it.' },
    highlight: { number: 2695, kind: 'pr', summary: 'A test for repeating the last message' }
  },
  lightcoloror: {
    role: { name: 'Contributor', line: 'Proposed turning typed replies into symbols so both people could speak in pictures.' },
    highlight: { number: 2191, kind: 'pr', summary: 'Pictures for both sides of a conversation' }
  },
  Luizz97: {
    role: { name: 'Contributor', line: 'Wrote tests for when a board needs room to scroll.' },
    highlight: { number: 2387, kind: 'pr', summary: 'Tests for board scrolling' }
  },
  MatthiasK31: {
    role: { name: 'Contributor', line: 'Worked on keeping tiles easy to tap with larger text on iPhones.' },
    highlight: { number: 2158, kind: 'pr', summary: 'Larger text and accurate taps on iOS' }
  },
  mixa2010: {
    role: { name: 'Contributor', line: 'Proposed letting several tiles share a single copy of a picture in memory.' },
    highlight: { number: 2381, kind: 'pr', summary: 'Repeated symbols load once' }
  },
  MrC8559: {
    role: { name: 'Translator', line: 'Checked Cboard’s Hungarian vocabulary and offered to proofread the translation.' },
    highlight: { number: 89, kind: 'translation', summary: 'An offer to review Hungarian vocabulary' }
  },
  NandiniSingh0023: {
    role: { name: 'Community member', line: 'Set up Cboard and offered to help people retry a print job.' },
    highlight: { number: 2479, kind: 'comment', summary: 'A plan to test printing after an error' }
  },
  NginxL: {
    role: { name: 'Contributor', line: 'Proposed headings to help screen reader users move around Cboard Access.' },
    highlight: { number: 2469, kind: 'pr', summary: 'Headings and landmarks for Cboard Access' }
  },
  Nickalverst: {
    role: { name: 'Translator', line: 'Volunteered to proofread Cboard’s Brazilian Portuguese translation.' },
    highlight: { number: 89, kind: 'translation', summary: 'An offer to review Brazilian Portuguese' }
  },
  ojplc: {
    role: { name: 'Contributor', line: 'Worked out how to keep both boards when an import shares an existing board’s ID.' },
    highlight: { number: 2217, kind: 'pr', summary: 'Keeping boards that share an ID' }
  },
  rustforrecess: {
    role: { name: 'Contributor', line: 'Refined tests for ElevenLabs voices with feedback from the team.' },
    highlight: { number: 2135, kind: 'pr', summary: 'A proposed update to voice tests' }
  },
  sahithinalamothu: {
    role: { name: 'Contributor', line: 'Teamed up with classmates to make boards easier to navigate with a screen reader.' },
    highlight: { number: 2557, kind: 'pr', summary: 'Headings and a name for the selected pictures' }
  },
  saisathwikpeddireddy: {
    role: { name: 'Contributor', line: 'Wrote tests that use the Export buttons the way a person would.' },
    highlight: { number: 2182, kind: 'pr', summary: 'Tests for the Export page’s controls' }
  },
  shekar50: {
    role: { name: 'Contributor', line: 'Proposed a new order for the skin tone options in symbol search.' },
    highlight: { number: 2225, kind: 'pr', summary: 'A new order for skin tone options' }
  },
  Sumanth015: {
    role: { name: 'Contributor', line: 'Proposed a simpler Export page by removing unused menu code.' },
    highlight: { number: 2357, kind: 'pr', summary: 'A simpler Export page under the hood' }
  },
  thr1sha: {
    role: { name: 'Contributor', line: 'Found a way to send each board change to the server just once.' },
    highlight: { number: 2555, kind: 'pr', summary: 'One request per board change' }
  },
  TiagoSTdeLyra: {
    role: { name: 'Contributor', line: 'Proposed a border to make white tiles easier to see on printed boards.' },
    highlight: { number: 2389, kind: 'pr', summary: 'An outline for tiles in PDF exports' }
  },
  udaysrisai: {
    role: { name: 'Contributor', line: 'Proposed a layout for the People screen that fits small phones.' },
    highlight: { number: 2356, kind: 'pr', summary: 'A People screen for small phones' }
  },
  vaishnavijha12: {
    role: { name: 'Contributor', line: 'Explored how to save communication history offline and sync it later.' },
    highlight: { number: 2190, kind: 'pr', summary: 'A proposed queue for offline activity' }
  },
  Vanshikakhiyani: {
    role: { name: 'Community member', line: 'Outlined a simpler way to build the Export page.' },
    highlight: { number: 2150, kind: 'comment', summary: 'A plan to simplify the Export page' }
  },
  vuloc080611: {
    role: { name: 'Contributor', line: 'Proposed taking new visitors straight to a board if they skip sign-in.' },
    highlight: { number: 2728, kind: 'pr', summary: 'A first visit that goes straight to a board' }
  },
  'yucheng-du': {
    role: { name: 'Community member', line: 'Tracked down why the guided tour’s spotlight missed the Boards tab.' },
    highlight: { number: 2368, kind: 'comment', summary: 'A more precise spotlight for the guided tour' }
  },
  zigzagdev: {
    role: { name: 'Translator', line: 'Reviewed Cboard’s Japanese and offered to proofread the translation.' },
    highlight: { number: 2383, kind: 'issue', summary: 'An offer to proofread Cboard in Japanese' }
  }
};
