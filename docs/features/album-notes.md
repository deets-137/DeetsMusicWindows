---
status: shipped
shipped_in: 0.30.0
desk_test: passed 2026-10-17
sources: [src/album-notes.ts, src/album-notes-parse.ts, src/info-box.ts, src/present.ts, src/media-levels.ts, src/collection-card.ts, src-tauri/src/notes.rs, src-tauri/src/apple.rs, src/library-model.ts, src/listeners.ts, src-tauri/src/model.rs]
updated: 2026-12-16
---
# Album notes — Apple's editorial notes in the album's facts box

> **[Last.fm access](../integrations/LASTFM.md#api-access-since-2026-12-01).** Fresh Last.fm wiki text needs Pro for the API
> key owner. Apple editorial notes use a separate service. With *Last.fm only*
> selected, the About cell can be empty on error 33 even if Apple has notes.

**About alone, 2026-12-16.** On the album and song pages, when only the
Apple note remains, show one row. Beside the cover, start the note at the
top and keep the box level with the cover column. Below the cover, use only
the height of the note row. Keep both rows when other facts are available.

> **BUILT 2026-10-17, desk test passed (§8.3, run by Claude on his dev app).** §8 is the as-built
> record: read it first; where it differs from the design above it, it is the code.
> Committed, not released.
>
> An idea (2026-10-15); every fork closed the same day (§3), M1 on 2026-10-17 (§5.1). His sketch: the album's
> facts box shows Apple's short note from the start, in the empty cell under Tags. A click on it
> opens the full note, the same way a click on Listening Stats opens presentation mode. Where the
> note names a song, the song's name is a mention you can act on. §1 is what Apple gives (probed
> live); §3 his calls. §6 is a second finding from the same screenshot: the album's artist line,
> and Apple's own album artist at zero extra calls.

## 0. Terms

- **Facts box**: the 2 × 2 box beside an album's hero (`src/info-box.ts`, LISTENERS.md §7):
  Tags · Listening Stats / About · Links. Its data is Last.fm's today.
- **About cell**: the bottom-left cell. It shows the first two sentences of Last.fm's wiki, or
  nothing when Last.fm has no wiki (Rrromeo: empty, the orange box in his screenshot).
- **Editorial notes**: Apple's `editorialNotes` on a catalog album: `short`, `standard`,
  `tagline`. Apple Music's editors write them; some quote the artist at length.
- **Short note**: `editorialNotes.short`, one line.
- **Full note**: `editorialNotes.standard`, the long text.
- **Mention**: a song's name inside the full note, shown so it can be clicked.
- **Hop**: the call from a library song to its catalog album (FULL-LIB.md §3).

## 1. What Apple gives (probed live, 2026-10-15)

Read-only calls with the app's tokens, storefront `us`, album **Rrromeo** by Girl Ultra
(catalog `6782852893`, released 2026-10-09; Apple spells it *Rrromeo*, the notes *RRROMEO*).

**The album's attributes:** `artistName` (Girl Ultra), `artwork`, `copyright`,
`editorialNotes`, `genreNames`, `isCompilation`, `isComplete`, `isMasteredForItunes`,
`isSingle`, `name`, `playParams`, `recordLabel`, `releaseDate`, `trackCount`, `upc`, `url`.

**`editorialNotes`:**
- `tagline`: "New Album and Interview".
- `short`: "The CDMX artist dives into ’80s pop: “I loved its sense of eroticism.”"
- `standard`: about 900 words. An editor's introduction (three paragraphs), then "Below, Mariana
  de Miguel walks Apple Music through the eight songs on *RRROMEO*", then one part per song: the
  song's name in bold on its own line, then her words in quotes. All eight songs have a part.
- **The format.** Paragraphs split by `\n\n`. `<i>` for the album's name, `<b>` for each song's
  name, both in the song parts' headings and in the running text (`<b>“Denisse”</b>`). Curly
  quotes. A heading can carry a credit: `<b>“Mentirasmentiras” (feat. Buscabulla)</b>`.
