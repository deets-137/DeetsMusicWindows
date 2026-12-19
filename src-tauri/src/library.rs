//! Local library cache (SQLite) + sync orchestration.
//!
//! Rust owns the cache: it fetches pages via the provider, normalizes, and upserts
//! into SQLite. The frontend renders from the cache (instant) and triggers a sync
//! that refreshes it in the background (stale-while-revalidate), with progress
//! events on the `library-sync` channel.

use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Mutex;

use futures::StreamExt;
use rusqlite::Connection;
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Emitter, State};

use crate::apple::{self, AppleProvider, AppleState};
use crate::lock::LockExt;
use crate::model::{Page, Track};
use crate::provider::MusicProvider;

/// Managed SQLite connection.
pub struct Db(pub Mutex<Connection>);

impl Db {
    /// The connection, through a poison-proof lock (docs/ops/DB-HEALTH.md §2).
    ///
    /// A Rust `Mutex` **poisons** when a thread panics while it holds the lock. With
    /// `.lock().unwrap()` at ~88 call sites, one panic anywhere in a write path made every
    /// later lock panic too: the app kept running and silently stopped remembering
    /// anything — plays, scrobbles, playlists, settings. Nothing recovered it but a
    /// restart, and nothing told the user.
    ///
    /// Recovering is safe here because every write is a single statement or an explicit
    /// transaction: a panic cannot leave a half-applied multi-step invariant in the
    /// connection. SQLite itself rolls back an interrupted statement. So the guard's data
    /// is sound, and we take it back rather than spread the panic.
    ///
    /// The poisoning is still worth knowing about, so the first one is logged and counted.
    pub fn lock(&self) -> std::sync::MutexGuard<'_, Connection> {
        match self.0.lock() {
            Ok(g) => g,
            Err(poisoned) => {
                crate::dbhealth::note_poisoned();
                poisoned.into_inner()
            }
        }
    }
}

