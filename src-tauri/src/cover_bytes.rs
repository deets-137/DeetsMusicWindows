//! One cover download for the Windows media session and AirPlay (MEDIA-SESSION.md §3, §4).
//!
//! An outside reader of the media session (DeskThing on a Car Thing, a widget) gets no
//! thumbnail from a link reference, so `smtc.rs` sets the cover as bytes. AirPlay sends bytes
//! to the speaker too. Both ask here, so a song's cover downloads once.
//!
//! - One size: Apple's template at `PX`, not the page's `artwork_url`, whose size follows the
//!   window and changes in the middle of a song when the full player opens.
//! - A saved upload cover is read from disk (`upload_art::link_bytes`). A signed blobstore
//!   link is never fetched.
//! - The last `KEEP` covers stay in memory. Two callers that ask for the same cover at once
//!   share one download (both ask within the same `np_publish`).
//! - A download stops after `LIMIT`. Errors come back in the tool's own words; the caller logs.

use std::collections::{HashMap, VecDeque};
use std::sync::{Arc, Mutex, OnceLock};
use std::time::Duration;

use tokio::sync::oneshot;

use crate::bridge::NpState;
use crate::lock::LockExt;

/// The cover size asked of Apple's `{w}x{h}` template.
pub const PX: u32 = 600;
/// Covers kept in memory: pause and play, Previous and a repeated song need no download.
const KEEP: usize = 8;
const LIMIT: Duration = Duration::from_secs(10);
/// A 600 px cover is about 50 to 120 KB. This only stops a wrong reply.
const MAX_BYTES: usize = 5_000_000;

#[derive(Clone)]
pub struct Cover {
    pub mime: &'static str,
    pub bytes: Arc<Vec<u8>>,
}

type Reply = Result<Cover, String>;

#[derive(Default)]
struct State {
    kept: VecDeque<(String, Cover)>,
    /// Downloads in progress, by address: the callers that wait for each.
    busy: HashMap<String, Vec<oneshot::Sender<Reply>>>,
}

static STATE: Mutex<Option<State>> = Mutex::new(None);

fn with_state<T>(f: impl FnOnce(&mut State) -> T) -> T {
    let mut guard = STATE.lock_or_recover();
    f(guard.get_or_insert_with(State::default))
}

/// The cover address for a now-playing state: the template at `PX`, else `artwork_url` (a
/// song with no template). Never a signed blobstore link.
///
/// On a station, `artwork_url` only: the page takes the template from the queue's current entry
/// (np-bus.ts), which the player does not follow in radio mode (player.ts `emitModelProgress`),
/// so it can be an older song's cover. `artwork_url` is MusicKit's playing item.
pub fn url_of(np: &NpState) -> Option<String> {
    let usable = |u: &&str| !u.is_empty() && !crate::upload_art::is_signed(u);
    let px = PX.to_string();
    np.artwork_template
        .as_deref()
        .filter(|_| np.station.is_none())
        .filter(usable)
        .map(|t| t.replace("{w}", &px).replace("{h}", &px).replace("{f}", "jpg"))
        .or_else(|| np.artwork_url.as_deref().filter(usable).map(str::to_string))
}

/// The cover's bytes: from memory, from a download already running, or from a new one.
pub async fn get(url: &str) -> Reply {
    enum Next {
        Done(Cover),
        Wait(oneshot::Receiver<Reply>),
        Fetch,
    }
    let next = with_state(|s| {
        if let Some(i) = s.kept.iter().position(|(u, _)| u == url) {
            let hit = s.kept.remove(i).expect("index from position");
            let cover = hit.1.clone();
            s.kept.push_back(hit); // the newest use goes last; the oldest leaves first
            return Next::Done(cover);
        }
        if let Some(waiting) = s.busy.get_mut(url) {
            let (tx, rx) = oneshot::channel();
            waiting.push(tx);
            return Next::Wait(rx);
        }
        s.busy.insert(url.to_string(), Vec::new());
        Next::Fetch
    });
    match next {
        Next::Done(cover) => Ok(cover),
        Next::Wait(rx) => rx.await.unwrap_or_else(|_| Err("the shared download stopped".into())),
        Next::Fetch => {
            // If this future is dropped mid-download, the guard frees the waiters (they get an
            // error) so the address is not busy for ever.
            let mut guard = Busy(Some(url.to_string()));
            let reply = fetch(url).await;
            let waiting = with_state(|s| {
                if let Ok(cover) = &reply {
                    s.kept.retain(|(u, _)| u != url);
                    s.kept.push_back((url.to_string(), cover.clone()));
                    while s.kept.len() > KEEP {
                        s.kept.pop_front();
                    }
                }
                s.busy.remove(url).unwrap_or_default()
            });
            guard.0 = None; // the entry is gone: a later caller's own entry must stay
            for tx in waiting {
                let _ = tx.send(reply.clone());
            }
            reply
        }
    }
}

