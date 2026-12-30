// One hand-written credit per person. The highlight points to a public example.
// The build checks its status and resolves the date and URL from the GitHub snapshot.
// Use commentId to select a particular reply instead of the first one on the thread.
export const RECAP_CURATED = {
  'shayc': {
    role: { name: 'Maintainer', line: 'Overhauled Cboard’s tests and build tools, and merged 26 contributors’ first pull requests.' },
    focus: 'testing, build tools and contributor support',
    highlight: { number: 2407, summary: 'Running the full test suite on pull requests' }
  },
  'RodriSanchez1': {
    role: { name: 'Sync lead', line: 'Reworked sync so when you edit one board out of 500, your other device downloads just that one.' },
    focus: 'board sync, storage and the dashboard',
    highlight: { number: 2214, summary: 'Checking for changes before downloading boards' }
  },
  'martinbedouret': {
    role: { name: 'Access', line: 'Made it possible to choose a word with a blink, both on the web and in Cboard’s installed apps.' },
    focus: 'accessibility and installed apps',
    highlight: { number: 2330, summary: 'Blink to select a symbol' }
  },
  'magush27': {
    role: { name: 'Sync & safety', line: 'Helped Cboard recover from failed updates and showed people when their offline edits had synced.' },
    focus: 'sync and caregiver tools',
    highlight: { number: 2101, summary: 'A way to see when board changes are still waiting to sync' }
  },
  'tomivm': {
    role: { name: 'Sync architecture', line: 'Helped build board sync, brought Cboard Symbols to search and built controls to make tiles like “Help” bigger.' },
    focus: 'sync architecture and symbols',
    highlight: { number: 2822, summary: 'Making room for larger tiles' }
  },
  'eturino': {
    role: { name: 'First merged PR', line: 'Reported that pictures vanished offline, then built a way to keep them on the device.' },
    focus: 'offline symbols',
    highlight: { number: 2244, summary: 'Global Symbols available offline' }
  },
  'MikeFTV': {
    role: { name: 'First merged PR', line: 'Protected saved boards from being overwritten when a device took over five seconds to load them.' },
    focus: 'saving and storage',
    highlight: { number: 2581, summary: 'Keeping saved boards intact during a slow start' }
  },
  'pando-b': {
    role: { name: 'First merged PR', line: 'Kept Cboard from signing people out when a voice or picture service denied access.' },
    focus: 'sign-in',
    highlight: { number: 2585, summary: 'Staying signed in across voice requests' }
  },
  'emjlinn': {
    role: { name: 'First merged PR', line: 'Gave people separate buttons to export one board or all their boards.' },
    focus: 'board export',
    highlight: { number: 2149, summary: 'A clearer choice between one board and all boards' }
  },
  'ctalegre': {
    role: { name: 'First merged PR', line: 'Made Cboard’s guided tours easier to read in dark mode.' },
    focus: 'guided tours',
    highlight: { number: 2435, summary: 'Dark mode for the guided tour' }
  },
  '1sh22': {
    role: { name: 'New contributor', line: 'Kept arrow keys working in text fields and fixed a crash on empty rows.' },
    focus: 'keyboard navigation and symbol imports',
    highlight: { number: 2603, summary: 'Arrow keys that work on the board and in text fields' }
  },
  'TafsirFaiyaz': {
    role: { name: 'First merged PR', line: 'Fixed a crash when pressing Escape and gave the language error dialog a screen reader label.' },
    focus: 'accessibility',
    highlight: { number: 2583, summary: 'Keyboard and screen reader access in the language dialog' }
  },
  'Cat441': {
    role: { name: 'New contributor', line: 'Made the Print button work again after a failed export and fixed filenames for recorded sounds.' },
    focus: 'printing and tile sounds',
    highlight: { number: 2611, summary: 'An easier way to retry printing' }
  },
  'Subhadip-Paul2006': {
    role: { name: 'First merged PR', line: 'Made keyboard focus easier to see and fixed a sync button stuck on “Saving.”' },
    focus: 'sync and project health',
    highlight: { number: 2610, summary: 'Sync status after a restart' }
  },
  'Basheer009': {
    role: { name: 'First merged PR', line: 'Corrected 470 Arabic translations and moved the × so it’s clear which symbol it removes.' },
    focus: 'Arabic and right-to-left languages',
    highlight: { number: 2388, summary: 'An × that sits on the correct corner of the picture' }
  },
  'kalongol': {
    role: { name: 'First merged PR', line: 'Kept damaged files from showing up as empty boards after import.' },
    focus: 'board import',
    highlight: { number: 2472, summary: 'Checking board files before import' }
  },
  'jay23606': {
    role: { name: 'First merged PR', line: 'Made it possible to add a featured board again after deleting it.' },
    focus: 'board management',
    highlight: { number: 2600, summary: 'Opening a featured board again after deleting a copy' }
  },
  'Puneet-S16': {
    role: { name: 'First merged PR', line: 'Kept words people searched for out of diagnostic reports, even when a symbol search failed.' },
    focus: 'privacy',
    highlight: { number: 2693, summary: 'Keeping search terms out of diagnostic logs' }
  },
  'pranaykhodade1922-dot': {
    role: { name: 'First merged PR', line: 'Restored Ctrl+Y on Windows so people could repeat the last word they spoke.' },
    focus: 'Windows app',
    highlight: { number: 2694, summary: 'Repeat the last spoken tile with Ctrl+Y' }
  },
  'slvs26': {
    role: { name: 'First merged PR', line: 'Kept empty boards in backups so folders still open before anyone adds a tile.' },
    focus: 'board export and printing',
    highlight: { number: 2698, summary: 'Backups that keep empty boards and their links' }
  },
  'lkienkle11': {
    role: { name: 'New contributor', line: 'Made it possible to copy a board without redirecting existing folders to the copy.' },
    focus: 'board copying and offline pictures',
    highlight: { number: 2765, summary: 'Cloning a board and its folders from My Boards' }
  },
  'searchformyusername': {
    role: { name: 'First merged PR', line: 'Kept older copies of folders from overwriting new links during sync.' },
    focus: 'board sync',
    highlight: { number: 2727, summary: 'A test that follows both folder links after syncing' }
  },
  'Yosr-Bejaoui': {
    role: { name: 'First merged PR', line: 'Made Tab skip disabled buttons so pressing Enter can’t activate them.' },
    focus: 'keyboard access',
    highlight: { number: 2729, summary: 'Tab skips greyed-out navigation buttons' }
  },
  'DeepakMeena77': {
    role: { name: 'New contributor', line: 'Gave four buttons names like “Go back” and “Scroll up” that screen readers can announce.' },
    focus: 'accessibility and stability',
    highlight: { number: 2451, summary: 'Four navigation buttons with spoken labels' }
  },
  'mdabydeen': {
    role: { name: 'New contributor', line: 'Kept one empty tile from blocking the rest of a backup during restore.' },
    focus: 'board backups',
    highlight: { number: 2856, summary: 'Restoring a backup with an empty tile' }
  },
  'eddyflores100-lang': {
    role: { name: 'First merged PR', line: 'Gave three scanning switches and five speech sliders distinct names for screen readers.' },
    focus: 'accessibility',
    highlight: { number: 2733, summary: 'Names for three checkboxes and five sliders' }
  },
  'FawwazLawal': {
    role: { name: 'First merged PR', line: 'Made it possible to choose which board a folder opens even when offline.' },
    focus: 'board loading',
    highlight: { number: 2734, summary: 'Choosing a folder’s destination from boards on the device' }
  },
  'Abdullah-5603': {
    role: { name: 'First merged PR', line: 'Kept “Home/Food” and “School/Food” from overwriting each other when saving backups on a phone.' },
    focus: 'mobile export',
    highlight: { number: 2756, summary: 'Separate backups for boards with slashes in their names' }
  },
  'peteti-avinash': {
    role: { name: 'First merged PR', line: 'Fixed a stuck Import button so people could retry the same backup.' },
    focus: 'board import',
    highlight: { number: 2757, summary: 'A second try with the same file' }
  },
  'viper2990': {
    role: { name: 'First merged PR', line: 'Kept a second tile’s words, photo and color safe while the first photo uploads.' },
    focus: 'tile editing',
    highlight: { number: 2770, summary: 'Making the next tile during a photo upload' }
  },
  'jmanuellb': {
    role: { name: 'First merged PR', line: 'Fixed a bug that turned translucent tiles black in printed PDFs.' },
    focus: 'board printing',
    highlight: { number: 2771, summary: 'Translucent tile colors in PDF exports' }
  },
  'hgede': {
    role: { name: 'New contributor', line: 'Kept the welcome tour from starting over when returning users signed in on a new device.' },
    focus: 'sign-in',
    highlight: { number: 2810, summary: 'Signing in on a new device without repeating the tour' }
  },
  'paytida': {
    role: { name: 'Co-author', line: 'Traced missing backup photos to an extra slash and helped Cboard find them again.' },
    focus: 'board backups',
    highlight: { number: 2667, summary: 'Recovering pictures from older backups' }
  },
  'yasiraj': {
    role: { name: 'Co-author', line: 'Fixed a backup bug so two tiles called “Hi” could each keep their own photo.' },
    focus: 'board backups',
    highlight: { number: 2667, summary: 'Different photos for tiles with the same label' }
  },
  'mrCabez': {
    role: { name: 'Translator', line: 'Corrected over 5,000 Italian translations, including an author’s name that had turned into a bird.' },
    focus: 'Italian translation',
    highlight: { number: 89, kind: 'translation', commentId: 6849028375, summary: 'The same Italian terms on the board and in the guide' }
  },
  'tasu-tasuku': {
    role: { name: 'Translator', line: 'Proofread 1,000 Japanese translations in batches of 100 so others could review them.' },
    focus: 'Japanese translation',
    highlight: { number: 2341, kind: 'pr', summary: 'Japanese corrections shared with the translation team' }
  },
  'hectoritr': {
    role: { name: 'Accessibility', line: 'Raised seven accessibility concerns, including four buttons that screen readers couldn’t name.' },
    focus: 'accessibility',
    highlight: { number: 2443, kind: 'issue', summary: 'Screen reader labels for four navigation buttons' }
  },
  'rafinskipg': {
    role: { name: 'Tester', line: 'Showed how skipping a failed recording of “no” could reverse someone’s meaning.' },
    focus: 'testing',
    highlight: { number: 2474, kind: 'comment', commentId: 7969120694, summary: 'Testing a failed recording of “no”' }
  },
  '2srrbt7fn9-sys': {
    role: { name: 'Translator', line: 'Traced a Polish translation error and shared 1,803 corrections for review.' },
    highlight: { number: 2772, kind: 'issue', summary: 'The right Polish words for Cboard’s symbols' }
  },
  '12somyasahu': {
    role: { name: 'Contributor', line: 'Wrote a one-word fix so sync could keep going past a deleted board.' },
    highlight: { number: 2131, kind: 'pr', summary: 'One word to keep the rest of the boards syncing' }
  },
  'Adarsha231': {
    role: { name: 'Contributor', line: 'Wrote and tested a fix for WebM recordings getting an MP3 filename on upload.' },
    highlight: { number: 2376, kind: 'pr', summary: 'Fixing and testing WebM upload filenames' }
  },
  'ahmadfadhil621': {
    role: { name: 'Translator', line: 'Volunteered to proofread Cboard in Indonesian, their native language.' },
    highlight: { number: 89, kind: 'translation', summary: 'An offer to review Cboard in Indonesian' }
  },
  'ajinkya-nit': {
    role: { name: 'Contributor', line: 'Built a two-step sign-up that asks who’ll be using Cboard.' },
    highlight: { number: 2256, kind: 'pr', summary: 'A sign-up that asks who Cboard is for' }
  },
  'AkhilVipparla': {
    role: { name: 'Contributor', line: 'Built a cache so the board and sentence bar could reuse the same picture.' },
    highlight: { number: 2350, kind: 'pr', summary: 'Stored pictures loaded once and reused' }
  },
  'alarizpe': {
    role: { name: 'Translator', line: 'Noticed Cboard switched between “tú” and “usted” in Spanish and asked which fit best.' },
    highlight: { number: 89, kind: 'translation', summary: 'A friendlier way to say “you” in Spanish' }
  },
  'Anandb71': {
    role: { name: 'Issue reporter', line: 'Traced why Cboard could start in Brazilian Portuguese on a device set to European Portuguese.' },
    highlight: { number: 2378, kind: 'issue', summary: 'Matching the language and region on a device' }
  },
  'Aniket000k': {
    role: { name: 'Contributor', line: 'Rewrote the Export page and replaced tests of internal state with button clicks.' },
    highlight: { number: 2192, kind: 'pr', summary: 'A React update for the Export page' }
  },
  'ashokwebs': {
    role: { name: 'Contributor', line: 'Built a shortcut to rearrange Quick access boards from the Boards menu.' },
    highlight: { number: 2769, kind: 'pr', summary: 'A shortcut to edit Quick access' }
  },
  'Auren-Innovation': {
    role: { name: 'Translator', line: 'Caught 49 places where a communication board became a board of directors in Simplified Chinese.' },
    highlight: { number: 2236, kind: 'pr', summary: 'A proposal to use the word for a communication panel' }
  },
  'AWEsome639': {
    role: { name: 'Community member', line: 'Shared three ways translation checks can miss new gaps, drawing on work across 18 languages.' },
    highlight: { number: 2527, kind: 'comment', summary: 'A simpler way to catch missing translations' }
  },
  'Azernb': {
    role: { name: 'Contributor', line: 'Wrote a fix to match Portuguese voices to the region people chose.' },
    highlight: { number: 2807, kind: 'pr', summary: 'A voice that matches the region you choose' }
  },
  'Baagheera': {
    role: { name: 'Contributor', line: 'Wrote and tested a fix to give recordings the right file extension without changing photo uploads.' },
    highlight: { number: 2251, kind: 'pr', summary: 'The right file extension for a recording' }
  },
  'breitbarth': {
    role: { name: 'Issue reporter', line: 'Showed that pressing Enter still activated a greyed-out Home button, prompting a keyboard fix.' },
    highlight: { number: 2680, kind: 'issue', summary: 'Keyboard navigation for disabled buttons' }
  },
  'CannibalKush': {
    role: { name: 'Contributor', line: 'Built large Previous and Next buttons for people who can’t swipe through a board.' },
    highlight: { number: 2346, kind: 'pr', summary: 'Next and Previous buttons for a long board' }
  },
  'chethu14hub': {
    role: { name: 'Community member', line: 'Offered to track down overlapping text and buttons in Settings on small phones.' },
    highlight: { number: 1827, kind: 'comment', summary: 'Making room for the sign-in button' }
  },
  'codeman101': {
    role: { name: 'Community member', line: 'Showed how a faster scanning order for familiar phrases could put “stop” last.' },
    highlight: { number: 1212, kind: 'comment', summary: 'Comparing ways to order symbols for scanning' }
  },
  'debkrm': {
    role: { name: 'Community member', line: 'Offered to replace repeated sync attempts with one retry after a short wait.' },
    highlight: { number: 2263, kind: 'comment', summary: 'A simpler retry for board sync' }
  },
  'devbasilmartin': {
    role: { name: 'Contributor', line: 'Built a “Skip to board” link so keyboard users could reach “yes” without tabbing through the toolbar.' },
    highlight: { number: 2452, kind: 'pr', summary: 'A “Skip to board” link for keyboard users' }
  },
  'fallen76': {
    role: { name: 'Contributor', line: 'Built a Cboard Access tab for the communicator builder.' },
    highlight: { number: 2224, kind: 'pr', summary: 'A Cboard Access tab in the communicator builder' }
  },
  'ffe111': {
    role: { name: 'Translator', line: 'Suggested or backed 138 Thai translations and spotted a computer mouse among the animals.' },
    highlight: { number: 89, kind: 'translation', commentId: 8046468236, summary: 'Thai labels for the default boards' }
  },
  'flaviomartil': {
    role: { name: 'Contributor', line: 'Built a row that keeps essential phrases and emergency signals in reach as the board scrolls.' },
    highlight: { number: 2586, kind: 'pr', summary: 'Basic and emergency phrases always in view' }
  },
  'Ghalia-AbuNowar': {
    role: { name: 'Community member', line: 'Offered to investigate why the guided tour pointed above the Boards tab.' },
    highlight: { number: 2368, kind: 'comment', summary: 'A closer look at the guided tour' }
  },
  'giri256': {
    role: { name: 'Contributor', line: 'Adapted Cboard’s upload code so a recording’s filename matches its audio format.' },
    highlight: { number: 2275, kind: 'pr', summary: 'Tile sounds saved as recorded' }
  },
  'givi588': {
    role: { name: 'Community member', line: 'Offered to check whether VoiceOver and Cboard would say a selected word twice.' },
    highlight: { number: 2442, kind: 'comment', summary: 'A check on how VoiceOver and Cboard work together' }
  },
  'goosfrabba': {
    role: { name: 'Contributor', line: 'Wrote a fix so boards imported while signed out could sync later.' },
    highlight: { number: 2265, kind: 'pr', summary: 'Sync for boards imported while signed out' }
  },
  'gsel001': {
    role: { name: 'Contributor', line: 'Built a way to attach a recording to a tile and listen before saving.' },
    highlight: { number: 2431, kind: 'pr', summary: 'A recording that plays on the first tap offline' }
  },
  'handyhermit': {
    role: { name: 'Contributor', line: 'Built an adjustable pause between taps on the same tile to prevent accidental repeats.' },
    highlight: { number: 2089, kind: 'pr', summary: 'An optional pause between tile taps' }
  },
  'hiSandog': {
    role: { name: 'Community member', line: 'Suggested a test for a board edited offline on one device and deleted on another.' },
    highlight: { number: 2259, kind: 'comment', summary: 'Two devices, one deleted board' }
  },
  'Ignat1801': {
    role: { name: 'Translator', line: 'Reviewed 33 Russian labels, including an “I’m thirsty” that sounded too formal for a child.' },
    highlight: { number: 89, kind: 'translation', commentId: 8138024605, summary: 'Russian labels for the default boards' }
  },
  'jains99': {
    role: { name: 'Contributor', line: 'Wrote a guide for coding assistants and checked it against Cboard’s build and test commands.' },
    highlight: { number: 2582, kind: 'pr', summary: 'A proposed checklist for coding tools' }
  },
  'TuanChill': {
    role: { name: 'First merged PR', line: 'Wrote a test to make sure a tile added mid-sync survives on the device and server.' },
    highlight: { number: 2803, summary: 'Keeping a new tile while a board downloads' }
  },
  'gitchw': {
    role: { name: 'Contributor', line: 'Wrote fixes and tests for four mismatched pictures and labels, including “my” and “your.”' },
    highlight: { number: 2819, kind: 'pr', summary: 'The right picture for “inside”, “move”, “your” and “my”' }
  },
  'Guilhermecmt': {
    role: { name: 'Contributor', line: 'Heard NVDA echo Cboard and wrote a fix to keep the two voices from overlapping.' },
    highlight: { number: 2804, kind: 'pr', summary: 'Screen reader feedback while building a message' }
  },
  'ramizwebti': {
    role: { name: 'Contributor', line: 'Wrote a fix to keep a saved board open even if the next sync step failed.' },
    highlight: { number: 2806, kind: 'pr', summary: 'Keeping a board open while it saves' }
  },
  'jberon': {
    role: { name: 'First merged PR', line: 'Added a warning when copying a Community board leaves out a private folder.' },
    highlight: { number: 2767, summary: 'A clear message when a board is only partly copied' }
  },
  'johns70': {
    role: { name: 'Community member', line: 'Offered to help filter public boards by language, tile count or tags.' },
    highlight: { number: 2117, kind: 'issue', summary: 'Filters for the public board list' }
  },
  'jonathanwxh-cell': {
    role: { name: 'Contributor', line: 'Wrote a fix for a tour spotlight that landed 225 pixels above the Language setting.' },
    highlight: { number: 2369, kind: 'pr', summary: 'A spotlight that points to Language settings' }
  },
  'Kareemhousami': {
    role: { name: 'Contributor', line: 'Built a way to retry failed saves before marking a board list as synced.' },
    highlight: { number: 2808, kind: 'pr', summary: 'Board lists that catch up on the next sync' }
  },
  'KashmirAwana': {
    role: { name: 'Community member', line: 'Pointed out how several tiles sharing a picture could make Cboard load it repeatedly.' },
    highlight: { number: 2348, kind: 'comment', summary: 'Fewer trips to storage for the same picture' }
  },
  'KallebyX': {
    role: { name: 'Translator', line: 'Rewrote the help page in Brazilian Portuguese and suggested or backed 207 translations.' },
    highlight: { number: 89, kind: 'translation', commentId: 8197975874, summary: 'Brazilian Portuguese for menus and symbols' }
  },
  'Kui0s': {
    role: { name: 'Community member', line: 'Outlined how to test the Back button across nested boards, offline starts and sync.' },
    highlight: { number: 2352, kind: 'comment', summary: 'A test plan for navigating between boards' }
  },
  'kumaranurag00748-byte': {
    role: { name: 'Community member', line: 'Volunteered to work on the dialog for adding a tile.' },
    highlight: { number: 1061, kind: 'comment', summary: 'An offer to work on adding tiles' }
  },
  'kumarayush08740-rgb': {
    role: { name: 'Contributor', line: 'Wrote and tested a Windows fix for the shortcut that repeats the last spoken word.' },
    highlight: { number: 2695, kind: 'pr', summary: 'A fix and test for the Windows repeat shortcut' }
  },
  'lightcoloror': {
    role: { name: 'Contributor', line: 'Built a way for families to turn typed replies into pictures for someone with aphasia.' },
    highlight: { number: 2191, kind: 'pr', summary: 'Pictures for both sides of a conversation' }
  },
  'Luizz97': {
    role: { name: 'Contributor', line: 'Added tests and input checks for counting tile rows and deciding when a board should scroll.' },
    highlight: { number: 2387, kind: 'pr', summary: 'Tests for board scrolling' }
  },
  'MatthiasK31': {
    role: { name: 'Contributor', line: 'Wrote a fix for iPhone users who had to tap off-center after enlarging text.' },
    highlight: { number: 2158, kind: 'pr', summary: 'Larger text and accurate taps on iOS' }
  },
  'mixa2010': {
    role: { name: 'Contributor', line: 'Built a cache so several tiles could load the same picture from storage just once.' },
    highlight: { number: 2381, kind: 'pr', summary: 'Repeated symbols load once' }
  },
  'MrC8559': {
    role: { name: 'Translator', line: 'Spotted errors in Hungarian symbol labels and volunteered to proofread them.' },
    highlight: { number: 89, kind: 'translation', summary: 'An offer to review Hungarian vocabulary' }
  },
  'NandiniSingh0023': {
    role: { name: 'Community member', line: 'Set up Cboard and offered to fix a stuck Print button and test the retry.' },
    highlight: { number: 2479, kind: 'comment', summary: 'A plan to test printing after an error' }
  },
  'NginxL': {
    role: { name: 'Contributor', line: 'Built a way for screen reader users to find the open board by its heading.' },
    highlight: { number: 2469, kind: 'pr', summary: 'Headings and landmarks for Cboard Access' }
  },
  'Nickalverst': {
    role: { name: 'Translator', line: 'Volunteered to proofread Cboard’s Brazilian Portuguese translations.' },
    highlight: { number: 89, kind: 'translation', summary: 'An offer to review Brazilian Portuguese' }
  },
  'ojplc': {
    role: { name: 'Contributor', line: 'Wrote and tested code to handle two boards with the same ID during import.' },
    highlight: { number: 2217, kind: 'pr', summary: 'Keeping boards that share an ID' }
  },
  'philo626': {
    role: { name: 'Translator', line: 'Volunteered to make Arabic symbol labels sound natural for a child to say.' },
    highlight: { number: 89, kind: 'translation', summary: 'An offer to review Arabic symbol labels' }
  },
  'rustforrecess': {
    role: { name: 'Contributor', line: 'Updated speech tests to catch problems when someone changes their ElevenLabs API key.' },
    highlight: { number: 2135, kind: 'pr', summary: 'A proposed update to voice tests' }
  },
  'sahithinalamothu': {
    role: { name: 'Contributor', line: 'Built navigation landmarks with classmates so screen reader users could jump straight to the board.' },
    highlight: { number: 2557, kind: 'pr', summary: 'Headings and a name for the selected pictures' }
  },
  'saisathwikpeddireddy': {
    role: { name: 'Contributor', line: 'Reworked the Export page and wrote tests that use its buttons to save boards.' },
    highlight: { number: 2182, kind: 'pr', summary: 'Tests for the Export page’s controls' }
  },
  'shekar50': {
    role: { name: 'Contributor', line: 'Rearranged the skin tone options in a patch for symbol search.' },
    highlight: { number: 2225, kind: 'pr', summary: 'A new order for skin tone options' }
  },
  'srirae': {
    role: { name: 'Community member', line: 'Offered to help match “cook”, “drink” and “hot” to the right pictures.' },
    highlight: { number: 2817, kind: 'comment', summary: 'The right picture for “cook”, “drink” and “hot”' }
  },
  'Sumanth015': {
    role: { name: 'Contributor', line: 'Reworked board exports to share the same loading code and removed an unused menu.' },
    highlight: { number: 2357, kind: 'pr', summary: 'A simpler Export page under the hood' }
  },
  'thr1sha': {
    role: { name: 'Contributor', line: 'Wrote and tested a fix to stop Cboard sending the same edit or deletion twice.' },
    highlight: { number: 2555, kind: 'pr', summary: 'One request per board change' }
  },
  'TiagoSTdeLyra': {
    role: { name: 'Contributor', line: 'Built an option to add borders so white tiles stand out on a printed board.' },
    highlight: { number: 2389, kind: 'pr', summary: 'An outline for tiles in PDF exports' }
  },
  'udaysrisai': {
    role: { name: 'Contributor', line: 'Reworked the mobile layout to keep “Guest” clear of the sign-in button.' },
    highlight: { number: 2356, kind: 'pr', summary: 'A People screen for small phones' }
  },
  'vaishnavijha12': {
    role: { name: 'Contributor', line: 'Prototyped a queue for communication events that could work offline.' },
    highlight: { number: 2190, kind: 'pr', summary: 'A proposed queue for offline activity' }
  },
  'Vanshikakhiyani': {
    role: { name: 'Community member', line: 'Outlined how to share code between export options and remove unused menu controls.' },
    highlight: { number: 2150, kind: 'comment', summary: 'A plan to simplify the Export page' }
  },
  'vuloc080611': {
    role: { name: 'Contributor', line: 'Wrote a fix to open a board when first-time visitors close the sign-in screen.' },
    highlight: { number: 2728, kind: 'pr', summary: 'A first visit that goes straight to a board' }
  },
  'yucheng-du': {
    role: { name: 'Community member', line: 'Tracked down a 64-pixel gap between the tour spotlight and the Boards tab.' },
    highlight: { number: 2368, kind: 'comment', summary: 'A more precise spotlight for the guided tour' }
  },
  'zack-dev-cm': {
    role: { name: 'Contributor', line: 'Caught “call me” still playing after adding “do not” and wrote a fix with tests.' },
    highlight: { number: 2833, kind: 'pr', summary: 'Phrase suggestions that keep up with each edit' }
  },
  'zigzagdev': {
    role: { name: 'Translator', line: 'Found why Japanese appeared twice in Settings. Even the English option was labeled “Japanese.”' },
    highlight: { number: 2383, kind: 'issue', summary: 'An offer to proofread Cboard in Japanese' }
  }
};
