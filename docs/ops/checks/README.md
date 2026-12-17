---
status: sop
desk_test: none
sources: [docs/ops/checks/sound-cap.mjs, scripts/shots.mjs, docs/ops/checks/rewind-sweep.mjs, docs/ops/checks/rewind-data.mjs, docs/ops/checks/sweep-helpers.mjs, docs/ops/checks/sweep-read.mjs, scripts/readability.mjs, docs/ops/checks/readability.mjs, docs/ops/checks/readability-sheet.mjs, scripts/webview-eval.mjs, docs/ops/checks/drop.mjs, docs/ops/checks/license-fail.mjs, docs/ops/checks/smooth.mjs, docs/ops/checks/smooth-monitor.js, docs/ops/checks/mb-support-probe.mjs, docs/ops/checks/lastfm-refresh-probe.mjs, docs/ops/checks/album-sum-probe.mjs, docs/ops/checks/cpu-split.ps1, docs/ops/checks/spin-rate.ps1, docs/ops/checks/page-sample.mjs, docs/ops/checks/ipc-timing.mjs, docs/ops/checks/refresh-hint.mjs, docs/ops/checks/spin-fps.mjs, docs/ops/checks/spotify-probe.ps1, docs/ops/checks/smtc-thumb.ps1, docs/ops/checks/fetch-wrap.mjs, docs/ops/checks/layers.mjs, docs/ops/checks/playlist-sort.mjs, docs/ops/checks/now-mark.mjs, docs/ops/checks/forward-click.mjs, docs/ops/checks/forward-swap.mjs]
updated: 2026-12-16
---
# Checks — the archive of re-runnable test scripts

His ask (2026-10-01): a shots list or a drive script written for a desk test is kept here, with
a description, so it can run again later: for a regression check after a change, or to compare
two versions. `shots/` is gitignored, so a list kept in `shots/scratch/` is lost; this folder is
tracked.

Terms:
- **A shots list** is a JSON file for `scripts/shots.mjs` (SHOTS.md §3, §5b–§5f). It runs the web
  demo (the real UI, mock songs, a fake MusicKit) in headless Edge. No dev app is needed.
- **A drive script** is a Node script that drives the DEV app over CDP (DESK-TESTS.md §1). It
  needs `npm run dev:app` or `npm run dev:built` running.

## 1. How to add one

1. Build and debug it in the scratchpad (`node scripts/shots.mjs --scratch <name>`).
2. When it shows what the desk test needs, copy it here with a plain name.
3. Give the list these top-level fields (the runner ignores the ones it does not read):
   - `about` — what it shows, in one or two sentences.
   - `desk_test` — the doc § it covers.
   - `made` — the date.
   - `pass` — what a pass looks like in the strips, the probes and the `[perf]` lines.
   - `run` — the command line.
4. Give each shot an `about` and a `covers` (the doc it belongs to).
5. Add one row to §2.

A list here writes to `shots/<list name>/<version>/`. So a run on the next version sits beside
the last one, and the two can be compared strip by strip. `--tag <word>` keeps two runs of one
version apart; `--vs "--token=value"` runs a variant beside the first (SHOTS.md §5f).

## 2. The archive

