---
status: idea
desk_test: none
sources: [cli/src/main.rs, src-tauri/src/bridge.rs, src-tauri/src/apple.rs, src-tauri/src/query.rs, src/library-model.ts, src/np-bus.ts]
updated: 2026-12-19
---
# DeetsFetch library and Apple Music search

Fetch v1 in dev uses the existing CLI. The Apple Music action submits
separate searches for songs, albums and playlists. Explicit library
browsing uses bounded read-only pages. Fetch identifies the installed
player by Windows listener ownership and passes its port to the CLI.
The [DM companion API](../integrations/AGENT.md#deetsfetch-companion)
is built in dev. Fetch still needs to consume it and build the local index.
The following sections preserve the original design.

## Opening and installing DeetsMusic

**Decided by the owner, 2026-12-18 (Fetch D221).** Fetch will handle
`dm open` to open DeetsMusic and `dm install` to open the
[DeetsMusic download page](https://deets.solutions/deetsmusic/).
The user chooses the installer on the site. Neither command requires a
running bridge or a new CLI operation. Opening the app does not grant
Agent control.

## What works today

The [CLI](../integrations/AGENT.md) already returns JSON and supports playback
and queue actions by ID. The [local data interface](../integrations/LOCAL-DATA.md)
exposes saved songs and playlists. Its SQL copies and row limits make it a
poor way to refresh a large index. It also lacks the data behind library album
groups. Keep the SQL isolation and limits intact.

## Proposed library export

**Discovery requirement (owner).** Fetch cannot assume a bridge port or
range from one PC. Expose the active endpoint and session for each paired
player. Reject stale requests after a restart, account or permission change.
Fetch v1 checks Windows listener ownership and passes the detected port to
the CLI. A port alone cannot identify a session.

1. Extend paired status with supported features, an opaque player session
   ID and a library revision. Bind requests to the expected session. Reject
   them before reading or acting if the player or account has changed.
   Respect Agent control on status metadata, export, search and actions.
   Do not expose library details through public health checks.
2. Add a read-only CLI request through the existing bridge for a consistent
   snapshot of the signed-in library. Accept a known revision and return an
   unchanged result cheaply. Otherwise return a schema version, session,
   revision and bounded pages with a continuation cursor. A change during
   paging must invalidate the cursor or retain the original snapshot.
   Distinguish an empty library from a sync that has not finished.
3. Export only the following display fields and action IDs. Never include
   tokens, account names, paths, signed artwork links, history or play counts.

| Kind | Data for Fetch |
|---|---|
| Saved song | Playable ID, title, artist, album and library album reference where available. Exclude catalog cache hits. |
| Library album | Opaque group ID, display title, album artist and saved track count. |
| Playlist | Playable ID, title, local or mirrored Apple source and track count. |

4. Reuse the Library card's albumKey, groupAlbums and albumOrder in
   `src/library-model.ts`. Keep the raw grouping key private. Resolve an
   opaque library album ID inside DM to the saved tracks in disc and track
   order. Extend the CLI ID parser and bridge resolver for play, keep queue,
   play next and play later. Never substitute the whole catalog release.
   Reject stale groups and request a refresh. Preserve existing player notices
   and empty-queue behavior. Reject obsolete selections before playback.
5. Advance the revision after committed changes to membership, metadata,
   album grouping or playlist names and contents. Reset the session on
   sign-out, account switch, permission revocation or restart. A revision
   helps on the next check. It does not notify Fetch of changes by itself.
   No always-on event stream in this proposal.

Build snapshots away from playback and UI work. Reuse the existing library
model, avoid repeated grouping per page and release abandoned snapshots.
Fetch owns local matching, ranking, stale reply handling and cache disposal.
No reads of DM's private database by Fetch.

## Revision-based library sync

**Decided by the owner, 2026-12-18 (Fetch D212).** Fetch checks the
library revision on box open, reconnect or manual refresh. It reuses an
unchanged index and refreshes changed data in the background. No hourly
or daily export. Typing never triggers a revision check.

### Proposed refresh policy

Check the session before reusing a revision. Answer unchanged requests
without building a snapshot or calling Apple. Return the first page only
when needed.

Use DM's normal sync and local edits as the source of changes. Cover both
song and playlist changes, including removals. See `src/library.ts` for
sync progress and `src/np-bus.ts` for tray changes. These events alone do
not cover all writes. Advance the revision with the committed data. Avoid
invalidating it on playback or catalog cache writes. Test unchanged opens,
several edits before one open, a sync during paging and account changes.

## Proposed catalog shortcut

Apple Music is the first additional provider alongside Web in Fetch.
Fetch owns provider visibility, selection and row count. The owner chose
local matches first by default, with an optional exact-match mode (Fetch
D211). DM receives only submitted searches. A highlighted provider sends
nothing.

The existing bridge search accepts multiple types. See catalog_search in
`src-tauri/src/apple.rs` and op_search in `cli/src/main.rs`. The CLI currently
chooses one kind. Its playlist search also includes personal playlists.

Offer one optional catalog-only CLI mode for songs, albums and playlists in
a single search request. Return separate typed lists with IDs, display names
and artist or curator. Respect per-kind limits. Keep ordinary CLI search
and its personal playlist behavior compatible. Check Agent control on this
new operation even though the existing search route has other callers.
No new Apple endpoint is needed. Fetch decides presentation and sends a
separate play or queue request only after selection.

## Verification before release

- Compare results with Library for a compilation, two editions, a featured
  artist, an upload, a partial multi-disc album and both playlist sources.
  Check exact saved track order and queue effects.
- Test unchanged and interrupted refreshes, concurrent edits, revoked access,
  sign-out and release plus dev running. No cross-player actions or data.
- Measure snapshot duration, memory and playback responsiveness on a large
  library. Confirm ordinary typing causes no CLI or Apple activity.
- Check one submitted catalog search, no results, connection loss, late
  replies, and an older CLI. Never play the top result automatically.