pub fn init_db(conn: &Connection) -> rusqlite::Result<()> {
    conn.execute_batch(
        "-- The UNIFIED track store (FAVORITES.md): every track we've touched, not just
        -- synced library songs. Keyed by the CATALOG-FIRST canonical id
        -- (catalog_id ?? library_id) so a 'seen' catalog track that later joins the
        -- library keeps its row (and its feedback). source: 'library' = synced,
        -- 'seen' = materialized from an interaction (play / rating / feedback).
        CREATE TABLE IF NOT EXISTS tracks (
            track_id TEXT PRIMARY KEY,
            source   TEXT NOT NULL DEFAULT 'library',
            sort_key TEXT,
            json     TEXT NOT NULL
        );
        -- Cache bookkeeping that must die WITH the cache (a deleted db must full-sync):
        -- 'full_sync_at' = unix seconds of the last COMPLETE library pass.
        CREATE TABLE IF NOT EXISTS meta (
            key   TEXT PRIMARY KEY,
            value TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_tracks_sort ON tracks(sort_key);

        -- Per-track listening tallies, for a future data-vis. Keyed by the same
        -- catalog-first rule the tracks PK uses, so stats join to track metadata.
        -- partial = song started (became now-playing); full = playback crossed the
        -- listened-through threshold. last_played is epoch-ms of last start.
        CREATE TABLE IF NOT EXISTS play_stats (
            track_id      TEXT PRIMARY KEY,
            partial_count INTEGER NOT NULL DEFAULT 0,
            full_count    INTEGER NOT NULL DEFAULT 0,
            last_played   INTEGER
        );

        -- Append-only per-play event log (DEETS-REWIND §5a) — the timeline the
        -- cumulative counters can't answer: time-series, EXACT minutes listened,
        -- context attribution, skip depth. Two-step write: the row is appended at
        -- START (crash-safe — ms_listened NULL until finalized), then finalized at
        -- end-of-play with the real elapsed listen time. Same catalog-first key.
        CREATE TABLE IF NOT EXISTS play_events (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            track_id    TEXT NOT NULL,
            started_ts  INTEGER NOT NULL,
            ms_listened INTEGER,
            completed   INTEGER NOT NULL DEFAULT 0,
            context     TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_play_events_ts ON play_events(started_ts);

        -- When a track joined the library THROUGH DeetsMusic (HOME.md §3): epoch-ms,
        -- written once by graduate_tracks. Apple sends no per-song dateAdded, so the
        -- library at large has only `added_rank` (a page position). This table is the
        -- true clock for what we add from here on. It lives OUTSIDE `tracks` on purpose:
        -- a library_sync rewrites every `tracks` row and would erase a stamp held in json.
        CREATE TABLE IF NOT EXISTS added_at (
            track_id TEXT PRIMARY KEY,
            ts       INTEGER NOT NULL
        );",
    )
}

/// The canonical track key: catalog-first (FAVORITES.md). `catalog_id` is a stable
/// cross-source identity (99.8% of the library carries one); `library_id` is the
/// fallback for catalog-less items (uploads).
pub(crate) fn track_key(t: &Track) -> Option<String> {
    t.catalog_id
        .clone()
        .or_else(|| t.library_id.clone())
        .filter(|s| !s.is_empty())
}

// ── v2 migration: library-first → catalog-first keys + the unified store ─────

/// Does the DB predate v2 (tracks keyed by `library_id`, library-first)?
/// Opens its own short-lived connection so the caller can back the FILE up
/// before the main connection ever writes.
pub fn needs_v2_migration(db_path: &std::path::Path) -> bool {
    if !db_path.exists() {
        return false;
    }
    let Ok(conn) = Connection::open(db_path) else {
        return false;
    };
    conn.query_row(
        "SELECT COUNT(*) FROM pragma_table_info('tracks') WHERE name = 'library_id'",
        [],
        |r| r.get::<_, i64>(0),
    )
    .map(|n| n > 0)
    .unwrap_or(false)
}

/// One-time re-key of `tracks` + `play_stats` from library-first to catalog-first
/// (FAVORITES.md). Runs in a single transaction — any error rolls the whole thing
/// back. The caller backs up the DB file first. Idempotent: after a successful run
/// `needs_v2_migration` is false and this is never called again.
pub fn migrate_v2(conn: &mut Connection) -> Result<(), String> {
    let tx = conn.transaction().map_err(|e| e.to_string())?;

    // 1. Schema: rename the PK column, add `source` (every pre-v2 row was synced).
    tx.execute_batch("ALTER TABLE tracks RENAME COLUMN library_id TO track_id;")
        .map_err(|e| format!("rename column: {e}"))?;
    tx.execute_batch(
        "ALTER TABLE tracks ADD COLUMN source TEXT NOT NULL DEFAULT 'library';",
    )
    .map_err(|e| format!("add source column: {e}"))?;

    // 2. Re-key every row whose canonical id changes (library-first → catalog-first).
    let rows: Vec<(String, String)> = {
        let mut stmt = tx
            .prepare_cached("SELECT track_id, json FROM tracks")
            .map_err(|e| e.to_string())?;
        let mapped = stmt
            .query_map([], |r| Ok((r.get::<_, String>(0)?, r.get::<_, String>(1)?)))
            .map_err(|e| e.to_string())?;
        mapped.collect::<Result<_, _>>().map_err(|e| e.to_string())?
    };
    let mut rekeyed = 0usize;
    for (old_key, json) in rows {
        let t: Track = serde_json::from_str(&json).map_err(|e| e.to_string())?;
        let Some(new_key) = track_key(&t) else { continue };
        if new_key == old_key {
            continue;
        }
        let collision: bool = tx
            .prepare_cached("SELECT 1 FROM tracks WHERE track_id = ?1")
            .and_then(|mut s| s.exists([new_key.as_str()]))
            .map_err(|e| e.to_string())?;
        if collision {
            // Two library rows of the same catalog song — keep the survivor.
            tx.execute("DELETE FROM tracks WHERE track_id = ?1", [old_key.as_str()])
                .map_err(|e| e.to_string())?;
        } else {
            tx.execute(
                "UPDATE tracks SET track_id = ?1 WHERE track_id = ?2",
                [new_key.as_str(), old_key.as_str()],
            )
            .map_err(|e| e.to_string())?;
        }
        remap_stat(&tx, &old_key, &new_key)?;
        rekeyed += 1;
    }

    // 3. Version stamp (informational; detection is schema-based).
    tx.execute(
        "INSERT INTO meta(key, value) VALUES('schema_version', '2')
         ON CONFLICT(key) DO UPDATE SET value = excluded.value",
        [],
    )
    .map_err(|e| e.to_string())?;

    tx.commit().map_err(|e| e.to_string())?;
    crate::log::info(&format!("migration: v2 complete, {rekeyed} row(s) re-keyed to catalog-first"));
    Ok(())
}

// ── v3: favorites mirror + local playlist covers (NEXT-VERSION §2, §3) ─────────

/// Additive, idempotent, runs after every table init: a `favorites` table (the ♥
/// mirror, FAVORITES.md) and a `cover` column on `local_playlists` (a user-set cover,
/// stored as a data URL — local only, Apple's API cannot receive one). No backup:
/// nothing is rewritten, and `IF NOT EXISTS` / the column probe make a re-run a no-op.
pub fn migrate_v3(conn: &Connection) -> Result<(), String> {
    conn.execute_batch(
        "CREATE TABLE IF NOT EXISTS favorites (
            track_id  TEXT PRIMARY KEY,
            loved     INTEGER NOT NULL DEFAULT 1,
            synced_at INTEGER
        );",
    )
    .map_err(|e| format!("favorites table: {e}"))?;
    let has_cover: i64 = conn
        .query_row(
            "SELECT COUNT(*) FROM pragma_table_info('local_playlists') WHERE name = 'cover'",
            [],
            |r| r.get(0),
        )
        .map_err(|e| e.to_string())?;
    if has_cover == 0 {
        conn.execute_batch("ALTER TABLE local_playlists ADD COLUMN cover TEXT;")
            .map_err(|e| format!("add cover column: {e}"))?;
        crate::log::info("migration: v3 added local_playlists.cover");
    }
    conn.execute(
        "INSERT INTO meta(key, value) VALUES('schema_version', '3')
         ON CONFLICT(key) DO UPDATE SET value = excluded.value",
        [],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

/// Move a play_stats row from `old` to `new`, merging tallies if `new` already has one.
fn remap_stat(tx: &rusqlite::Transaction, old: &str, new: &str) -> Result<(), String> {
    let old_row: Option<(i64, i64, Option<i64>)> = tx
        .query_row(
            "SELECT partial_count, full_count, last_played FROM play_stats WHERE track_id = ?1",
            [old],
            |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?)),
        )
        .ok();
    let Some((partial, full, last)) = old_row else {
        return Ok(());
    };
    let new_exists: bool = tx
        .prepare_cached("SELECT 1 FROM play_stats WHERE track_id = ?1")
        .and_then(|mut s| s.exists([new]))
        .map_err(|e| e.to_string())?;
    if new_exists {
        tx.execute(
            "UPDATE play_stats SET
                 partial_count = partial_count + ?1,
                 full_count    = full_count + ?2,
                 last_played   = MAX(COALESCE(last_played, 0), COALESCE(?3, 0))
             WHERE track_id = ?4",
            rusqlite::params![partial, full, last, new],
        )
        .map_err(|e| e.to_string())?;
        tx.execute("DELETE FROM play_stats WHERE track_id = ?1", [old])
            .map_err(|e| e.to_string())?;
    } else {
        tx.execute(
            "UPDATE play_stats SET track_id = ?1 WHERE track_id = ?2",
            [new, old],
        )
        .map_err(|e| e.to_string())?;
    }
    Ok(())
}

/// Upsert synced tracks. When `prune` is set (the sync fetched EVERY page, so `tracks`
/// is the complete current library), also delete cached rows that are no longer in it —
/// otherwise songs removed from the Apple library live in the cache forever, with stale
/// `added_rank`s corrupting the Added-Date order. Never prune from a partial sync.
///
/// Returns how many rows it really changed (inserted, updated or pruned). A row whose json,
/// sort key and source are already the same is not written again (2026-09-29): the pass is
/// cheaper on disk, and a pass that changed nothing tells the front end so (`changed: 0`),
/// which then skips its reload of every card (DATA-ARCHITECTURE.md §5a).
fn write_tracks(conn: &mut Connection, tracks: &[Track], prune: bool) -> Result<usize, String> {
    let tx = conn.transaction().map_err(|e| e.to_string())?;
    let mut ids: Vec<String> = Vec::with_capacity(tracks.len());
    let mut changed = 0usize;
    {
        // A sync write is authoritative: it also GRADUATES a 'seen' row to 'library'
        // (the track joined the library — same canonical key, so feedback rides along).
        let mut stmt = tx
            .prepare_cached(
                "INSERT INTO tracks(track_id, source, sort_key, json) VALUES(?1, 'library', ?2, ?3)
                 ON CONFLICT(track_id) DO UPDATE SET
                     sort_key = excluded.sort_key, json = excluded.json, source = 'library'
                 WHERE tracks.json IS NOT excluded.json
                    OR tracks.sort_key IS NOT excluded.sort_key
                    OR tracks.source <> 'library'",
            )
            .map_err(|e| e.to_string())?;
        for t in tracks {
            let Some(id) = track_key(t) else { continue };
            let sort_key = format!("{}\u{1f}{}", t.title.to_lowercase(), t.artist_name.to_lowercase());
            let json = serde_json::to_string(t).map_err(|e| e.to_string())?;
            changed += stmt.execute(rusqlite::params![id, sort_key, json])
                .map_err(|e| e.to_string())?;
            ids.push(id);
        }
    }
    if prune {
        // Diff via a temp table — thousands of ids exceed SQLite's parameter limit.
        tx.execute_batch(
            "CREATE TEMP TABLE IF NOT EXISTS sync_ids(id TEXT PRIMARY KEY);
             DELETE FROM sync_ids;",
        )
        .map_err(|e| e.to_string())?;
        {
            let mut ins = tx
                .prepare_cached("INSERT OR IGNORE INTO sync_ids(id) VALUES(?1)")
                .map_err(|e| e.to_string())?;
            for id in &ids {
                ins.execute([id]).map_err(|e| e.to_string())?;
            }
        }
        // Prune ONLY synced rows — 'seen' rows are interaction history, not library
        // membership, and a library sync must never delete them.
        changed += tx.execute(
            "DELETE FROM tracks WHERE source = 'library' AND track_id NOT IN (SELECT id FROM sync_ids)",
            [],
        )
        .map_err(|e| e.to_string())?;
        tx.execute("DELETE FROM sync_ids", []).map_err(|e| e.to_string())?;
    }
    tx.commit().map_err(|e| e.to_string())?;
    Ok(changed)
}

// ── The account check (DATA-ARCHITECTURE.md §5b, 2026-09-29) ──────────────────

/// Is the library Apple just sent another account's? The sample is the sign-in sync's first
/// page in `sort=dateAdded` order: the OLDEST songs of the library, which hardly ever change.
/// Library ids (`i.…`) belong to one account, so the same account shares most of them with
/// the cache and another account shares none. No extra Apple call: the full pass reads this
/// page anyway. An empty cache or an empty sample is never "another account".
pub(crate) fn other_account(conn: &Connection, sample: &[Track]) -> Result<bool, String> {
    let ids: Vec<&str> = sample
        .iter()
        .filter_map(|t| t.library_id.as_deref())
        .filter(|s| !s.is_empty())
        .collect();
    if ids.is_empty() {
        return Ok(false);
    }
    let cached: i64 = conn
        .query_row("SELECT COUNT(*) FROM tracks WHERE source = 'library'", [], |r| r.get(0))
        .map_err(|e| e.to_string())?;
    if cached == 0 {
        return Ok(false);
    }
    let marks = vec!["?"; ids.len()].join(",");
    let sql = format!(
        "SELECT COUNT(*) FROM tracks WHERE source = 'library' AND json_extract(json, '$.libraryId') IN ({marks})"
    );
    let known: i64 = conn
        .query_row(&sql, rusqlite::params_from_iter(ids.iter()), |r| r.get(0))
        .map_err(|e| e.to_string())?;
    Ok(known == 0)
}

/// Another Apple account signed in: forget the last account's LIBRARY, so two libraries
/// never mix. The library rows go (a song with plays is kept as a 'seen' row, so Rewind and
/// the play history still name it), and so do the sync clock, the stored song and artist
/// counts, the cached storefront (enrich.rs) and the catalog heal map (keyed by the old
/// library ids), and the last account's ♥ marks and Apple playlist mirror. User-owned data
/// stays: local playlists, the Diary, pins, plays.
/// Returns how many library rows it took out of the Library (kept as 'seen' or deleted).
pub(crate) fn forget_account(conn: &mut Connection) -> Result<usize, String> {
    let tx = conn.transaction().map_err(|e| e.to_string())?;
    let kept = tx.execute(
        "UPDATE tracks SET source = 'seen'
         WHERE source = 'library' AND track_id IN (SELECT track_id FROM play_stats)",
        [],
    )
    .map_err(|e| e.to_string())?;
    let gone = tx
        .execute("DELETE FROM tracks WHERE source = 'library'", [])
        .map_err(|e| e.to_string())?;
    tx.execute(
        "DELETE FROM meta WHERE key IN (?1, ?2, 'storefront', 'library_artists_total')",
        [META_FULL_SYNC_AT, META_LIBRARY_TOTAL],
    )
    .map_err(|e| e.to_string())?;
    // The heal table exists from schema v16; an older file simply has nothing to forget.
    let _ = tx.execute("DELETE FROM catalog_heal", []);
    // The last account's ♥ marks and its Apple playlists are that account's, not the user's
    // own data: they go too, or they show under the new account (his call, 2026-09-29). The
    // mirror refills at its next sync; the ♥ mirror from the new account's Favorite Songs.
    tx.execute("DELETE FROM favorites", []).map_err(|e| e.to_string())?;
    // Suggest Less (SUGGEST-LESS.md §3): the −1s read from the last account go; the marks made
    // here are the user's own and stay. The table exists from schema v20.
    let _ = tx.execute("DELETE FROM suggest_less WHERE source = 'apple'", []);
    tx.execute("DELETE FROM apple_playlist_tracks", []).map_err(|e| e.to_string())?;
    tx.execute("DELETE FROM apple_playlists", []).map_err(|e| e.to_string())?;
    tx.commit().map_err(|e| e.to_string())?;
    Ok(kept + gone)
}

// ── Commands ─────────────────────────────────────────────────────────────────

/// Read a page of cached tracks, ordered by title/artist.
///
/// The rows go out as stored (2026-09-29, DATA-ARCHITECTURE.md §The launch read). Every row is
/// written by `serde_json::to_string(&Track)`, so the stored text IS the wire shape; parsing each
/// one into a `Track` only to write it again cost the launch's biggest read most of its time
/// (3,977 rows, 2.2 MB). `RawValue` still checks that each row is JSON, and a bad row fails the
/// call as a bad `Track` did before.
#[tauri::command]
pub async fn library_tracks(offset: u32, limit: u32, app: tauri::AppHandle) -> Result<Page<Box<serde_json::value::RawValue>>, String> {
    crate::db_thread::run(&app, move |db| {
        let conn = db.lock();
        // Library views show synced rows only; 'seen' rows exist for feedback joins.
        let total: u32 = conn
            .query_row("SELECT COUNT(*) FROM tracks WHERE source = 'library'", [], |r| r.get(0))
            .map_err(|e| e.to_string())?;
        let mut stmt = conn
            .prepare_cached("SELECT json FROM tracks WHERE source = 'library' ORDER BY sort_key LIMIT ?1 OFFSET ?2")
            .map_err(|e| e.to_string())?;
        let rows = stmt
            .query_map(rusqlite::params![limit, offset], |r| r.get::<_, String>(0))
            .map_err(|e| e.to_string())?;
        let mut items = Vec::new();
        for row in rows {
            let s = row.map_err(|e| e.to_string())?;
            items.push(serde_json::value::RawValue::from_string(s).map_err(|e| e.to_string())?);
        }
        let next_offset = (offset + limit < total).then_some(offset + limit);
        Ok(Page {
            items,
            total,
            next_offset,
        })
    })
    .await
}

/// All materialized (`source = 'seen'`) rows — catalog-only tracks the user has
/// interacted with. The front-end store ingests these as TRANSIENTS at load so
/// historical feedback (play events / stats / Rewind) resolves to metadata across
/// sessions; library views still read only synced rows (`library_tracks`).
#[tauri::command]
pub async fn seen_tracks(app: tauri::AppHandle) -> Result<Vec<Track>, String> {
    crate::db_thread::run(&app, move |db| {
        let conn = db.lock();
        let mut stmt = conn
            .prepare_cached("SELECT json FROM tracks WHERE source = 'seen'")
            .map_err(|e| e.to_string())?;
        let rows = stmt
            .query_map([], |r| r.get::<_, String>(0))
            .map_err(|e| e.to_string())?;
        let mut items = Vec::new();
        for row in rows {
            let s = row.map_err(|e| e.to_string())?;
            items.push(serde_json::from_str(&s).map_err(|e| e.to_string())?);
        }
        Ok(items)
    })
    .await
}

/// A track's cumulative play tallies (see `record_play`).
#[derive(Serialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct PlayStat {
    pub track_id: String,
    pub partial_count: i64,
    pub full_count: i64,
    /// Epoch milliseconds of the most recent start; None until first played.
    pub last_played: Option<i64>,
}