| File | Kind | What it checks | Desk test | Made |
|---|---|---|---|---|
| [lastfm-paused.json](lastfm-paused.json) | shots list (dev source) | Cached and expired facts, Stats, Song Credits, playlist reconnect, Playback and scrobbling controls with reads paused | [LISTENERS.md](../../features/LISTENERS.md) | 2026-12-16 |
| [space-play-pause.json](space-play-pause.json) | shots list (dev source) | Play/Pause on Space with real keys and clicks: Off, Space presses a clicked Next again; On, Space pauses and plays after a click on Next and on a focused Library row, types a space in the Search field and the Compass, and a held Space (repeats) toggles nothing. A list must be playing first | [COMPASS.md §5](../../features/COMPASS.md) | 2026-11-16 |
| [compass-apple.json](compass-apple.json) | shots list (dev source) | Apple Music in the Compass, the 9 desk-test steps: the … chip, the count, Tab to the chip, no call under 3 letters or for a sum or a command, one call when typed fast, the Search card's cache, Enter on an album, Ctrl+Enter on a song (plays it), a failed call (forced), a close during the pause. Counts `catalog_search` calls. A term asked once is cached for the app session: restart the dev app (or change the terms) before a rerun | [COMPASS.md §2e](../../features/COMPASS.md) | 2026-11-16 |
| [restricted-fake.js](restricted-fake.js) | page hook (dev app, `webview-eval`) | MusicKit refuses chosen songs with CONTENT_RESTRICTED, on a load and on its own advance, so the restricted-song paths run on an Apple ID that allows explicit songs | [QUEUE.md § Restricted songs](../../features/QUEUE.md) | 2026-11-16 |
| [usage-worker.mjs](usage-worker.mjs) | check script (a local worker) | The usage routes on `wrangler dev`: the app's day and the report key (a retry writes nothing), the owner channel, the applied move and a forged one, a download, a rollback, the settings and health reports, the Setup.exe sources and a cut download, a HEAD, the 2-day key expiry by the cron. 27 cases with expects; wipes only the local dev / owner / 9.9.9 rows; refuses any base but localhost | [USAGE-COUNTS.md §13.1](../../features/USAGE-COUNTS.md) | 2026-10-27 |
| [glass-rise.json](glass-rise.json) | shots list (dev source) | A skin change into Glass (Press → Glass, Fancy Glass off): the veil, then Glass's rise; no dark band under any title while the cards come in (the painted frost under a transform). Run with `--tag` to keep a before and an after | [GRAND-OPENING.md §12](../../features/GRAND-OPENING.md) | 2026-11-02 |
| [paged-card-motion.json](paged-card-motion.json) | shots list (dev source) | The update card's open and close in Glass: the card comes up from below while the cards behind fade out, then leaves upward while they rise back in; probes check the skin, the card open, and nothing left after the close | [GRAND-OPENING.md §12](../../features/GRAND-OPENING.md) | 2026-11-02 |
| [grow-review.json](grow-review.json) | shots list (dev source) | The card grow motion, Max first: wide, tall, Fill and the Queue up in all six skins; then wide to the left, tall down, wide → Fill, a switch to another card, a press outside, two columns, two rows, reduced motion, and Midi, in his look. Each opens, holds, then Escape; probes end clean (no grow, no leftover class) | [CARD-GROW.md §20, §21.4](../../cards/CARD-GROW.md) | 2026-10-20 |
| [grow-breakit.json](grow-breakit.json) | shots list (dev source) | The Sonnet break-it cases for a grow, Max first: a collapse during a Fill (it turns back), Escape during an open, Metal's edge, *Layout for Max* in Midi, wide → tall, Pin through Fill, the edge bar's double click, a surface or layout change mid-open, the two-card geometry, a skin change mid-open, reduced motion, the Midi Grow button pressed twice | [CARD-GROW.md §20, §21.4](../../cards/CARD-GROW.md) | 2026-10-20 |
| [drill-review.mjs](drill-review.mjs) → drill-review.json | shots list (dev source), made by a script | The drilldowns on his layouts: Go to Album from History (the swap) with his *Grow on album or artist* row and with it Off in all six skins, the album's artist inside Search (the pane slide), Back; cold, a Back mid-slide, Go to again, reduced motion, Midi's Library. Every shot ends with his layout, no grow, no copy (probes with `expect`); the motion monitor watches each one. Plays nothing; the cold shot reloads the page | [CARD-GROW.md §22](../../cards/CARD-GROW.md) | 2026-10-21 |
| [grow-settle.py](grow-settle.py) | check (Python, Pillow) | Nothing changes after a grow's motion: each recorded step's last motion frame against the picture 360 ms later; a change over 6 % of the window fails (`LATE`), a smaller one is a late load (`load`). Run it on every grow run's folder | [CARD-GROW.md §21.5](../../cards/CARD-GROW.md) | 2026-10-20 |
| [grow-timing.json](grow-timing.json) | shots list | A grow in Midi (and the old order, `--grow-rows-at: 1`, as a baseline), a wide, a tall and a Fill grow in Max, each with Escape; 5 skins | [CARD-GROW.md §19.1](../../cards/CARD-GROW.md) | 2026-10-01 |
| [theme-crossfade.json](theme-crossfade.json) | shots list | A hand theme pick from the Compass and from the title menu (the panel leaves, then the fade); a skin pick keeps the cover; 5 skins | [UX-COVERUPS.md §6c.1, §6c.2](../../architecture/UX-COVERUPS.md) | 2026-10-01 |
| [album-mark.json](album-mark.json) | shots list | A grown album: the mark column in the Lib view (♥ presses, menu Favorite) and the Full view (✓ → ♥ → ✓), the # column under its header (a probe), the ♥ column kept on Library Songs, Add to Library off; Max, Press | [CARD-GROW.md §9b](../../cards/CARD-GROW.md) | 2026-10-01 |
| [mb-support-probe.mjs](mb-support-probe.mjs) | probe script | MusicBrainz (and Wikidata) coverage of the library's artists: the match by Apple artist URL, then by name + one album; the Support links by type; top 50 / top 200 / the rest. Reads the app's database read-only; no app needed | [SupportArtist.md §5](../../ideas/SupportArtist.md) | 2026-10-13 |
| [lastfm-refresh-probe.mjs](lastfm-refresh-probe.mjs) | probe script | How often Last.fm refreshes its public counts: the top 3 chart songs and two albums read every minute; a line per move with the minutes since the last. No app needed; the key from the build's key file | [PresentationMode.md §7](../../features/PresentationMode.md) | 2026-10-13 |
| [album-sum-probe.mjs](album-sum-probe.mjs) | probe script | An album page's plays and listeners against its songs': one `album.getInfo`, then one `track.getInfo` per song of Last.fm's track list, the sum and the top song's listeners, each song's line. No app needed; the key from the build's key file | [LISTENERS.md §9.1](../../features/LISTENERS.md) | 2026-10-17 |
| [smooth.mjs](smooth.mjs) + [smooth-monitor.js](smooth-monitor.js) | shots runner + probe | The motion monitor: the motion set and the full player's open and close, every skin, each shot watched every frame for a flash, a one-frame snap, a jitter, a teleport and a row jump (§2a); `--dev` runs the full player on the dev app at his window sizes | none — a regression run after any motion change ([fullscreen-player.md §13](../../features/fullscreen-player.md)) | 2026-10-14 |
| [readability.mjs](readability.mjs) + [readability.json](readability.json) + [readability-sheet.mjs](readability-sheet.mjs) | shots runner + list + review sheet | The readability check: every text box on screen, in every theme × skin, scored against the real pixels behind it; Glass also with Fancy Glass on at both ends of each slider (§2b) | none — a regression run after any theme, skin or text-color change | 2026-10-14 |
| [reveal-live.json](reveal-live.json) | shots list (dev source) | The first load of Playlists, Home, Search (his newest additions, typed and pasted), Library, History and Rewind on his LIVE dev app, cold and warm, plus a cold launch: the pictures each step brought, the late ones, their reading order, the redraws (SHOTS.md §5h) | [UX-COVERUPS.md §7.13](../../architecture/UX-COVERUPS.md) — the baseline, then after each build step | 2026-10-17 |
| [song-box.json](song-box.json) | shots list (dev source) | The song facts box on Song Credits in Max (Search › Bohemian Rhapsody): the box and its About, presentation mode and Esc back to the song page, Hide song info and Undo, *Notes from* › None (set back after). Probes, not only pictures | [LISTENERS.md §8.9](../../features/LISTENERS.md) | 2026-10-17 |
| [album-notes.mjs](album-notes.mjs) → album-notes.json | shots list (dev source), made by a script | Apple's album notes: the About and its press, the note in Max and Midi, song rows and quoted-name mentions, a mention's play (PLAYS A SONG), the Compass's Esc, the row off and *Last.fm only* with no call, a failed read, the song page's About, reduced motion. Every probe has an `expect` | [album-notes.md §8.3](../../features/album-notes.md) | 2026-10-17 |
| [album-reviews.json](album-reviews.json) | shots list (dev source) | The Diary renamed Album Reviews: the card's title and + hint (no "Diary" left in it), a review opened the way *Review This Album* opens it (header *Review: <album>*, Back), its Settings section and *New reviews / Every review*, the Compass finding the card by "diary". The review it makes is deleted at the end. Every probe has an `expect` | [DIARY.md](../../features/DIARY.md) | 2026-10-17 |
| [song-box-edges.mjs](song-box-edges.mjs) → song-box-edges.json | shots list (dev source), made by a script | The song facts box's 16 edge cases and races: late and failed Last.fm answers, the row off and on, presentation mode's exits, all skins on a grown card, Midi, *Notes from*, patched data (a stub wiki, big counts, long tags), reduced motion. Every probe has an `expect` (SHOTS.md §5i) | [LISTENERS.md §8.11](../../features/LISTENERS.md) | 2026-10-17 |
| [rewind-sweep.mjs](rewind-sweep.mjs) → rewind-sweep.json | shots list (dev source), made by a script | The Rewind card's quality sweep: 5 guards (Escape keeps picks, fast dropdown changes, no Unknown flash at launch, Midi fit, a year's read time); 5 fault shots that fail until their fix (F1, F2, F3, F7, F8); the visual pass (the motion monitor over every choice and a song change, the readability check in all 30 looks). PLAYS music (about 80 s, 12 s, 15 s). The last shot puts back slot c, Midi's right card and the Rewind choices | [DEETS-REWIND.md §8](../../features/DEETS-REWIND.md) | 2026-10-18 |
| [title-panels-motion.json](title-panels-motion.json) | shots list (dev source) | The Max title bar's Rewind and Network panels: the Rewind open (after a reload, so Today must show a number), Top Listens in, SOTD over it (a hover first), SOTD out, the close, in Press and Glass (the skin set by the store, Press put back); the Network panel in Press and Glass after a reload: the open, a status hint, the AirPlay row arriving (`__net.speakerPlayed()`), a real Test press, the close (no Wi-Fi row, the car at rest). RELOADS the page in three shots: stop the music first | [listening-time.md §9.5](../../features/listening-time.md), [speedtest.md §9](../../features/speedtest.md) | 2026-10-19 |
| [rewind-boxes.json](rewind-boxes.json) | shots list (dev source) | The Rewind panel's Top Listens boxes: an old pick (view and order only) carrying over, the three boxes on one row, Played and Listened with their numbers and order, ↑, the time pop inside the panel, Yesterday and Today, the pick saved and kept after a reload, SOTD hiding the boxes; the saved pick put back. RELOADS the page three times: stop the music first | [listening-time.md §10.3](../../features/listening-time.md) | 2026-10-21 |
| [web-how-motion.json](web-how-motion.json) | shots list (dev source) | The title bar's Web panel: the open, the i opening the "How Web picks songs" fold, a Start row press with the fold open, the i closing it, the close, in Press and Glass (the skin by `settings`, put back by the runner). Each shot first shuts a fold or panel left open. No setting changes, no web built, no Apple call. Read the fold's steps as crops of the panel (the whole-window strip is too small) | [PLAYLIST-WEB.md §13](../../features/PLAYLIST-WEB.md) | 2026-10-19 |
| [sound-panel-motion.json](sound-panel-motion.json) | shots list (dev source) | The Sound panel after its lower box left: the open, the i fold in and out (and two clicks 90 ms apart), the ⋯ row in and out, Remember each output Off and On, Sliders to Dots and back, the Equalizer Off and On, the close, in Press and Glass (settings set by the store and put back). Starts by shutting the panel and the i fold if an earlier run left them open. No reload | [SOUND.md §11b](../../features/SOUND.md) | 2026-10-19 |
| [rewind-data.mjs](rewind-data.mjs) | probe script | The Rewind sweep's numbers from the live and dev databases, read-only: plays with no minutes (F4), plays of deleted playlists (F1), plays over twice the song (F3), minutes against song length, songs under two IDs. No app needed | [DEETS-REWIND.md §8](../../features/DEETS-REWIND.md) | 2026-10-18 |
| [donate-turn.mjs](donate-turn.mjs) | drive script | The Donate dollar sign's turn: open, close, a reverse at 200 ms, five rapid presses, Escape; each must end at rest, with no frame gap over 50 ms | [donate.md §5](../../features/donate.md) | 2026-11-04 |
| [donate-total.mjs](donate-total.mjs) | drive script | The Donate panel's total: the real read, a new amount slides and is kept, the same amount and reduced motion move nothing, a total past the goals fills both bars | [donate.md §2](../../features/donate.md) | 2026-11-05 |
| [playlist-sort.mjs](playlist-sort.mjs) | drive script | A playlist keeps its sort: presses the page's own Sort panel on two Apple playlists and a local one, clears every row it made, and plays nothing. Needs a library with those three playlists; change the ids for another library. Pass: every line says ok | [PLAYLISTS.md §13](../../features/PLAYLISTS.md) | 2026-11-04 |
| [forward-click.mjs](forward-click.mjs) | drive script | The mouse's forward button on the Library: two levels back and forward, the scroll place, nothing ahead, a new drill clears it, the search reopens with its text, `ui:forward`. Needs the Library in its Albums view (a Songs row PLAYS). Pass: every line says ok | [DRAG-DROP.md §6b](../../architecture/DRAG-DROP.md) | 2026-11-07 |
| [add-to-queue.mjs](add-to-queue.mjs) | drive script | Where Add to Queue puts songs: the real right-click on a pinned tile, both places, the notice and its toggle, rapid presses, a station, MusicKit refusing, an empty queue. Muted; replaces the dev queue, reloads the page, and puts settings and the pin back. `--port` is the dev bridge port. Pass: every line says ok | [QUEUE.md](../../features/QUEUE.md) | 2026-11-09 |
| [upload-next.mjs](upload-next.mjs) | drive script | Song changes around uploaded songs: catalog to upload to catalog, Next during the end-of-song wait, Match loudness. Needs the test album in the dev library. Plays sound and replaces the dev queue. Pass: every case says PASS | [UPLOADS.md](../../features/UPLOADS.md) | 2026-11-09 |
| [presence-bar.mjs](presence-bar.mjs) | drive script | The Discord card's bar: a song change, a resume, a seek, Repeat One, a jump, skips, the 4-second floor. Muted; every presence call is answered in the page, and a guard stops the script if that does not hold, so nothing reaches Discord. Replaces the dev queue. `--port` is the dev bridge port. Pass: every line says ok | [FRIENDS.md §8.9a](../../integrations/FRIENDS.md) | 2026-11-09 |
| [forward-swap.mjs](forward-swap.mjs) | drive script | Forward across a drill swap, with REAL input over CDP (the mouse's back and forward buttons): Go to Album from Home swaps Search in, back, forward, twice. Needs Home on screen and Search off screen. Plays nothing. Pass: every line says ok | [DRAG-DROP.md §6b](../../architecture/DRAG-DROP.md) | 2026-11-07 |
| [now-mark.mjs](now-mark.mjs) | drive script | The now mark's motion cases (DESK-TESTS.md §6.6): cold, Next, Previous, rapid Next, a long move, a sort, Back on a short and a windowed list, Play Next, reduced motion. Plays music: it refuses to run unless the app's volume is 0. Needs a playlist of 30 songs and one above 200. Pass: every line says ok | [NOW-MARK.md §7](../../features/NOW-MARK.md) | 2026-11-04 |
| [sound-cap.mjs](sound-cap.mjs) | drive script | The cap until measured (SOUND.md § 11a-2): a Search album at 1.5 % volume, the first song capped, the album gain from song 2, a pause, a lone song, the three modes. The wiring only; the ear test is his. |
| [listen-pill.mjs](listen-pill.mjs) | drive script | The listen pill (LISTENERS.md §10): one width, one right edge, the counts land, Stats, the setting, the slide, rapid passes. Hover works in a hidden dev app. |
| [song-forms-probe.mjs](song-forms-probe.mjs) | probe | A song's Last.fm name forms (LISTENERS.md §9.4): how often the plain page beats Apple's names. No app needed. |
| [sweep-helpers.mjs](sweep-helpers.mjs) | module | The shared steps of every sweep list: save and restore the slots and keys, a card into a slot, a menu pick, play (the menu's glyph or row), a key press on the page, a Ctrl+click, the motion monitor over the feature's own parts and its no-hit report, every look | [QUALITY-SWEEP.md §3](../QUALITY-SWEEP.md) | 2026-10-18 |
| [sweep-read.mjs](sweep-read.mjs) | report script | One sweep's readability for one card: the card's own failures, and the shared ones (a role that fails on other cards in the same look) on their own lines | [QUALITY-SWEEP.md §3a](../QUALITY-SWEEP.md) | 2026-10-18 |
| [cpu-split.ps1](cpu-split.ps1) | probe script | The CPU of one app tree over N seconds, split by process type (renderer, GPU, audio, CDM…); 100 = one core. The live app by default, `-Exe` for a dev app | none — any CPU question (WORKLOG 2026-10-17 *CPU hunt*) | 2026-10-17 |
| [spin-rate.ps1](spin-rate.ps1) | drive script | The Press record's spin at full rate, 120, 60 and 30 fps on the second dev app, the CPU of each; `-Hold 120` / `-Hold full` leaves one spinning for an eye test, `-Hold off` stops it | HANDOFF › Open now, *The record's spin rate* | 2026-10-17 |
| [spotify-probe.ps1](spotify-probe.ps1) | probe script | Can DeetsMusic operate the user's own Spotify desktop app: its media session (P0), Odesli's Apple → Spotify map (P1), a `spotify:track:` link starting a song (P2), a seek (P3), a link with a start time (P4), the position clock (P5), pause / play (P6). Windows PowerShell 5.1; no app, no key | [SpotifyRooms.md §6](../../archive/SpotifyRooms.md) | 2026-10-18 |
| [smtc-thumb.ps1](smtc-thumb.ps1) | probe script | Can an outside program (DeskThing on a Car Thing, a widget) read each media session's cover: per session the app id, title and the thumbnail opened as a reader opens it (opened in ms, none set, or the call's own error). DeetsMusic set a link until 2026-12-04 (read `NONE`); it now sets bytes (MEDIA-SESSION.md). Windows PowerShell 5.1, in his terminal; changes nothing | none — the Car Thing suggestion (2026-11-29) | 2026-12-03 |
| [ipc-timing.mjs](ipc-timing.mjs) | probe script | The command recorder on a running dev app (first by default, `--second`): the handle, the launch reads timed, the log writes not, begin / end marks paired, a failing command cold then warm with `failed 2`, a race of two first calls, the block in the log with names and numbers only, covers counted, `coll:render`, `latency:profile` reads the log. Exit code = failures | [LOADING-SET.md §6](../../guide/LOADING-SET.md) | 2026-10-17 |
| [refresh-hint.mjs](refresh-hint.mjs) | probe script | The Library ⟳ on a running dev app: one full sync from the ⟳ and three clicks while it spins (the hint at once, the dip, three `library:refreshBusy`, no second sync), the words through a full pass and a launch-type pass, the box taking new words, the dip class cleared. About 45 Apple calls. Exit code = failures | [apple-calls.md §4.1](../../ideas/apple-calls.md) | 2026-10-17 |
| [spin-fps.mjs](spin-fps.mjs) | probe script | The Press record's Spin FPS row on the running first dev app (`dev:app`): sets Press and Spin, plays one song, steps the row through 60 · 120 · 144 · 240 and the speed to 78, reads the disc's easing (`steps(n)` / `linear`) and that the angle does not jump; puts the look, the rows and the pause back. With no sound the angle checks read a still disc. Exit code = failures | [VINYL.md §12](../../features/VINYL.md) | 2026-10-17 |
| [page-sample.mjs](page-sample.mjs) | probe script | The page sample on a running dev app (second by default, `--first`): every count present, the six listener sets, no title or id, timers counted and named and cleared back, animation frames, the ring line and `/health`'s `page`, two samples at once, `src/` names in `--built`. Exit code = failures | [DEBUGGING.md § The page sample](../DEBUGGING.md) | 2026-10-17 |
| [license-fail.mjs](license-fail.mjs) | drive script | A refused Apple license on the dev app, then the heal, timed. `next`: 20 s before a song's end, the next song's license is refused (the live case); `start`: a fresh play's license is refused; `--count 2`: the heal's reload is refused too (the toast). `--hold S`: the request hangs S s instead (the end stall, QUEUE.md §End stall), with MusicKit's state printed as it changes; `--cut S`: the held request fails as a network error after S s; `--what webPlayback|asset`: another request. CDP `Fetch` answers the request with a made-up refusal (with CORS headers: without them MusicKit sees a network error and asks again later). Prints the ring from the refusal, the gap to the first tick at the spot, the toasts | QUEUE.md §License heal | 2026-10-18 |
| [fetch-wrap.mjs](fetch-wrap.mjs) | drive script | The fetch wrap's A/B (speedtest.md §6.2): N cold song starts with the wrap on and N with `deets.dev.fetchWrap = "off"`, in blocks A B A B, each after a cache clear, at volume 0 over the dev bridge. Reads each play's `[perf] click→sound` and `[perf] fetchwrap` lines; prints the §6.2 table, PASS or FAIL per line; exit 1 on a FAIL. Run on `dev:built`. Not run yet (made in a cloud session with no dev app) | speedtest.md §6 | 2026-10-19 |
| [layers.mjs](layers.mjs) | drive script | Lists the dev app's GPU layers: size, element, Chromium's reason (`Overlap`, `WillChangeTransform`, `ActiveTransformAnimation`). Text on a see-through layer loses ClearType, so this shows which text can be sharp. Read-only. Run before and after a change to the Glass layers | ideas/glass-text.md §2 | 2026-11-01 |
| [fp-move.json](fp-move.json) | shots list (dev source) | The full player's moving card box in Max: the open and the close in Glass, Vanilla, Press, Ocean and Cyber, 40 real frames after each click; probes that no box and no still are left and the real card is visible (opacity 1) after each. The first shot remembers the skin, the last puts it back. Read the close's strip: the card shrinks into its own place, with no cut edge across the cards | [fullscreen-player.md §14.10](../../features/fullscreen-player.md) | 2026-10-19 |
| [metal-turns.json](metal-turns.json) | shots list (dev source) | Metal's turn direction on his dev app in Max: Next, a card rebuild (Max → Midi → Max), Previous, Previous, Next; a frame sampler counts frames where a side cover shows the leaving cover's picture while that cover is visible (a doubled slot). PLAYS a moment per press; ends on the starting song, paused through the app's Play button. Every probe has an `expect` | [metal.md §6.7](../../features/metal.md) | 2026-10-20 |
| [metal-next-back.json](metal-next-back.json) | shots list (dev source) | Metal's cover turn cold (`clearCache`): Next, Next, Back, Back between different covers, 50 real frames after two of them. Read by time and cropped (the scratchpad's `bytime.py` and `popscore.py`, metal.md §6.7) | [metal.md §6.7](../../features/metal.md) | 2026-10-20 |
| [metal-next-back-warm.json](metal-next-back-warm.json) | shots list (dev source) | The same four presses as metal-next-back.json with no cache clear (the usual case) | [metal.md §6.7](../../features/metal.md) | 2026-10-20 |
| [metal-rapid.json](metal-rapid.json) | shots list (dev source) | Metal: Next, Back, Next, Back about 250 ms apart, 160 frames; the end probe counts the cover layers and the side covers | [metal.md §6.7](../../features/metal.md) | 2026-10-20 |
| [metal-breakit.json](metal-breakit.json) | shots list (dev source) | Metal's break-it guards: a shuffle toggle (no side animation), a jump two rows ahead in the Queue card, eight Next presses 80 ms apart; the last step presses Back until the starting song shows and pauses. Every probe has an `expect` | [metal.md §6.7](../../features/metal.md) | 2026-10-20 |
| [metal-full-player.json](metal-full-player.json) | shots list (demo source) | Metal's full player with the peek at four window sizes (1800 × 900, 1100 × 950, 900 × 1400 stacked, 2400 × 900); the probe expects a square cover, the band and scrubber at its width, the box inside the card. Run in a Metal look and in Glass (unchanged) | [metal.md §6.8](../../features/metal.md) | 2026-10-21 |
| [metal-full-player-motion.json](metal-full-player-motion.json) | shots list (demo source) | Metal's full player in motion (DESK-TESTS.md §6.6 step 2): open and close with a frame sampler (a non-square cover or a box off 5:4, expect 0), rapid open/close, Next/Back inside the player, Metal → Glass → Metal and Peek off/on while open, a resize through the stacked layout, Peek off mid-flight, a small Max window (no overflow, the scrubber's top edge takes the click), a look with Metal's material but not its tokens, reduced motion. The first shot is a warm-up | [metal.md §6.8](../../features/metal.md) | 2026-10-21 |
| [metal-review.json](metal-review.json) | shots list (dev source) | Metal stills: Max in the six themes (Steel), Acrylic on Moonlight and Sepia, Midi on Black & Yellow and Lilac; the pointer on the title bar so no hover hint shows. The pictures given to the independent design reviewer | [metal.md §6.7](../../features/metal.md) | 2026-10-20 |
| [frames-bytime.py](frames-bytime.py) | frame tool (Python + Pillow) | A clip's real frames read by time: the frame on screen every N ms, cropped to a region and enlarged, each with a frame-to-frame difference image under it (bright = changed). `COLS=n` for the columns. The way to see a pop, a ghost or a doubled edge in a motion | [DESK-TESTS.md §6.7](../DESK-TESTS.md) | 2026-10-20 |
| [frames-popscore.py](frames-popscore.py) | frame tool (Python + Pillow) | Per real frame, the mean change in a region, and the share of the whole motion's change its largest frame carries: one number for "is there a pop" (a turn went 45 % → 6–13 %) | [DESK-TESTS.md §6.7](../DESK-TESTS.md) | 2026-10-20 |
| [drop.mjs](drop.mjs) | drive script | `net <s>`: the webview offline and the Apple check held out for s seconds, on one CDP socket. `battery on\|off`: the page's `BatteryManager.charging` and a `chargingchange`. Prints the ring lines the drop caused | DESK-TESTS.md §1 (a network drop, held; unplug on a desktop) | 2026-10-01 |

