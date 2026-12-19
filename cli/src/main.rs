//! `deetsmusic` — the command-line and MCP client for the DeetsMusic bridge
//! (docs/integrations/AGENT.md). A thin, stateless HTTP client: every subcommand is one or two
//! requests to the app's loopback server, formatted for a human (default) or a
//! machine (`--json`). `deetsmusic mcp` serves the same operations as MCP tools over
//! stdio — every tool by default, or `--small` for the ten a small local model handles.
//!
//! Ids are PREFIXED everywhere (`song:…` `album:…` `playlist:…` `station:…`) so one
//! `play <id>` argument carries the kind — the shape a small tool-calling model can't
//! get wrong. Search first, then play by id. Rows (Up Next, a playlist's songs) are the
//! 1-based numbers the listings print.

use clap::{Args, Parser, Subcommand};
use serde_json::{json, Value};
use std::io::{BufRead, Write};
use std::time::Duration;

const PORTS: [u16; 4] = [47825, 47826, 47827, 47828];
// A debug build (`cargo build` / `cargo run` in cli/) reads the DEV token only, so it can
// never pair with the installed app's bridge while both run (AGENT.md §4). Release reads both.
// The beta CLI (`--features beta`, shipped as `deetsmusic-beta`) reads the BETA token only, so
// each CLI reaches only its own app when both run (docs/ops/BETA.md §6).
const IDS: &[&str] = if cfg!(feature = "beta") {
    &["com.deetsmusic.beta"]
} else if cfg!(debug_assertions) {
    &["com.deetsmusic.dev"]
} else {
    &["com.deetsmusic.app", "com.deetsmusic.dev"]
};
/// The command's name, which is also the MCP server's name.
const BIN: &str = if cfg!(feature = "beta") { "deetsmusic-beta" } else { "deetsmusic" };
/// The app this CLI reaches, as the messages name it.
const APP: &str = if cfg!(feature = "beta") { "DeetsMusic Beta" } else { "DeetsMusic" };
const VERSION: &str = env!("CARGO_PKG_VERSION");

// ── CLI surface ───────────────────────────────────────────────────────────────

#[derive(Parser)]
#[command(name = BIN, version, about = "Control DeetsMusic from the shell (or serve it as MCP tools).")]
struct Cli {
    /// Machine output: the bridge's JSON, untouched.
    #[arg(long, global = true)]
    json: bool,
    /// Bridge port (default: probe 47825–47828).
    #[arg(long, global = true, env = "DEETSMUSIC_PORT")]
    port: Option<u16>,
    /// Bridge token (default: read from the app's settings.json).
    #[arg(long, global = true, env = "DEETSMUSIC_TOKEN")]
    token: Option<String>,
    #[command(subcommand)]
    cmd: Cmd,
}

#[derive(Args)]
struct SearchArgs {
    /// What to look for.
    query: String,
    #[arg(long, conflicts_with_all = ["artists", "playlists", "stations"])]
    albums: bool,
    #[arg(long, conflicts_with_all = ["albums", "playlists", "stations"])]
    artists: bool,
    #[arg(long, conflicts_with_all = ["albums", "artists", "stations"])]
    playlists: bool,
    #[arg(long, conflicts_with_all = ["albums", "artists", "playlists"])]
    stations: bool,
    /// Max hits.
    #[arg(short = 'n', long, default_value_t = 5)]
    limit: usize,
}

#[derive(Subcommand)]
enum Cmd {
    /// What's playing.
    Np,
    /// Paired companion API. Start with fetch status, then pass --session.
    Fetch {
        #[arg(value_parser = ["status","catalog","library","np","queue","command","play","next","later","tracks"])]
        op: String,
        #[arg(long)]
        session: Option<String>,
        #[arg(long)]
        revision: Option<String>,
        #[arg(long)]
        cursor: Option<String>,
        #[arg(long)]
        limit: Option<usize>,
        /// Fraction for volume or seek.
        #[arg(long)]
        value: Option<f64>,
        /// Search term, command name or returned ID.
        target: Option<String>,
    },
    /// Bridge status: port, version, Apple Music connection.
    Status,
    /// Search the catalog (songs by default). Prints ids for `play` / `queue`.
    Search(SearchArgs),
    /// Radio stations: featured by default, `--genres`, or `--genre <id>`.
    Stations {
        #[arg(long, conflicts_with = "genre")]
        genres: bool,
        #[arg(long)]
        genre: Option<String>,
    },
    /// Your playlists (Apple mirror + local).
    Playlists,
    /// The songs inside an album or playlist, numbered. A read: playback is untouched.
    Tracks {
        /// album:… or playlist:…
        id: String,
    },
    /// Play an id (song:… album:… playlist:… station:…), or a free-text song query.
    Play {
        target: String,
        /// Keep Up Next after it (the song that was playing joins History).
        #[arg(long)]
        keep: bool,
    },
    /// Show the queue; add an id (next, `--later`, or `--at N`); `clear`; `remove N`; `move N TO`; `jump N`.
    Queue {
        /// An id to add, or clear | remove | move | jump.
        target: Option<String>,
        /// Row numbers for remove / move / jump.
        rows: Vec<u32>,
        #[arg(long)]
        later: bool,
        /// Insert at this row of Up Next (1 = the top).
        #[arg(long)]
        at: Option<u32>,
    },
    Pause,
    Resume,
    Toggle,
    Next,
    Prev,
    /// Press the Shuffle button (the mode, or once), or set it: `on` | `off`.
    Shuffle {
        mode: Option<String>,
    },
    /// Cycle repeat (off → all → one), or set it: `off` | `all` | `one`.
    Repeat {
        mode: Option<String>,
    },
    Mute,
    /// Seek: `1:23`, `83` (seconds), or `45%`.
    Seek { position: String },
    /// Volume: `40`, `+5`, `-5` (percent).
    Vol { level: String },
    /// Your library, sorted and filtered (LOCAL-DATA.md §6). Reads the local cache: no Apple calls.
    Library {
        /// title | artist | album | length | added | plays | last_played | skips
        #[arg(long, default_value = "title")]
        sort: String,
        /// asc | desc (default depends on the sort)
        #[arg(long)]
        order: Option<String>,
        #[arg(short = 'n', long, default_value_t = 20)]
        limit: u32,
        #[arg(long)]
        artist: Option<String>,
        #[arg(long)]
        genre: Option<String>,
        /// Seconds or m:ss.
        #[arg(long)]
        shorter_than: Option<String>,
        /// Seconds or m:ss.
        #[arg(long)]
        longer_than: Option<String>,
    },
    /// One read-only SELECT over songs, playlists, playlist_songs, plays, play_counts (LOCAL-DATA.md §7).
    Sql {
        #[arg(num_args = 1.., trailing_var_arg = true, allow_hyphen_values = true)]
        query: Vec<String>,
    },
    /// Session play history, newest first.
    History {
        #[arg(short = 'n', long, default_value_t = 20)]
        limit: usize,
    },
    /// The window's live diag events — what the app is doing right now (LOGGING.md).
    Diag {
        #[arg(short = 'n', long, default_value_t = 100)]
        limit: u32,
        /// Only events after this sequence number (the `#n` a previous read printed).
        #[arg(long, default_value_t = 0)]
        since: u64,
        /// Only tags that start with this, e.g. `player` or `ui:`.
        #[arg(long, default_value = "")]
        tag: String,
        /// Also write the events the log file does not have yet to deetsmusic.log, now.
        #[arg(long)]
        flush: bool,
    },
    /// Song of the Day: the picks, or mark / unmark one (docs/integrations/DeetsOTD.md).
    Pick(PickArgs),
    /// Album Reviews (docs/features/DIARY.md): list (default) · show N · export N · add album:… ·
    /// note N [--song S] TEXT · score N [--song S] X · date N [--song S] YYYY-MM-DD · done N [on|off].
    /// Needs Settings › Connections › Agents use Album Reviews.
    #[command(name = "reviews")]
    Diary(DiaryArgs),
    /// Rules (docs/features/RULEZ.md §7): list (default) · words · show ID · add JSON ·
    /// remove ID · on ID · off ID. An agent reads every rule and writes only the user's own;
    /// a write follows Settings › Connections › Agent changes settings (Ask / Allow / Off).
    Rules(RulesArgs),
    /// Add to your Apple Music library: an id, or the playing song.
    Add { id: Option<String> },
    /// ♥ a song (the playing song by default).
    Love { id: Option<String> },
    /// Remove the ♥ from a song (the playing song by default).
    Unlove { id: Option<String> },
    /// Listen Later: save a song or album to the Later list (the playing song by default).
    Later { id: Option<String> },
    /// Show or edit a playlist.
    #[command(subcommand)]
    Playlist(PlaylistCmd),
    /// Playlist folders.
    #[command(subcommand)]
    Folder(FolderCmd),
    /// Updates: status (default), check, install, versions, rollback, mode, skip.
    Update {
        #[command(subcommand)]
        action: Option<UpdateCmd>,
    },
    /// App settings: list (default, optionally one section), get <key>, set <key> <value>.
    Settings {
        #[command(subcommand)]
        action: Option<SettingsCmd>,
    },
    /// Grow a card over its neighbor: `grow Library right|left|up|down|full` (no direction: the
    /// header button's next step), `grow collapse`, `grow pin`, `grow unpin`, `grow state`.
    Grow {
        /// A card (Library, Search, Playlists…) or a slot (left, right, c, d); or collapse / pin / unpin / state.
        target: Option<String>,
        /// right · left · up · down · full
        dir: Option<String>,
    },
    /// Go to a place in the app: a card (Library, Rewind…), the Sound panel, the Sleep timer.
    /// With no words it lists them. A theme or skin is a setting — use `settings set skin …`.
    Go {
        /// The place. Several words are fine: `go sleep timer`.
        target: Vec<String>,
    },
    /// Serve the operations as MCP tools over stdio (every tool; `--small` for small models),
    /// or set DeetsMusic up in the AI apps on this PC: `install`, `status`, `uninstall`.
    #[command(args_conflicts_with_subcommands = true)]
    Mcp {
        #[arg(long)]
        small: bool,
        #[command(subcommand)]
        act: Option<McpAct>,
    },
    /// Replace this beta's library, sign-in and settings with a fresh copy of the full
    /// DeetsMusic's. The beta restarts to take it.
    #[cfg(feature = "beta")]
    Pull,
}

#[derive(Subcommand)]
enum PlaylistCmd {
    /// The songs, numbered by row.
    Show { playlist: String },
    /// Make a new, empty playlist.
    Create { name: String },
    /// Add an id (song/album/playlist) or `current` to the end.
    Add { playlist: String, id: String },
    /// Remove one row.
    Remove { playlist: String, row: u32 },
    /// Move a row to another row.
    Move { playlist: String, row: u32, to: u32 },
    Rename { playlist: String, name: String },
    /// Delete (DeetsMusic asks the user first).
    Delete { playlist: String },
    /// Set the cover: an image file, song:… / album:… / current artwork, or `none`.
    Cover { playlist: String, source: String },
    /// Export to Apple Music, or send new songs to its Apple copy.
    Export { playlist: String },
    /// Make a new Apple Music copy.
    NewCopy { playlist: String },
    /// Get the songs only its Apple copy has.
    GetSongs { playlist: String },
    /// Copy an Apple Music playlist into a playlist you can edit.
    Import { playlist: String },
    /// Put it in a folder (made if missing), or `none`.
    File { playlist: String, folder: String },
}

#[derive(Subcommand)]
enum FolderCmd {
    List,
    Create { name: String },
    Rename { name: String, new_name: String },
    /// Delete the folder; its playlists stay.
    Delete { name: String },
}

#[derive(Subcommand)]
enum UpdateCmd {
    Status,
    Check,
    /// Download the update, then DeetsMusic asks the user to restart.
    Install,
    /// Versions you can roll back to.
    Versions,
    Rollback { version: String },
    /// auto | ask | off
    Mode { mode: String },
    /// A version to skip, or `none`.
    Skip { version: String },
}

