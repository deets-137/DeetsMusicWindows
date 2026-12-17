---
status: idea
desk_test: none
sources: [src-tauri/src/lastfm.rs, src/listeners.ts, src/listen-pill.ts, src/lastfm-names.ts, src/media-levels.ts, src/info-box.ts, src/artist-view.ts, docs/features/LISTENERS.md]
updated: 2026-12-16
---
# Last.fm on the artist view — top tracks and similar artists

> **[Last.fm access](../integrations/LASTFM.md#api-access-since-2026-12-01).** The key owner needs Pro for all three calls.
> The first five names share a paid read. Older cached facts lack those
> names. Test error 33 separately from an empty list and keep Apple’s
> artist page and Popular order available.

**Next build, first stage · 2026-12-16.** Aditya chose Artist before
[Tags](LastfmTags.md) and [Web Vibe](WebVibe.md). Similar artist navigation
and a visible Last.fm ranking remain unbuilt. The play counts already use
top tracks. Aditya designs the UI. The sequence below is a proposal.

## Implementation plan

1. **Start with similar artists.** Confirm the placement and destination in
   §4. Reuse the five names from the existing `artist.getInfo` response
   where available. No additional Last.fm request for the list. Avoid
   Apple searches for all five when the page opens. Resolve the chosen
   artist on demand and handle ambiguous names without opening a wrong match.
2. **Extend the existing facts path.** In `lastfm.rs`, normalize the names,
   omit blanks, duplicates and the current artist. Carry the result through
   `ArtistInfo`, the SQLite read and write paths and `src/listeners.ts`.
   Agree on the migration before editing. Old cached facts must still render.
   Distinguish a legacy entry from a known empty list. Avoid repeated reads
   for either. Check presentation refresh and normal reads together.
3. **Use the existing artist navigation.** Connect the chosen surface in
   `media-levels.ts` to the shared artist view. Respect `showArtistInfo` for
   facts. Preserve the saved open state and restore focus on Back. Ignore a
   late reply if the listener moved to another artist or closed the card.
4. **Then expose top tracks.** Share the existing request, including one
   in progress, with the play-count pill. Keep the ordered response before
   `topByTitle` combines variants by highest play count. That map loses rank.
   Check provider rank against sample rows before naming the metric. Do not
   infer a rank, a catalog total or a deep cut from an unmatched title.
   Keep Apple's Popular order intact. Decide rank, sort or shelf before UI work.
5. **Prove it on the dev app.** Cover old and empty caches, a single response
   object, duplicate titles, live and studio versions, missing credentials,
   failed reads and retry. Check Library and Search, keyboard and Back, rapid
   A → B → A, settings off, and simultaneous count and artist reads. Count
   requests on cold and warm opens. Extend the existing shots checks under
   `docs/ops/checks/`. Run the shared checks in [Open now](../HANDOFF.md).

**Terms**
- **Top tracks:** Last.fm's ranking of an artist's songs by distinct listeners, with each song's
  listeners and plays.
- **Similar artists:** the five artists Last.fm's own listening data puts closest to this one.
- **The facts box:** the box beside the artist hero that shows Last.fm's tags, the on-tour
  marker, and the artist's plays and listeners (built 2026-10-12, LISTENERS.md §6).

## 1. What Last.fm gives

Probed live 2026-10-12 with Pat Kalla & Le Super Mojo (LISTENERS.md §6.0).

| Call | Gives | Shape |
|---|---|---|
| `artist.getTopTracks` | the artist's songs ranked by listeners | `limit` up to 1000 per page; each row: name, listeners, plays, rank, Last.fm url, mbid. Pat Kalla: 114 rows (one page). Radiohead: 462,434 rows (every scrobbled variant, 463 pages) |
| `artist.getInfo` → `similar` | five similar artists | name, url, image (Last.fm's placeholder image, not a real photo). Already fetched for the facts box; **not stored** today |
| `artist.getSimilar` | up to 100 similar artists with a `match` score 0–1 | one more call per artist; the five from `getInfo` are its top five |

These calls need no listener session. They use the same signed POST and the
same month-long cache idea as the facts box.

## 2. What each could do in the app (the mechanics, not the UI)

### 2.1 Top tracks

- **Rank a song among the artist's songs.** "#10 of 114" next to a song: the deep-cut read
  that the plain listener count cannot give (LISTENERS.md §5 fork 2). Show an exact rank only for a confident match.
- **Seed the song cache (already used for counts).** One page holds the listeners and plays of up to 1000 songs. Stored
  under each title, it answers most of an artist's songs with no `track.getInfo` call. The risk
  is the match: Last.fm's rows are scrobble variants (*Lady Angola*, *Lady Angola (Edit)*,
  *Lady Angola - Edit* are three rows), so a seed is a hint for the cache, never a replacement
  for the song call with `autocorrect=1`.
- **Sort the artist's Library songs by Last.fm popularity.** The Library artist view already
  has *Popular* (Apple's top-songs order, ARTIST-VIEW.md §1). A *Last.fm* sort would be a
  second popularity, from scrobbles, matched by title.
- **A "Top on Last.fm" shelf** on the artist view: the songs the app can play (matched to the
  artist's catalog by title) in Last.fm's order.

**Cost.** One call per uncached first page. The ordered list has no month-long cache today. A second page only for an
artist whose song is not in the first 1000. Zero Apple calls for the rank; a shelf that plays
needs the songs resolved to Apple ids (the artist's catalog is already read for the Albums
shelf, ARTIST-VIEW.md §4).

### 2.2 Similar artists

- **A shelf of five.** Each name goes to the Search artist view (a catalog search by name, one
  Apple call per open, as the *Go to Artist* verb does today) or to the Library artist view when
  the name is in the library.
- **A web seed.** PLAYLIST-WEB.md builds a playlist from an artist and their collaborators,
  from Apple's data. Last.fm's similar list is a second kind of neighbor: listeners' taste, not
  credits. A web could take them as an option.
- **Rulez.** A fact `artist.similar` could let a rule act when the playing artist is similar
  to one the user named (RULES.md §19). Only after a surface shows the list.

**Cost.** Zero extra calls for the five: `artist.getInfo` already carries them, the facts box
only has to store them (`artist_info` gets a `similar` column, JSON). `artist.getSimilar` for
more than five is one more call per artist, cached a month.

## 3. The data the app holds today

`artist_info` (lastfm.rs): the artist's listeners, plays, tags, on-tour flag, url, fetched
time, keyed by the lower-cased name. The `similar` five are in the same answer and are
dropped. Adding them is a column and one line in `fetch_artist`.

[Listener counts](../features/LISTENERS.md) §10.5 already uses
`lastfm_artist_top` for groups of songs. Rust returns up to 1,000 names,
counts and URLs. The row has no explicit rank. The pill holds a bounded
session map and writes matched counts through `lastfm_keep_counts`.
Preserve the exact-title option and the single-track fallback.

## 4. Decisions with Aditya

- Similar artists first. Choose a facts row, shelf or menu and decide how
  to open a known Library artist versus a catalog artist. Decide whether
  the five existing names suffice or match scores justify another call.
- Choose a top-track display and its setting. The existing facts box has
  its own setting. Avoid tying a separate surface to play counts by accident.
- Agree on storage and freshness for ordered results. The existing count
  cache answers a different question and must keep working.