**drop.mjs, how to use it.** A network cut does nothing to a song MusicKit has buffered, so seek
past the buffer while it holds: `deetsmusic --port <dev bridge> --token <bridgeToken> seek 85%`
(the token is in `%APPDATA%\com.deetsmusic.dev\settings.json`). Only the webview goes offline;
Rust keeps its network. The battery override tests the `charging` fact and the rules on it, not
the hardware: a real unplug on a laptop stays the owner's test.

### 2a. The motion monitor (smooth.mjs)

His ask (2026-10-14): "a smooth experience all around". `node docs/ops/checks/smooth.mjs` builds
a list from `docs/guide/motion.json` (so a shot added there is watched too) plus the full
player in Max, Midi, Max portrait (1080 × 1872, the stacked layout) and Max landscape
(1080 × 760), runs it on the web demo, and prints one block per shot. `--skin press`,
`--only grow,drill` and `--report` (print the last run again) narrow it. The full run is 140
clips and takes about 40 minutes.

**On the dev app (2026-10-19):** `node docs/ops/checks/smooth.mjs --dev` runs the full player's
open and close on the running dev app, in every skin, at his real window sizes: **portrait**
(the window maximized on his portrait screen, 1080 × 1872), **landscape** Max 1080 × 760, and
**Midi** (his Midi size). `--place portrait,midi` and `--skin cyber` narrow it; `--report` with
`--dev` prints the last dev run. About 12 minutes. Rules it keeps:
- Each shot **reloads the page first**: a page the runner was attached to before ran at about
  half rate (fullscreen-player.md §14.8).