#[derive(Subcommand)]
enum SettingsCmd {
    /// Every setting, or one section ("Look and feel").
    List { section: Vec<String> },
    /// One setting, by key or label.
    Get { key: String },
    /// A choice's label or value, on/off, a number, or HH:MM.
    Set {
        key: String,
        #[arg(num_args = 1.., trailing_var_arg = true)]
        value: Vec<String>,
    },
}

/// `deetsmusic mcp install | status | uninstall` (docs/integrations/MCP-INSTALL.md §1).
#[derive(Subcommand)]
enum McpAct {
    /// Connect DeetsMusic to AI apps: claude-desktop, claude-code, codex. No names: asks.
    Install {
        clients: Vec<String>,
        /// Change an entry named deetsmusic that starts another program.
        #[arg(long)]
        replace: bool,
    },
    /// One line per AI app found on this PC.
    Status,
    /// Remove DeetsMusic from AI apps (names, or `--all`).
    Uninstall {
        clients: Vec<String>,
        #[arg(long)]
        all: bool,
        /// No output, and exit 0 (the uninstaller runs it).
        #[arg(long)]
        quiet: bool,
    },
}

// ── bridge client ─────────────────────────────────────────────────────────────

#[derive(Clone)]
struct Client {
    base: String,
    token: String,
    /// The MCP client's own name (`clientInfo.name`), sent so the app can say which AI app
    /// last used it (MCP-INSTALL.md fork 8B). None from the shell.
    agent: Option<String>,
}

#[derive(Debug)]
struct Failure {
    status: u16,
    message: String,
}

impl Failure {
    fn exit_code(&self) -> i32 {
        match self.status {
            409 => 2, // not connected to Apple Music
            403 => 6, // a setting blocks it (Agent control, Add to Library, Export playlists)
            400 => 3, // no match / bad id
            504 => 4, // the app window didn't answer
            0 => 5,   // no bridge found
            _ => 1,
        }
    }
}

fn settings_tokens() -> Vec<String> {
    let Some(appdata) = std::env::var_os("APPDATA") else { return vec![] };
    IDS.iter()
        .filter_map(|id| std::fs::read_to_string(std::path::Path::new(&appdata).join(id).join("settings.json")).ok())
        .filter_map(|s| serde_json::from_str::<Value>(&s).ok())
        .filter_map(|v| v.get("bridgeToken").or_else(|| v.get("bridge_token")).and_then(Value::as_str).map(String::from))
        .collect()
}

/// Find the bridge: the given port/token, else probe the port list with every token
/// the machine's DeetsMusic installs have (the dev build has its own settings.json).
fn connect(port: Option<u16>, token: Option<String>) -> Result<Client, Failure> {
    let tokens = match token {
        Some(t) => vec![t],
        None => settings_tokens(),
    };
    let ports: Vec<u16> = port.map(|p| vec![p]).unwrap_or_else(|| PORTS.to_vec());
    for p in ports {
        let base = format!("http://127.0.0.1:{p}");
        let agent = ureq::AgentBuilder::new().timeout(Duration::from_millis(400)).build();
        let Ok(resp) = agent.get(&format!("{base}/health")).call() else { continue };
        if resp.status() != 200 {
            continue;
        }
        for t in &tokens {
            let ok = agent
                .get(&format!("{base}/health"))
                .set("Authorization", &format!("Bearer {t}"))
                .call()
                .ok()
                .and_then(|r| r.into_json::<Value>().ok())
                .and_then(|v| v.get("paired").and_then(Value::as_bool))
                .unwrap_or(false);
            if ok {
                return Ok(Client { base, token: t.clone(), agent: None });
            }
        }
    }
    Err(Failure {
        status: 0,
        message: if tokens.is_empty() {
            format!("no bridge token found — is {APP} installed? (or pass --token)")
        } else {
            format!("{APP} isn't running (no bridge on 127.0.0.1:47825–47828)")
        },
    })
}

impl Client {
    fn call(&self, method: &str, path: &str, body: Option<Value>) -> Result<Value, Failure> {
        let url = format!("{}{}", self.base, path);
        // Past the bridge's longest watchdog (90 s: an export), so its 504 arrives first.
        let agent = ureq::AgentBuilder::new().timeout(Duration::from_secs(100)).build();
        let mut req = agent.request(method, &url).set("Authorization", &format!("Bearer {}", self.token));
        if let Some(name) = &self.agent {
            req = req.set("X-Deets-Client", name);
        }
        let res = match body {
            Some(b) => req.set("Content-Type", "application/json").send_string(&b.to_string()),
            None => req.call(),
        };
        match res {
            Ok(r) => r.into_json::<Value>().map_err(|e| Failure { status: 1, message: e.to_string() }),
            Err(ureq::Error::Status(code, r)) => {
                let msg = r
                    .into_json::<Value>()
                    .ok()
                    .and_then(|v| v.get("error").and_then(Value::as_str).map(String::from))
                    .unwrap_or_else(|| format!("HTTP {code}"));
                Err(Failure { status: code, message: msg })
            }
            Err(e) => Err(Failure { status: 1, message: e.to_string() }),
        }
    }
    fn get(&self, path: &str) -> Result<Value, Failure> {
        self.call("GET", path, None)
    }
    fn post(&self, path: &str, body: Value) -> Result<Value, Failure> {
        self.call("POST", path, Some(body))
    }
}

// ── formatting (shared by the CLI and the MCP tools) ─────────────────────────

fn s<'a>(v: &'a Value, k: &str) -> &'a str {
    v.get(k).and_then(Value::as_str).unwrap_or("")
}

fn mmss(secs: f64) -> String {
    let t = secs.max(0.0) as u64;
    format!("{}:{:02}", t / 60, t % 60)
}

fn track_line(t: &Value) -> String {
    let id = t.get("catalogId").and_then(Value::as_str).or_else(|| t.get("libraryId").and_then(Value::as_str)).unwrap_or("?");
    let album = s(t, "albumName");
    let tail = if album.is_empty() { String::new() } else { format!("  ·  {album}") };
    format!("song:{id}  {} — {}{tail}", s(t, "title"), s(t, "artistName"))
}

fn album_line(a: &Value) -> String {
    format!("album:{}  {} — {}", s(a, "catalogId"), s(a, "title"), s(a, "artistName"))
}

fn artist_line(a: &Value) -> String {
    format!("artist:{}  {}", s(a, "catalogId"), s(a, "name"))
}

fn playlist_line(p: &Value) -> String {
    let id = p.get("libraryId").and_then(Value::as_str).or_else(|| p.get("catalogId").and_then(Value::as_str)).unwrap_or("?");
    let n = p.get("trackCount").and_then(Value::as_u64).map(|n| format!("  ({n} songs)")).unwrap_or_default();
    let by = s(p, "curatorName");
    let by = if by.is_empty() { String::new() } else { format!(" — {by}") };
    let whose = match (s(p, "source"), p.get("canEdit").and_then(Value::as_bool).unwrap_or(false)) {
        ("local", _) => "  [DeetsMusic]",
        ("apple", true) => "  [Apple Music, yours]",
        ("apple", false) => "  [Apple Music, read-only]",
        _ => "",
    };
    format!("playlist:{id}  {}{by}{n}{whose}", s(p, "name"))
}

fn station_line(st: &Value) -> String {
    let live = if st.get("isLive").and_then(Value::as_bool).unwrap_or(false) { "  [LIVE]" } else { "" };
    let tag = s(st, "tagline");
    let tag = if tag.is_empty() { String::new() } else { format!("  — {tag}") };
    format!("station:{}  {}{live}{tag}", s(st, "id"), s(st, "name"))
}

fn np_line(v: &Value) -> String {
    if !v.get("active").and_then(Value::as_bool).unwrap_or(false) {
        return "Not playing".into();
    }
    let state = if v.get("playing").and_then(Value::as_bool).unwrap_or(false) { "▶" } else { "⏸" };
    let album = s(v, "album");
    let album = if album.is_empty() { String::new() } else { format!("  ·  {album}") };
    let time = if v.get("live").and_then(Value::as_bool).unwrap_or(false) {
        "LIVE".to_string()
    } else {
        format!(
            "{} / {}",
            mmss(v.get("currentTime").and_then(Value::as_f64).unwrap_or(0.0)),
            mmss(v.get("duration").and_then(Value::as_f64).unwrap_or(0.0))
        )
    };
    let vol = (v.get("volume").and_then(Value::as_f64).unwrap_or(0.0) * 100.0).round();
    let muted = if v.get("muted").and_then(Value::as_bool).unwrap_or(false) { " muted" } else { "" };
    let shuffle = if v.get("shuffle").and_then(Value::as_bool).unwrap_or(false) { "  ·  shuffle" } else { "" };
    let repeat = match s(v, "repeat") {
        "all" => "  ·  repeat all",
        "one" => "  ·  repeat one",
        _ => "",
    };
    format!("{state} {} — {}{album}  [{time}]  vol {vol}%{muted}{shuffle}{repeat}", s(v, "title"), s(v, "artist"))
}

fn numbered(lines: Vec<String>) -> String {
    if lines.is_empty() {
        return "(no results)".into();
    }
    lines.iter().enumerate().map(|(i, l)| format!("{}. {l}", i + 1)).collect::<Vec<_>>().join("\n")
}

fn arr<'a>(v: &'a Value, k: &str) -> Vec<&'a Value> {
    v.get(k).and_then(Value::as_array).map(|a| a.iter().collect()).unwrap_or_default()
}

// ── operations (one per tool; the CLI subcommands are thin wrappers) ─────────

#[derive(Clone, Copy, PartialEq)]
enum Kind {
    Song,
    Album,
    Artist,
    Playlist,
    Station,
}

fn norm(s: &str) -> String {
    s.to_lowercase().chars().filter(|c| c.is_alphanumeric() || c.is_whitespace()).collect::<String>()
}

fn name_match(hay: &str, needle: &str) -> bool {
    let h = norm(hay);
    norm(needle).split_whitespace().all(|w| h.contains(w))
}

/// Search → (human lines, raw json). Stations come from the catalog search first, then
/// the featured / genre listings by name; your own playlists are matched by name
/// locally (they aren't in the catalog); everything else is one catalog search.
fn op_search(c: &Client, query: &str, kind: Kind, limit: usize) -> Result<(String, Value), Failure> {
    match kind {
        Kind::Station => {
            let cat = c.post("/search", json!({ "term": query, "types": ["stations"] }))?;
            let mut hits: Vec<Value> = arr(&cat, "stations").into_iter().cloned().collect();
            if hits.len() < limit {
                let featured = c.get("/stations?group=featured")?;
                hits.extend(arr(&featured, "stations").into_iter().filter(|st| name_match(s(st, "name"), query)).cloned());
            }
            if hits.len() < limit {
                let genres = c.get("/stations?group=genres")?;
                if let Some(g) = arr(&genres, "genres").into_iter().find(|g| name_match(s(g, "name"), query)) {
                    let list = c.get(&format!("/stations?group=genre:{}", s(g, "id")))?;
                    hits.extend(arr(&list, "stations").into_iter().cloned());
                }
            }
            hits.truncate(limit);
            Ok((numbered(hits.iter().map(station_line).collect()), json!({ "stations": hits })))
        }
        Kind::Playlist => {
            let mine = c.get("/playlists")?;
            let mut hits: Vec<Value> = arr(&mine, "playlists").into_iter().filter(|p| name_match(s(p, "name"), query)).cloned().collect();
            if hits.len() < limit {
                let cat = c.post("/search", json!({ "term": query, "types": ["playlists"] }))?;
                hits.extend(arr(&cat, "playlists").into_iter().cloned());
            }
            hits.truncate(limit);
            Ok((numbered(hits.iter().map(playlist_line).collect()), json!({ "playlists": hits })))
        }
        Kind::Song | Kind::Album | Kind::Artist => {
            let (t, key, f): (&str, &str, fn(&Value) -> String) = match kind {
                Kind::Song => ("songs", "songs", track_line),
                Kind::Album => ("albums", "albums", album_line),
                _ => ("artists", "artists", artist_line),
            };
            let res = c.post("/search", json!({ "term": query, "types": [t] }))?;
            let hits: Vec<Value> = arr(&res, key).into_iter().take(limit).cloned().collect();
            Ok((numbered(hits.iter().map(f).collect()), json!({ key: hits })))
        }
    }
}