/// Increment a track's play tally. `kind` is `"partial"` (the song became
/// now-playing — it *started*) or `"full"` (playback crossed the listened-through
/// threshold). Keyed by the CATALOG-FIRST canonical id (`catalog_id ?? library_id`)
/// to match the `tracks` PK, so stats join to track metadata. `full_count` is always
/// a subset of `partial_count` (every finish also started). Returns the updated row
/// so the caller can confirm/log without a separate read. Purely local — no Apple calls.
#[tauri::command]
pub async fn record_play(catalog_id: Option<String>, library_id: Option<String>, kind: String, app: tauri::AppHandle) -> Result<PlayStat, String> {
    crate::db_thread::run(&app, move |db| {
        let track_id = catalog_id.or(library_id).unwrap_or_default();
        if track_id.is_empty() {
            return Err("record_play: track has no id".into());
        }
        let now_ms = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_millis() as i64)
            .unwrap_or(0);

        let conn = db.lock();
        // One upsert per kind: create the row on first sight, else bump the tally.
        // `partial` also stamps last_played (the start); `full` leaves it (it follows a start).
        let sql = match kind.as_str() {
            "partial" => {
                "INSERT INTO play_stats(track_id, partial_count, full_count, last_played)
                 VALUES(?1, 1, 0, ?2)
                 ON CONFLICT(track_id) DO UPDATE SET
                     partial_count = partial_count + 1,
                     last_played = ?2"
            }
            // The insert arm seeds partial_count = 1, not 0: a "full" with no prior row
            // means the start went unrecorded (e.g. began before an app restart), and the
            // full ⊆ partial invariant must hold regardless of arrival order.
            "full" => {
                "INSERT INTO play_stats(track_id, partial_count, full_count, last_played)
                 VALUES(?1, 1, 1, ?2)
                 ON CONFLICT(track_id) DO UPDATE SET
                     full_count = full_count + 1"
            }
            other => return Err(format!("record_play: unknown kind '{other}'")),
        };
        // The caller logs a failure and moves on (stats.ts), so the play would be lost with
        // nothing counting it. `watch` counts it (DB-HEALTH.md §3).
        crate::dbhealth::watch("play", conn.execute(sql, rusqlite::params![track_id, now_ms]))
            .map_err(|e| e.to_string())?;

        conn.query_row(
            "SELECT track_id, partial_count, full_count, last_played
             FROM play_stats WHERE track_id = ?1",
            rusqlite::params![track_id],
            |r| {
                Ok(PlayStat {
                    track_id: r.get(0)?,
                    partial_count: r.get(1)?,
                    full_count: r.get(2)?,
                    last_played: r.get(3)?,
                })
            },
        )
        .map_err(|e| e.to_string())
    })
    .await
}

/// Append a play-event row at song start (step 1 of the two-step write). Returns
/// the new row id so the caller can finalize it at end-of-play. Writing immediately
/// means the play survives a crash/force-quit (`ms_listened` stays NULL = unknown).
#[tauri::command]
pub async fn record_event_start(catalog_id: Option<String>, library_id: Option<String>, context: Option<String>, app: AppHandle) -> Result<i64, String> {
    let app_db = app.clone();
    crate::db_thread::run(&app, move |db| {
        let track_id = catalog_id.or(library_id).unwrap_or_default();
        if track_id.is_empty() {
            return Err("record_event_start: track has no id".into());
        }
        let now_ms = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_millis() as i64)
            .unwrap_or(0);
        let id = {
            let conn = db.lock();
            conn.execute(
                "INSERT INTO play_events(track_id, started_ts, context) VALUES(?1, ?2, ?3)",
                rusqlite::params![track_id, now_ms, context],
            )
            .map_err(|e| e.to_string())?;
            let id = conn.last_insert_rowid();
            // The playlist's name, so its plays keep it after a delete (v22). A failure here
            // costs only the name: the play itself is written.
            if let Err(e) = crate::playlists::remember_name(&conn, context.as_deref()) {
                crate::log::warn(&format!("playlist name not kept: {e}"));
            }
            id
        };
        // The profile's "listening now" line (LASTFM.md §5). Returns at once; the call runs apart.
        crate::lastfm::now_playing(&app_db, track_id);
        Ok(id)
    })
    .await
}

/// Finalize a play-event row at end-of-play (step 2): the real elapsed listen time
/// and whether it crossed the listened-through threshold.
#[tauri::command]
pub async fn record_event_end(event_id: i64, ms_listened: i64, completed: bool, app: tauri::AppHandle) -> Result<(), String> {
    crate::db_thread::run(&app, move |db| {
        let conn = db.lock();
        conn.execute(
            "UPDATE play_events SET ms_listened = ?2, completed = ?3 WHERE id = ?1",
            rusqlite::params![event_id, ms_listened.max(0), completed],
        )
        .map_err(|e| e.to_string())?;
        Ok(())
    })
    .await
}

/// One row from the play-event log, for the Rewind card (DEETS-REWIND Phase B).
#[derive(Serialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct PlayEvent {
    pub track_id: String,
    pub started_ts: i64,
    /// Real elapsed listen time; None = never finalized (in flight, or a crashed session).
    pub ms_listened: Option<i64>,
    pub completed: bool,
    pub context: Option<String>,
}

/// How many plays have ever started (one row per start). The Rewind card's 50-start
/// auto-reveal reads this once at boot, then counts starts in the renderer.
#[tauri::command]
pub async fn play_event_count(app: tauri::AppHandle) -> Result<i64, String> {
    crate::db_thread::run(&app, move |db| {
        let conn = db.lock();
        conn.query_row("SELECT COUNT(*) FROM play_events", [], |r| r.get(0))
            .map_err(|e| e.to_string())
    })
    .await
}

/// Read play events with `started_ts >= since_ts` (epoch-ms), oldest first. The time
/// windowing happens HERE (via idx_play_events_ts) so a day view never ships a year of
/// rows over IPC; all grouping/ranking lives in TS where the track-store join is.
#[tauri::command]
pub async fn play_events_since(since_ts: i64, app: tauri::AppHandle) -> Result<Vec<PlayEvent>, String> {
    crate::db_thread::run(&app, move |db| {
        let conn = db.lock();
        let mut stmt = conn
            .prepare_cached(
                "SELECT track_id, started_ts, ms_listened, completed, context
                 FROM play_events WHERE started_ts >= ?1 ORDER BY started_ts",
            )
            .map_err(|e| e.to_string())?;
        let rows = stmt
            .query_map([since_ts], |r| {
                Ok(PlayEvent {
                    track_id: r.get(0)?,
                    started_ts: r.get(1)?,
                    ms_listened: r.get(2)?,
                    completed: r.get::<_, i64>(3)? != 0,
                    context: r.get(4)?,
                })
            })
            .map_err(|e| e.to_string())?;
        rows.collect::<Result<Vec<_>, _>>()
            .map_err(|e| e.to_string())
    })
    .await
}

/// Materialize a non-library track into the unified store (`source = 'seen'`) so
/// feedback keyed to it (play stats, ratings, song-of-day) always resolves to
/// metadata. Called with the already-normalized Track we hold at interaction time
/// (a search result, the now-playing item) — a LOCAL upsert, no Apple call. Never
/// overwrites a 'library' row (the sync is authoritative for those).
#[tauri::command]
pub async fn materialize_track(track: Track, app: tauri::AppHandle) -> Result<(), String> {
    crate::db_thread::run(&app, move |db| {
        let Some(id) = track_key(&track) else {
            return Err("materialize_track: track has no id".into());
        };
        let sort_key = format!(
            "{}\u{1f}{}",
            track.title.to_lowercase(),
            track.artist_name.to_lowercase()
        );
        let json = serde_json::to_string(&track).map_err(|e| e.to_string())?;
        let conn = db.lock();
        conn.execute(
            "INSERT INTO tracks(track_id, source, sort_key, json) VALUES(?1, 'seen', ?2, ?3)
             ON CONFLICT(track_id) DO NOTHING",
            rusqlite::params![id, sort_key, json],
        )
        .map_err(|e| e.to_string())?;
        Ok(())
    })
    .await
}

/// The same local upsert as `materialize_track`, for a batch under one lock — the
/// bridge's search route parks its hits so a later play-by-id resolves offline.
pub(crate) fn materialize_many(conn: &Connection, tracks: &[Track]) -> Result<(), String> {
    for track in tracks {
        let Some(id) = track_key(track) else { continue };
        let sort_key = format!("{}\u{1f}{}", track.title.to_lowercase(), track.artist_name.to_lowercase());
        let json = serde_json::to_string(track).map_err(|e| e.to_string())?;
        conn.execute(
            "INSERT INTO tracks(track_id, source, sort_key, json) VALUES(?1, 'seen', ?2, ?3)
             ON CONFLICT(track_id) DO NOTHING",
            rusqlite::params![id, sort_key, json],
        )
        .map_err(|e| e.to_string())?;
    }
    Ok(())
}

/// A track by its store key (catalog id, else library id) — library or seen rows.
pub(crate) fn track_by_id(conn: &Connection, id: &str) -> Option<Track> {
    conn.query_row("SELECT json FROM tracks WHERE track_id = ?1", [id], |r| r.get::<_, String>(0))
        .ok()
        .and_then(|j| serde_json::from_str(&j).ok())
}

/// True when the store holds this id as a SYNCED library row (a `seen`/transient row
/// doesn't count — the same rule the front-end's `inLibrary` applies to the loaded
/// store). Used by the bridge/tray to hide "+" for songs already in the library.
pub(crate) fn in_library(conn: &Connection, id: &str) -> bool {
    conn.query_row("SELECT source FROM tracks WHERE track_id = ?1", [id], |r| r.get::<_, String>(0))
        .map(|s| s == "library")
        .unwrap_or(false)
}

