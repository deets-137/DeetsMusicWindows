---
status: sop
desk_test: none
sources: [src/ipc-timing.ts, src/ipc-core.ts, demo/latency.ts, scripts/latency-profile.mjs, docs/guide/loading.json, scripts/perf-report.mjs, scripts/heaviness-sample.ps1, src/page-sample.ts, src/page-counts.ts, src/source-map-lite.ts, scripts/webview-eval.mjs, scripts/shots.mjs, scripts/boot-log.mjs, scripts/webview-profile.mjs, scripts/frame-why.mjs, src/player.ts, src/diag.ts, src/launch-perf.ts, src/boot-prefetch.ts, src/main.ts]
updated: 2026-12-19
---
# DeetsMusic — Debugging tools

> In-app diagnostics for the player and beyond. Lives in `src/diag.ts`; instrumented
> from `src/player.ts`. Designed so the same capture later becomes a user-facing
> **"Report a problem"** payload.

## The `__diag` console handle
A ring buffer of the last ~300 timestamped events (`{ t, tag, data }`) is **always
recording** (bounded, cheap). In devtools:

| Call | Does |
|---|---|
| `__diag.dump()` | `console.table` of the recent events |
| `__diag.report()` | returns a copy-pasteable text report (header + events) |
| `__diag.copy()` | writes that report to the clipboard |
| `__diag.echo(true)` | live-echo each event to the console as it happens |
| `__diag.clear()` | empty the buffer |
| `__diag.events()` | the raw event array (for poking in code) |

**Echo persists** via `localStorage["deets.debug"] = "1"` — set it once and reloads keep
echoing. Off by default (the buffer still records silently).

## Live introspection (set after first play)
- `__music` — the **live MusicKit instance**. Poke it to discover what this build
  actually populates (this is how we found `queue.position` was empty but
  `nowPlayingItemIndex` works): `__music.nowPlayingItemIndex`, `__music.queue`,
  `__music.isPlaying`, …
- `__player.snap()` — a snapshot of player + model state:
  `{ windowPos, curId, npIndex, qPos, playing, up }`.
- `__player.queue()` — the **model's upcoming vs MusicKit's live window, side by side**
  (titles resolved), with an `aligned` verdict + `firstMismatch`. The one-call answer to
  "did that enqueue / remove / move keep the two in sync?" — and a clean blob to paste back
  for diagnosis. The invariant it checks: MusicKit's upcoming ids are an order-preserving
  *subsequence* of the model's (the window dedups + is bounded, so the model can have more,
  never reordered, and MusicKit must hold nothing the model doesn't).

## What gets logged
Auto-captured (no flag needed):
- `window:error`, `window:unhandledrejection` — uncaught errors land in the buffer
  automatically (e.g. the *"play() without a previous stop()/pause()"* rejection). A
  rejection carries `at`: its top three stack frames, innermost first, joined by ` < `
  (2026-09-25; a rejection has no file or line of its own).

**Dev-only click-to-sound telemetry** (`src/perf.ts`, gated on Vite's `DEV` flag — the
installed build ships none of it; `npx vite build` + grep for `perf:` confirms). Every
song click (and every Next) stamps `perf:*` marks, each `{ ms }` since the click: `click`
(before the transient ingest) → `model` (playContext entered) → `context` (MusicKit
configured; differs from `model` only if the idle warm-up hadn't run) → `quiet` (the
pre-swap pause resolved) → `window` (`setQueue` resolved) → `sound` (MusicKit's
playbackState said `playing`) → **`audible`** (the media element's own `playing` event —
the honest end; MusicKit says `playing` 0.5–0.9 s before audio flows) → `resolve`.
`perf:span` lines time synchronous steps (`ingest`, `materialize`, `describe`,
`setContext`, `emit.loading`, and every track-store subscriber by label —
`library.reload`, `qcard`, `history`, `rewind`, `np.add`, `np.fav`, `np-bus.publish`).

Each play also writes **one line to the dev log** (`diag_flush` with a single line) so a
driver outside the webview — the CLI/MCP, a tail on `deetsmusic.log` — can read results:
`[perf] click→sound N ms (MusicKit said playing at S) · model+render · [init ·] pause ·
setQueue · stream {meta} | spans: … | net: @start+duration host/path …`. `meta` carries
the click (`where`, `n`, `ids`, `pos`, `fed` = descriptor or id form) plus session notes
(`eme` = the key system MusicKit asked for, `drm` = warm-up outcome, `itemsOff`,
`mkErrorEvent`). `net` is every request MusicKit made during the click, read from the
resource-timing buffer (account check, `webPlayback`, `widevineCert`,
`acquireWebPlaybackLicense`, the audio byte ranges). Out-of-click facts land as
`[perf] <event> {…}`: `grow` (the window top-up after a click), `deadNext`, `windowDry`,
`misalign`, `desync`, `itemsPlayFailed`, `playbackError`, `stateNoItem`, `abandon`
(`superseded` = a second click landed on top, `loadError`, `reclick`, `stale`).

**Driving it from outside — the recipes (2026-09-12).** `deetsmusic` MCP `play` returns
after the play resolves, so `grep "\[perf\]" %APPDATA%\com.deetsmusic.dev\deetsmusic.log
| tail -1` right after it is that play's line (the `audible` mark can land ~1 s later —
poll for the newest line). Only the dev app should be running, so the MCP finds its
bridge (the CLI probes the port list; the installed app would win).
- **Warm series:** `play` a few playlists in a row (`list playlists` for ids). The first
  play after a page reload is a *cool* one (fresh connections, the account check).
- **Song-to-song advance:** `play`, wait for the `grow` line, `control seek 97`, wait
  ~10 s, then `now_playing` + the log. A healthy advance logs nothing; `deadNext`,
  `windowDry`, `desync` or `misalign` are findings. A `deadNext` must be followed in the
  same second by `player:topUp`; a `player:topUpSkip {why:"noIndex"}` there is the
  double-play shape of 2026-09-27 (QUEUE.md § The healed song played twice).
- **Dead ids:** the "Sad Collection" playlist (`list playlists`) has one; expect
  `reconcile: N unresolvable id(s) dropped` from the grow, never a skip at play time.
- **Cold start:** stop the dev exe (`Get-Process deetsmusic | ? Path -like '*target\debug*'
  | Stop-Process`; the `dev:app` runner exits with it), relaunch `npm run dev:app` in the
  background, wait for the `start:` line in the log, give the idle warm-up ~5 s, then
  `play`. A click before the warm-up ends (`player:drmWarm`, ~2.1 s after navigation since
  2026-09-29, §Launch) pays the rest of the init cost by design.
- **Queue restore:** `play`, `control next`, wait >1 s for the debounce, stop + relaunch,
  `list queue` should show the same Now + Up Next; `control play` resumes it.
Limits: the MCP always plays a list from its first song (a 3,895-row library click stays
a hand test), and its round trip is ~1 s, so Previous within 3 s of a click (the
re-window path) can't be reached from here. Vite reloads the page on every `src/` save,
which resets MusicKit and reloads `deadIds` from the db — useful for a fresh state, fatal
for a test in progress. To forget the saved dead ids, delete the rows in `dead_ids`.

