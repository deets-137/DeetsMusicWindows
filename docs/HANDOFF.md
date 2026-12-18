---
status: sop
desk_test: none
sources: [src/toast.ts, src/player.ts, scripts/shots.mjs, scripts/sign.mjs, src/perf.ts, src/room.ts, src/dropdown.ts]
updated: 2026-12-18
---
# DeetsMusic — Handoff

> Cold-start guide — read first. A lightweight Apple Music player for Windows 11:
> **Tauri v2 + WebView2**, vanilla **TypeScript** front-end, **Rust** back-end.
>
> **This file holds what is still true:** how to run and ship the app, what is open now, the
> state of play, the gotchas, the key decisions and the file map. It is corrected in place.
> **The record of each sitting** — what was built, the desk-test scripts, what was decided —
> is [WORKLOG.md](WORKLOG.md), newest first. Split on 2026-09-21 (DOCS-ORG.md §7).

**The docs, by folder** (`CLAUDE.md` › Docs lists every one in a line): `architecture/` the
engine · `cards/` card behavior · `features/` one surface or feature · `integrations/`
anything that talks outside the app · `ops/` build, ship, diagnose · `ideas/` not built ·
`guide/` the user guide (DOCS-ORG.md §13). Each doc's state is its front matter;
`npm run docs:check` proves the links, the section pointers and the versions.

---

## Run it

Prereqs (one-time, already set up on this machine): **Rust** (`x86_64-pc-windows-msvc`) + **VS
2022 Build Tools** (C++ workload, for `link.exe`); **Node** + npm; **Apple Developer** creds in
`src-tauri/secrets/` (`apple.json`, the `.p8`, and a captured `user-token.txt` — launches
already signed in).

```bash
npm install
npm run tauri dev        # compiles Rust (first run slow), opens the window
npm run dev:app          # same, but SIDE BY SIDE with the installed app (see below)
npx tsc --noEmit         # typecheck front-end
npx vite build           # bundle-check
```

**Dev alongside the installed app (2026-09-09):** `npm run dev:app` merges
`src-tauri/tauri.dev.conf.json`, which changes only the identifier to `com.deetsmusic.dev`
(and the window titles). That gives the dev build its own `%APPDATA%\com.deetsmusic.dev`
(SQLite cache, settings.json, MUT) and its own WebView2 profile — two builds sharing one
profile is what produced the blank window with `ERR_CACHE_READ_FAILURE` on every module.
The bridge just takes the next free port (the CLI probes the list).
Seed the dev dir once by copying `deetsmusic.db` + `user-token.txt` from the release dir
(zero Apple calls); localStorage (theme/skin/layout) starts fresh.

Devtools **auto-open in dev** (`lib.rs` setup). Debug the player in the console:
`__diag.dump()` / `__diag.copy()` (ring buffer of transport + MusicKit events + desyncs,
auto-captures uncaught errors), `__music` (live instance), `__player.snap()`. Full reference:
[DEBUGGING.md](ops/DEBUGGING.md).

**Dev telemetry + driving the app from a session (2026-09-12).** In dev every song click
(and Next) prints `[perf] click→sound N ms · model+render · setQueue · stream` to the
console and writes the same line, plus MusicKit's own request list, to the dev log
(`%APPDATA%\com.deetsmusic.dev\deetsmusic.log`). The `deetsmusic` MCP drives playback
(`play` returns after the song starts), so a session can run a play, tail the log, and
read the stage split without the devtools — that is how the click-to-sound pass was
measured and verified (cold vs warm, natural advance via `control seek 97`, dead ids,
the queue restore via a restart). Recipe and limits: [DEBUGGING.md](ops/DEBUGGING.md)
"Driving it from outside" and `CLAUDE.md` "How to verify your work". None of it ships:
`src/perf.ts` is gated on Vite's `DEV` flag.

## Ship it (installable Windows app)

Full procedure — version sync, the build stages, Authenticode signing (§6.9), Velopack's hooks,
install, uninstall, publishing and the updater (§6) — is in
**[RELEASE.md](ops/RELEASE.md)**; §0 is the one-page overview of commands, secrets and keys. The
short version:

```bash
npm run release          # cli:build → sign → tauri build → stage → vpk pack (signed) → sign the feed → release-check; ~3 min cold
npm run release:publish  # after testing the installed build: R2 upload + the feed → installs update
```

Since 0.28.0 (Velopack) it produces `installers/velopack/<Id>-<channel>/`: the full and delta
`.nupkg`, `<Id>-<channel>-Setup.exe` (~23 MB) and the signed feed. That folder keeps every
version and is never pruned. The Setup.exe is also copied to
`installers/DeetsMusic_<version>_x64-setup.exe`, beside the NSIS ones up to 0.27.0
(RELEASE.md §2). All gitignored. Installs per-user to `%LOCALAPPDATA%\DeetsMusic` with **no admin prompt**.
A release needs two Credential Manager entries (`DeetsMusicUpdaterKey`,
`DeetsMusicAzureSigning`), the updater key file, and the signing tools in
`%LOCALAPPDATA%\DeetsTools\artifact-signing` (RELEASE.md §0 table).

Things that bite:

- **Use `npm run release`, not `tauri build`.** Only `release` runs `cli:build` first, which
  stages `cli/dist/deetsmusic.exe`. `tauri build` alone ships the **previous** CLI, silently.
- **Set the version with `npm version <version>`, never by hand** (since 2026-11-02). It
  writes all seven files ([RELEASE.md §1](ops/RELEASE.md)) and makes no commit and no tag;
  `release` refuses to start when the copies disagree.
- **A running `deetsmusic mcp` blocks install AND uninstall.** Windows won't touch an open
  file; uninstalling 0.1.2 removed the registry entry and then left every file on disk. The
  Velopack hooks stop our CLIs by path before an update and an uninstall (RELEASE.md §3; the
  NSIS hooks did it from 0.1.3 to 0.27.0, [RELEASE-NSIS.md](archive/RELEASE-NSIS.md) §3).
- **The staged exe is unsigned after a good signed build.** `vpk` signs copies, so
  `src-tauri/target/velopack-stage/DeetsMusic.exe` stays NotSigned. Check the package or the
  installed `current\DeetsMusic.exe` instead (RELEASE.md §6.9).
- **Save secrets with `scripts/cred-write.ps1`, not `cmdkey /pass`.** A paste into the hidden
  `cmdkey` prompt stored extra characters on 2026-09-15 (Azure: "Invalid client secret").
- **A secret expires:** the Azure client secret on **2027-03-14** (runbook RELEASE.md §6.9).

Icon: `app-icon.png` (the DM mark, DeetsAirplay/DeetsRGB lineage — transparent background,
scarlet `#E8341C` D + burgundy `#7A1A2E` M, 2026-09-09). Regenerate every size + the `.ico`
with `npx tauri icon app-icon.png` (delete the `android/` / `ios/` dirs it also emits); the
extension's icons are LANCZOS resizes of the same file.

---

## Open now