/// Graduate tracks to `source='library'` after an explicit Add-to-Library (or insert
/// fresh library rows). Stamps a synthetic `added_rank` — Unix seconds, guaranteed
/// above every real rank (0..library-size) and monotonic — so a just-added track sorts
/// to the top of "Added Date" immediately; the next `dateAdded` sync overwrites both
/// the rank and the JSON with authoritative values. Called under the DB lock by the
/// add-to-library command. `added_rank` is a u32, so seconds (not ms) is required.
pub(crate) fn graduate_tracks(conn: &Connection, tracks: &[Track]) -> Result<(), String> {
    let now = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs() as u32)
        .unwrap_or(0);
    for t in tracks {
        let Some(id) = track_key(t) else { continue };
        let sort_key = format!("{}\u{1f}{}", t.title.to_lowercase(), t.artist_name.to_lowercase());
        let mut row = t.clone();
        row.added_rank = Some(now);
        let json = serde_json::to_string(&row).map_err(|e| e.to_string())?;
        conn.execute(
            "INSERT INTO tracks(track_id, source, sort_key, json) VALUES(?1, 'library', ?2, ?3)
             ON CONFLICT(track_id) DO UPDATE SET
                 source = 'library', sort_key = excluded.sort_key, json = excluded.json",
            rusqlite::params![id, sort_key, json],
        )
        .map_err(|e| e.to_string())?;
        // The true add time, kept once (a re-add doesn't move it forward).
        conn.execute(
            "INSERT OR IGNORE INTO added_at(track_id, ts) VALUES(?1, ?2)",
            rusqlite::params![id, now as i64 * 1000],
        )
        .map_err(|e| e.to_string())?;
    }
    Ok(())
}

/// Every add time this app has stamped: `[track_id, epoch_ms]` pairs. One read at mount
/// (the Home card), no Apple call. Small by nature — one row per add from DeetsMusic.
#[tauri::command]
pub async fn added_at_map(app: tauri::AppHandle) -> Result<Vec<(String, i64)>, String> {
    crate::db_thread::run(&app, move |db| {
        let conn = db.lock();
        let mut stmt = conn
            .prepare_cached("SELECT track_id, ts FROM added_at")
            .map_err(|e| e.to_string())?;
        let rows = stmt
            .query_map([], |r| Ok((r.get::<_, String>(0)?, r.get::<_, i64>(1)?)))
            .map_err(|e| e.to_string())?;
        let mut out = Vec::new();
        for row in rows {
            out.push(row.map_err(|e| e.to_string())?);
        }
        Ok(out)
    })
    .await
}

// One sync at a time. Overlapping invocations (double-triggered refresh, a card
// re-mount racing the startup sync) would double the Apple traffic and interleave
// progress events. The guard's Drop releases the flag on every exit path, and says
// `{phase:"idle"}`: the Library ⟳ spins from the lock to its release.
// Since 2026-11-01 the lock covers the songs only: it is released right after `done`, so the
// ⟳ stops when the songs are on screen and a click is taken again (before, the ⟳ spun ~11 s
// longer while the artist pass read every artist). The tail (the artist pass, the heal, the
// guests) runs after the release under `SYNC_TAIL`, so two tails never overlap: a second
// sync's tail waits for the first one's.
static SYNC_IN_FLIGHT: AtomicBool = AtomicBool::new(false);
static SYNC_TAIL: tokio::sync::Mutex<()> = tokio::sync::Mutex::const_new(());

struct SyncFlagGuard(AppHandle);
impl Drop for SyncFlagGuard {
    fn drop(&mut self) {
        SYNC_IN_FLIGHT.store(false, Ordering::SeqCst);
        self.0.emit("library-sync", serde_json::json!({ "phase": "idle" })).ok();
    }
}

/// Is a library sync running now? A card that mounts during a sync missed its `start`
/// event; it asks once. An atomic read, no I/O.
#[tauri::command]
pub fn library_sync_busy() -> bool {
    SYNC_IN_FLIGHT.load(Ordering::SeqCst)
}

/// A full pass is due this often on its own (the owner's rule, 2026-09-29; it was six hours).
/// In between, a launch reads Apple's song count in ONE `limit=1` call: a count that differs
/// from the one the last full pass stored runs a full pass, the same count runs the
/// incremental pass (DATA-ARCHITECTURE.md §5a; FUTURE-SETTINGS.md §21 — a Settings row later).
const FULL_SYNC_EVERY_SECS: i64 = 7 * 24 * 60 * 60;
const META_FULL_SYNC_AT: &str = "full_sync_at";
/// Apple's `meta.total` of library songs at the last complete full pass. Compared with the
/// launch's one-call count, not with our row count: two library copies of one catalog song
/// are one row here, so the row count can sit below Apple's for ever.
const META_LIBRARY_TOTAL: &str = "library_songs_total";
const META_UPLOAD_COVERS: &str = "upload_covers_v1";

/// Once per install: a library that still stores signed cover links (UPLOADS.md §3) forgets
/// its full-pass clock, so the next sync re-reads every song and saves those covers while
/// Apple's new links are fresh. A library with no uploads pays nothing.
pub(crate) fn reread_old_upload_covers(conn: &Connection) -> Result<bool, String> {
    if meta_get(conn, META_UPLOAD_COVERS).is_some() {
        return Ok(false);
    }
    let found: bool = conn
        .query_row(
            "SELECT EXISTS(SELECT 1 FROM tracks WHERE source = 'library' AND json LIKE '%.blobstore.apple.com/%')",
            [],
            |r| r.get(0),
        )
        .map_err(|e| e.to_string())?;
    if found {
        conn.execute("DELETE FROM meta WHERE key = ?1", [META_FULL_SYNC_AT]).map_err(|e| e.to_string())?;
    }
    meta_set(conn, META_UPLOAD_COVERS, "1")?;
    Ok(found)
}

/// Apple's count of library songs at the last pass; None before the first and after a sign-out.
/// The usage reports send it rounded (USAGE-COUNTS.md §19).
pub(crate) fn library_songs_total(conn: &Connection) -> Option<u64> {
    meta_get(conn, META_LIBRARY_TOTAL).and_then(|v| v.parse().ok())
}

pub(crate) fn meta_get(conn: &Connection, key: &str) -> Option<String> {
    conn.query_row("SELECT value FROM meta WHERE key = ?1", [key], |r| r.get(0)).ok()
}
pub(crate) fn meta_set(conn: &Connection, key: &str, value: &str) -> Result<(), String> {
    conn.execute(
        "INSERT INTO meta(key, value) VALUES(?1, ?2) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
        [key, value],
    )
    .map(|_| ())
    .map_err(|e| e.to_string())
}
// The queue model's persisted snapshot (QUEUE.md "Restore across sessions", 2026-09-12):
// one JSON blob the front end rewrites (debounced) on every queue change and reads back
// once at launch. Opaque here — the shape is the front end's. Purely local.
const META_QUEUE_STATE: &str = "queue_state";

#[tauri::command]
pub async fn queue_state_get(app: tauri::AppHandle) -> Result<Option<String>, String> {
    crate::db_thread::run(&app, move |db| {
        let conn = db.lock();
        Ok(meta_get(&conn, META_QUEUE_STATE))
    })
    .await
}

#[tauri::command]
pub async fn queue_state_set(json: String, app: tauri::AppHandle) -> Result<(), String> {
    crate::db_thread::run(&app, move |db| {
        let conn = db.lock();
        meta_set(&conn, META_QUEUE_STATE, &json)
    })
    .await
}

// ── Play counts (the Library artist view's "Most Played" sort, ARTIST-VIEW.md §1) ──

#[derive(serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PlayCount {
    /// The play_stats key: `catalog_id ?? library_id` (`record_play`).
    pub id: String,
    pub full: i64,
    pub partial: i64,
}

/// Every song this app has played, with its tallies. Zero Apple calls.
#[tauri::command]
pub async fn play_counts(app: tauri::AppHandle) -> Result<Vec<PlayCount>, String> {
    crate::db_thread::run(&app, move |db| {
        let conn = db.lock();
        let mut stmt = conn
            .prepare_cached("SELECT track_id, full_count, partial_count FROM play_stats WHERE partial_count > 0")
            .map_err(|e| e.to_string())?;
        let rows = stmt
            .query_map([], |r| Ok(PlayCount { id: r.get(0)?, full: r.get(1)?, partial: r.get(2)? }))
            .map_err(|e| e.to_string())?;
        let out: Result<Vec<PlayCount>, _> = rows.collect();
        out.map_err(|e| e.to_string())
    })
    .await
}

// ── Dead play ids (QUEUE.md §Dead ids) ────────────────────────────────────────

/// A mark older than this is ignored, so a song Apple restores gets tried again.
const DEAD_ID_TTL_SECS: i64 = 7 * 24 * 60 * 60;

/// Additive, idempotent (like `migrate_v3`): the `dead_ids` table. One row per play id
/// (catalog OR library id) MusicKit refused. `first_seen` never changes, so "first time
/// found dead" (the future toast, FUTURE-SETTINGS §18) survives an expiry and re-mark;
/// `marked_at` is refreshed by every rejection and drives the 7-day expiry.
pub fn migrate_v4(conn: &Connection) -> Result<(), String> {
    conn.execute_batch(
        "CREATE TABLE IF NOT EXISTS dead_ids (
            id         TEXT PRIMARY KEY,
            reason     TEXT NOT NULL,
            first_seen INTEGER NOT NULL,
            marked_at  INTEGER NOT NULL
        );",
    )
    .map_err(|e| format!("dead_ids table: {e}"))?;
    meta_set(conn, "schema_version", "4")
}

/// Additive, idempotent (PLAYLISTS.md §10.6, §10.8): two columns on `local_playlists`.
/// - `role`: `replay` marks a playlist made from listening (replay.ts), so the menus never
///   treat it as a hand-made one. The backfill marks the Replays made before the column: a
///   "Replay" or "Replay — …" name that is filed in the folder named Replay. A name match
///   alone would catch a user's own "Replay trip".
/// - `cover_at`: when the cover last changed (ms). It versions the cover link, so a song
///   add or a reorder does not make the webview fetch the image again.
pub fn migrate_v5(conn: &Connection) -> Result<(), String> {
    let has = |col: &str| -> Result<bool, String> {
        conn.query_row(
            "SELECT COUNT(*) FROM pragma_table_info('local_playlists') WHERE name = ?1",
            [col],
            |r| r.get::<_, i64>(0),
        )
        .map(|n| n > 0)
        .map_err(|e| e.to_string())
    };
    if !has("role")? {
        conn.execute_batch("ALTER TABLE local_playlists ADD COLUMN role TEXT;")
            .map_err(|e| format!("add role column: {e}"))?;
        let n = conn
            .execute(
                "UPDATE local_playlists SET role = 'replay'
                 WHERE (name = 'Replay' OR name LIKE 'Replay — %')
                   AND ('local:' || id) IN (
                       SELECT m.playlist_key FROM playlist_folder_members m
                       JOIN playlist_folders f ON f.id = m.folder_id
                       WHERE f.name = 'Replay')",
                [],
            )
            .map_err(|e| format!("backfill replay role: {e}"))?;
        crate::log::info(&format!("migration: v5 added local_playlists.role, marked {n} replay(s)"));
    }
    if !has("cover_at")? {
        conn.execute_batch(
            "ALTER TABLE local_playlists ADD COLUMN cover_at INTEGER;
             UPDATE local_playlists SET cover_at = updated_at WHERE cover IS NOT NULL;",
        )
        .map_err(|e| format!("add cover_at column: {e}"))?;
        crate::log::info("migration: v5 added local_playlists.cover_at");
    }
    meta_set(conn, "schema_version", "5")
}

