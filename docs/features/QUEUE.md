---
status: foundation
desk_test: passed 2026-10-30
sources: [src/player.ts, src/idle-skip.ts, src/idle-release.ts, src/queue.ts, src/context-menu.ts, src/qcard.ts, src/perf.ts, src/queue-persist.ts, src/queue-sync.ts, src/track-store.ts, src-tauri/src/heal.rs, src/web.ts, src/pause-rules.ts, src/license-watch.ts, src/license-reply.ts, docs/ops/checks/license-fail.mjs]
updated: 2026-12-02
---
# DeetsMusic — Queue model & playback windowing

> How a click becomes playback, and why the queue model is shaped the way it is.
> Code: [`src/queue.ts`](../../src/queue.ts) (the model) + [`src/player.ts`](../../src/player.ts)
> (MusicKit feeding). Read this before touching either — the interplay is subtle and has
> bitten us. Diagnostics: [DEBUGGING.md](../ops/DEBUGGING.md) (`__diag`, `__player.snap()`).

---

## The two layers

**The queue model is the source of truth** for what plays; it's decoupled from MusicKit.
The player feeds MusicKit only a *bounded window* of the model, for cheap `setQueue` and
native gapless playback, then mirrors MusicKit's live position back onto the model
("model-follow").

```
            queue model (full plan, lightweight id handles)
   history[]            →   current   →   upcoming[]
   (heard + lookback)       (now)         (the plan)
                     │
                     │  player.ts feeds a window:
                     ▼
   [ …WINDOW_BACK behind │ current │ WINDOW_FWD ahead… ]  → MusicKit.setQueue
```

Entries are lightweight `TrackHandle`s (`catalogId`/`libraryId` + `origin` + `played`),
never full `Track`s — a queue over a 10k-song library stays a few hundred KB of strings.
Metadata for display/playback is resolved through the shared track store.

---

## `history` holds two different things

This is the crux of the whole design. `history[]` mixes two kinds of entry, and they
must be treated differently:

| | flag | lifetime | purpose |
|---|---|---|---|
| **Heard trail** | `played: true` | **durable** — survives across contexts (capped at `HISTORY_CAP`) | what you actually listened to; powers Previous + recently-played across album/library/playlist hops |
| **Parked lookback** | `played: false` | **ephemeral** — belongs to the current context, rebuilt on each new play | the songs *before* the one you clicked, so Previous can walk back into them even though you jumped into the middle of a list |

`getRecentlyPlayed()` filters on `played`, so the lookback stays hidden until you actually
hear it. An entry "graduates" from lookback → heard automatically: `setCurrent()` flips
`played: true` the moment it becomes current.

### Layout after `setContext`

```
history = [ lookback…(played:false) , heard…(played:true) ]   current   upcoming = [ manual… , auto-tail… ]
```

So **Previous pops the most recently *heard* song first**, then descends into the
lookback. `upcoming` keeps the user's `manual` play-next picks stacked on top of the
fresh auto-tail.

---

## `setContext` — the rule that keeps it correct

When you click a song, `setContext(handles, startIndex)`:

1. **Keep** `manual` play-next picks from the old `upcoming`.
2. Build the **heard trail**: prior `played` entries + the song that was playing (it
   counts as heard) — **minus** any copy of the song you're about to play.
3. **Rebuild** (never append) the **lookback** from `handles[0..startIndex-1]`, skipping
   any id already in the heard trail or the clicked song itself.
4. `history = [lookback…, heard…]`, capped; set `current`; `upcoming = manual + autoTail`.

The load-bearing word is **rebuild**. The lookback is replaced every call, so it can't
accumulate. The heard trail is the only thing that grows, and it's bounded + deduped.

### Worked example

Library sorted A–Z: `AAAHH MEN!`(0) · `Aasa Kooda`(1) · `Abq`(2) · `Acapella`(3) ·
`Add Up My Love`(4) · `Adderall`(5).

- **Click `Abq` (idx 2):** lookback `[AAAHH MEN!, Aasa Kooda]`, current `Abq`,
  upcoming `[Acapella, Add Up My Love, Adderall, …]`. Window `pos = 2`. ✅
- **Then click `Adderall` (idx 5):** heard trail `[Abq]` (it played); lookback rebuilt
  as idx 0–4 minus the heard `Abq` → `[AAAHH MEN!, Aasa Kooda, Acapella, Add Up My Love]`.
  `history = [AAAHH MEN!, Aasa Kooda, Acapella, Add Up My Love, Abq]` — **no duplicates** —
  current `Adderall`. Previous walks `Abq` → `Add Up My Love` → `Acapella` → … ✅

Starting a brand-new context **drops the previous context's unheard lookback** (it was
never heard, so it's disposable). Anything you *did* hear stays in the trail.

---

## Windowing — `loadFromModel`

The window is fed in **three steps** (2026-09-12, the click-to-sound pass — `src/perf.ts`):

1. **The click feed is the clicked song alone**, as a MediaItem **descriptor** built by
   `describe()` from the cached Track's play parameters (`setQueue({ items })`). MusicKit
   skips its resolve round trip entirely: ~5 ms, against 130–250 ms for 8 ids and
   500–1300 ms for 200 ids by id. **No back window**: Previous from a freshly clicked song
   re-windows (`prevRewindow`), which costs the same ~1 s as MusicKit's native skip, since
   MusicKit preloads no license or bytes for neighbours anyway. Previous after a natural
   advance or a Next is still native — MusicKit keeps its played items.
2. **`growNow()`** — the moment play resolves, the next `GROW_NOW = 8` upcoming ids are
   appended **by id** (one `playLater`, ~130 ms, off the click path). This is what natural
   song-to-song advance needs: **MusicKit's auto-advance cannot load a descriptor-fed
   item** (measured: it goes to `ended` with no now-playing item), but it advances fine
   from a descriptor current into an id-resolved next. Dead ids are caught here by the
   NOT_FOUND retry, so none ever enter the queue.
3. **`scheduleGrow()`** — `GROW_DELAY_MS = 1500` later, the same low-water top-up
   (`maybeTopUpWindow` → one batched `playLater`) brings the forward side up to
   `WINDOW_FWD = 200`. A second click inside the delay cancels the pending grow; one
   that lands mid-grow awaits the in-flight `topUp` promise (≤ ~130 ms for step 2), so a
   stale `playLater` can never append into a queue that `setQueue` has since replaced.

The id form (`setQueue({ songs: ids })`, `current` + `ID_FALLBACK_FWD = 5` ahead) stays as
the fallback: when the current has no Track in the store, when the MusicKit build rejects
the descriptor form (`itemsMode` remembers that for the session), and when a
descriptor-fed *play* fails — the window is re-fed by ids once, which runs the NOT_FOUND
dead-id retry below, so a dead clicked song still yields the next live one.
`player:loadWindow` logs which form took (`fed`).

The full plan stays in the model; the window gives native gapless + Previous-into-backlog
around the click. Jumps/seeks that land *outside* the live window force a fresh `setQueue`
and **buffer** (the documented latency; `isLoading`/`PlayerState.loading` is the cover-up
hook — see [UX-COVERUPS.md](../architecture/UX-COVERUPS.md)).

### Re-windowing (roadmap #3 — built 2026-07-02)

Without a top-up, a long context would dead-end at the window edge (song #201 of a
1000-song plan never plays). Two edges, two mechanisms:

- **Forward (gapless):** `maybeTopUpWindow()` runs on every settled
  `nowPlayingItemDidChange`. When MusicKit's remaining upcoming drains below
  `REWINDOW_LOW = 50` while the model has more, it calls `reconcileUpcoming()` — the
  matched prefix stays put, the model's missing tail is appended in **one batched
  `playLater`** (capped to `WINDOW_FWD`). `current` never moves: no `setQueue`, no
  buffer. Hysteresis means one refill per ~150 songs, not one per track. One promise
  chain (`reconcileChain` in `reconcileUpcoming`; the `toppingUp` flag until 2026-09-12) runs
  the top-ups one after another, so a second never stacks on an in-flight one; `player:topUp` is the diag
  breadcrumb. Dead ids self-heal inside `reconcileUpcoming` as usual.
- **Backward (buffered, by necessity):** MusicKit has no "play-earlier" insert, so
  Previous past the fed back-window can't be gapless. `prevTrack` detects the edge
  (MusicKit index 0 + the model still holds history), replays `queue.previous()`, and
  re-windows via `loadFromModel` — the documented outside-window buffer, `loading`
  covers it. Logged as `player:prevRewindow`. Before this, Previous at the edge
  silently no-opped.

Known-and-accepted: MusicKit's `items` array grows over a very long session (played
items + appended top-ups never trim). Ids are cheap; if it ever bites, a full re-window
at a natural pause would trim it — `player:topUp` logs `mkLen` so we'd see it coming.

**The window is deduped (belt-and-suspenders).** MusicKit's `setQueue` collapses repeated
song ids, which makes its real queue shorter than ours and desyncs the index
`changeToMediaAtIndex` jumps to — landing on the wrong song. `loadFromModel` builds a
duplicate-free id list (first id wins) and inserts `current` first-class so its index
`pos` is always exact. `setContext` already avoids most dupes; this catches the remaining
case where a *heard* song reappears later in the forward context.

Sequence (order matters — learned the hard way, see gotchas):
**pause → `setQueue` → `changeToMediaAtIndex(pos)` → `play()`**. `changeToMediaAtIndex`
already starts playback, so `play()` is guarded by `!isPlaying` (only really needed on the
`pos === 0` path); calling `play()` while playing throws *"play() without a previous
stop()/pause()"*.

