//! Usage counts (docs/features/USAGE-COUNTS.md): the week's health counts and the one send.
//!
//! The front end (`src/usage.ts`) decides WHEN a report leaves: the off switch, the notice gate
//! and the random moments. This file holds what only Rust can see, and does every send:
//! - **The health counts** (§3.3): WARN and ERROR lines by area (`log.rs` calls `note_log`),
//!   panics (the panic hook's `panic:` line), freezes (`watchdog.rs`), database write failures
//!   (`dbhealth.rs`), Apple calls by group and status class and the 429 back-off arms
//!   (`apple_calls.rs`). Counts only: the text of a line never leaves the PC.
//! - **The week file** `usage-week.json`, beside the log: this ISO week's counts so far, and the
//!   last finished week's, waiting to be sent. Folded in at each hourly Apple calls line, at
//!   quit, and when the front end asks. A week not sent before the next one ends is dropped.
//! - **The send** (`usage_send`): from Rust, so no browser header or cookie rides along (§2
//!   rule 12). Rust sets `channel` and `v` itself. A debug build sends only to a local worker
//!   (`DEETS_USAGE_BASE`, a `wrangler dev` session) and to nothing without one (§1.7).
//! - **The library size** (§19): the health and applied reports carry the library's song count,
//!   rounded up to 100 here, so the exact count never leaves the PC.

use crate::lock::LockExt;
use tauri::Manager;
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use std::path::PathBuf;
use std::sync::Mutex;
use std::time::Duration;

const BASE: &str = "https://support.deets.solutions";
const FILE: &str = "usage-week.json";
const SEND_TIMEOUT: Duration = Duration::from_secs(15);
/// A report body from the front end is a few kB at most (the settings report); the worker
/// takes 16 kB.
const BODY_MAX: usize = 12 * 1024;
/// Apple's limit of songs in a library; the worker takes nothing above it.
const LIBRARY_MAX: u64 = 100_000;

/// The library's song count rounded up to the next 100 (his call, 2026-11-01): 3,895 → 3900.
fn library_rounded(n: u64) -> u64 {
    n.div_ceil(100).saturating_mul(100).min(LIBRARY_MAX)
}

/// The rounded count from the database, or None before the first library pass. Blocking.
fn library_now(app: &tauri::AppHandle) -> Option<u64> {
    let db = app.try_state::<crate::library::Db>()?;
    let total = crate::library::library_songs_total(&db.lock());
    total.map(library_rounded)
}

/// Put the library field on a report, or take it off: the size is Rust's to say.
fn with_library(v: &mut serde_json::Value, library: Option<u64>) {
    if let serde_json::Value::Object(map) = v {
        match library {
            Some(n) => map.insert("library".into(), n.into()),
            None => map.remove("library"),
        };
    }
}

/// The log areas sent by name: the word before the first `:` of a WARN or ERROR line, as the
/// code writes them on 2026-10-13. Any other area is counted as `other`. The worker takes any
/// short lowercase name, so a new area here needs no worker deploy.
const AREAS: &[&str] = &[
    "apple", "app", "audio-out", "autostart", "bridge", "db", "dev", "enrich", "friends",
    "gpu", "launch", "lastfm", "library", "playlists", "report", "rooms", "settings", "sign-in",
    "smtc", "sotd", "token", "ui", "update", "usage", "watchdog", "web", "webview",
];

/// A front-end line (`fe: player:stall {…}`) counts under `fe-` and its tag's family, so a week's
/// report says which part of the window failed: one `fe` bucket held every window error, MusicKit's
/// console errors and the error toasts at once (13 of 14 installs, week 2026-W43, and nothing to
/// tell them apart). A family not listed is `fe-other`. Each name is at most 16 characters, the
/// worker's limit.
const FE_FAMILIES: &[&str] = &[
    "account", "airplay", "apple", "boot", "console", "fetchwrap", "files", "filter", "friends",
    "lastfm", "library", "license", "net", "onboarding", "player", "playlist", "room", "rule",
    "settings", "sleep", "sound", "toast", "update", "usage", "web", "window",
];

/// The area of a front-end line's text after `fe:`.
fn fe_area(rest: &str) -> String {
    let family = rest.trim_start().split(|ch: char| ch == ':' || ch == ' ' || ch == '{').next().unwrap_or("");
    match FE_FAMILIES.iter().find(|f| **f == family) {
        Some(f) => format!("fe-{f}"),
        None => "fe-other".to_string(),
    }
}

const GROUPS: [&str; 6] = crate::apple_calls::GROUPS;
const CLASSES: [&str; 8] = crate::apple_calls::CLASSES;

/// One stretch of counts: since the last fold (in memory), or a whole week (in the file).
#[derive(Default, Clone, Serialize, Deserialize)]
#[serde(default)]
struct Counts {
    error: BTreeMap<String, u64>,
    warn: BTreeMap<String, u64>,
    panics: u64,
    freezes: u64,
    db_write_fails: u64,
    backoff_arms: u64,
    /// GROUPS × CLASSES, as `apple_calls.rs` keeps them.
    apple: Vec<Vec<u64>>,
    /// ERROR lines by fingerprint (§16): the window's `fp` field, or a panic's file and line.
    errors: BTreeMap<String, u64>,
    /// The library syncs (§20).
    sync: Syncs,
    /// The bridge calls an AI app or the terminal made, by route (§21): "queue-edit".
    agent: BTreeMap<String, u64>,
}