fn op_stations(c: &Client, group: &str) -> Result<(String, Value), Failure> {
    let v = c.get(&format!("/stations?group={group}"))?;
    let lines: Vec<String> = if group == "genres" {
        arr(&v, "genres").iter().map(|g| format!("genre:{}  {}", s(g, "id"), s(g, "name"))).collect()
    } else {
        arr(&v, "stations").iter().map(|st| station_line(st)).collect()
    };
    Ok((numbered(lines), v))
}

fn op_playlists(c: &Client) -> Result<(String, Value), Failure> {
    let v = c.get("/playlists")?;
    Ok((numbered(arr(&v, "playlists").iter().map(|p| playlist_line(p)).collect()), v))
}

/// The songs inside an album or playlist, numbered like `playlist_show` (2026-09-16). A read:
/// it never touches the queue, so an agent can look before it plays or adds.
fn op_tracks(c: &Client, id: &str) -> Result<(String, Value), Failure> {
    if !is_id(id) {
        return Err(not_an_id(id));
    }
    let v = c.post("/tracks", json!({ "id": id }))?;
    let tracks = arr(&v, "tracks");
    if tracks.is_empty() {
        return Ok(("(no songs)".into(), v));
    }
    Ok((numbered(tracks.iter().map(|t| track_line(t)).collect()), v))
}

fn is_id(t: &str) -> bool {
    ["song:", "album:", "playlist:", "station:"].iter().any(|p| t.starts_with(p))
}

fn not_an_id(id: &str) -> Failure {
    Failure { status: 400, message: format!("{id:?} is not an id — call search first and pass an id like song:123") }
}

/// The app's warn/error toasts raised by this command (`notices`, AGENT.md §3), one line
/// each under the result — so a model sees that the command went wrong and can fix it.
fn with_notices(line: String, v: &Value) -> String {
    let notes: Vec<String> = arr(v, "notices").iter().map(|n| format!("! {}: {}", s(n, "kind"), s(n, "text"))).collect();
    if notes.is_empty() { line } else { format!("{line}\n{}", notes.join("\n")) }
}

/// A write's reply: its `message` (a `pending` one says the user must answer in the app).
fn message_line(v: &Value) -> String {
    let m = s(v, "message");
    let line = if m.is_empty() { "Done".to_string() } else { m.to_string() };
    let line = if s(v, "pending").is_empty() { line } else { format!("Waiting for the user: {line}") };
    with_notices(line, v)
}

fn op_play(c: &Client, target: &str, keep_queue: bool) -> Result<(String, Value), Failure> {
    let mut body = if is_id(target) { json!({ "id": target }) } else { json!({ "term": target }) };
    if keep_queue {
        body["keepQueue"] = json!(true);
    }
    let v = c.post("/play", body)?;
    let line = if let Some(st) = v.get("station") {
        format!("Playing station: {}", s(st, "name"))
    } else {
        let tracks = arr(&v, "tracks");
        match tracks.len() {
            0 => "Playing".into(),
            1 => format!("Playing: {}", track_line(tracks[0])),
            n => format!("Playing {n} songs, starting with: {}", track_line(tracks[0])),
        }
    };
    Ok((with_notices(line, &v), v))
}

/// `position`: next | later | a row of Up Next (1 = the top).
fn op_queue_add(c: &Client, id: &str, position: &str) -> Result<(String, Value), Failure> {
    let body = match position.trim().parse::<u32>() {
        Ok(at) if at >= 1 => json!({ "id": id, "at": at }),
        _ => json!({ "id": id, "mode": if position == "later" { "later" } else { "next" } }),
    };
    let v = c.post("/queue", body)?;
    let tracks = arr(&v, "tracks");
    let what = match tracks.len() {
        0 => "nothing".into(),
        1 => track_line(tracks[0]),
        n => format!("{n} songs, starting with {}", track_line(tracks[0])),
    };
    let where_ = match position.trim().parse::<u32>() {
        Ok(at) if at >= 1 => format!("at row {at}"),
        _ if position == "later" => "later".into(),
        _ => "next".into(),
    };
    Ok((with_notices(format!("Queued {where_}: {what}"), &v), v))
}

fn queue_text(v: &Value) -> String {
    let mut out = String::new();
    match v.get("current").filter(|x| !x.is_null()) {
        Some(cur) => out.push_str(&format!("Now: {}\n", track_line(cur))),
        None => out.push_str("Now: (nothing)\n"),
    }
    let up: Vec<String> = arr(v, "upcoming").iter().map(|t| track_line(t)).collect();
    out.push_str(if up.is_empty() { "Up next: (empty)" } else { "Up next:\n" });
    if !up.is_empty() {
        out.push_str(&numbered(up));
    }
    out
}

fn op_queue_list(c: &Client) -> Result<(String, Value), Failure> {
    let v = c.get("/queue")?;
    Ok((queue_text(&v), v))
}

/// remove | move | jump on an Up Next row; replies with the fresh queue.
fn op_queue_edit(c: &Client, action: &str, index: Option<u32>, to: Option<u32>) -> Result<(String, Value), Failure> {
    let v = c.post("/queue/edit", json!({ "action": action, "index": index, "to": to }))?;
    Ok((with_notices(queue_text(&v), &v), v))
}

fn op_history(c: &Client, limit: usize) -> Result<(String, Value), Failure> {
    let v = c.get(&format!("/history?limit={limit}"))?;
    Ok((numbered(arr(&v, "plays").iter().map(|t| track_line(t)).collect()), v))
}

/// The live diag ring (`GET /diag`, LOGGING.md §Reading it from outside). One line per
/// event, oldest first, in the same shape the log file uses — so a session being debugged
/// reads the same either way. The log file only holds what a flush has written; this is
/// the window's buffer as it is now.
fn op_diag(c: &Client, limit: u32, since: u64, tag: &str, flush: bool) -> Result<(String, Value), Failure> {
    let f = if flush { "&flush=1" } else { "" };
    let v = c.get(&format!("/diag?limit={limit}&since={since}&tag={tag}{f}"))?;
    let lines: Vec<String> = arr(&v, "events")
        .iter()
        .map(|e| {
            let n = e.get("n").and_then(Value::as_u64).unwrap_or(0);
            let t = e.get("t").and_then(Value::as_u64).unwrap_or(0);
            let data = match e.get("data") {
                None | Some(Value::Null) => String::new(),
                Some(d) => format!("  {d}"),
            };
            format!("#{n} {t:>8}ms  {}{data}", s(e, "tag"))
        })
        .collect();
    let dropped = v.get("dropped").and_then(Value::as_u64).unwrap_or(0);
    let mut head = if dropped > 0 { format!("({dropped} older event(s) not shown)\n") } else { String::new() };
    if v.get("flushed").and_then(Value::as_bool) == Some(true) {
        head.insert_str(0, "(flushed to the log file)\n");
    }
    Ok((if lines.is_empty() { "(no events)".into() } else { format!("{head}{}", lines.join("\n")) }, v))
}

/// The library tool (`POST /songs`): one line per song, id first, so `play` takes it at once.
fn op_songs(c: &Client, body: Value) -> Result<(String, Value), Failure> {
    let v = c.post("/songs", body)?;
    let lines: Vec<String> = arr(&v, "songs")
        .iter()
        .map(|t| {
            let len = t.get("length_s").and_then(Value::as_f64).map(|x| format!(" ({})", mmss(x))).unwrap_or_default();
            let album = s(t, "album");
            let album = if album.is_empty() { String::new() } else { format!(" · {album}") };
            let plays = match (t.get("starts").and_then(Value::as_i64), t.get("skips").and_then(Value::as_i64)) {
                (Some(p), Some(k)) if p > 0 || k > 0 => {
                    format!("  [{p} play{}, {k} skip{}]", if p == 1 { "" } else { "s" }, if k == 1 { "" } else { "s" })
                }
                _ => String::new(),
            };
            format!("{}  {} — {}{album}{len}{plays}", s(t, "id"), s(t, "title"), s(t, "artist"))
        })
        .collect();
    Ok((if lines.is_empty() { "(no songs match)".into() } else { numbered(lines) }, v))
}

/// One cell for the text table: no line breaks, at most 40 characters.
fn cell_text(v: &Value) -> String {
    let t = match v {
        Value::Null => "NULL".to_string(),
        Value::String(x) => x.replace(['\n', '\r', '\t'], " "),
        other => other.to_string(),
    };
    if t.chars().count() > 40 {
        format!("{}…", t.chars().take(39).collect::<String>())
    } else {
        t
    }
}

/// The read-only SQL tool (`POST /query`): a plain text table.
fn op_query(c: &Client, sql: &str) -> Result<(String, Value), Failure> {
    let v = c.post("/query", json!({ "sql": sql }))?;
    let cols: Vec<String> = arr(&v, "columns").iter().map(|x| x.as_str().unwrap_or("").to_string()).collect();
    let rows: Vec<Vec<String>> = arr(&v, "rows").iter().map(|r| r.as_array().map(|a| a.iter().map(cell_text).collect()).unwrap_or_default()).collect();
    let mut w: Vec<usize> = cols.iter().map(|c| c.chars().count()).collect();
    for r in &rows {
        for (i, x) in r.iter().enumerate() {
            if let Some(slot) = w.get_mut(i) {
                *slot = (*slot).max(x.chars().count());
            }
        }
    }
    let line = |cells: &[String]| cells.iter().enumerate().map(|(i, x)| format!("{x:<width$}", width = w.get(i).copied().unwrap_or(0))).collect::<Vec<_>>().join("  ").trim_end().to_string();
    let mut out = vec![line(&cols), w.iter().map(|n| "-".repeat(*n)).collect::<Vec<_>>().join("  ")];
    out.extend(rows.iter().map(|r| line(r)));
    let n = rows.len();
    let cut = if v.get("truncated").and_then(Value::as_bool).unwrap_or(false) { ", cut at 500 — add a LIMIT or a WHERE" } else { "" };
    out.push(format!("({n} row{}{cut})", if n == 1 { "" } else { "s" }));
    Ok((out.join("\n"), v))
}

/// `repeat` + `all` → `repeat-all`; `shuffle` + `on` → `shuffle-on`; no mode → the bare kind.
fn mode_kind(kind: &str, mode: &str) -> String {
    let mode = mode.trim().to_ascii_lowercase();
    match (kind, mode.as_str()) {
        ("repeat", "off" | "all" | "one") | ("shuffle", "on" | "off") => format!("{kind}-{mode}"),
        ("clear", "added") => "clear-added".to_string(), // only the songs added by hand (QUEUE.md § Clear Queue)
        _ => kind.to_string(),
    }
}

fn op_control(c: &Client, action: &str, value: Option<f64>) -> Result<(String, Value), Failure> {
    let v = c.post("/command", json!({ "kind": action, "value": value }))?;
    Ok((with_notices(np_line(&v), &v), v))
}

fn op_np(c: &Client) -> Result<(String, Value), Failure> {
    let v = c.get("/now-playing")?;
    Ok((np_line(&v), v))
}

/// add | favorite | unfavorite; `id` defaults to the playing song.
fn op_library(c: &Client, action: &str, id: &str) -> Result<(String, Value), Failure> {
    let id = if id.is_empty() { "current" } else { id };
    if id != "current" && !is_id(id) {
        return Err(not_an_id(id));
    }
    let v = c.post("/library", json!({ "action": action, "id": id }))?;
    Ok((message_line(&v), v))
}

/// Listen Later (LISTEN-LATER.md §2.5): the Later list's only way in. No playlist id: the app
/// finds the list itself, and makes it the first time.
fn op_later(c: &Client, id: &str) -> Result<(String, Value), Failure> {
    let id = if id.is_empty() { "current" } else { id };
    if id != "current" && !is_id(id) {
        return Err(not_an_id(id));
    }
    op_playlist(c, json!({ "action": "later", "id": id }))
}

