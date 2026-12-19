---
status: sop
desk_test: none
sources: []
updated: 2026-12-19
---
# DeetsMusic — Work log

## 2026-12-19 — Queue and optional side card in wide Midi

The [full player](features/fullscreen-player.md) now gives spare width to
Queue first, then the remembered side card. A resize cannot use a wrapped
transport row to justify a smaller cover. Hidden menus in the theme editor
no longer block Escape. The [desk test](ops/checks/wide-player.json) runs
in the second dev app and includes populated demo previews.

At 1080 × 625 the Metal test showed Queue and Now Playing. At 1240 × 625
it added History. The cover stayed 314 px wide through a jump to 690 and
back. These were emulated viewport sizes, not a physical Windows Snap test.
The clip missed 251 ms between changes during the first open. The page
logged 51 animation frames in the surrounding 275 ms, at most 13 ms apart.
The motion monitor checks the cards around the existing cover flight.

## 2026-12-19 — Fetch account transition coverage

- Added a regression test for sign-in during a library refresh. It checks
  session and snapshot disposal, old cursors and out-of-order completion.
  No Apple sign-in changed. A live two-account test remains separate.

## 2026-12-19 — DeetsFetch companion

- Added opt-in session checks, combined catalog search, revision-based
  pages, saved album actions and protected queue playback. See
  [Agent](integrations/AGENT.md#deetsfetch-companion).
- Added SQLite rollback, paging, playlist, edition, upload and privacy
  tests. No changes to the Fetch client or installed builds.
- Hidden second dev profile, paired CLI. The first page took 1,007 ms.
  A second traversal of the warm snapshot took 1,982 ms across 35 pages
  (4,261 songs, 2,680 albums and 50 playlists). One album resolved to
  the same saved songs. Confirmed unchanged replies, stale session and
  revision refusal, no queue history and no private artwork in the index.
  Two combined searches made two Apple search calls. No playback writes.
  Still to test live: restored queues, permission and account transitions,
  edits across pages, sync overhead and playback responsiveness.

## 2026-12-19 — Signed donation verified

- The app verifier accepted revision 1 from the primary publishing browser. The signed
  amount matched the number served to older clients. Laptop pairing is deferred.

## 2026-12-19 — Production support migration and deployment

- Restored the full SQL export in memory and rehearsed the migration. The Git-ignored
  backup is in DeetsSupport under `backups/20261219T023341Z-pre-publishing/`.
  Applied six statements to production D1. The integrity check and record checks passed.
- Deployed deets-support, then fixed weak ETag matching after a live check. Version
  4cdab9b6-344e-46c4-9999-b164b0ac40fc serves both domains. The preceding pre-rollout
  Worker was 5294285e-4cdb-49e5-9d59-2f4025964980. Verified the pinned public key,
  Apple token, sign-in page, updates, public posts, configuration and anonymous denials.
  No signed admin write or desktop release.

## 2026-12-19 — Primary publishing key

- Validated the browser's P-256 public key locally and verified the app and Worker
  pins match it. The private key stays in the publishing browser. Production setup
  still needs the database migration, Worker rollout and a signed save from the owner.

## 2026-12-19 — Publishing and Owners

- One key per browser signs announcements and Donate totals. The primary browser signs
  device approvals and revocations. Tests cover retained content and stale key lists.
- Owner replies show Aditya for the primary owner and DeetsMusic Support for other owners.
  The app uses the author of the newest owner reply. Old installed versions still have
  the previous fixed name in their toast.

## 2026-12-18 — Fetch launch and download commands

- Recorded [the two Fetch commands](ideas/DeetsFetch.md#opening-and-installing-deetsmusic).
  Fetch owns both actions. No player code changed.
- Added the requirement to discover the current listener on each PC.
  Fetch verified Now Playing, queue, library and catalog reads against
  the installed CLI. Session identity and library revisions remain open.

## 2026-12-19 — Announcements and usage reporting

- Shared the startup configuration, added signed announcement display, expiry and toast
  preferences. Added daily activity, return and playback counters. Kept the existing reports.
- Local Worker tests use in-memory SQLite. The panel checks use a signed fixture in
  [the second profile](ops/checks/announcements.json). Production signing setup remains open.

## 2026-12-18 — Metal Peek cover corners

- Clip the Now Playing image to its own rounded frame. The two side covers
  and the shadow stay outside that clip.
- Added a [Max screenshot check](ops/checks/metal-peek-corners.json) with a
  large Controls radius to catch square corners over the rounded frame.

## 2026-12-18 — Fetch sync decision

- Recorded [revision-based library sync](ideas/DeetsFetch.md#revision-based-library-sync)
  and the selection preference owned by Fetch. Documentation only.

## 2026-12-18 — Fetch library refresh proposal

- Added [revision checks on demand](ideas/DeetsFetch.md#proposed-refresh-policy)
  and recorded the Apple Music provider boundary. Documentation only.

## 2026-12-18 — DeetsFetch search scope

- Scoped [library export and catalog search](ideas/DeetsFetch.md). Docs only.
  No bridge, CLI or player changes. No live searches or playback.

## 2026-12-18 — Appearance color refactor passed

- Verified the [saved colors at startup and during playback](features/appearance-colors.md#december-18-verification)
  in the second Windows app. Checked Mini, Midi, Max and the tray.
  Paused playback, removed the test theme and restored Black & Red Cyber.
- `npm run check` and `npx vite build` passed. The build reported import
  and chunk size warnings. No push, release or deployment.

## 2026-12-18 — Component colors and playlist mosaics

- Separated active controls, links, muted icons, control edges and
  card insets from unrelated color edits. Regenerated tokens.
- Compared [component colors and cached mosaics](features/appearance-colors.md#component-colors-and-cached-playlist-mosaics)
  across all 42 built-in looks with 1.5.3. All 126 JPEG comparisons
  matched. Checked four panels in three looks and two in the second
  Windows app. Restored Cyber Black & Red and closed the second app.
- The remaining work covers skin effects, the Windows editor lifecycle
  and wider screenshot coverage. No push, release or deployment.

## 2026-12-18 — Playing mark, EQ, artwork and Quick settings

- Compared seven looks with [1.5.3](features/appearance-colors.md#playing-mark-sound-artwork-and-quick-settings).
  Checked missing and transparent covers in Queue and Now Playing on
  three looks. Added repeatable checks for both curves in the silent demo.
- Fixed Apple Music and Discord marks on hover and selection in Quick
  settings. Checked the open panel in the demo and hidden second app.
  Restored Cyber Black & Red and closed the second app. Regenerated
  tokens. No commit, push or release.

## 2026-12-17 — Filter and active Library colors

- Extended the Library shots and compared the selected row and three
  active pills with [1.5.3](features/appearance-colors.md#comparison-with-release-153).
  The selections matched exactly in three looks. Recorded the separate
  More icon and Glass differences. Hover, Accent and Reset passed in
  the Lilac Press demo. No app code, installed player or profile changes.

## 2026-12-17 — Appearance color handoff after release comparison

- Updated [the remaining checks](features/appearance-colors.md#final-color-checks)
  and linked them from Handoff and the feature guide. Start with the
  Filter and active Library pills that share the verified Sort fix.
- All 713 tests and the Vite build passed after the last code changes. This
  sitting changed documentation only. No commit, push or release.

## 2026-12-17 — Compared Appearance with the installed release source

- Compared the 1.5.3 demo at `5f6376b` with the working tree. See the
  [coverage and evidence](features/appearance-colors.md#comparison-with-release-153).
  Fixed the hint measurement and kept Replay out of the long checks.
- Restored the selected Library option, direction, pill and filter fill.
  A custom Accent still changes selection. Hover leaves it alone.
  Verified the menu pictures and the second Windows app. Closed it.
- Aditya kept Ocean colors unchanged. Recorded the existing contrast
  failures and both demo alternatives. No commit, push or release.

## 2026-12-17 — Appearance color comparison with fixed clouds

- Repeated Happy Max with the same cloud positions. All 456 ratios
  matched. Compared the other two Max layouts across all 42 looks.
  See the [checkpoint](features/appearance-colors.md#verification-checkpoint).
- Moved focus rings off Headings. Separated resting folds, onboarding
  art and selected Settings controls from Hover. Updated the Diary
  score control and both parts of the Press playhead.
- Added the color isolation shot. Checked both menus open, keyboard
  focus, the Press playhead, mixed schemes and Cancel in the hidden
  second app. Restored Cyber and Black & Red. No new themes saved.
- Checked Fancy Glass on Moonlight and Black & Red in Max A. All 18
  comparisons had the same pass and fail results after waiting for art.
  Regenerated tokens. The full check and Vite build passed. The build
  warned about imports and chunk size. No commit, push or release.

## 2026-12-17 — Appearance color refactor and warm handoff

- Aditya approved the 18 shared colors, the decorative colors and a
  separate collapsible section named for the skin. He excluded 495 × 750
  Max. Updated the editor, shared roles, skin paints and paint observers.
  Added automatic scheme tests and expanded the dev shots.
- The editor passed 25 checks. Seven skin checks and six menu fit runs
  passed. The tray followed a same-ID edit and an outside theme change.
  Removed the six test records, verified the second profile and closed it.
- Fixed demo captures that showed startup or the update card. Stopped at
  the first full Max comparison for a new session. See the
  [checkpoint](features/appearance-colors.md#verification-checkpoint) for
  the Happy contrast differences, evidence and remaining work.
- Regenerated tokens. The full check passed during development and the
  Vite build passed with a chunk size warning. Repeat the full check after
  final edits. No commit, push or release.

## 2026-12-17 — Automatic color scheme decision

- Aditya chose [automatic Light and Dark](features/appearance-colors.md#automatic-scheme)
  with no switch. Added contrast, boundary and mixed-surface checks.
  The refactor and its before and after screenshots are pending.

## 2026-12-17 — Custom theme schemes

- Documented [Light and Dark](features/appearance-colors.md#what-light-and-dark-mean).
  Aditya confirmed there are no existing custom themes to migrate.

## 2026-12-17 — Color test plan

- Added [screen and interaction checks](features/appearance-colors.md#desk-test-checklist)
  for the proposed colors. All remain pending.

## 2026-12-17 — Appearance color review

- Compared the editor with the skin rules and earlier readability decisions.
  Recorded [Appearance colors](features/appearance-colors.md), including the
  separate playback accent, per-skin decoration and shared defaults.
  The 18 general controls are a draft. No player changes in this review.

## 2026-12-17 — Appearance verification and handoff

- Recorded the [built editor](features/APPEARANCE.md) separately from
  [future customization](ideas/customization-widget.md). Aditya will give
  the next edits in a fresh session.
- Fixed the material hook on Base skin. Resolved nested CSS colors in the
  browser before sampling. Verified Metal on Black & Yellow shows gold
  headings and the correct menu swatch without a false contrast warning.
- Passed `npm run check`, `npx vite build`, the 17 editor checks, selector
  choices, keys and hover. The earlier small-window run fit six skins.
  Heavy load caused dropped frames. Motion review remains open.
- Removed the session's test themes and closed the second app. Left the main
  dev window open. No commit, push, deployment or release.

## 2026-12-17 — Direct editing and the two Appearance previews

- Replaced Custom theme with Reset to default. The Base skin block keeps
  the original styling. Theme shows the draft. Added reset, cancel and
  computed style checks to the [editor test](ops/checks/custom-theme.json).

## 2026-12-17 — Named custom themes in Max

- Built the [editor](ideas/customization-widget.md) under the pencil. Saved themes
  use the existing Theme menus and restore their base skin. A skin switch keeps
  overrides. Cancel discards the draft. Other closes retain four or more changes
  for the session. Sharing remains open.
- [Small Max test](ops/checks/custom-theme.json) in the second dev profile
  covered keyboard use, draft retention, duplicates, save, reload, a skin change,
  update and copy. Fixed the WebRooms source path after the Radio guide moved.

## 2026-12-16 — Selected Appearance blocks

- The Skin and Theme buttons show their selected DM menu blocks with
  dropdown arrows. [Handoff](HANDOFF.md) records the next editor work.

## 2026-12-16 — Appearance pencil and choice blocks

- The pencil now turns 15° each way around its tip. The line stays still.
  Skin and Theme use the DM menu's preview blocks, hover ring and active dot.

## 2026-12-16 — Appearance in Max

- The [pencil](ideas/customization-widget.md) between Rewind and Pin opens
  Appearance. Skin and Theme use the existing hand picks. Each pick closes
  its list and leaves the panel open. Compass can open it too.
- [Dev checks](ops/checks/appearance-widget.mjs) cover the pencil, rapid
  clicks, hover, keyboard, reduced motion, changing surface, picking the
  same skin and the smallest Max window. The palette editor is still planned.
- In Max, shrink the volume bar before changing the title to DM. Verified
  the window controls and widget at 495 × 750 with automatic switching off
  in all six selectable skins. With switching on, Max normally changes to
  Midi below 780 wide or 745 tall.
- Four clicks 740 ms apart each completed the pencil motion. The spring
  reached +6.1° and −6.3°. At 16 px the tip moves less than a pixel from
  rest. The full switch to Metal exceeded 50 ms per frame under load.

## 2026-12-16 — Last.fm release note

- Made the approved [release note](ops/RELEASE-NOTES.md) a visible draft.
  Keep the paragraph expanded on the first open after the update.
  The version, build and publish steps are still pending.


## 2026-12-16 — Pause Last.fm lookups

- Reads default off. [Signed access](integrations/LASTFM.md#pausing-and-restoring-lookups)
  uses launch, Donate and the existing daily report. The DeetsSupport change
  is local. No live config, worker deploy or app release. The approved release
  text is above 1.5.3 in [release notes](ops/RELEASE-NOTES.md).
- Keep 30 days of facts on screen and older counts for filters. The Settings
  notice follows access. Keep scrobbling and the queue independent of reads.
  The dev account was disconnected. Tested the send permissions in Rust
  without submitting a play. Verified signatures with a disposable key.
- [Dev checks](ops/checks/lastfm-paused.json) include the Fleetwood Mac cache,
  expired records, a playlist reconnect, and WILLOW’s Apple note on the album
  and song. With only About, remove the empty row and align the note at the top
  beside the cover. The wide box still matches the cover column.


## 2026-12-16 — Last.fm read access

- The dev app logged error 33 on Kendrick Lamar’s artist page. Documented
  [the Pro requirement](integrations/LASTFM.md#api-access-since-2026-12-01)
  for fresh reads and the exemptions for Connect, Now Playing and scrobbling.
  Updated the feature guides and discovery plans. No app changes.

## 2026-12-16 — Last.fm discovery is next

- Aditya chose [Artist](ideas/LastfmArtist.md) first, then [Tags](ideas/LastfmTags.md)
  and [Web Vibe](ideas/WebVibe.md) together. Added implementation plans and
  [handoff checks](HANDOFF.md#open-now). The play-count pill already reads top tracks.
- Archived [Spotify Rooms](archive/SpotifyRooms.md) with its probe results.
  Planning only. No app changes or live requests.

## 2026-12-16 — Polls, customization and remaining engineering ideas

- Updated [owner polls](ideas/owner-polls.md) for Updates. Preserved the October
  choices and separated the release dot from the proposed poll state.
- Archived [DeetsWeather](archive/DeetsWeather.md) and [Cross-skin](archive/cross-skin.md).
  [WeatherSkin](ideas/WeatherSkin.md) needs its own data source. The
  [widget](ideas/customization-widget.md) now covers adapted effects.
- Checked [credential storage](ideas/SECRETS-AND-CSP.md) and [Apple calls](ideas/apple-calls.md)
  against the code. Documentation only. No live API probes or credential changes.

## 2026-12-16 — Ideas index

- Updated the [ideas index](ideas/README.md) to cover the folder. Separated
  design links from historical notes and flagged work that already exists.

## 2026-12-16 — Widget editor and Skinz archive

- Aditya chose the [widget editor](ideas/customization-widget.md) with live preview,
  Apply and Cancel. A card is a fallback only if space runs out. Moved the palette
  design and open questions into the widget doc. Archived [Skinz](archive/SKINZ.md).

## 2026-12-16 — Max customization widget

- Saved the original pencil sketch with the [widget idea](ideas/customization-widget.md).
  Linked the earlier Skinz design. Editor location and save behavior remain open.
  No app changes.

## 2026-12-16 — Engineering case studies and transcript preservation

- [Engineering stories](ideas/EngineeringStories.md) records the audience, first case and
  proposed review process. Aditya chose curated cases first and a cross-project history
  explorer later. The private DeetsLogs proposal covers original files and rebuildable indexes.
- Planning only. No transcripts imported, case studies published or app behavior changed.

## 2026-12-10 — Output devices: his calls and the spike (no code)

- **His calls** (ideas/OutputDevices.md §1, calls 8–11): a new Max title bar button with its own
  panel, not rows in the "Play on" panel (Now Playing is getting crowded); an unplugged pick
  falls back to the Windows default and keeps playing; the default row is "Windows default"; the
  panel's picture is talked through after the spike.
- **The spike, on the dev app over CDP, no sound played** (§3a): with no permission WebView2
  shows one blank output; with the microphone permission granted and no stream opened, 7 named
  outputs with ids; `setSinkId` on the context and on `<audio>` both take an id. With the grant
  taken back, `<audio>` still takes a saved id, the context does not (`NotFoundError`), and a
  context moved under the grant stays there. So the grant is kept short (a lasting one lets any
  page script open the mic with no prompt).
- **Not checked:** `SetPermissionState` from Rust on the release origin; the sound heard on the
  picked output; every MusicKit `<audio>` getting the id.
- Scripts kept in the session scratchpad only (one-off CDP probes).

## 2026-12-08 — A false "signed you out" on live (built, uncommitted)

- **His report:** the "Apple Music signed you out" toast on live while music still played; then
  the music stopped on its own; then Apple's sign-in window showed "Bad Gateway".
- **Read (diag ring + log):** at 16:24:47 and 16:27:32 Apple refused a song license with reply
  `status -1003` (HTTP 200, the first -1003 the recorder has seen, QUEUE.md § License heal), and in
  the same second `/v1/me/storefront` returned 403. The license heal reloaded at once, was refused
  again, and gave up: that was the stop (the second one 14 s before the song's end, so the next
  song's license). A Play 4 s after the first one played the whole song. The developer token is
  good (`app=ok`, expires 2026-12-17). The "Bad Gateway" came from `activate.apple.com`. Reading:
  a short failure on Apple's side, not his sign-in.
- **Built (his call: both fixes):** `apple_check` asks `/v1/me/storefront` again 4 s after a
  401/403 and says "expired" only on a second one (`SIGNIN_CONFIRM_GAP`); a song heard while the
  state is "signin" asks Apple again, at most once a minute (`recheckSigninAfterPlay`), and an
  "ok" closes the toast. TOASTS.md row updated.
- **Decided inside his call (for him to see):** the 4 s gap (the Play that worked came 4 s
  after); the recheck closes the toast silently, with no "working again" toast.
- **His call, same day: a second license try.** When the heal's reload fails, Now Playing stays
  held and the song loads once more 5 s later at the same spot (`healLicenseAgain`, `licenseStep` →
  `healAgain`, QUEUE.md § License heal). Unit test updated; 559 pass.
- **His call, same day: the give-up toast names Apple** (`licenseStopToast`, TOASTS.md): "Apple
  Music had a problem playing this song. Your sign-in is fine. Press Play to try again." Only
  when Apple's checks found no sign-in or network problem; else the plain text. His pick was A
  (no call to Apple's System Status page).
- **Decided inside his call:** the second try is skipped when the heal's Apple check found a
  confirmed sign-in or network problem; the hold's 12 s cap starts again at the second try.

## 2026-12-04 — The media session cover as bytes (built, uncommitted)

- **From a user's suggestion on the board (2026-11-29):** on a Car Thing with DeskThing, the
  title shows and the controls work, but no cover. His first guess was the device's memory.
- **Measured 2026-12-03** with the new `docs/ops/checks/smtc-thumb.ps1`, one reading: an outside
  reader got `thumbnail: NONE` from the live app, while Edge's opened. `smtc.rs` set the cover as
  a link (`CreateFromUri`). The inference: a link reference does not reach another process. The
  fix's probe reading is the test of it.
- **Designed** in features/MEDIA-SESSION.md. **His call: A, one shared download** for the media
  session and AirPlay. Claude's first draft used `artwork_url`; corrected to a fixed 600 px
  template, because `artwork_url`'s size follows the window.
- **Built:** `cover_bytes.rs` (the download, 8 covers kept, a 10 s limit, one download for two
  callers at once, never a signed link); `smtc.rs` sets the title at once and the cover as bytes
  from the async runtime; AirPlay's `fetch_artwork` uses the shared download. `npm run check`
  passes, with two new Rust tests on `url_of`.
- **Also fixed:** on a station the cover is `artwork_url` only. The template comes from the
  queue's current entry, which the player does not follow in radio mode, so it could be an older
  song's cover (the old `smtc.rs` had this; for AirPlay it would have been new). Test added.
- **Release check 9** (sync commands): passes after the change.
- **Not run:** the probe on the dev app. The `dev:app` Claude started printed `^C^C^C` at build
  step 527/529 and exited; the cause is not known. The desk test (MEDIA-SESSION.md §6) is open;
  step 7 (HomePod) is his. The before reading was the packaged live app; the after reading will
  be the dev app, so the run on an installed build is his.

## 2026-12-02 — deetsmeter: three steps for a window opened by a shortcut (built, uncommitted)

- **His call, from another project's sitting:** "Extend deetsmeter" to capture, frame by frame,
  a small always-on-top window that a global shortcut opens and that grows upward, rather than
  copy the tool into that project.
- **Added** `hotkey`, `wait_window` `title`, `watch` and `qpc_t0` (ideas/music-app-comp.md
  §17.9). Only additions; no DeetsMusic run file changes. `cargo build --release --offline` in
  `tools/deetsmeter/` passes. Not run yet against any app.
- **Later, same day:** `hotkey`, `wait_window` `title` and `watch` ran against that app (98 frames
  kept). Then added `spawn` and `watch` `check_bottom` (the owner chose a drive that never takes
  his focus or keys). Built; `spawn` not run yet.

## 2026-12-02 — The Microsoft Store page: Claude runs it

- **His ask.** Claude manages the Store page: updates, marketing, optimizing. Rules (his): never
  spend money, his yes before each submit, listing text in his own words (no `[ph]`).
- **Tools.** Chrome reads Insights, certification reports and the public page. The `msstore`
  CLI (0.4.4.3, in his terminal) signs in through a new Entra tenant
  (`DeetsSolutions.onmicrosoft.com`, he made it) and an Entra app, *DeetsMusic Store CLI*.
  Developer was refused ("Insufficient Privileges"); Manager (his yes) reads every part of the
  submission. He pasted the key; Claude never read it. STORE.md §2–§3.
- **Found.** 5 page views and 2 installs in the month to ~27 Nov; 1.5.1 never submitted; the
  October 10.2.4.2 "drivers" failures most likely passed on the no-drivers notes; the API has no
  minimum Windows version for an EXE app. STORE.md §4–§6, §8.6.
- **Drafts.** Short description, description, 12 features and 7 search terms from his Reddit post
  and site lines; "kinda stinks" cut. His call: the Windows 11 *Requirements* line. They go in
  with 1.5.2 (STORE.md §8).
- **Later the same sitting.** 1.5.2 submitted with the CLI on his yes (one retry; STORE.md §3.4).
  His calls: the Store button first on deets.solutions/deetsmusic (the download goes soft, `cid`
  tags per button), and a *Rate DeetsMusic* row in Settings › About and at the bottom of the
  updates panel (STORE.md §7). Not yet desk-tested: needs a dev runner restart (the capability
  file changed).

## 2026-12-02 — Explicit songs lifted

- **The ticket.** `s1cMz4u2FjoUhSFr` (1.5.1, Switzerland): explicit songs still blocked. The user
  replied that a new sign-in did not help. The live hosted page sends `itre`; MusicKit's
  `authorize()` always gives a real boolean.
- **His call: "Let's lift everything."** `applyRestrictFlag` sets `restrictedEnabled = false`
  always. The sign-in notice, the update card's *Explicit songs* block and `needsSignIn` are gone;
  `explicit-sign-in` tests `false`. QUEUE.md § Explicit songs lifted.
- **Decided inside his call (for his review):** keep the "Your Apple ID doesn't allow explicit
  songs" notice for a refusal from Apple's server; keep saving `itre`, logged only
  (`appleSaid`); keep the audience mechanism.
- **Desk test passed** on the dev app: a hosted sign-in with `itre=1`, then HUMBLE. (explicit)
  played (QUEUE.md § Explicit songs lifted, *As run*).
- **1.5.2 published** (`b7893d7`), his calls: the card opens only for `explicit-storefronts`
  (a new group: the cached storefront is one of the 14); no Screen Time sentence in the notes;
  the hand test waived. Every publish check passed (RELEASE.md §0a).

## 2026-11-23 — "1.5.1 freezes on 100%": a mislabeled week; health reports per version

- **Read, not guessed.** The support D1, `usage_counts`, W47 live: 1.5.1 had 1 health report,
  with 1 freeze (`Stuck@none`, back in 5–15 s). 1.5.0 had 3 of 31, 1.4.2 had 0 of 6. W46 1.4.2
  had 12 of 50. 1.5.1 went live at 01:43 UTC on 2026-11-23 (W48), so no W47 minute ran on it.
  The report's `v` was the version that sent it.
- **His call: one report per version.** Built in `usage.rs` and `usage.ts` (USAGE-COUNTS.md
  §3.3a). `npm run check` passes (559 + 130 tests). Committed, not released.

## 2026-11-21 — The spacePlayPause deploy; two old worktrees removed

- **Deployed (his word: "go ahead with the deploy").** DeetsSupport `9ebbc33`, `spacePlayPause`
  on the usage allow-list, version `9f52a2b5` (rollback `2111d1e0`, which matched `111a315`, so
  only this one line went out). The worker holds no sockets. After it: `/health` 200,
  `/config?app=deetsmusic` 200, the 1.5.0 Setup.exe (the Store's Package URL) `HEAD` 200.
- **Removed (his ask).** The worktrees `../DeetsMusic-030` (detached at 0.30.0; its two edited
  check scripts were byte for byte the same as `main`) and `../DeetsMusic-identity` (an untracked
  `spike/` of 81 MB: a Beta app copy and the 2026-10-16 identity test package, no source). The
  `identity-spike` branch is kept; it is in `main`.

## 2026-11-19 — Live on the Microsoft Store: how updates work

- **His word.** DeetsMusic is live on the Microsoft Store; the Package URL is the 1.5.0 Setup.exe.
- **Read.** The listing is a Win32 app (USAGE-COUNTS.md §12.1), so the Store installs once and
  the app's own updater does the rest. `updater.ts`: the first check 30 s after every launch,
  the first included, not gated on sign-in; Automatic by default. `publish-update.mjs` deletes
  nothing on R2.
- **Docs.** RELEASE.md §4c (the listing, updates, four rules, the open first-start question);
  the HANDOFF Store line now says live.
- **His call.** A new Store user gets the latest version because we resubmit the Store with every
  release ("Resubmitting works"). Added as RELEASE.md §0 step 6; §4c rule 2 and its Decided
  paragraph say why. The update at the first start was not chosen.

## 2026-11-16 (late) — 1.5.0 published

- **His ask.** Mark 1.5.0 so the update card opens after the update; look at the card on the dev
  app; then build and publish, and push everything once the Cities session had committed.
- **Notes.** `### Show after update` added to the 1.5.0 entry (`3105d1b`). The Play/Pause on Space
  `NEW_MARKS` line already opened the card for a 1.4 → 1.5 update; the mark keeps it so if that
  line changes. `__updateCard.preview("1.5.0")` on the dev app showed the 1.5 page, his intro, the
  three Start open leads, and Playback › Play/Pause on Space under New settings.
- **Release.** `npm version 1.5.0` (`f79cef2`), `npm run release` (release-check ok), hand test
  skipped (his call), `npm run release:publish`. Every *Check a publish* route answered as it
  should (RELEASE.md §0a). The demo step waited on DeetsSolutions: master had 2 Cities commits that
  were not pushed yet; the Cities session pushed them itself (`d9476e4`), then the demo went out
  (`ddb0198`).

## 2026-11-16 (night) — 1.5.0: the checks and the three desk tests on his PC

- **His ask.** Steps 1 and 2 of the 1.5.0 line in HANDOFF.
- **Checks.** `npm run check` passes (556 tests, docs:check, cargo check, 136 Rust tests) and
  `npx vite build` passes. On the way: the usage-keys test failed until his DeetsSupport checkout
  was fast-forwarded to `9ebbc33` (nothing deployed); C: had 0 bytes free, so the 24 h prune
  (2.4 GB) and, his yes, `src-tauri/target-second` (7.8 GB) were deleted.
- **Desk tests, scripted on the dev app** (`docs/ops/checks/`: `space-play-pause.json`,
  `compass-apple.json`, `restricted-fake.js`). Space passed. Restricted songs passed on a faked
  `CONTENT_RESTRICTED` (his Apple ID allows explicit songs). The Compass passed but for one
  fault: the Apple Music chip never reads "…" while the call is out (`render` builds the chips
  before `askCatalog` sets `catalogBusy`). **Fixed (his yes):** `query` counts a term not asked
  yet as out. tsc, 556 tests and vite build pass; the Compass list reran clean on a fresh page.
- **Doc fixes.** COMPASS.md §2e step 4 said `=2+2` (not a sum to the bar; now `2+2`); QUEUE.md's
  test expected two `restrictedSkip` lines (the first skip is a `deadNext` with `bank: false`).
- **Played on the dev app:** *Rye Lane (Original Score)* and "The Chain"; left paused.

## 2026-11-16 (end) — A warm handoff: HANDOFF pruned and corrected

- **His ask.** Docs ready for a warm handoff; he goes on in a session on his PC (Partner Center
  needs his browser, which a cloud session has not got).
- **HANDOFF.** One 1.5.0 line at the top of Open now: what is on `main`, the checks and desk
  tests left, the deploy, the release steps, the forum replies. Pruned: the 2026-11-03 to 11-05
  "Built, not released" sections and the 1.4 listen-count section (all passed by his word and in
  the 1.4.0 notes), kept as one "Open from 1.4" line for the Donate panel's open questions.
- **Corrected.** The Store line said the Demo login worker was not deployed. It is: `41dc442` is
  in DeetsSupport `master` under the 2026-11-06 deploy (`f2b7028b`). Claude repeated the stale
  line to him earlier today; this entry is the record of the fix.
- **Read.** `live_errors` W46 into the freeze line: six new freeze kinds, most placed `none`.

## 2026-11-16 (later) — Apple Music in the Compass; 1.5.0 notes

- **His calls.** Version 1.5.0, so the new rows get their own update-card page (it is a page per
  minor line). The notes, his intro "A couple quick updates!!", two notes start open. The
  Compass ticket (`no37Szdt3ow1vnuE`) the costly way: 1A, 2A, 3B (no setting), 4A.
- **Built.** COMPASS.md §2e: `searchCatalog` after the 300 ms pause, an "Apple Music" chip,
  12 rows that open in the Search card or play. A loading clip `load-compass-apple`.
- **Decided inside his calls (for his look).** "…" in the chip while the call is out (no
  spinner: a chip has none); no call for a command row or the calculator; the row mix (1 artist,
  3 albums, 6 songs, 1 playlist, 1 station); Enter on a song opens its album (the library
  rows' rule); a closed bar drops the pause; a failure shows no chip and no toast; the note and
  "Apple Music results in Ctrl+Space" first in Start open.
- **Checked.** tsc, `npm test` (556), docs:check. Not run: vite build, the desk test (dev app).

## 2026-11-16 — Two live tickets: restricted songs, Play/Pause on Space

- **Read.** Five posts wait on him (`live_reports`). The live MCP returns no `meta`, so a post's
  log tail is his to paste (LIVE-MCP.md §3.8); he pasted the tail of `hGjdjlE2I7PE1C5-`.
- **Found, `hGjdjlE2I7PE1C5-` ("won't play E-rated songs", v1.4.2).** Every failure was
  `CONTENT_RESTRICTED`: the Apple ID does not allow explicit content. Ours: a bare "Couldn't
  play", a health check per click, and the end-of-song heal took the song for dead and stopped on
  the next restricted one. Not the Clean recipe (no `rule:` line).
- **Built (his "yes, build it").** `isRestricted` (pause-rules.ts, tested), one named notice,
  no heal on a click, auto-advance skips past restricted songs (≤ 10, never banked). QUEUE.md
  § Restricted songs.
- **Found, `Ifdw99vR5TYBOeLY` (Space).** A button clicked with the mouse keeps the focus, and
  main.ts leaves Space to a focused control, so Space pressed it again.
- **His calls.** A setting, default Off (2c); in Playback; the label "Play/Pause on Space"; a rule
  key. Built: `spacePlayPause`, a capture-phase listener. COMPASS.md §5.
- **Decided inside his calls (for his look).** The notice text; 8 s on screen and at most one per
  8 s; skip at most 10 in a row; a click on a restricted song does not skip; with the setting On,
  `select` keeps Space too, and a held Space toggles once; the row hint's words; `since: 1.5.0` (his call: 1.5, so the Space row gets its own update-card page).
- **Checked.** tsc, `npm test` (556 pass), docs:check (the 13 fails are sibling repos not in the
  cloud container, the same on a clean tree). Not run: `vite build` (needs ../DeetsSolutions),
  cargo, the dev-app desk tests (Windows only). `npm run usage:keys` changed DeetsSupport
  `src/usage-keys.js`: its deploy is his call.


## 2026-11-11 — Web vibe, on paper

- **His ask.** Use Last.fm tags in the playlist web to align the vibe.
- **His calls.** Tags also bring in songs with no credit link (changes PLAYLIST-WEB.md §3 when
  built). The target is the seed's own tags (song, then album, then artist); a chip overrides it.
- **His concern.** Song tags are weird. Claude proposed the two-key check: a tag song needs 2
  shared tags, each backed up by its album or artist, or by a high weight.
- **Written, not built.** ideas/WebVibe.md. Open: the tag songs' share, and the numbers (probe first).

## 2026-11-11 — The look on screen and today's sun on GET /settings

- **His ask.** The Lil Deets Discord Activity read the `theme` / `skin` rows, which are his own
  pick (`ownSetting`), so it missed the look schedule, rules and a held manual pick. It also had
  no sun times for Happy's sky (ACTIVITY.md §14.3 in `../DeetsDiscordBot`).
- **Found.** `GET /health` already reported the painted `theme` / `skin`. Only the sun was new.
- **His call: a `look` field on the `GET /settings` reply** (not a new route, not read-only rows).
  `{theme, skin, sun}`: the painted ids, and `sunTimes(today)` with no Sun shift, or
  `"day"` / `"night"`. Not on `/health` (no token there). AGENT.md §6 › The look on screen.
- **Decided inside his choice:** read at call time from `data-theme` / `data-skin`; `sun` always
  present, whatever the skin; on every list reply, with or without a section.
- **Not done:** the bot side (his repo); no release.

## 2026-11-10 — "DeetsMusic isn't running" while it runs; the Claude Desktop extension

- **His question.** Does a live user see the CLI or MCP say the app is not running while it runs?
  Today's case was owner-only: the debug CLI reads only the dev token (`cli/src/main.rs` `IDS`).
- **Found, live reach.** The `.mcpb` shim looked only at `%LOCALAPPDATA%\DeetsMusic\cli\` (NSIS).
  Velopack installs to `…\current\cli\` and adds nothing to PATH. So from 0.28.0 to 1.4.2 Claude
  Desktop told every user "DeetsMusic is not installed on this PC". Also reachable: `/health`
  calls `is_visible()`, which waits for the UI thread, so a busy or frozen app misses the CLI's
  400 ms probe and reads as "isn't running". Not reachable live: beta ↔ release (beta paused),
  token rotation (no caller), a port outside 47825–47828.
- **His call.** Fix the shim first.
- **Built.** The shim tries `current\cli\`, then `cli\`, then `where`; bundle 1.0.1, re-packed.
  Run by hand over stdio against the installed 1.4.2: it started that CLI and `now_playing`
  answered. MCP-INSTALL.md §8d and AGENT-SETUP.md's table say how a user with 1.0.0 gets the fix.
- **Open.** It ships with the next release. Not done: the message that tells the three states
  apart, `/health` off the UI thread, the MCP cache that keeps a 401.

## 2026-11-09 — Search by Last.fm tag, on paper

- **His ask.** Search by the Last.fm tags on an album he likes (*A Real Romantic*, ELIZA).
- **His calls.** Look up only the rows on screen. A second tag adds its rows; narrowing must also
  be possible, in a drill-down UI that we design later.
- **Probe, live.** A tag's albums read in 1 or 2 calls. Two tags overlap on 0 to 5 albums, so
  narrowing alone gives a nearly empty page. A crude lookup found 8 of 15 albums on Apple.
- **Written, not built.** ideas/LastfmTags.md.

## 2026-11-09 — Where Add to Queue puts songs

- **Read.** His report: Add to Queue on a pinned playlist "didn't go through". The live ring
  showed both presses landed: `modelUpLen` 4156, then 4181, behind a 4,134-song Library play. A
  success gave no notice. After his pin Shuffle, Up Next held 74 rows (24 + the 50 he added).
- **His calls.** Two Settings › Playback rows; End of queue for an existing install, After added
  songs for a new one; the notice on, with the positions.
- **Built.** QUEUE.md § Where Add to Queue puts songs, with the desk test. `queue-sync.ts` holds
  the rule and the text, with 4 tests.
- **Run on the dev app (his ask).** `checks/add-to-queue.mjs`, the real right-click on the pinned
  tile, muted: 37 checks pass. Found: the notice waited for MusicKit and came over 2.5 s late near
  the top, so it now shows when the model takes the block. Not run: `dev:fresh`, which wipes the
  dev profile (unit tests hold the new-install default), the History card's press, and a room.
- **Seen, not changed.** The dev profile has `openingPending` true: the grand opening has opened
  on every load since at least 11:18, before this work.
- **Deployed (his word: deploy if service would not drop).** DeetsSupport `111a315`, the two keys
  on the usage allow-list, version `2111d1e0`. The worker holds no sockets. Before this the live
  worker matched the previous commit, so only the two keys went out. `/health` and `/config`
  answered 200 after. Rooms and Friends had no change and were not deployed.
- **Uploads, read for the 1.4.2 gate.** No `sound:uploadCors` in the dev or the live log, so the
  fix has not run. The 9 files in the dev `upload-covers/` are 9 Apple playlists' custom covers,
  not uploaded songs. DESK-TESTS.md B25 stays open.
- **Later the same day: his WAV synced, and the silence is tested.** On the dev app: effects off,
  Match loudness, the Equalizer, a catalog song after it, the upload again. The real download sends
  the CORS header, every routed case has signal, no `sound:startLost`. UPLOADS.md §4 *As run*. The
  file has no tags or cover, so the album and cover steps (§5 steps 1–3) stay open.
- **Then the tagged album (10 MP3s).** One album, covers load. New fault: the last track of an
  upload album never played, and a queued upload was lost.
- **Fixed, his word ("the queue is the holy grail").** MusicKit was starting the next upload; our
  repair stopped it at a 50 ms `ended` state. The repair now waits 400 ms and looks again, and the
  list end waits for a repair. UPLOADS.md §6, with the runs. `checks/upload-next.mjs`.
- **1.4.2 notes, his OK; a local `1.4.2-rc.1`.** His 1.4.11 would have ranked above 1.4.2, so the
  worker would not have offered it; he chose rc.1. A test build now shows its release's settings
  on the update card (`releaseOf`). The version files stay uncommitted until the 1.4.2 publish.
- **On the rc, his uploads.** Clean song changes. Discord refused every upload's card: the signed
  cover link is over its 300 limit. Fixed at the source, `artworkUrlOf`. UPLOADS.md §3.
- **Freezes: still not traced, now measurable (his go; he said not to search the bug logs).** The
  report carried a count and nothing else. It now carries the place and the length as error kinds,
  with no worker change. Run on the dev app: its UI thread suspended for 8 s. LOGGING.md.
- **1.4.2 published (his go, the hand test waived: "since you've rated the real risk low, good to
  go straight to 1.4.2").** From `7e3cf8d`, with 1.4.2-rc.1 held out of the feed (`_held-1.4.2-rc.1`).
  RELEASE.md §0a has the checks.

## 2026-11-09 — The Discord card's bar (ticket `aTUQ4mJV38oHs3-V`)

- **Read.** The live ticket (1.4.1, wrong length, or about a minute on a new song), the reporter's
  log as he pasted it, `presence.ts` and `player.ts`.
- **Found, not reproduced.** At a natural song change the card takes the previous song's position
  and length. The log cannot prove the bar: `presence:set` does not record the times it sent.
- **His call.** Option 1: also correct the bar on a resume, a seek and a Repeat One loop.
- **The 11-08 work, run on dev apps (his ask).** Signed out (the `--second` profile, its token set
  aside and put back): no sync, no `[playlists]` error, the one expected MusicKit warning. Signed
  in: `playlists: mirror synced, 48 playlist(s)`, no console error. Not forced: the wallpaper's
  empty-slots race and a real network drop (the drop rule has unit tests). Committed 8e3b639.
- **Built (his go).** FRIENDS.md §8.9a: `src/presence-bar.ts` with 15 tests, `presence.ts`, and
  `durationMs` on the player state. `checks/presence-bar.mjs` runs it on the dev app.
- **A slip.** The check's first version caught the calls with CDP's Fetch domain. Its reply broke
  Tauri's custom protocol, and real cards for "Here Comes the Sun" were on his Discord profile
  from 11:23:38 to 11:24:45. The script now wraps `window.fetch` and proves the wrap first.
- **Not run.** The card on a real Discord profile after the fix; that is his look.

## 2026-11-08 — The client errors on the admin page

- **Read.** W45's 21 error kinds through `live_errors`, each traced through the shipped map. All
  wear "new" because W45 is the first week with fingerprints. Most places came from 1.3.1, in
  reports sent after the update to 1.4.1 (USAGE-COUNTS.md §16.3). The largest groups are background
  Apple reads that failed; the counts show `apple.library.net` on 10 installs. Reports carry no
  message, so that cause is inferred. The CSP is ruled out: W45 has no `csp-*` class.
- **Fixed (his word: what carries no risk).** The Playlists card no longer syncs while signed out
  (`playlists-card.ts`); a sign-in still syncs. The cover wallpaper builds its slots again when a
  leave's fade emptied them (`wallpaper.ts`, a TypeError on a song change). `errors:where` reads
  the shipped map when a version folder holds several.
- **His call.** A background read that got no answer is a warning, not an error (`net-drop.ts`,
  five call sites). An HTTP status from Apple stays an error. The drops still count as
  `apple.<group>.net`.
- **Not changed.** MusicKit's rejected fetches stay as they are. Freezes (7 of 25 reports on
  1.4.1) are not traced.
- **Not run on the app.** `npm run check` and `vite build` only. Hand test: `npm run dev:fresh`,
  no `[playlists] sync` error before sign-in; the playlists appear after sign-in.

## 2026-11-07 — 1.4.2 notes, the upload CORS fix, Claude's desk tests

- **His calls.** The 1.4.2 notes drafted (RELEASE-NOTES.md); the upload silence fix built now,
  his test with a real upload before the publish (UPLOADS.md §4).
- **Run on the dev app (DESK-TESTS.md §5).** A6 passed (the Diary's copy through Rust's
  clipboard). B26 passed, scripted (`checks/forward-click.mjs` 13 ok; `checks/forward-swap.mjs`
  7 ok with the real back and forward buttons over CDP). Rewind's memory passed (120 → 120).
- **Not run.** B25: no upload in the dev library; his WAV files must be added in Apple's app.
  B27: it needs two apps as friends on the live Friends worker.
- **A slip.** A first click on a Library row PLAYED a song (the Library was in its Songs view):
  about 30 s of "Stuff We Did" and one partial play in the dev library. Paused at once; the
  forward script now refuses to run outside the Albums view.
- **Put back after the runs.** The layout (Library, Home, Search, Playlists), the Library's
  Songs view, `goToTarget` "fits". The card picks ended Search's grow over the Library.

## 2026-11-07 — Forward click and the friend's name on the cover

- **His calls.** F1 A (Forward redoes a drill swap), F2 A (no on-screen control); N1 A (the pill
  names the friend, the sub line is the artist), N2 A (bottom left), N3 A ("Sam +1").
- **Built.** DRAG-DROP.md §6b (engine, layout, Album Reviews, Rulez, the update card's Older
  page); friends-shelf.md §6 (`whoPlayed`, `pillText`, one new unit test). tsc, 526 tests,
  docs:check and `vite build` pass; `npm run tokens` for the four `--tile-friend-*` aliases.
- **Not run.** Neither desk test (B26, B27): the forward button needs his mouse, and the pill two
  apps. No shots run (his rule, 2026-10-21).

## 2026-11-07 — Before 1.4.2: the board read, four small fixes

- **Read.** The live forum, every DeetsMusic post. Open on the board: lyrics (two posts), the
  Microsoft Store, the icon, non-ultrawide text size, the two 1.4.2 bug fixes already built, and
  **forward click**, promised for 1.4 and not built (HANDOFF › Open now).
- **Built (his go on all four).** The Diary's copy falls back to Rust's Win32 clipboard when the
  page's clipboard refuses a window without focus; the Donate panel drops an older reply; the
  Rewind card keeps its list's scroll (the last card-memory gap); each stored choice is checked
  against its options at load (`settings-check.ts`, 5 unit tests). `npm run check` and `vite
  build` pass. Not run on the dev app: his hand test, in HANDOFF › Open now.
- **Decided inside his go.** The page's clipboard stays first and Rust is only the fallback. The
  demo's fallback throws (no OS clipboard there). Rewind restores the runners-up list only, not
  the open info box. A dropped setting logs to the console, with no toast.

## 2026-11-07 — The admin MCP: the sign-in test worker

- **His calls.** The name DeetsMusicAdminMCP, and go on the first build step (LIVE-MCP.md §5). He
  asked to set Access up from the CLI.
- **Built and deployed.** Zero Trust turned on (team `deetssolutions`; `deets` was taken), an email
  code sign-in, an Access app with Managed OAuth for his email only, and a worker with one `ping`
  tool. [LIVE-MCP.md](ops/LIVE-MCP.md) §8.
- **Checked.** A call with no sign-in gets a 401 that points to Access's OAuth data; the
  workers.dev address does not answer.
- **Open.** He connects from claude.ai, the phone and Claude Code (§8.3).
- **Later the same day: the sign-in test passed** (`ping` from a Claude Code session), and at his
  "build them" and deploy go, 0.2.0 went live: six tools on the live D1 by fixed SELECTs, the last
  look in KV, and the flag rules moved into one shared file, `DeetsSolutions/.../admin/flags.js`,
  which admin.js now calls. LIVE-MCP.md §8.4–§8.6.
- **The first run.** After he reconnected the connector, every tool answered with live data
  (§8.5a). Two text faults fixed in 0.2.1, deployed at his word and checked. Committed and pushed at his word:
  DeetsSolutions 3cedf63, these docs, and the worker in its own private repo.

## 2026-11-06 — Uploaded songs: the album key and the covers

- **The report.** "Local files not working" (post `tWWvv_5rQO-fuzPX`): no sound, an album split
  into single tracks, most covers blank. He has no uploads, so the causes came from the log, the
  code, `musickit.js` and Apple's replies.
- **Fixed, his word: the two proven faults.** The album key held a signed link, and a signed cover
  link lasts 24 hours. [UPLOADS.md](features/UPLOADS.md) §2, §3. Unit tests pass; no upload was
  played or synced.
- **Not fixed: the silence.** UPLOADS.md §4. He offered an MP3 to test it (DESK-TESTS.md B25).

## 2026-11-06 — A friend's row shows the name they typed

- **The report.** A user on 1.4.1, with 3 accounts: every friend reads "Friend", not the name in
  the field (post `aSze2eBDK5O6Bb3Q`).
- **The cause.** Add by code passes an empty name, and `clean_name` saved the word "Friend". The
  row took that word as your own name for them. This was so for every friend added by code since
  0.12.2, and the row never read `theirName`.
- **The fix.** [FRIENDS.md](integrations/FRIENDS.md) §21. Your name wins, then the name they typed,
  then the code. No worker change. Committed at his word, not released.

## 2026-11-05 — The 1.4 notes in order of use; an underline on each lead

- **His ask.** An intro on the 1.4 page, and the notes in order of impact and estimated use, from
  the usage counts. He writes the intro himself.
- **Read.** Live D1, week 2026-W45: 74 active installs, 70 settings rows, 49 installs that sent
  feature counts. Double-clicks, pauses, sorts and Search use have no count, so those places are
  estimates. `maxStageSide` is on the app's list but has no value in the live rows.
- **Done.** The 16 paragraphs of the 1.4.0 entry moved, text unchanged, *Double-click to play*
  first. `.uc__lead` takes the Settings group label's underline (UPDATE-CARD.md §3.22).
- **Also done.** His intro (`### Intro`), in his words. A `### Start open` list of 5 leads, his OK.
- **1.4.1 (his ask, for his local install).** 1.4.0 was installed and never published, so it was
  held in `installers/velopack/_held-1.4.0/` (RELEASE.md §1b) and the entry and the 12 `since` lines
  became 1.4.1. Built and signed from the uncommitted tree; the delta is from 1.3.1. Not published.
- **Pushed (his ask).** DeetsSupport `fe6ed45`, DeetsSolutions `227a9ac`: the Donate total. The
  worker deploy is his, with a reminder set for 2026-11-06 09:00.
- **Published (his go: "fine to publish").** 1.4.1 from `acdad49`, every check in RELEASE.md §0a's
  row passed. Then the worker, his word (`f2b7028b`), so the reminder was deleted.
- **Open.** His look at the underline, on 1.4.1. Demo login's hand test. The Donate tab on live.

## 2026-11-05 — The synth grid, on paper

- **His idea.** A Max only minigame: a 6 by 12 grid, a drum and a basic piano, a loop that locks in so the
  user can layer. Saved as `docs/ideas/synth-grid.md`. §1 is his words. The rest is a proposal.
- **Read.** No synth code exists. The synth joins where a clip joins (`sound.ts`, into the tap),
  but `playClip` plays one at a time, so it needs a new input. Nothing is built.
- **Open.** The forks in §6. Not measured: the press-to-sound delay on the `playback` context.

## 2026-11-05 — 1.4 prep; the Donate total on paper

- **His calls.** 1.4.0 is dated 2026-11-06. He hand tests tonight and plans to publish in the
  morning. The Donate desk test is done. The bars look good for now. The now mark is done, and it
  stays out of screen readers.
- **Done.** `npm version 1.4.0`. A *Truer Last.fm counts* paragraph in the 1.4.0 note, for *Count a
  song's plays by* and the album name fix. The HANDOFF lines on the DeetsSupport usage copy
  corrected: it is pushed and matches the app's list, and only the deploy is left.
- **His ask.** Set the total on the admin page, and a worker returns it to the app
  ([ideas/donations.md](ideas/donations.md) §5). His calls: in 1.4, a new Donate tab, the fill
  slides, bars only, the privacy line corrected, no `[ph]` on the website.
- **Built.** `donate.rs` and the panel's read; `POST /admin/donated` in DeetsSupport and the Donate
  tab in DeetsSolutions, neither committed nor deployed.
- **Tested.** `donate-total.mjs` on the dev app: the real call answers `null` (no row yet); a new
  amount slides and is kept; the same amount and reduced motion move nothing; $400 fills both bars.
  **Not run:** a real row end to end, the admin tab in a browser, the break-it pass (§6.6).
- **The 1.4.0 build.** `npm run release` stopped at `release-check`: check 5's `__marks` matched the
  CSS class `donate__marks`, the first release with the panel. It is not telemetry. The check now
  matches the handle only. The packed build had not changed, so the check ran again alone and
  passed, and the Setup.exe was copied by hand, the step after the check. Built from an uncommitted
  tree: `installers/DeetsMusic_1.4.0_x64-setup.exe`. Not installed, not published.
- **The break-it pass (three Sonnet agents, his go).** Two real faults, both on the admin tab, fixed:
  a failed read showed 0, so Save could wipe the real total (now `GET /admin/donated`, and Save
  stays off), and every failed save said *Try again* (a 403 now says to sign in). Neither touches
  the installer. Left, low risk: an older reply can land last on rapid opens; an open panel comes
  back on Midi → Max, as the updates panel does; a deleted row keeps the last amount, so 0 is saved
  instead.
- **Tested on a local worker, in headless Edge.** The route refuses a signed-out call, another
  Origin and each bad value; a save reaches `/config` as a number; the tab reads, saves, stops 7.5,
  keeps Save off on a failed read, and says to sign in on a 403.
- **`sound:measurements`.** It read 23 songs at this launch, so the table loads. The 0 fits a table
  with no rows yet, before the first finished song. Closed.
- **Not driven:** the pill with `lastfm_artist_top` failing. The forced failure never fired: the
  album's counts were already kept.
- **Not explained.** `sound:measurements {"songs":0}` from the ear test: the dev app was down, and
  the log files do not hold the line.

## 2026-11-05 — The Discord server; board posts as Discord threads, on paper

- **Done.** The DeetsOTD bot joined the DeetsMusic server. He gave it Administrator through the
  invite link. Nothing on the server changed.
- **His calls.** A bug filed in Discord is open. A Discord person shows on the web as their
  Discord name with a Discord mark. Doc only for now.
- **Written.** [integrations/discord-board.md](integrations/discord-board.md). No code, no deploy.
- **Found.** The app's install link has only `applications.commands`, so the first install added
  an integration and no bot user. An invite needs the `bot` scope.

## 2026-11-05 — The cap in every build; the short panel line; Quieter after sunset

- **His calls.** The panel's line is "7.0 dB quieter", with no "this song" or "for now". No cap row.
  A recipe sets Quieter after sunset and his own level after sunrise.
- **Built.** `capMode` is `until` in a release. `soundLoudTarget` is a rule key, read with `effective`.
  The recipe `sunset`. The rows and fold renamed, the fold text and the 1.4.0 note rewritten; the note
  also gains the listen pill and the album columns.
- **Found.** `daylight` had no value with the look schedule off, so the recipe would never hold; it
  now follows the sun. A level is a number and a Rulez choice is text: the sentence read "-18" until a
  test caught it (`labelOf`, `doWordOf`).
- **His word, after that.** The pills look good. The album light's default is 80 % (the code had 0
  on Press and Cyber; 80 is Ocean's). Demo login and the deploy wait for 1.4 installed here.
- **Tested.** `sound-cap.mjs` 16 ok on the dev app; no release build was run.
  `daylight` read true on the dev app with the schedule off. **Not run:** the recipe across a real
  sunset.
- **The §7.3 heaviness check is dropped (his call).** Match shares the Equalizer's graph and is off
  until a user turns it on. It never ran, so no number exists.
- **Closed by his word.** The short panel line, Ocean and the Glass text, and the recipe. Demo login
  and the deploy wait for 1.4 installed here, with no reminder until then.

## 2026-11-05 — His looks for 1.4; the ear test starts; one call for an artist's plays

- **His word.** An album's columns in a grown Search card look good. The album light looks good, and
  is fine at scale and on hanging edges. Its default stays open.
- **Every new song sat 7 dB down: as designed, read from the ring.** His target is −16, so the start
  guess is −16 − (−9) = −7 (`sound:capOn {"startDb":-7}`). No raise comes before 20 s. The cap cuts
  under that only when a 3 s level passes −7 LUFS (−14 less the −7 of gain). One song reached −7.9.
  The first finished song measured −10.3 and took −5.7. The ring's `sound:measurements {"songs":0}`
  at launch was not explained.
- **The pills are slow (his report).** A song whose names differ takes 3 `track.getInfo` calls, so
  750 ms a song by the pace; the log shows 0.7 to 2 s a song. Last.fm has no batch for
  `track.getInfo`, and `album.getInfo`'s songs carry no plays. **`artist.getTopTracks` with
  `limit=1000` does:** 283 to 526 ms, 410 to 782 KB, and *Get Lucky* and *Motherboard* read the same
  as `track.getInfo`.
- **His ear test passed ("Ear test is good").** No values changed. Step 5 is next.
- **Built: one call for an artist (LISTENERS.md §10.5).** Against 58 kept rows of 19 artists: 57
  matched, 0 lower, 4 higher. On the dev app *AM*, nothing kept: one call, 12 songs, no
  `track.getInfo`. `listen-pill.mjs` passes. **Found and fixed:** `FORMS_SINCE_MS` was tonight's
  midnight, so every multi-form song was asked again on each run (*Clarity* twice in ten seconds).
  Not run: a failed list call, a mixed playlist.

## 2026-11-05 — The PayPal link in the Donate panel

- **His ask.** He sent the PayPal donate address.
- **Built.** *Donate with PayPal*, dev only, as donate.md §2. The address shows a merchant ID, not
  his email.
- **His hand tests passed.** The link, and a card payment with no PayPal login. A script gets 403
  from PayPal, so neither could run from here.
- **His next asks, same day.** The link moved to the top, a divider sits above the goals, and his
  two paragraphs sit at the top of the panel, for now. The panel now scrolls when it is too tall.
- **The flag came off (his call, same day).** *(not tax-deductible\*)* sits right of the link. The
  order is in `index.html`, with a Compass row and `panel.donate`; the release notes have a line.
  Measured: the title bar needs 624 px, and at the 495 px floor the window buttons are cut off.
  The released order has this too. Not fixed; his call.
- **Corrected, same day (his question).** That fault needs *Resize changes surface* off. On, the
  default, Max becomes Midi below 780 px, so the title bar always fits. The release notes now have
  their own paragraph for the rearranged buttons.

## 2026-11-05 — The album light on Press and Cyber

- **His design.** Press: the plate and the card edges lit in neon, the line itself, never the gap.
  Cyber: thin edges in the primary color, bolts in the secondary. The more colorful color is the
  primary. Then a wave of the color from the top down.
- **His calls.** One color on Press. An all-grey cover lights white. The front leans 8°, 0.8 s.
  A settings line for it.
- **Built.** ALBUM-COLOR.md § The album light. `asNeon` and `isDark` moved from ocean.ts to
  album-slots.ts; `--ocean-lit` is `--album-lit`. New: `album-neon.ts`, `album-light.ts`, three
  roles, `--card-edge`, `--hook-light`. The wave uses the bolts' strike and hold boxes.
- **Measured.** 6,044 cached palettes: 34 % two real colors, 31 % one, 34 % all grey.
- **The wave became a pinwheel (his ask, same day).** First top down, 8°, 0.8 s; he then asked for
  a pinwheel in one direction over 1.2 s, on each card. Clockwise from 12 o'clock, constant speed.
  On the dev server, single turns: worst frame 42 to 54 ms, 19 to 32 % of 244 Hz frames dropped, as a
  song starts; never measured on `dev:built`. Three albums in a row: 3 turns, no leftover, worst 83 ms.
- **Stress test on the pinwheel (his go, same day).** `dev:built`, Press, 244 Hz, three single turns:
  worst frame 25 to 33 ms, 8 to 13 % dropped, as a song starts. A second break-it pass (three Sonnet
  agents), then scripted on the dev app: Cyber's turn, a drill's class, a theme change mid-turn
  (the turn goes on, in the color for that ground), a card's height and a surface change (it ends),
  slider to 0 mid-turn, the toggle off, Reduce motion, a grow, midi (3 wheels). All held.
  **Found and fixed:** a drill cut the turn for no reason; a card's height or a surface change left
  copies at old boxes; a stale palette could relight after the slider went to 0, or lose its turn
  to a wake; a theme change with a queued album showed the wrong album's color; the seam center was
  whole CSS pixels, not device pixels. **Not tested:** 125 % and 150 % display scale; a menu that
  overhangs a card edge (a Sort menu inside a card is clean).
- **An old bug, fixed.** `fromOKLCH` had one wrong number in its green row (−0.6368, should be
  −0.3413), so every color it made lacked green and a grey came out pink. A test on the white
  neon found it. Ocean's glow and neon, and the Glass text guard, now show true colors. He looks.
- **Desk test, agent part, on the dev app.** Wave: 0.82 s, 6 cards, the most a frame waited 33 ms,
  copies still to 0.01 px. Three albums in a row: two waves one after the other, no leftover, the
  last color stays (a 54 ms frame during the song loads). Full player and a grow during a wave:
  the copies go at once (`why: moved`). *Pour in new colors* off and Reduce motion: no wave. Slider
  0 and back, Lilac, Sepia, Moonlight: right colors, no wave. Vanilla, Glass, Ocean, Metal, Happy:
  no roles, their own edges. `album-wave-probe.mjs`, `album-wave-cases.mjs`.
- **The break-it pass found** (three Sonnet agents): rapid Next popped (a new album now waits for
  the wave); a grow and the full player fire no animation event (a card's class change and a
  ResizeObserver now end the wave); a theme fade ended it (Live Theming); the three shadows stepped
  at two corners (negative spreads); `--card-edge` resolved on `<html>` (now unset by default); the
  first color at launch poured; the first bolts kept the theme color; a drag asked for the palette
  on every step; the tray kept the old ground.

## 2026-11-05 — The cap: steps 1 to 4; the 1.4 rows in the usage report

- **His calls.** 1.4 waits for the cap. The listen count stays in 1.4 and is built later. The eight
  new 1.4 settings go in the usage report, and every new toggle or choice from now on, with no
  question (USAGE-COUNTS.md §2 rule 3). He has replied to most of the board. Then the seven older
  rows too ("Yes, add all 7"): `reduceMotion`, `npShade`, `npOffCover`, `pinView`,
  `rememberArtistFilters`, `clearQueueOnLaunch`, `afterUpdateShow`. The list is 168 keys;
  `NOT_REPORTED` keeps only `sunShift` and `usageReports`.
- **The listen pill, designed.** His design and calls are LISTENERS.md §10.2: a pill at the row's
  end, a Stats column after Year, one pill column where ✓ can rest, the E before the pill. Not built.
- **The pills pace by start time** (the round trip was added to the gap: about 0.65 s a song, RAM took about 9 s). **The Match loudness pill** is the Equalizer's 44 px one.
- **His calls after the pill.** The wider song name rule, largest number, and a line for the exact
  title (`listenCount`, LISTENERS.md §10.3). *Songs not measured get* and *Clear measurements* are gone,
  and the Match loudness text is trimmed: SOUND.md § 11a-2. KISS, with the depth a click away.
- **The listen pill, built** (`src/listen-pill.ts`, LISTENERS.md §10). `songForms`: both name forms asked, more plays wins (the probe: 57 of 120 songs read over 10× too low). `listen-pill.mjs` passes on the dev app. The break-it pass (three Sonnet agents) found: a cached single-form song paced as a call, offline pills never retried, the setting off during a fill, a narrow card keeping a hidden square's room, the drag ghost; all fixed. Left: the demo shows an empty Stats column; the pill's hint replaces the writers hint on the pill itself.
- **An album in a grown Search card takes the columns** (his call; `grownRows`, CARD-GROW.md §9b).
  Not run on the dev app: another session was driving it. The desk test is his.
- **An album's mark at the right end: tried and put back** (his eye: smushed; CARD-GROW.md §9b). Full |
  Lib shifted the columns by one digit; the # column is now never under two digits. Not run.
- **Fixed: the album box asked Last.fm for an album called "Album".** A level opened by id (a
  restore) holds that word until Apple answers, and `lfm` sent it: *empathogen* read 39 plays from
  an album of that name; it is 4.65M. Seven rows like it stay in `album_info` until their month ends.
- **Built.** `src/sound-cap.ts`, the wiring in `sound-loudness.ts`, album gain for Search albums, the
  `__cap` handle (SOUND.md § 11a-2, *As built*). Dev builds only: a release keeps the mode `off`.
- **Found.** `tracks()` is the library only, so a Search album's songs come from the queue.
- **Tested.** `tests/sound-cap.test.ts`, and `docs/ops/checks/sound-cap.mjs` on the dev app at 1.5 %
  volume, 16 cases ok, on a quiet album (−22.6 LUFS, 9 songs). Its few starts
  are in the dev `plays` table. Volume, settings and queue went back.
- **Open.** His ear test, then step 5. The DeetsSupport copy of the list is written, not committed,
  not deployed: until it is, the worker drops these keys.

## 2026-11-04 — Match loudness: cap until measured, designed for the next sitting

- **His calls.** Cap until measured. Night is an example of why, and when the cap acts is
  configurable. Measuring stays, with no progress on screen. Build behind a dev flag and decide by ear.
- **Read.** How other players do it: they measure first and use one fixed gain, and real-time
  compressors serve TV and radio. No live app records: 1.3.1 starts `initLoudness()` only with a flag
  a release build cannot set. Sharing through a worker is not now.
- **Found.** Album gain misses albums played from Search (439 plays against 48 on the dev data).
- **Changed from the first draft.** The cap runs on the page through `setMatchGain`, not in the worklet.
- **Open.** The build: SOUND.md § 11a-2. Nothing is built.

## 2026-11-04 — Desk tests closed by his word; Match loudness read again

- **His word.** Tested: A13 Donate, A15 Let go, A16 clicks, Listen Later (shipped in 1.3.0). A14
  Fontpack is marked tested and not a priority. A17 Match loudness stays open: he wants to rethink
  measure-first (SOUND.md § 11a-1).
- **Read for that talk (research, nothing built).** 58 of his 464 measured songs against Apple's
  30 s previews: the preview's error is median 0.5 dB, p90 1.7, max 5.3. His library's median as the
  guess: 0.7, 2.2, 4.1. A running loudness on those clips: at 5 s p90 3.7, at 15 s p90 1.4, at
  20 s p90 0.8. The clips are mid-song, so a real intro reads worse. No loudness value in MusicKit's
  item or in `musickit.js`. The downloaded clips are deleted.
- **Open.** His calls on the first play and on measuring while Match is off.

## 2026-11-04 — The open desk tests read against the logs

- **The ask.** List the desk tests, check the logs, and say which are not finished.
- **Passed.** A18, Unshuffled from the top: the dev log shows the rule ran on his press and turned
  shuffle off (DESK-TESTS.md §5). It does not record the song order.
- **Still open.** A13 to A17: the logs show only part of each. The dev log starts at 18:26 tonight
  and the live log at 2026-11-01, so older open markers cannot be read this way.

## 2026-11-04 — The Live MCP revised after a real read

- **The ask.** He asked for a better way for Claude to read the live data, then said yes to five
  changes to the design.
- **Changed.** LIVE-MCP.md: its own worker on the same D1, a `live_thread` tool, one shared source
  for the thresholds and the waiting rule, read-only, no raw SQL (L5 to L9). Nothing is built.
- **Open.** Sign-in from claude.ai and the phone is the first build step. Where the last look lives
  (a D1 row or a KV key) is his call at build time.

## 2026-11-04 — The sort and the now mark: his hand test passed

- **His word.** "Hand tested and good to go", for this sitting's features: the playlist sort and the
  now mark. Marked passed in PLAYLISTS.md §13, NOW-MARK.md §7 and DESK-TESTS.md.
- **Committed.** The now mark, on `main`, not pushed. The sort went in earlier, in `a0308e8`.
- **Open.** The motion monitor and full-size frames were not run (NOW-MARK.md §7). The two suggestions
  on the board have no reply yet. LIVE-MCP.md still waits for his answer on the 5 changes.

## 2026-11-04 — One commit beside the now mark, and the doc gaps

- **The ask.** Commit everything except the now mark's build, and count the docs that are current.
- **Committed.** `a0308e8`: the playlist sort, the Donate button, Fontpack and two Settings hints,
  not pushed. It was built in a temporary index and passed tsc, tests, docs:check and the Vite
  build in a clean worktree. The now mark's design doc went in, without its build.
- **Fixed.** HANDOFF.md gained Donate and Fontpack, DESK-TESTS.md gained rows A12 to A18, and
  `checks/README.md` gained `playlist-sort.mjs`. The PLAYLISTS.md and donate.md `sources` are complete.

## 2026-11-04 — The now mark: built

- **The ask.** "Start the mark", on the design in NOW-MARK.md.
- **Built.** `src/now-mark.ts`, `src/now-mark-rules.ts`, `Grouping.nowMark`, `paintMark` in the engine,
  the `--now-mark` alias and tokens, `data-patch-keep` in `keyed.ts`, `centerOf` in the windower.
- **Changed from the design.** `.coll-viewport` clips the card's margin, so the mark sits in the
  row's left padding. That is where his picture has it, and no layout changed.
- **Break-it pass.** Three Sonnet agents. Six faults fixed (NOW-MARK.md §6). Several reports were
  false alarms against the code (a list that plays with no context: none exists).
- **Tested.** `docs/ops/checks/now-mark.mjs` on the dev app, muted, 18 cases ok. The failures on the
  way were the script's: the player drops a press while a song loads.
- **Open.** His hand test, the motion monitor, frames at full size, changes of theme or surface
  during a slide. His dev queue was replayed, so it is the album again, under an agent context.

## 2026-11-04 — A playlist remembers its sort: built

- **The ask.** "Start now", on the design in the entry "Two board asks designed" below.
- **Built.** Schema v24 (`playlist_view`), `src/playlist-sort.ts`, the store in `playlists.ts`, and
  `Context.onSort` in the engine. Every Play follows the saved sort, an agent's too (PLAYLISTS.md §13).
- **Tested.** `docs/ops/checks/playlist-sort.mjs` on the dev app, 14 cases ok, and an agent's `play`.
  Two failures on the way were the check's own: a key event on `document`, and a module address
  lost after a reload. A runner rebuild and a page reload also stopped runs.
- **Slip.** The agent `play` ran with sound for about 2 seconds at 45%, because the mute call
  landed during a reload. His dev queue is back as it was. The play log may hold that start.
- **Open.** His hand test. The now mark is not built.

## 2026-11-04 — The Store test failed at Apple's window; Demo login for 1.4

- **The report.** Microsoft's Store test failed: "Unusable Feature: Failed to login with Apple
  Account", with the toast "Sign-in didn't finish. Try again."
- **What the code shows.** The toast is the catch-all. The app opened the page, and the failure
  came back at once. MusicKit gives one `AUTHORIZATION_ERROR` for a closed window, Decline, an
  unavailable account and a user switch, so the exact reason is only in the tester's log. Store
  Policy 10.3.1 asks for a working demo account in Notes for certification.
- **His first design.** An in-app demo was costed (about 0.1 MB) and set aside for a page link.
  A *Try the demo* link goes on the hosted sign-in page, in both states (DATA-ARCHITECTURE.md
  §2a). It is in `../DeetsSupport/src/signin.js`, not committed and not deployed.
- **Then his next design, built.** *Demo login* on the same page returns to the app, which fills
  with his Songs of the Day and previews, for 1.4 (WEB-DEMO.md §17). It replaces *Try the demo*.
  Built beside the session on the playlist sort, on `main`, with none of its files touched.
- **A fault found while building.** A failure link ended the sign-in, so the button on the failure
  page would have done nothing. The nonce now stays for a Demo login only.
- **Checked.** §17.2's desk test, on the second dev app; `npm run check` exits 0.
- **Open.** His hand test; the commit; the worker deploy; the Notes for certification;
  `src/usage-keys.js` in DeetsSupport has an uncommitted change that a deploy would carry.

## 2026-11-04 — Two board asks designed: the playlist sort and the now mark

- **The ask.** He asked which suggestions wait on him, then for an investigation of the playlist
  sort, and he brought a chevron idea for the playing song.
- **Waiting on him (read from the live D1).** Remember playlist sorting order, Show current song on
  album, and Microsoft Store (the poster's "Great! Thanks!").
- **The sort.** Only a card's top level saves its sort, so a playlist page resets. His calls: per
  playlist, and every Play follows it (PLAYLISTS.md §13).
- **The now mark.** A chevron in the source list, a line in any other, slide for a short move and
  fade for a long one, one alias for the color (NOW-MARK.md).
- **Open.** Nothing is built. The tree holds another session's work in the same files, so the build
  waits for his go. The Live MCP talk is also open: LIVE-MCP.md is not changed yet.

## 2026-11-04 — The Donate button, dev only

- **The ask.** A Donate panel in the title bar, with the updates and Network buttons moved left of
  the Compass, and a dollar sign that turns over on a click. The panel's content comes later.
- **Built.** `src/donate-btn.ts`, `src/styles/donate.css`, behind `import.meta.env.DEV` in
  `main.ts`. The release bundle has none of it, and its title bar keeps the old order
  (features/donate.md).
- **Checked.** `docs/ops/checks/donate-turn.mjs` on the dev app, and frames read at eight times.

## 2026-11-04 — A rule event for an album started from the top

- **The ask.** Turn shuffle off when he starts an album from song 1. No rule could do it: there
  was no first-song fact, and a rule's *Turn shuffle off* leaves the queue shuffled.
- **Built.** The event `album.top`, *You start an album from the top* (RULEZ.md §10.2, step 7). It
  fires before play, so the existing *Turn shuffle off* gives an album in order.
- **The recipe.** *Unshuffled from the top*, his name and description, off by default (RULEZ.md
  §10.2, step 8). Shuffle stays off after the album, his call.
- **Open.** His hand test. At his word, Claude did not run the rule on the dev app.

## 2026-11-04 — Board replies: Compass and toasts with Now Playing on the right, compilations

- **The ask.** He pulled the unanswered suggestions from the live board and asked for research on
  four and one bug report.
- **Built.** Compass clears Now Playing on the right (COMPASS.md §11). Toasts go top-left in that
  state, his idea (TOASTS.md). The Full artist page reads `compilation-albums`, and the filter
  pill has Compilations (ARTIST-VIEW.md §12.4).
- **Fixed.** A pinned playlist's Open on Home did nothing while the Playlists card was off
  screen: `requestOpenPlaylist` held a request and nothing brought the card in. It now asks for
  the card itself (PINS.md §8.9). Claude ran it on the dev app with a real tile click.
- **His hand test.** Compass, compilations and the pin fix passed ("good").
- **Built after it.** Click and double-click on a tile (HOME.md §11.3b, schema v23, a pure press
  reader with tests). Match loudness alone, under the Equalizer (SOUND.md § 11a-1).
- **His second hand test.** Double-click and Match loudness: "tentatively good to go". The dev log
  holds no press lines, so the record is his word.
- **Built after it.** The same click and double-click on every collection, Open at once, the
  `press.*` rule events and a guide page (HOME.md §11.5).
- **The break-it pass (six Sonnet reviews).** It found a Compass misread during the side slide, a
  mid-song Match change that claimed a gain and saved a partial row, a right-click dropped by the
  tile guard, a double-click restarting a pinned song, and a normal-speed double-click doing
  nothing after an Open. All fixed.
- **Open.** The song mark on a row waits for his design (HANDOFF). Double-click and Match loudness
  wait on his desk test; the heaviness check runs before Match ships.

## 2026-11-04 — Fontpack: a font from Krita sheets

- **The ask.** He wants to draw a font pack with Krita and a drawing tablet, for the app and in
  general. He chose a script for the tracing, with FontForge for spacing.
- **Built.** `scripts/fontpack.py` (`new`, `sheets`, `build`, `pull`) and `ops/FONTPACK.md`. The
  app did not change.
- **Tested.** A full run on sheets filled from Liberation Serif (FONTPACK.md §7). A real Krita
  export and a FontForge file are not tested. The desk test is open.
- **Open.** He has not said whether the first font is a title font or a title and body pair.

## 2026-11-03 — Let go of Apple after a pause

- **The report.** A user without a Family plan: DeetsMusic, open and paused, stopped the music on
  their iPhone. His installed log showed the cause: a paused song's key session renews its license
  every 780 s (nine renewals in one pause of about 1 h 45 min). A renewal is the call Apple's
  one-stream limit counts.
- **His calls.** Let go after 10 minutes, as a setting; release before any renewal (at the minutes,
  or 30 s before the next renewal). He asked first to read the `macos-support` branch: it changes
  no `src/` file. The Mac changes are a fallback when FairPlay names no renewal time, and a note
  for the Mac media session.
- **Built.** `src/idle-release.ts` (pure, 8 tests), license-watch.ts (open sessions, last
  `renew-after`, `onRenewal`), player.ts § Let go after a pause, the rule key `releaseAfterPause`,
  the Settings row, the agent spec, the New mark (1.4.0), the 1.4.0 release note, SETTINGS.md, SETTINGS-INVENTORY.md,
  AGENT.md, QUEUE.md § Let go after a pause.
- **Desk test by Claude, dev app.** Before the build, by hand: `stop()` alone closed the key
  session (`released`, `closed`); `clearQueue()` emptied MusicKit; Play reloaded the song. After
  the build: paused at 1:07, `player:releaseArmed` `inS: 600`, `renewalInS: 770`;
  `player:released` at `pausedS: 600`, `late: false`; key session closed; Now Playing kept 1:07;
  Play resumed at 1:07. A value set through `import()` reached a second module copy and was saved
  as 1 in `deets.settings`. It was put back to 10.

## 2026-11-03 — Apple's data calls in their own crate (a design only)

- **His ask.** Map the Apple calls in the front end, and see if a separate crate would make
  providers easy to add, remove or change. Then: design the Rust crate as if a Spotify or
  SoundCloud crate comes later.
- **Read.** The page makes no Apple data calls; it calls 37 Apple-named commands from 16 files,
  and MusicKit (playback) sits in about 35 files. In Rust every Apple request already goes
  through apple.rs's `api_get` / `api_post` / `api_send`, so the counter sees all of them. The
  URLs and the JSON reading are spread over seven more modules.
- **Designed.** New doc `architecture/PROVIDER-CRATES.md`: `crates/music-core` (model, trait,
  `Caps`, `ProviderError`, `Host`) and `crates/apple-music`; the cache, the commands and the
  sign-in screens stay in the app. His calls: F1 = A (default `Unsupported` bodies + `caps()`),
  F2 = A (no front-end change in this move). No playback interface: it waits for a second
  service that makes sound (local radio is designed, not built).
- **One app per service (his direction).** A second service ships as a separate app on the
  website, a flavor like the Beta, for the provider pitch. PROVIDER-CRATES.md §10: no id prefix,
  no mixed Queue, the service picked at build time, a smaller player seam, four needs the Beta does
  not solve (bridge port, rooms and friends, DeetsSupport's `app` key, signing). PROVIDERS-PITCH.md
  §4 (private) points at it.
- **Not built**, by his word: "this is just a design for now". No code changed.

## 2026-11-02 — USAGE-COUNTS.md's deploy state, read against the live worker

- **His catch.** Claude said feature use (§18) was not deployed, from the doc's headings. He
  saw it on the admin page. The headings of §14 and §16–§22 still said "the worker not
  deployed"; HANDOFF.md had the deploys right.
- **Read on live (the Cloudflare connector, reads only).** `usage_counts` holds `use.*` rows
  from 2026-11-02 and `reach.*` rows for 2026-11 and 2026-W45; `usage_listen` exists. The live
  worker's code has §14's `Content-Range` / `If-Range`, §16's fingerprints and §22's `.src`
  keys. It does NOT have `maxStageSide` or `fpQueueSide` (DeetsSupport `ac28af9`), as
  HANDOFF.md › 1.3.1 says.
- **Changed.** USAGE-COUNTS.md: §14's part marker LIVE; the headings of §16–§22 say the worker is
  live (§16 2026-10-30, the rest 2026-11-02); §15 shipped in 1.3.0; §11's worker line, §13's and
  §19's admin page lines. No code changed.

## 2026-11-02 — The mouse's back button; the paged card's motion; Glass's frost under a transform

- **The mouse's back button (a user's ask, his call 1A).** The card under the pointer takes its
  Back step (Escape's), through `backIn` in list-keys.ts; `browser-defaults.ts` stops Chromium's
  own history step on `mouseup` (button 3 and 4) and takes the Browser Back key too. 1.3.1's note
  in his words. DRAG-DROP.md §6a; desk test open.
- **The update card and the grand opening open and close in the skin's own motion (his asks).**
  The card comes up from below and leaves upward on the in-card nav tokens; the cards behind fade
  out on the look change's cover fade and come back in the launch's rise (his call after Press's
  nav-timed return felt too hard). Recorded on the dev app in Glass (`paged-card-motion.json`).
- **Glass's dark band (his report).** A transform on a Glass card slips its window-pinned frost by
  the title bar's height; snaps proved it (a 0.01 px transform shows the band, opacity does not).
  It was in every Glass card motion. A fade-only fix came first; his call kept the slide, so
  `src/paint-pin.ts` holds a moving card's frost in place (the `--pin-*` values, re-resolved on
  each card): the paged card, the launch and look-change rise, the card swap. Recorded before and
  after (`glass-rise.json`); his hand test of the swap: "looks good". GRAND-OPENING.md §12.

## 2026-11-02 — Two Max settings: the stage's side, the Queue's side in the full player

His asks: a Settings row for the Queue's side in the full player (only the strip and the picker
set it), and a row that puts Now Playing and the Queue on the right in Max's card layouts. His
calls: the cards keep their order on screen (1A); two separate rows (2A); the badges at 1.3.1.
- **Built:** `maxStageSide` and `fpQueueSide`, both rule keys, rows under *Layout for Max*
  (MAX-CARDS.md §13, fullscreen-player.md §18.2). The full player's flip moved from
  `deets.fullplayer.side` into the store (migrated once). The stage-right grids, grow spans and
  full-player rules in styles.css; `maxBeyond` takes the stage's side; the slide on a change.
- **Checks:** tsc, 450 tests (two new), vite build, docs:check. The DeetsSupport copy of the
  usage allow-list is written (`npm run usage:keys`) and committed there, not deployed.
- **His look:** "looks good" on the dev app; the desk tests marked passed.

## 2026-11-02 — How much rooms are used: the worker's history

His question: how many people use rooms, and how often. The app counts `room.made`,
`room.joined` and `panel.room` from 1.3.0 (USAGE-COUNTS.md §21); live D1 had no room rows yet
(1.3.0 went out today). For the time before, a read-only query of the deets.solutions zone
analytics for `rooms.deets.solutions`, per UTC day, 2026-10-03 → 2026-11-02 (10-23 not read:
the GraphQL rate limit):
- **Rooms started** (`POST /room` answered 2xx): 10-14 3 · 10-16 1 · 10-17 22 (of 26) ·
  10-24 4 · 10-25 4 · 10-30 2. 36 in all, 32 different rooms with a socket. About 2 sockets a
  room (the host and one guest, or a reconnect). Every launch, test rooms included: the zone
  cannot tell people apart, and the dev apps use the live worker.
- **Invite pages** (`/j/<code>`): 0. **Peeks:** 16, all on 10-17.
- **One room that ended, retried for ever:** 404 on `/room/<code>/ws`, all one room: 10-31
  1,661 · 11-01 5,650 · 11-02 4,085 (to about 20:40 UTC). This is the loop that `e0524cf` fixes
  (found today); the fix is on `main`, not in 1.3.0, so that app keeps trying until it updates
  to the release that carries it. About 6 % of the free plan's 100,000 requests a day.

## 2026-11-02 — The live tests and watches, read against the record

His ask: close what his own use already covers. Read: the live log (2026-10-30 14:39 →
now: 1.2.1, then 1.3.0 from 02:12), the dev log (only 11-02 00:13 → 02:14 is left), the live
and dev databases (read-only), his messages of the last week, the git history of three repos.
- **Closed:** `DEETS_USAGE_OWNER` on this PC (the user variable is `1`; `usage: health sent
  (owner)` on 11-01 and 11-02). The Rewind sweep's V1 watch (in 0.30.0, live through 1.3.0, no
  report; his words this morning: "I've used all skins, cold starts, and more when using the
  live app"). His look at the minutes' Stats tab ("Looks good", on the mock).
- **His calls after the read:** `usage:r2` passed (41 starts against 42 people; the gaps go
  both ways: USAGE-COUNTS.md §14.5), and `latency.json` written from the 2-hour run
  (LOADING-SET.md §3.2).
- **Read, still open:** the playback watch (the license heal and the dead-next heal each fired once and
  played on; no `retryCurrent`, `keyRetry` or `recoverSilent`; the 8 healed ids have no
  plays); Listen Later (his dev use covered §5 steps 1 and 9 and found the 3-second skip).
- **No record, so still open:** the Friends on DM two-app test (no `friends:` shelf line on
  live), [Report] on an error toast (he was told how; no record that he pressed it), the CPU
  floor over hours (the sampler last ran 2026-10-17 for 40 minutes), readability, deetsmeter's
  cold start, the Discord art, the Widevine cause, the CSP's week W45 (ends 11-08), and every
  item that is his call or look.
- **Seen in passing, not looked into:** the `deetsmusic-dev` MCP said "no bridge on
  127.0.0.1:47825–47828" while the live app's bridge listened on 47825 (its log at 11:13,
  `netstat` LISTENING). The database was read directly instead.

## 2026-11-02 — One source for the version

- **His call:** copies a script writes (of three options: that, `tauri.conf.json` pointing at
  `package.json`, or `package.json` only with Rust reading it at build time). Removing the
  version from `tauri.conf.json` was dropped: in tauri-build 2.6.3 the exe then carries no
  Windows file version (lib.rs line 632).
- **Built:** `scripts/version.mjs` holds `VERSION_FILES` (seven files) and is `package.json`'s
  `version` hook, so `npm version 1.4.0` writes every copy; `.npmrc` `git-tag-version=false`
  (no commit, no tag: tags are DOCS-ORG.md §14.3). `release.mjs` checks the copies at stage 0;
  `release-check` check 2 and `docs:check` check 5 read the same list. `npm run version:check`
  prints them. RELEASE.md §1, BETA.md §4.1 step 1 and HANDOFF's "Ship it" line follow.
- **Found:** `package-lock.json` said 0.4.1. No check read it. `npm version 1.3.0
  --allow-same-version` set it (4 lines) and ran the hook: no commit, no tag.
- **Checked:** a bump to 1.4.0 on a scratch copy of the seven files changed exactly one line in
  each (two in package-lock.json), with no commit and no tag; `version:check` failed on the
  stale lock before and passed after. Not run: a real release with it (the next one is the test).

## 2026-11-02 — The update card: his 1.3.0 notes, his intro, which paragraphs start open, its own open

- **His 1.3.0 notes** are in RELEASE-NOTES.md, his words, typos only ("what when wrong",
  "everyday"). The intro is a TODO for him; a release build fails while it says TODO.
- **Built (his calls):** `### Intro` above *What's new* in the letter style (UPDATE-CARD.md §3.13);
  `### Start open` picks the paragraphs that start open, the rest closed at every size (§3.14,
  docs:check 31 checks the names); the card opens by itself again, Settings › Updates › *After an
  update, show*: What's New card (default) · Updates panel · Nothing (§3.15). An install with no
  `lastRun` mark stands in the line before (1.3.0 → 1.2.999); the panel's mark is not read (his
  call: "the panel bears no weight here"), so every 1.2.x user opens on 1.3.
- **The dev preview:** `__updateCard.preview("1.3.0")`; the dev server carries the entries above
  the installed version for it.
- **Claude's run on the dev app:** card / panel / nothing / no mark, each as written; his marks
  put back. His hand test of the preview: the 1.3 page with the first 3 open.
- **Later the same day (his calls):** one Updates row only; the "every update" toggle is gone
  before it shipped; he marks a substantial patch with `### Show after update` (§3.17). The dev app
  runs as 1.3.0 for the panel and the card through `__updates.asVersion` (§3.16).
- **Then:** his intro is in (TODO gone); each column of a version page scrolls on its own in Max
  (§3.18); *While You Read*, a bare player at the right column's foot in Max (§3.19). TOKENS.md
  regenerated (the ⟳ panel's token had missed it).
- **Where a setting was last changed (his calls):** the weekly settings report carries
  `<key>.src` and `<key>.v` (the change's release line) per reported setting; §2 rule 4 changed;
  the worker keeps them for known keys and checked values (USAGE-COUNTS.md §22). Worker check
  passed on a local worker. Not deployed; the Stats tab view is for tomorrow.

## 2026-11-01 — The Library ⟳: Quick Refresh and Full Refresh

- **His report:** 2 songs added on the phone, the ⟳ on live took a long time. The live log: the ⟳
  was always the full pass (42 pages, 13 s), then every artist again (11 s); it spun ~24 s.
- **Built (his design; his call: the panel opens on hover always):** a click is the Quick Refresh
  (the launch's pick, the user's pass); hover opens Quick Refresh / Full Refresh; the ⟳ stops at
  `done`, the artist pass and the heal follow under `SYNC_TAIL`. [DATA-ARCHITECTURE.md
  §5e](architecture/DATA-ARCHITECTURE.md) has the as-built and the desk test.
- **His hand test:** the panel covered the ⟳'s hint; the hint now goes above (`data-hint-above`,
  hint.ts). Then "desk tested and good to go": passed. A paragraph in the 1.3.0 release notes.
  Uncommitted.

## 2026-11-01 — Live errors read; the live MCP designed

- **Read the live D1 (read only):** no posts since 2026-10-30, no panics. W44 (mostly 1.2.1):
  `log.error.fe` on 17 of 22 health reports, `log.error.library` on 1; W43 (mostly 1.0.0): `fe`
  on 13 of 14. The `fe` share is the same on both versions. Fingerprints arrive with 1.3.0.
- **A stray file:** a `>` in a `wrangler --command` became a `cmd` redirect and wrote
  `strftime('%s'` (wrangler's help text) into `../DeetsSupport`; deleted.
- **The live MCP designed (his calls L1–L4):** [LIVE-MCP.md](ops/LIVE-MCP.md). L4 is the remote
  route: on the DeetsSupport worker behind Cloudflare Access, so he can check from his phone or
  claude.ai, and a worker cron emails a flag. Not built.
- **The D1 Read token probe:** part 1 from Cloudflare's API reference (D1 Read is accepted on
  the query endpoint). Part 2 (does it refuse a write) was never run; with L4 no token reads the
  D1, so it is no longer needed.
- **A friend on the project (his question):** the private repos need a collaborator invite; the
  release keys stay on his PC; the build and Last.fm keys can be shared (both readable from the
  exe), the Apple developer account cannot (DPLA §2.8); the docs assume one owner, so a line must
  name who decides before a second person's Claude reads them.

## 2026-11-01 — Docs: DESIGN.md archived, CLAUDE.md trimmed, a staleness pass

- **DESIGN.md archived (his call):** `docs-move.mjs DESIGN=archive`, status `archived`; its
  backlog was all built. Its lines left the README and AGENTS.md.
- **CLAUDE.md trimmed (his call 1A: "as long as no functional / useful information is lost"):**
  61.7 KB → about 44 KB. The doc list is one line per doc again (DOCS-ORG.md §6.1): what it
  covers, the main source file, and any rule a builder needs (the `web/handlers.ts` line, the
  bold leads, `motionReduced()`, the WMI install, `.lnk`, "HE designs the picture"); no state.
  Ten docs that had no line got one. Build-list item 1 said "add your own
  `prefers-reduced-motion` rule", which docs:check 32 now fails; it names `motionReduced()` and
  `[data-motion="reduced"]`. Item 5a gained `since` and `DEFAULT_CHANGES`; item 17 the
  `web/handlers.ts` line; Run gained `dev:fresh`.
- **AGENTS.md (his call 2A):** rewritten to point at CLAUDE.md and repeat only the costliest rules.
- **README:** Velopack, not NSIS; 7 skins, not 4; the cards; the update feed's signature; the
  Privacy section now names Last.fm, the two *Share activity* rows and rooms (it said no
  listening history leaves the PC).
- **HANDOFF:** Hop in out of "Designed, not built"; Velopack's hooks, not NSIS; the file map's
  `nsis/hooks.nsh` (gone) → `velo.rs`; the Library artist photos item (the `artist_catalog`
  table exists; the overview still draws initials).
- **LESSONS:** §4.15 a setting before a custom rule, §4.16 a fault hunt for motion, §4.17 the
  app's pattern first (from memory and CLAUDE.md; they had no LESSONS entry).
- **Second level:** 12 docs `built` → `shipped` with the release that first carried them
  (RELEASE-NOTES.md). The friends shelf's two-app test stays open (the 2026-10-30 entry); the CSP
  test stays open (live has enforced since 1.0.0 with no `csp:blocked` line, but the injection
  and relaxation steps have no record). Hop in notes in ONBOARDING, RULEZ §16, HIDE-CARDS §6.2,
  MAX-CARDS, USAGE-COUNTS, BACKUP (where a restore is offered is open again).
  DATA-ARCHITECTURE and two code comments (apple.rs, lib.rs) said the installer writes
  `deetsmusic://`; since Velopack a release build registers it with `register_all()` at each start.
- **Stale code names (later the same sitting):** about 25 references in 16 docs pointed at the
  code they now mean (the one media menu, Search's engine levels, grow rules, renames).
- **The CSP desk test passed on live (his call: no extra run).** He used every skin and cold
  starts on the installed app; DeetsSupport's `usage_counts` holds no `log.warn.csp-*` metric for
  any live version from 1.0.0 (W43, W44; 37 installs on 1.2.1 in W44); counting and the block's
  WARN line both shipped in 1.0.0. CSP.md §10.1. The injection and relaxation steps are not run.

## 2026-11-01 — Glass text investigated; the update card's choices looked at

- **Glass looks low DPI (his report).** Probes on the dev app: text on see-through layers gets
  grey smoothing, not ClearType. The layers come from the aurora blobs' `will-change`, the album
  aurora's spin and the lists' scroll layers. An opaque canvas keeps ClearType over a gradient.
  His route: canvas-drawn lists first, our own renderer only if it comes to it; a later sitting.
  Written up in ideas/glass-text.md; the layer reader is `docs/ops/checks/layers.mjs`. Nothing
  built.
- **The update card:** his look at Claude's choices (UPDATE-CARD.md §3.11, §3.12): "it looked
  good". Closed in HANDOFF.
- **The admin page's minutes on `?mock`:** DeetsSolutions `mock.js` `mockUsage` now returns
  `listen` rows (89 days, four versions, the 0-minute flag on the newest), so the chart, the
  spread and the version table draw locally. Uncommitted in DeetsSolutions.

## 2026-11-01 — Listen Later: designed and built

**Listen Later (`features/LISTEN-LATER.md`).** Talked through with him, then built the same
sitting. His calls: a right-click row on songs and albums, the only way into *Saved for the
Right Day* (renamable); "DeetsMusic" as the owner on it, on Replay and on Rulez Playlists; a
save goes at the end; a song stays by default, and Settings › Playlists › *Remove from Later
list automatically* (Off · Played from List · Played Anywhere) takes it out after a full play;
the row is on the update card at 1.3.0; an AI app saves through its own `later` tool.

Built: `src/listen-later.ts` (new), `stats.ts` `onPlayEnd`, the role `"later"` with `isLater`
and `ownerOf` in playlists.ts, the menu row (songs, albums, picked sets; not a genre's list), the
other ways in closed (the Add to Playlist flyout, drops, the Rulez add action, the Apple copy's
Get New Songs and Match), the bridge's `later` action, the MCP tool and `deetsmusic later`, the
Compass verb. No schema change. Checks: tsc, 439 tests (two new expectations in
media-menu.test.ts), docs:check, vite build, both cargo checks. The desk test (§5) is his; the
Rust and CLI parts need a dev runner restart. Nothing committed.

**Second round (his calls, LISTEN-LATER.md §7).** `laterRemove` moved to the reported settings.
Use counts (USAGE-COUNTS.md §18): `src/use-counts.ts`, the pure `addUse` / `usesOn` /
`afterUses`, `uses` in the day count beside `listened`; the worker's `useCounts` and `UPSERT_SUM`
on the existing `usage_counts` table, `USE_KEYS` copied by `npm run usage:keys`; the admin page's
*Feature use, the last 7 days* table (`[ph]` strings). Worker check run on a local worker (port
8792): all passed. The Playlists card: DeetsMusic Lists first (Replay, Later, Rulez, then webs
with the new `role: "web"` after a divider: a line row in Lines, a vertical line before the
first web's tile in a grid), Made Here → Created Here, `unfileReplays` once per install.
Checks: tsc, 440 tests, docs:check, vite build. Nothing committed, nothing deployed.

**Third round.** He saw DeetsMusic Lists at the bottom on the dev app: his saved section order
did not name the new section, and rule 3A puts an unnamed section last. DeetsMusic Lists is now
the one exception (`isRanked` in row-order.ts): first until he moves it. The admin strings lost
`[ph]`; his call, written into DeetsSolutions CLAUDE.md › Copy and strings.js: the DeetsMusic
admin pages need no `[ph]`.

**Fourth round.** DeetsMusic Lists takes the Replay folder's place in a saved section order
(`replaceRanked`, in the one-time Replay pass). His report, "a skip after 3 seconds took a song
off the list", read from the log: a stale MusicKit tick from the previous song credited the new
one a full play 3 ms after it started. Fixed in stats.ts (`play-ticks.ts` `isStaleTick`, a test
from the log's numbers); it also fixes Rewind's full counts. LISTEN-LATER.md §8. A pause still
removes nothing (his call). 442 tests pass.

**Fifth round (his calls 1B, 2A, 3A; LISTEN-LATER.md §9).** A skip takes the song off too: any
skip before the full mark, under the same setting, with a toast and Undo. `onPlayEnd` now says
how a play ended (`full` · `skip` · `stop`); an app close or a restart of the same song is a stop.
Quick skips share one toast; Undo puts each song back in its old row. A new use count,
`later.skip`, copied to the worker and labeled on the admin page (same deploy as §18). tsc, 442
tests, docs:check and vite build pass. His desk test §9 open.

**The Later list's cover.** It starts as Letters (Settings › Playlists › New cover, the default).
His call: keep Letters, and show *New cover* on the 1.3.0 update card with the other settings (a
`NEW_MARKS` line at 1.3.0; LISTEN-LATER.md §2.2).

## 2026-11-01 — Cross-skin pieces written up; listening minutes in the day count

**Cross-skin (an idea, `ideas/cross-skin.md`).** His calls: a borrow row in each skin's own Skin
settings; a borrowed piece is redrawn in the borrower's look (his example: Press's plate glows
in the album's color, not the sea). The code read: the sea and the record already run on hooks
(`--hook-sea`, `--hook-record`); Press's record rows are scoped to Press. To talk through next.

**Listening minutes (USAGE-COUNTS.md §17).** His calls: the day count, not the health report;
the exact number; one row per report; the last UTC day that sent a day count (not
"yesterday", which would send false zeros for days the app was closed). The accuracy read
(§17.1): the minutes are audio that played (forward position steps under 2 s), saved every
30 s; any error is an undercount; not held against a stopwatch. Built in the app, the worker and
the admin page (§17.3). `npm test` 438 pass; the worker check all passed on a local worker
(port 8791). Not deployed, not published, not committed.

## 2026-10-30 — The admin page's Health tab; errors users never report; HANDOFF pruned

**His ask:** the admin page's Apple Music calls read 0 % everywhere. **The cause:** an install
reports a finished week during the week after, and the page read the current week. Then his
asks: a sysadmin-style dashboard (scale on top of weekly health, clear about what is shown),
then less text ("a wall of text").
- **DeetsSolutions** (published, `44e1f26` and after): a Health tab on the newest week with
  reports (the 7 weeks before read too), weeks as dates, an Apple Music calls tile, each Release
  card's share of the week, the explanations as hover hints, Error kinds. The local sign-in now
  checks the cookie's signature (`scripts/dev.js`). Strings approved ("No ph needed").
- **Read on live data (W43, 14 reports) and his PC's logs:** `fe` errors on 13 of 14 installs
  could not be told apart; `gpu` warnings were mostly WebView2 utility exits at a Windows wake,
  boot or sleep; `license:keys` warned once per song. Fixed (USAGE-COUNTS.md §15).
- **His calls 1A and 2A** (USAGE-COUNTS.md §16): error fingerprints in the weekly report, read
  back with `npm run errors:where` through maps kept in `installers/maps/<version>/` (a map
  taken before Vite's last step was one line off; fixed and checked on three known strings);
  [Report] on error toasts (TOASTS.md §2). DeetsMusic `0d9e415` on `updatez`; DeetsSupport
  deployed (version `5a38985e`, rollback `0dfc4b0d`; smoke passed, no test report sent to live).
- **Run by Claude:** the worker on a local copy of live data (a path fingerprint dropped); on the
  dev app, a Report filled the form and three errors gave their fingerprints in the week's counts.
- **His word:** the update card passed ("I've checked the update card"). UPDATE-CARD.md marked.
- **HANDOFF › Open now pruned:** everything that shipped up to 1.2.1 or closed went out; the
  1.3.0 list and its release steps lead; the live items waiting on his test or look are one list.
  Open: his hand test of [Report]; the 1.3.0 release.
- **The live list, verified (his ask):** his installed log (from 2026-10-27 only: the per-song
  `license:keys` line filled it), the dev logs, the installed app's ring and the live D1 showed
  his Health tab look; the site's Metal skin was already in `controls.js`; `DEETS_USAGE_OWNER`
  is not set on this PC (no `owner` rows on live). Nothing else left a trace either way, so his
  word closed them: Clear Queue (QUEUE.md), the pin (PIN.md), the Rewind sweep (DEETS-REWIND.md),
  his looks at the forum archive, read marks, the sign-in city icon, Claude's choices for rooms
  §21.10, the Rewind button §9.2, the Network panel §8.3, the Setup.exe ranges, and the Partner
  Center check. Left: the Friends shelf's two-app test, the owner variable, `usage:r2` tomorrow.
- **Cruisin and Pro scratched (his call: "our onboarding screen solves this piece"):** HOP-IN.md
  moved to `archive/` with a status box; RULEZ.md §16's Recipes are not part of that call.

## 2026-10-30 — Deployed: the forum archive, the edits and Setup.exe byte ranges; Deets posts designed

The forum session's last part, after the two entries below. His calls this part, all recorded in
DeetsSolutions `docs/support.md`:
- **Editing:** he edits any post (1A), never silently: *Edited by Aditya {date}* for every
  reader; his own replies too (*edited*); nobody else's words. A post filed on the website while
  signed in keeps the poster's DeetsAccounts id (`posts.uid`, never sent out); app posts keep
  none. His question "a local settings id for everyone else?": no install id exists, by his
  usage-counts rule (USAGE-COUNTS.md §2, "No ID"); reply notices need none (each install keeps
  its codes and asks). The privacy page's DeetsMusic paragraph rewritten first (his OK of the
  draft), since it promised to change before the site stored more.
- **My reports (this repo, on `updatez`):** resolved reports stay until cleared (2A; the one-day
  expiry of 2026-09-14 is gone); a removed report reads *Closed* (his: "Removed" read as
  clinical, on the site too); the Resolved fold's rows slide in (`enterRows`).
- **The site:** History in DeetsLeague's match row (`.lol-match`, as it is); the owner menu on a
  post's own page; a closed post's page.
- **Designed, not built (support.md › The forum page):** "Deets posts", polls and suggestions
  every install receives (D1 A one record on the forum and in the app; D2 A a per-poll random
  answer key; D3 A a toast once, then the Updates panel; D4 A a signing key in his browser,
  since his sign-in guards who writes, not what a taken-over worker serves), and "Pictures on
  posts" (P1 A: his public, users' private). `docs/ideas/owner-polls.md` points there.

**The deploy (his go, "let me know if there are any hiccups"; none):**
1. D1 Time Travel bookmark before anything:
   `000037aa-00000000-00005114-ad3718faa05256ee725634a3a947ad70`.
2. `migrations/2026-10-30-archive.sql` on live: the archive table, `replies.edited_at`,
   `posts.edited_at`, `posts.uid`; read back; the 8 posts untouched.
3. The worker from DeetsSupport `forum-archive` (`f08916b`, with the byte ranges committed on
   top as his call said): version `0dfc4b0d`; the rollback target was `dec25899`.
4. Checked: `/health` both hosts, `/config`, `/status`, the boards: 200; owner routes with no
   cookie: 403; a live public post reads, no uid in it; the feed and its `.sig`: 200; the 1.2.1
   package whole: 200, 15,605,803 bytes; `bytes=100-199` (counts neither a start nor a finish):
   206 with `Accept-Ranges` on a package and a Setup.exe; a stale `If-Range`: 200.
5. The site: `forum-archive` fast-forwarded into `master` and pushed (`f36fc01`, live in ~10 s);
   then the docs marked live (`e1df00d`). DeetsSupport `master` fast-forwarded to `f08916b`.

**Open:** his look at the live History tab, a closed post's page and the privacy page;
`npm run usage:r2` on 2026-10-31 (USAGE-COUNTS.md §14.5); this repo's part ships with the next
release. The local test setup (DEBUGGING.md § A local support worker) keeps working.

## 2026-10-30 — Setup.exe downloads: the "not finished" flag, and byte ranges (built, not deployed)

His ask: the admin page said 28 % of installs did not finish. Read: the live D1 counts and the
zone's request log (bytes per request, by browser, no IP). Every person in the 7 days got the
whole file; the 10 unfinished starts were extra connections (the Store's Delivery Optimization
in parts, two browsers' extra connections, one retry). The cause: the worker ignored `Range`.
His calls: set up Range support; correct the 10 starts in live D1 ("Correct them").

- **DeetsSupport** (uncommitted on `forum-archive`, NOT deployed): `byteRange` and the ranged
  read in `serveVp`, the count rule in `countedSetup` (start on the first byte, finish on the
  last), `FILE_RL` in wrangler.jsonc, a README line.
- **Here:** section 7b of `docs/ops/checks/usage-worker.mjs` (17 cases); USAGE-COUNTS.md §14.
- **Run by Claude:** the worker check against `wrangler dev`: 44 of 44 pass. The live D1
  correction: three rows, read back (30 starts, 30 finishes in 7 days).
- **Claude's choices for his review:** `FILE_RL` at 300 a minute; one range per request (several
  ranges get the whole file); the NSIS route left as it is.

## 2026-10-30 — The forum archive and a local support worker (built, uncommitted)

His asks: an archive of deleted forum posts for counts over time, and a local worker to see a
report and a reply from the app side. His calls: the whole post kept for good (1B), no "Delete
for good" (2B), History on the admin page (3A), the local run includes the site (4A). Written
down, not designed: the forum page at /deetsmusic/forum and editing posts (DeetsSolutions
docs/support.md, "The forum page", "Editing posts").

- **DeetsSupport** (uncommitted, NOT deployed): `archived_posts`, the copy first in the
  delete's batch, `/admin/archive`, `/admin/archive/<code>`, `/admin/history`.
- **DeetsSolutions** (uncommitted): the admin page's History tab, the mock's archive,
  `deetsmusic.js`'s localhost-only `?support=`.
- **Here:** `scripts/support-local.mjs`, `--support-local` in dev-app.mjs,
  `scripts/support-reply.mjs` (`npm run support:reply`), `report.rs`'s debug-only endpoints and
  `reports-local.json`, `report-replies.ts`'s 15 s check (DEBUGGING.md § A local support worker).
- **Run by Claude:** the copy SQL on a post with a reply, a comment, a poll and a vote; then
  through the real routes on a local worker: post, reply + status by `support:reply`, delete,
  archive list and one, history before and after, 403 without the cookie. All as expected.
- **Later the same day, from his test through it:** the local site signs in as a local owner
  (no Google sign-in on localhost) and `npm run support:pull` copies the live forum in; History
  in DeetsLeague's match row with no `[ph]`; a deleted post's link shows it as *Closed*; the
  owner menu on a post's page; Edit for any post (*Edited by Aditya*) and his own replies; a
  signed-in poster's account id kept, with the privacy page's new paragraph (his OK). Here:
  My reports' *Resolved* fold (`enterRows` on open), kept until cleared, *Closed* for a removed
  report. Committed and pushed: this on `updatez`; DeetsSupport and DeetsSolutions on
  `forum-archive`. Not deployed or published (his call: a few more things before the release).

## 2026-10-29 — The update card, the settings change log, the Updates panel's own open (built, uncommitted)

On the new branch `updatez`. His calls (features/UPDATE-CARD.md §1.1): one record per setting plus
a log line (fork 1 A); a changed default is offered to everyone still on the old value (fork 2
B); the Updates panel opens by itself after a 1.X update with a new setting, a toggle for every
update; the panel replaces the update card's own open (fork 3 A); the history starts at 1.0; a
changed default opens the panel only while the user's value is the old one, and never changes it.
Built: `setSetting(key, value, source)` at every call (about 130, tagged by `tsc`), the Settings
card's source from its mount, Rust's rows recorded under the agent's keys, `since` on every
`NEW_MARKS` line (dated from git), `DEFAULT_CHANGES`, `opensWhatsNew`, the toggle row in Settings
and in What's new (`bare` parts). Desk test passed (his click, then Claude's reloads, §3.11).
Then the update card (§3.12): the grand opening's frame moved to `src/paged-card.ts` and shared;
a page per minor line from 1.0 (notes, new settings, changed defaults), Older search, opened from
the panel and the Compass. Claude's run on the dev app passed; his hand test and his review of
Claude's choices (§3.12) are open. `npm run check` passes (429 tests). The doc moved to features/.

## 2026-10-29 — Friends on DM: the Home shelf of friends' albums (built, uncommitted)

He designed it in this sitting: the albums friends play now, a plain vertical line, then up to
10 recent albums, the friends taking turns; each presence carries the last 3 albums; this app
keeps 10 per friend and deletes them the moment the friend turns *Share what I play* off; the
label "Friends on DM". His calls are features/friends-shelf.md §2, the build §4, Claude's choices
§4.1. The worker change (`recent`, `sharing`) passes `scripts/check.mjs` against `wrangler dev`;
not deployed (his OK given; the deploy waits on his word for the moment). App: tsc, vite build,
`npm test` (420, 8 new in `tests/friends-log.test.ts`) and docs:check pass. Not run: the
two-app desk test (§5); the Queue session shared this checkout, so no dev app was driven.
Shared the checkout with the "Queue stuck bug" session by an agreed file split.

## 2026-10-29 — A stuck Queue: Clear Queue documented (doc only, uncommitted)

**The report:** a user's Queue was "stuck" for a day; songs they added to the queue did not
play, through a reload and a PC restart. **Found in their log:** about 430 manual entries in
Up Next (`modelUp 443` after a 13-song album, `815` after a 376-song shuffle), kept on top of
every new list by `setContext` and brought back by the saved queue. **His ask:** doc a right-click
*Clear Queue* in the Queue menu. **Written:** HANDOFF.md › His to design or decide, with the
cause, the existing `"clear"` path in np-bus.ts, and his forks. Nothing built.

**Then built (his calls):** *Clear Queue* on every Up Next row's right-click, a flyout *Manually
added* / *Entire queue* when both kinds are there, *Confirm?* on the first click, counts on
the rows (2A), an Undo toast (1A), and Settings › Playback › *Clear the queue on launch*
(off). The menu primitive gained `ActionItem.confirm`. Also the Compass and the agent's
`clear_queue` `mode: added`. QUEUE.md § Clear Queue is the record and the desk test. **Checks:**
tsc, the queue tests (2 new), vite build, cargo check, docs:check. **A slip:** a `sed -i` on
AGENT.md read `\|` as "or" and garbled 28 lines; restored from git and redone with Edit.

**Then (his asks):** a divider above the Queue's own rows in the right-click menu; Clear Queue in
listening rooms (ROOMS.md §22): the `added` mark, the worker's `clear` → `tailClear` to the
keeper, `clearTail` (pure, tested), the room Undo. `../DeetsMusicRooms/scripts/check.mjs` §11g
passes on `wrangler dev`; the worker is not deployed (his plan: with the next release).

## 2026-10-27 — Owner polls and suggestions: the idea doc (committed to `main`)

**His ask:** an idea doc to send polls and suggestions from the admin page for users to see
(his example: interest in voice control), "as open ended as possible". **Written:**
`docs/ideas/owner-polls.md`: what exists (the board polls, the remote notice, the `/config` read
at launch, the Updates panel), a sketch, and the open questions, with no recommendation.
Nothing built.

## 2026-10-27 — Usage counts: updates, Setup.exe downloads, the accuracy audit (`onepointtwo` + DeetsSupport + DeetsSolutions, uncommitted)

**His ask:** stats on the admin page "as accurate as possible … including pre-existing ones", a
ping when an update downloads and when it applies, a count of first-install downloads, and the
10-minute caller found. **Found:** the 1.1.2 Setup.exe is fetched every 10 minutes by one fixed
User-Agent (Firefox 19 on Windows 8), most likely the Microsoft Store's check of the Package URL
(USAGE-COUNTS.md §12.1); the live counts lag a version a week behind (§12.1). **His calls:**
§12.7 (count a first start; the R2 check script) and §12.9 A4 (a key per report, 2 days,
untraceable). **Built:** USAGE-COUNTS.md §13: `/usage/update` with moves, the app's day and the
report key on every route, the owner channel, the Setup.exe count, the open-time clocks, the
admin page's two tables, `npm run usage:r2`. **Checks:** tsc, 409 tests, cargo check and the
usage tests, vite build, docs:check; the desk test §13.1 (27 worker cases in
`docs/ops/checks/usage-worker.mjs`, 7 app cases on a hidden second dev app). **Then live (his
go):** committed (1b6ebaa; DeetsSupport 4f2accd, d5bc333; DeetsSolutions d9f81cf), `usage_seen`
on the live D1, the worker deployed (`dec25899`), the admin page published; the live download
checked (size and signature).

## 2026-10-27 — The artist page's Albums filter (branch `onepointtwo`, committed)

**His ask:** a subtle filter in the style of the other dropdowns, to separate singles and EPs, live
albums and albums on the artist page's Albums shelf. **His calls** (ARTIST-VIEW.md §12): a small
pill in the label's row if nothing else moves; the pick carries to the next artist, with a
toggle *Remember Artist filters* (on); the Full page only. **Built:** `Album.kind` from the Apple
view (apple.rs `ALBUM_KINDS`, the web twin and its test), the engine's `Context.shelfPop` and
`shelfPillHTML` on `wirePops` (the Sort pop's family), `.lib-pill--shelf` in a wrap with no
height, the setting in its five places. **Checks:** `npx tsc --noEmit`, the catalog test,
`cargo check`. What Claude decided inside his calls: §12. His hand test passed ("looks good").

## 2026-10-27 — The mouse wheel on the volume (branch `onepointtwo`, committed and pushed)

**His ask:** the wheel over the player turns the volume, and the same on the title bar volume
bar. The pill already took the wheel, one 5 % step per EVENT, so a touchpad swipe could jump to
full volume. **His calls** (features/WHEEL-VOLUME.md §1): no extra feedback (the sound is the
feedback); a toggle *Scroll over the Player for volume*, default on; a trackpad's rise capped at
40 % a second, a notched mouse never capped. **Built:** `src/wheel-step.ts` (pure: the device by
the 120 grid, the scroll added up per notch, a token bucket for the rise; 9 tests),
`src/wheel-volume.ts` (one stepper for the pill and the card, a `wheel:volume` diag line per
gesture), `getLevel` in player.ts (a step no longer starts from a wind-down's level). `npm run
check` and `vite build` pass. **What Claude decided inside his calls:** a pinch (Ctrl + wheel)
and a sideways swipe never move the volume; a 300 ms pause ends a gesture; the row sits under
*Dragging a Song into Now Playing behavior* in Settings › Playback; the hint text. Desk test
open (§5).

## 2026-10-26 — Read marks: did a reply reach the filer (DeetsSupport + DeetsSolutions, uncommitted)

**His ask:** a way to know whether his replies to reports reached the user. Nothing recorded
it. **His calls** (DeetsSolutions docs/support.md › Read marks): R1 A (only his Inbox shows the
mark; the privacy text says it), R2 B (also mark "opened"), R3 A (a worker change while live,
with the guards). **Built:** `stampRead` in DeetsSupport's `handleTicket`, the migration
`2026-10-26-read-marks.sql`, the Inbox marks, `?open=1` and the cookie on the page's ticket
reads, `privacy3` and the README › Privacy bullet. **Found:** the page read `#t=` without the
cookie, so his own visit would have marked his replies seen. **Tested** on a local worker with
a throwaway D1 (support.md, the as-built list). **Open:** his migration and deploy; the
owner's read is untested (it needs his cookie).

## 2026-10-26 — The pin: Keep on top in the title bar (branch `main`, committed 9460b39, pushed)

**His ask:** make *Keep on top* easy to find: a title bar pin, a pick of what stays on top, and
one button to pin. **His calls** (features/PIN.md §2): the pin on every surface (beside the short
"DM" in Mini); Cover is the cover alone with controls on hover; the pin is its own hold, and the
pin's and the Keep on top row's hints name each other; the glyph a pin, diagonal at rest,
horizontal while pressed, vertical while pinned. **Built:** `src/pin.ts`, `styles/pin.css`, the
`"cover"` mini view and `sizeCover` in `surface.ts`, the built-in rule `fixed:pin` on the
`pinned` fact, the Compass rows, the Settings row *Cover opens at*. **Checked:** `npm run check`
passed (a new dated test: the pin holds Keep on top and lets go); Claude pinned the Cover on the
dev app (320 × 320, on top). **His hand test** ran at the same time and found a stale Cover view
after an unpin to Max: fixed at the cause in `applySurface` (PIN.md §8). His asks after it: a
narrower panel (two tiles wide) and the Cover's unpin icon on the left; both built. Open:
PIN.md §5.1.

**Later the same sitting — the 1.1.0 build and his test on it.** The first `npm run release`
failed release-check (TOKENS.md stale after the `--pin-*` tokens; regenerated); the second
stopped because `vpk` had already written 1.1.0 into `installers/velopack/` (the re-pack steps are
now RELEASE.md §1b). He installed 1.1.0 and found two faults: a pinned Cover dragged off a
snapped Max grew back to Max's size (Windows' snap keeps the old size; `main_unsnap` now restores
the window before the pin's resize), and the hover box over the Cover wrapped to a sliver (hint.ts
measured it at the last hint's place). PIN.md §8. His rule: the motion monitor only when it can
add something (RELEASE.md step 1a); the run was stopped. The fixes ship as **1.1.1**, since 1.1.0
is installed on his PC and was never published. He tested 1.1.1 ("Perfect") and found the Cover's
unpin glyph 1 px off centre (its padding left too little room; fixed). That ships as **1.1.2**, the
release to publish; its notes are 1.1.0's, word for word.

## 2026-10-26 — Title under the cover (branch `main`, committed)

**His ask:** a setting, off by default, that keeps the title, artist info and buttons off the
full player's cover. **His calls:** the close button goes above the cover where there is room,
else beside it. Built: Settings › Window › *Title under the cover* (`npOffCover`); the title
block takes Metal's Zoetrope place under the cover; `closePlace` in `full-player-layout.ts`
(tested) places the close square (`data-np-close`, `--fp-close-room`). fullscreen-player.md §17
has the as-built record and the desk test (his, passed the same day: "looks good").
**Checks:** `npx tsc --noEmit`, `node --test tests/full-player-layout.test.ts`, `npm run docs:check`, `npx vite build`.

## 2026-10-26 — Artist page: singles, EPs, live albums, Appears On; the Top Songs bar (branch `main`, committed)

**His ask:** LISA's page showed only Alter Ego, none of her new EPs. **His calls:** singles, EPs
and live albums merged into the Albums shelf; Appears On as its own shelf at the bottom of the
page; each list read whole; the band behind Top Songs taken off, a line between sections
instead. **The probe** (dev app, MusicKit's API): EPs come in `singles`; each view sends 10 and
a `next`; `/view/{name}?limit=100` gives the rest in one call. **Built:** `catalog_artist` asks
for five views and reads a long one whole (`whole_view`, 10 pages of 100 at most);
`ArtistDetail.appearsOn`; the web twin and its test; `Context.footer` and the windower's `tail`
for a shelf under the rows; the bar's fill only while stuck (`syncBarFill`); the section lines
(`--section-rule-w`). ARTIST-VIEW.md §11 has the as-built record; his desk test passed the same
day (LISA has no Appears On: Apple's view is empty for her; he kept Apple's filing).
Nothing is stored, so old installs have nothing to migrate.
**Checks:** `cargo check`, `npx tsc --noEmit`, `npm test`, `npm run tokens`, `npm run docs:check`, `npx vite build`.

## 2026-10-26 — Replies reach the filer; the admin Inbox (branch `main`, committed, not pushed)

**His ask:** a way to tell people who filed suggestions that he replied, and the suggestions
easier to see on the admin page. **His calls:** option A (the app and the site check on their
own, no contact details; the email opt-in not taken); no worker change or drop while the app
is live. Built: `report_check` in `report.rs` + `src/report-replies.ts` (a notice per new
reply, at most one read per open report per day; LOGGING.md § The report form); in
DeetsSolutions, the admin page's Inbox and the *New reply* chip in *Your posts* (support.md,
"The Inbox" and "Replies reach the filer"). DeetsSupport is unchanged. Desk test (his, open):
reply to a test report on the admin page, relaunch the dev app after 30 s, see the notice.
**Checks:** `npx tsc --noEmit`, `cargo test --lib report`, `npm run check`, `node --check` on the site scripts.

## 2026-10-25 — Shade behind the title (branch `main`, uncommitted)

**His ask:** the full player's band off by default, only the area behind the text darkened.
**His calls:** a soft shadow; the band stays when the rows sit over the cover; a Settings row
with Text only as the default. Built: Settings › Window › *Shade behind the title* (`npShade`),
the band's `::before` placed on the title lines' grid area in *below*, three `--np-shade-*`
tokens. The album-color guard is unchanged (same role). fullscreen-player.md §16 has the
as-built record and the desk test (his, open).
**Checks:** `npm run tokens`, `npx tsc --noEmit`, `npm test`, `npm run docs:check`, `npx vite build`.

## 2026-10-23 — the launch leaves the repo (branch `grand-opening`)

**His word:** "Remove all launch related things from our repo, I'll take the lead on it."
Deleted the launch posts draft in ideas/ (Product Hunt and Reddit) and the launch tour's five
files in guide/ (the shot, its songs, its rules, its queue loader and its cut script), with
SHOTS.md's launch tour section and HANDOFF's launch clip item. Kept: the runner's guide (Deets and Happy, `rest`,
`say`; now in SHOTS.md §5i), the two motion ideas the clip found (fullscreen-player.md §15,
MAX-CARDS.md §12). **Then, his word:** the marketing outline in guide/ is deleted too. Its
§1 direction for the user guide (his positioning, Apple's algorithm, his "solace" quote, the
50 cents bit, the pages per folder) moved word for word into DOCS-ORG.md §13.10; the video
forks and the research facts went with the file. SHOTS.md §7 is now a removed marker, so the
numbers after it hold. The local recordings in `shots/launch-tour/` are not in git; left on disk.
**Checks:** `npm run docs:check`.

## 2026-10-23 — the known tao panic is a WARN (branch `grand-opening`)

**His call**, after the log read below: name the known panic, so it stops counting as an error.
His words closed the other two leads: he ended the silent 13:35 session himself, and the 03:05
panic was his PC shutdown (Windows logged no clean shutdown, only "unexpected" at the next boot).
`log.rs`'s panic hook writes tao's `cannot move state from Destroyed` (`windows/event_loop/
runner.rs`) as a WARN `exit: tao panic in a Windows shutdown, known (…)`; every other panic stays
ERROR. The rule matches the panic and tao's file, not a quit flag: the 2026-10-21 02:43 panic
came with no `calls quit` line before it, and tao's loop is `Destroyed` only after it quit. Test
`known_exit_panic_2026_10_23`. **Checks:** `cargo test log::tests`, `npm run check`.

## 2026-10-23 — the sign-in page shows the city icon; desk tests closed; bugs read from the log (branch `grand-opening`)

**His word:** every open desk test of the grand opening, the extension's removal and the first
sign-in passed. He wrote his own launch announcements and took his own images (the launch
draft was a record, then removed the same day, see the entry above).

**The sign-in mark (his ask).** The hosted page showed the head from DeetsSupport `201bd06`,
copied the day before the icon became the city. `scripts/icons.py` now also writes
`src-tauri/icons/signin/`: the city at 48 CSS px for 1, 1.25, 1.5, 1.75, 2, 2.5 and 3× (48 …
144 px; the head x2 at 100 %), and the tab icon (his 16 x2). `signin-assets.mjs` copies that
folder. In DeetsSupport `signin.js`: a `srcset` in place of the pixel-fit script, the
`/signin/mark-<px>.png` and `/signin/favicon.png` routes, the sheets' `?v=` to 2026-10-23, and
the six Happy faces in `FONTS` (the copy also brought the sheets up to the app). Checked:
`wrangler deploy --dry-run`; a local `wrangler dev` served every mark, the favicon, the 1024
icon and the new faces (200), `mark-50` 404; headless Edge at 150 % drew the city sharp in
Metal / Black-Red. Committed (DeetsMusic `b898b80`, DeetsSupport `86b188d` on `net-worked`) and
deployed on his go (version `8e7679b2`); the live marks, favicon and icon match the commit byte
for byte, the new faces answer 200.

What Claude decided inside his ask, to review: the mark grows from 40 to 48 CSS px (48 puts the
face at a whole scale at 100 %, 150 % and 200 %); the tab icon stays the head.

**Bugs read from his installed log** (HANDOFF › *Bugs read from his installed log*): the silent
session after a wake (2026-10-22 13:35–13:56), the tao panic on 3 of 7 quits with no shutdown,
the kind-4 WebView2 exit at each launch, one 403 in a full sync. No code changed for them.

## 2026-10-23 — the first sign-in fills the cards sooner; Playlists and Radio sync on it (branch `grand-opening`)

**His report.** A sign-in on a fresh install: the cards stayed blank a long time, and the
Playlists card did not update. His dev log: the token at 12:43:20, the cards filled at 12:43:47,
the playlists only at his ⟳ (12:44:46). **His pick (option C):** the songs before the artist
pass, a progress line in the empty cards, the toast after the songs; and Playlists and Radio
sync on a sign-in too.

**Built.** `done` goes out before the artist pass (library.rs; `artists: true`, then
`{phase:"artists"}`). Home holds its per-artist photo calls and the New shelf while the pass
runs and builds again after it (home.ts `onHomeArtistsReady`). The empty Library and Home show
the ⟳'s words (*Reading your library… N of M songs*). The sign-in toast waits for `done`, 30 s
at most (`nextSyncEnd`). Playlists (playlists-card.ts) and Radio (radio.ts, radio-card.ts)
answer `deets:signed-in`; the grand opening's warm-up only logs. DATA-ARCHITECTURE.md §5d is
the record and the desk test.

**Claude decided inside his pick:** the toast's 30 s cap; the progress line in Library and
Home only (Playlists and Radio fill in about a second); Home builds again only when it held a
call, so an ordinary launch costs no second Apple call; the ♥ seeding runs again on a sign-in.

**Checks:** tsc, cargo check, `npm run check`, vite build. Not run on the dev app.

## 2026-10-23 — the browser extension leaves v1 (branch `grand-opening`)

**His call.** The extension is not on the Chrome Web Store, so v1 does not ship it. Keep
`extension/` in the repo, parked; cut it from the build, the app and the bridge.

**What changed.** `tauri.conf.json` › `bundle.resources` lost the eight `extension/` lines.
`bridge.rs` lost `POST /resolve`, `POST /add`, the popup form of `POST /search` (now `types`
is required), the extension-`Origin` pairing, the CORS replies, the OPTIONS preflight,
`extension_dir` and `bridge_open_install_page`. A request with any `Origin` header gets a 403
before the token is read. The fuzzy `resolve` and `add` stay for the tray's Windows-media add.
Settings › Connections lost the extension's status line and install row. `settings-repair.ts`
no longer asks to pair again when the bridge token resets (a token-only reset now shows
nothing). release-check, docs:check 5 and `npm run tokens` stop reading `extension/`; TOKENS.md
regenerated. The quick panel's Connections hint now reads "Connections: AI agents and the MCP".

**What Claude decided inside his call.** The Origin refusal (the strictest option: nothing in a
browser calls the bridge now). The token-only repair toast goes silent, since the CLI, the MCP
and DeetsAirplay read the token from settings.json. The hint words. No release-notes line: he says there are
no live users before v1, the grand opening.

**Desk test (open).** HANDOFF › Open now › *The browser extension left v1*.

## 2026-10-23 — the tray pop in the Max layout; Open after a minimize (branch `grand-opening`)

**His report (live 0.32.0).** A tray click showed the Max layout in a Mini-sized window. Then
*Open DeetsMusic* (the tray menu) opened Mini, not Max where he left it.

**What the log showed.** The 00:09 pop: `tray.show`, a pause press on the Now Playing card,
then `tray.hide` 1.1 s later. The full title in the screenshot proves `data-surface` was not
mini. No line named the surface change: `surface.change` is a quiet rule event. The 02:42 open:
`surface:onScreen from [-32000,-32000]`, so the window was minimized while hidden. A minimized
window takes no size or place, so it came back at the flyout's old ones, and the resize band
flipped Max to Mini.

**Built (his ask: the log and the guard).** TRAY.md §8.
- `surface:set` (from, to, view, why, size, shown) on every surface change; `surface:flipHeld`
  when a resize would flip a hidden window.
- The resize band never flips the surface while the window is hidden or minimized
  (`windowShown`, `watchShown` in surface.ts).
- `keepOnScreen` skips a minimized window. `remember_pos` skips one too.
- `restore_hidden` (tray.rs): a pop or an open un-minimizes a hidden window first.
- The title bar's − is `main_minimize`: a popped flyout goes back to the tray (it has no
  taskbar button); the real window minimizes as before.

**Desk test (his, live after a release, or the dev app):** TRAY.md §8.

## 2026-10-23 — grand opening fixes, the tour, page 4 (branch `grand-opening`)

- **Why the grand opening did not open on `dev:fresh`:** the tray page loaded the settings store
  first and wrote `onboardingStep`, so the main window decided "not fresh" while the walk still
  saw step 1. Fixed with the saved `openingPending` (settings-store.ts; GRAND-OPENING.md §1); a
  test with the date (`tests/look-migrate.test.ts`).
- **Usage counts:** the "New: DeetsMusic now sends usage counts" toast retired (his call: no one
  updates into it before the grand opening). Off by default for an hour, then on again (his
  call), with the switch on page 4 and his hint. Page 4 is the telling (`markUsageTold`).
- **The tour (walk.ts):** the sign-in step out (page 1 asks for it); Next on every step from the
  start; Deets points up at each control in a new frame, `point_up.png`, drawn by Claude from his
  `throw_side` frame 2 (for his review). ONBOARDING.md §4.0.
- **The preview covers signed out:** `catalog_songs` reads Apple's catalog with the developer
  token alone (the locale's storefront, then `us`). The developer token cache is written
  atomically now (`persist` in apple.rs).
- **Page 4 "Nitpicks"** (his title and subtitle): columns 1 and 2 built from the Settings card's
  own rows (GRAND-OPENING.md §10). *Let's Boogie* moved from page 3 to page 4.
- **Column 3 — Claude's draft of settings worth showing, for his pick** (each a real row today):
  1. *Keep on top* (Window: Always · Player · Off) — the mini player over other windows.
  2. *Fancy scrubber* (Motion) — each skin's own playhead.
  3. *Sleep every day* (Sleep: Off · Sunset · At a time) — the music pauses on its own.
  4. *Suggest Less* — *Skip on stations*, *Leave out of webs*, *Skip in queues* (Playback).
  5. *Song of the Day* (On · Off) — mark one song a day.
  6. *Show play counts from Last.FM* and *Notes from* (Playback) — the song facts on Now Playing.
  7. *Remember each output* (Sound) — headphones and speakers keep their own EQ preset.
- **His picks for column 3:** 2, 3, 4, 5 and 6, built as *Worth a look*.
- **The look schedule:** turning it on starts the day and night looks as your own look, until you
  pick one (`lookPairsPicked`, LOOK-SCHEDULE.md §1; three tests). Renamed (his words): *Shift sun
  times* → *Offset Sunset/Sunrise*, *Menu pick lasts* → *Manual pick lasts*; page 4's web group →
  *Playlist Web Defaults*.
- **Page 5 "You're Ready"** (his title, subtitle and letter, GRAND-OPENING.md §11). *Let's
  Boogie* moved to page 5.
- **Checks:** tsc, vite build, cargo check, 389 unit tests, docs:check pass. **Not run:** the
  desk tests on the dev app (he hand tests).

## 2026-10-22 to 10-23 — the grand opening (branch `grand-opening`)

- **His ask:** a startup screen, narrated and designed piece by piece. Built: one card over every
  card (`src/onboarding.ts`) on a fresh install, before the first-run walk, and from Ctrl+Space ›
  Onboarding; a nav bar (1 · 2 · 3, the cog at the foot) whose picked mark glides while the pages
  slide; page 1 "Hi" (the Apple Music and Last.fm buttons as live copies of the title menu's, the
  Discord switch, the MCP setup, AirPlay speakers); page 2 "Layout-Maxxing Time" (the size, the
  layout, the cards with Show and Start with in place order, drag to reorder); page 3 "Fashion"
  (skin and theme tiles drawn in their own look, and a preview player with Coffee · Time Bomb ·
  serena joy on the real record, Metal drum and Ocean sea); Next and Let's Boogie (the launch's
  reveal); the playlists sync warm-up after a sign-in. GRAND-OPENING.md §1–§9 is the record.
- **Shared code changed on the way (each "one path, two callers", his call):** `layout.ts`
  (`startSet` / `setStartCards` / `onStartChange`, SURFACES-AND-CARDS.md § A card in a chosen
  place; no keep-Settings rule while the page is open), `metal.ts` (per-box peek sources, metal.md
  §6.9), `ocean.ts` (per-sea state, `ownSea`, OCEAN.md §8), `vinyl.ts` (`ownTurns`),
  `album-color.ts` (a cover source), `pet.ts` (the pair cross to the right while the card is open),
  `boot-cover.ts` (`revealApp`), a theme fade names nothing while the card is open, the new Rust
  command `catalog_songs` (one Apple call, cached).
- **Fixed on the way:** VINYL.md §10 said the record's default was Off (stale since 2026-10-11).
- **Checks:** tsc, vite build, cargo check, 385 unit tests, docs:check pass. **Not run:** any
  desk test on the dev app (he hand tests): the page itself (GRAND-OPENING.md's desk tests), and
  the real-player checks for the shared changes — Metal's stress cases (metal.md §6.7) and Ocean's
  desk test (OCEAN.md §5).

## 2026-10-21, late night — the site's demo box keeps its own look for a skin it lacks

- **His ask:** with custom skins coming, the site cannot follow every app skin. The demo page
  (DeetsSolutions `deetsmusic/demo/demo.js`) copied the app's theme and skin onto its box; it
  now copies only an id in the site's own lists (`DeetsAppearance.axes`) and otherwise drops the
  attribute, so the box wears the visitor's site look. Happy is the first such skin, until he
  ports it. WEB-DEMO.md §9.
- Desk test: not run (no demo runs). His check: the demo page, the app's skin set to Happy, the
  box around the frame stays in the page's look.

## 2026-10-21, night — Happy: two pushes, the stand walks the cover out, Deets off the title bar

- **His report (a screenshot):** Deets stood in the title bar's top-left corner. Read on his dev
  app: Deets and Happy sat at the layer's (0, 0) all session, and the scene no longer placed
  itself (a body resize left the clouds where they were). A picture-size read from the launch
  (started hidden off-screen) never settled, and every later place waited on it. **Fixed** in
  scene.ts `pictureSize` (a 3 s limit, no cached failure, a re-place in 2 s) and pet.ts (no
  cached failed strip, Deets hidden with no floor, the leave guards). happy.md §6.
- **His asks:** the rope push is removed; the stand push has drafts of its two strips and moves
  with the cover (it stood still on the idle pose). happy.md §1.1, §5, §6.
- Desk test: his hand test on the dev app (a cover change on Happy, several times; a launch from
  the tray). Not run by Claude.

## 2026-10-21, evening — Metal polish: the Search page's gray, the open issues sorted

- **His report (a screenshot):** under Metal, the Search card's page drew a darker flat gray
  box inside the brushed card. The cause: Metal kept the base drill-pane fill
  (`--spane-bg: var(--metal)`), a flat fill with no grain over the brushed plate. Glass, Ocean,
  Cyber and Happy already set it to `transparent`. **Fixed:** Metal's `--spane-bg` is
  `transparent` (skin.css). Metal's drill is the side slide, so two pages never overlap; the
  Library's pages have no fill and already slide clean under Metal. Not looked at on screen.
- **His question:** does any skin need the fill? Read: no. Vanilla, Press and Metal slide side
  by side; the other four fade with no fill. **His call: remove it everywhere. Done:** the
  `--spane-bg` token, its five per-skin overrides and both fill rules (`.spane`, the Search
  levels) are gone. The two in-place cases were read in search-card.ts: a drill swap's mount
  and a rule grow move the results aside with no slide (`instantNext`, `ruleGrowComing`), so
  the results never sit under an arriving page. The demo clip in Vanilla, Press and Metal
  could not run (headless Edge never loaded the page, the machine at 50–75 % CPU from another
  session). **His hand test passed (2026-10-21, his word).** The extension's copy of skin.css
  is untouched.
- **His answer on the full player's regression:** metal.md §6.8.1 (the side covers too thin, the
  band and controls too small in the card).
- **His ask:** open issues and fixes are sorted into two buckets, simple and straightforward,
  and the rest.
- **Next piece, the full player's side covers:** measured on his stage and worked through the
  transform's math; the fixed 900 px perspective gave the wedges and the thin side covers.
  Built: the perspective grows with the cover past 400 px (metal.md §6.8.2, `src/drum.ts`, a
  test). His hand test is open. He stopped the demo runs ("stop using the demo please, ill hand
  test"): the new `drum` probe in `metal-full-player.json` was not run.
- **His ask while testing:** "move the album title and artist off the cover in metal and move
  below", "specifically in metal". Built: `--fp-meta-below` (Metal 1), the title block in its
  own row under the cover, the rows always below (metal.md §6.8.3, a test). **His hand test of
  both passed ("Perfect"); the band width stays at the cover's ("good as tested").**
- **The empty previous side cover after Next, Back:** traced by reading (the queue and the slot
  code hold), then his repro on the dev app: both side covers filled, and a read of the slots
  agreed. A demo-only fault (its fake MusicKit); closed, nothing built (metal.md §6.8).
- **The side covers in the full player's open and close:** the flying copy now carries the side
  slots, at the full size's drum depth (metal.md §6.8). His call: no break-it pass, he verifies;
  keep token costs low for a while. His check passed ("Works").
- **Two more of §6.8's older faults, read on his dev app:** the ~120 ms close long task is demo
  only (three closes: 50 ms once, then none); the Queue list's box keeps its full height down
  the close and is cut at the bottom in the last frame, past the card's clip (metal.md §6.8).
  His idea: animate it. Built: the list's height follows the card's edge on the open and the
  close (`queueRise`), read smooth on his dev app; his look passed.
- **The tray panel's texture:** the material moved to `src/metal-material.ts`, started in both
  windows (metal.md §6.7). **The extension's copies:** re-synced with `pack.cjs --styles-only`
  (no hand-made block was left).
- **His report: the title back on the cover "sometimes":** the open's wait for the large cover
  took the title's place mark off and never put it back; fixed in `apply`. **His ask:** the
  title below follows Cover change = Zoetrope, not all of Metal (metal.md §6.8.3).
- **His ask: fix the last three.** Built: the textures baked per surface color, no blend modes
  (his idea: cache the static look); no texture in software drawing under the fallback rule.
  The empty side slots for a playlist cover or a station: his call "Blank plates", built
  (metal.md §6.7).

> **What this is.** The record of each sitting: what was built, what was decided, the desk-test
> scripts, what was left. **Newest first. One `##` per sitting, dated.** Append; never correct
> an old entry — a later entry says what changed. A fact that is still true belongs in
> [HANDOFF.md](HANDOFF.md), not here (DOCS-ORG.md §7). HANDOFF's **Open now** list points into
> this file for the detail.

## 2026-10-21, later — the site's screenshots in every look, and Metal's full player

- **Asked:** does the web demo work with Metal on the DeetsMusic page, and do the screenshots
  need redoing. The demo build (0.31.0) has Metal; the page's screenshot row had no Metal
  pictures (a broken image for a Metal visitor) and its 48 were from 2026-10-11.
- **Done:** 60 site pictures (2 shots × 6 themes × 5 skins) into DeetsSolutions
  `assets/deetsmusic/shots/`, not committed or deployed. The recipe (DeetsSolutions
  `docs/deetsmusic-page-pass.md`) gained the songs-feed junction, the blank-picture retake and
  the contact-sheet check.
- **Found and fixed:** Metal's full player drew the cover as a tall strip (0.31.0 on live). His
  call A: keep the peek, the box from the square. metal.md §6.8 is the record: the
  `--fp-cover-share` token, the break-it pass (45 scenarios, 4 fixes), the demo motion lists,
  four older faults for him. The dev-app run is open (another driver had it).
- **Misrouted notes:** his three notes for the App demo GIF session (the clean screen before a
  run, a song-driven look rule, the mosaic cover for the web) went there; nothing of them stays here.

## 2026-10-21, later — Happy: the first look on the web demo

He ran the Happy skin in the web demo (the dev app was busy with another session) and reported
what he saw; each fix went back to him on the demo. The record is happy.md, "First look on the
web demo".

- Deets drew twice as wide (his frames are 32 × 64); a pose played once vanished at its end; the
  speech bubble sat off his head and lost its left half at the window's edge. Fixed. His call: no
  tail on the bubble.
- Clouds (his ask: more, less regular): 9 far and 4 edge clouds, each its own size, height,
  speed and start.
- His calls: the sky behind the title bar; the sun in the top-right corner, over the card's
  corner, sliding out of the pointer's way. The sun had never drawn (a `background` shorthand).
- Happy at the cover: Back pushed the wrong way (two flips cancelled); he now moves with the
  cover frame by frame, runs in and out of sight from behind the cover, keeps his stride in pace,
  draws sharp, and may sit over the card's border but never leaves it (his call).
- The title bar's readability on the sky, all six themes (the table in happy.md): a thin edge
  in each theme's card color keeps every ink color and the clear sky. Checked by eye on the
  hardest sky of four themes.
- Not done: the extension's options list has no Happy yet (it needs the style copies, happy.md
  "Next session" item 3). He will redo some of the art before the merge and release.
- Committed on `happy-thirtytwo`.

## 2026-10-21 — Top Listens' three boxes

His ask: the row over the Rewind panel's Top Listens list becomes three boxes: what it ranks,
Played or Listened with ↑ ↓, and the time span (Today to All time). His calls: the arrows in the
middle dropdown (1A), rolling spans (2A), each box remembers its choice. Built
(listening-time.md §10). Desk test `checks/rewind-boxes.json` passed on the dev app, run by
Claude (10 probes). Found: least-first lists started with "Unknown" rows; his call: drop
them from Top Listens (§10.4; no rerun, his word). Committed.

## 2026-10-21 — the drill motion review

- His ask: a full motion review of the drilldowns (Go to Album / Artist, Back) with the five checks
  of DESK-TESTS.md §6.6 and a Fable reviewer to 8. His rules for it: stay on `happy-thirtytwo`;
  fix a fault only when it is truly a fault and not a change from live.
- Break-it pass: three Sonnet agents, 45 scenarios. The list: `docs/ops/checks/drill-review.mjs`
  (20 shots on the dev app, his Max and Midi layouts). Baseline on the live code (stashed fixes),
  then the fixed code. His row *Grow on album or artist* is Full on his PC: every Go to also fills.
- Fixed (CARD-GROW.md §22.2): the swap slide under his row's Fill (an empty card ~400 ms), the Fill
  left on after Back (`levelLeft` read the wrong card), a double slide in every skin (Search's
  own slide inside the swap's; the results page showed and the album stayed empty), a Back
  mid-slide (the copy lookup, ended slides, the continuation), a copy replaying its cover's fade.
- Fable round 1: before 3.5, after 5.5. The rest of its faults are designs: four forks for him
  (§22.4). Checked at pixel level and not faults: §22.3.
- On the way: my `swap-rapid` shot's second right-click landed on the stage's Queue (a row still
  sliding over it), so Search was summoned into `d` and replaced his Playlists card; put back
  through the picker, and `clean` now checks all four slots. The dev app was restarted by its
  own runner when another session changed `src-tauri/src/web.rs`; my `dev:app` start lost the
  build lock and rewrote `.tauri.dev.gen.json` to Vite 1421 (put back to 1420).
- His calls on the four forks: 1A, 2 (the wave unless the data is there), 3A ("B with the wave
  if it can be smooth / elegant"), 4A. Built (CARD-GROW.md §22.6); a Fable follow-up on the new
  frames shaped the fading skins' order and the title's moment. Round 2: after 7 (before 5),
  the swaps 8/8/8. Then: the rule grow waits for the page (no ♪ square), the title changes when
  the page is seen to move (by the skin's ease), a Back during the open is one motion. All 20
  shots pass; round 3 stopped at his word ("we'll pick up in the evening").
- The dev app twice came up on Vite 1421 (another runner held 1420), which reads a different
  localStorage: his layout and look looked lost. With his OK I restarted it on 1420. His
  *Layout for Max* "4 cards" and Ocean skin were lost at 13:22 by another session's interrupted
  take (its message); the shots set them per shot and put back what they found (Glass, 1 card).

## 2026-10-20, late — four desk tests closed, Metal's last forks, the merge, 0.31.0

- `npm run storage -- --prune`: 51 incremental folders, 12.44 GB freed (the build folders were
  at 42.89 GB). It refused once while the dev runner's `cargo run` was open.
- His word: "I'm pretty sure I hand tested everything including metal", then "yes, mark all four
  passed". Passed 2026-10-20: Metal (DESK-TESTS.md A11), the full player §14.5, the card grow
  shell (CARD-GROW.md §21), the graphics card back by itself (GRAPHICS-FALLBACK.md §10). The log
  had no `ui:act` lines to read (it rotated at 18:18); DESK-TESTS.md §5 has the row.
- Metal's last forks closed (metal.md §7): F6 both materials as the Material row, Steel the
  default, with Zoetrope and Peek on (already the store's defaults); F4 every skin keeps 1 px
  solid. Metal was already in the release picker, the look schedule and the extension's options:
  the dev draft went when the skin was built, so nothing gated it.
- His call: commit, push, fast-forward `v-thirtyone` into `main`, and mint 0.31.0.

## 2026-10-20, night — the card grow stress test, the Fable review, and the shell

- His ask: a review of the card grow visuals — a Sonnet agent for workflows that break it, a Fable
  agent for a score. His corrections on the way: the live dev app, never the demo ("real
  performance and real user visuals"); Claude runs the shots, the Fable agent is "purely a design
  reviewer" (a fresh one, clean context); Max first ("my most used surface").
- Run: `docs/ops/checks/grow-review.json` (33 clips) and `grow-breakit.json` (14), on the dev app,
  a busy PC (League, Discord). All 33 review probes passed; 4 break-it probes failed.
- Fable (before): Max 5/10 (elegance 5, cohesiveness 4, smoothness 4, beauty 6), Midi 6/10.
- The ranked faults he saw (high → low): (1) a collapse during an open hid three cards ~300 ms
  (the open's `oncancel` ran its end twice); (2) the grown card empty 200–230 ms after the open;
  (3) empty 250–400 ms after the collapse; (4) a tall or Fill collapse lost its title; (5) a
  ~40 px jump at the end of a Glass / Ocean collapse (the clip pad); (6) a switch to another card
  snapped and its covered card popped in then out; (7) Max's worst frame 50–88 ms (his own Fill of
  Home at 15:26: 21 frames, 71 ms); (8) a fast second click on the edge bar pressed a History row;
  (9) wide → tall snapped the width; (10) Glass rows out of order; (11) an invisible edge in Vanilla
  and Cyber; (12) shelves filling in waves; (13) the Queue's rows ran ~290 ms past the open; (14)
  the curve's 240 ms creep; (15) press → paint 32–112 ms; (16) *Layout for Max* ended a Midi grow;
  (17) Pin lost on Fill; (18) Metal's cut shadow; (19)–(23) small: the body emptied before the edge
  moved, a left grow cut the title mid-word, Glass's square corner, Now Playing's text cut before
  its cover, Cyber has no grow motion of its own. The dev app exited at the end of the run with no
  log line (unexplained).
- His calls on the plan: 1A (a shell), 2A (the title rides the edge), 3A (a hand-off); "go for
  fixes". Built: CARD-GROW.md §21. The first shell (one box changing size) cost 206 ms of GPU
  raster per open; split into a fill (clip only) and an edge (size). The click's 52 ms came from
  four layouts: the rules' `soloCard` fact and the Grow button's place read sizes mid-click; both
  now run after the motion. The shell got its own compositor layer (WebView2 155 paints a
  clip-path every frame, and the shell's paint took the bento's layer with it: 228 → 88 ms of
  raster in a collapse). Max wide in his look: 32 → 61 frames, worst gap 67–71 → 21–29 ms; every
  Max shape under 50 ms. A test click of mine after the guard's window pressed a History row on
  his dev app (17:53, its queue became History); the B2 shot now never clicks after the window.

- Later the same night: his Glass report (the covers inside the card jumped at the end; live was
  "buttery") — the shell's `will-change: transform` made it the box for the pinned frost; now
  `will-change: opacity`. The collapse shows its rows at once. Midi measured the grown card short
  (`is-covering` had moved after the read). Fable round 2 (6/10) and a follow-up (it withdrew four
  of its six "covered card inside the shell" cases: Vanilla's edge has no contrast). New check
  `grow-settle.py` (nothing changes after a motion); new shot `max-glass-covers` (his live look).
  Fable round 3 against the live code: 8/10 (live 5); R1 (a stale fill in a Midi collapse) and F2
  (the title ahead of the edge) fixed: the shell is now a clip box over a still fill plus an
  edge, the ride is a main-thread `translate`, the card's clip does not move on a riding side.
  Final recording: 48 clips pass, settle clean, no regression without the recorder. Not done:
  the Queue title a few px above the edge for ~3 frames (the stage's size container).
- His report on the build: a wide History grow "flashes" where live had "an elegant wave". The
  rows started at 0 with a squeezed stagger and blinked out and back during the motion. Back to
  his `--grow-rows-at: 0.4` and the full stagger; the collapse too ("defer to live if you can
  make it look great"): quiet, then a wave at 0.4 of its length, settled by ~t300 (live ~t540).
  Committed with the other session's graphics work as two commits (CARD-GROW.md §21.7).

## 2026-10-20, evening — the live app's stutter, and the graphics auto-retry design

- His report: the live app stuttered. The log and the Windows event logs: the AMD Adrenalin
  26.10.1 install at 12:15 ended every WebView2 GPU process at 12:16:08 (DeetsMusic and DeetsRGB
  in the same second); the live app came back on *Microsoft Basic Render Driver* and stayed there
  until he pressed Restart now at 16:19. The rule held the five effects the whole time, and it
  still stuttered. After the restart the GPU process loaded `amdxx64.dll`. The dev app was also
  heavy (its page ~86 % of one core).
- His ask: an auto-retry that keeps it seamless and reduces motion on software. Designed in
  GRAPHICS-FALLBACK.md §10 (doc only, nothing built): Rust's adapter event + D3D11 test, a
  quiet restart that brings back the window state and the music, one app-wide reduced-motion
  switch (about 25 modules read the OS query on their own today), true toasts, a `noCard` value
  for a PC with no working driver. Probes P2–P5.
- His calls the same evening: F1 A (restart by itself only when the window is hidden or
  minimized), F2 A (between songs too), F3 A changed: a *Reduce motion* row with On · Off only,
  always on under Windows' reduced motion (said in the hint), the catch-all for every heavy
  graphics feature. The graphics rule now holds that one key. Open: F4 the list, F5 the toast
  words, F6 the row's place and hint.
- His calls then: the canvas stays the graphics rule's alone (Reduce motion leaves it), the drafts
  approved (F4–F6), "go ahead and build". BUILT the same night, uncommitted (GRAPHICS-FALLBACK.md
  §10.10): gpu.rs (the card test, the adapter watch thread, the quiet restart's intent file),
  tray.rs (the minimized start), gpu.ts + gpu-rules.ts (the rule, tested), reduce-motion.ts +
  motion.ts (the switch; 38 call sites and 34 CSS blocks moved to it; docs:check 32), the row,
  the play-on start. Desk test on the dev app with `--gpu=off` and a three-agent break-it pass:
  15 faults fixed (§10.11). Not run: a song-start restart with music (P3), a real driver change
  (P4, his), Glass's blur cost (P2).

## 2026-10-20, night (2) — `v-thirtyone`: Metal brass, font B, the texture bake

- His calls: Sepia as brushed brass under Metal, and font B. Brass is one Metal × Sepia block in
  themes.css (dark scheme, brass plate, cream text, gold titles; five `--paint-brass*`), no new
  theme. Font B: Bahnschrift titles (−0.005em) and Bahnschrift SemiCondensed labels (600, 650 on
  the light metals, 0.10em, +0.5 px, tabular counts) through new caps hooks that keep every other
  skin's values. The font test: five faces on his dev app, a fresh Fable reviewer, B 24 > Barlow
  23 > A 20 > Titillium 18 = Archivo 18 (metal.md §7).
- Efficiency: a Settings scroll dropped ~23 % of frames at 244 Hz under Metal (0 % in Vanilla);
  the textures are now baked once into PNG bitmaps at the screen's density: ~6–10 %, pixel-
  identical. The blend modes are the rest (~5 points), not taken out. The storage prune refused
  while cargo ran.
- A shot run left his dev app on Sepia (a reload mid-shot, likely); set back to Black & Yellow.
- The readability check on the six Metal looks before the commit (his condition): 187 failure
  groups → 0, by Metal's tokens (darker dark controls, lighter tints, `--action-text-ink`, Metal
  text roles per theme, brass a step darker); metal.md §6.7.

## 2026-10-20, night — `v-thirtyone`: Metal stress test and review loop to 9/10

- His ask: stress test Metal and work until an independent Fable reviewer (pictures only) scores
  the Metal implementation 9/10. Scores 6 → 7 → 8 → 8.5 → 9. The record is metal.md §6.7.
- The break-it pass (three Sonnet agents, 44 scenarios) found the cover and its side covers
  guessing the turn's direction apart; the queue now decides (`now-playing-card.ts` →
  `vinyl.show(…, back)`), `vinyl.ts` publishes the turn (`data-turn`, `vinyl:turn`,
  `vinyl:covered`). Also: the side covers show the nearest different cover (album playback left
  them empty); `metalCoverChange` is a rule key and the graphics fallback turns it Off.
- A skip cost ~70 % of the page thread and the GPU process (the album colors' inherited
  transition re-rastered the brushed card every frame); the colors now step with the turn:
  ~20 %.
- The turn was rebuilt by its frames (no depth flip, no fade, no empty slot; a 3D scene and an
  opacity cross tried and rejected); new tokens `--zoetrope-leave`, `-lead`, `-rise`,
  `-perspective`, `--album-fade-delay`, `--accent-sheen-blend` / `-size`, `--metal-drum-back`.
  The look: Steel's second streak layer, Acrylic relit and calmer, the title bar, Play, bevels,
  square pills, the thumbwheel, card shadows.
- His dev app had fallen back to WARP; restarted through `app_restart` (that ended his Vite
  runner; Claude started `npm run dev:app` again).
- Kept lists: `docs/ops/checks/metal-*.json` (six). Forks for him: Sepia as brass (metal.md §6.7),
  the type (F7, the reviewer's proposals recorded). Not committed.

## 2026-10-20, late — two reviews set for 2026-10-21 (doc only)

- His ask: a full stress test and an independent Fable review of the card grow motion
  (CARD-GROW.md §20), and an independent Fable design review of Metal's font (metal.md §7, F7).
  Both in HANDOFF › Open now. Nothing built.

## 2026-10-20 — `v-thirtyone`: the Metal skin, from idea to a real skin

- **Idea to draft** (metal.md §1–§6.1): a mod-system talk led to Metal as the test case for
  downloadable skins (mods.md). His calls: the app's own UI pieces only, elegant brushed steel
  or acrylic, over every theme, built from the code on Max. A dev-only draft over Vanilla, then
  the thumbwheel scrubber (his pick of five), the zoetrope cover change (his design) and the
  peek (his idea).
- **Reviews and his reports:** seven independent design reviews (5 → 6/10) did not catch what
  he found in minutes: a mid-turn stall, a blank cover flash, doubled layers, rapid-press jumps,
  the side covers' wedges. All fixed; then the Sonnet break-it pass (42 scenarios, nine fixed).
  The lesson is DESK-TESTS.md §6.6, now mandatory for anything that moves.
- **The real skin** (metal.md §6.4): the cleanup first (one true shape alias; the paint hooks),
  then `metal` as a sixth skin with four Settings rows; the draft deleted. Committed and
  pushed in two steps: 8759e79 (the draft), then this sitting's skin.
- **Open:** the desk test, 2026-10-21 (DESK-TESTS.md A11).

## 2026-10-19, late — `v-thirtyone`: the full player's moving card box (Max)

His report from the full player's desk test: in Glass the close showed "a weird gap line" while
the player shrank back. Shots on his dev app (Glass, 1080 × 950, Max, not stacked) showed the
cause: the close wiped the card toward the full box's left edge with a clip, and the clip's edge
had no rim and crossed the cards. Two forks went to him: a rim on the wipe, or the card back into
its own box. He picked the box for every Max layout. Built: an empty card box that moves and
changes size, a bare still cut where it covers the resting place, and the album glow riding with
the cover (fullscreen-player.md §14.10). Two faults found in the frames and fixed: the glow copy
sized itself by the window (no size container), and its turning layer escaped the box's clip
while running. Checks: `docs/ops/checks/fp-move.json` passes in 5 skins; `npm test` (361),
`tsc`, `vite build`. The Mod system session was asked first and touches none of these files; its
Metal draft was turned off for each run and put back (Vanilla, acrylic). Not run: stacked Max,
the motion monitor.

## 2026-10-19, late — desk tests closed from the log; HANDOFF pruned for 0.30.0

His word: the Rewind button and the Network panel are built and tested on `v-thirtyone`. The
dev log (`deetsmusic.1.log` and `deetsmusic.log`, 20:48–22:57) agrees: hand runs of the Rewind
panel (Top Listens and SOTD in and out), 12 Network Tests (2 MB, 46–77 Mbps, 3 of 3 pings), the
AirPlay row's arrival. Both marked passed (listening-time.md §9.3, speedtest.md §9). Still open:
the fetch wrap's A/B (speedtest.md §9 step 8, DESK-TESTS.md A10): the log has no
`[perf] fetchwrap` line. Not in the log, so not evidenced: the Rewind Sort pop, the Network drop.
The full player's desk test (fullscreen-player.md §14.5) and the Rewind sweep's (DEETS-REWIND.md
§8.5) have no lines in these logs (no `player` open), so both stay open. HANDOFF › Open now: the
seven items that said "merge, then a release" were in the 0.30.0 release commit `b4dffde`
(checked with `git merge-base`); their entries went, their leftovers stay as one line.

## 2026-10-19, late — `v-thirtyone`: the last raw motion values on tokens; a Motion view in TOKENS.md

His ask: count how much of the app's motion is on tokens, then put the rest on tokens and
update the ledger. The audit: 154 CSS `transition` / `animation` declarations and 63 `.animate()`
calls. Before the pass, 12 values were raw. All 12 now read tokens:
- New tokens: `--pulse-ease` (the AirPlay, Search and Library pill pulses, and the extension
  popup's dot), `--slider-release-hold`, `--present-roll-ease`, `--drag-scroll-edge` and
  `--drag-scroll-speed`.
- Drag auto-scroll is now px per second (540 = the old 9 px a frame at 60 Hz). It was 2.4×
  faster on a 144 Hz screen.
- wallpaper.ts's four fades now read `--wallpaper-fade-ease`. The token existed, but nothing read it.
- The walk card now leaves on `--pop-out`. Before, walk-card-in's fill held its inline opacity,
  so the card never faded and vanished after a fixed 300 ms.

The raw values left are correct by nature: `linear` on spins and constant-speed scrolls,
`steps()` computed from `--ambient-fps`, `* 1s` unit conversions, and the Ocean gesture
constants. TOKENS.md has a new **Motion** section (scripts/tokens.mjs): 112 tokens and the files
that read each. Every motion token has a reader. No check fails a raw duration or easing yet
(check 28 covers color only). The Mod system architecture session had no skin tokens ready:
Metal's tokens are open forks (ideas/metal.md §8). Desk test: drag a row to a long list's edge
(the scroll speed), end the first-run walk (the card fades), and watch the wallpaper fade in Glass › Canvas.

## 2026-10-19, late — `v-thirtyone`: a made web clears the Web panel

His ask: after Make playlist, the next open of the Web panel starts fresh (no seed, chips, name
or Make playlist), with the Start row on the last web's kind. PLAYLIST-WEB.md §13a, desk test
§13a.1 open.

## 2026-10-19, late — `v-thirtyone`: the Sleep panel's title, End of Queue

His ask, from a screenshot: the Sleep panel gets the title "Sleep Timer" in the panels' title
rule (`.sleep__title`, `--sleep-title-tracking` → `.room__title`'s), and the chip "End of Up
Next" is "End of Queue". The words follow it: the chip's hint ("Pauses when the queue runs
out"), the timer's status ("Sleep at the end of the queue"), the Compass verb ("Sleep at end of
Queue"), and the ledgers (ONBOARDING §1, SETTINGS, SETTINGS-INVENTORY, COMPASS-TERMS, QUEUE).

## 2026-10-19, late — `v-thirtyone`: the Web panel's i and its title

His ask: an i at the top of the Web panel that says how the web picks songs, in plain words;
and the panel's title in the other panels' title face. His calls: a fold under the title like
the Sound panel's i (not a page that replaces the rows), and live text that names the picks
now. Built: PLAYLIST-WEB.md §13 (the lines §13.2, the as-built §13.3, the desk test §13.4).
The title now uses the `.room__title` rule (bold title face, `--fs-text`, `--title`, no
capitals). Desk test open.

## 2026-10-19, late — `v-thirtyone`: the Sound panel's lower box removed

His ask, from a screenshot: the box under the Equalizer's preset row was not intuitive or
useful. Removed: the status line, the "How the equalizer decides" fold (Avoid distortion, the
preamp stepper, the outputs list with its ×, the explanation) and the footer (Keep: 7 days, the
Keep / Turn all off buttons, the limiter meter). His calls: *Remember each output* moves to its
own row under the preset row (B of two); the meter goes, and not into a hover hint (my answer
to his question: a hint is read once, the meter changes every half second). Nothing in the store
changed: Settings › Sound keeps every one of those settings, and the review still asks by toast.
Four footer and meter tokens removed; TOKENS.md regenerated. SOUND.md §11b is the record and
the desk test (open).

Then his ask: a motion pass on the panel, as for Rewind and Network. The new kept list is
`docs/ops/checks/sound-panel-motion.json` (Press and Glass, dev source). It found that every part
of the panel snapped open and shut (the i fold dropped the rows under it ~160 px in one frame).
`showPart` now gives a part its own room: the height, the padding and the gap move together, a
close fades, and a click mid-way turns it round. The i fold is filled before it opens. The
numbers and the three faults are in SOUND.md §11b.

## 2026-10-19, evening — `v-thirtyone`: the Rewind button and the Network panel together

His ask: one local branch to test both new title bar buttons. `v-thirtyone` is `main` (the full
player and motion monitor commits, pushed the same evening) with `ideas-nineteen` merged, then
`net-worked`. The conflicts were all "keep both": the docs (HANDOFF, this file, CLAUDE.md), the
two buttons' markup in `index.html`, their imports and `later.push` lines in `main.ts`, their
Compass rows and their `skin.css` blocks. TOKENS.md regenerated. Order in the Max title bar: the
updates button, Rewind, then Network (each sits in the row by its HTML order; his to change).
Found: `rewindToday` was not in DeetsSupport's copy of the usage allow-list (the cloud session
had no DeetsSupport checkout), so `npm run usage:keys` wrote it there; that file is uncommitted
in `../DeetsSupport` and needs a worker deploy (his call) before the key is stored. Checks:
`npm run check` and `vite build` pass. Not run: either feature's desk test (his, tonight).

Later the same sitting, his drawings of both glyphs and their motion. The hourglass: a flat top
and base, sand as dots; a half turn at each open and each close, always the same way (the
Compass needle's way: an angle that only grows, `--rewind-top-flip` = `--compass-spin`). The
car: straight lines, a rear wing, two wheels of one size; the open drives it off to the right as
the next one comes in from the left, the close the other way (the updates arrows' roll turned
sideways: `drive` in net.ts, `--net-drive` = `--updates-roll`). Each watches its panel's
`hidden`, and only a real change moves it (`close()` sets `hidden` on a shut panel too).
Claude's within his ask: the dot count and places (3 in the top bulb, 6 in the base, sized to
read at 16 px), the exit fading as the arrows do, both curves and distances borrowed, not new.
listening-time.md §9.3 step 11, speedtest.md §9 step 1.

Then the worker, at his word ("deploy if safe and clean"). DeetsSupport's `net-worked` was cut
from `master`, so it lacked `velopack`'s four commits (three usage-key sets and the sign-in
icon fix), and the live worker (deployed 2026-10-18 06:44 UTC) already had them. Claude
committed the `rewindToday` key on `velopack`, merged `velopack` into `net-worked` (clean),
dry-ran, then deployed with wrangler 4.151.2: version 44de8440, the new `SPEED_RL` binding
(namespace 3004, unused elsewhere). Checked live: `support…/speed` → 2,097,152 bytes, 200;
the update feed (`/update/deetsmusic/vp/releases.deetsmusic.json`) 200 with 0.30.0; `/signin`,
`/health`, `/config`, `/status` 200. Both branches pushed to DeetsSupport's origin.

Then the panel's words, at his ask. A fit test on the dev app (each string of each row put in a
copy of a real row; the skin swapped on `<html>` for the run and put back, no setting written)
found the Stream line cut short in every skin (277–363 px in ~265) and a long AirPlay speaker
name cut in Press; all else fit. His review in three steps: a breakdown of every piece, then a
tile mockup, then his calls (speedtest.md §10): Wi-Fi out (front end and Rust), AirPlay in its
place once a speaker played this session, its lines gone, and one status word per row with the
numbers in its hover hint. The tile layout was drawn but never built; his last call replaced it.

His report: the "Play on" panel's ✓ showed as "âœ“". `src/styles.css` is a plain `<link>`;
Vite's dev server sends it as `text/css` with no charset, and the file had no `@charset`, so the
webview guessed. One reload read it as Windows-1252 (the page itself was UTF-8; a fresh copy of
the same file decoded right). Fixed at the source: `@charset "UTF-8";` as the file's first bytes.
The release bundle keeps it at the front of its stylesheet (checked in `dist/`).

Then the motion of the two panels, at his ask, with a kept shots list on the dev app
([checks/title-panels-motion.json](ops/checks/title-panels-motion.json)). The first run (CPU
60–70 %, a noisy machine) found four Rewind faults; each was fixed and the list run again, one at
a time, his order: SOTD's held press, empty gap and late covers; the list's close; Top Listens'
blinking bar; "Today: …" at the first open. The record and the numbers: listening-time.md §9.5.
One run reloaded the dev page (nothing was playing; checked first).

The same pass on the Network panel (speedtest.md §10, *The motion pass*). Two finds: the AirPlay
row showed at launch with no music, because a kept speaker's sender streams silence (its packets
rise ~125 a second), so "played" is now music playing with a speaker on; and the row, coming in
the middle, made the rows under it jump, now it opens its own room. A dev-only handle,
`window.__net` (`state`, `speakerPlayed`), lets the shots bring the row without playing music.

## 2026-10-19 — The Network panel, v1 (`net-worked`)

**His ask:** design and build v1 of the network widget on a new branch `net-worked` off `main`:
the race car, "Network:" Good / OK / Bad in bold title text, graphs of how stable the network
has been (packet loss, dropped connections), and the ad-hoc Test at the bottom, the result left
of a right-aligned Test button. Claude pushed back on three points: the webview cannot see
internet packet loss, drops are events, and line graphs of Chromium's rounded estimate sit flat.
His calls: N1 a (Good · OK · Bad), N2 c (a status bar per link, plus AirPlay lines), N3 b (a
Rust ping while playing), N4 b (the fetch wrap now), N5 b (the Wi-Fi row), N6 yes (the
`/speed` route), N7 a (a placeholder glyph). speedtest.md §7.

**Built** (speedtest.md §8): `net.rs` (ping, Wi-Fi, Test), `apple_calls_minutes`, AirPlay's stats
to the front end, `net-feed.ts`, `net-rules.ts` + 12 tests, `fetch-wrap.ts` + the
`[perf] fetchwrap` line, `net.ts` + `styles/net.css`, the Compass row, demo handlers, the A/B
script `checks/fetch-wrap.mjs`. The doc moved from `ideas/` to `features/`. DeetsSupport: `GET
/speed` and `SPEED_RL` on its own `net-worked` branch, not deployed.

**Checks run** (a Linux cloud session, no Windows): `tsc`, `vite build`, the unit tests,
`docs:check` (only the 8 failures of sibling repos absent from the container), and `cargo check
--target x86_64-pc-windows-gnu` (clean). Not run: the app, the demo (it threw at its seed: no
`sotd/songs.json` in the container), the A/B, `cargo test` on Windows.

**Next:** his desk test tonight (§9), then the A/B on `dev:built`.

## 2026-10-19 — The Rewind button (listening time V1), on `ideas-nineteen`

**The idea** ([features/listening-time.md](features/listening-time.md), then in `ideas/`): a title
bar glance at the minutes listened, and Rewind split by genre and weekday. Claude's push-back
(§2): no second stats card.

**His calls** (§8): F1 A (`ms_listened` as it is); the Rewind card goes into a left-aligned
title bar button with an hourglass; a panel titled Rewind, *Today: XX mins* first (always
minutes, a Settings row for hours); Top Listens (left) and SOTD (right), each list sliding in;
the Library's Sort pop for Songs / Albums / Artists with ↑ ↓. F4–F7 later.

**Built** (§9): `src/rewind-btn.ts`, `styles/rewind-top.css`, the markup in `index.html`;
`rewind.ts` `topSince` (split out of `topBy`) and `listenedToday`; `rewind-window.ts` `todayStart`
and `fmtToday` with two tests; the `rewindToday` key, row, agent spec, reset group, usage list and
New mark; the Compass row *Listening today*; the ledgers (ONBOARDING §1, CONTEXT-MENUS, SETTINGS,
SETTINGS-INVENTORY, COMPASS-TERMS); TOKENS.md regenerated. Checked: `tsc`, `npm test` (348 pass),
`vite build`, `docs:check` (only the 8 old failures from sibling repos not in this container).
Not run: a shots list on the dev app (the session ran in a Linux cloud container). What Claude
decided inside his calls: §9.2. **Open:** his desk test §9.3; the card's future §9.4.

## 2026-10-19 — The motion monitor: teleports, row jumps, the dev app

A side session of the frame hunt, on `main`. The task: the monitor missed both jumps fixed on
2026-10-18 (fullscreen-player.md §14.2, §14.6), and it ran on the demo only. Built:
- **TELEPORT and ROW JUMP** in `smooth-monitor.js` (the rules: [the checks archive](ops/checks/README.md),
  part 2a). TELEPORT judges the part of a box that shows (cut by overflow and `inset()` clips),
  so a clip that keeps a box in place is not a hit; a first try on the layout box flagged the
  designed Queue clip and every part that moves while hidden.
- **Proved** on the full player shots in Cyber, in scratch worktrees (never the shared
  checkout's branch): on `ef5bcc9^` ROW JUMP fired on the landscape Queue at the open and the
  close (529 px) and TELEPORT at the stacked close's end (the Queue 634 px, the cards 710–910
  px); on `e96f5ba` neither fired. The stacked open's first-frame jump does not happen in the
  demo (a frame trace: the Queue's visible box holds still under its clip).
- **`smooth.mjs --dev`**: the open and close on the dev app at his sizes (portrait maximized
  1080 × 1872, landscape 1080 × 760, Midi), each shot reloads first, the skin by eval and put
  back, the window placed by a new dev handle `__surface.place` / `bounds` (`surface.ts`) and
  put back at the end. The demo set gained portrait and landscape full player shots.
- **The animation watch** in `frames.ts`: one `[perf] frames anim …` line per group of
  animations no gesture times (DEBUGGING.md § Frame telemetry).
- Run on the dev app (after the state-off-`<html>` commit): portrait Vanilla, Glass, Ocean,
  Press. No jump of 2026-10-18 came back. New, unread: Glass and Ocean, the Queue list's shown
  part ~25 px shorter in one frame at the close's end. He stopped the run for the night; the dev
  app was put back (Max, maximized, Cyber) and closed. The rest is HANDOFF › Open now.
Not run: `npm test` and `cargo` (no Rust or pure-rule change); `tsc` and `docs:check` pass.

## 2026-10-19 — The full player's state off `<html>`

A side session of the frame hunt, on `main`. The task: cut the close's last frame and the
click's two whole-page restyles by moving the player's four state attributes from `<html>` to
the bento, with nothing seen changed. Built, measured A/B on his dev app (portrait, landscape,
Midi), and written up in [fullscreen-player.md](features/fullscreen-player.md) §14.9.

Found on the way: the attributes were one of three causes. Two rules ended in a part with no
class (`.np__center > *`), so a change on the bento still restyled all of it; and two custom
properties written on the bento (`--fp-stack-h`, `--player-row1`) are inherited, so each write
did the same. Both fixed (`@property … inherits: false`). New flag: `frame-why.mjs --causes=N`.
Result: the close's last frame restyles 256–536 elements (was 1,500–1,868); the open's click
passes are about a third. The frame's time fell clearly in landscape only: what is left there is
a layout-tree rebuild and forced passes (HANDOFF › Open now). The A/B ran with his CPU at 90 %
(a game), so the times are high on both sides. Checks: `fp-stack.json` 17 probes ok,
`npm run check` passes. Committed at his ask.

## 2026-10-18, evening — The full player's stacked motion, per skin

His report: on his portrait screen (Max, 1080 × 1872), the open to the stacked full player and
the close back felt like dropped frames, and the close "jumps into place" near its end. Claude
measured it on his dev app, designed §14 of [fullscreen-player.md](features/fullscreen-player.md)
(the causes in §14.2), and built it on his calls: fade in Vanilla, Glass and Ocean, slide in
Press and Cyber (`--player-stack-move`). Also found and fixed the same end jump in the regular
Max close (§14.6: the Queue's rows now ride its top edge). Before / after numbers: §14.8. The
kept check: [checks/fp-stack.json](ops/checks/fp-stack.json) (every probe passes). Committed
on `main` at his ask; desk test §14.5 is his.

A side effect, put right in the same sitting: the shots runner's theme set and put-back counted
as a change by hand for his Live Theming rule (`recipe:live:4`), which then held Lilac. Claude
cleared that one hold in `deets.rules.holds` and reloaded. The kept check sets only the skin.

**The frame hunt (later the same sitting; his calls: the recorder first, the motion monitor
before every release).** New: `scripts/frame-why.mjs` (DEBUGGING.md § Why a frame is late).
First finding: clip-path animations are composited in this WebView2, so the clip is not the
cost. Four fixes that change nothing seen (fullscreen-player.md §14.9): `cover()` after the
landing, the post-open `refit` only when needed, the size watch's first report skipped, `pin`
reads the bento once. The open's landing went from 28 ms to 13 ms; no motion frame over 18 ms.
Left: the close's last frame (50 ms) from the `<html>` attributes. RELEASE.md §0 step 1a: Claude
runs `smooth.mjs` before every release, the result in the release log.

## 2026-10-18, night — Repo merges, and the Spotify probe run

**Repo:** `v-thirty` merged into `main`, then `origin/spotify-rooms` (docs only; three
keep-both conflicts in CLAUDE.md, this file and checks/README.md). `npm run check` passed; `main`
pushed. `v-thirty` fast-forwarded to `main` (not pushed).

**The probe** (`checks/spotify-probe.ps1`), run by Claude on his PC with his Spotify app open.
Results in [SpotifyRooms.md](archive/SpotifyRooms.md) §6.2–§6.3:
- P0, P3, P5, P6 pass. P5: Spotify sets its position about every 4.5 s; the clock itself is true.
- P1 fails: Odesli's keyless API returns `401 PUBLIC_API_ACCESS_DEPRECATED`. The Apple → Spotify
  mapping is now open.
- P2 fails as written (a plain link does nothing, inside or outside the Claude package);
  `?autoplay=true` loads the song paused, and the session's Play then starts it, 1.36–1.42 s
  after the open. He heard the new song start; he did not judge the delay.
- P4 fails: `#m:ss` is ignored.
- The script still opens the plain link (not changed). Next: tomorrow, his evaluation and the
  mapping source.

## 2026-10-18, evening — Rewind: every sweep fault fixed

**His ask:** fix all the faults from the Rewind sweep, here (C4's one-at-a-time set aside for
this). His calls first: a deleted playlist keeps its name (schema v22), one "Deleted playlists"
row for the 575 old plays with no name, minutes saved every 30 s. The weekly Replay keeps its
playlist (one option, no fork).

**Built** (DEETS-REWIND.md §8.5, each with its proof): F1 (`playlist_names`, v22; Replay in
place), V1 (one CSS rule: no transition on a waiting or entering row; it flashed the Queue's rows
too), F2 (re-read on `onPlayEvent`), V2 (`hideHintIn` at the hold), F4 (30 s checkpoints), F3 (a
same-song start judged by the next tick), F5 + K3 (`rewind-window.ts`, 5 tests), F7 (all or
nothing; "Couldn't make it"), F6 (re-read on show and every 15 min), F8, K1 (picked rows make
the playlist), K2 (a hand choice ends the unlock). V3 was a test artifact: the readability read
saw rows through a hover hint; `read()` in the helpers now turns hints off.

**Checked:** `npm run check` passes (344 tests, docs, cargo). On the dev app, every guard and
fault shot passes, the motion shots pass once `motionReport` takes out the reveal's designed
hold, release, rise and cover fade (the strips read by eye), and readability has no failure in
30 looks. Plays 366–367 are the same song twice; new plays keep their playlist names. Nothing
committed. Open: his desk test (§8.5).

## 2026-10-18, evening — Disk writes, and a counter for every net call

**His questions.** (1) Do local database writes wear the SSD or load the network? No: read from
the code, a heavy day (300 songs) is about 10–30 MB of writes with the log, in WAL mode; nothing
in the database goes over the network. Not measured. (2) Is there a counter for Apple, Last.fm
and other calls? Apple only (`apple_calls.rs`). Last.fm, MusicKit, covers, our workers and
Discord have none.

**Designed, not built:** [ops/NET-CALLS.md](ops/NET-CALLS.md): one table, service × group ×
class, from each Rust choke point and a release-build Resource Timing watch in the webview. §1
lists the eight services; forks F1–F4 (§5) and probes N1–N2 (§6) are open.

## 2026-10-18, evening — A second live pause: the end stall

**His question:** the same cause? No: at 16:18 "Flower In A Hurricane" sat in `waiting` at 225 of
225 s for 28 s, still now playing, no error, until his Next. No heal arms there (QUEUE.md §End
stall). **Reproduced** on the dev app with `license-fail.mjs next --hold 30`: a hung next-song
license gives exactly that picture. A reload cannot get out (`m.stop()` waits on the request);
cutting the request can (MusicKit asks again). New lines: `license:slow`, `player:endStall` (names
what is out), `player:endStallEnd`.

**His calls:** cut a hung license at 5 s; reload the next song after 8 s when nothing is out.
**Built:** license-watch.ts `cutLicense`; player.ts `healEndStall`, rules `endStallArms` and
`endStallStep` (tested). Measured: both hang shapes now play on (QUEUE.md table). A retry that
hung too stayed silent until it returned (~22 s in the test), so **his next call:** cut the
retry at 15 s, once (`cutAfterMs`, tested); measured ~11 s, then the song played. The 8 s heal
is not forced. The dev rule "When the music resumes, if the song is loved → Pause" paused some
runs; left as is.

## 2026-10-18, later — The live app paused: a license heal

**His question:** why did the live app pause? The log: at 12:40:05 MusicKit raised
`MEDIA_LICENSE` about 2 min into a song over AirPlay (AirPlay clean: 0 resends, 0 starved). The
Apple check passed (`app=ok signin=ok`), and the app showed "Playback stopped" with no retry. The
quiet retry covered only `MEDIA_KEY` within 3 s of our own load. Five such stops in the logs and
this file since 2026-09-24 (live 09-24 and 10-18; the dev app 10-17 twice; the second dev app
10-17), each parked as "its own fork".

**His call:** an auto-heal. **Built:** `healLicense` in player.ts and the rule `licenseStep` in
pause-rules.ts (tested): check Apple, then reload the song once 2 s before the stop; the toast
only when that fails. QUEUE.md §License heal; TOASTS.md row.

**Then his picks** (resume at the stop less 0.5 s; hold Now Playing as playing; the license
recorder in every build, local only) **and "hunt for speed".** Found on the dev app:
- The live failure was the NEXT song's license (Pillow Fight is 141 s; MusicKit asks for the next
  license ~15 s early; it failed at 126.9 s). Apple's good reply: `status` 0, `errorCode` 0,
  `renew-after` 780; the key expires after 899 s. A network error there is harmless (MusicKit asks
  again); MEDIA_LICENSE is a refusal reply, and nothing recorded Apple's reason. Now
  `license-watch.ts` does (`license:refused` and friends), and the error's own fields are logged.
- `docs/ops/checks/license-fail.mjs` forces a refusal over CDP `Fetch` (`next`, `start`,
  `--count 2`). It found three more faults, all fixed: a refusal inside our own load was dropped
  (a silent stop at 0:00); "once per song" blocked the end-of-song heal of a song healed at its
  start (now a 30 s window); with no wait the heal looked before MusicKit stopped and skipped
  (now it waits for the stop, ~40 ms).
- Refusal → sound: 1,893 ms → 757–864 ms (the live shape); a play's start 605–838 ms. The 1 s wait
  was pure delay; the Apple check now runs beside the reload; the seek looks every 20 ms.
  `setQueue({ startTime })` probed: ignored by this MusicKit.
- Desk test run by Claude (QUEUE.md table). Left for live: the first real `license:refused` line
  names Apple's reason. On the dev app the probes played muted songs and one temporary web was
  made (a single played song ended). Nothing committed.

## 2026-10-18 — The quality sweep starts: Rewind, with a visual pass

**Repo:** `seventheenth` pushed and merged into `main` with the QUALITY-SWEEP.md doc (from
`claude/quality-sweep-doc`, then deleted). The pre-push check failed on `main` alone: the
usage-keys test reads `../DeetsSupport`'s copy, which already had seventheenth's keys; the
merge fixed it. A fresh worktree also needs the gitignored `mcpb/dist/deetsmusic.mcpb` and
`cli/dist/deetsmusic.exe` for `cargo check` (`npm run cli:build`). New branch `v-thirty`.

**His calls:** F1 → C7 (the guards run in the release check for a big release, his call at
release time); F2 → C8 (dev-only guards marked and skipped there); C9, a visual pass in every
sweep (QUALITY-SWEEP.md §3a); Rewind's K1–K3 (DEETS-REWIND.md §8.1). He picked the oldest shipped
feature to start with.

**Rewind swept** (DEETS-REWIND.md §8): 3 Sonnet agents, 45 scenarios, 31 after duplicates,
triaged against the code and the live database (read-only). 8 faults and 3 visual faults, 5
guards; the shared readability failures filed under HANDOFF's open readability item.
`checks/rewind-sweep.mjs` (14 shots; the fault shots fail until their fix). The motion monitor
(`smooth-monitor.js`) now takes `window.__monExtra` and `window.__monMs`, so a sweep watches
its own feature's parts on the dev app. The fixes are in HANDOFF › Decided, not built.

**The process, after his review (his OK to all five, 2026-10-18; QUALITY-SWEEP.md C10–C14):**
read the live database as a fixed step (`checks/rewind-data.mjs` is the first probe); the visual
pass kept; shared steps in `checks/sweep-helpers.mjs` (the Rewind list moved onto them, checked
with a guard and the restore on the dev app); a run order with a warning before music; the
per-card readability report `checks/sweep-read.mjs`. That report found V3, which the shared
count had hidden.

## 2026-10-18 — Profiles: the idea doc

**His ask:** can the app hold profiles, so a family or friends on one PC or TV can switch
between their settings and accounts? Written as [ideas/PROFILES.md](ideas/PROFILES.md), not
built. His calls (§1): a subfolder per profile; settings saved on disk and applied live
through the CLI's `setSetting` path; a shared `profiles.db` for the profile list and shared
data (AirPlay); Discord left out; no lock; a switch changes the look and pauses and resets the
music. Claude's calls inside his (his OK needed, §4–§5): the Apple catalog caches go to the
shared database, keyed by storefront; a switch calls `setSetting` directly, not the HTTP route
(the agent consent gate); jobs that write the database carry a profile epoch. Open: forks
P1–P4 (§8), the draft table of shared and personal settings (§4.2), the probes (§9).

## 2026-10-18 — Spotify in rooms: researched, an idea doc and a probe

**His ask:** coordinate room queues across Apple and Spotify; first through a Spotify CLI on the
worker, then a librespot CLI inside DeetsMusic, then the user's own Spotify app.
- **Set aside, with reasons ([SpotifyRooms.md](archive/SpotifyRooms.md) §1):** a worker cannot run a
  CLI; the Web API route hits the 5-user Development Mode cap and Policy III.5; librespot breaks
  Spotify's user terms and borrows a client ID.
- **Kept as an idea:** the user's own Spotify desktop app, driven by `spotify:track:` links and the
  Windows media session; Odesli maps the Apple song. No key, no Web API.
- **The probe** ([spotify-probe.ps1](ops/checks/spotify-probe.ps1)): P0–P6, Windows PowerShell 5.1,
  ASCII only (5.1 reads a file with no BOM as ANSI). Not run: it needs his PC and Spotify app.
- **Found on the way:** Spotify restored track `external_ids` (the ISRC) in its March 2026
  changelog; PROVIDERS.md §9 still says it is gone. Not edited (his call).

## 2026-10-17 (late night) — album counts from songs designed; Diary renamed Album Reviews

**His asks:** doc listening stats summed from a library album's songs, and a row per song in
presentation mode; what Last.fm's calls cost; rename "Diary" to "Album Reviews".
- **Designed, not built:** LISTENERS.md §9. A live probe of 4 albums
  ([album-sum-probe.mjs](ops/checks/album-sum-probe.mjs)): *THREAD 27*'s songs have 7× its
  album page's plays; listeners cannot be summed (*SOS*: 21 M summed, 2.8 M real); 8 of
  *Essex Honey*'s 14 songs land on tiny pages (a name-form problem, §8.11). Cost: one
  `track.getInfo` per song, kept a month, shared with the badge; no money; ~5 calls a second
  per IP. Forks F1–F6 are his (§9.6); probe §9.4 comes before a build.
- **Renamed (his wording, *Review This Album* his pick):** every word a user reads says
  Album Reviews / review; the CLI command and MCP tool are `reviews` with no `diary` alias
  (no live users, his word); internal ids stay `diary`. DIARY.md's banner has the list. Two
  Haiku agents read it for workflows and risks (33 cases): one real fault, the old
  "diary:" / "entry" words in CLI and agent errors, fixed. The others were carry-over losses
  (fold memory and section order keyed by the old title), not wanted.
- **The dev database break, read:** two dev folders. Claude's shells see a private merged
  copy of `%APPDATA%` (the MSIX package's `LocalCache`); his terminal's dev app at 21:05 made
  the REAL folder and seeded it from the installed app. A dev app from a Claude shell then
  opened the private `deetsmusic.db` with the real folder's `-wal` (change counter 3, pages to
  7,797, against 295 and 3,553). DEBUGGING.md § Sign-in, *The two dev folders*.
- **Fixed (his pick):** `dev-app.mjs` detects the redirect and starts itself outside the
  package through WMI; the app uses the real folder and plays (11 → 14 s probed; the
  -42585 refusal from a Claude shell is gone). CLAUDE.md's playback rule updated.
- **The rename's shots ran:** [album-reviews.json](ops/checks/album-reviews.json), 4 of 4
  pass on the dev app; snaps read. On the way: `shots.mjs` `shootDev` called the demo's
  `replayOff` (from the loading set), so every dev shot failed; the two lines are gone.
- **One dev profile (his call: keep Claude's):** the private `com.deetsmusic.dev` and
  `second.dev` (Roaming and Local) copied into the real folders by a WMI-started robocopy, 0
  failed; `quick_check` ok on both (4,990 and 4,433 tracks); the private copies deleted, so a
  Claude shell now reads the real files. The 21:05 seed is kept as
  `com.deetsmusic.dev.seed-2026-10-17.bak` (Roaming and Local), the broken `-wal` / `-shm`
  under it in `corrupt-wal-2026-10-17`. A dev app on it opens with Last.fm and both friends,
  and plays (5 → 7 s). The live app was not touched.

## 2026-10-17 (night) — five desk tests closed on his word; the live watches read

**His asks:** mark the open desk tests passed; work on the watches and small fixes.
- **Passed on his word:** Spin FPS rows 4–6 (VINYL.md §12), AirPlay tracking §13.2a–b,
  package identity (IDENTITY.md §9.2), rooms with a long queue and stations (ROOMS.md §21.8),
  Rooms on the web (WebRooms.md §10.5; the Safari steps wait for the site page). DESK-TESTS.md
  §5 has the row.
- **The dead-next heal (B20): passed from the live log.** It fired at 18:57 on 0.29.0; the
  top-up ran 1 ms after the re-window and the song played once (QUEUE.md § The healed song
  played twice). The other heals (`retryCurrent`, `keyRetry`, `recoverSilent`) have not fired.
- **The album-mark check** types "American Teen" (his picks) in place of "Salt & Signal"; its
  menu step moved to row 3, because the demo seeds row 4 as a favorite. 4 of 4 shots pass.
- **Left as his:** the demo page's lede, the album for the Demos picture
  (`max-full-player`), the readability paints for Ocean and Glass, the deploys (DeetsSupport,
  the Discord art), the `../DeetsMusic-aptel` worktree (it still holds uncommitted files of the
  2026-09-25 build). The next song's colors one ahead: `albumColor:next` runs on live (335
  lookups in the log); whether the colors change with the song is his eye.
- **Then (his word):** `../DeetsMusic-aptel` and its branch removed (all but the switch timing
  was on `seventheenth`). DeetsSupport: `npm run usage:keys` added `notesSource`,
  `pressVinylFps`, `showSongInfo`; committed `67b6dc0`, pushed `velopack`, deployed
  (version `b5908b04`; `/status` up, `/signin` 200). The Suggest Less keys went with it. The
  sign-in icon and the Beta scheme were already live from the 2026-10-16 deploy.
- **The sign-in mark (his pick of three: snap per display):** DeetsSupport `16f8f45`, pushed,
  deployed (`0105f7f5`). Headless Edge at 100 / 125 / 150 / 200 %: 32 / 51 / 43 / 48 px, 5
  colors in each crop, art pixels 1, 2 or 3 device pixels wide. He will redesign the sign-in
  flow before a public release (HANDOFF › His to design).
- **Optimization items 3–4:** `db-canary` named; `bridge.rs:ask_for` uses `tokio::time::timeout`
  (before, each agent request held a sleeping thread for 15 or 90 s); the 1 s wait in
  `apple.rs` is `tokio::time::sleep`. `npm run check` passes. On a dev app: `GET /grow` answers
  in 5 ms; 20 calls left the thread count at 49.
- **The dev database broke (not from this code).** Two dev apps from Claude shells (another
  session's at 23:30:19, mine at 23:30:57) could not open `com.deetsmusic.dev\deetsmusic.db`:
  a duplicate `idx_tracks_sort` row, from the WAL only. On his word the `-wal` and `-shm` were
  renamed to `.bad`; the next start was clean. The other session ("Library album listening
  stats accuracy") found the cause: Claude's MSIX private copy of the dev folder against the
  real one his own 21:05 dev app seeded, whose WAL a packaged open applied to the wrong file.
  The fix options are that session's to bring him.

## 2026-10-17 (late night) — repo cleanup; the old AirPlay tracking build sorted

**His asks:** clean up old dev builds and cargo pieces; what is uncommitted in the two old
worktrees; what of the 2026-09-25 AirPlay build is still worth taking; port the Windows switch
timing, document the stall lines, leave the switch timing out.
- **Cleanup: 50.5 → 31.4 GB.** The merged worktree `.claude/worktrees/bold-zhukovsky-c324ec`
  (6.4 GB; a 12 KB folder stub stays, Windows refused it) and its branch; 22 incremental folders
  (4.6 GB, `npm run storage -- --prune`); `debug/deps` files older than 3 days in `target` and
  `target-second` (7.7 GB); the CLI's debug builds (0.7 GB); `shots/scratch` (1.4 GB). Kept:
  `installers/` (RELEASE.md §1b), both old worktrees, release builds, deetsmeter, other shots.
  `cargo check` passes after it.
- **`../DeetsMusic-identity`:** only `spike/` (81 MB), the evidence IDENTITY.md §8.1 names. Kept.
- **`../DeetsMusic-aptel`:** a Claude session's 2026-09-25 build of AIRPLAY.md §13.2, never
  tested or merged; none of it was in `main`. Sorted in AIRPLAY.md §13.2a: `sound:switch`, the
  `sound:output` reason and `diag.info()` ported (sound.ts, airplay.ts, diag.ts); the stall /
  drop lines and the crate's readings and quiet keep-alive documented as the reference; the
  click → sound switch timing left out. The worktree and `../DeetsAirplay`'s uncommitted 0.4.2
  stay as they are, as that reference.
- **Checked:** tsc, `npm test`, docs:check. Not run: the §13.2a desk test (a Windows output
  change while playing).
- **Part 1, the stall and drop lines (his call: a Tokio task, after the thread / task / poll
  walkthrough):** built (AIRPLAY.md §13.2b as built). Crate 0.4.2 committed in DeetsAirplay
  (`44ac6bb`, master, not pushed); the host's `StallWatch` + 4 tests, the watch task, the drop
  line, `airplay-diag` into the ring. With the local `[patch]`, `cargo test airplay` passes (5).
  **Found:** `npm run check` runs cargo from the repo root, where `src-tauri/.cargo/config.toml`
  does not apply, so it builds the pinned 0.4.1 and fails (and it put `Cargo.lock` back). The
  push and the `rev` bump are the way through, as the Cargo.toml comment says.
- **Pushed (his OK):** DeetsAirplay `bafd19f..44ac6bb`; the `rev` bumped, the `[patch]` file
  deleted, `Cargo.lock` on the pushed rev. `npm run check` passes (333 TS tests, 99 Rust tests).
  Not run: the §13.2b desk test.
- **Optimization items documented (his call, from a side session's thread count of live 0.29.0
  paused: 37 Rust threads, only `main` working, 9.6 wakes/s):** four items in his order in
  HANDOFF › Open now (the growing paused floor first, then `main`'s wakes, the canary thread's
  name, the threads that only sleep, merged with the old line), and what not to do. No code.

## 2026-10-17 (night, later) — the ⟳ hint passed; the spin-rate eye test

- **The Library ⟳'s hint:** desk test passed (his word). ideas/apple-calls.md §4.1, HANDOFF.
- **HANDOFF:** the song facts box line said "Not committed"; it is (`21baa9e`, `2710677`).
- **The spin-rate eye test** (prompt 2 of *CPU hunt*): on the FIRST dev app (`dev:built`; his
  call, I had started the second by mistake), Press, Max, portrait monitor. Playback did not
  start there (MusicKit "stopped, no item"), so the hand-made spin of `spin-rate.ps1` ran
  (3.6 s a turn). A random draw hid the rates as A and B; Claude did not know them either.
  He guessed A = full rate; A was 120 fps, B the full rate. One round, then **his pick: the
  120 fps cap.**
- **The build plan (brought to him as a fork, not built):**
  1. Rust tells the page the refresh rate of the monitor the window is on (Windows' own display
     mode, an exact whole number), again when the window moves to another monitor. The
     page's rAF sampler (frames.ts) is dev-only and noisy (it reads 244 Hz for 240).
  2. A pure rule (`spin-steps.ts`, with tests): the cap applies only where it divides the
     display rate evenly: fps = Hz ÷ floor(Hz ÷ 120), so 240 → 120, 360 → 120, and 144, 165
     and 60 Hz stay at the full rate. A plain 120 on a 144 Hz display would hold one frame in
     six: a visible judder.
  3. vinyl.ts sets the spin's easing to `steps(period × fps)`; the tray disc (same
     `mountVinyl`) and the full player's flying copy (full-player.ts copies the easing) follow.
  4. One diag line when the cap changes; VINYL.md section and desk test; the CPU split again
     (expected about 21 % of one core in place of 31–44 %).
  **Open fork:** the cap is a Press skin token only (Claude's pick), or a token plus a Settings ›
  Skin settings row to go back to the full rate.
- **His calls:** a token plus a row; then the row is **Spin FPS**, a dropdown of 60 · 120 · 144 ·
  240. With the row holding the value, no skin token was needed.
- **Built (VINYL.md §12):** `src-tauri/src/display.rs` (`display_hz`, the `display-hz` event,
  `Win32_Graphics_Gdi`), `src/display-hz.ts`, `src/spin-steps.ts` + 5 tests, vinyl.ts, the
  flight copy in full-player.ts, the row (a choice row's hint may be a function now: `rowHint`),
  the key and its why, the agent spec, AGENT.md, SETTINGS.md, `NEW_MARKS`, the usage allow-list
  (+ `npm run usage:keys` into `../DeetsSupport`, not deployed), `display_hz` in the demo and web
  handlers.
- **Checked:** `npm run check` passes (333 tests). `ops/checks/spin-fps.mjs` on the first dev app:
  7 of 7, easing `steps(432)` · `steps(216)` · `steps(432)` · `linear` · `steps(92)` at 78 rpm,
  the angle does not move. The log says `display: main on 240 Hz`, `display: tray on 240 Hz`.
- **Not run:** a turning disc with sound. The dev app's plays all fail with `mediaPlaybackError`
  (Widevine), at 16:26 and 16:30 too, before this change, and in `dev:built` too. Also not run:
  a move to another monitor, the tray disc, the flight, the CPU split.
- **The dev app's plays (his ask: look into it).** Apple's license call
  (`acquireWebPlaybackLicense`) answers `{"errorCode":-42585,"status":-1021}`; the `webPlayback`
  call before it is fine. Cider tracks the same pair as a Widevine refusal (Cider-2 #2015).
  **Ruled out, each by a test:** the developer token (the live app's token, same refusal); the
  Widevine version (both apps load 4.10.3112.0); the dev profile's Widevine store (a fresh one,
  same refusal; the old one put back); two streams on one Apple ID (the live app quit for 3 min,
  same refusal); the user token (he signed out and in again, same refusal); the CDP port (a
  launch without it, same refusal; the test flag taken out again).
  **The window:** the last good dev play 2026-10-16 13:05, the first refusal 13:53. The dev
  profile's Widevine took 4.10.3112.0 at 12:59, and its store was last written at 13:53. The live
  app loads the same version and plays; its Widevine store dates from 2026-09-09.
  **Lead, not tested:** every refused dev app was started from Claude's shell, inside the Claude
  desktop app's MSIX package (its profile also shows under `Packages\Claude_…\LocalCache\Local\
  com.deetsmusic.dev`); the live app starts outside it. The test: he starts `npm run dev:app`
  from a normal terminal, and one play runs.
- **Confirmed:** he started `npm run dev:app` from his own terminal and it plays (his word; the
  page read paused at 0:03 of a song he started). So a dev app inside the Claude package cannot
  get a license since 2026-10-16. Why that changed on 2026-10-16 is not known (the new Widevine
  module is the one change in the window). Written into DEBUGGING.md § Sign-in and CLAUDE.md ›
  How to verify. A WMI launch from the package is refused, so sound tests run on his launch.

## 2026-10-17 (night) — the Library ⟳'s hint on a refused click

**His ask:** the ⟳'s hint words from ideas/apple-calls.md §4, then the small build. He OK'd the
words as drafted, without "Already".
- **Found in the code:** an incremental pass's `fetched` is its new songs, so "1,200 of 4,042"
  would read "3 of 4,042"; and the lock holds after the last page (the artist pass, the heal).
  So five states of words, and each `progress` event now carries `kind`.
- **Built:** `src/sync-hint.ts` + 5 tests, `onSyncStatus` in library.ts, `showHintNow` in
  hint.ts, the nudge (`--nudge-*` tokens, `.is-nudged`), the ONBOARDING.md §1 row.
- **Left:** the desk test, apple-calls.md §4.1.

## 2026-10-17 (night) — the loading set, steps 2–5: the replay, pops, the set

**His ask:** finish the build, and document in DEBUGGING what it is and what it enables. "Unsure
if I'll use it but we can build and keep it in our back pocket." No, a day of use is not required
(asked and answered: the code does not need it; only the numbers do).
- **Built:** the first `latency.json` (thin: 12 blocks of my reloads) with the cover miss
  deciles; `demo/latency.ts` (the command replay); `--latency` and `--cold` in shots.mjs, the
  cover holds answered from the runner, the 500 ms quiet wait after a load, the 90 s first load;
  pops (`POP` in the step strip) and the settled time; `docs/guide/loading.json`, 11 clips ×
  Glass and Press; DEBUGGING.md § The loading set; SHOTS.md §5j; CLAUDE.md checklist item 17.
- **Fixed on the way:** typing in the Search clip went to the page and made a playlist in the
  demo (the field is clicked first now); 7 clips failed while the replayed launch reads still ran
  (the quiet wait).
- **First finding (Glass, p90, cold):** Playlists, first open, shows an empty card from about
  +266 ms to +1,200 ms, then fills in two steps. LOADING-SET.md §8. Not taken further: his fork.

## 2026-10-17 (late) — the loading set, step 1: the command recorder

**His ask:** check whether L1 and L2 (guide/LOADING-SET.md §5) are still open, then build the
recorder, on a new branch `seventheenth`.
- **L1 and L2 are closed:** his calls 2026-10-16, p90 by default and `latency.json` in the repo
  (§5). CLAUDE.md still said "L1–L2 open"; corrected.
- **Built:** `src/ipc-timing.ts` (per command the cold and warm round trips, the `ipc:` marks,
  the cover hits and misses, one block to the log every 5 min and on close, `__ipcTiming`),
  `src/ipc-core.ts` and the `ipc-timing` plugin in vite.config.ts, the `coll:render` and
  `mosaic:drawn` marks, release-check 5 on `__ipcTiming`, and `scripts/latency-profile.mjs`
  (`npm run latency:profile`, step 2's script; the first `latency.json` waits for his use).
- **Found at the first run:** Tauri's `__TAURI_INTERNALS__.invoke` is read-only; the design's
  wrap threw and stopped the dev page from booting. The recorder moved to the import (§7).
- **The check:** `docs/ops/checks/ipc-timing.mjs`, 18 checks, all ok (§6). A release build has
  none of it; a `VITE_PERF=1` build has it.
- **Left:** he uses the dev app for a day or more; then the profile, then step 3 (the replay).

## 2026-10-17 (evening) — album notes: probed, M1 his, built, desk test passed

**His asks:** leave the vinyl fix to its session; tackle album notes; M1 = A ("a bold name or a
name in curly quotes that folds to a song of this album is a mention"), the §7 draft stands,
build it.
- **The probes (features/album-notes.md §5.1, 4 calls):** 100 random library albums: 27 % have
  notes, 46 % of the albums of 4 songs or more, no single or short EP; 3 track-by-track. Only
  `<i>`, `<b>`, `<br />`; paragraphs end at `<br />\n` as often as at a blank line; in running
  text a song's name sits in curly quotes, not in bold (so M1). The `mx` storefront has its own
  Spanish note. A connection timeout to Apple at about 16:03 (the network blip again; one retry
  worked).
- **Built:** `notes.rs` (the command, the month cache, the no-call seeds from the album read and
  the hop), `album-notes.ts`, the pure parse with 8 tests, the box's About and its press,
  `openNotes` (Max, Midi, Mini), mentions, the song page's Apple steps, card memory, the
  tokens, the ledgers. The doc moved from `ideas/` to `features/` (`docs-move.mjs`).
- **The desk test:** `ops/checks/album-notes.json`, 10 shots, all pass on the second run; three
  faults fixed after the first (a comma broke off a mention, the scrollbar mid-card, the Midi
  note opened scrolled). One shot plays *Hurt*; the dev app was paused after.
- **What Claude decided inside his choices:** album-notes.md §8.2 (six points); his call: they stand. Committed.

## 2026-10-17 (late afternoon) — the song box's edge run passed; the runner's invoke fixed

**His asks:** run the song box's edge cases (LISTENERS.md §8.11); why was the record "still"
when it spins; does the heaviness sampler capture settings?
- **The edge run:** all 20 shots pass on his dev app (§8.11 › *The run*). On the way: the
  runner's `invoke` rules never worked on the dev app (Tauri's `invoke` is read-only; now done
  over the IPC requests, SHOTS.md §5i); song A moved to Kill Bill (Bohemian Rhapsody is not in
  the library); every shot starts with a reload; Midi shots aim at the right slot. Two app
  faults fixed: one Esc closed the Compass and the presentation view (`present.ts`), and a
  long tag ran out of the box (styles.css, an ellipsis chip). Not committed. song-box.json
  (§8.10) was not run again: it needs the Search card in slot d.
- **"vinyl=still":** the sampler's first line read `vinyl=still` from the live app's `/health`
  while `pressVinyl` is Spin and the record spins. The value is wrong, cause not found: no rule
  holds the key, and no change came today. `publishAppearance` does not run on a record row's
  change (a known gap). A separate session is proposed to find it. Until then the sampler's
  vinyl column is not to be trusted.
- **The sampler's context** is what `/health` gives: skin, theme, surface, playing, airplay,
  sound, vinyl, tray. No other setting (not the spin speed, the Max layout, the motion rows).

## 2026-10-17 (late afternoon) — the stale record on `/health`

**The ask (a session started from another):** live 0.29.0 (launched 14:42) answered
`"vinyl":"still"` on `/health` while `deetsmusic settings get pressVinyl` said `spin`. Find where
"still" comes from and fix the cause. Not committed.
- **The port is right.** 47825 is the live app (PID 2652, `current\DeetsMusic.exe`); the dev app
  started at 15:24 holds 47826. The CLI's read at 15:31:12 is in the live log. So one process
  gave both answers.
- **The cause:** `publishAppearance()` (np-bus.ts) ran at launch, on a look change and on a surface
  change, never on a record-row change. The hub kept the value from launch.
- **The record WAS Still at launch, and since 02:30 last night.** The CPU hunt's agent calls
  set Record player to Still (#9, 51-byte body = `set pressVinyl still`) and Animate backgrounds
  to Off (#13, 55 bytes). None set either one back: #10 and #14–16 are 35- and 41-byte `get`s.
  The live app's localStorage log (`EBWebView\Default\Local Storage\leveldb\000068.log`) holds the
  settings blob as it was rewritten: spin → still → backgrounds off → (three other writes) →
  spin. That last write came from no agent call, so it was a hand change (a Settings row change
  logs nothing). Both launches (02:40 and 14:42) published the store's value, and `/health`
  said still at 15:08, so the store said Still at 14:42. The hand change to Spin came between
  14:42 and the first CLI read at 15:22.
- **So the WORKLOG *CPU hunt* line "after the settings were changed and put back, 33–40 %" was
  measured with the record Still and Animate backgrounds Off.** Nothing was put back.
  **Animate backgrounds is still Off on live** (`settings get backgroundMotion` = off at 15:31).
  It is his setting, so this session left it alone.
- **The samples it touches** (`scripts/heaviness-samples.log` in the main checkout, all
  `installed`): 15:08 (37.6 %, renderer 17.5 %) and 15:18 (11.4 %) say `vinyl=still`, and the
  CPU fits a still record (last night: Still and playing 36 %). **15:29 (94 %, renderer 55.6 %)
  says `vinyl=still` but fits a spinning record: mislabeled.** Every later live sample says
  `still` until the live app restarts on a build with this fix (or his look or surface changes).
  The `dev` rows are right.
- **The fix:** np-bus.ts publishes on every `pressVinyl` change, in a microtask, so it reads
  `data-press-vinyl` after skin-settings.ts has written it, whichever listener runs first. The
  bridge.rs comment named the old values ("plate"); now it names spin | still | off. No unit
  test: the rule is a listener's wiring, not a pure rule.
- **Checked on the second dev app** (port 47827, this worktree): launch spin/spin; set still →
  `/health` still; spin → spin; off → off; spin → spin. Set still, stop the exe, relaunch:
  `/health` still, store still; set spin → `/health` spin (the live case). `npm run check`: tsc
  ok, 311 tests pass. docs:check fails 8 links to `../DeetsSolutions` and `../DeetsOTD`; they
  do not resolve from this nested worktree. Cargo did not run after that, and the Rust change
  is a comment only.
- **Desk test (his, after a build with this fix):** 1. Launch, Press skin. `curl
  http://127.0.0.1:<port>/health` shows the `vinyl` value of Settings › Skin settings › Record
  player. 2. Change the row to Still, Off, then Spin by hand. After each change, `/health` shows
  the new value at once. 3. Ask an agent to set Still and then Spin; `/health` follows.
  4. Quit on Still, launch: `/health` shows still; change to Spin: it shows spin.
- **The sampler stopped** (his ask, PID 47916, started 15:08). His question: does it help find
  the CAUSE of the growth? Only partly: it names the process that grows, not what grows in the
  page, because the installed app has no CDP port.
- **The page sample, designed and built (his calls):** a dev tool behind `TELEMETRY`, not in a
  release; the ring and `/health` both; one sample per song start; live timers named by the
  source line that made them. DEBUGGING.md § The page sample (the design, the as-built record,
  the desk test). New files: `src/page-sample.ts`, `src/page-counts.ts`, `src/source-map-lite.ts`
  (+ its test), `docs/ops/checks/page-sample.mjs`. Changed: main.ts, stats.ts, the six listener
  sets' modules (one `watchSet` line each), bridge.rs and lib.rs, vite.config.ts (hidden maps for
  `VITE_PERF` only), release-check 5, web/handlers.ts, heaviness-sample.ps1.
- **Decided inside his calls (for him to see):** the timer lines are the top 3 per kind; the
  six listener sets named above; a sample still running skips the next ask; the window writes the
  ring line (not Rust, as the design said); `page-counts.ts` ships in a release (names and
  counts, read by nothing there); the sampler's CDP line is now `dev1-page`, and `target-second\`
  counts as `dev`; `x3`, not `×3` (PowerShell 5.1 garbled the sign).
- **Checked:** 14 checks pass on the second dev app (`--built`); a real song start wrote
  `why: "song"`; a plain `vite build` carries no map and no sample. Not committed.

## 2026-10-17 (afternoon) — a slow start on live; the sampler started; HANDOFF pruned for 0.29.0

**His asks:** live took a while to load; is the sync hurting playback? Did the app know about
the outage, and would the speed panel have caught it? How far back do the live logs go, and how
often have plays hung? Write both designs down; start the heaviness sampler; prune HANDOFF.
- **The slow start (live 0.29.0, launched 14:42:39):** a Library Play click at +6.6 s hung; he
  pressed Play again at +23.8 s; the queue top-up to `api.music.apple.com` failed at +29.9 s;
  sound at +40.4 s. In the same second as the top-up failure, Rust's update check failed with
  `No such host is known` and Last.fm's now-playing send failed. So the PC's name lookups were
  out for about 30 s. **Not the sync:** the full sync (Apple +4 against 5 found) ran 14:42:42 to
  14:43:44 with no error and no 429. The blank covers in his screenshot are most likely the same
  outage (not probed). The `gpu: … kind 4` warning at launch is old and harmless (the renderer
  is on the Radeon, not WARP).
- **The app did not know.** The hung play raised no error, so `apple-health.ts` never checked;
  the top-up failure is only a `console.warn`; `navigator.onLine` stayed true; Rust's Apple
  calls did not fail. The speed panel as designed (ideas/speedtest.md §2.1) would not have caught
  it either. Both fixes are one HANDOFF item, his to design later.
- **Log reach:** two files of 512 KB, so about 3 days (2026-10-14 20:39 on). `play_events` goes
  back further but has no click time. In those 3 days: 24 play clicks, 22 started in 0.5–2.9 s,
  one gap of 210 s on 2026-10-14 is a hole in the flushed ring (the songs then played), and
  today's is the only hang. Also seen: 2 `player:deadNext` (healed), one 8 s AirPlay stall, one
  8 s stall in a song.
- **The heaviness sampler** started at 15:08 in a Terminal tab (`-Loop 600`). The planned
  morning run did not happen; the samples log had stopped on 2026-09-27.
- **HANDOFF pruned:** live is 0.29.0; the items that shipped in 0.28.0 and 0.29.0 went out
  (the `twenty-eighth` branch, Velopack, the updates button, Filter's release, the icon's
  release); the card reveal is committed (`2d3b600`).

## 2026-10-17 — CPU hunt on live: the record's spin, a paused floor that grows

**His asks:** read the live app's resource use; hunt for CPU savings (the live app and a second
dev app, not the first dev app: another session held it); write down a morning heaviness run
and a prompt for it; can the spin cap match the monitor's rate?
- **Live, 0.29.0, 7.8 h up** (Press, Moonlight, Max, 1 card, playing, Spin): private working
  set 308 MB (renderer 181, GPU 60, CDM 33). Good. CPU 66–80 % of one core (renderer 43–52, GPU
  20–26). Paused: 25 (renderer 22, GPU 3). Record Still and playing: 36.
- **After the settings were changed and put back, his settings read only 33–40** (GPU 5). The
  record may not have started again after Still → Spin. That is not checked: the live app
  closed for a restart that was blocked (a WMI launch with a CDP port).
- **Second dev app** (`dev:app -- --second --built`, Press, Max, 1 card, 1100 × 950): Apple
  refuses its license (`MEDIA_LICENSE`), so it cannot play. A paused page is 98 % idle on the
  main thread. 40 skips paused: no growth (1 animation, 1,058 nodes, heap 14 → 15 MB). So the
  live paused floor comes from something that grows while music PLAYS.
- **The spin, by hand on its disc** (the keyframes of vinyl.ts): linear 31–44 % of one core ·
  steps at 120 fps 21 · 60 fps 15 · 30 fps 13 · still 0.4. Both monitors are 240 Hz
  (DISPLAY1 1080 × 1920, DISPLAY2 3440 × 1440). Trace, 5 s at 240 Hz: GPU main 464–569 ms, Viz
  327–409, Compositor 319–404. Without the mask, the grooves or the other cards: within 15 % of
  that. At 60 fps: 153 / 170 / 218. **The cost is per frame, not per pixel.**
- **His wish:** a smooth spin at the monitor's rate. The app does that today, and that is the cost.
- **The spin-rate fork (open; he looks in the morning):** 1. a 120 fps cap (about ½ the cost:
  21 % in place of 31–44 %), if he cannot see the difference from the full rate; 2. keep the full
  rate. Dropped: full rate only while the window has focus (his app sits unfocused on the
  portrait monitor, so it would almost always run slow); 60 fps (he likes the smooth spin). A
  cap would be a skin token read by vinyl.ts (a steps() easing on the spin) and would cover the
  tray panel's disc too. Not built.
- **Kept for a rerun** ([the checks archive](ops/checks/README.md), its table): `checks/cpu-split.ps1` (the per-process CPU
  split) and `checks/spin-rate.ps1` (the rates on the second dev app; `-Hold 120`, `-Hold full`
  and `-Hold off` for the eye test).
- **Left as is at the end:** the live app closed (he starts it); his live settings as before,
  but Settings › Connections › *Agent changes settings* is on **Allow** (his change for this
  hunt). The second dev app runs, set to Press, Moonlight, Max, 1 card, volume 1 %.
- **Prompt 1, the morning heaviness run (his ask):**

  > Run the CPU heaviness check on the live DeetsMusic app (WORKLOG 2026-10-17 *CPU hunt*,
  > HANDOFF › Open now). Leave my settings alone. Do not use the first dev app (another session
  > may hold it). Port 47825 belongs to whichever app started first, so read the `bridge:
  > listening on` line in `%APPDATA%\com.deetsmusic.app\deetsmusic.log` and pass `--port` to
  > the `deetsmusic` CLI (`%LOCALAPPDATA%\DeetsMusic\current\cli\`). 1. Start
  > `scripts/heaviness-sample.ps1 -Loop 600` in the background, and note the start time and the
  > live app's uptime. 2. Every hour, while I listen on my usual settings (Press, Spin, Max),
  > read the log and take a 20 s split with `docs/ops/checks/cpu-split.ps1`, then one more
  > 20 s split paused (`deetsmusic pause`, then `resume`). 3. Report whether the paused
  > renderer floor (0 % on a fresh start, 20–25 % after 7.8 h) and the playing cost rise with
  > uptime and with the number of songs played (`plays` table). Also check that the record
  > still spins after a Still → Spin change (the reading of 2026-10-17 suggests it may not).
  > 4. If the floor rises, read the live diag ring and find what grows (animations, nodes,
  > timers, listeners) without a restart. If you need a CDP port, ask me first: that needs a
  > restart. Then write the result into WORKLOG and HANDOFF › Open now.

- **Prompt 2, the spin-rate eye test (his plan):**

  > Help me pick the Press record's spin rate (WORKLOG 2026-10-17 *CPU hunt*, HANDOFF › Open
  > now). Start the second dev app (`npm run dev:app -- --second --built`) if it is not running,
  > set it to Press with the record showing in Max, and put it on my portrait monitor. Then run
  > `docs/ops/checks/spin-rate.ps1 -Hold full`, then `-Hold 120`, and switch between them when I
  > ask, telling me which one is on only after I guess. When I pick, bring me the build plan
  > for the cap (a skin token, vinyl.ts, the tray disc) as a fork first; do not build before I
  > say go.

## 2026-10-17 — verify while you build: the runner on the dev app, the song box's edges

**His asks:** after the song facts box's desk test, review how complete it was; write down the
method (build, then test it with scripts: edge cases, races); "why use the demo when we can use
the dev app?"; fix up the shots runner and close the test gaps; ask Sonnet agents how a user
might break a feature (his standing permission); make the fixes now, test tomorrow.
- **The review:** DESK-TESTS.md §6.3 (the box was never seen in a picture; one look, one
  surface; no race scripted). The method: §6.1–§6.2 and §6.5; CLAUDE.md › How to verify.
- **The runner** (SHOTS.md §5i): dev shots take `looks`, `size`, `settings` and put them back
  (dev-only `window.__store`, `window.__surface`); `expect` on a probe; `invoke` (delay, fail,
  patch, count a Tauri command); `network`; `reducedMotion`.
- **Two Sonnet agents** gave 39 scenarios; Claude checked them in the code. Seven fixes
  (LISTENERS.md §8.11 F1–F7): a stub wiki, two wasted album calls, a row turned on while a page
  shows (songs, albums, artists), presentation mode with its row off, "1000K", wiki entities and
  "Dr. Dre". Unit tests for the pure parts; three Rust tests for `lastfm.rs`.
- **Not run on the dev app** (his call: tomorrow): the 16 shots of
  `ops/checks/song-box-edges.json`. The reveal session held the dev app meanwhile; each session
  told the other before a src edit.

## 2026-10-17 — a card's first screen, built (UX-COVERUPS.md §7.7 steps 2–7)

**His ask:** build §7.7 steps 2–8 on `shixtheenth`; ask the two open forks first. Then (his
call) in the same checkout and branch as the song facts box session: `main`, not committed.
- **His calls:** S2 **A** (Search's words at once, its covers as one wave per section); the
  ladder **96 · 192 · 480**.
- **Built:** §7.14 is the record: the keyed patch, late covers, all of 7.4, reveal.ts on every
  card in scope, the launch, the `instantCards` setting. Nine decisions inside his calls are
  listed there.
- **Checked:** tsc, `npm test` (307; six new in tests/reveal-wave.test.ts), vite build,
  docs:check. A demo launch shot settled complete with no console error from the change (CPU
  busy: its numbers do not count).
- **Not done:** step 8, the measure on his live dev app (it presses his app: his go). The desk
  test §7.8 (two steps added: Search, the Queue).
- **Noticed, not this change:** the Library's Sort and View pills show only their carets at
  Midi width since the Filter pill joined them (2026-10-16).
- **Later the same sitting:** the step 8 measure on his dev app (§7.13); Claude's desk test of
  the motion, Max with one card, with four fixes (§7.8), his "feels good", passed. His calls: W2
  **B** final (the `deets.dev.instantFade` switch removed); the Cards sub-headings renamed in his
  style, no colons and direct names: *Cover load animations* (his name) and *Cards in the
  picker* (Claude's pick at his ask, for *Enable / Disable these Cards:*).

## 2026-10-17 — the song facts box, scoped

**His ask:** scope the stats panel on a song's credits page. Designed, not built:
features/LISTENERS.md §8.
- **His calls:** the full 2×2 box (Tags, Listening Stats, About, Links); presentation mode for a
  song in Max; the About cell's order is the song first, then the source (Apple's song part,
  Last.fm's song wiki, Apple's album note, Last.fm's album wiki); a Settings row to use one
  source or none; the headings *About* and *About the album*.
- **Changed:** ideas/album-notes.md §3 N1 ("Apple's notes only", 2026-10-15) is now Apple first,
  Last.fm as the fallback. The change is dated in that doc.
- **Probed:** six songs on `track.getInfo`. Large songs have tags and a wiki; small ones often
  have neither; tags are noisy (a radio station's name in the top five).
- **Next:** the build, before album notes (§8.3).
- **Built the same sitting** (his "doc and start build"): §8.7 is the as-built record, §8.8 what
  Claude decided, §8.9 the desk test. The reveal build session shared the checkout and the
  three settings files; each session committed only its own hunks.
- **Desk test passed (his ask: "desk test it yourself with the new shots tooling"):** the
  runner's dev source on his dev app, Max; LISTENERS.md §8.10, the list kept as
  ops/checks/song-box.json. It found one bug: Esc in presentation mode also went Back
  (list-keys.ts, fixed). Mishaps: a `click` on the Library's search field landed on a pinned
  tile and played it (Come Back to Me, Jungle, in place of what was on); the lists now set the
  field by script. A reload from the other session's edits moved slot d to Search mid-run.

## 2026-10-17 — the Filter desk test passed; read the record before you call a test open

**His asks:** mark the Filter rules desk test passed; check the logs before calling a desk test
incomplete, because he does not want to be slowed down by tests he finished but forgot to mark.
- **Filter rules** (features/filter-rules.md §14.4): desk test passed (his call). The dev and
  installed logs had rotated: no `rulezPlaylist pass` line was left to read. HANDOFF and
  CLAUDE.md corrected. The doc also said "not committed": it is 3a9d3bf, on `main`.
- **The rule:** CLAUDE.md › How to verify and DESK-TESTS.md §2 rule 7. Read the log, the `diag`
  ring, the `plays` table and WORKLOG.md before you report a test as open. If they show a clean
  run, mark it passed and cite them.

## 2026-10-16 (shixtheenth) — package identity and the city icon, built (uncommitted)

**His asks:** why the live taskbar icon is smaller than dev's; "no way to make it crisp like
other apps do? … more research"; the city from his Discord icon instead of a new drawing; the
spike, the design, the probes, then "start the build on the shixtheenth branch itself"; no
old-pin notice ("im the only user for now"); the tray stays the head.
- **Cause** (whitelabel.md §10.6): the live window shares Velopack's app ID with its Start
  shortcut, so the taskbar shows the shortcut's icon, and the shell always shrinks the exe's 32
  frame to 24 (a solid-color probe `.ico`). No `.ico` change can fix it.
- **Spike** (worktree `../DeetsMusic-identity`, branch `identity-spike`): a sparse identity
  package draws the exact logo: 100 % and 150 % pixel for pixel, 125 % the right logo at a
  fractional x. **Probes** (IDENTITY.md §8.1): any `.lnk` with the package's app ID makes the
  button soft again, so his F1 A and F3 A were re-opened; the package's own Start entry and a
  packaged pin work (his pin, his look at Installed apps); the unpin call works (P5′).
- **Built** (IDENTITY.md §9): `identity.rs`, `identity-pack.mjs`, `identity.json` + the manifest
  template, `build.rs`'s `<msix>` element, `release.mjs` (`--shortcuts None`), release-check 12,
  `icons.py` (the city frames from `deets-city-600.png`, `tray.ico`, the logos), `app_icon.rs`
  (the tray and the small icon from `tray.ico`). Docs: IDENTITY.md, RELEASE.md, VELOPACK.md,
  CLAUDE.md, HANDOFF. The tray finding came from the "Tray icon size discrepancy" session.
- **Checked:** `identity-pack.mjs` alone (a valid signed package); cargo check; npm run check.
  **Not run:** a release build, an install, the desk test (§9.2).

## 2026-10-16 (shixtheenth) — rooms: a long queue and stations, built

**His go:** "lets start the build (feel free to deploy, commit and push the worker repo as
necessary)", and the toast words recommended in §21.6 ("That works").
- **Worker** (`../DeetsMusicRooms`): the keeper, the window of 100, the relays (list packets,
  tail edits, Add to Queue at the end), the takeover, stations and live broadcasts.
  `src/list.js` new. 46 checks pass locally and against the live host. **Deployed** (version
  `bd520705`, with the never-deployed `a6e449e` riding along) **and pushed** (`4f61445`).
  `src/sanitize.js` (already live since 2026-09-29) is left uncommitted for its owner.
- **App** (committed; he tests it once it is live): `room-list.ts` + 10 tests, `room.ts` (the list copy, packets, top-up,
  tail edits, the feeder, live), `player.ts` (the station helpers, the Queue card's station row),
  `room-panel.ts` (the feeder line), TOASTS.md rows. tsc, the 297 tests, vite build and
  docs:check pass.
- **Desk run** (Claude, two hidden dev apps, no sound): 11 rows pass (ROOMS.md §21.10). It found
  and fixed: a jump past the 20th song tripping the rate limit; the feeder's restart racing the
  follower; a one-song room queue read as a station's; MusicKit's AbortError on pause.
- **Left:** his desk test with sound; the host's own drop-and-return; the list of Claude's
  decisions in §21.10.

## 2026-10-16 (shixtheenth) — rooms: a long queue and stations, designed

**His report:** in a room, a click on a Library song gave a toast that 1 song was only in his
library, though every library song comes from Apple.
- **Read on live:** each click sent about 4,035 songs in one `add`; the rooms worker refused it
  (`room:error too-large`, over 256 KB) and the app only logged it, so the click did nothing. The
  room's seed failed the same way. The toast was a side issue: 11 library songs come from Apple
  with no catalog ID (no ISRC), and the words "only in your library" are wrong for them.
- **Designed, every fork his** (ROOMS.md §21): the host holds the full list; the worker a window of
  100 (1A); guests get the full list in relayed packets; a guest's Add to Queue goes to the end of
  the full list (2A); a guest takes over the top-ups when the host drops (4A); a station in a room
  through a feeder, the host keeping the host role.
- **Stations, terms and probes:** Apple's station next-songs call (`/v1/me/stations/next-tracks`)
  works (10 songs a call, cap 10) but is undocumented, so it is out (his call). MusicKit's documented
  `queue.items` holds the next station song (2 on load; MusicKit refills one ahead on each position
  change, read from its code). Not seen in playback: the dev app could not stream while the live
  app played. §21.7, with the DPLA clauses quoted.
- **Left:** the toast words (§21.6); the build (§21.9) after the checkout is clean. Nothing built,
  nothing committed.

**His ask:** a rule over the whole library: custom filters, and playlists made from a rule and
sources that refresh at an interval. Documented as an idea, then every fork his the same sitting
(features/filter-rules.md §13): the name *Rulez Playlist*, `evalCond` in the page, Live ·
Daily · Weekly · Off with Live by default behind a measured gate, Keep and Never, the "has a
value" rule and the accent toggle, a *Filter* pill on the Library (a quick filter by any fact
too), the editor in a panel on every surface, Rulez Playlists built but not the playlist page.
- **Built:** §14.1. `filter-eval.ts` (+ 17 tests), `filters.ts`, `filter-panel.ts`,
  `cond-editor.ts` (the Rulez card's condition menus moved here, one copy), `filter.rs`
  (schema v21, + 3 tests), the Keep / Never hooks in `playlists.rs`, the `rulePop` on the
  collection engine, the Rulez card's Filters section, the Compass rows.
- **Measured:** the Rust read 170 → 66 ms for 20,000 songs (sparse columns); the page part
  17–28 ms as one task, so it is sliced (§14.2).
- **Coordinated** with the updates-button and speed-test sessions in this checkout: each
  shared-file edit was announced first; nothing committed.
- **Checks:** tsc, vite build, `npm run check` (287 + 88 Rust tests), docs:check clean. A smoke run in the dev app through the modules (§14.4): a filter, a read, a Rulez Playlist made, edited by hand and deleted. The panel itself is not run.
- **Desk test:** §14.4, open.
- **Found in his desk test, fixed:** a "loved" filter showed 16 songs. The filter was right; the
  ♥ mirror was short. Apple now gives Favorite Songs a `pl.u-…` globalId, and the seed's test
  wanted none, so the seed had stopped (FAVORITES.md, the last section). Fixed in
  `favorites.rs` with a test; the dev app re-read it: 405 seeded, 381 loved in the library.

## 2026-10-16 (shixtheenth) — the updates button

**His ask:** a Max title bar button right of the Compass with his two-arrow glyph, and a panel
for updates, what's new and bug reports. Designed and built in one sitting; every fork his
(UpdatesButton.md §2, §6): toasts stay (F2), the whole Bugs form (F3), the New dot after an
install (F4), a thin bar that slides in and out (F5), the bold leads with a lead rule in his
changelog style (F1, §6.3), no count limit, the latest version only.
- **Built:** UpdatesButton.md §7 (the as-built record and what was decided inside his calls).
  `src/updates-btn.ts`, `src/styles/updates.css`, `src/release-leads.ts` (+ its tests),
  `virtual:release-notes` in vite.config.ts, docs:check 31.
- **Coordinated** with four sessions in the same checkout to stay on `shixtheenth`: each commits
  only its own lines through a temporary index.
- **Checks:** tsc, vite build, `npm test`, docs:check clean.
- **Desk test:** UpdatesButton.md §8, all 11 steps PASSED on `dev:app` (run by Claude, §8.1).
  Found and fixed in the run: the dev server could not load `virtual:release-notes` (a
  relative `addWatchFile` path). Found, older: a click on a Compass row that opens a title bar
  panel closes it again at once (Enter works); fixed next, in its own commit.
- **Round 2 (his look):** the version row in layout A with new status words (UpdatesButton.md
  §9: "Skipped 0.29.0", the next check's time before the first check), the arrows roll on a
  press, and the split pills' line between halves shows app-wide. That line had never drawn:
  `.set__half`'s `border: none` came later with the same weight. The Compass click fix is in
  `src/dropdown.ts` (§9.4). The close plays the roll backwards (§9.5). All tested on dev:app
  by Claude.

## 2026-10-16 (shixtheenth) — the quick column in right-click menus

**His ask:** the Sort pop's column of glyphs for the right-click menus, "icons first", dividers
later. His calls: only the rows that already have a glyph (Play, Add to Queue, Add to Library,
♥, Pin), a column on the right as in the Sort pop (1A), the rows stay in the list too (2B), Add
to Queue = the "Show queue" glyph with the triangle on the left; the Compass's own Up Next glyph
stays as it is.
- **Built:** CONTEXT-MENUS.md §2a. `ActionItem.quick` / `.on`, the column in context-menu.ts,
  the rows marked where they are made, two skin tokens, the hint line in ONBOARDING.md §1.
- **Changed at the build (his review):** no ✓ for Add to Library (the row leaves itself out
  when held); no arrow keys (menus have none yet). Both are written in §2a.
- **His review, the same sitting:** the ✓ back (a `listless` item: the glyph without the row),
  and the column's line to the bottom of the menu. The tray panel's song menu joined.
- **Shared tree:** the Suggest Less work of this branch was uncommitted in media-menu.ts,
  favorites.ts, qcard.ts and skin.css; this change adds a word to a row there, nothing more.
- **Desk test:** §2a, open.

## 2026-10-16 (shixtheenth) — Suggest Less, built

**His ask:** "scope out and build out suggest less". Every fork was closed on 2026-10-12, so this
was the build: all three parts of SUGGEST-LESS.md §10 as one change (his rule since 2026-10-13).
- **Built:** the marks (schema v20, `suggest.rs`, `suggest.ts`), Apple's −1 read with the ♥ read,
  R1 after Home's recent-plays read, the web check and **Leave out of webs**, the menu rows, the
  Settings group with Clear, the Compass `suggest less` command (`dislike` moved to it), the
  `suggestLess` rule action; **Skip in queues** (`feedId` in player.ts, the greyed Queue row, the
  toast with Undo); **Skip on stations** (the hush with two reasons, the skip, the telemetry).
  The as-built record and every difference from the design: SUGGEST-LESS.md §12.
- **Decided inside his choices (listed for him):** the match lives in the front-end; Clear leaves
  Apple's −1s on Apple; Undo of an Apple-read mark with the consent off removes it here only; the
  Pinned shelves lose the rows with Home (they share `tileMenu`); the three keys joined the usage
  allow-list (the DeetsSupport copy is changed, not deployed).
- **Not built:** the greyed trail row for a skipped station song (§12, why).
- **Checks:** `npx tsc --noEmit`, `npm test` (new: suggest-match, nextFed, the menu rows),
  `cargo test suggest`, `npm run docs:check`.
- **Defaults changed (his call, after the build):** all three rows on.
- **His desk test (passed):** a station started from the marked "Kill Bill" played it: the
  station's first song is followed by `playStation` itself, not the song-change path, so it
  never met the check. Fixed: `playStation` asks `stationSuggestSkip` first. The Snooze run
  (log): the cover showed Snooze ~0.5 s before the hush, so a hush before `play()` was added when
  the station is a marked song's own (`ra.<id>`). Skip cost: ~0.2 s on a 1.2–1.8 s station start.

## 2026-10-15 (twenty-eighth) — the Library ⟳ spins for the whole sync

**His report:** mid-sync the ⟳ stood still, and his clicks did nothing. **His ask:** the ⟳ spins
while a sync runs, so the user knows it is working.
- **Why it stood still (the log, 11:12:47):** the ⟳ spun only on a `start` event the Library card
  heard. The launch sync often starts before the card mounts, and a card swapped in mid-sync
  missed it too. A second gap: after an incremental pass says `done`, the artist pass and the heal
  still hold the lock, so the ⟳ stopped while clicks were still refused.
- **Built:** the lock's release says `{phase:"idle"}` (`SyncFlagGuard`, library.rs); a new
  `library_sync_busy` command answers a card that mounts mid-sync; `onSyncBusy` / `syncBusy` in
  library.ts. The ⟳ spins from the lock to its release. A click while it spins does not call
  `library_sync` (no console error) and logs `library:refreshBusy` with the progress.
  ideas/apple-calls.md §4.
- **Not built:** the hint words and the nudge on a refused click (the §4 draft, his to edit).
- **Desk test (owner):** launch with the Library card off screen, swap it in during the launch
  sync: the ⟳ spins at once and stops when the sync's last log line (`catalog heal`) is written.
  Click it while it spins: nothing starts, `diag` shows `library:refreshBusy`. Click it after: a
  full sync runs. Needs a dev-runner restart (Rust changed).

**The Press record without its sheen (VINYL.md §11, the same sitting).** His picture: a dark
diagonal band across a light cover; that was the sheen's two lobes in the dark `--surface`. Removed:
the `.vinyl__sheen` layer (vinyl.ts), its CSS, the four `--vinyl-sheen-*` tokens; `npm run tokens`.
The grooves and the label ring stay. The motion set's Press `next-song` shot after the change:
`shots/motion/0.28.0-beta.6-sheen-off/`. Desk test: VINYL.md §11 › As built.

**Step 2: a song's primary artist, an album's real artist, the guests (the same sitting, his
go).** His calls before the build: he runs the backfill himself with the ⟳ (no forced full
pass); P2 built with this step. Built per apple-calls.md §5 and album-notes.md §6.2; schema v19.
Probed live first (3 calls): the new sync page is 107 KB and names 100 of 100 library artists
and album artists; the enrichment read lists Girl Ultra, Buscabulla, Chromeo with ids. Two
things found in the build: the artist pass would never fill `catalog_name` on a ⟳ (it is
incremental by count), so a one-time `meta` flag re-pages it once; and the enrichment read runs
far less often than P2 assumed, so few songs get their guests (fork G1, his). The as-built
record and the desk test: apple-calls.md §5.5. **G1 = A (his call):** a guests pass after each
sync reads every library song's catalog artists once (about 14 calls the first time), then only
new songs; the same read caches the whole library's palettes and writer credits. §5.6.

**Desk tests passed (his, 2026-10-15):** step 1 (the ⟳ spin, the record without its sheen) and
step 2 (the primary artist, the album artist, the guests). Then, his call: steps 3 and 4 in one
go; Hop in skipped for now; the tray hover text after.

**Steps 3 and 4 built (the same sitting).**
- **S1 + S3** (apple-calls.md §3 › *S1 and S3 as built*): a rise in Apple's song count runs the
  incremental pass first; exactly N new songs for +N stores the count and skips the full pass.
  A moved artist count after an incremental pass fills the new artists from their songs (1 song
  read + 1 photo read) instead of re-paging about 15 calls; anything not found re-pages. Decided
  inside his call: the photo read (the doc's S3 had none, and Home's artist tiles use the photos).
  A launch after a few new songs: 3 to 5 calls, against about 57.
- **Max for a new install** (FUTURE-SETTINGS.md §8b › As built): Max when the screen holds it,
  else Midi. The size was already fitted to the screen (§8a's `openSize`); what was missing was the
  position, so every open now moves the window back inside the monitor's work area
  (`keepOnScreen`, a new `core:window:allow-set-position` permission). Found: the web demo shares
  surface.ts, so its first visit also starts in Max on a large screen.
- Found while building the tray text: tray.rs `fit_on_monitor` allows Windows 11's invisible
  ~8 px border; `keepOnScreen` now does too, or a window snapped to an edge moved 8 px per open.
- No Apple probe was run for these: S1 uses the calls the sync already makes; S3's song read is the
  enrichment read probed in step 2, and `artists?ids=` is the shape Home's New shelf uses.

**The tray hover text (step 6; Hop in skipped, his call).** The probe: a throwaway PowerShell tray
icon (the same NIM_MODIFY + NIF_TIP path as the tray-icon crate). The automatic run could not
open a tooltip (Windows put the icon in the hidden icons; a program-moved pointer opens none), so
he ran it by hand: **the open tooltip updates live and shows three lines.** So the time left is
in. Built per TRAY.md §7 (§7 › As built): np-bus publishes the next song and republishes on a
queue change; Rust builds the text and sets it only when it changes; the cut keeps 127 units.
Nothing open was left to bring him.
- **His first desk test: two lines, the album cut after "(feat."** — exactly 64 units. Probe 2
  (a 107-unit text, two modes) showed all three lines in both, so Windows was not the limit.
  The cause: tray-icon 0.24.1 leaves `cbSize` at 0 in `set_tooltip`, and Windows then takes the
  oldest struct, with a 64-unit tooltip. tray-icon 0.24.2 sets it; Cargo.lock bumped by hand to
  0.24.2 (a `cargo update` also moved `windows-sys` for six unrelated packages). TRAY.md §7.
- **His second look: three lines, the time counting down.** His call: when the text is too
  long, the three lines share the room evenly, so the time, part of the song and part of the
  next song always show (`even_shares`, tray.rs). It replaced the album-first cut.
- **Desk tests passed (his, 2026-10-15):** steps 3 (S1 + S3), 4 (Max for a new install) and 6
  (the tray hover text). Step 5, Hop in, stays skipped for now.

## 2026-10-15 — two ideas: the record's sheen, a tray hover card

A talk and docs only; no code (another build was in progress).
- **The Press record's shading.** His ask: remove it; it looks wrong on many covers and shows no
  true depth. The shading is the fixed two-lobe sheen. It goes (his words). Open: keep the grooves
  and the label ring or not. VINYL.md §11.
- **A hover card on the tray icon.** His ask: hold the pointer on the icon to see what plays, its
  facts, and up next. Checked: Tauri 2.11 has tray `Enter` / `Leave` with the icon's rect; the hub
  carries no up next yet. Forks T1 (card / tooltip text / both) and T2 (a look only / clickable)
  open, with a draft of the card. TRAY.md §7.
- **His calls, the same sitting.** V1 A: keep the grooves and the label ring. A new idea: a static
  round picture over the spindle hole, the DeetsMusic icon first, swappable (VINYL.md §11.1; the
  hole is 6–20 px, so its size is fork C1). T1 B: tooltip text only, like Steam's download
  percentage at a glance; T2 A. The tooltip text is a draft (TRAY.md §7).
- **Then:** the cap is parked (he runs full screen, so the hole looks larger to him than at a usual
  size). The tooltip loses the play / pause mark; the time left stays only if an open tooltip
  updates live (the probe decides). Both ideas are decided, not built.
- **A new user starts in Max** (his ask). Checked: `DEFAULT_SURFACE` and `fullSurface()` give
  Midi; `applySize()` does not fit the 1100 × 950 Max size to the screen. New installs only (his
  word "default"); the fit to the work area is the root fix; Midi when Max's floor cannot fit.
  FUTURE-SETTINGS.md §8b.
- **Album notes** (his question: does Apple give album info or artist's notes?). Probed live,
  about 12 read-only calls: Rrromeo carries `editorialNotes` (tagline, short, and a ~900-word
  standard with a track-by-track interview in `<b>` / `<i>`); Girl Ultra's artist record has no
  notes, and the bio fields came back empty. His sketch: the short note in the About cell, the
  full note on a click, song names as mentions. New doc ideas/album-notes.md.
- **The album artist line** (his question, same screenshot): `groupAlbums()` takes the most
  common song artist; his 2 Rrromeo songs tie, so one song's credit names the album (two
  `album_info` rows prove it flips). The zero-call fix is the shared lead credit
  (album-notes.md §6).
- **His calls on album notes:** N1 Apple's notes only (Last.fm's wiki leaves the About cell);
  N2 every surface; N3 A (a mention plays the song in the album). On the artist he set the rule
  aside (names with commas, `&`, duos) and asked for Apple's own album artist, cached. Probed:
  `me/library/songs…&include=albums` returns each song's library album with `artistName` (100 of
  100; Rrromeo → *Girl Ultra*), same calls, 63 → 121 KB a page. It rides the sync into the track
  JSON; the backfill rides the next full pass (album-notes.md §6.1–§6.2).
- **Apple calls and the primary artist** (his questions). His log: 96 library calls in the
  launch hour (count 1, full sync 41, artist pass ~15, re-reads ~40); 4 of the last 5 launches ran
  a full sync because he adds songs daily. Probed: one `catalog/playlists?ids=` call gives
  `lastModifiedDate` for 44 of 48 mirrors, Apple's mixes included; the sync page with
  `include=albums,artists` and `fields[…]` is 106 KB and names each song's library artist, whose
  catalog twin is the primary artist (Girl Ultra; nested catalog = 2.3 MB, rejected). The ⟳'s
  clicks were refused by `SYNC_IN_FLIGHT` during the launch's full sync, a console error only.
  Go to Artist used the unsplit credit (no solo Girl Ultra song, so no vocabulary); Rewind groups
  by the raw credit. New doc ideas/apple-calls.md.
- **His calls on the primary artist:** P1 A (Rewind counts a collaboration for the primary
  artist only) and P2 A (guests' names from the enrichment call, 0 extra calls).
  apple-calls.md §5.4.
- **The ⟳ (his call):** make the silent refusal visible; do not queue a refresh
  (apple-calls.md §4). **The build order** for his next sessions is in HANDOFF › Open now ›
  *Build order*: the sheen and the ⟳; the primary and album artist; S1 + S3; Max default; Hop in;
  the tray text; album notes. Written on `main` (Velopack's desk test has passed).

## 2026-10-15 (velopack-spike) — Velopack: the scope, the spike, the build

Branch `velopack-spike`, cut from `icons-fifteen`. His ask: an update like Discord's (press, the
app is back in seconds, no installer seen). Today: the in-app route already ran NSIS passive,
8–11 s press → new app (0.26.0, 0.26.1 in the log); the wizard he saw was the site installer
(0.27.0 had no in-app install line).
His calls: Velopack over a faster NSIS; no migration (he is the only live user); F1 A (a
downloaded update applies at the next start); F2 C (no extension question, the extension
experimental and Settings only); the beta is the test ground; Hop in comes after Velopack
passes.
- **Scope:** VELOPACK.md (§0–§11).
- **Spike** (§8a, run by Claude): 8 of 8 passed. Update 2.44 s; delta 36 KB of 15.6 MB; the
  signed feed refused a changed feed and changed packages; only our CLIs stopped; everything
  signed; uninstall 1.3 s and clean. Found: Velopack writes `velopack.<id>` as the shortcut's
  AUMID (the app must not override it); Update.exe stops processes in the install root by path
  itself; an install from Claude's shell lands in the MSIX container (use WMI).
- **Build** (§12): `velo.rs` (startup + hooks, `SignedSource`, check / download / install /
  discard), `update.rs` on it, `tauri-plugin-updater` and the NSIS config gone, `release.mjs`
  (`--no-bundle` → stage → `vpk pack` → sign the feed), `release-check` checks 3 / 4 / 11,
  `publish-update.mjs` (packages → Setup → rollback feed → feed, all signed), the DeetsSupport
  `vp/` route (branch `velopack`), the updater toasts, the Experimental label.
- **Beta desk test** (§12.4; his go, his deploy permission; Claude ran it, he pressed three
  toasts): the NSIS beta uninstalled; betas 0.28.0-beta.1 to .6 built and published on
  `deetsmusic-test`; DeetsSupport deployed. Restart now 1.9 s; Later applied at the next start
  (+0.7 s); Skip; rollback; uninstall. Found and fixed: `release-check` read the stage (vpk signs
  copies; it reads the package now); the agent's skip set only the setting; a rollback lost a
  newer skip (`rollbackSkip`, `src/update-rules.ts`, re-tested live on beta.5 / .6 with the
  toasts clicked over CDP). Open: his looks (Setup.exe, uninstall, the media flyout), the wait
  from a Start Menu start, the full app's move.

## 2026-10-15 (icons-fifteen) — the Deets head icon, everywhere it can go before a release

Branch `icons-fifteen`. His drawings: `icon-template/deets-head-32.png` and `deets-head-16.png`.
His calls: keep his canvas for 32 and up; 16 B (his 16) and 24 B (the head 1:1); 36 B (the head
×2, edge to edge, for the 150 % taskbar); the link-preview card recomposed; the site icons crisp.
Built (whitelabel.md §10.6 has the detail):
- `npm run icons` (`scripts/icons.py`) makes the `.ico` (9 frames), the PNG set, `app-icon.png`,
  the extension and the MCP bundle icons, nearest-neighbor only; `--site` the site's icons.
- `src-tauri/src/app_icon.rs`: each window loads the exe's icon at its exact small and big size,
  the tray takes its own frame, and both follow a scale change while open. Found on the way:
  Tauri gives a window only the first `.ico` frame (the taskbar blurred his 16 up to 24), and
  `build.rs` did not rerun on an `.ico` change (the exe kept stale frames).
- DeetsSolutions `38abe54` (not pushed): the icon, the exact-size site icons, the link-preview
  card on a dark tile, the `main.css` version. DeetsSupport: the sign-in icon (not deployed).

Desk test (his, 2026-10-15): the taskbar and tray crisp at 100 %; the tray followed 100 → 150 →
125 → 100 % in the log; at 150 % the head fills the button after the `build.rs` fix.

## 2026-10-14 (readability, part 2) — new text paints, built; the review sheet

His calls: the drafted paints as shown, and Black-Red option A. Built:
- New paints, each role keeping its hue: Lilac `--paint-dusk-plum` / `-violet-ink` /
  `-lavender-ink`; Green `--paint-deep-forest` / `-moss-ink` / `-sage-ink`; Sepia
  `--paint-cocoa-ink` / `-tan-ink`; Moonlight `--paint-moon-bright` / `-mid` / `-dim`. The old
  paints went (`--paint-forest` stays for the rule chip). The same in `extension/styles`.
- Black-Red: `--paint-siren` `#FF2B2B` → `#FF4D45`; its `--picked` is 0.64 × the skin's strength.
- `.lib-shelf__count` at full opacity (at 70 % no subtext can pass).
- `readability-sheet.mjs`, `--tag` on `readability.mjs`, and each reading saves a clean picture.

Run: before (the last commit, in a throwaway worktree) and after, all 30 looks, Glass at its
defaults. Under the bar, before → after: every opaque look of Lilac, Green, Sepia, Moonlight
and Black-Red 53–80 % → 0–1 %; Black-Yellow 0 % both. Still failing: **Ocean** 50 % in the
four light-subtext themes (its card is 80 % see-through by default, the swell shows), and
**Glass** in Moonlight 75 % and Black-Red 57 % (Lilac, Green, Sepia Glass are 1–10 %). Glass
at the slider ends was not run again. Those are the next forks.

Lesson: two shots runs at once on one `node_modules` share Vite's dep cache; both demos served
"Outdated Optimize Dep" and an empty page, and every reading was empty. A reading with no text
now fails the shot.

## 2026-10-14 (readability) — the readability check, and its first run

His report: the Settings card in Glass + Moonlight is hard to read. His calls: WCAG 2 AA for all
readable text, subtext too (4.5:1, 3:1 large); Glass checked at its defaults and at both ends of
each Fancy Glass slider. Built: the `read` step of the shots runner (`scripts/readability.mjs`)
and `docs/ops/checks/readability.mjs` + `.json` ([the checks archive](ops/checks/README.md), its part 2b). Nothing in the app
changed.

First run on 0.27.0: 432 shots, 1,440 readings, 105 failing elements. Medians (WCAG ratio):

| | Vanilla | Press | Ocean | Cyber | Glass | Glass, Tint 0 |
|---|---|---|---|---|---|---|
| `--subtext`, Library artist line: Lilac / Green / Sepia / Moonlight | 2.6 / 2.6 / 2.1 / 3.0 | 3.1 / 2.9 / 2.2 / 2.6 | 1.9 / 1.7 / 1.3 / 2.8 | 2.6 / 2.6 / 2.1 / 3.0 | 1.9 / 1.8 / 1.3 / 1.8 | 1.1–1.7 |
| `--subtext`, the same: Black-Yellow / Black-Red | 11.5 / 6.8 | 10.4 / 6.2 | 10.6 / 6.3 | 11.5 / 6.8 | 6.5 / 4.2 | 1.2 |
| `--text`, Settings row label: Lilac / Green / Sepia / Moonlight | 4.2 / 5.2 / 7.6 / 6.0 | 5.0 / 5.7 / 8.1 / 5.2 | 3.0 / 3.5 / 4.9 / 5.6 | 4.2 / 5.2 / 7.7 / 6.0 | 2.9 / 3.3 / 4.6 / 3.6 | 1.2–1.8 |

Also: Black-Red `--title` on a picked fill (a pill's chosen half, the playing row) is 3.7–4.2;
the counts beside the section headers sit at 70 % opacity, so they score lower than their role;
the album-colored Now Playing title reaches 2.9 on Glass. A few low scores in the overlay shots
(the Sort / View pill under a toast) are text under a layer that takes no pointer: the hit test
cannot see that layer. Read the picture before you act on a row whose median passes.

Left open: the fixes (his forks). The report is `shots/readability/0.27.0/readability.html`
(gitignored).

## 2026-10-14 (release) — 0.27.0 published

His ask: merge into `main`, clean up the docs, release and publish; "I've thoroughly desk
tested so we can push straight to release / publishing." The 0.27.0 build of 2026-10-13
(`e6bffef`) was never published, so it was cut again from `dffa80e` with everything after it.
- RELEASE-NOTES.md: the "Next release" entry (usage counts) joined 0.27.0, dated 2026-10-14,
  with Presentation mode, the Last.fm counts on station songs, the Full | Lib switch, the full
  player's strips while a card is grown and the Max close jump. Rooms on the web is not named:
  its site page is not built.
- `unlucky-thirteenth` fast-forwarded into `main`. `npm run check` passed before the push.
- Front matter to `shipped` / 0.27.0: USAGE-COUNTS, PresentationMode, LISTENERS,
  GRAPHICS-FALLBACK, SEARCH-FIELDS. HANDOFF (live 0.27.0, Open now), marketing.md §10, the
  RELEASE.md §0a row.

## 2026-10-14 (docs cleanup) — stale state across the docs; the archive

His ask: a docs cleanup, top level first, then each folder, for staleness and errors; a doc no
longer needed moves to `docs/archive/`. No agents. Read against the code, git and the live
update channel (it answers 0.26.1: 0.27.0 is built, not published).

- **The archive** (his call): `docs/archive/`, status `archived` (DOCS-ORG.md §5.3); the checker
  takes it (an archived doc may name gone files; check 11 holds the folder and the status
  together). **NEXT-VERSION.md archived**: every batch shipped. Its two open update ideas went
  to HANDOFF › Open now; its fancy-scrubber eval was already measured (DEBUGGING.md).
- **Top level:** DESIGN.md (three surfaces, the DRM risk closed in the body too, the agenda
  marked decided with each doc, 21 MCP tools, the right-click menus' arrow keys open);
  HANDOFF.md (0.27.0's state, Presentation mode on `main` and passed, Rooms on the web and
  Suggest Less listed, the 0.6–0.9 release list cut, `look-ids.ts`, Max's own composition,
  Play on launch built as a recipe); DOCS-ORG.md §11 (steps 6–8 still not started);
  FUTURE-SETTINGS §2 and §25 notes; CLAUDE.md (no backlog doc, the archive line, Listeners, Skinz).
- **Front matter to `shipped`:** RULES (0.25.0, desk test passed 2026-09-26), RULEZ (0.25.1),
  DIARY and FULL-LIB (0.14.5), QUICK-SETTINGS (0.13.0), HIDE-CARDS, MAX-CARDS, MCP-INSTALL
  (0.26.0), fullscreen-player (0.26.1), APPLE-CALLS (0.14.7, B14 passed 2026-10-13).
- **Bodies:** RULES (the editor and the agent verb built; facts list), SURFACES-AND-CARDS §4
  (no longer "seam only"; copy regenerated), TOASTS (a broken sentence), SETTINGS-INVENTORY
  (*Send usage counts*), AGENT.md (21 tools, MCP install built), AGENT-SETUP (play history, the
  Diary, Songs of the Day), FRIENDS and MCP-INSTALL (desk tests passed), LISTENERS, BETA
  (betas went out; beta-first paused), DIARY (11e's state), DESK-TESTS (three rows open: B20,
  B21, B22), RELEASE §0a (0.14.8 in order), ideas/README (SiteOceanLive), marketing.md (to
  0.26.1; what 0.27.0 holds), SHOTS.md.
- **The top-level `AGENT-SETUP.md` stub deleted** (his word: no one runs 0.12.2 or older); its
  check 19 line left `SHIPPED_LINKS` with the reason. WORKLOG entries are never corrected.
  `ideas/DeetsWeather.md` stays an idea (his call). Committed `e53c65e`.
- **Then the architecture folder, read in depth** (uncommitted): DATA-ARCHITECTURE (the mint,
  where the MUT lives and that it reaches MusicKit, the database thread, schema v18, the
  catalog-first `tracks` key, every `settings.json` field, the sign-in icon built), SETTINGS (26
  sections, the old fifteen-section note, steps 6–8 of adding a setting), SETTINGS-INVENTORY
  (Sharing, Friends, Discord and Song of the Day had no section), UI-ARCHITECTURE (Skin settings,
  `look-ids.ts`, 16⅔ rpm, the title bar, Search on the engine, the front-end seam, the styles
  split still his fork), CONTEXT-MENUS (three listeners off the table), DRAG-DROP (later sources
  and the Diary target), RULES (the graphics fallback row), UX-COVERUPS (6c passed), the Rewind
  memory gap to Open now. Found: "resume after an update restart" is built as a paused resume
  (2026-09-14); HANDOFF now says so. TOKENS.md was fresh.
- **The quick panel in the settings docs** (his question): SETTINGS.md §3c (the squares, the
  sections each holds, what is only in the card, a new section's place is his call; a step in
  §5) and a paragraph in SETTINGS-INVENTORY. QUICK-SETTINGS.md §3 already matched `PARTS`.
- **The cards folder:** CARD-GROW (Max's four layouts, where the later rows live, the rule
  builder built as Rulez, §19's desk test 1–4 passed), CARD-MEMORY (Diary and Rulez in the
  table; Rewind the gap), CARD-SWAP (Max cells can differ; the flush sites), STAGE-COLUMN (the
  compact preset 960 × 750, the 750 floor, outside click off by default, the full player).
  Committed `0f067df` (my paths only; another session's `card-grow.ts` / `full-player.ts` work
  was in the tree).
- **The ops folder:** RELEASE (all seven version files are checked; the Last.fm key in the
  secrets table; the `.mcpb` ships; a release reads no local MusicKit key; the user data
  folder's contents; §6.9's open item closed; §7's privacy line now names usage counts and bug
  reports), HANDOFF's version bullet, LOGGING (the App log row; the health counts), DB-HEALTH and
  APPLE-CALLS (both now feed the weekly health report), DEBUGGING (Press composited since
  2026-10-11, the launch desk test passed, the report form built). BETA and DESK-TESTS were done
  in the morning. Left for him: README › Privacy says "No listening history leaves your PC",
  but Last.fm, Friends, Discord and rooms share the song playing; RELEASE-NOTES' "Next release"
  holds only usage counts, though Presentation mode and the Full | Lib rework are committed since. Not read line by line: the long bodies of DEBUGGING,
  QUEUE, ROOMS, DeetsOTD and the feature docs past their status blocks.

## 2026-10-14 (unlucky-thirteenth) — usage counts: committed, and the owner box on the site

Committed with a temporary index, my paths and hunks only: DeetsMusic `fc50b93` (30 files),
DeetsSupport `52a2f1e`; nothing pushed or deployed. A mockup widget of the admin page, then
**his calls:** build it on his owner pages, show every health metric. Built in DeetsSolutions
(uncommitted): an owner-only `#usage` box on deets.solutions/deetsmusic/ after Status
(`deetsmusic.js` beside the owner mode, `index.html`, `strings.js` all `[ph]`, `main.css`,
`mockUsage` in `mock.js`). Checked on `?mock` in Chrome: the box shows for the owner, 58 health
rows, the channel pick reloads, no console errors. The site's look is his to judge
(DeetsSolutions CLAUDE.md › Workflow). USAGE-COUNTS.md §6 has the as-built part; the site's
`docs/support.md` › "The admin page".

**Then his call: a separate admin page.** "All the admin stuff" was a fork (moderation is woven
into the boards); his pick: only the usage numbers move. `deetsmusic/admin/` (`index.html`,
`admin.js`, self-contained: its own helpers and pill kit), gated on `GET /admin/me`, `noindex`;
the DeetsMusic page lost the box and gained an owner-only **Admin** link in the page bar.
Checked in Chrome: `?mock` shows the numbers, no mock shows "for the owner only", the link shows
in owner mode, no console errors. The site now has 18 pages with the pre-paint script (its docs
say 15).

**Then his go: "remove the ph", deploy, push.** The strings lost `[ph]` (his approval). The D1
migration on the live `deets-support` (two tables, one index), then `wrangler deploy` from a
clean worktree of DeetsSupport `52a2f1e`, so the uncommitted `signin.js` /
`update.js` (not this session's, not the web-rooms session's; whose is unknown) stayed out (a probe showed they were never live). Version `fa00306b`; `/admin/usage`
answers 403 to a stranger, the mint and the boards answer as before. DeetsSolutions `ba2f111`
pushed (with the web-rooms session's docs commit `2b98fe7` under it; told that session); the
admin page served in ~20 s. The numbers fill once an app release sends them.

**Then the README › Privacy paragraph** (*Usage counts*, replacing "No analytics") **and the
release-note line**, first in a new "Next release" entry (the version is his call at release;
`publish-update.mjs` reads only versioned headings, so the entry waits for its number).

## 2026-10-13 (unlucky-thirteenth) — Rooms on the web: the app side built

His ask: a friend on a Mac tunes in to an app room from deets.solutions. Designed, then scoped,
then built the same sitting; [WebRooms.md](features/WebRooms.md) (moved out of ideas/). His calls:
§7.1 (in by the code only; the site's Radio tab rebuilt as a web port of Search, Queue, History
and Now Playing 1:1; no YouTube, Match Desk, friends or listener management; the Radio token
reused; History = the room's; a web room open to everyone; the old DeetsRadio worker offline
later) and §9.7 (keep the site-shell; "DeetsMusic Rooms"; phones not now). No sign-in probe (his
call): the Radio tab already proves it.

**Built (§10):** `web/` (the Tauri stand-in shared with the demo, the entry, a real web back end
with a TypeScript twin of the Rust catalog normalizers held to one fixture by a Rust and a TS
test), `src/platform.ts` (`WEB_ROOMS`) read in the menus, Now Playing, Search, the room and the
Room panel; History from the room's own list; `npm run listen` / `listen:build`. The worker
(`../DeetsMusicRooms`): the `client` field, deets.solutions as an origin, the /j/ page's
**Listen in your browser**; 43/43 checks on `wrangler dev`, NOT deployed. **In the app** a member
row now shows a **Web** tag. Checked by Claude in Edge against the live worker (§10.4): search,
a web-hosted room, adds, Skip into History, a reload back in as host, the web menus, End room.
Not checked: sound and sign-in (his Apple ID). Desk test: §10.5 (DESK-TESTS B22).

**Left (§10.6):** the site page and site-shell (part H, a DeetsSolutions session), the publish
step, the worker deploy, the old worker offline. Shared the checkout with the usage-counts
session; the two touched different files (`ONBOARDING.md` §1 rows by agreement).

## 2026-10-13 (unlucky-thirteenth) — usage counts: the open forks closed

Docs only, nothing built. [USAGE-COUNTS.md](features/USAGE-COUNTS.md) §9 had 8 open items. Under
the fork test, the words and the allow-list are drafts, five had one option left, and one was a
real fork. **His call:** no small-group limit, real numbers ("we can use real numbers. Will be
posting it to reddit first"). The five that follow (§1.6–§1.10): the admin page with the
feature; Beta to its own bucket, dev to a local worker only; health as counters; the update
notice gates the first send. Expiry: I proposed settings rows 4 weeks then folded into counters;
**his call: 13 months for rows too**, same as the counters, no fold. **The allow-list (his call):** every toggle and choice spec, the account and sharing
toggles included ("this data is only available to me and is not truly PII. Imagine there are
thousands of users"); no sliders, times, sizes or `sunShift`; the EQ preset as a built-in name
or "custom" (§4). Still open: the words (the draft in §9).

**Later the same sitting: built, steps 1–4 (his go, "with the draft").** The worker
(`../DeetsSupport` `src/usage.js`, the migration, `USAGE_RL`, `KILL_USAGE`; checked on
`wrangler dev` with real requests), `src-tauri/src/usage.rs` with hooks in log, apple_calls,
watchdog and dbhealth, `src/usage-rules.ts` and `src/usage-keys.ts` (tested; the worker's copy
by `npm run usage:keys`), `src/usage.ts`, and Settings › About (*Send usage counts*, *What is
sent*). The as-built record is USAGE-COUNTS.md §11, with what I decided inside his choices; the
desk test is §10. Not run end to end in the dev app: a dev app from this checkout was already
running (not mine), so the new Rust could not build. Also: the idea doc
[SiteOceanLive.md](ideas/SiteOceanLive.md) (his idea: the site's Ocean takes the color of the
song playing now). tsc, vite build, npm test (247), cargo check, the usage cargo tests and
docs:check pass.

**Desk test passed, same night** (USAGE-COUNTS.md §10, the results table). His eye: the notice and
the What is sent panel. Claude, on the dev app hidden against a local worker: the day count
(three rows, the same-day skip), the settings report (128 keys, tokens only; the 9 Adaptive
sound keys are absent because their specs are hidden), off means off (a click on the row), the
health report under the finished week, the forced 429 in the counts. The cron's in-window
delete was not seen in a run. Cleanup lesson: TaskStop on `npx wrangler dev` leaves its node
parent alive, and it restarts `workerd`; stop it by command line.

## 2026-10-13 (unlucky-thirteenth) — presentation mode: the stats cell grows over the card

His picture: DeetsMusic on a TV for a listening party; a group watches a number cross a
threshold. Branch `unlucky-thirteenth`, pushed.
- **His calls** (PresentationMode.md §7a): a party on personal accounts (a café would need a
  business music service and a commercial Last.fm agreement; documented, not pursued);
  Last.fm's number, not our own; the card grow, not a full-window TV mode; albums and artists;
  Max only; the goal marker paused (it tracks Plays when it comes back). His idea, §7b: a live
  stream from Last.fm for a release-night party.
- **Probes:** a 16 h re-read showed the counts move in batches (§2);
  `docs/ops/checks/lastfm-refresh-probe.mjs` reads them every minute (an hour's run: no count
  moved, so Last.fm refreshes less often than hourly).
- **Built** (§9): `src/present.ts`; the stats cell is `[data-present]`; `max_age_ms` on the two
  Last.fm facts commands for the 5-minute re-read; the doc moved from ideas/ to features/.
- **Desk test, Claude on the dev app:** album and artist, from a card at rest and from one a rule
  had grown; Escape and the shrink square; the outside click obeys his setting. Not run: Midi,
  reduced motion, a roll after a re-read (Last.fm did not move). Opening together with the grow
  dropped 7–30 % of frames on `dev:app` (not the honest build).
- Also committed: the other session's station badge (LISTENERS.md §4) and LOCAL-RADIO.md.

## 2026-10-13 (one code path) — every album, artist, playlist, song and writer page is one engine level

His ask: unify the artist and album drilldowns across the cards (ARTIST-VIEW.md §10, decided
2026-10-12). Built in this sitting and desk-tested by Claude on the dev app, then by him; four
commits, pushed together.
- **c90d66b** — `media-levels.ts` (replaces `library-full.ts`): one `albumLevel` and one
  `artistLevel`, each fed by a Lib source and a Full source; `library-model.ts` holds the shared
  album helpers. Full gains the cover button, Most Played (summed over every library copy of a
  song — found in the desk test: OUTLINE single vs EP), the lit song, the ♥ question.
- **9b83c3f** — the Search card's pages are engine levels (`bare` root over the results,
  `finder: false`, `toRoot()`); Apple's playlist level; the song and writer levels moved out of
  the Library (writers as rows). Steps 2–5 were planned as commits each; they could not stand
  apart, and his word after: one change, one commit.
- **e159e3e** — Full | Lib switch, his note "jitter / jumps": measured first; now it waits for
  the level's data (`Context.ready`), keeps the hero, fades the list and lets the new one rise,
  keeps the place. FULL-LIB.md §5.1.
- **216a6e7** — his second note (rapid presses, Play / Shuffle re-rendering, the scrollbar): the
  pill shows the press at once, a press during the fade calls it back, views are built once and
  kept, identical parts stay, a Full | Lib level keeps the bar's place (his call, those levels
  only). FULL-LIB.md §5.2.
- A question brought to him in error: Go to Genre from a Lib row in Search — no menu has that
  row (ARTIST-VIEW.md §10.4).
- Left: the sort direction carries over on a sort pick, so a Lib artist's Most Played lists the
  least played first (his fork, §10.3); a play from a Search level row was not run in the desk
  test (it would sound on his machine).

## 2026-10-13 (db: slow read) — the read connection does not move the launch

His ask: read the `db: slow` lines, then (his pick) check whether the launch waits on them
before any build. The live log (61 lines, 5 launches, 1 full sync): small launch reads waited
50–107 ms behind `library_tracks` and ran 0–1 ms; the full sync made no long waits (worst 91
ms). Four cold `dev:built -- --hidden` launches: the queue restore lands 62–78 ms before the
library mark, though its reads end with `seen_tracks` on the database thread; so the library's
own reply gates `ready` (654–727 ms library, 699–804 ms ready). The read connection would not
move it. Result in ideas/WORKERS.md §5.1; nothing in the app changed. A stop bug in the scratch
runner: the debug exe runs with a relative command line (`target\debug\deetsmusic.exe
--tray`), so a match on `DeetsMusic\src-tauri` in the command line misses it and cargo then
cannot replace the exe (`Access is denied`). Match on `ExecutablePath`.

## 2026-10-13 (facts box slide) — the drill no longer flickers when the box lands

His report: when the artist or album facts box appears, the drill flickers and the cover jumps
left. Cause: the Library views redrew the whole card for the box, and an answer that came during
the drill slide redrew it at the slide's end; the hero changed layout in one frame. His calls:
centered, then a slide; the row turned off slides back; reduced motion starts on the left. Built
as LISTENERS.md §6b (`src/hero-slide.ts`, `heroAside` on the card). tsc, vite build, 224 tests,
docs:check pass. He reviewed it on the dev app (all settings reset to the defaults first,
through Settings › Reset › Everything and Row order): it passed, committed on `main`.

## 2026-10-13 (desk tests closed) — his hand tests, and the Open now list

His report: every owner hand test in Open now is done, none failed (the list is DESK-TESTS.md
§5, *His report of 2026-10-13*). Claude checked the live log where it can: the Apple call
counter's hourly line runs on 0.27.0; the MCP setup connected Claude Desktop and Codex on
2026-10-12; no `deadNext`, `retryCurrent`, `keyRetry` or `recoverSilent` since 2026-10-08, so
those stay watches. Found in the record: Next and Previous before the first Play passed on
2026-10-01, and B2, B6, B12, B13, B15 and A1b had passed on 2026-09-27; HANDOFF still listed
them. LISTENERS.md, COPY-EDIT.md, RULEZ.md and MCP-INSTALL.md move to `desk_test: passed
2026-10-13`. Open now keeps the web demo's text, the watches, the `db: slow` read and
deetsmeter's cold start. The Ocean WARP hint word moved to his calls.

## 2026-10-13 (release prep) — 0.27.0: the version, the notes draft, Open now pruned

His calls: 0.27.0; ship with the open desk tests open (AirPlay §13.6, Listeners §4.3,
Unshuffle), then his hand test of the installed build; prune Open now; fast-forward `main`;
draft the notes. §0b reads the release high risk (Rust `airplay.rs` thread, `tray.rs` and
`friends.rs` commands; `player.ts` / `queue.ts` unshuffle), so no publish without his test.
Found by git: every Open now item marked "uncommitted" or "not released" (copySkip, the
break-out check, the boot rows, the grow timing, the uninstall hook, the dead-next heal) is in
0.26.1 or earlier, and every branch but this one is merged. Open now went from about 480 lines
to about 110, in four groups. The History click and the Discord badge were tested by him
(their commits say so). Found while writing the notes: a save writes the whole settings object,
so the 2026-10-11 skin defaults reach new installs only; the notes say so.

## 2026-10-13 (support probe) — MusicBrainz coverage of his library

His ask: what coverage MusicBrainz has for his library's artists (the Support link idea).
First he asked if Bandcamp has an API. It does not: no public lookup, only a seller API for an
account's own sales. Ran SupportArtist.md §5 steps 1–4 on his installed app's database (read-only):
49 % of 1,711 artist names have a Support link, 72 % of his top 50; Bandcamp 20 %, crowdfunding
or Patreon 0.3 %. MB stores the Apple URL with no slug and a varying country. Its Patreon type is
`patronage`. Wikidata adds 2 points. Results: SupportArtist.md §5a. The script is kept as
`docs/ops/checks/mb-support-probe.mjs`. Nothing in the app changed. Step 5 (a second sample) is
not run.

## 2026-10-13 (np_publish) — the AirPlay sends leave the UI thread

His ask: the `np_publish` freeze (2026-10-12, network drop) and a precedented fix. Traced:
`push_now_playing` sent `set_metadata` / `set_progress` to the speaker under the `live` lock
on the UI thread; `fetch_artwork`'s send held the same lock on a runtime worker. Check 9 had
missed it because its walk stopped at the file edge and no BLOCKERS row named a session send.
Two precedents offered (`presence_set`'s `async` + `spawn_blocking`; one ordered thread like
`db_thread`). His call: a single AirPlay sender thread. Built: the `airplay-np` thread and its
two-slot, newest-wins outbox (`post`, `sender`, `send_np_state`, `send_artwork` in
airplay.rs); check 9 walks across modules and has an AirPlay send row; it names the old
`airplay.rs` and passes the new one. The wider walk found `app_quit` (TEARDOWN on the UI
thread; now `async`, bounded at 3 s through `update::airplay_shutdown_bounded`) and
`friend_list` (the first read + DPAPI decrypt of friends.json; now `async`); `log.rs:append`
was allowed, as `log_event` is. Decided inside his call: the thread starts on the first
publish; the connect and reconnect keep calling `push_now_playing` themselves (blocking pool).
`npm run check` passes. Desk test: AIRPLAY.md §13.6, his to run (his call): the live app held
the HomePod, the only other speaker was his ARCAM receiver, and the CDP drop cuts only the
webview, not Rust's AirPlay sockets.

Then his ask, "how do we control which are officially threads": a function has no thread; only
`thread::spawn`, a Worker or a worklet starts one. His call: a thread ledger. Built:
DEBUGGING.md § Threads (23 sites, the pools, the AirPlay crate's threads), docs:check 30 (a
start with no row, or a row with no site, fails; tried both ways), DOCS-ORG.md §8 row 30,
CLAUDE.md checklist 16. Decided inside his call: Rust rows keyed `file.rs:function`, page rows
`file.ts:module.ts`; the pools and crate threads are listed but not checked; test modules are
skipped. Two threads that only sleep (`bridge.rs:ask_for`, `apple.rs:tokio_sleep_1s`) are
noted as open, not changed.

## 2026-10-13 (album info) — the album facts box, the box menu, the Last.fm name forms

His ask: the artist box's data and style per album. Probed `album.getInfo` live: tags,
plays, listeners, a wiki for well-known albums, no on-tour. Found that Last.fm keeps one page
per exact name and merges none: Apple's *GUERILLAZ - Single* (H.LLS & Lucy Park) has 49
listeners, Spotify's form (*H.LLS*, *GUERILLAZ*) 20,434. Read what other scrobblers do (scrap
and AirScrobble strip " - Single" / " - EP"; Web Scrobbler's metadata-filter drops extra
artists) and Last.fm's API terms (credit and link back, cache by the headers, non-commercial
use only: a paid tier needs their commercial agreement). His calls: About from the wiki (two
sentences, no jitter, one box size), Spotify's form then Apple's, its own row, a small menu of
the box's own with Hide + Undo, year tags kept, all three album views now. Built: `album_info`
and `lastfm_album_info` (forms tried in order), `src/lastfm-names.ts` + 8 tests,
`albumInfoFor` / `…Now` (a known answer draws in the first paint, the artist's too),
`src/info-box.ts` (both boxes' markup), `src/info-box-menu.ts`, the About's fixed block and a
narrow row minimum. A fix on the way: a long About line wrapped the box under the cover (the
wrap now takes `flex-basis: 0`). Seen in the dev app: *THREAD 27 - EP* reads 616 listeners
(`as Lucy Park / THREAD 27`), *Essex Honey* shows all four sections beside the cover, the box
menu and the hero menu. Not seen: the Search album pane (no Search card on screen). Checks:
`npm run check`. LISTENERS.md §7.3–§7.5. His look at it: the About to 4 lines (it cut Essex
Honey's second sentence at 3); the narrow row minimum to 100 px with it. Committed. He desk-tested both boxes (LISTENERS.md §6.3, §7.5): passed; pushed. Next
sitting (his): unite the album and artist views (ARTIST-VIEW.md §10).

## 2026-10-12 (artist info sections) — the facts box as four sections, a fold, its own row

His sketch: bold boxes are section headers, small boxes the facts. Built as a 2×2 grid, his
answers: **Tags** · **Listening Stats** (plays, listeners, right-aligned) on top; **On tour**
· **Links** (*Last.fm ↗*, the counts are plain text now) below; headers in the shelf label's
voice. His ask after a look: the box stretches to the photo column's height, the rows share
it. Then: on a narrow card the box no longer drops under the photo at full size; it folds under
one *ARTIST INFO ›* line (closed by default, the last choice kept in localStorage, a 240 ms
grow), and is always open on a wide card (a container query, ≤ 560 px). Its own row: Settings ›
Playback › *Show artist info on the artist's page* (`showArtistInfo`, On, independent of the
badge's row). **The DevTools flag is gone: the box ships in the next release.** His find: the
box was missing from the Library's **Full** artist level (`library-full.ts`), a third artist
view; fixed. Checked in the dev app by screenshot: wide, narrow closed / open, the fold's
height per frame (a smooth ease both ways), Fill, Full. Decided inside his calls: LISTENERS.md
§6.2. Desk test: LISTENERS.md §6.3. Open: whether to unite the three artist views (talked
through with him after the commit).

## 2026-10-12 (demo songs) — the web demo plays his Songs of the Day

His idea: use the Songs of the Day for the demo. His calls: real songs everywhere (the shots
runner too), Apple's 30-second preview on Play, the live feed read at load, his picks only
(author "Deets"), a panel beside the frame with Apple's badge, playlists / stations / artist
pictures / the Diary sample built from his picks, a copy built in for a feed that fails.

Built (WEB-DEMO.md §15): `demo/catalog.ts` reads `/sotd/songs.json` (221 picks, 214 distinct
songs, 196 albums today); `demo/boot.ts` starts the app after the feed; the fake MusicKit
plays the preview on `#apple-music-player`; the album light reads each cover's colors in the
browser; `vite.demo.config.ts` serves the feed in dev and builds the copy in. On the site
(`../DeetsSolutions`, local, not pushed): the panel in `deetsmusic/demo/` (index.html, demo.js,
strings.js, the badge SVG from Apple's marketing tools) and its rules in `styles/main.css`.

Checked: `tsc -p demo`, `tsc`, `demo:build` (the copy holds 221 rows, every one his, no other
name); a shots run (opens on his newest pick, Apple's cover, the preview plays at 2.5 s of 30,
the Ocean glow takes the cover's red); headless Edge on the site page (the panel beside the
frame, below it when narrow; the badge link opens the song on music.apple.com). The feed
changed during the sitting (a new pick, Vénus) and the demo showed it with no rebuild.

Left: his desk test (§15.8); the lede's "everything mocked" (his words); two shot lists that
type the old album "Salt & Signal" (§15.7); a site push is his call.

2026-10-13: he clicked through the dev demo and the site page. "The panel goes when I play from
the Diary" was Max: the app is wider than the room beside it, so the panel sits below the frame
(as built, §15.5). His call: commit, and push the site. The demo build and the panel are live.

## 2026-10-12 (network drop) — a raw error in the artist view, and a UI-thread freeze

His report: a Search artist view (Lucy Park & Botaii) showed *Failed to load: error sending
request for url (https://api.music.apple.com/v1/catalog/us/songs/6799096301?include=artists)*.
He thought his network dropped. The logs confirm it:
- Dev log, 14:55:29: `[playlists] sync error sending request for url (…/me/library/playlists…)`.
  Two Apple endpoints failed with the same transport error at once (no HTTP status, so not
  an Apple refusal). The artist view's own failure is not logged (search-card.ts prints it to
  the card only).
- Live log, same minute: AirPlay rtt rose to 44 ms with a resend (14:55:22); the HomePod
  "Living Room" dropped after 9,097 s (14:55:41); the reconnect timed out (14:55:48); rtt p95
  11,769 ms (14:56:19). AirPlay is LAN only, so the fault was the local network. A Last.fm
  scrobble got through at 14:55:40: the drop came and went.
- Windows logged no network event; the Ethernet adapter (Realtek 2.5GbE) is linked at
  100 Mbps, which can mean a bad cable or port.
- Live log, 14:56:11: the window froze 6 s inside `np_publish`, a sync command that calls
  AirPlay while AirPlay waited on timeouts.

His asks: document (1) using this error combination to tell the user early, in plain words,
and (2) the UI-thread freeze, for the next sitting. Both are HANDOFF › Open now items. Nothing
was built.

## 2026-10-12 (Artist facts box) — Last.fm's artist facts beside the hero, his design

His ask: "the artist ratio next, what does Last.fm offer?" Probed live: `artist.getInfo`
(listeners, plays, tags, on tour, five similar), `artist.getTopTracks` (ranked songs with
counts, 1000 a page) and `album.getInfo`; the probe showed a remix is its own Last.fm page, and
that the top-tracks page is also a bulk read. His design on a screenshot: in a drilled artist
view the photo moves left and a two-column box sits beside it (tags + On tour; plays +
listeners). Built: `artist_info` table and `lastfm_artist_info` (a month's cache, keyed by the
lower-cased name), `artistInfoFor` in listeners.ts (gated by the same Playback row),
`artistInfoHTML` in artist-view.ts, `Hero.aside` in the collection engine, the Search view's
holder, `.lib-hero--aside` + `.artist-info` on the web chip family, `--artist-info-*` tokens.
LISTENERS.md §6 is the as-built record (§6.2 my calls inside his, §6.3 the desk test, 8
steps); ARTIST-VIEW.md §9 points there. Top tracks and similar artists are documented as an
idea he designs tomorrow: ideas/LastfmArtist.md (the calls, the costs, the cache, his forks).
Seen in the dev app (a Search artist view in Max): the photo column left, the box beside it.
His call at the commit: the song badge is good for release, the box is not. It is behind a
DevTools flag (`ARTIST_BOX_ON` in listeners.ts: the dev build, or
`localStorage["deets.dev.artistBox"] = "on"` in a release); the Playback row's hint stays the
song-only sentence until the box ships. Checks: tsc, vite build, cargo check, docs:check, tokens.

## 2026-10-12 (Listeners badge) — the Last.fm counts on Now Playing, his design

His design, drawn on two screenshots: a badge *N Plays | M Listeners* at the right of the
title block in the full player (the same place when the controls share the band, above ♥
and +), *N Plays* on the cover's bottom-right corner in the Max card, a Playback toggle on by
default, and a cut-off title that slides to its end on hover. Built in `now-playing-card.ts`
(two elements, one paint, `refreshListen` per song change), `.np__meta` became a grid, the
`.np__listen` chip on the station chip's family, `showListeners` with its agent spec and New
mark. LISTENERS.md §4 is the as-built record, §4.2 what I decided inside his calls, §4.3 the
desk test (7 steps). Then, his ask, Claude drove his running dev app over CDP and shot the
three places (Max card, Max full, Midi full with the controls on the band): all three match
his pictures. Two fixes from the run (§4.3): the cover badge is appended after `mountVinyl`
(it empties the box), and the title's way back after a scroll is quick. His next asks: the
two counts on two lines, and legible text in every skin: the chip got its own color roles
(`--np-listen-fill` / `-ink`, fixed at `:root` past the band's remap of `--title`), a faint
rim, and an opaque fill in Ocean (its see-through cards left bare ink on the band); checked
by a band shot in the five skins. Also this sitting:
the stale git index (two phantom deletes from a shared-index commit) reset. tsc, vite build,
tokens, docs:check: pass.

## 2026-10-12 (Copy editor) — type over the app's words in the dev app

His ask: the DeetsSolutions dev server's copy editor, for the Settings and Rulez cards. The app
has no strings file (each label is a literal in its module), so the server half parses
`src/**/*.ts` with the TypeScript compiler and maps on-screen text to one literal, one template
or one HTML text run. His calls: **1B** every card; **2A** Alt+click edits a hover hint; **3A**
a save writes at once and holds Vite's reload (the music plays on); **4A** labels, hints,
pills, headers, Rulez words (no toasts); the toggle is a pencil in the title bar. Built:
`src/copy-edit.ts` (DEV-gated import in main.ts), `scripts/copy-edit-plugin.mjs`
(`apply: "serve"`). Decided inside his choices: Alt+E toggles; the pencil sits first in the
icon row in the Web icon's family; outlines: solid / dashed (template) / dotted (locked);
the most specific template wins a tie; the hold is 3 s; `index.html` is not covered. A save
round trip on a throwaway file passed for each literal kind (double, single, template tokens,
HTML run with `&amp;`, `${` escaped); the release bundle carries none of it. Desk test:
features/COPY-EDIT.md §5.

Later the same sitting: 253 of 296 Settings labels were locked, because each is written again in
its mirror files (agent-settings.ts and others). His call: a word written only in
settings-card.ts and its mirrors is one text, and a save changes every copy (COPY-EDIT.md §2a).
Then his first pass with the tool, Settings › Playback: *Play Now plays* → *Right Click > Play
Now behavior*; *New pins open on click* → *Pinned Item click behavior*; *Drop on Now Playing* →
*Dragging a Song into Now Playing behavior*, its pill *Keep Up Next* → *Keep Queue*; *Previous
rewinds* → *Previous behavior for mid-list songs*; *Idle shuffle plays* → *Shuffle with nothing
currently playing behavior*; *Show Last.fm counts* → *Show play counts from Last.FM*. The
current pointers in the docs and code comments follow; the dated records keep the old words.

## 2026-10-12 (Unshuffle) — press Shuffle off and the list goes on in order

His ask: "tell me about shuffling an album locally … let's design the unshuffle feature", and
whether the library shuffle repeats too often (no: a Fisher–Yates permutation of the whole
cached library, every song once per lap; a new permutation each Repeat-all lap is the one seam).
Four forks, his calls: **1A** unshuffle = the list's songs after the playing one in list order,
heard or not (Apple), with a row for the Spotify answer (*Shuffle off plays*: In order / As
shuffled, `shuffleOff`); **2A** the Shuffle square does it; a double helix for "on" was drawn from
his sketch, tried at 14 px and dropped the same day (the fill says "on", the arrows stay); **3A** a click with the mode on
shuffles the whole list but the clicked song (no lookback), the "song and following" variant
documented as FUTURE-SETTINGS §5c, no row; **4A** the plan rides the queue blob (v2). Built:
`queue.unshuffle`, `randomIndex`, `lookbackOf` (the lookback rule shared by a click and
unshuffle); `player.unshuffleQueue`, `shuffleOff` (a press, incl. the agent's `shuffle-off`),
`shuffledPlay` (every list Shuffle: the mode on, the list in order from a random song, so the
plan keeps the order), `shuffledStart`; `runListAction` hands `(list, start)` to its callers
(nine call sites). Decided inside his choices: manual picks stay on top; a rule's *Turn shuffle
off* only sets the mode; no unshuffle in a room; the
hint *Press again to play the list in order*; `player:unshuffle` log line.
Four tests in `tests/queue.test.ts`. Desk test: QUEUE.md §Shuffle and unshuffle.

## 2026-10-12 (Listeners) — a song's Last.fm listener count, read side only

His ask: "genius song listens", then: listener counts to show how rare a song is. Checked
Genius's API: no play data, only lyrics-page views, a hot flag, annotation counts; commercial
use needs a license. His call: **Last.fm** (`track.getInfo` gives `listeners` and
`playcount`; the app already holds the key). Built the read side, no UI: the `listen_counts`
table, `lastfm_listeners` (cache first on the database thread, one call a month per song,
not-found cached too), `src/listeners.ts` (`listenersFor`, a shared promise per song;
`fmtCount`). features/LISTENERS.md is the doc: §3 the as-built table and what I decided inside his
choice, §4 the UI forks for the next sitting, §5 the open forks (the word, an artist ratio, a
background pass, an off switch). Committed on `six-seven-ten-eleven` at his ask.

## 2026-10-12 (Support an artist) — the idea opened, Apple's terms read; docs only

His ask: "tie a Kickstarter campaign to artists as a way to donate?" Kickstarter set aside
(no API, one project at a time, empty almost always); the idea became one "Support" link on
the artist view to the crowdfunding page, Bandcamp and the official site (his call), found
through MusicBrainz URL relationships at zero Apple calls, matched by the Apple artist URL
MB stores. Read DPLA §3.3.6 D and the Identity Guidelines against it: no clause names it;
the purpose-limit clause is the one risk, his call on the record. `docs/ideas/SupportArtist.md`
(§4 the terms, §5 the probe, §8 the forks). Next: the probe of his library (§5), then HE
designs the UI (§6). Nothing built.

## 2026-10-12 (History click) — a click on a History row plays from there

His ask: a click on a History song plays it and queues everything below it (reverse
chronological). His calls, from my recommendations: older rows next; repeats kept; skipped
plays kept; all 200 held plays, not only the 50 drawn; the hero follows the same rule.
`history-card.ts`: the click handler calls `playContext(view, i)` with `context: "history"`
handles, after `drag.consumeClick()` and the pick test; one `ui:act` line; the rows are now
`role="button" tabindex="0"` like the Queue's. Decided inside his choice: no new hover hint
(the row's song hint already shows; the Queue's rows carry none either). QUEUE.md § the
History card has the rule and the desk test. Desk test open.

## 2026-10-12 (Suggest Less) — the design checked against the code; docs only

SUGGEST-LESS.md was four weeks old. Checked it against the code and rewrote it in place
(§0a lists what moved). Found: the station "skip gain" next to the sleep `duck` would not
silence a HomePod (with a speaker, `music.volume` is held at 1), so §5b now uses the
`resumeHush` mechanism; the menu items go in `media-menu.ts`; the queue skip rides
`expectedIds`; Compass `dislike` today means *favorite* (§9a). His calls: artist and album
marks in the first build; three plain toggles (Skip on stations, off by default; Leave out
of webs, at the time a web is made; Skip in queues). Added §3a, six ways to read Apple's −1s
more often (R1: re-ask the songs Home's `recent/played/tracks` read returns, +1 call).
Later the same sitting he closed §11 F1–F6: R1 only; webs on, queues and stations off; the
artist and album items always shown; all marks act on stations; a **suggest less** Compass
command takes `dislike`, and its words toggle like `favorite` (§9a); three build parts (§10).
No code changed. A closed fork is not a go.

## 2026-10-12 (search fields) — desk test and stress test run by Claude: pass, two fixes

- **His ask:** run the desk test and a stress test without him. Claude ran SEARCH-FIELDS.md §9
  on `dev:app` over CDP, with the Apple search count read from `apple_calls_status` (the
  Tauri `invoke` cannot be wrapped from the console: it is not writable).
- **Fixed in the run:** list-keys.ts no longer arms its refocus watch on a key typed in a
  field (Escape in the Library field put a ring on row one); find-key.ts reads the drawn box,
  not `offsetParent` (Ctrl+F in the fixed Web panel went to the Diary).
- **Step 7 was wrong:** card memory lasts while the app runs, so the step swaps the card away
  and back; a reload drops it unless *Keep card places on restart* is on.
- **Side effect in the run, undone:** two presses on the Playlists card's first shelf (*Replay*)
  folded and unfolded it. Nothing played.
- §9 holds the results and the stress cases. tsc, tests (212), vite build: pass.

## 2026-10-12 (search fields) — built, desk test open (branch `six-seven-ten-eleven`, uncommitted)

- **His calls:** no ledger or count of shared parts (the checklist names them where they are
  used; a check cannot tell a primitive from a file). Build SEARCH-FIELDS.md §3–§5 in full, in
  one commit.
- **Built:** `src/search-field.ts` (`searchField`, `fieldClearHTML`, `SEARCH_DELAY_MS`) and
  `src/library-albums.ts`. All six fields moved to it. The two delay constants and the second
  `libraryAlbums` grouping are gone. The Diary picker's Back is the header's Back.
- **Decided inside his choices:** SEARCH-FIELDS.md §8 (the Diary picker stays on key model B,
  Settings ↓ goes to the first control, the Web field's library albums follow the Diary's rule).
- **Shared file:** `settings-card.ts` holds the graphics-fallback session's changes too; the
  search part is §8's three hunks (the markup, the field, `field?.sync()`).
- **Desk test:** SEARCH-FIELDS.md §9, seven steps. Checks: tsc, vite build, docs:check.

## 2026-10-12 (graphics fallback) — desk test passed, four fixes (branch `main`)

- **His ask:** test the whole thing, then commit. Claude ran all eight steps of
  GRAPHICS-FALLBACK.md §8 on `dev:app -- --gpu=off` and a plain `dev:app`, over CDP: 8 pass.
- **Fixed in the run:** the Rulez sentence read *keeps the picture undefined* (Glass › Canvas
  alone now has its own word); the rule had no name or *Open in Settings* in Rulez (`ROWS` in
  rulez-card.ts); the toast's buttons wrote no log line (`gpu:toast`); the Canvas bolt hint said
  *off*. One more test in rulez-words.test.ts.
- **Seen:** ending the dev app's GPU process fires `ProcessFailed` (kind 6); WebView2 came back
  on the AMD card, so the rule did not hold. A second session's saves to `settings-card.ts`
  reloaded the dev page during the run (vite), which is not this feature.
- **Still his:** the rule's place in the engine's order (§9 item 3).
- **Committed** as 811bfdb on `main`. Another session had moved the checkout to
  `six-seven-ten-eleven` (still at ce37d6a); that branch was fast-forwarded to 811bfdb, his ask.
- **Max cards:** the owner reports the desk test done; MAX-CARDS.md and DESK-TESTS.md A8 marked
  passed 2026-10-12.

## 2026-10-11 (graphics fallback) — built, desk test open (branch `main`, uncommitted)

- **His calls:** the row, the toast text and the three choices as written in
  GRAPHICS-FALLBACK.md §3 and §5. A renderer name of "unknown" counts as the graphics card.
- **Built:** `src/gpu.ts` (the `graphics` fact, three reads, the toast, the chip words),
  `src/gpu-probe.ts` (the WebGL probe, shared with the dev `[perf] gpu` line),
  `row:graphicsFallback` in `rules-eval.ts`, `holdForSession` in `rules.ts` (Turn effects on),
  `src-tauri/src/gpu.rs` (the `ProcessFailed` watch, dev and release), the `graphicsFallback` key,
  the Settings › Motion row, the agent spec, the `NEW_MARKS` line, the Rulez word, two tests.
  `app_restart` takes an optional `why`.
- **Decided inside his choices** (GRAPHICS-FALLBACK.md §9): the row is last in Motion; any hand
  change sets the rule aside for the session; the engine's order means Battery saver's Reduced
  wins over the rule's Off on a laptop on battery; the chip words and a failed-restart toast are
  new text; the fact shows in Rulez.
- **Checks:** tsc, 211 tests, vite build, cargo check, docs:check. The desk test is DESK-TESTS.md A9.

## 2026-10-11 (full player) — on for everyone, released as 0.26.1 (branch `main`)

- **His call:** the full player's test version was committed and pushed, so it is tested. The
  DevTools flag is removed: `src/full-player-flag.ts` is deleted, and the strips, the keys, the
  Compass row and the Rulez words are there for every user (Midi and Max).
- **The doc moved** from `ideas/` to `features/fullscreen-player.md` (built, passed 2026-10-11);
  §13 records the gate's removal. The Compass words got a row in COMPASS-TERMS.md §3.
- **Released as 0.26.1** with one notes entry: the full player.

## 2026-10-11 (Press record) — a slower spin and a turning grow (branch `code-review`)

- **Spin speed, his call:** a fourth choice, 16⅔ rpm (one turn every 3.6 s), and the new
  default. A user who picked 33⅓ keeps it. VINYL.md §Speed.
- **The grow keeps the turn (his ask):** the record that flies when Now Playing grows into the
  full player, or shrinks back, now turns at the real disc's angle and rate. Before, it flew
  still and jumped when it landed. fullscreen-player.md §8.
- **Desk test (owner):** Press, Record player on Spin, music playing. (1) Settings › Skin
  settings › Spin speed shows 16⅔ · 33⅓ · 45 · 78; with no pick of your own it is 16⅔. (2) Grow
  Now Playing into the full player and back, several times: the record never stops and never
  jumps when it lands. (3) The same while paused: the record flies still and stays at its angle.
  (4) Pick 78 and grow: the copy turns at 78.

## 2026-10-11 (code review) — two TypeScript-blind bugs fixed (branch `code-review`)

- **The review:** where TypeScript cannot see. Checked against Rust: `Track` and the six
  `settings_get` shapes match today. Not bugs: the tests are not type-checked (the errors are a
  missing `@types/node`), `noUncheckedIndexedAccess` (606 hits; every core-file hit is guarded),
  the worklet (no DOM use). Risks left open, his to call: the hand-copied Rust shapes (194
  `invoke<T>`), and the settings store trusting stored choice values (matters before Backup).
- **Fixed, his call:** the full player's console handle is `window.__full`. It was `__player`,
  which player.ts set over it once MusicKit configured, so `__player.open()` was gone in dev.
- **Fixed:** a pasted Rulez rule with `"draft": true` skipped every check. `{"draft":true}` threw
  in the card's save and left the bad row in the list, so each later edit threw too. Now
  `validateDraft` (rules-eval.ts) checks a draft with its blanks allowed, and a draft with no
  blank left is checked as a whole rule. A `{"rules": …}` file whose `rules` is not a list no
  longer throws. Test: `a pasted draft … (2026-10-11)`.
- **Desk test (owner):** Rulez › ⋯ › Paste a rule, three pastes. `{"draft":true}` → a warn toast
  "Added no rules. Skipped a rule (unknown kind undefined)." A draft from *Copy* on one of your
  own unfinished rows → added as a draft. Then edit any row: it saves. In DevTools,
  `__full.state()` answers and `__player.queue()` still does.
- **Run by Claude on the dev app (port 47826), after a page reload:** both handles live side by
  side; `__full.open` / `close` worked (picture checked). Pasted through ⋯ › Paste a rule: five bad
  inputs refused with a toast and no uncaught error; two of his real drafts and one whole rule
  added (drafts stay off); a switch press saved. The engine logged no `rule:skip`. The CLI:
  `rules` lists all; `rules add` refuses bad JSON, and a good one asked, was allowed, and stored.
  A play (muted) ran his two song-start rules (both "no"), queue aligned, no errors. His rules
  were then put back from a copy: no settings key differs from before.
- **Typed window handles, his calls (next to each module; a docs:check rule; now):** every
  `(window as any)` / `window as unknown as` in `src/` (28 casts, 17 files) became a
  `declare global { interface Window }` member in the module that sets it; `?` on the gated
  ones. `__toast.sim` is one global `DeetsToastSim` interface that toast.ts, player.ts,
  replay.ts and stats.ts each extend. index.html still writes `__deetsMkAlert(s)` and
  `__musicKitFailed` untyped; player.ts declares them. New docs:check 29 fails a window cast
  (`// window-cast: why` exempts a line); DOCS-ORG.md §8 row; CLAUDE.md checklist 15.
- **Proof:** a second `__player` declaration in a scratch file fails tsc with TS2717; a cast
  planted in diag.ts fails check 29. Type-stripped, 12 of the 18 changed `src/` files are the
  same code as HEAD; the rest are `__diag` / `__toast` / `__refresh` built in a named const,
  marks.ts losing a local alias, and the two fixes above. On the dev app after a reload, every
  handle answers (`__tray` in the tray webview too; all four sim members merged), a muted
  play / pause and a full player open / close ran with no errors. `npm run check` passes.
- **Rulez: the cut-off switch, fixed (his ask).** Cause: the row grid has five columns (lead,
  name, sentence, switch, ⋯), and a rule with no name has no name span, so every later part sat
  one column early. The sentence took the max-content name column, the switch the 1fr column
  that shrinks to 0 ("O…" on a long sentence), and the ⋯ sat 32 px left of the recipes'. Now
  `.rulez__summary.is-name` spans columns 2 to 4. Measured on the dev app: every switch at
  full width (31 On / 38 Off), right edges and ⋯ in one line with the recipes; at a 380 px list
  the sentences end in "…" and the switches stay whole. Desk test: look at Rulez in Max.
- **Rust files we cannot lose half of (his calls: field only, logged and shown; start now).**
  Found: `settings.json` loaded with `from_str(..).ok().unwrap_or_default()`, so one value this
  build could not read (a cut-off write; a newer build's choice after a Roll back) reset EVERY
  Rust setting and wrote a new pairing token over the file, with no log line. `friends.json`
  could lose the only copy of the friend key the same way.
  - New `safe_file.rs`: `write_atomic` (beside, flush, rename over) and `parse_lenient` (each
    stored field tried on top of the kept ones; only a failing field resets). 6 tests.
  - settings.rs: the load keeps every readable value, keeps `settings.json.bad`, logs the fields,
    saves the repaired file at once (so the toast shows once) and hands the fields to
    `settings_load_problems`. Saves are one at a time (`save_lock`). The 15 setters and
    `settings_rotate_bridge_token` are `async` with the write on the blocking pool; the tray menu
    rebuild goes back to the main thread. 3 tests.
  - friends.rs and sotd/outlet.rs: the same field-by-field load with a `.bad` copy, and the safe
    write. lastfm.rs session and apple.rs user token: the safe write. `apple_disconnect` is
    async (its deletes on the blocking pool).
  - Front-end: `settings-repair.ts` (pure, 3 tests) names the rows; main.ts shows one sticky warn
    toast 1.5 s after the cover; diag `settings:repaired`. TOASTS.md §5 row; SETTINGS.md §2;
    CLAUDE.md conventions.
  - Release check 9: a file write or delete is a blocker, SOFT for now: twelve commands in
    friends.rs (8), report.rs (2) and sotd/outlet.rs (2) still write on the UI thread, his call.
    `log_event` and `diag_flush` are allowed with the reason (open handle; line order; unload).
- **Checked on the dev app (rebuilt by the runner):** a setter round trip 7 ms, the file
  rewritten with no `.tmp` left. A settings.json with `sotdPostMode: "weekly"` and
  `lastfmScrobble: "yes"`, then a restart: the log named the two fields, `settings.json.bad`
  appeared, the repaired file held both defaults and every other value, the toast read "Some
  settings could not be read, so they are back to their defaults: Scrobble plays and Post my
  picks.", a second `settings_load_problems` returned null, and the CLI still paired (token
  kept). The dev profile's settings.json was left as before the test; the `.bad` file removed.
  `npm run check` passes (206 tests, 71 + 10 Rust). Check 9 run alone: ok, 12 warnings; a setter
  made sync again is named.
- **Desk test (owner):** none needed for normal use (the setters behave as before). To see the
  repair: quit the dev app, set `"sotdPostMode": "weekly"` in
  `%APPDATA%\com.deetsmusic.dev\settings.json`, start it. Expect the toast, and the value back to
  Ask. The toast's words are drafted, his to change.
- **The twelve other sync commands that wrote files, converted (his call: if safe and well
  scoped).** friends.rs: `friend_me`, `friend_code`, `friend_sign`, `friend_key_export`,
  `friend_key_import`, `friend_add`, `friend_rename`, `friend_remove` are `async` wrappers
  over the old bodies (now sync `me` / `code_if_any` / `sign` / … ), run on the blocking pool.
  report.rs: `report_open`, `report_clear` (now returns `Result`; same shape on success).
  sotd/outlet.rs: `outlet_disconnect`, `outlet_set_on`. Safe because every friends.ts call
  awaits the one before, the Settings report and outlet calls are one per click, and STORE's
  mutex still takes the calls in turn. Not converted: `friend_list`, `report_list`,
  `outlet_status` (reads, not writes; check 9 does not count a read). `friend_code` only reads
  in practice (it never mints) — check 9 named it through `key()`.
  Release check 9's file-write rule is now HARD. The limit, also true of the settings setters:
  two calls to one command within a millisecond or two could finish out of order; only a
  script fires that fast.
- **One shared `RustSettings` type (his call: next, if safe).** `src/rust-settings.ts` holds
  the whole `SettingsData` shape (21 fields, `AirplayCapture`, `PostMode`, `AirplaySpeaker`).
  The five readers that each wrote their own part by hand now import it: agent-settings.ts (two
  inline shapes → `RustSettings`; `sotdRust` is now `rustSettings`), settings-card.ts (its local
  interface), sotd.ts (`SotdSettings` is a mapped type over it: the module's own `Pick` type, a
  song pick, hides the built-in), tray.ts (`Settings` is a `Pick` of it). New
  `tests/rust-settings.test.ts` reads settings.rs: the field names must match, an `Option` must
  be `| null`, and bool / number / String must match. Planting a renamed field and a missing
  `| null` failed all three tests; restored. Type-stripped, settings-card, sotd and tray are the
  same code as before; agent-settings differs by the `sotdRust` alias (the same call). tsc found
  no hidden mismatch. `npm run check` passes (209 tests); `deetsmusic settings list` on the dev
  app reads every Rust row.

## 2026-10-11 — Backup designed (docs only; branch `ten-out-of-ten`)

- **His calls:** one backup file for everything, less the secrets and the caches; *Back up now*
  plus a weekly copy to a folder the user picks; restore = replace all, on a fresh install.
- **Written:** [features/BACKUP.md](features/BACKUP.md). Measured on his live library file: 21.7 MB
  whole, 1.5 MB without the cache tables, 385 KB zipped. §8 holds eight open forks. §9 is a
  cloud copy on Cloudflare R2 (his question), an idea with six forks. No code.
- PLAYLISTS.md §10.7 (a playlists-only file) points to BACKUP.md now.
- **Second round, his calls:** the `.deetsbackup` type; the rows in Settings › Updates; a cloud
  copy on R2, with a worker that validates accounts and handles the encryption. Written into
  BACKUP.md §1, §8 and §9. Then R1 = Sign in with Apple, R2 = the worker holds the key "for
  now" (§9.3: the words must not promise end-to-end; a file header keeps a later user-held key
  cheap).
- **Third round:** CloudKit's private database added beside R2 (BACKUP.md §9.4, his call).
  Fork R0, where the cloud copy lives, is open. The iCloud sign-in in WebView2 is unproven; the
  test waits for his go.

## 2026-10-11 (late night, later) — Press list layer on; the list-keys focus bug fixed (branch `ten-out-of-ten`)

- **His calls:** turn the list layer on for Press; fix the focus bug; measure every skin.
- **Press:** `--scroller-layer: scroll-position` in its skin block (skin.css; TOKENS.md
  regenerated). The comments in skin.css base and styles.css, DEBUGGING.md and HANDOFF.md say
  so. `vanilla` (the base, not in the skin picker) still has no layer.
- **Focus fix (`list-keys.ts`):** a new pure rule `windowedRefocus` (5 tests). When the
  windower removes the focused row and its box is still on the page with its index still in
  the list, the ring PARKS: nothing takes it. The row takes it back without a scroll when it
  is rendered again. While parked, an arrow, Home, End or a page key reveals the song and
  moves on from it; Enter, Space and the Menu key do nothing, so a key never plays a song that
  is off screen. Decided inside his "fix it": the parked key behaviour and the Enter rule.
- **Checked in the dev app (CDP keys and wheel):** Arrow Down → row 6; 3,000 px wheel down → no
  step back, ring parked; wheel back to 0 → row 6 has the ring, no jump; wheel away, Arrow Down →
  the list comes back, row 7.
- **Every skin, Chromium's smooth scroll gesture, 3 passes (dev app, 240 Hz, DevTools open):**
  dropped down / up — Press 0.2–0.4 % / 0.2 %; Ocean 0.8–1 % / 0.6 %; Glass 0.6–0.8 % /
  0.4–1.3 %; Cyber 0 % / 0.2–0.6 %. All four scroll on the compositor thread; no blank rows.
  CDP wheel steps (a jump per notch, few frames): 3–8 %, a noisier measure.
- **Not run:** the deetsmeter scroll scene (a real wheel on the installed app); it needs a
  release with the Press change.
- **Vanilla too (his ask, the same sitting):** the base skin, not in the picker, sets the layer
  in its own block, so every skin has it; the base value stays `auto`.
- **Desk test: passed 2026-10-11 (his word):** the Press text with the layer, and the Library
  keys after a wheel scroll.

## 2026-10-11 (late night) — Library scroll measured; a list-keys focus bug confirmed (no code change)

- **His question:** Apple's app scrolls the library with no dropped frames (deetsmeter,
  music-app-comp.md §17.15). Can we do the same, perhaps with a row pool? Evaluated against
  `collection-window.ts`; measured on the running dev app (Max, Library, 3,898 rows, 240 Hz,
  DevTools open, so the A/B within one run is the number, not the absolute).
- **The cause on Press is the missing list layer, not the windower.** CDP LayerTree: the
  Library list has no layer of its own on Press (`--scroller-layer: auto`, skin.css), and the
  trace's `PipelineReporter` names every scroll frame `SCROLL_MAIN_THREAD`. With
  `will-change: scroll-position` on `.lib-view` it is 2 layers and `SCROLL_COMPOSITOR_THREAD`.
  Chromium's smooth scroll gesture, 2,400 px each way, 3 passes: Press as shipped dropped
  24–56 %; Press with the layer 0.2–0.4 %; Ocean (has the layer) 0.6–2.2 %. The windower's own
  work is small: HTML parse about 10 ms in total per pass, the longest main task 5–14 ms. A row
  pool would save little. The open fork is his: the layer turns Press's colour text smoothing
  grey (the reason Press opted out on 2026-09-16); a CDP screenshot does not show the
  difference, so he judges it on his own screen.
- **Bug confirmed (`list-keys.ts`):** after one Arrow Down in the Library, a 3,000 px wheel
  scroll jumps back 956 px and the focus lands on another song (row 41). With no key press, the
  same wheel does not move back. The cause: a wheel is not a pointer press, so the redraw watch
  stays armed; the windower removes the focused row; `pickRefocus` case 4 uses the row's
  position among the RENDERED rows (`last.index`), not its `data-idx`; `focusRow` then calls
  `scrollIntoView`. Not fixed.
- **The dev app was put back:** Home in the slot, Ocean, the test style removed. The look hold
  was already there at start (`rule:init` holds 2); the skin clicks may have renewed it.

## 2026-10-11 (late night) — Layout for Max, designed and built (branch `ten-out-of-ten`)

- **His idea:** Max with only one or two content cards. Designed in
  [MAX-CARDS.md](features/MAX-CARDS.md); his calls are §1: a real layout (not Fill), 2 columns
  and 2 rows both offered, 1 card included, Home | Library for two and Home for one, the row
  *Layout for Max*, Grow words with a direction (no separate Fill) for two, a rule key now.
- **Built after the full player (468b657)**, which touches the same files; that session agreed
  the full player's Max spans become `-1`-ended. §11 is the as-built record, and it lists the
  two small edits in `full-player.ts`.
- **Found on the way:** the boot and appearance lifts timed their end by the panel COUNT,
  hidden panels included. Now `liftSteps()` (boot-cover.ts) reads the last stagger step on
  screen.
- **Checks:** `npm run check` (195 tests, docs:check, cargo) and vite build. Not run in the
  app: the desk test is MAX-CARDS.md §7 (DESK-TESTS.md A8).
- **The surface menu's Max hint** names the count (his call, the same sitting).
- **Hop in:** Cruisin does not set the layout; a separate onboarding route will (his call).
- **Shots pass** (MAX-CARDS.md §7a): 50 shots, no dropped frames; found Settings leaving the
  screen on a layout pick from it (fixed, his call: it takes the last slot). The runner got a
  `storage` key and stops its screencast when a clip fails; Vite no longer watches `shots/`.
- **The full player, after his desk test** (fullscreen-player.md §13): the controls go under
  the cover when there is room or the card is wide, never beside it; a resize slides them
  (the band hides while they move: his "tearing" report); a History column (Max, as wide as
  the Queue) slides in from the right when it fits beside the cover; the Compass and the
  toasts no longer dodge the full player.

## 2026-10-11 (night) — Full player test version, built (branch `ten-out-of-ten`)

- **His three answers (fullscreen-player.md §12.9):** a DevTools flag; a press on the Queue
  keeps the player open; Press flies a still copy of the disc. Later: a turning copy, or the
  real disc (§8; open).
- **Built:** `full-player.ts`, `full-player-layout.ts` (pure, 7 tests), `full-player-flag.ts`;
  hooks in `card-grow.ts`; `coverArtPx()` in `queue-rows.ts`; the band roles in `themes.css`;
  the `--player-*` set in every skin block; the Compass row; the Rulez fact and action; the
  close square. The changes from §12 and the values chosen inside his forks are §13.
- **Checks:** tsc, `npm test` (189 pass), docs:check, vite build. Not run in the app: his desk
  test is §12.10, with steps 0 and 7–9 added.
- **Another session** (Max cards, MAX-CARDS.md) waits for this commit before it touches
  `layout.ts`, `card-grow.ts` and the Max grid.

## 2026-10-11 (evening) — deetsmeter cold start, boot 1: Apple in, ours lost to the MSIX hive

- **His ask:** "fresh restart of windows, go ahead with the test." Uptime 2 min.
- **Apple's cold pass ran:** window 1,013 ms, content 6,378 ms (music-app-comp.md §17.16).
- **Ours was already running** (Explorer, `--tray`). The warm start scene had relaunched ours
  from Claude's shell, so that copy lived in the Claude package and its Start with Windows Off
  went to a private hive. Claude deleted the real Run entry with a WMI-started `reg delete`.
  The rule and the next steps are in HANDOFF.md under the deetsmeter item.
- **Boot 2, same evening:** both apps closed. Apple's second pass ran (content 6,516 ms). Ours ran
  (content 1,846 ms) but on Glass: the look schedule applies the day look at start. The judge now
  reads each cold pass's skin from `/health` and counts only passes on the profile's skin
  (`run.mjs`). His call: *Change look at* Off, skin Press, theme Black & Red, until the cold runs
  are done (three Allows pressed by Claude).
- **His question:** does `play → sound` count a cold start? No: the play scene presses Play on a
  paused, loaded song, so it is a resume. The first play of a session pays Apple's account
  check, connections and license (1.7–1.9 s, UX-COVERUPS.md §4; the preload cover-up was
  rejected 2026-09-12). On his ask, the "first play after a start" row is designed in
  music-app-comp.md §17.17, with three forks for him; not built.

## 2026-10-11 — The user guide's shape; Set up the DeetsMusic MCP, designed and built (branch `ten-out-of-ten`)

- **The guide (DOCS-ORG.md §13.11, his calls):** static pages committed into DeetsSolutions by
  the publish (the Song of the Day pattern); search in the page from a generated `search.json`;
  the Compass gets a Guide group from a bundled copy; `llms.txt` at `/deetsmusic/guide/`; guide
  pictures copied with the pages (U10). Walkthroughs replay the live web demo in a frame: a
  still with Play, then *Try it yourself*; a `point` step rings a button with no click; the tray
  gets a still. Nothing built.
- **MCP setup, read against the code:** the Claude Code text lacked `-s user` (it connected one
  folder only): fixed and shipped in `9cde212`. Research (MCP-INSTALL.md §8a): the `.mcpb` is
  Claude Desktop's one-click path; a Node shim that starts the installed CLI never goes out of
  date; the ChatGPT desktop app reads Codex's `config.toml`.
- **His forks:** 7A the `.mcpb`, 8B *last used*, 9A four apps first; 1A 2A 3B 4A 6A (5 moot);
  inline panel; the row *Set up the DeetsMusic MCP* and its hint.
- **Built:** `crates/mcp-install/` (10 tests, in `npm run check`), the CLI verbs, `mcp_install.rs`,
  `src/mcp-panel.ts`, `mcpb/` + `mcpb:pack`, the uninstall hook, the docs. As built:
  MCP-INSTALL.md §8d. Desk test: §9, for him.
- **A slip, for the record:** a `python -c "…"` doc edit carried backticks in a double-quoted
  bash string, and bash ran them as commands (`npm run check`, a CLI build, `explorer.exe`).
  Nothing was written; the task was stopped. The CLAUDE.md rule (Write and Edit for content,
  never the shell) covers it: it holds for `python -c` too.

## 2026-10-11 — deetsmeter: ours profiled on Press, three scenes on both apps (uncommitted, branch `ten-out-of-ten`)

- **His ask:** continue the deetsmeter desk test; "full control" over the CLI and MCP while
  he was away.
- **Step 1 without him.** `deetsmusic go <card>` summons a card into the least recently touched
  slot (`layout-bus.ts`), so filler cards (Rewind, History, Radio, Diary) cycled the slots
  until Max read Home | Library over Playlists | Search, the `MAX.defaults` order.
- **The skin (F6, his call):** Press, the shipped default. The installed app was on Ocean, whose
  sea moves behind the cards, so no probe could settle. `settings set skin Press` asked in the
  app; Claude pressed Allow over UI Automation (`deetsmeter run` with an `invoke Allow` step),
  and did the same for the start scene's two Close to tray asks.
- **Built:** `profiles/deets.json` gets `skin`, `scroll`, `search` and `start` blocks, read from
  one picture; `run.mjs` refuses a run when the app's skin is not the profile's.
- **Ran:** scroll, search and warm start, 3 passes, ours alone and then both apps. Numbers:
  music-app-comp.md §17.16. Only the left monitor was on (59 Hz). Ours starts to content in about
  1.0 s against Apple's 5.9 s; ours searches 50 ms later, all of it our 300 ms debounce.
- **Then, on his "proceed":** the play scene, 3 + 5 passes. Ours makes sound sooner (Play 84 ms
  against 166, Next 487 against 791), but our Play / Pause button changes after our sound
  (132 ms on Play). The first Play after the start scene's restarts took 2.1 s.
- **For the cold run (his ask):** Start with Windows set Off over the MCP (Allow pressed by
  Claude); he restarts next. The next steps are in HANDOFF.md under the deetsmeter item.
- **Left for him:** step 6 (cold, a reboot; it would end this session), the seek fork; switch the
  installed app back to Ocean. A mistake of mine: §17.16 was appended with a shell `printf`, which
  his rule bans for multi-line content; it went in whole.

## 2026-10-10 — WORKERS.md read again; the database slow-job line; the next song's colors (built, committed, branch `ten-out-of-ten`)

- **ideas/WORKERS.md corrected in place.** The database thread is committed (e622b37). The
  Discord pipe already had one owner thread since 0.12.2. The Apple counter and the 429
  back-off are built (APPLE-CALLS.md). The lock counts are read again. §6 has a new order:
  read the line, then the bundle split, then the next song's palette. Actors and the Apple
  queue wait for a bug or a 429.
- **The slow-job line (§5.1, his call this sitting).** `src-tauri/src/db_thread.rs` writes
  `db: slow {command} waited N ms, ran N ms` for a job that waited or ran for 50 ms or more.
  The name comes from the closure's type (`job_name`, one unit test), so the 78 call sites
  did not change. DB-HEALTH.md §2a records it.
- **Its limit (his ask, same sitting: "a smart limit").** One command prints at most one
  line a minute. The slow calls after it are held; when the minute closes, one line gives
  `×N more in 60 s, worst waited N ms, ran N ms`. The pure rule is `SlowGate` in
  `db_thread.rs`, with two unit tests. It keeps no lock (only the `db` thread uses it) and
  holds at most one entry per command. Asked first: is there a memory leak risk? No. Each
  job holds one timestamp until it ends; the log file rotates at 512 KB and the ring holds
  400 lines. The real risk was noise, which this limit removes.
- **The next song's colors, one ahead (WORKERS.md §5.3).** His calls: fetch when the next
  song is known, and load the cover too. `album-color.ts` waits 1.5 s after the queue
  settles, then asks `lookupPalette` for `peekNext()`'s cover and loads that cover into the
  image cache at the NP card's size. Only while an NP card watches. Decided inside his
  choice: the 1.5 s settle; skip the cover under *Show cover: Playlist*; the two diag tags.
  Desk test: ALBUM-COLOR.md data path item 4. Not checked: that MusicKit's `artworkUrl` for
  a song is the same URL as our `artURL` (the card prefers MusicKit's). If they differ, the
  cover load misses the cache; the palette still lands early.
- **The bundle split (WORKERS.md §5.4): tabled, his call.** The gain is tens of ms at a
  cold start; the cost is a change to `cards.ts` and a load on each first open.

## 2026-10-10 — Classic skins idea; the full player's last forks and its code shape (docs only)

- **ideas/ClassicSkins.md (new).** He asked about Winamp skins (skins.webamp.org) for the
  Mini player. A classic skin is sprites for Winamp's fixed 275 × 116 layout, so it needs its
  own window in that layout, not a restyled Mini. A theme from a skin's `pledit.txt` colors
  is the cheap first step. Not built; §8 the forks.
- **ideas/fullscreen-player.md: the last forks, his calls.** The Max right edge: split the
  gap at its middle line (§10.3). The name: "Full player" for the Compass verb, the rule fact
  and the action. The artwork: fit the box (×DPR, up to 200 px steps, at most 2000). The
  next-song prefetch loads the full size while full.
- **§12, the code shape of a first test version** ("not sold on it yet"), for a build on
  2026-10-11. Found in the code: in Max, Now Playing lives inside `.stage`, so while full the
  stage takes `display: contents`; the full player is its own module (`full-player.ts`)
  borrowing the grow's parts; the cover size must change in `player.ts`. Three questions to
  ask before the build: §12.9.
- **Desk test.** Restart the dev runner (new Rust). Use the app for a few days, including
  one library sync. Then `grep "db: slow"` on the log file. If `waited` never prints, the
  read connection of §5.1 is not needed.

## 2026-10-10 — deetsmeter: Apple's app heard, Next timed, the judge's play scene (built, uncommitted, branch `ten-out-of-ten`)

His ask: test and keep building deetsmeter, with Apple's app open for reference. **Found:**
Apple's sound comes from `AMPLibraryAgent.exe`, outside its process tree (new `listen.also`);
DeetsMusic opens its audio session at the press, and the meter's 250 ms re-read could hear it
up to 250 ms late (now Windows' session-created notice; the likely cause of the earlier
284–293 ms); a Next leaves a gap under 250 ms, so a gap onset of ≥ 30 ms was added; the tree
rebuild stalled the poll 35–45 ms (now its own thread). **Built:** `scripts/compare/`
(`metrics.mjs` + `tests/compare-metrics.test.ts`, the two profiles, `run.mjs` with the `play`
scene, the idle gate, alternation, the CSV, `--against` marks). One pass each: Play → sound
118 ms ours, 163 ms Apple's; Next → sound NOISY on both. Record: music-app-comp.md §17.12.
**Later, same sitting:** his calls on §17.13 (real wheel, typed keys, Max with the default
cards, warm and cold starts; search scores typed only plus Apple's Enter row; the judge turns
Close to tray off and back on). Built: the `scroll`, `search` and `start` scenes, pointer and
focus put back, `wait_gone`, lift on open, the content-aware settle, the cold mode, the layout
check by the grow buttons' names, the bridge found by its port's owner. Apple's app, one pass
each: scroll first change 17–20 ms; search 247–277 ms after the last key; warm start window
890 ms but black until 6.5 s. Record: music-app-comp.md §17.14. I closed and reopened his Apple
app four times (one approved check plus the scene runs); its now-playing panel was cleared.
**Open:** he sets ours to Max with the default cards, then the deets probes are read from a
picture; seek is still a fork; every sound scene and the 3-pass runs are his.

## 2026-10-10 — Rulez usability review, and its fixes (built, committed, branch `ten-out-of-ten`)

His ask: a usability review of Rulez (pro power, beginner friendly) and a read of the recipes.
One shots walk (`shots/scratch/rulez-ux4.json`). **Findings and his call ("go on all"):**
RULEZ.md §18. **Built:** the While row is While · Do (the condition first, the way back to When
in its menu); a new fact section The song; every flyout as wide as its longest row
(`--menu-fly-max-w`); the rule-key Do words say what they keep, not their Settings label; the
station sentence; "Runs every time …"; the hint under an auto-opened menu; "Name this rule";
Clean split out of Focus; Party down to one rule; eight one-sentence recipe descriptions.
**Desk test:** RULEZ.md §18.3, his. Open from it: Headphones on a headset that reports *Not known*.

**Same sitting, later:** he did not like §18's While row ("not clear how to find or how to
revert"). His direction: While always present as a line, optional when a When is picked, and the
other way round. **His calls** (RULEZ.md §19.1): "While" on line 2 in both kinds (he dropped "If" on seeing it); the empty
line keeps its muted prompt; a Clear row in each blank's menu; When first. Plus the open
findings: Delete with Undo (1A), the row copies the sentence and the header copies the JSON (2),
no name = the sentence is the name (3A), a typing field at the top of the When / If / Do menus
(4A). **Built,** shots check `shots/scratch/rulez-ux5.json` passed. **Desk test:** RULEZ.md §19.4, his.

## 2026-10-10 — Quick panel folds; both desk tests passed

His ask, with a picture of the Window icon: each group in a quick panel icon folds by its
heading; the Settings card unchanged. **His calls:** QUICK-SETTINGS.md §12.1 (all folded at
first, kept across restarts, each on its own, the card's fold header). **Also fixed:** the
Cards sub-heading reused the `g-cards` id. **Desk test:** QUICK-SETTINGS.md §12.4, his run,
passed the same day. **Hide cards** (HIDE-CARDS.md §9, DESK-TESTS.md A7) passed in the same run of his.

## 2026-10-10 — deetsmeter M2: sound, the left monitor, an optimization pass (built, committed, branch `ten-out-of-ten`)

**His rule: never record sound.** `tools/deetsmeter/src/audio.rs` scans each WASAPI buffer in
place for the first sample over −60 dBFS and releases it; nothing is copied, kept or written.
Output: `sound-on` / `sound-off` times only. Process loopback on the app window's process tree
(the AirPlay crate's activation). New steps `listen` and `wait_sound`; the summary prints
input → sound. New `deetsmeter calibrate-sound` (10 quiet blips the tool plays itself):
**write → heard median 57.6 ms**, range 55.2–59.3, 10 of 10 heard: the floor of the method.
`listen` on the installed app (paused) worked from this session and heard nothing.

**Optimization** (his ask: "optimize as you go"): with probes, only the probes DWM redrew are
copied back from the GPU; the whole region only without probes or while keeping frames.
Capture-thread CPU at 1400 × 1000, flipping every composition: probes 11.7 % → 3.1–4.7 %;
no probes 2.3 % → 3.1–5.3 % (same within the 15.6 ms timer noise). `calibrate` gained
`--size` and `--probes`; costs are the capture thread's own (`GetThreadTimes`).

**Also:** the cover guard names only the covering exe, never its window title (a browser tab
title had reached the events file); the calibrate window flips two dark greys, not a
black/white strobe.

**The M1 commit.** `ca2ece4` lost a race: another session committed `2a791a0` ("Rulez: a new
rule no longer opens the When menu by itself") with everything staged, M1's files included.
M1 is in that commit; not pushed. A memory note now says: commit through a temporary index.

**His play test heard no sound:** the installed app was playing to AirPlay through the in-page
tap, so nothing reached the PC's output (§3 already says "no AirPlay"). The button change was
timed (+86 ms Play, +39 ms Pause). The listener now counts packets (never audio) and the
summary says why nothing was heard. A second `calibrate-sound`: 68.2 ms (the first 57.6): the
floor moves about 10 ms between runs, so sound rows compare inside one sitting only.

**With AirPlay off it still heard silence:** DeetsMusic's MusicKit stream is protected, so
Windows gives the loopback a silenced copy (−90 dBFS) while the mixer meter reads −15.7 dBFS.
Ruled out on the way: cross-process capture (a chime was heard), the package boundary, the
device. New `deetsmeter sessions`; new default method **meter** (Windows' per-session peak
meter, polled every 2 ms, one number per poll, no audio): floor 25–27 ms, loopback 59 ms.
Meter thread 3.4 % of a core after caching the process tree.

His play test on the meter heard the sound, but the music was already playing when the run
began, and the first click went to the League of Legends client, which had come to the front
during the hover wait (the kept frames show it). The guard now checks again right before
every press.

**Option A (his call): runs on the left monitor, presses through UI Automation.** Not headless
like `shots`: Apple's app has no hidden mode, a hidden window draws differently, and Windows
11 Home has no Hyper-V / Sandbox / RDP host. Built: `place` `"on": "left"` (raised there
without taking focus, put back at the end), `invoke` by accessible name (`"probe": "self"`),
`deetsmeter uia`, `deetsmeter monitors`. Chromium's accessibility tree wakes on the first ask
(3 buttons, then 67). Dry run on the left monitor: placed, followed, put back. §17.11.

His first left-monitor run: **press Play → sound +292.6 ms**, but the screen numbers were
wrong: the portrait monitor's duplication image is sideways, so the probe sat on another
window. Fixed (rotation-aware region, probes, dirty rectangles; pixels turned back); a new
`snap` step checked it by picture. 270° verified; 90° / 180° unverified.

His second left-monitor run: press → sound **+283.6 ms**; the probe saw the icon (145), but the
first change was false again. Cause: every re-open baseline was the duplication's placeholder
frame (no present time, not the screen). Fixed: baselines from real frames only, a GPU copy of
the region for new "before" pictures, `keep` limited to 3 s, capture stopped before the window
goes back, no whole-region rotate per frame, `wait_window` no longer snapshots processes every
millisecond (85 % → under 10 %), a minimized window is restored. §17.11.

His next run failed "no window in time": my new `wait_window` loop started its tree clock at
`i64::MIN`, so `now - tree_at` overflowed and the process tree was never built (a release build
wraps silently). Fixed with an `Option`; `find --all` added (every window of the app with its
state). The silent baseline check then passed: baseline and rebase both see the Play button,
zero false changes with no press, the snap picture upright.

**His play test passed:** Play → button +88.4 ms, sound +150.5 ms; Pause → button +31.2 ms;
probes quiet before each press; capture 2.8 % and meter 1.3 % of a core. Press → sound was
284–293 ms in earlier runs: one run each, so no number yet (M3 repeats it).

Open: commit M2 + option A (his call); M3, the judge; whether Apple's app plays in shared mode.

## 2026-10-10 — Hide cards (built, committed, desk test open)

Talked through and built in one sitting. **What:** Settings › Cards, one toggle per card, takes
any card but Settings, Now Playing and Queue out of the slot pickers; a right-click on a name in
a picker › Hide from picker, with an Undo toast. One key, `hiddenCards`, replaced `rewindCard`
(migrated). **His calls:** HIDE-CARDS.md §2, §6, §6.1, §6.2 (the picker only; the feature keeps
working; Compass shows Rewind before 50 plays; one mechanism for Hop in's Rulez gate).
**Found on the way:** one card out of the pool reset the whole saved layout; `repairAssignment`
now replaces only that slot. **Decided inside his choices:** HIDE-CARDS.md §8.1. **Checks:**
tsc, `npm test` (170 pass, 8 new layout-rules cases), vite build, docs:check, `npm run tokens`
(the new `--set-locked-dim` alias). **Open:** the desk test, HIDE-CARDS.md §9 (DESK-TESTS.md A7).
Committed with its docs at his ask, after his look at the build. Also: vite.config.ts ignores every cargo `target/` (the deetsmeter build crashed the watcher, EBUSY).

## 2026-10-10 — deetsmeter M1: the sensor core (built, committed, branch `ten-out-of-ten`)

Built `tools/deetsmeter/` (Rust, standalone like `cli/`): launch / attach, the window
(polling, DWM frame bounds, place), `SendInput`, Desktop Duplication of the region with a
sparse hash and probes, kept frames as PNG + strip, `calibrate`, `find`. As built and the
first numbers: [ideas/music-app-comp.md §17.9](ideas/music-app-comp.md).

- **Desktop Duplication and `SendInput` work from this Claude session** (the MSIX question in
  §17.5 is closed).
- **Calibrate on this PC (240 Hz):** floor median 9.1 ms, p90 17.7; the sensor missed 1
  composition of ~324 (0.31 %). Its first run showed a "low cadence" that was the test
  window, not the sensor; the verdict now counts missed compositions (`AccumulatedFrames`).
- **The first live run measured the wrong app.** DeetsMusic sat under the League of Legends
  client; the sensor timed the client's lobby animation and a 5-notch scroll down and back up
  went into the client. Added the cover guard: `place` refuses a covered region and names
  the app on top; every pointer step checks its own point; keys check the foreground window.
  Re-run: refused at step 2, nothing sent.
- **For M3:** time a change in the step's probe, never the whole region (a self-animating
  window gives a 0.7 ms "first change"); the sensor cost is 3.6–6.7 % of a core, over the 3 %
  budget.

Later the same sitting: the owner ran the scroll with DeetsMusic in front. It measured the
Glass backdrop and the song clock (first change +0.0 ms, settle timeouts), so probes became a
brightness grid with a threshold (16 of 255), and input steps and `settle` take a `probe`.
Re-run on the installed app: **first change +27 / +25 ms, settled +748 / +327 ms**; probe
noise 0–1 before the input, the only spike being the row hover. M1's done test passed
(§17.9). `exe` / `attach` expand `%NAME%`. Open for M3: sensor cost, profiles that name their
layout.

## 2026-10-10 — Apple Music comparison: the upgrade half (designed, not built)

Owner asked to flesh out [ideas/music-app-comp.md](ideas/music-app-comp.md) and how to measure
our own performance upgrades. Added §11–§16: the three loops (inner / release / field), the
rule for when a number counts as a change (non-overlapping ranges + a floor per tool), the
release ladder over the 41 archived installers (an old rung never touches the live data
folder: migrations are forward-only), a release-check step with proposed budgets, field
numbers through USAGE-COUNTS.md (recommended not now), and each row's lever in our code.
Checked on this PC: Apple Music 1.1540.23042.0 installed, ffmpeg 9.0.2 on PATH, PresentMon
absent. **His call, same sitting: no old versions.** The history starts at 0.25.4 and goes
forward one release at a time; the old-installer ladder and its second-account fork are gone
(F8 / F10 closed). Since the old release cannot be re-run, Apple's app runs in the same
sitting as the control: if both apps' numbers move, it is drift, not our code (§13). Open:
F1–F7, F9, F11, F12. No code.

**Later, same sitting: our own measuring tool, not PresentMon (his call).** PresentMon reads
each app's presents; ours come from `msedgewebview2.exe` and a XAML app runs much of its
motion inside DWM, so it may not see Apple's app fairly. Scoped `deetsmeter` (§17): a Rust
sensor (launch, window, `SendInput`, Desktop Duplication, process loopback, all on QPC) and a
Node judge (`scripts/compare/run.mjs`), phases M1–M4, a `calibrate` mode and one cross-check
against our own `[perf]` lines. Forks F13–F16 decided the same sitting, the recommendation
in each: `tools/deetsmeter/`, process loopback, 500 ms settle, the network row by hand. No code.

## 2026-10-08 — Threads outlet designed (not built)

Researched the Threads API for posting Songs of the Day and Diary reviews. Owner's calls: only
him as a Threads tester (no App Review for now), a long review posts as a thread chain, no
image (the Apple Music link card only). Written up as
[integrations/THREADS.md](integrations/THREADS.md); five forks open there (§8). No code.

## 2026-10-08 — Discord card: one retry after a failed send (built, uncommitted, NOT desk-tested)

**The complaint.** The Discord card stopped following the song; a skip fixed it. The live log:
`discord refused the frame — Unknown Error (code 1000)` five times at 00:07:33, read together in
one 100 ms drain, while Discord had started a new renderer (00:06:59). On 2026-10-07 the pipe was
dropped three times (`discord stopped part way through a reply`). The app re-sends only on a song
change and counted a refused frame as sent, so the card stayed wrong until the next song.

**Built (his pick, the retry-once option).** FRIENDS.md §8.10 "One retry after a failed card":
`presence.rs` waits for the answer to its own frame by `nonce` (`REPLY_MS` 1 s) and reports
`sent` / `absent` / `failed`; `presence.ts` re-sends a `failed` card once after 5 s.

**Also found, not built (his fork).** The progress bar sometimes reads "done" at the start of a
song: the card is built from the previous song's playback position. See the hand-off of this
sitting.

**Checked.** tsc, cargo check, docs:check. The desk test is in FRIENDS.md §8.10.

## 2026-10-06 — The Rulez review and its fixes (built, uncommitted, his hand test open)

**The review.** His ask: look at Rulez as a motion and UX designer, as each kind of user. Three
walks with the shots runner on the web demo (`shots/scratch/rulez-ux*.json`). The findings and
his picks are RULEZ.md §17. Claude had said the row did not use the Settings section motion; it
did (rows slide in, close is instant). He picked a height glide instead.

**Built (his picks).** Esc is one step (context-menu.ts stops the key; card-grow.ts yields to
`defaultPrevented`). A draft moves on to its next empty blank. A flyout's field takes focus.
Enter in Genre / Artist / Album saves the library's spelling. One row per Settings row, in a
"Made by Settings" fold, shut by default. Recipes at full strength. A Duplicate chip in an
open recipe. The row glide (`--rulez-fold-dur`, `--rulez-fold-ease`).

**Checked.** `shots/scratch/rulez-fix.json` (the probes all pass; the glide's frames line is
`[perf] frames rulez-row`, 1–4 % dropped). tsc, docs:check. The desk test is RULEZ.md §17.

## 2026-10-06 — The station break-out check (built, uncommitted, NOT desk-tested)

**The report.** "Why did my queued song Better Days skip over to LOVE UR NAME?" Read from the
live diag ring: on a station, Play Next on *Better Days* (from History) during *Cakewalk*.
At the song end MusicKit started the station's next song (*LOVE UR NAME*); that change fired
the break-out, which loaded *Better Days* with `stopFirst` (`player:loadWindow ids:1`, 57 ms).
MusicKit stayed on *LOVE UR NAME*. No song change fired after the load, so `correctDrift`
never ran. The model, the stats row and the Queue card named *Better Days*; the sound and
the NP card (MusicKit's item) were *LOVE UR NAME*.

**The fix (his pick: check after the load; the queue is the master).** `checkBreakout` in
player.ts runs when the break-out load settles. MusicKit's item is not the model's `current`
→ `player:breakoutMiss`, one more `stopFirst` load, then one more check; a second miss logs
`player:breakoutGaveUp` and stops (never a loop, no toast). STATIONS.md §1.

**Desk test.** Play a station. During a song, right-click a song → Play Next. At the song end
the queued song plays, and the NP card names it. Read `diag` with tag `player:breakout`: a
`breakoutMiss` line means the race happened and the check fixed it.

## 2026-10-03 — Mid-song stall watch (built, uncommitted, NOT desk-tested)

**The report.** "Why did Sepulveda pause on live?" (2026-10-02 16:23, AirPlay). Read from the
live log: 30 s in, MusicKit went to `waiting` with no error and no press, and stayed there. A
HomePod Pause came 9 s later (a no-op: already not playing). Play did nothing; Next, then
Previous back to it, which paused at 0:02 (`outside`), the same shape as "In Love" after
Previous at 03:23 that morning (not worked on; his second fork, not picked yet). The cause
inside MusicKit is not in our logs.

**His picks:** 8 s wait; 2 s back; toast only on a second fail; queue only (stations and rooms
log); the Play-press heal also starts at the stop.

**Built:** `midStallArms` / `midStallStep` / `resumeSpot` (pause-rules.ts, three tests);
`armMidStall` / `checkMidStall` in player.ts; `recoverLoad` takes a start second and loads
through `loadAndResumeAt` (hushed until the seek). Decided inside his picks: QUEUE.md §Mid-song
stall. Desk test: there. `npx tsc --noEmit` and `npm test` (163) pass.

**2026-10-04, the same stall again on live (0.25.3):** "That's Why I Love You" went to `waiting`
at 0:12 (no press, no error); Play at 0:13 found it `waiting` and did nothing; `sound:startLost`
5 s later; no `player:silentStart` in the 40 s after. Cause of that miss: `playPause` armed the
Play check after `await m.play()`, which never settles on a stuck song. Fixed: armed before it.

## 2026-10-01 — A skip onto an adjacent copy of a song (built, uncommitted, NOT desk-tested)

- The fail from the evening run: Next, or Previous within 3 s, onto an adjacent copy of the song
  playing did not start the copy. His call: **reload**, not restart in place. Restart in place
  was unproven, because MusicKit paused about 1 s after such a skip.
- Built: `skipToSameId` (queue-sync.ts, one test) and `skipCopyByLoad` (player.ts): the model
  moves one step and loads from it; `player:copySkip`. QUEUE.md § Repeats in one insert has the
  desk test. `tsc` clean, 160 tests pass, docs:check clean.

## 2026-10-01 — An album's mark column; the numbers under "#" (built, committed 79bab91, Claude's shots run)

**The report.** A screenshot from live: in a grown album, the track numbers did not sit under
the "#" header, and the Full view's + / ✓ square showed only when the title was shorter than its
column (the square sat inside the Title cell, so the ellipsis cut it off).

**His calls.** Albums only (the Lib and Full views; Full and Lib exist in many places). A first
column with no header: in the Lib view a ♥ square (filled when loved, hollow when not, a press
flips it); in the Full view the + / ✓, or a filled ♥ while the song is in your library and
loved (un-love it: the ✓ again). The ♥ column leaves album lists. Hints *Add to Favorites* /
*Remove from Favorites*; an empty cell when the ♥ is not offered. Then: make the gap between
the mark and the number the same as the gaps between columns.

**Built.** CARD-GROW.md §9b. `markCellHTML` in add-square.ts (the ♥ square shares the Add
square's capture-phase click, so a press never plays the row or starts a drag). The numbers
fault was not the column width: `.lib-row__num` kept the plain row's cover-slot width (36 px)
inside a 31 px column. Now `width: auto`, and the # column is as wide as the album's widest
number (`--grow-col-num-digit`), with the "#↑" header spilling left into the empty mark header.

**Decided inside his calls (for him to see):** the + shows at rest in the column (before, on
hover); the artist's Full song list keeps the old layout (not an album); the ♥ square wears the
Add square's family.

**Desk test.** Claude's run with shots on the demo, Max, Press: steps 1–4 passed (CARD-GROW.md
§9b). The list is [ops/checks/album-mark.json](ops/checks/album-mark.json). Measured gaps: mark
to number 9 px, number to title 8 px, column gap 8 px. **Open:** the + to ✓ press (every song of
the demo album is in the library), a hand test on an album you have only part of, Full view;
his eye on the strips.

**What it taught (his ask, same sitting).** The lesson is LESSONS.md §4.14 (clarity, consistency,
elegance: one rhythm, measured). The six tool gaps the run hit (a click on a covered control
passed, timed notices over controls, no right-click step, a reload wipes raw storage, no + in
the demo, a hand-written alignment probe) are SHOTS.md §5g, each a proposal for his fork.

## 2026-10-01 — A silent song change on live; the check after every song change; a press log (built, committed, NOT desk-tested)

**The report.** On live (AirPlay, Living Room), at 15:15:11 "Two Years" ended. MusicKit named
"Drop Dead Gorgeous" (index 14) as now playing and never played it: no error, no `player:pause`
line, no `ended`. He pressed Play a few times (no line: Play presses were not logged), then
Next ("Be Who You Are", also silent), then Previous, which reloaded the song and it played.
The end-of-song heals key on `ended` with NO now-playing item, and the stall line starts from a
pause, so nothing ran. The state MusicKit sat in is unknown (not paused or stopped).

**His pick: a check after every song change.** Built in player.ts (`watchForSound`):
- Armed on a song change the model follows in queue mode when music was meant to play
  (playing, was playing, or a check still waiting, so a Next on a silent song counts), and
  after a Play press on a loaded song.
- 4 s later: sound since the arm, or a user pause, is fine. Still buffering (loading /
  waiting / stalled): one more 4 s look. Else `player:silentStart` and the recovery load,
  whose own check reloads once more and then toasts "Playback stopped. Try the song again."
- `player:press` (his ask, same sitting) logs every Play / Pause, Next and Previous press at
  the press: the place it came from (`np-card`, `space`, `compass`, `tray`, `agent`, `rule`)
  and MusicKit's state. Callers now pass the place.
- The rule is `silentStartStep` in pause-rules.ts, with a test. DEBUGGING.md has the lines.

**Decided inside his pick (for him to see):** 4 s for the first look (the recovery check's
value); one extra look while MusicKit buffers (8 s worst); a song that made sound once and was
then paused by a media key is left alone; radio and rooms are not covered (queue mode only).

**Desk test.** Hard to force. Run the live-shaped build on AirPlay for an evening.
`deetsmusic diag --tag player:silentStart` after any stall: one line with `state`, then music.
Each Play, Next or Previous press shows one `player:press` line with `from` and `state`. Pause a song in its first 4 s: no reload.

## 2026-10-01 — Desk-test run: the 09-28 / 09-29 work; a checks archive

**His ask:** run the open desk tests an agent can run, the motion ones with the shots runner, a
network and a battery drop with debug tools; keep the scripts for later runs. No code changed.
- **Results:** DESK-TESTS.md §5, the 10-01 run. *6 pass (one faked) · 1 not met · 2 findings ·
  1 fork.* Play a web from the song playing 1–8, Next / Previous before Play, the network drop
  (auto resume after reconnect), the unplug (Battery saver, faked), the grow timing and the theme
  crossfade (shots, 5 skins) pass. The launch pass is not met on this PC today.
- **Findings, not fixed:** *Plays after the song* → `misalign` with no `repair`; the launch's
  library → ready gap ~250 ms (was ~50).
- **His fork:** `--grow-rows-at` 0.4 leaves the grown card empty and still ~130 ms (0.25 would
  start the rows as the clip looks open). The A/B strips are in `shots/grow-timing/0.25.2/`.
- **New: [ops/checks/](ops/checks/README.md)**, his ask: the archive of re-runnable test scripts,
  each with a description (`about`, `desk_test`, `pass`, `run`). Three to start:
  `grow-timing.json`, `theme-crossfade.json` (shots lists) and `drop.mjs` (a network drop held on
  one CDP socket, or `BatteryManager.charging` flipped, on the dev app). Placed in `docs/ops/`,
  not `docs/guide/`, because the guide area is the user guide on the site.
- **The findings, investigated (his ask, same day; no code changed):**
  - *Misalign:* reproduced with a plain Play of a 44-song web while 74 `manual` entries waited.
    Up Next held 27 repeats; MusicKit's `playLater` kept only the last copy of each, so it was 19
    songs short from position 8 (`mkId` *Liability* where the model wants *For the Gone*). A
    keep-the-last simulation matched its length (98) and first song exactly. Every repair re-sends
    the same list, so it never clears. QUEUE.md layer 1 corrected with a note.
  - *Launch:* the replies arrive on time (`library_tracks` ~613 ms, `main_ready` a 3 ms call);
    the page's main thread was busy. The dev layout restored a Settings card in Max (left there by
    the web test). With Home in that slot: `ready` 855 / 983 ms, `warm` 2,467 / 2,796 ms. Home was
    left in the slot.
  - *Grow rows at:* real app, Home wide in Max, `--grow-rows-at` 0.4 against 0.25. GPU on: 57–68
    frames (worst 33–46 ms) against 59–69 (worst 25–29 ms). `--gpu=off`: 5–6 frames either way,
    416–558 ms against 437–637 ms. The timer only starts ~30 row animations; the row build happens
    at the click.
- **His calls on the findings:** repeats stay allowed (a user may queue a song many times), and
  the fix is built; the grow stays at 0.4; the launch gap is his fork (below).
- **Built: repeats in one insert** (QUEUE.md § Repeats in one insert). A MusicKit probe first:
  separate calls keep repeats, only one call with a repeat inside collapses (last copy kept). So
  `insertWithRetry` sends each list in parts with no id twice (`headPart` / `tailPart` /
  `splitRepeats`, queue-sync.ts, 4 tests), forward for `playLater`, from the end for `playNext`,
  and a retry re-sends only the parts not in yet. Desk test on `dev:built`: the repro aligned
  117 / 117 in 2 parts; Play Next of [A, B, A] in order; each copy played in its turn. `npm test`
  158 pass, `tsc` clean. Not committed.
- **The launch gap, explained:** a Settings card on screen at launch builds every open section's
  rows (82 rows, 12 sections, 658 nodes) before the window shows: +200–250 ms on a reload. The
  same idea as the Library's windowing (build what is on screen first), at a far smaller size.
- **The content-visibility rule, tried and measured (his ask), then taken out:** `content-visibility:
  auto` on open sections, `dev:built`, Settings in slot c, four reloads each. Library → `ready`:
  baseline 219–276 ms (median ~256), with the rule 259–299 (median ~286). No gain. A CPU profile
  across a reload (`dev:perf`) showed why: the cost is not section size. `markScrollable`
  (settings-card.ts) reads `scrollHeight` straight after the render, which forces the page's
  first full style and layout pass there (90 ms counted on it); `tokenMs` (42 ms) and
  `album-color` (16 ms) force style too. Moving the read into the ResizeObserver gave 158–276 ms
  (median ~209): inside the noise (the `library` mark itself drifted 634 → 799 → 745 ms between
  launches), so it was reverted too. The layout and the rows must be built once anyway; only
  building fewer rows before the window shows (the deferred-build option) would remove work.
- **Built: the Settings rows on screen first** (his call; SETTINGS.md §3b). While the boot cover
  is up, a render builds open sections' rows only until they fill the window; one idle render
  after the lift builds the rest. Library → window shown: median ~256 → ~201 ms; window shown
  median 890 → 836 ms; the fill 17–24 ms; 82 of 82 rows after it. `tsc` clean, 159 tests pass,
  the bundle builds. Not committed.
- **Desk tests of the three pieces, run by Claude (his ask; DESK-TESTS.md §5, the evening run):**
  *8 pass · 2 partial · 1 fail · 2 noisy.* The launch: the title bar whole and the look final at
  the first shown frame, the Compass at the lift in 32 ms, the tray's look right; a Play pressed
  right at the lift waits ~250–550 ms more than one 5 s later (partial), and cold timing was noisy
  (League of Legends running, load 78 %). Settings §3b: all three steps pass. Repeats: the moves
  pass; **fail: a skip between two adjacent copies of one song does not start it** (it pauses ~1 s
  later, or plays on from the old place). Early moments were read with a probe installed before
  the page (CDP `addScriptToEvaluateOnNewDocument`) on reloads; the scripts stayed in the
  scratchpad. A slip: a Compass Enter on *Agent changes settings* moved it Ask → Off (Enter cycles
  a choice row); put back at once.
- **Collapse on outside click: default Off** (his call; "settings over custom rules"). A grown card
  stays open when he presses the Queue. `settings-store.ts` default `false`; SETTINGS.md,
  SETTINGS-INVENTORY.md, CARD-GROW.md §8 updated. Only new installs get it: every save stores the
  whole object, so an install that saved any setting keeps its stored `true`; his call: new
  installs only, no one-time switch. His live app: set Off over the CLI, his Allow (confirmed Off). With it off the
  Pin button hides (nothing to pin against). The Party recipe's "grown cards stay" is now moot
  unless a user turns the setting on.
- **Seen during the run:** nine Rulez rules of his were deleted in the dev window during the run
  (a person's pace, through the row menu; read as his). Nine test webs (local 8–16) stay in the dev
  profile until 2026-10-08.

## 2026-10-01 — The guide and the intro video: the outline and the positioning (docs only)

- `docs/guide/marketing.md`: the shipped features as a tech spec, each with its shot and its
  source (demo or dev), and a "do not claim" list. He directs it; he writes every word.
- His positioning is in its §1: no algorithm, listen on purpose, friends' recommendations, a
  local web of picks and diaries, deep customization and automations. Apple's algorithm is
  shown as a conscious engagement, not hidden (his call).
- **On the docket:** friends see your picks and your Diary (FRIENDS.md §20, an idea, every fork
  his). Read today: a friend sees only presence; Song of the Day goes to a Discord channel; the
  Diary is private.
- Found: RULEZ, DIARY, QUICK-SETTINGS and FULL-LIB carry `status: built`, but the release notes
  ship them. SETTINGS-INVENTORY.md says Home has three shelves and leaves out the Diary and
  Rulez cards. Not fixed in this sitting.
- The wiki shape and the Rulez appendix outline: marketing.md §1. **Later the same sitting he
  confirmed the folders** (one per card or workflow) and the page shape: a walkthrough video,
  the steps, FAQs linked to that workflow's open issues. "The workflow is the product."
  DOCS-ORG.md §13.10 (replaces U9); `_template.md` gained the video and issue-link slots. Open:
  where the issue links come from.
- Friends sharing goes into HANDOFF and CLAUDE.md as a docket item; he talks it through
  2026-10-02.
- **The area (his calls):** the Bugs form's dropdown becomes the workflow folders, on the site's
  form too; an `area` and a `version` column on DeetsSupport `posts`; area on each post and a
  board filter; old posts sorted later with Cactus Needle 3. DOCS-ORG.md §13.10a. **Designed
  only:** a build was started and reverted in full at his word ("documenting, not implementing
  yet; many things in motion"). No code changed.

## 2026-09-29 — A faster launch (built, NOT committed, NOT desk-tested)

**His plan:** items 1–5 and 7 of the launch review, the parts that are not needed to show the
window moved under the cover, item 6 (the tray webview) measured only. Record and numbers:
[DEBUGGING.md §Launch](ops/DEBUGGING.md). Window shown 1,301 → 1,126 ms from the exe start
(nav → shown 860 → 669), the handler 220 → 69 ms, the first playable click 3,495 → 2,561 ms,
the lift's dropped frames 0.7 → 0.55 % (medians, dev:built, cold, debug Rust).
- The launch reads first (`boot-prefetch.ts`); `library_tracks` as stored rows
  (DATA-ARCHITECTURE.md §5c); the AudioContext after the lift (SOUND.md §1a); the rules
  registry held in groups (RULES.md §18c); one style read before `main_ready`; `warmPlayer` at
  `main_ready`; 18 parts in `runLater` slices before `main_ready`.
- New dev line `[perf] launch …` (`launch-perf.ts`), `window.__launch`.
- DEBUGGING.md's "first paint 1,255 ms" corrected: it is the lift's length; boot-history's
  `to_first_paint_ms` is `setup()` start → the lift's END.
- Item 6's plan (lazy tray window, ~120–170 ms more) is in the §Launch section; not built.

## 2026-09-29 — Usage counts designed

Designed, not built: [USAGE-COUNTS.md](features/USAGE-COUNTS.md). His calls: on by default with
a clear off switch; active counts + the version mix + a weekly settings report; settings kept as
one row per report with no ID; no country; error-log counts and Apple call counts added (the
health report); privacy first through all of it (§2, 12 rules). Found on the way: the mint's
`mint_counts` table already gives a rough weekly active count today, and the README's "No
analytics" line must change in the release that ships this. Eight small forks are open (§9).

## 2026-09-29 — 0.25.2 published; a review of the core

**His ask:** publish 0.25.2, then review the core with other agents. Fix only the no-brainers,
and bring back the rest. Six reviewers covered playback, the Rust data layer, playlists, the
things that act alone, the life cycle, and the browsing cards.

**Fixed, NOT committed, NOT desk-tested:**
- Tray › Open DeetsMusic put the window on an unplugged monitor. A saved position that fits
  only in part is now pulled onto the monitor (`tray.rs` `fit_on_monitor`).
- Agent control Off and "Agents read play history" Off now hold for a caller with an extension
  Origin. Any local process can send that header. The extension calls none of those routes
  (`bridge.rs`).
- The launch no longer waits up to 8 s for the mint while the cached token is still valid. It
  refreshes in the background (`apple.rs`).
- A full library sync that fails on its first page, or on the write, now sends `error`. Before,
  the Library ⟳ spun for ever with no toast. A full pass that got fewer songs than Apple
  counted does not prune (`library.rs`).
- The Repeat All lap and the Repeat One fallback load with `stopFirst` (`player.ts`). The same
  `ended` state caused the song that played twice.
- A sleep timer, rule or AirPlay pause is no longer undone by a recovery load's 4 s check
  (`pausePlayback` stamps the pause).
- Search › Writer: each Apple search press added another row listener, so a click played 2–3
  times. A detail fetch that lands after Back no longer takes the picks.
- A "The clock reaches" rule the PC slept through no longer fires at wake (`rule:clockLate`).
- The Sound panel's Dots view no longer resets to Sliders at each restart.
- An agent's `update mode` / `update skip` now obey Agent changes settings (TOASTS.md §5 row).

**Desk test:** undock or change the resolution, then Tray › Open DeetsMusic → the window is on
screen. Repeat All on a short album → the lap's first song plays once. Credits › a writer ›
Search Apple Music twice › click a row → one play. Sound › Dots, EQ off, restart → Dots.

**Second batch (his "go on those fixes"), NOT committed, NOT desk-tested:**
- Playback: a current song with no play id moves the model to the first live song, with the
  "Skipped …" toast (`skipDeadCurrent` in `doLoadFromModel`). Before, the next song played twice.
- The Library engine: a `reload()` during a slide waits for the slide (`animating`). A reload
  during Back drew the child's rows under the parent, so a click played another song.
- The in-list search brings the first match into view when it is above the view.
- Song of the Day: 7 sync commands are `async` + `spawn_blocking`. Release check 9 now reads
  subfolders, and it found exactly these 7.
- Playlists: a write to a deleted playlist fails (`touch_playlist`). The Apple mirror sync keeps
  folder and refresh rows. The refresh offer adds only missing songs (`playlist_add_new_tracks`).
  Export / Send / Get run one at a time per playlist; the question's [Add N songs] plans again.
- ♥ writes run in press order per song. A Diary note saves on window `blur` and `pagehide`.
- Plain words: `src/plain-error.ts` (+ test) for rooms, friends, the Compass web and Search.
  Home says "Home didn't load" when the read failed.
- Security: an extension Origin pairs only /health, /search, /resolve, /add, /log. The bridge
  serves only a loopback Host. `esc()` escapes `'`. The rooms and friends workers take artwork
  from `mzstatic.com` only. **The workers are edited, NOT deployed** (his call).

**Desk test, second batch:** Search › an album › Back at once while it loads, then Ctrl+A → the
results take the picks. Library, scroll to S, type in the list's search → the first match shows.
A playlist refresh offer, Get New Songs, then the offer's [Get them] → "already in the playlist".
The browser extension still adds a song (the Origin limit).

**Workers DEPLOYED (his permission, "no more than 1 or 2 live users"):** rooms and friends take
artwork from `mzstatic.com` only; friends also carries the key pin below. Both checks passed
first (rooms against a local `wrangler dev`). The worker repos are NOT committed.

**Third batch — his 15 decisions, built by six agents in parallel (each on its own files), NOT
committed, NOT desk-tested.** All checks green on the combined tree (154 tests, 57 cargo tests,
docs:check 91 docs). Each doc section named here holds its desk test.
- **Rules (1–3):** a `next` hold ends only when the whole condition's verdict flips (Night
  listening held at 23:00 lasts to 6:00); a hand-picked look ends at its chip's time
  (`Hold.endsAt`); Focus holds each switch alone (`holdEach`). An agent rule on a hidden event
  (`sleep.arm`) is refused. RULES.md §18b, LOOK-SCHEDULE.md §5a.
- **Playback (4, 5):** Add to Queue with a saved Up Next only queues. A list that ends (Repeat
  off) waits at its first song, paused, then a temporary web from the album (or the last song)
  plays, deleted after 1 day; row "Play a web when a list ends" (`listEndWeb`, on). Also
  `update_install` async with a 3 s AirPlay limit, the failed song is banked (not the next), a
  dropped no-copy id is banked for the session. QUEUE.md "The end of a list", PLAYLIST-WEB.md §12.
- **Playlists (6, 9):** row "Get songs from Apple copy" (All missing | Only new,
  `playlistGetNew`); a per-playlist baseline of the Apple copy (migration **v17**); Apple Music ▸
  Match the Apple Copy with a confirm and Undo; Import to Edit and multi-remove in one
  transaction; the dismissed-offer doc corrected. PLAYLISTS.md §12.
- **Data (7, 10, 13, 14):** sign-in syncs; another account (no overlap with the 100 oldest
  library ids) clears the library rows, storefront and sync stamps; a full pass only when Apple's
  count changed or weekly; unchanged rows are not rewritten; a 429 says Apple is busy; the token
  retries when the network comes back; a database that cannot open shows a message box
  (`db_open.rs`); every init runs through `boot()` with one "Something didn't load" toast and
  Restart (`app_restart`). DATA-ARCHITECTURE.md §5a/§5b, DB-HEALTH.md §7, DEBUGGING.md.
- **Lists (8, 15):** Sort / direction / column / ♥ filter keep the top row's song at the top;
  Group goes to the top. The first Escape closes the list's search, the second goes back. Card
  memory no longer rebuilds on a sync; arrow keys stay clear of sticky headers
  (`--lib-stuck-h`). LIBRARY-VIRTUALIZATION.md, CARD-MEMORY.md §11a, MOVABLE-ROWS.md §13.6.
- **Security (11, 12):** trust-on-first-use friend keys (friends.rs `friend_pin`, the worker
  refuses a watcher with another key). FRIENDS.md §19. The CSP and DPAPI plans are
  docs/ideas/SECRETS-AND-CSP.md, with five open forks.

**His calls after the batch:** an account change also clears the ♥ mirror and the Apple
playlist mirror (`apple-account-changed` redraws both); the offline first-run toast reads "No
connection to Apple Music yet. DeetsMusic will connect when you are back online." Committed in
seven groups and pushed (01bc394 … 00b6965).

**Performance pass (measured first, on `dev:built --hidden`):** built — play log indexes
(migration **v18**), the tray's volume by event (no 500 ms poll), Now Playing holds its writes
and the Glass scrub sheen pauses while the window is hidden (GPU 8.3 % → 1.8 % while playing,
equal to paused). Measured, not built — lazy card loading (≈40 ms parse of a 1,255 ms boot), the
tray window (2 MB in the shared renderer), sound.ts element sets (no growth). DEBUGGING.md §"The
2026-09-29 idle pass".

**Open, his forks:** the choices each agent made inside his decisions (listed in this session's
chat), the five forks in SECRETS-AND-CSP.md, a cap on the track store's transient map (and what
it may evict), and whether the 354 ms boot handler deserves a launch pass.

**His calls, later the same day:** no cap on the transient map (about 1 KB per Search song, about
1 MB on a heavy day, reset at each launch; an eviction rule that drops a song still in the queue
or history would show rows with no title). The launch pass was built: the entry "A faster
launch" above.

## 2026-09-28 — The music stopped at a song change

**His ask:** why did the music pause? Read from the live ring: a repair loop on one song MusicKit
will not hold ("Lawn", no catalog id, 155 songs ahead), a load that did not wait for a repair,
and a heal that skipped the failed song. QUEUE.md §The music stopped at a song change.

**His calls:** repair at a song change only when the difference is in the next 8 songs; retry a
license failure after a load once, quietly; retry the failed song once before the heal skips it.
Also fixed: a load waits for every reconcile.

**Built, NOT committed, NOT desk-tested.** The desk test is in the QUEUE.md section. Choices made
inside his picks: the song-change rule does not apply to edits (they still repair at any
distance); the license retry covers any load that ended in the last 3 s, not only the heal's;
heard = over 0.5 s of the entry's own item.

**Then the catalog heal (his calls: heal with the catalog copy; the id is play-only and answers
"in your library"; match title + artist, same album first, else within 3 s; no match = not
playable, searched again in 7 days).** Built, NOT committed, NOT desk-tested: `heal.rs`, schema
v16 `catalog_heal`, the pass after each sync, the backstop after each insert, the dimmed row.
QUEUE.md §A library song Apple sends with no play id; the desk test is there. Choices made
inside his picks: at most 50 searches per pass; only songs with no play id (an uploaded song is
left alone); the backstop heals once per id per session; a no-copy song leaves a clicked list as
an unreleased one does; the row reuses the unreleased dim, on line rows only.

**Then the live log.** He reported the break at "Not Always" after he added Chill (the Play Next of
25). The log file (not only the ring) held at least 13 broken song changes, 12:56–14:35, all with
the Lawn loop running, and none after he played lists without Lawn. One was silent for 5½ minutes
with no toast ("Need U" → "Water"). **His call:** check that a recovery load ends in sound
(`recoverLoad`, 4 s; once more, then the toast). Built.

**Claude's dev-app run** (results in QUEUE.md): Apple's fresh full sync gave Lawn, "Mom + Pop" and
"Fell In Love" catalog ids again; the heal found no copy for the 9 left; the dim, the list skip,
and 8 song changes on the Library passed clean. Apple's new ids for Lawn and "Mom + Pop" are
NOT_FOUND in MusicKit; the dead-id path fell back and Lawn played.

**A slip:** with a dev app up, the `deetsmusic` MCP answered the INSTALLED app (it took port 47825
first; the dev app got 47826). One volume call set his live volume to 3% for ~4 s; set back to 9%.
Drive a dev app with `deetsmusic --port 47826` and `webview-eval.mjs` only.

Committed and pushed on `visualz` at his word.

## 2026-09-28 — Play a web from the song playing

**His ask:** a Settings row: a web made from the song playing plays at once; a second row skips
that song when you already heard most of it.

**His calls:** the code decides which webs (a song seed that is the song playing, from every
start); the web replaces the queue, and a rule can change how (`webPlayMode`, no row); the skip
point is 75 %, and a rule can change it (`webSkipSeedAt`, no row); both rows on by default.

**Built and committed, NOT desk-tested:** `playIfSeedPlaying` in web.ts, four rule keys, two
Settings rows with the New badge, the agent specs, four Rulez While words. The first number rule
key, so the range row reads `ownSetting`. PLAYLIST-WEB.md §11; the desk test is §11.3. The
choices Claude made inside his picks are listed in §11.2 (a paused song counts; heard is read
when the web is made; Previous reaches a skipped seed).

## 2026-09-28 — Shots: marks, the change curve, A/B runs

**His ask:** the five tooling changes Claude proposed after the crossfade review, all of them,
"helps for A/B testing or options comparisons as well". **Built (uncommitted):** SHOTS.md §5f.
`src/marks.ts` (dev-only, on the TELEMETRY gate; release-check item 5 now also fails on
`__marks`; a plain `vite build` holds none), marks in frames.ts, dropdown.ts and appearance.ts;
in shots.mjs the page recorder, input-time anchors, the stall/late labels, the change curve and
`region`, `--tag`, `--vs`, `--set`, `--repeat`, `--noise`, the side-by-side PNG and compare.txt.

**Decided inside his ask:** the onset is 5 % of the way and the curve reads 96 px grey; red means
a stall over 25 ms or a long task (a 12 ms miss at 240 Hz is printed, not red); the noise limit is
35 % CPU with an 8 s wait, and a noisy shot is marked, never refused (bench.mjs refuses); `--vs`
labels are A, B, C…; a token change is inline style on `<html>`.

**Found on the way:** headless Edge at times sends its own 756×454 window as the frame; the
console file now says so and the curve reads only the page's box. Two faults of the first build,
fixed: a token set before `<html>` existed threw and stopped the seed; `%` in a label broke
ffmpeg's drawtext.

## 2026-09-28 — The theme crossfade strips; the panel leaves first

**His ask:** read the crossfade strips the last sitting left unread. Claude read the 40 real
frames after Enter in 5 skins (`shots/scratch/theme-pick`). Three findings: ~130 ms with no
change after Enter; the Compass as a ghost over the cards to ~+350 ms; the known grey middle.

**His calls:** the panel closes with its own exit before the snapshot; a hand pick eases out, a
rule's change keeps ease-in-out. **Built (uncommitted):** UX-COVERUPS.md §6c.2 (`look.ts`
`close` + `hand`, `appearance.ts` `panelExits`, two tokens, one CSS rule). **Decided inside
his calls:** `ease-out` (the plain keyword); the wait is 0.4 of `--pop-out`, then the exit is
ended (the first build waited the whole exit, and the probe showed Glass held 140 ms after
the Compass looked gone); a moment rule's `set` counts as a rule. **Found on the way:** the last
sitting's §6c.1 insert had split the §6c desk test; steps 5–6 are back in place.

**Open:** the ~100 ms snapshot stall between the Compass leaving and the colors moving (headless
numbers; his desk test says if it reads as a hitch). Nothing committed.

## 2026-09-28 — The motion review; the grow timing and the title menu

**His ask:** a full visual and motion review with the shots tooling: wins, opportunities, hard
problems. Claude read the 120 clips of `shots/motion/0.25.1/` and ran close-ups in the
scratchpad. The findings are SHOTS.md §5e.

**His pick:** the grow timing and the title menu first. **His calls:** the rows come in when
the clip looks open; the collapse is shorter on the same curve "if devices can support it and it
flows better"; "minimal to no jitter, everything must look intentional" (so no snap at the end).

**Built (uncommitted):** `--grow-rows-at` 0.4 and `--grow-collapse-dur` 0.24 s (skin.css base),
the timer in `growCard`, the collapse length (CARD-GROW.md §19). Found in the strips and fixed on
the way: on a collapse the covered card never faded (it snapped to 1), and in Midi a fading
covered card dropped to a squashed row at the bottom left. The title menu (layout.ts
`makePicker`) got `.pop`, `enterRows` on open and `dataset.frames`; its `fit()` now measures the
layout box, because the arrival's scale makes the menu's own rect smaller at open.

**Decided inside his calls (for his look):** the fraction 0.4 (the clip is ~88 % open there on
the pop ease); 0.24 s for the collapse; every title menu row enters (no cap of 12); the menu
grows from its top-left corner.

**Measured:** demo, first row +411 ms → +185 ms. The cost in headless Edge, Glass, A/B four
rounds each on a busy machine (47 % CPU): old 80/81/69/81 frames over the open, new 70/50/69 and
one run of 6 with a long task. The judge is WebView2 on `dev:built`: CARD-GROW.md §19.1 step 4.

**Tooling:** the motion set's `grow` clip now collapses with Escape (the zone click never did).

**Then, his asks:** fix the `drill` clip, then the theme crossfade. The `drill` clip now opens
Playlists in `prepare` and clicks a playlist row: a `slide push` line in every skin. **His
calls on the crossfade:** a hand theme pick crossfades (this reverses his 2026-09-27 call for
hand picks); the same 500 ms as a rule's; an agent's theme change keeps the cover. Built in
`look.ts` `paint()` (the `handPick` mark removed). Demo check: Compass Moonlight → Sepia gives
one `theme-fade` line per skin, 538–570 ms, no cover; a Press skin pick still covers. The strips
of that run were not read frame by frame (he called it a night). Desk test: UX-COVERUPS.md §6c.1.
Nothing committed.

## 2026-09-28 — Cruisin and Pro: recipes in Settings, a start pick (design only)

**His ask:** fold Rulez away for users who will never build a rule; let a beginner turn on an
effect instead. He named the two kinds of user *Cruisin* and *Pro*.

**His calls:** no mode (the app is the same for everyone); the recipes get a Settings section,
one switch each; a first install asks Cruisin or Pro, with a short description of each, and the
pick pre-sets settings (a starting point, not a mode), with a Settings row to pick again.

**Written:** RULEZ.md §16. Found while checking the code: the agent's `rules` verb cannot turn
a recipe on or off, so that is part of the build. Six forks are open (§16.4): where the pick is
asked (walk step or installer page), which pick equals today's defaults, what Pro sets, what
picking again does, where the section sits, and the two descriptions. Nothing built.

**Later the same sitting, his calls:** the Rulez card is offered only under Pro (the one gate);
the pick is a welcome screen before sign-in (ONBOARDING.md §4.6 gets one exception), and Pro
ends the walk after sign-in; switching to Cruisin keeps your rules running; Ctrl + Space finds
the Rulez card as usual. RULEZ.md §16.1 items 1 and 4–6. Still open: §16.4 forks 1–6.

**Then:** sprites on the screen, Cruisin = the defaults, Pro = his own settings ("everything
on", more styled), Recipes after Tips. The screen got its own doc, HOP-IN.md; the start-pick
parts of RULEZ.md §16 moved there. The Pro draft (HOP-IN.md §3) was read from the installed
app's saved settings (WebView localStorage `deets.settings`; the bridge was not answering):
45 values differ from the defaults, sorted into four groups.

**Then:** group A kept, with Fancy Glass and the Ocean light only on a graphics card; a Pro walk
of its own (the look, Rulez, a Discord offer); placeholder question *Why are you here?*; a small
picture per choice; the App Mode row at the top of Settings, above Tips; picking again shows a
confirm and an info icon whose list is read from the preset file. HOP-IN.md §1 items 4–11.

**Last:** the walk never switches to Max for the user; a Discord-running check is built so the
Discord stop shows only then; a picture click gives both a bigger picture and a demo link; the
§3 table gets a docs:check rule. HOP-IN.md §4. Left open (§5): the words, the Pro walk's order.

## 2026-09-28 — Shots made ready for an animation pass and for visual debugging (branch `visualz`)

**His ask:** a full visual design pass on animation; first get the shots ready for Claude to
review. Then: "assume this is for preparing shots but also for assisting debugging", and set
up the motion for surfaces that grow and shrink.

**Built (SHOTS.md §5a–§5c):**
- **Clips** in `scripts/shots.mjs` (SHOTS.md §10 step 3): a screencast → an ffmpeg concat
  list with the real frame durations → an MP4 at 60 fps, a poster, a **frame strip** (the motion
  window as one labeled PNG: how Claude reviews motion) and `.frames.json`.
- **The motion set**, `docs/guide/motion.json`: 24 clips (17 gestures, 7 surface changes) in
  moonlight × the 5 skins (a skin owns its motion). The first full run: 120 clips, no failure,
  in `shots/motion/0.25.1/`.
- **Debug tools:** a console file per shot (console lines, uncaught errors, probe answers,
  window resizes, each with its ms), the app's `[perf] frames` lines per gesture in the log and
  on the contact sheet, steps `probe`, `snap`, `rightclick`, `wheel`, `reload`, `resize`, and
  flags `--list`, `--out`, `--slow <n>`. A non-default list writes to
  `shots/<list>/<version>/`.
- **The runner is the window** (§5c): `"window": true` follows the app's own `set_size`
  through a new hook in `demo/shim.ts`; a `resize` step drags the size in steps. Frames of
  different sizes go on one top-left canvas.
- **Fixed on the way:** the runner read the look names from `theme.ts` / `skin.ts`, which moved
  to `look-ids.ts`; ffmpeg's `drawtext` needs the font by path on Windows; the demo had no
  `user_files_list` handler (a TypeError on every load, WEB-DEMO.md §14).

**Decided by Claude inside his choices** (for his look): the MP4 at 60 fps; the strip at 60 fps
over 1 s, 10 columns, unless a clip names its own; a 300 ms still lead-in; moonlight as the one
theme of the motion set; the Compass as the way a surface clip picks a surface; drags of
12 steps over 1.5 s (headless Edge paints no faster step); the desktop color behind a small
window (#16161a, a runner constant, not an app token).

**Found, for him (not fixed here):**
- **Next before the first Play does nothing in the demo:** MusicKit has no queue until the
  first play. The same path is in the real app (`nextTrack`); not checked there yet (§5b).
- **A surface change has no motion of its own:** the layout changes in one frame, then the
  window takes its size; Enter → Max costs ~300 ms press→paint; on a drag, the flip frame shows
  the new cards before their content (§5c).
- The grown Home card is empty for ~400 ms before its rows arrive (the `grow` clip, glass).

**Committed** `4406dc9`. Then he asked what the three findings would feel like to a user:
- **Next / Previous before the first Play** was real in the app: `nextTrack` / `prevTrack`
  asked an empty MusicKit to skip, on every launch (`restoreQueue: "song"`), from every Next
  (button, tray, media keys, Compass, agent, Rulez). The live log had one on 2026-09-26, 4.2 s
  after launch. **His call: stay paused, as Apple Music does. Built:** `src/idle-skip.ts` (the
  rule, 5 tests) and `skipWhileIdle` in `player.ts`. Checked in the demo with a scratch shots
  list. Decided inside his call: Previous past 3 s of a saved spot restarts the song (MusicKit's
  own line); Next at the end starts a new lap under repeat all; no play intent (Ocean stays
  still); a saved spot clears on any move. Desk test: QUEUE.md § Next and Previous before the
  first Play.
- **The surface change** (no motion; the layout switches before the window resizes, so the
  real app likely shows the new layout squeezed or stretched for some frames) and **the empty
  grown card** (by design, CARD-GROW.md §13a) go to the motion review.

**Then, his ask: a shorter targeted clip, "and a scratchpad". Built (SHOTS.md §5d):**
`--scratch <name>` (a starter list in `shots/scratch/`, then the same command runs it),
`"frames": N` on a step (the next N real paints as files and one labeled PNG, gaps over 25 ms
in red), `--raw`, `SHOTS_DEBUG=1`. Learned on the way: the screencast delivers frames late (a
365 ms gap against a 96 ms `[perf] input`), so latency is read from `[perf] input`; clip frames
are 1× and `maxWidth` on the screencast captures Edge's own 756×454 window instead; an odd frame
width must be padded up for ffmpeg. **Its first find:** the card title menu has no arrival
motion (no `.pop`, no `enterRows`, no `dataset.frames`) — for the motion review.

**Next:** his hand test of the skip fix; the review itself, clip by clip in
`shots/motion/0.25.1/index.html`, then the motion forks for him.

## 2026-09-27 night → 09-28 — 0.25.1 published; the uninstall removes start with Windows (branch `main`)

- **0.25.1 live** (`1b23fd5`, his hand test, "Tested, publish it"). He picked 0.25.1 over
  0.26.0. The log row is RELEASE.md §0a.
- **His question:** is start with Windows kept across updates? Yes. The installer never
  touches the Run value, and an update keeps the path. Found on the way: an uninstall left the
  value too, a login entry for an exe that is gone.
- **Built, his yes:** `NSIS_HOOK_POSTUNINSTALL` in `src-tauri/nsis/hooks.nsh` removes the value,
  but not on `/UPDATE` and only when the value points into this `$INSTDIR`. Checked by compiling
  a copy of the generated `installer.nsi` with the uninstaller signing blanked (no errors, no
  warnings). The desk test is RELEASE.md §3; it needs the next real build. The old uninstallers
  in the field do not have the hook.

## 2026-09-27, later still — The hand tests Claude could reach; the tray on CDP (branch `rules-rulez`)

His ask: run the four open hand tests an agent can reach, and a dev-only tool for the tray.
- **The tray tool:** in dev, the tray window gets the main window's browser arguments
  (`dev-app.mjs`), so WebView2 puts it in the same process and on the same CDP port;
  `webview-eval.mjs --tray` reaches it. No Rust change. B2 passed with it.
- **Results** (DESK-TESTS.md §5, the late-night table): the network-drop resume passed
  (`resumeOnPlay {at: 65, used: true}`); the crossfade's step 2 passed on Ocean and Glass (the
  loops' clock held through the fade and went on from the same point); the narrow Diary card
  passed steps 1, 2, 3, 5, 6. Not reached: the HomePod chime (his live app held the speaker, not
  taken over) and the Press record mid-song (the fade came in the song-load gap).
- Also in this stretch: the Album light hint now says it costs more without a graphics card
  (his call after the re-bench), and `main` was fast-forwarded to `rules-rulez`.
- Put back: the dev window 1100×950, own theme Black & Yellow, own skin Ocean, the record Off,
  the look schedule on Sunrise and sunset, Restore on launch = Last song.

## 2026-09-27, late night — Two desk-test findings fixed: list-keys refocus, `dev:fresh` seed (branch `rules-rulez`)

His call: fix both findings of the night run, without disturbing the other session's bench.
- **list-keys.ts:** the refocus fix never ran (WebView2 fires no `focusout` on a removed
  element). Now a key arms a `MutationObserver`; `pickRefocus` (pure, 5 tests in
  `tests/list-keys.test.ts`) picks the row. The re-test found a second bug: a list still
  watching took the ring from another card's redraw; a key outside the list now stops the
  watch. COMPASS.md §5a steps 8–10 pass.
- **`dev:fresh`:** `dev-app.mjs` sets `DEETS_NO_SEED`, and lib.rs skips the dev seed from the
  installed app, so the first run is signed out on the tour's step 1 (ONBOARDING.md §5).
- The tools the run used are now in DESK-TESTS.md §1. A test script's click on the Diary's
  playing-album box made an Autobahn entry; it was deleted. The dev profile was backed up and
  restored around the `dev:fresh` test.
- **The Rulez condition block** ("Charging" + "s on battery"): `leafParts` gives the card the
  parts, so nothing cuts a phrase. His ask: no grammar the next word must know about. The audit
  found five copies of "lower the first letter"; one `lowerFirst` replaces them and keeps names
  ("AirPlay", "EQ"). A test fails when a Do word has no SAYS verb. Rules: RULEZ.md §6.5. Two
  format dependencies left for §15 (a recipe part's title after `": "`, the `plain` value list).
  Checked by unit tests only; his look is in HANDOFF.
- **The two §18a forks, his calls:** a hand change keeps setting the whole rule aside ("feels
  more intuitive if the rule sticks together"); a Settings row shows the value in force
  (`inForce`, settings-card.ts). Desk-tested on the dev app with Battery saver and a faked
  unplug. RULES.md §18a.

## 2026-09-27, night, later — The cap measured; the scrubber floats; the playback layouts (branch `rules-rulez`)

The entry below said the progress bar needed no cap. Wrong: the Fancy scrubber's float animates
on every progress bar while music plays, and the heave cap alone moved nothing (31 → 29 %).
Stepped too, on Ocean, Glass and Cyber (`ambient.ts`). His "run the layout trace" found the
page's own cost: the Sound button rebuilt its icon and hint on every Equalizer status, and the
time labels rewrote the same text; both now write only on a change. Ocean during playback,
before → after: GPU process 30.4 → 5.9 %, page main thread 15.3 → 3.0 %, layouts 61 → 4 in
4 s ([OCEAN.md](features/OCEAN.md) §6, [DEBUGGING.md](ops/DEBUGGING.md) §The 2026-09-27 load
pass). Desk test open: OCEAN.md §6, steps 1–4.

## 2026-09-27, night — CPU / GPU load: no balancing; the Ocean heave capped (branch `rules-rulez`)

His ask: are CPU thread balancing or GPU load balancing worth it, given the logged numbers?
Answer: no, at this size. The main thread has room, the DB shows no contention, and one GPU
process draws for the whole WebView2 ([DEBUGGING.md](ops/DEBUGGING.md) §The 2026-09-27 load
pass). The measurement found a different cost: Ocean with music used 31 % GPU-process CPU
against 8 % without, because the heave's transition is re-aimed every 300 ms and ran at the
display rate. His call: "cap all three at ambient fps as long as it doesn't have a significant
visual effect". Built: the heave, the neon pulse and the glow pulse ease on a stepped `linear()`
copy of their curve ([OCEAN.md](features/OCEAN.md) §6, `src/stepped-ease.ts` + its test). The
progress bar needed no cap; its per-report layout is the next trace. Memory: the "1 GB" was a
working-set sum; the live app's private working set is 333 MB (DEBUGGING.md §Which memory number
to quote). No leak seen; a 5-minute sampler runs on the live app. **Open:** the bench after the
cap, the playback layout trace, the hour's memory trend. The dev app was shared with the
wrap-up session by message (DEBUGGING.md, two sessions, one dev app).

## 2026-09-27, night — The rest of the agent desk tests (branch `rules-rulez`)

His ask: what is left to close the branch, which hand tests Claude can reach, then run those
and skip what already passed. His yes covered `dev:fresh`, `dev:built`, a Windows theme flip and
a Diary write. Results: [DESK-TESTS.md §5](ops/DESK-TESTS.md), the night run — *12 pass (one
faked) · 1 fail · 4 unreachable or not forceable · 3 left out as retests.* Three findings, none
fixed: the A1 focus fix never runs (WebView2 fires no `focusout` on a removed element);
`dev:fresh` cannot be signed out while the installed app is signed in (lib.rs seeds the token);
the Ocean album light costs about a fifth of the frame rate without a GPU. Put back: the dev
data from a backup, Windows dark mode, the look schedule, Restore on launch, `quickSeen`, the
second app's sharing. Four bench rows went into `scripts/perf-history.csv`. No code changed.

## 2026-09-27, late evening — Desk tests run by Claude (branch `rules-rulez`)

His ask: run the §18a desk test and every open desk test Claude can reach. On the dev app
(`localhost:1420`) through the UI, a second dev app for the Friends rows, and a local rooms
worker for the room code (the dev app's `roomsUrl` is `127.0.0.1:8787`). Results:
[DESK-TESTS.md §5](ops/DESK-TESTS.md) — *11 pass · 1 fail · 5 blocked · 1 skipped · 8
owner-only, untouched.* §18a passes; its three forks and one old bug are in
[RULES.md §18a](architecture/RULES.md). The one fail is A1: an Enter or Escape that redraws a
list drops the focus to `<body>`. B3, B12, B13 wait for his yes to `dev:fresh` (it wipes the dev
sign-in); B15 for a `dev:built` restart. Everything made for the tests was removed; settings
match the start except `quickSeen` gaining `all`. The clipboard now holds a Diary Export, not
his screenshot. No code changed.

## 2026-09-27, evening — Rules: eight more rule keys, Battery saver, Focus (branch `rules-rulez`)

His question: which features use the rules engine, and which could. Answer: about 16 use it;
seven more could (Rooms, Suggest Less, the New shelf, Song of the Day, a ♥ event, the tray,
the notices). He chose option 1, the rule keys first, and my recommendation on all five forks.
Built: eight keys, the recipe Battery saver, two new parts for Focus, the Rulez words, one fix
to the room code on your friend box, `tests/rule-keys.test.ts`. The network keys were dropped
at the check (`dataSaver` is never true on Windows). Record and desk test:
[RULES.md §18a](architecture/RULES.md). Not committed.

## 2026-09-27, 17:40 — Layout: the consistency review folded in (branch `rules-rulez`)

The consistency session's review came after the 17:20 commit; LAYOUT.md §11 holds it, each
claim checked against the code. One claim was half wrong: ♥ and Add to Library DO have Compass
rows (the typed `favorite` / `add` commands), just not `actions()` rows. His calls on its five
forks: the two rows go in **Settings › Window**, not a new Layout section; the pill says
**On · Faded · Hidden**; the **Grow button is off the list** (Grow cards is its switch);
**Home's Refresh is on it**, with a *Refresh Home* Compass row; **Reset row order clears the
artist order too** and says so. The list stays at 20 buttons. Nothing is built.

## 2026-09-27, 17:20 — Layout: the artist view order and button states, designed (branch `rules-rulez`)

His ask: use the rules engine to reorder the parts of a view (the artist drill-down) and to
turn buttons off and on, very granular. Designed on paper; nothing is built. The design is
[LAYOUT.md](features/LAYOUT.md).
- His calls: the feature first, and rules change it by condition. It lives in a new Settings
  section, **Layout**, so basic users never meet it. A button is Shown, Faded or Hidden; an
  artist-view shelf is Shown or Hidden. Artist view only; the hero stays fixed. A fixed list of
  buttons, and a button goes on it only if a Compass row does the same thing (the Compass button
  never hides). Each part is its own rule target (`part:<id>`), so two rules on two buttons
  both apply. A state change on screen fades. Mute and AirPlay get one line per place.
  Play / Pause is on the list. Library › Refresh is added, with a new *Refresh library*
  Compass row.
- The list (LAYOUT.md §6) was checked against `actions()` / `places()` in compass.ts and the
  hint ledger: 20 buttons on it (7 title bar, 11 Now Playing, 2 cards), Refresh included.
- The Rulez words for it ("Shuffle is Hidden") go into the custom-rules pass (RULEZ.md §15).
- The consistency session (App consistency and documentation gaps) was asked to review the
  design; it had not answered at the commit. Fold its notes into LAYOUT.md before the build.
- Decided inside his choices, for his review: the key `partStates`, the scope `artist.parts`,
  the part ids, the pill words, the Faded hint text, `--part-fade-dur` = `--dur-med`, the
  Compass row's title (LAYOUT.md §9).

## 2026-09-28, early — The list-keys fail from the run, fixed in the primitive (branch `rules-rulez`, uncommitted)

**The run's one fail** (DESK-TESTS.md §5 A1, the other session): an Enter or Escape that
redraws a list dropped the focus to `<body>` — Rulez open / fold, a Diary entry opened and
left, Rewind after its menu — and a keyboard user's next key did nothing.

**Fixed where all three share it** (list-keys.ts): on `focusout` from a row after a key, once
the redraw settles, the focus goes to the row with the same key (`data-id` / `data-idx` /
`data-entry` / `data-song-i` / `data-pick`), else the same index; never after a pointer press.
Also from the row: the Diary picker's ↓ reaches its first result; Escape from an entry rings
the tile just left (diary-card.ts `back`, by id); Rulez › Logs scrolls by arrow (no rows: the
key passes). The re-test is COMPASS.md §5a steps 8–10 and DESK-TESTS.md row A1b. `tsc`,
`vite build`, tests and `docs:check` clean. The run's other findings are folded into HANDOFF
› Open now (A6 clipboard, B1 installed CLI, the blocked rows).

## 2026-09-28, early — Checks 7, 27 and 28; the picture check designed (branch `rules-rulez`, uncommitted)

**His ask.** "Add checks 1, 2 and 3, then doc the picture check", and: when do the checks
actually apply?

**Built** (`scripts/docs-check.mjs`, DOCS-ORG.md §8):
- **27** — a feature sheet restyles a class `styles.css` declares only when `SHEET_REDECLARES`
  names it with a reason (the three cases today: `qcard.css` `.qrow` / `.qnow`, `diary.css` and
  `settings.css` `.panel__body`, `settings.css` `.set__section`).
- **28** — no raw length, time or color in a component rule. Hairlines (0, 0.5, 1 px), unit
  constants (0s, 1s), a data URL's own numbers, and black / white (the mask idiom) pass; a line
  that must stay raw carries `/* raw: why */`. Its first run found 25 lines the pixel pass had
  left: nine are SVG or viewBox units and now say so; the rest became tokens
  (`--room-away-dur`, `--room-fig-stagger`, `--search-pulse-dur`, `--scrub-flicker-dur`,
  `--scrub-lens-glint-blur`, `--scrub-lens-shadow-blur`, `--rulez-block-line`) or dropped a raw
  fallback (`walk.css`, `--hint-shift`). The canvas scrim's black and the context menu's clamp
  (which mirrors `PAD` in context-menu.ts) are marked raw with the reason.
- **7** — a code name SETTINGS.md or AGENT.md puts in backticks exists in the code. First run:
  `applyLook` (now `pickLook`) and `exportItem` (now `appleMusicItem`), both corrected.

**Designed:** the picture check, SHOTS.md §12 — `npm run shots:diff` compares each shot with
a committed baseline in the browser through a canvas (no dependency), fails over a threshold,
writes the three pictures per failure; runs by hand and in the release check, never in the
hook. Its forks are listed for him. Build it with the clips.

**When the checks run** is now written down in DOCS-ORG.md §8: by hand, on push through the
hook `npm install` installs, and in `npm run release`, which fails on a fact from 2026-09-28.

## 2026-09-27, night — Three small cleanups, and the styles.css split written up (branch `rules-rulez`, uncommitted)

**His ask.** "Do the three": the raw NUL bytes, the checker's own table, the copied menu
tables. Before that: a note on splitting `styles.css`, with whether it would drift more than
it helps.

- **NUL bytes → `\0` escapes.** `sleep.ts` (the song-change key, two) and `friends.ts` (the
  home key, one) held literal NUL bytes as separators; `grep` read the files as binary and an
  editor could mangle them. The runtime strings are the same.
- **DOCS-ORG.md §8** now says which checks the script holds (1–5, 11, 18–26) and which rows
  are the design only (6–10, 17). It had read as if all ran, and a line cited check 7 as a
  fact.
- **ONBOARDING.md §2** points at CONTEXT-MENUS.md §3 for the media menus instead of copying
  the rows; the per-card exceptions stay. The copy drifted once (Shuffle, Add to Diary,
  Favorite were missing), and the test now holds the order.
- **UI-ARCHITECTURE.md §4c** — splitting `styles.css`: what it would help, the two ways it
  drifts (the families fork; 191 classes declared in more than one place ride the file's
  order), and the verdict: only with the "shared class stays in the base" rule and a check 27
  that holds it, one card per sitting, verified by Shots. His fork.

## 2026-09-27, night — The pixel pass on styles.css (branch `rules-rulez`, uncommitted)

**His ask.** Item 4 of the "tight and thorough" list: the raw px values in `styles.css`, the
one stylesheet that had them (68 by the survey's count, 0 in every other file).

**Routed to tokens** (skin.css base block, so every skin can retune them; `npm run tokens`
regenerated TOKENS.md): `--space-half` (2 px: a chip's vertical padding, a tight gap),
`--caret-size` (the 8 px chevron on a pill, a shelf fold, a column arrow), `--radius-round`
(999 px: the busy dot, the artist tile, the scrub track and fill), `--lib-pop-dir-size`,
`--flyout-ring-w` + `--flyout-account-w` + `--spinner-w`, the search card's four
(`--search-artist-w`, `--search-artist-art`, `--search-song-col-w`, `--search-busy-size`),
the scrubber's five (`--scrub-bob-amp`, `--scrub-lens-ring-w`, `--scrub-glow-min/max/held`),
the ocean bob amplitudes (`--ocean-bob-amp-far/mid/near`), `--sand-tile`, `--friend-art-inset`.

**Left raw, each with a comment saying why:** SVG user units (the sleep dial's 100 100
origin in a 200-unit viewBox, the shuffle glyph's 12 12, the storm's `--storm-x` in a
stretched viewBox) and the 0 / 0.5 / 1 px hairlines. Nothing should have moved a pixel: every
token holds the value the rule had.

## 2026-09-27, night — Checks 20–26, the desk-test runbook, the media-menu tests, one `err` (branch `rules-rulez`, uncommitted)

**His ask.** Turn the survey's greps into `docs:check` checks; organize the open desk tests so
an Opus agent can run them in another session; then the rest of the "tight and thorough" list
but the user guide.

**The checks** (`scripts/docs-check.mjs`, DOCS-ORG.md §8): 20 settings keys (a spec or an
AGENT.md reason, and a SETTINGS.md row), 21 toast sites, 22 literal hover hints, 23 scrollers,
24 right-click listeners, 25 boxes placed by hand (`PLACERS`, a reason per line), 26 list keys
on every card (`NO_LIST_CARDS`). Facts: they fail the build. The first run found 19 more
facts than the survey had: 17 hints (the theme, skin and surface lines in index.html, the
Sound panel's arrows), `onboardingStep`, and `qcard.ts` off the menus ledger — all ledgered
now (ONBOARDING.md §1, CONTEXT-MENUS.md § Where the listeners are, AGENT.md).

**The runbook** (`docs/ops/DESK-TESTS.md`): the prompt to give the agent (§0), the setup
and the rules (§1–§2; through the UI over CDP, never the modules; a fail is a finding), the
list of twenty open tests with who can run each (§3: 14 agent, 6 owner), the two small scripts
that had no doc (§4), the results table (§5).

**The tests** (`tests/media-menu.test.ts`, 14 tests): the row order of every media type, the
own / away / lead groups, the Friends box's shape, the playing song's missing Play group, an
unresolved row, an unreleased song, the here / inArtist / inDiary cuts, a New tile's missing
Pin. The stub map is `tests/stubs/menu-deps.ts`: the test's own resolve hook points every
heavy import of media-menu.ts at it (the player, MusicKit, the row modules), so the test
reads media-menu's ORDER rule and nothing else. 120 tests pass.

**One `err`.** `errorOf(tag)` in dom.ts; home-card, pins, sotd and media-menu take it.

## 2026-09-27, night — The Sort / View pop on the dropdown primitive (branch `rules-rulez`, uncommitted)

**His ask.** "Do the sort/view pop rebuild on makeDropdown."

**Built.** collection-card.ts: one `.lib-pop.pop` panel per kind, made once on `<body>`;
`wirePops(pane)` binds a `makeDropdown` handle to the live pill (root = the pill's `.lib-ctrl`
wrap, so hover mode has a region) after every head render (`settleHead`, the old
`restoreSearch` plus the re-bind) and on a pane slide; a kept head keeps its handle. `onOpen`
fills the panel from the frame, places it (`placePop`: the panel's margin as the gap,
`--panel-edge-gap` as the pad, `data-above` when it flips), moves the focus in from the
keyboard, and `enterRows` the choices. The pop's own keyboard (`onPopKey`) is unchanged. Gone:
`openPop`, `closePop`, `popEl` / `popAnchor` / `popCleanup`, `data-popbody`, and the card's
document click listener (the primitive owns the click away). Scroll and resize still close an
open pop. CSS: `--pop-origin: top left`, `margin-top: var(--space-1)`, `[data-above]` →
bottom left. card-grow's Escape guard reads `.lib-pop:not([hidden])` now that the panel
persists.

**The primitive.** `dropdown.ts` `destroy()` removes the root, trigger and panel listeners
and clears the grace timer. Before, a panel that outlived its handle kept every old handle's
hover listeners (each `open()` of a dead handle, bound to a pill that was gone). Every other
caller destroys its panel with its host, so nothing else changes.

**Checks.** `tsc`, `vite build`, `npm test`, `docs:check`. His desk test is UI-ARCHITECTURE.md
§4a Toolbar (ten steps; step 4 is hover mode, step 10 is the no-doubles check).

## 2026-09-27, late evening — The Friends box takes the song builder (branch `rules-rulez`, uncommitted)

**His ask.** "Do the friends song menu with the builder."

**Built.** `menuFor` in friends-panel.ts calls `songMenu` with the friend's rows as `own`
(Invite to my room · Copy their code · Rename) and Remove as `away`. The song is your library's
copy when you have it, else a Track built from the presence (title, artist, album, cover) —
`trackOf`; `catalog: true` puts it in the transient store on a play, as a Search result. A
friend off line or playing nothing gets the friend rows alone, as before. Two imports gone
(`goToAlbumItem`, `playContext`). CONTEXT-MENUS.md §5 has the row and the why; §8 step 11 is
the desk test (two dev apps); FRIENDS.md step 9 and ONBOARDING.md §2 corrected.

## 2026-09-27, late evening — The hover-hint rows reach the agent (branch `rules-rulez`, uncommitted)

**His ask.** "Fix the settings row piece" — the rows the survey said had no agent spec.

**The survey overcounted.** The four open sizes always had a spec (`storeSize`, `kind: "size"`;
the grep looked for the literal key and missed `SIZE_KEYS[slot]`). Home › Hiding lasts is left
out on purpose (a hide is the user's own gesture, the Home comment in agent-settings.ts), and
the room name is text, which the route has no kind for (the Rooms comment). That leaves the
three hover-hint rows: no spec, no reason, no gate.

**Built.** `hoverHints` (toggle), `hoverHintDelay` (A moment · A pause · A while) and
`hoverSongNames` (Always · Cut off · Never) in `SPECS`, section *Menus, hints and notices*,
with the card's own labels. AGENT.md's exception table now records the two left-out reasons
and the three new rows. Desk test: `deetsmusic settings get` lists the three under Menus,
hints and notices; `settings set hoverHintDelay slow` moves the card's pill (Ask shows the
toast first); a hover then waits the long delay.

## 2026-09-27, late evening — Two scrollers get the app bar; the Sort / View pop's reason found (branch `rules-rulez`, uncommitted)

**His ask.** The five scrollers from the survey, and the Sort / View pop, "though there's a
reason we left it as such".

**The survey was wrong on three of the five.** Its grep read `src/*.ts` only. `.quick__panel`,
`.room__panel` and `.compass` carry `app-scroll` in `index.html` and always did. The two real
misses got the class in settings-card.ts: `.set__menu` (a long menu, Sleep at) and
`.set__preview` (the App log preview). HANDOFF's list is corrected in place.

**The pop's reason.** UI-ARCHITECTURE.md §4a Toolbar: the pop portals to `<body>` because the
pane's transform traps `position: fixed`, and it stays open across picks (a tweak panel).
So it is not "one that predates the rule"; CLAUDE.md item 13 and SURFACES-AND-CARDS.md §5
step 8 now say why. Nothing built on it: the fork is his (HANDOFF › Open now).

## 2026-09-27, late evening — List keys on Rewind, Diary and Rulez (branch `rules-rulez`, uncommitted)

**His ask.** Close the first gap from the survey: the three cards outside the collection
engine had no arrow keys.

**Built.** Each card adopts `wireListKeys` (list-keys.ts) with its own rows; the card's own
click and right-click handlers do the work. Rewind: every `[data-idx]` row, `activate: false`
(a plain click does nothing there, so Enter does nothing; the Menu key opens the menu). Diary:
tiles, picker results and song rows; its own Enter branch is gone (the primitive does it);
Escape in an entry is Back. Rulez: every rule; `onClick` reads a synthetic click on the rule
element as a press on its bar, so Enter opens a rule of yours or a recipe and does nothing on a
locked one; Escape folds the open rule. One CSS line gives `.rulez__rule` the inset focus ring.
COMPASS.md §5 corrected (it named Rewind as an engine card) and §5a holds the desk test.

**Checks.** `tsc`, `vite build`, `docs:check` clean. Not run in the app: his desk test is
COMPASS.md §5a.

## 2026-09-27, evening — The consistency survey: a new-card recipe, five checklist items, six doc corrections (branch `rules-rulez`)

**His ask.** The app grew shared systems fast (menus, hover boxes, the rules engine); which
users bypass one, and where would a future agent miss a system? Then: the recipe and the
checklist first, then the doc corrections.

**Read, not guessed.** Every `contextmenu` listener against `media-menu.ts`; every scroller
against the `app-scroll` list; every `title` against the ONBOARDING ledger; every `toast()` file
against TOASTS.md §5; every `Settings` key against `agent-settings.ts`, SETTINGS.md and
AGENT.md; `wireListKeys`, `row-pick`, `row-drag`, `snapshot()` per card; the three popover
primitives and their users; raw px per stylesheet.

**Written.**
- SURFACES-AND-CARDS.md §5 — *Adding a card*: the eight systems, and the who-adopts-what table.
  The generated `cards/` copy is refreshed.
- CLAUDE.md — checklist item 0 (a new card → §5) and items 11 (right-click through the
  builder), 12 (keys, picks, drags), 13 (three popovers, never a fourth), 14 (card memory);
  the SEARCH-FIELDS index line now says designed, not built.
- SETTINGS.md — the eight keys its own text claimed were all there: `shareActivityApp`,
  `friendsListenAlong`, `friendsRoomInvite`, `homeApple`, `playlistAutoRefresh`, `pinNewAct`
  in §3; `quickSeen`, `friendsUrl` / `roomsUrl`, `rules` in §3a.
- AGENT.md § Which settings — two rows: the six rows with no spec and no recorded reason (his
  fork), and the app-written keys that are state, not preferences.
- ONBOARDING.md — §2's album and playlist lines now match CONTEXT-MENUS.md §3.2 / §3.4
  (Shuffle, Add to Diary, Favorite, Add to Library were missing); ten hints added to §1.
- TOASTS.md §5 — the agent-set line and Home's Hide + Undo.
- HANDOFF.md › Open now — the seven things found and left as they are.

**Not done, on purpose.** No code changed. The gaps are listed in HANDOFF for his call.

## 2026-09-27, 17:10 — Dracula played twice: the dead-next heal's re-window (branch `rules-rulez`)

His complaint, read from the LIVE app (port 47826, its log, its db; the MCP tools had answered
the dev app on 47825). Twice today on live (02:55 "BLUE", 16:56 "Dracula"): MusicKit ended a
song without starting the next (the `bank:false` heal shape, both songs live), the heal
re-windowed onto the next song alone, **no grow ran** for the whole song (no `player:topUp`), and
at its end MusicKit started index 0 again. He pressed Next 4.7 s into the second Dracula.
Cause read from the code: in the `ended` state `isPlaying` is false, so the load skips its
pause and nothing resets MusicKit's position; the healed song plays with no now-playing index,
and both grows and the reconcile exit silently on `np < 0`. Built, his call, both:
1. `healDeadNext` and the window-dry branch load with `stopFirst` (the station break-out's fix).
2. `player:topUpSkip {why: noIndex | inFlight}` and `player:reconcileSkip` log the abnormal exits.
QUEUE.md § The healed song played twice; DEBUGGING.md's advance recipe names the new line.
**Desk test open:** it needs a real failed advance on live; the doc section says what to watch.

## 2026-09-27, 15:30 — A theme change without the cover: measured, not built (branch `rules-rulez`)

His ask: can a rule's theme change morph the colors in place instead of running the cover
(`appearance.ts`)? Live Theming changes the theme per song, so today every song fades the cards
out and raises them again. Nothing is built; the forks are his.
- DEBUGGING.md: the "Skin switch … NOT fixed" bullet now says the windowing fixed it. I quoted
  its pre-windowing 23k-node numbers as today's cost before I found the fix three bullets lower.
- Measured on `dev:built`, Max, 244 Hz, RX 6700 XT, 2,330 nodes, Lilac ↔ Moonlight, 2–3 passes.
  The attribute was flipped at run time with injected styles (no file changes); the probe is in
  the session scratchpad. fps over the 1 s after the flip (the cover: 2.6 s):

  | skin | snap | morph (`@property` roles, 400 ms) | crossfade (View Transition, 400 ms) | cover (today) |
  |---|---|---|---|---|
  | Cyber | 205 | 122 | 186 | 206 |
  | Press | 176 | 95 | 161 | 213 |
  | Glass | 174 | 118 | 163 | 199 |
  | Ocean | 131 | 54 | 107 | 171 |

  - One flip costs ~40–50 ms to the 2nd frame on every skin (style ≤ 19 ms, the rest paint and a
    27 ms rAF). The crossfade adds ~10–15 ms for the snapshot, then runs on the GPU.
  - The morph restyles and repaints every frame: +~325 ms of page work per change on Cyber,
    46 ms style passes, and ~20 fps during the 400 ms. On Ocean, 54 fps over the window.
  - The cover hides its flip under an opaque veil, so it scores well here, but it takes ~2.6 s and
    raises the cards.
- His question: a 1 s morph? No: the morph's cost is per frame (a full restyle + repaint), so a
  longer morph is a longer stretch at ~20 fps. Then the crossfade by length, counted on the
  COMPOSITOR (`Display::DrawAndSwap` between user-timing marks; scratch `fade-trace.mjs`), since
  the page's rAF undercounts a composited fade:
  - Control, a plain full-window opacity animation: ~80% of frames drawn, gaps 20–30 ms spread
    evenly. That is this machine's floor at 244 Hz, not a cost of the fade.
  - Cyber, Press, Glass: 75–95% drawn at every length (1000 → 150 ms), worst gap 12–30 ms, the
    same as the control. Ocean: ~55%, worst ~30 ms (the sea layers). Freeze before the fade:
    41–70 ms at every length. So the length is not limited by cost.
  - A 3 s fade on Ocean, pictured at mid-fade: the still old sea and the live new sea show as
    doubled waves (the ghost), and light ↔ dark text is at its lowest contrast at the midpoint.
    Both grow with the length.
- Found in passing: on a new song `readCover` clears the cover color at once but fires its seam
  only when the palette lands (rules-facts.ts); `checkOnce` reads every fact on any seam.
  **Play test (his OK):** Casio → Blue Train → Everybody Loves the Sunshine → Sunshine, Next
  pressed in the app, 2% volume. The attribute changed once per song, 450–600 ms after Next.
  But diag #247: on the third song the `playing` seam fired in the gap, "dark cool covers"
  ended (theme back to his pick, Lilac), and 92 ms later #253 "light cool covers" set Lilac.
  So the double change is real; it hid because his pick was the next theme. UX-COVERUPS.md §6c.
- His calls: rules only (hand, agent and skin changes keep the cover); Animate look changes
  controls it; 500 ms. Written as UX-COVERUPS.md §6c. Open: crossfade or sweep; the moving
  parts; the fix for the double change.
- Crossfade against sweep, 500 ms, compositor fps (median of 3), Press / Cyber / Glass / Ocean:

  | GPU | crossfade | hard sweep (`clip-path`) | soft sweep (mask) |
  |---|---|---|---|
  | RX 6700 XT | same as a plain fade; processor time within noise of a snap | same | same |
  | `--gpu=slow` | 233 / 216 / 199 / 192 | 149 / 171 / 108 / 65 | 136 / 157 / 83 / 57, page time ×2 |
  | `--gpu=off` | 18 / 14 / 8 / 9 | 21 / 14 / 6 / 8 | 18 / 13 / 7 / 8 |

- The dev app was restarted as a plain `dev:app` at the end.
- His calls, then BUILT: crossfade; the moving parts never show twice (the record in its own
  group; the background loops hold still — his pick at a fork I found while building: a part
  in its own group is drawn above the cards); keep the last cover's color; the recipe says it
  works best with a GPU. Files: look.ts, appearance.ts, styles.css, skin.css (+ TOKENS.md),
  rules-facts.ts, rules-recipes.ts. `npm run check` passes. Claude's run with music: one fade
  per song, no cover, no rule ending between songs; a hand pick still runs the cover.
  UX-COVERUPS.md §6c has the as-built notes and his desk test.

## 2026-09-27, 14:30 — A network drop in a song, quieter (branch `rules-rulez`)

His ask: make a drop less visible. Windows logged no network change at 13:51, so the PC stayed
on line; the break was farther out and short. The app waited 5 min to check again.

- His calls: fast rechecks (2, 5, 10, 20, 30 s, then 60 s); the toast after 5 s without
  recovery; the player shows paused, as today.
- Built: `apple-health.ts` (`quietDrop`, `fastRecheck`, "working again" only after a seen
  toast), `player.ts` (`onDrop`: drop = `loadSegmentError` in a queue song; a live first check;
  resume at once when it passes; `resumeDropped` confirms the resume; `seekOnceStarted`),
  `apple.rs` `apple_check` (`live`; a fresh check after "unreachable" always goes out),
  `apple_calls.rs` `apple_force_offline` (dev only). TOASTS.md §5, APPLE-CALLS.md §6.
- Desk test run by Claude on the dev app (his ask): the webview cut with CDP offline + cache off
  and a seek outside the buffer (MusicKit had the whole song buffered in 4 s, so a cut alone
  did nothing), the Rust check cut with `apple_force_offline`. Scripts in the session scratchpad.
  - 2 s drop, 3 runs: no toast; the song went on at its spot 2.4 s after the drop. PASS.
  - 20 s drop: the toast at 5.0 s; rechecks at 0.5, 2.5, 7.5, 17.5, 37.7 s; the song went on
    at its spot, then "working again". PASS. Covers came back after the cut (151, 0 broken).
  - Resume into a dead network: noticed 3.3 s later (`resumeFailed`), then "Playback stopped"
    and no loop (`resumeGaveUp`); Play then went on at the spot (`resumeOnPlay used: true`). PASS.
- Found by the test and fixed: the toast was not held (the drop's check comes forced); a cached
  "ok" from 90 s before resumed the song into a dead network with no word and no retry; a seek
  right after the load stalled the song at 1 s for good; `seekMs` before the sound was ignored.
- The wait-then-seek let up to 1 s of the song's opening play before the jump. His call: mute
  until the jump (`resumeHush`, a gain factor like the sleep duck, 12 s at most). Traced every
  50 ms on the page's audio element: 0 ms heard before the spot, the sound back at the jump.
- Not committed.

## 2026-09-27, 14:00 — Play after a network drop restarted the song (branch `rules-rulez`)

His report: the music on live stopped, then Play restarted "Location" at 0 s while the
scrubber showed 92 s. Read from the live app's ring (port 47826; the dev app held 47825).

- The stop was a network drop, not a 429: `loadSegmentError`, then `apple check: app=unreachable`
  (no reply at all). The session had no 429 line.
- The bug: Play reloaded the song from 0 s and seeked only to an update restart's spot. The
  drop's spot waited for the next Apple check, which then saw a song playing and skipped.
- The fix: `resume-point.ts` (pure, 6 tests, one dated). Play takes the drop's spot for the same
  entry and clears it. TOASTS.md §5, the "can't reach Apple Music" row.
- Desk test: a network drop while a song plays (pull the network), then press Play before the
  toast says Apple works again. The song goes on from where it stopped; the log has
  `player:resumeOnPlay {at, used: true}`.

## 2026-09-27, afternoon — Rulez finished: the music desk tests and route 8 (branch `rules-rulez`)

His ask: run the Rulez steps that need music, finish those desk tests, build the routes, and
test. One session did all of it (the two-session split of RULEZ.md §3 ended here).

- The open steps with music all passed: the clock event, the Diary score and times played
  facts, Play a station (RULEZ.md §10.2). Found and fixed: an agent's station rule could not
  run (it stores an id), and the agent's word list had no stations.
- Route 8, all five steps built (RULEZ.md §10.2): the Play on launch recipe with the tray guard,
  the Queue's cancel event, the Go to events with the new row Menus › Go to opens, the shuffle
  press (the idle branch is now the rule `row:shuffleIdle`), the window width and height facts.
- His two calls: the Queue cancel covers his case (Max, Playlists grown, the Queue pressed);
  the idle shuffle rule reads *No song loaded*. What was decided inside them: RULEZ.md §10.2.
- `npm run check` and `vite build` pass (93 unit tests; two new, dated). Committed and pushed on
  `rules-rulez` at his word, with the stale lines in CLAUDE.md, HANDOFF, FUTURE-SETTINGS §5b,
  §10, §20, §22 and RULEZ.md §3 and §8 brought up to date.
- After the push, his question: can a rule change the look to match the album? The answer was no
  (no fact read the cover). His call: the facts now, the Album theme into Skinz for later. Built
  *Album color* and *The cover is light / dark* (RULEZ.md §11, no new Apple call), and wrote
  SKINZ.md §12 with its six forks open. Desk test: an orange-cover rule held Moonlight on Casio
  and let go on Blue Train. Open for him: *For Ever*'s amber (76°) reads orange, not yellow.
- Then the recipe **Live Theming** (RULEZ.md §11.1): six While rules map the ten cover colors to
  the six themes; his call then: a light or dark cover picks a light or dark theme. Desk test:
  Casio → Sepia, Blue Train → Moonlight, *So Far So Good* → Lilac, Sunshine → Black & Yellow. Left
  on in the dev app so he can see it. Committed and pushed (`456017a`, my files only).
- His next asks: the grip drag was finicky, so a rule now moves by hold-then-move (`rowDrag`
  hold mode, no grip), and a hover box shows the name and the whole sentence (RULEZ.md §12).
  Found: Rulez redrew about 4 times a second (Sound's seam, every worklet status → a recheck →
  a redraw), which closed the hover box. Fixed in the engine (a seam rechecks only on a real
  change) and in the card (no redraw for the same HTML): 20 redraws in 5 s → 0. Cases (one
  rule, many branches) written up to talk through (RULEZ.md §13). Committed and pushed.
- His next report: Live Theming showed six lines and one switch. His call: one row per recipe
  (RULEZ.md §14), drawing only (a recipe was already one group in the store). It opens to its
  rules, read-only, each with its live line. The theme-switching session handed the dev app
  over; desk test passed (RULEZ.md §14). Found and fixed: the who-wins line named one part of a
  recipe and began a sentence in lower case. His call after seeing it: good enough for now; a
  full design pass on custom rules (recipes, groups, cases) comes next (RULEZ.md §15).
  Committed and pushed.

## 2026-09-27 — Rulez, the rules builder (branch `rules-rulez`)

`rules-rulez` fast-forwarded to `main` (0b7436a), then Rulez designed with him and built
(RULES.md §20 design, §21 as built). His forks: columns Name · Desc · When · In · If · Do, the
When cell opening with When… or While…; built-in rules shown locked; If chips with and / or and
parentheses at any depth; Max only; opens at Fill, an X returns the replaced card; the larger
event set (no Rooms or Friends) with Play a playlist / station; Sound facts including a live
song balance; cascades allowed under guards; active-voice words.

His mid-build question — keep a grown Playlists open when he presses the Queue — became the
first **cancel event** (`grow.outside` + Keep) AND `cardGrowOutside` as a rule key (his call:
both, §20.7).

Desk test (Claude, dev:app, through the UI): Rulez in the picker only in Max; the pick fills;
the X brings Diary back; + makes a dimmed draft; his keep-open rule made through the cell menus
keeps the grow on a Queue press and collapses it on a Now Playing press; two rules that open
each other's card cascade at depth 1 and stop (the layout's own on-screen check); a While rule
on EQ preset lays a −3 dB low shelf (`__sound.status().shelves.bands`); a nested condition
`(Time after 8 PM or Genre is Jazz)` stores at the right depth; the balance watch turns on when a
rule reads Song bass and off when the rule goes. **Found and fixed at the desk:** Put in
parentheses vanished at once (a group of one was folded back into its chip). **Not run at the
desk:** the 5-in-10-s trip notice (unit test only), the clock event, the playback events (no
music played), Play a playlist / station.

## 2026-09-26, late night — Go to Album from Home did not grow; the grow replaces the slide

His report: Home › Go to Album did not fill the card with *Grow on album or artist* = Full. The
live ring (the `diag` MCP tool on his installed 0.25.0) showed five "Go to Album" presses and one
`album.open`, from a "New" tile. Cause: Home has no drill, so it opens the album in Search. A
song tile or a library-album tile has no album id, so Search opens a **related** pane (the
song → album hop), and a related pane sent no event. Fixed; a Library Full album or artist sent
none either (no key until its id loads), fixed with a level `opens` field.

His second note: the album opened small, then grew, and felt like two steps. Fork asked: the grow
replaces the slide (chosen) / grow then slide / blank at the click / keep. Built: the drill emits
before the slide; a grow that passes its checks blanks the body at once and the level goes in
place with no slide (RULES.md §18). Decided inside his choice: only album and artist opens do
this (the cog, the Diary and a new playlist keep their motion); a grow refused after its wait
gives the body back with the row entry; the `grow:rule` line logs `placed`.

His third note: a CLI way to flush the log. Built `deetsmusic diag --flush` (MCP `flush`, route
`flush=1`); it is `diag.flush()` with the timer's since-cursor (LOGGING.md). The bridge change
is Rust: the app needs a restart. Not desk-tested yet; the desk test is in RULES.md §18.

## 2026-09-26, night — the rules engine, built (branch `rules-rulez`)

RULES.md §17 steps 1–11, one commit each (step 4's overlay went in with step 2). Two forks
asked at the start and answered: a look `next` hold survives a restart (as `deets.look.hold`
did), and a leaf compares numbers with `lt` / `gte`. His note at the start: rules sit under the
features and never replace one — the sleep timer stays the same feature. Every conversion kept
its feature's behavior; where the overlay would have changed something you can see, code keeps
the old behavior (Off keeps the schedule's look; a theme pick keeps the scheduled skin; the
cog still ends another grow). The rest is RULES.md §18's "changes a user can see".

Desk tests, on the dev app through the UI, with pictures: every step's list, results in the
§18 table. Bugs found at the desk and fixed before commit: the Diary's rules waited forever
(an event's own facts were unknown to the validator); `row-pick.test.ts` hung (surface.ts pulled
in the engine's log timer, so the `surface` fact moved to main.ts); a held look pick was lost on
reload (three causes, RULES.md §18). Test data made during the tests was removed: two
playlists, a stood-in output, the Midi layout and the dev look were put back.

Left: the items marked **his** in HANDOFF's Open now; the chip's design; merge after his test.

Later the same night, at his ask: the perf comparison against `main` (RULES.md §18,
Performance). Same numbers everywhere but one: an album open with the new grow row at
*Vertical* drops a few frames while the grow runs over the slide; with the row Off it is
`main`'s. His note on the hand chip (off centre, loose in the row) was fixed in `5e06541`. His
installed app was stopped for the run and started again after.

## 2026-09-26, late — the Diary in a narrow or short card; 0.14.8 built

His screenshot: in a ~290 px card the top row (album box + + box, 304 px) spilled out both
sides. The left was cut off, and the page scrolled sideways. His calls: shrink both, then scroll
sideways; and give the foot's note less height in a short card. Built as DIARY.md §4d (commit
`dce34cf`). Claude ran the desk test on the dev app, with the card's size set over CDP: steps 1,
2, 4, 5 and 6 pass, and step 3 was not run (it needs an empty queue). The run found two bugs
before hand-off, both fixed. The top row shrank in the flex column and cut its own labels. The
note's `rows="3"` held it at 71 px. At his ask, 0.14.8 was built (not published), and
`clode-eval` was merged into `main`.

## 2026-09-26, late — the rules engine, designed (no code)

A talk from CARD-GROW.md §18 (grow rules) to a general engine. His calls: an `if` layer on every
rule, nested; grow = horizontal / vertical / full; the first match wins; a missing axis does
nothing; more actions later (a user can shape the whole listening experience, we do the Apple
and player work); JSON, not XML; no worker thread (events at the seams, a pure evaluator); the
overlay the safe way, with `RuleKey` so `tsc` catches drift; a chip on the row (bolt and hand as
placeholders, he designs it); a hand change wins, and each state rule says when it tries again
(`next`, `session`, `off`, or an `until` condition). Written as RULES.md, with the audit of
Settings rows that are rules already (§13). Then his second round: a row makes its own rule (no
data moves); no rule sets off a rule, one level of groups; one row "Grow on album or artist"
(Vertical / Full / Off, sideways in Midi); Full does not grow; theme and skin move into the store;
EQ for each output learns; the branch builds grow rules, the overlay, the look schedule, Keep on
top, EQ per output, the sharing pause, summon and sleep. The build plan is RULES.md §17.

## 2026-09-26, evening — Claude's desk-test pass on the two apps

At his word, with a visual pass at each step:
- **Listen Along + invite by name: PASS.** Ben's press made Ada's app start a locked room
  (every control `host`) and Ben joined; Ada's right-click › Invite to my room → Ben's
  *Join · Not now · Dismiss* → joined. A guest's seek in the locked room: *"The host keeps that
  control in this room."*
- **FINDING (a bug against FRIENDS.md §16.2 "uninterrupted"):** Listen Along STOPS the host's
  music. `answerListenAlong` → `startRoom` seeds with `seed: true`, which holds the room at 0:00
  until the host presses Play (the 2026-09-18 rule for Start a room). Ada was mid-song; her
  player went to paused at 0:00. Not fixed: his fork.
- **Room sync: PASS, with one finding.** Measured with the page's `<audio>.currentTime` (one PC
  clock, so A − B is the gap): after Next 30 ms, after pause/play 13 ms, after the host's seek
  32 ms. But the FIRST start of the held room left Ada 390 ms ahead, and nothing corrected it.
  **Cause:** `roomPositionMs()` reads MusicKit's `currentPlaybackTime`, which is whole seconds,
  so `settle()` (250 ms tolerance) and the drift check cannot see a sub-second error. Not fixed:
  his fork.
- **FRIENDS §18.8 step 7: PASS** (see there).
- **Diary §4c steps 2–7: PASS** (see there). Two design notes: the box's menu WITHOUT an entry
  is the short album menu (6 rows: no Go to Artist / Album, Start a Web, Copy Link, Add to
  Library, Favorite — the playing box has no album id until the click hops), while WITH an entry
  it is 17 rows with no divider between the album's rows and the Diary's (Export … Delete Entry).
- **Then his four calls, three built and measured the same evening:** Listen Along keeps the
  host playing (host probe: no pause, no jump); settle reads the `<audio>` clock, uses its own
  250 ms tolerance and retries with a learned lead (Listen Along join 400 → 72 ms, Start a
  room + Play 18 ms); the Diary box's full album menu. The divider: the menu had no divider
  row kind, so that fork went back to him; his call: a `DividerItem` row kind
  (`MENU_DIVIDER`, CONTEXT-MENUS.md §2), used in the Diary entry menu only. Uncommitted — his
  ear test first (player.ts).
- **Method lessons:** a plain `import('/src/x.ts')` after a hot update is a SECOND module copy
  (DEBUGGING.md); `.search__tile` is shared by the Library pins and the Diary tiles, so scope a
  click to its card; the stray room.ts copy wrote an old room queue into Ada's dev queue (its
  songs still carry a `room:` context until the dev queue plays something new).

## 2026-09-26, late afternoon — two dev apps; Claude runs the friend desk test

`npm run tauri dev` would have collided with his running installed app (same identifier), so
§18.8's setup was wrong. New: `dev:app -- --second` (own identifier `com.deetsmusic.second.dev`,
friend code, scheme, generated config, `target-second`, CDP from 9232 — the first try raced both
apps onto 9222) and `webview-eval.mjs --second`. At his word Claude drove both apps and ran
§18.8 steps 1–6: all pass. Then `dev:app -- --hidden` (the app's own `--tray` launch, so no
window; checked: `IsWindowVisible` false, the page runs and answers CDP) and the log label
`data dir dev 2`.

Then his UI review calls (FRIENDS.md §18.7a): Remove → × icon square; toasts below the open
Friends panel; the "In a room together?" line. Lesson for driving the dev app: after a hot
update, Vite serves modules with `?t=`, so `import('/src/room.ts')` loads a SECOND copy with
its own sockets — import the URL from `performance.getEntriesByType('resource')` instead. His call: keep Dismiss on the ask toast for now.

## 2026-09-26, afternoon — Shots: forks closed, the picture runner

His calls on SHOTS.md §9: F1 every look for every shot (30 looks), F2 real library allowed in
dev-app shots (local only), F3 no taskbar, F4 a contact sheet. ffmpeg 9.0.2 is on the PATH.
Built `scripts/shots.mjs` (demo pictures only) and `docs/guide/shots.json` with three samples;
`shots/` is gitignored. The first run showed the Rewind unlock notice over every shot, and a
New badge on the cog. His calls: badges read as seen unless a shot asks for them (the runner
hides the three badge forms; `"badges": true` keeps them), and fix the notice in the demo
itself (WEB-DEMO.md §13) — live demo visitors saw it too. The sample run after both: clean.

## 2026-09-26, later — add a room member as a friend

His ask: build FRIENDS.md §18 (forks F1A–F5A decided 2026-09-23). Reading the code found two
gaps; his answers: the pending ask shows on the member row only ("Asked"), and a per-room tag
(SHA-256 of the room code and the friend code) lets a friend read "Friend" at once (§18.5).
Built in the rooms worker (`friendOffer` relay, `tag` on the join) and the app
(`room-friends.ts`, `room-friend-rules.ts`, `friend_code`). `check.mjs` passes against
`wrangler dev`; tsc, vite build, cargo check and `npm test` pass. Committed and pushed in both
repos; the worker is not deployed.
Desk test: FRIENDS.md §18.8.

## 2026-09-26 — the Diary's playing-album box

His ask: the Diary's "Add an album" box becomes a row, with the playing album first. Forks
decided: nothing playing = the + box alone; an album with an entry reads "Continue"; both boxes
1.5 × a tile; the + turns the whole row into the bar and the album box fades. Built in
`diary-card.ts` (`nowHTML`, `paintNow`, `openNow`, `fadeOut`) and `diary.css`. Spec and desk
test: DIARY.md §4c. tsc, vite build and docs:check pass. Desk test open.

Later the same sitting:
- **The demo's album light.** The demo had none: `album_palette` answered `null`. It now
  returns each mock cover's own colors (WEB-DEMO.md §11). His calls: Ocean's Album light
  starts at 80 in the demo; the two muted covers stay muted.
- **The Diary in the demo** (WEB-DEMO.md §12): `demo/diary.ts` answers every Diary command.
  His call: sample entries (Neon Parable done, After Hours Atlas in progress, one folder).
- **Diary step 11e, part 1**, on his live app through the MCP: with Agents use the Diary off,
  `diary list` is refused with the right text. The rest waits for him to turn the row on.
- **Keyboard:** the Sort / View popovers take the arrow keys (COMPASS.md §5). The Add to
  Library square already showed on keyboard focus; the HANDOFF line was out of date.
- **Release check:** the extension manifest's version is a hard fail (RELEASE.md). The docs
  checker already compared it, and both Cargo.locks, but only as a warning until 09-28.

## 2026-09-25, afternoon — Shots: the paper design
- **His ask:** a way to record each section and feature of the app, for a full user guide
  and a short marketing overview.
- **Decided (him):** pictures and short clips; from the web demo first, the dev app only for
  the desktop-only parts; made by a script, run again before each release; the guide rule
  holds for marketing too (Claude outlines, he writes every word); MP4 with a poster; the shot
  list lives in `docs/guide/`; shots stay local for now (U10 open, he is checking hosting
  cost); the marketing page's home is decided later; ffmpeg by `winget install Gyan.FFmpeg`
  (he started the install).
- **Written:** [SHOTS.md](guide/SHOTS.md), status `project`, and its line in CLAUDE.md. No code.
- **Left:** forks F1–F4 (SHOTS.md §9). The next sitting starts at SHOTS.md §11.

## 2026-09-25, later — the consistency pass desk test; the log review
- **Desk test:** he passed all three parts of the 2026-09-25 script.
- **The 401 on a playlist refresh:** at 11:03 the dev app's refresh got HTTP 401 on two of 28
  playlists (Get Up!, Hip-Hop/R&B Hits: 2016). The same request sent to Apple later, with the
  same key and headers, got 200, and so did `playlist_refetch` in the app. Apple refused it
  for a short time. The refresh already keeps the old cache and stamp, so the next check
  retries. It shows now only because `console.error` reaches the file. His call: keep it.
- **Missed by the codemod:** 11 `lock().unwrap()` split over three lines (the user-token
  reads in apple.rs, enrich.rs, library.rs, playlists.rs). Now `lock_or_recover()`.
- **The log review** (dev and installed, 2026-09-23 to 2026-09-25). Nothing to fix:
  - `window:unhandledrejection` "reading 'includes'" ×22 and `ReferenceError` in
    diary-card.ts / diary.ts / library-add.ts: dev only, 2026-09-23 to 2026-09-24, about 1 s
    after a Vite reload while those files were being edited. None in 0.14.5 or in today's
    dev sessions.
  - The `cubic-bezier(0.4` easing error in diary-card.ts: dev only, 2026-09-24 18:28, the
    same kind of mid-edit reload.
  - "The window stopped answering 1,800 s ago" ×4 on the installed app: the PC slept. The
    AirPlay capture line after one of them counts 7,699 s for a 10 s window.
  - `MEDIA_LICENSE` on the installed app: the 2026-09-24 pause, still left for its own fork.
  - Dev library-sync 401s on 2026-09-24: the same short Apple refusal, and the toast shows.
- **His calls from the review:** two fixes built.
  - **The rejection stack:** `window:unhandledrejection` carries `at`, its top three stack
    frames (diag.ts `topFrames`, DEBUGGING.md). Checked in the dev app with a test rejection.
  - **The sleep false alarm:** the watchdog times its own 2 s sleep. When that sleep took 7 s or more,
    it writes `ui: the PC was asleep for N s` and does not do the stall check (LOGGING.md
    §The freeze watchdog). Decided inside his choice: the 7 s limit (the beat + the stall
    limit), and whole seconds with no thousands separator, like the other log lines.
- **Desk test (restart: new Rust):** put the PC to sleep for a minute or more with the dev
  app open, then wake it. The log has `ui: the PC was asleep for N s` and no "stopped
  answering" line. **Passed** the same day: `ui: the PC was asleep for 100 s`.
- **Seen on that wake:** the dev page reloads when the PC wakes. This is almost certainly
  Vite's client reconnecting to the dev server. The sync ran before the network was up, so
  the offline toast showed. The installed app's four wakes kept one session and showed no
  toast, so this happens in dev only.
- **An AirPlay lead** (installed log, 2026-09-24): after the 17:00 wake, every
  SET_PARAMETER got os error 10054 from 17:04 to 17:06, then a new connect at 17:06:40
  brought the sound back. Open: was that connect his? If yes, AIRPLAY.md §13.3 is a real
  bug, and the wake line is the moment to reconnect.
- **"Nothing is playing in the dev app":** the wake reload ran with no network, so the
  MusicKit `<script>` failed. `whenMusicKitLoaded` waits for `musickitloaded` with no
  timeout, so every click stopped after `perf:model` with no word. A live launch with no
  network (autostart before Wi-Fi) does the same. His call: retry, and tell on click. Built
  (TOASTS.md §5, the offline row): the script's `onerror` sets a flag; `player.ts` loads it
  again on `online`, every 30 s and on a play click; the click shows the offline toast,
  forced, and is not replayed. Decided inside his choice: 30 s; the existing offline copy
  (it reads "check your internet" even if only Apple's CDN is down).
- **Cover Wallpaper:** he set the locked dim to 15 (step 8 of COVER-WALLPAPER.md §6).
- **Desk test, No MusicKit:** turn Wi-Fi off. In the dev app press Ctrl+R (or put the PC to
  sleep and wake it). Click a song: the "can't reach Apple Music" toast shows. Turn Wi-Fi
  on and wait up to 30 s. Click a song: it plays. The log has `player:musicKitRetry`.
  **Passed** the same day (the log: `player:configured` 224 s after that page load).
- **Merged:** `clode-eval` into `main` (fast-forward) and pushed, by his word.
- **AirPlay after sleep (AIRPLAY.md §13.3):** the code settled what he could not remember.
  Nothing in the app reconnects after a failed send, so the 17:06:40 connect was his. The crate's
  keep-alive only logged its failures, so the session never died. His calls: detect by 3 failed
  keep-alives (crate 0.4.1), reconnect 3 tries, silent then pause, a toast both ways. Built;
  the decisions inside his calls and the desk test are in §13.3. **Desk test passed** the
  same day. DeetsAirplay committed and pushed (`6fe2922`, crate 0.4.1; the tray app builds),
  the `rev` bumped, the local `[patch]` file deleted.
- **The 429 toast (APPLE-CALLS.md §3):** his words: "Apple Music is busy right now. Try again
  in N seconds." (`warn`, timed). It is built with the telemetry pass, which is next.
- **Sound (SOUND.md §11a):** his answer to "keep it?": the Equalizer stays, Adaptive sound goes,
  hidden behind a DevTools flag, the `loudness` table left, a release-note line only. Found on
  the way: the Ocean heave and the Room bob read the meter, which ran only with Adaptive sound.
  His call: the meter follows the graph (the Equalizer or the AirPlay tap). Built, desk test in
  §11a, committed with the docs sweep. **Desk test passed** the same day; merged into `main`.
- **Cover Wallpaper:** his word, "It looks good as is": the "As built" review is done;
  COVER-WALLPAPER.md is shipped (0.14.5), desk test passed.
- **0.14.6 published** (`5f1abb5`), by his word; the hand test skipped by his call ("I've tested
  adequately"). Release check clean, 8.4 MB; the update route answers `latest: 0.14.6`; the
  demo pushed to DeetsSolutions (`6c0a946`). RELEASE.md §0a has the row.
- **The telemetry pass, parts 1 and 2 (his word: "start the telemetry pass"):** built in the
  order the docs set (the pause fixes with the counter), the AirPlay part after their desk test.
  - **The counter and the 429 back-off** (APPLE-CALLS.md §6): `apple_calls.rs`; `observe()`
    after every reply of the four functions; a `tokio::task_local` scope marks background jobs;
    `RunEvent::Exit` writes the quit line; the `apple-busy` toast with his words;
    `apple_force_429` for the desk test (dev only).
  - **The pause labels** (DEBUGGING.md): `songEnd` after a 1 s wait, `player:stall` /
    `stall-end`; the rule is `src/pause-rules.ts` with 3 unit tests (33 in all).
  - Decided inside the design: a module of its own; the background list (§6); empty result vs
    `BUSY` per job; `apple_check` reads a 429 as a good token; the dedupe is 6 s by time; the
    counter's diag twin is the hourly line (the `diag` tool shows it live) plus
    `apple_calls_status` (not wired to the agent). Known gap: a user 429 can also show the
    call's own failure toast.
  - **Desk test:** the pause labels passed his test. The forced 429 (APPLE-CALLS.md §5 steps
    2–3) was run by Claude in the dev app and behaved as designed. Open: the hourly line
    (step 1). Committed and pushed on `clode-eval`, not merged.
  - Seen on the way: the `deetsmusic` diag MCP tool read the installed app's ring, not the dev
    app's, while both ran; `scripts/webview-eval.mjs` read the dev ring.
- **Docs sweep (his ask):** HANDOFF said "Live: 0.14.1", "every release goes beta first" and
  "branch `darn-critics`": now 0.14.5 live, beta-first paused, every local branch merged into
  `main`, and a line for what is on `main` and not released. Also: CLAUDE.md's co-author
  trailer (Opus 5.5) and its SOUND.md line; SOUND.md's header points to §11a; DB-HEALTH §2
  records `lock_or_recover`; DEBUGGING's pause table gains `airplay:lost`; AIRPLAY §13.2 marks
  `airplay: drop` built in part; AGENT.md's Sound key list; `updated:` dates. `.gitignore` now
  holds `src-tauri/.cargo/`, which Cargo.toml's comment already claimed. In DeetsAirplay,
  docs/architecture.md describes the keep-alive drop.

## 2026-09-25 — the codebase evaluation and the consistency pass
- **Read:** two sessions (the repo health read and the app consistency read) merged into one
  plan. The health checks were clean: tsc, `cargo check` 0 warnings, `cargo test` 33/33,
  docs:check, `npm audit`. The gaps: no front-end tests, no CI, ~150 raw
  `Mutex::lock().unwrap()` outside `Db::lock`, 199 `console.error` calls that never reached
  the log file, and 73 sync commands that take the database lock on the UI thread.
- **His word: "fix everything that doesn't need me first."** Built:
  - release-check check 9 names a sync command that takes `db.lock()`. It is SOFT (one
    warning, 73 names) until those commands move off the UI thread. RELEASE.md §1.
  - `diag.ts` copies `console.error` (to the file now) and `console.warn` (to the ring).
    LOGGING.md, revision 2026-09-25.
  - One scrollbar rule set: seven hand copies folded into the `app-scroll` rule in
    styles.css. `.slot-picker__menu` and `.ctx-menu__fly` gain the hover color they had lost.
  - `src/dom.ts` holds `el` (was in three panels) and `esc` (was in two, plus `escAttr`).
  - "Could not" → "Couldn't" in three strings. Diary menu rows in Title Case (Mark as Done,
    Mark in Progress, Delete Entry). The date pill's values stay in sentence case.
  - The extension's style copy re-synced (`pack.cjs --styles-only`).
- **Checked and dropped:** `pick:suggest` is a Home tile id, not a localStorage key. The
  Quick and Room panels do carry `app-scroll` (in index.html). The Room panel's missing
  gutter is his call of 2026-09-18, not a gap.
- **Desk test:** scroll the Library, Queue, Search, a Playlist web panel, a right-click
  flyout with many rows and the slot picker. Each bar looks as before, and the flyout and the
  slot picker thumbs now darken on hover. Right-click a Diary tile: the rows read Mark as
  Done / Mark in Progress / Delete Entry. In the dev app, run `console.error("test")` in
  DevTools, then check that the log file has a `fe: console:error` line.
- **His calls, later the same sitting:** A1 with Cancel, B and C as recommended. Built:
  - **The destructive-action rule** (TOASTS.md §6): what can be undone runs at once and
    offers Undo; what cannot asks first, with Cancel. New Undo on Remove from Playlist
    (one and a picked set), Delete Folder (Playlists and Diary), Remove Cover and Generate
    Cover › Mosaic. Keep → Cancel on Diary Delete Entry, Song of the Day Withdraw and the
    replaced pick's posts; those two go info → warn.
  - Decided inside his choice: Delete Playlist keeps its question (a restore is a new id
    with no Apple link, pins or place, so it is not an undo). The unmark ask keeps "Keep":
    that button unmarks and keeps the post, so it is not a decline. An undone folder is a
    new id: a moved folder row goes back to the default order.
  - **`lock_or_recover()`** (src-tauri/src/lock.rs): all 150 raw `lock().unwrap()` now
    recover from a poisoned mutex, and the first one is logged with its file and line.
  - **Empty states end with a period:** Compass "Nothing here yet.", the three Diary
    section empties, the web builder's "No songs match. Pick fewer genres."
- **Desk test, the second part:** remove a song from a hand-made playlist, then press Undo:
  it comes back at the same place. Do the same with three picked songs (Ctrl+click), with
  Remove Cover, with Generate Cover › Mosaic and with Delete Folder in Playlists and in
  the Diary. Right-click a Diary tile › Delete Entry: the buttons read Delete / Cancel.
- **CI and tests, researched by the consistency session:** of ~30 past bugs, ~6 a unit
  test on pure logic would have caught (the 2026-07-02 "Unknown" queue rows, sampleHz
  2026-09-16, the `\\?\` path 2026-09-16, loadLayout 2026-09-17, the menu pin subject
  2026-09-23, reconcileUpcoming 2026-09-24); 2 a push-time CI (both the 2026-09-21 docs
  re-org: the Guide button stub, publish-update.mjs); 4 only a static gate (the 0.12.0
  freeze, autostart, the Db poison, the 0.11.0 version files); ~18 only a hand test or
  telemetry. No case where tsc / cargo on push would have caught what his hand-off habit
  missed. Its pick: narrow vitest tests on media-menu, queue, row-pick, list-keys and the
  loadLayout parse, plus `npm run check` and a pre-push hook; no hosted CI.
- **His calls, the third round:** the built-in test runner, one database thread, the
  scrollbar gutter left as is. Built:
  - **The database thread** (`src-tauri/src/db_thread.rs`, DB-HEALTH.md §2a): the 73 sync
    commands that took `db.lock()` are `async fn` + `crate::db_thread::run`, one thread,
    first in first out. 70 were moved by a one-off codemod, the three Last.fm ones by
    hand; `lastfm_heard` keeps its network `flush` off that thread. The bridge's two
    direct calls now await. Check 9's database rule is hard. Commands that returned a
    bare value now return `Result` (the front end sees the same value on success).
  - **Tests:** `tests/` on Node 24's own runner, no dependency. `tests/setup.mjs` adds
    `.ts` to extensionless imports and stubs `localStorage`, `addEventListener` and
    Tauri's window label. 30 tests: queue.ts, row-pick.ts, and three rules moved into
    pure files for it — `queue-sync.ts` (reconcile's expected ids and suffix plan, the
    2026-09-24 bug), `layout-rules.ts` (loadLayout's check), `frame-period.ts` (sampleHz,
    the 2026-09-16 bug). `npm run check` (~15 s) and `.githooks/pre-push`, which
    `npm install` wires through the `prepare` script.
  - CLAUDE.md checklist 6a: `scrollbar-gutter: stable` is no longer automatic.
- **Desk test, the third part (restart the dev runner: new Rust):** play a few songs, open
  Diary, tap a song score several times fast, and add, reorder and remove playlist songs.
  Everything saves as before. Start a library sync (the Library card's Refresh library button) and
  click around the Playlists card while it runs: the window keeps painting. Last.fm
  (if connected): a play past half still scrobbles.
- **Left for him:** HANDOFF.md › Open now › The consistency pass.

## 2026-09-24 — the queue is the master; the heave flood
- **Report:** a song dragged into the Queue card showed for a second, then a different song
  played (twice). Read from `plays`, `list queue` and one `player:np` line: the drag never
  reached MusicKit. `reconcileUpcoming` deduped against every id MusicKit held up to
  `current`, and Breaking News had played earlier in the run. The index-only follow then ran
  one step off and wrote no play rows for The City or Save Me from Myself.
- **His call:** fix B, then "the queue the user sees is the source of truth": correct
  MusicKit on drift, fork (a) — jump to the model's song at the song change. Built:
  QUEUE.md §The model is the master (no dedup in reconcile, prefix alignment + repair on
  every edit, `correctDrift`). Desk test in that section. Decided inside his choice: the 5 s
  `DRIFT_GAP_MS` loop guard; "followed" when the model has run out; the live-entry count in
  `mkUpcomingIndex`.
- **Heave flood:** the idle MusicKit element's exact-zero meter hops reached the Ocean heave,
  which logged `ocean:heave` on/off ~17 times a second. The 300-event ring held ~18 s, so
  every player event was lost. `sound.ts` now drops exact-zero hops at the source.
- **Pause (not a bug of ours):** `MEDIA_LICENSE` on The City → "Playback stopped". No
  auto-retry exists for it; left for its own fork.
- Nothing committed. The installed app has neither fix until a release.
- **Hero menus** (CONTEXT-MENUS.md §3a, his calls 1A 2A 3A 4B 5A, 6 later): a right-click
  anywhere on an album / playlist / artist hero opens the view's own menu, nothing
  destructive; Shuffle joins every album and playlist menu; Add to Library for Apple's
  playlists (Rust: `apple_add_to_library` takes `playlists`); Compass `shuffle <name>`. Desk
  test in §3a.
- **♥ on albums and playlists** (CONTEXT-MENUS.md §3b, F1A F2A F3A): the `favorites` table
  with `album:` / `playlist:` keys and an `albumsong:` pointer row for Library albums (my call
  inside F1A, so "ask once" holds with no album id); a hero asks Apple once per install; two
  new Rust commands `favorite_collection_set` / `_reconcile`. Desk test in §3b.
- **Desk tests:** he passed all three the same day (the queue master, the hero menus, the ♥).

## 2026-09-24 — Cover Wallpaper and Diary Done copy built

- **Cover Wallpaper BUILT** (COVER-WALLPAPER.md, "As built" first). Glass › Skin settings ›
  Canvas `Aurora | Covers | Picture`, Tiles `One cover | Few | Some | Many` (One cover = 1A, for
  his side-by-side pick), Picture (Choose, or drop a file on the row), Aurora color
  `Cover | Theme`. New: `wallpaper.ts`, `wallpaper-worker.ts`, `wallpaper.rs` (the user picture
  in the app data folder, the `wallpaper.localhost` scheme, two async commands),
  `paletteFromPixels`. skin.css: `--canvas-go/-stop/-pause` feed the aurora; the frost paint
  split into glow, soft copy and ground; the `--wallpaper-*` tokens. Settings: a row a choice
  reveals now enters through `enterRows` (every such row, not only these).
- **Diffusion added** (his ask the same sitting: the wallpaper felt too sharp; his calls: a soft
  blur, as a slider). Settings › Diffusion 0–100%, default 30 (≈ 6 px); the picture bleeds 48 px
  past the window so the blur never darkens the edge. COVER-WALLPAPER.md "As built", §6 step 7a.
- **The swap** (his question: why the center tile always seemed replaced; the dev log showed 3
  slots per album change — center, the tile it grew from, one new queue album; his call A):
  the old center album now shrinks into the tile the new one left. COVER-WALLPAPER.md "As built".
- **His layout call (after the commit `5650dd3`):** the mosaic stays the default (Tiles: Some),
  and One cover stays as a Tiles choice. No code change.
- **Bug fixed: the Covers canvas did not draw at app open** (found by the Library session from
  the dev log). The grid can make more tiles than the Tiles count asks (21 for Many at
  1100 × 910), so the boot draw read an album key past the list and threw; the throw left the
  draw marked "in flight", which blocked every later draw of the same album. Now the keys are
  counted from the slots made, and a `finally` always clears the in-flight mark.
- **Diary: Done copies the Export BUILT** (DIARY.md §7): one `onDiaryDone` listener; the check's
  hint names the copy.
- Checks: `npx tsc --noEmit`, `npx vite build`, `cargo check`, `npm run tokens`,
  `npm run docs:check`. Not run in the app. **Desk tests:** COVER-WALLPAPER.md §6 and DIARY.md
  §8 step 11f. A Rust file was added: restart the dev runner.

## 2026-09-24 — desk tests closed, three calls, docs only

- **The Diary desk test passed** (DIARY.md §8), every step but 11e. 11e (the `diary` CLI and
  the MCP tool) waits for the next beta release and a fresh install, by his call.
- **Passed, his word:** Unreleased songs (SEARCH.md), the web demo (WEB-DEMO.md §10), Quick
  settings (§10.1 and §11.1), Sound (§10.4 steps 4–10).
- **Two follow-ups from those:** the web demo should show the album light more prominently
  (WEB-DEMO.md §10, forks first); he is weighing whether to keep Sound at all (SOUND.md §11).
- **His calls:** Cover Wallpaper builds both 1A and 1B, he picks at the end · a user call that
  gets a 429 shows a toast (APPLE-CALLS.md §3) · marking a Diary entry done copies its Export
  (DIARY.md §7).
- He asked for docs + commit + push only; the build was stopped before any code. **Next
  session:** HANDOFF.md › Open now › "The next session" — Cover Wallpaper (both layouts), then
  the Diary Done copy, then the telemetry pass.

## 2026-09-24 — docs only: Cover Wallpaper, Apple calls, pause and AirPlay telemetry

- **Cover Wallpaper designed** (COVER-WALLPAPER.md, status designed). His calls: 1B mosaic
  (1A built too, for a side-by-side test) · 2B album-colored aurora · 3B redraw per album · 4A
  Glass only · tiles pill Few/Some/Many (6/12/20) · TA tiles stay in place, gentle per-tile
  fade · dim locked higher with the wallpaper · back to the aurora when nothing plays · user
  pictures U1A–U5A (Canvas pill Aurora/Covers/Picture, one picture, colors from it, cover-fit)
  · Aurora color row `Cover | Theme`. What I decided inside: §3.1, §3.5, §8.
- **Apple rate limits: no evidence.** No 429 in any log (installed, beta, dev,
  2026-09-17 → 09-24). Nothing counts calls. Designed APPLE-CALLS.md: A the counter, B the 429
  back-off. Build later.
- **Pauses the user did not cause: none real.** Of 93 `outside` pauses, 92 were song changes;
  one 17.5 s gap at ~22:14 on 09-23 lines up with AirPlay. Designed the fixes (DEBUGGING.md
  §What the 2026-09-24 read found) and the AirPlay stall / switch-speed tracking + the
  after-sleep unknown (AIRPLAY.md §13).
- Next session: build Cover Wallpaper. Then the telemetry pass (APPLE-CALLS A + B, the pause
  fixes, AIRPLAY §13.2). The sleep desk test (AIRPLAY §13.3) needs no code.

## 2026-09-24 — branch `darn-critics`: unreleased songs, and the Diary card

- **Unreleased songs** (his calls 1A · 2B toast · 3A). OPIA by VITA showed all 12 songs as out.
  Probed Apple: an unreleased song has no `playParams`, no length and no preview, and no date
  of its own. `Track.unreleased` now carries it; every sink keeps it out (queue, store, library,
  playlists, the pane cache). The album page dims the rows, says "Coming 09/25 · 2 of 12 songs
  out", toasts on a click, and offers only Go to Artist. Desk test: SEARCH.md §Unreleased songs.
- **The Diary card** (his calls 4A · 5ABC · 6B · 7B · 8B, and 7B's Settings row). An album
  journal: schema v14 (`diary.rs`), `diary-card.ts`, Settings › Diary › Rescale scores
  (Ask default), Add to Diary on every album menu. The 6B foot panel was chosen from a mockup
  of three layouts. What I decided inside his calls: DIARY.md §6. Desk test: DIARY.md §8.
- Not committed. Both features need his desk test.
- **Later the same sitting** (committed `99fbddf` first, then polish): the score split pill
  (5 · 10 · 100 · a field), dates moved right; Grow on open (`diaryGrow`, `growCardTaller`);
  the foot waits for a song; song right-click menu; double-click plays (the row rebuild ate the
  dblclick); header "Diary: <album>"; Done button + In progress / Completed rows + folders and
  arranging (schema v15); the + menu's searching Entry field (`InputItem.onInput`) and the
  cover → search-bar morph (two bugs: a custom property keeps `calc()` as text, and a comma
  split cut `cubic-bezier`); Export (Rust `export_text`), the Compass Diary group and Add to
  Diary, and `/diary` + `deetsmusic diary` + the MCP `diary` tool behind Agents use the Diary
  (off by default). Desk tests: DIARY.md §8.

## 2026-09-24 — 0.14.1: the installer could not stop the MCP CLIs

- **His report:** the 0.14.0 install aborted: *Can't write …\DeetsMusic\cli\deetsmusic.exe*.
  "Is this caused by our new guard?"
- **Read, not guessed:** four `deetsmusic.exe` CLIs (MCP servers of four Claude sessions, all
  started before the install) held the file, and none was stopped. A 32-bit NSIS test
  installer running the hook's exact command found all four and matched none: the installer's
  PowerShell is 32-bit and reads every 64-bit process's `.Path` as empty. So `DeetsStopCli` had
  never matched anything; the template's kill by name hid it until the new guard removed that.
  The app count was blind too (nsExec returned PowerShell's output as "?").
- **Fixed** (`hooks.nsh`, RELEASE.md §4a): the path from `Win32_Process.ExecutablePath`,
  `Stop-Process -Id`, the count as the exit code. Tested in the 32-bit test installer: 4 of 4
  CLIs counted; a scratch process in a test folder stopped; the CLIs outside it untouched.
  release-check 11 now fails `Get-Process` / `$$_.Path` in hooks.nsh.
- **Shipped:** `0.14.1-beta.1` on `deetsmusic-test`, then `0.14.1` (`e2d8e3d`), notes carrying
  0.14.0's. Offer and `/health` checked. The spike rows `0.4.4-t1/t2` were withdrawn (his go).
- **Open:** a real update over running MCP CLIs — his PC is the first one.
- **Then:** it passed. His PC updated 0.14.0 → 0.14.1 over five running MCP CLIs: "Update
  installed fine, no abort this time." The demo at deets.solutions/deetsmusic/demo serves the
  0.14.1 build (`main-WnFJWdVY.js`, DeetsSolutions `668009c`).

## 2026-09-23 — 0.14.0 released, beta first; `oceanic-schmoves` into `main`

- **His word:** "Desk tests all look good. Publish main to 0.14.0 (and 0.14.0-beta.2 for the
  beta) please. Then merge into main."
- **Beta:** `0.14.0-beta.2` (`e0b3d77`) built with `release -- --beta`, published to
  `deetsmusic-test`. Its offer answers from `-beta.1`. Its `/health` answers `no_installer`, as
  designed: that check counts only non-pre-release rows, and the beta channel has none.
- **Full:** `0.14.0` (`62d516a`), all seven version files (the manifest too), notes in
  RELEASE-NOTES.md. Release check clean. Published; the offer answers from 0.13.1 and
  `/health` says 0.14.0. The web demo went to DeetsSolutions master (only its own path).
- **Risk call:** §0b reads it high risk (Rust `NpState.pinned`); published on his explicit
  word, the installed-build hand test skipped by his call (RELEASE.md §0a).
- **Merge:** `main` fast-forwarded to the branch (no commits of its own; a trial merge was clean).
- **Still open:** the spike rows on `deetsmusic-test` (BETA.md §4.3, needs his go-ahead); the
  Ocean perf check (OCEAN.md §6).

## 2026-09-23 — One right-click menu per media type (branch `oceanic-schmoves`)

- **His ask:** "right clicking on the same media type should have the same menu open across
  the app". An audit found six cards that built song menus by hand, no common artist menu,
  and three bugs (a song in an album view pinned the album; Copy Link on artist, genre and
  picked lists copied the first song's album; a Library pick read "Play Now").
- **His forks** (CONTEXT-MENUS.md §6): 1A take-away rows last · 2B a tile goes to its own kind,
  a song does not · 3A a song row pins the song · 4A an artist off the library plays Apple's
  Top Songs · 5A Copy Link for artists and public playlists · 6A the tray gets Pin and Start
  Station · 7B the card title's "Pin" stays. Plus **Start a Web** on songs, albums and
  artists: that label, a toast then the flight, after Start Station.
- **Built:** `src/media-menu.ts` (song · album · artist · playlist · station · list · set ·
  tile builders, one 7-group order); every card moved onto it and `trackMenu` is gone.
  `startWebItem` / `webFrom` (web.ts), `menuSource` (context-menu.ts), the artist pane request
  (go-to.ts), `copyArtistLinkItem` / `copyPlaylistLinkItem`, catalog playlist pins
  (`catalogPlaylistTile`), tray `pin` / `start-station` commands and `NpState.pinned` (Rust).
- **Checks:** `npx tsc --noEmit`, `npx vite build`, `cargo check`, `docs:check` pass. The Rust
  field needs a dev-runner restart.
- **Desk test:** CONTEXT-MENUS.md §8. Not run yet.

## 2026-09-23 — Ocean album light (branch `oceanic-schmoves`)

- **His ask:** the album color heavier under the waves. A slider: neon lines and glows at the
  maximum, today's sea at the minimum.
- **His forks** (OCEAN.md §7): neon crests + a stronger deep glow on one slider; all rows, near
  brightest; pulses with the heave; "Album light", default 0.
- **Built:** a neon mode in `ocean-texture.ts` (lines only, each body erases the light behind),
  two `.ocean__neon` layers per band for the crossfade, `paintNeon` / `asNeon` /
  `setAlbumLight` in `ocean.ts`, `oceanLight` key + row + N mark + agent spec, three tokens.
- **Caught on the way:** importing ocean.ts from skin-settings.ts grew the chunk that the tray
  panel loads from 44 kB to 250 kB. ocean.ts now reads the key itself.
- **His word at the desk:** "Its perfect actually".
- **Then:** the sea took Apple's `textColor1` by name (near grey on half the library). Now it
  calls `albumColor()` (album-slots.ts), the most colorful of the three, the same ranking as the
  NP aurora's rim. The rule for future uses is ALBUM-COLOR.md §The album's one color.
- **Left:** a bench at 100 on `dev:built`.

## 2026-09-23 — DeetsMusic Beta: a second installed app (branch `oceanic-schmoves`)

- **His ask:** a permanent beta build, installed beside the full app. Its first job is Ocean.
- **Found first:** a test-channel build changed only the channel. It shared the identifier,
  install folder, link scheme, Run value and installer paths, so it would have replaced the full
  app. The spike rows `0.4.4-t1/t2` are live in group 1 on `deetsmusic-test`, so a beta's
  rollback list would have offered a build with the full app's identity.
- **His forks** (BETA.md §1): copy once + `deetsmusic-beta pull` (stage, then restart); copy db +
  Apple sign-in + settings + Last.fm, not Friends; reuse `deetsmusic-test`, spike rows withdrawn
  as relics; beta first for every release; `-beta.N` versions; teal color-shifted icon; own CLI and
  MCP name; own `deetsmusic-beta://` scheme.
- **Built:** `beta.rs` (flavor, the copy before the Builder, the pull, the wait for the old
  process), `tauri.beta.conf.json`, `icons-beta/` from `scripts/beta-icon.ps1`, the flavor in
  `update.rs` / `apple.rs` / `log.rs` / `settings.rs` / `bridge.rs`, the CLI `beta` feature with
  `pull`, `--beta` in release / release-check / archive / publish, `hooks.nsh` made flavor-neutral.
  DeetsSupport: `signin.js` takes `deetsmusic-beta`; `update.js` orders `beta.10` after `beta.9`.
- **Decided inside his choices** (listed for him at hand-off): the beta keeps its own bridge
  token, firewall exe path and window position; it never enrolls in Launch at startup; the beta
  installer never asks about the extension; `DeetsMusicBeta.exe` has no space; the beta
  installer is archived under the plain `DeetsMusic_<v>` name (the Worker's `FILE` rule) in
  `installers/beta/`; beta release notes are optional.
- **Checked:** `cargo check` (app, CLI, beta CLI) clean. Nothing built or installed yet.
- **Left:** the two `--withdraw` runs (an R2 write), the first `-beta.1` build, desk test
  BETA.md §8. The DeetsSupport deploy is HELD (his call).
- **Correction, same sitting:** I told him a DeetsSupport deploy drops room sockets. It does not:
  only the rooms and friends workers hold sockets. He asked for a way to deploy a worker without
  dropping connections ("perhaps a backup / second path"); written up as ideas/WorkerDeploy.md.
- **Add a room member as a friend** (his ask): a member carries no friend code, so it needs a
  rooms-worker relay. Designed in FRIENDS.md §18; he chose F1A offer on press, F2A ask toast, F3A
  mint on Add, F4A silent Not now, F5A no setting. Not built; waits on a rooms deploy.
- **First beta built:** `0.14.0-beta.1` (`npm run release -- --beta`), signed, release check ok,
  archived in `installers/beta/`. The docs checker wanted the extension manifest on `-beta.1`,
  which Chrome refuses; `docs-check.mjs` now skips the manifest on a beta version and compares
  `shipped_in` on x.y.z only.
- **Installer stops by path only** (his ask before installing: "every update / install of the beta
  doesn't kill all related processes"). Found: the beta was safe, but the FULL installer's Tauri
  close matched `DeetsMusic.exe` by name without case, so it killed the dev build and every
  `deetsmusic.exe` CLI on the PC (five MCP servers were running at the time). hooks.nsh now
  replaces `CheckIfAppIsRunning` with a full-path match inside `$INSTDIR`; release-check 11 guards
  it. RELEASE.md §4a. The beta was rebuilt with it.
- **Installed (him):** the rebuilt `0.14.0-beta.1`, with the full app, its CLIs and the rest
  running — "everything still running". BETA.md §8 step 2 passed; the other steps are open.

## 2026-09-23 — the Ocean sea, second round: the heavy swell (branch `oceanic-schmoves`)

- **His word on the first round:** "looks more like a swimming pool now. i prefered the older
  ocean that felt deep, ominous, and powerful."
- **His forks:** the old swell made heavier · "Card opacity" slider, default solid ("the old
  cards were designed to be sunken to give that deep ocean feel") · keep the heave, the ripples
  and album color as a glow from the deep · Fancy Ocean dropped. OCEAN.md §2.
- **Built:** `seaRows` + `swellLayer` (Gerstner crests in perspective, opaque wave bodies in the
  water's color, three bands at 360 / 720 / 1200 px), the band markup and CSS, the glow
  (`@property --ocean-glow-color`), flattened ripples in the crest ink, `oceanCardOpacity`
  (replaces `oceanFancy` and `oceanClarity`, which never shipped). The caustics are gone.
- **Desk test:** OCEAN.md §5. **Open:** the bench (OCEAN.md §6).

## 2026-09-22 — the Ocean sea (branch `oceanic-schmoves`)

- **Why:** he asked whether Ocean's SVGs were worth a redo. The review found the swell hidden
  behind opaque cards (it showed only in the 12 px gaps), no real depth, and six full-window
  masked layers that were Ocean's whole cost without a graphics card. A shimmer I predicted
  from the 1 px crest is not there (his check). Verdict: redo the swell, keep the skin.
- **His forks:** under the cards (see-through) · caustics + swell · album color as light in the
  water · breathes with the music, hold calm when the Sound graph is not routed · ripples on
  play + drop · Water clarity slider · Fancy Ocean toggle (like Fancy Glass), on by default,
  off = still light + rolling swell. OCEAN.md §2.
- **Built:** `ocean-texture.ts` (photon-mapped caustics, lit swell crests, both tile),
  `ocean-worker.ts`, `ocean.ts`, new `.ocean` markup and CSS (no masks), `oceanFancy` /
  `oceanClarity` with New marks and agent specs, `onPlayIntent` (player.ts), `onDragLand`
  (row-drag.ts), `lookupPalette` shared by the NP card and the sea (album-color.ts).
- **Desk test:** OCEAN.md §5. **Open:** the bench for Fancy Ocean's cost line (OCEAN.md §6).

## 2026-09-22 — docs sweep against `main`

- **Why:** a cloud session checked the docs against the code on `main` (0.13.0, `de31ff7`).
  His local commits since then (0.13.1) were not pushed, so they were not checked.
- **Fixed:** HANDOFF's State of play said Live 0.9.0; its Not built yet list held shipped work
  (playlist refresh, movable rows, the sticky toast queue, the keyboard pass, rooms, AirPlay);
  Open now still named the web demo's unpushed branch. AGENT.md §4 gained `tracks`, `pick`,
  `diag`, `go`, `grow`, and its MCP table the `diag` tool.
- **His word, 2026-09-22:** the Friends desk test (FRIENDS.md §17) PASSED, and the `/j/` Listen
  Along page is deployed on the rooms worker. FRIENDS.md, ROOMS.md and HANDOFF say so now.
- **Merged into `main`** after his 0.13.1 commits were pushed. The merge was clean; HANDOFF now
  says Live 0.13.1.

## 2026-09-21 (late) — pause-source telemetry (for 0.13.1)

- **Why:** his music paused 14 s into "new trick" with no gesture in the ring. No
  `np-bus:command` either, so the tray, media keys and HomePod were unlikely; the pause
  source could not be named.
- **Built:** `player:pause {why, …}` on every playing → paused/stopped change, and
  `player:exit` on `pagehide` (DEBUGGING.md §Why did it pause). Rust stamps `from` on
  `np-command`. `outside` = no note from our code: MusicKit or WebView2 itself.
- Decided inside his ask: the 5 s note window; the `why` words; `room:<source>` for our own
  press inside a room. Ships with 0.13.1, not released. Desk test in that section, not run.

## 2026-09-21 (evening) — the web demo (branch `demo-time`)

- **Designed and built in one sitting** (WEB-DEMO.md). His forks: the real `src/` with a shim
  (1A), every surface, skin and theme (2A), a silent clock (3A), `deets.solutions/deetsmusic/demo`
  (4A), a plain box in each skin's card style, the copy step inside `release:publish`, the app's
  own hover hints.
- **The seam turned out smaller than planned:** `@tauri-apps/api` talks to Rust through one
  global, so the shim defines it and no import is aliased. **No file in `src/` changed.**
- Checked in Chrome, in the site frame too (§9.6). Desk test §10 is not run.
- `../DeetsSolutions` has a local `demo-time` branch with the page and the copied build, not
  committed and not pushed: that repo deploys from `master`, so the page goes live only when
  he says.
- Open: Settings shows every section, not only the look rows (§9.7).
- His pass on the page, same sitting: the look reaches the app's box only; the size buttons
  went (the walk and the cog's N guide instead); *Start over* stays; his line; *App page* +
  *GitHub* in the page bar; no `[ph]` left.

## 2026-09-21 (later) — the N on the title bar cog, and 0.13.0

- **The cog's N** (QUICK-SETTINGS.md §11). The panel helps a new user most, and the walk stays
  as it is. His calls: the N shows until the first press on the cog, and again while any
  `NEW_MARKS` entry is unseen; the first press clears it; existing users see it once too.
  Inside that: the corner disc of §8 with no ring (the title bar has no surface), on the
  button so it does not turn with the gear; *Show the tour again* brings it back. **§11.1 is
  not run.**
- **The re-org, felt out in a real sitting.** It helped: the CLAUDE.md line led straight to
  `NEW_MARKS` and §10, the part marker rule, a fast `docs:check`. It missed: this sitting
  started without HANDOFF or WORKLOG; HANDOFF's "Ship it" still said the version lives in
  four files (RELEASE.md §1 and `docs:check` knew seven); the release log lived only in
  Claude's memory; and moving `AGENT-SETUP.md` broke the Guide button of shipped apps until
  the stub. Fixed: HANDOFF's line, RELEASE.md §0 and §6 say seven, the log is RELEASE.md §0a,
  and `docs:check` now fails when a path a shipped app opens has no file (check 19).
- **0.13.0** — the quick panel, the New badges, the search-term right-click, the Roll back
  list fix, and the re-org. Cut from `dockin`; `main` fast-forwards to it. Publish waits for
  his word on the hand install test (§0 step 3).

## 2026-09-21 — the docs re-org, steps 1–5 (branch `dockin`)

DOCS-ORG.md §11.1a–§11.5a has the whole record. In short: every doc has front matter (status,
shipped_in, desk_test, sources, updated); `npm run docs:check` checks links, mentions, section
pointers, front matter, seven version files and `ideas/`, and the release check warns on it until
2026-09-28; the docs moved into `architecture/ cards/ features/ integrations/ ops/`
(`scripts/docs-move.mjs`); `cards/SURFACES-AND-CARDS.md` is a generated copy
(`npm run docs:copies`); `docs/AGENT-SETUP.md` is a stub for old installs' Guide button;
`CLAUDE.md` is one line per doc; and this file took HANDOFF's "Next up". The first public
release is 0.4.3 (the owner): no `shipped_in` may be older. Doc paths in DeetsSolutions,
DeetsMusicRooms, DeetsMusicFriends and DeetsSupport were re-pointed (comments and READMEs only).
**Not merged into `thirteen` yet** — the owner merges it after he has felt out the effects.


## 2026-09-20 — Branch `thirteen`: the quick panel, NOT RELEASED

> Built, committed and pushed on `thirteen`, not in any release yet. He wants **one more
> thing done in another session before the release**; ask him what it is.
>
> - **The cog's quick panel** (QUICK-SETTINGS.md): ten squares (Apple Music, Discord, then
>   five app icons from his sketches in `docs/assets/quick-settings/`, then Updates and
>   bugs, Reset and a cog = All settings). A square shows its Settings rows through the
>   card's own code (`mountSettingsParts`). He tried it in the dev app on 2026-09-20.
> - **New badges:** an N on each square until its first press (`quickSeen`), and an N beside
>   a NEW setting until hovered (`NEW_MARKS`, §10; CLAUDE.md checklist 5a). **§10.1 is the
>   one desk test NOT RUN.**
> - **Search:** a right-click on a search term pill: Pin / Remove from Recent, or Unpin.
> - **The cog changed its job:** it used to open Settings at full size. Release notes must
>   say so, because a user who presses it gets the panel now.

## 2026-09-20 — 0.12.2: the freeze on live, fixed, desk-tested and PUBLISHED

> **DONE.** Turning on *Share activity on Discord* froze the whole window — `AppHangB1`, three
> times, on the owner's own install. The cause and the rebuild are **FRIENDS.md §8.11**: the
> three `presence` commands were synchronous, so they ran their blocking named-pipe I/O on the
> UI thread, with no deadline, under a lock that the one thread that could have freed them also
> needed. `presence.rs` is rebuilt around one owner thread and overlapped I/O with timeouts.
>
> **Desk test §17a PASSED 2026-09-20** (the owner). **0.12.2 published the same day**;
> 0.12.0 and 0.12.1 stay **WITHDRAWN**, listed with their reason and no download. Checked
> against the live worker: an install on 0.11.1, 0.12.0 **or** 0.12.1 is now offered 0.12.2, so
> the frozen builds are unstuck.
>
> **Two guards came out of it, and they are the part that outlives this bug:**
> `release-check` **check 9** fails a build where a synchronous `#[tauri::command]` can reach a
> blocking call — verified by running it against the 0.12.0 `presence.rs`, which it names
> through three levels of helpers — and **`src-tauri/src/watchdog.rs`** (LOGGING.md) writes the
> line a frozen app cannot write for itself, naming the command in flight. The watchdog SHIPS.
> `autostart_get`/`autostart_set` were the one other offender and are fixed.

## 2026-09-20 — Desk tests: ALL PASSED

> **DONE. The owner desk-tested all four on 2026-09-20 and confirmed them**, and Discord Rich
> Presence — built the same day, after them — was confirmed live from the app as well
> (*"Playing, I see it accurately on discord"*). **There is no open desk test in this repo**,
> with one exception named below: the Rich Presence BUTTONS cannot be seen by the account that
> sets them, so they wait for a second Discord account (FRIENDS.md §8.4 item 3).
>
> **Then FRIENDS ITSELF was built, later on 2026-09-20 (FRIENDS.md §16), so there is ONE open
> desk test again: FRIENDS.md §17.** Steps 1–6 need one PC; steps 7–14 need **two** — two PCs,
> or the dev app beside the installed app, which have separate data dirs and therefore separate
> friend codes. The `deetsmusic-friends` worker is already deployed at
> `musicfriends.deets.solutions`, and `../DeetsMusicFriends/scripts/check.mjs` passes 18 of 18
> against it, so what §17 tests is the APP, not the wire.
>
> The four scripts are kept below. They are how these features get re-tested after a change,
> and they are the record of what "passed" meant.

**Four features were built on 2026-09-20 and all four were confirmed the same day.** They share
one sitting and one dev app. Run them in this order if you run them again — the toast queue
first, because playlist refresh's own offer is a sticky toast and step R11 leans on the queue
being right; then pins, then **movable rows**, the two whose gestures are all yours.

**Read this before you start.** Three of the four write to the schema — `playlist_refresh` is
**v11**, `pins.act` is **v12**, `row_order` is **v13** — and they are in **one untested tree**,
which is the case the one-load-bearing-feature rule exists to prevent. You asked for it that way and it is built that
way; the cost is that if something goes wrong on a real database, the first question is *which
migration*. Both are additive and idempotent, and neither touches a row that already exists.

**The doc pass is done** (2026-09-20): TOASTS §4a.7, PLAYLIST-REFRESH §10, PINS §8.6 and
MOVABLE-ROWS §12 are each marked **PASSED 2026-09-20**, and their as-built sections now record
what has been seen to work, not only what was built.

Start once, and leave it running for both:

```bash
npm run dev:app
```

Everything below that says *I fire* is `node scripts/webview-eval.mjs "<expr>"` from this
session, which runs one expression in the dev app's webview exactly as if it were typed into
its console (DEBUGGING.md §Driving the webview). **You can type any of them yourself** — they
are all on `window.__toast` and `window.__refresh`. Set Settings › Menus, hints and notices ›
Show notices to **Everything** before you start.

---

### Test 1 — the sticky toast queue (TOASTS.md §4a.7)
Past the cap of 3, a sticky toast used to be **destroyed** with its buttons unrun — a Reset
Undo, a delete confirm, the export question. It now **waits**. One file, `src/toast.ts`; no
schema, no token, no setting, and no call site changed.

Past the cap of 3, a sticky toast used to be **destroyed** with its buttons unrun — a Reset
Undo, a delete confirm, the export question. It now waits. Two read-back calls carry the proof,
and I read them, not you: `__toast.waiting()` lists what is in the queue, ask-first, and
`deetsmusic diag` shows `toast:queued` · `toast:dequeued` · `toast:dupe` · `toast:dropped {why}`.

| # | I fire | You confirm on screen |
|---|---|---|
| 1 | `__toast.queue(4)` | **Three** toasts, not four. Dismiss one → the fourth arrives, with the normal slide. Before this build the FIRST was destroyed instead |
| 2 | `__toast.queue(3)` then `__toast.push({text:"timed"})` | The timed one shows and **no sticky disappears**. Four are up for its ~3 s, then it goes by itself |
| 3 | `__toast.demo()` ×3 | Three timed, then a sticky: the oldest **timed** yields, exactly as before |
| 4 | queue one, then `dismiss()` it before a slot frees | It **never appears**, even after you dismiss two |
| 5 | queue one, `update()` it, then free a slot | The **new** text shows, not the original |
| 6 | queue a `dismissKey` notice, silence that key, free a slot | It does **not** appear |
| 7 | the same text twenty times | **Three** show (they fill the stack as any three do); nothing queues behind them |
| 8 | twenty different stickies | Three show, ten wait, seven are dropped — dismiss repeatedly and count ten arrivals |
| 9 | fill the stack + queue, then switch surface (title menu › Surface, midi → max) | The stack moves with the surface **and the queue survives** — keep dismissing, they keep arriving |
| 10 | Windows *Show animations* off, then free a slot | A waiting toast still arrives, **without the slide** |
| 11 | `__toast.queue(3)`, `__toast.queue(2)`, `__toast.queue(1,"ask")` | Free a slot: the **ask** appears before the two offers that were queued ahead of it |
| 12 | fill the stack, queue one ask, wait 30 s | Free a slot → **nothing appears**. Repeat with an offer → it still appears after a minute |

Steps 1, 2, 7, 11 and 12 are the ones that can only be judged by eye. The rest I can also
confirm from the diag ring if you would rather watch fewer.

---

### Test 2 — playlist refresh (PLAYLIST-REFRESH.md §10)

The bug: a mirrored Apple playlist cached its songs **once, ever**, so New Music Mix served
last Friday's songs until you pressed ⟳. Three read-backs are mine:

| I run | It says |
|---|---|
| `__refresh.all()` | every covered playlist: its mode, whether that is a stored choice or its kind's default, when it was last read, and whether it is due |
| `__refresh.due()` | just the ones due right now |
| `__refresh.check()` | runs the day-change check on demand, whatever the date says |

**A note on the very first run.** Nothing has ever been stamped, so **every covered playlist
is due**. That is correct and it is also the loudest the feature will ever be: the first
`__refresh.check()` will read up to 25 playlists from Apple. Expect it to take a moment and to
end with one toast. After that, stamps exist and the rest of the test is quiet.

| # | I fire | You confirm on screen |
|---|---|---|
| **R1** | — | Right-click a playlist from **Apple Mixes**: a **Refresh ▸** row, badge reading **Daily**. Right-click one of **Your Apple Playlists**: the same row, badge **Off** |
| **R2** | — | On that mix, open **Refresh ▸ Weekly ▸ Fri**. The parent badge now reads **Weekly · Fri**, and re-opening shows the tick on **Fri**. Open **Weekly ▸** with the window at its RIGHT edge: the second flyout flips to the left instead of running off |
| **R3** | — | Re-open the menu — still *Weekly · Fri*. Restart the app — still *Weekly · Fri*. Press **⟳** in the Playlists header, then re-open: **still there**. R3 is the step that catches a preference stored in the table the sync wipes |
| **R4** | `__refresh.all()` | (I read it.) That playlist reads `mode: "weekly"`, `set: true`; the others read their kind's default with `set: false` |
| **R5** | — | Set it back to **Daily**. Open a catalog mix that has never been opened: it reads from Apple **before** its rows draw, and if its songs changed a toast names it and the count. Open it again at once: **no** second read, rows are instant |
| **R6** | `__refresh.check()` | With several due: one toast, either *“…” has N new songs.* for a single playlist or *N playlists updated.* for several. **Never one toast per playlist** |
| **R7** | `__refresh.check()` | Run it twice in a row. The second time: **no toast at all** — due, refetched, nothing changed is silent by design |
| **R8** | — | Settings › Playlists › **Refresh playlists by themselves** → off. `__refresh.check()` does nothing and opening a due playlist does not read. Switch it back on: every per-playlist choice is still there |
| **R9** | — | Turn the Wi-Fi off, then open a due playlist: a **warn** toast, the old songs still show, and nothing is lost. Wi-Fi back on, open it again: it reads and the warn does not repeat |
| **R10** | — | Right-click a playlist you made here that was **never exported**: there is **no Refresh row**. Export it to Apple once — the row appears, reading **Off** |
| **R11** | — | Set that exported playlist to **Daily**, add a song to its Apple copy from the Music app, then `__refresh.check()`: a **sticky** toast offers *“…” has 1 new song on Apple Music.* with **[Get them]**, and your playlist is **unchanged** until you press. Press **Dismiss** and run the check again — it offers **again**. Press **[Get them]** — the song lands |
| **R12** | — | Ctrl+Space, type **refresh** → *Refresh playlists now* runs the same check. Typing **stale** finds it too |
| **R13** | — | The 25-per-check cap only shows with 30+ due mirrors. If your library has that many, `__refresh.check()` reads 25 and the rest read when opened. If it does not, skip R13 and say so |

**What neither of us can fake cheaply.** The *day change itself* — R6 and R7 use
`__refresh.check()`, which forces a check; only a real date change proves the hourly tick
notices one. If you want that covered, move the Windows clock forward one day with the app
open and watch for the toast within the hour. Otherwise it stays untested and the doc will
say so.

**If I need to make something stale** (to re-run R5 or R6 after the stamps are fresh), it is a
write to the dev database, so the app must be **closed** first:

```bash
python -c "import sqlite3,os; d=sqlite3.connect(os.path.expandvars(r'%APPDATA%\com.deetsmusic.dev\deetsmusic.db')); d.execute('UPDATE playlist_refresh SET fetched_at = fetched_at - 3*86400000'); d.commit(); print(d.total_changes)"
```

---

---

### Test 3 — pins, On Click (PINS.md §8.6)

Every pinned tile now carries its own verb: **Play · Shuffle · Open**, on a right-click **On
Click** row above Pin / Unpin. One pin, one verb, in all four Pinned shelves. A song pin and a
station pin are not asked — they play.

**Nothing changes until you change it.** Every pin that exists today has no verb, and no verb
means the rule its card already followed, which is Open for an album, a playlist and an artist.
That is the whole point of the default you chose.

These gestures are all yours; I read the `pin:act` and `ui:act` lines from the diag ring after
each one, and `__refresh` is not involved.

| # | You do | You confirm |
|---|---|---|
| **P1** | Right-click a pinned **album** tile in Library | **On Click ▸** above Pin / Unpin, badge reading **Open**, and the tick on Open inside |
| **P2** | Set it to **Play** | The tile plays instead of drilling |
| **P3** | Set it to **Shuffle** | It starts on a song that is not track 1 (try three times). With Settings › Playback › *Shuffle button stays on*, the toolbar Shuffle is **lit** afterwards — the same as pressing a card's own Shuffle |
| **P4** | Set it back to **Open** | It drills again |
| **P5** | Find the same pin on **Home** | It obeys the same verb. On **Open**, Home hops to the **Library** card at that album — Home has no detail of its own |
| **P6** | A pinned **playlist**, set to Play, then Open | Play plays; Open drills — in Playlists it opens in place, from Home it hops to the Playlists card |
| **P7** | Right-click a pinned **song** and a pinned **station** | **No On Click row.** Both still play on click |
| **P8** | A pinned album that is **not in your library** (pinned from Search), set to **Open** | It plays whole — there is no detail to open — and the log shows no error |
| **P9** | Re-pin something that has a verb set (Unpin is not involved: pin it again from its menu elsewhere) | The verb holds, and so does its place in the shelf (§7) |
| **P10** | Settings › Playback › **New pins open on click** = **Play**, then pin something new | The new pin plays on click. **An old pin keeps its own verb** |
| **P11** | Restart the app | Every per-pin verb is still there |
| **P12** | **Unpin** something, then pin it again from scratch | It starts on the Settings default again, not its old verb |

I can also confirm P11 and the storage from outside: the agent's SQL now exports the column,
so `select id, kind, act from pins` reads every verb.

---

### Test 4 — movable rows + the Settings search bar (MOVABLE-ROWS.md §13)

**Built 2026-09-20, in the same sitting as the three above.** Read
[MOVABLE-ROWS.md §13](features/MOVABLE-ROWS.md) before you start — it is the as-built section, and the
full desk test is §12 (20 steps). What follows is the short version and the things only you
can judge.

**The gesture is your own shape, so the first thing to check is the feel of it.** A section
header is its own grip **while it is held**: press it, hold still for **400 ms**, and it
swells, then lifts. Let go early and it just folds, exactly as before. Move early and the
press is dropped whole, so a scroll that starts on a header is never stolen. A pinned tile
has no header, so it carries a **grip bar** over the left of its cover — three dots, shown on
hover, pressed and dragged sideways.

**It writes to the schema: `row_order` is v13.** That is the fourth migration in this tree
(v11 playlist_refresh, v12 pins.act, v13 row_order). Additive, idempotent, and nothing that
exists is touched.

| # | You do | You confirm |
|---|---|---|
| **M1** | Hold a **Settings** section header, drag it above another, let go | It folds shut as it lifts, lands where the line showed, and opens again |
| **M2** | Close the card and summon it again; then restart the app | Your order is still there (it is in SQLite, not localStorage) |
| **M3** | Press a header and move **at once** | The card scrolls. No ghost, no fold change |
| **M4** | Press a header and let go **before** it swells | It folds, as it always did |
| **M5** | **Home**: hold a shelf's label, move *Pinned* to the top. Then play a song | The order holds across the rebuild. Leave it running past an hour boundary: the bucket shelf changes its label and keeps your place |
| **M6** | **Radio** (Featured view): move *Genres* above *Recents*. Switch to A–Z and back | The headers flatten out with no grip and no crash; your order is there on the way back |
| **M7** | **Playlists**: move a folder above another. Then hold a **playlist row** inside a folder and move it | The row stays inside its own section — it will not jump to another folder. A plain drag on that row still carries its songs to the Queue |
| **M8** | **Pinned tiles**: hover a pinned tile, press the grip bar, drag it one seat sideways | It moves. The same order shows on the Library, Playlists and Radio roots **and on Home**, which now follows your hand order instead of play counts (fork 12A) |
| **M9** | Drag a pinned tile by the **cover**, not the grip, onto the Queue card | It still carries its songs. This is the step that catches the gesture being wired wrong |
| **M10** | Settings › Window › **Move sections by holding** → Off | No header moves anywhere; the hover hint stops mentioning it. The tile grip still works |
| **M11** | Settings header's **search button**; type `tray` | Only *Minimize to Tray* shows, its section open, everything else hidden. No header can be moved while the field has text. Clear it: your folds are exactly as they were |
| **M12** | With **Cyber** on, search `glass` | The Glass-only rows do not appear — a row you cannot reach is never a result |
| **M13** | Press inside Library, then **Ctrl+F** | Library's own search field opens. Same in Playlists, Radio, Search and Settings |
| **M14** | Settings › Reset › **Row order** → Reset → Confirm | Everything goes back to its built-in order, and the toast's **Undo** puts your whole arrangement back |

**What I decided inside your forks** is listed in MOVABLE-ROWS.md §13.8 — eight items, the
two worth your eye being that the Settings row sits in *Window › Growing and drilling* (not
Playback), and that a **playlist row also moves by hold**, not by plain drag, because a plain
drag on that row already means two other things.

---

### Discord Rich Presence — built and confirmed 2026-09-20 (FRIENDS.md §8.10)

Your Discord profile reads **Listening to DeetsMusic**, with the song, the artist, the album,
the cover and a progress bar under it. It was measured against the real client before any code
was written (§8.4a), then built, then confirmed live from the app the same day.

**What the measurements settled**, because two of them shaped the build:

- **`type: 2` works** — the headline says *Listening to*, not *Playing*.
- **`status_display_type` is kept by Discord and ignored by the client.** Tried at 1 and at 2.
  So the headline is the **application's name**, which is the one thing you agreed to that did
  not come true (§8.4 item 1 warned it might not). Everything under the headline is Spotify's
  shape.
- **The Apple cover needs no upload.** Discord's media proxy took the plain `https` URL and
  rewrote it to `mp:external/…`. No asset keys, no extra Apple call, no logo fallback.

**Two gotchas worth keeping:**

1. Discord hides RPC activity unless **its own** Settings › Activity Privacy › *Share your
   detected activities with others* is on. The app cannot see that switch, so the Settings row's
   hint names it. A card that does not appear is this before it is anything else.
2. The card lives exactly as long as the pipe. Quitting DeetsMusic takes it down by itself.

**The one thing still open in the whole repo:** the two buttons (*Play on Apple Music*,
*Listen Along*) and the clickable song title are **invisible to the account that sets them** —
Discord's own guide says so, and the probe confirmed they are accepted. Reading them needs a
**second Discord account or a second person**, the way ROOMS.md §17 needed a second app. Until
then they are proven sent, not proven readable.

**And one thing waiting on you, not on me:** *Listen Along* points at
`https://rooms.deets.solutions/j/<CODE>`. That route is **written and committed in
`../DeetsMusicRooms` and NOT deployed** — a worker deploy drops every live room socket, so it
is your call when it goes out (it would carry the two parked `epoch` lines from ROOMS.md §18.7
at the same time). Until it is deployed, leave *Let my profile invite people to my room* off,
or the button leads to a 404.

`node scripts/discord-probe.mjs --id <app id> --case full --hold 120` re-asks every measurement
against a future Discord update without touching the app.

---

## Before 2026-09-21 — the older entries, as HANDOFF.md held them

> Moved verbatim from HANDOFF.md's "Next up" on 2026-09-21 (DOCS-ORG.md §7). Newest first,
> one bold dated paragraph per entry. Entries from 2026-09-21 on are one `##` per sitting.

**Both workers went out 2026-09-20 and are committed and pushed** — `deets-support`
(`2e36602`, the refreshed sign-in token sheets) and `deetsmusic-rooms` (`16e4421`, the `epoch`
deletion, ROOMS.md §18.7).

**2026-09-20 — four features designed on branch `twelve`. A and B are now BUILT.**

| | Feature | Doc | State |
|---|---|---|---|
| **A** | **The sticky toast queue** | [TOASTS.md](architecture/TOASTS.md) §4a | **BUILT 2026-09-20** (§4a.8). Desk test open — the table above |
| **B** | **Playlist refresh** | [PLAYLIST-REFRESH.md](features/PLAYLIST-REFRESH.md) | **BUILT 2026-09-20** (§11). Desk test open (§10, 13 steps). Schema **v11** |
| **C** | **Movable rows** | [MOVABLE-ROWS.md](features/MOVABLE-ROWS.md) | Scope closed (§0a), 10 mechanism forks open (§11.2) |
| **P** | **Pins › On Click** | [PINS.md](features/PINS.md) §8 | **BUILT 2026-09-20** (§8.7). Desk test open (§8.6). Schema **v12** |
| **D** | **A Settings search bar** | [MOVABLE-ROWS.md](features/MOVABLE-ROWS.md) §10 | 4 forks open (§11.3). Cheap — it reads the Compass's own `settingsRows()` index |

**Also closed on 2026-09-20: PINS.md §8.2a** — a new pin starts on **Play** for a song or a
station and **Open** for an album, playlist or artist (option C). Every fork in PINS §8 is now
closed, and it is the next thing that can be built; its `pins.act` column is **v12**, not the
v10 the doc used to say (v10 is Song of the Day, v11 is now `playlist_refresh`).

**What playlist refresh needs at the desk.** Steps 4, 5 and 12 of
[PLAYLIST-REFRESH.md §10](features/PLAYLIST-REFRESH.md) need a stamp moved back in SQLite or the
machine's clock moved forward a day — I can do both from this session (`query` over
`playlist_refresh`, and the clock is yours). Step 3 is the one that catches a preference
stored in the wrong table: set a choice, press **⟳**, re-open the menu.

**Why A came before B even though B was the decided one.** A fixes a live bug, not just a
missing feature: past the cap of 3, `toast.ts` **destroys** the loser (`victim.remove()`,
[toast.ts:256](../src/toast.ts)), and when all three live toasts are sticky the oldest sticky
goes **with its actions unrun**. So TOASTS.md §4's promises — *"a question always shows"* and
*"an Undo always shows too"* — can both break today: a Settings › Reset **Undo**, the export
question that gates an Apple write, or B's own `[Get them]` offer can vanish unseen. B's §7.2
notice is only trustworthy once A exists.

**Why B is the biggest user-visible win.** A mirrored Apple playlist caches its songs **once,
forever**. The once-per-session sync evicts only when a flat-list attribute changed, and Apple
rewrites **New Music Mix** every Friday without changing one — so it serves last week's songs
until you press ⟳. The owner hit this on 2026-09-19. PLAYLIST-REFRESH.md §0 has the proof and
the code comment that predicted it.

**Two schema-touching pieces must not share a tree** (the one-load-bearing-feature rule):
B's `playlist_refresh` table (§6, now v11) and C's `rank` column on `pins` (§5.2). C's pinned tiles are
its own hand-over for that reason, and they also need a **sideways** drag axis that
`row-drag.ts` does not have.

**What the owner decided this session, all recorded in the docs:** PLAYLIST-REFRESH D1–D10
(§3, including F1/F2/F3 settled in §9) and MOVABLE-ROWS §0a (sections everywhere; items only
for pinned tiles and playlist rows — radio stations and Home's other shelf tiles are out).
PLAYLIST-REFRESH §1 also settles, from signals we already have and with **no new Apple call**,
how to tell Apple's playlists from the user's — `canEdit` and `globalId` give `user` /
`catalog` / `smart`, which is what the defaults key on.

**Not started, and not to be started without an answer:** every fork listed above.

**2026-09-19 — Friends is designed and scheduled to be built** ([FRIENDS.md](integrations/FRIENDS.md)): a friend
code that stands for one person, presence, a friend's row as the way into a room, and broadcasting
what you play to Discord. Decided: no heartbeat (D1), a friend's row opens a room (D2), a "busy —
your music is not affected" toast that also fixes Rooms' raw 429 (D3), and **a new worker,
`deetsmusic-friends`** (D4). Nine forks in §11 are still the owner's, and §10 is the build order —
its steps 1 to 3 (identity, the local friend list, the Discord channel post) need no worker at all.
The owner said "implement in the evening or tomorrow" (so 2026-09-19 or 2026-09-20).
**The desk tests are clear.** On 2026-09-19 the owner confirmed every open desk test in the repo has
been run and passed — ROOMS §16.4 and §17.4, DeetsOTD §8.11, PINS §6, HOME §10.10, COMPASS §7 (the
§7.10a calculator included), STAGE-COLUMN §8, CARD-MEMORY §9, CARD-GROW §14.8 and §15.5, AIRPLAY §11
and §12.4, LOCAL-DATA §11 step 9. Each doc now says PASSED with that date. **The one exception is
ROOMS §18.7** — the four race fixes, still uncommitted in `src/room.ts` and `src/player.ts`, which is
the one piece of open ground a Friends socket would sit beside.
A related design that is NOT part of this build: [ROOMS.md](integrations/ROOMS.md) §20, a room that writes no
SQLite rows (~450 rows → ~0). Build its shape in Friends first; leave the shipped Rooms alone.

**2026-09-18 — 0.10.0 is live on the `deetsmusic` channel** (`main` at `5850210`; installer
7.4 MB). It ships listening rooms ([ROOMS.md](integrations/ROOMS.md) §16), song credits and the song pane
([CREDITS.md](features/CREDITS.md) §7), the Max stage column ([STAGE-COLUMN.md](cards/STAGE-COLUMN.md)), card
memory ([CARD-MEMORY.md](cards/CARD-MEMORY.md)), the AirPlay speaker-only tap and its in-panel
permission question ([AIRPLAY.md](integrations/AIRPLAY.md) §9.5, §12), the Compass card shapes and the turning
needle ([COMPASS.md](features/COMPASS.md) §2c, §12), DB write health ([DB-HEALTH.md](ops/DB-HEALTH.md)) and the
list-place fix ([RELEASE-NOTES.md](ops/RELEASE-NOTES.md) 0.10.0). Published at the owner’s request
without the hand install test of RELEASE.md §0 step 3, and with these desk tests then open (**all
passed since; confirmed 2026-09-19**): ROOMS §16.4 (two apps in step — the release notes announce rooms as finished, the
owner’s call), STAGE-COLUMN §8, CARD-MEMORY, CARD-GROW §14, COMPASS 15–25, AIRPLAY §11 (the claim
guard). The route answers: `GET /update/deetsmusic?v=0.9.5` offers 0.10.0, and
`/update/deetsmusic/health` is `ok`.

~~**Not done with this release:** `npm run signin:assets` and a DeetsSupport `wrangler deploy`.~~
**DONE 2026-09-20.** `signin:assets` copied one changed file (`skin.css`, +46/−4 — the
`--room-*` and card-grow tokens) into `../DeetsSupport/src/signin/`, and the worker is
deployed (`ff345ccb-f770-4662-a470-6c04d29a6c17`; `music-api.deets.solutions/signin` = 200).
The rooms worker went out the same day with the `epoch` cleanup (ROOMS.md §18.7). Both
worker trees are **deployed but not committed**.

**Small, ready to do (owner takes it next dev cycle, 2026-09-17).** `src/web.ts:1028` defers a
row press with `window.setTimeout(() => activate(r))` for one reason only: picking rebuilt the
rows, the pressed row left the document, and `dropdown.ts` then read the press as a click away
and closed the panel. Its comment says exactly that. **The cause is fixed in the primitive**
(a target no longer in the document is not a click away, `src/dropdown.ts`; ROOMS.md §16.7 has
the whole story), so the workaround is dead weight and, worse, a pattern somebody will copy.
Remove the `setTimeout` and its comment, call `activate(r)` straight, then press a hit row in
the Playlists web panel: the panel must stay open and the rows must redraw as before.

**BUILT 2026-09-18 — NP renamed to Player.** The surface that holds Now
Playing alone is called three things today, and a hover hint papers over the gap instead of
closing it: the Surface menu says **NP**, the tray row and Keep on top offer **Player**, Settings
says **Player (NP) opens at** with the hint "called NP in the Surface menu", and the Compass says
**Player (NP)**. One thing, one name: **Player** everywhere. Found in the 2026-09-18 wording pass
over [SETTINGS-INVENTORY.md](architecture/SETTINGS-INVENTORY.md); it is the only naming slip a user can trip
over.

The Surface menu also changes shape. `Mini | NP` is one flyout item cut in two
(`.flyout__split`, the search-pin idiom, `index.html` around line 126). The halves were `flex: 3`
and `flex: 1`, so Mini took three quarters and NP one. **They are now EQUAL** — `flex: 1` each.
2/1 was tried first, on the idea that a half's width could preview how much the window holds;
at the desk "Player" did not fit a third, so the width stops carrying that meaning and the
label is simply legible. The labels are also **centred** now. That was a real bug, not a
side effect of the width: the half was `justify-content: space-between`, which pins the label
to the left edge and the dot to the right, and at three quarters' width with "Mini" in it that
read as ordinary menu-row alignment. **The radio dot is now out of the flow** — absolutely
placed in the half's own right padding — so it costs no width and the label centres on the
half itself. An in-flow dot slot cost each half a slot AND a gap, and balancing it with an
empty twin (tried first, 2026-09-18) cost a second of each and made the flyout too wide.

Where the name lives, all user-facing:
- `index.html` — `data-mini-choice="player"`'s label and its `title`.
- `src/settings-card.ts` — `sizeRow("sizeplayer", "Player (NP) opens at", …)`: drop the `(NP)`
  and the "called NP in the Surface menu" clause from its hint. The `trayView` and `alwaysOnTop`
  options already read **Player**; leave them.
- `src/compass.ts:318` — the `name === "NP" ? "Player (NP)" : name` special case goes away once
  the menu itself says Player. Update `SYNONYMS` so **NP** still FINDS it (an old habit must keep
  working), and add the term to [COMPASS-TERMS.md](features/COMPASS-TERMS.md).
- `src/styles.css` — the `.flyout__split` comment says "Mini takes three quarters, NP one";
  rewrite it with the new ratio and the new name.
- Store keys stay `sizePlayer` / `player`: they already say Player, and a key rename is a stored
  shape for no gain.

**As built.** All of the above, plus: `SYNONYMS` in `compass.ts` gained `np` and `nowplaying`
→ `player`, so an old habit still finds it, and the pair is listed in
[COMPASS-TERMS.md](features/COMPASS-TERMS.md). The name was updated in ONBOARDING.md's hint ledger,
COMPASS.md, SURFACES-AND-CARDS.md, SETTINGS.md §3 and SETTINGS-INVENTORY.md (the glossary keeps
an **NP** entry that points at Player, so a search for the old word lands somewhere).
**"NP card" is left alone everywhere** — that is shorthand for the Now Playing card, which is a
different thing from the surface. The dated design logs (FUTURE-SETTINGS.md, NEXT-VERSION.md,
RELEASE-NOTES.md) keep the old name: they record what was decided under the name it had.

**Desk test.** Title menu › Surface: the row reads **Mini | Player**, the two halves are the same
width, each label is centred in its half, and the flyout is no wider than the Midi / Max rows
below need. Click between the halves: neither word moves as the dot jumps across. Pick Player —
the window becomes the player alone. Settings › Window reads
**Player opens at**. Ctrl+Space, type `np` — the Player row comes back; type `player` — same row.

**BUILT 2026-09-18 — the Settings card is regrouped.** The wording pass shipped first; this is
the organization. He decided all four forks on 2026-09-18: **1C, 2A, 3C, 4A**.
[SETTINGS-INVENTORY.md](architecture/SETTINGS-INVENTORY.md) and [SETTINGS.md](architecture/SETTINGS.md) §3 are rewritten
around it. No store key changed, so there is no migration.

**What he chose.**
- **Fork 1 = C (mixed).** *Look and feel* becomes four real sections — **Look schedule**,
  **Motion**, **Skin settings**, **Menus, hints and notices** — which is how `RESET_GROUPS` has
  split it for months. **Window keeps one fold** and names its groups instead.
- **Fork 2 = A (a real Sound section)**, and Sleep answered the same way — **then amended the
  same day**: the rows were first taken OUT of the two panels, and he put them back. The
  preferences now live in **both** places. See "The amendment" below.
- **Fork 3 = C.** *Show the day in History* stays in Playback. *Export playlists* still moved from
  Apple Music to Playlists.
- **Fork 4 = A.** Window / Window sizes / Growing and drilling.

**As built.** Fifteen sections became **twenty**: Tips · Window · Look schedule · Motion · Skin
settings · Menus, hints and notices · Home · Playback · **Sound** · **Sleep** · AirPlay · Apple
Music · Last.fm · Playlists · Rewind · Connections · Updates · Reset · Bugs · About.
- **Nine Sound preferences are rows of Settings › Sound** (Avoid distortion, Lower the song by,
  Remember each output, Match songs to, Keep albums together, Songs not measured get, Follow the
  volume of, Blend amount, Ask to keep after) **and stay in the Sound panel**. The panel is
  unchanged from 0.10.1; only the card is new.
- **All four Sleep preferences are rows of Settings › Sleep** and **stay in the sleep panel**.
  Reset gained a **Sleep** group; it had none, which is the mismatch fork 2 asked about.
- `compassCloseAway` moved from Window to Menus, hints and notices, in the card, in `SPECS` and in
  the Reset groups.
- `agent-settings.ts` sections were renamed to match the card row for row, `theme` and `skin`
  included (they are now **Theme and skin**, the Reset row's name). The Compass prints these
  strings under a Settings row, so a name only `SPECS` knew was a name the user could not find.

**The amendment (same day, his call).** 2A as first built REMOVED the nine Sound rows and the four
Sleep rows from their panels, on the rule "live actions in the panel, preferences in the card". He
rejected that: **"first time users interacting with those panels won't be going to settings."** A
panel has to be finishable on its own. Both panels were restored exactly — `git checkout` of
`sound-panel.ts` and `sleep.ts`, the markup and the CSS put back at their original lines, the
token restored and TOKENS.md regenerated — and the card sections were kept. The preference is in
two places; the state is in one. Both controls call `setSetting` on the same key and both repaint
from `onSettingsChange`, so nothing can drift.

He chose this over the two other real options: undo 2A outright, or fork 2B (one card row with an
**[Open]** button). What decided it: **`compass.ts:339` builds the Compass's Settings rows from
`settingsRows()` — the CARD — not from `SPECS`.** Under 2B, Ctrl+Space could find "Sound" but
never "Blend amount". **Fact 1 of the original fork write-up claimed the Compass reads `SPECS`
and was wrong.** Nothing was built on it: fork 1's answer does not depend on it.

It costs one line of the user guide. "A control lives in exactly one place" now reads: one place,
unless a title-bar panel and the card serve different moments — the panel while you listen, the
card while you configure. Sound and Sleep are the only such pair. Rooms is not one: a live change
there is a room command, not a setting.

**Decided inside his choice** (none of these was a fork he saw):
1. **The sub-heading is `.set__sub-head`, not `.set__group`.** `.set__group` is the bordered
   My-reports family; a group of plain rows inside a section gets a name, not a box — the card's
   own rule is "a hairline groups the section; no boxes". Same type as a section header, no
   chevron, no count, no hairline, so nothing invites a click. It is skipped by the header's count
   and by the Compass index.
2. **Sound got sub-headings too** (*Equalizer*, *Adaptive sound*), by fork 1C's own logic: its nine
   rows serve one idea in two halves.
3. **Fork 4A's group is called *Growing and drilling*, not *Cards*.** Fork 3A would have used
   *Cards* for Home + History + Rewind. Two meanings of one word in one card.
4. **Keep on top moved up** into the *Window* group. It is a property of the window, not of a size.
5. **A section with every row gated off is not drawn at all** — no empty header. Splitting Skin
   settings out created that case: Cyber sets nothing of its own.
6. **"Lower the song by" is a slider in the card, not a menu.** The panel's control for the same
   key is a ± stepper; −24…+6 dB at half-decibel steps would be 61 menu entries. `RangeRow`
   gained an optional `step`, so the slider makes the same half-decibel move as the stepper
   (arrows step one, Shift ten) and the two controls can never land on values the other cannot
   reach. Nothing else uses `step`.
7. **"Sleep at" is a menu of the whole day in quarter hours** (96 entries, the dropdown scrolls).
   The panel's ‹ › moved in 15-minute steps and `agent-settings.ts` already declared
   `step: 15` over the full day; a shorter band would have left a stored time with no option.
8. ~~The Sound panel's review question shows its line of text.~~ **Undone by the amendment.** It
   was only needed because the "Keep:" pill had left the footer. The pill is back, the words are
   its tooltip again, and `--sound-foot-pill-w` and the sleep-panel rules are restored at their
   original lines. TOKENS.md is back to 493 rows.
9. The `.set__section` element is now keyed `data-sec="<title>"`, because the fold's enter-motion
   looked the section up by index and an undrawn section breaks that.

**Desk test.**
1. Settings: the header list reads as the twenty above. Every section but Tips and About starts
   folded — including ones you had open before, which is the known `deets.settings.folds` cost of
   a rename. Open each: no empty section, no count that disagrees with the rows.
2. **Window**: three sub-headings, *Window* · *Window sizes* · *Growing and drilling*. The count
   badge says 19, not 22 — a heading is not a setting. The first heading has no gap above it.
   *Keep on top* is in the first group. *Compass closes on outside click* is **not** here.
3. **Skin settings**: under Press it holds the four record rows; under Ocean, two; under Glass,
   five with Fancy Glass on. **Switch the skin to Cyber — the whole section disappears.** Switch
   back: it returns, folded or open as you left it.
4. **Sound**: the nine rows under two sub-headings. Set *Avoid distortion* to **By hand** —
   *Lower the song by* appears. Drag it: the readout moves in half decibels. Arrow keys step 0.5,
   Shift+arrow 5. Set it back to Limiter only — the row goes.
5. Open the **Sound panel** (title bar): it is exactly as it was in 0.10.1 — both folds hold their
   settings, and the footer still has the "Keep:" pill. **Now the duplication test:** change
   *Blend amount* to **Strong** in the panel, close it, open Settings › Sound — the row already
   reads Strong. Change it back in the card, reopen the panel — the pill already reads Medium.
   Do the same once with *Avoid distortion*, which has four values and a dependent row.
6. **Sleep**: set *Sleep every day* to **At a time** — *Sleep at* appears with a quarter-hour menu.
   Pick 11:15 PM. Open the **sleep panel**: its Every day pill says *At a time* and the time row
   says 11:15 PM. Press ‹ in the panel — the card row follows to 11:00 PM.
7. **Menus, hints and notices**: *Compass closes on outside click* is the last row and still works
   (open Ctrl+Space, click a card — it closes; turn the row off, repeat — it stays).
8. **Ctrl+Space**: type `blend` → *Blend amount*, sub **Sound**. Type `wind` → *Wind down*, sub
   **Sleep**. Type `fancy` → *Fancy scrubber* under **Motion**, *Fancy Glass* under **Skin
   settings**. Each sets inline, without opening the card.
9. **Reset**: the row list gained **Sleep**. Reset it — the four sleep rows go back to Off / 22:00
   / 5 min / off. Reset *Menus, hints and notices* — the Compass rule comes back on with the rest.
10. `deetsmusic settings list Sound` and `list Sleep` from the CLI print the same labels the card
    shows. `list "Look and feel"` now finds nothing; `list Motion` does.
11. With the Sound panel OPEN, run `deetsmusic settings set soundCrossfeedLevel light` — the
    panel's pill moves under the pointer. That is `onSettingsChange` doing the work both
    controls already depended on; it is why the duplication needs no code of its own.

**Explicitly not in scope:** "web" is a coined noun across five Playlists rows that the card
never defines (found in the same review). He looked at it on 2026-09-18 and does not mind it.

**DUE: a full system health check (owner's call, 2026-09-17).** Two parts, in this order, both
from [DEBUGGING.md](ops/DEBUGGING.md) "What the tools cannot yet see — the 2026-09-17 review".

1. **Build the tooling first** (the owner builds it in an evening session): items 1–3 together —
   heaviness rows with context (skin, surface, playing, AirPlay mode, Sound, record player, tray)
   and a per-process split by `--type`; a `scripts/perf-report.mjs` reader that prints p50 / p95 /
   worst per `[perf]` name, every `panic:` line and the AirPlay verdicts across both log
   generations; `host_cpu_pct` / `host_ws_mb` columns and an `airplay` scene in `bench.mjs`. Then
   items 4–7 as time allows (new scenes, memory columns, boot trend, log retention).
   Which app each tool sees: the sampler and the reader see the INSTALLED app (the bridge's
   `/now-playing` needs the pairing token from the installed `settings.json`; `/settings` is
   gated by Agent control, so it is optional); the bench sees the dev app only, by design.
2. **Then run the check, in a session, and write what it finds here.** Performance, weight,
   system load and feature jank, over the installed app and `dev:built`: the heaviness log
   over a day of real use with the new columns; every bench scene on every skin against the
   rows in `scripts/perf-history.csv`; the dev log's click→sound, frames and input percentiles;
   the AirPlay tap after §12's desk test (`worstGapMs`, `starved_packets`, host CPU); the
   Sound graph at 44.1 kHz.
   **Open leads to close on the way:** (a) the night of 2026-09-16, the installed tree climbed
   687 → 1374 MB and 2.5 → 288 % CPU over two hours on the AirPlay loopback, with the renderer
   and GPU process flat — the growth was in a process the sampler did not name; (b) `panic:
   cannot move state from Destroyed` (tao `event_loop/runner.rs:371`) at 01:57:08 the same
   night, 40 s after the relaunched 0.9.0 finished its sync — an exit-path bug; suspects are the
   tray Quit, the updater's restart and the AirPlay teardown, each of which can touch the window
   after tao destroyed it. Needs code reading plus a reproduction on the dev app, not tooling.

**2026-09-17 — bulk delete local playlists, and the list stopped jumping to the top.**
The owner asked for one thing and the work found two bugs under it.
- **Bulk delete** ([PLAYLISTS.md §10.3](features/PLAYLISTS.md)): Ctrl/Shift+click a run of playlists,
  right-click, *Delete N playlists*. Only the **local** ones go — an Apple mirror has no delete
  path, so it is counted and named, not touched. One red sticky question for the whole set
  (**always**, even when every playlist is empty: one gesture removes many rows), the deletes
  run one after the other, and one failure does not stop the rest. `card.dropPicks()` drops the
  picks after, or the count row keeps counting rows that have left the list.
- **A right-click after scrolling jumped the list to the top** — two independent causes, both
  fixed (UI-ARCHITECTURE.md "Keeping the list's place through a re-render"). (a) A row carries
  no `tabindex` until the keys reach it, so Chromium sent the focus of ANY press to the list's
  own box, and `list-keys.ts` moved that focus to row one. It now ignores a focus that arrived
  with a pointer press. This hit **every card that adopts the helper** — the collection cards,
  Queue, History, Home, Search — not only Playlists. (b) `renderViewInto` replaces the rows'
  HTML, which drops `scrollTop`; the multi-select pick re-rendered with no save-and-restore, so
  every Ctrl+click and Shift+click also jumped. `reload()`'s save-and-restore is now the shared
  `rerenderInPlace`, and the pick goes through it.
- **Density switch keeps your place** too (the owner's call): the same rows in the same order at
  a different size. Sort and the filter toggle still go to the top, unchanged.
- On the way: `initCollectionCard` now returns a **declared** `CollectionCardHandle`. It was
  inferred, and the no-`.coll-body` early-return stub made every new member optional — which is
  why `dropPicks()` read as possibly-undefined. The interface stops the stub drifting again, and
  it records that `snapshot()` really can return null.
- No Rust change, so no dev-runner restart. **Desk test:** scroll the Playlists list down, then
  right-click a row, Ctrl+click a row, Shift+click a run, and switch Lines → Tiles — the list
  must not move in any of them; Tab into the list must still land on the first row. Repeat the
  right-click in the Queue and History. Then pick three local playlists and delete them (the
  question's counts, [Delete All], the result toast), pick a mirror with them (it is named and
  stays), and pick mirrors alone (no item at all).

**2026-09-17 — 0.9.5 is live on the `deetsmusic` channel** (`main` at `7691a66`; installer 7.4 MB).
It ships the Compass and its commands, the list keys, the Genres view and the collection sorts, card
memory ([CARD-MEMORY.md](cards/CARD-MEMORY.md)), and the dev-only sound rate override
([RELEASE-NOTES.md](ops/RELEASE-NOTES.md) 0.9.5). Published at the user's request without the hand
install test of RELEASE.md §0 step 3; he tests on the live channel and polishes as he goes.

**2026-09-17 — the Compass: BUILT, shipped in 0.9.5, the desk test runs live ([COMPASS.md](features/COMPASS.md)).**
Ctrl+Space (or Ctrl+Shift+Space) drops a bar under the title bar in every surface: the cards,
surfaces, themes and skins; every Settings row (store-backed toggles and short choices act inline);
play / pause, next, previous, shuffle, repeat, mute, sleep in N minutes; the library's songs,
albums, artists, playlists and recent stations (Enter opens the owner, Ctrl+Enter plays); a last row
hands the term to the Search card. Zero Apple calls. The same pass added **Space for play / pause**
and Enter / Space on the Search card's rows (the keyboard pass, 5B). No Rust change. Desk test:
COMPASS.md §7. Decided alone (flag): the name, the second key, Open vs Play, the inert Settings
index, the empty state, the caps (§1 "Decided alone").

**2026-09-17 — 0.9.0 is live on the `deetsmusic` channel** (published 01:52 PDT; `main` at
`14111a7`, fast-forwarded from `grower-not-shower`). It ships card grow, song and album playlist
webs, temporary web playlists, the Add-to-Library + on song rows and the Cyber skin name
([RELEASE-NOTES.md](ops/RELEASE-NOTES.md) 0.9.0). Installer 7.71 MB (0.8.0: 7.62 MB). Published at the
user's request without the hand install test of RELEASE.md §0 step 3: the user tests it on the
live channel. Open for 2026-09-18: the web build's name-search cap (PLAYLIST-WEB.md §5b; read the
`search N` part of the `web: built` log lines first).

**2026-09-17 — DeetsMusicRooms (listening rooms): BUILT and the worker is LIVE. Two apps
playing in step is still unheard.** Friends join a room with an 8-character code
(`K7QM-4XHT`); every app follows one queue and one clock, and each plays through its own
MusicKit and its own Apple Music subscription — no audio passes between apps.

- **The worker is its own private repo**, `../DeetsMusicRooms` (github deets-137). Plain JS,
  no build step, `npx wrangler` — the house shape DeetsAccounts and DeetsSupport use.
  **Deployed to `rooms.deets.solutions`, no secrets attached and none needed.**
  `npx wrangler dev --port <n>` then `node scripts/check.mjs http://127.0.0.1:<n>` drives the
  whole protocol: 28 checks, green locally and against the live host. **Wrangler 4 or newer**,
  or the rate-limit binding is silently dropped.
- **The app side** is `src/room.ts`, `src/room-panel.ts`, the `RoomBridge` in `src/player.ts`,
  `queue.setRoomQueue`, and `src-tauri/src/rooms.rs` for the `deetsmusic://room` invite.
  The panel wears the Sound panel's clothes and carries the **stage** — hollow silhouettes on
  a light grid, the heads moving only to the loudness meter (ROOMS.md §16.6).
- **Apple terms are read** (§12): no clause names group listening, the design holds on every
  clause that touches it, and the one item it raised is decided — a guest's Pause never greys
  out; under Host only it stops that guest's own app (§12.3).
- **What is left is the one thing only the owner can do: hear two apps play in step (§16.4).**
  He has a Family plan and is testing it live. **That item stays open THROUGH release until he
  confirms** — if a build ships first, it ships with two-app playback unproven, and nothing
  should say rooms work before he says so. The frame cost of the stage is also unmeasured.
- The deets.solutions site is **out of scope** (§13); the site's own status row for the worker
  is written up in `DeetsSolutions/docs/rooms-status.md`, designed and not built.

As built, end to end: **[ROOMS.md](integrations/ROOMS.md) §16**.

**2026-09-16 — 0.8.0 is live on the `deetsmusic` channel** (published 17:26 PDT; `main` =
`wakin-up` at `209c007`). It ships Sound, Last.fm, the playlist web, Stream quality, Fancy Glass
and the library reads for AI apps ([RELEASE-NOTES.md](ops/RELEASE-NOTES.md) 0.8.0). Published at the
user's request without the hand install test of RELEASE.md §0 step 3. The user confirmed on
2026-09-17: 0.8.0 is installed and works well.

**2026-09-16 — Last.fm link back: DECIDED C, BUILT 2026-09-17 (`LINK_BACK = false`, LASTFM.md §4
step 4 updated); shipped in 0.9.0.** The installed 0.8.0 connect test
(LASTFM.md §9) passed: connected in 7 s (log 17:52:38 → 17:52:45). The browser did not return to
DeetsMusic, and the log has no `lastfm: link back arrived` line and no "ignored" line. The
`deetsmusic://` scheme is registered correctly (checked in the real HKCU through WMI). Cause:
Last.fm's desktop auth (our token from `auth.getToken`) ignores `cb`; only the web auth (no token)
redirects. **Done in 0.9.0:** `LINK_BACK = false` in `src-tauri/src/lastfm.rs`; the
3 s checks finish the connect, and the user returns to the app by hand. Rejected: A (the
app brings its window forward on "connected"; Windows can block the focus) and B (switch to web
auth, where the link is the only way to finish).

**2026-09-16 — Sound: the user lives with it after it goes live, then reports back.** The Sound
panel (EQ + DeetsAdaptiveSound, phases 1–5) is built, committed and shipped in 0.8.0
([SOUND.md](features/SOUND.md) §10–§11). Before any more Sound work: now that it has shipped, the user tests it in daily
listening, gets a feel for each part (Equalizer, Match loudness, Fuller at low volume, Headphone
crossfeed, Compare) and reports back. Their report decides what stays, what changes and what goes
(SOUND.md §7 step 4). Do not start new Sound features until that report exists.
**First thing next build session:** grep the dev and installed logs for `sound:startLost` and
`sound:clockSlip` (the command is in SOUND.md §10.5). They watch for the lost song start that one
probe run showed on 2026-09-16.

**2026-09-17 — the first report from daily listening: the Match loudness line.** The user read
"Measuring" on every play and took it for a measurement that never ends. Measuring was never
broken (70 rows in `loudness`); the line was. Two fixes, committed: a song that already has a
row now ends the line with *Measured.* instead of a percentage, and the percentage on a song
without one counts up live (`renderLoudStatus()` on `onPlayerProgress`). Desk test: SOUND.md
§9 steps 6 and 7. The repeat-one lap window was reviewed and deliberately left at 1.5 s
(SOUND.md, Repeat one and the listen). This is report item 1 of SOUND.md §11 — the rest of
the report is still owed before new Sound features.

**2026-09-15 — the listening-loop review: the transport pass is next.** A review of the daily
listening loop (repeat, shuffle, playing a whole album, the queue's end, the keyboard) found
the platform sound and the loop thin. Scoped with forks in
**[NEXT-VERSION.md §12–§17](archive/NEXT-VERSION.md)**, in this order:
1. ✅ **Repeat button** (off / all / one) — §12, **BUILT 2026-09-15, shipped in 0.6.x**:
   after Shuffle, one cycling square, MusicKit `repeatMode` for *one*, a model lap for *all*
   with one buffering gap per lap, hidden in radio mode, persisted without a Settings row,
   agent + CLI verbs. **Rust (`bridge.rs`) and the CLI changed: restart the dev runner and
   `npm run cli:build` for the MCP binary.** Desk test: cycle the square (accent, the "1");
   *one* loops a song and Rewind counts each loop; *all* laps a short album (the gap at the
   wrap, then track 1 again); a station hides the square; `deetsmusic repeat all`.
2. ✅ **Play and Shuffle on a collection** — §13, **BUILT, shipped in 0.6.x**: a row of
   two half-width buttons under the hero of every song list (Library Songs root: at the top
   of the list; an album; the artist view, above its shelves; a playlist); Play = the rows in
   the current sort and filter; hover text names the list (a Library artist: every song by
   them in your library). The Search card's album, playlist and artist panes have the row too
   (the artist's: Apple's Top Songs). Desk test: Play on an album in Track Order; Popular on
   an artist; a ♥-filtered Songs root; View › Albums at the root drops the row; Shuffle turns
   the mode on; a Search artist's Shuffle plays its Top Songs shuffled.
3. ✅ **Shuffle mode** — §14, **DECIDED A + BUILT**: Settings › Playback › *Button is perma-shuffle*
   (default on) makes the Shuffle square a toggle; off = the one-shot. Desk test: press it
   (pressed look, Up Next shuffles), click a song in an album (the rest shuffled), press
   again (off; the next click plays in order); turn the row off and press (one-shot).
4. **Space for play / pause** — folds into the keyboard pass below (not a separate item).
5. ✅ **A Home card** — §15, **DESIGNED + BUILT 2026-09-15** ([HOME.md](features/HOME.md)): three mixed
   shelves (Recently Played from context runs · Recently Added, interleaved by kind, no dates ·
   a weekday/weekend × part-of-day bucket), right-click › Hide with undo, Settings › Home.
   Local but for a first-time artist photo (one call each, once ever). New in Rust:
   `added_at` + `added_at_map` (the add clock starts now) and `artist_photos`.
   Desk test: the three shelves; a playlist run shows as ONE playlist tile; Hide + Undo;
   Hide then play the same thing (it comes back); Settings › Home › Clear.
6. ✅ **A durable History card** — §16, **BUILT 2026-09-15**: reads `play_events` (14 days, 200
   rows) at mount and re-reads the last two hours on every log write; the card keeps its shape
   (hero + Previously), each row carries the time and a skip mark, and Settings › Playback ›
   *Show the day in History* (default off) puts the day in the row's subtitle. No Rust change.
7. ✅ **The playlist creation flow** — §11 → **§19, BUILT 2026-09-15, shipped in 0.6.3**:
   `Add to Playlist ▸` reached the four cards that lacked it (the Queue's rows and its Now
   Playing hero, History, the Now Playing cover) — which also means a station song files like
   any other, so "save a station's songs" is not needed. And **multi-select**
   (`src/row-pick.ts`): Ctrl+click, Shift+click, Ctrl+A, Escape. A picked set drags as ONE
   payload and right-clicks to *Add to Playlist ▸ New Playlist…*. A second pass the same day
   (§19d) took it to **every list in the app**: Library tiles (albums, artists), the Playlists
   overview, the Search card (results and drill panes), Rewind (not artists), plus *Remove N
   songs from Playlist*. Off in mini. **Shipped as 0.6.3, published to the `deetsmusic`
   channel 2026-09-15** (commits `13b879b` + `bb465ce` + `596e845`).
   No Rust change, so no dev-runner restart. Desk test: Ctrl+click five songs in the Library
   (the fill, the count row), Shift+click a run, sort the list (the picks hold), drag the set
   onto a playlist row (the ghost's count), right-click → New Playlist…, Escape; then the
   same in Up Next (Remove N songs) and History; and check mini picks nothing.
8. ✅ **A sleep timer** — §17, **DESIGNED + BUILT 2026-09-15 (branch `wakin-up`), desk-tested
   and shipped as 0.7.0, published to the `deetsmusic` channel 2026-09-16** (with §20 the
   full-time volume bar, §21 the fancy scrubbers, the hover-hint pass and the graphics ruler;
   `main` at `a129c86`). Next: the fancy-scrubber performance eval on `dev:built`.
   As built: an alarm clock left of the volume pill; its panel is a kitchen-timer dial
   (one turn = 120 min, 5-min clicks, turns back once a second), *End of song* / *End of Up
   Next* chips, a wind-down pill (the volume sinks over the last minutes, then the pause) and
   an every-day schedule (Sunset from the time zone, or a set time). The fade is a gain factor
   in `player.ts` (`setDuck`), never the stored level. No Rust change. Desk test: §17's list.
   **2026-09-16, same branch:** the Vol. pill now **grows in place on hover and scrubs
   there** (§20, fork A — the flyout is gone; mute and AirPlay sit in the grown pill), and
   the traffic lights follow Windows' order (minimize, maximize, close).
Not possible on this platform, so not planned: lyrics, crossfade, remove from
library (§12–§17 header). (Apple's Sound Check itself is not reachable; Match loudness in the Sound
panel does the same job in-app, SOUND.md §3A.) Spotify (PROVIDERS.md) is parked: Spotify's dev-mode terms block it. The vinyl disc
(VINYL.md) waits behind items 1–3.

**2026-09-15 — Authenticode signing (Azure Artifact Signing): WORKING, tested —
[RELEASE.md §6.9](ops/RELEASE.md).** Signed 0.4.4-t1 and t2 were built and published to
`deetsmusic-test`; t1 was installed by hand and updated to t2 by itself; all installed exes are
Valid. `release-check` §4 no longer checks `target\release\DeetsMusic.exe` (Tauri writes the
unsigned original back after bundling). (That test build is long gone: the PC has run real
releases from the `deetsmusic` channel since 0.5.0.)
Earlier notes: Identity validated, profile `deetsmusic` made (CN `Aditya
Sundaram` = `bundle.publisher`, no change). Auth = app registration `Deets Release Signing`,
secret in Credential Manager `DeetsMusicAzureSigning` (user chose this over `az login`, so a
Claude session can run a release; expires 2027-03-14). Built: `scripts/sign.mjs` (signtool +
Microsoft's dlib from `%LOCALAPPDATA%\DeetsTools\artifact-signing`); `release.mjs` signs the CLI
after `cli:build` and passes the exe/installer `signCommand` in a temp `--config` file
(`tauri.conf.json` unchanged); `release-check.mjs` §4 requires a Valid, timestamped signature
with CN = publisher on all three; `scripts/cred-write.ps1` saves a secret safely.
`artifact-signing-cli` was rejected (needs the Azure CLI). Committed; every release since 0.5.0 is signed this way.

**2026-09-14 — playlists §10.9, BUILT, desk-tested, shipped in 0.4.1: [PLAYLISTS.md §10.9](features/PLAYLISTS.md).**
Import to Edit (a mirror row's right-click or its hero cover; your own Apple playlist stays
linked as one row), Add to Playlist ▸ lists your own Apple playlists with the sigil (the
first add asks once), and the list splits into Made Here / Your Apple Playlists. New
Rust commands `playlist_import` + `apple_playlist_add`: **restart the dev runner.** Desk
test: import one of your own playlists (one row, Send New Songs), import an Apple mix
(unlinked), add a song to a throwaway Apple playlist (a REAL Apple write, the question
first), turn Export playlists off (the Apple rows leave the menu).

**2026-09-14 — the playlists wrap-up, BUILT, desk-tested, shipped in 0.4.1: [PLAYLISTS.md §10](features/PLAYLISTS.md)
"As built".** Drag to reorder (`src/row-drag.ts`, now shared with the queue), rename, the
*Apple Music ▸* menu (Send New Songs · Get New Songs · Make a New Copy), a red delete confirm,
named skipped uploads, covers served as `http://cover.localhost/` links, the README note, and
the Replay guard (`role`). **Schema v5; Rust changed: restart the dev runner.** Desk test: drag
in a short and a >200-song local playlist, drag the queue (it moved to the shared module),
rename, delete with songs, a Replay's menus, Get New Songs on an exported playlist (a real
Apple READ). Later: Import to edit, adding straight to Apple playlists (first-add confirm), a
separate Made Here section (§10.9). Idea raised: drag songs from any card into the Queue
(not designed).

**2026-09-14 — Playlist covers + Export to Apple Music: BUILT, desk-tested, shipped in 0.4.1** (branch
`optimus-deets`). The hero cover of a local playlist is a button (Choose Image… / Remove
Cover / Export ▸) and a file drop target ([NEXT-VERSION.md §2](archive/NEXT-VERSION.md)). Export ▸
makes an Apple copy or adds new songs to it, and asks before a write Apple can't fully copy
([PLAYLISTS.md §6](features/PLAYLISTS.md)). Settings › Apple Music › **Export playlists** (default on).
Settings › Show notices lost **Off**; a toast that asks always shows ([TOASTS.md §4](architecture/TOASTS.md)).
Same session: **Settings regrouped** (Window / Look and feel / Playback / Apple Music / Playlists /
Rewind / Connections / Bugs / About) and **`requestSetting(rowId)`** opens the card at a row
(unfold, scroll, highlight); the Add to Library and Export notices are once-notices with a
**[Settings]** button ([SETTINGS.md §3](architecture/SETTINGS.md), TOASTS.md `onceKey`).
Also: **a network drop** showed MusicKit's own in-page error box ("loadSegmentError", `MKDialog`,
not an `alert()`) beside our offline toast. Fixed with `suppressErrorDialog: true` in both
`MusicKit.configure` calls, and the stopped song now **resumes where it stopped** when Apple
health next finds the network back ([TOASTS.md](architecture/TOASTS.md) §Apple health, offline row). Shipped in
0.4.1; no test against a real Wi-Fi drop is on record.
**Rust + `tauri.conf.json` changed: restart the dev runner.** An export is a REAL Apple
write — test with a throwaway playlist and delete its copies in the Music app.
**Export desk-tested the same night:** the first tries made empty copies because Apple's create
reply is gzip-compressed (fixed: `reqwest` `gzip` feature). An exported playlist now lists as
one row (the local one; the linked Apple copy is hidden), with the Apple Music sigil, the
copy's Apple artwork when it has no cover of its own, and "Exported on <date>" in its hero.

**2026-09-13 — Apple terms + D.7 pass, built, Worker deployed, app part shipped in 0.3.1** (branch
`toast-time`; decisions and the origin probe in [RELEASE.md §7](ops/RELEASE.md) "Revised
2026-09-13"). App: Apple Music icon on the playlist badge, Settings › About notice, README
privacy + trademarks, real MusicKit `app.build`, MUT redacted in the log, `Origin:
http://tauri.localhost` on every Rust call to Apple, sign-in on fixed ports 47831–47833,
refresh margin 3 days. Worker (`../DeetsSupport`, since committed, **deployed 2026-09-13**,
version `5771f7e5` + secrets): 14-day shared token per 7-day window, `mint_counts` table
(created with `--command`; `--file` imports fail with auth error 10000), `TOKEN_ORIGINS`
claim built but empty. **Key rotated:** the Worker signs with **`63Y9S9P5Z8` (DeetsMusic
PRD)**; `22CB27A4ZK` is **revoked**. Dev signs with **`WPYRNBYCRT` (DeetsMusic DEV)** —
`src-tauri/secrets/apple.json` points at it (the old `.p8` stays in that folder). Right after
the revoke Apple answered inconsistently for a while (the PRD Worker token flipped 200/401,
the brand-new DEV key returned 500, a local PRD token with the same claims got 200) — read as
Apple propagating the key changes; re-verify both keys before trusting either.
Every `.p8` is copied to `Documents\Deets' Secrets` (README there maps ids → apps;
`5685728SWS` is DeetsRadio). **Never delete a `.p8`.** Note: 0.3.0 installs keep a 15-day
margin, so against 14-day tokens they refetch on every launch until they update.

**2026-09-13 — Apple health: say why Apple Music stopped, heal without the user, desk-verified
and shipped in 0.3.1; the sign-in fixes below in 0.3.2** (branch `toast-time`). Found live after the key rotation: MusicKit showed
"Unable to prepare for playback." as a native dialog, the Account row still said Connected,
the sign-in page said "Error: Unauthorized", and a play-only install never healed (only a
Rust call triggered the token refetch). Built: `apple_check` (which token Apple rejects, with
the bounded heal) + `apple_auth_status` (the page reports failures) in `apple.rs`;
`apple-health.ts` (one toast per cause, Account row states, 5-min recheck while Apple-side);
`requireSignIn` on every play path; every MusicKit `alert()` routed to player.ts; play retry
after a heal; the Worker `notice` shown at launch. Bounds and copy: [TOASTS.md](architecture/TOASTS.md)
§Apple health rows. **Rust changed: restart the dev runner.** Test: sign out → play (toast +
Sign in button); sign in; the installed 0.3.0 stays as it is until a new installer. The
hosted sign-in (DATA-ARCHITECTURE §2a, another session) can reuse `apple_auth_status`.
**Sign-in error routes closed (2026-09-13, same day).** Found live: MusicKit revokes its token
after one auth error and its `_webPlayerLogout` can log the token out AT APPLE; the loopback
page then returned that dead token from its own storage and said "Done!". Built: the page
clears its storage before MusicKit loads; Rust checks a delivered token (`/v1/me/storefront`
403 → failed sign-in, not saved); a `/v1/me` 403 anywhere emits `apple-signin-rejected` →
"Apple Music signed you out" (the launch-time sync no longer fails quietly); the restore
re-injects only when the health check says the sign-in still works; sign-out clears
MusicKit's in-memory token (`musicUserToken = ""`, no logout call). Decided: keep MusicKit's
own logout (option B); disabling it would modify MusicKit JS internals (Apple DPLA §3.3.6.D.1).
**Never call `__music.unauthorize()` in a test** (RELEASE.md §1a).
Then, found in the desk test: a sign-in after MusicKit had dropped its token left MusicKit
unauthorized until a restart (only `initPlayer` injected the token, and the failed plays
raised no error — MusicKit showed only its own dialog). Built: Rust emits
`user-token-changed` on capture (and clears the cached health answer), player.ts injects the
new token at once, and `requireSignIn` restores MusicKit before a play when it is signed in
but unauthorized. **Desk-verified 2026-09-13 in the dev app:** launch with a dead token →
"Apple Music signed you out"; Sign out → play → sign-in toast; Sign in → Apple's real screen
→ a song played with no restart. Shipped as **0.3.2**.

**Next version — the hosted sign-in page (DATA-ARCHITECTURE §2a) must handle these odd
cases, not only the happy path.** Carry every lesson from today into its design and desk test:
(1) never reuse a stored token (clear storage before MusicKit loads); (2) the app checks a
delivered token (`/v1/me/storefront`) before saving it; (3) a failure the page sees reaches the
app at once (`AuthStatus::Failed`), including Apple's `AUTHORIZATION_ERROR` on a closed window;
(4) a stale or second tab never says "Done"; (5) a token Apple logged out (MusicKit's own
`_webPlayerLogout`) leads to a working re-sign-in, not a loop; (6) the page says in plain words
what happened and what to do, for each of these; (7) Apple's post-rotation flapping (200/401
for 15+ min) does not end in a saved dead token. Test each one on purpose before shipping it.

**2026-09-13 — Library virtualization (option A, windowing): BUILT on `optimus-deets`,
measured, scripted checks pass, desk-tested and shipped (7dbf56f).** `src/collection-window.ts`; how it
works: UI-ARCHITECTURE.md §"Long lists: windowing"; before/after and the hand-test list:
**[LIBRARY-VIRTUALIZATION.md](architecture/LIBRARY-VIRTUALIZATION.md)** §Results (skin flip 395–558 →
16–40 ms; cold grid drag 75–82% dropped with 345 ms long tasks → 1–4%, worst 8–21 ms; DOM
23k → ~1k nodes). **Next RAM lever, documented not built:** WebView2 `MemoryUsageTargetLevel`
Low while hidden / minimized — DEBUGGING.md §"Memory: where the installed app's ~386 MB goes". Proven fallback if A stalls: option B (`content-visibility: auto` on rows / 60-tile
blocks), measured in DEBUGGING.md. Also shipped that day: the ambient skin layers
(compositor-only, `--ambient-fps`, paused when hidden) and Settings › Window › **Animate
backgrounds** — both need a fresh installer to reach the installed app.

**2026-09-13 — Hosted sign-in page + deep link: BUILT, Worker DEPLOYED (version
`0ef715d2`, 18:40), desk-tested end to end in Edge the same night** (branch `optimus-deets`). The browser sign-in now opens
`https://music-api.deets.solutions/signin` (the Worker's `/health` answering), else the
loopback page. The page returns the MUT with a `deetsmusic://auth?n=<nonce>&mut=…` link
(a debug build: `deetsmusic-dev://`), so the MUT never passes through the Worker. As built,
with the differences from the plan: **[DATA-ARCHITECTURE.md §2a](architecture/DATA-ARCHITECTURE.md)**;
test seams: DEBUGGING.md §Sign-in. Files: `apple.rs` (`begin_hosted`, `handle_link`,
`accept_token`), `lib.rs` (single-instance argv → `handle_link`; debug registers its
scheme), `plugins.deep-link` in both Tauri configs, `apple.ts`/`main.ts` (`connect(local)`,
the "Use local sign-in" link under the Account note), `scripts/signin-assets.mjs`
(`npm run signin:assets` copies the app's look into `../DeetsSupport/src/signin/`), and in
`../DeetsSupport`: `src/signin.js`, `wrangler.jsonc` rules, the router (since committed there).
**Verified in the dev app against a `wrangler dev --remote` preview:** the page renders
themed; every link case (stray, wrong nonce, replay, `error=`, refused token, real token
→ Connected, a hosted link after the local page took over); the Worker-down fallback; the
Account-row link. **Not yet verified (needs Apple's own window, the user's step):** Apple's
popup → the automatic `deetsmusic-dev://` return in Chrome and Edge, the Return button, the
Access Request screen's host name + icon, browser history not keeping the link, and a
Worker-page MUT (PRD key) working with the DEV key (§2a desk-test list). **Deployed
2026-09-13 evening** (`npm run signin:assets`, then `npx wrangler deploy` in `../DeetsSupport`;
that repo's changes have since been committed). The live page answers at
`music-api.deets.solutions/signin`; a build falls back to the loopback page only when that
GET fails. Same evening: the Account button cancels a waiting sign-in on a second click,
and the local page reports its own close (§2a "Cancel"). **Desk test result (2026-09-13,
late): the full hosted sign-in works in Edge** — dialog → Open → Connected. The earlier
"Edge drops the link" was not a browser or app bug: the dev app had been launched from a
Claude desktop session, whose MSIX package redirects registry writes into a private hive,
so the scheme was never really registered (§2a "RESOLVED"; Known gotchas below). A
successful sign-in now shows "Sign-in complete! Enjoy!" (`success`, `all` tier). The
DeetsSupport page's "Signed in" copy was shortened to match; **it needs `npx wrangler deploy`
in `../DeetsSupport`**. Keep the loopback page for one release as decided (§2a fork 5).

> **Committed means tested.** Aditya runs the app constantly and tests as he goes, so
> anything already committed works unless this file says otherwise. Confirmed in use
> 2026-09-11: the extension, the mini/midi/max layouts, stations, and the CLI. Do not
> label committed work "untested" or add a test step for it to a roadmap.

**Public release (decided 2026-09-09, next session)** — the repo is already public and the
secret audit is clean (the `.p8`/MUT/`dev-dumps` were never committed in any branch). The
blocker is that a MusicKit key needs a **paid Apple membership**, so no ordinary subscriber can
run the app. Fix: a **Cloudflare Worker on deets.solutions mints the developer token** — long
lifetime, open endpoint rate-limited by IP, local signing kept as the dev seam. Full build
order, across all three repos, is **[RELEASE.md](ops/RELEASE.md) §7**. Also still needed before
posting: **screenshots** (there are none anywhere), a **GitHub Release** with the installer
attached (none exist), and a plain note about SmartScreen (installers are signed from the
first release after 0.4.3, but a browser download can still warn until reputation builds —
RELEASE.md §6.9).

**Before release: polished keyboard control (added 2026-09-13; first slice built 2026-09-17).**
Every action a mouse can do must also work from the keyboard, with a visible focus ring. Built
2026-09-17 ([COMPASS.md](features/COMPASS.md)): **Space plays / pauses** when nothing that takes Space has
the focus; Enter / Space on the Search card's rows; **Ctrl+Space, the Compass** — a bar that
reaches every card, setting, transport verb and library item; and, later the same day, the
**list keys** (`src/list-keys.ts`, COMPASS.md §5): Tab into any list, arrows, Home / End,
Enter, the Menu key, Escape = Back, in every card. Still open: hover-only controls (the Search
Add-to-Library square) only show on `:focus-visible`; the Sort / View popovers take no arrows. The fixed shortcut set is in [NEXT-VERSION.md](archive/NEXT-VERSION.md)
(`Ctrl+K` Search and friends).

**2026-09-11 — the Worker grew into a support back end.** The mint is now one route on
**`DeetsSupport`**, which also holds the status / suggestions / issues boards, anonymous
report intake and **remote config** for every Deets app. Scope:
**`DeetsSolutions/docs/support.md`** (source of truth for the repo, hosts and schema);
RELEASE.md §7 stays the source of truth for the mint itself, and now says: **60-day token,
15-day margin, one refetch on a 401, 30 req/60 s per IP**. The app compiles in
`music-api.deets.solutions/token`, never the `support.` host.

**The worker is built and deployed (2026-09-11)** — `../DeetsSupport`, both hosts live, `/token`
smoke-tested against Apple; the repo has no commits yet. Decided the same day: config rides
`/token` from a `CONFIG` **var** (no D1 on the mint path); the app re-runs MusicKit configure
after a 401 refetch (an event from Rust); `/health` signs a throwaway token. **Step 2 is built
and desk-tested (same day: `apple.json` moved away → `source=worker`, playback fine; a dead
cached token → one 401 refetch heals search AND an already-configured MusicKit):** `apple.rs` resolves the token once in `setup()` — local key,
else `developer-token.json`, else the mint — and `api_get`/`api_post` retry once after a 401.
To test the stranger's path: move `src-tauri/secrets/apple.json` away and start the app; the
log line `token: source=worker` confirms it. **Rate-limit finding (same day):** the
`unsafe.bindings` ratelimit form is inert; use the top-level `ratelimits` key (done here and
in all five sibling workers, redeployed and pushed the same day). Then,
on this side: the rolling log file, the report form, and **My reports** in Settings. The page
design and the report fields are the user's own pass.

**0.2.2 installer built 2026-09-11 late (`installers/`), for a desk pilot the next day:** the
log, the incremental sync, deets-airplay 0.2.1 (its log rotates too; DeetsAirplay 0.1.2 was
built the same night). Branch `polish`, not yet merged to `main`.

**Logging: steps 1–4 of [LOGGING.md](ops/LOGGING.md) built 2026-09-11, all four desk-verified
(the flush blocks, the unload flush, the incremental line `1 new in 1 page(s)`).**
`src-tauri/src/log.rs` is the rolling `<app_data>/deetsmusic.log` (512 KB × 2, dated lines,
three levels, a panic hook, JWT / `Bearer` scrubbed at the write boundary); the old
`bridge.log` is adopted as `deetsmusic.1.log` on first run and `bridge::log` is an alias.
Startup, token source, every Apple ≥ 400 (status + path), library sync, enrich batches,
AirPlay, sign-in outcomes, migration and the bridge now write to it. `diag.flush()` appends the
front-end ring on an uncaught error, on unload and from **Settings › Bugs › Open log folder**.
Still to do: step 5, the report form + My reports (DeetsSolutions `docs/support.md`). **The log's first catch:** the
startup library sync was a full ~40-request pass on every launch; it is now **incremental**
inside a six-hour window (newest-first, stop at the first cached song, upsert only; the
refresh button and a stale cache still run the full pass, which stamps `meta.full_sync_at`
in the cache db) — FUTURE-SETTINGS.md §21 holds the window as a later Settings row. Also fixed that day: `npm run
dev:app` opened TWO full windows — the dev overlay's bare `windows` array replaced the real one
(JSON merge patch), so the tray label lost `tray.html` and loaded the app; the launcher now
stamps "(dev)" onto the full window objects.

**AirPlay: in v0.2.0, desk-tested in dev.** See [AIRPLAY.md](integrations/AIRPLAY.md): the sender is the
shared `deets-airplay` crate (git dependency on DeetsAirplay, pinned by `rev`; read that
repo's CLAUDE.md "Never" list before touching wire code). Decisions are locked in §5; v1 =
"All PC sound", the per-process path is parked for v2 (§10). **0.2.1 is desk-tested installed:
prompt shown, speaker plays.** Open: the firewall prompt frightens a first-time user — preface
it with an in-app confirmation or a toast (AIRPLAY.md §9 item 5; toasts exist now, TOASTS.md).

**2026-09-12 — the click-to-sound pass (branch `polish`, desk-tested via the MCP).**
Dev-only telemetry (`src/perf.ts`, [DEBUGGING.md](ops/DEBUGGING.md)) measured every stage
from click to the media element's `playing` event, then five changes landed
([QUEUE.md](features/QUEUE.md) windowing, [UX-COVERUPS.md](architecture/UX-COVERUPS.md) §4–5): the track
store notifies only when a transient ingest added something and the Library card ignores
transient ingests (a full 3,895-row re-render on every click, 100–370 ms, gone); the click
click feeds the clicked song alone as a MediaItem descriptor from the cached play
parameters (`setQueue` ~5 ms; its network resolve, 130–1300 ms, gone), then grows by id
at once (8) and to 200 after 1.5 s — **MusicKit's auto-advance cannot load a descriptor
item** (found and fixed the same day: it ends with no item), so everything after the
clicked song is id-resolved; MusicKit + the Widevine module warm at idle 1.5 s after
launch; a song that fails to start heals by re-window (explicit Next, auto-advance, and a
dead id in the grow all verified). Our part of a click is now ~10 ms; what remains is MusicKit's own
teardown/lookup/license/buffering, 1.0–1.7 s warm and 1.7–1.9 s cold to audible. The
next levers were settled 2026-09-13: hover pre-insert **skipped**; the launch story is a
setting, [FUTURE-SETTINGS.md](FUTURE-SETTINGS.md) §22 *Play on launch* (last song / a
station / a playlist in order or shuffled / a song or album, plus starred playlists as a
random pool), documented, not built. Library windowing (option A) is **built** — see the
2026-09-13 entry above and [LIBRARY-VIRTUALIZATION.md](architecture/LIBRARY-VIRTUALIZATION.md) §Results.
**Same day, built and verified:** the queue **restores across sessions** — one JSON blob
in the cache db's `meta` (`queue-persist.ts`, QUEUE.md "Restore across sessions"), the
**Restore on launch** settings row (*Last song* default / *Up Next* / *Nothing*), Play
with nothing loaded resumes the restored plan. It restores the plan only: pre-feeding
MusicKit was probed and rejected (`setQueue` fetches nothing, no `prepareToPlay`;
UX-COVERUPS.md §4), so the first Play still pays the cold cost.

**The v1 push** — sequence discussed 2026-07-03 (each item still wants its own design/confirm
pass before building; the user directs):
1. ✅ **Settings card** — built 2026-09-10 as the **hybrid** ([SETTINGS.md](architecture/SETTINGS.md)):
   the title menu keeps Theme / Skin / Surface / Account + one **Settings…** row that
   summons the card; the card hosts the rehomed toggles (Always on Top, Minimize to Tray,
   hover menus, Library Add, the Extension block), eight FUTURE-SETTINGS rows (§1 §4 §5a
   §5b §7 §8 §14 §16) and the **Rewind gate** (hidden until 50 play starts). One typed
   store, `deets.settings`. In use.
2. **Release packaging** — secrets/cache out of `CARGO_MANIFEST_DIR` into proper app dirs,
   MUT into Windows Credential Manager, an installable build (the one true v1 blocker).
3. ✅ **SMTC / global hotkeys** — built 2026-09-10 as a **native session** (`src-tauri/src/smtc.rs`,
   registered on the main HWND from `setup`, fed by `np_publish`). The Chromium route was
   probed and found half-working: media keys toggled play, but WebView2 never registered a
   session, so the Win11 overlay stayed blank. The probe (`media-session.ts`) is deleted and
   Chromium's `HardwareMediaKeyHandling` is disabled in `tauri.conf.json` so a key press is
   handled once. Overlay buttons / keys / the overlay scrubber arrive as the same `np-command`
   events the tray panel sends. In use.

**Built 2026-09-08, in use** (each has its own doc — read it before
touching the area): the **tray icon + panel** and **Minimize to Tray** ([TRAY.md](features/TRAY.md));
the **browser extension + loopback bridge** ([EXTENSION.md](integrations/EXTENSION.md), source in
`extension/`, shipped inside the NSIS installer with a post-install prompt). The app icon is
now the DM mark (`app-icon.png` → `npx tauri icon`). The Web Store listing is the user's step.
**2026-09-09 polish:** tray left-click now pops the *app* as mini at the cursor
(TRAY.md §1; the panel moved to the right-click menu); the extension's status line
slides/crossfades instead of jumping; "Not it?" opens a mini Search card (songs +
albums, `/search`); the popup re-reads the tab every 2 s. **Pairing code dropped**: the
bridge trusts the extension's `Origin` (EXTENSION.md §3). Tray right-click *Open* now
restores the real app (full surface + pre-pop position). Mini = one wide column, one
card under Now Playing (user-led from here). **Surfaces:** all three width cutoffs are back
(mini: in < 340 / out > 350 · midi ↔ max at 820 ± 40; `minWidth` lowered to 320 so the
flip into mini is actually reachable) — the user is evaluating resize-into-mini alongside
the tray flyout and the menu pick. **Next:** the mini composition, piece by piece.
**2026-09-09, branch `maxmaxxing` (merged):** the **max composition** (stage + anchored
queue + 2×2 bento, [SURFACES-AND-CARDS.md](architecture/SURFACES-AND-CARDS.md) build order #4); the
mini transport row stacks its side buttons when they'd overflow; and the **agent/CLI
routes** on the bridge (`/command` `/play` `/queue` `/history`, [AGENT.md](integrations/AGENT.md)) —
plus the `deetsmusic` CLI + MCP binary in `cli/` and `npm run dev:app` for dev alongside the installed app.
**2026-09-09, 0.1.3 (installer line, user-tested):** **one instance only** — the pinned
taskbar button now activates the running app instead of starting a second process
([TRAY.md](features/TRAY.md) §5); *Open DeetsMusic* is one **clean cut** (hide → resize hidden →
place → show) instead of a visible grow-and-travel; the window **position survives** × and
restart (`settings.json` → `windowPos`); and the NSIS installer **stops the bundled CLI**
before install/uninstall, which is what a half-uninstall of 0.1.2 cost us
([RELEASE.md](ops/RELEASE.md)). `npm run release` now archives each setup exe into `installers/`.

**2026-09-10, branch `release-prep` (merged):** **stations in Search** (a fifth search type,
[SEARCH.md](features/SEARCH.md)); the **native Windows media session** (`smtc.rs`, item 3 above); the
**radio UX pass** ([STATIONS.md](features/STATIONS.md) §3b — the station is Up Next's last row, Stop
Station in three right-click menus, the station resumes after a break-out block, Stop leaves
the last song paused); **Library Add now defaults ON**. Second batch, same day: the **Add to
Library square** on Now Playing (+ / spinner / ✓, [FAVORITES.md](features/FAVORITES.md)); the **max
stage volume row** (mute · slider · a hidden AirPlay square; the titlebar pill stays;
`onVolumeChange` in `player.ts` keeps every control in step); the **Settings card + hybrid
menu** ([SETTINGS.md](architecture/SETTINGS.md) — one `deets.settings` store, the v1 rows, the Rewind gate
at 50 play starts; **Play Now now defaults to "Song and rest of list"**). Third batch, same day: **AirPlay**
([AIRPLAY.md](integrations/AIRPLAY.md)) — `../DeetsAirplay` is now a library crate (`crates/airplay`) this app
depends on (git, pinned by `rev`); the "Play on" panel behind the AirPlay square (pill
panel in mini/midi, stage row in max), **v1 = "All PC sound"** (loopback of the default
output; the PC keeps playing), one volume slider driving the speaker, now-playing text +
cover to the speaker, no Settings rows. **Connected and played on the desk.** The per-process
"DeetsMusic only" path is built, probe-verified, and parked for v2 behind `V2_PER_PROCESS`
(AIRPLAY.md §10 lists the five things learned about it). Also that evening: **per-speaker
remembered volume** (20 % on a speaker's first use), **Settings › Agents** (Agent control
switch, default on, gating the six agent routes with a 403; "Copy setup for" Claude Desktop /
Claude Code / Cursor / Other; the plain-words [AGENT-SETUP.md](integrations/AGENT-SETUP.md)), and
**Start with Windows** (HKCU Run key, `--tray` launch starts hidden; seeded once on the first
installed run, DeetsAirplay pattern).

**Deferred, when prioritized:** **DeetsWeather** ([ideas/DeetsWeather.md](archive/DeetsWeather.md);
its own-station premise needs a rethink — that engine was dropped) · **CLI / local-agent
control** · **mini/max surface compositions** · **virtualized scrolling** (only once libraries
get large).
