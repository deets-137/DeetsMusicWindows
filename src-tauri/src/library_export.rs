//! On-demand, paired library snapshots for DeetsFetch.
use crate::{db_thread, library, lock::LockExt, model::Track};
use rusqlite::Connection;
use serde_json::{json, Value};
use std::sync::{atomic::{AtomicU64, Ordering::SeqCst}, Arc, Mutex};
use tauri::{AppHandle, Manager};

static SESSION: Mutex<Option<String>> = Mutex::new(None);
static ACCOUNT: AtomicU64 = AtomicU64::new(0);
static CHECKED: AtomicU64 = AtomicU64::new(0);
static INCOMPLETE: std::sync::atomic::AtomicBool = std::sync::atomic::AtomicBool::new(false);

pub fn sync_complete(complete: bool) {
    INCOMPLETE.store(!complete, SeqCst);
}
static CACHE: Mutex<Option<Arc<Snapshot>>> = Mutex::new(None);
static BUILD: tokio::sync::Mutex<()> = tokio::sync::Mutex::const_new(());
const STALE: &str = "Library changed. Refresh the results.";
const WAIT: &str = "Library sync is not complete.";

pub fn invalidate() {
    SESSION.lock_or_recover().take();
    CACHE.lock_or_recover().take();
}

pub fn signing_in() {
    ACCOUNT.fetch_add(1, SeqCst);
    invalidate();
}

pub fn account_generation() -> u64 {
    ACCOUNT.load(SeqCst)
}

pub fn account_checked(generation: u64) {
    CHECKED.fetch_max(generation, SeqCst);
}

pub fn session(app: &AppHandle) -> Result<String, String> {
    if !app.state::<crate::settings::Settings>().get().agent_control {
        return Err("Agent control is off.".into());
    }
    let mut current = SESSION.lock_or_recover();
    if current.is_none() {
        let mut bytes = [0u8; 16];
        getrandom::getrandom(&mut bytes).map_err(|e| e.to_string())?;
        *current = Some(format!("{:032x}", u128::from_le_bytes(bytes)));
    }
    Ok(current.clone().unwrap())
}

pub fn check(app: &AppHandle, expected: &str) -> Result<(), String> {
    if session(app)? != expected {
        return Err("Player session changed. Reconnect.".into());
    }
    Ok(())
}