**Resume [Appearance in Max](features/APPEARANCE.md) · 2026-12-18.**
The local editor has the 18 approved colors, automatic Light/Dark and
a separate collapsible section for each skin with decorations.
**Start with [remaining color work](ideas/appearance-colors.md#remaining-color-work).**
The selected Filter row and three active Library pills matched 1.5.3
on Lilac Press, Moonlight Glass and Sepia Metal. See the notes on
More icon edges and Glass. Checked both playing marks, both EQ curves,
Library artwork and open Quick settings on seven looks. Fixed Apple Music
and Discord contrast on hover and selection in mixed custom themes.
The [component and mosaic checks](ideas/appearance-colors.md#component-colors-and-cached-playlist-mosaics)
matched the release paints across 42 looks. Next test the skin effects
and Windows editor lifecycle, then finish the wider screenshot comparisons
in batches. The [release comparison](ideas/appearance-colors.md#comparison-with-release-153)
matched all 11,837 text readings in 204 paired captures. The original
Sort difference only showed in the pictures. Aditya chose to keep
Ocean colors exactly as shipped despite the documented contrast issue.
Use 1100 × 950 for Max. Aditya excluded the 495 × 750 case.
Keep Digital separate. Check the current diff first. Keep unrelated DeetsPod
and Linux work separate. Leave the installed player and main dev profile
alone. The latter has a saved theme with canvas, surface and font-title.
The second profile is back on Cyber and Black & Red. The color isolation
test saved no themes and the second app was closed. The owner is working
elsewhere. Use the hidden second app and stop to notify him before any
step that needs control of the desktop.

Open the pencil to edit directly. Base skin keeps the original styling.
Theme previews edits. Reset to default clears overrides. Cancel discards
the draft. Other closes keep four or more changed settings for the session.
The editor and skin section checks passed. See the [test notes](features/APPEARANCE.md#verification-and-remaining-review)
for remaining review. [Sharing and Album theme](ideas/customization-widget.md)
are future work.

**Next release · Last.fm pause.** Replace the draft heading above 1.5.3 in
[release notes](ops/RELEASE-NOTES.md) with the chosen version and release date
when setting the version. Keep Start open and Show after update. App reads
default off. The daily response header needs the owner's DeetsSupport deploy.
Launch and Donate use the existing route. See [restore steps](integrations/LASTFM.md#pausing-and-restoring-lookups).


**Up next · Last.fm discovery · Aditya's build order, 2026-12-16.** Planning
only. Start the next design sitting with the Artist decisions in §4.

**Live reads blocked on 2026-12-16.** The dev app received error 33 for
`artist.getInfo`. [Last.fm requires Pro for the key owner](integrations/LASTFM.md#api-access-since-2026-12-01)
to refresh shipped counts and facts and to fetch data for all three plans.
Confirm a fresh read before live probes. Cached facts and successful
scrobbles cannot confirm read access. Design work can continue.

1. **[Last.fm Artist](ideas/LastfmArtist.md)** first. Start with the similar
   names already returned with artist facts. Decide placement and navigation
   with Aditya. Then choose how to show top tracks. Reuse the existing play
   count request and preserve the original ranking. Test the artist workflow
   before starting the next build.
2. **[Tags](ideas/LastfmTags.md) and [Web Vibe](ideas/WebVibe.md)** together.
   Design the tag drill-down and playlist controls with Aditya. Share cached
   tag pages and Apple matching. Verify Add and Narrow, then compare the
   playlist results for three seeds before choosing scoring thresholds.
   Agree on the call budget before a fetch-heavy probe.

**Shared build checks.** Confirm UI, settings and storage choices before
implementation. For each build cover old caches, failures, keyboard navigation
and stale replies. Update demo and shared web handlers, loading examples and
the relevant ledgers. Run `npm run check`, `npx vite build` and the dev app
desk tests with the existing shots runner. Keep scripts in `docs/ops/checks/`.
Record provider calls and results. Move each idea to features with the docs
move script when built. No release date set.

**Live: 1.5.0** (2026-11-16, built from `f79cef2` on `main`; RELEASE.md has the log). Pruned 2026-10-30: everything that shipped up to 1.2.1 and every
closed test went out (the WORKLOG has each day). Each item names where the detail is. When an
item closes, delete it here and write the day in WORKLOG.md.

- **1.5.2 is live (2026-12-02): explicit songs lifted, health reports per version.** Open, his:
  the Microsoft Store submission (RELEASE.md §0 step 6, `DeetsMusic-1.5.2-Setup.exe`); the reply
  to ticket `s1cMz4u2FjoUhSFr` (Switzerland); his Screen Time test (does Apple's server refuse?
  QUEUE.md § Explicit songs lifted, step 4). Claude's: read `usage_counts` for week 2026-W50
  once it closes: only installs that ran 1.5.2 under 1.5.2 (USAGE-COUNTS.md §3.3a).
- **1.5.3 is live (2026-12-04): the media session cover.** A user's Car Thing (DeskThing)
  showed our title but no cover: outside readers got no thumbnail from `smtc.rs`, measured with
  `docs/ops/checks/smtc-thumb.ps1`. Now the cover goes as bytes through one shared
  `cover_bytes.rs` for the media session and AirPlay (his call, A). Open, his: the Microsoft
  Store submission (RELEASE.md §0 step 6), the reply on the board, the desk test's HomePod step
  (MEDIA-SESSION.md §6 step 7); steps 2–6 are open too.
- **1.5.0 is live (2026-11-16): what is left.** Restricted songs, Play/Pause on Space, Apple
  Music in the Compass, the Claude Desktop extension fix; the update card opens after the update
  (`### Show after update`). The hand install test was skipped, his call. The DeetsSupport
  deploy for `9ebbc33` (`spacePlayPause` on the usage list) is LIVE: version `9f52a2b5`,
  2026-11-21, his word (WORKLOG). Open: his hand tests: restricted songs on a real
  restricted Apple ID (QUEUE.md), Apple Music in the Compass while signed out (COMPASS.md §2e).
  The forum: reply to `no37Szdt3ow1vnuE` (Ctrl+Space) now that 1.5.0 is out;
  `hGjdjlE2I7PE1C5-` (explicit songs) and `Ifdw99vR5TYBOeLY` (Space) have his replies. `862C39EuDByKyvaY` (lyrics) waits on a status reply: no lyric text in Apple's API, the
  Donate panel's first goal pays for a source.
- **Health reports per version (2026-11-23, his call: one report per version).** Built and
  committed, not released. The dashboard's "1.5.1 freezes on 100%" for W47 was 1 report of 1,
  for a week that ran on 1.5.0: a report carried the version that sent it. Now one report goes out
  for each version that ran the week ([USAGE-COUNTS.md](features/USAGE-COUNTS.md) §3.3a). No
  worker change. Open: the live check in §3.3a after the next release.
- **Where Add to Queue puts songs (2026-11-09).** Shipped in 1.4.2; passed by script on the
  dev app ([QUEUE.md](features/QUEUE.md) § Where Add to Queue puts songs). The 1.4.2 note has its
  line.
- **A friend's typed name (2026-11-06).** Shipped in 1.4.2
  ([FRIENDS.md](integrations/FRIENDS.md) §21, DESK-TESTS.md B24). The 1.4.2 note has its
  line. The reporter's post is `aSze2eBDK5O6Bb3Q`.
- **Uploaded songs (2026-11-06).** The album key and the saved covers are shipped in 1.4.2
  ([UPLOADS.md](features/UPLOADS.md) §2, §3). The silence with a Sound effect on: the CORS fix
  passed on a real upload on the dev app, 2026-11-09 (§4 *As run*), so it no longer gates the 1.4.2
  publish. One album and the covers passed on a 10-song test album. The end-of-song repair was
  fixed for uploads (UPLOADS.md §6, 2026-11-09), in 1.4.2. Step 3 of the desk test waits for 24
  hours.
- **Freezes on 1.4.1 (2026-11-09): not traced.** 11 of 43 reports in W45, with counts only. From
  1.4.2 each freeze reports where it was and how long (LOGGING.md). `live_errors` lists
  `freeze.Stuck@…` about a week after the update reaches users: read it, then trace. **W46 read 2026-11-16 (41 reports, all 1.4.2), every kind NEW:
  `freeze.Stuck@none` 8 installs, `Lasted5to15s@none` 6, `Stuck@wake` 2, `Lasted5to15s@wake` 1,
  `Lasted15to60s@none` 1, `LastedOver60s@none` 1. Most give the place as `none`, so first read
  what `none` means in the freeze report (LOGGING.md) before tracing. Also new in W46: 5 installs
  with `rejection.TypeError@main.js:2:4826 ← musickit.js:28:6351`; `npm run errors:where` maps it.** The reporter's post is `tWWvv_5rQO-fuzPX`. The 1.4.2 note has its line.
- **Four small fixes for 1.4.2 (2026-11-07, his go).** Shipped in 1.4.2; `npm run check`
  passes; A6 and Rewind's memory passed on the dev app. (1) A Diary Done copies with the window behind: the page's clipboard first, then
  Rust's Win32 clipboard (`src/clipboard.ts`, `clipboard.rs`; DESK-TESTS.md A6). (2) The Donate
  panel drops an older reply on rapid opens (`readSeq` in donate-btn.ts). (3) The Rewind card
  keeps its list's scroll place (CARD-MEMORY.md §5). (4) Each stored choice is checked against
  its options at load; a bad value reads its default (`src/settings-check.ts`, unit tests;
  SETTINGS.md §2). His hand test: a `diary done` from the CLI with the window behind; scroll
  Rewind, swap the card out and back.
- **Forward click (2026-11-07, his calls F1 A, F2 A).** Shipped in 1.4.2; Claude's
  scripted run passed (DESK-TESTS.md §5). The mouse's forward button and the Browser Forward key take back what Back
  closed, per card, and across a drill swap ([DRAG-DROP.md](architecture/DRAG-DROP.md) §6b, desk
  test there; DESK-TESTS.md B26). Promised on the board for 1.4 (post `NicTEql5iR5Cfgnm`). The
  1.4.2 note has its line.
- **The friend's name on the cover (2026-11-07, his calls N1–N3 A).** Shipped in 1.4.2: a
  pill on each Friends on DM tile, "Sam +1" for two, the artist back in the sub line
  ([friends-shelf.md](features/friends-shelf.md) §6, desk test §6.1; DESK-TESTS.md B27). For the
  reporter of `aSze2eBDK5O6Bb3Q`. The 1.4.2 note has its line.

### 1.3.0 — shipped 2026-11-02 (RELEASE.md release log)

- **Listen Later (2026-11-01, `e1ee482`).** SHIPPED in 1.3.0, desk test passed 2026-11-04 (his word)
  ([LISTEN-LATER.md](features/LISTEN-LATER.md) §5): a right-click row on songs, albums and
  picked songs, the only way into *Saved for the Right Day*; "DeetsMusic" as the owner on it,
  Replay and Rulez Playlists; Settings › Playlists › *Remove from Later list automatically*
  (on the update card at 1.3.0); the agent's `later` tool. `laterRemove` is a reported usage
  key, in the DeetsSupport copy (`src/usage-keys.js`, `7e67f4b`), deployed 2026-11-02.
  **Second round, same day (§7):** Listen Later's use counts in the day count
  (USAGE-COUNTS.md §18; the worker and the admin page's *Feature use* table are live, with
  the usage server side below), and the Playlists card's **DeetsMusic Lists**
  section (Replay, the Later list, Rulez Playlists, then new webs after a divider), *Made Here*
  renamed *Created Here*, the Replay folder emptied once. Open: his idea of an opt-in action in the
  Updates panel that moves a user's old webs.

- **My reports' Resolved fold, and a local support worker (2026-10-30, `9ae4e80`).** Built from
  his own test through it. The fold ships with 1.3.0; the local worker is debug builds only
  (DEBUGGING.md § A local support worker).
- **Errors users never report (2026-10-30, `0d9e415`).** His calls 1A and 2A: error
  fingerprints in the weekly health report (`src/error-fp.ts`, `usage.rs`; read back with
  `npm run errors:where`, the maps in `installers/maps/<version>/`) and [Report] on error
  toasts; also the three log fixes (`fe-` families, the `webview:` utility exits at INFO, no
  `license:keys` warning on "released"). The DeetsSupport worker is DEPLOYED (2026-10-30,
  version `5a38985e`, rollback `0dfc4b0d`) and the admin page's Error kinds is published.
  Claude's run on the dev app passed. Open: his hand test of [Report]. The first fingerprints
  arrive the week after 1.3.0 installs. USAGE-COUNTS.md §15–§16.
- **The usage server side is LIVE (2026-11-02, his go: "let's run through steps 1-3").** For the
  minutes (USAGE-COUNTS.md §17), the use counts (§18), the library size (§19), the sync times and
  the reply that means stored (§20), feature reach (§21) and where a setting was last changed
  (§22): the live migration (`usage_listen`; `--file` failed with a token scope error, code
  10000, so the two `CREATE … IF NOT EXISTS` statements ran with `--command`), the DeetsSupport
  worker deploy (version `3cb23124`, rollback `5a38985e`; the updater, the token mint, the
  usage and admin routes answered as expected after it), and the admin page (DeetsSolutions
  `5f31156` pushed; Pages). The app side ships in 1.3.0. Not seen: a real sync or a real
  feature use on the dev app, the admin page's new sections in a browser. His look at the Stats
  tab passed 2026-11-02 on the mock ("Looks good"); its flag's numbers (20 %, 20 rows) are
  drafts with the *Needs a look* thresholds below. Open: his look at Claude's choices in §21.4. The first numbers: the library size
  per version the day 1.3.0 goes out; uses and reach the day after; the weekly ones (library
  size tiles, sync, AI routes) about 2026-11-09.
- **1.3.0 is published (2026-11-02, his call).** Built from `7ccbd74` on `main`; every check in
  RELEASE.md §0b passed. The Rooms reconnect fix (`e0524cf`) shipped in 1.3.1.

### 1.3.1 — shipped 2026-11-02 (RELEASE.md release log)

- **Two Max settings (2026-11-02).** Settings › Window › *Now Playing and Queue in
  Max* (`maxStageSide`) and *Queue in the full player* (`fpQueueSide`). BUILT; his look passed
  2026-11-02 ("looks good"); the update card's 1.3 page lists both, and 1.3.1's note is written. Desk tests passed:
  [MAX-CARDS.md](features/MAX-CARDS.md) §13, [fullscreen-player.md](features/fullscreen-player.md)
  §18.2. The DeetsSupport copy of the usage allow-list (`src/usage-keys.js`) is deployed
  (`f2b7028b`, 2026-11-06).
- **The mouse's back button (2026-11-02).** A user's ask, his call 1A: the card
  under the pointer goes back one step (`browser-defaults.ts`, `backIn` in list-keys.ts). BUILT;
  desk test passed 2026-11-02 ("good to go"): [DRAG-DROP.md](architecture/DRAG-DROP.md) §6a. Its 1.3.1 note is written.
- **The update card and the grand opening open and close in the skin's page motion (2026-11-02).**
  His ask. BUILT; his test passed ("looks good"): [GRAND-OPENING.md](features/GRAND-OPENING.md) §12.
  In Glass a transform drew a dark band under each title (the window-pinned frost); every moving
  card now holds its frost in place (`src/paint-pin.ts`): this card, the launch and look-change
  rise, the card swap (his hand test of the swap passed). Neither has a release note: they are
  polish inside 1.3.1's other changes unless he wants one.

### Open from 1.4 (the rest shipped in 1.4.0 and passed; pruned 2026-11-16)

- **The Donate panel** ([donate.md](features/donate.md) §3): the asterisk's words and the other
  questions there. Not run: the admin page's Donate tab on live, and the app reading a real row.

### Built, not part of the app: Fontpack (2026-11-04)

`scripts/fontpack.py` makes a font from sheets drawn in Krita. Marked desk tested 2026-11-04 (his
call: not a priority now). A real Krita export and a FontForge file are tested when the first font
starts ([FONTPACK.md](ops/FONTPACK.md) §7). Open then: a title font, or a title and body pair.

### Built, in 1.5.0: the Claude Desktop extension finds the CLI (2026-11-10)

The `.mcpb` shim looked only at the NSIS path, so since 0.28.0 Claude Desktop told every user
"DeetsMusic is not installed on this PC". Bundle 1.0.1 looks in `current\cli\` first; run over
stdio against 1.4.2, it worked. A user with 1.0.0 presses **Install** on Claude Desktop's line in
Settings. Not built, from the same report: one message per state in `connect()` (no bridge · a
bridge but no token pairs · a bridge too slow to answer); `/health` without `is_visible()` (it
waits for the UI thread, so a busy app reads as not running); the MCP's cached client cleared on
a 401. [MCP-INSTALL.md](integrations/MCP-INSTALL.md) §8d, WORKLOG 2026-11-10.

### Live, waiting on his test or his look

Verified 2026-10-30 against his logs (the installed log reaches back only to 2026-10-27), the
live ring and the live D1, then by his word for what left no trace. Closed that day: Clear
Queue, the pin's open cases and Claude's pin choices, the Rewind sweep's fixes, his looks at
the forum archive, read marks, the sign-in city icon, the Health tab on live data, and Claude's
choices for rooms (§21.10), the Rewind button (§9.2), the Network panel (§8.3) and the Setup.exe
ranges; the Partner Center check (the 10-minute fetch is the Store's); the site's Metal skin
(already in `controls.js`). What is left:

- **Friends on DM, the Home shelf (1.2.1; the Friends worker deployed):** the two-app desk test,
  features/friends-shelf.md §5.
- **`DEETS_USAGE_OWNER` on his other PCs, if any.** This PC is done (closed 2026-11-02): the
  user variable is `1`, and the live log reads `usage: health sent (owner)`.
- **The Microsoft Store: LIVE (his word, 2026-11-19).** The listing is a Win32 app whose
  *Package URL* is the 1.5.0 Setup.exe on R2. Updates reach Store users through the app's own
  updater; the rules are [RELEASE.md](ops/RELEASE.md) §4c. Every release now ends with a Store
  resubmission (RELEASE.md §0 step 6, his call 2026-11-19). He drives Partner
  Center from a session on his PC; a cloud session has no browser of his. The forum post is
  `sqgnRSFjN2X-DJdj`.
- **The admin page's *Needs a look* thresholds** (`FLAG` in DeetsSolutions `admin.js`) are
  drafts for his edit (support.md, "The Health tab").
- **The Rewind card:** keep it or let the Rewind button replace it (listening-time.md §9.4, his
  call).
- **The Network panel's fetch wrap A/B** (`checks/fetch-wrap.mjs`, speedtest.md §9 step 8): an
  agent's run.
- **The next quality sweep:** his pick, or the ledger's order (QUALITY-SWEEP.md §7). (The watch
  on the Rewind sweep's V1 rule closed 2026-11-02: live since 0.30.0, through 1.3.0, used by him
  in every skin, no report; his rule that day: what he has used on live is tested.)
- **Rooms on the web** (WebRooms.md): not built, the site page (part H, a DeetsSolutions
  session); not deployed, the worker change (§10.6).

### Open on live: watches, data, measurements

- **Playback, watch the live ring:** the music stopped at a song change and the catalog heal
  (`player:retryCurrent`, `keyRetry`, `recoverSilent`; QUEUE.md); a healed library id's old
  play counts may stay on the old key (read 2026-10-17: the 5 healed songs on live have no
  plays under either id yet, so there is nothing to check). None of these fired on live from
  2026-10-08 to 2026-10-17. (The dead-next heal fired on live 2026-10-17 and played the song
  once: QUEUE.md § The healed song played twice, passed.) Read again 2026-11-02 over the live
  log 2026-10-30 → 2026-11-02 (1.2.1 and 1.3.0): still none of the three; the license heal
  (10-30 17:05) and the dead-next heal (11-01 22:08) each fired once and the music played on;
  the 8 healed ids still have no plays under either id.
- **Data:** the next song's colors one ahead (ALBUM-COLOR.md, data path item 4). The `db: slow`
  lines were read on 2026-10-13: the read connection is real but not on the launch's path, so
  it stopped there (ideas/WORKERS.md §5.1). What gates `ready` is the library reply itself.
- **deetsmeter's cold start** (below).
- **Readability (2026-10-14):** the first run of the readability check ([the checks archive](ops/checks/README.md), its part 2b)
  failed `--subtext` in Lilac, Green, Sepia and Moonlight in every skin. New paints are built,
  reviewed on the sheet by him and committed (WORKLOG 2026-10-14 *readability, part 2*): the
  opaque skins pass, live since 0.28.0. Open: Ocean's see-through card (50 % under the bar) and
  Glass in Moonlight and Black-Red. Run the check again after any fix.

- **The Deets head icon:** live since 0.28.0, and DeetsSolutions `38abe54` is pushed. The sign-in
  icon (DeetsSupport `201bd06`) is live since the 2026-10-16 deploy. The sign-in page's mark is
  sharp at every display scale since 2026-10-17 (DeetsSupport `16f8f45`, deployed). Left: the
  Discord art asset (his upload). whitelabel.md §10.6 › *Before it goes live*, item 3.
- **Optimization, in his order (his call, 2026-10-17).** The measurement, from a side session on
  live 0.29.0, paused, 20 s: the Rust process has 37 threads (main, watchdog, 16
  `tokio-rt-worker` (one per logical core), db, deets-bridge, audio-out, apple-calls,
  airplay-np, presence, 2 WebView2 host threads (EBWorkerThread, MojoThread), and 11 unnamed
  Windows threads: thread pool, COM, tray, the dbhealth canary). Only `main` works at rest: 9.6
  wakes/s, 15.6 ms of CPU in 20 s (about 0.08 % of a core); the watchdog wakes 0.6 /s; every
  other thread slept. The other 211 of the app's 248 threads are WebView2's (GPU process 83,
  browser 45, renderer 32, services 51).
  1. **The paused CPU floor that grows over hours: the top item.** After 7.8 h on 0.29.0 the
     paused renderer used 20–25 % of one core; a fresh app uses 0 % paused, even after 40 skips.
     Find what grows with the page sample (DEBUGGING.md § The page sample). The sampler run that
     started this (his ask): it started at 15:08 on 2026-10-17 in a Terminal tab
     (`scripts/heaviness-sample.ps1 -Loop 600`, into `scripts/heaviness-samples.log`; the
     morning run did not happen, the log had stopped on 2026-09-27); its first sample, 26 min
     after launch, playing, record still: 37.6 % CPU, renderer 17.5 %, GPU 16.7 %. It also asks
     whether the spin cost grows over the hours. The method and the numbers: WORKLOG 2026-10-17
     *CPU hunt*. Memory is good: a 308 MB private working set.
  2. **What wakes `main` 9.6 times a second while paused.** Run the dev command recorder
     (`src/ipc-timing.ts`) on a paused dev app to name the callers; fix only a caller that has no
     reason to run while paused. Can ride along with item 1.
  (Items 3 and 4, the thread names and the Tokio timers, shipped in 0.30.0.)

  **Not to do:** fewer Tokio workers (an idle worker costs no CPU, and one blocking task holds
  more of a smaller pool); the watchdog's wakes (the price of freeze detection); WebView2's
  threads (not ours).
- **A dev app Claude starts plays (fixed 2026-10-17, `642943a`):** still not known why Widevine
  began to refuse the Claude package on 2026-10-16. DEBUGGING.md § Sign-in.
- **The first public installs:** watch the `csp-` areas in the weekly health counts (the CSP
  enforces since 1.0.0; CSP.md §9). Read 2026-11-01: none through week W44 (37 installs on
  1.2.1); the desk test passed on that (CSP.md §10.1). Keep an eye on it after a policy change.

### Decided, not built (his next sittings)

- **The Discord card's bar** (2026-11-09, his call; live ticket `aTUQ4mJV38oHs3-V`): built and
  committed. The script passes on the dev app. Open: his look at the card on a real profile, and
  the reply on the ticket. FRIENDS.md §8.9a.
- **Deets posts and Pictures on posts** (2026-10-30, his calls D1–D4, P1): polls and
  suggestions every install receives, and pictures on forum posts. DeetsSolutions
  docs/support.md › The forum page.
- **The live MCP** (2026-11-01 and 2026-11-04, his calls L1–L9): a remote MCP in its own worker on
  the support D1, behind Cloudflare Access, for his phone, claude.ai and sessions; read-only, fixed
  queries, `live_thread`, one shared waiting rule, a combined
  `live_check`, a daily email on a flag, no week-over-week yet. **2026-11-07: 0.2.0 is live**
  (`../DeetsMusicAdminMCP`, `musicadmin.deets.solutions/mcp`): six tools, the sign-in passed from
  Claude Code, each tool ran on live data (§8.5a), and the admin page reads the same `flags.js`
  (DeetsSolutions 3cedf63, pushed). 0.2.1 deployed 2026-11-08. Open: the phone test;
  `live_logs`, file and line, the daily email (LIVE-MCP.md §8.6). Each deploy is his go.
- **[Playlist mirror dates](ideas/apple-calls.md)** (S2). Compare a week of catalog
  dates with actual track changes before considering any skipped reads.

### Shipped, with leftovers

Each of these shipped; what is left is listed.

- **The motion monitor** ([the checks archive](ops/checks/README.md) §2a): the `--dev` run, his
  go first. One old fault (on 0.31.0 too): **the card picker draws one tall column for about
  two frames, then two columns**, in Midi (`fit()` in layout.ts at open; a frame trace in
  headless Edge did not reproduce it; the cause is open).
- **The tao panic on quit** (`cannot move state from Destroyed`, in a Windows shutdown or
  sleep): a WARN since 1.0.0, so it is not counted; the panic itself stays (tao 0.37.1 has the
  same `panic!`). DEBUGGING.md § What the 2026-09-17 health check found.

- **Drill motion review (2026-10-21, `happy-thirtytwo`, merged; paused by him).** Go
  to Album / Artist and Back: five faults fixed (CARD-GROW.md §22.2), his four calls built (§22.4,
  §22.6: the skin's own swap motion, a 300 ms wait for the page, no wave when warm, his row's
  Back as one shrink). Fable: round 1 before 3.5 → after 5.5; round 2 after 7 (the swaps 8).
  The fixes after round 2 (the grow waits for the page, the title on the visible move, a Back
  during the open) passed all 20 shots; round 3 was stopped before its scores. **Next:** run
  round 3 (`shots/drill-review/review3/`, sheets made), then the open items: the artist page
  empty past the 300 ms cap on a first visit (a longer hold is his call), and whether a card's
  own page slide in Ocean / Glass should cross in order like the swap.
- **Card grow: the shell** (CARD-GROW.md §21, desk test passed 2026-10-20). Not moved yet: the
  full player and Presentation mode (still the clip and pad); the curve and each skin's own grow
  motion (his calls); a covered card's hairline coming back late (same as before); the Queue
  title a few px above the edge for ~3 frames (§21.6).
- **Get the graphics card back by itself** (GRAPHICS-FALLBACK.md §10.10, his hand test passed
  2026-10-20). Open: the song-start restart with music and its gap (P3); a real driver change
  (P4, his: the Parsec adapter off and on); Glass's blur cost (P2).
- **The full player's frames** (fullscreen-player.md §14, §14.9; desk test passed 2026-10-20).
  Open: measure again on a quiet PC (the 2026-10-19 A/B ran at 90 % CPU); the close's last
  frame in Max portrait is still ~60–70 ms (a layout-tree rebuild and ~20 forced passes in
  frame callbacks: `album-color.ts applyText`, `enterBand`, `compass.ts place`,
  `card-swap.ts onScreen`; each its own step, frame-why first); the close's two ~20 ms layout
  reads (`rect` in `closeFullPlayer`); the motion monitor's dev run (`node
  docs/ops/checks/smooth.mjs --dev`: portrait Cyber, landscape, Midi), the demo set once for
  the TELEPORT / ROW JUMP baseline, and one hit to read: portrait Glass and Ocean, the Queue
  list ~25 px short for one frame at the close's end (`shots/scratch/smooth-dev-portrait/`).
- **Shipped in 0.30.0 (2026-10-18), the leftovers only:** Album notes, not run: card memory
  with a note open, the Search album pane, Mini (album-notes.md §8.3). The song facts box: the
  song's Last.fm call asks under Apple's whole artist text; a main-artist form, as the album's,
  is a fork for him (LISTENERS.md §8.10). The ⟳ hint, the card reveal (UX-COVERUPS.md §7.14)
  and Spin FPS (VINYL.md §12) have nothing left.

- **Filter and Rulez Playlists** (features/filter-rules.md): live since 0.29.0. Not built: the
  playlist page's own place for the rule (§13.3, his to design).
- **Usage counts' cron:** the in-window delete (13 months) is still not seen in a run
  (USAGE-COUNTS.md §11).

### His to design or decide (asks and ideas, not built)

- **Output devices (2026-12-10):** a Max title bar button to pick the Windows output. His calls
  and the passed spike are in [ideas/OutputDevices.md](ideas/OutputDevices.md) §1 and §3a. Next:
  the panel's picture with him, then the one-output build.

- **Discord threads for the boards (2026-11-05):** two forks closed, five small ones open. No
  build until he says so: [integrations/discord-board.md](integrations/discord-board.md).
- **Glass text (2026-11-01):** sharp text on smooth glass. His route: canvas-drawn lists first,
  our own renderer only if it comes to it; a later sitting. Forks C1–C5 and the small pieces
  (§7: the font, the blobs, the Now Playing card's order, the contrast probe):
  [ideas/glass-text.md](ideas/glass-text.md).

- **Should a new Play keep a large pile of hand-added songs?** (2026-10-29, from the Clear
  Queue bug report.) QUEUE.md § `setContext` rule 1 keeps every manual entry on top of each new
  list; one user had ~430 and their later Add to Queue songs never came up. Clear Queue (live
  since 1.2.1) is the way out; this rule is how they got in. His call whether to change it.

- **Two motion ideas** (2026-10-21, found in a frame review): the look change in the full player
  blinks to dark (fullscreen-player.md §15), and a layout change has no motion (MAX-CARDS.md §12).

- **Redesign the sign-in flow** (2026-10-17, his words: "I wanted to redesign the login flow
  eventually before public (non-friends) release anyway"). 1.0.0 went public on the current
  flow, so this is still his. The mark is the city icon since 2026-10-23. The flow:
  DATA-ARCHITECTURE.md §2a, HOP-IN.md.

- **Open an item inside Home** (2026-10-17): today an album, playlist or artist opened from Home
  hops to the card that holds it. On the collection engine it would open inside Home, with
  Back, as in Search and Radio. A product choice; the loading work does not need it.
  UX-COVERUPS.md §7.9.

- **[Apple calls and artist credits](ideas/apple-calls.md)** (reviewed 2026-12-16).
  S1, S3 and S4 are built. S2 still needs evidence. S5 reduces some payloads already.
  Rewind counts a collaboration for the primary artist only (P1 A). Guest names
  come from enrichment (P2 A). The October daily savings were estimates.

- **Presentation mode** (PresentationMode.md): shipped in 0.27.0, his desk test passed
  2026-10-13 (§9.3). The view's picture is his to draw, the goal marker is paused, and a live
  stream from Last.fm is his idea for later. §7a, §7b.

- **An album's counts from its songs, and a row per song** (features/LISTENERS.md §9,
  designed 2026-10-17, not built): the plays of the library album's songs added up, "at least N"
  listeners, and one row per song in presentation mode. Forks F1–F6 (§9.6) are his; probe §9.4
  (Apple's song names over his library) comes before a build.

- **Network errors in plain words** (2026-10-12): a transport error in an Apple call shows raw
  text (`Failed to load: error sending request…`, three `.catch` sites in search-card.ts). Five
  forks: one classifier into `apple-health`; what a card shows instead; toast at once or after
  the check; an AirPlay drop as a signal; a sweep for other `String(e)`. WORKLOG 2026-10-12.
- **A play that hangs on a network outage** (2026-10-17, his ask: design both parts later). On
  live at 14:42 the PC's name lookups failed for about 30 s at launch. A Library Play click
  hung with no error, and the first sound came 34 s after the click. The app did not know:
  `apple-health.ts` checks only after a play error or a song drop; the queue top-up failure is
  only a `console.warn` (player.ts, `window top-up failed`); `navigator.onLine` stayed true;
  Rust's Apple calls (the library sync) did not fail, so `apple_calls.rs` saw nothing. Part 1:
  **a hung-play check.** A play with no sound after a few seconds runs the health check, shows
  the "can't reach" toast, and writes one WARN line, so hangs stay in the log. The top-up
  failure goes to the health module too. His forks: the wait, and the drop's 5 s quiet hold or
  not. Part 2: **the speed panel's failed-request count** (ideas/speedtest.md): as designed,
  no row would have caught this outage (§2.1); the §5.3 fetch wrap could count MusicKit's
  failed requests for the Apple Music row. It sits beside *Network errors in plain words*
  above (one classifier into `apple-health`). The live logs keep only about 3 days (512 KB × 2);
  from 2026-10-14 to 2026-10-17, 22 of 24 play clicks played in 0.5–2.9 s, and this was the
  only hang. Also open: do covers that failed in the outage load again (not probed).
- **Our scrobble names** (2026-10-12): we scrobble Apple's raw names, so plays land on Last.fm's
  small pages. LASTFM.md §10.
- **The Rulez design pass on custom rules** (RULEZ.md §15, with §13), or **Layout**
  (LAYOUT.md), his pick. The graphics fallback rule's place in the engine's order
  (GRAPHICS-FALLBACK.md §9 item 3).
- **Friends see your picks and your Diary** (FRIENDS.md §20; never tell a user it exists).
- **The user guide as a wiki** (DOCS-ORG.md §13.10): next, the outline
  block for each page. The launch and the marketing are his (2026-10-23, his word); the repo holds none of it.
- **Full player:** Mini's player view; a turning copy of the Press record in the flight
  (fullscreen-player.md §8).
- **Motion review forks:** the surface-pick motion, the Now Playing song change (SHOTS.md §5e).
- **Ocean on WARP** (OCEAN.md §6, B15): 27–34 fps with no GPU; a word in the *Animate
  backgrounds* hint then, or not.
- **Code review leftovers:** generated types for `invoke<T>`, if ever. (The stored choice check
  is built, 2026-11-07, Open now.)
- **Two update ideas** (2026-09-16, from the archived NEXT-VERSION.md): resume the song after
  an update's restart (today it comes back paused at its place, `queue-persist.ts` →
  `setResumeAt`, since 2026-09-14; playing on by itself is the open part); install an update at
  the end of a song. Not designed.
- **Look at next (2026-10-07):** the DeetsMahjong round-result page (`../DeetsSolutions/mahjong/`;
  ask him what is wrong first); Song of the Day "in the sidebar" (ask which sidebar first).
- **AirPlay tracking (AIRPLAY.md §13.2a–b):** shipped in 0.30.0. Left: the switch timing, left
  out on purpose.
- **Designed earlier:**
  the web demo's album light (WEB-DEMO.md §10); deploy a worker without dropping connections
  (ideas/WorkerDeploy.md); SECOND-SEARCH.md, ROOMS.md §19–§20, DeetsOTD.md §9,
  CREDITS.md §5; DOCS-ORG.md steps 6–8 and its open forks.
### deetsmeter: the judge (M3), desk test partly run

`scripts/compare/`, `tools/deetsmeter/`; music-app-comp.md §17.15–§17.17. Play, scroll, search
and warm start ran on both apps. Found: our Play / Pause button changes after our sound starts
(a fix is his call). **The trap for every start scene:** after `--scene start` (warm), ours
runs inside the Claude package; quit it and start it from the Start menu before changing a
setting that writes the registry. **Next steps:** (1) after a boot, sign in, open neither app,
and within 15 min run `node scripts/compare/run.mjs --scene start --cold` (ours needs 3 Press
passes, Apple 1 more). (2) When the cold runs are done, from a copy started by Explorer: turn
Start with Windows back On (`deetsmusic settings set startWithWindows on`) and *Change look at*
back to Sunrise and sunset (`settings set lookSchedule "Sunrise and sunset"`). Until then his
call holds: *Change look at* is Off, skin Press, theme Black & Red. (3) Then his calls: the seek
fork (scene 4), the Play / Pause lag, the 300 ms search delay, the "first play after a start"
row (§17.17), scroll again on a quiet machine with both monitors on.

**The 2026-09-17 health check:** its open leads are DEBUGGING.md "What the 2026-09-17 health
check found".

---


## State of play

**Live: 1.2.1** (2026-10-29, `deetsmusic` channel, Velopack since 0.28.0). 1.0.0 (2026-10-23)
was the first public release and starts update group 2: no 1.x install rolls back to a 0.x
version (RELEASE.md §6.5). The last beta is `0.28.0-beta.6` on `deetsmusic-test` (VELOPACK.md
§12); beta-first is paused.
Every release is in the log at [RELEASE.md §0a](ops/RELEASE.md); what each version added is
in [RELEASE-NOTES.md](ops/RELEASE-NOTES.md); the newest work is at the top of
[WORKLOG.md](WORKLOG.md). Each feature doc's front matter names the release it shipped in.
The list below is the long-lived foundation plus dated entries from 2026-09; it is not kept
complete.

### Built ✅
- **Frameless chrome**: custom titlebar, drag region, traffic lights wired to min/max/close.
- **Themes** (palette → theme → skin, all CSS-variable driven): `lilac`, `green`, `sepia`,
  `moonlight`, `black-yellow`, `black-red`. Title menu (click the title) with Theme / Skin /
  Surface flyouts, a **Settings…** row (summons the Settings card, [SETTINGS.md](architecture/SETTINGS.md)),
  and the Account row. A first launch with
  no saved choice follows the OS light/dark preference, landing on Press × Lilac or
  Cyber × Black & Red; retired ids (`fairy`/`glade`/`hornet`/`viper`/`desk`/`cyberstorm`/`retro-future`)
  migrate via the `RETIRED_*` maps in `src/look-ids.ts` and the pre-paint scripts in
  `index.html` and `tray.html` — keep all three in sync (and DeetsSolutions' `js/controls.js`).
- **Skins**: `vanilla` (borderless + editorial underline; hidden from the picker since
  2026-09-10, block kept as the base), `press` (riso print shop —
  square trim, halftone stock, offset `--ink-2` plate), `ocean` (recessed cards + SVG wave
  trains), `glass` (frosted, drifting aurora), `cyber` (lightning storm layer).
  Shared `[data-skin]` base + per-skin deltas; nav/motion/geometry fully tokenized (new
  capabilities like `--hover-lift` / `--panel-backdrop` default to no-ops).
- **Card + slot system** (`cards.ts`, `layout.ts`; [SURFACES-AND-CARDS.md](architecture/SURFACES-AND-CARDS.md)):
  every card is a mountable registry module. Midi bento = anchored **Now Playing** + **two
  swappable content slots**, each slot's **title is a card picker** (persisted, root-only).
  **Surface seam** (`data-surface` mini/midi/max) with size-band resize + per-surface
  remembered sizes. Mini has its own Mini | Player views; Max has the stage column and its own
  card grid (*Layout for Max*, [MAX-CARDS.md](features/MAX-CARDS.md)).
- **Apple auth**: loopback browser sign-in (themed page), MUT persisted across restarts.
- **Playback** (the load-bearing DRM risk is dead — full-song plays in WebView2): `player.ts`
  configures MusicKit JS in the webview, injects the captured MUT directly (no `authorize()`
  popup), plays. Live drag-to-seek scrubber + volume (shared `slider.ts`, persisted). Catalog→
  library id fallback; **dead-id self-healing** (stale catalog ids don't sink a feed batch).
- **Queue model** (`queue.ts`, [QUEUE.md](features/QUEUE.md)): history / current / upcoming of lightweight
  handles; origin-based stacking (manual picks survive a new context); backgrounded pre-click
  backlog reachable via Previous. Player keeps it **live-synced to MusicKit** (model-follow) and
  feeds MusicKit a bounded **window** with gapless **re-windowing** (forward top-up +
  Previous-past-the-edge). Manual queueing (Play Now/Next/Add) + Up-Next drag-reorder, all gapless.
- **Data**: `library_sync` pulls all songs → SQLite → **collection-card engine**
  (`collection-card.ts`) with per-context Sort/View/Search. **Lazy catalog enrichment**
  (`enrich.rs`) pulls only what you touch (palette / ISRC / previews ride every fetch). Unified
  `tracks` store on the catalog-first key (`seen`→`library` graduation). **Play-event log**
  (`play_events`, real `ms_listened`) — the un-backfillable clock is running.
- **Feature cards** (all on the collection-card engine unless noted):
  - **Library** — Songs / Albums / Artists (albums/artists derived from songs), drill-in, click
    a song to play + queue the rest in sort order. **Artists consolidate by PARSED credit**
    (2026-07-03, `src/artist-credit.ts`): a vocabulary of solo-proven names splits compound
    credits ("Drake & Future" → both; "Earth, Wind & Fire" stays whole), multi-indexed so a
    collab lands under every credited artist (placement toggle: FUTURE-SETTINGS §19). True
    catalog artist identity is still the post-v1 hydrate below.
  - **Search** ([SEARCH.md](features/SEARCH.md)) — standalone sectioned discovery (songs/albums/artists/
    playlists), enrichment piggyback, transient + materialized catalog tracks.
  - **Playlists** ([PLAYLISTS.md](features/PLAYLISTS.md)) — Apple mirror + local store; overview → detail;
    New Playlist, Add to Playlist ▸ submenu, remove-track, empty-only delete. **Folders**
    (2026-07-03, §3a): manual folders + kind auto-clusters (Your Playlists / Apple Mixes /
    Saved from Apple Music) as collapsible sections under the Folders sort; Move to Folder ▸ files
    locals AND mirrors (local metadata, zero Apple calls). Rename, drag-reorder,
    delete with songs, mosaic covers and export / import all built 2026-09-14 (PLAYLISTS.md §10).
  - **Queue** (`qcard.ts`) + **History** (`history-card.ts`) — Now Playing + Up Next / session
    play log; shared row markup (`queue-rows.ts`).
  - **Rewind** ([DEETS-REWIND.md](features/DEETS-REWIND.md)) — listening leaderboard (stat × time-window)
    over the play-event log.
  - **Radio** ([STATIONS.md](features/STATIONS.md)) — Apple's live / My Station / Discovery / genre
    stations as shelves (Recently Played · For You · Live · Genres); activate → **radio-mode
    playback** (station queue owned by MusicKit; break-out to a finite queue at the song
    boundary; transport caps + LIVE marker; station plays populate History/Rewind durably).
    Data: `radio.ts` + `radio_live`/`radio_my_station`/`radio_discovery`/`radio_genres`/
    `radio_genre_stations`/`radio_seed_station`/`catalog_song_artist` in `apple.rs`. **Seeded
    "Start Station"** right-click verb on every song surface + artists (Search, and Library
    Artists tiles via a lazy two-hop song→artist-id resolve — `src/start-station.ts`, gated
    builders, session-cached). **The own-station generator engine (Deezer BPM, scope toggle,
    thumbs) is DROPPED** — Apple curated is the whole radio story; §4 of the spec is
    research-record only.
- **Album Color** ([ALBUM-COLOR.md](features/ALBUM-COLOR.md)): real Apple palettes → `--album-*` runtime
  roles → the rotating Now-Playing aurora (Glass-only display).
- **Add to Library** ([FAVORITES.md](features/FAVORITES.md)): ➕ add a catalog song/album to iCloud Music
  Library, gated behind the **Library Add** settings toggle (default on since 2026-09-10), on Search / Playlists /
  **Queue / History** right-click menus (incl. the now-playing hero). Apple's API is add-only.
- **Go to Artist / Go to Album** (2026-07-06, [SEARCH.md](features/SEARCH.md)): drill-in right-click verbs on
  **every** song/album surface (Search, Library, Playlists, Rewind, Queue, History, Now Playing —
  NP gained its first menu). Shared builders in `src/go-to.ts`; the id hop is `catalog_related` in
  `apple.rs` (session-cached via `catalogRelated`). Most surfaces route to the **catalog** detail in
  the Search card; the **Library drills IN-PLACE** over the user's library (`LibNav` in
  `library-card.ts`). In-place vs Search is a toggle: FUTURE-SETTINGS §20.

- **2026-09-15 — one hover-hint box** ([ONBOARDING.md](features/ONBOARDING.md) §1a): `src/hint.ts`
  replaced the native `title` tooltip everywhere — a themed box in the menu material, with a
  second line, so a cut-off song row shows the full song AND artist. **Central by adoption:**
  no call site changed. The engine sweeps every `title` into `data-hint`, removes the
  attribute, and a MutationObserver keeps doing it for new nodes and later `title` writes, so
  all 81 hint sites (68 in markup, 13 set from code) moved in one step. Row hints come from a
  shape table (`SHAPES`), one delegated handler covering Library, Search, Queue, Rewind,
  History, Home, the Artist shelves and Now Playing. Three Settings rows: Show hover hints,
  Hints appear after, Name songs on hover. Shipped in 0.7.0 (2026-09-16).
- **2026-09-15 — Press record player** ([VINYL.md](features/VINYL.md)): Record player Spin / Still / Off
  (default Off), Show record on, Spin speed (33⅓ / 45 / 78, default 33⅓), Show record plate. The
  cover (Now Playing + tray panel) turns at the chosen rate, locked to the song so each disc starts
  and ends upright at any speed; song changes slide the discs.
  Four desk-test rounds, each fault found with the new dev telemetry (`[perf] vinyl show / snap /
  song`, `__vinyl.sample`) and a computed-transform angle trace (VINYL.md §8–§9). Open: the frame
  cost of a full-rate spin (its own optimization session); Apple artwork-rule reading in §10.
  Committed db65b5c, shipped.
- **2026-09-15 — skin-only settings** ([UI-ARCHITECTURE.md](architecture/UI-ARCHITECTURE.md) §3 *Skin-only
  settings*, [SETTINGS.md](architecture/SETTINGS.md) §3): Look and feel rows that show only under their
  skin (`when` + `onSkinChange`), a new **range** (slider) row kind, and `src/skin-settings.ts`.
  **Glass** (user: "perfect"): Canvas glow · Dim canvas · Backlight · Tint cards. **Ocean**: Draw
  card edges Soft / Sand (grainy card edges, off by default) + Sand width. Committed
  c978fc6, shipped in 0.5.0.
- **2026-09-14/15 — self-update + signed releases** ([RELEASE.md](ops/RELEASE.md) §0, §6, §6.9):
  `tauri-plugin-updater` behind the DeetsSupport Worker + R2 (`deetsmusic` and `deetsmusic-test`
  channels; Settings › Updates Automatic / Ask / Off, Skip, Roll back within a channel group,
  `minVersion` for a required update); shipped in 0.4.3. Every build is signed twice: the
  updater `.sig` (minisign key) and Authenticode via Azure Artifact Signing (`scripts/sign.mjs`).
  Tested end to end with a signed t1 → t2 update on the test channel.
- **2026-09-13 — toasts** ([TOASTS.md](architecture/TOASTS.md)): the primitive, the `toasts` tier
  setting, and the ten call sites above. Desk-tested and shipped; every later call site is a row in TOASTS.md §5.
- **2026-09-12 — the NEXT-VERSION batch, all desk-verified** ([NEXT-VERSION.md](archive/NEXT-VERSION.md)):
  search pins · playlist covers (user / Apple / mosaic; schema v3 `cover`) · ♥ favorites
  (`favorites.rs` + `favorites.ts`, seeded from Apple's Favorite Songs; the Library ♥
  filter) · weekly Replay (`replay.ts`, three Playback rows) · Search square + Ctrl
  shortcuts · theme/skin View Transitions (`appearance.ts`) · album-colored NP text with
  the contrast guard (Glass) · Glass menus at 90% · explicit badge. Surface-change motion
  (fork B) was tried and walked back the same day (NEXT-VERSION §10). The playlist creation
  flow closed 2026-09-15 (NEXT-VERSION §19). The doc is archived; every batch in it shipped.

- **2026-09-17 — the Max stage column** ([STAGE-COLUMN.md](cards/STAGE-COLUMN.md)). The album cover is
  locked to a square and is never cropped (`100cqw` on the cover inside an inline-size `.np`, so
  there is no measured constant); **Now Playing is locked** to its full-width square plus its
  rows and the **Queue absorbs every other pixel** — the owner's rule after stress-testing:
  the art and the now-playing information are what the surface is for, and the queue is
  something a user opens when they want it. A new `.stage` wrapper gives column 1 its own two
  rows (`display: contents` outside Max, so midi / mini / NP render exactly as before), and the
  **Queue grows up over Now Playing** from a zone on its top edge (CARD-GROW.md §16). The
  auto-flip now reads the window's **height** as well as its width: under 745 px a Max window
  becomes Midi, or stops at its 750 px floor — `Settings › Window › "Max window when short"`.
  Default Max size 1100 × 950, sized from Press (the tallest skin) against a 1920 × 1080 work
  area. Desk-tested live on all five skins. **Open:** Press at the floor keeps 101 px of Queue,
  not the 106 the other skins get — move the band to 755 if that reads short.

### Not built yet ⬜
- **Two services, one library (2026-09-15) — PARKED.** Designed in the morning
  (**[PROVIDERS.md](integrations/PROVIDERS.md)**), stopped the same day after the Spotify facts were checked
  (its §9): the owner needs Premium, the ISRC is gone so there is no merge key, search is capped
  at 10, and Developer Policy III.5 forbids mixing another service's content. Reopen only if
  Spotify's dev-mode terms change.
- **Real album/artist data + artist photos in the Library card** — Library's Albums/Artists are
  derived from song artwork + initials (Search's artist drill already shows real photos). Scoped
  2026-07-03: **bigger than it looks** — the Artists overview shows hundreds at once, so lazy
  per-touch enrichment can't fill it (needs an eager one-time backfill, a deliberate exception
  to the enrichment doctrine with a §14-style opt-out). The schema half is done since: the
  `artist_catalog` table holds every artist photo the artist view has fetched (`artist_photos`,
  apple.rs; Home's tiles read it), and the schema is versioned. Still open (read 2026-11-01): the
  Library's Artists overview draws initials (`library-card.ts` `initials`), and nothing fills
  the table for artists not yet opened.
  (Start Station on artist tiles does NOT wait for this — shipped via the lazy two-hop resolve.)
- **Play on launch** ([FUTURE-SETTINGS.md §22](FUTURE-SETTINGS.md)) — built 2026-09-27 as a Rulez
  recipe (off by default); the starred pool of what to play is not built.
- **Off the roadmap:** ratings / 👎 (the ♥ favorites shipped instead, 2026-09-12).
- **The agent's "Later" list** ([AGENT.md §7](integrations/AGENT.md)): the installer PATH entry,
  `artist:` ids for `play`, durable history as a second history source, a small-model test of
  `mcp --small`.
- [Appearance in Max](features/APPEARANCE.md) · The pencil between Rewind and Pin
  opens the widget. Base skin and Theme show the selected DM preview blocks side by side.
  Skin picks during edits preview the draft. The pencil turns 15° each
  way around its tip. The line stays still. See `src/appearance-widget.ts` and
  [dev checks](ops/checks/appearance-widget.mjs).
- **Designed, not built:** a second
  Search card ([SECOND-SEARCH.md](features/SECOND-SEARCH.md)),
  Layout ([LAYOUT.md](features/LAYOUT.md)), Backup
  ([BACKUP.md](features/BACKUP.md)), Local radio ([LOCAL-RADIO.md](features/LOCAL-RADIO.md)),
  Threads ([THREADS.md](integrations/THREADS.md)). Ideas with no schedule: [ideas/](ideas/README.md).
- Built since this list was written, so no longer here (2026-09-22 sweep): playlist refresh and
  movable rows (0.12.2), the sticky toast queue (TOASTS.md §4a), the keyboard pass with Space
  (COMPASS.md §5), listening rooms (0.10.0), Friends (0.12.2), the AirPlay speaker-only send and
  claim guard (AIRPLAY.md §11–§12, desk test passed 2026-09-19), the first-run walk
  (`src/walk.ts`), the web demo; earlier: the hosted sign-in page + deep link, the CLI / agent
  control, the mini and max compositions, library windowing, playlist rename / drag-reorder /
  export, and the rest of the listening loop.

---

## Measuring graphics (2026-09-16)

`npm run dev:app` is a poor stand-in for the installed app when the question is draw cost.
DevTools **auto-opens in dev and renders in the app's own GPU process**, and vite serves
unbundled JS with many `<style>` tags. So:

```
npm run dev:perf                          # dev, DevTools held shut
npm run dev:built                         # release-shaped bundle, DevTools shut  <- measure here
npm run dev:built -- --gpu=off            # and pretend the machine has no GPU
npm run bench appearance -- --passes 3    # repeatable; refuses to run on a noisy machine
```

Three rules learned the hard way, all in DEBUGGING.md:

- **Judge by frames / ms, never the main-thread trace alone.** `will-change` on the rising
  panels cut style recalc 766 -> 260 ms while delivered frames fell 229 -> 50 fps: the cost
  moved to raster, where the main-thread view cannot see it.
- **Check the `@N Hz` and `[perf] gpu` lines first.** A stale refresh sample once judged a
  244 Hz display as 34 Hz, making every drop percentage wrong in the forgiving direction.
- **One reading from this PC means nothing** — the same switch measured 36 to 236 fps run to
  run. That is what `bench.mjs` and its noise gate are for.

Where it is heading: FUTURE-SETTINGS.md §25, settings for the heaviest features.

**Graphics pass 2026-09-16 — PAUSED** (the user moved other work ahead of it). Committed
b59e575, shipped in 0.8.0; the checks below are still open:
- ✅ **Fancy Glass** (Settings › Look and feel, Glass only, default off): the painted frost with a
  still aurora and locked sliders 65 / 85 / 40 / 10, or the live blur and the sliders. Shipped
  in 0.8.0; no desk-test result is on record. SETTINGS.md row; numbers in DEBUGGING.md §Fancy
  Glass and the Ocean swell.
- 🟨 **Composited card lists** (`--scroller-layer`, Ocean / Glass / Cyber since 0.8.0; Press and
  Vanilla since 0.26.0): half checked. What is done and what is left: DEBUGGING.md §The composited-scroller pass.
- ⬜ **Swell:** measure Animate backgrounds › Reduced under `--gpu=off`, then maybe a hint line.
- ⬜ Found on the way, older than these changes: a very fast wheel spin (≈ 15,000 px/s) shows
  blank rows in the windowed Library for a few frames (collection-window.ts fills its buffer only
  after the scroll pauses).

## Seeing the UI — shots as a visual debugger (2026-09-28)

`node scripts/shots.mjs` drives the web demo in headless Edge and saves what the screen did:
pictures, clips (MP4), a frame strip per clip (one PNG of the motion, labeled in ms: how Claude
watches motion), and each shot's console with the app's own `[perf] frames` lines. A step with
`"frames": N` keeps the next N real paints after it; the scratchpad (`shots/scratch/`) holds
one-bug lists. No dev app,
nothing on the desktop moves.

```
node scripts/shots.mjs --list docs/guide/motion.json          # the motion set, 5 skins
node scripts/shots.mjs --scratch <name>                       # one bug: a starter list, then run it
node scripts/shots.mjs --scratch <name> --slow 4              # CSS motion 4x slower
```

When to use it and its limits (not WebView2, no MusicKit, no OS window):
[DEBUGGING.md § Seeing it](ops/DEBUGGING.md). The formats: [SHOTS.md §5a–§5c](guide/SHOTS.md).

## Known gotchas
- **Registry writes from a Claude desktop session are not real (2026-09-13).** The Claude
  app is an MSIX package: every process it starts — its shells, and `npm run dev:app` run
  from them — writes `HKCU\Software\Classes` into a private hive. Those processes read the
  keys back; Edge and every other program do not. This hid the `deetsmusic-dev://` scheme
  for a whole session of "Edge drops the link". Anything that must reach the real registry
  (the deep-link scheme, file associations) has to be written, and checked, from a process
  started outside the package — the user's own terminal, or WMI (DEBUGGING.md §Sign-in).
- **The tray flyout hides the taskbar button, and that used to spawn a second process** —
  `set_skip_taskbar(true)` on a pop (and a hidden window after × to tray) leaves Windows
  nothing to match the pinned shortcut against, so a click on the pin *launched* the exe
  again: second tray icon, second writer on the SQLite file, bridge failed over to port
  47826. Fixed by `tauri-plugin-single-instance`, which **must stay FIRST in the builder**
  (`lib.rs`) or the duplicate opens the DB and takes a port before it's turned away. Its
  callback is `tray::show_main`. See [TRAY.md](features/TRAY.md) §5 — including why two DeetsMusic
  taskbar icons in dev are expected, and why a debug build flashes a console.
- **A running `deetsmusic mcp` blocks install and uninstall** — Windows won't replace or
  delete an open file, and the CLI is long-lived (an MCP session lasts as long as the agent).
  Uninstalling 0.1.2 removed the registry entry and then left every file on disk. The
  Velopack hooks stop it by path; see [RELEASE.md](ops/RELEASE.md) §3.
- **No in-app OAuth popups** (Tauri/WebView2) — auth is browser-loopback by design (via
  `tauri-plugin-opener`, cross-platform); don't try to "fix" `authorize()` in the webview.
- **Liberation + skin fonts aren't on Windows** — bundled locally; the loopback page serves them
  too (embedded) so it matches the app.
- **Dev-oriented paths**: secrets/cache resolve from `CARGO_MANIFEST_DIR`; release needs them in
  proper app dirs + the MUT in Windows Credential Manager. `dev-dumps/` holds **real account
  data** — gitignored, don't commit.
- **Playback transport races (MusicKit)** — three load-bearing rules, all in `player.ts`:
  - `changeToMediaAtIndex` **already starts playback**: never `play()` after it, and never call
    `changeToMediaAtIndex(0)` on a fresh queue (setQueue sits at 0 — the call makes MusicKit
    double-play against itself). `play()` belongs only on the pos-0 path, guarded by `!isPlaying`.
  - **Leaving a station needs `stop()`, not `pause()`** — a paused continuous controller stays
    primed to advance and AbortErrors the next `setQueue`. The station break-out loads with
    `stopFirst` + `noBack` (block at index 0, clean pos-0 path).
  - MusicKit re-issues `play()` on its **own un-awaited promise chains** during transitions,
    surfacing benign "Uncaught (in promise)" races we can't try/catch. A scoped
    `unhandledrejection` filter (`installMusicKitRejectionFilter`) swallows exactly two messages
    (`play() without a previous stop()/pause()`, `interrupted by a new load request`); everything
    else propagates.
- **Stale catalog ids reject whole feed batches** — `setQueue`/`playNext`/`playLater` are
  all-or-nothing; the player self-heals (session denylist + library-id fallback + rebuild/retry;
  `player:deadIds` diag). See [QUEUE.md §Dead ids](features/QUEUE.md).
- **Catalog tracks resolve through two layers** — the track-store `transient` map (session
  display) and Rust `source='seen'` rows (durable stats joins). `handlesFrom` feeds both on every
  play; `loadTracks` ingests seen rows at startup. Station plays go through `stationFollow`, whose
  gate skips only the **station container** (`ra.…`) item — NOT on kind/type (station-fed songs
  don't reliably report `kind:"song"`, and gating on it silently dropped every station play from
  history). If a catalog/station song shows "Unknown", that funnel broke, not the queue/log.
- **Model-follow keys off `music.queue.position`** (replays `advance()`/`previous()` on position
  change, suppressed during (re)loads via `loadingContext`, and off entirely in radio `mode`). If
  a MusicKit build reports position differently, fall back to matching `nowPlayingItem` by id.
- **Covers self-heal — don't add per-`<img>` onerror** — emit the `<img>` with a bare `data-art`
  marker; one capture-phase listener in `artwork-heal.ts` owns all retry (backoff + cache-bust +
  focus/visibility resume sweep). Chromium negative-caches a failed cover, so this is the only
  thing that recovers a sleep/wake-killed image.
- **Transport latency to cover up** — nav within MusicKit's window is gapless; anything **outside**
  it (rewind past the backlog, seek, scrub a DRM stream) forces a fresh `setQueue` and **buffers**.
  Needs a UX cover-up (loading state / optimistic icon), not a silent freeze. See [UX-COVERUPS.md](architecture/UX-COVERUPS.md).
- **Collection-card CSS traps** — the list/grid density hook is `data-grid`, NOT `data-density`
  (the buttons use `data-density`; reusing it makes the click handler swallow every tile click).
  Restore scroll *after* a pane mounts (in `slide()`), never while detached. `.coll-pane`'s
  transform traps `position: fixed`, so Sort/View popovers **portal to `<body>`**. Every card
  renders music through **`musicCell`** (row-vs-tile + density in one place) — keep new cards on it.
- **Added-Date needs a re-sync** — old cache rows lack `addedRank` until a refresh re-fetches with
  `sort=dateAdded`.

---

## Key decisions (the "why")
- **Data ≠ playback** — library fetching is plain REST (no DRM); the whole data layer was built
  without touching the DRM question.
- **Full-song DRM plays in WebView2** (confirmed) — MusicKit JS in the renderer, MUT injected
  directly. The MUT necessarily reaches the renderer for this one path.
- **Queue model is the source of truth**, decoupled from MusicKit; the player feeds MusicKit a
  bounded window (cheap setQueue + gapless play) and mirrors position back. Lightweight handles
  (ids), not full Tracks — cheap on huge libraries; metadata resolves via the shared track store.
- **Normalization in a Rust `MusicProvider` trait** — UI is provider-agnostic (a second provider
  slots behind the same seam; only playback is MusicKit-specific).
- **Unified `Track`** with both IDs optional (not split library/catalog types).
- **Persisted SQLite cache + sync-on-open** (stale-while-revalidate) — instant launches, offline
  browse; ~76 polite calls per refresh.
- **Loopback browser auth** as the permanent flow, not a workaround.

---

## File map
```
index.html                  home markup (titlebar, settings menu, bento)
swatch.html                 standalone color reference
src/main.ts                 window controls, settings menu, account, toggles, initLayout
src/cards.ts                card registry + CardDef/CardInstance (mountable-card contract)
src/layout.ts               midi layout: anchored NP + 2 swappable slots + picker + slot LRU
src/layout-bus.ts           card-summon bus (requestCard/onCardRequest)
src/now-playing-card.ts     Now Playing transport strip (+ radio LIVE caps)
src/collection-card.ts      reusable navigable browser engine (contexts/groupings, Sort/View/
                            Search, push/pop pane-slide, list(view) state hook)
src/library-card.ts         Library contexts/groupings + drill-in; shared musicCell + libAlbum
src/artist-credit.ts        credit-string parser: vocabulary-gated split → consolidated Artists
src/search.ts / search-card.ts    catalog search data + Search card (SEARCH.md)
src/playlists.ts / playlists-card.ts   playlists data + card (PLAYLISTS.md); Add-to-Playlist ▸
src/qcard.ts                Queue card: Now Playing + Up Next + jump-to-item + right-click menus
src/history-card.ts         History card: the durable play log (hero + "Previously")
src/queue-rows.ts           shared queue-row rendering (entry→Track resolve, .qrow markup)
src/rewind.ts / rewind-card.ts    Rewind data + leaderboard card (DEETS-REWIND)
src/radio.ts / radio-card.ts      Radio data (session cache + recents) + stations browser card
src/library-add.ts          Add-to-Library toggle + gated menu-item builders (FAVORITES.md)
src/start-station.ts        seeded "Start Station" gated menu-item builder (STATIONS.md §2)
src/go-to.ts                "Go to Artist/Album" menu-item builders + drill-intent bus (SEARCH.md)
src/player.ts               MusicKit engine: init/MUT-inject, windowed loadFromModel, transport,
                            model-follow, radio mode (playStation/stationFollow/stopStation)
src/queue.ts                queue model (history/current/upcoming, backlog, stacking, radio ops)
src/track-store.ts          shared in-memory library: one load, id→Track index + notify
src/row-pick.ts             multi-select over rows (Ctrl / Shift picks; NEXT-VERSION §19)
src/stats.ts                play-stats recorder: partial/full counters + play-event log
src/album-color.ts          NP aurora data path: current album palette → --album-* inline
src/context-menu.ts         shared popover: cursor/element-anchored; action/input/submenu items
src/dropdown.ts             shared dropdown primitive + menu-mode fan-out
src/theme.ts / skin.ts / surface.ts / storm.ts    token-tier switches + surface bands + storm layer
src/slider.ts               shared slider primitive (scrubber, volume)
src/diag.ts                 diagnostics ring buffer + window.__diag
src/toast.ts                the transient-notice primitive + window.__toast (TOASTS.md)
src/artwork-heal.ts         cover-<img> self-healing (data-art marker; capture-phase retry)
src/styles.css              app rules (imports token sheets first)
src/styles/qcard.css        Queue/History/Rewind card styling
src/styles/toast.css        the toast host (per-surface position) + strip
src/styles/{palette,themes,skin,fonts}.css + fonts/    the three token tiers + bundled fonts
src-tauri/src/lib.rs        Tauri builder: state, DB open, command registry, devtools
src-tauri/src/apple.rs      dev-token signing, loopback auth, AppleProvider, catalog + radio cmds
src-tauri/src/model.rs      normalized model (Track/Album/Artist/Playlist/Station/…)
src-tauri/src/provider.rs   MusicProvider trait
src-tauri/src/library.rs    SQLite cache + sync + play_stats/play_events + unified track store
src-tauri/src/enrich.rs     lazy catalog enrichment: storefront cache, batch fetch, palette cache
src-tauri/src/playlists.rs  playlists: local store + CRUD, Apple mirror sync + content cache
src-tauri/src/tray.rs       tray icon/menu, window policy, single-instance activation (TRAY.md)
src-tauri/src/settings.rs   back-end settings.json: minimizeToTray, readWindowsMedia,
                            bridgeToken, windowPos; read field by field, async setters
src-tauri/src/safe_file.rs  write_atomic (beside, flush, rename) + parse_lenient (one bad
                            value resets that field) for settings, keys, tokens, sessions
src/rust-settings.ts        RustSettings: the one front-end shape of SettingsData
                            (tests/rust-settings.test.ts reads settings.rs for drift)
src/settings-repair.ts      the launch toast's words when settings.json reset a field
src-tauri/src/bridge.rs     loopback bridge: Hub state relay + agent routes (token only)
src-tauri/src/media.rs      Windows media session (GSMTC) + master volume
src-tauri/src/velo.rs       Velopack: install / update / uninstall hooks, the signed feed
cli/                        the `deetsmusic` binary: CLI + MCP server (AGENT.md)
extension/                  MV3 browser extension source, PARKED: not built or shipped (EXTENSION.md)
scripts/dev-app.mjs         generates the dev identifier config for `npm run dev:app`
scripts/cli-dist.mjs        stages cli/dist/deetsmusic.exe for bundle.resources
scripts/release.mjs         `npm run release`: reads secrets, builds, signs, checks, archives (RELEASE.md §1)
scripts/sign.mjs            Authenticode signing: signtool + Azure Artifact Signing dlib (RELEASE.md §6.9)
scripts/release-check.mjs   the release gate: repo paths, versions, pin/updater, signatures (§1a)
scripts/publish-update.mjs  `npm run release:publish`: R2 upload + update index, withdraw, notes (§6.7)
scripts/cred-read.ps1       reads a Credential Manager secret for release.mjs (never printed)
scripts/cred-write.ps1      saves a secret to Credential Manager, trimmed and checked
src-tauri/src/update.rs     the updater: channel, check, in-memory verified download, install
src/updater.ts              Settings › Updates + the update toasts (RELEASE.md §6.3)
installers/                 DeetsMusic_<version>_x64-setup.exe per release + velopack/ (every package, never pruned); gitignored
src-tauri/secrets/          Apple key/IDs + captured MUT (gitignored)
dev-dumps/                  raw API samples used to design the model (gitignored)
```