- **Names in the note do not match Apple's track names letter for letter:** the note says
  *“RRRomeo”*, the track is *Rrromeo*; *“¡El groove de Romeo!”* against *¡El Groove De Romeo!*.
  So a mention is matched after folding case, accents, quotes and punctuation.
- The note names one song that is not on this album: *“BOMBAY”* (2022).

**The songs** (in the album's `tracks`): `composerName`, `isrc`, `hasLyrics`,
`isAppleDigitalMaster`, `previews`. No notes per song.

**Extended attributes:** `extend=editorialVideo,editorialArtwork` on the album returned 200 with
neither (this album has no motion cover). On an artist, `editorialArtwork` is refused: HTTP 400,
code 40012, "'editorialArtwork' entities require permissions that are not in the request".
Apple's own web app has a token with more rights than ours.

**The artist** (Girl Ultra, `1207957662`): `name`, `artwork`, `genreNames`, `url` only. No
`editorialNotes`. `extend=artistBio,bornOrFormed,origin,isGroup` returned 200 with all four
empty. **An artist bio is not on offer to us**, at least for this artist.

**Not yet known:** how many albums carry notes. A new album with an interview is the best case.
A sample of his library answers it (§5).

## 2. The shape (his sketch)

1. **The About cell shows the short note from the start.** On Rrromeo the cell is empty today,
   because Last.fm has no wiki for it.
2. **The cell is clickable, as Listening Stats is.** A click opens the full note. In Max,
   Listening Stats fills Max with the card and grows the stats over it (`present.ts`,
   PresentationMode.md); the note would use the same mechanics.
3. **Mentions.** Where the full note names a song, the name is woven in as a mention. The song
   parts' headings are rows of their own.

## 3. His calls (2026-10-15)

> **Part:** designed · 2026-10-15

- **N1: Apple's notes only.** Last.fm's wiki leaves the About cell entirely ("scrub Last.fm's
  notes"). The cell shows Apple's short note, or nothing. Not taken: Apple first with Last.fm as
  the fallback; Last.fm first; both.
  **Changed 2026-10-17 (his call, in the song box design, LISTENERS.md §8.2):** Apple first,
  then Last.fm. On the album page the About cell shows Apple's short note, else Last.fm's wiki,
  else nothing. On the song page the song comes before the album: Apple's part about the song,
  Last.fm's song wiki, Apple's album note, Last.fm's album wiki. A Settings row lets a user pick
  one source or none (LISTENERS.md §8.4).
- **N2: every surface.** In Max, the card fills and the note grows from the cell, as Listening
  Stats does. In Midi and Mini, the note opens over the card's song list, inside the card. Not
  taken: Max only.
- **N3 = A: a mention plays that song, with the album as the context** (the album from that song,
  as a click on the album's song row does). The note stays open, so you can read about a song
  while it plays. Right-click gives the song's own menu (`media-menu.ts`, CONTEXT-MENUS.md). Not
  taken: go to the song's row; a small menu.

## 4. What follows (no fork)

**The data.**
- `model.rs` `Album` gets `notes: Option<AlbumNotes>` (`short`, `standard`, `tagline`), read in
  `album_from_catalog` (`apple.rs:1666`). The Search pane's album and the Full level read the
  catalog album already, so there the notes cost **0 calls**.
- **A Lib album needs the hop:** 1 call (song → its catalog album, the attributes come with it),
  the same hop the Full level makes (FULL-LIB.md §3). It runs when the album page opens, in the
  background, like the Last.fm ask. **1 call per album, the first time only:** the notes go in a
  new table (`album_notes`: catalog album id, the three fields, `fetched_at`), kept a month, as
  `listen_counts` is (LISTENERS.md). An album with no notes is stored as *none*, so it is not
  asked again within the month.
- The hop and its count go through `apple_calls.rs` (APPLE-CALLS.md), as a background job.

**The box.**
- **Last.fm's wiki stays as the fallback (N1 as changed 2026-10-17).** `albumInfoHTML` draws the
  About from Apple's short note when there is one, else from `i.wiki`, by the source row
  (LISTENERS.md §8.4). `ALBUM_INFO_HINTS.about` names the source shown. The track-by-track
  parts of `standard` also feed the song page's About (LISTENERS.md §8.3 step 1), so the
  parse that finds the song headings for N3 serves both.
- Today the box draws only when Last.fm answers *have*. With notes, it draws when either source
  has something (Last.fm's tags and counts, Apple's note); a missing section leaves its cell
  empty, as now.
- The box's Settings row (*Show album info on the album's page*, `showAlbumInfo`) covers the
  notes too: the notes are part of the box. Its hint, and the box's toggle hint ("Shows or hides
  Last.fm's facts about this album"), change to name both sources (ONBOARDING.md §1).
- **The cell keeps its size.** The short note is clamped to the cell's 4 lines, as the wiki was.
- An artist's box gets nothing: Apple gives no artist notes (§1).

**The full view on every surface (N2).**
- Max: `present.ts`'s mechanics (Fill, the grow from the cell, the way back into the cell).
  The view is a second kind of presentation beside the stats, not a copy of the module.
- Midi and Mini: the view covers the card's song list inside the card (the hero stays), with the
  same shrink square and Escape. On a narrow card the facts box is folded under *Album Info*; the
  note opens from the cell once the fold is open.
- Card memory (CARD-MEMORY.md): an open note is in the card's `snapshot()`, so the card comes
  back with it open.

**The full note.**
- **Apple's HTML is never set as HTML.** The text is split on `\n\n` into paragraphs, and only
  `<i>` and `<b>` become elements; every other tag is dropped and every entity decoded. The DOM
  is built from text nodes (no `innerHTML` of Apple's string).
- **Mentions:** each `<b>` whose text, folded (case, accents, quotes, punctuation, a trailing
  `(feat. …)`), equals a track name of this album is a mention. A `<b>` alone in its paragraph
  is a **song heading**: a row with the song's number and a play mark, then her words under it.
  A `<b>` inside a sentence is an inline mention.
- **A name not on this album** (*“BOMBAY”*) is matched at the click, by one catalog search for
  the artist and the name (no call until it is clicked). No match: plain bold text.
- The view names its source: Apple's `tagline` as the kicker above the title, and a "From
  Apple Music" line at the end. The note is shown as Apple sends it, not cut or rewritten.
- Keys: the view takes `wireListKeys` over its song headings (`src/list-keys.ts`); Escape
  closes it; reduced motion is a plain show.
- `diag.log` the hop and its answer (`notes: <album> have|none`).

**Apple's terms.** The notes are MusicKit Content (VINYL.md §10 quotes §3.3.6.D). Showing them
whole and naming Apple is the reading the app already uses for covers. Not cut, not rewritten.

## 5. Probes before the build

1. **How common notes are.** Sample 100 albums from his library: their catalog ids from the
   songs (`songs?ids=…&include=albums`, 1 call for up to 300 songs), then read the notes. Count
   *short only*, *short and standard*, *track-by-track* (a `<b>` line per song), *none*. Report
   by release year.
2. **Other storefronts.** Read Rrromeo in `mx` (her home storefront) and with `l=es-MX`: is the
   note translated, missing, or the same English text?
3. **Other tags.** Look for any tag but `<i>` and `<b>` (a `<br>`, a link) in the sample.

### 5.1 The probes' answers (run 2026-10-17)

> **Part:** probed · 2026-10-17 (4 read-only calls: the sample twice, Rrromeo in `mx` twice)

**1. How common notes are.** 100 library songs, one per album, at random (seed 17) from his
2,511 library albums with a catalog id; one call (`catalog/us/songs?ids=…&include=albums&
fields[albums]=name,artistName,editorialNotes,releaseDate,trackCount`, 100 KB, 0.2–0.4 s). 96
albums came back.

| | Albums | With notes | Short only | Short + full | Track-by-track |
|---|---|---|---|---|---|
| Singles and EPs of 1–3 songs | 39 | 0 | 0 | 0 | 0 |
| Albums of 4 or more songs | 57 | 26 (46 %) | 10 | 16 | 3 |
| All | 96 | 26 (27 %) | 10 | 16 | 3 |

By release year: 2010s 10 of 22, 2020s 16 of 74 (the 2020s hold most of the singles). The
taglines seen: *New Album*, *New EP*, *New Album in Spatial Audio*, *Recommended Album*. A short
note is at most 76 characters (fits the About cell's 4 lines) and holds no tags. The full notes
run 77 to 2,036 words.

**2. Other storefronts.** Rrromeo in `mx` has its own note **in Spanish**, a different text
(short: "“Me gusta ese deseo femenino explícito”."; the full note is 6,202 characters). `l=es-MX`
gives the same. So the note follows the storefront, as the catalog does; the app reads the
user's own storefront, so a user in Mexico sees the Spanish note. Nothing to build for it.

**3. Other tags, and the format (corrects §1).** Only `<i>`, `<b>` and `<br />` occur. The
paragraphs are split two ways: `\n\n` (6 of 16 full notes) or `<br />\n` (4 of 16), so the parse
takes both, and a lone `\n` too. **A song heading is a line that holds only `<b>Name</b>`**,
with the words on the next line (Arlo Parks, *Collapsed in Sunbeams*: `…track by track.<br />\n
<b>Collapsed in Sunbeams</b>\n“I knew that…`). **No full note in the sample has a `<b>` inside a
sentence**: Rrromeo's inline bold names (§1) are the exception. In running text, a song's name
sits in curly quotes (14 of 16 full notes: Romance, *“Dream of You” and “Living Proof” are…*).
So §4's inline mention (a `<b>` inside a sentence) would almost never fire; see the fork below.

**Fork M1 — his call (2026-10-17): A.** A bold name or a name in curly quotes that folds to a
song of this album is a mention. The §7 draft wording stands. Build it.

**Fork M1 (as it was put to him): what counts as an inline mention.**
- **A (recommended): a bold name, or a name in curly quotes, that folds to a song of this
  album.** “Dream of You” in Romance becomes a mention. A quote that is not a song name (most
  quotes are the artist's words, much longer) does not fold to a track name, so it stays text.
  Cost: one more pattern in the parse, and a unit test on the sample's notes.
- **B: bold names only (§4 as written).** Mentions appear only in the 3 track-by-track notes
  (as headings) and in notes like Rrromeo's.

## 6. A second finding: the album's artist line

**His question (2026-10-15):** the screenshot's hero says *Girl Ultra, Buscabulla & Chromeo*,
the credit of one song (*Mentirasmentiras*), not the album's artist (*Girl Ultra*). Can it be
fixed with no extra calls?

**The cause (read 2026-10-15).** A Library album is not an Apple album record: `groupAlbums()`
(`src/library-model.ts`) groups the library songs by album name and cover, and takes the album's
artist as the **most common song artist**. His library has 2 of the 8 songs: *Mentirasmentiras*
(*Girl Ultra, Buscabulla & Chromeo*) and *Denisse* (*Girl Ultra & Chromeo*). One vote each: the
song met first wins, so the line can change between runs. The database shows it did:
`album_info` holds two rows for this album, one under each credit.

**All 8 of the album's credits** (from `song_credits`, written when the Full level read the
album): *Girl Ultra* ×2, *Girl Ultra & Chromeo* ×3, *Girl Ultra, Buscabulla & Chromeo*,
*Girl Ultra & Jean Tonique*, *Girl Ultra, Chromeo & Empress Of*. Every one starts with
*Girl Ultra*.

**First thought, set aside: a rule.** The longest lead credit all songs share (*Girl Ultra*).
His call (2026-10-15): no rule-based guess. An artist with a comma, an `&` or an `x` in the name
(*Earth, Wind & Fire*, *Simon & Garfunkel*, *Tyler, the Creator*), or a duo album, can defeat any
rule. He asked for Apple's official album artist, cached.

### 6.1 Apple's album artist, at zero extra calls (probed live, 2026-10-15)

> **Part:** designed · 2026-10-15

**The probe.** The library sync reads `me/library/songs?limit=100&offset=…&sort=…`
(`apple.rs:1801`, `songs_page`). The same page with **`&include=albums`** returns, on every song,
its **library album**: `artistName`, `artwork`, `dateAdded`, `genreNames`, `name`, `playParams`
(`{ id: "l.rhcK5bw", kind: "album", isLibrary: true }`), `releaseDate`, `trackCount`.
- 100 of 100 songs came back with their library album, and each album carried `artistName`.
- Rrromeo: *Mentirasmentiras* (song: *Girl Ultra, Buscabulla & Chromeo*) and *Denisse* (song:
  *Girl Ultra & Chromeo*) both point at library album `l.rhcK5bw`, artist **Girl Ultra**.
- **Cost:** the same number of calls. The page grows from 63 KB to 121 KB and took 1.24 s
  against 0.95 s (one sample each, the newest 100 songs).
- The library album record exists for every library song, catalog or not (an upload too), so
  it does not depend on the catalog.
- It carries no catalog album id (`playParams` has the library id only). The notes still need the
  catalog album (§4).

**Also seen:** `catalog/{sf}/songs?ids=…&include=albums&fields[albums]=name,artistName,editorialNotes`
returns each song's catalog album with Apple's album artist and the notes, trimmed to those
fields: 99 ids in one call, 99 songs back, 137 KB, 0.36 s. That is a bulk path for the notes
(one song per album, about 100 albums a call) if opening albums one by one ever costs too much.

### 6.2 What follows (no fork)

> **Part:** built · 2026-10-15 (`twenty-eighth`, with apple-calls.md §5; the as-built record and
> the desk test are apple-calls.md §5.5). The web twin item does not apply: the twin normalizes
> catalog shapes only.

- **The sync adds `include=albums`** to its song pages, the full pass and the incremental pass.
  With the primary artist (apple-calls.md §5) it is one change:
  `include=albums,artists&fields[library-albums]=name,artistName&fields[library-artists]=name`,
  106 KB a page (apple-calls.md S4).
  `track_from_library_song` reads the song's album relationship into two new `Track` fields:
  `albumArtist` (the library album's `artistName`) and `libraryAlbumId` (`l.…`). They are stored
  in the track's JSON in `tracks` (no new table, no schema change).
- **`groupAlbums()` names the album by `albumArtist`** when its songs carry one. The vote stays
  only for songs with no album artist (a catalog song in a queue or a playlist, never synced as a
  library song). Rrromeo then reads *Girl Ultra* on every run.
- `libAlbum()` (`library-model.ts:93`, the album's right-click menu) takes the same artist, not
  the first song's.
- **Last.fm asks by the album's artist**, so one album is one `album_info` row (Rrromeo has two
  today, one per song credit). The old rows age out; nothing reads them.
- **The backfill.** Songs already cached carry no album artist until a full pass re-reads them.
  A full pass runs at most every 7 days, or when Apple's song count changes, or on the Library
  card's refresh button (FUTURE-SETTINGS.md §21, DATA-ARCHITECTURE.md §5a). No extra pass is
  forced: until then, an album shows the vote, as today.
- **`albumKey` does not change.** Home's hide keys, pins and the Diary are keyed on it. Keying
  albums by `libraryAlbumId` (the true album identity the comment in `library-model.ts` waits
  for) is a later step with its own migration.
- The web demo's TypeScript twin of the normalizers (WebRooms.md §9.3) gets the two fields, and
  the shared fixture its `relationships.albums` sample.
- A unit test with Rrromeo's two songs: one album, artist *Girl Ultra*.

## 7. Draft (his to edit)

- The About cell's heading: **About** (as now).
- The cell's hint: "From Apple Music's notes on this album".
- The full view: the tagline (*New Album and Interview*) small above the album's title; the
  short note as the first line in larger type; the full note; "From Apple Music" at the end.
- Cache: a month, as Last.fm's counts.

## 8. As built (2026-10-17)

> **Part:** built · 2026-10-17 · desk test passed (§8.3, run by Claude)

### 8.1 The parts

- **Rust, `src-tauri/src/notes.rs`.** The command `album_notes(albumId?, songId?)`: cache first
  (`album_notes`: album id, state *have* / *none*, short, standard, tagline, `fetched_at`; a
  month), else one call. By album: `albums/{id}?fields[albums]=name,editorialNotes`. By song (a
  library album): `songs/{id}?include=albums&fields[albums]=name,editorialNotes&fields[songs]=name`,
  and `album_note_songs` keeps song → album. A background job (`apple_calls::background`, `BUSY`
  while the back-off holds). A 404 keeps nothing and answers null; a failure is an error and
  keeps nothing. Logs `notes: <album> have|none`. Tables made by `init_tables` at launch (a
  cache: no schema version, as `listen_counts`). Three unit tests.
- **Seeds at no call:** `catalog_collection_tracks` (an album's read: the Full level, Search)
  and `catalog_related` (the song → album hop) keep the album's notes from the answer they have
  anyway, on the lock they already hold.
- **`src/album-notes.ts`.** `notesFor(ref)` (one shared ask per album; a failure is not kept),
  `notesNow(ref)` (the first paint), `notesByAlbum(id)`, `appleNotesWanted()` (*Notes from* is
  *Both* or *Apple only*; otherwise nothing is asked).
- **`src/album-notes-parse.ts`** (pure; `tests/album-notes-parse.test.ts`, 8 tests on cuts of the
  real notes). `parseNote(html, songNames)` → blocks: a paragraph ends at `<br />` or a blank
  line; a line with only `<b>Name</b>` is a song heading; `<i>` stays italic; any other tag goes,
  its text kept; entities decoded (`decodeEntities`, now shared with `lastfm-names.ts`).
  Mentions (M1 = A): a bold name or a name in curly quotes that `foldName`s to a song of the
  album; a bold name that is no song here is `maybe` (searched at the click). `songPart(html,
  title)` (the song page's step 1) and `shortText`. Run over the 16 real full notes of the probe:
  the headings found (Arlo Parks 12, Noah Cyrus 8, JP Saxe 13), no tag left in the text.
- **The box (`info-box.ts`).** `albumInfoHTML(i, artist, album, notes)` draws when Last.fm has
  facts OR Apple's short note fills the About (before: Last.fm only). The About is `pickNote`'s:
  Apple's short note, else Last.fm's wiki. With a full note it carries `data-notes`, `role=button`
  and a tab stop; Enter and Space open it as a click does (collection-card.ts). `songInfoHTML`
  gains Apple's two steps (the song's part, the album's short note).
- **The levels (`media-levels.ts`).** A library album asks by its first catalog song; a Full
  album by its id once its read ended (the read kept the notes: 0 calls). The song page asks by
  the song, and the album's Last.fm facts wait for that answer (a cell Apple fills asks Last.fm
  nothing more). `Context.notesView` hands the view the album's songs and how a mention plays.
- **The view (`present.ts` `openNotes`)** — a second kind of presentation beside the stats, on
  the same mechanics (clip from the cell, the way back into it, Escape, a row going off).
  Max: the card fills Max. Midi and Mini: over the song list, inside the card, its top under the
  hero, or under the card's head when the hero would leave less than half the card (in Midi the
  hero takes most of the card, so the note sits under the head). Built from text nodes only.
  The tagline (when Apple gives one) small above the title, the short note large, the note,
  "From Apple Music". A song heading is a row (number, name, play mark); a mention is a span
  with the button role (a `<button>` let a line break between a name and its comma). Its
  press plays; its right-click is the song's own menu; `wireListKeys` over the songs and
  mentions. The focus starts on the shrink square.
- **Card memory:** `LevelSnapshot.notes` (the album id) when a note is open on the top level;
  a restore opens it again, still, once the About is drawn (`reopenNotes`, within
  `--memory-wait`). CARD-MEMORY.md §2.
- **A card that leaves the page** with a view open (a swap) no longer blocks the next open
  (`dropStale`, for the stats too).
- **The tokens:** `--notes-gap`, `--notes-measure` (68ch: the words keep a column, the scroller
  keeps the card's width), `--notes-short-fs`, `--notes-lh` (skin.css).
- **Ledgers:** ONBOARDING.md §1 (the About's hint, the note's three hints, the box's toggle
  hint, the Settings row hint), SETTINGS.md and SETTINGS-INVENTORY.md (`showAlbumInfo`,
  `notesSource`), apple-calls.md §2 (the call), `web/handlers.ts` (`album_notes` answers null on
  the web), docs-check's PLACERS (the note's `top` in Midi and Mini).

### 8.2 What Claude decided inside his choices (his call 2026-10-17: they stand)

1. **A mention plays your copy when you have the song:** on a library album, a mention plays
   your album from your copy (the album's own row press); a song you do not have plays Apple's
   album from it. On a Full album, always Apple's album (its rows).
2. **A library album reads Apple's whole album when its note opens** (one call, kept for the
   session; the same read as the Full chip), so the songs you do not have are mentions too.
3. **A bold name that is no song here** (`maybe`) searches Apple by the artist and the name at
   the click and plays the first song whose name folds the same and whose artist line holds
   the album's artist; with no match it turns to plain bold text.
4. **In Midi, the note opens under the card's head** (the half-card rule above), so it covers
   the hero too.
5. **Hint words** not in his draft: the song row and mention "Plays this song, with the album
   after it"; a `maybe` name "Finds this song on Apple Music and plays it"; the box's toggle
   "Shows or hides the facts about this album from Last.fm and Apple Music"; the Settings row
   "…a few words about it from Apple Music or Last.fm, and a link. Off: neither is asked". The
   copy editor (Alt+E) edits any of them.
6. **No tagline, no kicker:** a note without a tagline shows the title alone (no stand-in word).

### 8.3 The desk test (2026-10-17, run by Claude on his dev app)

[ops/checks/album-notes.json](../ops/checks/album-notes.json), made by `album-notes.mjs` beside
it; 10 shots, **all pass** (the second run, after the three fixes below). One shot plays a song
(*Hurt*); the app was paused after.

| Shot | Checks | Result |
|---|---|---|
| notes-lib-max | a library album (*Collapsed in Sunbeams (Deluxe)*): the About is Apple's short note with its hint and opens the note; 12 song rows, "From Apple Music", no tag in the text; Esc back into the cell | pass |
| notes-quoted-mentions | *Romance*: 11 quoted names are mentions; *“Havana”* (not on the album) is text | pass |
| notes-play-mention | the *Hurt* row plays *Hurt*; the note stays open | pass |
| notes-compass | the Compass over the note takes the first Esc; the second closes the note | pass |
| notes-row-off-no-call | *Show album info* off: no box, no `album_notes` call | pass |
| notes-lastfm-only | *Notes from › Last.fm only*: no Apple About, no call | pass |
| notes-fail | the read fails: Last.fm's wiki in the About, nothing thrown | pass |
| notes-song-page | Song Credits on *Hurt*: the About is Apple's words about the song, its hint "…about this song" | pass |
| notes-midi | Midi: the note inside the card, from its top; Esc closes it | pass |
| notes-reduced-motion | reduced motion: the note shows with no clip | pass |

**Found and fixed in the run:** a mention's comma broke onto the next line (a `<button>` is an
atomic inline box: now a span); the scrollbar sat mid-card at the text column's edge (the column
is now on the children); the Midi note opened scrolled to its first song (the focus went to the
body, and list-keys handed it to the first row: it now starts on the shrink square).

**Not run:** card memory (a swap or a restart with a note open), the Search card's album pane,
Mini, a `maybe` name (none in the sample but Rrromeo's *“BOMBAY”*), a note with a tagline.
The command answered real data before the UI run: three library songs → `have`, 126–136 ms
each, then from the cache.

