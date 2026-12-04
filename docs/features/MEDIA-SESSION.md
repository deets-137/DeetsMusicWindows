---
status: shipped
shipped_in: 1.5.3
desk_test: open
sources: [src-tauri/src/cover_bytes.rs, src-tauri/src/smtc.rs, src-tauri/src/bridge.rs, src-tauri/src/airplay.rs, src-tauri/src/upload_art.rs, src/player.ts, docs/ops/checks/smtc-thumb.ps1]
updated: 2026-12-04
---
# Media session cover — give Windows the cover picture, not a link

> **Built 2026-12-04, uncommitted; the desk test (§6) is open.** From a user's suggestion on the
> board (2026-11-29): on a Car Thing that runs DeskThing, the title shows and the controls work,
> but the cover does not. §2 is the cause, measured. §3 is the design. §4 is his fork (A).
> §5 is what Claude decided inside the design. §7 is the as-built record.

## 0. Terms

- **The media session:** the Windows media session that DeetsMusic registers for its main
  window (`src-tauri/src/smtc.rs`). The Win11 media overlay, the media keys and other programs
  read it.
- **An outside reader:** a program that reads our media session from its own process: DeskThing
  (it sends the session to a Car Thing), desktop widgets, Rainmeter skins, our own tray panel's
  reader (`media.rs`, which skips our session on purpose).
- **The thumbnail:** the cover picture that the session gives. A program sets it as a
  `RandomAccessStreamReference`: from a link (`CreateFromUri`) or from bytes (`CreateFromStream`).
- **The cover fetch:** one download of the cover picture's bytes in Rust.

## 1. The report

A user filed a suggestion from the website, 2026-11-29: *"When I use my Car Thing running Desk
Thing, it doesn't show the album covers."* Their reply the same day: *"it shows the title, and I
can control it, using DeskThing and Nocturne."*

DeskThing runs a server on the PC. The server reads the media session and sends the title, the
controls and the cover to the Car Thing. Nocturne is the firmware on the Car Thing. The device
only shows what the PC sends. So the fault is on the PC side, not the device's memory: a memory
fault would not drop only the cover, each time, and keep the title.

## 2. The cause (measured 2026-12-03)

`smtc.rs` sets the thumbnail from a link: Apple's cover address at 512 × 512
(`RandomAccessStreamReference::CreateFromUri`). It sets no thumbnail when the link is not
`http` (an uploaded song's saved cover).

`docs/ops/checks/smtc-thumb.ps1` reads every media session as an outside reader does. The run on
2026-12-03, with the live app and Edge playing:

```
app=MSEdge | title='The AI industry is begging you…' | thumbnail: OPENED in 15 ms
app=DeetsMusic_qj2qnjz744ejt!DeetsMusic | title='Day 3: When You Want to Love (feat. Will Heard)' artist='Tom Misch' | thumbnail: NONE (the app set no cover)
```

An outside reader gets no thumbnail from us at all: not a link that fails, but none. Edge gives
one that opens. Edge and Spotify set the thumbnail from bytes. A link reference does not cross
to another process.

**Not known:** whether the Win11 overlay still shows our cover today. `smtc.rs` says it did on
2026-09-10. The desk test (§6) looks at it.

## 3. The design

1. **The metadata goes out at once, as now.** On a new song, `smtc::update` sets the title, the
   artist and the album and calls `Update()` with no thumbnail. `np_publish` is a synchronous
   command and runs on the UI thread, so `smtc::update` must stay free of network and file
   calls (AIRPLAY.md, the release check 9). Nothing in this step changes that.
2. **The cover fetch runs beside it.** `smtc::update` starts the cover fetch on the async
   runtime (`tauri::async_runtime::spawn`, no new thread, so no thread ledger row). The fetch:
   - an uploaded song's saved cover: `upload_art::link_bytes` reads the file (no network);
   - any other cover: one `reqwest` GET of Apple's image CDN (not the Apple Music API, so
     `apple_calls.rs` does not count it).
3. **The cover goes in when it arrives.** The fetch writes the bytes into an
   `InMemoryRandomAccessStream`, makes a reference with `CreateFromStream`, and sets it with
   `SetThumbnail` and `Update()` on the display updater. The title and the artist stay as set.
   **Only if the song is still the same** (the same key in `LAST_META`): a fast skip can outrun
   a fetch. AirPlay's `send_artwork` has the same guard.