/// The bridge routes counted by name (bridge.rs `AGENT_ROUTES` and `/search`); the worker takes
/// the same words.
const AGENT_NAMES: &[&str] = &[
    "airplay", "command", "diag", "diary", "folder", "go", "grow", "history", "library", "picks", "play",
    "playlist", "playlists", "query", "queue", "queue-edit", "rules", "search", "settings", "songs",
    "stations", "tracks", "update",
];

/// One bridge call from an AI app or the terminal (bridge.rs, §21). A route off the list is not counted.
pub fn note_agent(path: &str) {
    let name = path.trim_start_matches('/').replace('/', "-");
    if AGENT_NAMES.contains(&name.as_str()) {
        with_now(|c| *c.agent.entry(name).or_default() += 1);
    }
}

/// The library syncs of a stretch (USAGE-COUNTS.md §20): how many of each kind finished, and
/// their time from the start to the songs on screen. A sync that failed is not here.
#[derive(Default, Clone, Serialize, Deserialize)]
#[serde(default)]
struct Syncs {
    full: u64,
    full_ms: u64,
    /// The songs of the full syncs, for the time per 1,000 songs.
    full_songs: u64,
    quick: u64,
    quick_ms: u64,
    /// A quick sync that could not account for Apple's count, then the full sync after it.
    fallback: u64,
    fallback_ms: u64,
}

/// Which library sync finished (library.rs `library_sync_run`).
pub enum SyncKind {
    Full,
    Quick,
    Fallback,
}

/// The longest sync time sent; a longer one is sent as this.
const SYNC_MS_MAX: u64 = 600_000;

/// A time in ms rounded up to the next 100 ms, at most SYNC_MS_MAX: 13,283 → 13,300.
fn ms_rounded(ms: u64) -> u64 {
    ms.div_ceil(100).saturating_mul(100).min(SYNC_MS_MAX)
}

impl Syncs {
    fn add(&mut self, o: &Syncs) {
        self.full += o.full;
        self.full_ms += o.full_ms;
        self.full_songs += o.full_songs;
        self.quick += o.quick;
        self.quick_ms += o.quick_ms;
        self.fallback += o.fallback;
        self.fallback_ms += o.fallback_ms;
    }

    /// Each kind's count and average time, and the full syncs' time per 1,000 songs; None when
    /// no sync finished. Times rounded up to 100 ms.
    fn report(&self) -> Option<serde_json::Value> {
        let kind = |n: u64, ms: u64| (n > 0).then(|| serde_json::json!({ "n": n, "ms": ms_rounded(ms / n) }));
        let mut out = serde_json::Map::new();
        for (name, v) in [("full", kind(self.full, self.full_ms)), ("quick", kind(self.quick, self.quick_ms)), ("fallback", kind(self.fallback, self.fallback_ms))] {
            if let Some(v) = v {
                out.insert(name.into(), v);
            }
        }
        if self.full_songs > 0 {
            out.insert("per1k".into(), ms_rounded(self.full_ms.saturating_mul(1000) / self.full_songs).into());
        }
        (!out.is_empty()).then_some(serde_json::Value::Object(out))
    }
}

/// A library sync finished, its songs on screen (§20). `songs`: Apple's count, for a full sync.
pub fn note_sync(kind: SyncKind, ms: u64, songs: u32) {
    with_now(|c| match kind {
        SyncKind::Full => {
            c.sync.full += 1;
            c.sync.full_ms += ms;
            c.sync.full_songs += songs as u64;
        }
        SyncKind::Quick => {
            c.sync.quick += 1;
            c.sync.quick_ms += ms;
        }
        SyncKind::Fallback => {
            c.sync.fallback += 1;
            c.sync.fallback_ms += ms;
        }
    });
}

impl Counts {
    fn add(&mut self, o: &Counts) {
        for (k, v) in &o.error {
            *self.error.entry(k.clone()).or_default() += v;
        }
        for (k, v) in &o.warn {
            *self.warn.entry(k.clone()).or_default() += v;
        }
        for (k, v) in &o.errors {
            note_fp(&mut self.errors, k, *v);
        }
        self.panics += o.panics;
        self.freezes += o.freezes;
        self.db_write_fails += o.db_write_fails;
        self.backoff_arms += o.backoff_arms;
        self.sync.add(&o.sync);
        for (k, v) in &o.agent {
            *self.agent.entry(k.clone()).or_default() += v;
        }
        self.apple_table();
        for (g, row) in o.apple.iter().enumerate().take(GROUPS.len()) {
            for (c, v) in row.iter().enumerate().take(CLASSES.len()) {
                self.apple[g][c] += v;
            }
        }
    }

    /// The table at its full size, whatever an older file held.
    fn apple_table(&mut self) {
        self.apple.resize(GROUPS.len(), Vec::new());
        for row in &mut self.apple {
            row.resize(CLASSES.len(), 0);
        }
    }