/// v6 (2026-09-16): `play_events.lastfm` — the play's Last.fm state (LASTFM.md §5). NULL = not
/// for Last.fm (no account, the row off, or not heard long enough); `queued` → `sent` /
/// `ignored` / `failed`. Old rows stay NULL, so connecting sends no history.
pub fn migrate_v6(conn: &Connection) -> Result<(), String> {
    let has: i64 = conn
        .query_row("SELECT COUNT(*) FROM pragma_table_info('play_events') WHERE name = 'lastfm'", [], |r| r.get(0))
        .map_err(|e| e.to_string())?;
    if has == 0 {
        conn.execute_batch(
            "ALTER TABLE play_events ADD COLUMN lastfm TEXT;
             CREATE INDEX IF NOT EXISTS idx_play_events_lastfm ON play_events(lastfm) WHERE lastfm IS NOT NULL;",
        )
        .map_err(|e| format!("add lastfm column: {e}"))?;
        crate::log::info("migration: v6 added play_events.lastfm");
    }
    meta_set(conn, "schema_version", "6")
}

/// v9 (2026-09-18): the `pins` table (PINS.md §3). One row per pinned item; `key` is the
/// Home tile key (`playlist:<pid>`, `station:<id>`, `album:<key>`, `artist:<name>`,
/// `song:<id>`). `data` is a JSON snapshot for the kinds with no local store (a station, a
/// song from Search), so a pin still draws with nothing else loaded. Additive, idempotent.
pub fn migrate_v9(conn: &Connection) -> Result<(), String> {
    conn.execute_batch(
        "CREATE TABLE IF NOT EXISTS pins (
            key        TEXT PRIMARY KEY,
            kind       TEXT NOT NULL,
            data       TEXT,
            pinned_at  INTEGER NOT NULL
        );",
    )
    .map_err(|e| format!("create pins: {e}"))?;
    meta_set(conn, "schema_version", "9")
}

// ── Pins (PINS.md) ────────────────────────────────────────────────────────────

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct Pin {
    pub key: String,
    pub kind: String,
    pub data: Option<String>,
    pub pinned_at: i64,
    /// What a click on this pin does (PINS.md §8): `play` | `shuffle` | `open`. NULL means
    /// nothing was ever chosen, which reads as the card's own rule — every pin that existed
    /// before v12 is NULL, so nothing changed verb on update day.
    pub act: Option<String>,
    /// What a double-click on this pin does (HOME.md §11.3a): the same verbs. NULL reads as Play.
    pub dbl: Option<String>,
}

/// v18 (2026-09-29): two indexes on `play_events`. Until now only `started_ts` was indexed,
/// so every count by song (`pin_play_counts`, `song:` keys), every count by container
/// (`context` keys) and the playlists list's `MAX(started_ts) … WHERE context = …` per row
/// (playlists.rs) scanned the whole log. At the owner's 1,876 rows the scan is ~0.3 ms per
/// query and no difference can be measured; at 20,000 rows the same 100 queries go 100 → 23 ms
/// (DEBUGGING.md §The 2026-09-29 idle pass). Additive and idempotent: `IF NOT EXISTS`, and
/// the index on (context, started_ts) covers both the count and the MAX.
pub fn migrate_v18(conn: &Connection) -> Result<(), String> {
    let had: i64 = conn
        .query_row("SELECT COUNT(*) FROM sqlite_master WHERE type = 'index' AND name = 'idx_play_events_track'", [], |r| r.get(0))
        .map_err(|e| e.to_string())?;
    conn.execute_batch(
        "CREATE INDEX IF NOT EXISTS idx_play_events_track ON play_events(track_id);
         CREATE INDEX IF NOT EXISTS idx_play_events_context ON play_events(context, started_ts);",
    )
    .map_err(|e| format!("create play_events indexes: {e}"))?;
    if had == 0 {
        crate::log::info("migration: v18 added play_events indexes (track_id; context, started_ts)");
    }
    meta_set(conn, "schema_version", "18")
}

/// v23 (2026-11-04): `pins.dbl`, what a double-click does (HOME.md §11.3a). Additive, idempotent.
pub fn migrate_v23(conn: &Connection) -> Result<(), String> {
    let has: i64 = conn
        .query_row("SELECT COUNT(*) FROM pragma_table_info('pins') WHERE name = 'dbl'", [], |r| r.get(0))
        .map_err(|e| e.to_string())?;
    if has == 0 {
        conn.execute_batch("ALTER TABLE pins ADD COLUMN dbl TEXT;")
            .map_err(|e| format!("add pins.dbl column: {e}"))?;
        crate::log::info("migration: v23 added pins.dbl");
    }
    meta_set(conn, "schema_version", "23")
}

/// v12 (2026-09-20): `pins.act` (PINS.md §8.4). Additive, idempotent. v10 is Song of the
/// Day and v11 is `playlist_refresh`, so the column the doc called v10 is v12.
pub fn migrate_v12(conn: &Connection) -> Result<(), String> {
    let has: i64 = conn
        .query_row("SELECT COUNT(*) FROM pragma_table_info('pins') WHERE name = 'act'", [], |r| r.get(0))
        .map_err(|e| e.to_string())?;
    if has == 0 {
        conn.execute_batch("ALTER TABLE pins ADD COLUMN act TEXT;")
            .map_err(|e| format!("add pins.act column: {e}"))?;
        crate::log::info("migration: v12 added pins.act");
    }
    meta_set(conn, "schema_version", "12")
}

/// Every pin, newest first — the order the cards show (PINS.md fork 4).
#[tauri::command]
pub async fn pins_list(app: tauri::AppHandle) -> Result<Vec<Pin>, String> {
    crate::db_thread::run(&app, move |db| {
        let conn = db.lock();
        let mut stmt = conn
            .prepare_cached("SELECT key, kind, data, pinned_at, act, dbl FROM pins ORDER BY pinned_at DESC")
            .map_err(|e| e.to_string())?;
        let rows = stmt
            .query_map([], |r| {
                Ok(Pin { key: r.get(0)?, kind: r.get(1)?, data: r.get(2)?, pinned_at: r.get(3)?, act: r.get(4)?, dbl: r.get(5)? })
            })
            .map_err(|e| e.to_string())?;
        let out: Result<Vec<Pin>, _> = rows.collect();
        out.map_err(|e| e.to_string())
    })
    .await
}

/// Pin an item. Pinning again refreshes the snapshot and keeps the original time, so a
/// re-pin does not jump to the front — and it keeps the `act` for the same reason: a verb
/// you set by hand survives a re-pin (PINS.md §8.6 step 7). `act` is therefore the verb a
/// NEW row starts with (the caller passes the Settings default); it never overwrites one.
#[tauri::command]
pub async fn pin_set(key: String, kind: String, data: Option<String>, act: Option<String>, dbl: Option<String>, app: tauri::AppHandle) -> Result<Pin, String> {
    crate::db_thread::run(&app, move |db| {
        let now = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_millis() as i64)
            .unwrap_or(0);
        let conn = db.lock();
        conn.execute(
            "INSERT INTO pins(key, kind, data, pinned_at, act, dbl) VALUES(?1, ?2, ?3, ?4, ?5, ?6)
             ON CONFLICT(key) DO UPDATE SET kind = excluded.kind, data = excluded.data",
            rusqlite::params![key, kind, data, now, act, dbl],
        )
        .map_err(|e| e.to_string())?;
        let (pinned_at, act, dbl): (i64, Option<String>, Option<String>) = conn
            .query_row("SELECT pinned_at, act, dbl FROM pins WHERE key = ?1", [&key], |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?)))
            .map_err(|e| e.to_string())?;
        crate::log::info(&format!("pin:set {key}"));
        Ok(Pin { key, kind, data, pinned_at, act, dbl })
    })
    .await
}

/// Set what a click on this pin does (PINS.md §8). Only a pinned key has a verb; an
/// unknown key is a no-op rather than an error, because the tile may have been unpinned
/// from another surface while the menu was open.
#[tauri::command]
pub async fn pin_act(key: String, act: String, double: Option<bool>, app: tauri::AppHandle) -> Result<bool, String> {
    crate::db_thread::run(&app, move |db| {
        if !matches!(act.as_str(), "play" | "shuffle" | "open") {
            return Err(format!("unknown pin act: {act}"));
        }
        let conn = db.lock();
        // `double`: the On Double Click row (HOME.md §11.3a). Two fixed statements, no SQL built.
        let sql = if double == Some(true) { "UPDATE pins SET dbl = ?2 WHERE key = ?1" } else { "UPDATE pins SET act = ?2 WHERE key = ?1" };
        let n = conn
            .execute(sql, rusqlite::params![key, act])
            .map_err(|e| e.to_string())?;
        if n > 0 {
            crate::log::info(&format!("pin:act {key} {act}"));
        }
        Ok(n > 0)
    })
    .await
}

#[tauri::command]
pub async fn pin_clear(key: String, app: tauri::AppHandle) -> Result<bool, String> {
    crate::db_thread::run(&app, move |db| {
        let conn = db.lock();
        let n = conn.execute("DELETE FROM pins WHERE key = ?1", [&key]).map_err(|e| e.to_string())?;
        if n > 0 {
            crate::log::info(&format!("pin:clear {key}"));
        }
        Ok(n > 0)
    })
    .await
}

/// Plays per pin, all time (PINS.md fork 5): a song counts its own play rows, a container
/// counts the rows played from it (`play_events.context` is the pin key). One statement
/// each; the log is thousands of rows and Home reads it whole anyway.
#[tauri::command]
pub async fn pin_play_counts(keys: Vec<String>, app: tauri::AppHandle) -> Result<Vec<(String, i64)>, String> {
    crate::db_thread::run(&app, move |db| {
        let conn = db.lock();
        let mut by_ctx = conn
            .prepare_cached("SELECT COUNT(*) FROM play_events WHERE context = ?1")
            .map_err(|e| e.to_string())?;
        let mut by_track = conn
            .prepare_cached("SELECT COUNT(*) FROM play_events WHERE track_id = ?1")
            .map_err(|e| e.to_string())?;
        let mut out = Vec::with_capacity(keys.len());
        for key in keys {
            let n: i64 = match key.strip_prefix("song:") {
                Some(id) => by_track.query_row([id], |r| r.get(0)),
                None => by_ctx.query_row([&key], |r| r.get(0)),
            }
            .map_err(|e| e.to_string())?;
            out.push((key, n));
        }
        Ok(out)
    })
    .await
}