**`pos === 0` skips `changeToMediaAtIndex` — deliberately.** `setQueue` already leaves the
queue at index 0, and calling `changeToMediaAtIndex(0)` anyway makes MusicKit race *itself*:
its internal event handler fires a second `play()` on top of the in-flight one → an uncaught
*"play() without a previous stop()/pause()"* rejection in the console (observed 2026-07-02,
queueing an album from idle). Plain `play()` is sufficient at 0. (This guard was briefly
removed chasing a "fresh context at the top doesn't start" symptom whose real cause was the
dead-id NOT_FOUND rejection below — don't remove it again.)

---

## Idempotent re-click

Clicking the song that's **already current** does **not** rebuild the queue. `playContext`
detects `playId(target) === playId(current)` and just `seekToTime(0)` (+ `play()` if
paused) — what people expect from re-clicking, and it avoids a needless buffer. Logged as
`player:reclick`.

**It must be the same LIST, not only the same song (2026-09-18).** The id test alone made
this guard swallow whole contexts. The user's report: a Home song tile plays ONE song; the
album that song opens starts with it; **Play** on the album therefore read as a re-click,
seeked to 0:00 and returned before `setContext` — so only that one song ever played, with
nothing in Up Next. The fix (the owner's fork 1A, and 2A for the audio): `playContext`
also asks `sameContext()`, which compares the click's handles against `queue.getPlan()`
position by position. A different list always rebuilds. The song restarts at 0:00, because
Play on an album means "play this album from the top".

`getPlan()` is empty after a restart and after a station, so the comparison fails and the
click rebuilds — the safe way round.

---

## Model-follow

MusicKit owns transport *within* its fed window (native prev/next). `windowPos` is the
MusicKit index the model's `current` is aligned to. On `nowPlayingItemDidChange`,
`syncModelToMusicKit()` replays `advance()`/`previous()` to walk the model to MusicKit's
`nowPlayingItemIndex` (NOT `queue.position` — empty in this build). Suppressed by
`loadingContext` while we're (re)building the queue, so our own `setQueue`/`change…`
churn doesn't drive the model. A forward step lands on the next **live** upcoming entry:
an entry with no play id was never fed, so the walk drops it (as a jump does) instead of
counting it as a step.

### The model is the master (2026-09-24)
> **Part:** built · 2026-09-24 · desk test passed 2026-09-24

What the Queue card shows is what plays. When the two disagree, the app corrects
MusicKit; it does not follow it. The owner's rule, set after a dragged song vanished and a
different one played.

**The bug.** `reconcileUpcoming` deduped the model's upcoming against every id MusicKit
held up to `current`. A song dragged into the Queue card that had already played in the
same run was left out of MusicKit entirely. The index-only follow then moved the model one
step per song change while MusicKit played the next song: the Queue card showed one song,
another played, and no play rows were written for the songs heard. The alignment canary
tested a *subsequence*, so a model-only song passed as aligned and nothing was logged.

**Three layers:**
1. **No dedup in `reconcileUpcoming`.** `playLater` keeps a repeated id (only `setQueue`
   collapses them, so `loadFromModel`'s window still dedups). The expected upcoming is the
   model's live ids, in order, capped to `WINDOW_FWD`. Reconciles are serialized on one
   chain, so the song-change repair and the top-up cannot splice the same suffix twice.
   > **Not true inside one call (found 2026-10-01):** when one `playLater` call carries an id
   > twice, MusicKit keeps only the LAST copy. The model allows repeats (a new Play keeps the
   > `manual` entries ahead of the new list, queue.ts `setContext`), so a top-up of 109 ids
   > with 27 repeats left MusicKit 19 songs short from position 8, and every repair re-sent the
   > same list and collapsed the same way: a `misalign` no reconcile can clear. A simulation of
   > "keep the last copy" gave MusicKit's exact length (98) and first song. **Fixed the same
   > day:** an insert never carries an id twice in one call (§ Repeats in one insert). Also: an insert (`insertInQueue`) reconciles
   > directly, so it never logs `player:repair`.
2. **Repair on every edit.** The invariant is now a **prefix**: MusicKit's upcoming equals
   the start of the model's live upcoming. `ensureAligned(where)` runs after Play Next, Add
   to Queue, Remove, Move and each song change. On a mismatch it logs `player:misalign`,
   runs one `reconcileUpcoming` (gapless) and logs `player:repair {where, ok}`. Never a
   loop: one repair per call.
3. **Correct at the song change.** After the walk, if MusicKit's now-playing id is not the
   model's `current`, `correctDrift` logs `player:desync` (a warn) with `fix`:
   - `jumped` — re-window onto the model's song (`loadFromModel`, the ~1 s jump buffer).
     The load records the start and grows the window.
   - `followed` — the model's song has no play id, or MusicKit moved further than the
     model has songs (`short` > 0). Nothing to correct toward.
   - `held` — a correction ran less than 5 s ago (`DRIFT_GAP_MS`); the fix itself is
     failing, so it stops rather than loop.

A normal Next moves both one step, and their ids match, so layer 3 fires only on drift.

**Desk test.**
1. Play an album from its first song. Let two songs play.
2. Drag the first song (already heard) from Search into the Queue card, at the top of Up Next.
3. Skip to the end of the current song (the scrubber). The dragged song must play, and the
   Queue card must show it as Now Playing.
4. Read the ring: `player:insert` → `player:reconcile`, no `player:misalign`, no
   `player:desync`. `query` over `plays` has a row for the dragged song.
5. Drag the same song in twice, one after the other. Both copies must play.

---

## Manual queueing — Play Next / Add to Queue

Inserting into the queue is **gapless** and never rebuilds: `enqueueNext` / `enqueueLater`
(`player.ts`) use MusicKit's documented `playNext` / `playLater` ops, which mutate the
**upcoming** queue in place — no `setQueue`, no buffer. We keep the model in lockstep:

- **Model side** (`queue.ts`): `playNextMany` unshifts the block onto `upcoming` (order
  preserved); `addToQueueMany` pushes it on the end. Both tag entries `origin: "manual"`,
  so a later `setContext` (new play) keeps them (the stacking rule). The singles
  `playNext`/`addToQueue` just delegate to the batch versions.
- **Why model-follow doesn't break:** the insert is **after** `current`, so `current`'s
  index never moves — `windowPos` stays valid and `nowPlayingItemIndex` is unchanged. The
  new items simply appear at `windowPos+1…` in *both* MusicKit and the model. (Contrast a
  `setQueue` rebuild, which re-buffers `current`.)
- **Bootstrap:** with nothing in the queue at all (no `current` AND no Up Next), both ops
  fall back to `playContext(block, 0)` — start the block fresh.
- **A saved Up Next (2026-09-29, his call: only add it to the queue).** Before, the bootstrap
  ran whenever there was no `current`, so an Add to Queue after a restore with *Restore on
  launch = Up Next* started the block and threw the saved Up Next away. Now `modelOnlyQueue()`
  decides: no `current`, or a `current` MusicKit was never fed (a restore with *Last song*, a
  network drop — no now-playing item, not playing, not loading) → the model changes only
  (`playNextMany` / `addToQueueMany` / `insertManyAt`; `player:enqueueIdle`). The first Play
  loads it through `playPause`, as for any restore.

`queueTracksNext` / `queueTracksLater` are the `Track[]` wrappers the Library uses (a song
is a 1-track list; an album is its tracks in disc/track order). The right-click **menu**
lives in the collection-card engine (`menu()` grouping accessor → `src/context-menu.ts`);
see [UI-ARCHITECTURE §4a](../architecture/UI-ARCHITECTURE.md).

> **One thing to confirm on real runs (logged as `player:enqueue` `libOnly`):** whether
> `playNext`/`playLater` accept **library-only** ids (`l.xxxx`, no catalog id) in the
> `{ songs: [...] }` descriptor, the same fallback `setQueue` rides. If a library-only
> song silently doesn't enqueue, that's the place to look.

### Editing Up Next — Remove / Move to Top / Move to Bottom

The Qcard's right-click menu edits **upcoming** entries (`removeFromQueue` / `moveInQueue`
in `player.ts`). Because the edits only touch items *after* `current`, `current`'s index
never moves — `windowPos` and model-follow stay valid.

- **Remove** uses `music.queue.splice(mkIndex, 1)` — a **gapless live mutation** (current
  keeps playing, only `queueItemsDidChange` fires, *not* `nowPlayingItemDidChange`, so
  model-follow isn't disturbed). No `setQueue`, no buffer. (`splice` is MusicKit JS v3's
  supported queue mutator; the old `queue.remove(i)` was deprecated and just forwarded to
  `splice(i, 1)`.)
- **Move to Top / Bottom** compose a `splice`-out + the documented `playNext` / `playLater`
  inserts — all gapless.
- **Index translation:** an upcoming entry at model index `k` sits at MusicKit index
  `nowPlayingItemIndex + 1 + k` (`items` = `[history…, current, upcoming…]`). `mkUpcomingIndex`
  computes that, **id-verifies** it, and falls back to a forward id-search if `setQueue`'s
  dedup drifted things; `-1` (not in the window) → the edit is model-only and reconciles on
  the next re-window.
- **Order:** model first (instant Qcard re-render), then MusicKit. The menu captures the
  **entry**, not the index, and re-resolves the live index per action — so an edit stays
  correct even if playback advances while the menu is open.

> **Edge:** "Move to Bottom" appends at the end of MusicKit's *window* via `playLater`;
> if the model's `upcoming` is longer than the window, that's not the model's true bottom
> (it reconciles on re-window). Fine for typical queues.

### Clear Queue (built 2026-10-29)
> **Part:** shipped in 1.2.1 · his hand test passed 2026-10-30 (his word)

**Why.** A user's bug report (2026-10-29): the Queue was "stuck" for a day. Their log showed
about 430 manual entries in Up Next (`modelUp 443` after a 13-song album). The stacking rule
(§ `setContext`, rule 1) keeps manual entries on top of every new list, Add to Queue pushes
to the end, and Restore on launch brings it all back, so the songs they added never came up.

**His calls (2026-10-29).** A *Clear Queue* row on every Up Next row's right-click; a flyout
*Manually added* / *Entire queue* when Up Next holds both kinds; the first click turns the
row into *Confirm?* and the second clears (1A: then a toast with Undo; 2A: each row shows its
count). A Settings row, *Clear the queue on launch*, default off.

**As built.**
- `queue.ts`: `upcomingCounts()`, `clearUpcoming(only)` (returns Up Next as it was),
  `setUpcoming(entries)` (the Undo). `current`, history and the plan never change.
- `player.ts`: `clearQueue(only)` — the model first, then one `reconcileUpcoming` (gapless;
  the current song plays on). It returns the undo, or null when nothing changed or a room
  owns the queue. The undo puts Up Next back exactly when nothing changed since; otherwise
  (a song ended, a song was added) the cleared songs go back on top of Up Next as it is now.
  `clearQueueWithUndo(only)` adds the toast. Log: `player:queueEdit` `clear-manual` /
  `clear-all` / `undo-clear-*`.
- `qcard.ts` `clearQueueItem()`: the row in group 7 (take-away) after *Remove*, on an Up Next
  row and on picked rows. One row (*Clear Queue*, the whole of Up Next) when Up Next holds
  one kind of song; the flyout when it holds both. The count is the row's trailing state mark
  (`menuState`). Left out when Up Next is empty. A divider sets the queue's own rows (Move to
  Top, Move to Bottom, Remove, Clear Queue) apart from the song's rows (his ask, 2026-10-29).
- **In a listening room (his call, 2026-10-29):** the room clears it for everyone, held by
  *Change the queue*; songs a member added carry a mark, so *Manually added* works there too.
  The Undo puts the songs back on top. The worker change and the keeper's part: ROOMS.md §22.
- `context-menu.ts`: `ActionItem.confirm` — the first click shows that label, keeps the menu
  open and holds the row's width; the second click runs. Closing the menu forgets the first click.
- The Compass: *Clear Queue* and *Clear Queue: Manually added* (no Confirm; the toast's Undo).
- The agent: `control clear_queue` (all) and `mode: added` (`clear-added` on `/command`).
- `queue-persist.ts`: with `clearQueueOnLaunch` on, Up Next is emptied after the restore
  (`queue:clearOnLaunch`). Restore on launch = *Up Next* keeps its parked last song. An update
  or a graphics restart keeps the whole queue.

**Desk test (passed 2026-10-30, his word).**
1. Play an album, add three songs with Add to Queue. Right-click an Up Next row › *Clear Queue ›*:
   the flyout shows *Manually added 3* and *Entire queue N*.
2. Click *Manually added*: it reads *Confirm?*, the menu stays, its width does not change.
   Click again: the three songs go, the album's songs stay, the song plays on, a toast offers Undo.
3. Undo: the three songs come back in their places.
4. *Entire queue* twice: Up Next is empty, the song plays on. Undo brings it back.
5. Up Next with only the album: one row, *Clear Queue N*, no flyout.
6. Arm *Confirm?*, then press Escape and open the menu again: the row reads *Clear Queue* again.
7. Settings › Playback › *Clear the queue on launch* on, quit, start: Up Next is empty, the
   last song is in Now Playing (Restore on launch = Last song).

### Arbitrary reorder — `reconcileUpcoming` (drag-and-drop)

Top/Bottom hit fixed positions, so they compose from `playNext`/`playLater`. An **arbitrary**
reorder (drag-drop to any slot) has no documented MusicKit op — so instead of the undocumented
`splice`, we **reflect the model into MusicKit by rebuilding only the divergent suffix**:

1. Reorder the model (`queue.move(from, to)`) — it's the source of truth.
2. `reconcileUpcoming()`: compute the model's expected upcoming (its live ids in order,
   repeats kept, capped to `WINDOW_FWD` — no dedup since 2026-09-24, §The model is the
   master), find the **first index `d`** where MusicKit's
   live upcoming diverges, `splice` out MusicKit's upcoming `[d..end]` (one contiguous removal),
   then `playLater` the model's `[d..end]`.

`splice` + `playLater` both leave `current` untouched → **gapless, no `setQueue`, no buffer**.
The divergent suffix is contiguous, so it's one `splice(np+1+d, count)` (a single
`queueItemsDidChange`) + one batched `playLater`, regardless of how far the drop reached. This
is the **general sync primitive**: drag-reorder and the forward window top-up
(§Re-windowing above) both ride it. The `player:misalign` canary validates every reconcile.

The drag UI itself lives in `qcard.ts` over the shared `row-drag.ts` (whole-row
press-and-drag, insertion-line feedback, render suspended mid-drag so a queue/track change
can't yank the row — see [UI-ARCHITECTURE §4b](../architecture/UI-ARCHITECTURE.md) and
[DRAG-DROP.md](../architecture/DRAG-DROP.md)).

### Insert at a position — a drop from another card (2026-09-14)

A song or collection dropped on the Queue card lands at the insertion line
(`insertInQueue(at, handles)` / `queueTracksAt` in `player.ts`). The model takes the block
with `queue.insertManyAt(at, …)` (`origin: "manual"`), then `reconcileUpcoming()` mirrors the
new order into MusicKit — the same gapless suffix rebuild as a reorder. Radio mode: model
only, with the break-out flag (as Play Next). Nothing in the queue at all: `playContext(block,
0)`; a saved Up Next MusicKit does not hold: model only (2026-09-29, above).
Logged as `player:insert { at, n }`.

### Repeats in one insert (2026-10-01)

> **Part:** built · 2026-10-01 · Claude's desk test passed (1, 3, a three-step play); his hand test open

**His call (2026-10-01):** a user may queue a song as many times as they want. A rule against
it would not make sense to them. Build what is needed so a queue with repeats plays smoothly.

**What MusicKit does (probed on the dev app, 2026-10-01):**