    /// The report as the worker takes it (USAGE-COUNTS.md §3.3), without `channel`. `v` is the
    /// version these counts ran under, never the version that sends them (§3.3a).
    fn report(&self, week: &str, v: &str) -> serde_json::Value {
        let mut apple = serde_json::Map::new();
        for (g, row) in self.apple.iter().enumerate().take(GROUPS.len()) {
            let mut classes = serde_json::Map::new();
            for (c, v) in row.iter().enumerate().take(CLASSES.len()) {
                if *v > 0 {
                    classes.insert(CLASSES[c].into(), (*v).into());
                }
            }
            if !classes.is_empty() {
                apple.insert(GROUPS[g].into(), classes.into());
            }
        }
        let mut out = serde_json::json!({
            "v": v,
            "week": week,
            "log": { "error": self.error, "warn": self.warn },
            "panics": self.panics,
            "freezes": self.freezes,
            "dbWriteFails": self.db_write_fails,
            "apple": apple,
            "backoffArms": self.backoff_arms,
            "errors": self.errors,
        });
        if let Some(sync) = self.sync.report() {
            out["sync"] = sync;
        }
        if !self.agent.is_empty() {
            out["agent"] = serde_json::json!(self.agent);
        }
        out
    }
}

/// A week's counts, one entry per version that ran in it (§3.3a, his call 2026-11-23): an event
/// counts under the version that was running when it happened. The version that ran last is
/// the last entry.
type Runs = Vec<(String, Counts)>;

/// Add `fresh` to `v`'s entry and make it the last: it is the version running now.
fn add_run(runs: &mut Runs, v: &str, fresh: &Counts) {
    let mut c = match runs.iter().position(|(rv, _)| rv == v) {
        Some(i) => runs.remove(i).1,
        None => Counts::default(),
    };
    c.add(fresh);
    runs.push((v.to_string(), c));
}

/// The week file.
#[derive(Default, Serialize, Deserialize)]
#[serde(default)]
struct WeekFile {
    /// The ISO week `runs` belongs to, "2026-W42".
    week: String,
    runs: Runs,
    /// The last finished week and its runs, until each is sent. A run leaves once the worker
    /// has its report.
    waiting: Option<(String, Runs)>,
    /// A file from before 2026-11-23: one stretch with no version. Read once, then filed under
    /// the running version (that build's own label for it), and never written again.
    #[serde(skip_serializing)]
    counts: Option<Counts>,
    #[serde(skip_serializing)]
    pending: Option<(String, Counts)>,
}

impl WeekFile {
    /// File an old file's stretches under `running` (see `counts`).
    fn upgrade(&mut self, running: &str) {
        if let Some(c) = self.counts.take() {
            if !self.week.is_empty() {
                add_run(&mut self.runs, running, &c);
            }
        }
        if let Some((week, c)) = self.pending.take() {
            if self.waiting.is_none() {
                self.waiting = Some((week, vec![(running.to_string(), c)]));
            }
        }
    }

    /// Fold `fresh` (counted by `running`) in at `week`, rolling a finished week into `waiting`
    /// (a week still waiting from before is dropped: never queued past its own week). `running`
    /// gets an entry even with nothing counted, so the week shows it ran.
    fn fold_in(&mut self, week: String, running: &str, fresh: &Counts) {
        if self.week != week {
            if !self.week.is_empty() {
                self.waiting = Some((std::mem::take(&mut self.week), std::mem::take(&mut self.runs)));
            }
            self.week = week;
            self.runs.clear();
        }
        add_run(&mut self.runs, running, fresh);
    }
}

/// One report per run of a week, in run order. Only the last carries the library size: it is
/// one install's size, and a second report would count it twice (§19).
fn week_reports(week: &str, runs: &Runs, library: Option<u64>) -> Vec<(String, serde_json::Value)> {
    let last = runs.len().saturating_sub(1);
    runs.iter()
        .enumerate()
        .map(|(i, (v, c))| {
            let mut r = c.report(week, v);
            with_library(&mut r, if i == last { library } else { None });
            (v.clone(), r)
        })
        .collect()
}

/// The key of one version's report: the front end's random key for the week (§12.9 A4), hashed
/// with the version, so each report has its own key and a retry sends the same one again.
fn run_key(key: &str, v: &str) -> String {
    use base64::Engine;
    use sha2::{Digest, Sha256};
    let digest = Sha256::digest(format!("{key}|{v}").as_bytes());
    base64::engine::general_purpose::URL_SAFE_NO_PAD.encode(&digest[..16])
}

/// Counts since the last fold into the file.
static NOW: Mutex<Option<Counts>> = Mutex::new(None);
use std::sync::atomic::{AtomicBool, AtomicUsize, Ordering};
static COLLECT: AtomicBool = AtomicBool::new(true);
static GENERATION: AtomicUsize = AtomicUsize::new(0);

/// Invalidate sends before waiting on disk. The page serializes re-enabling after this command.
#[tauri::command]
pub async fn usage_consent(enabled: bool) -> Result<(), String> {
    GENERATION.fetch_add(1, Ordering::SeqCst);
    COLLECT.store(enabled, Ordering::SeqCst);
    if enabled { return Ok(()); }
    tauri::async_runtime::spawn_blocking(|| {
        let _one = FOLD.lock_or_recover();
        *NOW.lock_or_recover() = None;
        let path = path().ok_or("usage path unavailable")?;
        crate::safe_file::write_atomic(&path, b"{}").map_err(|e| e.to_string())
    }).await.map_err(|e| e.to_string())?
}
/// One fold at a time: the hourly line, quit and a front-end read may meet.
static FOLD: Mutex<()> = Mutex::new(());