- The skin is set with an **eval step** and put back after each shot. It never uses a shot
  `looks`: setting the theme counts as a change by hand for his Live Theming rule (album color →
  theme), which then holds the wrong theme.
- The window is placed through `window.__surface.place` (dev only, `surface.ts`). The window's
  place, surface and skin are saved first in `shots/scratch/smooth-dev-was.json` and put back at
  the end, also when a shot fails; after a stopped run, `--dev --put-back` puts them back.
- Be the only session driving the dev app, and run it on a tree with no one else's edits in
  progress: Vite hot-reloads every saved file into the page under the measure.

**What a hit is** (`smooth-monitor.js`, every frame for 14 s):
- **FLASH:** a part fully shown goes under 0.85 opacity and is fully shown again within 700 ms.
- **SNAP:** a part's opacity rises by 0.6 or more in one frame: a fade-in that skips, or a
  fade-out that ends with a snap back. A flash that runs on from an intended hide reads as one
  long dip, so only the snap shows it (the full player's first fix, 2026-10-14).
- **JITTER:** a box moves 3 px or more and returns within 1 px inside 250 ms.
- **TELEPORT** (2026-10-19): the part of a box that shows (its box cut by every ancestor's
  overflow and `inset()` clip) moves or changes size by 24 px or more in one frame, after a still
  frame (under 1 px), and each of the next two steps is under 1/8 of the jump. The part is shown
  (painted opacity 0.5 or more) in both frames. A tween moves on the same scale in the frames
  around each step, so it never reads as one; a part that moves while it is hidden is not a hit.
  The line gives the jump in px and the box before → after (`x,y w×h`).
- **ROW JUMP** (2026-10-19): in each scroller in view (the app's scrollbar classes), the monitor
  takes the first row in the part that shows (a keyed element such as `data-idx`, a leaf, or a
  box under 96 px high) and the content's y at the visible top. A hit: the row changes in one
  frame to one 3 or more rows away (or the content's y moves by 2.5 rows or more), after a still
  frame, and it stays there for two frames. A scroll moves a little each frame. The line gives
  the row before → after (its key and the start of its text) and the content's move in px.

**How the two new checks were proved (2026-10-19).** The full player shots ran in Cyber on the
code before the fix (`ef5bcc9^`, in a scratch worktree) and on `e96f5ba`:
- Before: **ROW JUMP** on the landscape Max Queue at the open and the close, 529 px ("Flower In
  A Hurricane" → row 8 "Bad Things" and back): the §14.6 jump. **TELEPORT** at the stacked
  portrait close's last frame: the Queue 634 px (from the band at y 1274 to its column at 640)
  and every content card 710–910 px: the §14.2 jump.
- After: neither check fires; the only TELEPORT left is the Compass list's designed resize.
- Not reproduced in the demo: the stacked open's first-frame jump. In the demo at `ef5bcc9^` the
  Queue's layout moves under a clip that keeps its visible box in place (a frame trace of its box
  and clip); the jump was seen on his dev app with his side card. The `--dev` run covers it.

**The baseline: hits that are designed motion (2026-10-14, all five skins).** Each one is the
same in every run. A hit not in this list is new, and it needs a look at that shot's frames.

| Shot | Hit | Why it is designed |
|---|---|---|
| card-swap, max-swap (Cyber) | FLASH on both slots, ~250 ms | Cyber's out step: the card plays out, then in |
| card-swap, max-swap (Press, Cyber, Vanilla) | JITTER on the slots, 3–581 px | the swap travel and the skin's swap shape |
| card-replace (all) | FLASH + 11 px JITTER on the slot | the new card rises in |
| grow (all) | FLASH on `panel__body`, the shelves and the edge strip, at the open and the collapse | the rows hide while the clip opens, then come in; the strip is off while grown |
| fullplayer-max / -midi (all) | FLASH on every row part at the open and the close | the rows go first and come in at the new place |
| fullplayer-midi (all) | FLASH on `np__center` after the close | at rest the rows fade in again |
| fullplayer-max (all) | SNAP on `np__meta`, `np__scrub`, `np__times`, `np__bottom`, `np__vol` at the close's end | the real card takes over from its still copy (`restCopy`), which showed the same rows in the same place: no change on screen |
| fullplayer-max / -midi (all) | SNAP on `np__art` and its `IMG` | the flight copy hands over to the real cover: the same picture |
| fullplayer-midi (all) | JITTER 4 px on `np__times`, `np__vol` | the rows' `enterRows` rise |
| surface-mini-to-midi (all) | JITTER ~20 px on `np__center`, back in ~25 ms | not painted: Now Playing's ResizeObserver puts the row right before the paint (the frames show no jump) |
| boot (all) | no report | the shot reloads the page; read its strip |
| fullplayer-* (all, 2026-10-19) | TELEPORT on `compass.pop`, 42–220 px in its height, one per typed letter | the Compass list grows and shrinks with the matches as "full player" is typed: no motion is designed there |
| rewind-sweep `visual-choices` (dev app, 2026-10-18) | FLASH on the list (`rewind__board`) and its rows at each view change; SNAP of the list and its off-screen rows one frame later; JITTER ≤ 4 px on each row; FLASH of a cover to 0.3 | the reveal: the list holds blank while it reloads, then lifts, and the first screen's rows enter on the wave (4 px rise) and covers fade in from `--art-in-from`. `motionReport` in `sweep-helpers.mjs` takes these out; a row that shows, fades and enters again (V1, fixed) still fails |

**The 1.0.0 run (2026-10-23): judged by an A/B against the live code.** The first full run with
TELEPORT and ROW JUMP, and with Metal and Happy: 139 shots, 50 clean, about 1,600 hit lines,
most never classed. So the suspect shots (card-replace, card-swap, max-swap, drill, grow,
title-menu, scroll, next-song, quick-panel, fullplayer-max / -midi, the four surface changes)
ran again on 0.31.0 (`869c581` in a scratch worktree, today's runner and demo config copied in),
and the reports were diffed by shot × skin × kind × part (`hitdiff.py` in that session's
scratchpad: parse each report's shot blocks, key every part of every hit line). **Result: no
new motion fault since 0.31.0.** 18 groups were new, each a one-skin variant of a hit 0.31.0
has in other skins (16 groups went the other way); the rest: Vanilla's swap is a cut (TELEPORT
and JITTER of the two slots, 242–581 px), a drilled title moves right for its back chevron
(TELEPORT 28 px), the full player's close hands its rows and its × to the real card (SNAP, as
`restCopy` above), Metal's title fade on Next (FLASH on `np__meta`, metal.md). Happy alone:
one SNAP each on the quick panel's and the Compass's arrival, each a single dropped frame in
headless software drawing (`[perf] frames … dropped 1`). Every other TELEPORT is the Compass
list resizing as letters are typed (above) or a surface change resizing the window in one
frame. **One real fault, on 0.31.0 too (not new):** the card picker draws one tall column for
about two frames before its two columns (TELEPORT on `slot-picker__menu.pop` at ~75 ms,
151×409 → 257×229; HANDOFF › Open now). Also fixed that day: the demo's first page load took
over 90 s (Vite globbed `shots/`, 20 GB, and the Rust target folders); `vite.demo.config.ts`
now scans `index.html` only and watches neither, and a cold load takes 3.4 s.

**Found and fixed with it (2026-10-14):** the full player's rows flashed after the open; the Max close ended with a jump (an empty resting place, then a last sliver)
(fullscreen-player.md §13); the close square popped in beside the rows' fade; the hover hint
blinked off and on after a drill (ONBOARDING.md §1, `STILL_PX`).

### 2b. The readability check (readability.mjs)

His ask (2026-10-14): "a full readability check" after the Settings card in Glass + Moonlight
was hard to read. His calls: **all readable text, subtext too, meets WCAG 2 AA** (4.5:1, or 3:1
for large text: 24 px, or 18.66 px bold); **Glass is checked at its defaults and at both ends of
each Fancy Glass slider** (Tint, Backlight, Canvas glow, Canvas dim), so any setting a user can
reach must read.

`node docs/ops/checks/readability.mjs` runs `readability.json` in every look (pass 1), then the
six Glass looks with Fancy Glass on, at its defaults and at 0 and 100 of each slider (pass 2),
then writes `shots/readability/<version>/readability.html` and `readability-summary.json`.
About 80 s a look; the whole run is about 1 h 45 min. `--look a,b` narrows it, `--no-glass`
skips pass 2, `--report-only` builds the report again from the last readings.

**How a text box is scored** (`scripts/readability.mjs`, the `read` step of the shots runner):
1. The page lists each visible line of text: its color with its alpha times every ancestor's
   opacity, its size and weight, its card (`data-mounted`) and the theme role its color matches.
   Text scrolled out of its list, or under a solid layer, is left out.
2. All animations pause. A screenshot with every text color transparent gives the backdrop alone.
3. The text color is laid over each backdrop pixel under the box, and the WCAG ratio is taken per
   pixel. The score is the 10th percentile: the worst tenth of the backdrop. APCA Lc is beside it,
   for information only.
4. Each failing box is outlined (red under 3:1, amber 3 to 4.5:1) in `<shot>.<look>.<read>.read.png`.

The shots: Max at its defaults; Max with History, Radio, Rewind; Max with Diary and Rulez; the
Settings card with every section open, read page by page; the Compass; the quick panel; the
toasts; a hover hint. A `read` step with `"scroll": selector` reads, scrolls that list down by
85 % of its height, and reads again to the end.

**The review sheet** (2026-10-14, his ask): `node docs/ops/checks/readability-sheet.mjs <after
dir> [<before dir>]` writes `<after dir>/sheet.html`: one theme × skin grid for each view (each
Max shot, each Settings page, the Compass, the quick panel, the toasts, the hint), built from the
clean picture each reading saves (`<shot>.<look>.<read>.clean.png`). With a before dir, each cell
shows both pictures and the worst `--text` / `--subtext` before → after. `--tag <name>` on
`readability.mjs` writes a run to `<version>-<name>`, so the last run stays to compare.

**The report:** §1 each look's worst score per text role (`--title`, `--text`, `--subtext`);
§2 each failing element across looks, so one fix is one row; §3 each look's failures with a
link to the marked picture.

**Limits.** The demo's covers are Apple's real covers, so Glass's backdrop is real; but the
playing song is the demo's, and a brighter cover can score lower. Text on a hover or a focus
state is not read (no pointer rests on a row). A disabled control is listed and never fails.

## 3. Limits

- A shots list runs in headless Edge, not WebView2: its frame rates are not a verdict (the `@N Hz`
  can read wrong). Judge smoothness by `[perf] frames` on `npm run dev:built` (DEBUGGING.md).
- The demo's MusicKit is fake: no real playback, no network, no song change failure.
- A strip shows what moved and when. Whether it looks right is the owner's eye.
- `album-wave-probe.mjs`, `album-wave-cases.mjs`: the album pinwheel's recorder and its state cases on the dev app (ALBUM-COLOR.md § The album light).