// TEMP triggers live on DM's single writer connection. SQLite rolls back the
// counter with the edit. No schema migration or work before the first request.
fn counter(db: &Connection) -> rusqlite::Result<i64> {
    if !db.prepare("SELECT 1 FROM sqlite_temp_master WHERE name='fetch_revision'")?.exists([])? {
        let tx = db.unchecked_transaction()?;
        tx.execute_batch("CREATE TEMP TABLE fetch_revision(n INTEGER);
                          INSERT INTO fetch_revision VALUES (1);")?;
        for table in ["tracks", "local_playlists", "local_playlist_tracks", "apple_playlists", "apple_playlist_tracks"] {
            for op in ["INSERT", "DELETE", "UPDATE"] {
                let when = match (table, op) {
                    ("tracks", "INSERT") => "WHEN NEW.source='library'",
                    ("tracks", "DELETE") => "WHEN OLD.source='library'",
                    ("tracks", _) => "WHEN (OLD.source='library' OR NEW.source='library')
                        AND (OLD.source IS NOT NEW.source OR OLD.json IS NOT NEW.json
                        OR OLD.track_id IS NOT NEW.track_id OR OLD.sort_key IS NOT NEW.sort_key)",
                    ("local_playlists", "UPDATE") => "WHEN OLD.name IS NOT NEW.name",
                    _ => "",
                };
                tx.execute_batch(&format!("CREATE TEMP TRIGGER fetch_{table}_{op} AFTER {op} ON main.{table}
                    {when} BEGIN UPDATE fetch_revision SET n=n+1; END;"))?;
            }
        }
        tx.commit()?;
    }
    db.query_row("SELECT n FROM fetch_revision", [], |r| r.get(0))
}

fn ready() -> bool {
    !library::library_sync_busy() && !INCOMPLETE.load(SeqCst) && account_generation() == CHECKED.load(SeqCst)
}

pub async fn revision(app: &AppHandle, expected: &str) -> Result<Option<String>, String> {
    check(app, expected)?;
    if !ready() { return Ok(None); }
    let n = db_thread::run(app, |db| {
        let conn = db.lock();
        if !conn.prepare("SELECT 1 FROM meta WHERE key='full_sync_at'").and_then(|mut q| q.exists([])).map_err(|e| e.to_string())? {
            return Ok(None);
        }
        counter(&conn).map(Some).map_err(|e| e.to_string())
    }).await?;
    check(app, expected)?;
    Ok(n.filter(|_| ready()).map(|n| format!("{expected}.{n}")))
}

#[tauri::command]
pub async fn fetch_validate(app: AppHandle, session: String, revision: Option<String>) -> Result<(), String> {
    validate(&app, &session, revision.as_deref()).await
}

pub async fn validate(app: &AppHandle, session: &str, version: Option<&str>) -> Result<(), String> {
    check(app, session)?;
    if let Some(v) = version {
        if revision(app, session).await?.as_deref() != Some(v) { return Err(STALE.into()); }
    }
    Ok(())
}

struct Snapshot {
    version: String,
    rows: Vec<Value>,
    albums: Vec<Vec<String>>,
}

fn read(db: &Connection) -> rusqlite::Result<(Vec<String>, Vec<Value>)> {
    let mut stmt = db.prepare("SELECT json FROM tracks WHERE source='library' ORDER BY sort_key, rowid")?;
    let songs = stmt.query_map([], |r| r.get(0))?.collect::<Result<Vec<String>, _>>()?;
    let mut stmt = db.prepare("SELECT 'playlist:local:' || id, name, 'local',
        (SELECT count(*) FROM local_playlist_tracks t WHERE t.playlist_id=p.id) FROM local_playlists p
        UNION ALL SELECT 'playlist:' || playlist_id, json_extract(json,'$.name'), 'apple',
        json_extract(json,'$.trackCount') FROM apple_playlists ORDER BY 1")?;
    let lists = stmt.query_map([], |r| Ok(json!({"kind":"playlist","id":r.get::<_,String>(0)?,
        "title":r.get::<_,String>(1)?, "source":r.get::<_,String>(2)?, "count":r.get::<_,Option<u32>>(3)?})))?
        .collect::<Result<Vec<_>, _>>()?;
    Ok((songs, lists))
}

async fn snapshot(app: &AppHandle, session: &str, version: &str) -> Result<Arc<Snapshot>, String> {
    let _building = BUILD.lock().await;
    validate(app, session, Some(version)).await?;
    if let Some(hit) = CACHE.lock_or_recover().as_ref().filter(|s| s.version == version).cloned() {
        return Ok(hit);
    }
    let (songs, lists) = db_thread::run(app, |db| read(&db.lock()).map_err(|e| e.to_string())).await?;
    // Pass the stored JSON through as a string. Only the short-lived worker
    // parses the track objects and uses private artwork keys for grouping.
    let grouped = crate::bridge::ask(app, "fetch-group", json!({"songs":songs.join("\n"),"version":version})).await?;
    let mut rows = grouped["rows"].as_array().ok_or("Invalid library rows")?.clone();
    rows.extend(lists);
    let albums = serde_json::from_value(grouped["albums"].clone()).map_err(|e| e.to_string())?;
    let result = Arc::new(Snapshot { version:version.into(), rows, albums });
    validate(app, session, Some(version)).await?;
    *CACHE.lock_or_recover() = Some(result.clone());
    let weak = Arc::downgrade(&result);
    tauri::async_runtime::spawn(async move {
        tokio::time::sleep(std::time::Duration::from_secs(120)).await;
        let mut cache = CACHE.lock_or_recover();
        if cache.as_ref().is_some_and(|s| weak.ptr_eq(&Arc::downgrade(s))) { cache.take(); }
    });
    Ok(result)
}

fn offset(cursor: Option<&str>, version: &str) -> Result<usize, String> {
    let Some(cursor) = cursor else { return Ok(0) };
    let (v, n) = cursor.rsplit_once(':').ok_or(STALE)?;
    if v != version { return Err(STALE.into()); }
    n.parse().map_err(|_| STALE.into())
}

pub async fn page(app: &AppHandle, session: &str, known: Option<&str>, cursor: Option<&str>) -> Result<Value, String> {
    let version = revision(app, session).await?.ok_or(WAIT)?;
    let start = offset(cursor, &version)?;
    if cursor.is_none() && known == Some(&version) {
        return Ok(json!({"schema":1,"session":session,"revision":version,"unchanged":true}));
    }
    let data = snapshot(app, session, &version).await?;
    if start > data.rows.len() { return Err(STALE.into()); }
    let end = (start + 200).min(data.rows.len());
    let next = (end < data.rows.len()).then(|| format!("{version}:{end}"));
    Ok(json!({"schema":1,"session":session,"revision":version,"rows":&data.rows[start..end],"cursor":next}))
}

pub async fn album(app: &AppHandle, session: &str, version: &str, id: &str) -> Result<Vec<Track>, String> {
    let index: usize = offset(Some(id), version)?;
    let data = snapshot(app, session, version).await?;
    let keys = data.albums.get(index).ok_or(STALE)?.clone();
    db_thread::run(app, move |db| {
        let conn = db.lock();
        keys.iter().map(|key| library::track_by_id(&conn, key).ok_or_else(|| STALE.to_string())).collect()
    }).await
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn account_switch_discards_old_snapshot_and_ignores_late_sync() {
        // Only this test touches the process-local companion state. No
        // player, Apple credentials or persistent database is involved.
        let previous = account_generation();
        *SESSION.lock_or_recover() = Some("previous".into());
        *CACHE.lock_or_recover() = Some(Arc::new(Snapshot {
            version: "previous.1".into(),
            rows: vec![json!({"kind":"song","id":"song:1"})],
            albums: vec![vec!["1".into()]],
        }));
        signing_in();
        let next = account_generation();
        assert!(next > previous);
        assert!(SESSION.lock_or_recover().is_none());
        assert!(CACHE.lock_or_recover().is_none());
        assert!(!ready());

        // Completion from the previous account must not unlock any data.
        account_checked(previous);
        sync_complete(true);
        assert!(!ready());
        sync_complete(false);
        account_checked(next);
        assert!(!ready());
        sync_complete(true);
        assert!(ready());
        assert!(offset(Some("previous.1:200"), "next.1").is_err());
    }

    #[test]
    fn revision_follows_committed_library_changes_only() {
        let db = Connection::open_in_memory().unwrap();
        library::init_db(&db).unwrap();
        crate::playlists::init_tables(&db).unwrap();
        let n = counter(&db).unwrap();
        db.execute_batch("INSERT INTO tracks(track_id,source,json) VALUES('a','seen','{}');
            BEGIN; UPDATE tracks SET source='library'; ROLLBACK;").unwrap();
        assert_eq!(counter(&db).unwrap(), n);
        assert!(read(&db).unwrap().0.is_empty());
        db.execute_batch("UPDATE tracks SET source='library';
            INSERT INTO local_playlists(name,created_at,updated_at) VALUES('Test',1,1);
            INSERT INTO local_playlist_tracks VALUES(1,0,'{}');
            INSERT INTO apple_playlists VALUES('p.1',0,'{\"name\":\"Mix\",\"trackCount\":9}');").unwrap();
        assert_eq!(counter(&db).unwrap(), n+4);
        let (tracks, lists) = read(&db).unwrap();
        assert_eq!(tracks.len(), 1);
        assert_eq!(lists[0]["count"], 1);
        assert_eq!(lists[1]["count"], 9);
        db.execute_batch("UPDATE tracks SET json=json;
            UPDATE local_playlists SET name='Renamed'; DELETE FROM apple_playlists;
            DELETE FROM tracks;").unwrap();
        assert_eq!(counter(&db).unwrap(), n+7);
    }

    #[test]
    fn cursor_belongs_to_one_revision_and_player() {
        assert_eq!(offset(Some("a.1:200"),"a.1").unwrap(), 200);
        for bad in ["a.2:200","b.1:200","a.1:-1","200"] {
            assert!(offset(Some(bad),"a.1").is_err());
        }
    }
}