/// v8 (2026-09-17): `local_playlists.expire_days` — a temporary web playlist's days
/// (PLAYLIST-WEB.md §10). NULL = kept (every playlist made before this).
pub fn migrate_v8(conn: &Connection) -> Result<(), String> {
    let has: i64 = conn
        .query_row("SELECT COUNT(*) FROM pragma_table_info('local_playlists') WHERE name = 'expire_days'", [], |r| r.get(0))
        .map_err(|e| e.to_string())?;
    if has == 0 {
        conn.execute_batch("ALTER TABLE local_playlists ADD COLUMN expire_days INTEGER;")
            .map_err(|e| format!("add expire_days column: {e}"))?;
        crate::log::info("migration: v8 added local_playlists.expire_days");
    }
    meta_set(conn, "schema_version", "8")
}

/// The ids marked dead within the last 7 days — the player's denylist at launch.
#[tauri::command]
pub async fn dead_ids_cached(app: tauri::AppHandle) -> Result<Vec<String>, String> {
    crate::db_thread::run(&app, move |db| {
        let conn = db.lock();
        let mut stmt = conn
            .prepare_cached("SELECT id FROM dead_ids WHERE marked_at >= ?1")
            .map_err(|e| e.to_string())?;
        let rows = stmt
            .query_map([now_secs() - DEAD_ID_TTL_SECS], |r| r.get::<_, String>(0))
            .map_err(|e| e.to_string())?;
        rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
    })
    .await
}

/// Mark ids dead (`reason`: "not-found" | "unavailable"). Returns the ids that had no
/// row before — first found dead on this install.
#[tauri::command]
pub async fn dead_ids_mark(ids: Vec<String>, reason: String, app: tauri::AppHandle) -> Result<Vec<String>, String> {
    crate::db_thread::run(&app, move |db| {
        let mut conn = db.lock();
        let tx = conn.transaction().map_err(|e| e.to_string())?;
        let now = now_secs();
        let mut fresh = Vec::new();
        for id in ids.iter().filter(|s| !s.is_empty()) {
            let n = tx
                .execute(
                    "INSERT INTO dead_ids(id, reason, first_seen, marked_at) VALUES(?1, ?2, ?3, ?3)
                     ON CONFLICT(id) DO NOTHING",
                    rusqlite::params![id, reason, now],
                )
                .map_err(|e| e.to_string())?;
            if n > 0 {
                fresh.push(id.clone());
            } else {
                tx.execute(
                    "UPDATE dead_ids SET reason = ?1, marked_at = ?2 WHERE id = ?3",
                    rusqlite::params![reason, now, id],
                )
                .map_err(|e| e.to_string())?;
            }
        }
        tx.commit().map_err(|e| e.to_string())?;
        if !fresh.is_empty() {
            crate::log::info(&format!("dead ids: {} new ({reason})", fresh.len()));
        }
        Ok(fresh)
    })
    .await
}

fn now_secs() -> i64 {
    std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_secs() as i64).unwrap_or(0)
}

/// A sync `error` event (DATA-ARCHITECTURE.md §7). `busy`: Apple's 429 back-off holds, so the
/// pass stopped on "too many requests", not on the network (APPLE-CALLS.md §6a). `background`:
/// the app started this pass itself, so the front end stays quiet about it.
fn emit_sync_error(app: &AppHandle, message: &str, counts: Option<(usize, u32)>) {
    let mut v = serde_json::json!({
        "phase": "error",
        "message": message,
        "busy": crate::apple_calls::backing_off().is_some(),
        "background": crate::apple_calls::in_background(),
    });
    if let Some((count, total)) = counts {
        v["count"] = count.into();
        v["total"] = total.into();
    }
    app.emit("library-sync", v).ok();
}

/// Sync library songs into the cache (DATA-ARCHITECTURE.md §5a, the cadence of 2026-09-29).
///
/// Which pass runs:
/// - `full: true` (the Library ⟳) → the full pass.
/// - no full pass on record, or the last one is 7 days old or more → the full pass (the weekly
///   pass; the only one that also re-pages every library artist).
/// - otherwise ONE `limit=1` call reads Apple's song count. It differs from the count the last
///   full pass stored → the full pass. It is the same → the **incremental** pass: newest first,
///   stop at the first page that holds a song we already have, upsert, never prune.
///
/// `signin: true` (the front end, after a sign-in, §5b): the first page of the full pass is read
/// first, and when it shows another Apple account's library the old library is forgotten
/// (`forget_account`) before anything is written. The page also serves as the count.
///
/// The full pass: pages fetched in parallel (≤5 concurrent), failed pages retried once one at a
/// time (never while Apple's back-off holds), and on completion the rows no longer in the
/// library are pruned and the clock and the count written. An incomplete full pass upserts what
/// it got, emits `{phase:"error"}`, and fails. `done` carries `changed`: how many rows really
/// changed, so the front end can skip its reload when nothing did.
///
/// `quick: true` (a click on the Library ⟳, or its Quick Refresh row, 2026-11-01) picks the
/// pass by the launch's rule above, but it is the user's: it goes out like the full ⟳ does.
/// Before, every ⟳ ran the full pass: 42 pages and every artist for 2 new songs (24 s).
///
/// The startup pass (`full` not true) is a background job (APPLE-CALLS.md §3): it skips its
/// turn while Apple's back-off holds. The ⟳ and the sign-in pass are the user's and go out.
#[tauri::command]
pub async fn library_sync(
    full: Option<bool>,
    signin: Option<bool>,
    quick: Option<bool>,
    app: AppHandle,
    apple_state: State<'_, AppleState>,
    db: State<'_, Db>,
) -> Result<u32, String> {
    let signin = signin.unwrap_or(false);
    if quick.unwrap_or(false) && !signin {
        crate::log::info("library: quick refresh (asked)");
        return library_sync_run(Some(false), false, app, apple_state, db).await;
    }
    if full.unwrap_or(false) || signin {
        return library_sync_run(full, signin, app, apple_state, db).await;
    }
    if crate::apple_calls::skip("library_sync") {
        return Ok(0);
    }
    crate::apple_calls::background("library_sync", library_sync_run(full, false, app, apple_state, db)).await
}