4. **Which picture: one fixed size.** Apple's template (`artwork_template`) at 600 × 600, as
   `smtc.rs` does today at 512. Not `artwork_url`: the page sends that at the size the window
   shows (`coverArtPx()` in `queue-rows.ts`, the full player's size while it is open). Its
   address changes in the middle of a song when the full player opens or closes, and it can be
   large on a wide screen. With it, the media session would download again and blank its cover
   at each change. For an uploaded song (its template is a signed link, UPLOADS.md §3) and for a
   station (no template), the picture is `artwork_url`, read through `upload_art::link_bytes`
   when it is a saved cover.
5. **A small cache.** The last 8 covers, by address, in memory. Pause and play, Previous, and a
   repeated song then set the cover with no download. A 600 × 600 JPEG is about 50 to 120 KB, so
   the cache holds under 1 MB.
6. **A time limit.** The download stops after 10 s (`reqwest` has no limit unless one is set;
   AirPlay's fetch has none today).
7. **On a failure.** The session keeps no thumbnail, and one line goes to the log:
   `smtc: cover fetch: <the error's own words>`. No toast: the media session is a courtesy, never
   a reason to stop a song (`smtc.rs`).
8. **The WinRT part.** The bytes go into an `InMemoryRandomAccessStream` through a `DataWriter`
   (`WriteBytes`, `StoreAsync`, `FlushAsync`, `DetachStream`, `Seek(0)`). The `.get()` waits
   block, so this part runs on `spawn_blocking`. It needs no new crate and no new `windows`
   feature (`Storage_Streams` and `Media` are on). To check at build: that the
   `SystemMediaTransportControls` object accepts calls from a pool thread (it is held in a
   static `Mutex` today and called from the UI thread only).

## 4. The fork (his)

> **Decided 2026-12-03, his call: A, one shared fetch.** `cover_bytes.rs` holds the fetch, the
> cache, the time limit and the list of fetches in progress. AirPlay's `fetch_artwork` asks it,
> at 600 × 600. Desk test step 7 (the HomePod cover) is his.

**One cover fetch for AirPlay and the media session, or one each?** AirPlay already downloads
the cover bytes for the HomePod (`fetch_artwork` in `airplay.rs`).

| Option | What it is | Cost |
|---|---|---|
| **A. One shared fetch (recommended)** | A new `cover_bytes.rs` holds the fetch, the cache, the time limit and a list of fetches in progress (both callers ask within the same `np_publish`, so without that list both miss the cache and both download). AirPlay moves to the same 600 × 600 picture. | AirPlay's cover path changes, so the HomePod cover needs his hand test again. AirPlay's picture size changes from the window's size to 600. |
| B. One each | The media session gets its own fetch in `smtc.rs`. AirPlay stays as it is. | With AirPlay on, a song's cover downloads twice (two sizes). Two copies of the fetch code can drift apart: AirPlay keeps no time limit and no cache. |

## 5. What Claude decided inside the design

- Between the title and the cover's arrival, the session shows no cover. It never shows the
  previous song's cover with the new title. A cache hit needs no download, but the cover still
  comes a moment after the title (one hop to the blocking pool): a WinRT wait on the UI thread is
  not safe.
- The cache holds 8 covers. The download stops after 10 s.
- The picture is the template at a fixed 600 × 600 (§3.4). The first draft used `artwork_url`;
  that was wrong, because its size follows the window.
- The "Show cover: Playlist" setting does not change the media session. PLAYLISTS.md §11 keeps
  the album cover for the overlay and AirPlay.
- No new setting, no toast, no new hover hint.

## 6. Desk test (to write in full at build)

1. Play an Apple song in the dev app. Run `powershell -File docs/ops/checks/smtc-thumb.ps1`.
   The DeetsMusic line says `thumbnail: OPENED`.
2. Open the Win11 media overlay (a media key, or the volume flyout). It shows the cover.
3. Skip three songs fast. The overlay and the probe show the last song's cover, not an older
   one.
4. Play an uploaded song. The probe says `OPENED`, and the overlay shows the saved cover.
5. Play a station. The station's art shows.
6. Cut the network and skip. The title changes, no cover shows, one `smtc: cover fetch:` line is
   in the log, and the song plays.
7. With option A: play on the HomePod. Its screen shows the cover, as before.
8. If he can reach the user: ask them to try DeskThing on the next release.

**Restart:** new Rust. Stop the dev runner and start it again (`npm run dev:app`).

## 7. As built (2026-12-04)

- **`src-tauri/src/cover_bytes.rs`** (new). `url_of(&NpState)`: the template at `PX` = 600,
  else `artwork_url`; a signed blobstore link is never returned (`upload_art::is_signed`).
  `get(url)`: the kept list first (8, the newest use last), then a download already running
  (callers wait on a `tokio` oneshot), else a new fetch. A `Busy` guard frees the waiters if a
  fetch is dropped. The fetch reads a saved upload cover on `spawn_blocking`
  (`upload_art::is_link` / `link_bytes`), else one GET on a client with a 10 s timeout; an empty
  reply or one over 5 MB is an error. Tests: `url_of_*_2026_12_04`.
- **`smtc.rs`.** `apply` sets the title, artist and album and calls `Update()` with no thumbnail,
  then `fetch_cover` spawns on the async runtime. `set_cover` runs on `spawn_blocking`: it builds
  the `InMemoryRandomAccessStream` with a `DataWriter` before it takes the session's lock, then
  checks `LAST_META` under the lock and sets `CreateFromStream`. Lock order: `SMTC`, then
  `LAST_META`, as in `apply`. Log lines: `smtc: cover fetch: …`, `smtc: cover set: …`.
- **`airplay.rs`.** `push_now_playing` compares `cover_bytes::url_of(np)`, not `artwork_url`;
  `fetch_artwork` calls `cover_bytes::get`. `Art.bytes` is an `Arc<Vec<u8>>`.
- **On a station** `url_of` takes `artwork_url` only. The page takes the template from the
  queue's current entry (`np-bus.ts`), which the player does not follow in radio mode
  (`player.ts` `emitModelProgress`), so it could be an older song's cover. The old `smtc.rs` had
  this fault; for AirPlay it would have been new. Test `url_of_on_a_station_*`.
- **Decided at build, for him to see:** a reply over 5 MB is refused; a failed download is not
  tried again for that song (the next song tries); AirPlay's cover is now chosen by the same rule
  as the media session (the template at 600, `artwork_url` on a station or with no template).
- **`upload_art.rs`.** Two new helpers, `is_link` and `is_signed`.
- No new thread, crate, `windows` feature, setting, toast or hint.