| Call | Result |
|---|---|
| One `playLater` with `[A, B, A]` | adds B, A: a repeat **inside one call** collapses, the last copy kept |
| `playLater([C])`, then `playLater([C])` | C twice: kept |
| `playLater([B])` with B already queued | B again: kept |
| `playNext([C])` with C already queued | C again: kept |

So MusicKit holds repeats. Only a repeat inside one call is lost.

**The design.**
1. **One insert call never carries an id twice.** A pure rule in `queue-sync.ts`,
   `splitRepeats(ids)`: walk the list in order and start a new part at an id the current part
   already holds. `[A, B, A, C, A]` → `[A, B]`, `[A, C]`, `[A]`. The parts are as few as the most
   repeated id needs (27 repeats in one list gave 2–3 parts).
2. **Every MusicKit insert goes through it:** `reconcileUpcoming` (top-ups and repairs),
   `enqueue` (Play Next / Add to Queue of a list that holds a song twice), the moves.
   `playLater` sends the parts in order. `playNext` inserts each part right after the current
   song, so it sends the parts in REVERSE order to keep the list's order.
3. **The NOT_FOUND retry works per part.** `insertWithRetry` today rebuilds and re-sends the
   whole list after a dead id. With parts, a retry of part 2 must not send part 1 again (that
   would add real duplicates). Each part keeps its own handles and its own rebuild.
4. **`setQueue` stays as it is.** `loadFromModel` feeds the current song alone and grows the
   window through the reconcile, so the split covers the grow too.
5. **Nothing else changes.** The model, the Queue card and the alignment check already allow
   repeats (§The model is the master); `isEntry` and the slot count (`mkUpcomingIndex`) already
   handle a song that sits in the window twice.

**Cost.** One more MusicKit call per extra part, only for a list with repeats. A list with
none sends one call, as today.

**Tests (pure, `tests/queue-sync.test.ts`):** `splitRepeats` keeps order, keeps every copy,
never puts an id twice in a part, gives one part for a list with no repeats, and the
2026-10-01 case (109 ids, 27 repeats) rebuilt from the log.

**Desk test.**
1. Play a list. Right-click the song playing › Start a Web with *Plays after the song* (a
   Rulez rule), then play a second web from the same seed. Up Next holds repeats. The ring has
   `player:reconcile` and NO `player:misalign`; `__player.queue().aligned.aligned` is true.
2. Add to Queue the same song three times. Each copy plays in its turn, and the Queue card
   moves through all three.
3. Play Next on an album that holds a song twice (or a playlist with a repeat): the album's
   order is kept in MusicKit (`__player.queue()`, model and MusicKit side by side).
4. Drag a song in Up Next past another copy of itself: still aligned.

**As built (2026-10-01).** `headPart`, `tailPart`, `splitRepeats` in `queue-sync.ts` (four tests
in `tests/queue-sync.test.ts`, one on the 2026-10-01 case). `insertWithRetry` (player.ts) sends
the parts: forward for `playLater`, from the end (`"reverse"`) for `playNext` (Play Next, Move to
Top). It counts the ids already in; a NOT_FOUND retry rebuilds and sends only the rest. If the
rebuild moved the ids already sent, it stops (`player:insertStop`) instead of sending a part
twice; the next reconcile repairs. More than one part logs `player:insertParts {where, parts, n}`.
The window size (`WINDOW_FWD`) is unchanged: only the number of calls changes.

**Claude's run (2026-10-01, `dev:built`):** (1) the repro: a 44-song web played while 74
added songs waited, 27 repeats → `insertParts {reconcile, parts: 2, n: 109}`, aligned 117 / 117
(before the fix: 19 short and a `misalign`). (3) Play Next of a playlist [Talk Is Cheap, Bye
honey, Talk Is Cheap] → `insertParts {enqueue:next, parts: 2}`, the same order in the model and
MusicKit. Next three times: each copy played in its turn, aligned each time, no `desync`, no
`misalign`. Steps 2 and 4 are his hand test.

**Claude's evening run (2026-10-01, DESK-TESTS.md §5):** step 4 passed (Move to Top and a drag
past a copy, aligned). Step 2 found a bug, open: **a skip between two ADJACENT copies of one
song does not start it.** Next, or Previous within 3 s, lands on the copy (the model and MusicKit
both move, aligned), then `player:pause {why: "outside"}` ~1 s later, or MusicKit plays on from the
old copy's place; there is no `perf:sound`. A song that ENDS into its copy plays it, and a skip into
a different song is fine. MusicKit seems to treat a skip to an item with the same id as no change
of media.

**The cure, built 2026-10-01 (his call: reload, not restart in place).** Before a Next or a
Previous, `skipCopyByLoad` (player.ts) reads MusicKit's window. If the item one step away has the
same id as the item playing (`skipToSameId`, queue-sync.ts, one test), the model moves one step
and `loadFromModel` loads from it, as a click on a Queue row does. It logs `player:copySkip
{dir, id, np}`. Only this skip pays the ~1 s load; every other skip stays gapless. Queue mode
only; Previous after 3 s still restarts the song.

**Desk test (copy skip).**
1. Add to Queue the song playing twice, so Up Next starts with two copies of it.
2. Press Next. The first copy starts at 0:00 and plays. The ring has `player:copySkip {dir: 1}`
   and `perf:sound`; no `player:pause {why: "outside"}` in the next 2 s.
3. Press Next again. The second copy starts at 0:00 and plays (the same lines).
4. Within 3 s, press Previous. The first copy starts at 0:00 (`player:copySkip {dir: -1}`).
5. `__player.queue().aligned.aligned` is true after each step, and the Queue card shows the copy
   playing.
6. Press Next onto a different song: no `player:copySkip`, the skip is gapless as before.

Note for step 4: after a reload, MusicKit holds nothing before the song (index 0), so a Previous
there takes `player:prevRewindow`, which reloads too. The `copySkip` Previous needs the copy at
index 1 or later: let the first copy END into the second, then press Previous.

**Claude's run (2026-10-01, `dev:app`, the Now Playing buttons pressed in the window): all pass.**
Up Next [Talk Is Cheap, Talk Is Cheap, Gold] under Talk Is Cheap. (2) `copySkip {dir: 1}`, a
pause named `load`, `perf:sound` 242 ms, playing at 3 s from 0:00. (3) the same, 198 ms. (4) at
index 0: `prevRewindow`, playing; after a song end into the copy (index 1): `copySkip {dir: -1}`,
playing at 2 s. (5) aligned after every step. (6) Next from the last copy onto Gold: a gapless
`player:np` at index 1, no `copySkip`, `perf:sound` 452 ms. No `outside` pause, `misalign`,
`desync` or `silentStart` in the run. Seen once: the `load` pause after the dir −1 reload logged
`at: -218` (MusicKit's time while it changes item); a log value only.

---

## Where Add to Queue puts songs (2026-11-09)

> **Part:** built · 2026-11-09 · desk test passed by script on the dev app, `checks/add-to-queue.mjs`, 37 checks

**Why.** He pressed *Add to Queue* on a 25-song pinned playlist while his 4,134-song Library
played. The songs went in at rows 4,132 to 4,156. No notice showed a success, so the press
looked like a failure, and he pressed it again.

**His calls.** Two rows in Settings › Playback. *Right Click > Add to Queue behavior*
(`addToQueueAt`): *End of queue* for an existing install, so nothing changes under a user, and
*After added songs* for a new install. *Show where added songs land* (`addToQueueToast`), on
for everyone. The text gives the positions: *Added 25 songs in positions #25–49.*

**The rule** (`queue-sync.ts`, under test). *After added songs*: below the run of hand-added
songs at the top of Up Next, above everything else. A hand-added song lower down does not
count, because the old end-of-queue rows would pull the block back to the bottom. Positions
count Up Next from 1 (the next song), as the Compass and the agent do.

**How it runs.** `addToQueueByPress` (`player.ts`) goes through `placeBlock`, the same path as a
drop on the Queue card: the model takes the block, then `reconcileUpcoming` mirrors MusicKit's
window. So a block beyond the window never enters MusicKit. The notice shows when the model
takes the block, not after MusicKit: near the top, the mirror re-sends the window and can take
seconds (the 2026-11-09 run saw a notice over 2.5 s late). If MusicKit then refuses, *Couldn't
add to the queue.* follows it; the block stays in Up Next and the next top-up sends it again.

**Where it applies.** The right-click and quick-action *Add to Queue* (`media-menu.ts`
`playRows`, the History card). Not there: the Compass's "at the end" and the agent's `later`,
which name their place and stay on `enqueueLater`; a room, which keeps its own order, with no
notice; a block that starts an empty queue, with no notice. `Reset` of the Playback section
gives *End of queue*, on a new install too, because the default is the existing installs'.

**Desk test.**
1. Play the Library's Songs view. Pin a playlist. Set *After added songs*. Right-click the
   tile › *Add to Queue*. The songs sit at the top of the Queue card and the notice says
   *positions #1–n*. The playing song does not stop.
2. Add it again. The notice starts at *n+1*; the second block sits below the first.
3. Set *End of queue* and add again. The notice gives the last rows.
4. Turn off *Show where added songs land* and add again: no notice, the songs go in.
5. Stop on an empty queue and add: the block plays, no notice.
6. `npm run dev:fresh`: the row reads *After added songs*. The existing dev profile: *End of queue*.

The 2026-11-09 run covers 1 to 5, two presses in one moment, a station playing and MusicKit
refusing the insert. Step 6's new-install half is `tests/add-to-queue-default.test.ts`; `dev:fresh`
was not run, because it wipes the dev profile.

## Dead ids — NOT_FOUND self-healing (2026-07-02)

**The failure.** A library's cached `catalogId`s go stale (region pulls, catalog
takedowns). Every MusicKit feed op — `setQueue`, `playNext`, `playLater` — is
**all-or-nothing**: one unresolvable id in the batch rejects the *whole* call with
`NOT_FOUND: One or more items could not be resolved: <ids>`, and nothing plays/inserts.
Whole-library windows (idle shuffle, the play-button bootstrap) made this near-certain;
any 200-song window could hit it.

**The healing (player.ts).** The rejection *names* the offenders, so:

1. **`deadIds`** — a session-scoped denylist. Every id MusicKit reports unresolvable is
   banked (logged as `player:deadIds`).