/// Any /playlist action. `show` prints the numbered rows.
fn op_playlist(c: &Client, body: Value) -> Result<(String, Value), Failure> {
    let pl = s(&body, "playlist");
    if !pl.is_empty() && !pl.starts_with("playlist:") {
        return Err(Failure { status: 400, message: format!("{pl:?} is not a playlist id — list playlists first and pass an id like playlist:local:3") });
    }
    let v = c.post("/playlist", body.clone())?;
    if s(&body, "action") == "show" {
        return Ok((numbered(arr(&v, "tracks").iter().map(|t| track_line(t)).collect()), v));
    }
    Ok((message_line(&v), v))
}

fn op_folder(c: &Client, action: &str, name: &str, new_name: &str) -> Result<(String, Value), Failure> {
    let v = c.post("/folder", json!({ "action": action, "name": name, "value": new_name }))?;
    if action != "list" {
        return Ok((message_line(&v), v));
    }
    let folders = arr(&v, "folders");
    if folders.is_empty() {
        return Ok(("(no folders)".into(), v));
    }
    let text = folders
        .iter()
        .map(|f| {
            let lists: Vec<String> = arr(f, "playlists").iter().map(|p| format!("   {}", playlist_line(p))).collect();
            let body = if lists.is_empty() { "   (empty)".to_string() } else { lists.join("\n") };
            format!("{}\n{body}", s(f, "name"))
        })
        .collect::<Vec<_>>()
        .join("\n");
    Ok((text, v))
}

fn update_text(v: &Value) -> String {
    let current = s(v, "current");
    let version = s(v, "version");
    let pct = match (v.get("got").and_then(Value::as_f64), v.get("size").and_then(Value::as_f64)) {
        (Some(g), Some(sz)) if sz > 0.0 => format!(" {}%", ((g / sz) * 100.0).round()),
        _ => String::new(),
    };
    let state = match s(v, "state") {
        "available" => format!("{version} is available"),
        "downloading" => format!("downloading {version}{pct}"),
        "ready" => format!("{version} is ready; restart DeetsMusic to install it"),
        "checking" => "checking".into(),
        "error" => format!("couldn't check or download: {}", s(v, "error")),
        _ => "no update found".into(),
    };
    let skip = s(v, "skip");
    let skip = if skip.is_empty() { String::new() } else { format!("  ·  skipping {skip}") };
    format!("DeetsMusic {current} ({})  ·  {state}  ·  Get updates: {}{skip}", s(v, "channel"), s(v, "mode"))
}

fn op_update(c: &Client, action: &str, value: &str) -> Result<(String, Value), Failure> {
    let v = if action == "status" { c.get("/update")? } else { c.post("/update", json!({ "action": action, "value": value }))? };
    let text = match action {
        "status" | "check" => update_text(&v),
        "rollback" if value.is_empty() => {
            let lines: Vec<String> = arr(&v, "versions")
                .iter()
                .map(|x| format!("{}  {}", s(x, "version"), s(x, "pub_date").split('T').next().unwrap_or("")))
                .collect();
            if lines.is_empty() { "(no versions to roll back to)".into() } else { numbered(lines) }
        }
        _ => message_line(&v),
    };
    Ok((text, v))
}

/// One setting, key first: `alwaysOnTop  Keep on top: Off  (Always | Player | Off)  · Window`.
fn setting_line(r: &Value) -> String {
    let mut tags = Vec::new();
    for k in ["only", "limit"] {
        let t = s(r, k);
        if !t.is_empty() {
            tags.push(format!("[{t}]"));
        }
    }
    let tags = if tags.is_empty() { String::new() } else { format!("  {}", tags.join(" ")) };
    format!("{:<20}  {}: {}  ({}){tags}  · {}", s(r, "key"), s(r, "label"), s(r, "valueLabel"), s(r, "accepts"), s(r, "section"))
}

/// list (optionally one section) · get · set.
fn op_settings(c: &Client, action: &str, key: &str, value: &str, section: &str) -> Result<(String, Value), Failure> {
    match action {
        "get" => {
            let v = c.post("/settings", json!({ "action": "get", "key": key }))?;
            let line = v.get("row").map(setting_line).unwrap_or_default();
            Ok((line, v))
        }
        "set" => {
            let v = c.post("/settings", json!({ "action": "set", "key": key, "value": value }))?;
            Ok((message_line(&v), v))
        }
        _ => {
            let q = if section.is_empty() {
                String::new()
            } else {
                format!("?section={}", section.replace('%', "%25").replace(' ', "%20").replace('&', "%26"))
            };
            let v = c.get(&format!("/settings{q}"))?;
            let lines: Vec<String> = arr(&v, "settings").iter().map(|r| setting_line(r)).collect();
            Ok((if lines.is_empty() { "(no settings)".into() } else { lines.join("\n") }, v))
        }
    }
}