async fn library_sync_run(
    full: Option<bool>,
    signin: bool,
    app: AppHandle,
    apple_state: State<'_, AppleState>,
    db: State<'_, Db>,
) -> Result<u32, String> {
    if SYNC_IN_FLIGHT.swap(true, Ordering::SeqCst) {
        return Err("library sync already in progress".into());
    }
    let guard = SyncFlagGuard(app.clone());
    let account_generation = crate::library_export::account_generation();
    crate::library_export::sync_complete(false);
    // The sync's time, from here to the songs on screen (`done`), for the health report
    // (USAGE-COUNTS.md §20). The artist pass and the heal after `done` are not in it.
    let started = std::time::Instant::now();
    let mut fell_back = false;

    let dev = apple::developer_token()?;
    let user = apple_state
        .user_token
        .lock_or_recover()
        .clone()
        .ok_or("not connected to Apple Music")?;
    let provider = std::sync::Arc::new(AppleProvider::new(dev.clone(), user.clone()));

    app.emit("library-sync", serde_json::json!({ "phase": "start" })).ok();

    // Every failure after "start" says "error", or the Library ⟳ spins for ever and no toast
    // explains it (2026-09-29: the first page and the write returned with `?`).
    let fail = |e: String| {
        emit_sync_error(&app, &e, None);
        e
    };

    // The sign-in account check (§5b): the full pass's own first page, read first.
    let mut changed = 0usize;
    let mut first: Option<Page<Track>> = None;
    if signin {
        let page = provider.songs_page(0, 100, false).await.map_err(fail)?;
        let other = {
            let conn = db.lock();
            other_account(&conn, &page.items).map_err(fail)?
        };
        if other {
            let gone = {
                let mut conn = db.lock();
                forget_account(&mut conn).map_err(fail)?
            };
            changed += gone;
            // The ♥ marks and the Apple playlists on screen belong to the last account too.
            app.emit("apple-account-changed", ()).ok();
            crate::log::warn(&format!(
                "library: another Apple account signed in; forgot the last account's library ({gone} row(s)), its sync clock and its storefront"
            ));
        } else {
            crate::log::info("library: sign-in sync, same Apple account (or nothing cached)");
        }
        first = Some(page);
        crate::library_export::account_checked(account_generation);
    }

    let (last_full, known_total): (Option<i64>, Option<u32>) = {
        let conn = db.lock();
        if reread_old_upload_covers(&conn).map_err(fail)? {
            crate::log::info("library: old upload cover links found, so this pass re-reads every song");
        }
        (
            meta_get(&conn, META_FULL_SYNC_AT).and_then(|v| v.parse().ok()),
            meta_get(&conn, META_LIBRARY_TOTAL).and_then(|v| v.parse().ok()),
        )
    };
    let age = last_full.map(|t| now_secs() - t);
    let weekly = age.map(|a| a < 0 || a >= FULL_SYNC_EVERY_SECS).unwrap_or(true);
    // Apple's count, when a pass must ask for it: the sign-in page already holds it, else one
    // `limit=1` call. The ⟳ and the weekly pass do not ask; their first page tells them.
    let mut apple_total: Option<u32> = first.as_ref().map(|p| p.total);
    // S1 (ideas/apple-calls.md §3): Apple counts MORE songs than the last count. The
    // incremental pass runs first, and when its new songs explain the rise exactly, no full
    // pass follows (about 55 calls saved on such a launch).
    let mut explain: Option<u32> = None;
    let mut why = if full.unwrap_or(true) && !signin {
        "asked".to_string()
    } else if weekly {
        match age {
            Some(a) => format!("weekly, last full pass {}h ago", a / 3600),
            None => "no full pass on record".into(),
        }
    } else {
        let total = match apple_total {
            Some(t) => t,
            None => provider.songs_page(0, 1, false).await.map_err(fail)?.total,
        };
        apple_total = Some(total);
        match launch_pass(known_total, total) {
            LaunchPass::Incremental => String::new(),
            LaunchPass::Explain(rise) => {
                explain = Some(rise);
                String::new()
            }
            LaunchPass::Full => format!(
                "Apple counts {total} song(s), the last full pass {}",
                known_total.map(|k| k.to_string()).unwrap_or_else(|| "stored no count".into())
            ),
        }
    };

    if why.is_empty() {
        match sync_incremental(&app, provider.clone(), &db, age.unwrap_or(0), changed, explain).await? {
            Incremental::Done(n) => {
                let ms = started.elapsed().as_millis() as u64;
                crate::log::info(&format!("library: quick sync took {ms} ms"));
                crate::usage::note_sync(crate::usage::SyncKind::Quick, ms, 0);
                crate::library_export::sync_complete(true);
                // The songs are on screen: the lock goes, the tail follows (see SYNC_TAIL).
                drop(guard);
                let _tail = SYNC_TAIL.lock().await;
                // S3: an artist count that moved is filled from the new songs first.
                artist_catalog_pass(&app, &dev, &user, &db, false, true).await;
                crate::heal::pass(&app, &dev, &user, &db).await; // songs Apple sent with no play id
                crate::enrich::guests_pass(&app, &dev, &user, &db).await; // the new songs' guests (§5.6)
                return Ok(n);
            }
            // Not explained: a removal hides in the count, so the full pass runs. The rows
            // the incremental pass changed count toward `done`, or the Library would skip its
            // reload (the full pass finds them already written).
            Incremental::Unexplained { found, changed: c } => {
                changed += c;
                fell_back = true;
                why = format!("not explained: Apple counts +{}, the incremental pass found {found} new", explain.unwrap_or(0));
            }
        }
    }
    crate::log::info(&format!("library: full sync start ({why})"));

    // `kind` tells the Library ⟳'s hint which words fit: here `fetched` counts every song
    // read (ideas/apple-calls.md §4).
    let progress = |fetched: usize, total: u32| {
        app.emit(
            "library-sync",
            serde_json::json!({ "phase": "progress", "kind": "full", "fetched": fetched, "total": total }),
        )
        .ok();
    };

    // The first page tells us the total, unless the sign-in page or the count call already
    // did: then every page goes out in the parallel burst.
    let (mut all, total, from) = match (first, apple_total) {
        (Some(p), _) => (p.items, p.total, 100u32),
        (None, Some(t)) => (Vec::new(), t, 0u32),
        (None, None) => {
            let p = provider.songs_page(0, 100, false).await.map_err(fail)?;
            (p.items, p.total, 100u32)
        }
    };
    progress(all.len(), total);

    let offsets: Vec<u32> = (from..total).step_by(100).collect();
    let mut pages = futures::stream::iter(offsets.into_iter().map(|off| {
        let p = provider.clone();
        async move { (off, p.songs_page(off, 100, false).await) }
    }))
    .buffer_unordered(5);

    let mut failed: Vec<(u32, String)> = Vec::new();
    while let Some((off, r)) = pages.next().await {
        match r {
            Ok(page) => {
                all.extend(page.items);
                progress(all.len(), total);
            }
            Err(e) => failed.push((off, e)),
        }
    }
    drop(pages);

    // Second chance: transient blips usually clear once the parallel burst is over, so
    // retry stragglers one at a time. Never into a 429 (2026-09-29): while Apple's back-off
    // holds, a retry only adds to the load and fails the same way, so the rest are skipped.
    let mut errors: Vec<String> = Vec::new();
    for (off, first_err) in failed {
        if let Some(left) = crate::apple_calls::backing_off() {
            errors.push(format!("offset {off}: {first_err}; retry skipped (Apple back-off, {}s left)", left.as_secs()));
            continue;
        }
        match provider.songs_page(off, 100, false).await {
            Ok(page) => {
                all.extend(page.items);
                progress(all.len(), total);
            }
            Err(e) => errors.push(format!("offset {off}: {first_err}; retry: {e}")),
        }
    }

    let complete = errors.is_empty();
    // Prune only a pass that holds every song Apple counted. A 200 with `data: []` (or a
    // page that shifted under a delete on the phone) would otherwise wipe the Library until
    // the next full pass (2026-09-29). A short pass only leaves stale rows for a while.
    let prune = complete && all.len() as u64 >= total as u64;
    if complete && !prune {
        crate::log::warn(&format!("library: full sync got {}/{total} songs; not pruning", all.len()));
    }
    {
        let mut conn = db.lock();
        changed += write_tracks(&mut conn, &all, prune).map_err(fail)?;
    }

    if !complete {
        let message = format!("{} page(s) failed: {}", errors.len(), errors.join(" | "));
        crate::log::error(&format!("library: sync aborted at {}/{total}, {message}", all.len()));
        emit_sync_error(&app, &message, Some((all.len(), total)));
        return Err(format!("library sync incomplete — {message}"));
    }

    {
        let conn = db.lock();
        if let Err(e) = meta_set(&conn, META_FULL_SYNC_AT, &now_secs().to_string()) {
            crate::log::warn(&format!("library: full sync timestamp not written: {e}"));
        }
        // The count the next launch compares with: Apple's own number against Apple's own
        // number, so a library whose pages hold fewer songs than its count (a pass that
        // does not prune) still settles instead of running a full pass on every launch.
        if let Err(e) = meta_set(&conn, META_LIBRARY_TOTAL, &total.to_string()) {
            crate::log::warn(&format!("library: song count not written: {e}"));
        }
    }
    let ms = started.elapsed().as_millis() as u64;
    crate::log::info(&format!("library: full sync done, {} of {total} song(s), {changed} row(s) changed, {ms} ms", all.len()));
    let kind = if fell_back { crate::usage::SyncKind::Fallback } else { crate::usage::SyncKind::Full };
    crate::usage::note_sync(kind, ms, total);
    crate::library_export::sync_complete(true);
    // `done` before the artist pass (2026-10-23): on a first sign-in the cards waited 24 s
    // for it, about half of that the artist pages. `artists: true` says the pass follows.
    app.emit(
        "library-sync",
        serde_json::json!({ "phase": "done", "count": all.len(), "total": total, "changed": changed, "artists": true }),
    )
    .ok();
    // The songs are on screen: the lock goes, the tail follows (see SYNC_TAIL).
    drop(guard);
    let _tail = SYNC_TAIL.lock().await;
    // The artist pass rides the sync (HOME.md §10.3). Only the weekly pass re-pages every
    // artist without asking (so an artist swapped for another one heals within a week);
    // the other passes ask Apple's artist count first, one `limit=1` call.
    artist_catalog_pass(&app, &dev, &user, &db, weekly, false).await;
    // Songs Apple sent with no play id get their catalog copy (heal.rs), after `done`:
    // the Library is already on screen, and the heal's own event updates the map.
    crate::heal::pass(&app, &dev, &user, &db).await;
    // Every library song's catalog artists, the guests in Go to Artist ▸ (ideas/apple-calls.md
    // §5.6): the whole library once after v19, then only the songs not read yet.
    crate::enrich::guests_pass(&app, &dev, &user, &db).await;
    Ok(all.len() as u32)
}

/// Fill `artist_catalog` from `me/library/artists?include=catalog` after a sync
/// (HOME.md §10.3): catalog ids, artist photos and genres for every library artist, in
/// bulk, instead of one Apple call per artist on first sight.
///
/// `force` re-pages without asking; otherwise one `limit=1` call compares Apple's count
/// to the stored one and usually ends there. **Never fatal**: the songs are what a sync
/// promises, and a failed artist pass leaves the old rows in place and warns.
/// `from_new_songs` (S3, after an incremental pass): a moved count is first filled from the
/// new songs' library artists, and re-pages only when that cannot find them all.
///
/// It runs AFTER `done` (2026-10-23): the songs are on screen while it pages. `done` carries
/// `artists: true`, and this pass ends with `{phase:"artists"}`, failed or not, so Home holds
/// its artist calls (the photos, the New shelf) until the catalog ids are here.
async fn artist_catalog_pass(app: &AppHandle, dev: &str, user: &str, db: &State<'_, Db>, force: bool, from_new_songs: bool) {
    let client = apple::http_client();
    let written = match apple::sync_artist_catalog(&client, dev, user, db, force, from_new_songs).await {
        Ok(n) => n,
        Err(e) => {
            crate::log::warn(&format!("library: artist catalog pass failed: {e}"));
            0
        }
    };
    app.emit("library-sync", serde_json::json!({ "phase": "artists", "written": written })).ok();
}

/// The incremental pass: newest-added first, one page at a time, stop at the first
/// page that holds a song already cached (everything older is known too). Upserts
/// only — a removal on another device waits for the next full pass. The guard is a
/// page cap at the library total, so an unexpectedly all-new library ends anyway.
///
/// `explain` (S1, ideas/apple-calls.md §3): Apple counts this many songs more than the last
/// count. When the pass finds exactly that many new songs, the rise is explained: Apple's new
/// count is stored and the pass ends as usual. Otherwise it says so and announces nothing (no
/// `done`), and the caller runs the full pass.
enum Incremental {
    Done(u32),
    Unexplained { found: u32, changed: usize },
}

/// The launch's pass from Apple's count against the last stored one (DATA-ARCHITECTURE.md §5a,
/// S1): the same count → incremental; a rise → incremental that must explain it; a fall (a
/// removal) or no stored count → full.
#[derive(Debug, PartialEq)]
enum LaunchPass {
    Incremental,
    Explain(u32),
    Full,
}

fn launch_pass(known: Option<u32>, total: u32) -> LaunchPass {
    match known {
        Some(k) if k == total => LaunchPass::Incremental,
        Some(k) if total > k => LaunchPass::Explain(total - k),
        _ => LaunchPass::Full,
    }
}

async fn sync_incremental(
    app: &AppHandle,
    provider: std::sync::Arc<AppleProvider>,
    db: &State<'_, Db>,
    age_secs: i64,
    mut changed: usize,
    explain: Option<u32>,
) -> Result<Incremental, String> {
    let mut offset = 0u32;
    let mut new_total = 0u32;
    let mut pages = 0u32;
    let mut total = 0u32;
    loop {
        let page = match provider.songs_page(offset, 100, true).await {
            Ok(p) => p,
            Err(e) => {
                crate::log::warn(&format!("library: incremental sync failed at offset {offset}: {e}"));
                emit_sync_error(app, &e, Some((new_total as usize, total)));
                return Err(format!("library sync incomplete — {e}"));
            }
        };
        pages += 1;
        total = page.total;
        let (known, fresh) = {
            let mut conn = db.lock();
            let known = {
                let mut stmt = conn
                    .prepare_cached("SELECT 1 FROM tracks WHERE track_id = ?1 AND source = 'library'")
                    .map_err(|e| e.to_string())?;
                page.items
                    .iter()
                    .filter_map(track_key)
                    .filter(|id| stmt.exists([id.as_str()]).unwrap_or(false))
                    .count()
            };
            changed += write_tracks(&mut conn, &page.items, false)?;
            (known, page.items.len() - known)
        };
        new_total += fresh as u32;
        // `fetched` counts the NEW songs only, not the songs read (the ⟳'s hint, §4).
        app.emit("library-sync", serde_json::json!({ "phase": "progress", "kind": "incremental", "fetched": new_total, "total": total })).ok();
        let next = page.next_offset;
        if known > 0 || next.is_none() || offset + 100 >= total {
            break;
        }
        offset = next.unwrap_or(offset + 100);
    }
    if let Some(rise) = explain {
        if new_total != rise {
            crate::log::info(&format!("library: incremental does not explain +{rise} ({new_total} new): full sync"));
            return Ok(Incremental::Unexplained { found: new_total, changed });
        }
        crate::log::info(&format!("library: incremental explains +{rise} ({new_total} new)"));
        // The count the next launch compares with, as a full pass would store it.
        let conn = db.lock();
        if let Err(e) = meta_set(&conn, META_LIBRARY_TOTAL, &total.to_string()) {
            crate::log::warn(&format!("library: song count not written: {e}"));
        }
    }
    let count: u32 = {
        let conn = db.lock();
        conn.query_row("SELECT COUNT(*) FROM tracks WHERE source = 'library'", [], |r| r.get(0)).unwrap_or(0)
    };
    crate::log::info(&format!(
        "library: incremental sync done, {new_total} new in {pages} page(s), {changed} row(s) changed; apple total {total}, cached {count} (last full pass {}h ago)",
        age_secs / 3600
    ));
    // The caller's artist pass follows (`artists: true`, see `artist_catalog_pass`).
    app.emit("library-sync", serde_json::json!({ "phase": "done", "count": count, "total": total, "changed": changed, "artists": true })).ok();
    Ok(Incremental::Done(new_total))
}