2. **`playId` is deadIds-aware** — the fallback chain per handle is now
   **catalog id → library id → skip**. A dead catalog id makes the handle ride its
   library id (the user's owned copy usually still plays); a handle with no live id
   left is skipped by every window/insert builder.
3. **Retry, rebuilt** — `doLoadFromModel`'s `setQueue` and `insertWithRetry` (wrapping
   `playNext`/`playLater` in `enqueue`, `moveInQueue`, and `reconcileUpcoming`'s tail)
   catch NOT_FOUND, bank, **rebuild their id list**, and retry (≤3 attempts). Non-resolve
   errors and persistent failures still throw.

**Net behavior:** invisible to the user — first contact with a dead id costs one extra
round-trip, then the session denylist makes every later window/insert skip it up front.
The queue **model** never drops entries: a fully-dead song still shows in the Qcard but
is silently absent from what MusicKit is fed (the alignment prefix and the follow walk
both count only live entries, so no `player:misalign` — §The model is the master).

**Persisted (2026-09-12).** `markDead` writes every banked id to the cache db's `dead_ids`
table (`dead_ids_mark`: `reason` = `not-found` | `unavailable`, `first_seen`, `marked_at`);
`loadDeadIds` reads the marks from the last 7 days (`dead_ids_cached`) at the idle
warm-up and at `initPlayer`. After 7 days a mark is ignored, so a song Apple restores is
tried once more; a new rejection refreshes `marked_at` but keeps `first_seen`.
`dead_ids_mark` returns the ids with no earlier row (logged as `player:deadFresh`) — the
trigger for the dead-song toast (`noteDeadSongs`, [TOASTS.md](../architecture/TOASTS.md) §5). Deleting
the cache clears the marks.

**Future work:** let catalog hydrate repair or clear stale `catalogId`s at the source.

---

### Dead ids surface at play time in the descriptor form (2026-09-12)

The descriptor-fed window is never resolved up front, so a stale catalog id is not caught
by `setQueue` — it is caught when MusicKit reaches it. Two shapes, one heal:

- **Explicit Next** into a dead item: `skipToNextItem` rejects with
  `CONTENT_UNAVAILABLE: This song is currently unavailable.` and MusicKit stays on the
  old song.
- **Auto-advance** into a dead item: MusicKit emits **no error at all** — `playbackState`
  goes to `ended` with **no now-playing item** while the model still has upcoming songs
  (`mediaPlaybackError` never fired). `onEndedWithoutItem` keys on exactly that shape. The
  same shape with MusicKit's own queue exhausted means the song ended inside the grow
  delay (nothing is dead): the model advances and re-windows (`player:windowDry`).

`healDeadNext` jumps the model to the first upcoming entry that still has a live play id
(entries in between are discarded like any jump) and **re-windows through
`loadFromModel`** — the same load every click takes, so `windowPos` and model-follow stay
exact. (Reconciling MusicKit's upcoming in place and skipping again was tried first and
left the index-based follow one song off.) It **banks the id in `deadIds` only on
MusicKit's own word** — the skip rejection or a `mediaPlaybackError`. The end-of-song
shape also follows a transient failure (a `MEDIA_LICENSE` hiccup was observed), and banking
there skipped *live* songs for the session; an unbanked re-window onto a truly dead song
fails into the id re-feed, whose NOT_FOUND retry banks it properly. Since the grow feeds
by id, dead ids no longer reach MusicKit's queue at all in normal play — these paths are
the belt-and-suspenders. Logged as `player:deadNext` (`bank` says which).

### The healed song played twice (2026-09-27)

> **Part:** built · 2026-09-27 · desk test passed 2026-10-17 (on live, from the log)

**Seen on live 0.29.0, 2026-10-17 18:57.** `player:deadNext` (`ended: next item did not start`,
`bank:false`) for "Unakkul Naane"; the re-window fed it alone; `player:topUp` ran 1 ms after
the load (`mkLen` 1 → 9); one `stats:event-start` for the song; his Next at 5 s went to window
position 1, not back to index 0. The fix below holds.

Seen twice on live in one day (02:55 "BLUE", 16:56 "Dracula"), both the end-of-song shape
with live songs, both `bank:false`. The heal's re-window fed the song alone, as every click
does, and then **neither grow ran**: no `player:topUp` line for the whole song, so MusicKit's
queue stayed at one song. At its end MusicKit started **index 0 again** — a `player:np` with
`playing:true, npIndex:0` — and only then did the top-up append the rest. He heard the song
begin a second time and pressed Next.

The cause, read from the code: the load skips its pause because MusicKit reports `isPlaying`
false in the `ended` state, so nothing resets the controller, and the re-windowed song plays
with **no now-playing index**. Both grows and the reconcile exit on `np < 0` — and did so
silently. Two changes:
1. `healDeadNext` and the window-dry branch load with **`stopFirst`** (a full `stop()` before
   `setQueue`), as the station break-out does for the same reason.
2. The top-up's two abnormal exits are logged: `player:topUpSkip {why: "noIndex" | "inFlight",
   np, mkLen, modelUp}`, and the reconcile's `player:reconcileSkip {why: "noIndex"}`. "Nothing
   to add" stays silent (it is every song change).

**Desk test.** The failed advance cannot be forced from the session. Watch live: after the next
`player:deadNext … bank:false`, the same second must show `player:loadWindow {ids:1}` and then a
`player:topUp` (mkLen 1); no `topUpSkip`. The healed song's end must go to the next song. If a
`topUpSkip {why:"noIndex"}` still appears, the stop did not reset the index: the next step is to
read the index after `play()` resolves and grow on `windowPos` instead.

### The music stopped at a song change (2026-09-28)

> **Part:** built · 2026-09-28 · desk test open

Seen on live. A song ended, the next one ("Not Always") was announced and ended at once with no
sound, the heal loaded the song after it, and that load failed with `MEDIA_KEY: … The session is
already closed`. The music stopped with the toast "Playback stopped. Try the song again."

What the trace showed:
1. **A repair loop.** "Lawn" (CHRIS CASEY) has a library id and no catalog id: Apple sent its
   library record with an empty `playParams`. MusicKit takes a `playLater` of that id without an
   error and leaves the song out. The check saw the gap 155 songs ahead, repaired it, and MusicKit
   dropped it again — at every song change for over 30 minutes. Each repair cut ~40 songs and
   appended them again at the moment the next song started. The Play Next of 25 songs just before
   was not the cause; its own repair ran at once (300 ms).
2. **A load did not wait for a repair.** `doLoadFromModel` awaited the top-up only. A song-change
   repair still appending when the heal's load swapped the queue landed 41 old songs behind the
   new one (MusicKit held 42 and 45 songs, not 1). That met the new song's license setup.
3. **The heal skipped the song that failed.** When MusicKit announced the next song, the model
   followed it, so `healDeadNext` went past it. "Starchild" was skipped unheard the same way.

His calls (2026-09-28), and what was built:
- **Repair at a song change only when the difference is near** (`repairAtSongChange` in
  `queue-sync.ts`, `REPAIR_NEAR = 8`, under test). A far one logs `player:repairLater {mkPos}` and
  waits for the next top-up, which repairs from the first difference anyway. Edits (Play Next,
  Remove, Move) still repair at once at any distance.
- **A load waits for every reconcile** (`await reconcileChain`), not only the top-up. A bug fix,
  not a fork.
- **Retry the failed song once.** `emitProgress` records the last entry MusicKit played sound for
  (`heardEntry`, over 0.5 s). When MusicKit ends with no item and the model's `current` was never
  heard, the failed song is `current`: it is loaded again once (`player:retryCurrent`). A second
  failure of the same entry takes the old path, `healDeadNext`.
- **Retry a license failure once, quietly.** A `MEDIA_KEY` error within 3 s of a load's end
  (`LOAD_ERROR_GRACE_MS`) loads the song again after 1 s with `stopFirst` (`player:keyRetry`). A
  second failure of the same entry takes the old path (the health check, the toast). A failed
  retry load shows the same toast. Nothing is retried when the song changed or plays again.
- **A recovery load must end in sound** (his call, 2026-09-28, after the live log showed "Need U"
  → "Water" silent for 5½ minutes with no toast: the recovery load's play() was cut off). Every
  recovery load (`recoverLoad`: the end-of-song heal, the failed-song retry, the dry window, the
  license retry) is checked 4 s later. Still loading: up to 3 more looks. Silent on the same song:
  loaded once more (`player:recoverSilent`); silent again: the toast (`player:recoverGaveUp`).
  Nothing is done after a user pause (`playPause` stamps it), a new load, or a song change.

The live log of 2026-09-28 held at least 13 broken song changes between 12:56 and 14:35, every
one while the Library queue with Lawn played, and every one after a repair of the far gap; none
after he switched to playlists without it.

The song that MusicKit leaves out (Lawn) is healed: the next section.

**Desk test.** Play the Library (Lawn is in it) and let three song changes pass. The ring
(`diag` tag `player:`) must show `player:repairLater {mkPos: ~150}` at each `player:np`, and no
`player:reconcile` at a song change unless the difference is under 8. The window top-up (when
MusicKit holds under 50 songs) still repairs. The retries cannot be forced from the session:
after the next `player:retryCurrent` or `player:keyRetry` on live, the same seconds must show one
`player:loadWindow` and the song playing, with no toast.

### Mid-song stall (2026-10-03)
> **Part:** built · 2026-10-03

**The report.** On live (AirPlay), 2026-10-02 16:23, "Sepulveda" went from playing to MusicKit's
`waiting` state 30 s in. No error came and the network was fine. Nothing logged it: the pause
lines skip `waiting`, and the stall line starts only from a pause at a song's end. A Play press
then did nothing (still `waiting`); Next and Previous followed. The cause inside MusicKit (most
likely one audio segment request that never finished) is not in our logs.

**His picks (2026-10-03):** wait 8 s; start again 2 s before the stop; no toast when the reload
works, the toast when it fails twice; the queue only (a station or a room logs only); a Play
press on a stuck song also starts it at the stop position.

**As built** (player.ts `armMidStall` / `checkMidStall`; the rules `midStallArms`,
`midStallStep`, `resumeSpot` in pause-rules.ts, tested):
- **Arm.** In `logPauseSource`: the state goes to `waiting` or `stalled` while the song was
  playing, outside our own loads and heals, at 1 s or later and not in the song's last 2 s.
- **Check, 8 s later** (`MID_STALL_MS`). Sound, a user pause, another song, a newer load or a
  Play check in flight → nothing. A pause from outside (no longer buffering) → nothing; the
  pause lines own it. Still buffering → in the queue, `player:midStall` and `recoverLoad` at
  2 s before the stop (`loadAndResumeAt`: silent until the seek, the network-drop resume's way;
  `seekMs` is ignored before the first sound). In a station or a room: the log line only.
- **Twice.** The recovery load checks itself (`player:recoverSilent`, then the toast). A second
  stall of the same song within 30 s of its stall reload is not reloaded: `player:midStallGaveUp`
  and "Playback stopped. Try the song again."
- **Play on a stuck song.** `watchForSound("play")` reloads at 2 s before the last heard second
  when that song had made sound; a song change that never made sound still starts at 0:00.
- **The Play check is armed before `play()` (2026-10-04).** Live, 0.25.3: "That's Why I Love
  You" went to `waiting` at 0:12, Play at 0:13 did nothing, and no `player:silentStart` came.
  On a stuck song `m.play()` never settles, and `playPause` armed `watchForSound("play")` after
  the await, so the check never ran. It is now armed first.
- **Log.** `player:buffer {id, at, s, end, mode}` once per stall that lasted 1 s or more, or that
  ended in a reload or a log-only (`end`: `played` · `reload` · `left` · `moved on`). This
  counts how often MusicKit buffers mid-song and gets out by itself.

**Decided inside his picks (Claude, for him to see):** the watch does not arm in a song's first
second or its last 2 s (a song change passes through `waiting`); a buffer under 1 s that plays
again is not logged (a seek's short buffer); the "fails twice" window is 30 s.

**Desk test.** Hard to force on demand. (a) Play a queue; in DevTools › Network set "Offline"
for 10 s mid-song, then back online. If MusicKit sits in `waiting` (not `loadSegmentError`, which
is the network-drop resume), the ring shows `player:buffer {end: reload}`, `player:midStall`,
then the song from 2 s before the stop. (b) A short throttle (Slow 3G, 3 s) that plays again:
`player:buffer {end: played}` only. (c) Pause during a buffer: no reload. On live after any
stall: `deetsmusic diag --tag player:buffer`.

### License heal (2026-10-18)
> **Part:** built · 2026-10-18

**The report.** On live (AirPlay), 2026-10-18 12:40, MusicKit raised `MEDIA_LICENSE` 126.9 s
into "Pillow Fight" (141 s long). The Apple check passed (`app=ok signin=ok`), and the only answer
was "Playback stopped. Try the song again." The quiet license retry above covered only a
`MEDIA_KEY` within 3 s of our own load. The logs and WORKLOG.md hold five of these between
2026-09-24 and 2026-10-18 (live, the dev app, the second dev app).

**What the failure is** (the probes of 2026-10-18 on the dev app):
- MusicKit asks for one license per song (`acquireWebPlaybackLicense`, a `fetch`), and asks for
  the NEXT song's about 15 s before the current one ends. The live failure came 14 s before the
  end: the refused license was the next song's, and MusicKit stopped the current song with it.
  The dev failures came at a play's start (`at: 0`).
- A good reply is JSON: `license`, `status` 0, `errorCode` 0, `renew-after` 780 (s); the key
  session expires 899 s after it. So a song never outlives its license: renewal is not the cause.
- A network error on that request is harmless: MusicKit asks again at the song change and plays
  on. MEDIA_LICENSE comes from a reply MusicKit reads as a refusal. Apple's reason is in that
  reply, which nothing recorded before (now `license:refused`, below).

**His calls (2026-10-18):** an auto-heal; resume at the stop less 0.5 s; hold Now Playing as
playing during the heal; the license recorder in every build, the local log only.

**As built** (player.ts `healLicense`, the hold, `traceLicense`; the rules `licenseStep`,
`isLicenseError`, `LICENSE_BACK_S` in pause-rules.ts; license-watch.ts; license-reply.ts; tested):
- **Which errors.** `MEDIA_LICENSE` at any time, and a `MEDIA_KEY` that is not the quick retry's
  (later than 3 s after a load, or the second of that song). In the queue only: a station or a
  room keeps the old path. **A refusal inside our own load** (a Play on a restored queue) was
  dropped by `onPlaybackError` and left the song paused at 0:00 with no word; it is now healed
  once the load ends (`afterLoad`, `via: playbackError:load`).
- **The hold** (`holdForHeal`): Now Playing, the tray and Discord show the song playing at the
  spot; the hushed start before the seek is not shown and does not move `lastHeardAt`. It ends at
  the first tick at the spot, on a give-up, a skip, any transport press, or after 12 s. A Play/Pause
  press during the hold means Pause: the heal stops and the song stays paused at its spot.
- **The reload** waits only until MusicKit has stopped the song (about 40 ms; looks every 20 ms,
  600 ms at most: a song still playing then is left alone), then `recoverLoad` at
  `resumeSpot(at, 0.5)`, silent until the seek lands. A song never heard starts at 0:00.
- **The Apple check runs beside the reload**, not before it (441 ms uncached in the desk test).
  Offline: the hold ends and the drop's resume is armed. A sign-in or token problem: its own
  toast. Either way `recoverLoad`'s give-up stays quiet (`player:recoverLeft`).
- **A second try (2026-12-08, his call).** On live Apple refused the license (reply `status -1003`,
  HTTP 200, the first -1003 recorded) and in the same second `/v1/me/storefront` answered 403; the
  reload right after was refused too, and a Play 4 s later played the whole song. So when the
  heal's reload fails (it throws, or its load is refused), Now Playing stays held, and
  `LICENSE_AGAIN_WAIT_MS` (5 s) later the song loads once more at the same spot
  (`player:licenseHealAgain`; `licenseStep` → `healAgain`). Skipped when the user pressed anything,
  the song changed, or the heal's Apple check found a sign-in or network problem (its own toast).
- **Twice, then three times.** Since 2026-12-08 the toast comes after the second try fails. The text
  below is the first version. The same song refused again within 30 s of its heal (`LICENSE_AGAIN_MS`): the toast at
  once (`player:licenseGaveUp`), and the first reload's sound check is cancelled
  (`recoverEpoch`), so no third load plays under the toast. A window, not "once per song": a song
  healed at its start must still heal when the next song's license fails near its end.
- **Log.** `player:licenseHeal`, `player:licenseReload {spot, waited}`, `player:healHold`,
  `player:licenseTrace` (one line per failure: the song, the spot, the output, uptime, and the
  last 6 license events, compact: `-2300 req 200 s0 e0 r780 630ms`), and MusicKit's whole error
  (`name`, `reason`, `data`: the forced refusal read `WIDEVINE_CDM_EXPIRED`, `data.status
  190121`), secrets dropped.

**Why Apple refused: the recorder** (license-watch.ts, every build, nothing sent anywhere). It
observes the license `fetch` (HTTP status, round trip, and from a clone of the reply `status`,
`errorCode`, `renew-after`; the license, the request and the headers are never read) and each key
session (`license-request` / `license-renewal` messages, key statuses, expiration). To the log file
at once: `license:refused` (an HTTP error, a nonzero code, no license), `license:failed` (a network
error; a skip's abort only to the ring), `license:keys` (a key not `usable`), `license:message` (any
message but a first request). `window.__license.trace()` reads the ring.

**Measured** (`docs/ops/checks/license-fail.mjs`, the dev app, muted; refusal → sound at the spot):

| Shape | Before (fixed 1 s wait, check first) | After |
| --- | --- | --- |
| `next` (the live case) | 1,893 ms | 757–864 ms (5 runs) |
| `start` (a play's license) | silent stop, no word | 605–838 ms |
| `--count 2` | — | the toast at once, no third load |

What is left is MusicKit's own start (the song lookup, the license, the first audio) and the seek.
Probed and ruled out: `setQueue({ startTime })` (this MusicKit, 3.2526.0, starts at 0:00 anyway).
Over AirPlay the speaker's 320 ms buffer covers part of the gap.

**Decided inside his calls (Claude, for him to see):** `MEDIA_KEY` outside the quick retry joins the
heal; the 30 s "again" window (the stall's); the hold's 12 s cap (the hush's); a Pause during the
hold pauses; the hold covers the tray and Discord too (they read the same state); `recoverLoad`
stays quiet whenever Apple health already shows a problem (all its callers, not only this heal);
the seek's looks at 20 ms (the drop resume gets them too).

**Desk test.** Run by Claude on the dev app with license-fail.mjs (the table). Left for live: on
the next real refusal, `deetsmusic diag --tag license:` and the `player:licenseTrace` line give
Apple's reason; the song must go on with no toast.

### Let go after a pause (2026-11-03)
> **Part:** built · 2026-11-03

**The report.** A user without a Family plan said that DeetsMusic, open and paused, stopped the
music on their iPhone. The installed app's log showed the cause: while a song is paused, its DRM
key session stays open, and the browser renews the license every `renew-after` s (780). One run
held a pause for about 1 h 45 min with nine `license:message … license-renewal` lines, 780 s apart.
A renewal is a request to `acquireWebPlaybackLicense`, the call Apple's one-stream limit counts.
A plain launch with nothing played opens no key session (`warmPlayer` makes an empty
`MediaKeys` only), so it sends no renewal.

**His calls (2026-11-03):** let go after 10 minutes, as a setting; and release before ANY renewal:
at the setting's minutes, or 30 s before the next renewal if that comes first.

**As built** (player.ts § Let go after a pause; the rule `releaseAt` / `nextRenewalAt` in
`src/idle-release.ts`, tested; license-watch.ts keeps each open session's last license message
and the last `renew-after`):
- **The release** is MusicKit's `stop()`, then `clearQueue()`. On the dev app (2026-11-03) the
  stop alone closed the key session (`keys: released`, then `closed`). The model keeps the song;
  the spot goes to `resumeAt` (over 3 s in). MusicKit then holds no song, the state a restored
  launch has: Play loads at the spot (`loadAndResumeAt`, silent until it gets there), Next and
  Previous move the model (`skipWhileIdle`), and Now Playing shows the song at its spot. The
  release holds `loadingContext`, so the end-of-list handlers do not read the stop as a song end.
- **A station** is tuned in again on Play (`releasedStation`; any new context clears it). **A
  room** reloads through its own play: `roomResumeAt` re-feeds an empty MusicKit. A room on a
  station is left alone, because the feeder's MusicKit holds the station queue (ROOMS.md §21.8).
- **Late timers.** WebView2 slows a hidden window's timers, and a Mac's App Nap does the same. So
  the due time is checked again on `focus` and `visibilitychange`, and a renewal seen while armed
  releases at once (`player:renewWhilePaused`, a warning: the timer came late).
- **A Mac.** FairPlay (the OS layer design, §2, on the `macos-support` branch) may name no `renew-after`; then the
  minutes alone decide. The Mac media session must keep the song through a release, which favors
  `MPNowPlayingInfoCenter` over WKWebView's own session. On Windows the overlay and the media keys
  come from our state (`smtc.rs`, on `macos-support` `os/windows/media_session.rs`), so a release
  does not touch them.
- **The setting:** Settings › Playback › *Let go of Apple after a pause*, 5 / **10** / 30 min /
  Never (`releaseAfterPause`, minutes, 0 = Never). A rule key, so a rule can set it (for
  example Never while AirPlay plays).
- **Log lines:** `player:releaseArmed` (`inS`, `minutes`, `renewalInS`), `player:released` (`why`:
  timer, wake, renewal or setting; `mode`, `at`, `pausedS`, `late`), `player:releaseOff`,
  `player:releaseFailed`, `player:releasedStationPlay`.

**Desk test.**
1. Play a song, pause it at about 1:00. `player:releaseArmed` shows `inS` under 600 and a
   `renewalInS` about 30 s above it.
2. Set the row to 5 min while paused: a new `player:releaseArmed` (`why: "setting"`).
3. After the release: `player:released`, and `__license.trace()` ends with `keys released` and
   `closed`. No `license-renewal` follows. Now Playing still shows the song, paused, at its spot.
4. Play: the song plays from the spot, not from 0:00.
5. Release again, then press Next: the next song shows, paused, and Play starts it.
6. A station: pause, release, Play: the station plays again.
7. Never: pause for 15 min; no `player:releaseArmed`, and a `license-renewal` comes as before.
8. His test: pause on the PC, play on an iPhone on the same Apple ID (not a Family member's ID),
   wait 13 min. The iPhone plays on.

Passed 2026-11-04 (his word; steps 1 to 4 ran 2026-11-03).

### End stall (2026-10-18)
> **Part:** built · 2026-10-18

**The report.** On live, 2026-10-18 16:18, "Flower In A Hurricane" (225 s, from the Library) reached
225 of 225 s and sat in MusicKit's `waiting` for 28 s, still "now playing", until a Next press.
No error, no `ended`, no line in the log. A Play Next insert ("Pillow Fight") and two dead-id
reconciles came early in the song. Why nothing healed it: `midStallArms` skips a song's last 2 s,
the end-of-song heal needs `ended`, and the song-change check needs the song to change.

**Reproduced** (`license-fail.mjs next --hold 30`, the dev app): MusicKit asks for the next song's
license ~15 s before the end. Held unanswered, the song reaches its end and sits in `waiting` with
the old song still now playing, silent, with no error — the live picture, line for line. The
next song's audio was already buffered; only the license was missing. Not proven for the live
case (the installed app had no recorder); the lines below will say next time. Also found:
- **A reload cannot get out of it.** `m.stop()` waits for the license request that is still out:
  a recovery load started during the hold sat for 64 s and ran only when the request was let
  through. So a heal that reloads (the mid-stall's way) hangs with the stall.
- **Cutting the request does.** Failed as a network error at 5 s (`--cut 5`), MusicKit asked again
  at the song change and went straight on: no `waiting` at all. At a play's start, it asked again
  at once and played 1.3 s after the cut.
- On live the Next press played at once; in the repro a Next during the hold sat in `loading` (the
  next song waits on the same request). So the live stall may have had another cause; the lines
  below tell the two apart.

**Built (logs, every build):**
- `license:slow {type}`: a license or song lookup out for 5 s (license-watch.ts tracks every
  playback request in flight: the lookup, the license, the audio; kinds and times only).
- `license:lookup`: a song lookup answered with an HTTP error.
- `player:endStall` (3 s into a buffer in a song's last 2 s, a song queued after it; the rule
  `endStallArms` in pause-rules.ts, tested): what is still out (`out: ["license 17712ms"]`), the last
  license events, MusicKit's position and next item against the model's next, the `<audio>`
  elements (paused, readyState, networkState, seconds buffered ahead), the output.
  `player:endStallEnd {s, how}`: how long, and how it ended (played, songChange, press:next).

**His calls (2026-10-18):** cut a hung license request at 5 s (the recorder may act now); reload
the next song after 8 s when an end stall has nothing out.

**As built:**
- **The cut** (license-watch.ts `cutLicense`): a license request still out after 5 s fails, for
  MusicKit, as `TypeError: Failed to fetch`, and the request is aborted (`license:cut`). The retry
  after a cut is cut at 15 s, once (his call, the same evening); the one after that is never cut,
  so a slow network cannot loop (`cutAfterMs` in license-reply.ts, tested; an answered request
  starts it over). A request the 5 s cut does not cover gets `license:slow`. With MusicKit's own
  signal and no `AbortSignal.any`, no cut.
- **The heal** (player.ts `healEndStall`; the rule `endStallStep`, tested): 8 s into an end stall,
  nothing out → the model moves to the next song (`jumpToNextFed`) and `recoverLoad` loads it
  (`player:endStallHeal`); a license or lookup out → `player:endStallWait`; a user pause, a room, a
  station, a load or heal in flight → nothing.

**Measured** (license-fail.mjs on the dev app, the app's own cut, the script holding 30 s):

| Case | Before | After |
| --- | --- | --- |
| The next song's license hangs (`next --hold 30`) | silent at the end until it returns | cut at 5 s; the next song played at the change, no `waiting` |
| A play's own license hangs (`start --hold 30`) | silent until it returns | cut at 5 s; playing 1.3 s later |
| The retry after a cut hangs too (`--count 2`), with no retry cut | — | MusicKit asked again at once; the retry held; ~22 s silent at the change until it returned (the song-change check's reload waited for it too) |
| The same, with the 15 s retry cut | — | cut at 5 s, the retry cut at 15 s; the song change waited ~11 s, then played. The song-change check's reload met MusicKit's own retry: a `MEDIA_KEY` "session is already closed", which the quick key retry healed 1 s later |

Not forced: an end stall with nothing out (the 8 s heal). Its rule is tested; the live log will
show the first one (`player:endStall` with `out: []`, then `player:endStallHeal`).

**Decided inside his calls (Claude, for him to see):** the cut's error is the one a dropped
connection gives (`TypeError: Failed to fetch`), since MusicKit retries that and not every error;
the spared request is the one right after a cut, whenever it comes; a song lookup out also means
wait (a reload waits on it too); the heal goes through `jumpToNextFed` (Suggest Less skips
honored) and `recoverLoad` (it checks itself: silent twice, the toast).

**Desk test.** Run by Claude (the table). On live: after the next end stall, `deetsmusic diag --tag
player:endStall` and `--tag license:` say which case it was.

### A library song Apple sends with no play id (2026-09-28)

> **Part:** built · 2026-09-28 · desk test open

**What it is.** Apple sends some library songs with an empty `playParams`: no catalog id and no
play id. The copy the library points to was pulled; the usual cause is a re-release under a new
id ("Lawn" on "Re-Do" is `6811221291` in the catalog now). MusicKit takes a `playLater` of the
library id WITHOUT an error and leaves the song out. On 2026-09-28 his library had 12 such songs.
An uploaded song is not one of them: it has a play id and plays by its library id.

**His calls (2026-09-28).** Heal it with the catalog copy, early and quietly. The healed id is
play-only; the song keeps its key. The match: the title and the artist, with a hit on the same
album first, else a hit within 3 s of the length. No match: not playable, searched again after 7
days. The healed copy answers "in your library".

**As built** (`src-tauri/src/heal.rs`, schema v16 `catalog_heal`):
- **At the pull.** After every library sync (full and incremental) a background job
  (APPLE-CALLS.md) finds the songs with no catalog id and no play id that were not healed and not
  checked in 7 days, and makes one catalog search each (`"title artist"`, songs, 10 hits). At most
  50 per pass; the rest wait for the next sync. It stops at the first failed call. The result is
  one row per library id: the catalog id and `how` ("album" | "length"), or NULL and "none". The
  pass emits `catalog-heal`.
- **The match** is `pick_match`, under test (`cargo test heal`): the title and the artist equal
  after case and punctuation are ignored ("I’m" = "I'm"); an unreleased hit never counts; the same
  album wins (the closest length among them); else the closest hit within 3 s.
- **The map.** `catalog_heals` returns the healed pairs and the no-copy ids. track-store.ts loads
  it with the library and again on `catalog-heal` (`refreshHeals`). `index()` also files the
  healed catalog id under the library row, so `inLibrary` and `trackById` answer for it: Search and
  the artist page show the new copy as yours.
- **Playback.** `playId` (player.ts) is the one place every play, insert and repair takes its id.
  A song with no catalog id plays its healed id; a no-copy song plays nothing (the queue skips it,
  as a dead id). `describe` marks a descriptor as a library song only when its id is the library id.
- **The backstop.** After every insert (`insertWithRetry`), the ids MusicKit does not hold are
  logged (`player:insertDropped`). A library id among them is healed at once
  (`catalog_heal_one`, once per id per session; `player:healAsked`), then the map is re-read and
  the upcoming list repaired once. This catches a song the pass has not seen yet.
- **A click.** `playTracks` drops no-copy songs from the list, as it drops unreleased ones, so a
  click on one starts the next song that plays. With nothing left, the "no longer offers" toast.
- **The row.** A no-copy song's Library row wears the unreleased dim (`is-unreleased`,
  `aria-disabled`) with the hint "Apple Music has no copy of this song now. DeetsMusic looks again
  in 7 days".

The key stays the library id (`track_key`), so plays, ♥, pins and Diary notes stay on the row.
Nothing is written to the Apple library.

**Desk test.** Restart the dev runner (Rust changed). Wait for the startup sync, then read the log:
one `catalog heal: … healed, … with no copy` line, and one line per song ("Lawn" → `6811221291
(album)`). Then: (1) play "Lawn" from the Library: it plays; (2) play the Library with Lawn far
ahead and pass three song changes: no `player:misalign`; (3) Search "Lawn CHRIS CASEY": the "Re-Do"
hit shows as in your library; (4) a no-copy song, if any: its row is dimmed with the hint, and a
click on it plays the next song.

**Claude's run on the dev app, 2026-09-28.** The startup full sync brought Lawn, "Mom + Pop" and
"Fell In Love" back WITH a catalog id: Apple repaired those records itself. The heal pass checked
the 9 left and found no copy for any (hand searches agree: they are gone from the catalog). Seen:
the Songs view dims "Melanin" with the hint; a click on "He's a Pirate" queued the list without
"Curry Rice"; the whole Library queue held 3,957 of 3,966 songs; 3 song changes on the short list
and 5 on the Library passed with no `misalign`, no repair and no `deadNext`. Found: Apple's new
catalog ids for Lawn and "Mom + Pop" (`6783958184`, `6783958627`) are NOT_FOUND in MusicKit; the
old dead-id path banked them, and Lawn played by its library id, which now has a play id. Not
reached: the healed-id path (no song needed it after Apple's repair), the "in your library" answer,
and the retries (a failed song change cannot be forced).

### Which song failed, and a dropped song with no copy (2026-09-29)

> **Part:** built · 2026-09-29 · desk test open (live only)

Two fixes read from the code, not from a trace:
1. **A `mediaPlaybackError` "currently unavailable" banked the wrong song.** `onPlaybackError`
   called `healDeadNext`, which banks `peekNext()`. When MusicKit had already advanced into the
   failed song, the model followed it, so `peekNext()` was the song AFTER the failed one: a live
   song, skipped for 7 days. Now, when MusicKit's `nowPlayingItem` is the model's `current` and
   that song never made sound (`heardEntry`, the end-of-song heal's rule), the current song is
   banked (`healDeadNext(…, failed)`); the jump still goes to the first live upcoming song. A
   current that made sound is the old song still on screen: the next one is banked, as before.
   `player:deadNext` carries `current: true|false`.
2. **A dropped library id with no copy was fed again forever.** `noteDropped` asks
   `catalog_heal_one`; when the answer is "no copy" (`null`, not a failed call) the id goes into
   `deadIds` for the session (not on disk: the heal pass looks again in 7 days).
   `player:healAsked` carries `banked`.

**Desk test (live only; a failure cannot be forced).** After the next `player:playbackError`
with "unavailable": the `player:deadNext` line's `id` is the song that did not play, and the
song after it plays. After the next `player:insertDropped` of an `i.` id: `player:healAsked`
with `banked: 1` when there is no copy, and no second `insertDropped` of that id this session.

### Restricted songs (2026-11-16)

> **Part:** built · 2026-11-16 · desk test passed 2026-11-16 on a faked refusal (Claude); a real restricted Apple ID is his hand test

A live ticket (`hGjdjlE2I7PE1C5-`, v1.4.2): "won't play E-rated songs, and sometimes skips
several tracks". The log tail showed every failure as MusicKit's `CONTENT_RESTRICTED: Content
restricted`: the Apple ID does not allow explicit content (Screen Time, a child account). The app
cannot change that. What was wrong was ours: the toast said only "Couldn't play", each click ran
a health and token check that cannot fix it, and the end-of-song heal took the song for a dead
one, jumped, hit the next restricted song and stopped with no word.

Now (`isRestricted` in `pause-rules.ts`, pure, with a test):
- **Every failed load** with that error gives one notice (`restrictedNotice`, at most one per
  8 s): "Your Apple ID doesn't allow explicit songs. Turn on explicit content in your Apple
  account settings, then try again." `player:restricted` in the diag ring.
- **A play click** (`playTracks`) skips `recoverFromFailure` and the "Couldn't play" toast. The
  Keep Queue drop does the same. The clicked song stays as Now: a click never skips on its own.
- **An auto-advance** (a `mediaPlaybackError`, or the end-of-song heal) moves on past restricted
  songs to the next one the Apple ID allows (`loadPastRestricted`, at most 10 in a row,
  `player:restrictedSkip`). A restricted song is never banked as dead: it is live, only not for
  this account.

*Desk test.* Turn explicit content off for the Apple ID (Screen Time › Content & Privacy ›
Music, or the family's Ask setting). Click an explicit song: one notice with the new text, no
"Couldn't play", no `apple` health line in the log. Play a list with two explicit songs in a row
after a clean one: at the clean song's end, both are skipped (a `player:deadNext` with
`bank: false` for the first, a `player:restrictedSkip` for the second), the next clean song
plays, and one notice shows. Turn explicit content on again: the same songs play.

*As run 2026-11-16 (Claude, the dev app).* His Apple ID allows explicit songs, so
[checks/restricted-fake.js](../ops/checks/restricted-fake.js) made MusicKit refuse three songs of
*Rye Lane (Original Score)* with `CONTENT_RESTRICTED`, on a load and on its own advance. Passed:
- **A click** (`deetsmusic play` on "Mouths", the agent's path into `playTracks`): one notice
  with the new text, no "Couldn't play", no Apple health or token line in the log, "Mouths"
  stays as Now and nothing skips. The second `player:restricted` (via `play`) was held back by
  the 8 s gap.
- **An auto-advance** (song 1 sought to 97 %): MusicKit's error on "Mouths" (2) gave
  `player:deadNext` with `bank: false`, the heal's load of song 3 was refused and skipped
  (`player:restrictedSkip n 1`), and "Traffic Lights" (4) played. One notice.
- **Allowed again** (the hook off): "Mouths" and song 3 each played from a click; neither was
  banked as dead.
Not covered: a real Apple ID with explicit content off (his hand test), and MusicKit's own
error shape on such an account (the fake throws `Error("CONTENT_RESTRICTED: …")` with
`errorCode`; the live report's log showed that message, not the object's other fields).

### The real restriction flag (2026-11-22)

> **Part:** built · 2026-11-22 (his "yes, build it") · desk test open · the DeetsSupport deploy is his go, before 1.5.1

A second live ticket (`oFvg2W4a_Vtttdgn`, 2026-11-22, web): "unable to play songs marked as
explicit despite no restrictions". The account has no restrictions, and Apple Music plays the
same songs. **The cause above was wrong for most users: MusicKit guesses, and Apple is not asked.**

**What MusicKit does** (read in the live `musickit.js` v3, 2026-11-22):
- The flag is `restrictedEnabled`, kept in storage as `itre`. Only Apple's sign-in window
  (`authorize()`) gives the real value, as `{restricted, userToken, cid}`. `/v1/me/account`
  gives only the storefront and the subscription state.
- Our two sign-in pages call `authorize()` and send back only the token. The app puts the bare
  token in (`injectUserToken`, player.ts). So `itre` is never saved.
- With a token and no `itre`, MusicKit takes the storefront: **br, ch, gt, hu, id, in, it, kr,
  la, lt, my, ru, sg, tr** read as restricted; any other storefront as unknown (not restricted).
- `setQueue` then sets `queue.isRestricted`, which removes every explicit song and publishes
  `CONTENT_RESTRICTED: Content restricted` itself. This is the message both tickets showed.
- So a user in those 14 storefronts cannot play explicit songs in DeetsMusic. A really restricted
  account in another storefront is not blocked by MusicKit (Apple's server code 3082 may still
  block it; not known).

**His calls (2026-11-22).**
1. **The real flag at sign-in (Route A).** No override to `false`: a parent's limit must hold.
2. **Affected users sign in again**, asked by the update card for 1.5.1
   ([UPDATE-CARD.md](UPDATE-CARD.md) §3.23). An affected user: the storefront is one of the 14,
   and no flag is saved.
3. **Audience gate in the notes** (UPDATE-CARD.md §3.23): the card opens for 1.5.1 only for
   affected users, and a later release can name another group.
4. **The user's *After an update, show* stays in force.** For an affected user who chose
   *Updates panel* or *Nothing*, or who closes the card without signing in, the restricted
   notice gets a **Sign in** button.

**The build, per repo.**
- **DeetsSupport** (`src/signin.js`): after `authorize()`, add `&itre=1` or `&itre=0` from
  `music.restrictedEnabled` to the `auth` link. An old app ignores the key (`handle_link`'s
  `_ => {}`). Deploy it **before** the 1.5.1 release: the app uses the hosted page when the
  worker answers. The deploy is his go; this worker holds no sockets.
- **The app, Rust** (`apple.rs`): `handle_link` reads `itre`; the loopback page posts it to
  `/callback` too. It is saved beside the token with `safe_file::write_atomic`, and a new
  sign-in with no `itre` (an old hosted page) clears the old value. A command returns it with
  the token.
- **The app, front end** (`player.ts`): `injectUserToken` sets `music.restrictedEnabled` to the
  saved value when one exists (MusicKit's setter is `overrideRestrictEnabled`, so the storefront
  guess no longer runs). No saved value: nothing is set, MusicKit's guess stays.
- **The notice** (`restrictedNotice`): an affected user gets "Apple Music needs you to sign in
  again before explicit songs can play." with a **Sign in** button (`connect()`, apple.ts). With
  a saved flag of 1, the text above stays. A new row in TOASTS.md §5.
- **Log:** `apple:restrictFlag {saved, value}` at sign-in; `player:restrictFlag {applied,
  value, storefront}` at the token's injection.

**As built (2026-11-22).**
- `restrict-rules.ts` (pure, `tests/restrict-rules.test.ts`): `GUESSED_RESTRICTED` (MusicKit's
  14) and `needsSignIn({flag, storefront})`: no saved flag and one of the 14.
- Rust (`apple.rs`): `parse_itre`, `save_restrict_flag` (in `accept_token`, before
  `user-token-changed`), `restrict-flag.txt` beside `user-token.txt`, `load_restrict_flag` at
  setup (lib.rs), cleared by `apple_disconnect`. `apple_restrict_state` (async) returns
  `{flag, storefront}`; the storefront is `cached_storefront`, through `db_thread::run`.
- `player.ts` `applyRestrictFlag` runs in `injectUserToken`: `music.restrictedEnabled = flag ??
  undefined` (`undefined` gives MusicKit's guess back). With no cached storefront it takes
  MusicKit's `storefrontCountryCode`.
- The notice: `needsSignIn(restrict)` picks the sign-in text and its button (TOASTS.md §5).
- `web/handlers.ts` and `demo/handlers.ts` answer `apple_restrict_state`.

*Desk test.* Dev app, signed in, no `restrict-flag.txt` in the dev data folder:
1. In SQLite, set `meta.storefront` to `in`, then restart: the log has `player:restrictFlag`
   with `applied: false, storefront: "in"`. Play an explicit song: the sign-in notice with
   **Sign in**.
2. Press **Sign in** (with the hosted page deployed, or the local page): the log has
   `apple:restrictFlag saved=true value=0`; `restrict-flag.txt` reads `0`; the explicit song
   plays.
3. Put `meta.storefront` back to `us`.
4. His Apple ID with explicit content off (Screen Time › Content & Privacy › Music), signed in
   again: the flag is `1`, and an explicit song gives the first notice text.

*As run 2026-11-22 (Claude, the dev app, the CLI on port 47826 and webview-eval).* HUMBLE. by
Kendrick Lamar: `song:1440881684` (explicit) and `song:1440882165` (clean). `meta.storefront` was
set with a WMI-started Python (the app runs outside the Claude package) and put back to `us`.
Apple's sign-in window was not used: the app's local page was started (`apple_begin_auth`,
`local: true`), its nonce read, and `/callback` posted with the dev token and an `itre` value;
one hosted sign-in was finished by the `deetsmusic-dev://auth?…&itre=0` deep link. Passed:
- `us`, no flag: `player:restrictFlag {applied: false, storefront: "us"}`; the explicit song plays.
- `in`, no flag, `music.restrictedEnabled = true` (MusicKit's own `setQueue` path, the one its
  guess takes; its store object is not reachable from the page, so its storefront could not be
  changed): `Content restricted`, the sign-in notice with **Sign in**, nothing skipped.