fn with_now(f: impl FnOnce(&mut Counts)) {
    // Not lock_or_recover: its first-poisoning line is a WARN, which comes back here.
    let mut g = match NOW.lock() {
        Ok(g) => g,
        Err(p) => p.into_inner(),
    };
    if COLLECT.load(Ordering::SeqCst) {
        f(g.get_or_insert_with(Counts::default));
    }
}

/// A WARN or ERROR line (log.rs `write`). `level` is "WARN " or "ERROR".
pub fn note_log(level: &str, msg: &str) {
    let (word, rest) = msg.split_once(':').unwrap_or(("", ""));
    with_now(|c| {
        if word == "panic" {
            c.panics += 1;
            if let Some(fp) = panic_fp(rest) {
                note_fp(&mut c.errors, &fp, 1);
            }
            return;
        }
        let area = log_area(word, rest);
        let error = level.starts_with("ERROR");
        if error && word == "fe" {
            if let Some(fp) = fe_fp(rest) {
                note_fp(&mut c.errors, fp, 1);
            }
        }
        let map = if error { &mut c.error } else { &mut c.warn };
        *map.entry(area).or_default() += 1;
    });
}

// ── Error fingerprints (§16, his call 1A, 2026-10-30) ───────────────────────────
// What broke and where in the code, never a message: `src/error-fp.ts` makes the window's
// (`window.TypeError@main.js:2:4439`), and a panic's is its source file and line. The worker
// holds them to the same characters.

/// At most this many fingerprints a week; any more count as `other`.
const MAX_FPS: usize = 30;

fn fp_ok(fp: &str) -> bool {
    let Some((head, place)) = fp.split_once('@') else { return false };
    let Some((family, name)) = head.split_once('.') else { return false };
    let part = |s: &str| !s.is_empty() && s.len() <= 48 && s.chars().all(|ch| ch.is_ascii_alphanumeric() || "_.:-".contains(ch));
    let (at, via) = place.split_once('<').map_or((place, None), |(a, v)| (a, Some(v)));
    !family.is_empty()
        && family.chars().all(|ch| ch.is_ascii_lowercase())
        && name.len() <= 24
        && name.chars().next().is_some_and(|ch| ch.is_ascii_alphabetic())
        && name.chars().all(|ch| ch.is_ascii_alphanumeric())
        && part(at)
        && via.is_none_or(part)
}

fn note_fp(map: &mut BTreeMap<String, u64>, fp: &str, n: u64) {
    let key = if map.contains_key(fp) || map.len() < MAX_FPS { fp } else { "other" };
    *map.entry(key.to_string()).or_default() += n;
}

/// The `"fp":"…"` field of a front-end ERROR line, when it passes the rule.
fn fe_fp(rest: &str) -> Option<&str> {
    let start = rest.find("\"fp\":\"")? + 6;
    let len = rest[start..].find('"')?;
    let fp = &rest[start..start + len];
    fp_ok(fp).then_some(fp)
}

/// A panic line's place (`… at src\usage.rs:140`) as `rust.panic@usage.rs:140`: the file name
/// only, so no folder of the machine that built it.
fn panic_fp(rest: &str) -> Option<String> {
    let at = rest.rsplit_once(" at ")?.1.trim();
    let (path, line) = at.rsplit_once(':')?;
    let file = path.rsplit(['/', '\\']).next()?;
    let fp = format!("rust.panic@{file}:{line}");
    fp_ok(&fp).then_some(fp)
}

/// The area a line counts under: `word` before its first `:`, `rest` after it.
fn log_area(word: &str, rest: &str) -> String {
    if word == "fe" {
        return fe_area(rest);
    }
    // A CSP block is its own area per directive, `csp-connect-src` (CSP.md §9, his call C1).
    let csp = word.strip_prefix("csp-").filter(|d| *d == "other" || crate::csp::DIRECTIVES.contains(d)).map(|_| word);
    csp.or_else(|| AREAS.iter().find(|a| **a == word).copied()).unwrap_or("other").to_string()
}

/// The window stopped answering (watchdog.rs). `place` is the command in flight, `none`, or
/// `wake`: app code or a fixed word, never a message. It goes in the weekly report as
/// `freeze.Stuck@<place>` (USAGE-COUNTS.md §16a), because the line that names it stays on the PC.
pub fn note_freeze(place: &str) {
    with_now(|c| {
        c.freezes += 1;
        let fp = format!("freeze.Stuck@{place}");
        if fp_ok(&fp) {
            note_fp(&mut c.errors, &fp, 1);
        }
    });
}

/// The window answered again. `lasted` is one of watchdog.rs's fixed words. A Stuck with no
/// Lasted is a window that never came back before the app was closed.
pub fn note_freeze_end(lasted: &str, place: &str) {
    let fp = format!("freeze.{lasted}@{place}");
    if fp_ok(&fp) {
        with_now(|c| note_fp(&mut c.errors, &fp, 1));
    }
}

/// A database write failed (dbhealth.rs).
pub fn note_db_fail() {
    with_now(|c| c.db_write_fails += 1);
}

/// The 429 back-off armed (apple_calls.rs).
pub fn note_backoff() {
    with_now(|c| c.backoff_arms += 1);
}