struct Busy(Option<String>);
impl Drop for Busy {
    fn drop(&mut self) {
        if let Some(url) = self.0.take() {
            with_state(|s| s.busy.remove(&url));
        }
    }
}

fn client() -> Result<&'static reqwest::Client, String> {
    static CLIENT: OnceLock<Option<reqwest::Client>> = OnceLock::new();
    CLIENT
        .get_or_init(|| reqwest::Client::builder().timeout(LIMIT).build().ok())
        .as_ref()
        .ok_or_else(|| "no HTTP client".to_string())
}

async fn fetch(url: &str) -> Reply {
    if crate::upload_art::is_link(url) {
        let link = url.to_string();
        return tauri::async_runtime::spawn_blocking(move || crate::upload_art::link_bytes(&link))
            .await
            .map_err(|e| e.to_string())?
            .map(|(mime, bytes)| Cover { mime, bytes: Arc::new(bytes) })
            .ok_or_else(|| "the saved upload cover is not on disk yet".to_string());
    }
    if !(url.starts_with("https://") || url.starts_with("http://")) {
        return Err("not a web address".into());
    }
    let r = client()?.get(url).send().await.map_err(|e| e.to_string())?;
    if !r.status().is_success() {
        return Err(format!("HTTP {}", r.status()));
    }
    let png = r
        .headers()
        .get("content-type")
        .and_then(|v| v.to_str().ok())
        .is_some_and(|ct| ct.starts_with("image/png"));
    let bytes = r.bytes().await.map_err(|e| e.to_string())?;
    if bytes.is_empty() || bytes.len() > MAX_BYTES {
        return Err(format!("a reply of {} bytes", bytes.len()));
    }
    Ok(Cover { mime: if png { "image/png" } else { "image/jpeg" }, bytes: Arc::new(bytes.to_vec()) })
}

#[cfg(test)]
mod tests {
    use super::*;

    fn np(template: Option<&str>, url: Option<&str>) -> NpState {
        NpState {
            artwork_template: template.map(str::to_string),
            artwork_url: url.map(str::to_string),
            ..Default::default()
        }
    }

    #[test]
    fn url_of_sizes_the_template_2026_12_04() {
        let n = np(Some("https://is1.mzstatic.com/a/{w}x{h}bb.{f}"), Some("https://is1.mzstatic.com/a/1180x1180bb.jpg"));
        assert_eq!(url_of(&n).as_deref(), Some("https://is1.mzstatic.com/a/600x600bb.jpg"));
    }

    #[test]
    fn url_of_falls_back_and_never_takes_a_signed_link_2026_12_04() {
        let signed = "https://cvws.blobstore.apple.com/x/y.jpg?sig=1";
        let saved = "http://cover.localhost/upload/abc";
        assert_eq!(url_of(&np(Some(signed), Some(saved))).as_deref(), Some(saved));
        assert_eq!(url_of(&np(None, Some("https://s.example/st.jpg"))).as_deref(), Some("https://s.example/st.jpg"));
        assert_eq!(url_of(&np(Some(signed), Some(signed))), None);
        assert_eq!(url_of(&np(Some(""), None)), None);
    }

    #[test]
    fn url_of_on_a_station_takes_the_playing_item_2026_12_04() {
        let mut n = np(Some("https://is1.mzstatic.com/old/{w}x{h}bb.{f}"), Some("https://is1.mzstatic.com/now/480x480bb.jpg"));
        n.station = Some("Apple Music 1".into());
        assert_eq!(url_of(&n).as_deref(), Some("https://is1.mzstatic.com/now/480x480bb.jpg"));
    }
}