- `/callback` with `itre=0`: `apple:restrictFlag saved=true value=0`, `restrict-flag.txt` = `0`,
  MusicKit's flag `false` after `user-token-changed`, the explicit song plays with `in`.
- `itre=1`: MusicKit's flag `true`; the explicit song is refused with the first notice text and
  no button. (A play of the song already current only restarts it: MusicKit sets no new queue.)
- A restart: `apple_restrict_state` reads `flag: true` (`load_restrict_flag`).
- A sign-in with no `itre`: `saved=false value=unknown`; the file is deleted; the flag is `null`.
- The deep link: `itre=0` saved from the link (`handle_link`).
Not covered: MusicKit's storefront guess itself (read in musickit.js v3, not driven), and a real
restricted Apple ID (step 4, his hand).

> **Superseded 2026-12-02** by § Explicit songs lifted: the saved flag no longer reaches MusicKit.

### Explicit songs lifted (2026-12-02)

> **Part:** built · 2026-12-02 (his call: "Let's lift everything") · desk test open · not released

A third live ticket (`s1cMz4u2FjoUhSFr`, 1.5.1, app report): a user in Switzerland (`ch`, one of
the 14) still could not play explicit songs after the update. The user replied that they signed in
again and it still failed. The live hosted page does send `itre` (DeetsSupport `dc4fd73`), and
`authorize()` always resolves a real `restricted` boolean, so Apple's sign-in said 1 for this
account, or something else blocks it. The report's log tail (79 lines) had no flag line.