/// Go to a place (COMPASS.md §10): `go <place>`, or `go` alone for the list. The window's
/// own Compass registry answers, so a place added there is reachable here the same day.
fn op_go(c: &Client, target: &str) -> Result<(String, Value), Failure> {
    if target.trim().is_empty() {
        let v = c.get("/go")?;
        let places = arr(&v, "places").iter().filter_map(|p| p.as_str()).map(|p| format!("  {p}")).collect::<Vec<_>>();
        return Ok((if places.is_empty() { "(no places)".into() } else { places.join("
") }, v));
    }
    let v = c.post("/go", json!({ "target": target }))?;
    Ok((message_line(&v), v))
}

/// The card grow (CARD-GROW.md): `grow <card> [dir]`, `grow collapse|pin|unpin|state`.
fn op_grow(c: &Client, target: &str, dir: Option<&str>) -> Result<(String, Value), Failure> {
    let word = target.to_ascii_lowercase();
    let v = match word.as_str() {
        "state" => c.get("/grow")?,
        "collapse" | "pin" | "unpin" => c.post("/grow", json!({ "action": word }))?,
        _ => c.post("/grow", json!({ "action": "grow", "card": target, "dir": dir }))?,
    };
    Ok((message_line(&v), v))
}

// ── seek / volume parsing ─────────────────────────────────────────────────────

fn parse_seek(c: &Client, pos: &str) -> Result<f64, Failure> {
    let bad = || Failure { status: 3, message: format!("can't read position {pos:?} — use 1:23, 83, or 45%") };
    if let Some(p) = pos.strip_suffix('%') {
        return p.trim().parse::<f64>().map(|x| (x / 100.0).clamp(0.0, 1.0)).map_err(|_| bad());
    }
    let secs = if let Some((m, s)) = pos.split_once(':') {
        m.trim().parse::<f64>().map_err(|_| bad())? * 60.0 + s.trim().parse::<f64>().map_err(|_| bad())?
    } else {
        pos.trim().parse::<f64>().map_err(|_| bad())?
    };
    let np = c.get("/now-playing")?;
    let dur = np.get("duration").and_then(Value::as_f64).unwrap_or(0.0);
    if dur <= 0.0 {
        return Err(Failure { status: 400, message: "nothing seekable is playing".into() });
    }
    Ok((secs / dur).clamp(0.0, 1.0))
}

fn parse_vol(c: &Client, level: &str) -> Result<f64, Failure> {
    let bad = || Failure { status: 3, message: format!("can't read volume {level:?} — use 40, +5, or -5") };
    let l = level.trim();
    if l.starts_with('+') || l.starts_with('-') {
        let delta = l.parse::<f64>().map_err(|_| bad())?;
        let cur = c.get("/now-playing")?.get("volume").and_then(Value::as_f64).unwrap_or(0.0) * 100.0;
        return Ok(((cur + delta) / 100.0).clamp(0.0, 1.0));
    }
    l.trim_end_matches('%').parse::<f64>().map(|x| (x / 100.0).clamp(0.0, 1.0)).map_err(|_| bad())
}

// ── MCP server (stdio, JSON-RPC, newline-delimited) ──────────────────────────
//
// Hand-rolled on purpose: the protocol subset a tool server needs is tiny
// (initialize · tools/list · tools/call · ping) and this keeps the binary dependency-
// free beyond an HTTP client. Two profiles (AGENT.md §4): every tool by default; `--small`
// serves ten, each with flat, always-meaningful arguments, for small local models.

fn tools(small: bool) -> Value {
    let mut list = vec![
        json!({ "name": "now_playing", "description": "What DeetsMusic is playing right now (title, artist, album, position, volume).",
          "inputSchema": { "type": "object", "properties": {}, "additionalProperties": false } }),
        json!({ "name": "search", "description": "Search Apple Music. Returns up to 5 numbered hits, each starting with an id like song:123 — pass that id to play or queue. kind=playlist lists the user's own playlists first. Try a different query if nothing fits.",
          "inputSchema": { "type": "object", "required": ["query", "kind"], "additionalProperties": false, "properties": {
              "query": { "type": "string", "description": "Song title, artist, album, playlist, or station name." },
              "kind": { "type": "string", "enum": ["song", "album", "artist", "playlist", "station"] } } } }),
        json!({ "name": "stations", "description": "Browse radio stations: 'featured' (live stations, My Station, Discovery), 'genres' (list of genre ids), or 'genre:<id>' for one genre's stations.",
          "inputSchema": { "type": "object", "required": ["group"], "additionalProperties": false, "properties": {
              "group": { "type": "string", "description": "featured | genres | genre:<id>" } } } }),
    ];
    list.push(if small {
        json!({ "name": "play", "description": "Play something NOW by id from search or stations: song:…, album:…, playlist:…, or station:…. Not a name — search first.",
          "inputSchema": { "type": "object", "required": ["id"], "additionalProperties": false, "properties": {
              "id": { "type": "string", "description": "A prefixed id, e.g. song:1440857781" } } } })
    } else {
        json!({ "name": "play", "description": "Play something NOW by id from search or stations: song:…, album:…, playlist:…, or station:…. Not a name — search first. keep_queue=true keeps Up Next after it.",
          "inputSchema": { "type": "object", "required": ["id"], "additionalProperties": false, "properties": {
              "id": { "type": "string", "description": "A prefixed id, e.g. song:1440857781" },
              "keep_queue": { "type": "boolean", "description": "Keep Up Next after it (default false: it replaces Up Next)." } } } })
    });
    list.push(if small {
        json!({ "name": "queue", "description": "Add a song, album, or playlist to the queue by id (position 'next' plays right after the current song, 'later' goes to the end). Stations can't be queued.",
          "inputSchema": { "type": "object", "required": ["id", "position"], "additionalProperties": false, "properties": {
              "id": { "type": "string", "description": "song:… album:… or playlist:…" },
              "position": { "type": "string", "enum": ["next", "later"] } } } })
    } else {
        json!({ "name": "queue", "description": "Add a song, album, or playlist to the queue by id. position: 'next' (right after the current song), 'later' (the end), or a row number of Up Next (1 = the top). Stations can't be queued.",
          "inputSchema": { "type": "object", "required": ["id", "position"], "additionalProperties": false, "properties": {
              "id": { "type": "string", "description": "song:… album:… or playlist:…" },
              "position": { "type": "string", "description": "next | later | a row number, e.g. 3" } } } })
    });
    list.push(json!({ "name": "control", "description": "Transport control. 'seek' and 'volume' take value 0-100 (percent); the others take no value.",
          "inputSchema": { "type": "object", "required": ["action"], "additionalProperties": false, "properties": {
              "action": { "type": "string", "enum": ["play", "pause", "next", "previous", "shuffle", "repeat", "mute", "seek", "volume", "clear_queue"] },
              "value": { "type": "number", "description": "Percent, for seek and volume only." },
              "mode": { "type": "string", "description": "For repeat: off | all | one (omit to cycle). For shuffle: on | off (omit to press the button). For clear_queue: added (only the songs added by hand; omit to clear all of Up Next)." } } } }));
    list.push(json!({ "name": "list", "description": "List the queue (now playing + numbered Up Next), the play history, or the user's playlists (with ids). what=album with an id reads the songs inside an album or playlist, numbered — use it to see a tracklist (and who features on it) without playing or adding anything. what=library lists the user's own songs sorted and filtered (shortest, longest, newest added, most played, most skipped), each with a song:… id to play.",
          "inputSchema": { "type": "object", "required": ["what"], "additionalProperties": false, "properties": {
              "what": { "type": "string", "enum": ["queue", "history", "playlists", "album", "library"] },
              "id": { "type": "string", "description": "For what=album only: album:… or playlist:…" },
              "sort": { "type": "string", "enum": ["title", "artist", "album", "length", "added", "plays", "last_played", "skips"], "description": "what=library: the order. added, plays, last_played and skips list the highest first." },
              "order": { "type": "string", "enum": ["asc", "desc"], "description": "what=library: flip the order." },
              "limit": { "type": "number", "description": "what=library: how many, 1-100 (default 20)." },
              "artist": { "type": "string", "description": "what=library: only artists whose name contains this." },
              "genre": { "type": "string", "description": "what=library: only this genre." },
              "shorter_than": { "type": "string", "description": "what=library: a length, e.g. 3:00 or 180." },
              "longer_than": { "type": "string", "description": "what=library: a length, e.g. 0:30 or 30." } } } }));
    list.push(json!({ "name": "library", "description": "Add a song or album to the user's Apple Music library, or favorite / unfavorite a song. The first time, DeetsMusic may ask the user to allow it; then tell them to answer in DeetsMusic and try again.",
          "inputSchema": { "type": "object", "required": ["action", "id"], "additionalProperties": false, "properties": {
              "action": { "type": "string", "enum": ["add", "favorite", "unfavorite"] },
              "id": { "type": "string", "description": "song:…, album:… (add only), or current (the playing song)." } } } }));
    list.push(json!({ "name": "playlist_add", "description": "Add songs to the end of one of the user's playlists. Find the playlist with search kind=playlist or list playlists.",
          "inputSchema": { "type": "object", "required": ["playlist", "id"], "additionalProperties": false, "properties": {
              "playlist": { "type": "string", "description": "The playlist to add to, e.g. playlist:local:3" },
              "id": { "type": "string", "description": "What to add: song:…, album:…, playlist:…, or current (the playing song)." } } } }));
    list.push(json!({ "name": "later", "description": "Listen Later: save songs to the user's Later list (\"Saved for the Right Day\" by default; the user may rename it). DeetsMusic makes the list the first time and skips songs it holds already. This is the only way to add to that list: playlist_add refuses it.",
          "inputSchema": { "type": "object", "required": ["id"], "additionalProperties": false, "properties": {
              "id": { "type": "string", "description": "What to save: song:…, album:…, or current (the playing song)." } } } }));
    let update_actions: Vec<&str> =
        if small { vec!["status", "check", "install", "rollback"] } else { vec!["status", "check", "install", "rollback", "mode", "skip"] };
    let update_value = if small {
        "rollback only: the version to go back to (leave it out to list the versions)."
    } else {
        "rollback: a version (leave it out to list them) · mode: auto, ask, or off · skip: a version, or none."
    };
    list.push(json!({ "name": "update", "description": "DeetsMusic updates. status and check report the version. install and rollback get the version, then DeetsMusic asks the user to restart — the app never restarts by itself, and the restart stops these tools until the agent app restarts them.",
          "inputSchema": { "type": "object", "required": ["action"], "additionalProperties": false, "properties": {
              "action": { "type": "string", "enum": update_actions },
              "value": { "type": "string", "description": update_value } } } }));
    if small {
        return Value::Array(list);
    }
    list.push(json!({ "name": "playlist_show", "description": "A playlist's songs, numbered by row. Rows are what playlist_edit remove and move take.",
          "inputSchema": { "type": "object", "required": ["playlist"], "additionalProperties": false, "properties": {
              "playlist": { "type": "string", "description": "playlist:… id" } } } }));
    list.push(json!({ "name": "playlist_create", "description": "Make a new, empty DeetsMusic playlist. Returns its playlist:local:N id.",
          "inputSchema": { "type": "object", "required": ["name"], "additionalProperties": false, "properties": {
              "name": { "type": "string" } } } }));
    list.push(json!({ "name": "playlist_edit", "description": "Change one of the user's DeetsMusic playlists. rename (value = new name) · remove (index) · move (index, to) · delete (DeetsMusic asks the user first) · cover (value = an image file path, song:…, album:…, current, or none) · export (copy to Apple Music, or send new songs to its Apple copy) · new_copy (a new Apple Music copy) · get_songs (add the songs only its Apple copy has) · import (copy an Apple Music playlist into one you can edit) · folder (value = a folder name, made if missing, or none). Apple Music writes can't be undone from DeetsMusic.",
          "inputSchema": { "type": "object", "required": ["action", "playlist"], "additionalProperties": false, "properties": {
              "action": { "type": "string", "enum": ["rename", "remove", "move", "delete", "cover", "export", "new_copy", "get_songs", "import", "folder"] },
              "playlist": { "type": "string", "description": "playlist:… id" },
              "index": { "type": "number", "description": "remove, move: the row from playlist_show (1 = first)." },
              "to": { "type": "number", "description": "move: the row it goes to." },
              "value": { "type": "string", "description": "rename: the name · cover: the source · folder: the folder name." } } } }));
    list.push(json!({ "name": "queue_edit", "description": "Edit Up Next by row number from list what=queue (1 = next song). remove · move (to = the new row) · jump (play that row now). Replies with the fresh numbered queue.",
          "inputSchema": { "type": "object", "required": ["action", "index"], "additionalProperties": false, "properties": {
              "action": { "type": "string", "enum": ["remove", "move", "jump"] },
              "index": { "type": "number" },
              "to": { "type": "number", "description": "move only." } } } }));
    list.push(json!({ "name": "folder", "description": "Playlist folders, by name. list · create (name) · rename (name, new_name) · delete (name; its playlists stay). To put a playlist in a folder, use playlist_edit action=folder.",
          "inputSchema": { "type": "object", "required": ["action"], "additionalProperties": false, "properties": {
              "action": { "type": "string", "enum": ["list", "create", "rename", "delete"] },
              "name": { "type": "string" },
              "new_name": { "type": "string" } } } }));
    list.push(json!({ "name": "settings", "description": "Read or change DeetsMusic settings. list (optionally one section) shows every key with its label, current value and what it takes. get reads one key. set takes a key (or the label) and a value: a choice's label or value, on/off, a number, or HH:MM. theme, skin and surface are keys too. Add to Library and ♥, Export playlists and Agent control can be turned off, but only the user can turn them on. Depending on the user's setting, DeetsMusic may ask them first; then tell them to answer in DeetsMusic and don't send it again.",
          "inputSchema": { "type": "object", "required": ["action"], "additionalProperties": false, "properties": {
              "action": { "type": "string", "enum": ["list", "get", "set"] },
              "key": { "type": "string", "description": "get, set: a key from list, e.g. alwaysOnTop, theme, backgroundMotion." },
              "value": { "type": "string", "description": "set: the new value, e.g. Always, Black & Red, off, 40, 21:00." },
              "section": { "type": "string", "description": "list: one section, e.g. Look and feel (leave it out for all)." } } } }));
    list.push(json!({ "name": "picks", "description": "The user's Songs of the Day (docs: one song they mark for one day). list shows them newest first, with the day, the song and any note. mark makes a song today's pick — the user is asked in DeetsMusic the first time, and the pick is posted (or not) by their own Post my picks setting. unmark takes one off by its row from list, and deletes the post it made. Refused while Song of the Day is off.",
          "inputSchema": { "type": "object", "required": ["action"], "additionalProperties": false, "properties": {
              "action": { "type": "string", "enum": ["list", "mark", "unmark"] },
              "id": { "type": "string", "description": "mark: a song:… id from search, or current for the playing song." },
              "index": { "type": "number", "description": "unmark: the row from list (1 = the newest pick)." },
              "note": { "type": "string", "description": "mark: a line posted under the song." },
              "window": { "type": "string", "enum": ["day", "week", "month", "ytd", "year"], "description": "list: only this window (leave it out for every pick)." } } } }));
    list.push(json!({ "name": "reviews", "description": "The user's Album Reviews: albums they review, with a note and a score for each song and for the album, on a scale they chose. list shows every review with its id. show reads one review as text (the same text the user's Export copies). add starts a review of an album (album:… from search). note, score and date write to a review: song is the track number; leave it out for the album itself; an empty value clears. A score must be a number from 0 to the review's scale. done marks it finished (value off puts it back in progress). Refused unless the user turned on Agents use Album Reviews in DeetsMusic.",
          "inputSchema": { "type": "object", "required": ["action"], "additionalProperties": false, "properties": {
              "action": { "type": "string", "enum": ["list", "show", "add", "note", "score", "date", "done"] },
              "id": { "type": "number", "description": "show, note, score, date, done: the review's id from list." },
              "album": { "type": "string", "description": "add: an album:… id from search." },
              "song": { "type": "number", "description": "note, score, date: the song's track number (leave out for the album)." },
              "value": { "type": "string", "description": "note: the text · score: a number, e.g. 7.5 · date: YYYY-MM-DD or today · done: on or off." } } } }));
    list.push(json!({ "name": "rules", "description": "DeetsMusic's rules: what the app does when something happens (a moment rule: when + optional if + do) or while something is true (a while rule: while + a value it holds, given back after). list shows every rule with its id and sentence; the locked ones come from Settings and cannot be changed here. words lists every event, fact and do with the values each takes — read it before add. add takes rule: {name, when, if?, do, value?} for a moment rule (when = an event id, e.g. song.play; do = a do id, e.g. preset; if = a condition {fact, is | isNot | lt | gt | lte | gte} or {all|any|not: [...]}) or {name, while: <condition>, do, value?} for a while rule; a clock rule adds at, e.g. 8:00 PM. The new rule goes to the top and runs first. remove, on and off take id (or the name). Depending on the user's setting, DeetsMusic may ask them first; then tell them to answer in DeetsMusic and don't send it again.",
          "inputSchema": { "type": "object", "required": ["action"], "additionalProperties": false, "properties": {
              "action": { "type": "string", "enum": ["list", "words", "show", "add", "remove", "on", "off"] },
              "id": { "type": "string", "description": "show, remove, on, off: the rule's id from list, or its name." },
              "rule": { "type": "object", "description": "add: the rule. E.g. {\"name\":\"Night jazz\",\"when\":\"song.play\",\"if\":{\"all\":[{\"fact\":\"genre\",\"is\":\"Jazz\"},{\"fact\":\"time\",\"gt\":1200}]},\"do\":\"preset\",\"value\":\"Warm\"}" } } } }));
    list.push(json!({ "name": "query", "description": "One read-only SQL SELECT over the user's DeetsMusic data (SQLite). No Apple calls. Tables: songs(id, title, artist, album, length_s, genre, release_date, in_library, added_rank, added_at) · playlists(id, name, source, song_count) · playlist_songs(playlist_id, position, song_id) · plays(song_id, started_at, listened_s, finished, skipped, context) · play_counts(song_id, starts, finishes, last_played). ids are song:… / playlist:…, ready for play and queue. Times are local ISO text. song_count counts the songs DeetsMusic has read. plays and play_counts exist only while the user allows agents to read play history. Only SELECT, one statement, 2 s, 500 rows. For a simple sorted list, list what=library is easier.",
          "inputSchema": { "type": "object", "required": ["sql"], "additionalProperties": false, "properties": {
              "sql": { "type": "string", "description": "e.g. SELECT s.title, c.starts FROM play_counts c JOIN songs s ON s.id = c.song_id ORDER BY c.starts DESC LIMIT 10" } } } }));
    list.push(json!({ "name": "diag", "description": "The app's live diagnostic events — what DeetsMusic just did, in order (card drills, button presses, queue loads, errors). Use it to work out WHY the app behaved as it did; it is the window's own buffer, so it needs no flush and no restart. tag narrows to a prefix, e.g. 'player' or 'ui:'. since takes the #n of an event you already read.",
          "inputSchema": { "type": "object", "additionalProperties": false, "properties": {
              "limit": { "type": "number", "description": "How many of the most recent events, 1-300 (default 100)." },
              "since": { "type": "number", "description": "Only events after this sequence number." },
              "tag": { "type": "string", "description": "Only tags starting with this, e.g. player, ui:, sound." },
              "flush": { "type": "boolean", "description": "Also write the events the log file does not have yet to deetsmusic.log, now." } } } }));
    Value::Array(list)
}

fn call_tool(c: &Client, name: &str, a: &Value, small: bool) -> Result<String, Failure> {
    let str_arg = |k: &str| a.get(k).and_then(Value::as_str).unwrap_or("").trim().to_string();
    let num_arg = |k: &str| a.get(k).and_then(|v| v.as_u64().or_else(|| v.as_f64().map(|f| f as u64)).or_else(|| v.as_str().and_then(|s| s.trim().parse().ok()))).map(|n| n as u32);
    let full_only = ["playlist_show", "playlist_create", "playlist_edit", "queue_edit", "folder", "settings", "query", "picks", "diag", "reviews", "rules"];
    if small && full_only.contains(&name) {
        return Err(Failure { status: 400, message: format!("unknown tool {name:?}") });
    }
    let text = match name {
        "now_playing" => op_np(c)?.0,
        "search" => {
            let kind = match str_arg("kind").as_str() {
                "album" => Kind::Album,
                "artist" => Kind::Artist,
                "playlist" => Kind::Playlist,
                "station" => Kind::Station,
                _ => Kind::Song,
            };
            op_search(c, &str_arg("query"), kind, 5)?.0
        }
        "stations" => {
            let g = str_arg("group");
            op_stations(c, if g.is_empty() { "featured" } else { &g })?.0
        }
        "play" => {
            let id = str_arg("id");
            if !is_id(&id) {
                return Err(not_an_id(&id));
            }
            op_play(c, &id, !small && a.get("keep_queue").and_then(Value::as_bool).unwrap_or(false))?.0
        }
        "queue" => {
            let id = str_arg("id");
            if !is_id(&id) {
                return Err(not_an_id(&id));
            }
            let position = str_arg("position");
            let position = if small && position != "later" { "next".to_string() } else { position };
            op_queue_add(c, &id, &position)?.0
        }
        "control" => {
            let action = str_arg("action");
            let pct = a.get("value").and_then(Value::as_f64);
            let (kind, value) = match action.as_str() {
                "seek" | "volume" => (action.as_str(), Some((pct.unwrap_or(0.0) / 100.0).clamp(0.0, 1.0))),
                "clear_queue" => ("clear", None),
                other => (other, None),
            };
            let mode = str_arg("mode");
            let kind = mode_kind(kind, &mode);
            op_control(c, &kind, value)?.0
        }
        "list" => match str_arg("what").as_str() {
            "history" => op_history(c, 20)?.0,
            "playlists" => op_playlists(c)?.0,
            "album" => op_tracks(c, &str_arg("id"))?.0,
            "library" => {
                // Only the keys the bridge knows; it checks every value against its own lists.
                let mut body = json!({});
                for (k, wire) in [("sort", "sort"), ("order", "order"), ("artist", "artist"), ("genre", "genre"), ("shorter_than", "shorterThan"), ("longer_than", "longerThan")] {
                    let v = str_arg(k);
                    if !v.is_empty() {
                        body[wire] = json!(v);
                    }
                }
                if let Some(n) = num_arg("limit") {
                    body["limit"] = json!(n);
                }
                op_songs(c, body)?.0
            }
            _ => op_queue_list(c)?.0,
        },
        "query" => op_query(c, &str_arg("sql"))?.0,
        "diag" => op_diag(c, num_arg("limit").unwrap_or(100), num_arg("since").unwrap_or(0) as u64, &str_arg("tag"), a.get("flush").and_then(Value::as_bool).unwrap_or(false))?.0,
        "library" => op_library(c, &str_arg("action"), &str_arg("id"))?.0,
        "playlist_add" => {
            let id = str_arg("id");
            if id != "current" && !is_id(&id) {
                return Err(not_an_id(&id));
            }
            op_playlist(c, json!({ "action": "add", "playlist": str_arg("playlist"), "id": id }))?.0
        }
        "later" => op_later(c, &str_arg("id"))?.0,
        "update" => {
            let action = str_arg("action");
            if small && (action == "mode" || action == "skip") {
                return Err(Failure { status: 400, message: format!("unknown update action {action:?}") });
            }
            op_update(c, &action, &str_arg("value"))?.0
        }
        "playlist_show" => op_playlist(c, json!({ "action": "show", "playlist": str_arg("playlist") }))?.0,
        "playlist_create" => op_playlist(c, json!({ "action": "create", "value": str_arg("name") }))?.0,
        "playlist_edit" => op_playlist(
            c,
            json!({ "action": str_arg("action"), "playlist": str_arg("playlist"), "index": num_arg("index"), "to": num_arg("to"), "value": str_arg("value") }),
        )?
        .0,
        "queue_edit" => op_queue_edit(c, &str_arg("action"), num_arg("index"), num_arg("to"))?.0,
        "folder" => op_folder(c, &str_arg("action"), &str_arg("name"), &str_arg("new_name"))?.0,
        "settings" => op_settings(c, &str_arg("action"), &str_arg("key"), &str_arg("value"), &str_arg("section"))?.0,
        "picks" => op_picks(
            c,
            &PickArgs {
                action: if str_arg("action").is_empty() { "list".into() } else { str_arg("action") },
                target: match str_arg("action").as_str() {
                    "unmark" => num_arg("index").map(|n| n.to_string()),
                    _ => Some(if str_arg("id").is_empty() { "current".into() } else { str_arg("id") }),
                },
                note: Some(str_arg("note")).filter(|n| !n.is_empty()),
                window: Some(str_arg("window")).filter(|w| !w.is_empty()),
            },
        )?
        .0,
        "reviews" => {
            let action = if str_arg("action").is_empty() { "list".to_string() } else { str_arg("action") };
            let target = match action.as_str() {
                "add" => Some(str_arg("album")),
                _ => num_arg("id").map(|n| n.to_string()),
            };
            op_diary(c, &DiaryArgs { action, target, value: vec![str_arg("value")], song: num_arg("song") })?.0
        }
        "rules" => {
            let action = if str_arg("action").is_empty() { "list".to_string() } else { str_arg("action") };
            let target = if action == "add" { a.get("rule").map(|r| r.to_string()).unwrap_or_default() } else { str_arg("id") };
            op_rules(c, &action, &target)?.0
        }
        other => return Err(Failure { status: 400, message: format!("unknown tool {other:?}") }),
    };
    Ok(text)
}

fn serve_mcp(port: Option<u16>, token: Option<String>, small: bool) {
    let stdin = std::io::stdin();
    let mut out = std::io::stdout();
    let mut client: Option<Client> = None;
    // The AI app's own name from `initialize`: every bridge call carries it (fork 8B).
    let mut agent: Option<String> = None;
    let reply = |out: &mut std::io::Stdout, id: Value, body: Value| {
        let msg = json!({ "jsonrpc": "2.0", "id": id, "result": body });
        let _ = writeln!(out, "{msg}");
        let _ = out.flush();
    };
    for line in stdin.lock().lines() {
        let Ok(line) = line else { break };
        if line.trim().is_empty() {
            continue;
        }
        let Ok(req) = serde_json::from_str::<Value>(&line) else { continue };
        let id = req.get("id").cloned().unwrap_or(Value::Null);
        let method = s(&req, "method").to_string();
        let params = req.get("params").cloned().unwrap_or(json!({}));
        if method == "initialize" {
            agent = params
                .pointer("/clientInfo/name")
                .and_then(Value::as_str)
                .map(|n| n.chars().filter(|c| c.is_ascii_graphic() || *c == ' ').take(64).collect::<String>())
                .filter(|n| !n.is_empty());
        }
        match method.as_str() {
            "initialize" => reply(
                &mut out,
                id,
                json!({
                    "protocolVersion": params.get("protocolVersion").and_then(Value::as_str).unwrap_or("2025-06-18"),
                    "capabilities": { "tools": {} },
                    "serverInfo": { "name": BIN, "version": VERSION },
                    "instructions": "Control DeetsMusic. Always search (or list stations) first, then play or queue by the returned id (song:… album:… playlist:… station:…). When a reply says it is waiting for the user, tell the user to answer the question in DeetsMusic."
                }),
            ),
            "ping" => reply(&mut out, id, json!({})),
            "tools/list" => reply(&mut out, id, json!({ "tools": tools(small) })),
            "tools/call" => {
                let name = s(&params, "name").to_string();
                let args = params.get("arguments").cloned().unwrap_or(json!({}));
                let result = match &client {
                    Some(c) => call_tool(c, &name, &args, small),
                    None => match connect(port, token.clone()) {
                        Ok(mut c) => {
                            c.agent = agent.clone();
                            let r = call_tool(&c, &name, &args, small);
                            client = Some(c);
                            r
                        }
                        Err(e) => Err(e),
                    },
                };
                // A dropped connection (app restarted on another port) re-probes next call.
                if matches!(&result, Err(f) if f.status == 0 || f.status == 1) {
                    client = None;
                }
                let (text, is_error) = match result {
                    Ok(t) => (t, false),
                    Err(f) => (format!("Error: {}", f.message), true),
                };
                reply(&mut out, id, json!({ "content": [{ "type": "text", "text": text }], "isError": is_error }));
            }
            _ if id.is_null() => {} // notifications (initialized, cancelled) need no reply
            other => {
                let msg = json!({ "jsonrpc": "2.0", "id": id, "error": { "code": -32601, "message": format!("method not found: {other}") } });
                let _ = writeln!(out, "{msg}");
                let _ = out.flush();
            }
        }
    }
}

// ── mcp install | status | uninstall (MCP-INSTALL.md) ────────────────────────

/// Our entry's name: a debug build is `deetsmusic-dev`, so it never replaces the installed
/// app's entry (fork 4A); the beta CLI is `deetsmusic-beta` (BETA.md §6).
const ENTRY: &str = if cfg!(feature = "beta") {
    "deetsmusic-beta"
} else if cfg!(debug_assertions) {
    "deetsmusic-dev"
} else {
    "deetsmusic"
};

fn mcp_server() -> mcp_install::Server {
    let exe = std::env::current_exe().unwrap_or_default();
    let exe = std::path::PathBuf::from(exe.to_string_lossy().trim_start_matches(r"\\?\"));
    mcp_install::Server { name: ENTRY.into(), exe }
}

/// `<install>\mcpb\deetsmusic.mcpb`, beside `<install>\cli\`. Only the installed full app ships
/// it: its shim starts `%LOCALAPPDATA%\DeetsMusic\cli\deetsmusic.exe` (fork 7A).
fn mcp_bundle(s: &mcp_install::Server) -> Option<std::path::PathBuf> {
    if ENTRY != "deetsmusic" {
        return None;
    }
    let p = s.exe.parent()?.parent()?.join("mcpb").join("deetsmusic.mcpb");
    p.is_file().then_some(p)
}

fn state_words(st: &mcp_install::State) -> String {
    use mcp_install::State::*;
    match st {
        NotConnected => "not connected".into(),
        Connected => "connected".into(),
        Stale { command } => format!("needs repair (points at {command})"),
        Manual { command } => format!("set up by hand ({command})"),
        Unreadable(e) => format!("cannot read its settings: {e}"),
        Extension => "set up through its extension, if installed (Settings › Extensions)".into(),
    }
}

fn mcp_setup(act: McpAct, as_json: bool) -> i32 {
    use mcp_install::{ClientId, Outcome};
    let s = mcp_server();
    let found = mcp_install::detect(&s);
    let parse = |names: &[String]| -> Result<Vec<ClientId>, String> {
        names.iter().map(|n| ClientId::from_key(n).ok_or_else(|| format!("unknown app: {n} (claude-desktop, claude-code, codex)"))).collect()
    };
    match act {
        McpAct::Status => {
            if as_json {
                let rows: Vec<Value> = found
                    .iter()
                    .map(|f| json!({ "client": f.id.key(), "label": f.id.label(), "state": f.state.key(), "config": f.config.as_ref().map(|p| p.display().to_string()) }))
                    .collect();
                println!("{}", serde_json::to_string_pretty(&json!({ "entry": ENTRY, "apps": rows })).unwrap_or_default());
            } else if found.is_empty() {
                println!("No AI app found on this PC (Claude Desktop, Claude Code, Codex or ChatGPT).");
            } else {
                for f in &found {
                    println!("{:<20} {}", f.id.label(), state_words(&f.state));
                }
            }
            0
        }
        McpAct::Install { clients, replace } => {
            let ids = if clients.is_empty() {
                use std::io::IsTerminal;
                if !std::io::stdin().is_terminal() {
                    eprintln!("Name the apps: {BIN} mcp install claude-desktop claude-code codex");
                    return 3;
                }
                if found.is_empty() {
                    println!("No AI app found on this PC (Claude Desktop, Claude Code, Codex or ChatGPT).");
                    return 0;
                }
                println!("{APP} found these AI apps on this PC:");
                for (i, f) in found.iter().enumerate() {
                    println!("  {}  {:<20} {}", i + 1, f.id.label(), state_words(&f.state));
                }
                print!("Connect which? [all]: ");
                let _ = std::io::stdout().flush();
                let mut line = String::new();
                let _ = std::io::stdin().read_line(&mut line);
                let picks: Vec<usize> = line.split(|c: char| c == ' ' || c == ',').filter_map(|w| w.trim().parse().ok()).collect();
                if picks.is_empty() {
                    found.iter().map(|f| f.id).collect()
                } else {
                    picks.into_iter().filter_map(|n| found.get(n.wrapping_sub(1)).map(|f| f.id)).collect()
                }
            } else {
                match parse(&clients) {
                    Ok(v) => v,
                    Err(e) => {
                        eprintln!("{e}");
                        return 3;
                    }
                }
            };
            let mut code = 0;
            for id in ids {
                match mcp_install::connect(id, &s, replace) {
                    Outcome::Done(note) => println!("✓ {note}"),
                    Outcome::OpenBundle(note) => match mcp_bundle(&s) {
                        Some(p) => match std::process::Command::new("explorer.exe").arg(&p).spawn() {
                            Ok(_) => println!("→ {note}"),
                            Err(e) => {
                                println!("✗ Could not open {}: {e}", p.display());
                                code = 1;
                            }
                        },
                        None => {
                            println!("✗ Claude Desktop connects through the installed {APP}'s extension. Use Settings › Connections › Set up the DeetsMusic MCP › Copy setup info.");
                            code = 1;
                        }
                    },
                    Outcome::AskReplace(q) => {
                        println!("? {q} Run again with --replace.");
                        code = 1;
                    }
                    Outcome::Failed(e) => {
                        println!("✗ {}: {e}", id.label());
                        code = 1;
                    }
                }
            }
            code
        }
        McpAct::Uninstall { clients, all, quiet } => {
            let ids = if all || clients.is_empty() && quiet {
                found.iter().map(|f| f.id).collect()
            } else {
                match parse(&clients) {
                    Ok(v) if !v.is_empty() => v,
                    Ok(_) => {
                        eprintln!("Name the apps, or pass --all.");
                        return 3;
                    }
                    Err(e) => {
                        eprintln!("{e}");
                        return 3;
                    }
                }
            };
            let mut code = 0;
            for id in ids {
                let out = mcp_install::disconnect(id, &s);
                if quiet {
                    continue;
                }
                match out {
                    Outcome::Done(note) => println!("✓ {note}"),
                    Outcome::Failed(e) => {
                        println!("✗ {}: {e}", id.label());
                        code = 1;
                    }
                    Outcome::OpenBundle(n) | Outcome::AskReplace(n) => println!("{n}"),
                }
            }
            if quiet {
                0
            } else {
                code
            }
        }
    }
}

// ── main ──────────────────────────────────────────────────────────────────────

fn bad(msg: String) -> Failure {
    Failure { status: 400, message: msg }
}

#[derive(clap::Args, Debug)]
struct PickArgs {
    /// list (the default) · mark · unmark
    #[arg(default_value = "list")]
    action: String,
    /// mark: a song:… id, or `current` for the playing song. unmark: the row from `pick list`.
    target: Option<String>,
    /// mark: a line posted with the song.
    #[arg(long)]
    note: Option<String>,
    /// list: day · week · month · ytd · year (leave it out for every pick).
    #[arg(long)]
    window: Option<String>,
}

#[derive(clap::Args)]
struct RulesArgs {
    /// list (the default) · words · show · add · remove · on · off
    #[arg(default_value = "list")]
    action: String,
    /// show, remove, on, off: the rule's id or name (from `rules`). add: the rule as JSON — the words
    /// form `{"name":"…","when":"song.play","if":{"fact":"genre","is":"Jazz"},"do":"preset","value":"Warm"}`,
    /// or `{"while":{…},"do":"theme","value":"Night"}`; `rules words` lists what the fields take.
    #[arg(num_args = 0.., trailing_var_arg = true)]
    target: Vec<String>,
}

#[derive(clap::Args)]
struct DiaryArgs {
    /// list (the default) · show · export · add · note · score · date · done
    #[arg(default_value = "list")]
    action: String,
    /// The review's id (from `reviews list`); for add, an album:… id from search.
    target: Option<String>,
    /// note: the text · score: a number (empty clears) · date: YYYY-MM-DD, today, or clear · done: on | off.
    value: Vec<String>,
    /// The song, by its track number. Leave it out for the album itself.
    #[arg(long)]
    song: Option<u32>,
}

/// `deetsmusic diary` — the Diary, read and write (DIARY.md §10). The bridge refuses it (403,
/// exit 6) while Settings › Connections › Agents use the Diary is off.
/// One rule as a line: `[id] Name · on/off · the sentence  (who made it)`.
fn rule_line(r: &Value) -> String {
    let name = s(r, "name");
    let name = if name.is_empty() { "(unnamed)".to_string() } else { name.to_string() };
    let state = if r.get("on").and_then(Value::as_bool).unwrap_or(false) { "on" } else { "off" };
    let idle = s(r, "idle");
    let idle = if idle.is_empty() { String::new() } else { format!("  ! {idle}") };
    let lock = if r.get("locked").and_then(Value::as_bool).unwrap_or(false) { "  [locked]" } else { "" };
    format!("[{}] {name} · {state} · {}  ({}){lock}{idle}", s(r, "id"), s(r, "text"), s(r, "source"))
}

/// list · words · show · add · remove · on · off (RULEZ.md §7).
fn op_rules(c: &Client, action: &str, target: &str) -> Result<(String, Value), Failure> {
    match action {
        "list" => {
            let v = c.get("/rules")?;
            let lines: Vec<String> = arr(&v, "rules").iter().map(|r| rule_line(r)).collect();
            Ok((if lines.is_empty() { "No rules.".into() } else { lines.join("\n") }, v))
        }
        "words" => {
            let v = c.get("/rules?words=1")?;
            let w = v.get("words").cloned().unwrap_or(Value::Null);
            let mut out = Vec::new();
            let mark = |x: &Value| if x.get("known").and_then(Value::as_bool).unwrap_or(true) { "" } else { "  (not available now)" };
            out.push("When (moment events):".to_string());
            for e in arr(&w, "events") {
                out.push(format!("  {:<18} {}  · {}{}", s(e, "id"), s(e, "label"), s(e, "section"), mark(e)));
            }
            out.push("If / While (facts; a leaf is {fact, is | isNot | lt | gt | lte | gte}):".to_string());
            for f in arr(&w, "facts") {
                let choices: Vec<String> = arr(f, "choices").iter().map(|ch| s(ch, "label").to_string()).collect();
                let extra = if choices.is_empty() { s(f, "kind").to_string() } else { choices.join(" | ") };
                out.push(format!("  {:<18} {}  ({extra}){}", s(f, "id"), s(f, "label"), mark(f)));
            }
            out.push("Do (when = a one-time action, while = a value held):".to_string());
            for d in arr(&w, "dos") {
                let kinds = match (d.get("when").and_then(Value::as_bool).unwrap_or(false), d.get("while").and_then(Value::as_bool).unwrap_or(false)) {
                    (true, true) => "when, while",
                    (true, false) => "when",
                    (false, true) => "while",
                    _ => "",
                };
                let choices: Vec<String> = arr(d, "choices").iter().map(|ch| s(ch, "label").to_string()).collect();
                let takes = if choices.is_empty() { s(d, "input").to_string() } else { choices.join(" | ") };
                out.push(format!("  {:<18} {}  [{kinds}] value: {takes}", s(d, "id"), s(d, "label")));
            }
            Ok((out.join("\n"), v))
        }
        "show" => {
            if target.is_empty() {
                return Err(bad("usage: rules show ID  (an id or a name from `deetsmusic rules`)".into()));
            }
            let v = c.post("/rules", json!({ "action": "show", "id": target }))?;
            let r = v.get("rule").cloned().unwrap_or(Value::Null);
            let stored = r.get("rule").map(|x| serde_json::to_string_pretty(x).unwrap_or_default()).unwrap_or_default();
            Ok((if stored.is_empty() { rule_line(&r) } else { format!("{}\n{stored}", rule_line(&r)) }, v))
        }
        "add" => {
            let rule: Value = serde_json::from_str(target).map_err(|e| bad(format!("rules add takes the rule as JSON ({e}); `rules words` lists the fields")))?;
            let v = c.post("/rules", json!({ "action": "add", "rule": rule }))?;
            Ok((message_line(&v), v))
        }
        "remove" | "on" | "off" => {
            if target.is_empty() {
                return Err(bad(format!("usage: rules {action} ID  (an id or a name from `deetsmusic rules`)")));
            }
            let v = c.post("/rules", json!({ "action": action, "id": target }))?;
            Ok((message_line(&v), v))
        }
        other => Err(bad(format!("unknown rules action {other:?}: list, words, show, add, remove, on, off"))),
    }
}

fn op_diary(c: &Client, a: &DiaryArgs) -> Result<(String, Value), Failure> {
    let id = || a.target.clone().filter(|t| !t.is_empty()).ok_or_else(|| bad(format!("usage: reviews {} N  (N from `deetsmusic reviews list`)", a.action)));
    let value = a.value.join(" ");
    match a.action.as_str() {
        "list" => {
            let v = c.get("/diary")?;
            let lines: Vec<String> = arr(&v, "entries")
                .iter()
                .map(|e| {
                    let score = s(e, "score");
                    let score = if score.is_empty() { String::new() } else { format!("  {score}") };
                    let state = if e.get("done").and_then(Value::as_bool).unwrap_or(false) { "done" } else { "in progress" };
                    let folder = s(e, "folder");
                    let folder = if folder.is_empty() { String::new() } else { format!(" · {folder}") };
                    let written = format!("{}/{} songs", e.get("songsWritten").and_then(Value::as_i64).unwrap_or(0), e.get("songCount").and_then(Value::as_i64).unwrap_or(0));
                    format!("[{}] {} — {}{score}  ({state}{folder} · {written})", e.get("id").and_then(Value::as_i64).unwrap_or(0), s(e, "title"), s(e, "artist"))
                })
                .collect();
            Ok((if lines.is_empty() { "No album reviews yet.".into() } else { lines.join("\n") }, v))
        }
        "show" | "export" => {
            let v = c.get(&format!("/diary?id={}", id()?))?;
            let text = s(&v, "text").to_string();
            Ok((if text.is_empty() { "That review has nothing written yet.".into() } else { text }, v))
        }
        "add" => {
            let v = c.post("/diary", json!({ "action": "add", "album": id()? }))?;
            Ok((s(&v, "message").to_string(), v))
        }
        "note" | "score" | "date" | "done" => {
            let v = c.post("/diary", json!({ "action": a.action, "id": id()?, "song": a.song, "value": value }))?;
            Ok((s(&v, "message").to_string(), v))
        }
        other => Err(bad(format!("{other:?} is not a reviews action — use list, show, export, add, note, score, date or done"))),
    }
}

/// `deetsmusic pick` — the Song of the Day list, and the two verbs (DeetsOTD.md §8.8).
fn op_picks(c: &Client, a: &PickArgs) -> Result<(String, Value), Failure> {
    match a.action.as_str() {
        "list" => {
            let q = a.window.as_deref().map(|w| format!("?window={w}")).unwrap_or_default();
            let v = c.get(&format!("/picks{q}"))?;
            let lines: Vec<String> = arr(&v, "picks")
                .iter()
                .map(|p| {
                    let note = s(p, "note");
                    let note = if note.is_empty() { String::new() } else { format!("  — {note}") };
                    let posted = arr(p, "posted");
                    let posted = if posted.is_empty() { String::new() } else { format!("  [posted]") };
                    format!("{}  {} — {}{note}{posted}", s(p, "day"), s(p, "title"), s(p, "artist"))
                })
                .collect();
            Ok((if lines.is_empty() { "No Songs of the Day yet.".into() } else { numbered(lines) }, v))
        }
        "mark" => {
            let id = a.target.clone().unwrap_or_else(|| "current".into());
            let v = c.post("/picks", json!({ "action": "mark", "id": id, "value": a.note }))?;
            Ok((s(&v, "message").to_string(), v))
        }
        "unmark" => {
            let row: u32 = a
                .target
                .as_deref()
                .and_then(|t| t.trim().parse().ok())
                .ok_or_else(|| bad("usage: pick unmark N  (the row from `deetsmusic pick list`)".to_string()))?;
            let v = c.post("/picks", json!({ "action": "unmark", "index": row }))?;
            Ok((s(&v, "message").to_string(), v))
        }
        other => Err(bad(format!("{other:?} is not a pick action — use list, mark or unmark"))),
    }
}

/// `pull` with the beta closed (BETA.md §2): leave the same mark the running beta writes, then
/// start the beta. It copies before it opens anything. The exe sits one folder above this CLI.
#[cfg(feature = "beta")]
fn pull_while_closed() {
    let Some(appdata) = std::env::var_os("APPDATA") else {
        eprintln!("no APPDATA");
        std::process::exit(1);
    };
    let dir = std::path::Path::new(&appdata).join("com.deetsmusic.beta");
    if let Err(e) = std::fs::create_dir_all(&dir).and_then(|_| std::fs::write(dir.join("pull-requested"), "0")) {
        eprintln!("could not mark the pull: {e}");
        std::process::exit(1);
    }
    let exe = std::env::current_exe().ok().and_then(|p| Some(p.parent()?.parent()?.join("DeetsMusicBeta.exe")));
    match exe.filter(|p| p.is_file()).map(|p| std::process::Command::new(p).spawn()) {
        Some(Ok(_)) => println!("DeetsMusic Beta was closed. It is starting now and takes the copy first."),
        _ => println!("DeetsMusic Beta is closed. It takes the copy the next time it starts."),
    }
}

fn main() {
    let cli = Cli::parse();
    if let Cmd::Mcp { small, act } = cli.cmd {
        match act {
            None => serve_mcp(cli.port, cli.token, small),
            Some(act) => std::process::exit(mcp_setup(act, cli.json)),
        }
        return;
    }
    let c = match connect(cli.port, cli.token) {
        Ok(c) => c,
        #[cfg(feature = "beta")]
        Err(_) if matches!(cli.cmd, Cmd::Pull) => {
            pull_while_closed();
            return;
        }
        Err(f) => {
            eprintln!("{}", f.message);
            std::process::exit(f.exit_code());
        }
    };
    let res: Result<(String, Value), Failure> = match cli.cmd {
        Cmd::Np => op_np(&c),
        Cmd::Fetch { op, session, revision, cursor, limit, value, target } => {
            c.post("/fetch", json!({ "op":op, "session":session, "revision":revision,
                "cursor":cursor, "limit":limit, "value":value, "target":target }))
                .map(|v| (v.to_string(), v))
        }
        Cmd::Status => c.get("/health").map(|v| {
            (
                format!(
                    "DeetsMusic {} on {}  ·  Apple Music {}",
                    s(&v, "version"),
                    c.base.trim_start_matches("http://"),
                    if v.get("connected").and_then(Value::as_bool).unwrap_or(false) { "connected" } else { "NOT connected" }
                ),
                v,
            )
        }),
        Cmd::Search(a) => {
            let kind = if a.albums { Kind::Album } else if a.artists { Kind::Artist } else if a.playlists { Kind::Playlist } else if a.stations { Kind::Station } else { Kind::Song };
            op_search(&c, &a.query, kind, a.limit)
        }
        Cmd::Stations { genres, genre } => {
            let g = if genres { "genres".to_string() } else if let Some(id) = genre { format!("genre:{}", id.trim_start_matches("genre:")) } else { "featured".into() };
            op_stations(&c, &g)
        }
        Cmd::Playlists => op_playlists(&c),
        Cmd::Tracks { id } => op_tracks(&c, &id),
        Cmd::Play { target, keep } => op_play(&c, &target, keep),
        Cmd::Queue { target: None, .. } => op_queue_list(&c),
        Cmd::Queue { target: Some(t), rows, later, at } => match (t.as_str(), rows.as_slice()) {
            ("clear", _) => op_control(&c, "clear", None).map(|(_, v)| ("Queue cleared".into(), v)),
            ("remove", [n]) | ("jump", [n]) => op_queue_edit(&c, &t, Some(*n), None),
            ("move", [n, to]) => op_queue_edit(&c, "move", Some(*n), Some(*to)),
            ("remove" | "jump" | "move", _) => Err(bad(format!("usage: queue remove N · queue jump N · queue move N TO"))),
            _ if !is_id(&t) => Err(bad(format!("{t:?} is not an id — `deetsmusic search \"{t}\"` first, then queue the song:… id"))),
            _ => {
                let position = match at {
                    Some(n) => n.to_string(),
                    None if later => "later".into(),
                    None => "next".into(),
                };
                op_queue_add(&c, &t, &position)
            }
        },
        Cmd::Pause => op_control(&c, "pause", None),
        Cmd::Resume => op_control(&c, "play", None),
        Cmd::Toggle => op_control(&c, "play-pause", None),
        Cmd::Next => op_control(&c, "next", None),
        Cmd::Prev => op_control(&c, "previous", None),
        Cmd::Shuffle { mode } => op_control(&c, &mode_kind("shuffle", &mode.unwrap_or_default()), None),
        Cmd::Repeat { mode } => op_control(&c, &mode_kind("repeat", &mode.unwrap_or_default()), None),
        Cmd::Mute => op_control(&c, "mute", None),
        Cmd::Seek { position } => parse_seek(&c, &position).and_then(|f| op_control(&c, "seek", Some(f))),
        Cmd::Vol { level } => parse_vol(&c, &level).and_then(|f| op_control(&c, "volume", Some(f))),
        Cmd::Library { sort, order, limit, artist, genre, shorter_than, longer_than } => op_songs(
            &c,
            json!({ "sort": sort, "order": order, "limit": limit, "artist": artist, "genre": genre, "shorterThan": shorter_than, "longerThan": longer_than }),
        ),
        Cmd::Sql { query } => op_query(&c, &query.join(" ")),
        Cmd::History { limit } => op_history(&c, limit),
        Cmd::Diag { limit, since, tag, flush } => op_diag(&c, limit, since, &tag, flush),
        Cmd::Pick(a) => op_picks(&c, &a),
        Cmd::Diary(a) => op_diary(&c, &a),
        Cmd::Rules(a) => op_rules(&c, &a.action, &a.target.join(" ")),
        Cmd::Add { id } => op_library(&c, "add", id.as_deref().unwrap_or("")),
        Cmd::Love { id } => op_library(&c, "favorite", id.as_deref().unwrap_or("")),
        Cmd::Unlove { id } => op_library(&c, "unfavorite", id.as_deref().unwrap_or("")),
        Cmd::Later { id } => op_later(&c, id.as_deref().unwrap_or("")),
        Cmd::Playlist(p) => op_playlist(
            &c,
            match p {
                PlaylistCmd::Show { playlist } => json!({ "action": "show", "playlist": playlist }),
                PlaylistCmd::Create { name } => json!({ "action": "create", "value": name }),
                PlaylistCmd::Add { playlist, id } => json!({ "action": "add", "playlist": playlist, "id": id }),
                PlaylistCmd::Remove { playlist, row } => json!({ "action": "remove", "playlist": playlist, "index": row }),
                PlaylistCmd::Move { playlist, row, to } => json!({ "action": "move", "playlist": playlist, "index": row, "to": to }),
                PlaylistCmd::Rename { playlist, name } => json!({ "action": "rename", "playlist": playlist, "value": name }),
                PlaylistCmd::Delete { playlist } => json!({ "action": "delete", "playlist": playlist }),
                // A relative file path means nothing to the app's working directory: send it absolute.
                PlaylistCmd::Cover { playlist, source } => {
                    let src = if source == "none" || source == "current" || is_id(&source) {
                        source
                    } else {
                        std::fs::canonicalize(&source).map(|p| p.display().to_string().trim_start_matches(r"\\?\").to_string()).unwrap_or(source)
                    };
                    json!({ "action": "cover", "playlist": playlist, "value": src })
                }
                PlaylistCmd::Export { playlist } => json!({ "action": "export", "playlist": playlist }),
                PlaylistCmd::NewCopy { playlist } => json!({ "action": "new_copy", "playlist": playlist }),
                PlaylistCmd::GetSongs { playlist } => json!({ "action": "get_songs", "playlist": playlist }),
                PlaylistCmd::Import { playlist } => json!({ "action": "import", "playlist": playlist }),
                PlaylistCmd::File { playlist, folder } => json!({ "action": "folder", "playlist": playlist, "value": folder }),
            },
        ),
        Cmd::Folder(f) => match f {
            FolderCmd::List => op_folder(&c, "list", "", ""),
            FolderCmd::Create { name } => op_folder(&c, "create", &name, ""),
            FolderCmd::Rename { name, new_name } => op_folder(&c, "rename", &name, &new_name),
            FolderCmd::Delete { name } => op_folder(&c, "delete", &name, ""),
        },
        Cmd::Update { action } => match action.unwrap_or(UpdateCmd::Status) {
            UpdateCmd::Status => op_update(&c, "status", ""),
            UpdateCmd::Check => op_update(&c, "check", ""),
            UpdateCmd::Install => op_update(&c, "install", ""),
            UpdateCmd::Versions => op_update(&c, "rollback", ""),
            UpdateCmd::Rollback { version } => op_update(&c, "rollback", &version),
            UpdateCmd::Mode { mode } => op_update(&c, "mode", &mode),
            UpdateCmd::Skip { version } => op_update(&c, "skip", &version),
        },
        Cmd::Settings { action } => match action.unwrap_or(SettingsCmd::List { section: vec![] }) {
            SettingsCmd::List { section } => op_settings(&c, "list", "", "", &section.join(" ")),
            SettingsCmd::Get { key } => op_settings(&c, "get", &key, "", ""),
            SettingsCmd::Set { key, value } => op_settings(&c, "set", &key, &value.join(" "), ""),
        },
        Cmd::Grow { target, dir } => op_grow(&c, target.as_deref().unwrap_or("state"), dir.as_deref()),
        Cmd::Go { target } => op_go(&c, &target.join(" ")),
        Cmd::Mcp { .. } => unreachable!(),
        #[cfg(feature = "beta")]
        Cmd::Pull => c.post("/beta/pull", json!({})).map(|v| ("Pulling from the full DeetsMusic. The beta restarts to take the copy.".to_string(), v)),
    };
    match res {
        Ok((text, v)) => {
            if cli.json {
                println!("{}", serde_json::to_string_pretty(&v).unwrap_or_default());
            } else {
                println!("{text}");
            }
        }
        Err(f) => {
            if cli.json {
                println!("{}", json!({ "error": f.message, "status": f.status }));
            } else {
                eprintln!("{}", f.message);
            }
            std::process::exit(f.exit_code());
        }
    }
}
