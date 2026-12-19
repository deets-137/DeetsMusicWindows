---
status: foundation
desk_test: none
sources: [src/stats.ts, src-tauri/src/heal.rs, src-tauri/src/library.rs, src/track-store.ts, src/library-card.ts]
updated: 2026-12-19
---
# DeetsMusic — Data Architecture

The [Fetch snapshot](../integrations/LOCAL-DATA.md#companion-library) uses
temporary triggers on the shared SQLite connection after the first ready
companion check. Edits and counter changes commit together. The session
distinguishes restarts. A short-lived worker uses the Library model once
per snapshot. The bridge checks the revision again before publishing.
No persistent index, migration, scheduled refresh or Apple sync is needed.

> The back-end half: how we authenticate, model music, fetch it, and cache it.
> UI lives in [UI-ARCHITECTURE.md](UI-ARCHITECTURE.md). For "where are we / how do
> I run it", see [HANDOFF.md](../HANDOFF.md).

The guiding rule mirrors the UI's: **the front-end only ever sees our normalized
model — never a raw Apple (or future Spotify) shape.** Normalization lives in Rust.

---

## 1. The shape of it

```
  Frontend (TS)                Rust (src-tauri/src/)
  ─────────────                ─────────────────────
  apple.ts     ──invoke──▶     apple.rs      auth + AppleProvider (normalizer)
  library.ts   ──invoke──▶     library.rs    SQLite cache + sync orchestration
                               provider.rs   MusicProvider trait (the boundary)
                               model.rs      Track / Album / Artist / Playlist / Artwork
                               lib.rs        wiring: state, DB open, command registry
```

The diagram is the first slice (2026-06). `src-tauri/src/` now holds about 45 modules (the
file map is HANDOFF.md › File map); the shape is the same: each feature's commands live in
its own `.rs` file, and every command that takes the database runs on the database thread
(§5).

- **Rust owns** secrets, network calls, normalization, and the cache.
- **Frontend** calls commands, renders our model, and listens for sync events.
- Adding **Spotify** later = a new provider impl + adapter in Rust; **zero UI change** for the
  read side. The full plan (ids, merge, auth, the second playback backend, what the ~20
  direct Apple commands need) is [PROVIDERS.md](../integrations/PROVIDERS.md), designed 2026-09-15.

---

## 2. Auth — the loopback browser flow

> Two tokens, two different problems. The **developer token** is minted from the MusicKit
> `.p8` and identifies the *app*; the **music-user token (MUT)** comes from the flow below and
> identifies the *listener*. This section is about the MUT. **The developer token is off the
> client:** a release build never signs one. It takes it from the mint on the DeetsSupport
> Worker and caches it in `developer-token.json`; only a debug build with a local `apple.json`
> + `.p8` signs its own (`apple.rs`, "Developer token: the cache, the dev seam and the mint").
> See [RELEASE.md](../ops/RELEASE.md) §7.

The in-app webview **cannot open OAuth popups** (a known Tauri/WebView2 limitation,
[tauri#14263](https://github.com/tauri-apps/tauri/issues/14263)), and MusicKit's
`authorize()` is popup-based — so in-app auth hangs forever. We sign in via the
**user's real browser** instead, which is also our permanent approach.

Flow (`apple_begin_auth`):
1. Rust gets an Apple **developer token**: from the mint in a release build, signed from the
   local `.p8` in a debug build (above).
2. Rust starts a **one-shot loopback HTTP server** on `127.0.0.1`, on the first free
   fixed port of 47831–47833 (the `origin` claim needs exact ports), and
   opens the user's default browser at it (via `tauri-plugin-opener` —
   cross-platform: Windows/macOS/Linux, no `cmd`/`xdg-open` shell-out).
3. The served page is the app's own themed sign-in page (see §6) — it loads
   MusicKit JS, configures with the dev token, runs `authorize()` (popups work in a
   real browser), and **POSTs the Music User Token back** to `/callback`.
4. Rust validates a random **nonce**, stores the MUT, and shuts the server down.

### Security guards (all implemented)
- Binds **`127.0.0.1` only** (never `0.0.0.0`) — unreachable off-machine.
- **Fixed port + one-shot**: server lives only during sign-in, exits on capture or
  5-min timeout. (Was an ephemeral port until 2026-09-13; see `AUTH_PORTS` in apple.rs.)
- **Nonce**: Rust embeds a random nonce in the page; the callback must echo it, so a
  stray local page/process can't inject a token. Page and callback are same-origin.
- **The MUT reaches the renderer for one path only:** `player.ts` asks Rust for it and gives
  it to MusicKit JS, which must have it to play (HANDOFF.md › Key decisions). No other page
  code reads it. The `.p8` never leaves Rust at all.
- **Not done:** the MUT is a plaintext file. Encrypting it with DPAPI is designed in
  [ideas/SECRETS-AND-CSP.md](../ideas/SECRETS-AND-CSP.md), not built.

The MUT is persisted to `<app_data_dir>/user-token.txt` (`safe_file::write_atomic`) and
reloaded on startup (`load_persisted_user_token`; an older copy in `src-tauri/secrets/` is read
as a legacy fallback), so sign-in survives restarts.

### 2a. Hosted sign-in page + deep link (decided 2026-09-13, built the same day)

> Replaces the `http://127.0.0.1:4783x` address in the browser with a real HTTPS domain.
> Apple sign-in is not OAuth: `authorize()` works on any page that has a valid developer
> token, so Apple needs no redirect URL. The design problem is only the return path.

**As built (2026-09-13).** The page is `../DeetsSupport/src/signin.js`; its look is
`src/signin/` there, a COPY of `src/styles/{palette,themes,skin,fonts}.css`, every font,
`app-icon.png` (Apple's Access Request icon) and `src-tauri/icons/signin/` (the page's mark,
the city at 48 CSS px in one file per screen density for its `srcset`, and the tab icon, the
head; `npm run icons` makes them, 2026-10-23), made by **`npm run signin:assets`** here
(RELEASE.md §1 lists it). A new font here is also a line in `signin.js`'s `FONTS`. The app
side is `apple.rs` (`begin_hosted`, `handle_link`, `accept_token`, `link_scheme`) and
`lib.rs` (the single-instance callback hands a `<scheme>://…` argv to `handle_link`; a debug
build registers `deetsmusic-dev://` on every launch; the release scheme comes from
`plugins.deep-link` in `tauri.conf.json`, and since Velopack (0.28.0) a release build registers
it with `register_all()` on every start; up to 0.27 the NSIS installer wrote it). Differences
from the plan below, each for a reason found while building:
- The page does not fetch `/token`: that route refuses any User-Agent that is not
  `DeetsMusic/…`. The Worker embeds the shared token in the page instead — one request,
  same rate limit and mint counter as `/token`. A page address with a bad or missing nonce
  renders "Start from DeetsMusic" with no token inside and costs no mint work.
- `apple_begin_auth` probes the page first: one GET of `/signin` with no query (the
  "start from DeetsMusic" page, no mint work), 8 s. Anything but a 200 HTML answer → the
  loopback page, logged as `sign-in: hosted page unreachable` — so a Worker that is up
  without the page (before its deploy) falls back too. So fork 5's fallback is
  automatic for a Worker outage; the Account-row link ("Browser page didn't load? Use local
  sign-in") covers a domain the browser cannot reach. `connect(local)` passes it through.
- A failure the page sees goes back as `<scheme>://auth?n=…&error=<reason>` (same
  automatic link + Return button), so the app's toast appears at once, not at the timeout.
- The page never says "Done". It says the app confirms the sign-in, because a stale tab,
  a second tab or a link after 5 minutes are all rejected by the app and the page cannot know.
- A link whose nonce does not match is IGNORED (the real link may still come); a link with
  no sign-in in progress is ignored and logged; a matching link is single-use (matched or
  expired, the pending sign-in is dropped). Starting the local page drops a pending hosted one.
- `handle_link` runs on the main thread (the single-instance callback); the Apple check
  on the delivered token runs on its own thread.
- **Cancel (added the same evening, after the first desk test).** While a sign-in waits,
  the Account button stays enabled and reads "Continue in your browser, or click again to
  cancel." A second click calls `apple_cancel_auth`: the pending link is dropped, the
  loopback server sees an abort flag within a second and frees its port, and `connect()`
  gets `Failed { "cancelled" }`, which paints the row back with no toast. A newer sign-in
  stops the older one the same way (`arm_abort`). The loopback page also reports its own
  close (a `pagehide` beacon to `/callback-error`, reason `page closed`) so the row does not
  wait five minutes; the hosted page cannot reach the app on close — the cancel click is
  the answer there.
- **Demo login (built 2026-11-04, for 1.4).** A button on the hosted page returns to the app
  in demo mode, for someone with no Apple Music: WEB-DEMO.md §17.
- Debug seam: `DEETS_SIGNIN_BASE=http://localhost:<port>` points a debug build at a
  `npx wrangler dev --remote --port <port>` session (remote, so the deployed secrets sign).
  The release build has no override. DEBUGGING.md §Sign-in.

**Terms**
- **Hosted page**: `https://music-api.deets.solutions/signin`, served by the DeetsSupport Worker.
- **Deep link**: a `deetsmusic://…` URL. Windows gives it to our exe.
- **Nonce**: a random one-time value. It proves that the link belongs to a sign-in the app started.

**Flow**
1. The user clicks Sign in. Rust makes a nonce and keeps it in memory for 5 minutes.
2. Rust opens `https://music-api.deets.solutions/signin?n=<nonce>&theme=<t>&skin=<s>&s=deetsmusic`.
3. The page fetches a developer token from `/token` (same origin, no CORS), then runs `authorize()`.
4. The page opens `deetsmusic://auth?n=<nonce>&mut=<MUT>` automatically, and also shows a
   **Return to DeetsMusic** button. The browser asks "Open DeetsMusic?"
5. Windows starts a second `DeetsMusic.exe` with the URL. The single-instance plugin
   (`lib.rs`, first plugin) forwards it to the running app. The second process exits.
6. Rust checks the nonce (match, not expired, not used), then stores the MUT with the
   existing capture code (`register_secret` → memory → `persist_user_token`) and sets
   `AuthStatus::Captured`. Since 2026-09-13 `apple.ts` polls `apple_auth_status` (not
   `apple_connection_status`), so the deep-link handler must set that status, and a rejected
   or expired link should set `Failed { reason }` so the Apple health toasts explain it.

**Decisions**

| # | Fork | Decision | Why |
|---|---|---|---|
| 1 | Page host | `music-api.deets.solutions/signin` | Same origin as `/token`, so no CORS. Adds one exact origin to `TOKEN_ORIGINS`, not three ports. The page is static, so the mint host stays D1-free (`index.js` router rule). |
| 2 | Page look | Themed | At Worker deploy, copy `src/styles/{palette,themes,skin,fonts}.css` + the two Liberation Serif fonts into the Worker. The page reads `theme`/`skin` from the query. An unknown value falls back to `lilac`/`press`. **Risk:** the copy is stale when the app adds a theme, so the copy step belongs in the release checklist. |
| 3 | Return trigger | Automatic link + **Return to DeetsMusic** button | After the Apple popup closes, the page can lose user activation. Chrome can then block the automatic link without a message. The button always works. |
| 4 | Dev build | Own scheme `deetsmusic-dev://` | The scheme is one HKCU registry entry that points to one exe. If `dev:app` registered `deetsmusic://`, it would take the scheme from the installed app. The page accepts only the two values `s=deetsmusic` and `s=deetsmusic-dev`. |
| 5 | Loopback page after ship | Keep for one release as a fallback (still in the app on 2026-10-14: the automatic fallback and the Account row's link) | The app shows a link: "Browser page didn't load? Use local sign-in". This covers a Worker outage or a blocked domain. Remove it in the next release if nothing uses it. |

**Security**
- **Any web page can open a `deetsmusic://` link.** Without the nonce, a hostile page could
  sign the user in to *its* Apple account. So: reject a link when there is no pending
  sign-in, when the nonce does not match, after 5 minutes, and after the first use.
- **Cold start:** if the app is closed, the link starts a fresh app with no pending nonce.
  That link is rejected. This is correct behavior, not a bug.
- **MUT in the URL:** it is briefly in the second process's command line. Programs that run
  as the same user can read that. They can already read `user-token.txt`, so the risk is not new.
- **The MUT never passes through the Worker.** The About/README privacy notice stays true.

**Implementation notes**
- `tauri-plugin-single-instance` needs its `deep-link` feature. Its callback ignores `argv`
  today and must parse the URL. Add `tauri-plugin-deep-link` with the scheme under
  `plugins.deep-link.desktop.schemes`: `deetsmusic` in `tauri.conf.json`, `deetsmusic-dev`
  in `tauri.dev.conf.json`. The dev build registers its scheme at runtime.
- *(Up to 0.27; since 0.28.0 the release build registers the scheme on every start,
  `register_all()` in lib.rs.)* Tauri's NSIS installer writes and removes the scheme's registry entry. `nsis/hooks.nsh`
  needs no change.
- `TOKEN_ORIGINS` (when it is turned on) = `http://tauri.localhost`,
  `https://music-api.deets.solutions`, and the three loopback ports until old installs are gone.
- Cost: no new Apple API calls. Each sign-in adds one page load and one `/token` fetch on
  the Worker.
- The browser stays signed in: MusicKit keeps the MUT in the hosted page's localStorage.
  `apple_disconnect` does not clear it. This already happens with the fixed loopback ports.

**Never reuse a stored sign-in (required, found 2026-09-13)**
- MusicKit stores the user token in the page's own localStorage (`media-user-token`). A page
  at a fixed address therefore keeps a token between sign-ins, and `authorize()` returns it
  without asking Apple — even after Apple has logged it out. On 2026-09-13 the loopback page
  handed back a dead token and said "Done!". The hosted page has a fixed address too, so it
  must clear its storage BEFORE `musickit.js` loads (the loopback page does:
  `localStorage.clear()` in `<head>`), and the app must check a delivered token with
  `/v1/me/storefront` before saving it (a 403 → `AuthStatus::Failed`), as the loopback
  capture now does.

**Apple's Access Request screen: name and icon (found 2026-09-13)**
- Apple's "Access Request" screen shows the sign-in page's **host** as the app name
  (`musickit.js` reads `location.host`) — today "127.0.0.1:47831". MusicKit has no name
  setting, so only the hosted page fixes it: it will read `music-api.deets.solutions`.
- The **icon** is a setting: MusicKit reads `app.icon` from `configure()` (passed on as
  `iconURL`), else `<link rel="apple-music-app-icon">`, else `apple-touch-icon-precomposed`.
  Our pages set none, so Apple shows a blank placeholder. With the hosted page, serve the DM
  icon (`app-icon.png`) over HTTPS from the Worker and pass it as `app.icon`. **Built:** the
  hosted page serves `/signin/icon.png` and passes it as `app.icon` (`signin.js` in
  DeetsSupport). An icon from a `127.0.0.1` page was never tried.

**RESOLVED — "Edge drops the link" was a dev-environment artifact (2026-09-13).** In the
first desk test Edge never opened `deetsmusic-dev://…` (no dialog; the console says *"the
scheme does not have a registered handler"*). **Cause: the key was never in the real
registry.** The dev app had been started from a Claude desktop session. The Claude app is
an MSIX package, and Windows redirects `HKCU\Software\Classes` writes from every process it
starts (its shells, and a `npm run dev:app` launched from them) into the package's private
hive (`%LOCALAPPDATA%\Packages\Claude_pzs8sxrjxfjjc\SystemAppData\Helium\UserClasses.dat`).
Those processes read the key back, so `reg query`, `AssocQueryString` and a shell launch of
the link all "worked"; Edge reads the real hive and gets NAME NOT FOUND. Found with Process
Monitor (Edge's `RegOpenKey HKCU\Software\Classes\deetsprobe` → NAME NOT FOUND, the same
lookup for `vscode` → SUCCESS), confirmed with a `reg query` started through WMI (outside the
package): `vscode` present, our schemes absent. After the key was written from outside the
package, the full hosted sign-in in Edge reached Connected.
- **The app code is correct.** An installer the user runs, and a `dev:app` started from the
  user's own terminal, register for real. Only processes under the Claude desktop app are
  redirected. DEBUGGING.md §Sign-in has the check and the WMI workaround.
- Ruled out on the way (do not re-test): URL length (the link is ~320 chars); the registry
  shape and ACLs; Edge policies, preferences, excluded schemes and its AutoLaunch Protocols
  component (it blocks only `applescript`); the Edge 133 non-special-scheme URL parsing
  change; `UserChoice` hashes and `RegisteredApplications` (`vscode` has neither and works);
  `SHChangeNotify`.
- The loopback fallback stays for one release as decided (fork 5). The page's "Signed in"
  copy no longer blames the browser; the timeout toast still offers "Use local sign-in".

**Check in the first desk test** (2026-09-13: every link case, the fallbacks and a real
token over the link are verified in the dev app — HANDOFF.md; the three below need Apple's
own window and stay the user's step)
1. A MUT from the hosted page (Worker key `63Y9S9P5Z8`) works with the dev key
   `WPYRNBYCRT`. Expected, because Apple ties a MUT to the team, not the key. If Apple
   rejects it, the dev build must take its developer token from the Worker for sign-in.
   **Passed 2026-09-13:** a hosted-page MUT reached Connected in the dev app.
2. Chrome and Edge do not save the `deetsmusic://auth?…mut=` link in history.
3. The automatic link works after `authorize()` in Chrome and Edge. If not, the button is the path.
   **Passed in Edge 2026-09-13** (dialog → Open → Connected), once the scheme was really
   registered (RESOLVED above). Chrome not tested (not installed on this PC).

---

## 3. The model (`model.rs`)

Designed from real dumps (`dev-dumps/`). The central lesson: Apple splits **library**
vs **catalog**, so:

- **`Track`** carries **both** `libraryId?` and `catalogId?` (either may be absent),
  plus catalog-only optionals (`isrc`, `artwork.textColors`). One unified type covers
  library items, catalog items, and Spotify. **`addedRank?`** powers the "Added
  Date" sort: `library/songs` exposes *no* per-song `dateAdded`, so `songs_page`
  fetches with `sort=dateAdded` and records each row's global position
  (`offset + index`) as its rank (lower = added earlier). The card **negates** the
  rank so the default ↑ direction surfaces *most-recently-added first*; a derived
  album's rank is its **most-recent** track (`max`). **Old cache rows have no rank
  until a re-sync** backfills them. (Derived albums key on album-name + **cover-art
  URL** — all of an album's tracks share one cover — so featured-/various-artist tracks
  stay unified and the album shows its *dominant* track artist; the real library/catalog
  album id arrives via on-demand catalog access (the Search card / lazy enrichment), not a
  batch pre-fetch.)
- **`Artwork`** is a URL **template** (`…/{w}x{h}bb.jpg`) + intrinsic size + optional
  palette colors (catalog only — a future hook for per-album accent theming).
- **`PlayParams`** is preserved on every Track — it's what MusicKit needs to actually
  play later. Don't drop it.
- **`Page<T>`** = `{ items, total, nextOffset }` — the paging contract.

`Album`/`Artist` are not synced as entities (the Library card *derives* them from songs — see
below). Catalog facts about them are cached on demand: `artist_catalog` (an artist's catalog
id and photo), `album_palette`, `artist_info` / `album_info` (Last.fm's facts boxes). `Playlist` **is wired** (2026-07-02): the Apple
mirror + local store in `playlists.rs` ([PLAYLISTS.md](../features/PLAYLISTS.md)); local rows ride a
synthetic `local:{rowid}` library id, and their `created_at` serializes into
`date_added` (RFC3339, chrono) so one comparator sorts both sources. Artists are
near-empty in the library API (name only) and need on-demand catalog access (lazy
enrichment / Search) for art/genres.

> **Albums in the Library card are *derived*, not synced.** The card groups cached
> tracks by album+artist in TS (`groupAlbums` in `library-card.ts`) to populate its
> Albums view — zero extra Apple calls. A real `albums_page` sync can replace this
> later behind the same UI; see [UI-ARCHITECTURE §4a](UI-ARCHITECTURE.md).

Serde uses `camelCase`, so the TS interfaces in `library.ts` match field-for-field.

---

## 4. Provider trait + Apple adapter

`provider.rs` defines `MusicProvider` (it began with only `songs_page`). `apple.rs`'s
`AppleProvider { dev, user, client }` implements it: it GETs
`/v1/me/library/songs?limit&offset`, maps each resource via
`track_from_library_song`, and returns a `Page<Track>` (reads `meta.total` + `next`).

The trait has since grown `playlists_page` / `playlist_tracks_page` (the Apple mirror
read-in, [PLAYLISTS.md](../features/PLAYLISTS.md)) and `search`. Most catalog reads (enrichment, the
artist and album pages, stations) are plain `apple.rs` commands outside the trait.

---

## 5. Cache + sync (`library.rs`)

**Store:** SQLite (`rusqlite`, bundled) at `<app_data_dir>/deetsmusic.db`, opened in
`lib.rs` setup and held as managed `Db(Mutex<Connection>)`. Take it with `Db::lock`, which
recovers a poisoned lock ([DB-HEALTH.md](../ops/DB-HEALTH.md)). Since 2026-09-25 every command
that takes the lock runs on **the database thread** (`db_thread.rs`): one queue, first in,
first out, off the UI thread; a slow job logs `db: slow …`. The schema is at v19
(`meta.schema_version`); each `migrate_vN` (most in `library.rs`) is one step. v19
(2026-10-15, `enrich::migrate_v19`): `artist_catalog.catalog_name` and `track_catalog.artists`,
a song's primary artist and its guests (ideas/apple-calls.md §5.5).

```sql
tracks(track_id TEXT PRIMARY KEY, source TEXT DEFAULT 'library', sort_key TEXT, json TEXT)
```
Each row stores the full `Track` as JSON plus a `sort_key` (`lower(title)lower(artist)`)
for ordered, paged reads. `track_id` is catalog-first (`catalogId ?? libraryId`); `source` is
`library` or `seen` (a catalog song played but not in the library). Upserts are one
transaction. Every other feature keeps its own tables in the same file (pins, playlists, the
Diary, favorites, the web, the caches); each feature doc names its own.

**Add times** (2026-09-15, [HOME.md §3](../features/HOME.md)):
```sql
added_at(track_id TEXT PRIMARY KEY, ts INTEGER)   -- epoch-ms, written once
```
When a track joined the library **through DeetsMusic** (`graduate_tracks`). Apple sends no
per-song `dateAdded`, so the library at large has only `added_rank` — a page position from
the `-dateAdded` sorted sync. This table is the true clock for what we add from here on. It
sits OUTSIDE `tracks` on purpose: a `library_sync` rewrites every `tracks` row and would
erase a stamp held in the json. Read with `added_at_map` (the Home card).

**Play stats** (listening tallies, for a future data-vis):
```sql
play_stats(track_id TEXT PRIMARY KEY, partial_count INTEGER, full_count INTEGER, last_played INTEGER)
```
`track_id` is `library_id ?? catalog_id` — the **same rule as the tracks PK**, so stats
join straight to track metadata. `record_play(catalogId?, libraryId?, kind)` bumps one
tally: **partial** = the song became now-playing (it *started*); **full** = playback
crossed the listened-through threshold (~90%, configurable later — see
[FUTURE-SETTINGS §7](../FUTURE-SETTINGS.md)). `full_count ⊆ partial_count` (every finish also
started); `last_played` is epoch-ms of the most recent start. The front-end fires both from
`player.ts` via [`src/stats.ts`](../../src/stats.ts), **deduped per song-start** so re-clicks,
seeks, and window rebuilds don't inflate the count. Purely local — no Apple calls. The full
plan for reading this back into a stats card lives in [DEETS-REWIND.md](../features/DEETS-REWIND.md).

**Play log indexes** (as built 2026-09-29, schema v18, `library::migrate_v18`): `play_events`
carries `idx_play_events_track (track_id)` and `idx_play_events_context (context, started_ts)`
beside the original `idx_play_events_ts`. Before it, a play count per pin (`pin_play_counts`)
and the playlists list's last-played `MAX(started_ts) WHERE context = …` per row scanned the
whole log. At today's 1,876 rows nothing was measurable (~0.3 ms a scan); at 20,000 rows the
same 100 queries fall 100 → 23 ms ([DEBUGGING.md](../ops/DEBUGGING.md) §The 2026-09-29 idle
pass). `IF NOT EXISTS`, so it runs on every start and does nothing after the first.

**Playlist names** (as built 2026-10-18, schema v22, `playlists::migrate_v22`): a play keeps only
its playlist's key in `context` (`playlist:local:<id>`, or an Apple library playlist's id), so a
playlist deleted later left its plays nameless. `playlist_names(key, name, seen_at)` keeps the
name: `record_event_start` writes it when a play from a playlist starts
(`playlists::remember_name`, the name of that moment, so a rename is followed), and the
migration named every playlist that existed and had plays. `playlist_names` (the command) reads
it for the Rewind card. Plays of playlists deleted before v22 have no name to recover
(DEETS-REWIND.md §8, F1).

**Play minutes saved while a song plays** (2026-10-18, `stats.ts`): the open `play_events` row
gets its minutes every 30 s of playing, 2 s after the progress ticks stop (a pause) and when the
window hides, through the same `record_event_end`; the end of the play writes the last value.
A close or a crash now loses at most 30 s, where it lost the whole listen (DEETS-REWIND.md §8, F4).

**Sync (`library_sync`):** stale-while-revalidate.
1. Fetch page 0 → learn `total`.
2. Compute all remaining offsets, fetch them **≤5 concurrent** (`buffer_unordered(5)`).
3. Upsert everything in one transaction.
4. Emit `library-sync` events: `{phase:"start"}` → `{phase:"progress",fetched,total}`
   → `{phase:"done",count,total}`.

~3,716 songs ≈ 38 calls ≈ 3–5s parallel. The frontend renders from cache instantly
and re-renders on `done`.

**Read (`library_tracks(offset, limit)`):** paged `Page<Track>` from SQLite, ordered
by `sort_key`. Since 2026-09-29 the rows go out as stored (§5c).

### 5c. The launch read (as built 2026-09-29)

> **Part:** built · 2026-09-29 · desk test open (below)

The launch's biggest read is `library_tracks(0, 100000)`: 3,977 rows, 2.2 MB. Two changes:

1. **The rows go out as stored.** Every `tracks.json` is written by `serde_json::to_string(&Track)`
   (`write_tracks`, `materialize_track`), so the stored text is already the wire shape. The
   command parsed each row into a `Track` and serialized it again. It now returns
   `Page<Box<RawValue>>` (serde_json's `raw_value` feature): `RawValue::from_string` checks that
   each row is JSON and sends it untouched. The wire shape is the same; a row that is not JSON
   fails the call, as a bad `Track` did. `launch_read_tests` in library.rs asserts the old and
   the new page serialize to the same text, for a full row and a bare one.
2. **It is the database thread's first job.** `src/boot-prefetch.ts` is main.ts's first import
   and asks for `library_tracks`, `seen_tracks`, `catalog_heals` and `queue_state_get` before any
   other module calls Rust. track-store.ts and queue-persist.ts take those promises once
   (`takeBootRead`); every later load calls Rust as before. One call each, no double load.

**What gates it now.** A page's calls leave only when its task ends, and Rust answers none
before its `setup()` ends (the tray webview is built first; DEBUGGING.md §Launch, item 6). The
library call now reaches Rust at setup's end (~nav + 340 ms) instead of ~nav + 440.

Measured (dev:built, debug Rust, cold): the job 100–160 → ~80 ms; its reply reaches the page
~35 ms after the job (was ~150 ms, the serde re-write in a debug build); the library is in
the store at nav + ~560 (was ~800). A release build runs serde about ten times faster, so the
debug numbers overstate the old cost; the order and the handler's length are what carry over.

**Desk test.**
1. Start the app: the Library card lists every song, sorted as before; Search finds a library
   song as "in your library"; a queue restored from last session shows its titles and covers.
2. `__launch` in DevTools: `library` is well before `ready`.
3. Library ⟳: the list reloads (a second `library_tracks` call, not the launch read).

**The catalog heal** (2026-09-28, schema v16, `heal.rs`,
[QUEUE.md §A library song Apple sends with no play id](../features/QUEUE.md)):
```sql
catalog_heal(library_id TEXT PRIMARY KEY, catalog_id TEXT, how TEXT, checked_at INTEGER)
```
Apple sends some library songs with an empty `playParams` (no catalog id, no play id): the copy
the library points to was pulled. After each sync a background pass searches the catalog once
per such song and stores the copy to PLAY (`how` = "album" | "length"), or NULL and "none" (not
playable; searched again after 7 days). The song's key stays its library id, so nothing is
re-keyed; the player reads the map through `playId`, and the track store files the healed id
under the library row. Outside `tracks` on purpose, as `added_at`: a sync rewrites every row.

### 5a. When a sync runs, and which pass (as built 2026-09-29, the owner's rule)

Before: the incremental pass needed a full pass under 6 hours old, so most launches ran a full
pass (~40–60 Apple calls, ~20 s, a rewrite of every row). Now (`library_sync_run`, library.rs):

| Trigger | Pass |
|---|---|
| The ⟳ panel's **Full Refresh** (`full: true`; before 2026-11-01, every ⟳ click) | full |
| A click on the ⟳, or its **Quick Refresh** (`quick: true`, §5e) | the rows below, as at launch, but the user's (it goes out under Apple's back-off) |
| No full pass on record, or the last one is **7 days** old or more | full — the **weekly** pass |
| Otherwise | ONE `limit=1` call reads Apple's song count. It differs from `meta.library_songs_total` (Apple's count at the last complete full pass) → full. The same → incremental |

- The count is compared with Apple's own stored count, never with our row count: two library
  copies of one catalog song are one row here, so the row count can sit below Apple's for ever.
- A full pass that already knows the total (the count call, or the sign-in page) sends every page
  in the parallel burst, page 0 included.
- `artist_catalog_pass(…, force)`: `force` only on the weekly pass. Every other pass asks the
  artist count first (one `limit=1` call) and re-pages only when it changed.
- **Rows that did not change are not written** (`write_tracks`, an upsert with a `WHERE` on the
  json, the sort key and the source). `done` carries `changed`; `changed: 0` makes the track store
  skip its reload and its fan-out to every card (diag `library:syncNoChange`).
- A launch with an unchanged library: 1 count call + 1 incremental page + 1 artist count call.
- **Sync triggers:** the launch (track-store.ts, when signed in), **a sign-in** (`deets:signed-in`,
  since 2026-09-29; before, a sign-in waited for the next launch), the late developer token (an
  offline first run, `deets:dev-token-ready`), and the ⟳. The launch pass is a background job
  (APPLE-CALLS.md §3); the sign-in pass and the ⟳ are the user's.

### 5b. Another Apple account signs in (as built 2026-09-29)

The sign-in pass (`library_sync { signin: true }`) reads the full pass's own first page first:
`sort=dateAdded`, the library's 100 OLDEST songs. Library ids (`i.…`) belong to one account.

- **The signal:** the cache holds library rows, and none of the page's library ids is among them
  → another account (`other_account`). The oldest songs of a library hardly ever change, so the
  same account shares nearly all 100. No extra Apple call: a full pass reads this page anyway,
  and the storefront (the same for two accounts in one country) is not needed.
- **What it forgets** (`forget_account`, one transaction): the library rows (a song that has plays
  is kept as a `seen` row, so Rewind and the history still name it), `full_sync_at`,
  `library_songs_total`, `library_artists_total`, the cached `storefront` (enrich.rs) and the
  `catalog_heal` map (keyed by the old library ids). A full pass follows at once (no clock).
- **What it keeps:** everything the user made — local playlists, the Diary, pins, plays and play
  events, ♥ marks, the queue, settings. Not handled here: the Apple playlist mirror
  (PLAYLISTS.md) of the old account stays until its own sync.
- A sign-out and a sign-in with the same account: the ids match, nothing is forgotten, and the
  pass runs by the §5a rule.
- A sign-in while another pass is in flight: the front end tries again every 3 s for 2 minutes.
- Log: `library: another Apple account signed in; forgot …` or `library: sign-in sync, same
  Apple account`.

**Desk test (dev app; restart the runner: new Rust):**
1. Launch twice within a minute. The second launch's log: one `apple … limit=1` count, then
   `library: incremental sync done, 0 new …, 0 row(s) changed`, and `library:syncNoChange` in
   `deetsmusic diag`. No `full sync start`.
2. Add one song to the library on the phone, then launch. The log: `full sync start (Apple counts
   N+1 song(s), the last full pass N)`.
3. The weekly pass: the first launch after this build has no stored count, so it runs one full
   pass (`… the last full pass stored no count`) and step 1 holds from then on. The 7-day pass
   itself shows in the log a week later as `full sync start (weekly, last full pass …h ago)`.
4. Sign out, sign in with the SAME account: the log says `same Apple account`; the Library keeps
   its songs throughout.
5. Sign in with ANOTHER Apple account (owner only: needs a second account): the log says
   `another Apple account signed in`; the Library empties and fills with the new account's songs;
   Rewind still names the old songs you played; your local playlists and Diary are unchanged.

### 5e. The Library ⟳: Quick Refresh and Full Refresh (built 2026-11-01)
> **Part:** built · 2026-11-01

His report (2026-11-01): he added 2 songs on the phone, pressed the ⟳ on live, and it took a long
time. The live log: `full sync start (asked)` 17:55:05, `full sync done, 4113 of 4113` 17:55:18
(42 pages), then the artist pass read all 1,455 artists (17:55:29). The ⟳ spun ~24 s; the 2 songs
needed 1 page. Every ⟳ click was the full pass. His design:

- **A click on the ⟳** is the **Quick Refresh**: `library_sync { quick: true }` picks the pass by
  the §5a rows (count call → incremental; the full pass only when the count fell, the new songs do
  not explain the rise, or the last full pass is 7 days old). It is the user's pass, not a
  background job. Log: `library: quick refresh (asked)`.
- **Hover on the ⟳** opens a panel under it (library-card.ts): **Quick Refresh** and **Full
  Refresh**. It opens on hover whatever *Open menus on hover* says (`makeDropdown`'s `fixedMode`,
  his call): a click is the refresh, so in click mode nothing else could open it. The click is
  stopped in capture, as on the Pin button (pin.ts). The shell is the Sort / View pop's
  (`.lib-pop`, portaled), hung from the ⟳'s right edge. While a sync runs, the rows are off and a
  status line under them says how far it is (the ⟳ hint's words, sync-hint.ts). ↓ on the ⟳ opens
  it on its first row; ↑ / ↓ move; Escape closes it. Compass: *Quick refresh library*, *Full
  refresh library*.
- **The ⟳ stops when the songs are on screen.** The lock (`SYNC_IN_FLIGHT`) is released right after
  `done`; the artist pass, the heal and the guests pass follow under `SYNC_TAIL` (a tokio mutex),
  so a second sync's tail waits for the first one's. A click during a tail is taken.
- A removal on another device hides from Quick Refresh when the count does not fall (one song
  added and one deleted): Full Refresh, or the weekly pass, brings it in.

**Desk test** (dev app; restart the runner: new Rust): **passed 2026-11-01 (his word: "desk
tested and good to go")**, with the ⟳'s hint moved above it (`data-hint-above`, ONBOARDING.md §1a).
In the 1.3.0 release notes.
1. Add 2 songs on the phone. Click the ⟳. The log: `library: quick refresh (asked)`, one count
   call, `library: incremental explains +2 (2 new)`, `incremental sync done, 2 new in 1 page(s)`.
   The 2 songs show and the ⟳ stops within ~2 s.
2. Rest the pointer on the ⟳: the panel opens under it, its right edge on the ⟳'s. Turn *Open
   menus on hover* off and on: it still opens on hover. A click on the ⟳ never opens or closes it.
3. Full Refresh: the log says `full sync start (asked)`; the panel's rows go off and the status
   line counts *Reading your library… N of 4,113 songs*; the ⟳ stops at `done`, before
   `library: artist catalog …`.
4. Delete 1 song on the phone, then Quick Refresh: the log says `full sync start (Apple counts …)`
   and the song leaves the Library.
5. Keyboard: Tab to the ⟳, ↓ opens the panel on Quick Refresh, ↓ to Full Refresh, Escape closes
   it and the focus is on the ⟳ again.

### 5d. A first sign-in: what fills, and in what order (built 2026-10-23)
> **Part:** built · 2026-10-23

His report (2026-10-23): on a fresh install the cards stayed blank for a long time after the
sign-in, and the Playlists card did not update until he pressed its ⟳. His dev log: the token at
12:43:20, the cards filled 24 s later, the playlists only at his ⟳ (12:44:46). Two causes: the
pass sent `done` only after the artist pass, and the Playlists card's one sync per session had run
at launch, signed out, and failed. Radio had the same fault ("Connect to Apple Music to browse
radio." stayed). His pick: the songs before the artist pass, a progress line in the empty cards,
and the toast after the songs.

The flow is the same from the grand opening's page 1 and from the title menu › Account:

1. The browser sign-in returns the token; MusicKit takes it; main.ts fires `deets:signed-in`.
   It listens for the next sync end (`nextSyncEnd` in library.ts) BEFORE it fires, so the end
   cannot slip by.
2. Every listener answers that one event:
   - **The library** (track-store.ts `signInSync`): the sign-in pass (§5b), then the full pass.
     Each page sends `progress`; the empty Library and Home show the ⟳'s own words from it
     (*Reading your library… 1,200 of 4,083 songs*, sync-hint.ts).
   - **The Apple playlists** (playlists-card.ts): a mounted card runs its sync again (it also
     counts the playlists and seeds the ♥ marks from Favorite Songs) and tells the other cards;
     with no card mounted, the mirror syncs on its own and the next mount syncs once more.
   - **Radio** (radio.ts, radio-card.ts): the session caches drop (My Station and Discovery are
     the user's own), and a mounted card loads again.
   - **Home** (home.ts): its Apple floors reset, so its next build asks for the recents.
3. The songs are written; `done` goes out with `artists: true`. The cards fill now. The
   "Sign-in complete! Enjoy!" toast shows now too (or after 30 s at most).
4. The artist pass runs (`artist_catalog_pass`) and ends with `{phase:"artists"}`, failed or not.
   While it runs, Home holds its artist calls: the per-artist photo calls (the pass brings them
   in bulk) and the New shelf (it looks releases up by the pass's catalog ids, and an empty
   answer would hold its floor for a day). On `artists`, a Home that held anything builds again.
   An ordinary launch held nothing, so it asks Apple nothing more.
5. The catalog heal, the song guests pass. Since 2026-11-01 (§5e) `idle` (the lock's release;
   the ⟳ stops) goes out right after `done`, before step 4, and steps 4–5 run under `SYNC_TAIL`.

The incremental pass does the same: its `done` says `artists: true` and the caller's artist pass
sends `artists`. The grand opening's own warm-up now only logs `onboarding:warm`.

**Desk test** (dev app, restart the runner: new Rust): passed 2026-10-23 (his word).
`npm run dev:fresh`, then sign in from the title menu › Account.
1. While the pass reads, the empty Library and Home show *Reading your library… N of M songs*,
   and the count moves.
2. The cards fill about half as long after the token as before (the log: `full sync done` comes
   before `artist catalog filled`). The toast shows as they fill.
3. The Playlists card fills without a press on ⟳ (`playlists: mirror synced` within a few seconds
   of the token), and the ♥ marks appear (`favorites: seeded …`).
4. Radio shows its stations, not "Connect to Apple Music to browse radio."
5. Home's artist tiles have their photos and the New shelf fills after `artist catalog filled`;
   the log has no `library_artist_info` call per artist during the pass.
6. Again from the grand opening's page 1: the same, and `onboarding:warm` is logged.

---

## 6. The themed loopback page

To make the browser sign-in page match the app pixel-for-pixel, Rust **serves the
app's actual token CSS + bundled fonts** (embedded via `include_str!`/`include_bytes!`
from `src/styles/`), and the page's `<html data-theme data-skin>` is set from the
values the frontend passes to `apple_begin_auth`. So the page reskins with the app.

---

## 7. Command + event reference

| Command | Where | Purpose |
|---|---|---|
| `apple_developer_token` | apple.rs | sign the ES256 dev token |
| `apple_begin_auth(theme, skin)` | apple.rs | start loopback sign-in, open browser |
| `apple_connection_status` | apple.rs | is a MUT present? |
| `apple_disconnect` | apple.rs | clear MUT (memory + file) |
| `apple_dump_library` | apple.rs | **dev**: write raw API samples to `dev-dumps/` |
| `library_sync(full?, signin?, quick?)` | library.rs | songs sync → cache (emits events); which pass: §5a; `signin` = the account check, §5b; `quick` = the ⟳ click, §5e |
| `apple_developer_token_retry` | apple.rs | one late mint try when a launch had no developer token (the webview's `online` event; 30 s cooldown); emits `developer-token-changed` on success |
| `library_tracks(offset, limit)` | library.rs | paged read from cache (synced rows only) |
| `seen_tracks` | library.rs | all materialized (`source='seen'`) rows — ingested as track-store transients so historical plays resolve cross-session |
| `record_play(catalogId?, libraryId?, kind)` | library.rs | bump a track's `partial`/`full` play tally |
| `play_events_since(sinceTs)` | library.rs | windowed read of the play-event log (the Rewind card) |
| `playlist_names()` | playlists.rs | the kept name of each playlist plays came from, by key (schema v22; Rewind names a deleted playlist with it) |
| `playlist_view_rows()` / `playlist_view_set(key, sortKey?, sortDir?)` | playlists.rs | the sort each playlist's page keeps (schema v24, PLAYLISTS.md §13); no `sortKey` clears the row |
| `added_at_map` | library.rs | every add time this app has stamped (the Home card's Recently Added) |
| `artist_photos` | apple.rs | every artist photo already in `artist_catalog`; read-only, never calls Apple (Home's artist tiles) |
| `catalog_heals` | heal.rs | the heal map: healed (library id, catalog id) pairs and the no-copy library ids |
| `catalog_heal_one(libraryId)` | heal.rs | heal one song now (the player's backstop when MusicKit leaves a library id out); one catalog search at most |

| Event | Payload |
|---|---|
| `library-sync` | `{ phase: "start" \| "progress" \| "done" \| "artists" \| "error" \| "idle", fetched?, count?, total?, changed?, artists? (done), written? (artists), message?, busy?, background? (error) }` (2026-09-29: §5a, APPLE-CALLS.md §6a; `artists` 2026-10-23: §5d) |
| `catalog-heal` | `{ healed, none }` — a heal stored results; the track store re-reads the map |

---

## 8. Where data lives

| Thing | Path | Committed? |
|---|---|---|
| Apple key + IDs | `src-tauri/secrets/{apple.json, *.p8}` | ✗ gitignored |
| Captured MUT | `src-tauri/secrets/user-token.txt` | ✗ gitignored |
| Library cache | `<app_data_dir>/deetsmusic.db` | n/a (runtime) |
| WAL files | `<app_data_dir>/deetsmusic.db-wal`, `-shm` (WAL mode since 2026-09-16, [LOCAL-DATA.md](../integrations/LOCAL-DATA.md) §3) | n/a (runtime) |
| Back-end settings | `<app_data_dir>/settings.json` | n/a (runtime) |
| App log | `<app_data_dir>/deetsmusic.log` (+ `.1.log`, LOGGING.md) | n/a (runtime) |
| Raw API dumps | `dev-dumps/` | ✗ gitignored |
| Shipped installers | `installers/` | ✗ gitignored ([RELEASE.md](../ops/RELEASE.md)) |
| Last.fm session | `<app_data_dir>/lastfm-session.json` | n/a (runtime) — `{name, key}`; the key never reaches the renderer or the log, [LASTFM.md](../integrations/LASTFM.md) |
| Last.fm API key + secret | `Documents\Deets' Secrets\lastfm.json`, built into the exe by `build.rs` | ✗ outside the repo |
| Cached developer token | `<app_data_dir>/developer-token.json` | n/a (runtime) — `{token, exp, source, config}`; written only when the mint is used, [RELEASE.md](../ops/RELEASE.md) §7 |

`<app_data_dir>` is `%APPDATA%\com.deetsmusic.app`, or `…\com.deetsmusic.dev` under
`npm run dev:app` — the identifier is the only thing that config changes, which is what keeps
a dev build off the installed build's cache, settings and WebView2 profile.

**`settings.json` (`settings.rs`)** holds the choices Rust must know *before* the webview is
up, or that Rust acts on alone, so they can't live in localStorage: `minimizeToTray` (the ×
policy runs before any JS could answer), `readWindowsMedia` (the tray panel's GSMTC fallback),
`bridgeToken` (the extension's shared secret), `windowPos` (where the real window sat —
[TRAY.md](../features/TRAY.md) §5), the agent gates (`agentControl`, `agentHistory`, `agentDiary`), the
AirPlay memory (last speaker, volumes and delay per speaker, the capture), Last.fm's two
switches, Song of the Day's posting, and `autostartSeeded`. The full list is `SettingsData`;
its one front-end shape is `src/rust-settings.ts`. It is written with `safe_file::write_atomic`
and read field by field, so one bad value resets that field only. Everything else — theme,
skin, layout, surface — is the settings store in localStorage ([SETTINGS.md](SETTINGS.md)).

**Path resolution:** `secrets_dir()` prefers `<app_data_dir>/secrets/` and falls back to the
compile-time `CARGO_MANIFEST_DIR`, so an installed build can be made self-contained by copying
`src-tauri/secrets/` there (`secrets/README.md`). The captured MUT is always *written* to app
data — an installed app writing back into the source tree is the thing that fix was for. Only
`dev-dumps/` is still repo-relative, which is correct: it's a dev-only artifact.