**His call:** lift every block the app controls. A parent's limit no longer holds in DeetsMusic
through MusicKit (this reverses call 1 of 2026-11-22).

- `applyRestrictFlag` (player.ts) sets `music.restrictedEnabled = false` with every token. The
  setter locks it (`overrideRestrictEnabled`), so neither the storefront guess nor a saved flag of
  1 makes `setQueue` drop explicit songs.
- Rust still saves `itre` at sign-in (`restrict-flag.txt`). It is only logged:
  `player:restrictFlag {applied: false, appleSaid, storefront, guessed}`.
- If Apple's server refuses a song itself, the load still fails with `CONTENT_RESTRICTED`, and
  the restricted notice (the first text, § Restricted songs) says so. The skip-past on an
  auto-advance stays.
- Gone: the sign-in notice and its **Sign in** button, the 1.5 page's *Explicit songs* block
  (UPDATE-CARD.md §3.23), and `needsSignIn`. The `explicit-sign-in` group tests `false`, so the
  1.5.1 mark opens the card for no one. `restrict-rules.ts` keeps the 14 for the log
  (`isGuessedRestricted`).
- Not known: whether Apple's server blocks a really restricted account (code 3082). If it does
  not, a child account plays explicit songs in DeetsMusic.
- **Answered 2026-12-06 (a 1.5.3 log, release data dir):** Apple's server blocks it. Both sign-ins
  saved `itre=1` (storefront `us`, then `ca`), `player:restrictFlag {applied: false}` ran, and
  every load of album `1817186056` failed with "To play this item, go to iTunes or your mobile
  device settings and remove the explicit content restriction for Apple Music." That text is not
  in musickit.js v3: it is the server's `customerMessage`, mapped by `MKError.serverError`
  (failureType 3082 → `CONTENT_RESTRICTED`). The app cannot lift it. The user said explicit
  songs play in Apple's Windows app: that app has its own local *Content Restrictions* toggles.
  DeetsMusic plays through Apple's web service, which obeys the web player's own setting
  (music.apple.com › Settings › Parental Controls), or Screen Time, or the family organizer.