/// One Apple reply, by its group and status class indexes (apple_calls.rs `count`).
pub fn note_apple(group: usize, class: usize) {
    with_now(|c| {
        c.apple_table();
        if let Some(cell) = c.apple.get_mut(group).and_then(|r| r.get_mut(class)) {
            *cell += 1;
        }
    });
}

fn iso_week(at: chrono::DateTime<chrono::Utc>) -> String {
    use chrono::Datelike;
    let w = at.iso_week();
    format!("{}-W{:02}", w.year(), w.week())
}

fn path() -> Option<PathBuf> {
    crate::log::path().and_then(|p| p.parent()).map(|d| d.join(FILE))
}

fn read(path: &PathBuf) -> WeekFile {
    let mut file: WeekFile =
        std::fs::read_to_string(path).map(|t| crate::safe_file::parse_lenient::<WeekFile>(&t).value).unwrap_or_default();
    file.upgrade(RUNNING);
    file
}

/// The version this process runs: every count it makes is this version's.
const RUNNING: &str = env!("CARGO_PKG_VERSION");

/// Fold the counts since the last fold into the week file, under the running version
/// (`WeekFile::fold_in`). Blocking file work: call it from a background thread or `spawn_blocking`.
pub fn fold() {
    let _one = FOLD.lock_or_recover();
    if !COLLECT.load(Ordering::SeqCst) { return; }
    let Some(path) = path() else { return };
    let fresh = {
        let mut g = match NOW.lock() {
            Ok(g) => g,
            Err(p) => p.into_inner(),
        };
        g.take().unwrap_or_default()
    };
    let mut file = read(&path);
    file.fold_in(iso_week(chrono::Utc::now()), RUNNING, &fresh);
    if let Ok(bytes) = serde_json::to_vec(&file) {
        if let Err(e) = crate::safe_file::write_atomic(&path, &bytes) {
            crate::log::info(&format!("usage week file not written: {e}"));
        }
    }
}

/// `live`, `beta` or `dev`, from the build itself: the page's DEV flag is false under
/// `dev:built`, and that run must never count as a live user (§2 rule 11). `owner` on the
/// owner's own PCs (§12.9 A6): the user environment variable `DEETS_USAGE_OWNER=1` (set once
/// with `setx`), so his installs and his test installs stay out of `live` and still reach the
/// admin page under their own channel. It names nothing about him.
fn channel() -> &'static str {
    if std::env::var("DEETS_USAGE_OWNER").is_ok_and(|v| v.trim() == "1") {
        "owner"
    } else if cfg!(debug_assertions) {
        "dev"
    } else if crate::beta::is_beta() {
        "beta"
    } else {
        "live"
    }
}

/// Where a report goes: the worker in a release build; in a debug build only a local worker
/// named by `DEETS_USAGE_BASE`, else nowhere.
fn base() -> Option<String> {
    if cfg!(debug_assertions) {
        let v = std::env::var("DEETS_USAGE_BASE").unwrap_or_default();
        let v = v.trim().trim_end_matches('/');
        return (!v.is_empty()).then(|| v.to_string());
    }
    Some(BASE.to_string())
}

/// What the health reports hold: the last finished week (sent next), and this week so far, each
/// as `{ week, reports }` with one report per version that ran (§3.3a). Settings › About ›
/// *Show what is sent* shows both.
#[tauri::command]
pub async fn usage_health(app: tauri::AppHandle) -> Result<serde_json::Value, String> {
    tauri::async_runtime::spawn_blocking(move || {
        fold();
        let file = path().map(|p| read(&p)).unwrap_or_default();
        let library = library_now(&app);
        let week = |w: &str, runs: &Runs| {
            let reports: Vec<serde_json::Value> = week_reports(w, runs, library)
                .into_iter()
                .map(|(_, mut r)| {
                    r["channel"] = channel().into();
                    r
                })
                .collect();
            serde_json::json!({ "week": w, "reports": reports })
        };
        serde_json::json!({
            "pending": file.waiting.as_ref().map(|(w, runs)| week(w, runs)),
            "current": week(&file.week, &file.runs),
            "channel": channel(),
            "sends": base().is_some(),
            "library": library,
        })
    })
    .await
    .map_err(|e| e.to_string())
}

