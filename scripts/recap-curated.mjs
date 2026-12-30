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
 *   story:     optional { title, body } for a specific moment in the highlighted thread.
 *              Mention collaborators by their exact public handle to link their recaps.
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
    // First merges credited to shayc by GitHub mergedBy on 26 of the 29 first pull requests.
    role: { name: 'Maintainer', line: 'Overhauled Cboard’s tests, improved board backups and merged 26 contributors’ first pull requests.' },
    story: {
      title: 'Two tiles called “Hi”',
      body: 'In a backup test, both tiles say “Hi” but have different photos. @shayc combined work by @paytida and @yasiraj so each photo stays with its tile.'
    },
    focus: 'testing, board backups and contributor support',
    highlight: { number: 2667, summary: 'Restoring the right picture to each tile' },
    stats: [
      { num: '162', label: 'PRs merged' },
      // Test-suite PRs: 2556 2564 2567 2568 2570 2571 2572 2574 2575 2576 2577 2578 2580 2607 2609 2614 2615 2620
      // 2621 2622 2623 2624 2625 2627 2628 2629 2630 2631 2632 2633 2634 2635 2649 2650 2652 2654
      // 2713 2747 2752 2774 2777 2778
      { num: '42', label: 'PRs strengthening tests' },
      { num: '37', label: 'Code reviews' }
    ]
  },
  RodriSanchez1: {
    role: { name: 'Sync lead', line: 'Helped sync boards across devices and built a dashboard to manage them in one place.' },
    story: {
      title: 'From one device to another',
      body: 'In April, @RodriSanchez1 brought together @tomivm’s work tracking board edits and @magush27’s button for checking sync progress.'
    },
    focus: 'board sync, storage and the dashboard',
    highlight: { number: 2114, summary: 'Boards that follow you across devices' },
    stats: [
      { num: '53', label: 'PRs merged' },
      // Issues closed by these PRs
      { num: '28', label: 'Issues resolved' },
      { num: '32', label: 'Code reviews' }
    ]
  },
  martinbedouret: {
    role: { name: 'Access', line: 'Turned a blink into a way to choose a word and published eight Cboard releases.' },
    story: {
      title: 'Half a second',
      body: 'A quick blink goes unnoticed. Hold it for half a second and Cboard selects a tile. @martinbedouret let each person choose how long to hold it.'
    },
    focus: 'accessibility and installed apps',
    highlight: { number: 2330, summary: 'Blink to select a symbol' },
    stats: [
      { num: '20', label: 'PRs merged' },
      { num: '3', label: 'Code reviews' }
    ]
  },
  magush27: {
    role: { name: 'Sync & safety', line: 'Made it easier to see when boards are syncing and added a PIN to protect edits.' },
    story: {
      title: 'Offline, or still saving?',
      body: '@magush27 and @RodriSanchez1 worked out how one small button could tell people whether their latest edits were waiting to sync.'
    },
    focus: 'sync and caregiver tools',
    highlight: { number: 2101, summary: 'A way to see when board changes are still waiting to sync' },
    stats: [
      { num: '15', label: 'PRs merged' },
      { num: '18', label: 'Code reviews' }
    ]
  },
  tomivm: {
    role: { name: 'Sync architecture', line: 'Helped design board sync and added Cboard Symbols as a fourth picture library.' },
    story: {
      title: 'Which boards need to sync?',
      body: '@tomivm separated the record of pending edits from the boards themselves. That change went into the April sync update led by @RodriSanchez1.'
    },
    focus: 'sync architecture and symbols',
    // Merged into the sync branch that shipped through #2114.
    highlight: { number: 2120, summary: 'Tracking which boards need to sync' },
    stats: [
      { num: '21', label: 'PRs merged' },
      { num: '25', label: 'Code reviews' }
    ]
  },
  eturino: {
    role: { name: 'First merged PR', line: 'Asked for offline support for Global Symbols, then built it with @RodriSanchez1.' },
    story: {
      title: 'One day in June',
      body: 'On June 28, @eturino asked for Global Symbols to work offline and submitted a fix. By September, Cboard could save the pictures on the device.'
    },
    focus: 'offline symbols',
    highlight: { number: 2244, summary: 'Global Symbols available offline' }
  },
  MikeFTV: {
    role: { name: 'First merged PR', line: 'Protected saved boards on devices that take longer to load them.' },
    story: {
      title: 'A little more time',
      body: '@MikeFTV gave slower devices more time to load saved boards safely.'
    },
    focus: 'saving and storage',
    highlight: { number: 2581, summary: 'Keeping saved boards intact during a slow start' }
  },
  'pando-b': {
    role: { name: 'First merged PR', line: 'Kept people signed in to Cboard when a voice service was unavailable.' },
    story: {
      title: 'One app, two services',
      body: 'If a voice service turns down a request, should Cboard ask you to sign in again? @pando-b made Cboard check which service sent the reply.'
    },
    focus: 'sign-in',
    highlight: { number: 2585, summary: 'Staying signed in across voice requests' }
  },
  emjlinn: {
    role: { name: 'First merged PR', line: 'Gave each export option its own button for one board or all boards.' },
    story: {
      title: 'One board or all of them?',
      body: '@RodriSanchez1 asked for a clearer choice on the Export screen. Three days later, @emjlinn’s first Cboard pull request gave each option its own button.'
    },
    focus: 'board export',
    highlight: { number: 2149, summary: 'A clearer choice between one board and all boards' }
  },
  ctalegre: {
    role: { name: 'First merged PR', line: 'Brought dark mode to Cboard’s guided tours.' },
    story: {
      title: 'A five-year-old request',
      body: 'In 2021, @tomivm asked for dark mode in the guided tour. In November, @ctalegre’s first Cboard pull request made it happen.'
    },
    focus: 'guided tours',
    highlight: { number: 2435, summary: 'Dark mode for the guided tour' }
  },
  '1sh22': {
    role: { name: 'New contributor', line: 'Improved symbol imports and made it easier to move between tiles with the arrow keys.' },
    story: {
      title: 'One key, two jobs',
      body: 'On a board, the arrow keys move between tiles. In a text field, they move the cursor. @1sh22 made sure the keys follow the focus.'
    },
    focus: 'keyboard navigation and symbol imports',
    highlight: { number: 2603, summary: 'Arrow keys that work on the board and in text fields' }
  },
  TafsirFaiyaz: {
    role: { name: 'First merged PR', line: 'Made the language download dialog easier to use with a keyboard or screen reader.' },
    story: {
      title: 'One dialog, two fixes',
      body: '@TafsirFaiyaz made Escape close the language dialog and gave screen readers its title. Both changes came from a report by @shayc.'
    },
    focus: 'accessibility',
    highlight: { number: 2583, summary: 'Keyboard and screen reader access in the language dialog' }
  },
  Cat441: {
    role: { name: 'New contributor', line: 'Made printing and uploading recorded sounds more reliable.' },
    story: {
      title: 'A second try at printing',
      body: '@shayc asked for a way to retry a print job. @Cat441 made the Print button ready for another click if the first attempt fails.'
    },
    focus: 'printing and tile sounds',
    highlight: { number: 2611, summary: 'An easier way to retry printing' }
  },
  'Subhadip-Paul2006': {
    role: { name: 'First merged PR', line: 'Improved sync status and made it easier to see which button has keyboard focus.' },
    story: {
      title: 'Picking up after a restart',
      body: '@MikeFTV protected saved boards. Working from the same report, @Subhadip-Paul2006 made sure the sync button reflects what’s still pending.'
    },
    focus: 'sync and project health',
    highlight: { number: 2610, summary: 'Sync status after a restart' }
  },
  Basheer009: {
    role: { name: 'First merged PR', line: 'Proofread Cboard’s Arabic and moved the × on pictures for right-to-left readers.' },
    story: {
      title: 'Which corner gets the ×?',
      body: '@RodriSanchez1 raised the question in 2023. @Basheer009 moved the remove button to the left for right-to-left languages like Arabic.'
    },
    focus: 'Arabic and right-to-left languages',
    highlight: { number: 2388, summary: 'An × that sits on the correct corner of the picture' }
  },
  kalongol: {
    role: { name: 'First merged PR', line: 'Added a check that a file contains a board before Cboard imports it.' },
    story: {
      title: 'What counts as a board?',
      body: '@kalongol filed a report and opened a fix the same day. It checks the file before adding a new board to the collection.'
    },
    focus: 'board import',
    highlight: { number: 2472, summary: 'Checking board files before import' }
  },
  jay23606: {
    role: { name: 'First merged PR', line: 'Made it possible to bring back a featured board after deleting a copy.' },
    story: {
      title: 'Room for a fresh copy',
      body: '@jay23606 found that a deleted board still had an entry on a second list. Clearing it meant you could start over with a fresh copy.'
    },
    focus: 'board management',
    highlight: { number: 2600, summary: 'Opening a featured board again after deleting a copy' }
  },
  'Puneet-S16': {
    role: { name: 'First merged PR', line: 'Added safeguards to keep symbol searches out of diagnostic logs.' },
    story: {
      title: 'Following a search',
      body: 'A search term can turn up in a web address and again in an error message. @Puneet-S16 tested both places to keep the words people type out of diagnostic logs.'
    },
    focus: 'privacy',
    highlight: { number: 2693, summary: 'Keeping search terms out of diagnostic logs' }
  },
  'pranaykhodade1922-dot': {
    role: { name: 'First merged PR', line: 'Made Ctrl+Y repeat the last spoken tile in Cboard for Windows.' },
    story: {
      title: 'Two ways to say it again',
      body: 'On Windows, Ctrl+Y and Ctrl+Shift+Z both repeat the last spoken tile. @pranaykhodade1922-dot fixed both shortcuts in one go.'
    },
    focus: 'Windows app',
    highlight: { number: 2694, summary: 'Repeat the last spoken tile with Ctrl+Y' }
  },
  slvs26: {
    role: { name: 'First merged PR', line: 'Improved PDF printing for imported boards and preserved empty boards in backups.' },
    story: {
      title: 'Even an empty board has a job',
      body: 'A folder can point to a board before anyone adds a tile. @slvs26 kept that board in the backup so the folder still leads somewhere.'
    },
    focus: 'board export and printing',
    highlight: { number: 2698, summary: 'Backups that keep empty boards and their links' }
  },
  lkienkle11: {
    role: { name: 'New contributor', line: 'Made it possible to clone a board from My Boards and helped offline pictures load more reliably.' },
    story: {
      title: 'Which way is Home?',
      body: 'When someone copies a board, where should the folders on Home lead? @lkienkle11 kept them pointing to the original and gave the copy its own links.'
    },
    focus: 'board copying and offline pictures',
    highlight: { number: 2765, summary: 'Cloning a board and its folders from My Boards' }
  },
  searchformyusername: {
    role: { name: 'First merged PR', line: 'Kept folders linked to the right boards after a sync.' },
    story: {
      title: 'Two folders on Home',
      body: '@searchformyusername put two folders on a test board. After a sync, one still had to open Animals and the other had to open Words.'
    },
    focus: 'board sync',
    highlight: { number: 2727, summary: 'A test that follows both folder links after syncing' }
  },
  'Yosr-Bejaoui': {
    role: { name: 'First merged PR', line: 'Made the Tab key skip disabled buttons after @breitbarth spotted the issue.' },
    story: {
      title: 'Holding down Space',
      body: '@Yosr-Bejaoui tested a detail from @breitbarth’s report. The new test holds down Space just as a save begins, to check that the board stays put.'
    },
    focus: 'keyboard access',
    highlight: { number: 2729, summary: 'Tab skips greyed-out navigation buttons' }
  },
  DeepakMeena77: {
    role: { name: 'New contributor', line: 'Improved voice recording and gave four buttons spoken labels like “Go back” and “Scroll up.”' },
    story: {
      title: '“Go back” was already translated',
      body: '@hectoritr suggested reusing Cboard’s translations. @DeepakMeena77 found two button names in the app and added two more.'
    },
    focus: 'accessibility and stability',
    highlight: { number: 2451, summary: 'Four navigation buttons with spoken labels' }
  },
  mdabydeen: {
    role: { name: 'New contributor', line: 'Made it possible to restore boards from backups with empty tiles or links to deleted boards.' },
    story: {
      title: 'One board worth keeping',
      body: '@mdabydeen tested a backup with a folder pointing to a deleted board. The test checks that the board you still have makes the trip back.'
    },
    focus: 'board backups',
    highlight: { number: 2723, summary: 'Restoring a single board from a backup' }
  },
  'eddyflores100-lang': {
    role: { name: 'First merged PR', line: 'Added screen reader labels to eight speech and scanning controls.' },
    story: {
      title: 'Pitch becomes “Tono”',
      body: '@eddyflores100-lang tested a speech slider in Spanish. The test checks that a screen reader gets the same name a person sees on the screen.'
    },
    focus: 'accessibility',
    highlight: { number: 2733, summary: 'Names for three checkboxes and five sliders' }
  },
  FawwazLawal: {
    role: { name: 'First merged PR', line: 'Made it possible to choose which board a folder opens, even offline.' },
    story: {
      title: 'A list close to hand',
      body: 'The board picker already knew how to find boards on the device. @FawwazLawal brought that same trick to the folder editor so you can choose a destination offline.'
    },
    focus: 'board loading',
    highlight: { number: 2734, summary: 'Choosing a folder’s destination from boards on the device' }
  },
  'Abdullah-5603': {
    role: { name: 'First merged PR', line: 'Made sure “Home/Food” and “School/Food” each get their own backup.' },
    story: {
      title: 'Both boards, one second',
      body: '@Abdullah-5603 kept “Home/Food” and “School/Food” separate. @rafinskipg tested saving them in the very same second.'
    },
    focus: 'mobile export',
    highlight: { number: 2756, summary: 'Separate backups for boards with slashes in their names' }
  },
  'peteti-avinash': {
    role: { name: 'First merged PR', line: 'Made it easier to retry a board import with the same file.' },
    story: {
      title: 'Same file, second try',
      body: '@rafinskipg spotted a snag when importing the same file twice, then came back to test @peteti-avinash’s fix.'
    },
    focus: 'board import',
    highlight: { number: 2757, summary: 'A second try with the same file' }
  },
  viper2990: {
    role: { name: 'First merged PR', line: 'Made it possible to start a new tile while the last one’s photo uploads.' },
    story: {
      title: 'Two tiles in quick succession',
      body: 'Start a second tile while the first photo uploads. @viper2990 kept the new label and colour with the second tile, even if the upload finishes mid-edit.'
    },
    focus: 'tile editing',
    highlight: { number: 2770, summary: 'Making the next tile during a photo upload' }
  },
  jmanuellb: {
    role: { name: 'First merged PR', line: 'Matched translucent tile colors in printed boards.' },
    story: {
      title: 'The paper counts too',
      body: 'A translucent tile takes on some of the colour behind it. @jmanuellb blended it with the white of the page when making a PDF.'
    },
    focus: 'board printing',
    highlight: { number: 2771, summary: 'Translucent tile colors in PDF exports' }
  },
  hgede: {
    role: { name: 'New contributor', line: 'Kept guided tours off for returning users and sent guests from the People page to login.' },
    story: {
      title: 'You’ve seen this tour',
      body: 'Someone who already uses Cboard signs in with Google on a new device. @hgede kept the guided tours off, just as they are after an email login.'
    },
    focus: 'sign-in',
    highlight: { number: 2810, summary: 'Signing in on a new device without repeating the tour' }
  },
  // Co-authors of #2667; their own PRs (#2430, #2434) were closed because it carries their work.
  paytida: {
    role: { name: 'Co-author', line: 'Helped restore the right picture to each tile in older backups.' },
    story: {
      title: 'An extra slash',
      body: 'Older backups could store a picture under a path with two slashes. @shayc used @paytida’s approach to find those pictures again.'
    },
    focus: 'board backups',
    highlight: { number: 2667, summary: 'Recovering pictures from older backups' }
  },
  yasiraj: {
    role: { name: 'Co-author', line: 'Kept both photos in a backup even when two tiles have the same name.' },
    story: {
      title: 'Same name, different photos',
      body: '@yasiraj tested a board with two tiles that shared a name. @shayc included that test in the backup fix.'
    },
    focus: 'board backups',
    highlight: { number: 2667, summary: 'Different photos for tiles with the same label' }
  },
  // Their Nov 13 update on #89: full Italian pass done, over 5,000 strings corrected.
  mrCabez: {
    role: { name: 'Translator', line: 'Proofread Cboard’s Italian translation, making over 5,000 corrections.' },
    story: {
      title: 'A bird in the byline',
      body: '“Balestruccio” is Italian for a house martin. @mrCabez gave Martin his name back and suggested leaving author names out of automatic translation.'
    },
    focus: 'Italian translation',
    highlight: { number: 89, kind: 'translation', commentId: 6849028375, summary: 'The same Italian terms on the board and in the guide' }
  },
  // #2341 covers items 1-1000; it was closed because the file was uploaded to Crowdin instead.
  'tasu-tasuku': {
    role: { name: 'Translator', line: 'Reviewed 1,000 Japanese translations in batches of 100 so others could follow along.' },
    story: {
      title: 'From GitHub to Crowdin',
      body: 'After @tasu-tasuku reviewed 1,000 Japanese translations, @RodriSanchez1 took the file straight to Cboard’s translation platform.'
    },
    focus: 'Japanese translation',
    highlight: { number: 2341, kind: 'pr', summary: 'Japanese corrections shared with the translation team' }
  },
  // WCAG 2.1 AA audit: #2437-#2443. #2439 and #2443 are fixed.
  hectoritr: {
    role: { name: 'Accessibility', line: 'Audited board accessibility, from keyboard navigation to what screen readers announce.' },
    story: {
      title: 'What does this arrow say?',
      body: '@hectoritr flagged four buttons that needed names. @DeepakMeena77 added labels like “Go back” and “Scroll up” for screen readers.'
    },
    focus: 'accessibility',
    highlight: { number: 2443, kind: 'issue', summary: 'Screen reader labels for four navigation buttons' }
  },
  // Found #2755 (reported on #2751, fixed in #2756) and choosing the same import file twice (fixed in #2757).
  rafinskipg: {
    role: { name: 'Tester', line: 'Tested two backup improvements, from saving boards to restoring them.' },
    story: {
      title: '102 extra checks',
      body: 'After @Abdullah-5603 fixed how Cboard names backups, @rafinskipg ran 102 more export checks. Every one passed.'
    },
    focus: 'testing',
    highlight: { number: 2751, kind: 'comment', summary: 'Testing separate backups for similarly named boards' }
  },
  // ----- Proposals, reports, offers and comments. Lines say what the person did, without implying it was merged. -----
  // #2772: a file of 1,803 Polish strings, followed by shayc's fix files for 21 other languages.
  '2srrbt7fn9-sys': {
    role: { name: 'Translator', line: 'Shared 1,803 suggested Polish corrections for symbols and menus.' },
    story: {
      title: 'A chair is a “krzesło”',
      body: '@2srrbt7fn9-sys shared a file of corrected Polish words. @shayc then checked other translations and prepared fixes for 21 more languages.'
    },
    highlight: { number: 2772, kind: 'issue', summary: 'The right Polish words for Cboard’s symbols' }
  },
  '12somyasahu': {
    role: { name: 'Contributor', line: 'Proposed a one-word change to keep other boards syncing after a deletion.' },
    story: {
      title: '“return” → “continue”',
      body: '@RodriSanchez1 noticed that deleting one board could interrupt a sync. @12somyasahu proposed a one-word change to let the rest finish.'
    },
    highlight: { number: 2131, kind: 'pr', summary: 'One word to keep the rest of the boards syncing' }
  },
  Adarsha231: {
    role: { name: 'Contributor', line: 'Wrote a test to check that WebM recordings keep their file type.' },
    highlight: { number: 2376, kind: 'pr', summary: 'A test for WebM recordings' }
  },
  ahmadfadhil621: {
    role: { name: 'Translator', line: 'Volunteered to proofread Cboard’s Indonesian translation.' },
    story: {
      title: 'One more language',
      body: '@ahmadfadhil621 offered to take on Indonesian in the translation thread. @shayc welcomed them and @RodriSanchez1 offered to set up proofreading access.'
    },
    highlight: { number: 89, kind: 'translation', summary: 'An offer to review Cboard in Indonesian' }
  },
  'ajinkya-nit': {
    role: { name: 'Contributor', line: 'Proposed a two-step sign-up to tailor Cboard to the person using it.' },
    highlight: { number: 2256, kind: 'pr', summary: 'A sign-up that asks who Cboard is for' }
  },
  AkhilVipparla: {
    role: { name: 'Contributor', line: 'Found a way to load a picture once and reuse it across a board.' },
    story: {
      title: 'Same picture, two places',
      body: 'A picture can appear on a board and again in the message you’re building. @AkhilVipparla proposed letting both places share one copy.'
    },
    highlight: { number: 2350, kind: 'pr', summary: 'Stored pictures loaded once and reused' }
  },
  alarizpe: {
    role: { name: 'Translator', line: 'Asked whether Cboard should say “tú” or “usted” in Spanish.' },
    story: {
      title: 'Two ways to say “you”',
      body: 'Should Cboard use the familiar “tú” or the more formal “usted”? @alarizpe asked the team. @shayc voted for “tú”.'
    },
    highlight: { number: 89, kind: 'translation', summary: 'A friendlier way to say “you” in Spanish' }
  },
  Anandb71: {
    role: { name: 'Issue reporter', line: 'Suggested matching Cboard’s language to the region set on the device.' },
    story: {
      title: 'Which Portuguese?',
      body: '“pt-PT” and “pt-BR” both start with “pt”. @Anandb71 showed why the last two letters matter when choosing words for readers in Portugal and Brazil.'
    },
    highlight: { number: 2378, kind: 'issue', summary: 'Matching the language and region on a device' }
  },
  Aniket000k: {
    role: { name: 'Contributor', line: 'Proposed a simpler way to build the Export page and updated its tests.' },
    highlight: { number: 2192, kind: 'pr', summary: 'A React update for the Export page' }
  },
  ashokwebs: {
    role: { name: 'Contributor', line: 'Proposed opening Quick access straight from the Boards menu.' },
    story: {
      title: 'A shortcut to the shortcuts',
      body: 'The Boards menu already lists your shortcuts. @ashokwebs proposed a button there that takes you straight to the place to rearrange them.'
    },
    highlight: { number: 2769, kind: 'pr', summary: 'A shortcut to edit Quick access' }
  },
  'Auren-Innovation': {
    role: { name: 'Translator', line: 'Suggested clearer Chinese terms for boards, tiles and communicators.' },
    story: {
      title: 'A seat on the board',
      body: 'In Chinese, “My Boards” sounded like a list of boards of directors. @Auren-Innovation suggested a word for the panel people use to communicate.'
    },
    highlight: { number: 2236, kind: 'pr', summary: 'A proposal to use the word for a communication panel' }
  },
  AWEsome639: {
    role: { name: 'Community member', line: 'Shared a way to check translations, drawing on experience with an app in 18 languages.' },
    story: {
      title: 'A comment that changed the plan',
      body: 'A tip from @AWEsome639 led @shayc to check for missing text in the file sent to translators, before it reaches them.'
    },
    highlight: { number: 2527, kind: 'comment', summary: 'A simpler way to catch missing translations' }
  },
  Azernb: {
    role: { name: 'Contributor', line: 'Proposed choosing a voice that matches the region picked in Language settings.' },
    story: {
      title: 'Two ways to hear “sim”',
      body: 'Portugal and Brazil share the word “sim”, but not the way it sounds. @Azernb proposed picking a voice from Portugal for Portuguese (Portugal) when one is installed.'
    },
    highlight: { number: 2807, kind: 'pr', summary: 'A voice that matches the region you choose' }
  },
  Baagheera: {
    role: { name: 'Contributor', line: 'Tested a way to match each recording’s filename to its audio format.' },
    highlight: { number: 2251, kind: 'pr', summary: 'The right file extension for a recording' }
  },
  breitbarth: {
    role: { name: 'Issue reporter', line: 'Showed how keyboard users could reach Back without stopping on a disabled button.' },
    story: {
      title: 'One fewer Tab press',
      body: '@breitbarth showed that Tab could skip an unavailable Home button and go straight to Back. Four days later, @Yosr-Bejaoui’s fix was merged.'
    },
    highlight: { number: 2680, kind: 'issue', summary: 'Keyboard navigation for disabled buttons' }
  },
  CannibalKush: {
    role: { name: 'Contributor', line: 'Made three demos showing how to reach every picture without swiping.' },
    story: {
      title: 'The last page has a next page',
      body: 'In @CannibalKush’s demo, pressing Next on the last page takes you back to the first. That puts every symbol within reach without a swipe.'
    },
    highlight: { number: 2346, kind: 'pr', summary: 'Next and Previous buttons for a long board' }
  },
  chethu14hub: {
    role: { name: 'Community member', line: 'Offered to help the Settings screen fit smaller phones.' },
    highlight: { number: 1827, kind: 'comment', summary: 'Making room for the sign-in button' }
  },
  codeman101: {
    role: { name: 'Community member', line: 'Tested arrow keys on boards with gaps and compared ways to order symbols for scanning.' },
    story: {
      title: '“Stop” stays first',
      body: 'Could scanning follow the phrase someone is building? In a small example, @codeman101 kept “stop” and “help” first and let a prediction order the rest.'
    },
    highlight: { number: 1212, kind: 'comment', summary: 'Comparing ways to order symbols for scanning' }
  },
  debkrm: {
    role: { name: 'Community member', line: 'Offered to simplify how Cboard retries a sync.' },
    highlight: { number: 2263, kind: 'comment', summary: 'A simpler retry for board sync' }
  },
  devbasilmartin: {
    role: { name: 'Contributor', line: 'Proposed a “Skip to board” link so keyboard users could go straight to the first tile.' },
    story: {
      title: 'A shortcut to “yes”',
      body: '@tomivm asked for a quicker route to the board. In @devbasilmartin’s proposal, Tab and Enter take you straight to the first tile.'
    },
    highlight: { number: 2452, kind: 'pr', summary: 'A “Skip to board” link for keyboard users' }
  },
  fallen76: {
    role: { name: 'Contributor', line: 'Suggested giving Cboard Access its own tab in the board builder.' },
    highlight: { number: 2224, kind: 'pr', summary: 'A Cboard Access tab in the communicator builder' }
  },
  // Their Dec 24 update on #89: 138 Thai labels added or upvoted.
  ffe111: {
    role: { name: 'Translator', line: 'Added or upvoted Thai translations for 138 symbol labels.' },
    story: {
      title: 'The wrong kind of mouse',
      body: 'Among the animals in the Thai translation, @ffe111 spotted a mouse that belonged next to a keyboard. They flagged it for a second look.'
    },
    highlight: { number: 89, kind: 'translation', commentId: 8046468236, summary: 'Thai labels for the default boards' }
  },
  flaviomartil: {
    role: { name: 'Contributor', line: 'Proposed keeping essential phrases in view as the board scrolls.' },
    story: {
      title: 'Always in the front row',
      body: '@flaviomartil proposed a row for everyday phrases and urgent requests. Scroll as far as you like and those tiles stay put.'
    },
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
    story: {
      title: 'Say it once',
      body: 'When @hectoritr asked about screen reader feedback, @givi588 offered to check whether VoiceOver and Cboard would both speak the same tile.'
    },
    highlight: { number: 2442, kind: 'comment', summary: 'A check on how VoiceOver and Cboard work together' }
  },
  goosfrabba: {
    role: { name: 'Contributor', line: 'Proposed syncing boards imported before sign-in.' },
    highlight: { number: 2265, kind: 'pr', summary: 'Sync for boards imported while signed out' }
  },
  gsel001: {
    role: { name: 'Contributor', line: 'Built a prototype for adding prerecorded sounds to tiles.' },
    story: {
      title: 'Next to the microphone',
      body: '@magush27 raised the question of voice playback offline. @gsel001 built a prototype that lets you attach a recording right in the tile editor.'
    },
    highlight: { number: 2431, kind: 'pr', summary: 'A recording that plays on the first tap offline' }
  },
  handyhermit: {
    role: { name: 'Contributor', line: 'Proposed a short pause between taps to avoid repeating a word by accident.' },
    story: {
      title: 'A little time between taps',
      body: '@handyhermit proposed a pause of one to five seconds before the same tile speaks again. People who want the pause could choose its length.'
    },
    highlight: { number: 2089, kind: 'pr', summary: 'An optional pause between tile taps' }
  },
  hiSandog: {
    role: { name: 'Community member', line: 'Suggested a test for edits on one device when a board is deleted on another.' },
    story: {
      title: 'Two devices, one decision',
      body: 'Edit a board offline and delete it on another device. What should happen when they reconnect? @hiSandog suggested making that exact sequence a test.'
    },
    highlight: { number: 2259, kind: 'comment', summary: 'Two devices, one deleted board' }
  },
  // Their Dec 28 update on #89: 33 Russian labels added or upvoted.
  Ignat1801: {
    role: { name: 'Translator', line: 'Added or upvoted Russian translations for 33 symbol labels.' },
    story: {
      title: 'How a child would say it',
      body: '@Ignat1801 found the Russian for “I’m thirsty” too bookish for a child. It was one of the labels they picked out to review on the default boards.'
    },
    highlight: { number: 89, kind: 'translation', commentId: 8138024605, summary: 'Russian labels for the default boards' }
  },
  jains99: {
    role: { name: 'Contributor', line: 'Drafted a guide to help coding assistants follow the team’s conventions.' },
    highlight: { number: 2582, kind: 'pr', summary: 'A proposed checklist for coding tools' }
  },
  TuanChill: {
    role: { name: 'First merged PR', line: 'Wrote a test to make sure a tile added during a sync stays on the board.' },
    story: {
      title: 'Yes, no, dog',
      body: 'A board says “yes”. As a copy with “no” downloads, someone adds “dog”. @TuanChill wrote a test to make sure the newest edit wins. The dog stays.'
    },
    highlight: { number: 2803, summary: 'Keeping a new tile while a board downloads' }
  },
  gitchw: {
    role: { name: 'Contributor', line: 'Proposed matching pictures and labels for four symbols on Cboard’s built-in boards.' },
    story: {
      title: 'Inside or inside out?',
      body: 'A person indoors and an inside-out sweater shared one label. @gitchw proposed giving the room its own, so “inside” goes with the right picture.'
    },
    highlight: { number: 2819, kind: 'pr', summary: 'The right picture for “inside”, “move”, “your” and “my”' }
  },
  Guilhermecmt: {
    role: { name: 'Contributor', line: 'Proposed having screen readers announce each symbol as someone builds a message in quiet mode.' },
    story: {
      title: 'Twice means twice',
      body: 'Select the same tile twice and you might mean both. @Guilhermecmt proposed having the screen reader announce both taps while you build a message quietly.'
    },
    highlight: { number: 2804, kind: 'pr', summary: 'Screen reader feedback while building a message' }
  },
  ramizwebti: {
    role: { name: 'Contributor', line: 'Proposed keeping a newly saved board within reach as it syncs.' },
    story: {
      title: 'Already moved on',
      body: 'Imagine saving a board and heading straight to Settings. @ramizwebti proposed keeping you there even if the board finishes saving a moment later.'
    },
    highlight: { number: 2806, kind: 'pr', summary: 'Keeping a board open while it saves' }
  },
  jberon: {
    role: { name: 'First merged PR', line: 'Made it clear when a copy of a Community board leaves out a folder.' },
    story: {
      title: 'Did every folder make it?',
      body: 'A public board can link to a private one. @jberon added a heads-up when part of a board stays behind, whether you copy it from the dashboard or the board itself.'
    },
    highlight: { number: 2767, summary: 'A clear message when a board is only partly copied' }
  },
  johns70: {
    role: { name: 'Community member', line: 'Offered to help people find a board in a long list.' },
    highlight: { number: 2117, kind: 'issue', summary: 'Filters for the public board list' }
  },
  'jonathanwxh-cell': {
    role: { name: 'Contributor', line: 'Proposed improvements to guided tours, board sync and picture search on phones.' },
    highlight: { number: 2369, kind: 'pr', summary: 'A spotlight that points to Language settings' }
  },
  Kareemhousami: {
    role: { name: 'Contributor', line: 'Proposed a way for board lists to catch up on the next sync.' },
    story: {
      title: 'On the list until it’s sent',
      body: '@RodriSanchez1 asked how sync could keep track of changes to a list of boards. @Kareemhousami proposed marking each edit until the server has it.'
    },
    highlight: { number: 2808, kind: 'pr', summary: 'Board lists that catch up on the next sync' }
  },
  KashmirAwana: {
    role: { name: 'Community member', line: 'Suggested checking how much work Cboard could save by loading each picture once.' },
    highlight: { number: 2348, kind: 'comment', summary: 'Fewer trips to storage for the same picture' }
  },
  // Their second Dec 29 update on #89: 115 interface strings and 92 symbol labels, pending approval.
  KallebyX: {
    role: { name: 'Translator', line: 'Suggested or upvoted 207 Brazilian Portuguese translations, from menus to symbol labels.' },
    story: {
      title: '“Tartaruga” or “jabuti”?',
      body: 'Cboard’s tortoise was labelled “tartaruga”. @KallebyX suggested “jabuti”, so the word people hear fits the picture.'
    },
    highlight: { number: 89, kind: 'translation', commentId: 8197975874, summary: 'Brazilian Portuguese for menus and symbols' }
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
    role: { name: 'Contributor', line: 'Wrote a test for repeating the last spoken tile on Windows while typing the next word.' },
    story: {
      title: '“I want…”',
      body: 'What if you press Ctrl+Y halfway through typing the next word? @kumarayush08740-rgb wrote a test to make sure Cboard still repeats “want.”'
    },
    highlight: { number: 2695, kind: 'pr', summary: 'Testing the repeat shortcut while typing' }
  },
  lightcoloror: {
    role: { name: 'Contributor', line: 'Proposed turning typed replies into symbols so both people could speak in pictures.' },
    story: {
      title: 'Pictures in both directions',
      body: 'In @lightcoloror’s prototype, a conversation partner can type a reply, swap a picture or two and send the message back in symbols.'
    },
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
    story: {
      title: 'One picture, many tiles',
      body: '@RodriSanchez1 asked how to avoid fetching the same picture over and over. @mixa2010 proposed sharing one lookup across all the tiles that use it.'
    },
    highlight: { number: 2381, kind: 'pr', summary: 'Repeated symbols load once' }
  },
  MrC8559: {
    role: { name: 'Translator', line: 'Checked Cboard’s Hungarian vocabulary and offered to proofread the translation.' },
    highlight: { number: 89, kind: 'translation', summary: 'An offer to review Hungarian vocabulary' }
  },
  NandiniSingh0023: {
    role: { name: 'Community member', line: 'Set up Cboard and offered to help people retry a print job.' },
    story: {
      title: 'The second try',
      body: '@NandiniSingh0023 proposed a test for the moment after a PDF export fails. Can you press Print again?'
    },
    highlight: { number: 2479, kind: 'comment', summary: 'A plan to test printing after an error' }
  },
  NginxL: {
    role: { name: 'Contributor', line: 'Proposed headings to help screen reader users move around Cboard Access.' },
    story: {
      title: 'Straight to the board',
      body: '@hectoritr’s audit called for landmarks. @NginxL proposed marking the board and its navigation so screen reader users could jump between them.'
    },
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
  philo626: {
    role: { name: 'Translator', line: 'Volunteered for a second review of Cboard’s Arabic translation.' },
    story: {
      title: 'Where to start?',
      body: '@philo626 offered to help with Arabic. @Basheer009 suggested starting with the Arabic names for Cboard’s symbols.'
    },
    highlight: { number: 89, kind: 'translation', summary: 'An offer to review Arabic symbol labels' }
  },
  rustforrecess: {
    role: { name: 'Contributor', line: 'Refined tests for ElevenLabs voices with feedback from the team.' },
    highlight: { number: 2135, kind: 'pr', summary: 'A proposed update to voice tests' }
  },
  sahithinalamothu: {
    role: { name: 'Contributor', line: 'Teamed up with classmates to make boards easier to navigate with a screen reader.' },
    story: {
      title: '“Selected symbols”',
      body: 'After @hectoritr’s audit, @sahithinalamothu and classmates proposed a name for the strip of pictures so screen readers could announce it.'
    },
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
  srirae: {
    role: { name: 'Community member', line: 'Offered to help match words and pictures on the PicSeePal boards.' },
    highlight: { number: 2817, kind: 'comment', summary: 'The right picture for “cook”, “drink” and “hot”' }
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
    story: {
      title: '64 pixels off',
      body: '@jonathanwxh-cell spotted a misplaced spotlight in the tour. @yucheng-du measured the gap and traced it to how Cboard located the Boards tab.'
    },
    highlight: { number: 2368, kind: 'comment', summary: 'A more precise spotlight for the guided tour' }
  },
  'zack-dev-cm': {
    role: { name: 'Contributor', line: 'Proposed keeping phrase suggestions, copy and repeat in step with the words on screen.' },
    story: {
      title: 'From “call me” to “do not call me”',
      body: 'Add “do not” to “call me” and the suggested phrase needs to change too. @zack-dev-cm proposed clearing the old one while the new one loads.'
    },
    highlight: { number: 2833, kind: 'pr', summary: 'Phrase suggestions that keep up with each edit' }
  },
  zigzagdev: {
    role: { name: 'Translator', line: 'Reviewed Cboard’s Japanese and offered to proofread the translation.' },
    story: {
      title: 'Dates you can eat',
      body: '@zigzagdev went through the Japanese food labels and found “dates” had taken a detour to the calendar. They offered to review the symbols by category.'
    },
    highlight: { number: 2383, kind: 'issue', summary: 'An offer to proofread Cboard in Japanese' }
  }
};