- **Other apps hit the same flag (read 2026-12-06).** gamdl #360 (2026-11, storefront `fr`, an
  adult who never set a restriction): the same server text; Apple's account info said
  `restrictions: {music: explicit}`, yet music.apple.com played the songs. Fixed by setting
  Screen Time's Music rating to Clean, then back to Explicit; the account flag then cleared.
  Cider-2 #1053 (2025, Windows): explicit songs hung; Apple's iPhone and Windows apps played
  them; fixed by turning off Content Restrictions at tv.apple.com/account/settings (it
  reset once). Cider-2 #2282 (2026-11, `us`): Cider read the account as `restricted: true,
  rating: CLEAN` while the web and Android apps played; open. So the flag can be on an Apple
  account its owner never set, and Apple's own apps may not obey it. Re-saving the setting
  clears it.

*Desk test.* Dev app, signed in:
1. Set `meta.storefront` to `ch`, write `1` to `restrict-flag.txt`, restart. The log has
   `player:restrictFlag {applied: false, appleSaid: true, storefront: "ch", guessed: true}`.
   In DevTools, `MusicKit.getInstance().restrictedEnabled` is `false`.
2. Play HUMBLE. (`song:1440881684`, explicit): it plays. No notice.
3. Put `meta.storefront` back to `us` and delete `restrict-flag.txt`.
4. His Apple ID with explicit content off (Screen Time), signed in again: does the explicit song
   play, or does Apple's server refuse it? Either way, write the answer here.

*As run 2026-12-02 (Claude, the dev app on bridge 47825, `webview-eval`).* The Swiss user's case
(Apple's sign-in said 1) was driven through a real hosted sign-in, not a file edit:
`apple_begin_auth`, then the `deetsmusic-dev://auth?n=…&mut=…&itre=1` link. Passed:
- Before the sign-in, no flag, `us`: MusicKit's `restrictedEnabled` is `false` (1.5.1 left it
  `undefined`), `player:restrictFlag {applied: false, appleSaid: null, guessed: false}`.
- After `itre=1`: `apple:restrictFlag saved=true value=1`; `apple_restrict_state` reads
  `flag: true`; MusicKit's flag stays `false`; `player:restrictFlag {appleSaid: true}`.
- HUMBLE. (`song:1440881684`, `contentRating: explicit`) played: state playing at 9 s,
  `queue.isRestricted` `false`, no `player:restricted` line, no notice.
- Put back: a sign-in link with no `itre` gave `saved=false value=unknown`, no
  `restrict-flag.txt`, `flag: null`.
Not driven: the storefront guess with `ch` (MusicKit's storekit object is not reachable from the
page, as on 2026-11-22). By the getter in musickit.js v3, it guesses only while its flag is not a
boolean, and the locked `false` is a boolean. Step 4 stays his.

## Shuffle and unshuffle (2026-10-12)

> **Part:** built · 2026-10-12 · desk test open (§Desk test below)

Shuffling is the model's alone: MusicKit's own `shuffleMode` is never set. The shuffle is a
Fisher–Yates permutation (`shuffleInPlace`): every song once per lap, a uniform order, no
spread by artist. The mode is `shuffleStays` (the button is a mode) and `shuffleMode` (it is
on), both in the settings store; `isShuffleOn` reads them together.

**Three ways in.** (1) **A list's Shuffle** — the hero's Play / Shuffle row, the Shuffle row
of every album and playlist menu, the Compass's *Shuffle "…"*, a pin's On Click, the idle
press's rule *Play the library shuffled*: all go through `player.shuffledPlay`. With the mode
available it turns the mode on and hands the list over **in its order, from a random song**;
`setContext(…, shuffle = true)` then shuffles the rest. So `plan` keeps the list's order, and
unshuffle can bring it back. (With *Shuffle button stays on* off there is no mode and no
unshuffle: a shuffled copy plays from its top, as before.) Play while the mode is on also
starts at a random song (`shuffledStart`), as Apple does. (2) **A click on one song while the
mode is on** — the clicked song first, then **every other song of its list** shuffled (his
call 3A, 2026-10-12: a click on song 7 of 10 plays all ten, not 8–10 only). There is no parked
lookback then; Previous walks the heard trail. The alternative, the song and the songs after
it, is FUTURE-SETTINGS §5c. (3) **The Shuffle square** turned on mid-list — the one-shot
`shuffleUpcoming`: manual picks per `shuffleManual`, the auto tail shuffled, MusicKit's window
reconciled gaplessly.