/// Send one report. `day`, `settings`, `downloaded` and `applied` come from the front end
/// (Rust sets `channel`, `v` on the day count, `from` on a download and `to` on an applied
/// update: the running version is Rust's to say); `health` is the waiting week from the file,
/// one report per version that ran in it, each with the front end's `day` and its own key made
/// from the front end's `key`; each run leaves the file once the worker has its report. The
/// two update kinds go to `/usage/update` (USAGE-COUNTS.md §12.2). `Ok(false)`: nothing to
/// send, or no worker for this build.
#[tauri::command]
pub async fn usage_send(kind: String, body: Option<serde_json::Value>, app: tauri::AppHandle) -> Result<bool, String> {
    let generation = GENERATION.load(Ordering::SeqCst);
    let allowed = || COLLECT.load(Ordering::SeqCst) && GENERATION.load(Ordering::SeqCst) == generation;
    if !allowed() { return Ok(false); }
    let Some(base) = base() else {
        crate::log::info(&format!("usage: {kind} not sent: a dev build sends only to DEETS_USAGE_BASE"));
        return Ok(false);
    };
    let running = RUNNING;
    let object = |body: Option<serde_json::Value>| match body {
        Some(serde_json::Value::Object(map)) => Ok(serde_json::Value::Object(map)),
        _ => Err(String::from("usage: the report is not an object")),
    };
    // The reports to send, each with the version of its health run (None for the other kinds).
    let (bodies, health_week, route): (Vec<(serde_json::Value, Option<String>)>, Option<String>, &str) = match kind.as_str() {
        "day" | "settings" => {
            let mut v = object(body)?;
            if kind == "day" {
                v["v"] = running.into();
            }
            (vec![(v, None)], None, kind.as_str())
        }
        "downloaded" | "applied" => {
            let mut v = object(body)?;
            v["event"] = kind.as_str().into();
            v[if kind == "downloaded" { "from" } else { "to" }] = running.into();
            // The applied report carries the size; the downloaded report never (§19).
            let library = if kind == "applied" {
                let app = app.clone();
                tauri::async_runtime::spawn_blocking(move || library_now(&app)).await.map_err(|e| e.to_string())?
            } else {
                None
            };
            with_library(&mut v, library);
            (vec![(v, None)], None, "update")
        }
        "health" => {
            let app = app.clone();
            let (waiting, library) = tauri::async_runtime::spawn_blocking(move || {
                fold();
                (path().map(|p| read(&p)).and_then(|f| f.waiting), library_now(&app))
            })
            .await
            .map_err(|e| e.to_string())?;
            let Some((week, runs)) = waiting.filter(|(_, runs)| !runs.is_empty()) else { return Ok(false) };
            // The front end's day and key (§12.9 A3, A4); nothing else of its body is taken.
            // Each version's report gets its own key, made from the front end's (`run_key`).
            let extra = match body {
                Some(serde_json::Value::Object(m)) => m,
                _ => serde_json::Map::new(),
            };
            let day = extra.get("day").filter(|v| v.is_string()).cloned();
            let key = extra.get("key").and_then(|v| v.as_str()).map(str::to_string);
            let reports = week_reports(&week, &runs, library)
                .into_iter()
                .map(|(v, mut r)| {
                    if let Some(day) = &day {
                        r["day"] = day.clone();
                    }
                    if let Some(key) = &key {
                        r["key"] = run_key(key, &v).into();
                    }
                    (r, Some(v))
                })
                .collect();
            (reports, Some(week), "health")
        }
        _ => return Err(format!("usage: no report kind {kind:?}")),
    };

    let client = reqwest::Client::builder()
        .timeout(SEND_TIMEOUT)
        .user_agent(format!("DeetsMusic/{}", env!("CARGO_PKG_VERSION")))
        .build()
        .map_err(|e| e.to_string())?;
    // One report at a time. A health run leaves the file once the worker has it, so a retry
    // after a failure sends only the runs still waiting, each with the same key as before.
    for (mut body, run) in bodies {
        body["channel"] = channel().into();
        let text = body.to_string();
        if text.len() > BODY_MAX {
            return Err(format!("usage: the {kind} report is too large ({} bytes)", text.len()));
        }
        let mut req = client.post(format!("{base}/usage/{route}")).header("Content-Type", "application/json");
        if let Some(key) = crate::apple::build_key() {
            req = req.header(crate::apple::BUILD_HEADER, key);
        }
        if !allowed() { return Ok(false); }
        let response = req.body(text).send().await.map_err(|e| format!("usage: {kind} not sent: {e}"))?;
        if !allowed() { return Ok(false); }
        let status = response.status();
        if status.is_success() && route == "day" {
            if let Some(header) = response.headers().get("X-Deets-Lastfm-Reads") {
                let value = serde_json::from_slice(header.as_bytes()).unwrap_or_default();
                crate::lastfm::configure_reads(&value);
            }
        }
        if !status.is_success() {
            return Err(format!("usage: {kind} not sent: the worker answered {}", status.as_u16()));
        }
        if let (Some(week), Some(v)) = (health_week.clone(), run.clone()) {
            tauri::async_runtime::spawn_blocking(move || {
                let _one = FOLD.lock_or_recover();
                let Some(path) = path() else { return };
                let mut file = read(&path);
                let Some((w, runs)) = file.waiting.as_mut() else { return };
                if *w != week {
                    return;
                }
                runs.retain(|(rv, _)| *rv != v);
                if runs.is_empty() {
                    file.waiting = None;
                }
                if let Ok(bytes) = serde_json::to_vec(&file) {
                    let _ = crate::safe_file::write_atomic(&path, &bytes);
                }
            })
            .await
            .map_err(|e| e.to_string())?;
        }
        match &run {
            Some(v) => crate::log::info(&format!("usage: {kind} sent for {v} ({})", channel())),
            None => crate::log::info(&format!("usage: {kind} sent ({})", channel())),
        }
    }
    Ok(true)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn iso_week_names_the_thursday_year() {
        use chrono::TimeZone;
        assert_eq!(iso_week(chrono::Utc.with_ymd_and_hms(2026, 10, 13, 12, 0, 0).unwrap()), "2026-W42");
        assert_eq!(iso_week(chrono::Utc.with_ymd_and_hms(2027, 1, 1, 0, 0, 0).unwrap()), "2026-W53");
    }

    #[test]
    fn a_report_carries_counts_never_text() {
        let mut c = Counts::default();
        c.apple_table();
        c.apple[0][0] = 820;
        c.error.insert("lastfm".into(), 3);
        c.freezes = 1;
        let r = c.report("2026-W41", "1.5.1");
        assert_eq!(r["apple"]["library"]["2xx"], 820);
        assert!(r["apple"].get("catalog").is_none(), "a group with no call is left out");
        assert_eq!(r["log"]["error"]["lastfm"], 3);
        assert_eq!(r["week"], "2026-W41");
        assert_eq!(r["freezes"], 1);
    }

    #[test]
    fn a_freeze_says_where_in_the_workers_shape_2026_11_09() {
        for fp in ["freeze.Stuck@none", "freeze.Stuck@wake", "freeze.Stuck@presence_set", "freeze.LastedOver60s@plugin:event.listen"] {
            assert!(fp_ok(fp), "{fp}");
        }
    }

    #[test]
    fn a_front_end_line_counts_by_its_family_2026_10_30() {
        assert_eq!(log_area("fe", " window:unhandledrejection {\"reason\":\"x\"}"), "fe-window");
        assert_eq!(log_area("fe", " toast {\"text\":\"x\"}"), "fe-toast");
        assert_eq!(log_area("fe", " sound:clockSlip {}"), "fe-sound");
        assert_eq!(log_area("fe", " rulezPlaylist:fail {}"), "fe-other", "a family not listed");
        assert_eq!(log_area("lastfm", " scrobble failed"), "lastfm");
        assert_eq!(log_area("nope", ""), "other");
        // Every name fits the worker's area rule: lowercase, at most 16 characters.
        for f in FE_FAMILIES {
            let a = format!("fe-{f}");
            assert!(a.len() <= 16 && a.chars().all(|ch| ch.is_ascii_lowercase() || ch == '-'), "{a}");
        }
    }

    #[test]
    fn an_error_counts_by_its_fingerprint_never_its_text_2026_10_30() {
        let line = r#" window:unhandledrejection {"reason":"Failed to fetch","at":"x","fp":"rejection.TypeError@main.js:2:4439<musickit.js:28:6351"}"#;
        assert_eq!(fe_fp(line), Some("rejection.TypeError@main.js:2:4439<musickit.js:28:6351"));
        assert_eq!(fe_fp(r#" toast {"text":"x"}"#), None, "no fp field");
        assert_eq!(fe_fp(r#" window:error {"fp":"window.Type Error@main.js:1:1"}"#), None, "a space fails the rule");
        assert_eq!(fe_fp(r#" window:error {"fp":"window.Error@C:\\Users\\x"}"#), None, "a path fails the rule");
        assert_eq!(
            panic_fp(r" called `Option::unwrap()` on a `None` value at src\usage.rs:140").as_deref(),
            Some("rust.panic@usage.rs:140"),
        );
        let mut m = BTreeMap::new();
        for k in 0..MAX_FPS + 5 {
            note_fp(&mut m, &format!("window.Error@main.js:{k}:1"), 1);
        }
        assert_eq!(m.len(), MAX_FPS + 1, "past the cap, one `other`");
        assert_eq!(m["other"], 5);
        let mut c = Counts::default();
        c.errors.insert("window.Error@main.js:1:1".into(), 2);
        assert_eq!(c.report("2026-W44", "1.5.1")["errors"]["window.Error@main.js:1:1"], 2);
    }

    #[test]
    fn the_library_size_rounds_up_to_100_2026_11_01() {
        assert_eq!(library_rounded(0), 0);
        assert_eq!(library_rounded(1), 100);
        assert_eq!(library_rounded(100), 100);
        assert_eq!(library_rounded(101), 200);
        assert_eq!(library_rounded(3895), 3900);
        assert_eq!(library_rounded(250_000), LIBRARY_MAX);
        let mut v = serde_json::json!({ "event": "applied", "library": 3895 });
        with_library(&mut v, None);
        assert!(v.get("library").is_none(), "a size from the front end is never sent");
        with_library(&mut v, Some(3900));
        assert_eq!(v["library"], 3900);
    }

    #[test]
    fn the_sync_times_send_averages_rounded_up_2026_11_02() {
        let mut s = Syncs::default();
        assert!(s.report().is_none(), "no sync, no field");
        let a = Syncs { full: 2, full_ms: 24_350, full_songs: 8_200, quick: 1, quick_ms: 2_401, ..Default::default() };
        s.add(&a);
        s.add(&Syncs { fallback: 1, fallback_ms: 14_001, ..Default::default() });
        let r = s.report().unwrap();
        assert_eq!(r["full"], serde_json::json!({ "n": 2, "ms": 12_200 }));
        assert_eq!(r["quick"], serde_json::json!({ "n": 1, "ms": 2_500 }));
        assert_eq!(r["fallback"], serde_json::json!({ "n": 1, "ms": 14_100 }));
        assert_eq!(r["per1k"], 3_000); // 24,350 ms over 8,200 songs is 2,969 ms per 1,000
        assert_eq!(ms_rounded(10_000_000), SYNC_MS_MAX);
        let q = Syncs { quick: 3, quick_ms: 900, ..Default::default() }.report().unwrap();
        assert!(q.get("full").is_none() && q.get("per1k").is_none(), "only the kinds that ran");
    }

    #[test]
    fn agent_calls_count_by_route_off_the_list_never_2026_11_02() {
        let mut a = Counts::default();
        *a.agent.entry("queue-edit".into()).or_default() += 2;
        let mut b = Counts::default();
        b.add(&a);
        b.add(&a);
        let r = b.report("2026-W45", "1.5.1");
        assert_eq!(r["agent"], serde_json::json!({ "queue-edit": 4 }));
        assert!(Counts::default().report("2026-W45", "1.5.1").get("agent").is_none(), "no call, no field");
        assert!(AGENT_NAMES.iter().all(|n| n.len() <= 16 && n.chars().all(|c| c.is_ascii_lowercase() || c == '-')), "the worker's word shape");
    }

    #[test]
    fn counts_add_up_across_folds() {
        let mut a = Counts::default();
        let mut b = Counts::default();
        b.apple_table();
        b.apple[2][4] = 2;
        b.warn.insert("sign-in".into(), 5);
        a.add(&b);
        a.add(&b);
        assert_eq!(a.apple[2][4], 4);
        assert_eq!(a.warn["sign-in"], 10);
    }

    #[test]
    fn an_old_file_with_a_short_table_still_reads() {
        let f: WeekFile = crate::safe_file::parse_lenient(r#"{"week":"2026-W41","counts":{"apple":[[1]]}}"#).value;
        let mut c = f.counts.clone().unwrap();
        c.apple_table();
        assert_eq!(c.apple.len(), GROUPS.len());
        assert_eq!(c.apple[0].len(), CLASSES.len());
        assert_eq!(c.apple[0][0], 1);
    }

    fn freezes(n: u64) -> Counts {
        Counts { freezes: n, ..Default::default() }
    }

    /// The dashboard showed 1.5.1 freezing on 1 report of 1 for 2026-W47, a week that ran on
    /// 1.5.0: the report carried the version that sent it, not the one that ran.
    #[test]
    fn a_week_reports_under_the_versions_that_ran_it_2026_11_23() {
        let mut f = WeekFile::default();
        f.fold_in("2026-W47".into(), "1.5.0", &freezes(1));
        f.fold_in("2026-W47".into(), "1.5.0", &freezes(1));
        f.fold_in("2026-W47".into(), "1.5.1", &Counts::default());
        // The next week starts on 1.5.1: W47 waits, one run per version.
        f.fold_in("2026-W48".into(), "1.5.1", &freezes(1));
        let (week, runs) = f.waiting.clone().unwrap();
        assert_eq!(week, "2026-W47");
        let r = week_reports(&week, &runs, Some(3900));
        assert_eq!(r.len(), 2);
        assert_eq!((r[0].0.as_str(), &r[0].1["v"], &r[0].1["freezes"]), ("1.5.0", &"1.5.0".into(), &2.into()));
        assert_eq!((r[1].0.as_str(), &r[1].1["v"], &r[1].1["freezes"]), ("1.5.1", &"1.5.1".into(), &0.into()));
        assert!(r[0].1.get("library").is_none(), "one size per install: only the last run");
        assert_eq!(r[1].1["library"], 3900);
        assert_eq!(f.runs.len(), 1);
        assert_eq!(f.runs[0].1.freezes, 1, "the new week counts apart");
    }

    #[test]
    fn a_version_that_runs_again_is_the_last_run_2026_11_23() {
        let mut f = WeekFile::default();
        f.fold_in("2026-W47".into(), "1.5.0", &freezes(1));
        f.fold_in("2026-W47".into(), "1.5.1", &freezes(1));
        f.fold_in("2026-W47".into(), "1.5.0", &freezes(1)); // a rollback
        let vs: Vec<_> = f.runs.iter().map(|(v, c)| (v.as_str(), c.freezes)).collect();
        assert_eq!(vs, [("1.5.1", 1), ("1.5.0", 2)]);
    }

    #[test]
    fn an_old_file_files_under_the_running_version_2026_11_23() {
        let text = r#"{"week":"2026-W48","counts":{"freezes":2},"pending":["2026-W47",{"freezes":1}]}"#;
        let mut f: WeekFile = crate::safe_file::parse_lenient(text).value;
        f.upgrade("1.5.2");
        assert_eq!(f.runs.len(), 1);
        assert_eq!((f.runs[0].0.as_str(), f.runs[0].1.freezes), ("1.5.2", 2));
        let (w, runs) = f.waiting.clone().unwrap();
        assert_eq!((w.as_str(), runs[0].0.as_str(), runs[0].1.freezes), ("2026-W47", "1.5.2", 1));
        let out = serde_json::to_value(&f).unwrap();
        assert!(out.get("counts").is_none() && out.get("pending").is_none(), "the old fields are never written");
    }

    #[test]
    fn each_run_has_its_own_key_the_same_on_a_retry_2026_11_23() {
        let k = "AAAAAAAAAAAAAAAAAAAAAA";
        let a = run_key(k, "1.5.0");
        assert_eq!(a, run_key(k, "1.5.0"), "a retry sends the same key");
        assert_ne!(a, run_key(k, "1.5.1"));
        assert_eq!(a.len(), 22, "16 bytes, base64url, the worker's key shape");
        assert!(a.chars().all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_'));
    }
}