Player events (`src/player.ts`):
- `player:configured` — MusicKit configured (+ authorized?)
- `player:playContext` — `{ startIndex, len }` a context started
- `player:jump` — `{ index }` an Up Next row jumped to
- `player:reclick` — `{ id }` re-clicked the song already playing → restarted, no rebuild
- `player:enqueue` — `{ where, n, libOnly }` Play Next / Add to Queue (`libOnly` = how many
  had no catalog id; watch it if a queued library-only song doesn't play)
- `player:queueEdit` — `{ op, index, mk, id }` Up Next Remove / Move-to-Top / Move-to-Bottom
  (`mk` = the resolved MusicKit queue index; `-1` = not in the window, edit was model-only)
- `player:misalign` — **model's upcoming diverged from MusicKit's window** (`{ where, mkPos,
  mkId, … }`). The auto-canary fired after an edit or on track-change; `where` says which.
  Run `__player.queue()` to see the full side-by-side. Like `player:desync` but for the
  *upcoming list*, not just `current`.
- `player:reconcile` — `{ d, mk, expected }` a drag-reorder (or future re-window) rebuilt
  MusicKit's upcoming from the first divergence `d` to the window end. Gapless.
- `player:repair` — `{ where, ok }` the repair after a misalign; `ok: false` at every song
  change is a LOOP (2026-09-28: one song MusicKit would not hold, and the song changes broke).
- `player:repairLater` — `{ where, mkPos }` a misalign at a song change too far ahead to repair
  now (`repairAtSongChange`, queue-sync.ts); the next top-up repairs it.
- `player:insertDropped` — `{ where, n, ids }` MusicKit took an insert without an error but does
  not hold these ids. `player:healAsked` — `{ n, healed }` the library ids among them were sent
  to the catalog heal (QUEUE.md §A library song Apple sends with no play id).
- `player:retryCurrent` — `{ id, np, mkLen }` MusicKit announced a song and ended it with no
  sound; the song is loaded again once before the heal skips it.
- `player:keyRetry` — `{ via, id }` a `MEDIA_KEY` error right after a load; the song loads again
  once, quietly.
- `player:recoverSilent` / `player:recoverGaveUp` — `{ why, id, state }` a recovery load was
  silent 4 s later: loaded once more / silent again, the toast.
- `player:silentStart` — `{ why, id, state, s, output }` (a warn, 2026-10-01) a song change the
  model followed while music was meant to play (`why: songChange`), or a Play press
  (`why: play`), had no sound 4 s later (8 s when MusicKit still buffers). `state` is the
  MusicKit state it sat in. The recovery load follows (`silentStart:<why>`), so a second miss is
  `player:recoverSilent`, then the toast. The rule is `silentStartStep` (pause-rules.ts).
- `player:buffer` — `{ id, at, s, end, mode }` (2026-10-03) a buffer in the middle of a playing
  song (`waiting` / `stalled`), written when it ends: `played` (MusicKit got out by itself; only
  when it lasted 1 s or more), `reload`, `left` (a station or a room: logged only), `moved on`.
- `player:midStall` — `{ id, at, s, state, output }` (a warn) still buffering 8 s after the
  arm: the song reloads 2 s before `at`. `player:midStallGaveUp` — the same song stalled again
  within 30 s of that reload: the toast. QUEUE.md §Mid-song stall.
- `player:press` — `{ do, from, state, id, at, playing, mode, room }` every Play / Pause, Next
  and Previous press, written first, before a room, an idle skip or a sign-in can return
  (2026-10-01). `do` is `playPause` / `next` / `prev`; `from` is the place: `np-card` (the Now
  Playing buttons), `space`, `compass`, `tray` (or the tray panel's own `from`), `agent`, `rule`,
  `airplay:reconnected`; `state` is MusicKit's state at the press. Before it, a Play that did
  nothing left no line, and `player:next` / `player:prev` named neither the place nor the state.
- `player:shuffle` — `{ idle, n | up }` the one-shot shuffle button (`idle: true` = nothing
  was playing → whole library shuffled as a fresh context; `false` = upcoming reshuffled +
  reconciled)
- `player:deadIds` — `{ where, n, attempt, bad }` MusicKit rejected a feed with
  `NOT_FOUND` and the named ids were banked in the session denylist, then the op rebuilt +
  retried (`where` = which path: the window load, `enqueue:*`, `move-*`, `reconcile`). See
  [QUEUE.md §Dead ids](../features/QUEUE.md). Rare after the first contact (the denylist is saved); a
  *flood* of these means the sync is producing stale catalog ids.
- `player:deadLoaded` — `{ n }` the saved dead ids (last 7 days) loaded at launch
- `player:deadFresh` — `{ reason, fresh }` ids found dead for the first time on this install
  (the future toast's trigger)
- `player:loadWindow` — `{ ids, pos }` a window (re)fed to MusicKit
- `player:loadError` / `player:loadSkip` — a window load failed (error rethrown to the
  caller) / was superseded by a newer click before it ran (loads are serialized + coalesced)
- `player:np` — `snap()` on every `nowPlayingItemDidChange`
- `player:next` / `player:prev` — transport buttons (+ `snap()`)
- `player:desync` — **model's `current` ≠ MusicKit's now-playing item** (the bug class
  that froze Up Next). If you see these, model-follow is drifting.
- `player:roomSameSong` — `{ id, play, playing, at }` a room load found MusicKit already
  holding that song, so it seeked instead of rebuilding. The rebuild pauses before
  `setQueue`, and a paused descriptor feed leaves `nowPlayingItem` null (ROOMS.md §17.9).
- `room:resume` — `{ had, at, correcting, playing }` every `roomResumeAt`. **`had: false`
  is the one to watch**: MusicKit held nothing, so the room's song was re-fed and started.
  A `had: false` with no `sound:match` after it is a room stuck silent — the 2026-09-18
  bug, which returned here with no log line at all (ROOMS.md §17.9).

## Frame telemetry — `src/frames.ts` (dev only, 2026-09-13)

The smoothness counterpart of the click-to-sound telemetry, gated on the same `DEV`
flag (the release bundle carries none of it). It measures whether the main thread
produces a frame every display period during the gestures that have to feel buttery.

**Windows.** One per interaction, each closing with a single line in the console and
the dev log:
`[perf] frames <name> [<detail>] <elapsed> ms · N frames @<hz> Hz · dropped D (P%) ·
worst W ms [· first F ms] [· longtasks K (max M ms)]`. A dropped frame is a gap over 1.5× the display
period; `longtasks` are the browser's >50 ms main-thread tasks that overlapped the window
(the usual cause); `first` appears when the gap from the gesture's own start to its first
frame — the synchronous build (a pane render, a folder re-render) — is itself over budget. Names: `scroll <container>` (opens itself on any scroll event, closes
150 ms after the last one — `lib-view`, `panel__body`, `spane__scroll`…), `scrub
seek|volume` (a slider drag), `slide push|pop|search-push|search-pop` (a pane slide),
`fold open|close` (a Playlists folder), `drag queue|collection` (a reorder: an Up Next row, a
local playlist row), `drag cross` (a copy to another card, DRAG-DROP.md), `drag settings-section|home-section|collection-section` (a SECTION moved by a press-and-hold, MOVABLE-ROWS.md), `menu` (a context
menu opening), `appearance theme|skin` (the view transition), `sample` (manual),
`window a-b` (a windowed pane's edge patch that cost ≥ 4 ms — collection-window.ts; the
detail is the rendered item range after the pass).
`anim <target> <what> [×N]` (2026-10-19, the animation watch) is motion that no gesture
times: every finite animation that starts (a CSS animation, a transition of a box property
such as transform, opacity or clip-path, an `el.animate`) joins the group begun less than a
frame before it, and the group is one window that closes when its last member ends. `<what>`
is the keyframes name, the property, or `animate`; `×N` is the members. A group that overlaps
a named window's start (open, or begun up to two frames after) is not logged: that window has
it. Endless motion (a spinner, the Ocean sea, the record) and hover color fades are left out.

**The display.** At launch + 3 s the module samples 40 idle frames and logs
`[perf] display <hz> Hz (period <ms>)`; every window is judged against that period, so a
144 Hz panel is held to 6.9 ms, not 16.7.

**Inputs.** The Event Timing API reports any press / click / key / wheel (hover traffic is
skipped, and the press-up-click trio painted in one frame logs once) whose input→paint took
over two periods: `[perf] input <event> <element-class> <ms> ms (delay <ms>)` — `delay` is
the wait before the handler ran (a busy main thread), the rest is the handler + paint.

**Driving it from the session.** `__frames` on the console: `__frames.hz`,
`__frames.begin("x")` (returns the closer), and `__frames.sample(ms)` — a window of the
given length whose summary line resolves the promise, so
`node scripts/webview-eval.mjs "document.querySelector('.lib-view').scrollBy({top:3000,behavior:'smooth'}); __frames.sample(1500)"`
scrolls the Library and returns the frame line (the auto `scroll` window logs its own
line too). Gestures with a pointer (scrub, drag) are hand tests.

**What it cannot see.** A compositor-only stall (a heavy GPU backdrop blur under the
Glass skin) delays rAF only once the frame pipeline backs up; a mild one slips through.
Pair a suspicious skin with devtools → Rendering → *Frame Rendering Stats* and *Paint
flashing*.

## Record player telemetry — `src/vinyl.ts` (dev only, 2026-09-15)

The Press record ([VINYL.md](../features/VINYL.md)) logs, on the same `DEV` gate, to the console and the dev log:
- `[perf] vinyl show <old key> → <new key> · new song | cover swap · src <file>` — every change of
  what the cover box shows. Two lines for one Next = a double slide; `→ station:<id>|` with
  `src none` = a radio gap; `(start)` = a fresh card mount (reload, surface change), not a slide.
- `[perf] vinyl snap <seek|count|zero> · err <ms> · at <s>` — every visible jump.
- `[perf] vinyl song … · start <angle>° exact|count · snaps N · nudge worst <ms>, rate <min>–<max> ·
  held stale/seek/zero · scrubs · left at <angle>°` — one per song. A natural end leaves near 0°.
- `__vinyl.sample(ms)` — rows every 100 ms: `[position s, error ms, rate, play state]`; steady play
  reads ±2 ms.

**The angle trace** (what is on screen, not what the driver believes): sample
`new DOMMatrix(getComputedStyle(spin).transform)` → `atan2(b, a)` for the newest `.vinyl__spin`
every 50 ms, next to `#apple-music-player.currentTime` and the slot count, while clicking the card's
own Next / play buttons through `webview-eval.mjs`. Steady play moves ~10° per 50 ms; a flat angle
while the audio moves is a late start; slots 2 → 1 → 2 is a double slide. The full snippet and how
each desk-test fault showed up: VINYL.md §8–§9.

`grep "\[perf\] vinyl" "%APPDATA%\com.deetsmusic.dev\deetsmusic.log" | tail -20`

## Reviewing the telemetry — the recipe (2026-09-13)

Where each signal lives and what "bad" looks like. All paths are the DEV app unless said.

1. **Frames.** `grep "\[perf\] frames" %APPDATA%\com.deetsmusic.dev\deetsmusic.log`. Read
   `dropped N (P%)`, `worst`, `first`, `longtasks`. A `worst` of 2× the period with no
   `longtasks` is a paint-heavy frame (Glass blur, cover decode); `longtasks` of 100 ms+ is
   the main thread — style, layout, or our JS. A line with `first` names a synchronous build
   (pane render, folder re-render) that alone blew the budget.
2. **Inputs.** `grep "\[perf\] input"`: press→paint over two frames, with the input delay
   split out. `delay` > 0 means the main thread was busy when the press arrived.
3. **Heaviness.** `scripts/heaviness-samples.log`, one line per app per sample
   (`installed` = the live app, `dev`, `dev-page` = the dev page's JS heap / DOM / img
   count). Written by `scripts/heaviness-sample.ps1 -Loop 3600` (a detached terminal
   loop; run it again after a reboot). A leak = `renderer` / `heap` / `dom` that only ever
   climbs across hours of use; a step up that then holds is a cache filling.
4. **Profile a suspect.** `node scripts/webview-profile.mjs "<expr>"` samples the main
   thread's JS while `<expr>` runs (a promise is awaited); `--trace` swaps in Chromium's
   timeline events (Layout, Paint, FunctionCall…) summed by name — the view that says what
   the engine did. The cold-scroll expression used on 2026-09-13 (a scrollbar-thumb drag
   through the whole Library in 120 frames, with the frame line as the result):
   ```
   (async () => { const w = (ms) => new Promise(r => setTimeout(r, ms)); const lib = [...document.querySelectorAll('.panel')].find(p => p.querySelector('.panel__title')?.textContent?.trim() === 'Library'); const v = lib.querySelector('[data-view]'); v.scrollTo({ top: 0 }); await w(300); const max = v.scrollHeight - v.clientHeight; let y = 0; const step = max / 120; const p = __frames.sample(2200, 'drag'); const f = () => { y += step; v.scrollTop = Math.min(y, max); if (y < max) requestAnimationFrame(f); }; requestAnimationFrame(f); return (await p).replace('[perf] frames ', ''); })()
   ```
   **Cold vs warm:** once a cover is in the renderer's memory cache the same pass is
   perfectly smooth, so a scroll measurement is only meaningful cold. `location.reload()`
   usually drops the memory cache (the disk cache stays — no Apple traffic) but not always:
   count `img.complete && img.naturalWidth` before the pass and retry if it is high.
   **Target the right list:** `document.querySelector('.lib-view')` is whichever card comes
   first — an 8-row Playlists view once passed for the Library.

### What the 2026-09-13 pass found
- **Cold Library scroll dropped ~80% of frames, on every skin.** The trace: 16 forced
  layouts of 140–200 ms, one per frame. Each batch of lazy covers loading dirtied layout,
  and the list was a flex column, so one dirty row re-laid out all 3,895. Fixed in
  `styles.css`: the list is a block stack and every art row is a relayout boundary
  (`contain: size layout` + a pinned `--lib-row-h`). After: no long tasks, worst 34 ms,
  Press 5% dropped, Glass ~50% two-frame gaps (its blur) with thousands of covers streaming.
  Not fixed: `decoding="async"` (kept, harmless), `content-visibility: auto` alone,
  `overflow-anchor: none`, containment on the `<img>` only. Grid densities (tiles) still
  re-lay out on cover arrival — untested, the tile height is not fixed.
- **Ambient skin loops cost up to two cores at idle — fixed.** The installed app idled at
  0.6% on Press and 21–27% on Ocean, same uptime, only the skin changed. Dev A/B (total
  CPU, 100 = one core, gpu + renderer processes, 10 s each):

  | skin | old | compositor-only layers | + stepped at 30 fps |
  |---|---|---|---|
  | Press | 5 | 6 | 4 |
  | Ocean | 46 | 46 | 12 |
  | Glass | 205 | 95 | 20 |
  | Cyber | 200 | 46 | 17 |

  Causes: Ocean moved SVG `<rect>`/`<g>` children, Glass animated `background-position`,
  Cyber animated `stroke-dashoffset` under a `drop-shadow` — all main-thread
  repaints every frame. Now each layer is plain boxes animating transform/opacity only
  (Ocean = masked tile boxes, Glass = one box per blob, storm = a clip wipe), traced at
  ~0 main-thread paint. The rest was compositing at the display rate: Ocean's fill masks
  roughly double GPU work per frame, and any motion under translucent cards redraws the
  window. `--ambient-fps` (skin token, 30) steps every loop, which cut that by ~⅔.
  Probe that found it (injected `<style>`): masks off 36→21, motion stopped →0,
  `steps()` at 30 fps →15.
- **Skin switch and grid scroll were whole-Library costs — FIXED by the windowing (2026-09-13,
  the bullet "Library windowing" below: skin flip 16–40 ms, ~850 nodes).** The numbers in
  this bullet are the BEFORE state; do not quote them as today's cost. The View Transition
  they mention was removed on 2026-09-15 (UX-COVERUPS.md §6a). Dev app, Cyber, 3,897-row
  Library, styles injected at runtime (no file changes):
  - *Skin switch* (direct attribute flip, to the 2nd frame): 353–488 ms. Trace: one Layout
    172–192 ms + style 81–90 ms over ~23k nodes; the View Transition adds ~150–200 ms on top.
    `album-color.ts`'s rAF `getPropertyValue` (93 ms) only pulls that same style pass forward.
    `content-visibility: auto; contain-intrinsic-size: auto var(--lib-row-h)` on list rows →
    **112–145 ms**.
  - *Cold Small/Large grid scroll*: 83–91% dropped, 7–8 long tasks of ~345 ms. Trace: 8
    forced Layouts = 1,698 ms — the CSS Grid algorithm re-running over all 3,893 tiles.
    No tile-level fix helps: `contain: size` on the cover (344 ms), `content-visibility` on
    tiles (436 ms), a fixed-height `contain: size layout` tile (443 ms). Wrapping the tiles in
    blocks of 60 (each its own grid, the view a block stack): `contain: layout` blocks still
    281 ms; **`content-visibility: auto` blocks → 23% dropped, worst 54 ms, no long tasks.**
  - *Cold list scroll*: no long tasks, worst 42–54 ms, the same on Press and Cyber —
    paint/decode of ~2,000 covers in a 2 s scripted pass, not layout. Low priority.
- **WebView2 keeps drawing when the window is minimized or hidden to the tray.**
  `document.visibilityState` stays `visible` and rAF runs at 60/s. `src/ambient.ts` asks
  the window instead (resize / focus events + a `main-visibility` event from tray.rs's hide
  and show paths) and sets `data-ambient="paused"`, which pauses the loops in place.
  Not covered: a window left open behind a full-screen game (not minimized) — untested.
- **The appearance publish bug** (bridge `/health` reported the OLD skin after a switch):
  `publishAppearance()` ran outside the view transition, before the attribute flipped.
  Moved into the transition's `after` callback; verified by clicking through Press/Glass.
- **Library windowing (option A) built and measured the same evening — see
  [LIBRARY-VIRTUALIZATION.md](../architecture/LIBRARY-VIRTUALIZATION.md) §Results for the before/after table.**
  The skin-switch and grid-scroll costs above are fixed: skin flip 395–558 → 16–40 ms; cold
  grid drag 75–82% dropped with ~345 ms long tasks → 1–4% dropped, worst 8–21 ms, no long
  tasks; DOM 23,093 → ~850 nodes with the Library open. **A caveat for the drag recipe:** a
  windowing bug that collapses the scroll height makes the drag scroll nothing and report a
  perfect 0% — print `v.scrollHeight` with the result and distrust a 0% whose `worst` is
  under one frame.
- **Memory: where the installed app's ~386 MB goes, and the one build path left (2026-09-13
  late, process list after 3.7 h):** our Rust exe ~54 MB · WebView2 browser process ~100 MB
  (Chromium's in-memory HTTP cache, blobs, cache index) · renderer ~69 MB (the page; windowing
  keeps it there) · GPU process ~55 MB (compositor, ambient layers; *Animate backgrounds* Off
  trims it) · utilities ~105 MB (network, audio, storage services). The caches we own
  (`track-store`, the playlists' per-playlist track cache) are a few MB of JSON — clearing
  them saves nothing measurable and costs Apple calls. **Possible build path, not built:**
  WebView2's `MemoryUsageTargetLevel` (ICoreWebView2_19, webview2-com 0.38 has it) set to
  **Low** on the hide / minimize paths (tray.rs) and back to **Normal** on show — Chromium sheds
  its in-memory caches across the browser and renderer processes, expected ~50–100 MB while the
  app sits in the tray, refilled lazily on show; ~30 lines of Rust via `with_webview`, a
  runner restart, before/after from the sampler with the app in the tray. **Not** `TrySuspend`:
  it stops JS timers and MusicKit plays from inside the page — only safe when nothing plays,
  and the gain over Low is small. Caveat for a flat process listing: it lumps in other
  WebView2 hosts on the PC (four unrelated ~100 MB rows showed as "installed"); trust the
  sampler's per-tree sum.
- **On disk:** installer 6.2 MB, exe 19 MB, web bundle 1.3 MB (745 KB of it two Liberation
  Serif TTFs — WOFF2 would halve the bundle). WebView2 profile ~400 MB per identifier,
  almost all Chromium's HTTP cache, self-capped.

### What the 2026-09-16 appearance-switch pass found

A stress test of skin switching (the driver: `scripts/webview-eval.mjs` clicking
`[data-skin-choice]`, which is the REAL user path — the MCP `settings` route is tagged
`by=agent` and runs `--agent-motion` slower, which hides hitches).

**1. The rise length is deterministic, and Ocean is the outlier.** `appearance.ts` computes
`total = --boot-dur + --boot-stagger × (slots − 1)`. With the usual 6 bento slots:

| skin | `--boot-dur` | `--boot-stagger` | rise | measured |
|---|---|---|---|---|
| press | 0.50s | 40ms | 700 ms | 702 / 709 / 728 |
| cyber | 0.60s | 50ms | 850 ms | 853 / 856 / 882 |
| vanilla | 0.80s | 70ms | 1150 ms | — |
| glass | 0.90s | 60ms | 1200 ms | 1204 / 1206 / 1215 |
| **ocean** | **1.05s** | **95ms** | **1525 ms** | 1527 / 1529 / 1540 |

Ocean's rise is **2.2× Press's**, so it is exposed to any hitch for twice as long — that
alone is why slow switches were always Ocean. Shortening it would be a VISIBLE change to
Ocean's character, so it is the user's call, not a silent optimisation.

**2. `will-change: opacity, transform` on the rising panels is a trap.** Tried and reverted.
Chromium's main-thread trace improves a lot (style recalc over the Ocean rise 766 ms → 260 ms,
worst pass 11.5 ms → 3.2 ms) because each panel gets its own layer — but six full-size layers
carrying Ocean's gradients and Glass's frost must then be re-rastered, and the cost simply
moves to raster where the main-thread trace cannot see it. **Judge the rise by frames ÷ ms,
never by the trace alone.** There is a standing warning comment at the rule in `styles.css`.

**3. The refresh sample could poison a whole session (FIXED).** `sampleHz` took the MEDIAN of
40 gaps, once, 3 s after boot. A frame gap can only run LONGER than the true period — nothing
beats vsync — so busy work inflates gaps and nothing deflates them, and the median of a busy
sample is simply wrong. One reload with a profiler attached pinned a 244 Hz display at **34 Hz**,
after which every `dropped` verdict was judged against a 29 ms budget instead of 4.1 ms —
silently wrong, and in the forgiving direction. Now: the **20th percentile**, sampled at 3 s /
12 s / 40 s, and the period is only ever revised DOWN. `__frames.resample()` forces a reading.
**Check the `@N Hz` in any line before trusting its percentage.**

**4. An interrupted rise mislabelled the next one (FIXED).** A change landing during the lift
starts a fresh cover while the old whole-cover window is still open. `frameDetail` was only set
when that window opened, so the new rise wore the old skin's name — an interrupted Ocean rise
was followed by a 704 ms line (Press's length) still reading `skin=ocean`. The detail is now
rebuilt for every new cover. Note the two `appearance-lift` windows still overlap by design;
read them as "the rise that was abandoned" then "the rise that replaced it".

**5. Measurement caveat — this machine could not give a clean frame number.** With node, vite
and a CDP session competing for the same CPU/GPU, the same switch measured anywhere from
**36 to 236 fps** run to run. That variance dwarfs any optimisation, so no frame-based
optimisation was accepted from this pass. For a trustworthy number: a freshly started app, its
window in the foreground, no profiler attached, and check the `@N Hz` first.

### What the 2026-09-16 graphics-cost baseline found

`dev:built`, surface Max (1100×820), 244 Hz, no song, a clean GPU, 3 passes each, spread ≤ 8%
unless marked. The rows are in `scripts/perf-history.csv` with the notes `baseline` and
`baseline gpu=off (WARP)`. fps = frames ÷ ms. cpu = GPU process / page (100 = one core).

| scene | skin | RX 6700 XT | `--gpu=off` (WARP) |
|---|---|---|---|
| appearance | press | 239 fps · 10 / 18% | 227 fps · 19 / 13% |
| appearance | ocean | 236 · 20 / 37% | 165 · 56 / 24% |
| appearance | **glass** | 238 · 43 / 41% | **34 · 97 / 12%** |
| appearance | cyber | 236 · 22 / 32% | 209 · 33 / 25% |
| idle | press | 240 · 4 / 8% | 240 · 2 / 5% |
| idle | ocean | 240 · 6 / 16% | 204 · 31 / 10% |
| idle | **glass** | 240 · 12 / 15% | **31 · 98 / 4%** (spread 16%) |
| idle | cyber | 240 · 7 / 11% | 237 · 24 / 10% |
| scroll | press | 240 · 63 / 66% | 240 · 16 / 74% |
| scroll | **ocean** | **160 · 130 / 70%** (spread 19%) | **88 · 94 / 135%** |
| scroll | **glass** | 240 · 87 / 63% | **26 · 99 / 15%** |
| scroll | cyber | 240 · 87 / 79% | 217 · 89 / 96% |

**The feature list (the gap between the two columns):**

1. **Glass is the one skin that fails on software raster, in every scene.** Idle, switch and
   scroll all give 26–34 fps, with the GPU process near one full core. A/B at idle under
   `--gpu=off`: `.panel{backdrop-filter:none}` gives **178 fps, GPU 41%** (from 31 fps, 98%).
   Pausing only the aurora gives 71 fps, GPU 86% (spread 57%: trust only the direction).
   So the panel frost is the cost. The aurora drift is what makes the frost render again
   while nothing else moves.
2. **Ocean scroll is slow on the real card too** (160 fps, 49% dropped, GPU process 130%). A
   trace shows `CrGpuMain` 99.5% busy in raster (`DoEndRasterCHROMIUM`, ~7 ms a task). Hiding
   the sand layers (`.panel::before/::after`) under `--gpu=off` moved only 88 → 100 fps, so the
   sand is **not** the main cause. The cause is open. Next suspect: the swell
   (`.ocean__roll` / `.ocean__bob`) under a moving list.
3. Press and Cyber hold ≥ 209 fps under `--gpu=off` in every scene. They need nothing.
4. Not measured yet: the Press record player (needs a song; see the `playing` column),
   `--gpu=slow`, and the Mini / NP surfaces.

### Fancy Glass and the Ocean swell (2026-09-16, second pass)

Same setup as the baseline (`dev:built`, Max 1100×820, 244 Hz, 3 passes). Rows in
`scripts/perf-history.csv`, notes starting `glass painted`, `glass live`, `ocean …`,
`all skins scroll …`, and the same with a `gpu=off` prefix. `bench.mjs --attr glass-fancy=on`
flips the attribute for one run, so both forms use the same slider values (GLASS_LOCKED).

**Glass: painted frost (Fancy Glass off) against live frost (on).** Screenshots of the two
differ by 0.4 / 255 on average; 0.12% of pixels differ by more than 8 (the NP aurora turning).

| scene | RX 6700 XT painted | RX 6700 XT live | WARP painted | WARP live |
|---|---|---|---|---|
| idle | 240 fps · 10 / 17% | 240 · 14 / 9% | **240 · 11 / 8%** | 30 · 97 / 4% |
| scroll | 240 · 36 / 41% | 240 · 65 / 47% | **172–215 · 89 / 120%** (spread 25%) | 26 · 98 / 13% |
| appearance | — | — | **193 · 39 / 24%** | 34 · 95 / 12% |

So the live frost costs about **85% of frames without a graphics card** (the Fancy Glass hint).
On this PC it costs no frames, only GPU-process time (scroll 36% → 65% of a core).

**Ocean: what makes the scroll drop frames.** The baseline blamed "not the sand"; that was the
WARP reading. The two renderers disagree, so both are listed.

| Ocean scroll variant | RX 6700 XT | WARP |
|---|---|---|
| as shipped (Sand edges on the dev profile) | 157 fps · 126 / 63% | 63–82 · 95 / 117% |
| swell paused (still visible) | 162 · 129 / 64% | 210 · 50% GPU |
| swell hidden | 201 · 94 / 45% | 240 · 22% GPU |
| sand hidden (swell on) | 240 · 80 / 89% | 100 (baseline pass) |
| Soft edges | 239 · 92 / 96% | 67 · 95 / 54% |
| swell + sand hidden | 240 · 46 / 56% | — |
| **list scroller `will-change: scroll-position`** | **240 · 24 / 36%** | 110 (spread 51–70%: noise) · 91 / 25% |

Ocean idle under WARP: 176 fps · 42% GPU; swell paused or hidden → 240 · 2%. On the RX the idle
is already 240.

Reading it:
1. **On a real GPU the drop is the list repainting, not a layer.** The library scroller is not
   composited, so every scroll step repaints the card, and Ocean's sand mask (an SVG noise
   mask) is expensive to repaint. A composited scroller (`will-change: scroll-position`) fixes
   it with no visible change (0.03 / 255 inside the Library card), and it helps EVERY skin:
   GPU process in scroll 52→20% Press, 128→24% Ocean, 49→23% Glass, 85→19% Cyber; page
   CPU about halves. User's call 2026-09-16: apply to all card lists, with no visible change
   allowed. Status below (§The composited-scroller pass).
2. **Under WARP the swell is Ocean's cost**, in idle and in scroll. Pausing it is nearly as good
   as hiding it, so its motion (not its presence) is what software drawing pays for. The
   composited scroller does not help WARP frames reliably (spread too wide); it halves page CPU.

### The composited-scroller pass (2026-09-16, PAUSED part-way)

**Built, committed b59e575, shipped in 0.8.0:** styles.css `:is(.panel__body, .lib-view, .qcard__list, .spane__scroll,
.search__scroller) { will-change: var(--scroller-layer); }`. Skin token `--scroller-layer`: base
`auto`; Ocean, Glass and Cyber set `scroll-position`, and Press and Vanilla too since 2026-10-11 (his call,
after its Library list measured 24–56 % dropped on the main thread; WORKLOG 2026-10-11). Menus (`.set__menu`,
`.ctx-menu__fly`, `.slot-picker__menu`) and `.set__preview` are left out on purpose.

**Checked so far** (dev:built, RX 6700 XT, Max, Black & Red theme). The checks forced the rule
on or off with injected CSS; the token form is not re-measured yet:
1. **Blank rows on a fast wheel (the real risk).** Windowed Library (3,914 rows), CDP
   `mouseWheel` events recorded frame by frame with `Page.startScreencast`, then a scan for
   bands with no text:
   - hard spin (120 px every 25 ms): 0 blank frames, with the rule and without.
   - very fast (240 px / 16 ms): 199 frames with a blank band with the rule, 234 without.
     The worst band is 152 px both ways.
   - extreme (600 px / 8 ms): 48 blank frames with the rule, 94 without.
   So the rule adds no blank rows. The blanks at very high speed are **older than this change**:
   collection-window.ts renders only the visible rows plus a small margin during a scroll and
   fills its 1200 px buffer after the scroll pauses. That is a separate, open item.
2. **Offsets / look, each list scrolled to its middle** (Library windowed, Playlists, History):
   Glass, Cyber, Ocean Sand and Ocean Soft differ by ≤ 0.08 / 255 mean. No position shift.
   **Press differed (max 70 / 255):** Press cards are opaque, so the list text there uses colour
   (subpixel) smoothing. On its own layer the text falls back to grey smoothing, which is a visible
   softening (fringe chroma 102 → 36). **That is why the rule is a skin token**, and Press stayed
   `auto` then (scroll was already 240 fps). On 2026-10-11 his call turned it on for Press and
   Vanilla after the Library list measured 24–56 % dropped frames there; the softer text is the
   known trade.

**Left to do before handing it over:**
- Restart `dev:built` (the token form needs a new bundle) and repeat checks 1–2 with the token.
- Offsets on the lists not yet seen: **Home** (sideways `.search__scroller` shelves), **Settings**
  (`.panel__body`), **Queue** with a long Up Next, **Search results** and its sideways rows,
  an **artist view** (the sticky Songs bar, `.lib-view-bar`, over a composited list), a **grid**
  view (tiles), and the **Mini / midi** surfaces. Swap cards in with
  `document.querySelector('.panel[data-slot=c] .slot-picker__menu [data-card-id=home]').click()`.
- Drag checks: a queue row drag (row-drag.ts insertion line) and a cross-card drag over a
  composited list.
- Re-bench scroll on all skins with the token form (`bench scroll --passes 3`).
- **Swell, user's 2A:** measure Settings › Animate backgrounds › **Reduced** on Ocean under
  `--gpu=off` (idle + scroll). If it helps, add the cost to that row's hover hint (settings-card.ts,
  ONBOARDING ledger, SETTINGS.md), the way Fancy Glass states its cost. No new row (Off already
  holds the swell still).
- Throwaway scripts used for 1–2 (screencast flick, band scan, per-list screenshot diff) lived in
  the session scratchpad, not the repo. Rebuild from this description if needed.

## Measuring like the live app (2026-09-16)

The dev server is a poor stand-in for the installed app when the question is GRAPHICS. Three
differences, worst first:

1. **DevTools auto-opens in dev** and renders its own UI in the **same GPU process** as the
   app. Every graphics number taken with it open includes DevTools painting itself. This was
   the largest single distortion found.
2. **Vite serves unbundled modules and injects CSS as many separate `<style>` tags.** Release
   ships one minified bundle and one stylesheet, so style-recalc and script cost differ.
3. **`frames.ts` runs a rAF loop** whenever a window is open, which holds the page in
   continuous-render mode. Release has no such loop and can idle between frames.

So there are three run modes:

| command | bundle | DevTools | telemetry | use it for |
|---|---|---|---|---|
| `npm run dev:app` | vite dev | open | yes | normal work — logic, UI, HMR |
| `npm run dev:perf` | vite dev | **shut** | yes | quick graphics checks |
| `npm run dev:built` | **release-shaped** (`vite build`, minified, one stylesheet, served by `vite preview`) | **shut** | yes | **the honest graphics measurement** |

`--built` builds with `VITE_PERF=1`, which is the only thing that keeps `frames.ts` / `perf.ts`
/ `vinyl.ts` in a production bundle (`src/telemetry-on.ts`). A real release never sets it, and
**`release:check` fails the release if `[perf] frames` appears in the shipped JS** — so the
ruler can never ship by accident.

## Pretending to be a weaker machine — `--gpu=off | slow` (2026-09-16)

This PC has an RX 6700 XT driving a 244 Hz panel, which is not who the app is for. An Ocean
skin switch puts `CrGpuMain` at **86.9%** here, so the skins that lean on the GPU — Glass's
`backdrop-filter`, Ocean's gradients/grain/specks, the aurora layer, the vinyl spin — need
checking against hardware most people actually have.

```
npm run dev:app -- --perf --gpu=off      # the hard floor
npm run dev:built -- --gpu=slow          # release-shaped AND weak
```

| mode | what it does | stands in for |
|---|---|---|
| `--gpu=off` | `--disable-gpu --disable-gpu-compositing`. Chromium falls back to software (SwiftShader). | **Worse than any real integrated chip.** Survive this and you survive anything. |
| `--gpu=slow` | `--disable-gpu-rasterization --disable-accelerated-2d-canvas --force-gpu-mem-available-mb=64`. The GPU stays, raster moves to the CPU, its memory is squeezed. | An integrated part sharing system RAM. |

**Always confirm the flag took.** A silently-ignored flag makes every later number a lie, so
`frames.ts` logs the real renderer once per launch:

```
[perf] gpu SOFTWARE · Microsoft Basic Render Driver   ← --gpu=off really took (WARP, not SwiftShader)
[perf] gpu accelerated · ANGLE (AMD, AMD Radeon RX 6700 XT …)   ← normal
```

Two things to hold in mind when reading the result:

- **The refresh rate cuts the other way.** At 244 Hz the GPU has 4.1 ms a frame; on the 60 Hz
  laptop these modes stand in for it has **16.7 ms**, four times as forgiving. Work that
  nearly saturates here can sit comfortably inside a 60 Hz frame. Judge against the budget
  the target machine actually has, not this one's.
- **Measure on the physical display.** A remote-desktop or capture layer puts encode on the
  same GPU and inflates every reading.

## Benchmarking a scene — `scripts/bench.mjs`

```
npm run bench appearance -- --passes 3
npm run bench appearance -- --passes 3 --skins ocean,press
npm run bench idle   -- --passes 3 --note "baseline"          # settle on each skin, touch nothing
npm run bench scroll -- --passes 3 --note "baseline"          # bounce the library list, 0–1500 px
npm run bench scroll -- --skins ocean --css ".panel::before,.panel::after{display:none!important}"
```

**Four scenes.** `appearance` is a transition cost (the rise). `idle` is a steady cost (the
aurora, the sea, the album aurora, the record player if a song plays). `scroll` bounces the
library list inside its first 1500 px, after a warm-up bounce: a run down all 3,895 rows
measured artwork arriving from the network (250 ms frames), not the skin. `airplay`
(2026-09-17, review item 3) is one window over a song already playing on a speaker.

**Four CPU columns.** Frames ÷ ms stops at the display rate for any cheap scene, so each window
also records the CPU time of the GPU process and the page renderer (CDP `SystemInfo`, 100 = one
core). Under `--gpu=off` the GPU process is the rasteriser, so `gpu-cpu` is the whole draw cost.
Since 2026-09-17 each row also carries `host-cpu` and `host-MB`: CDP sees the WebView2
processes only, so the Rust exe — the AirPlay session, the tap ring, the SQLite work — was
invisible. PowerShell reads it, OUTSIDE the CDP pair, so the older `gpu_cpu_pct` and
`page_cpu_pct` rows stay comparable. Both are columns in `perf-history.csv`.

**Five gesture scenes** (2026-09-17, review item 4) cover what shipped after the first three
were written: `grow` (a real edge strip grows a card, then collapses it), `compass` (Ctrl+Space,
four keystrokes, Escape), `sound` (the title-bar panel opens and closes), `swap` (a card swap
through the slot picker, and back), `libsort` (the library's Sort pop: pick another key, then
the old one back). Each one drives the app's OWN control and puts the state back, so a pass
leaves the app as it found it; each returns a sentence instead of a number when its control is
not on screen, and the run fails with that sentence rather than reporting a gesture that did
not happen. `grow` is the same path as `deetsmusic grow <card> <dir>` — both end in
`growCard()` — so the CLI and the bench measure the same motion.

**The `airplay` scene** (`npm run bench airplay -- --ms 60000`) measures what the others
cannot: the host exe's CPU and working set, the in-page tap's chunk rate and worst gap
between chunks, and any `tap starved` line the session wrote in the window. It does **not**
connect a speaker — a script must not take a speaker a room is listening to — so connect one
in the app first, with Capture set to "This app", and start a song. It refuses with an
explanation otherwise, and it cannot measure All PC sound (loopback), which has no tap. The
500 ms prefill (AIRPLAY.md §12) was sized from one run; this is how it gets re-measured.

**`--css "<rules>"`** injects a stylesheet for the run and removes it after. That is the A/B:
hide or cheapen one feature under the same gate. The rules go in the row's note.

**The gate also reads the Windows GPU counters** (2026-09-16). A game held 97% of the 3D engine
through a whole baseline, and the idle check let it by: a steady load makes both idle samples
equally slow. The bench now refuses when another process uses over 10% of the GPU 3D engine,
and names it. `--contended` runs anyway, on purpose, and writes what shared the GPU into the
note. The `gpu` column is `on` / `off` / `slow` from the flags the runner passed, not from the
renderer string.

A single frame reading from this machine means nothing: on 2026-09-16 the same skin switch
measured **36 to 236 fps** run to run, with node, vite, a CDP session and an open DevTools all
competing. So the runner **refuses to report** unless the machine is fit to measure on:

- it re-samples the display refresh first (`__frames.resample()`), because a `dropped` figure
  judged against a stale rate is silently wrong;
- it **bails if DevTools is open**;
- it samples idle throughput twice and **bails if they disagree by more than `--tolerance`**
  (default 8%);
- it runs every switch `--passes` times and reports the **median and the spread**, never one run.

**Read `spread` before the median.** Over ~25% and the run is noise whatever the median says.
It restores the skin you were on when it finishes.

Every run that gets **past the gate** appends to **`scripts/perf-history.csv`**:

```
when,commit,tree,scene,skin,gpu,renderer,hz,passes,rise_ms,fps_med,spread_pct,worst_med_ms,drop_pct_med,note
```

It is written automatically and never by hand — a perf number typed into a doc is stale the
next day. Only gated runs are recorded, because a row from a noisy machine is worse than no
row: it looks like evidence. `--note "after the frost change"` labels a run, and a run on a
dirty tree is marked `dirty` and says so, since it cannot be reproduced from the commit alone.

`renderer` and `hz` are in every row on purpose: **rows are only comparable within the same
renderer and refresh rate.** Comparing an `accelerated` row at 244 Hz with a `software` row at
60 Hz says nothing. The file is committed, so a regression can be found by diffing it against
last week rather than by remembering.

## Reading CPU and GPU load — `scripts/webview-profile.mjs --trace`

`--trace` now prints **busy time per thread** before anything else, as MERGED INTERVALS, then
one thread broken down by event name (`--thread=gpu | compositor | viz | renderer`).

Two things it is built to stop you doing:

- **Do not sum inclusive durations.** Trace events nest, so a parent contains its children and
  summing counts the same microsecond repeatedly — that is how "UpdateLayoutTree 765 ms"
  appeared inside a 2.4 s window whose thread was 88% idle. The per-thread table merges
  intervals, so its percentages are real occupancy.
- **Do not read the renderer alone.** The trace used to show only `CrRendererMain`. On an Ocean
  skin switch the real picture is:

  ```
  CrGpuMain          1918 ms   86.9%     ← the GPU process, invisible before
  CrRendererMain      652 ms   29.5%     ← the only thing --trace used to show
  Compositor          153 ms    6.9%
  VizCompositorThread  94 ms    4.2%
  ```

  At idle `CrGpuMain` barely registers, so that 86.9% is the switch's own cost. A change can
  cut the page's work and still cost the user frames by pushing it onto raster — which only
  the per-thread table shows. `GpuVSyncThread` blocks on vsync, so its % is waiting, not load.

## Why a frame is late — `scripts/frame-why.mjs` (dev only, 2026-10-18)

His ask: hunt the frame drops before fixing them. `--trace` says how busy each thread was;
this says WHY the page's main thread worked on each frame, and what wrote the change.

```
node scripts/frame-why.mjs "window.__full.open('why').then(()=>new Promise(r=>setTimeout(r,600)))"
node scripts/frame-why.mjs "<expression>" --frames=20    # the 20 costliest frames (default 12)
node scripts/frame-why.mjs "<expression>" --all          # every frame
node scripts/frame-why.mjs "<expression>" --causes=40    # 40 invalidations per frame (default 6), subtree ones first
```

It traces with Chromium's invalidation tracking on. For each main-thread frame
(`BeginMainFrame`) it prints the time from the first frame, its cost split (style, with the
number of elements restyled; layout; paint; script), the scripts that ran for it (`▸`: a timer, a
frame callback or an event, with its file and line) and the INVALIDATIONS that dirtied it (the
element, the reason, the script line). Then the causes ranked over the run, and the forced style
and layout passes outside any frame (a script read a box after a write) with their line.

**How to read it.**
- A composited animation (transform, opacity, and clip-path in WebView2 Edge 155: measured, a
  1 s clip on a 1000 × 1100 box drew 5 main-thread frames) needs no main-thread frame. A frame
  in the middle of a motion is the thing to explain.
- `style N ms (E el)` with E in the thousands: an inherited property or an attribute on a high
  element changed (`visibility`, `inert`, a `data-*` on `<html>`): every element under it restyles.
  Look for `Invalidation set invalidates subtree` (`--causes=40` lists those first). Two quiet
  sources of it (2026-10-19): a selector whose last part has no class (`.x > *`,
  `> :not(.y)`) under the changed attribute, and a custom property written on a high element
  (custom properties are inherited; `@property … { inherits: false }` stops it).
- `StyleRecalc: Animation` on an element every frame: a running animation that the main thread
  ticks (Cyber's storm, a CSS transition). Small each time.
- Line numbers point into the file as Vite serves it (TypeScript stripped), so they sit near the
  source line, not on it.
- Measure after a page reload, and not right after a shots run: a page the shots runner had
  attached to ran its motions at half rate until a reload (2026-10-18).

**What it found on the full player (2026-10-18, fixed the same day, fullscreen-player.md §14.9):**
`cover()` at the landing restyled ~1,100 elements (12 ms); the check two frames after the landing
measured the layout again for nothing (~20 ms); the size watch's first report did the same in the
motion's first frame; `pin` forced a layout per card. On 2026-10-19 the player's state moved
from `<html>` to the bento, and the two causes above with it: the close's last frame restyles
256–536 elements, not 1,500–1,868, and the open's click passes fell to about a third (§14.9).
Left in that frame: a layout-tree rebuild and forced passes in frame callbacks.

## What the 2026-09-17 health check found

The first run of the new tools, on branch `optimus-deets`, against the installed 0.9.5 and a
dev build. Two of the three open leads now have a named cause.

**1. The `tao` panic is the Windows shutdown, not the update.** The review read
`panic: cannot move state from Destroyed` (tao `event_loop/runner.rs:371`) as a fault in the
update's exit-and-install. It is not. The Windows System log (`Get-WinEvent -FilterHashtable
@{LogName='System'; Id=1074}`) has an Event 1074 "has initiated the power off of computer" at
**01:57:07 on 2026-09-17** and at **02:15:25 on 2026-09-16** — one second before, and at the
same second as, the two panics. The 09-17 update had finished 60 s earlier and the new app had
started, synced the library and reconciled favorites before the panic. So the panic is on the
Windows session-end path (`WM_QUERYENDSESSION` / `WM_ENDSESSION`): the loop is destroyed under
us and something still drives it.

A plain quit does **not** reproduce it: the dev app was quit through `app_quit` on 2026-09-17
16:09 and exited clean, no panic line. The next test is a real Windows restart with the app up,
and the paths to suspect are the ones that touch a window after the loop is gone — the
`WindowEvent::Focused(false)` → `hide_main` rule in `tray.rs`, and any bridge request still
being served while the process winds down.

**2. The AirPlay session never recovers from PC sleep, and never gives up.** In
`%APPDATA%\com.deetsmusic.app\airplay.log` the first `[session] keep-alive failed` is at
12:37:43 on 2026-09-17; the System log has "The system is entering sleep" at 12:37:44. The PC
woke at 15:49:52 and the very next line is another failure — then **~500 consecutive failures**,
one every 2 s, still going twenty minutes later, with the speaker still claimed.

What recovers and what does not is the useful part. The capture did: its first line after the
wake reads `capture heard sound: 313110 frames … in the last 12747 s` (it was starved for the
3.5 h of sleep), and from 15:59 it is back to a full `441882 frames` every 10 s. The RTSP
control channel did not, and never will: the keep-alive thread (DeetsAirplay `session.rs:501`)
logs the failure and loops for ever. Nothing counts the failures, tears the session down, or
tells the user — so the app holds a speaker it can no longer command. This is a design gap,
not a leak: the loop allocates nothing.

**3. The night-of-09-16 climb is still unnamed, but is now nameable.** The rows are
unambiguous: flat until `airplay: connect port 7000` at 23:54, then +70 MB per 10 min for two
hours (687 → 1374 MB) with `renderer` and `gpu` flat, and CPU 2.5% → 288%. No PC sleep in that
window. The app was measured again on 2026-09-17 16:06-16:08 in the state it is in now (session
up, keep-alive failing, nothing playing) and it is **flat** — 875 / 876 / 876 MB — so the idle
failing session is not the climb. The split now on every heaviness row will name the process
group the next time it happens; until then nothing here is worth guessing at.

## The 2026-09-17 frame pass — the gestures built since the last one

Measured on `npm run dev:built` (release-shaped bundle, DevTools shut), display 244 Hz, 3
passes per skin. `worst` is the median across passes of the worst frame gap in the window.
The rows are in `perf-history.csv` under the note "0.9.5 baseline, new gesture scenes".

Every scene ran on every skin, with the scene assertions in (a scene that cannot prove its
gesture happened returns a sentence and fails the run). `worst` is press / ocean / glass / cyber.

| scene | fps (med) | worst gap | dropped | gpu-cpu |
| --- | --- | --- | --- | --- |
| `grow` | 225–235 | 29 / 33 / 29 / 25 ms | 0.7 / **4.3** / 1.1 / 0.9% | 16 / **43** / 39 / 20% |
| `compass` | 235–236 | 29 / 29 / 38 / 33 ms | 0.6–0.7% | 9 / 11 / 24 / 11% |
| `sound` | 240 | 5 / 4 / 4 / 4 ms | 0.0% | 8 / 10 / 23 / 11% |
| `swap` | 234–238 | 21 / 21 / 17 / 17 ms | 1.0 / 1.6 / 0.7 / 0.7% | 10 / 27 / 30 / 19% |
| `libsort` (long list) | 239–240 | 8 / 12 / 8 / 8 ms | 0.1% | 5 / 7 / 14 / 9% |

`libsort` before the fix, on cyber: 232 fps, **112 ms**, page CPU 17%. After: 240 fps, 8 ms,
page CPU 13%. Ocean is the one skin that stands out, and only in `grow` (4.3% dropped and
43% GPU CPU against Press's 0.7% and 16%) — the known appearance cost, not a gesture cost.

**Read the incidental numbers with care.** The same gestures in the rolling log look far
worse — `grow left down` 175 ms, `menu compass` 175 ms, `pointerup lib-pop__opt` 280 ms —
because those were recorded in `dev:app`: unbundled modules, dozens of style tags and
DevTools rendering in the same GPU process. Where the two disagree, the bench is the honest
number and the log says which gesture to point it at. That is the division of labour between
them.

**The one real fault it found: the library sort built a collator per comparison.**
`collection-card.ts` compared strings with `a.localeCompare(b, undefined, { sensitivity: "base" })`.
Passing an options object builds a fresh collator on **every call**, and one sort of the
3,895-row library makes about 100,000 of them. Measured in isolation: **204 ms per sort
against 3.5 ms** for a single cached `Intl.Collator`. In the app, picking a sort key went
from a **112 ms** worst frame gap to **4 ms**, page CPU 17% → 8%, and the incidental
`pointerup lib-pop__opt` press→paint of 280 ms has nothing left to explain it.

The fix is one object moved out of the comparator, so the ordering is unchanged by
construction — ECMA-402 defines `localeCompare` with options as `Intl.Collator` with those
options. Checked anyway inside WebView2 over 225 pairs of accented, cased, CJK and
numeric-prefixed titles: **zero orderings differ**. The same pattern was fixed in
`artist-view.ts` and `playlists-card.ts`. A bare `a.localeCompare(b)` with no options is
**not** affected — V8 caches that path (1.2 ms per sort), so those call sites were left alone.

**Two faults in the bench's own PowerShell reads, found by using it.** Both matter because a
tool that lies is worse than no tool.

- **The host columns read the wrong process.** `hostNow()` picked the dev exe with
  `-match '\target\'`. PowerShell reads that regex as TAB + "arget", so it never matched
  and the code fell back to the FIRST `deetsmusic.exe` — the installed app, whenever it was
  running. It is now `-like '*\target\*'`, a literal wildcard with nothing to escape. Rows
  written before 2026-09-17 evening have an untrustworthy `host_cpu_pct` / `host_ws_mb`;
  `fps_med`, `worst_med_ms` and `drop_pct_med` are unaffected.
- **A spawn could hang the run.** Three runs in a row stopped inside the noise check
with a PowerShell still alive minutes later: `Get-Counter '\GPU Engine(*engtype_3D)\…'`
expands to every engine of every process and on a busy machine may never return, and
`execFileSync`'s own `timeout` did not end it. The same happened to the host read, which a
scene spawns about 24 times. Both now spawn async and are killed by hand — the GPU read at
12 s (the run carries on without the names, and says so), the host read at 5 s (that window's
host columns read 0). A run that never ends is worse than a column that is missing.

**A correction, because the first reading of this pass was wrong.** The Sound panel looked
like it held one ~82 ms frame on open, and that was written here. It does not: on
`dev:built` it opens in **4–5 ms on every skin**. The 82 ms came from `menu sound` lines in
the rolling log, which were written while the app ran under `dev:app`. It is the same trap
as the 280 ms sort click and the 175 ms grow — a third instance of the same mistake in one
day. **Do not quote a frame number that came from a `dev:app` log.** Use the log to choose
what to point the bench at, and the bench for the number.

## The 2026-09-27 load pass — music-driven motion, and no case for load balancing

He asked whether CPU thread balancing or GPU load balancing would help. The answer came from
the rows already logged plus one new measurement (`dev:built`, 244 Hz, rows "LB…" contended
by Edge and "LC…" clean in `perf-history.csv`).

**Balancing: no, at this size.** Each option was tested against a number, not a guess:

| Option | Why not |
| --- | --- |
| More Web Workers, `scheduler.postTask` / `yield()` | The main thread has room: gestures hold 226+ fps on `dev:built`, library sort 4 ms, our part of click→sound ~10 ms. The heavy painters (Ocean swell, mosaic, wallpaper) are already in workers. |
| A pool of SQLite read connections | `db_health` counters at 0; one 3,895-row library. No reader has been seen waiting on `Db::lock`. |
| EcoQoS (efficiency cores) for background jobs | The jobs are small and rare (Apple calls are rationed). |
| MMCSS for the AirPlay thread | No dropout under load has been reported. |
| Pick the integrated or the discrete GPU | One GPU on the owner's PC; no laptop numbers. The Graphics quality row (FUTURE-SETTINGS §25) is the lever for weak machines. |

Only one GPU process draws for the whole WebView2, so GPU work cannot be spread; it can only be
reduced or moved in time. Look for what draws when nothing needs to, first.

**What was found instead: music-driven motion ran at the display rate.** Ocean idle, clean GPU:

| Run | GPU process | Page |
| --- | --- | --- |
| No music | 8 % | 18 % |
| Music (Equalizer on) | 31 % | 34 % |
| Music, heave frozen | 23 % | 30 % |
| Music, NP album spin stopped | 30 % | 34 % |
| Music, heave + NP spin + progress bar all stopped | 10 % | 37 % |

- **One part alone saves little; all of them together remove the cost.** While any one part
  moves, Chromium composites the whole window each frame. So A/B each suspect, and then stop
  them together; a single A/B that saves 1 % does not clear a suspect.
- **The ambient loops were stepped at `--ambient-fps` (2026-09-13); the music-driven parts were
  not.** The Ocean heave is re-aimed every 300 ms, so its 1.1 s transition never ends and ran at
  244 Hz. Capped the same day: OCEAN.md §6 (the stepped `linear()` ease, `src/stepped-ease.ts`).
  **The heave alone moved nothing (31 → 29 %).** `document.getAnimations()` then showed the
  real holdout: the Fancy scrubber's float animates on every progress bar while music plays,
  on Ocean, Glass and Cyber (Cyber's is a `filter`, a repaint per frame). Stepped too
  (`ambient.ts`, `SCRUB_EASES`). Smooth → stepped, GPU process with music: Ocean 24–31 → 13 %,
  Glass 46 → 12 %, Cyber 28 → 11 %.
- **The page cost had its own cause: redundant DOM writes.** The trace showed layout ~15 times
  a second during playback. A `MutationObserver` over the whole document for 4 s named the
  writers: the title-bar Sound button was rebuilt (`innerHTML` + `title`) on every Equalizer
  bus status, ~4 a second, with nothing changed (`renderIcon`, sound-panel.ts); the NP time
  labels rewrote the same text on every MusicKit time report. Both now write only on a change.
  Trace during playback on Ocean, before → after both fixes: GPU process 30.4 → 5.9 %, page
  main thread 15.3 → 3.0 %, compositor 15.2 → 7.1 %, layouts 61 → 4 in 4 s.

**Finding what moves or writes, in the running page** (`scripts/webview-eval.mjs`):
- `document.getAnimations()` lists every running CSS animation and transition with its name and
  target. Anything in that list with a smooth timing function runs at the display rate.
- A `MutationObserver` on `document` (`subtree`, `attributes`, `characterData`, `childList`)
  for a few seconds, counted by type and element, names who writes to the DOM and how often.
  A write that sets the same value still counts, and it can still cost a layout.

**`dev:built` does not hot-reload.** It serves a fixed bundle: after an edit, stop it (the dev exe
and the owner of port 1420) and start it again before the next bench.

**Two A/B techniques this pass added:**
- **Freeze a value that JS writes inline:** `--css ".ocean{--ocean-breath:0!important}"`. An
  `!important` rule in a sheet beats a plain inline `style.setProperty`, so the heave holds
  still while the code keeps writing.
- **Play music through the MCP, not the UI:** `control play` / `pause` before each bench. The
  `playing` column of each row confirms it (`idle` reads the play button's label).

**Two sessions, one dev app.** Only one dev app can hold the bridge (47825), vite (1420) and
CDP (9222). Before a `dev:app` / `dev:built` or a bench, ask any other session working in this
repo (SendMessage) and wait for "go". Say which source files you edit: its dev app hot-reloads
them. When you finish, stop only the dev exe under `src-tauri\target` and the owner of port
1420, never the installed app (bridge 47826), and tell the other session.

**Which app answers on 47825 (2026-09-28).** The bridge port goes to whichever app starts FIRST.
When the installed app was already running, the dev app got 47826, and the `deetsmusic` MCP
tools (47825) drove the INSTALLED app: a volume call changed his live volume. Read
`bridge: listening on …` in the dev log first. Then drive the dev app with
`deetsmusic --port <its port> …` and `scripts/webview-eval.mjs`, never the MCP.

## The 2026-09-29 idle pass — seven suspects from a read-only review, measured

A morning read of the code named seven costs at launch or at idle. Each was measured before
anything was built (`dev:built --hidden`, 0.25.2, the installed app running beside it on
47825, so the dev app took 47826 and was driven with `deetsmusic --port 47826` and
`webview-eval`). Three were built, four were left as measured.

| # | Suspect | Measured | Verdict |
| --- | --- | --- | --- |
| 1 | `play_events` indexed on `started_ts` only; `pin_play_counts` and the playlists list scan it per key. | The log is **1,876 rows** (`query`: `SELECT COUNT(*) FROM plays`). On a synthetic copy of the schema (`idx_bench.py`, Python's sqlite3): 100 queries **2k rows 34 → 24 ms · 20k rows 100 → 23 ms**; plans go `SCAN` → `SEARCH … COVERING INDEX`. | **Built**, schema v18 (`library::migrate_v18`). No gain today that a stopwatch sees; it is what keeps the pins and the playlists list flat as the log grows. |
| 2 | `np-bus.ts` polled the volume every 500 ms for the whole session. | Two timer wake-ups a second, each a `getVolume()` + `isMuted()`; nothing to time, it is pure waste. | **Built**: `onVolumeChange` subscription, compare kept ([TRAY.md §3](../features/TRAY.md)). |
| 3 | `sound.ts` `seen` / `routed` grow per `<audio>` element and are never pruned. | After five songs: **1 audio element, `routed` 1**; the logs' highest `routed` ever is 2. MusicKit's pool caps the set at 100 anyway. | Not a leak. `__sound.status().seen` added so it can be read ([SOUND.md §0](../features/SOUND.md)). |
| 4 | DOM writes go on while the window is hidden and a song plays. | Hidden + paused: page **0.2 %**, GPU process **1.8 %**, Viz 2.4 %. Hidden + playing: page **1.8 %**, GPU **8.3 %**, Viz 8.1 %, compositor 5.4 %, **27 main frames in 5 s**. The `MutationObserver` recipe named the writers: `np__scrub` style ×4, `#np-elapsed` ×4, `#np-remaining` ×4 per 4 s, nothing else; `getAnimations()` showed the Glass `scrub-sheen` still **running** under `data-ambient="paused"`. | **Built**: the NP progress subscriber holds its report while `data-ambient="paused"` and paints it once when the attribute clears (`now-playing-card.ts`); the fancy-scrub floats join the ambient pause rule (styles.css). **After**, same run shape: hidden + playing page **0.6 %**, GPU **1.8 %**, Viz 2.3 %, **0 DOM writes in 4 s**; hidden + paused page 0.2 %, GPU 1.7 %. Clearing `data-ambient` by hand repainted the held label (0:00 → 0:27, the song's real position) within 50 ms. |
| 5 | One 918 KB main chunk; no card is lazy. | Navigation timing on `dev:built`: `main-*.js` fetched by **160 ms**, module evaluation done by **200 ms** (DCL start), the app's own boot handler **200 → 554 ms**, and a `[perf] frames boot` window of **1,255 ms** (corrected 2026-09-29: that is the length of the cover's lift animation, not a first paint; the page's first paint is at ~140 ms, the window shows at `main_ready`, §Launch). Source-map read: the rarely-open cards (Rulez, Diary, Rewind, History) are 235 KB of 2,427 KB source ≈ 10 %, so lazy-loading them saves ≈ 4–10 ms of the ~40 ms parse. Settings card (201 KB) is imported by compass.ts and quick-panel.ts; compass.ts by agent-writes.ts. | **Not built.** Under 1 % of the boot, against cross-imports in card memory, Compass and `NEW_MARKS`. The boot handler's 354 ms is where a launch pass would look next. |
| 6 | The tray panel is a second WebView2 window at launch, "30–60 MB". | It shares the browser and renderer processes (same origin): the installed app runs **one** renderer (83 MB private) and the panel page holds **2 MB heap, 55 nodes** on the dev app. | **Not built** ([TRAY.md §3](../features/TRAY.md)). |
| 7 | `track-store.ts` `transient` Map unbounded. | Grows one `Track` (~1 KB) per distinct catalog song played or queued from Search in a session. A cap would have to keep every song the queue still points at, or a Queue row loses its title. | **Not built**: not measurable, and a correct cap is a fork for the owner (eviction rule). |

**How to re-measure #4** (the two numbers to compare, both with the window hidden):
```
npm run dev:built -- --hidden                      # in the background; wait for "bridge: listening"
deetsmusic --port <port> vol 0 && deetsmusic --port <port> play song:<id>
node scripts/webview-profile.mjs --trace "new Promise(r=>setTimeout(r,5000))"   # playing
deetsmusic --port <port> pause
node scripts/webview-profile.mjs --trace "new Promise(r=>setTimeout(r,5000))"   # paused
```
Read `CrGpuMain` and `CrRendererMain`. The `MutationObserver` recipe (§The 2026-09-27 load
pass) over 4 s should count 0 writes while playing hidden, and the first report after the
window shows must paint the scrubber and both time labels at once (the desk test: hide to the
tray mid-song for 30 s, open it, the elapsed time reads right on the first frame).

**Launch, for the record (dev:built, 0.25.2):** `[perf] frames boot` 1,255 ms (the lift's own
length: `--boot-dur` plus the staggers, §Launch), first frame of the lift at 65 ms, 2.5 % dropped; `boot-history.csv` medians per version are in §Trending start-up. The
installed app's private working set at 9 h: renderer 83, GPU 91, CDM 58, WebView2 browser 30,
host 11 MB (read with the §Which memory number to quote snippet).

## Launch — the 2026-09-29 launch pass

> **Part:** built · 2026-09-29 · desk test passed 2026-10-13 (his eye, steps 1–6; DESK-TESTS.md §5)

**Terms.** *nav* = the main page's navigation start (`performance.timeOrigin`). *Shown* = the
return of `main_ready`: Rust shows the window inside that command. *The lift* = the cover's fade
and the cards' rise after the window shows (`[perf] frames boot` measures it). *First playable
click* = `player:drmWarm`: MusicKit is configured and the DRM module is warm, so a click pays
neither cost.

**How it was measured.** `npm run dev:built -- --hidden`, the installed app running beside it
(the dev app on bridge 47826), cold: a new process per launch. A scratch script started the
runner, read the exe's start from `Win32_Process.CreationDate`, attached CDP to the page, and
read `window.__launch`, the resource timing of the `ipc.localhost` calls, the tray page's
`timeOrigin` and the log (`start:`, `[perf] frames boot`). Medians: 5 launches before, 8 after.

**The line to read.** Every launch now writes one line (src/launch-perf.ts, TELEMETRY only):

```
[perf] launch module 151 · handler 152→219 · late 265 · library 512 · queue 465 · ready 549 ·
       lift 1853 · configured 1692 · warm 1994 (ms from navigation start)
```

`window.__launch` holds the same numbers. The exe start → nav part is not in it (Rust and
WebView2): read the process start from `Win32_Process.CreationDate` against `timeOrigin`.

**Before / after (medians, ms).**

| Measure | Before | After | What moved it |
| --- | ---: | ---: | --- |
| exe start → nav | 440 | 477 | nothing here; noise on the machine (the same code path) |
| nav → Rust `setup()` begins | 278 | 285 | nothing here (item 6) |
| DOMContentLoaded handler | 220 | 69 | items 3, 4, 5 and the parts under the cover |
| the parts under the cover end | (in the handler) | 284 | `runLater`: 18 parts, ~46 ms of work |
| `library_tracks` reply at the page | 739 | 489 | items 1, 2 |
| library in the store | 800 | 604 | items 1, 2 |
| window shown (nav) | 860 | 669 | all |
| **window shown (exe start)** | **1,301** | **1,126** | all (−175; −191 from nav) |
| the lift: dropped frames | 0.7 % | 0.55 % | not worse with the warm-up under it (item 7) |
| the lift: worst gap | 38 | 43 | within the spread (21–59 after, 33–52 before) |
| lift ends (nav) | 2,137 | 1,972 | follows the window |
| MusicKit configured (nav) | 2,755 | 1,785 | item 7 |
| **first playable click (exe start)** | **3,495** | **2,561** | item 7 (−934) |

**The debug build.** The dev exe is an unoptimized Rust build. It inflates every Rust number:
the `library_tracks` job (100–160 ms before, ~80 after) and the serde write of its reply
(~150 ms before) run about ten times faster in a release build. So on the installed app, item 2
saves far less than here, and `setup()` and the tray webview's build weigh MORE in the total.
The page's numbers (the handler, the rules, the AudioContext, the style passes) are release-shaped
(`dev:built` is the release bundle) and carry over.

**What changed, per item.**
1. **The launch reads go first** (`src/boot-prefetch.ts`, main.ts's first import; taken once by
   track-store.ts `loadTracks` and queue-persist.ts). A page's calls leave only when its task
   ends: all the calls of the module evaluation and the handler reached Rust together, about
   50 ms after the handler ended. And Rust answers nothing before `setup()` ends. So the gain is
   the order (the library is the database thread's first job) and the shorter handler.
   DATA-ARCHITECTURE.md §5c.
2. **`library_tracks` sends the rows as stored** (`Page<Box<RawValue>>`, library.rs). The job
   100–160 → ~80 ms, the reply ~150 → ~35 ms after the job. DATA-ARCHITECTURE.md §5c.
3. **The AudioContext waits for the lift** (sound.ts `startSoundContext`, at `deets:boot-done`):
   ~90–115 ms out of the handler. SOUND.md §1a.
4. **The rules registry is held in groups** (rules.ts `holdRegistry`): one relist and one check
   per group, and Rulez draws once per frame. RULES.md §18c.
5. **One computed-style read before `main_ready`**: theme.ts `syncWindowBackground` does not
   read while `data-boot` is hold / wait (a tray pop asks with `force`; a cover that failed to
   start gives the color at once); `main_ready` still carries the canvas color. ambient.ts
   `stepScrubEases` runs after `deets:boot-done` in an idle callback (the floats run only while
   music plays; the CSS smooth ease stands until then). The look pre-paint (index.html) did not
   change.
7. **`warmPlayer` at `main_ready`** (`deets:window-shown`, boot-cover.ts) instead of 1.5 s after
   the handler. Configure lands during the lift; the lift's dropped frames did not rise, so no
   delay was needed.

**Under the cover (main.ts `later` / `runLater`).** The handler starts what the window needs:
the rules and the look, the skin, the surface, the ambient and wallpaper layers, the title bar
and its menus, the account row, the track store, ♥, pins, the row order, the queue restore,
Now Playing, the cards (`initLayout`), the cover, the volume pill and AirPlay. After it, in
~8 ms slices (a `MessageChannel` task each, so the calls and replies run between them): Last.fm,
Discord presence, Friends, room friends, Song of the Day, the updater, the five Rulez modules
(playback, app, facts, files, window), the Sound, Sleep, Room and Web title items, the Compass,
the playlist expiry and refresh. Each still starts through `boot(part, fn)`, so a throw is
logged and the one failure toast still comes. The cover waits for the last slice
(`main_ready` needs it), so the window never shows a part missing and the lift runs on a quiet
page; in every launch measured the slices ended ~200 ms before the library arrived, so the wait
costs nothing today. `diag` `boot:later` gives the parts and the ms. The weekly Replay (8 s) and
the Rulez *The app opens* event (at the lift's end) are unchanged.

**Item 6, measured only: the tray webview.** The tray page's navigation starts **~140 ms** after
the main page's, and Rust's `setup()` begins **~280 ms** after it. Tauri builds the config
windows in order (main, then tray) and runs `setup()` after both, and no command is answered
before `setup()` ends (the tray's own first calls land right at its end). So nearly all of the
~280 ms nav → setup gap is the tray's build, and it is now the launch's gate: the library call
leaves the page at ~nav + 220 and waits until ~nav + 340. **Plan (not built):** `"create":
false` on the tray window in tauri.conf.json; tray.rs builds it with
`WebviewWindowBuilder::from_config` after `deets:boot-done` in an idle moment (it shares the
main page's renderer process, so its load must not land on the lift), and a right-click before
that builds it on the spot. Every `get_webview_window("tray")` must accept `None` (np-bus
publishes, the panel resize, the tray panel commands). **Expected:** setup begins ~20 ms after
nav; the gate becomes the page's own handler (~nav + 220), so the window shows **~120–170 ms**
sooner (debug build; more of the total in release, where the Rust work is faster). To size it
exactly, log `Instant` around the tray's `build()` in setup once it is built there.

**Also considered, not built.** Opening the database on a thread before the webviews (a plugin's
`setup` runs before Tauri builds the windows): the requests cannot reach Rust before `setup()`
ends, so it gains nothing until item 6 is built, and it moves `log::init`, the dev seed, the
migrations and their failure box off the setup thread. Revisit after item 6.

**Desk test.**
1. Start the app from the pinned taskbar button, three times. The window shows with the look you
   expect (no white frame, no flash of another theme), and the cards rise as before.
2. The title bar is complete in the first shown frame: Sound, Sleep, Room, Web, the volume pill.
3. Right after the lift, press Play on the restored song: sound comes at once (no ~1 s
   configure). In DevTools, `__launch.warm` is before your click.
4. Ctrl+Space right after the lift: the Compass opens.
5. Theme by the look schedule at night: the first frame is the night look.
6. Right-click the tray icon during the launch: the tray panel opens on the theme's color.
7. `grep "\[perf\] launch" %APPDATA%\com.deetsmusic.dev\deetsmusic.log | tail -3` after three
   `dev:built` launches: `ready` near 600–700, `warm` near 2,000–2,100.

## Which memory number to quote (2026-09-27)

He read "the app takes 1 GB" from `tree_ws_mb`. On the live app at 9 h uptime:

| Measure | Total | What it is |
| --- | --- | --- |
| Working set, summed per process (`tree_ws_mb`, the sampler's `total`) | 913 MB | Counts each shared DLL page once PER process. |
| Private bytes, summed | 1,144 MB | The GPU process alone shows 719 MB, mostly graphics memory the driver reserves; not RAM in use. |
| **Private working set, summed** | **333 MB** | What Task Manager shows. Renderer 182, GPU 71, Widevine CDM 32, WebView2 browser 23, host 15. |

**Quote the private working set.** Use the WS sums as a trend inside one run only. Read it with:

```powershell
Get-CimInstance Win32_PerfFormattedData_PerfProc_Process |
  Where-Object { $ids -contains [int]$_.IDProcess } |
  Select-Object IDProcess, @{n='PrivWS_MB'; e={[int]($_.WorkingSetPrivate/1MB)}}
```

with `$ids` the host exe plus every `msedgewebview2.exe` whose command line names the app's
data folder (`com.deetsmusic.app` for live, `com.deetsmusic.dev` for dev).

**A plateau is not a leak.** Over one bench session the tree rose ~15 MB per pass for six
passes, then held at 1,099–1,105 MB for six more: a cache filling, then full. A leak keeps
rising; the leak run below gives the slope.

## The leak run — `npm run bench <scene> -- --repeat N` (2026-09-17, review item 5)

`perf-history.csv` had no memory column, so a gesture that RETAINS something was invisible to
the one file that is committed. Two columns now ride every row — `page_heap_mb` (the page's
own JS heap) and `tree_ws_mb` (the working set of the whole app tree: the host exe plus every
WebView2 child) — and `--repeat N` turns a scene into a leak test:

```
npm run bench compass -- --repeat 10 --skins press
```

It runs the gesture N times, forces a collection (`HeapProfiler.collectGarbage`) and takes a
reading between each, then prints the table and a least-squares slope in **MB per run**.

Both numbers are kept because they fail differently. The **heap** catches a listener, a
closure or a detached node the JS side is holding. The **tree** catches what the heap never
sees — renderer layers, GPU textures, the audio graph, the host exe. A run whose heap is flat
while the tree climbs is exactly the shape of the night-of-09-16 climb, where `renderer` and
`gpu` sat still and ~700 MB grew in processes nothing named.

The **first run is not a leak** — a gesture builds its one-time structures then — so the
headline is the WARM slope, from run 1 on, with the cold step reported beside it. The Compass
makes the case: heap 7.6 → 10.0 MB on run 1, then 10.1–10.2 for seven more.

Read the trend over all N, never two readings: Windows hands memory back lazily, and one
collection that did not finish looks exactly like a small leak. Re-run before believing a
small positive slope — the first two runs of this tool prove the point:

| scene | runs | heap warm slope | tree warm slope | verdict |
| --- | --- | --- | --- | --- |
| `compass` | 8 | +0.19 → cold step only | −1.87 MB/run | clean |
| `swap` | 8 | **+0.04 MB/run** | −0.02 MB/run | suspicious |
| `swap` | 20 | **+0.00 MB/run** | +0.02 MB/run | clean — the +0.04 was noise |

Twenty card swaps retain nothing. Had the 8-run number been trusted, it would have started a
hunt for a leak that is not there.

**The columns changed, so the writer migrates.** Every new column has been appended just
before `note`, so a file written by an older bench has shorter rows. On 2026-09-17 the header
was left behind while the rows grew — 19 names over 21 fields, which makes the history
unreadable in a spreadsheet. The writer now re-spells every old row against the current
columns and rewrites the file, so it is always square and nothing is lost.

## Trending start-up — `node scripts/boot-log.mjs` (2026-09-17, review item 7)

`[perf] frames boot` existed but nothing kept it, so start-up could not be trended — and the
rolling log holds only one rotated generation, so a boot older than about a megabyte of lines
is simply gone. This harvests every start-up still in the log into `scripts/boot-history.csv`,
which is committed. Rows are keyed by app + start time, so running it twice is safe; run it
after a session, before the log rotates past what you care about.

```
node scripts/boot-log.mjs              # harvest, then print the last 12 and the medians
node scripts/boot-log.mjs --show 30
node scripts/boot-log.mjs --json
```

A row carries the version, `to_first_paint_ms`, the boot window frames.ts measured, its dropped %
and worst gap, the long tasks, and whether the GPU was accelerated.

**What `to_first_paint_ms` is (corrected 2026-09-29).** Despite its name, it runs from the
`start:` line to the `[perf] frames boot` line. `start:` is written when Rust's `setup()` begins
(about 720 ms after the exe starts: the WebView2 start and both webviews come first), and the
frames line is written when the cover's LIFT ENDS. So it is start of setup → the end of the lift
animation, which includes the ~1.25 s lift itself. It is not a first paint and not the moment
the window shows; for those, read the `[perf] launch` line (§Launch). The column keeps its name
so the history stays one file.

**It sees the dev app.** The boot line rides the telemetry gate, so an ordinary installed
release writes none — by design. An installed build made with `VITE_PERF=1` does, and that is
the only way to trend the real thing.

**First harvest, 2026-09-17:** dev median `to_first_paint` **3683 ms (0.8.0) → 2465 ms (0.9.0)
→ 2352 ms (0.9.5)**, with the boot window itself steady around 905 ms. Start-up got faster
across the two versions that made the app feel bigger, which is the opposite of the worry that
prompted the pass.

## Reading the logs — `scripts/perf-report.mjs` (2026-09-17, review item 2)

Reviewing used to be `grep | tail` by hand, so "did it get worse" had no answer. One command
now reads the rolling log (the rotated generation included) and the heaviness log, and prints
**p50 / p95 / worst with the row count** per name.

```
node scripts/perf-report.mjs                 # the dev app's log + heaviness, whole file
node scripts/perf-report.mjs --installed     # the installed app's log instead
node scripts/perf-report.mjs --since 2h      # 30m | 2h | 3d | "2026-09-16 23:00"
node scripts/perf-report.mjs --file <path>   # any log file, or several
node scripts/perf-report.mjs --all           # every row, not the worst 15
node scripts/perf-report.mjs --json          # the same numbers as JSON
```

What it reads, and what each table answers:

| table | from | answers |
| --- | --- | --- |
| `click→sound` | `[perf] click→sound`, keyed by `where` | how long a play takes, and how much of it is MusicKit's own |
| `frames` | `[perf] frames <name>` | the worst gap and the dropped % per gesture |
| `input` | `[perf] input` | press → paint |
| `faults` | `sound:clockSlip`, `sound:startLost`, `sound:tapRate`, `airplay:tapDisarmed`, `[perf] abandon`, `panic` | a count that climbs between two runs |
| `airplay capture` | `capture heard …` | ok / partial / silent |
| `heaviness` | `scripts/heaviness-samples.log` | MB and CPU per app, and per process bucket once the row carries the split |

It starts nothing and reads only files already on this PC. The two runs are compared by
running it twice with different `--since` windows.

## Heaviness sampler — `scripts/heaviness-sample.ps1`

One line per running app (installed + dev) per sample: summed working set (a trend, not the
footprint: §Which memory number to quote), the largest
renderer, the GPU process, and a 5 s CPU rate (100 = one core), then the dev page's heap /
DOM / img counts when the dev app answers on its CDP port. `-Loop N` repeats every N
seconds and appends to `scripts/heaviness-samples.log` (gitignored) until the terminal
closes. Bare `deetsmusic.exe` processes with no WebView2 children (the CLI / MCP bridges)
are skipped. The tree walk keys on the exe name, so both apps report even when the installed
one has no CDP port.

**The split and the context (2026-09-17, review item 1).** A row used to say how heavy and
never what the app was doing, so the night of 09-16 climbed 700 MB in processes nothing
named. Each row now carries:

```
2026-09-17 15:56 installed up=246min total=871MB renderer=220MB gpu=228MB cpu=18.4%
  | host=64MB/0.9% webview=136MB/0% renderer=220MB/8.4% gpu=228MB/9% audio=28MB/0%
    network=47MB/0% cdm=108MB/0% utility=23MB/0% other=16MB/0%
  | skin=cyber theme=lilac surface=max playing=yes airplay=tap sound=on vinyl=off tray=shown
```

- **The split** is `MB/CPU%` per process type, from each process's own `--type=` /
  `--utility-sub-type=`. The parts add up to `total`. `host` is the Rust exe, `webview`
  the WebView2 browser process, `cdm` the Widevine sandbox that decrypts the stream.
- **The context** is `GET /health` on the bridge (ports 47825-47828). That route is
  unauthenticated, so the sampler reads it with no token; it carries what the app is DOING
  and never what it is playing — a title on an unauthenticated route would leak the
  listening. An app built before this change answers `skin` and `theme` only and the rest
  of the line is left out.
- Every bridge port is asked, and each answer is filed under the process that holds that port,
  so with both apps running each row gets its own app's context.

### The page sample — what grows inside the page (built 2026-10-17)

> **Part:** built · 2026-10-17

**Why.** The sampler names the PROCESS that grows (on live after 7.8 h, the paused renderer used
20–25 % of one core; a fresh app uses 0 %). It cannot say what grows INSIDE the page: no heap,
DOM, animation, timer or listener count reaches it from the installed app, which has no CDP port.

**His calls (2026-10-17):**
1. **A dev tool.** It sits behind `TELEMETRY` (`src/telemetry-on.ts`): on in `dev:app` and
   `dev:app -- --built`, compiled out of every release (`release:check` asserts it). To find the
   growth, he listens for some hours on the FIRST dev app with `--built` (the second dev app
   cannot play: Apple refuses its license). `--built` is the honest stand-in for live.
2. **Both places.** The main window sends each sample to Rust. Rust writes it to the ring as one
   `page:sample` line, so it sits beside the songs, clicks and drills before it in the log. Rust
   also keeps the newest one for `/health`, under a `page` key, so the sampler prints it on that
   app's row with no CDP port. A build without the telemetry has no `page` key.
3. **At each song start**, not on a clock: growth per song is the question (a paused app does
   not grow, WORKLOG 2026-10-17 *CPU hunt*). The hook is the play event's start (`stats.ts`,
   where `stats:event-start` is logged). About 15–20 lines per hour.
4. **Timers with their source.** No browser API counts timers, so a small wrapper over
   `setInterval` / `clearInterval`, `setTimeout` / `clearTimeout` and `requestAnimationFrame`,
   installed first at launch, counts the live ones and files each under the module that made it
   (one stack read per new timer). Behind `TELEMETRY` only, so the cost never reaches a user.

**One sample holds** (a draft; he edits it):
- JS heap used and total, MB (`performance.memory`)
- DOM nodes, `<img>` and `<canvas>` counts
- Animations: running, paused, finished but still held (`document.getAnimations()`)
- Timers: live intervals and pending timeouts, each with its top 3 source modules; animation-
  frame calls in the last 10 s
- The app's own listener sets (`onSettingsChange`, `onTracksChange`, `onPlayerState`,
  `onQueueChange`, `onVolumeChange`, …): each set registers itself with the sampler module by
  name, so the line names a set that only grows
- Songs played and minutes playing since launch; surface, card count, window visible

**Rules it keeps:** counts only, never a title, artist or id (`/health` is unauthenticated).
A new log line kind in LOGGING.md. No thread of its own: it runs inside the song-start event.
The sampler's `dev-page` line (CDP, `webview-eval.mjs` with no flag) reads the first dev app
whichever app it samples; it must say which app it read, or read the `page` key instead.

**As built (2026-10-17).** Where this disagrees with the design above, this is the code.
- **`src/page-sample.ts`** (telemetry only): the timer wrapper, the sample, the `__pageSample`
  handle (`read()` returns one sample; `take()` logs and publishes one, `why: "hand"`). main.ts
  imports it second, right after boot-prefetch. **The window writes the ring line** (`diag.log`),
  not Rust; Rust only keeps the newest sample (`page_sample_publish`, `Hub.page` in bridge.rs)
  and adds it to `/health` as `page`.
- **`src/page-counts.ts`** (no imports, ships in a release too): the listener-set registry
  (`watchSet`), the song counts and the song-start hook. A release keeps only these names and
  counts; nothing reads them there. Registered: `settings`, `player.state`, `player.progress`,
  `player.volume`, `queue`, `tracks`. Another set joins with one `watchSet("name", set)` line.
- **`src/source-map-lite.ts`** (pure, `tests/source-map-lite.test.ts`): decodes a chunk's map.
  vite.config.ts writes hidden maps only when `VITE_PERF=1`.
- **Song start** = `stats.ts` `startEvent` (one per distinct song, as the play count). A sample
  still naming its timers when the next one is asked skips that one.
- **Timer lines** are the 3rd stack frame (the code that called `setTimeout`). A timer made
  through a shared helper is filed under the helper. A CDP eval shows as `<anonymous>:1`.
  MusicKit's own timers count too and show their `node_modules/` file (or the CDN script's URL).
- **The sampler** prints `| page songs=… heap=… dom=… anims=running/paused/finished/held
  intervals=… timeouts=… raf10s=… sets=… intervalTop=[…] timeoutTop=[…]` on that app's row, and
  now labels the second dev app (`target-second\`) `dev`. Its CDP line is `dev1-page`.
- **release-check 5** fails a bundle with `page:sample` in it.

**Desk test (run by Claude 2026-10-17 on the second dev app, `--built`; all passed).**
`node docs/ops/checks/page-sample.mjs` (`--first` for the first dev app): 14 checks. Every
listed count is present; the six sets are named; no title or id; 3 intervals made by the check
count +3 under one line and clear back; a fired timeout and one cleared by the other clear both
leave the count; 60 animation-frame calls show in `raf10s`; `take()` writes the ring line and
`/health` answers it; two `take()`s at once write one line; in `--built`, the timer lines are
`src/` lines through the map (checked by hand: `src/player.ts:152`, `src/presence.ts:288`,
`src/usage.ts:83`, `src/frames.ts:242`, `src/updater.ts:309` are each a `setInterval` or a
`setTimeout`). A real song start (`deetsmusic play`) wrote `why: "song"` with `songs: 1`. A plain
`vite build` has no `.map`, no `page:sample`, no `__pageSample`.
**His run:** `npm run dev:app -- --built` (the first dev app, so it can play), listen for some
hours as on live, with `scripts/heaviness-sample.ps1 -Loop 600` running. A count that rises with
`songs` and not back is the lead: read its `…Top` lines, or the set's name.

## What the tools cannot yet see — the 2026-09-17 review

A session that runs the CLI (`bench`, `webview-eval`, `webview-profile`, the heaviness sampler)
and reads `perf-history.csv` has enough to measure a *scene* and to A/B a *graphics change*.
It does not have enough to attribute a *live* regression, which is what the heaviness log
showed the same day. The evidence, then the gaps, in the order they matter.

**The evidence.** `heaviness-samples.log`, the installed app, the night of 2026-09-16: at 23:44
the tree sat at 687 MB and 2.5 % CPU; at 23:54 the log has `airplay: connect port 7000`
(the loopback capture) and the next sample reads 162 %; over the next two hours the tree
climbed to **1374 MB and 288 %** while `renderer` (≈250 MB) and `gpu` (≈145 MB) stayed flat,
so ~700 MB grew in processes the sampler does not name. The app's own log for that window holds
nothing but the 10 s `capture heard` lines and Last.fm. At 12:04 the next day, the same app on
the same speaker (Cyber, Max, a song playing): the tree at 864 MB and 91 % — the host exe at
**5.6 % and 62 MB**, the renderer and the GPU process each ~40–50 % averaged over the run. So
the AirPlay session itself is cheap; what the night's climb was cannot be told from what was
recorded. Also in that log, at 01:57:08: `panic: cannot
move state from Destroyed` (tao `event_loop/runner.rs:371`) — an exit-path bug, unrelated to
load, not yet filed. (It read as a fault in the update's exit-and-install; the health check
below shows it is the Windows shutdown one second later.)

**The gaps, ranked by what they would have answered.**

1. **A heaviness row has no context and no per-process split.** It says *how heavy*, never
   *doing what*. Add to each installed/dev line: skin, surface, playing, AirPlay (off / loopback /
   tap), Sound on, record player on, hidden to tray — the installed app answers `/now-playing`
   and `/settings` on the bridge already, so the sampler can ask — and one figure per process
   type (`host`, `renderer`, `gpu`, `audio`, `cdm`, `network`, other), which the command line's
   `--type=` / `--utility-sub-type=` gives for free. The night's 700 MB would then have a name.
2. **No reader for the logs.** Reviewing means `grep | tail` by hand. A `scripts/perf-report.mjs`
   that parses the dev log's `[perf] click→sound`, `[perf] frames <name>`, `[perf] input`,
   `sound:clockSlip` / `startLost`, the `airplay: capture heard` verdicts and the heaviness log,
   and prints p50 / p95 / worst per name with the row count, turns a review into one command
   and makes "did it get worse" a diff of two runs.
3. **The bench does not see the host exe.** `gpu_cpu_pct` and `page_cpu_pct` are its only CPU
   columns. With AirPlay's session and the new tap ring in Rust, add `host_cpu_pct` and
   `host_ws_mb` (Win32 `GetProcessTimes` / working set through PowerShell, or the CDP
   `SystemInfo.getProcessInfo` list already read for the other two), and an `airplay` scene:
   connect, 60 s of a song, then `__sound.status().tap.worstGapMs`, the session's
   `starved_packets` and the host CPU. The prefill (AIRPLAY.md §12) was sized from one T3 run;
   a scene makes it a number that is re-measured.
4. **Three scenes only** (`appearance`, `idle`, `scroll`). Nothing repeatable for the
   gestures built since: card grow / fill, the Compass (open + type), a card swap, the Sound and
   AirPlay panels, a queue drag, the record player at Press. Each is an `evaluate` of the app's
   own buttons plus a `__frames.sample`, ~10 lines in `bench.mjs`; a scene that exists gets run.
5. **Memory is not in the CSV.** `perf-history.csv` has no working-set column, so a leak that a
   scene causes (a repeated card swap, a Compass open/close loop) is invisible to the one file
   that is committed. Add `page_heap_mb` (`performance.memory` / CDP `Runtime.getHeapUsage`)
   and `tree_ws_mb` per row, and a `--repeat N` that runs a scene N times and reports the slope.
6. **The installed app cannot be benchmarked** (no CDP port, by design), so a number from
   `dev:built` is the honest stand-in. Keep it that way; but the heaviness sampler is the one
   tool that does see the installed app, which is why item 1 comes first.
7. **Smaller:** the `[perf] frames boot` line exists (925 ms, 2 long tasks, 2026-09-17) but no
   row keeps it, so start-up cannot be trended; `heaviness-samples.log` is gitignored (right)
   but has no retention, so it grows forever (3,568 lines today); a rotated `deetsmusic.1.log`
   keeps one generation, so a window older than ~1 MB of lines is gone — the night above
   survived by luck of the rotation at 01:56.

None of these is a harness: each is a column, a scene or a reader on the tools that exist.
Suggested order: 1, 2, 3 (together they answer "what was the app doing when it got heavy"
from a session), then 4 and 5 as gestures come up for review.

**Built 2026-09-17 on branch `optimus-deets`: items 1, 2 and 3.** Item 1 is the per-process
split plus the `/health` context (§Heaviness sampler); the app side is `bridge.rs`
(`Appearance` + the `/health` fields), `np-bus.ts` (`publishAppearance` carries surface,
sound and vinyl), `surface.ts` and `sound.ts` (one publish each when the state flips). Item 2
is `scripts/perf-report.mjs` (§Reading the logs). Item 3 is `host_cpu_pct` / `host_ws_mb` and
the `airplay` scene in `bench.mjs` (§Benchmarking a scene). Items 4-7 stay open; item 7's
first half (a row for `[perf] frames boot`) is partly answered, because perf-report now trends
`boot` from the log without a CSV row.

## Profiling the webview — `scripts/webview-profile.mjs` (dev only)

Same CDP discovery as webview-eval. Without flags: V8's sampling profiler over the
expression, top functions and files by self time — `(program)` is the engine outside JS.
`--trace`: the `devtools.timeline` categories, complete events summed by name with count
and max on the renderer's main thread (picked as the thread with the most Layout / style /
paint / script time). Inclusive times: `RunTask` contains everything under it.

## Driving the webview — `scripts/webview-eval.mjs` (dev only)
The MCP and CLI reach the player through the bridge. They cannot run console calls such
as `__toast.demo()` or `__diag.dump()`. For those, `npm run dev:app` opens a WebView2
remote-debugging (CDP) port on the main window. The port is the first free one from 9222
up. The runner prints it (`webview CDP on 9222`) and appends it to the main window's
`additionalBrowserArgs` in the generated `src-tauri/.tauri.dev.gen.json`. It does not
use the `WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS` env var, because that would replace the
window's own args, the autoplay flag included.

```
node scripts/webview-eval.mjs "__toast.demo()"
node scripts/webview-eval.mjs "__diag.dump(); __diag.flush()"   # or return a value:
node scripts/webview-eval.mjs "JSON.parse(localStorage.getItem('deets.settings')).toasts"
```

**Two apps, and no window (2026-09-26).** `npm run dev:app -- --second` is a second app with
its own identity (CDP from 9232; `webview-eval.mjs --second` reaches it). `-- --hidden` starts
either one with no window (the app's own `--tray` launch); CDP still works.

**The tray panel (2026-09-27).** `webview-eval.mjs --tray "<js>"` runs in the tray panel's
webview (`tray.html`). WebView2 shares one browser process only between webviews with the same
arguments; in dev, `dev-app.mjs` gives the tray window the main window's, so it joins that
process and its CDP port. It exists from launch, hidden or shown. Release builds keep the tray's
own arguments.

**Calling the app's own modules.** `await import('/src/room.ts')` reaches the SAME module the
app uses only until Vite hot-updates something. After that the app's copy is
`/src/room.ts?t=…`, and the plain URL loads a SECOND copy with its own state and sockets
(found 2026-09-26: a "room" that the panel never saw). Import the app's URL instead:

```
node scripts/webview-eval.mjs "(async()=>{const u=performance.getEntriesByType('resource').map(e=>e.name).find(n=>n.includes('/src/room.ts')); return (await import(u)).roomState().phase})()"
```

- The expression runs in the main window as a console line, with a user gesture (so a
  clipboard write works). Promises are awaited. The value prints as JSON.
- Exit 1: the expression threw (the message prints). Exit 2: no dev config, no port, or
  no main-window page.
- The port binds to loopback and exists only under `dev:app`. `npm run tauri dev` and the
  release build have no port. A change to the port setup needs a runner restart.
- A save to a front-end file (yours or another session's) reloads the page: an eval running
  then fails with `Execution context was destroyed`, and the reload stops the song. A Rust
  change takes the port down until the rebuild ends — wait for `netstat -ano | grep ":9222 "`.
- To drive playback from an eval, click the app's own buttons
  (`document.querySelector('.np__controls [aria-label="Next"]').click()`,
  `#np-playpause`), not MusicKit directly, so the queue model stays right. The `deetsmusic`
  MCP tools reach the INSTALLED app.

## Seeing it — the shots runner as a visual debugger (2026-09-28)

`scripts/shots.mjs` drives the web demo (the real UI, mock tracks) in headless Edge and records
what the screen did. Nothing on the desktop moves and no dev app is needed. Built for the guide's
pictures (docs/guide/SHOTS.md); since 2026-09-28 it is also the way to SEE a UI bug and its
timing. Claude reads pictures, not video, so the frame strip is how a session watches motion.

**When to reach for it:**
- A motion looks wrong (a flash, a jump, an empty card, a wrong order): a clip and its strip
  show each frame with its ms.
- A gesture is slow or janky: each clip keeps the app's own `[perf] frames` and `[perf] input`
  lines for that gesture. Compare the skins in one run.
- A console error only one gesture causes: every shot keeps a console file.
- A layout bug at one size, surface or look: a `snap` or a picture in that look, at that size.
- A surface change (pick or drag): the runner is the window (SHOTS.md §5c).

**The recipe — one bug, one scratch list (SHOTS.md §5d):**
1. `node scripts/shots.mjs --scratch <name>` writes a starter list to
   `shots/scratch/<name>.json` (gitignored) with a `help` block. Set the size, the look and
   the steps that reach the bug (`click`, `key`, `type`, `hover`, `rightclick`, `drag`,
   `wheel`, `resize`, `reload`, `eval`).
2. Add `"frames": N` to the step whose result you need to see: the next N real paints after it
   come out as files and one labeled PNG. Add `probe` steps for state
   (`{ "probe": "document.documentElement.dataset.surface" }`) and `snap` for a 2× picture.
3. Run the same command again (add `--slow 4` to see a 150 ms motion in detail, `--raw` to keep
   every frame).
4. Read, in this order: the log's `frames` lines, `<id>.<look>.console.txt` (errors, probes,
   `[perf] input` press→paint times, `window` resizes, with ms), then the step's
   `.s<k>-<step>.png`, then `.frames.json`. `index.html` in the out folder shows every clip.
5. **Latency comes from `[perf] input`, not from a gap in the frames:** the screencast can deliver
   a frame hundreds of ms after the app painted it (365 ms seen against a 96 ms press→paint).

The motion set (`docs/guide/motion.json`, 24 clips × 5 skins) is the regression view for
motion: run it before and after a motion change, and compare the two contact sheets.

**What it cannot see:**
- WebView2 and the Tauri window. It is Edge on the same engine, but the OS window, the tray, the
  real GPU budget of the app and the Rust side are not there. `@N Hz` in its `[perf] frames`
  lines can read wrong (244 Hz: headless has no display). For honest frame numbers, use
  `npm run dev:built` and the tools above.
- MusicKit and real audio: the demo's MusicKit is a fake with a 250 ms clock (WEB-DEMO.md §9.2).
- A feature with no demo handler: it logs `[demo] no handler: <command>` in the console file
  and may look empty. Add the handler in `demo/handlers.ts` (WEB-DEMO.md §9.8).
- `requestAnimationFrame` motion is not slowed by `--slow` (the Press record, the Ocean sea).

**Do not save a front-end file during a run.** Vite serves the demo, so a save reloads the
page under the runner, as with `webview-eval.mjs` above.

## The loading set — every wait at the owner's real timings (built 2026-10-17)

The demo answers every command at once, so a plain shot cannot show what a card does while it
waits for its data. The loading set makes the demo wait as long as the owner's own dev app
waits, command by command, and holds each Apple cover for his real load time. The design and
the as-built record: guide/LOADING-SET.md (§7).

**What it is — four parts:**
1. **The command recorder** (`src/ipc-timing.ts`, dev and `--built` only). It times every
   `invoke` round trip (cold = the first call of a page life, warm = the rest) and every cover
   load, marks each call on the page clock (`ipc:<cmd>:begin` / `:end`), and writes one block
   to `deetsmusic.log` every 5 min and on close:
   ```
   INFO  diag: [perf] ipc+art 300 s
       [perf] ipc playlists_cached cold 14 · warm 3,2,4
       [perf] art miss 212,340,95 · hits 41
   ```
   The console handle: `__ipcTiming.commands()`, `.art()`, `.pending()`, `.flush()`. It needs no
   action: run the dev app as normal and the log fills.
2. **The profile** (`npm run latency:profile`). It reads the blocks of the last 14 days
   (`--days`) and writes `docs/guide/latency.json`: per command the cold and warm n · p50 · p90 ·
   max, and the cover misses with their deciles and the hit share. Names and milliseconds only.
   Run it again after a change that moves a wait. `--print` shows a table.
3. **The replay** (`--latency p50|p90|max` on `scripts/shots.mjs`). In a demo shot, each
   command waits its value from the profile, and each Apple cover is held for a time drawn from
   the miss deciles (seeded by the shot, the look and the run, so a rerun gives the same waits).
   `--cold` turns the HTTP cache off (a first load after install); without it, a share of the
   covers equal to his hit share answers at once. The public demo never replays.
4. **The loading set** (`docs/guide/loading.json`): 11 clips, one per wait (Home and the
   Library at launch, Playlists, a playlist, an album, the artist view, Search, Next, Rewind,
   Radio, Credits), in Glass and Press, Midi.

**What it gives you:**
- See what a user sees while a card waits: an empty card, a jumble, covers in the wrong order,
  a list that rebuilds two or three times.
- Count it, per step with a `"region"`: **pops** (frames where 8 % or more of the box's whole
  change happens at once; a fade gives few or none), the **settled** time (the last command
  end, cover load or mosaic before the next action), and the **list redraws** (`coll:render`
  marks). The strip labels each pop frame `POP` and each mark by name.
- Judge a cover-up before it ships: `--latency p90 --vs "--some-token=value"` runs the clip as
  is and with the change, side by side.
- Compare versions: a later run lands beside the last one in `shots/loading/<version>/`.
- The command recorder alone answers "which command is slow on my machine": read the blocks, or
  `__ipcTiming.commands()` in DevTools.

**The commands:**
```
npm run latency:profile                                   # after some days of normal use
node scripts/shots.mjs --list docs/guide/loading.json --latency p90 --cold
node scripts/shots.mjs --list docs/guide/loading.json --latency p90 --cold --only load-playlists --look moonlight-glass
node scripts/shots.mjs --list docs/guide/loading.json             # the same clips with no wait: the baseline
node docs/ops/checks/ipc-timing.mjs                               # the recorder's own check (dev app running)
```
The whole set takes about 20–30 minutes (22 clips of 240 frames each).

**Read, in this order:** the log lines `step N (...): … pops N · settled +N`, the console
file's `settled` and `latency` lines (`latency: no profile for x` names a command with no row:
a new command, or one he never called), the overview strip `<id>.<look>.strip.png`, then the
step strip `.s<k>-<step>.png` for the frames around a pop.

**Limits:**
- The numbers are only as good as the profile. A command he never called answers at once;
  a first `latency.json` from a few launches has a thin cold column (n ≈ 5).
- Mosaics are drawn by the demo's own worker on this machine, not replayed.
- The demo's data is not his library: a list of 27 playlists is the demo's, not his 200.
- The pop threshold (8 %) is a first guess; tune `POP_SHARE` in shots.mjs on real findings.
- The first page load of a run can take over 30 s while the demo server compiles; the runner
  waits 90 s for it.
- Calls that `@tauri-apps/api` and the Tauri plugins make from `node_modules` (`listen`, the
  window calls) are not timed and not replayed. They are not data waits.

## Audio quality — `probe fidelity` (DeetsAirplay, 2026-09-16)

Sound quality is measured, not judged by ear. The probe lives in the DeetsAirplay repo, because it
measures that crate's capture code: `cd ../DeetsAirplay/src-tauri && cargo run --release --bin probe
-- fidelity`. It mutes the master volume, plays test tones and prints the numbers. With `--listen 35`
it records while this app plays the schedule instead: `node scripts/webview-eval.mjs "$(cargo run -q
--bin probe -- fidelity js)"`. Do not run it during a bench or while anything plays. AUDIO-QUALITY.md
has the chain and the results; DeetsAirplay `docs/architecture.md` § Measuring audio quality has the
reference.

## Toasts — the `__toast` console handle + the morning test script
The toast primitive ([TOASTS.md](../architecture/TOASTS.md)) exposes `window.__toast` in every build:

| Call | Does |
|---|---|
| `__toast.demo()` | one toast of each kind at once — info, success, warn, error (the error stays until Dismiss) |
| `__toast.push({ kind, text, sticky, timeout, actions, dismissKey, priority })` | the raw API, returns `{ dismiss, update, shown, queued }` |
| `__toast.queue(n = 4, priority?)` | push `n` sticky toasts: three show, the rest queue (TOASTS.md §4a.7). `"ask"` makes them questions, which jump the line and expire after 30 s |
| `__toast.waiting()` | what is in the queue right now, ask-first |

**Playlist refresh** (PLAYLIST-REFRESH.md) has its own handle, `window.__refresh`:
`all()` lists every covered playlist with its mode, whether that mode is a stored choice or
its kind's default, when it was last read and whether it is due; `due()` lists only the due
ones; `rows()` is the stored table raw; `check()` runs the day-change check on demand
(the same work as the Compass verb *Refresh playlists now*). Its diag key is
`playlist:refresh` — `arm`, each `fire` with how many were due, `open`, `offer`, `took`,
and a `warn` per failed read.
| `__toast.notice()` | a one-time notice under the throwaway key `deets.notice.demo` |
| `__toast.reset()` | forgets that demo key, so the notice shows again |

Every call lands in the diag buffer as `toast` `{ kind, text, sticky, notice }` or
`toast:muted` `{ why: "tier-off" \| "tier-failures" \| "notice-off" }`, so
`__diag.dump()` (or `__diag.echo(true)`) shows what fired and what the tier swallowed. The
queue (TOASTS.md §4a) adds `toast:queued`, `toast:dequeued`, `toast:dupe` and `toast:dropped`
`{ why: "stale" \| "dismissed" \| "notice-off" \| "queue-full" }` — a sticky toast that never
reached the screen is always traceable, which is the point of the feature.
`__diag.flush()` writes the buffer to `deetsmusic.log`, so a driver outside the webview
can read it: `grep "toast" %APPDATA%\com.deetsmusic.dev\deetsmusic.log | tail`.

**Test script (first desk test, 2026-09-13 build).** Devtools console unless noted; the
setting is Settings › Menus, hints and notices › **Show notices**, default *Everything* (was *Failures* before 2026-09-13).

1. **Look.** `__toast.demo()` in midi: a top-right stack under the Now Playing card,
   newest on top, at most 3 (the stack is capped, so `demo()`'s four toasts show the last
   three — the oldest timed one yields; the sticky error survives). The song title stays
   visible. Resize the window: the stack follows the card's bottom edge. Hover a timed
   one: its bar stops draining; leave: it resumes. Press Dismiss on the error. Repeat on
   **max** (Settings menu › Surface): the stack is under the titlebar. Repeat on **mini**:
   under the card, and the strip clamps to the window width. Then cycle a few themes (the stripe
   follows the traffic lights — Moonlight/Noir/Siren stay in-family) and skins (Glass
   frosts the strip; Press squares it). Set Windows' *Show animations* off and `demo()`
   again: no slide.
2. **Tier.** Set *Off*: `__toast.demo()` shows nothing; `__diag.dump()` has four
   `toast:muted`. Set *Failures*: `demo()` shows warn + error only. Set *Everything*: all.
3. **Notice.** `__toast.notice()` → press *Don't show again* → `__toast.notice()` again
   shows nothing (`toast:muted`, `notice-off`) → `__toast.reset()` → shows again. Then
   the real one: right-click a catalog song not in your library › **Add to Library** →
   the "Added. Apple has no undo…" notice. A second add in the same session: silent under
   *Failures*, "Added to your library." under *Everything*. Restart: the notice returns
   once per session until you press Don't show again (`localStorage["deets.notice.addOneWay"]`).
4. **Copy Link.** Under *Everything*: right-click a song › Copy Link → "Link copied."
   Under *Failures*: silent. (A failure needs a denied clipboard — skip.)
5. **Start Station.** Hard to force; a seed with no station is rare. If you know one,
   use it. Otherwise trust the unit: the branch that used to `console.warn` now toasts.
6. **Dead songs.** Play a song whose catalog id Apple dropped (the log's
   `player:deadFresh` from a past session names candidates, or `__music` search for a
   pulled release). Expect one warn "Skipped “Title” — Apple Music no longer offers it."
   Play it again: silent (the mark is on disk). The mark expires after 7 days,
   and then the id is tried again.
7. **Sign-in timeout.** Dev builds read `localStorage["deets.dev.signInTimeoutMs"]`
   (`apple.ts`) to shorten the 5-minute wait. First back up
   `%APPDATA%\com.deetsmusic.dev\user-token.txt`, because Disconnect deletes it. Set the key
   to `15000`, press Account › Disconnect, then Sign in, and ignore the browser tab. After
   15 s: the sticky "Sign-in did not complete." error. Then remove the key, stop the dev
   app, put the token file back, and relaunch: the dev app is signed in again, with no
   browser sign-in. The release build ignores the key.
8. **No token.** `DEETS_DEV_NO_TOKEN=1 npm run dev:app` (debug builds only; `apple.rs`
   `ensure_developer_token`) acts as if the local key, the token cache and the mint all
   failed. The log has `token: no developer token: forced by DEETS_DEV_NO_TOKEN`, and the
   window opens with the sticky "Can't reach the token service." error (`role="alert"`,
   Dismiss). Relaunch without the variable to recover. Desk-tested 2026-09-13.
9. **From the CLI/MCP** (`deetsmusic` tools, AGENT.md): a play that lands on a dead id
   still writes its `[perf]` line, and `__diag.flush()` from the console (or the next
   crash/close) puts the `toast` line beside it in the log. There is no bridge route to
   raise a toast; the console handle is the driver.

10. **Replay, Rewind unlock, no subscription — the dev hooks.** These fire on their own
    schedule or need an account you do not have, so dev builds (`import.meta.env.DEV`;
    the release bundle has none of it) add `__toast.sim`. Each hook runs the real code
    path, not only the toast. Replay and Rewind are `success` / `info`, so set
    **Everything** first; the no-subscription hint is a `warn` and shows under *Failures*.

    | Call | Does | Side effect |
    |---|---|---|
    | `__toast.sim.replay()` | `runWeeklyReplay(true)`: skips the `replayAuto` setting and the due-day check → "Replay updated: N songs from this week." | **Real run.** It rewrites the rolling "Replay" playlist (or adds a dated one with `replayKeep`) and stamps `deets.replay.lastRun`. Fewer than 5 songs played in the past 7 days: no toast, and `__diag.dump()` has `weekly skipped`. |
    | `__toast.sim.rewind()` | clears `rewindAutoShown`, lifts the in-memory start count to 50, runs the unlock → "Rewind unlocked…" | Takes `"rewind"` out of `hiddenCards` and sets `rewindAutoShown` back to true, as the real unlock does (HIDE-CARDS.md). The play count on disk does not change. |
    | `__toast.sim.noSub()` | marks a fresh sign-in, then feeds `onPlaybackError` a synthetic non-"unavailable" error → "Playback failed after sign-in…" (8 s) | A `player:playbackError` line with `msg: "sim: …"` in diag. **Play a song from a list first**: the handler ignores errors outside queue mode, and the hook warns in the console in that case. |
    | `__toast.sim.armNoSub()` | marks a fresh sign-in only | The next real playback error that is not a dead song raises the hint. Use it to test the real MusicKit error text. |

    Checks: each call once → one toast. `noSub()` twice → two toasts, because each call
    arms again. After `armNoSub()`, a dead-song error does not use up the arm. Under
    *Off*, each call gives `toast:muted` in `__diag.dump()`.

Still not testable from your desk: the real MusicKit error text for an Apple ID with no
subscription. After a sign-in with such an account, read `msg` in `player:playbackError`.
If that text matches `/unavailable/i`, the hint never fires. Then `isUnavailable` in
`player.ts` needs a narrower test.

## Sign-in — the hosted page + deep link (dev only, 2026-09-13)

DATA-ARCHITECTURE.md §2a. A debug build answers `deetsmusic-dev://` (registered at every
launch, HKCU); the installed app owns `deetsmusic://`. Log lines to look for, all under
`sign-in:`: `hosted page opened in the browser: <url>` (the nonce is in that url),
`hosted page unreachable … using the local page`, `link arrived with no sign-in in
progress; ignored`, `link nonce does not match …; ignored`, `the hosted page reported a
failure: <reason>`, `user token captured`.

- **From a Claude desktop session, the scheme may not be really registered** (2026-09-13,
  DATA-ARCHITECTURE §2a "RESOLVED"). The Claude app is an MSIX package, and Windows puts
  `HKCU\Software\Classes` writes from its child processes (its shells, a `dev:app` started
  from them) into a private hive. Symptom: Edge's console says *"the scheme does not have a
  registered handler"* and shows no dialog, while `reg query` from the same session finds
  the key and `cmd /c start` of the link reaches the app. **Check the real registry** with a
  process started outside the package (WMI):
  ```powershell
  Invoke-CimMethod Win32_Process -MethodName Create -Arguments @{ CommandLine =
    'cmd /c reg query HKCU\Software\Classes\deetsmusic-dev /ve > C:\Users\Public\scheme.txt' }
  Get-Content C:\Users\Public\scheme.txt
  ```
  "unable to find" there = not registered. **Fix:** start `npm run dev:app` from your own
  terminal once (it registers at launch), or write the same four values through WMI
  (`powershell -EncodedCommand …` as the command line). Keep a shell `start` test as a
  test of Windows → app only: it cannot prove what a browser sees.
- **A dev app started from a Claude session cannot play (2026-10-17; fixed the same night:
  `dev:app` now starts outside the package, the next item).** Since 2026-10-16
  (the Widevine module 4.10.3112.0 arrived at 12:59; the last good play 13:05, the first
  refusal 13:53), every play on a dev app started inside the Claude package fails: MusicKit's
  `mediaPlaybackError`, and Apple's `acquireWebPlaybackLicense` answers
  `{"errorCode":-42585,"status":-1021}`. The same dev app started by him from a normal terminal
  plays. Ruled out by tests: the developer token, the Widevine version, the profile's Widevine
  store, a second stream on the Apple ID, the user token, the CDP port (WORKLOG 2026-10-17
  *night, later*). WMI cannot start a process from inside the package either (return value 2,
  access denied). Until the fix below, a desk test that needed sound ran on a dev app HE
  started, and Claude drove it over CDP and the bridge. A shell inside the package read the
  package's copy of `%APPDATA%` and `%LOCALAPPDATA%` (`Packages\Claude_…\LocalCache\`), so the
  log of a dev app he started was not the file Claude's shell saw.
- **The two dev folders broke the dev library (2026-10-17).** The package's copy is a merged
  view: a file the package has written is read from `LocalCache`, any other file from the real
  folder. At 21:05 he started a dev app from his terminal; the REAL
  `%APPDATA%\com.deetsmusic.dev` did not exist, so it seeded a 31.9 MB library from the
  installed app and left its `deetsmusic.db-wal` there. At 23:30 a dev app from a Claude shell
  opened the PACKAGE's `deetsmusic.db` (14.5 MB, no `-wal` of its own) with the real folder's
  `-wal`: SQLite applied a WAL from another file, and the open failed with *malformed database
  schema (idx_tracks_sort) - index idx_tracks_sort already exists*. The proof: the WAL's
  page-1 frames carry change counter 3 and pages up to 7,797; the package's file has 295 and
  3,553. **The fix (2026-10-17, his pick):** `scripts/dev-app.mjs` tests whether its own
  `%APPDATA%` writes land in a package's `LocalCache` (a Claude shell has no package
  identity, so `GetCurrentPackageFullName` cannot tell), and if so starts itself again
  through WMI (`Win32_Process.Create`, return value 0) and streams that copy's output from
  `node_modules/.dev-app/<time>-<pid>.log`. The app then uses the real folder, and it
  **plays**: probed the same night, playback time 11 → 14 s. Ctrl+C on the script ends the
  app's whole tree; a hard kill of the script leaves it running. **One dev profile
  (2026-10-17, his ask):** the package's copies of `com.deetsmusic.dev` and `second.dev` were
  copied into the real folders (`quick_check` ok on both) and deleted from `LocalCache`; the
  21:05 seed is kept as `com.deetsmusic.dev.seed-2026-10-17.bak`, the bad `-wal` / `-shm` under
  it in `corrupt-wal-2026-10-17`. With no copy left, a Claude shell reads the real files. A
  file a Claude shell WRITES under `%APPDATA%` lands in `LocalCache` again and splits the view,
  so write there only from a WMI-started `cmd` (or the app itself).
- **Seeing what Edge looks up:** Process Monitor (`winget install
  Microsoft.Sysinternals.ProcessMonitor`), filter *Path contains* the scheme, click the link
  from a page console (`location.href = "<scheme>://x"`). `/Runtime` did not stop an
  unfiltered headless capture here (2.8 GB in 90 s); use the GUI with a filter.

- **Point the app at a Worker preview** instead of the live page: in `../DeetsSupport`,
  `npx wrangler dev --remote --port 8790` (remote, so the deployed secrets sign), then
  `DEETS_SIGNIN_BASE=http://localhost:8790 npm run dev:app`. The release build has no override.
- **Start a sign-in from outside the app:** `node scripts/webview-eval.mjs
  "window.dispatchEvent(new Event('deets:sign-in'))"` — the same event the "Sign in"
  toast button sends. Then read the url from the log line and open it yourself.
- **A stray link** (no sign-in pending) must be ignored: from a shell,
  `cmd /c start "" "deetsmusic-dev://auth?n=deadbeef"` → the ignored line above. Quote it:
  `cmd` splits an unquoted `&`.
- **Cancel:** click the Account button again while it waits → `sign-in: cancelled from
  the Account row`, the row paints back, no toast, the loopback port (47831) closes within
  a second. Closing the LOCAL page's tab instead → `the page reported a failure: page
  closed` and the "didn't finish" toast. Closing the hosted page's tab tells the app
  nothing (a browser cannot open a deep link on unload): cancel from the row.
- **A refused token** end to end: start a sign-in, read the nonce from the log, open
  `deetsmusic-dev://auth?n=<nonce>&mut=nothing` → `Apple refused the delivered token
  (403); not saved` and the app's "didn't accept the sign-in" toast. A `&error=x` link
  instead → `the hosted page reported a failure: x` and the "didn't finish" toast.

## Startup guard — a part that failed at launch (2026-09-29)

About sixty parts start in `main.ts`'s `DOMContentLoaded` handler (`initRules` … `initPlaylistRefresh`).
Before, one that threw skipped every part after it, and the window opened half-built with
nothing said. Now each starts through `boot(part, fn)`, in the same order:

- A throw, or a rejected promise from an async part, writes `boot:partFailed { part, err }` to the
  diag ring (and the console), and the next part still starts.
- 1.5 s after the launch cover ends (`deets:boot-done`), or 15 s after start, ONE toast if any part
  failed: "Something didn't load. Restart DeetsMusic." with **Restart** (`app_restart`, Tauri's own
  restart; lib.rs). `boot:toldFailed { parts }` names them. A part that fails later is logged only.
- Read it: `deetsmusic diag` / the `diag` MCP tool, filter `boot:`.

**Desk test (dev app):** add `throw new Error("test")` as the first line of `initSleep` in
`src/sleep.ts` (Vite reloads). The window opens whole: the Compass (Ctrl+Space) and
the playlist refresh still work, the sleep clock does not. After the cover, the toast shows once;
`diag` has `boot:partFailed { part: "initSleep" }`. Press Restart: the app restarts. Remove the line.

**The late developer token (the same day):** a launch with no developer token (an offline first
run) no longer needs a restart. The webview's `online` event calls `apple_developer_token_retry`
(one mint try, 30 s cooldown). On success: `token: source=worker …` in the log, the "Can't reach the
token service" toast goes, `developer-token-changed` reaches the player, `deets:dev-token-ready`
runs the launch library sync, and `warmPlayer` configures MusicKit (`player:configured`). A player
start that failed for the missing token forgets itself (`player:configureRetryable`), so the next
start configures. Desk test (owner): `DEETS_DEV_NO_TOKEN=1` forces only the launch state, and
this PC signs a token locally from the `.p8` with no network, so the real test is the installed
build on a PC (or Windows Sandbox) that never ran DeetsMusic: Wi-Fi off, start the app (the toast
shows), Wi-Fi on. The toast goes within a few seconds, the library syncs after a sign-in, and a
song plays with no restart.

## The Content Security Policy — what it blocked (2026-10-21)

`architecture/CSP.md`. Each block the page sees is one WARN line, once per directive + host +
file per page load: `csp-connect-src: would block new.apple.com (connect-src) from https://…`
("would block" in report mode, "blocked" when enforced), and a `csp:blocked` event in the diag
ring.
1. `grep -a "csp-" deetsmusic.log | tail -20`: what was blocked, the directive, the file.
2. `grep -a "csp: " deetsmusic.log | tail -3`: the mode at start, and any signed relaxation
   that applied, was saved or was refused.
3. On the dev app the policy comes from the Vite plugin (`scripts/csp-dev-plugin.mjs`),
   report-only. `DEETS_CSP=enforce npm run dev:app` enforces it.
4. Real installs: the weekly health counts carry `log.warn.csp-<directive>` (USAGE-COUNTS.md
   §3.3). A count there and a host in a bug report → `npm run csp:relax` (RELEASE.md §6.6).

## A local support worker — Settings › Bugs against your own DeetsSupport (2026-10-30)

His ask, 2026-10-30: see how a report and Aditya's reply look from the app side, with no post
on the live forum. **`npm run dev:app -- --support-local`** (`scripts/support-local.mjs`) runs
the REAL DeetsSupport worker (`../DeetsSupport`, on Miniflare through `wrangler dev`) with a
local D1, and the site's dev server (`../DeetsSolutions`, `scripts/dev.js`) for the thread page.
A fake worker would drift from the real one, so there is none. It needs both sibling repos and
`npm install` in DeetsSolutions (its wrangler 4 runs both).

- **Ports:** the worker from 8790 up, the site from 8787 up (both probed). The dev:app line
  names them: `--support-local: the DeetsSupport worker on http://localhost:8790 · the site on …`.
- **The local D1** is `../DeetsSupport/.wrangler/state` (gitignored). Each start applies
  `schema.sql`, then every migration (an old local database lacks the newer columns). Delete
  that folder for an empty forum.
- **The app** (debug builds only; a release build has none of it): `report.rs` reads
  `DEETS_SUPPORT_URL` and `DEETS_SUPPORT_PAGE`, so Send, Refresh, Close and the reply check go
  to the local worker and Open goes to the local site's thread page. The list is its own file,
  `reports-local.json`, so a live report never reads as gone against the local worker. The
  reply check has no 20 h wait there, and `report-replies.ts` checks every 15 s
  (`VITE_SUPPORT_LOCAL`). Usage counts, the speed test and `/config` still go to the live
  worker.
- **Aditya's side:** `npm run support:reply -- "Thanks, on it"` replies to the newest local
  report (or `-- <code> "text"`); `--state planned` sets the status; `--delete` deletes it into
  the archive. It calls the worker's real owner routes with an owner cookie signed by a secret
  made for this run only (`node_modules/.support-local.json`, gone when the run ends), and it
  refuses any address that is not localhost.
- **The site** (DeetsSolutions docs/support.md, "Local testing"): its dev server reads the
  local worker and makes the site's sign-in button the switch. Signed in = "Aditya (local)",
  the owner (a localhost cookie signed with the run's secret; no Google sign-in); signed out =
  a visitor, so a report's thread link replies as its poster. That gives both sides of a thread
  in one browser, with the app as the poster's third view.
- **Live data:** `npm run support:pull` copies the live forum's rows into the local D1 (a read
  of live; the local copy replaces every local row). Reports the dev app sent before it read as
  gone. It needs your Cloudflare login, the one a deploy uses.
- **A second dev app** works too: `npm run dev:app -- --second --support-local`
  (`support:reply` finds the newest report in either dev profile).
- **A walk-through:** start it, send a bug from Settings › Bugs, run
  `npm run support:reply -- "Thanks, on it" --state planned`; within 15 s the reply toast shows;
  its Open shows the thread on the local site. `npm run support:reply -- --delete` and the next
  check shows the report as gone in My reports.

## Threads — the ledger (2026-10-13)

> **Part:** built · 2026-10-13

**What a thread is here.** A function has no thread of its own: it runs on the thread of the
code that called it. Only these calls start one:

- `std::thread::spawn` / `thread::Builder::new().name("x").spawn`: an OS thread we own. Every
  one is a row in the table below.
- `new Worker(…)` and `audioWorklet.addModule(…)` in the page: a Web Worker, or the code for
  the audio thread. Every one is a row too.
- `tauri::async_runtime::spawn_blocking`: a job on Tokio's blocking pool (threads made and
  reused as needed). Not a row: the pool is listed once, below.
- `tauri::async_runtime::spawn` and every `async fn` command: a task on Tokio's async
  workers. A task is not a thread.

Where code runs depends on where it entered: a **sync** `#[tauri::command]`, a menu or tray
event and the `setup` code run on the **UI thread**, the one that paints. A wait there freezes
the window (CLAUDE.md › Conventions; release check 9 fails the build).

**The check.** docs:check 30 finds every thread start in `src-tauri/src/` and `src/` and fails
when its row is missing, or when a row has no site any more. A Rust row is keyed
`file.rs:function` (the function the start sits in); a page row `file.ts:module.ts` (the module
it loads). A new thread gets a name (`Builder::name`) when it lives more than a moment: the
name shows in a debugger and in a crash dump.

| Site | Name | Lives | What it does |
|---|---|---|---|
| `db_thread.rs:start` | `db` | the whole run | Every database command, in arrival order (DB-HEALTH.md §2a) |
| `bridge.rs:start` | `deets-bridge` | the whole run | The loopback HTTP bridge: the CLI, the MCP, DeetsAirplay (AGENT.md) |
| `watchdog.rs:start` | `watchdog` | the whole run | Asks the UI thread to answer; logs `ui: the window stopped answering` (LOGGING.md) |
| `audio_out.rs:setup` | `audio-out` | the whole run | Holds the Windows audio COM objects; reads the default output and its volume on a change (SOUND.md §2.2) |
| `dbhealth.rs:start` | `db-canary` | the whole run | The database canary, every 10 minutes (DB-HEALTH.md) |
| `apple_calls.rs:start` | `apple-calls` | the whole run | The hourly Apple call count line (APPLE-CALLS.md) |
| `apple_calls.rs:watch_for_end` | `apple-backoff` | while a 429 back-off holds | Logs `back-off off` when the hold ends |
| `presence.rs:request` | `presence` | from the first use | Owns the Discord pipe; every presence write goes through it (FRIENDS.md §8.11) |
| `airplay.rs:post` | `airplay-np` | from the first publish | Sends now playing and the cover to the AirPlay speaker, newest first (AIRPLAY.md §13.6) |
| `lib.rs:run` | none | one per request | The `cover`, `wallpaper` and `user` link schemes: reads the file and answers off the webview thread |
| `apple.rs:handle_link` | none | one sign-in | Checks the token the sign-in link carried and stores it |
| `apple.rs:begin_hosted` | none | 5 minutes | Ends a hosted sign-in link that was not used |
| `apple.rs:apple_begin_auth` | none | one sign-in | Serves the loopback sign-in page (the fallback to the hosted page) |
| `tray.rs:reveal_fallback` | none | 3 s | Shows the window if the page never said it was ready |
| `update.rs:airplay_shutdown_bounded` | none | up to 3 s | Stops AirPlay before an install or a quit; the caller waits 3 s at most |
| `velo.rs:download` | none | one update download | The Velopack spike only (`--features velopack`): passes the download's progress to the status (VELOPACK.md §8) |
| `lib.rs:app_restart` | none | 200 ms | Lets the command's answer go out, then restarts the app |
| `gpu.rs:gpu_watch_adapters` | `gpu-adapters` | from the first software read to the end of the run; never started on a card | Waits on Windows' adapter-change event; after 20 s with no change, tests for a working hardware adapter and tells the page (GRAPHICS-FALLBACK.md §10.3) |
| `gpu.rs:app_restart_quiet` | none | 200 ms | The quiet graphics restart: lets the command's answer go out, then restarts the app (§10.5) |
| `beta.rs:request_pull` | none | 400 ms | The same, for the Beta's data pull (BETA.md) |
| `mosaic.ts:mosaic-worker.ts` | Web Worker | from the first mosaic | Draws a playlist's mosaic cover (PLAYLISTS.md §11) |
| `np-bus.ts:library-export-worker.ts` | Web Worker | one Fetch snapshot, ends on reply, error or timeout | Groups saved albums and orders their tracks (LOCAL-DATA.md) |
| `ocean.ts:ocean-worker.ts` | Web Worker | while Ocean draws | Paints the swell layers (OCEAN.md) |
| `wallpaper.ts:wallpaper-worker.ts` | Web Worker | from the first soft copy | Bakes the soft copy of the Glass wallpaper (COVER-WALLPAPER.md §3.3) |
| `sound.ts:sound-worklet.ts` | audio thread | while the Sound graph runs | The EQ bus, the meters and the AirPlay tap (SOUND.md); `offlineTest` loads it into a test context too |

**Not in the table (not ours to start, or not threads):**
- **The UI thread**, Tauri's own, and the page's main JS thread in WebView2.
- **Tokio's async workers and its blocking pool** (every `spawn_blocking`).
- **The AirPlay crate**, per live session (`deets-airplay`, session.rs): `ap-timing`,
  `ap-events`, `ap-control`, `ap-pacer`, `ap-keepalive`; plus `wasapi-loopback` for *All PC
  sound*. They end with the session.
- **WebView2's processes**: the browser, the renderer, the GPU process.

**Changed 2026-10-17 (his order, optimization items 3–4):** the canary's thread is named
`db-canary`. `bridge.rs:ask_for` and the one-second wait in `apple.rs:capture_rejected_by_apple`
started a thread only to sleep; they are Tokio timers now (`tokio::time::timeout`,
`tokio::time::sleep`). Before, every agent request left a thread asleep for its whole time-out
(15 s, or 90 s for a long playlist request), even after the window answered.

## Recipe — debugging a player issue
1. Reproduce the bad behaviour.
2. `__diag.dump()` (or `__diag.copy()` to paste it somewhere).
3. Read the tail: does `windowPos` track `npIndex`? Any `player:desync`? Did
   `player:loadWindow` fire with a sane `pos`? Is there a `window:unhandledrejection`?
4. For "what does MusicKit actually expose?" questions, poke `__music` directly.

## Recipe — the user reports a playback complaint, and you were not there (2026-09-18)

You cannot reproduce it by clicking: the app is on his screen, not yours. Three reads
answer it, in this order, and none of them needs a restart.

1. **What was played, and from where.** The SQL tool over `plays` dates every start and
   names the surface it came from:

   ```sql
   SELECT s.title, p.started_at, p.listened_s, p.skipped, p.context
   FROM plays p LEFT JOIN songs s ON s.id = p.song_id
   ORDER BY p.started_at DESC LIMIT 15
   ```

   `context` is the load-bearing column. `home` and `search-albums:123` are different
   gestures, and a row per second is a flurry of clicks, not one. This read alone usually
   shows the SHAPE of the bug: which click took, which did not.

2. **What the app did between those plays.** `deetsmusic diag` (or the `diag` MCP tool)
   reads the window's live ring — the `ui:act` gesture, the drill, the `player:*` lines,
   any toast. `--tag player` or `--tag ui:` narrows it. This is the step that names the
   bug; on 2026-09-18 it was one line, `player:reclick`.
   When those lines are the evidence for a fix, add `--flush` (the MCP tool: `flush: true`):
   it writes them to the log file now, so a restart or an install does not lose them
   (2026-10-26, the pinned Cover's growth: the `pin:on` line lived only in the ring).

3. **The log file** (`%APPDATA%\com.deetsmusic.app\deetsmusic.log`) only for what is
   older than the ring (300 events) or from an earlier session. It auto-flushes every
   5 minutes, so it is at most that far behind.

**What NOT to do:** do not guess between code paths from reading the source. Two paths
that look identical in the file can behave differently because of the queue's state at
the moment of the click. Read what happened.

## Recipe — read the live app from a Claude shell (2026-11-04)

Use this first when a report depends on a setting or on what his installed app did. The
`deetsmusic-dev` MCP tools reach the dev app only, and `deetsmusic` is not on a Claude shell's path.
The bridge is what the CLI calls, so call it directly. It answers on `127.0.0.1:47825`–`47828`
(AGENT.md).

```bash
T=$(node -p "require(process.env.APPDATA + '/com.deetsmusic.app/settings.json').bridgeToken")
curl -s -H "Authorization: Bearer $T" http://127.0.0.1:47825/settings
curl -s -H "Authorization: Bearer $T" "http://127.0.0.1:47825/diag?limit=300&tag=ocean"
```

- **Which app answers:** each app has its own token, so the live token gets a 401 from the dev app.
  Port 47825 belongs to whichever app started first: on a 401, try the next port.
- **`GET /settings`** gives `{settings:[{key, label, section, value}]}`, every row with its value.
- **`GET /diag`** reads the window's live ring, with `limit`, `since` and `tag`.
- **Read only.** Use GET. A `POST /settings` changes his live app, so it needs his word first.
- **Never print the token,** and never put it in a doc, a log or a commit.
- **Not the disk.** `localStorage` sits in WebView2's leveldb files, and a plain `grep` finds nothing
  in them. `settings.json` holds the Rust settings only.

**First use (2026-11-04).** "The Ocean feels calm": the code and the log pointed at the Sound graph,
but his Equalizer was on and the audio was routed. `/settings` showed `backgroundMotion = off`
in one read, which holds the sea still and stops the heave (OCEAN.md, *Gates*).

## Recipe — why a web came out small (2026-10-21)
1. `grep -a "web: trace\|web: built" deetsmusic.log | tail -6`: the artists at each degree,
   why each was taken, how many were cut, and each artist's songs read → kept.
2. The `web:pick` line (the `diag` tool, or the log after its flush): the song funnel. The
   seed's and each degree's songs before and after the genre, what was taken, the genres the
   filter left out, and at a list's end the songs just heard. PLAYLIST-WEB.md §14.
3. Older than the trace: the saved reads in `web_artists` (one row per artist, `top` and
   `credited` songs with their genres) give the same picture by hand.

## Why did it pause — `player:pause` (2026-09-21)

> **Part:** built · 2026-09-21

Before this, a pause left no trace of its source (the 2026-09-21 "new trick" pause, 14 s
into the song, could not be explained). Now every time MusicKit leaves `playing` for
`paused` or `stopped`, the ring gets one line:

`player:pause {why, state, id, at, mode}` — `at` is the song position in seconds.

| `why` | Source |
|---|---|
| `button` | the Now Playing / mini play button |
| `space` · `compass` | the Space key · the Ctrl+Space bar |
| `tray` | the tray panel |
| `windows` | the Windows media session: a media key, a headset or Bluetooth button, the volume flyout (smtc.rs) |
| `airplay` | the HomePod: its touch surface, Siri, the Home app (airplay.rs) |
| `airplay:lost` | the speaker dropped the session; airplay.ts `recover` pauses while it reconnects (AIRPLAY.md §13.3, 2026-09-25). The play after a good reconnect is `airplay:reconnected` |
| `agent` | the MCP / CLI / bridge |
| `sleep` | the sleep timer |
| `load` · `station` · `station-stop` | our own pause before a new list or a station |
| `room` · `room-hold` · `room:<source>` | a listening room: the host's command, a hold, or our own press sent to the room |
| `songEnd` | no note, but a song change within 1 s (a station's next song, the queue's end, a Next) or the song's last 2 s (2026-09-25, below) |
| `outside` | no note from our code in the last 5 s and no song change: MusicKit paused by itself, or WebView2's own media-key handling |

How it works: each pause we cause calls `notePause(why)` in player.ts first; the
`playbackStateDidChange` handler reads the note. Rust stamps `from` on every `np-command`
(bridge.rs `NpCommand`). `player:exit` is logged on `pagehide` if a song was playing
(best effort: the flush may not finish before the window dies).

**Desk test:** play a song, then pause it once from each of: the play button, Space, the
tray panel, a keyboard media key, and the HomePod (if routed). `deetsmusic diag --tag
player:pause` shows five lines with `button`, `space`, `tray`, `windows`, `airplay`.

### What the 2026-09-24 read found — `outside` is mostly song changes

> **Part:** built · 2026-09-25 (fixes 1 and 3; fix 2 needed no code) · desk test passed 2026-09-25

**As built (2026-09-25):** a pause with no fresh note waits 1 s (`SONG_END_WAIT_MS`,
player.ts), then writes `player:pause` with `why: "songEnd"` or `"outside"`. The rule is
`isSongEnd` in `src/pause-rules.ts` (unit-tested): a `stationFollow` or `queueEnd` in the wait,
a different song now, or a pause within 2 s of the song's end. After a `songEnd`, when a station
plays or songs are still queued and nothing plays for 3 s from the pause, `player:stall {after,
s, mode, output}` (a warn), and `player:stall-end {s, after}` when music plays again. `output`
is `outputKind()` from sound.ts. A pause our code named (`button`, `sleep` …) is written at
once, as before.

The owner asked: did a song ever pause without a user action? The read (installed app
2026-09-17 → 09-24, beta, dev) found **no**. But it showed that `outside` is noise:

| The 93 `outside` lines (installed app) | Count | What follows |
|---|---|---|
| A radio song change | 80 | `player:stationFollow` about 250 ms later. MusicKit reports `paused` at the end of each station song. |
| The queue ended | 5 | `player:queueEnd` |
| A song change after the user's Next / Play Next | 7 | `presence:pause-cancel` 0.2–0.5 s later (the resume). No `playing: true` line, so a naive scan misses it. |
| **A real gap** | 1 | 2026-09-23 ~22:14, radio, AirPlay. The song ended, the next started **17.5 s** later, at the same moment `sound:output` changed to the speakers. AIRPLAY.md §13. |

Scan recipe: for each `outside` line, look at the next 5 s of the ring for `stationFollow`,
`queueEnd`, `player:play`, `"playing":true` or `presence:pause-cancel`. Only a line with none
of them is a real stop.

**The fixes (designed, not built; build with [APPLE-CALLS.md](APPLE-CALLS.md) A + B):**

1. **Label the song change.** A pause becomes `why: "songEnd"` when, within 1 s, a
   `stationFollow`, a `queueEnd` or a new `nowPlayingItem` arrives, or when `at` is within 2 s of
   the song's duration. `player:pause` is then written at the end of that second, not at once
   (the ring order stays by time). Only a pause with none of these stays `outside`. The
   `presence` pause-arm is not changed.
2. **Name what `outside` still holds.** The Windows media session is already `windows`
   (smtc.rs). What stays in `outside`: MusicKit by itself, and WebView2's own media-key
   handling, which never reaches smtc.rs. If `outside` still shows real lines after fix 1, the
   next step is to find out if WebView2's media-key handling can be switched off or seen.
3. **A stall line.** `player:stall {after, s, mode, output}` when a song ends (`songEnd`) and no
   next song is `playing` within 3 s, while the list or the station has a next song. `after` is
   the id that ended. `output` is the `sound:output` kind (speakers / airplay …). One more line,
   `player:stall-end {s}`, when music plays again. This catches the 22:14 case by its effect,
   whatever the cause.

**Desk test (after the build):** play a station for 3 songs, press Next once, let a queue run
out. `deetsmusic diag --tag player:pause` shows `songEnd` × 3, the Next as `songEnd`, and no
`outside`. Pull the network cable at a song's end: one `player:stall`, then `stall-end`.

## MusicKit quirks learned (so we don't relearn them)
- **`music.queue.position` is empty in this build** — use `music.nowPlayingItemIndex`
  for the live index. (Relying on `queue.position` froze the queue model.)
- **`changeToMediaAtIndex` starts playback itself** — the sequence is **pause → setQueue →
  changeToMediaAtIndex(pos) → play()** with `play()` guarded by `!isPlaying` (calling it
  while playing throws *"play() without a previous stop()/pause()"*).
- **Never call `changeToMediaAtIndex(0)` on a fresh queue** — `setQueue` already sits at
  index 0, and the call makes MusicKit race itself (its internal event handler fires a
  second `play()` on top of the in-flight one → the same *"without a previous
  stop()/pause()"* as an **uncaught rejection**). At `pos === 0`, plain `play()` is the
  whole job. (Bit us 2026-07-02, queueing an album from idle.)
- **Feed ops are all-or-nothing on unresolvable ids** — `setQueue`/`playNext`/`playLater`
  reject the *entire* batch with `NOT_FOUND: One or more items could not be resolved: <ids>`
  if even one catalog id has gone stale (region pulls/takedowns). The player self-heals
  (banks the named ids, retries with library-id fallbacks — `player:deadIds` above); see
  [QUEUE.md §Dead ids](../features/QUEUE.md).
- **`currentPlaybackTime` is whole seconds, rounded down** (measured 2026-09-15: 3 while the
  audio read 3.145), and `playbackTimeDidChange` fires about every 265 ms. For an exact clock
  read `document.getElementById('apple-music-player').currentTime` — but that `<audio>`
  exists only while a song plays (none when stopped).
- **After a seek, MusicKit reports the old position for a moment** before the new one lands;
  a UI that follows every report flickers back (the scrubber did — VINYL.md §6).
- **Radio gaps:** between two station songs the state carries the station with no title and
  no artwork for a moment (VINYL.md §5).
- See HANDOFF "Known gotchas" for the canonical list.

## In-app "Report a problem" (built 2026-09-14)
`diag.report()` is the payload. The Settings row is built: Settings › Bugs has the report form
(a bug or a suggestion, the area, the text, *Attach log*), My reports, and the App log
([LOGGING.md](LOGGING.md) §The report form). A report goes to `support.deets.solutions` with the
app version; the user sees the exact text before it sends.