**Unshuffle** (his call 1A, 2026-10-12): a press that turns the mode off — the square, the
agent's `shuffle-off` — makes Up Next **the list's songs after the playing one, in the list's
order**, songs already heard this lap included (Apple's answer: the album goes on from here as
written). The songs above it in the list park as the Previous lookback, minus the heard
trail, exactly as a click does. Manual picks stay on top in their order. `current` never
moves; `reconcileUpcoming` re-feeds MusicKit. `queue.unshuffle` returns false and changes
nothing when the playing song is not in the plan (a manual pick, a station, a restored session
whose blob was v1). The row **Settings › Playback › Shuffle off plays** (`shuffleOff`: *In
order* / *As shuffled*) keeps the 2026-09-15 answer available: *As shuffled* leaves Up Next as
it is, Spotify's way. A rule's *Turn shuffle off* is not a press: it sets the mode and leaves
the order (RULEZ.md §10.1 says a rule's mode change is not a press). In a room every queue
edit is the room's: no unshuffle.

**The plan survives a restart.** The queue blob is v2: `plan` rides with the three zones, so
unshuffle and a Repeat-all lap keep the list's order after a relaunch. A v1 blob still
restores, with no plan (then unshuffle is a no-op until the next list is clicked).

**The square's glyph** (his call, 2026-10-12): one glyph, the crossed arrows, in both states.
The filled square says the mode is on (the 2026-09-16 shape signal), and the cross-the-wires
run answers each press. A double helix for "on" was drawn from his sketch and tried the same
day: at the square's 14 px it read as a blur, so he dropped it.

Log lines: `player:unshuffle {ok, before, up}`; `player:shuffle` as before.

### Desk test — shuffle and unshuffle

1. Open an album of 10+ songs. Press its **Shuffle**. Expect: a random song plays, the square
   fills (the arrows stay), Up Next holds every other song of the album in a random order.
2. Press the square. Expect: the fill goes, the wires cross once; Up Next is the album's songs after the
   playing one, in album order; Previous (the ‹ button) walks the songs above it in album
   order, then the songs heard.
3. With the mode on, click song 7 of the album. Expect: song 7 plays; Up Next holds the other
   nine, shuffled.
4. Turn the mode on mid-album, Play Next a song, press the square off. Expect: the picked song
   stays first, the album's rest follows in order.
5. Settings › Playback › Shuffle off plays = *As shuffled*. Press the square off. Expect: Up
   Next does not move. The square's hint reads *Press again to turn it off*.
6. Quit the app with the mode on, relaunch, press the square off. Expect: the album in order
   (the plan came back with the blob).

## The end of a list (2026-09-29)

> **Part:** built · 2026-09-29 · desk test open

**Before.** A list that ended with Repeat off left the model empty (`maybeFinishQueue` →
`player:queueEnd` → `queue.advance()`). A Play then reached `playPause`'s last branch and
started the whole library from "A".

**His calls (2026-09-29).**
- **On (default): autoplay.** A temporary web plays: from the album that ended, or, for any
  other list (a playlist, the library), from the last song played. It is deleted after 1 day.
  PLAYLIST-WEB.md §12 has the web.
- **Off: a record that has ended.** The list is loaded again at its first song, PAUSED.
- Settings › Playback › **Play a web when a list ends** (`listEndWeb`).
- Nothing starts in a listening room or a station.

**As built** (`player.ts`):
- `maybeFinishQueue`'s queue-end branch keeps the finished list (`finishedList`: the plan; after
  a restart, with no plan, the heard songs that share the last song's context), advances as
  before, then calls `afterListEnd`.
- `afterListEnd` returns at once in a room, after a station break-out (`resumeStation`: the
  station returns, `maybeResumeStation`), or outside queue mode. Otherwise, in BOTH cases, it
  sets the list again at its first song (`queue.setContext(list, 0, shuffle mode)`) and feeds it
  to MusicKit paused (`loadFromModel(m, false, { stopFirst: true })`, as Stop Station does). So
  the model is never empty after an end, and Play never reaches the library branch.
- Why feed MusicKit, not the model only: MusicKit sits in `ended` with no song while the model
  has Up Next again. That is the exact shape `onEndedWithoutItem` heals, and its dry-window path
  would advance and PLAY. `cueingListEnd` closes that heal until the paused load is in.
- With `listEndWeb` on, the hook web.ts registered (`onListEnd`, from `initTitleWeb`) builds the
  web. It plays only while `stillIdle()`: the paused first song is still `current`, no load came
  after, nothing plays, no room, no station. A Play or a click during the build wins.
- Log: `player:listEnd {n, ctx, web}` at the end; `player:listEnd {web: "none", idle}` when no
  web played. web.ts writes `web:listEnd`.

**Desk test.** `npm run dev:app`.
1. Repeat off. Play a short album from the Library; `control seek 97` on each song (or pick the
   last song). At the end: the log shows `player:queueEnd`, then `player:listEnd {web: true}`.
   Now Playing shows the album's first song, paused, for a few seconds; then a web plays and the
   toast reads "Playing “<Album> … Web”, a web from what just ended". The Queue card shows the
   web; no song of the album is in it. The Playlists card has the web with "Expires <tomorrow>".
2. Settings › Playback › Play a web when a list ends: Off. Repeat step 1: the album's first song
   waits, paused, at 0:00, with the album in Up Next. Press Play: the album plays from song 1,
   not the library.
3. On again. Play a playlist to its end: the web's seed is the last song (`web:listEnd {fire:
   "song"}`).
4. At the end of a list, press Play before the web arrives: the list plays from its start, and
   the log shows `web:listEnd {skip: "user acted"}`; nothing replaces it.
5. Queue a station after a list (Add to Queue on a station): at the end the station plays, no web.
6. Sleep timer "at the end of the queue", then let the list end: no web (`web:listEnd {skip:
   "sleep"}`), the list waits paused.

## Restore across sessions (2026-09-12)

`src/queue-persist.ts`. The three zones are saved as **one JSON blob** in the cache db's
`meta` table (`queue_state`, Rust `queue_state_get/set`) — debounced 500 ms on every
`onQueueChange` and flushed on `beforeunload` — and read back once at launch per the
`restoreQueue` setting: **song** (default) = last session's current comes back as the
model's `current`, so Now Playing shows it *paused* with its cover, Up Next and the
Previous chain intact; **queue** = the song is parked at the head of upcoming and Now
Playing stays idle (the placeholder cover); **off** = start empty (still written).
`queue.restore` deliberately does NOT go through `setCurrent`: restoring is not playing,
so `played` flags and the play log stay as saved. **Nothing is fed to MusicKit at
launch** — the first Play (`playPause` with no MusicKit item but a model current →
`loadFromModel`; with only upcoming → `jumpToUpcoming(0)`) or any click loads through the
normal path, so windowing and model-follow gain no new cases. Radio mode has no plan to
restore; a station is not remembered. Names and art resolve through the track store (the
durable `seen` rows cover catalog-only songs), and Now Playing repaints once the store's
first load lands.

### Next and Previous before the first Play (2026-09-28)

**The bug.** After a restore (above), or after a network drop destroyed MusicKit's player,
the model has a song and MusicKit has none. Play handled that state; Next and Previous did
not. They asked MusicKit to skip, MusicKit had nothing, and nothing happened: no sound, no new
title, no message. Every Next reached it (the Now Playing button, the tray panel, the media
keys through `np-bus.ts`, the Compass, the agent, a Rulez action), and it was the default
state of every launch (`restoreQueue: "song"`). Found by the shots runner (SHOTS.md §5b); the
live log had one on 2026-09-26, 4.2 s after launch.

**The fix, his call (2026-09-28): stay paused, as Apple Music does.** `skipWhileIdle` in
`player.ts` runs before the MusicKit skip, only in queue mode, with no song in MusicKit and
none loading. The rule is `src/idle-skip.ts` (tests/idle-skip.test.ts):
- **Next:** the next song in Up Next becomes Now Playing, paused, at 0:00. At the end, with
  repeat all, a new lap starts first (`refillFromPlan`); otherwise nothing moves.
- **Previous:** past 3 s of a saved spot (an update restart or a drop), the song stays and the
  spot goes, so Play starts it from the top — MusicKit's own Previous line. Otherwise the song
  before becomes Now Playing, paused.
- A saved spot is cleared on any move. No play intent fires (Ocean's swell stays still); the
  `transport` event does (a Rulez skip rule still sees it). A paused skip is not a play: the
  skipped song joins the back-chain unplayed, so Recently played and the play log are
  unchanged. `diag`: `player:idleSkip {way, step, spot}`.
- The first Play then loads the model's current through the normal path above.

**Desk test.** Checked in the demo with the shots runner (fresh load → Next → Next → Previous →
Play: the titles step, the button stays Play until Play, then the right song plays). His test in
the app: quit with a song paused and songs in Up Next; start the app; press Next (the button,
then the keyboard media key): the next song shows, paused, at 0:00. Previous goes back. Play
plays the song on screen.

## The session play log (the Previous chain's honest twin)

> **2026-09-15: the History card no longer reads this log.** It reads the durable
> `play_events` table, so it survives a restart ([NEXT-VERSION §16](../archive/NEXT-VERSION.md)). The
> session log below still exists and is still append-only; nothing renders it today.

`history[]` serves **Previous** — it's deduped and mutated (setContext rebuilds, `previous()`
pops), so it can't honestly answer "what did I listen to?". For that, `queue.ts` keeps a
separate **append-only play log** (`getPlayLog()`, capped at `PLAY_LOG_CAP = 200`,
session-scoped): an entry is logged (as a copy) the moment a song **stops being current**
— in `pushHistory` (advance/jump) and in `setContext` (the outgoing song). Repeats are
real: a song heard three times appears three times, and re-queueing a song from History
never removes its earlier rows — the window dedup in `loadFromModel` handles playback
correctness; the log is display-only.

The **History card** (`history-card.ts`) keeps that shape over the durable rows: hero block
(most recent, mirrors the Qcard's Now Playing) + "Previously" list, newest first.
Right-click → Play Now / Play Next / Add to Queue via the handle-level ops
(`playContext` / `enqueueNext` / `enqueueLater`), stamped `context: "history"`. Row
markup/resolution is shared with the Qcard via `queue-rows.ts`.

**A click plays from that row (2026-10-12, his calls).** A plain click or Enter on a row (or
the hero) calls `playContext(view, i)`: that play starts, and every row below it follows,
older first, in the order the card shows them — the history played backwards. The list is
the whole held view (up to 200 plays, not only the 50 drawn), with repeats and skipped plays
kept, so the queue is the list you see. The rows above the click are the lookback, so
Previous climbs back up the card. A click on the hero (often the song playing now) follows
the same rule. Ctrl / Shift still pick. The songs you hear this way write new plays, which
land on top of the card; the queue is a copy taken at the click, so it does not move.

*Desk test.* (1) Play three or four songs, then click the third History row: it plays, and
the Queue's Up Next is the rows below it, in card order. (2) Press Previous a few times: first
the song you heard before the click (the usual Previous rule), then the rows above the
clicked one. (3) Ctrl+click two rows: they are picked, nothing plays.
(4) Drag a row onto a playlist: it is added, nothing plays. (5) Click the + on a row: the
song is added to the library, nothing plays. (6) Arrow to a row, press Enter: it plays.

**What it reads.** `play_events_since(now − 14 days)` at mount (one SQLite call, no Apple
calls), newest first, 200 rows held. After that, **every write to the log re-reads the last
two hours** (`onPlayEvent` in `stats.ts`, fired when `record_event_start` and
`record_event_end` land): a start puts a new row on top, and a finalize turns the row above
it into a skip mark. **Names** come from the track store, not from the event row — a played
track that is not in your library is materialized as a `seen` row, and those load into the
store at launch for exactly this (`track-store.ts` `loadTracks`). **Each row** carries the
clock time on the right, and the Next glyph when the song was cut short (hint: *You skipped
this one*). Settings › Playback › **Show the day in History** (default off) adds Today /
Yesterday / the date to the row's own subtitle line — never as a divider, so the card keeps
its shape.

---

## The bug this design fixed (so we don't regress)

**Symptom:** clicking the same song repeatedly (or re-playing any row from a list you'd
already played from) played a *different* song after the first click.

**Cause:** the old `setContext` was **append-only** — it pushed the old current *and*
re-seeded the entire pre-click lookback into `history` on every call. Re-clicking stacked
duplicate ids into the fed window; MusicKit collapsed them on `setQueue`, so
`changeToMediaAtIndex(pos)` (with an ever-growing `pos`) landed on the wrong slot. The
`__diag` `player:loadWindow` log showed `pos` climbing `2 → 5 → 8 → 11 …` on identical
clicks — the tell.

**Fix:** ephemeral-rebuild lookback in `setContext` (no accumulation) + window dedup in
`loadFromModel` (exact index regardless) + idempotent re-click guard (no rebuild at all
for the already-playing song).

---

## Quick reference

| Want to… | Look at |
|---|---|
| change Previous / lookback semantics | `setContext` in [queue.ts](../../src/queue.ts) |
| change window size / dedup / load sequence | `loadFromModel` in [player.ts](../../src/player.ts) |
| change re-click behaviour | `playContext` in [player.ts](../../src/player.ts) |
| change Repeat all (the lap) / Repeat one | `refillFromPlan` in [queue.ts](../../src/queue.ts) + `maybeFinishQueue` / `applyRepeatToMusicKit` in [player.ts](../../src/player.ts) — NEXT-VERSION §12 |
| change the shuffle mode (a context starts shuffled) / unshuffle | `setContext(…, shuffle)`, `unshuffle`, `randomIndex` in [queue.ts](../../src/queue.ts); `isShuffleOn` / `toggleShuffle` / `shuffleOff` / `shuffledPlay` in [player.ts](../../src/player.ts) — §Shuffle and unshuffle, NEXT-VERSION §14 |
| change Play Next / Add to Queue | `enqueueNext`/`enqueueLater` in [player.ts](../../src/player.ts), `*Many` in [queue.ts](../../src/queue.ts) |
| change Up Next Remove / Move | `removeFromQueue`/`moveInQueue` (+ `mkUpcomingIndex`) in [player.ts](../../src/player.ts) |
| change drag-reorder sync / re-windowing | `reconcileUpcoming` + `maybeTopUpWindow` (+ the `prevTrack` edge) in [player.ts](../../src/player.ts) |
| change the drag interaction (Qcard) | the drag block in [qcard.ts](../../src/qcard.ts) |
| change the History card / play log | [history-card.ts](../../src/history-card.ts) / `getPlayLog`+`logPlay` in [queue.ts](../../src/queue.ts) |
| change queue-row markup (Qcard + History) | [queue-rows.ts](../../src/queue-rows.ts) |
| change the right-click menu items | `menu()` in [library-card.ts](../../src/library-card.ts) (library) / the `contextmenu` handler in [qcard.ts](../../src/qcard.ts) (queue); popover in [context-menu.ts](../../src/context-menu.ts) |
| debug a wrong-song / frozen-queue issue | `__diag.dump()`; watch `player:loadWindow` `pos`, `player:desync`, `player:reclick`, `player:enqueue` |
