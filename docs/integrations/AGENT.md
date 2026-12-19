---
status: shipped
shipped_in: 0.5.0
desk_test: passed 2026-09-14
sources: [src/agent-writes.ts, src-tauri/src/bridge.rs, src/np-bus.ts, src/agent-settings.ts, src/agent-rules.ts, src/agent-rules-shape.ts, cli/src/main.rs]
updated: 2026-12-19
---
# Agent / CLI control — `deetsmusic`

## DeetsFetch companion

> **Part:** built · 2026-12-19

The new CLI command uses paired POST `/fetch` with Agent control enabled.
No changes to public health, ordinary search, MCP tools or ordinary play.
Use the installed player's discovered port on every call. Examples in PowerShell
assume `$port` identifies that player and `$s` is the returned session.

```powershell
deetsmusic --port $port --json fetch status
deetsmusic --port $port --json fetch catalog --session $s --limit 5 -- "Dreams"
deetsmusic --port $port --json fetch library --session $s
deetsmusic --port $port --json fetch library --session $s --cursor $cursor
deetsmusic --port $port --json fetch library --session $s --revision $revision
deetsmusic --port $port --json fetch tracks --session $s --revision $revision -- $id
```

Status returns the port, schema, features, connection state, session and
revision. A null revision means no ready library. Reconnect after restart,
sign-in, sign-out or Agent control revocation. Never retry an uncertain write.
Catalog returns separate songs, albums and playlists. It excludes personal
playlists. Use the usual catalog ID prefixes. Library returns prefixed IDs.
See [snapshot semantics](LOCAL-DATA.md#companion-library).

Use `np` and `queue` for snapshots, `command` with a transport name (seek
and volume take a fractional `--value`), or replace `tracks` above with
`play`, `next` or `later`. Pass the revision for library selections.
Protected play stops if Up Next exists without a current item. Stations
still use the ordinary CLI. Fetch must check capabilities before enabling
these operations. The installed Fetch client does not yet use this route.

### When changing the player

Treat schema 1 as a public contract with separately updated Fetch clients.
Add fields compatibly. For incompatible changes keep this version working
or advertise a new schema and refuse old writes. Check these dependencies.

- Keep the CLI's `Cmd::Fetch` and the bridge's `FetchRequest` in sync.
  Keep `/fetch` behind pairing and Agent control. Never publish the session
  or revision on unpaired health. Keep the port dynamic.
- In `apple.rs`, `settings.rs` and `library.rs`, keep the invalidation and
  sync hooks alongside the state changes. If a writer moves off the shared
  connection, update `library_export.rs` first. Its TEMP triggers see only
  commits on that connection. Cover new tables and deletion paths in tests.
- Keep `library-export.ts` on the Library card's grouping and ordering rules.
  The worker's internal album membership must stay inside DM. Preserve the
  display field allowlist and test uploads and same-name editions.
- Keep the final `fetch_validate` after playlist sorting in `np-bus.ts`.
  Keep the restored queue check beside the mutation in `player.ts`.
  Normal CLI and MCP play must keep their existing defaults.

Run the [companion checks](../ideas/DeetsFetch.md#verification-before-release)
with both players running before shipping changes to this contract.

> Design agreed 2026-09-09 (DESIGN.md X4). Playback control built and tested. **The write pass
> (§5: library, playlists, folders, queue edits, updates) built 2026-09-14, desk-tested and shipped.**
> User-facing setup: [AGENT-SETUP.md](AGENT-SETUP.md). **Settings › Connections › Agent control**
> (default on, `agentControl` in `settings.json`) gates every agent route with a `403` and a
> plain sentence. **Set up the DeetsMusic MCP** connects
> Claude Desktop, Claude Code and Codex / ChatGPT from the card ([MCP-INSTALL.md](MCP-INSTALL.md));
> **Copy setup info** copies a ready config for any other client (`agent_setup_text`).
> Code: `src-tauri/src/bridge.rs` (routes + the `ask()` request/reply), `src/np-bus.ts`
> (`runAgent`, the main-window half), `src/agent-writes.ts` (the writes), `cli/` (the
> `deetsmusic` binary: CLI + MCP server).

## 1. What it is

A way for anything local — a shell, a script, Claude Code, a small local model — to
drive DeetsMusic: play, control the transport, search, browse radio, queue, and read
the queue and history. It rides the **loopback bridge** (`bridge.rs`):
`127.0.0.1:47825–47828`, JSON, and the `bridgeToken` from `<app_data>/settings.json` as
`Authorization: Bearer …`. A request with an `Origin` header (a browser page or extension) gets a
`403` before the token is read (2026-10-23, when the browser extension left v1; EXTENSION.md). Plain `deets` is reserved for other things; this is `deetsmusic`.

**Two MCP profiles (2026-09-14).** `deetsmusic mcp` serves all 21 tools (2026-10-14), for Claude-class
clients. `deetsmusic mcp --small` serves 10, for small tool-calling models (LFM2.5, Gemma
4B-class): flat string / enum arguments, and no argument whose meaning depends on the action.
Both use **prefixed ids everywhere** and a two-step flow — search (or list stations) first,
then act on the returned id. Free-text `play "<term>"` exists only as a human shortcut on
the CLI; the MCP `play` tool rejects anything that isn't an id. The CLI is for power users;
the MCP is the surface a person actually uses, so every write lives there too.

**It is a long-lived process.** `deetsmusic mcp` runs for the whole agent session, which
means the installed `cli\deetsmusic.exe` is an **open file** — Windows then refuses to replace
or delete it, so it blocks both an update and an uninstall of the app. The app's Velopack
hooks stop it by path before either ([RELEASE.md](../ops/RELEASE.md) §3). Note also
that an MCP client config (e.g. `.claude.json`) holds the **absolute path** to that exe, so an
uninstall breaks the tools until a reinstall puts it back in the same place.

## 2. Architecture

```
deetsmusic (CLI / MCP) ──HTTP──▶ bridge.rs ──emit "agent-request" {id, kind, payload}──▶ main window (np-bus.ts)
                       ◀─JSON──  bridge.rs ◀──invoke agent_reply(id, ok, result|error)──  player / queue / MusicKit
```

The main window owns MusicKit and the queue model, so every route that touches playback
is a request/reply round-trip to the window: `ask()` parks a oneshot keyed by id, emits
the event, and awaits the answer; a watchdog fails it after 15 s (`504`). Search,
stations, playlists and now-playing never leave Rust. Search **materializes** its song
hits (a local upsert), so a `play song:<id>` right after resolves with no Apple call;
an unseen song id costs one album fetch.

### Ids

| Prefix | Example | Resolves via |
|---|---|---|
| `song:` | `song:1440857781` | local store → else `catalog_related` + the album's tracks |
| `album:` | `album:1440857779` | `catalog_collection_tracks("albums")` — plays in order |
| `playlist:` | `playlist:pl.u-…` / `playlist:p.…` / `playlist:local:3` | catalog · Apple mirror (`apple_playlist_tracks`) · local store |
| `station:` | `station:ra.978194965` | the bridge's session cache of every station it has listed (`/stations` must run first — the CLI/MCP search does this for you) |

## 3. Routes (`bridge.rs`)

All need the token. Errors: `400` bad body / bad id / no hit ·
`401` unpaired · `403` a setting blocks it (Agent control, Add to Library, Export playlists) ·
`409` not connected to Apple Music · `502` Apple / player failure · `504` the window didn't
answer (15 s; 90 s for `export`, `new_copy`, `get_songs`, `import`). An add goes through
`/library`, which obeys the consent rules (the extension's `POST /add` left v1, 2026-10-23).

| Route | Body → Reply |
|---|---|
| `GET /now-playing` | `{active, playing, title, artist, album, artworkUrl, catalogId, inLibrary, live, progress, currentTime, duration, volume, muted, repeat, shuffle}` (`repeat` = off / all / one; `shuffle` = the mode is on) |
| `POST /command` | `{kind, value?}` — `play-pause` · `play` · `pause` · `next` · `previous` · `seek` (0..1) · `volume` (0..1) · `mute` · `shuffle` (the button: the mode, or once) · `shuffle-on` / `shuffle-off` (off is a press: Up Next follows Settings › Playback › *Shuffle off plays* — in order, or as shuffled) · `repeat` (cycle) · `repeat-off` / `repeat-all` / `repeat-one` · `clear` (drops Up Next; the current song plays on) · `clear-added` (only the songs added by hand; QUEUE.md § Clear Queue) → the snapshot after |
| `POST /play` | `{id}` \| `{term}` \| `{track}` \| `{tracks:[…]}`, `keepQueue?` → `{ok, tracks}` or `{ok, station}`. A `playlist:` id plays in the sort its page keeps (PLAYLISTS.md §13), and so does `/queue`. |
| `POST /queue` | same + `{mode: "next" \| "later"}` or `{at: N}` (row of Up Next, 1 = top) → `{ok, tracks}` (a station → `400`) |
| `POST /tracks` | same body as `/play` → `{tracks:[Track…]}`. A **read**: it resolves the id and hands back the songs without touching playback. Use it to see inside an album or playlist (a station → `400`, it has no fixed list). Added 2026-09-16, so reading a tracklist no longer means writing one to a playlist first. |
| `GET /queue` | `{current, upcoming:[Track…], history:[Track…]}` |
| `POST /queue/edit` | `{action: remove \| move \| jump, index, to?}` (1-based rows) → the fresh `GET /queue` shape |
| `POST /library` | `{action: add \| favorite \| unfavorite, id}` (`song:` · `album:` · `current`) → `{ok, message}` or `{ok, pending: "user", message}` |
| `POST /playlist` | `{action, playlist?, id?, index?, to?, value?}` — `show` → `{tracks}`; `create` · `add` · `remove` · `move` · `rename` · `delete` · `cover` · `export` · `new_copy` · `get_songs` · `import` · `folder` → `{ok, message}` / `pending` (§5) |
| `POST /folder` | `{action: list \| create \| rename \| delete, name, value?}` → `{folders:[{name, playlists}]}` or `{ok, message}` |
| `GET /update` · `POST /update` | status `{state, current, channel, version, …, mode, skip}` · `{action: check \| install \| rollback \| mode \| skip, value?}` |
| `GET /go` · `POST /go` | `{ok, places:[…]}` · `{target}` → `{ok, went, also, message}` — go to a place ([COMPASS.md](../features/COMPASS.md) §10): a card, the Sound panel, the Sleep timer, resolved by the Compass's own registry. Navigation only: a theme, a skin or a surface is a stored setting and is refused with a pointer at `settings set`, which has the consent row and the cover. CLI: `deetsmusic go` (the list) · `deetsmusic go rewind` · `deetsmusic go sleep timer`. Not an MCP tool |
| `GET /grow` · `POST /grow` | `{ok, message, state}` · `{action: grow \| collapse \| pin \| unpin \| state, card?, dir?}` — the card grow ([CARD-GROW.md](../cards/CARD-GROW.md)): `card` is a card name (Library) or a slot (left, right, c, d); `dir` is right · left · up · down · full, or absent for the header button's next step. A grow answers after its motion. A test handle more than an agent verb (2026-09-16); not an MCP tool. CLI: `deetsmusic grow Library right` · `grow collapse` · `grow pin` · `grow state` |
| `GET /picks[?window=]` · `POST /picks` | `{ok, day, picks:[{row, day, title, artist, id, note?, posted:[…]}]}` · `{action: mark \| unmark, id?, index?, value?}` → `{ok, message}` / `pending` — Song of the Day ([DeetsOTD.md](DeetsOTD.md) §8.8). `window` is Rewind's (day · week · month · ytd · year); without it, every pick. `mark` takes `song:…` or `current` and `value` as the note; `unmark` takes the row from the list (1 = the newest) and deletes the post it made. There is
deliberately **no `withdraw`**: pulling a message back out of a channel is the user's own call
(DeetsOTD.md §10.6). **403 while Song of the Day is off**, and the first mark asks the user in the window (G2). CLI: `deetsmusic pick list` · `pick mark song:123 --note "…"` · `pick unmark 2`. MCP tool: `picks` (full pack only) |
| `GET /diary[?id=]` · `POST /diary` | `{entries:[{id, title, artist, score?, done, folder?, reviewDate?, songsWritten, songCount}]}` · with `id`: `{entry:{…, songs:[{n, title, score?, note?, noteDate?, unreleased}]}, text}` (`text` = the Export) · `{action: add \| note \| score \| date \| done, id?, album?, song?, value?}` → `{ok, message}` — the Diary ([DIARY.md](../features/DIARY.md) §10). **403 unless Settings › Connections › Agents use the Diary is on** (off by default; agents may only turn it off). `song` is the track number; without it the album itself. An empty `value` clears; a score must be 0 to the entry's scale. Every write tells the window (`diary-changed`). CLI: `deetsmusic diary` · `diary show 3` · `diary add album:123` · `diary note 3 --song 2 "…"` · `diary score 3 7.5` · `diary date 3 today` · `diary done 3 off`. MCP tool: `diary` (full pack only) |
| `GET /settings[?section=]` · `POST /settings` | `{settings:[Row…], look}` · `{action: list \| get \| set, key, value?}` → `{row}` / `{ok, message}` / `pending` (§6) |
| `GET /rules[?words=1]` · `POST /rules` | `{rules:[{id, name, kind, on, locked, source, idle?, text, rule?}]}` · with `words=1`: `{words:{events, facts, dos, cards, conditions}}` · `{action: list \| words \| show \| add \| remove \| on \| off, id?, rule?}` → `{rule}` / `{ok, message}` / `pending` (§8) — the rules engine's rules ([RULEZ.md](../features/RULEZ.md) §7). Every rule is read; only the user's own are written. A write rides Agent changes settings (§6). CLI: `deetsmusic rules` · `rules words` · `rules show ID` · `rules add '<json>'` · `rules remove ID` · `rules on ID` · `rules off ID`. MCP tool: `rules` (full pack only) |
| `GET /history?limit=50` | `{plays:[Track…]}` — the **session** play log, newest first. 403 while Settings › Connections › Agents read play history is off |
| `GET /diag[?limit=100&since=0&tag=&flush=1]` | `{events:[{n, t, tag, data}], dropped, flushed}` — the window's **live** diag ring, oldest first ([LOGGING.md](../ops/LOGGING.md) §Reading it from outside). What the app just did, without a flush or a restart: `ui:act` gestures, `player:*`, drills, toasts. `since` takes the `n` of an event already read; `tag` keeps the tags that start with it; `flush=1` also writes the new events to the log file first. Behind the Agent control switch, like every agent read. CLI: `deetsmusic diag -n 50 --tag player`. MCP tool: `diag` (full pack only) |
| `POST /songs` | `{sort?, order?, limit?, artist?, genre?, shorterThan?, longerThan?}` → `{songs:[{id, title, artist, album, length_s, starts?, finishes?, last_played?, skips?}]}` — the library, sorted and filtered, zero Apple calls ([LOCAL-DATA.md](LOCAL-DATA.md) §6). Token callers only |
| `POST /query` | `{sql}` → `{columns, rows, truncated, ms}` — one read-only SELECT over the export tables in a sandbox ([LOCAL-DATA.md](LOCAL-DATA.md) §5, §7). Token callers only |
| `POST /beta/pull` | `{}` → `{ok, restarting}` — **DeetsMusic Beta only**: take a fresh copy of the full app's data, then restart ([BETA.md](../ops/BETA.md) §2.2). Token callers only; not an agent route and not an MCP tool. A full build answers 404. CLI: `deetsmusic-beta pull` (the beta's own CLI, which reaches only the beta, §6) |
| `GET /stations?group=` | `featured` (My Station · Discovery · live) · `genres` · `genre:<id>` → `{stations, genres}` |
| `GET /playlists` | `{playlists:[Playlist…]}` — Apple mirror + local, zero Apple calls |
| `POST /search` | `{term, types:["songs","albums","artists","playlists"]}` → `SearchResults`. `types` is required (`400` without it; the extension's popup shape left v1, 2026-10-23) |

**Notices (2026-09-13).** A successful `/command`, `/play` or `/queue` reply can carry
`notices: [{kind, text}]`. These are the app's `warn` and `error` toasts
([TOASTS.md](../architecture/TOASTS.md)) raised while the request ran — for example, "Skipped “Title” —
Apple Music no longer offers it." They are included whatever the user's *Show notices*
tier is, so the agent learns that the command went wrong and can correct it. The window
still shows them under the tier. A request that starts playback (`play`, `queue`, a
station, `next`, `previous`, `play`, `play-pause`) waits 1.5 s after it finishes to
catch late toasts. The key is absent when nothing was raised. A failed request keeps the
`{error}` reply, and the notice texts are appended to it after " — ", because MusicKit's
raw error ("One or more items could not be resolved: 0") does not say what went wrong
(for example: `… — Skipped “Title” — Apple Music no longer offers it.`). The CLI and the
MCP print each success notice under the result line as `! warn: <text>`.

```bash
T=$(jq -r .bridgeToken "$APPDATA/com.deetsmusic.app/settings.json")
curl -s -H "Authorization: Bearer $T" -H "Content-Type: application/json" \
  -d '{"id":"album:1440857779"}' http://127.0.0.1:47825/play
```

## 4. The `deetsmusic` binary (`cli/`)

A standalone crate (not in the Tauri workspace, so it never contends with `tauri dev`
for a target dir): clap + ureq + serde_json, no async. Discovery: `--port` / `--token`
(or `DEETSMUSIC_PORT` / `DEETSMUSIC_TOKEN`), else it reads every `settings.json` under
`%APPDATA%\com.deetsmusic.{app,dev}` and probes the port list with each token — so it
finds the installed app **or** the dev build, whichever is up.

```
deetsmusic np | status
deetsmusic search "<query>" [--albums|--artists|--playlists|--stations] [-n 5]
deetsmusic stations [--genres | --genre <id>]
deetsmusic playlists
deetsmusic tracks <album:…|playlist:…>   # the numbered tracklist, a read
deetsmusic play <id> [--keep]           # song:… album:… playlist:… station:… (free text = top song hit); --keep keeps Up Next
deetsmusic queue                        # now + numbered up next
deetsmusic queue <id> [--later | --at N]
deetsmusic queue clear | remove N | move N TO | jump N
deetsmusic pause | resume | toggle | next | prev | mute
deetsmusic shuffle [on | off]           # the button, or set the mode
deetsmusic repeat [off | all | one]     # cycle, or set
deetsmusic seek 1:23 | 83 | 45%
deetsmusic vol 40 | +5 | -5
deetsmusic history [-n 20]
deetsmusic library [--sort title|artist|album|length|added|plays|last_played|skips] [--order asc|desc] [-n 20] [--artist X] [--genre X] [--shorter-than 3:00] [--longer-than 0:30]
deetsmusic sql "select title, length_s from songs order by length_s limit 5"   # read-only, LOCAL-DATA.md §7
deetsmusic add [id] | love [id] | unlove [id]      # default: the playing song
deetsmusic playlist show|create|add|remove|move|rename|delete|cover|export|new-copy|get-songs|import|file …
deetsmusic folder list | create <name> | rename <name> <new> | delete <name>
deetsmusic update [status|check|install|versions|rollback <v>|mode auto|ask|off|skip <v>|none]
deetsmusic settings [list [section]] | get <key> | set <key> <value>   # §6
deetsmusic pick [list [--window day|week|month|ytd|year] | mark <id|current> [--note "…"] | unmark N]   # DeetsOTD.md §8.8
deetsmusic diag [-n 100] [--since N] [--tag player] [--flush]   # the window's live diag ring, §3; --flush writes it to the log file too
deetsmusic go [place]                   # a card, the Sound panel, the Sleep timer (COMPASS.md §10)
deetsmusic grow [card|slot] [right|left|up|down|full] | grow collapse|pin|unpin|state   # CARD-GROW.md
deetsmusic mcp [--small]                # serve the tools over stdio
--json on anything
```

Exit codes: `2` not connected to Apple Music · `3` bad id / no match · `4` the app didn't
answer · `5` no bridge running · `6` a setting blocks it · `1` other. A `pending` reply
(the user must answer in the app) exits `0` and prints `Waiting for the user: …`.

Output is one line per item, **id first** (`song:123  Title — Artist  ·  Album`), numbered
— what a model reads back most reliably.

### MCP (`deetsmusic mcp`)

Hand-rolled JSON-RPC over stdio (initialize · tools/list · tools/call · ping) — the
subset a tool server needs, no SDK. Tools:

| Tool | Args | Profile | Notes |
|---|---|---|---|
| `now_playing` | — | both | one line |
| `search` | `query`, `kind: song\|album\|artist\|playlist\|station` | both | 5 hits, id first. `playlist` checks your own playlists before the catalog; `station` name-matches featured stations and genre names |
| `stations` | `group: featured\|genres\|genre:<id>` | both | |
| `play` | `id` (+ `keep_queue` full) | both | rejects non-ids with "search first" |
| `queue` | `id`, `position: next\|later` (full: also a row number) | both | |
| `control` | `action: play\|pause\|next\|previous\|shuffle\|repeat\|mute\|seek\|volume\|clear_queue`, `value?` (percent), `mode?` (repeat: off / all / one, else cycle; shuffle: on / off, else the button; clear_queue: added = only the songs added by hand, else all of Up Next) | both | |
| `list` | `what: queue\|history\|playlists\|album\|library`, `id?`; library: `sort?`, `order?`, `limit?`, `artist?`, `genre?`, `shorter_than?`, `longer_than?` | both | `what=library` = `POST /songs` (LOCAL-DATA.md §6); CLI: `deetsmusic library --sort length -n 5`. playlists are tagged `[DeetsMusic]` / `[Apple Music, yours]` / `[Apple Music, read-only]`. `what=album` + an `album:` / `playlist:` id prints the numbered tracklist (`POST /tracks`); CLI: `deetsmusic tracks <id>` |
| `library` | `action: add\|favorite\|unfavorite`, `id` (`current` allowed) | both | consent rules, §5 |
| `playlist_add` | `playlist`, `id` (`current` allowed) | both | local or your own Apple playlist; refuses the Later list |
| `later` | `id` (`current` allowed) | both | Listen Later: saves to the Later list, made the first time; skips songs it holds. `POST /playlist` `action: later`; CLI: `deetsmusic later [id]` ([LISTEN-LATER.md](../features/LISTEN-LATER.md) §2.5) |
| `update` | `action: status\|check\|install\|rollback` (full: `mode`, `skip`), `value?` | both | install/rollback end in the app's Restart question |
| `playlist_show` | `playlist` | full | numbered rows |
| `playlist_create` | `name` | full | returns `playlist:local:N` |
| `playlist_edit` | `action`, `playlist`, `index?`, `to?`, `value?` | full | rename · remove · move · delete · cover · export · new_copy · get_songs · import · folder |
| `queue_edit` | `action: remove\|move\|jump`, `index`, `to?` | full | replies with the fresh queue |
| `folder` | `action: list\|create\|rename\|delete`, `name`, `new_name?` | full | by name |
| `settings` | `action: list\|get\|set`, `key?`, `value?`, `section?` | full | §6: key or label; off-only gates; may be `pending` |
| `rules` | `action: list\|words\|show\|add\|remove\|on\|off`, `id?`, `rule?` (an object) | full | §8: the rules ([RULEZ.md](../features/RULEZ.md) §7). `words` before `add`; a write may be `pending` |
| `reviews` (`diary` until 2026-10-17) | `action: list\|show\|add\|note\|score\|date\|done`, `id?`, `album?`, `song?`, `value?` | full | Album Reviews ([DIARY.md](../features/DIARY.md) §10). Refused unless the user turned on Agents use Album Reviews |
| `picks` | `action: list\|mark\|unmark`, `id?`, `index?`, `note?`, `window?` | full | Song of the Day ([DeetsOTD.md](DeetsOTD.md) §8.8). `mark` takes a `song:…` id or `current`; `unmark` takes the row from `list`. Refused while the feature is off; the first mark is `pending` until the user allows it in the window |
| `query` | `sql` | full | one read-only SELECT over songs · playlists · playlist_songs · plays · play_counts; the description lists every column; 2 s, 500 rows ([LOCAL-DATA.md](LOCAL-DATA.md) §5, §7) |
| `diag` | `limit?` (1–300, default 100), `since?`, `tag?`, `flush?` (also write to the log file) | full | the window's live diag ring, oldest first (`GET /diag`, §3); what the app just did, with no flush or restart. CLI: `deetsmusic diag` |

Register in Claude Code: `claude mcp add -s user deetsmusic -- <path>\deetsmusic.exe mcp`. The
**Copy setup info** menu: Claude Desktop, Claude Code, Cursor, **Other (Full)** → `mcp`;
**Other (Small)** → `mcp --small`.

**Setup verbs (2026-10-11, [MCP-INSTALL.md](MCP-INSTALL.md)).** `deetsmusic mcp install
[claude-desktop|claude-code|codex…] [--replace]` (no names in a terminal: it lists the apps it
found and asks), `deetsmusic mcp status` (`--json` too), `deetsmusic mcp uninstall [names…|--all]
[--quiet]`. `deetsmusic mcp` and `mcp --small` still serve the tools. A debug CLI's entry is
`deetsmusic-dev`. While it serves, the CLI sends the MCP client's `clientInfo.name` as
`X-Deets-Client` on each bridge call; the bridge keeps the time per name in memory for the
panel's *last used* tag.

### Build + ship

- `npm run cli:build` → `cargo build --release` in `cli/` + stages `cli/dist/deetsmusic.exe`.
- `npm run release` runs that first; `tauri.conf.json` ships it as a resource at
  `<install>\cli\deetsmusic.exe` (a subfolder, because `deetsmusic.exe` next to
  `DeetsMusic.exe` would collide on Windows). **Not yet:** the installer adding that
  folder to PATH — add `%LOCALAPPDATA%\DeetsMusic\cli` yourself for now.
- Dev: `cargo run --manifest-path cli/Cargo.toml -- np`, or put `cli/dist` on PATH.
- **A debug build reads only the dev token** (`com.deetsmusic.dev`, 2026-09-13), so it
  reaches `npm run dev:app` and never the installed app, even when both are open. Only the
  release build (`npm run cli:build`) reads both tokens.

## 5. Writes — library, playlists, folders, queue edits, updates (built 2026-09-14)

Decided with the user 2026-09-14. The window runs every write (`src/agent-writes.ts`)
through the same functions the menus call, so the cards refresh through their own change
buses (`onPlaylistsChange`, the track store, the queue) and the toasts match the app's.
The bridge resolves ids, songs, and cover images first (`tracks_payload`, `cover_image`).

**Consent — the app's own records, no new switch.**

| Write | Setting (off → `403`) | "Done before" flag |
|---|---|---|
| Add to Library, ♥ / un-♥ | `deets.libraryAdd` (Settings › Apple Music) | `deets.notice.addOneWay` |
| Add to your own Apple playlist | `playlistExport` | `deets.notice.appleAdd` |
| Export, Make a New Copy | `playlistExport` | `deets.notice.exportOneWay` |
| Get New Songs | `playlistExport` | — (a read; the write is local) |

- Flag already set → the write runs.
- Never done → a sticky question in the window (**Allow** / **Not now**). The reply comes
  **at once**: `{ok, pending: "user", message}`, and the message tells the agent to point the
  user to that question. **Allow** sets the flag and runs the write. The agent retries after.
- A setting that is off → `403` with the Settings path. No toast: the user chose off.

**Playlist delete always asks** (a red sticky question, the card's wording plus "An agent
wants to…"); the reply is `pending`. Folder delete does not ask: its playlists stay.

**Toasts (3A).** Every playlist, folder, library, and update-policy write shows a quiet info
toast ("An agent added 3 songs to “Road Trip”."). Info toasts show only under Show notices ›
Everything. Queue edits, play, and queue show none: the Queue and Now Playing cards show them.
Export and Get New Songs keep their own result toasts, and those texts are the reply message.

**Rules kept from the update design.**
- `install` and `rollback` never restart the app. They download, then the app's own Restart
  question appears; the reply is `pending` and says the restart stops these tools until the
  agent app restarts them (the update stops `current\cli\deetsmusic.exe`, RELEASE.md §3).
- `check` is `checkForUpdate(manual)` — the same as Settings › Updates › Check now.
- `rollback` with no value lists the versions (`olderVersions`, one request per session).

**What an agent can't do.** Rename, reorder, remove from, or delete an Apple Music playlist
(Apple's API has no path; `import` first). Edit a Replay by hand (§10.8). Add to a linked Apple
copy (the reply names its local playlist).

**Rows.** Every row is the 1-based number the listing printed. `queue_edit` replies with the
fresh queue, so a second edit uses current numbers.

## 6. Settings — BUILT 2026-09-15, shipped

An agent reads and changes the app's settings with the same setters the Settings card uses.
**Full pack only** (`deetsmusic mcp`): a frontier model maps "keep DeetsMusic on top" to a
key by itself; `--small` does not get the tool. Code: `src/agent-settings.ts`.

### Surfaces

| Surface | Shape |
|---|---|
| MCP tool `settings` | `action: list \| get \| set`, `key?`, `value?`, `section?` |
| CLI | `deetsmusic settings [list [section]]` · `settings get <key>` · `settings set <key> <value…>` (the value's words are joined, so `set theme Black & Red` needs quotes only for the shell's `&`) |
| Routes | `GET /settings[?section=]` → `{settings:[Row…], look}` (`look`: below) · `POST /settings` `{action: list \| get \| set, key, value?}` → `{row}` (get) · `{ok, message}` or `{ok, pending: "user", message}` (set) |

`/settings` is in `AGENT_ROUTES` (Agent control gates it). The bridge asks the window
(`settings-get`, `settings`), like `/update`; `agent-writes.ts` `runAgentWrite` hands both kinds
to `agent-settings.ts`.

Tool description (the model reads this): *"Read or change DeetsMusic settings. list (optionally
one section) shows every key with its label, current value and what it takes. get reads one key.
set takes a key (or the label) and a value: a choice's label or value, on/off, a number, or
HH:MM. theme, skin and surface are keys too. Add to Library and ♥, Export playlists and Agent
control can be turned off, but only the user can turn them on. Depending on the user's setting,
DeetsMusic may ask them first; then tell them to answer in DeetsMusic and don't send it again."*

### The permission — Settings › Connections › Agent changes settings

`agentSettings`: **Ask** (default) · Allow · Off. The user's call 2026-09-15: a runtime
permission on top of the off-only gates.

- **Ask:** a sticky question in the window, "An agent wants to set Keep on top to Always."
  (**Allow** / **Not now**). The reply is `pending` at once and tells the agent not to resend:
  **Allow** applies the change itself.
- **Allow:** the set applies at once, with a quiet info toast (§5, 3A): "An agent set Keep on
  top to Always."
- **Off:** `403` "Agent changes settings is off in DeetsMusic › Settings › Connections."
- Reads (`list`, `get`) always work. A set to the current value answers "… is already …" and
  asks nothing.
- Agents can never change `agentSettings` (read-only, `403`).

### A row

One line per setting, **key first**, the Settings card's own words after it (`setting_line`, cli):

```
alwaysOnTop           Keep on top: Off  (Always | Player | Off)  · Window
backgroundMotion      Animate backgrounds: On  (On | Reduced | Off)  · Motion
glassTint             Tint cards: 65%  (0–100)  [Glass only, with Fancy Glass on]  · Skin settings
dayStart              Day starts at: 07:00  (HH:MM on :00 or :30, 04:00–12:00)  · Look schedule
libraryAdd            Add to Library and ♥: On  (On | Off)  [off only]  · Apple Music
agentSettings         Agent changes settings: Ask  (Allow | Ask | Off)  [read-only]  · Connections
```

JSON `Row`: `{key, label, section, value, valueLabel, accepts, only?, limit?: "off only" | "read-only"}`.

### The look on screen — `look` (built 2026-11-11, his call)

Every list reply (`GET /settings`, with or without `?section=`, and `POST /settings`
`{action: "list"}`) carries one more field beside `settings`:

```json
"look": { "theme": "black-red", "skin": "ocean", "sun": { "rise": 1762865412000, "set": 1762902655000 } }
```

- `theme`, `skin`: the ids painted now (`data-theme`, `data-skin`), after the look schedule,
  rules and a held manual pick. The same values as `GET /health` `theme` / `skin`. The `theme`
  and `skin` **rows** stay the user's own pick, and a set to them stays a hand pick.
- `sun`: today's sunrise and sunset in epoch ms for the time zone's main city
  (`look-schedule.ts` `sunTimes`, no Sun shift: the value Happy's sky uses), or the string
  `"day"` / `"night"` when the sun stays up or down all day.
- Read at the time of the call (`agent-settings.ts` `lookShown`), so a changed look shows on the
  next read. It is not a row: nothing can set it, and it needs no permission beyond the token
  and Agent control that `/settings` already has. Not on `/health`: that route needs no token,
  and the sun times tell the time zone's city.
- The reader today: the Lil Deets Discord Activity (`../DeetsDiscordBot`, ACTIVITY.md §14.3).

### Values

- A **key or its label**, any case: `alwaysOnTop`, `Keep on top`. An unknown key → `400` with
  "did you mean" keys.
- A choice takes its pill label or its store value, any case: `Always`, `always`. `sunShift`
  takes `+15 min`, `15`, `-15` (−60…60 in 15-minute steps, the card's menu).
- A toggle takes `on` / `off` (also `true` / `false`, `yes` / `no`).
- The **Sleep** section (2026-09-15, NEXT-VERSION §17): `sleepSchedule` (Off | Sunset | At a
  time), `sleepAt` (HH:MM in 15-minute steps, any hour), `sleepWind` (Off | 1 | 2 | 5 | 10 | 15 |
  30 min) and `sleepPlayOut`. These are the schedule and the wind-down; a running timer is set
  in the app's own panel and has no agent verb yet. Since 2026-09-18 all four are rows of
  **Settings › Sleep** as well as of the sleep panel, so the agent and the card name the same
  four things.
- **Home › Follow your other devices** (2026-09-18, HOME.md §9, §10): `homeApple` (On | Off).
  One switch over every Apple call the Home card makes — the recents lists that carry what you
  played and added elsewhere, and the "New" shelf of your artists' releases. Off, every shelf
  still builds from this machine alone. The hide rows are not exposed: hiding a tile is a
  gesture on the tile.
- **Click and double-click on a tile** (2026-11-04, HOME.md §11): `tileClick`, `tileDouble`
  (Play | Shuffle | Open, default Play) in Home; `tilePressWait` (150 | 250 | 350 | 500 ms, default
  250) in Home; `pinNewDouble` (the same verbs, default Play) in Playback, the verb a new pin
  starts with on a double-click. `collectionClick` (default Open) and `collectionDouble` (default
  Play) in Playback: albums, playlists and artists in the Library, Playlists, Search and artist
  pages (§11.5).
- **Playback › Pinned Item click behavior** (2026-09-20, PINS.md §8): `pinNewAct`
  (Open | Play | Shuffle). The verb a NEW pinned tile starts with. It never touches a pin that
  already exists — a verb set on a tile is kept for ever, and a pin made before this shipped
  keeps its card's own rule. A song pin and a station pin always play and have no verb. The
  per-pin verb itself has no agent verb: it is the **On Click** row on the tile's right-click
  menu.
- **Playlists › Remove from Later list automatically** (2026-11-01, LISTEN-LATER.md §2.4):
  `laterRemove` (off | here | anywhere, default off). After a full play (`fullPlayRule`) or a
  skip, the song leaves the Later list when the play ends: `here` only for a play started from
  that list.
- **Playlists › New playlist opens Search** (2026-10-16, FUTURE-SETTINGS.md §16): `playlistCreateSummon`
  (on | off, was notmini | always | off) and its follow-up **Also when Playlists is the only card**,
  `playlistCreateSummonSolo` (on | off, default off): off keeps the new playlist on screen where
  it is the only card (Mini, Max with one card, a grow over every other card).
- **Playlists › Refresh playlists by themselves** (2026-09-20, PLAYLIST-REFRESH.md): `playlistAutoRefresh`
  (on | off). Off stops BOTH automatic triggers — the one on open and the day-change check — and
  every per-playlist choice is remembered and resumes when it comes back on. The per-playlist
  choice itself (Refresh ▸ Daily · Weekly · Off) has no agent verb: it is a right-click row on
  the playlist.
- **Playlists › Web reach / Web size / Web prefers songs** (2026-09-16, PLAYLIST-WEB.md): `webReach`
  (1 | 2 | 3), `webSize` (25 | 50 | 100), `webPrefer` (Familiar | Discover | Mix) and `webSeedFilter`
  ("Web genre chips filter": All songs | Keep 5 | Web only) and `webMakeMotion` ("Web panel closes":
  Shrink to chip | Pop out). Building a web has no agent verb yet; the panel under the Playlists
  web button uses these two values.
- **Playlists › Temp web playlist days** (2026-09-17, PLAYLIST-WEB.md §10): `webTempDays`
  (1 | 3 | 5 | 7 | 30). No Settings row: it is the web panel's Temp | N days button under Make
  playlist, and sets the next web playlist only. Every new web starts on Temp.
- **Playlists › Play a web from the song playing** (2026-09-28, PLAYLIST-WEB.md §11): `webPlayNew`
  (On | Off), `webSkipSeed` ("Skip the song you just heard": On | Off), and two keys with no
  Settings row: `webPlayMode` (Replaces the queue | Plays now, keeps Up Next | Plays after the
  song) and `webSkipSeedAt` (1–100 %, default 75). All four are rule keys.
- **Playback › Add to Queue** (2026-11-09, QUEUE.md § Where Add to Queue puts songs):
  `addToQueueAt` (End of queue | After added songs) and `addToQueueToast` (On | Off, default On).
  Both change the right-click only: the agent's `later` always goes to the end.
- **Playback › Clear the queue on launch** (2026-10-29, QUEUE.md § Clear Queue):
  `clearQueueOnLaunch` (On | Off, default Off). On: Up Next starts empty at each launch; the
  last song still follows Restore on launch.
- **Playback › Let go of Apple after a pause** (2026-11-03, QUEUE.md § Let go after a pause):
  `releaseAfterPause` (5 | 10 | 30 | 0 = Never, default 10). After a pause this long, or just
  before the license would renew, MusicKit stops so other devices on the Apple ID can play; the
  next Play reloads the song at its spot. A rule key.
- **Playback › Scroll over the Player for volume** (2026-10-27, WHEEL-VOLUME.md):
  `playerWheelVolume` (On | Off, default On). On: the mouse wheel on Now Playing steps the
  volume 5 % per notch; a trackpad rises at most 40 % a second. Off: the wheel passes through.
- **Playback › Play/Pause on Space** (2026-11-16, COMPASS.md §5): `spacePlayPause` (On | Off,
  default Off). On: Space always plays or pauses outside a text field, also when a button or row
  has the focus. Off: Space presses the focused control. A rule key.
- **Playback › Play a web when a list ends** (2026-09-29, QUEUE.md §The end of a list,
  PLAYLIST-WEB.md §12): `listEndWeb` (On | Off, default On). On: a list that ends with Repeat off
  plays a temporary web (1 day) made from it. Off: the list waits at its first song, paused.
- **Playback › Show play counts from Last.FM** (2026-10-12, LISTENERS.md §4): `showListeners` (On | Off,
  default On). On: Now Playing wears the song's Last.fm plays and listeners on a badge, and album
  and playlist song rows a pill of plays. Off: no
  Last.fm call is made. `listenCount` "Count a song's plays by" (Largest version | Exact title).
- **Playback › Show artist info on the artist's page** (2026-10-12, LISTENERS.md §6):
  `showArtistInfo` (On | Off, default On). On: an artist's page shows Last.fm's tags, plays and
  listeners, On tour and a link beside the photo. Off: no Last.fm artist call is made.
- **Playback › Remember Artist filters** (2026-10-27, ARTIST-VIEW.md §12):
  `rememberArtistFilters` (On | Off, default On). On: the pick on a Full artist page's Albums
  shelf (All · Albums · Singles & EPs · Live) stays the same on the next artist. Off: every
  artist page opens on All.
- **Playback › Show album info on the album's page** (2026-10-13, LISTENERS.md §7):
  `showAlbumInfo` (On | Off, default On). On: an album's page shows Last.fm's tags, plays and
  listeners, the wiki's first two sentences and a link beside the cover. Off: no Last.fm album
  call is made.
- **Playback › Show song info on the song's page** (2026-10-17, LISTENERS.md §8):
  `showSongInfo` (On | Off, default On). On: Song Credits shows Last.fm's tags, plays and
  listeners, About and a link beside the cover. Off: no box.
- **Playback › Notes from** (2026-10-17, LISTENERS.md §8.4): `notesSource` (`both` | `apple` |
  `lastfm` | `none`, default `both`). Where the About cell on a song's or an album's page gets
  its words: the song before its album, Apple before Last.fm; one source; or none.
- **Playback › Suggest Less** (2026-10-16, SUGGEST-LESS.md §4): three plain toggles, not
  consent gates. `suggestSkipStations` ("Skip on stations": On | Off, default On) skips a
  station song that matches a mark as it starts. `suggestSkipWebs` ("Leave out of webs", default
  On) leaves marked songs, artists and albums out of a new web. `suggestSkipQueue` ("Skip in
  queues", default On) steps over a marked song in a playlist, an album or Up Next. The marks
  themselves are made from the right-click menus and the Compass, not by the agent (§9).
- **About › Send usage counts** (2026-10-13, USAGE-COUNTS.md): `usageReports` (On | Off,
  default On; nothing is sent before the grand opening's page 4 showed the row). A consent gate: an agent may turn it off, never on. Off: no usage report is sent.
- **Diary › Rescale scores** (2026-09-24, DIARY.md §5): `diaryRescale` (Ask | Always | Never).
  What happens to the scores already on a Diary entry when its scale changes. **Grow on open**:
  `diaryGrow` (New entries | Every entry | Never). An agent has no
  Diary verb, and the entries are not in the `query` export.
- The Press record rows (2026-09-15): `pressVinyl` (Spin | Still | Off), `pressVinylWhere`
  (Stage | Stage + card | Everywhere), `pressVinylPlate` (on | off),
  `pressVinylSpeed` (16⅔ | 33⅓ | 45 | 78, the record speed in turns each minute),
  `pressVinylFps` (60 | 120 | 144 | 240, the most redraws a second; 2026-10-17) — each `[Press only]`; a set
  under another skin is stored, and the reply says it shows while Press is the skin.
- The Metal rows (2026-10-20): `metalMaterial` (Steel | Acrylic), `metalGrain` (Faint | Fine |
  Medium | Strong), `metalCoverChange` (Zoetrope | Off), `metalPeek` (on | off; with Zoetrope)
  — each `[Metal only]`; a set under another skin is stored, and the reply says it shows while
  Metal is the skin.
- The Happy rows (2026-10-21, happy.md §2.3): `happySky` (Follow the time | Day | Sunrise |
  Sunset | Night) and `happyCardOpacity` (0–100, 80 by default) — each `[Happy only]`; a set
  under another skin is stored, and the reply says it shows while Happy is the skin.
- A slider takes a whole number 0–100 (`oceanSand`, `glassBacklight`, `glassTint`,
  `glassCanvasGlow`, `glassCanvasDim`), with or without `%`. The four Glass sliders are
  `[Glass only, with Fancy Glass on]`: while `glassFancy` is off they store a value but the look
  holds the locked values (65 / 85 / 40 / 10).
- `glassFancy` (on | off, 2026-09-16) `[Glass only]`: the live frost and the moving background.
- The Glass canvas rows (2026-09-24, COVER-WALLPAPER.md): `glassCanvas` (Aurora | Covers | Picture)
  `[Glass only]`, `glassTiles` (One cover | Few | Some | Many) `[with Canvas on Covers]`,
  `glassDiffusion` (0–100, the picture's blur; 30 by default) `[with Canvas on Covers or Picture]`,
  `glassAuroraColor` (Cover | Theme) `[with Canvas on Covers or Picture]`. An agent cannot choose
  the picture itself (a file on the user's PC): Picture with no picture chosen shows the plain aurora.
- `oceanCardOpacity` (0–100, 2026-09-23) `[Ocean only]`: how solid the sunken cards are
  (100 = solid, the default).
- `oceanLight` (0–100, 2026-09-23) `[Ocean only]`: the album light. 0 = the plain sea (the
  default); higher lights the wave crests in the album's color as neon and raises the glow.
- `pressLight` `[Press only]` and `cyberLight` `[Cyber only]` (0–100, 2026-11-05): the album light on
  the card edges; 0 is the theme's color, the default. `albumWave` (on | off) `[Press and Cyber only]`: a new
  album's color turns in around each card.
- **Adaptive sound is hidden (2026-09-25, SOUND.md §11a):** the `soundAdaptive` /
  `soundLowVol*` / `soundCrossfeed*` specs are left out of the list unless the
  window has the DevTools flag `deets.dev.adaptiveSound`, so an agent cannot reach them.
- The **Sound** section (2026-09-16, SOUND.md): `soundEq`, `soundMatch` and `soundAdaptive` are **off only** —
  every effect ships off (Apple DPLA §3.3.6.D) and turning one on is the user's own choice in the
  Sound panel; `set … on` → `403`. Since 2026-09-18 nine of this section's rows are rows of
  **Settings › Sound** as well as of the panel; the master switches, the curve and the presets
  are in the panel alone. The rest set freely: `soundEqPreset` (a preset id or its name:
  Flat, Bass lift, Vocal, Treble lift, Warm, Late night, Custom, or a saved one), `soundEqMode`
  (Sliders | Dots), `soundEqPreamp` "Avoid distortion" (Limiter only | When needed | Always | By hand), `soundEqPerOutput`
  "Remember each output", `soundLoudTarget` "Match songs to" (Standard −16 | Louder −14 |
  Quieter −18 LUFS), `soundLoudAlbum` "Keep albums together", and — only with the Adaptive sound flag (above) — `soundLowVol` (Off | Gentle | Full), `soundLowVolKey` "Follow the
  volume of" (App + Windows | App only),
  `soundCrossfeed` (Auto | Always | Off), `soundCrossfeedLevel` (Light | Medium | Strong),
  `soundReviewDays` (7 | 14 | 3 days | Never). The bands themselves are not an agent value.
- **Cards** (2026-10-10, [HIDE-CARDS.md](../features/HIDE-CARDS.md)): one toggle per card over
  the `hiddenCards` list, keys `hiddenCards.home`, `.library`, `.playlists`, `.search`,
  `.history`, `.rewind`, `.radio`, `.diary`, `.rulez`, labels "Home in the card picker" and so
  on. On = offered in the slot pickers. A hide that would leave fewer than three everyday cards
  is refused, and the reply says so. Replaced `rewindCard`.
  The second list (2026-10-17, [UX-COVERUPS.md §7.12](../architecture/UX-COVERUPS.md)): one
  toggle per card over `instantCards`, keys `instantCards.library`, `.playlists`, `.home`,
  `.search`, `.queue`, `.history`, `.rewind`, `.radio`, `.diary`, labels "Library cover load
  animations" and so on. On (the default) = the card holds until its covers are in,
  then reveals in one wave; off = instant.
- `graphicsFallback` "If graphics fail" (Save + tell | Tell only | Off, 2026-10-11) is in Motion;
  Save + tell makes the built-in rule `row:graphicsFallback`, which holds Reduce motion on
  while the window draws in software ([GRAPHICS-FALLBACK.md](../features/GRAPHICS-FALLBACK.md)).
- `reduceMotion` "Reduce motion" (on / off, 2026-10-20) is first in Motion: on turns off every
  animation and heavy effect. Windows' reduced motion keeps it on whatever an agent sets
  (GRAPHICS-FALLBACK.md §10.4).
- `streamQuality` (Auto | High | Low, 2026-09-16): the stream bitrate. A set takes effect from the
  next song; the song that plays does not reload.
- A time takes `HH:MM` on the hour or the half hour, inside the card's menu range
  (`dayStart` 04:00–12:00, `nightStart` 15:00–23:30).
- An **open size** takes `W×H` in px (`600x640`, `600 x 640`, `600×640`), at least the view's
  minimum: `sizeMini` / `sizeMidi` / `sizeMax` 340×560, `sizePlayer` 420×460, `sizeCover` 200×200
  (the pin's Cover view, 2026-10-26, [PIN.md](../features/PIN.md)). A set for the view
  on screen resizes the window at once (SETTINGS.md §3, FUTURE-SETTINGS §8a).
- `pinView` "Pin keeps on top" (cover | player | mini | window, 2026-10-26, PIN.md §3.2): the
  view the title bar's pin keeps on top, the panel's last tile. It does not pin: the pin itself
  is the user's press (or the Compass row), and *Keep on top* (`alwaysOnTop`) is the lasting choice.
- The **card grow** rows (2026-09-16, CARD-GROW.md §8): `cardGrow` "Grow cards from edges"
  (on | off), `cardGrowOutside` "Collapse on outside click" (on | off), `compassCloseAway` "Compass closes on outside click" (on | off), `maxShortWindow` "Max window when short" (flip | floor), `maxCards` "Layout for Max" (4 | 2cols | 2rows | 1; a rule key), `maxStageSide` "Now Playing and Queue in Max" (left | right; a rule key, 2026-11-02, MAX-CARDS.md §13), `fpQueueSide` "Queue in the full player" (left | right; a rule key, 2026-11-02, fullscreen-player.md §18.2), `npShade` "Shade behind the title" (text | band, 2026-10-25, fullscreen-player.md §16), `npOffCover` "Title under the cover" (on | off, 2026-10-26, fullscreen-player.md §17), `cardGrowPick` "Grown
  card on card pick" (Keep | Collapse), `cardGrowView` "Keep view when grown" (Keep | Per size), `drillGrow` "Grow on album or artist" (Vertical | Full | Off, 2026-09-26, RULES.md §13),
  `cardDrill` "Card on drill" (In place | Summon) and `cardDrillBring` "Bring a card already
  open" (on | off, 2026-09-17, CARD-GROW.md §15). `goToTarget` "Go to opens" (Where it fits |
  Search | Library, 2026-09-27, RULEZ.md §10.1) is in Menus, hints and notices; Search or Library
  makes the built-in rule `row:goToTarget`. A grow itself has no agent verb: it is a hand gesture
  and lasts only the session. An agent's own card request never swaps a grown card: the swap
  follows the last press of the user's, so an agent request collapses as before (§14.2).
- The **Rooms** section (2026-09-17, ROOMS.md §8): `roomGuests.playPause`, `roomGuests.skip`,
  `roomGuests.seek`, `roomGuests.add`, `roomGuests.changeQueue` (Everyone | Host only) — the
  controls a room YOU host starts with. They are defaults, not the live room: a change inside a
  room is a room command from the panel, not a setting. Setting `roomGuests.playPause` to Host
  only replies with the note that a guest's Pause still stops their own app (§12.3). `roomName`
  and `roomsUrl` are text, and this route has no text kind, so they are the panel's and the
  Settings card's alone. An agent in a room needs no new verb: `play`, `queue` and `control` pass
  through the same bridge every click does, so they become room commands (ROOMS.md §16.2).
- **`shareActivityDiscord`** "Share activity on Discord" (on | off, 2026-09-20, FRIENDS.md §8.10)
  and **`discordRoomInvite`** "Let my profile invite people to my room" (on | off). Both are
  **off** by default and both are pure consent: with the first off the app never opens the pipe
  to Discord. `sharePauseUntil` is a timestamp the *Pause sharing for an hour* row writes; an
  agent can clear it (0) or set it forward, and clearing it resumes sharing at once. The pause
  covers **every** sharing row, Friends included (FRIENDS.md D11).
- **`shareActivityApp`** "Share activity on DeetsMusic" (on | off, 2026-09-20, FRIENDS.md §3).
  **Off** by default. It governs Friends presence: off means the app never opens its own socket,
  so nothing you play leaves the PC. Watching is separate — a person who shares nothing still
  sees their friends, and the panel says on its face that they cannot see you.
- **`friendsListenAlong`** "Let friends listen along" (on | off, 2026-09-20, FRIENDS.md §7).
  **On** by default — the one sharing-adjacent row that is, because it sits under
  `shareActivityApp` (off) and only a mutual friend can reach the button. Off means a friend's
  ask is refused with a reason and no room is started.
- **`friendsRoomInvite`** "Put my room code on my box" (on | off). **Off** by default. It puts
  your room code in the presence your friends see, the way `discordRoomInvite` puts it on the
  Discord card — the code is the only gate on a room, so it rides its own switch either way.
- The **friend list itself is not a setting** and has no agent verb. It is a list of people in
  an encrypted file (`friends.json`), and adding somebody is a decision about a person. `friendsUrl`
  is a dev-only text route, like `roomsUrl`, and this route has no text kind.
- **`moveSections`** "Move sections by holding" (on | off, 2026-09-20, MOVABLE-ROWS.md §13.1).
  Off means no section anywhere can be dragged. The ORDER itself is not a setting — it is the
  `row_order` table, which the agent reads with `query` (`select * from row_order`) and cannot
  write. Moving a section is a gesture, so there is no verb for it.
- **`cardMemoryDisk`** "Keep card places on restart" (on | off, 2026-09-17, CARD-MEMORY.md §7).
  Where a card is has no agent verb; the card comes back where the user left it.
- A bad value → `400` that says what the setting takes.

### Which settings

Every value row in SETTINGS.md §3, plus `theme`, `skin`, `surface` (Mini · Mini player · Midi ·
Max), **except**:

| Left out or limited | Why |
|---|---|
| `libraryAdd` (Add to Library and ♥), `playlistExport` (Export playlists), `agentControl` (Agent control), `agentHistory` (Agents read play history, 2026-09-16, [LOCAL-DATA.md](LOCAL-DATA.md) §9), `lastfmScrobble` (Scrobble plays), `lastfmNowPlaying` (Show now playing; both 2026-09-16, [LASTFM.md](LASTFM.md) §6) — **off only**. `set … off` follows the permission; `set … on` → `403`, "Only you can turn on … in DeetsMusic › Settings › …" | The consent gates of §5. Off takes power away from agents. An agent that could turn them on would skip the user's Allow. |
| `sotd` (Song of the Day, 2026-09-18, [DeetsOTD.md](DeetsOTD.md) §8.8) — **off only** | Another consent gate: the feature is what lets an agent mark at all, so an agent may turn it off, never on. Its other five rows (`sotdSuggest`, `sotdDayStart`, `sotdPicksPerDay`, `sotdPostMode`, `sotdPostAt`) are ordinary. The webhook link has **no key at all**: no route reads or writes a secret. |
| `agentSettings` — **read-only** | The permission itself. |
| `addSquareOwned` (Show ✓ on songs you have, 2026-09-17) — **not** limited, an ordinary toggle | It changes only what the Add-to-Library square shows. It writes nothing to Apple, so it is not a gate. |
| `playlistGetNew` (Get songs from Apple copy: All missing \| Only new, 2026-09-29, [PLAYLISTS.md](../features/PLAYLISTS.md) §12) — **not** limited, an ordinary choice | It picks what Get New Songs and the refresh offer bring into a LOCAL playlist. It writes nothing to Apple, so it is not a gate. |
| `rewindAutoShown`, `updateSkip` | Internal flags. `update action=skip` keeps owning the skip. |
| `glassPictureId` (Glass › Picture, 2026-09-27, RULEZ.md §5) | Its values are file ids that differ per machine, and an agent cannot choose files. `glassCanvas` is exposed; a picture is set through the `rules` verb's `picture` word (§8). |
| Check for updates, Roll back, App log, the report form | Actions, not values. `update` covers the first two. |
| Home › Hiding lasts (`homeHideLasts`) and Hidden tiles (`homeHidden`) | A hide is the user's own gesture on a tile, so its rows stay out (`agent-settings.ts`, the Home comment). |
| The Room panel's name (`roomName`) and the worker addresses | Text, which this route has no kind for (the Rooms comment in `agent-settings.ts`). A room's name is set in the panel. |
| The three hover-hint rows (`hoverHints`, `hoverHintDelay`, `hoverSongNames`) — **specced 2026-09-27** | Found by the consistency survey with no spec and no reason; they gate nothing, so they are ordinary rows now, in *Menus, hints and notices*. (The survey also named the four open sizes; they were always there, as `kind: "size"`.) |
| Written by the app, never by a row: `sharePauseUntil` (the Pause half writes it; a rule reads it), `homeHidden` (the hidden tiles), `onboardingStep` (the first-run walk's next stop; Settings › Tips writes 1), `openingPending` (the grand opening has not closed yet on a new install), `lookPairsPicked` (a day or night look was picked; an agent's pick of one sets it too), `shuffleMode` and `repeatMode` (the transport's live state; `control` owns them), `rules` (the `rules` verb, §8), `quickSeen` (the New badges), `friendsUrl` / `roomsUrl`, and the Sound internals (`soundEqCustom`, `soundEqUser`, `soundEqOutputs`, `soundOutputNames`, `soundEqPreampDb`, `soundFirstOn`, `soundReviewed`) | State, not preferences. Each has an owner that is not the Settings card, and a verb where an agent needs it. |

Rust-owned rows take readable keys: `closeToTray` → `settings_set_minimize_to_tray`,
`startWithWindows` → `autostart_set`, `agentControl` → `settings_set_agent_control`,
`lastfmScrobble` → `settings_set_lastfm_scrobble`, `lastfmNowPlaying` → `settings_set_lastfm_now_playing`,
`airplaySend` (AirPlay › Send to speaker, `app` / `system`, 2026-09-17, [AIRPLAY.md](AIRPLAY.md) §7) →
`settings_set_airplay_capture` (a change while a speaker plays reconnects it in place),
`sotd` / `sotdDayStart` / `sotdPicksPerDay` / `sotdPostMode` / `sotdPostAt` → their own
`settings_set_sotd*` commands (2026-09-18). After one,
`notifyOwnedSettingChange(key, "agent")` (settings-store.ts) makes an open Settings card read
them again, and records the change in the settings change log under that key
([UPDATE-CARD.md](../features/UPDATE-CARD.md) §3.9). Every store write names its source too:
`setSetting(key, value, "agent")`.
A skin-only row sets at any time; the reply adds "It shows while Ocean / Glass is the skin."
`updateMode` is here and stays on `update action=mode` too (same write).
`afterUpdateShow` (Updates › After an update, show, 2026-11-02,
[UPDATE-CARD.md](../features/UPDATE-CARD.md) §3.15) is a choice: `card` (the default) opens the update
card on the first start after an update, `panel` the Updates panel, `off` nothing. Which updates
is not a setting (§3.17): a 1.X update that brings a new setting, or a release the owner marked.
(The 2026-10-29 "every update" toggle was removed before it shipped.)

### Writes

- `agent-settings.ts` `SPECS` calls the card's own setters: `setSetting`, `setLibraryAddEnabled`,
  the Rust commands. `theme` / `skin` run `noteHandPick` + `withAppearanceTransition` +
  `publishAppearance`, as the title menu does; `surface` runs `applySurface` + `tray_pin_main`.
- **The words:** `SPECS` repeats the card's labels, sections and choices (the card builds its rows
  inside `mountSettings`, with local state, so they can't be shared as-is). A new card row joins
  `SPECS` too — SETTINGS.md §5 step 5.
- **The sections must match the card, row for row.** They are what the Compass prints under a
  Settings row (`compass.ts` `sub: e.section`), so a name only `SPECS` knows is a name the user
  is told and cannot find. On 2026-09-18 the card caught up with `SPECS`: **Sound** and **Sleep**
  became real card sections, and `"Look and feel"` split into **Theme and skin** (the live theme
  and skin, which the title menu owns), **Look schedule**, **Motion**, **Skin settings** and
  **Menus, hints and notices** — which is where `compassCloseAway` moved from Window.
- Reply notes: `closeToTray off` — "The × button now quits DeetsMusic, and that stops these tools
  until DeetsMusic starts again." `agentControl off` — "Agent control is off. Only you can turn it
  on again, in DeetsMusic › Settings › Connections." (The request has passed the gate, so this
  reply still arrives.) `theme` / `skin` while a look schedule runs — the pick lasts as Menu pick
  lasts says.

### Decisions (2026-09-15)

1. **Theme, skin, surface: A** — keys; a theme or skin set counts as a hand pick.
2. **The consent gates: B (off only), all three** — the user's reason: safety and accidents.
3. **Close to tray and Start with Windows: A (included)**, with the reply note above.
4. **Agent changes settings: Allow / Ask / Off, default Ask** — the user asked for a runtime
   permission row on top of 2.

## 8. Rules — BUILT 2026-09-27 (RULEZ.md §7, route 2)

> **Part:** built · 2026-09-27 · desk test passed 2026-09-27 (steps 1–7, 9; step 8 is his)

An agent reads every rule the engine runs and writes the user's own. This is the "text form"
of [RULES.md](../architecture/RULES.md) §14: the agent is the parser, so a sentence typed to
Claude ("when jazz plays after 8, use the Warm preset") becomes a stored rule with no parser
in the app. **Full pack only.** Code: `src/agent-rules.ts` (the window's half),
`src/agent-rules-shape.ts` (pure: the shaping and the words, `tests/agent-rules.test.ts`),
`bridge.rs` (`/rules`), `cli/` (`rules`, the `rules` tool).

### Surfaces

| Surface | Shape |
|---|---|
| MCP tool `rules` | `action: list \| words \| show \| add \| remove \| on \| off`, `id?`, `rule?` |
| CLI | `deetsmusic rules` · `rules words` · `rules show ID` · `rules add '<json>'` · `rules remove ID` · `rules on ID` · `rules off ID` (ID = the id or the name) |
| Routes | `GET /rules` → `{rules}` · `GET /rules?words=1` → `{words}` · `POST /rules` `{action, id?, rule?}` → `{rule}` (show) · `{ok, message}` or `{ok, pending: "user", message}` (a write) |

`/rules` is in `AGENT_ROUTES` (Agent control gates it). The bridge asks the window
(`rules-get`, `rules`); `agent-writes.ts` `runAgentWrite` hands both to `agent-rules.ts`.

### What an agent reads

- **`list`:** every rule in the engine's order, yours first, then the built-in and recipe
  rules **locked**. A row: `id`, `name`, `kind` (moment · state), `on`, `locked`, `source`
  (`you` · `agent` · `Settings › <row>` · `recipe <id>` · `built-in`), `idle` (why it does not
  run now, from `ruleIdle`), `text` (the sentence: "When the next song plays, if Genre is Jazz
  → Use EQ preset Warm"), and `rule` (the stored shape; only for your own).
- **`words`:** the vocabulary, from the same tables Rulez's menus use (`rulez-words.ts`):
  every event, fact and Do with its id, label, section, what it takes (a kind, a unit, the
  choices with their labels) and `known` (false while no module has registered it, the same
  words Rulez greys out). `cards` lists the card ids an `In` may name. `conditions` states the
  leaf and group shape.
- **`show`:** one rule with its stored shape.

### What an agent writes

- **`add`** takes `rule` in either form; `agent-rules-shape.ts` turns it into a stored rule:
  - **the words form** (recommended): `{ name?, desc?, when, at?, card?, if?, do, value? }` for
    a moment rule — `when` an event id, `do` a Do id or label, `value` what it takes (a choice
    by label or value, any case; a number; text), `at` for `clock` (`8:00 PM` or minutes);
    `{ name?, while, do, value?, onHand? }` for a while rule (`do` must be a word that holds a
    value; `onHand` defaults to `next`);
  - **the stored shape**, as Rulez saves it (`kind`, `when` / `while`, `do` / `set`, …).
  - The id (`a:<time>`), `source: { user: true }` and **`by: "agent"`** are set here, never by
    the caller. `validate()` against `known()` refuses an unknown event, fact, Do or target and
    a bad condition, with the reason (`400`). A rule that is not complete is refused too: an
    agent gets no drafts.
  - The new rule goes to the **top** of your list, as a Rulez row does, and the reply says so:
    it runs before the others on its event.
- **`remove`**, **`on`**, **`off`** take `id` (or the name, any case) of one of **your** rules. A
  locked rule answers `403` naming its Settings row or recipe. `on` refuses a draft.
- **The gate** (his call, RULEZ.md §6.6): Settings › Connections › **Agent changes settings**.
  **Ask** (default): a sticky question, "An agent wants to add the rule “Night jazz”." (Allow /
  Not now); the reply is `pending` and tells the agent not to resend. **Allow:** applied at once,
  with a quiet info toast. **Off:** `403`. Reads always work. Every applied write logs
  `rule:agent`.
- The engine rebuilds from the store on the write (`saveUserRules`), so the rule runs at once
  and Rulez shows it, marked as an agent's.

### Decided inside his choices (2026-09-27, for his review)

- The words form and the stored shape are both accepted; the words form is what the tool
  description teaches.
- An agent may not make a draft: a half rule is a Rulez thing (a person finishing a sentence).
- `on` / `off` are separate actions rather than a `set on` value, so the tool's enum reads as
  verbs.
- Playlists and stations in a sentence show as ids, not names (the window's list is async and
  the agent has `search` for names).
- No new Settings row and no new gate: the rules verb rides Agent changes settings, since the
  card has no describe box of its own (RULEZ.md §6.1).

### Desk test

Needs a dev app with this bridge (a Rust change: restart the dev runner). Full pack.
(1) `deetsmusic rules` lists the built-in rules locked with their Settings rows. (2)
`deetsmusic rules words` lists events, facts and Dos; a Do's choices carry labels (Warm, Night).
(3) `rules add '{"name":"Skip rap","when":"song.play","if":{"fact":"genre","is":"Rap"},"do":"next"}'`
with Agent changes settings = Ask: the window shows the question; the reply says
"Waiting for the user"; Allow → the rule is at the top of Rulez, marked as an agent's; a rap
song is skipped. (4) `rules off "Skip rap"` then `rules on "Skip rap"` by name. (5)
`rules add '{"while":{"fact":"genre","is":"Jazz"},"do":"theme","value":"Night"}'` → a jazz song
turns the theme Night with the green dot; the next song gives it back. (6) A bad rule
(`"do":"fly"`, `"fact":"mood"`) → `400` with the reason. (7) `rules remove` on a locked id →
`403` naming the Settings row. (8) Agent changes settings = Off → every write `403`; `rules`
still lists. (9) The MCP tool: `rules action=words`, then `add` with the same rule as (3).

**Run 2026-09-27 (Claude, on his dev app, the Allow presses through CDP at his word).** 1, 2,
3, 4, 6, 7 and 9 as written. 5 with *Moonlight* (there is no theme called Night; the refusal
named the six themes, which is test 6 again): Blue Train played, `__rules.facts().genre` read
`["Jazz", "Hard Bop", "Blues"]`, `__rules.applied()` showed `key:theme` held by the agent's rule
over the look schedule's, and the chip was on the title menu. 8 (Off) is **his**: agents cannot
set that row and the test would change his setting. Two things learned: a sticky Ask waits in
the toast queue while three sticky toasts fill the cap (four demo toasts were live in his
window; an ask jumps the line but still needs a slot), and a page reload drops a waiting Ask,
so the agent's "don't send it again" holds only while the app stays up. Both test rules were
removed after the run.

## 7. Later
- **Agent look and surface changes under a slower cover** — planned 2026-09-15, forks settled
  the same day (1A agents only, 2A one `--agent-motion` scale, 3A no label), BUILT the same day:
  [UX-COVERUPS.md §6b](../architecture/UX-COVERUPS.md).
- Installer PATH entry (since 0.28.0 it would be a Velopack hook in `velo.rs`; NSIS is gone).
- **Connect AI apps for the user** — `deetsmusic mcp install` + a Settings panel over one shared
  crate: [MCP-INSTALL.md](MCP-INSTALL.md). BUILT, shipped in 0.26.0, desk test passed 2026-10-13.
- A small-model test of `mcp --small` (LM Studio / Ollama) with the AGENT-SETUP §3 phrases.
- Durable history (`play_events` + the track store) as a second history source.
- `artist:` ids for `play` (artist top songs) — search returns them, play doesn't take them yet.