#[cfg(test)]
mod launch_pass_tests {
    use super::*;

    /// 2026-10-15 (S1, ideas/apple-calls.md §3): a rise asks the incremental pass to explain
    /// it; only a fall or no stored count runs the full pass at launch.
    #[test]
    fn launch_pass_explains_a_rise_2026_10_15() {
        assert_eq!(launch_pass(Some(4042), 4042), LaunchPass::Incremental);
        assert_eq!(launch_pass(Some(4037), 4042), LaunchPass::Explain(5));
        assert_eq!(launch_pass(Some(4042), 4040), LaunchPass::Full);
        assert_eq!(launch_pass(None, 4042), LaunchPass::Full);
    }
}

#[cfg(test)]
mod account_tests {
    use super::*;

    fn song(lib: &str, cat: &str) -> Track {
        Track {
            library_id: Some(lib.into()),
            catalog_id: Some(cat.into()),
            title: format!("t{cat}"),
            artist_name: "a".into(),
            ..Default::default()
        }
    }

    fn db() -> Connection {
        let conn = Connection::open_in_memory().unwrap();
        init_db(&conn).unwrap();
        crate::playlists::init_tables(&conn).unwrap(); // the Apple mirror forget_account clears
        migrate_v3(&conn).unwrap(); // the ♥ mirror
        conn
    }

    #[test]
    fn old_upload_covers_cost_one_full_pass_and_no_uploads_cost_none_2026_11_06() {
        let plain = db();
        meta_set(&plain, META_FULL_SYNC_AT, "100").unwrap();
        assert!(!reread_old_upload_covers(&plain).unwrap());
        assert_eq!(meta_get(&plain, META_FULL_SYNC_AT).as_deref(), Some("100"));

        let uploads = db();
        meta_set(&uploads, META_FULL_SYNC_AT, "100").unwrap();
        uploads
            .execute(
                "INSERT INTO tracks(track_id, source, sort_key, json) VALUES('i.a', 'library', 'a', ?1)",
                [r#"{"artwork":{"urlTemplate":"https://store-037.blobstore.apple.com/a/image?X-Amz-Signature=1"}}"#],
            )
            .unwrap();
        assert!(reread_old_upload_covers(&uploads).unwrap());
        assert_eq!(meta_get(&uploads, META_FULL_SYNC_AT), None);
        // Once only: a later clock stays, whatever the rows still hold.
        meta_set(&uploads, META_FULL_SYNC_AT, "200").unwrap();
        assert!(!reread_old_upload_covers(&uploads).unwrap());
        assert_eq!(meta_get(&uploads, META_FULL_SYNC_AT).as_deref(), Some("200"));
    }

    // 2026-09-29: the sign-in account check and what it forgets.
    #[test]
    fn account_check_2026_09_29() {
        let mut conn = db();
        let sample = vec![song("i.A1", "1"), song("i.A2", "2")];
        // Nothing cached: never "another account".
        assert!(!other_account(&conn, &sample).unwrap());
        assert_eq!(write_tracks(&mut conn, &sample, false).unwrap(), 2);
        // The same rows again change nothing.
        assert_eq!(write_tracks(&mut conn, &sample, false).unwrap(), 0);
        // The same account: its library ids are in the cache.
        assert!(!other_account(&conn, &[song("i.A2", "2"), song("i.A9", "9")]).unwrap());
        // Another account: the same catalog songs, other library ids.
        assert!(other_account(&conn, &[song("i.B1", "1"), song("i.B2", "2")]).unwrap());
        // An empty sample is never another account.
        assert!(!other_account(&conn, &[]).unwrap());

        // Forget: a song with plays stays as 'seen'; the rest and the clocks go.
        conn.execute("INSERT INTO play_stats(track_id, partial_count) VALUES('1', 1)", []).unwrap();
        meta_set(&conn, META_FULL_SYNC_AT, "5").unwrap();
        meta_set(&conn, META_LIBRARY_TOTAL, "2").unwrap();
        meta_set(&conn, "storefront", "us").unwrap();
        meta_set(&conn, "queue_state", "{}").unwrap();
        conn.execute("INSERT INTO favorites(track_id, loved) VALUES('1', 1)", []).unwrap();
        conn.execute("INSERT INTO apple_playlists(playlist_id, position, json) VALUES('p.A', 0, '{}')", []).unwrap();
        conn.execute("INSERT INTO local_playlists(name, created_at, updated_at) VALUES('Mine', 0, 0)", []).unwrap();
        assert_eq!(forget_account(&mut conn).unwrap(), 2);
        // The last account's ♥ marks and Apple playlists go; a local playlist stays.
        let n = |sql: &str| conn.query_row(sql, [], |r| r.get::<_, i64>(0)).unwrap();
        assert_eq!(n("SELECT COUNT(*) FROM favorites"), 0);
        assert_eq!(n("SELECT COUNT(*) FROM apple_playlists"), 0);
        assert_eq!(n("SELECT COUNT(*) FROM local_playlists"), 1);
        let lib: i64 = conn.query_row("SELECT COUNT(*) FROM tracks WHERE source = 'library'", [], |r| r.get(0)).unwrap();
        let seen: i64 = conn.query_row("SELECT COUNT(*) FROM tracks WHERE source = 'seen'", [], |r| r.get(0)).unwrap();
        assert_eq!((lib, seen), (0, 1));
        assert!(meta_get(&conn, META_FULL_SYNC_AT).is_none());
        assert!(meta_get(&conn, META_LIBRARY_TOTAL).is_none());
        assert!(meta_get(&conn, "storefront").is_none());
        assert_eq!(meta_get(&conn, "queue_state").as_deref(), Some("{}"));
    }

    // 2026-09-29: the v18 play_events indexes exist, are used, and a second run is a no-op.
    #[test]
    fn play_events_indexes_2026_09_29() {
        let conn = db();
        migrate_v18(&conn).unwrap();
        migrate_v18(&conn).unwrap(); // idempotent: IF NOT EXISTS, same version written again
        assert_eq!(meta_get(&conn, "schema_version").as_deref(), Some("18"));
        let n: i64 = conn
            .query_row(
                "SELECT COUNT(*) FROM sqlite_master WHERE type = 'index' AND name IN ('idx_play_events_track', 'idx_play_events_context')",
                [],
                |r| r.get(0),
            )
            .unwrap();
        assert_eq!(n, 2);
        let plan = |sql: &str| -> String {
            conn.prepare(&format!("EXPLAIN QUERY PLAN {sql}"))
                .unwrap()
                .query_map([], |r| r.get::<_, String>(3))
                .unwrap()
                .map(|r| r.unwrap())
                .collect::<Vec<_>>()
                .join(" | ")
        };
        assert!(plan("SELECT COUNT(*) FROM play_events WHERE track_id = 'x'").contains("idx_play_events_track"));
        assert!(plan("SELECT COUNT(*) FROM play_events WHERE context = 'x'").contains("idx_play_events_context"));
        assert!(plan("SELECT MAX(started_ts) FROM play_events WHERE context = 'x'").contains("idx_play_events_context"));
    }
}

#[cfg(test)]
mod launch_read_tests {
    use super::*;
    use crate::model::{Artwork, PlayParams};

    // 2026-09-29: `library_tracks` sends the stored rows as they are (RawValue). The page it
    // sends must be the same text the old parse-and-write sent, for every row the sync writes.
    #[test]
    fn stored_rows_are_the_wire_shape_2026_09_29() {
        let mut conn = Connection::open_in_memory().unwrap();
        init_db(&conn).unwrap();
        let full = Track {
            library_id: Some("i.A".into()),
            catalog_id: Some("1".into()),
            title: "A \"quoted\" title · ü".into(),
            artist_name: "Artist".into(),
            album_name: Some("Album".into()),
            artwork: Some(Artwork { url_template: "https://x/{w}x{h}bb.jpg".into(), width: 100, height: 100, bg_color: None, text_colors: None }),
            duration_ms: Some(1000),
            track_number: Some(1),
            disc_number: Some(1),
            genres: vec!["Pop".into()],
            has_lyrics: true,
            release_date: Some("2020-01-01".into()),
            added_rank: Some(0),
            play_params: PlayParams { id: Some("i.A".into()), catalog_id: Some("1".into()), kind: Some("song".into()), is_library: true },
            ..Default::default()
        };
        let bare = Track { library_id: Some("i.B".into()), title: "B".into(), artist_name: "b".into(), ..Default::default() };
        write_tracks(&mut conn, &[full, bare], false).unwrap();
        let rows: Vec<String> = conn
            .prepare("SELECT json FROM tracks WHERE source = 'library' ORDER BY sort_key")
            .unwrap()
            .query_map([], |r| r.get(0))
            .unwrap()
            .map(|r| r.unwrap())
            .collect();
        let typed = Page {
            items: rows.iter().map(|s| serde_json::from_str::<Track>(s).unwrap()).collect::<Vec<_>>(),
            total: 2,
            next_offset: None,
        };
        let raw = Page {
            items: rows.iter().map(|s| serde_json::value::RawValue::from_string(s.clone()).unwrap()).collect::<Vec<_>>(),
            total: 2,
            next_offset: None,
        };
        assert_eq!(serde_json::to_string(&raw).unwrap(), serde_json::to_string(&typed).unwrap());
    }
}
