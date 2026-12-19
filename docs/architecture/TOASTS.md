---
status: shipped
shipped_in: 0.4.3
desk_test: passed 2026-09-20
sources: [src/toast.ts, src/styles/toast.css, src/report-draft.ts]
updated: 2026-11-04
---
# DeetsMusic — Toasts

> Built 2026-09-13 (branch `claude/deetsmusic-toast-impl-rfw6ch`). **The sticky queue's desk
> test (§4a.7) PASSED 2026-09-20** — the owner ran it with the three other features of that
> day and confirmed all of them. The 2026-09-13 primitive was desk-tested and shipped in 0.4.3;
its test script is [DEBUGGING.md §Toasts](../ops/DEBUGGING.md#toasts). Code:
> `src/toast.ts` (the primitive), `src/styles/toast.css` (the host + strip), the `toasts`
> key in `settings-store.ts`, the "Show notices" row in `settings-card.ts`. Design
> history and the candidate ledger: [FUTURE-SETTINGS §18](../FUTURE-SETTINGS.md).
> Reference build: the Deets.Solutions toast (`DeetsSolutions/js/toast.js`,
> `docs/ui.md` §Toasts) — same API, same token model; the differences are §3.

**Terms.** A *toast* is one transient message strip. The *host* is the fixed container
that holds the stack. A *kind* is the severity: `info` · `success` · `warn` · `error`. A
*tier* is the user setting that decides which kinds show. A *notice* is a one-time toast
with a "Don't show again" button.

## 1. The API

```ts
import { toast } from "./toast";
const h = toast({ kind, text, sticky, timeout, actions, dismissKey, priority });
h.dismiss(); h.update("new text"); h.shown; h.queued;
```

| Field | Meaning |
|---|---|
| `kind` | Color + ARIA role only (`error` → `role="alert"`, the rest `role="status"`). Default `info`. |
| `text` | The message. **Callers own their copy**; the module ships none. |
| `sticky` | No timer; stays until a button is pressed. **Default: `true` for `error`, `false` otherwise.** A sticky toast always ends with a Dismiss button. |
| `timeout` | ms for timed toasts. Default 3200. Hover pauses the bar and the timer together. |
| `actions` | `[{ label, run? }]`. Any press runs `run`, then dismisses. |
| `dismissKey` | Makes a **notice**: sticky, admitted under the `failures` tier whatever its kind, a "Don't show again" button writes `"off"` to that localStorage key, and the call is inert once that is written. `noticeOff(key)` reads the flag. |
| `priority` | `"ask"` \| `"offer"` — the **queue** rank (§4a), and how long this toast may wait when the stack is full. **Default: `"ask"` when a sticky toast carries the caller's own actions, `"offer"` otherwise**, so no call site says it unless it wants the other answer. An ask jumps ahead of offers in the queue and is dropped after 30 s rather than shown late; an offer waits as long as it must. Inert on a timed toast, which never queues. |
| `onceKey` | Makes a **once-notice** (2026-09-14): sticky, shows under every tier, ends with **Got it** instead of Dismiss, and **any** button press writes `"off"` to the key — it has been seen. Used where the notice also points to Settings (a **[Settings]** action → `requestSetting`). |

`queued` is `true` while the toast waits for a slot: admitted, but not on screen yet (§4a).

`shown` is `false` when the tier or a silenced notice swallowed the call. The call site's
console/diag logging is untouched either way — **diag stays the source of truth** (every
call logs `toast` or `toast:muted` with the reason).

## 2. The sticky rule (decided 2026-09-13)

The kind is severity; sticky-or-timed is *what the user must do*:

- **`error` = sticky.** Something the user must know or act on, and the moment may have
  passed (a 5-minute sign-in timed out while the flyout was closed; no token at launch).
- **`warn` = timed.** A routine failure with nothing to do: the click did nothing, here is
  why. Lives 3.2 s (6–8 s when it names songs or explains a cause).
- **`success` / `info` = timed.** Confirmations and unlocks. `info` with a `dismissKey` is
  a notice and sticky.

A caller may override `sticky` either way; none does today.

**Report on an error (his call 2A, 2026-10-30; USAGE-COUNTS.md §16).** Every `error` toast that
is not a question and not a notice gets a **[Report]** button before Dismiss, in the app only
(not in the web rooms port). It opens Settings › Bugs with the form filled
(`report-draft.ts`, the `requestSetting` pattern): the title is the toast's first 10 words, the
details read *The app showed: …* then *What I was doing:*, and Attach log is on. It uses the
log copy of the text, so a “quoted” name is “…” there: a report becomes a post on the support
page. Text the user already typed in the form is kept. Nothing is sent until they press Send.

## 3. Where it differs from the site

| | Deets.Solutions | DeetsMusic |
|---|---|---|
| Position | top-right column under the header | **top-right, newest on top**, except the one top-left case under max. **mini/midi:** under the Now Playing card, so the song stays readable (`--toast-top`, the card's bottom edge measured by `toast.ts`) · **max:** under the titlebar, on the side away from the stage. With Now Playing on the right (`data-stage-side="right"`, 2026-11-04, his call) the column is **top-left**, so a toast does not cover the cover, and `--toast-below` does not apply: the Friends panel hangs from the right. Changed 2026-09-13 from bottom-centred in mini/midi. **While the Friends panel is open** (2026-09-26): under the panel (`--toast-below`, set by `room-panel.ts` `placeToasts`), so an ask does not cover Leave / End room; `--toast-floor-room` keeps one toast inside a short window. |
| Fly-in | from the right | from the right (`--toast-shift`); from the left in the top-left column |
| Cap | 4 | **3** — the oldest *timed* toast yields first; sticky ones only when nothing timed is left, **which destroys them with their actions unrun — see §4a** |
| Setting | none | `toasts`: `all` (default, 2026-09-13) · `failures` — Settings › Look and feel › **Show notices** (no `off` since 2026-09-14, §4) |
| Notices | none | `dismissKey` + `noticeOff()` |
| Sticky default | caller's choice | `error` sticky by default (§2) |
| z-index | 50, above menus | **90, below** the context menu / pickers (100): an open menu is live intent, a toast waits |
| Buttons | the `tb-pill` kit | `.toast__btn`, the context-menu row idiom |

Everything else is a straight port: menu material (`--menu-surface` + `--menu-backdrop`,
so Glass frosts it), `--radius-panel`, `--shadow-panel`, `--border`; the kind stripe from
the theme's traffic lights (`--go` / `--pause` / `--stop`, info `--panel-border`) so the
monochrome themes express severity in-family; `--dur-med` / `--ease-ui`; reduced motion
snaps. Skin tokens added: `--toast-w` (304px), `--toast-stripe`, `--toast-bar`,
`--toast-shift`. The **duration is a module constant**, not a skin token: a skin reshapes
the app, it does not decide how long a message stays.

## 4. The tiers

| Tier | Shows |
|---|---|
| `all` (default) | every kind — confirmations (`success`) and unlocks (`info`) too |
| `failures` | `warn` + `error` + every notice |

**No `off` (removed 2026-09-14).** A failure must always reach the user; a saved `"off"`
migrates to `failures` (`settings-store.ts`). **A question always shows:** a sticky toast
with the caller's own `actions` is admitted under every tier, because a muted question would
stop the action it gates (the export confirm, PLAYLISTS.md §6). A question is not a failure:
it writes only its `toast` diag line, never the `warn`/`error` line (2026-09-14, for the red
delete confirm). A question with its own **Cancel** button gets no extra Dismiss.
**An Undo always shows too (2026-09-15):** a toast with an action labelled *Undo* is admitted
under every tier, timed or sticky, because a muted one would lose the undo (Settings › Reset).

## 4a. The sticky queue (designed 2026-09-19, **BUILT 2026-09-20**)

> Asked for by the owner on 2026-09-19: *"can we set up queues for sticky toasts so they can
> appear after space opens up?"* Every fork is closed (§4a.5). **§4a.8 is as built.**

### 4a.1 The hole it closes

This is not only a missing feature. Today, past the cap, the loser is **destroyed**:

```ts
while (live().length >= CAP) {
  const victim = kids.find((k) => k.querySelector(".toast__bar")) ?? kids[0];
  victim.remove();            // ← gone, with its buttons and their closures
}
```

`.toast__bar` is the timer bar, so a **timed** toast is preferred as the victim — which is
right. But when all three live toasts are **sticky**, `kids[0]` is taken: the oldest sticky is
removed **with its actions unrun**. A sticky toast is the app's only way to ask a question, so
what can be destroyed this way includes:

- an **Undo** (Settings › Reset) — the only way back from a reset,
- the **export question** (PLAYLISTS.md §6) — the gate before an Apple write,
- a **one-time notice**, silently spent without being read,
- the planned **[Get them]** offer ([PLAYLIST-REFRESH.md](../features/PLAYLIST-REFRESH.md) §7.2).

§4 says *"a question always shows"* and *"an Undo always shows too"*. **The cap can break both
promises today.** A queue is what makes them true.

### 4a.2 The rule

**Only sticky toasts queue.** A timed toast's information is momentary — *Link copied.*
arriving eight seconds late is worse than not arriving — so timed toasts keep exactly today's
behaviour.

Admission, in order:

1. Room under the cap → show it.
2. Full, and at least one live toast is **timed** → evict the oldest timed one, as today. A
   sticky outranks a timed toast; a timed toast outranks nothing.
3. Full, and every live toast is **sticky** → **the new one queues** (FIFO). Nothing is
   destroyed.

A slot frees (a dismiss, a press, a timer) → the head of the queue shows at once, with the
normal arrival motion.

**This inverts the priority only in case 3**, and only there is the inversion right: an older
sticky is one the user may be reading, with a live action under the pointer.

### 4a.3 What the handle must do

`toast()` returns its handle **synchronously**, and callers hold it (`apple-health.ts`'s
reconnecting line, `settings-card.ts`). A queued toast has no element yet, so:

| | Behaviour while queued |
|---|---|
| `dismiss()` | **Removes it from the queue.** It never appears. This is the `"Reconnecting…"` case: the cause cleared while it waited |
| `update(text)` | Rewrites the **pending** text, so what finally shows is current |
| `shown` | Stays **`true`** — existing call sites branch on it, and the toast *will* show. A new `queued: true` flag says the rest |

**A notice re-checks its key at dequeue.** A `dismissKey` / `onceKey` toast that waited while
another instance was silenced must **not** appear. `noticeOff(key)` is re-read on the way out
of the queue.

### 4a.4 Bounds

Failures arrive without bound, and §Recovery bounds says every layer caps itself.

- **Identical text does not queue twice.** The repeating-failure case is the real overflow
  risk, and one line saying it once is the whole of its information.
- **Queue cap 10.** Past it the **newest** is dropped: a user already holding three notices
  plus ten waiting learns nothing from a fourteenth.
- Every queue, dequeue and drop writes a `diag` line (`toast:queued`, `toast:dequeued`,
  `toast:dropped`), because the queue acts on its own — CLAUDE.md checklist item 6. A dropped
  sticky **must** be traceable, or this feature hides the very thing it set out to fix.

### 4a.5 The forks, closed 2026-09-20

| # | Question | His answer |
|---|---|---|
| Q1 | Does a queued sticky go stale? | **A named `priority`, with the default derived.** The owner rejected a raw `maxWait` in ms while it was being built: a number at twenty call sites says nothing about what it means. `priority: "ask" \| "offer"` instead, defaulting to `"ask"` when a sticky toast carries the caller's own actions — so **no call site had to change**. An ask waits 30 s, an offer waits for ever. |
| Q2 | Is a waiting notice visible? | **Q2a — nothing.** The queue drains as fast as you dismiss, and a counter is a new control with its own family rules. |
| Q3 | Does the queue survive a surface switch? | **Yes.** The live toasts already move with the surface (one host, CSS places it); the queue is module state and survives with them. A queued question is still a question you owe an answer to. |
| Order | FIFO, or does rank decide? | **An ask jumps the line** — behind the asks already waiting, ahead of every offer. What gates an action is never stuck behind two harmless offers. |

**A fact found in the call sites while building, which changes what Q1 was about.** Every
**Undo** toast in the app is **timed**, not sticky — Settings › Reset, Home › Hide, the sleep
timer, Song of the Day, playlist expiry. A timed toast never queues, so *"an Undo surfaces two
minutes late"* — the hazard Q1 was written around — **cannot happen**. The sticky call sites are
really three classes: questions that act on a stale intent (the two playlist delete confirms, the
Reset ask, the two agent-write consents), offers that are harmless late (the update offer, the
export retries, the planned `[Get them]`), and status notices. The derived default sorts them
without a single call site being edited.

### 4a.5a The original fork sheet (kept as the record)

**Q1 — does a queued sticky ever go stale?** An Undo that surfaces two minutes after the reset
is a hazard: the user has moved on and may press it without the context. A `[Get them]` offer
two minutes late is harmless.
- **Q1a** No expiry — sticky means sticky. Simplest, and the Undo hazard is real.
- **Q1b** A new `maxWait` option, default none; the Undo and question call sites pass a short
  one (say 30 s) and are dropped rather than shown late. *Recommendation* — it is the only
  option that distinguishes the two cases, and it is one field.
- **Q1c** A blanket expiry for every queued sticky.

**Q2 — is a waiting notice visible?** Three shown plus ten waiting is invisible today.
- **Q2a** Nothing. *Recommendation* for a first build — the queue drains as fast as the user
  dismisses, and a counter on the stack is a new control with its own family rules.
- **Q2b** A `+N` mark on the stack's edge.

**Q3 — does the queue survive a surface switch?** The host moves between mini/midi and max
(§3). The live toasts move with it; a queue is module state and would too. Confirm that is
wanted, since a queued notice then crosses a surface change it was not raised in.

### 4a.6 The checklist

1. **Motion.** A dequeued toast uses the normal arrival — no new animation.
2. **Tokens.** None, unless Q2b wins.
3. **Hints.** None (no new hoverable control), unless Q2b wins.
4. **Toasts.** No new call sites. **§5's table gains nothing**; what changes is that the rows
   promising "shows under every tier" become true.
5. **Settings keys.** None.
6. **Log lines.** §4a.4.
7. **Telemetry.** None.
8. **Check.** `npx tsc --noEmit`, `npx vite build`, then `__toast.demo()` plus the desk test
   below.
9. **Compass.** Nothing.

### 4a.7 The desk test — **PASSED 2026-09-20**

1. `__toast.queue(4)` in the console. Three show; the fourth waits (`__toast.waiting()` lists
   it). Dismiss one — the fourth appears. **Before this build the FIRST one was destroyed
   instead**, with its buttons unrun: that is the before/after.
2. Push three stickies, then a timed one: the timed one shows and a sticky is **not** evicted
   (rule 2 only sacrifices timed toasts). Verify against today's behaviour.
3. Push three timed, then a sticky: the oldest timed yields, exactly as today.
4. Queue a sticky, then call `dismiss()` on its handle before a slot frees → it never appears.
5. Queue a sticky, `update()` it, free a slot → the **new** text shows.
6. Queue a `dismissKey` notice, silence the same key from another instance, free a slot → it
   does not appear.
7. Push the same text twenty times → **three show** (they fill the stack as any three
   stickies do), none queue behind them, and the `diag` ring shows `toast:dupe`, not
   seventeen drops. *This line said "one shows" while it was a paper design. The dedupe is a
   **queue** bound (§4a.4): making it a live-stack bound would change how every duplicate
   toast in the app behaves, which is well outside "a queue for sticky toasts". Say the word
   if you want the stricter rule.*
8. Push twenty different stickies → three show, ten queue, seven log `toast:dropped`.
9. Switch surface (mini → max) with a full stack and a queue → the queue survives (Q3), and
   the waiting toasts still appear as slots free.
10. Reduced motion on → a dequeued toast still arrives, without the slide.
11. **The line-jump.** `__toast.queue(3)` to fill the stack, then `__toast.queue(2)` (two
    offers), then `__toast.queue(1, "ask")`. `__toast.waiting()` shows the ask **first**.
    Free a slot: the ask appears before the two offers.
12. **The expiry.** Fill the stack, push one ask, wait 30 s without freeing a slot →
    `toast:dropped` `{ why: "stale" }`, and freeing a slot then shows nothing. Repeat with an
    offer → it is still waiting after a minute, and it appears when a slot frees.

### 4a.8 As built (2026-09-20)

One file, `src/toast.ts`. No schema, no token, no setting, no new Compass row, no new call
site — and **no existing call site changed**, because the priority default is derived from
what a toast already declares.

| Piece | What it does |
|---|---|
| `priority?: "ask" \| "offer"` | The one new option. Default derived from `asks`, which the module already computed for the tier gate. |
| `handle.queued` | True while it waits. `shown` stays `true` (§4a.3): it is admitted, and it will show. |
| `place()` | The old eviction loop, with one change: it evicts **only** a timed toast now. `?? kids[0]` — the line that destroyed a question — is gone. |
| The queue | Module state: `Queued[]`, cap 10, ask-before-offer insertion, `unqueue()` and `drain()`. |
| `drain(h)` | Called at the end of every `dismiss()`, the moment a slot frees. A queued notice re-reads `noticeOff` on the way out and is dropped if it was silenced while it waited. |
| `dismiss()` while queued | Leaves the queue and returns. The element is never inserted, so it never appears. |
| `update()` while queued | Rewrites the pending text through a live getter, so what finally shows is current — and the dedupe compares the current text, not the original. |
| `__toast.queue(n, priority?)` · `__toast.waiting()` | Console handles for the desk test above. |
| `toast:queued` · `toast:dequeued` · `toast:dropped` · `toast:dupe` | The diag lines. Every drop names its reason: `stale`, `dismissed`, `notice-off`, `queue-full`. |

**Decided inside his choice**, none of it a fork he saw:

1. **A timed arrival with nothing timed to evict goes one over the cap** for its few seconds,
   rather than take a sticky toast's place. §4a.7 step 2 asked for exactly this ("the timed one
   shows and a sticky is **not** evicted"), and it is the only reading where rule 2's *"a sticky
   outranks a timed toast"* survives contact with a full sticky stack.
2. **The dedupe is a queue bound, not a stack bound** — see step 7 above.
3. **The queue cap drops the incoming toast, ask or not.** Ten waiting is already past the
   point where a fourteenth teaches anything, and an ask that evicts a queued offer would be a
   second eviction rule to explain.
4. **`strip()` is now a module helper**, so a queued toast's log copy drops “quoted” names on
   the way out of the queue exactly as it does on the way in (LOGGING.md §Ids).

---

## 5. The call sites (all built 2026-09-13)

| Where | Kind | Text | Notes |
|---|---|---|---|
| `player.ts` `addToQueueByPress` — a right-click Add to Queue (2026-11-09) | success | *Added 25 songs in positions #4,132–4,156.* · *Added 1 song in position #26.* | Settings › Playback › *Show where added songs land*, default on. None in a room, and none when the block starts playing an empty queue. `all`-tier. Text: `queue-sync.ts` `addedNotice` |
| `playlist-refresh.ts` — a mirror changed, one | success | *“New Music Mix” has 12 new songs.* | The day-change check, or the open (PLAYLIST-REFRESH.md §7.1). Due, refetched and nothing changed is SILENT |
| `playlist-refresh.ts` — several mirrors changed | success | *3 playlists updated.* | One toast for the check, never one per playlist |
| `playlist-refresh.ts` — a refetch failed | warn | *Couldn't re-read “New Music Mix” from Apple Music.* | The old cache and the old stamp both stay, so the next trigger tries again. Only the OPEN path says it: a background failure is a `diag` line, not a notice |
| `playlist-refresh.ts` — an exported local playlist has new songs | info, **sticky**, `[Get them]` | *“Road Trip” has 3 new songs on Apple Music.* / *“Road Trip” (3) and “Gym” (1) have new songs…* / *4 playlists have new songs on Apple Music.* | The offer (D9). A question, so it shows under every tier and WAITS in the queue (§4a) rather than being destroyed. Dismiss writes no songs; the peek already stamped the playlist, so the offer comes back when the playlist is next due, not at the next check (corrected 2026-09-29) |
| `playlist-refresh.ts` — the offer was taken | success / info / warn | *Added 3 songs.* / *Those songs are already in the playlist.* / *Couldn't add the songs to one playlist.* | The write is local and needs no second Apple read (§5.1). Since 2026-09-29 it adds only the songs the playlist does not hold yet (by catalog id): the sticky offer can wait while Get New Songs adds the same songs, and a blind append put them in twice. The count is what went in |
| `start-station.ts` — seed with no station | warn | Apple Music has no station for this song / artist. | The motivating case (2026-07-03). Artist tiles: "Couldn't find *Name* on Apple Music." when the artist id doesn't resolve. A throw in the seed or artist lookup: "Couldn't start the station." A failed play is `playStation`'s toast (next row), so it never shows twice. |
| `player.ts` `playStation` — any station play fails | warn | Couldn't start *Station name*. | Radio, Search, Start Station, the agent, and the launch-time station resume. |
| `copy-link.ts` — clipboard | success / warn | Link copied. / Couldn't copy the link. | Success is `all`-tier: the clipboard shows nothing otherwise. A library album with no catalog page: "This album has no Apple Music page to link." A Library artist whose id does not resolve: "This artist has no Apple Music page to link." (2026-09-23) |
| `agent-rules.ts` — an agent wants to write a rule, Agent changes settings = Ask (2026-09-27) | info, sticky, Allow / Not now | *An agent wants to add the rule “Night jazz”.* · *An agent wants to remove the rule “Night jazz”.* · *An agent wants to turn “Night jazz” off.* | AGENT.md §8. The same question idiom as an agent settings set; Allow applies it, the reply to the agent is `pending` |
| `agent-rules.ts` — an agent wrote a rule, Agent changes settings = Allow | info | *An agent added a rule: “Night jazz”.* · *An agent removed a rule: “Night jazz”.* · *An agent turned a rule off: “Night jazz”.* | The quiet notice every agent write gets (§5, 3A) |
| `filter-panel.ts` — the Library's Filter panel (2026-10-16) | info / error | *Made the Rulez Playlist “Late-night jazz”. It refreshes Live.* · *A Rulez Playlist needs one place to take songs from.* (the last source's ×) · *Could not save the filter: …* / *…make the playlist: …* / *…change the refresh: …* / *…delete it: …* / *…change the list: …* | features/filter-rules.md §13.6. The made toast is the only proof the playlist exists until the Playlists card is on screen. A Live or Daily pass says nothing (§7) |
| `rules.ts` `tripRule` — a rule of yours fired 5 times in 10 s | warn, timed 8 s | *"Skip rap" ran 5 times in 10 seconds, so it is off until DeetsMusic starts again.* | The cascade guard (RULEZ.md §1.5). Timed: the rule is off already, nothing to answer. Rulez dims the row and its hint says the same |
| `rulez-card.ts` — Try (a locked row's menu) | info, timed | *Settings › The cog: Would run now.* / *…: Would not run now: "Surface is Max" is not true.* | RULEZ.md §7 (route 1). Your own rows show the same answer live under the sentence, so only locked rows have Try |
| `rulez-card.ts` — Delete (a rule of yours, 2026-10-10) | info, Undo | *Deleted "Night jazz".* / *Deleted "When the next song plays, DeetsMusic skips ahead."* (no name: the sentence) / *Deleted the draft.* | The destructive-action rule (Playlists, 2026-09-25): runs at once, Undo puts the rule back in its place. RULEZ.md §19 |
| `rulez-card.ts` — Copy the sentence (a row), Copy the sentences (a recipe) (2026-10-10) | success / warn | *Sentence copied.* / *6 sentences copied.* / *Couldn't copy the sentence.* | Words for a person; the JSON for Paste is the header's *Copy your rules for pasting* (the row below). RULEZ.md §19 |
| `rulez-card.ts` — Copy your rules for pasting (the header ⋯; "Copy as text" until 2026-10-10) | success / warn | *Rule copied. Paste it in another Rulez card.* / *3 rules copied. Paste them in another Rulez card.* / *Couldn't copy the rules.* | Route 4. The clipboard shows nothing otherwise |
| `rulez-card.ts` — Paste, Import | success / warn | *Added 2 rules.* / *Added no rules. Skipped "Broken" (unknown event explode).* / *That is not a rule. Copy a rule from Rulez, or a file it saved.* | Route 4. Warn when any rule was skipped; each skipped rule is named with why |
| `rulez-card.ts` — Export | success | *Saved 4 rules as deetsmusic.deetsrules.json in your Downloads folder.* | Route 4. The WebView saves the download there |
| `rules-app.ts` — the *Show a note* action | info, timed | the rule's own text (200 characters at most) | Route 6: a rule's Do. The user wrote it |
| `web.ts` `startWebItem` — the right-click **Start a Web** (2026-09-23) | info, sticky, then dismissed / warn | *Starting a web…* → *Reading the web of Name…* → *Making the playlist…* / *Apple Music has nothing to start a web from here.* · *The web had no songs to pick.* · *Couldn't make the web.* | [CONTEXT-MENUS.md](CONTEXT-MENUS.md) §4. The progress line is `all`-tier: under a quieter tier the flight to the Playlists card is the only sign. It is dismissed when the playlist opens or the build fails |
| `compass.ts` `mathRow` — the calculator copies (2026-09-18) | success / warn | Copied *2*. / Couldn't copy the answer. | [COMPASS.md](../features/COMPASS.md) §2d. Enter on the Answer row. Success is `all`-tier, like Copy Link: the clipboard shows nothing otherwise. The toast names the grouped answer; the clipboard gets the plain digits. |
| `sotd.ts` `mark` — no outlet on, or At a set time (2026-09-18) | success | Today's Song of the Day: *"Song"*. **[Undo]** / Posts at *8:00 PM*. **[Undo]** | [DeetsOTD.md](../integrations/DeetsOTD.md) §8.5. Undo unmarks and deletes whatever went out. *Right away* and *Ask each time* say nothing here — their own toasts follow. |
| `sotd.ts` `sotd-ask` event — Ask each time (2026-09-18) | info, sticky | Post *"Song"* to Discord? **[Post] [Not now]** | Rust raises it, so a mark from an agent asks in the window exactly as a right-click does. Not now marks the post `skipped`; the tile then offers Post Now. Asked again at the next start while it is still that day. |
| `sotd.ts` `sotd-posted` event (2026-09-18) | success / warn | Posted *"Song"* to Discord. **[Undo]** / Discord did not take the post: *the webhook no longer exists*. | The real outcome, after the send — never a claim made at mark time. The warn carries Discord's own reason; it never carries the webhook link. |
| `sotd.ts` `withdrawAsking` (2026-09-18) | warn, sticky | Take the Discord post for *"Song"* down? Your pick stays. **[Withdraw] [Cancel]** | [DeetsOTD.md](../integrations/DeetsOTD.md) §10.6. Asks because a delete cannot be undone: the same message can never be reposted. On success, a `success` toast — "Withdrawn from Discord. The pick is still yours." — and a `warn` if the outlet refused. |
| `sotd.ts` `unmarkAsking` · a replaced pick (2026-09-18) | info, sticky / warn, sticky | Also delete the Discord post? **[Delete] [Keep]** / Also delete the posts of the pick you replaced? **[Delete] [Cancel]** | 9d: Delete is the first button. Only shown when a post really went out. The unmark ask keeps **Keep**: it is not a decline, it unmarks and keeps the post. The replaced-pick ask is a plain destructive question (warn, Cancel, 2026-09-25). |
| `sotd.ts` `initSotd` — a set time missed while the app was closed (2026-09-18) | info, sticky | Post *"Song"* now? It will count for today, not *Tue, Sep 16*. **[Post] [Skip]** | §8.5. The day rule is why it must ask: Discord dates a post by when it arrives. |
| `sotd.ts` `mark` — the song is already today's (2026-09-18) | info | That is already today's Song of the Day. | Marking it twice is not a second pick. |
| `agent-writes.ts` `picks` — an agent's first mark (2026-09-18) | info, sticky | Let an agent mark *"Song"* as today's Song of the Day? It will ask no more after this. **[Allow] [Not now]** | G2. `deets.notice.sotdAgentMark`. Later agent marks show the quiet `all`-tier line "An agent marked *"Song"* as today's Song of the Day." |
| `library-add.ts` — the write | warn | Couldn't add the song/album to your library. | Every add path (menus, the NP square, the Search row square, the tray "+" via `addTrackToLibrary`). |
| `library-add.ts` — one of Apple's playlists (2026-09-24) | warn / success | Couldn't add “Name” to your library. / Playlist added to your library. | The playlist menus' Add to Library (CONTEXT-MENUS.md §3.4). The first add ever raises the once-notice below with "Playlist added." in place of "Added." |
| `library-add.ts` — first add ever | once-notice `info` | Added. DeetsMusic can't remove it; use the Music app. Turn this off in Settings › Apple Music. **[Settings] [Got it]** | `deets.notice.addOneWay` (`onceKey`; a key already silenced stays silenced). [Settings] opens the Add to Library and ♥ row. Later adds: a `success` "Added to your library." (`all`). Revised 2026-09-14: was once per session until Don't show again. |
| `player.ts` `noteDeadSongs` — ids first found dead | warn, 6 s | Skipped "Title" — Apple Music no longer offers it. / Skipped N songs …: "A", "B" and N more. | Trigger: `dead_ids_mark`'s `fresh`. Names collect for 1 s (a feed rejection, its retry and `healDeadNext` can each mark within a second) and raise once. Names **songs, not ids**, and only handles with no play target left (`playId` undefined) — a dead catalog id whose library id still plays is not skipped, so it is not named. Known-dead ids skip silently. |
| `player.ts` `onPlaybackError` — the first non-dead-song playback error after a sign-in, before any audio has played | warn, 8 s | Playback failed after sign-in. DeetsMusic needs an Apple Music subscription on this Apple ID. | `noteSignedIn()` from `main.ts` arms it once. MusicKit reports a missing subscription only as a playback error, never at sign-in — this is the one moment the cause is likely. **Unverified against a real no-subscription account**; the log's `player:playbackError` msg will say what MusicKit actually sent. |
| `main.ts` — boot | error (sticky) | No connection to Apple Music yet. DeetsMusic will connect when you are back online. | `apple_developer_token` rejects when `ensure_developer_token()` failed at setup (offline first run, or the mint's `KILL` — RELEASE.md §7). Zero-cost: it reads the static. **2026-09-29:** the webview's `online` event now tries the mint again (`apple_developer_token_retry`, a 30 s cooldown); on success this toast is dismissed, MusicKit configures and the launch sync runs, with no restart. New words (his call, 2026-09-29); the old ones said to restart. The mint's KILL switch shows the same words and does not heal by itself. |
| `main.ts` — the startup guard | error, **sticky**, `[Restart]` | Something didn't load. Restart DeetsMusic. | Added 2026-09-29 (his words). One or more of the ~60 startup parts threw (DEBUGGING.md §Startup guard). ONE toast for all of them, 1.5 s after the launch cover ends (or 15 s after start). Restart = `app_restart` (Tauri's own restart). Each part is a `boot:partFailed` diag line. |
| `main.ts` — settings.json repaired at launch (2026-10-11) | warn, **sticky** | A setting could not be read, so it is back to its default: *Post my picks*. / Some settings … : *A*, *B* and *C*. / The settings file could not be read, so Close to tray, Agent control, Last.fm, Song of the Day and AirPlay are back to their defaults. (A reset bridge token alone shows nothing since 2026-10-23: the "Pair the browser extension again." line left v1 with the extension.) | Rust reads settings.json field by field (`safe_file.rs`): a value this build cannot read (a cut-off write; a newer build's choice after a Roll back) resets only that value, the old file stays as `settings.json.bad`, and the log names the fields. `settings_load_problems` hands them over once; the words are `settings-repair.ts` (row labels; bookkeeping fields are not named, and alone they show nothing). 1.5 s after the launch cover ends. Diag `settings:repaired`. **Words drafted by Claude, his to change.** |
| `main.ts` — Account sign-in (`signInFailed`) | error / warn, each with **Try again** | Sign-in didn't finish in time. / Apple Music didn't accept the sign-in. Try again in a few minutes. / Another sign-in page is still open. Close it, then try again. / Sign-in didn't finish. Try again. · sign-out: Couldn't sign out. Try again. | Revised 2026-09-13. `connect()` now polls `apple_auth_status`, so a failure the browser page reports (Apple's "Unauthorized", a closed Apple window) arrives at once as a `SignInError` code instead of after the 5-min timeout. `unavailable` / `offline` (the pre-check in `apple_begin_auth`) hand over to Apple health below. The raw reason stays in the console and the log; the row shows "Sign-in didn't finish". Revised again that evening (hosted page, DATA-ARCHITECTURE §2a): the timeout toast adds **Use local sign-in** (a link that never comes back — not followed, or a scheme that is not really registered, DATA-ARCHITECTURE §2a "RESOLVED" — ends in a timeout); the user's own cancel (a second click on the Account button) shows NO toast; the local page's own close arrives as `page closed` → the "didn't finish" toast. |
| `main.ts` — Account sign-in succeeds | success | Sign-in complete! Enjoy! | Added 2026-09-13 on the user's request. `all` tier (the user's choice): the user is usually still in the browser, but the Account row shows Connected, so the `failures` tier stays quiet per §6 (the default is `all` since 2026-09-13, so it shows by default). Only the newest sign-in toasts (`signInSeq`). Since 2026-10-23 it waits for the sign-in sync's `done` (the songs on screen) or 30 s, whichever is first (DATA-ARCHITECTURE.md §5d). |
| `announcements.ts` — new announcement | info | Plain text and **View** | Timed, Everything only. Announcement toasts can be turned off separately. |
| `lastfm.ts` — Last.fm connect succeeds | success | Last.fm connected. Songs you hear now go to *name*. | 2026-09-16, [LASTFM.md](../integrations/LASTFM.md) §4. `all` tier, like the Apple sign-in toast. Only the newest connect toasts (`seq`). |
| `lastfm.ts` — Last.fm connect fails | error / warn, each with **Try again** | Last.fm connect didn't finish in time. / Can't reach Last.fm. Check your connection, then try again. / Last.fm connect didn't finish. Try again. · disconnect: Couldn't disconnect Last.fm. Try again. | 2026-09-16. Timeout (5 min, no Allow) / offline at `auth.getToken` / any other reason (an expired token, a refused call). The user's own cancel (a second click) shows no toast. |
| `sound.ts` — the review is due (SOUND.md §7) | info, **Keep** / **Turn off** | You have used Sound effects for a while. Keep them? | 2026-09-16. Once (`onceKey` per first-on time), `soundReviewDays` after an effect was first turned on; Keep sets `soundReviewed`, Turn off sets the equalizer and adaptive sound off. The panel shows the same question until answered. |
| `sound.ts` — the audio context will not resume | error, sticky | Sound effects stopped the audio. Restart DeetsMusic to hear music again. | 2026-09-16. Once per session. A routed element is heard only through the graph, so this is silence, said plainly (`sound:resumeFailed` in the log). |
| `lastfm.ts` — Last.fm refuses the saved session (error 9) | warn, sticky, **Connect** | Last.fm stopped accepting DeetsMusic. Connect again to send your plays. They wait until then. | 2026-09-16, LASTFM.md §5. Once per session (`lastfm-reconnect` from Rust). The scrobbles stay queued; a new connect sends them. |
| `apple-health.ts` — **Apple health** (one toast per cause, sticky) | error | Apple Music isn't responding to DeetsMusic right now. Your account is fine. DeetsMusic keeps trying. **[Try now]** | The developer token is refused even after the bounded heal (`apple_check` app=`rejected`/`missing`). Not the user's to fix, so the copy says so. Rechecks every 5 min while it lasts; on recovery the toast goes and "Apple Music is working again." shows (`all` tier). Account row: "Connected · Apple Music isn't responding". |
| `apple-health.ts` | warn | DeetsMusic can't reach Apple Music. Check your internet connection. **[Try again]** | app=`unreachable`. Same 5-min recheck. Row: "Connected · Offline". **Resume (2026-09-14):** when a playback error found this cause (a network drop kills MusicKit's audio player with `loadSegmentError`), the song and last heard position are held; the next check that finds Apple healthy reloads that song and seeks back — once, queue mode only, skipped if anything played or the song changed (`player:resumeArmed` / `resumeAfterReconnect` / `resumeSkip` in the log). **Play first (2026-09-27):** a Play press before that check reloads the same song and seeks to the held position too, then clears it (`resume-point.ts`, `player:resumeOnPlay`). Before this, Play restarted the song at 0 s while the scrubber still showed the old position, and the check that came after it skipped. **A drop in a song, quieter (his calls, 2026-09-27):** a `loadSegmentError` in a queue song holds this toast for 5 s from the drop (`apple:toastHeld`), and the check runs again 2, 5, 10, 20 and 30 s after each failed check, then every 60 s, while the network stays out (`apple:fastRecheck` on / off). Rust lets a fresh check through after "unreachable" (`apple_check`): that request got no reply, so Apple saw nothing. A drop healed inside the 5 s shows no toast and no "working again" (that toast now answers only a toast the user saw). When the first check already passes, the song goes on at once, with no "Playback stopped" toast (`resumeAfterReconnect {why: "atOnce"}`). The player shows paused during the gap, as before (his call). **As built after the desk test (Claude, 2026-09-27):** a drop's first check is `live` (Rust skips its cached answer; at most 2 Apple calls per drop, and only when the network works): a cached "ok" from before the drop resumed the song into a dead network. A resume that fails leaves MusicKit with no song and sends no error, so 3 s after each resume the app looks again (`player:resumeFailed`) and treats it as the same drop. If Apple then answers, it gives up with "Playback stopped. Try the song again." and Play keeps the spot (`player:resumeGaveUp`), so the resumes never loop. The seek to the spot waits for the song to play (`loadAndResumeAt`, `player:resumeSeek`): a seek right after the load stalled the song at 1 s, and `seekMs` before the first sound was ignored. **Silent until the jump (his call):** from the reload to the spot, MusicKit's gain is 0 (`resumeHush`, `player:resumeHush` on / off; a factor like the sleep duck, so the slider, the saved level and a speaker's volume never see it; 12 s at most). Traced: 0 ms of the opening heard, the sound back at the jump. Desk-test switch: `apple_force_offline { secs }` (dev builds only) makes the check see no network; the webview side is CDP `Network.emulateNetworkConditions` offline with the cache off. **No MusicKit (2026-09-25):** a launch with no network fails the MusicKit `<script>` in index.html, and a play then waited forever with no word. Now a play click while it is missing shows this toast (forced) and does not replay the click (his call). `player.ts` loads the script again on the `online` event, every 30 s and on each such click (`player:musicKitRetry` in the log). |
| `apple-health.ts` — Apple said "too many requests" to a user call | warn (6 s) | Apple Music is busy right now. Try again in {N} seconds. / … Try again in a minute. | Added 2026-09-25 (APPLE-CALLS.md §3, his words). Rust's `apple-busy` event, sent only for a user call (a background job skips quietly). N is `Retry-After`; "a minute" when Apple sent none. A second 429 within 6 s adds no toast. |
| `apple-health.ts` | error | Apple Music signed you out. Sign in again to keep listening. **[Sign in]** | The Music User Token is refused (`/v1/me/storefront` 401/403, asked again 4 s later and refused again: `SIGNIN_CONFIRM_GAP` in apple.rs, since 2026-12-08, after one 403 in an Apple hiccup raised this falsely on live). A song that plays while this stands asks again (`recheckSigninAfterPlay` in player.ts, once a minute at most); an "ok" closes it with no word. The Account row reads signed out ("Sign-in expired") and its button signs in. **Sign in** starts the browser sign-in directly (`deets:sign-in`). |
| `player.ts` `requireSignIn` → `apple-health.ts` | warn | Sign in to Apple Music to play songs. **[Sign in]** | Any play with no sign-in (a list click, Up Next jump, a station, the play button) — before MusicKit is touched, so its "Unable to prepare for playback." dialog never appears. No Apple call. |
| `player.ts` `onMusicKitTrouble` | warn | Playback stopped. Try the song again. | MusicKit's own dialog (`index.html` now routes EVERY non-benign `alert()` to player.ts, never a native dialog) or a non-dead playback error, when the health check finds no cause. One recovery per 30 s however many dialogs arrive. **MusicKit's in-page error box** (`#musickit-dialog`, `MKDialog.presentError` on every playback error — it showed "loadSegmentError" on a network drop, 2026-09-13) is off since 2026-09-14: `suppressErrorDialog: true` in both `MusicKit.configure` calls. **A license failure after a load (2026-09-28):** a `MEDIA_KEY` error within 3 s of a load's end loads the song again once, 1 s later, with no toast (`player:keyRetry`); the toast shows only when that load throws or the same song fails again. [QUEUE.md §The music stopped at a song change](../features/QUEUE.md). |
| `player.ts` `healLicense` (2026-10-18) | warn | `licenseStopToast` | A license failure (`MEDIA_LICENSE`, or a `MEDIA_KEY` outside the quick retry) in a queue song: the song is loaded again 0.5 s before the stop while Now Playing holds it as playing, with no toast (`player:licenseHeal`); Apple is checked beside it. When that reload throws, a second try 5 s later (`healLicenseAgain`, 2026-12-08); this toast shows only when the second try throws too; a silent reload ends in `recoverLoad`'s toast. [QUEUE.md §License heal](../features/QUEUE.md). |
| `player.ts` `licenseStopToast` (2026-12-08, his call) | warn | Apple Music had a problem playing this song. Your sign-in is fine. Press Play to try again. | The license heal gave up (its second try failed too, or the heal threw) and Apple's checks found no sign-in or network problem: the refusal is Apple's, so the user waits instead of signing in again. With a known trouble, the plain "Playback stopped. Try the song again." shows, beside that trouble's own toast. Used by the two rows above and below. |
| `player.ts` `onMusicKitTrouble` license give-up (2026-10-18) | warn | `licenseStopToast` | The same song refused again within 30 s of its heal (`player:licenseGaveUp`); since 2026-12-08, after the heal's second try 5 s later (`player:licenseHealAgain`). Shown at once: the general path below it can stay silent for 30 s. The first reload's sound check is cancelled, so no third load plays under it. |
| `player.ts` `checkMidStall` (2026-10-03) | warn | Playback stopped. Try the song again. | A song that stopped loading in the middle was reloaded at its stop (`player:midStall`) and stalled again within 30 s (`player:midStallGaveUp`). The first reload shows no toast (his call). [QUEUE.md §Mid-song stall](../features/QUEUE.md). |
| `player.ts` `recoverLoad` (2026-09-28) | warn | Playback stopped. Try the song again. | A recovery load (the end-of-song heal, the failed-song retry, the dry window, the license retry) left MusicKit silent 4 s later, loaded the song once more, and it was silent again (`player:recoverGaveUp`). Before this, such a stop was silent with no toast (5½ minutes on live, 2026-09-28). Not after a user pause, a new load or a song change. |
| `main.ts` — boot, remote notice | notice `info` | The Worker's `CONFIG.deetsmusic.notice` text **[Open]** | Rides `/token` (refreshes with the token, about weekly). `dismissKey` is `deets.notice.remote.<hash of the text>`, so a new text shows even after "Don't show again" on an old one. **Open** only when `CONFIG.deetsmusic.noticeUrl` is an https link (2026-09-14) — the lost-updater-key runbook (RELEASE.md §6.6). |
| `main.ts` — the database stopped saving | notice `error` | DeetsMusic can't save right now. Plays, playlists and settings won't be kept until this is fixed. Check the disk has free space, then restart the app. | 2026-09-17, DB-HEALTH.md §4. Rust sends `db-unwritable` once a session, on the first failed write of any kind (a `watch` site, or the 10-minute canary). `dismissKey` `dbUnwritable`. Silence was the worst outcome: the app looks fine and remembers nothing. |
| `updater.ts` — Ask mode, a newer version | sticky info **question** | DeetsMusic X is available. **[Download] [Later] [Skip this version]** | RELEASE.md §6.3. One offer on screen at a time. Later = until the next launch; Skip = `updateSkip` until a newer version. |
| `updater.ts` — an update or rollback is downloaded | sticky info **question** | DeetsMusic X is ready. Restart now, or it installs the next time DeetsMusic starts. / DeetsMusic X is ready. Restart to roll back. / This version of DeetsMusic is no longer supported. Restart to update to X. **[Restart now] [Later] [Skip this version]** | Automatic mode lands here directly. No Skip for a rollback or a required version (under `minVersion`). "Later" counts as the close, so no Dismiss (toast.ts). Since Velopack (VELOPACK.md §1, F1 A) a downloaded version installs at the next start; Skip deletes its package (`update_discard`). |
| `gpu.ts` — the graphics card is back (2026-10-11; rewritten 2026-10-20, §10.6) | sticky warn **question** | The graphics card is back. Restart to use it. DeetsMusic also restarts by itself when its window is hidden. **[Restart now] [Later]** · a failed restart: Couldn't restart DeetsMusic. Close it and open it again. | Only while the window is on screen and Rust says a hardware adapter works again; hidden, the app restarts by itself and no toast shows. Once per session. "Later" counts as the close. No toast while the card is not ready: Reduce motion keeps the app smooth meanwhile. Off shows nothing. [GRAPHICS-FALLBACK.md §10.6](../features/GRAPHICS-FALLBACK.md) |
| `gpu.ts` — no working graphics card on this PC (2026-10-20) | sticky info, **[OK]** | Save + tell: DeetsMusic draws in software on this PC, so it keeps motion low. · Tell only: DeetsMusic draws in software on this PC, so it may feel slow. Settings › Motion › Reduce motion helps. | Only when the app STARTED in software and no hardware adapter works; once per install (`deets.gpu.noCardTold`). Off shows nothing. [GRAPHICS-FALLBACK.md §10.9](../features/GRAPHICS-FALLBACK.md) |
| `updater.ts` — download or install fails | warn | Couldn't download the update. DeetsMusic will try again later. / Couldn't download that version. Try again later. / Couldn't get DeetsMusic X. Try again later. / Couldn't install the update. Try again. / A dev build doesn't update. | A failed scheduled **check** has no toast: the log and the Settings › Updates status line carry it. |

**Recovery bounds (2026-09-13).** Failures arrive without bound, so every layer caps itself:
Rust `refetch_after_401` fetches from the mint at most once per 10 min and never when the
rejected token is no longer the live one; `apple_check` answers from a 60 s cache (forced checks
≥ 10 s apart); `recoverFromFailure` coalesces concurrent failures into one check and allows one
retry per 30 s; `onMusicKitTrouble` starts one recovery per 30 s. A play click that fails runs
the check, re-configures MusicKit if the token was swapped (`syncDeveloperToken`, once per new
token), and retries once; a named cause suppresses "Couldn't play".

**Sign-in routes closed the same day.** A `/v1/me` 403 in Rust emits `apple-signin-rejected`
(once a minute) → `apple-health` runs the cached check → "Apple Music signed you out", and the
library sync's own toast stays quiet whenever the check names a cause. A token the sign-in page
delivers is checked before it is saved (403 twice → "Apple Music didn't accept the sign-in";
the page clears its storage first, so a retry really signs in). The authorization restore
re-injects only when the check says the sign-in works. Sign-out clears MusicKit's in-memory
token without MusicKit's logout call.
| `diary-card.ts` `changeScale` — the scale changed on an entry with scores, Rescale scores = Ask (2026-09-24) | info, sticky **question** | *“OPIA” is now out of 5. Rescale its 6 scores too? 7/10 becomes 3.5/5.* **[Rescale] [Keep numbers]** | His call 7B: a typed number never changes without telling you. The scale has already changed when it shows, so Keep numbers (or Dismiss) leaves it as is. DIARY.md §5 |
| `diary-card.ts` `askDelete` — Delete Review (2026-09-24) | warn, sticky **question** | *Delete your review of “OPIA”? Its notes and scores go with it.* **[Delete] [Cancel]** | No Undo, so it asks first. DIARY.md §6 |
| `diary-card.ts` `deleteFolder` — Delete Folder (2026-09-25) | info | *Deleted the folder “F”. Its reviews stay.* **[Undo]** | The destructive-action rule: a folder delete can be undone, so it runs at once. Undo remakes the folder under its old name and files its entries back (a new id). A failed Undo shows the Diary's save warn. |
| `diary.ts` `copyDiaryExport` — Export (a tile, the hero, Ctrl+Enter on a Compass Diary row), and every finish (the check, Mark as Done, a drag into Completed: the `onDiaryDone` listener, DIARY.md §7) (2026-09-24) | success / warn | *Review copied.* / *Couldn't copy the review.* | success shows under the Everything tier, like *Link copied.*: the clipboard shows nothing else. DIARY.md §10 |
| `diary-card.ts` — a Diary write or open fails | warn | *Couldn't save that to your album review.* / *Couldn't open “Title” in your album reviews.* / *A scale's top is a number above 0.* / *Couldn't make the folder.* | The last is the scale menu's own field refusing its text |
| `search-card.ts` — a click on an unreleased row · `player.ts` `playTracks` — a play whose songs are all unreleased (2026-09-24) | warn | *“Title” is not out yet. Coming 09/25.* / *These songs are not out yet. Coming 09/25.* (past the date: *…is not on Apple Music yet.*) | His call 2B. warn, because the click did nothing and this is why (§2). The row click never reaches the player; the player's line covers the agent and every other card. SEARCH.md §Unreleased songs |
| `player.ts` `restrictedNotice` — a load fails with `CONTENT_RESTRICTED` | warn | Your Apple ID doesn't allow explicit songs. Turn on explicit content in your Apple account settings, then try again. | Raised from the load's catch, so every surface gets it (a click, Next, a heal). Shown 8 s (a long text), and at most one per 8 s, so a repeat is held back only while one is on screen. `playTracks` and the Keep Queue drop skip their "Couldn't play" for it. QUEUE.md § Restricted songs (2026-11-16). |
| `player.ts` `playTracks` — a play click fails | warn | Couldn't play “Title”. / Apple Music no longer offers “Title”. (or "these songs") | Every card and the agent go through it; the callers only log. Raised 1.4 s after the failure, and skipped when the dead-song toast has named the same song (desk-forced 2026-09-13: a dead id used to show both). The second text is for a play whose songs are all **already known dead**: `playContext` now refuses it before the model changes (`nothing to play: …`, a 400 for the agent). Before, it returned quietly, left the dead song as Now, and reported success. |
| `player.ts` `queueTracksNext` / `Later` | warn | Couldn't add to the queue. | |
| `favorites.ts` `setLoved` — the Apple write fails | warn | Couldn't update Favorites for “Title”. | The ♥ has already flipped back; the toast says why. |
| `favorites.ts` `setAlbumLoved` / `setPlaylistLoved` — the Apple write fails (2026-09-24) | warn | Couldn't update Favorites for “Name”. | An album or playlist ♥ (CONTEXT-MENUS.md §3b); flipped back first, as a song's. |
| `favorites.ts` `setAlbumLoved` — a Library album with no Apple id | warn | Couldn't find “Name” on Apple Music. | The song → album hop found no album (an upload, a withdrawn album). |
| `suggest.ts` `setSongMark` / `setArtistMark` / `setAlbumMark` — the write fails (2026-10-16) | warn | Couldn't update Suggest Less for “Name”. | The mark has already flipped back, as the ♥ does (SUGGEST-LESS.md §6). |
| `suggest.ts` `clearMarks` — Settings › Playback › Suggest Less marks › Clear (2026-10-16) | success, 6 s | *Cleared N Suggest Less marks.* **[Undo]** | Undo puts every mark back. |
| `player.ts` `noteSuggestSkips` — Suggest Less stepped over a song in a queue or on a station (2026-10-16) | info, 6 s | *Skipped “Title” — Suggest Less.* / *Skipped N songs — Suggest Less.* **[Undo]** | Skips within 0.8 s make one toast. Undo plays the first skipped song now, as a pick: in a queue on top of Up Next (`playTracksKeepQueue`); on a station a break-out, and the station comes back after it. A live station is never skipped, so it shows none (SUGGEST-LESS.md §6). |
| `track-store.ts` — a sync `error` event | warn, 6 s | Library sync stopped at N of M songs. Try Refresh in Library. / Couldn't sync your library. Check your connection. | One listener for every sync (startup and the Library ⟳). The spinner alone just stops. **2026-09-29:** an error with `busy` (Apple's 429 back-off holds) shows neither text: the user's own pass gets the busy toast (`tellBusy`, apple-health.ts — usually already on screen from the 429, so nothing is added), a background pass stays quiet (APPLE-CALLS.md §6a). |
| `playlists.ts` Add to Playlist ▸ | warn | Couldn't add to the playlist. / Couldn't create the playlist. | The shared menu entry, including its "New Playlist…" field. |
| `web.ts` Make playlist | warn | Couldn't make the web playlist. | The create or the add failed. A failed build or search says so in the panel's status line, not a toast. |
| `web.ts` `webAtListEnd` — a list ended and its web plays (2026-09-29) | info | Playing “X Web”, a web from what just ended | PLAYLIST-WEB.md §12. The music changes on its own, so the toast says why. A failed build shows nothing: the finished list waits, paused (`web:listEnd` in the ring). |
| `playlist-expiry.ts` check (2026-09-17) | info | Deleted the expired web playlist “X Web”. / Deleted N expired web playlists. **[Undo]** | PLAYLIST-WEB.md §10.6: one toast per check for every temporary web playlist past its date. The user may not see it (the user's call). |
| `playlist-expiry.ts` Undo | warn | Couldn't bring back one web playlist. / Couldn't bring back N web playlists. | `playlist_restore` failed. |
| `playlists-card.ts` Keep Playlist | warn | Couldn't keep “X”. | `playlist_keep` failed; the date stays. |
| `user-files.ts` `addPicture` — Glass › Canvas › Picture: Choose, a file dropped on the row, or a rule's "Choose a picture…" (2026-09-24; moved from wallpaper.ts 2026-09-27) | warn | “file” is not an image DeetsMusic can read. / Couldn't save the picture. | The playlist cover's words for the same failure. A good choice shows no toast: the canvas changes. COVER-WALLPAPER.md §8, RULEZ.md §5 |
| `user-files.ts` `addSound` — a rule's "Choose a sound…" (2026-09-27) | warn | “file” is too large. A sound can be 2 MB at most. / “file” is 12 s long. A sound can be 5 s at most. / “file” is not a sound DeetsMusic can play. | The three refusals of RULEZ.md §5.1; a good choice shows no toast: the Do names it |
| `settings-card.ts` — right-click › Delete picture (2026-09-27) | warn, sticky, Delete / Keep | Delete “Blue”? A rule that shows it will stop. | The playlist delete's question idiom. Delete removes the file; the canvas falls back to the first picture left, or none |
| `playlists-card.ts` — cover, create, edit | warn | “file” is not an image DeetsMusic can read. / Couldn't save the cover. / Couldn't create the playlist. / Couldn't create the folder. / Couldn't rename “X”. / Couldn't move the song in “X”. / Couldn't delete “X”. | The file picker and a file dropped on the hero cover share the path. A failed move puts the stored order back. |
| `playlists-card.ts` — Delete Playlist with songs | sticky error **question** | Delete “X” and its N songs? This can't be undone. (+ Its copy on Apple Music stays and will show in your list.) **[Delete] [Cancel]** | PLAYLISTS.md §10.3. An empty playlist is deleted with no question. The second sentence only when the playlist has a live Apple copy. |
| `playlists-card.ts` — Delete N playlists (the picked set) | sticky error **question** | Delete N playlists and their M songs? This can't be undone. (+ N copies on Apple Music stay and will show in your list.) (+ N playlists you picked are on Apple Music, and stay.  — is/stays in the singular) **[Delete All] [Cancel]** | PLAYLISTS.md §10.3 bulk delete. Always asks, even for empty playlists. Added 2026-09-17. |
| `playlists-card.ts` `undoToast` — Remove from Playlist, Remove N picked, Delete Folder, Remove Cover, Generate Cover › Mosaic (2026-09-25) | info | Removed “Song” from “X”. / Removed N songs from “X”. / Deleted the folder “F”. Its playlists stay. / Removed the cover of “X”. / “X” shows the mosaic again. **[Undo]** — and *Couldn't undo that.* (warn) when the Undo fails | The destructive-action rule (his call, 2026-09-25): what can be undone runs at once and offers Undo; what cannot asks first, with Cancel. Undo puts the songs back at their old positions, remakes the folder under its old name with its playlists (a new id: a moved folder row goes back to the default order), and saves the old cover again (read back from its cover link before the write). Delete Playlist still asks: a restore is a new id without its Apple link, pins or place. |
| `playlists-card.ts` — Delete N playlists, the result | success / warn | Deleted N playlists. / Couldn't delete N playlists. | One toast for the whole run. The warn names only the ones that failed; the rest are deleted. Added 2026-09-17. |
| `sleep.ts` — the sleep timer (NEXT-VERSION §17) | info | Sleep in 1 minute. **[+15 min]** / Sleep timer off. **[Undo]** | The first once per arm, only while music plays; +15 min sets a fresh 15-minute countdown. The second when a hand on the volume (the pill, the stage row, the tray, the agent) lands during the wind-down; Undo re-arms the same mark or chip. Added 2026-09-15. |
| `playlist-export.ts` — Export to Apple Music / Make a New Copy | once-notice `info` → `success` / warn | Made “X” on Apple Music. DeetsMusic can't rename, reorder, or delete it there; use the Music app. Turn this off in Settings › Apple Music. **[Settings] [Got it]** / Made a new “X” on Apple Music. The old copy is still there. / Couldn't export “X” to Apple Music. | `deets.notice.exportOneWay` (`onceKey`) the first time; [Settings] opens the Export playlists row. Skipped uploads are named (" 2 songs skipped: “A” and “B” aren't in the Apple Music catalog.", §10.5) and, like a partial append failure, turn it into a `warn`. PLAYLISTS.md §6. |
| `playlist-export.ts` — Send New Songs | success / sticky warn **question** | Added N songs to “X” on Apple Music. / The Apple copy of “X” is up to date. / Apple Music can't copy every change to “X”. DeetsMusic can add N songs (…) at the end, but it can't remove “A” and “B” or change the order. **[Add N songs] [Make a New Copy]** / The Apple copy of “X” is gone. **[Make a New Copy]** | Was "Add New Songs to Apple Copy". The question comes BEFORE any write and shows under every tier (§4). Since 2026-09-29 **[Add N songs]** reads the plan again (one read) and sends what is still new: *The Apple copy of “X” already has the new songs.* when nothing is. |
| `playlist-export.ts` — a second Export / Send / Get while one runs (2026-09-29) | info | DeetsMusic is still working on “X” with Apple Music. | One Apple write per playlist at a time. A second press read the same plan and sent every new song twice, or made two copies. |
| `playlist-export.ts` — Get New Songs | success / warn | Added N songs from Apple Music to “X”. / “X” already has every song from its Apple copy. / The Apple copy of “X” has no new songs. / Couldn't read the Apple copy of “X”. / The Apple copy of “X” is gone. **[Make a New Copy]** | PLAYLISTS.md §10.4. No question: nothing local is lost. *has no new songs* is the Only new wording (`playlistGetNew`, PLAYLISTS.md §12, 2026-09-29): it never claims the playlist has every song. |
| `playlist-export.ts` — Match the Apple Copy (2026-09-29) | red sticky **question** → info with Undo / success / warn | Make “X” match its Apple copy? It adds N songs and removes M songs, and takes the Apple order. You can undo it. **[Match] [Cancel]** (order only: *It changes the order only.*) → “X” now matches its Apple copy. **[Undo]** / “X” already matches its Apple copy. / Couldn't match “X” to its Apple copy. / Couldn't read the Apple copy of “X”. / The Apple copy of “X” is gone. **[Make a New Copy]** / Couldn't undo that. | PLAYLISTS.md §12. It replaces local rows, so it asks first with the counts (his call) AND offers Undo after (§6). The question holds the read songs: [Match] writes them with no second Apple read. |
| `playlists.ts` — Add to Playlist ▸ an Apple playlist | sticky info **question** (first add only) / success / warn | Add to “X” on Apple Music? DeetsMusic can't remove songs from it afterwards. **[Add] [Cancel]** / Added N songs to “X” on Apple Music. / …Couldn't add N songs. / (the named-skips line) / Couldn't add to “X” on Apple Music. | PLAYLISTS.md §10.9. [Add] writes `off` to `deets.notice.appleAdd`; after that the add goes at once. |
| `playlists-card.ts` — Import to Edit | success / warn | Imported “X”. You can edit it here. Apple Music ▸ Send New Songs adds its new songs to the original. / Imported “X” as a copy you can edit. The copy doesn't change when Apple Music changes the original. / Couldn't import “X”. | PLAYLISTS.md §10.9. The Send New Songs sentence shows only while Export playlists is on. |
| `drop-actions.ts` — a drop on the Queue card | success / warn | Added “Song” to Up Next. / Added N songs to Up Next. / Couldn't add to the queue. | DRAG-DROP.md §3. No success when nothing was playing (the songs start). The warn covers a failed Search fetch; `queueTracksAt` raises its own. |
| `drop-actions.ts` — a drop on a local playlist | success / warn | Added “Song” to “X”. / Added N songs to “X”. / Couldn't add to the playlist. | A drop on an editable Apple playlist rides the Add to Playlist ▸ Apple row above (its question, its texts). |
| `listen-later.ts` — Listen Later (2026-11-01) | success / info / warn | Added “Song” to “Saved for the Right Day”. **[Undo]** / Added N songs to “…”. **[Undo]** / Already in “…”. / Couldn't save for later. | The menu row and the Compass verb ([LISTEN-LATER.md](../features/LISTEN-LATER.md) §2.1). The words copy the drop's. The name is the list's own, so a rename shows. Undo takes out the songs that went in, found by their ids, not their rows. |
| `listen-later.ts` — a skip took a song off the Later list (2026-11-01) | info | Took “Song” off “Saved for the Right Day”. **[Undo]** / Took N songs off “…”. **[Undo]** | Remove from Later list automatically, on a skip ([LISTEN-LATER.md](../features/LISTEN-LATER.md) §9). Skips within 5 s share one toast; Undo puts each song back in its old row. A full play's removal has no toast. |
| `drop-actions.ts` — a drop on the Library card | info | Those songs are already in your library. | Only when nothing was left to add. The add itself uses the `library-add.ts` rows above. |
| `drop-actions.ts` — a drop on Now Playing | — | (none) | The song starting is the feedback; a failed play is `playTracks`'s toast. |
| `replay.ts` — the weekly make | success | Replay updated: N songs from this week. | `all` tier. |
| `settings-card.ts` — Settings › Bugs › Send | sticky success **with an action** | Bug sent. Copy the link to find it again. / Suggestion sent. Copy the link to find it again. **[Copy link] [Dismiss]** | Added 2026-09-15 (LOGGING.md §The report form). Sticky with its own action, so it shows under every tier and never times out: the link is the only way back to the post. **The link is never in the text** — toast text reaches the diag ring and the log, and the code is a credential. [Copy link] uses `copy-link.ts` ("Link copied."). The report also appears under My reports. |
| `settings-card.ts` — Reset › **Row order** | info (sticky) → success (6 s) | Put every row and section back in its built-in order? [Confirm] [Cancel] → Row order reset to the built-in order. [Undo] | Added 2026-09-20 ([MOVABLE-ROWS.md](../features/MOVABLE-ROWS.md) §13.5). Not a settings key, so it does not ride `RESET_GROUPS`: Confirm clears the `row_order` table, Undo writes the whole snapshot back. Offered only when there IS an order; with none, the button flashes *Default*. **A move itself has no toast** — the screen already shows the result. |
| `settings-card.ts` — Reset › any row | info (sticky) → success (6 s) | Reset {group} to the defaults? [Confirm] [Cancel] → {group} reset to the defaults. [Undo] | Added 2026-09-15. Confirm takes the snapshot, then writes `DEFAULTS` (and the first-launch theme and skin); Undo writes the snapshot back. The Undo toast shows under every tier (§4). |
| `settings-card.ts` — My reports › Refresh / Close | warn | Couldn't reach the support server. Check the connection and try again. / Too many requests in a short time. Wait a minute and try again. / Reports are switched off for now. Try again later. / The support server didn't close the report. Try again later. | Added 2026-09-15. The text is `report.rs`'s error. Refresh warns only when no report could be checked; a partial failure keeps the last known tags. |
| `report-replies.ts` — the daily check of My reports finds an owner reply | info **notice** (`dismissKey: deets.notice.reportReplies`) **with an action** | Aditya or DeetsMusic Support replied to your suggestion or bug report, with its title **[Open] [Don't show again] [Dismiss]** | Added 2026-10-26 (his call: a filer learns about his reply with no contact details; DeetsSolutions docs/support.md, "Replies reach the filer"). One toast per report, once per reply. Open = My reports' Open (the thread in the browser; the New reply dot goes). Don't show again also stops the checks. A failed check is silent: the next one tries again. |
| `room.ts` — a room command the host keeps | info | The host keeps that control in this room. | Added 2026-09-17 (ROOMS.md §8). The worker answers `denied`; the app greys the control too, so this is the rare race. |
| `room.ts` — Play while the host keeps Play/pause | info | The host starts the music in this room. | Added 2026-09-17 (ROOMS.md §12.3). Pause is never refused: it stops this app instead. |
| `room.ts` — removed by the host | info | The host removed you from the room. | Added 2026-09-17 (ROOMS.md §7). |
| `room.ts` — the room ended | info | The room ended. | Added 2026-09-17. Both reasons (the host left, the host ended it) read the same: the member does not care which. |
| `room.ts` — an app below `minV` | warn (sticky) | Update DeetsMusic to join this room. | Added 2026-09-17 (ROOMS.md §5.1). Sticky: it is the whole answer to "why can't I join?". |
| `room.ts` — the room is full | warn | That room is full. | Added 2026-09-17 (32 members, ROOMS.md §11). |
| `room.ts` — a bad code typed | warn | That is not a room code. A code is 8 letters and numbers. | Added 2026-09-17 (ROOMS.md §6). |
| `room.ts` — start / join failed | warn | Couldn't start a room. {why} / Couldn't join that room. {why} | Added 2026-09-17. `{why}` is the server's own words — the address may simply not be deployed yet. **Narrowed 2026-09-20:** a server STATUS no longer reaches this line; it goes to `busy.ts` below, so "answered 429" is not shown to anyone. **2026-09-29:** `{why}` goes through `plainError` (src/plain-error.ts): words written for a person stay, system text ("Failed to fetch") becomes *Check your connection, then try again.* |
| `friends.ts` — add / rename / remove a friend, or paste a key, failed (2026-09-29) | warn | The Rust sentence (*That is not a friend code.*, *They are already on your list.*) / Couldn't add that friend. Try again. / Couldn't rename that friend. Try again. / Couldn't remove that friend. Try again. / Couldn't use that key. Your friend code did not change. | Was `String(e)`, which showed "Access is denied. (os error 5)". `plainError` keeps a sentence; the raw text goes to the ring as `friends:failed`. |
| `compass.ts` — a web from the bar failed (2026-09-29) | warn | web.ts's own words (*Nothing found for “X”*) / Couldn't make a web from “X”. Try again. | `plainError`; the raw text goes to the ring as `web:compassFailed`. |
| `busy.ts` — a social service is busy | warn | {Friends\|DeetsRooms} is busy right now — it will come back on its own. Your music is not affected. | Added 2026-09-20 (FRIENDS.md §5.2). **At most once per service per 10 minutes**, never in the first 20 s after launch, and never within 3 s of a song starting. Never per retry: the reconnect has its own backoff. |
| `busy.ts` — the kill switch | warn | {Friends\|DeetsRooms} is switched off right now. Your music is not affected. | Added 2026-09-20. A 429 is temporary and a 503 is not, so this one does not promise it comes back. |
| `friends.ts` — asking to listen along | info | Asking to listen along… | Added 2026-09-20 (FRIENDS.md §16.2). |
| `friends.ts` — somebody is listening along | info | {Name} is listening along. | Added 2026-09-20. The host is TOLD, never asked — the setting already answered (FRIENDS.md §16.2). |
| `friends.ts` — they are not offering it | info | {Name} is not letting people listen along right now. / {Name} is in somebody else's room, so there is nothing to join yet. | Added 2026-09-20. Two reasons, because "nothing happened" is not an answer. |
| `friends.ts` — a friend invites you by name | info **(sticky, with actions)** | {Name} asked you to listen along. **[Join] [Not now]** | Added 2026-09-20 (FRIENDS.md §7, item 1). An INVITE was not asked for, so it asks — the rule the `deetsmusic://room?code=…` link follows. |
| `friends.ts` — they are offline | info | They are not online right now. | Added 2026-09-20. |
| `airplay.ts` — a dropped speaker came back | info | Reconnected to {speaker}. | Added 2026-09-25 (AIRPLAY.md §13.3). The speaker dropped the session (a PC sleep, a Wi-Fi drop) and a reconnect try worked; the music plays again if the drop paused it. |
| `airplay.ts` — a dropped speaker did not come back | error (sticky) **[Try again]** | Lost {speaker}. The music is paused. / Lost {speaker}. | Added 2026-09-25 (AIRPLAY.md §13.3). All 3 reconnect tries (about 30 s) failed. Sticky: it can come while nobody watches. The second text when nothing was playing. Try again connects, then plays if the drop paused the music. |
| `friends.ts` — added / removed a friend | info | {Name} will appear here once they add you back. / {Name} is off your list. **[Undo]** | Added 2026-09-20 (FRIENDS.md §3, mutual add). The Undo is timed, so it never queues (§4a). |
| `friends.ts` — an app below `minV` | warn (sticky) | Update DeetsMusic to use Friends. | Added 2026-09-20. |
| `friends.ts` — a friend's code arrives with a key that is not the pinned one | warn (sticky) | A different key is using {Name}'s friend code, so DeetsMusic ignores it. If you know {Name} changed keys, remove {Name} and add them again. | Added 2026-09-29 (FRIENDS.md §19, the key pin). Once per friend per launch; the drops go to the ring as `friends:key-changed`. Sticky: the user must know, and the moment has no timer. |
| `room-friends.ts` — a room member asks to be friends | info **(sticky, with actions)** | {Name} wants to add you as a friend. **[Add] [Not now]** | Added 2026-09-26 (FRIENDS.md §18, F2A). An ask, so it takes the queue's priority. Closed by the room ending, or by Add friend on their row. Not now tells them nothing (F4A). |
| `room-friends.ts` — the mutual add is done | info | {Name} is now your friend. / {Name} is already your friend. | Added 2026-09-26. Both sides, once each. Replaces `addFriend`'s "once they add you back", which is wrong here. |
| `room-friends.ts` — the ask did not go | info / warn | This room can't carry a friend ask yet. Add them by code in Friends. / {Name} has left the room. / Couldn't send your friend code. (warn) | Added 2026-09-26. The first is a rooms worker from before the relay. |
| `room-friends.ts` — no friend code could be made | warn | Couldn't make your friend code. | Added 2026-09-26. |
| `friends-panel.ts` — Copy my key | warn (sticky) | Your key is copied. It IS you — anybody who has it can be you to your friends. Paste it only into DeetsMusic on your own PC. **[Got it]** | Added 2026-09-20 (FRIENDS.md §2a). Sticky and `warn`: it is a credential leaving the app. |
| `friends-panel.ts` — Paste a key | warn **(sticky, with actions)** | Use the key on the clipboard? This PC stops being its current friend code, and friends who added the old one will not see you. **[Use it] [Cancel]** | Added 2026-09-20. A question, so it jumps the sticky queue (§4a). |
| `room.ts` — songs the room cannot carry | info | 1 song isn't in Apple's catalog anymore, so the room skipped it. / N songs aren't in Apple's catalog anymore, so the room skipped them. / … so the room can't play them (all of them) · plus "1 song has no length yet" / "N songs have no length yet", joined with "and" | Added 2026-09-17 (ROOMS.md §5.3); **reworded 2026-10-16** (his words for the catalog case, ROOMS.md §21.6): the old "only in your library" was wrong for songs Apple sends with no catalog id. The no-length case was split out the same day (the room's clock needs a length). |
| `room.ts` — a station in a room, web port only | info **with an action** | A station cannot play in a room. Leave the room first. **[Leave room]** | Added 2026-09-17 (ROOMS.md §10). Since 2026-10-16 the app feeds a station to the room (§21.8); only the web port, which has no feeder, still says this. |
| `room.ts` — a station or list change under host-only *Change the queue* | info | The host keeps that control in this room. | Added 2026-10-16 (ROOMS.md §21.8). Said before anything is sent, the same words the worker's `denied` gets. |
| `room.ts` — the station could not start in the room | warn | Couldn't start “{station}” in the room. | Added 2026-10-16 (ROOMS.md §21.8). MusicKit gave no songs, or the load threw; the reason goes to the ring as `room:feederFailed`. |
| `room.ts` — the worker refused a change | warn | That was too fast for the room. Try again in a few seconds. (`rate`) / The room didn't take that change. Try again. (`too-large`, `bad-packet`, `bad-json`, `bad-message`, and since 2026-10-29 `unknown-command`: a room server older than the app, ROOMS.md §22) | Added 2026-10-16 (ROOMS.md §21.1). A 4,000-song click was refused as too large and the app only logged it, so the click did nothing. A refusal is never silent now. |
| `room-panel.ts` — Copy code / Copy invite link | info | Room code copied. / Invite link copied. / Couldn't copy that. | Added 2026-09-17. |
| `main.ts` — an invite link arrived | info (sticky) **with actions** | Join listening room K7QM-4XHT? **[Join] [Not now]** | Added 2026-09-17 (ROOMS.md §1). Any page can open a `deetsmusic://` link, so nothing joins on its own. |
| `main.ts` — an invite while already in a room | info | Leave the room you are in before you join another. | Added 2026-09-17. |
| `stats.ts` — Rewind unlock at 50 starts | info | Rewind unlocked: your listening, ranked. Pick it from any slot's title. | `all` tier (the card also just appears in the pickers, as before). |
| `layout.ts` — Hide from picker (the picker's right-click) | info **with an action** | Diary is hidden from the picker. Show it again in Settings › Cards. **[Undo]** | Added 2026-10-10 ([HIDE-CARDS.md](../features/HIDE-CARDS.md) §5), his words. Undo shows the card again and puts it back in the slot it left. An Undo is admitted under every tier. |
| `agent-settings.ts` — an agent set a setting, Agent changes settings = Allow (2026-09-15) | info | An agent set *Keep on top* to *Always*. | The quiet notice every agent write gets (AGENT.md §6). With = Ask, the sticky question "An agent wants to set …" **[Allow] [Not now]** shows instead, and the reply to the agent is `pending`. Ledgered 2026-09-27 |
| `agent-writes.ts` `update skip` — an agent skips a version, Agent changes settings = Ask (2026-09-29) | info, sticky | An agent wants to skip DeetsMusic *0.26.0*. **[Allow] [Not now]** | The same gate as `settings set`: Off refuses it, Allow writes it with the quiet "An agent skipped …" line. `update mode` now goes through `settingsWrite` itself |
| `info-box-menu.ts` — right-click a Last.fm facts box › Hide artist info / Hide album info / Hide song info (2026-10-13; the song's 2026-10-17) | info **with an action** | Artist info hidden. Settings › Playback brings it back. **[Undo]** (or *Album info hidden…*, *Song info hidden…*) | Turns the box's row off (`showArtistInfo` / `showAlbumInfo` / `showSongInfo`) at once and hides that box; Undo turns it on and shows the box in place. His call (LISTENERS.md §7.1) |
| `player.ts` `clearQueueWithUndo` — the Queue's right-click › Clear Queue, and the Compass (2026-10-29) | info **with an action** | Cleared *N songs* from the queue. / Cleared the *N songs* you added to the queue. **[Undo]** | The menu row asks *Confirm?* first; the Undo is the way back (his call 1A). QUEUE.md § Clear Queue |
| `home-card.ts` — right-click a Home tile › Hide (2026-09-15) | info **with an action** | Hid *Name* **[Undo]** | The destructive-action rule (§6): a hide can be undone, so it runs at once and offers Undo. HOME.md §5. Ledgered 2026-09-27 |

**Investigated, not built — a library playlist Apple no longer has** (FUTURE-SETTINGS §18
candidate 3). The mirror sync `DELETE`s and re-inserts `apple_playlists` from Apple's own
list, so a playlist Apple has dropped never survives a sync; and the count backfill already
persists a tracks-endpoint 404 as `track_count = 0` (Apple's empty-playlist quirk,
`provider.rs`), so it never re-asks. The 404 that repeats per launch is an *empty* playlist
being opened, not a gone one. Nothing to toast; if a real "gone" case shows up in the log,
it needs one extra `GET /v1/me/library/playlists/{id}` to tell the two apart first.

**Still waiting on its own feature:** the AirPlay firewall preface (AIRPLAY.md §9 item 5).
The planned playlist-cover notice (`deets.notice.coverLocal`) is dropped (2026-09-14): a
custom cover never reaches Apple, and PLAYLISTS.md §6 says so. Add it to the export notice
text if desk testing shows users expect the cover on the Apple copy.

**The mint's remote config (built).** Rust keeps the config from the token response
(`remote_config()`, `apple_remote_config`). `main.ts` shows its `notice` (row above, with
`noticeUrl` as an Open button), and `updater.ts` reads `minVersion` to make an update required
(the updater rows above, 2026-09-14).

## 6. Rules for new call sites

- Keep the console/diag line. The toast is the user's copy; the log is ours.
- A failure the user can do nothing about is a `warn`. Reserve `error` for "act or know".
- Silent success stays the doctrine (FAVORITES.md); a `success` toast is for actions with
  **no other visible result** (a clipboard write) and rides the `all` tier.
- **A destructive action** (his call, 2026-09-25): if it can be undone, it runs at once and
  its `info` toast offers **[Undo]**. If it cannot, it asks first in a sticky question whose
  decline button reads **Cancel**. "Can be undone" means the Undo gives back the same thing,
  not a copy with a new id that loses links, pins or place. An offer (Join / Not now) and a
  two-way choice whose second button acts (Delete / Keep the post) are not declines.
- Name things, never ids. Resolve through `trackById` / the playlist name before calling.
- **Put every name in curly quotes** (`“${p.name}”`). `toast.ts` logs the text with each
  quoted span replaced by `“…”`, because a bug report sends the log (LOGGING.md §The report
  form, privacy pass). An unquoted name reaches the log. Never put a link or a code in the text.
- Main window only. The tray panel keeps the console.
- No copy in `toast.ts`. If a string will be reused, it lives with its caller.
- Write the text so an agent can act on it too. Every `warn` / `error` raised during an
  agent request goes back in its reply as `notices`, under any tier (`onToast` observer,
  `np-bus.ts`; AGENT.md §3). Say what failed and name the song.
