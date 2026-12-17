// Last.fm listener counts, front-end side (docs/features/LISTENERS.md).
//
// How many people on Last.fm have heard a song: the "rarity" of a song for a user who
// cares. Rust (`lastfm_listeners` in lastfm.rs) asks Last.fm once per song and caches the
// answer for a month; this module is the read side the UI will call. It makes no call of
// its own and holds a memory map, so a pane opened twice asks Rust once.
//
// The song badge on Now Playing reads it (§4), the artist facts box (§6), the album facts
// box (§7) and the song facts box (§8) too, with their open / folded state on a narrow card.

import { invoke } from "@tauri-apps/api/core";
import type { Track } from "./library";
import { setting } from "./settings-store";
import { albumForms, songForms } from "./lastfm-names";
import { countExpired, onReadAccess, readsEnabled } from "./lastfm-reads";

export interface ListenCount {
  /** "have" — Last.fm knows the song. "none" — it does not. */
  state: "have" | "none";
  /** Distinct Last.fm users who scrobbled it at least once. */
  listeners: number;
  /** Every scrobble of it, all users. */
  playcount: number;
  /** The song's page on last.fm. */
  url?: string;
  /** Last.fm's top tags for the song (the song facts box, §8). Missing on a row kept before
   *  2026-10-17; the song page's own ask fills it. */
  tags?: string[];
  /** The song's wiki summary as Last.fm sends it (HTML). */
  wiki?: string;
  /** When Last.fm answered, ms since the epoch. */
  fetchedAt: number;
}

/** *Count a song's plays by* › Exact title (`listenCount`, LISTENERS.md §10.2). */
export const exactCount = (): boolean => setting("listenCount") === "exact";

/** The same key `play_stats` and the Plays column use: catalog first, then library. An exact
 *  count is another answer for the same song, so it is kept under its own key. */
const keyOf = (t: Track) => {
  const key = t.catalogId ?? t.libraryId ?? "";
  return key && exactCount() ? `exact:${key}` : key;
};

/** The name forms to ask for a song, as the setting says. */
export const askForms = (artist: string, title: string) => songForms(artist, title, exactCount());

const held = new Map<string, Promise<ListenCount | null>>();
const dates = new Map<string, number>();
onReadAccess(() => {
  held.clear();
  dates.clear();
});

/**
 * The Last.fm counts for a song. `null` when this build has no Last.fm key, the song has
 * no artist or title, or Last.fm could not be reached (the next ask tries again). The
 * promise is shared, so two callers in flight make one round trip.
 */
export function listenersFor(t: Track): Promise<ListenCount | null> {
  const key = keyOf(t);
  if (!key) return Promise.resolve(null);
  if (dates.has(key) && countExpired(dates.get(key)!)) {
    held.delete(key);
    dates.delete(key);
  }
  let p = held.get(key);
  if (!p) {
    p = invoke<ListenCount | null>("lastfm_listeners", { trackId: key, artist: t.artistName ?? "", title: t.title, forms: askForms(t.artistName ?? "", t.title) })
      .then((v) => {
        if (v && held.get(key) === p) dates.set(key, v.fetchedAt);
        return v;
      })
      .catch(() => {
        if (held.get(key) === p) held.delete(key);
        return null;
      });
    held.set(key, p);
  }
  return p;
}

/** An artist's Last.fm facts (`artist.getInfo`, LISTENERS.md §6). */
export interface ArtistInfo {
  state: "have" | "none";
  listeners: number;
  playcount: number;
  /** Last.fm's top tags, most applied first. */
  tags: string[];
  onTour: boolean;
  url?: string;
  fetchedAt: number;
}

/** An album's Last.fm facts (`album.getInfo`, LISTENERS.md §7). */
export interface AlbumInfo {
  state: "have" | "none";
  listeners: number;
  playcount: number;
  /** Last.fm's top tags, as given (the year tags kept, his call). */
  tags: string[];
  /** The wiki summary as Last.fm sends it (HTML); the box shows `wikiSentences` of it. */
  wiki?: string;
  url?: string;
  fetchedAt: number;
}

/**
 * One shared ask per key, and the answer kept once it lands. `now(key)` reads the kept answer
 * at once, so a view that draws again (or opens the same artist or album again) draws its box
 * in the FIRST paint: the hero does not draw centered and then jump (his ask, 2026-10-13: no
 * jitter). Only the very first open of a name waits for the answer.
 */
function asker<T extends { fetchedAt: number }>() {
  const held = new Map<string, Promise<T | null>>();
  const known = new Map<string, T | null>();
  onReadAccess(() => {
    if (!readsEnabled()) return;
    for (const key of held.keys()) {
      if (!known.get(key)) {
        held.delete(key);
        known.delete(key);
      }
    }
  });
  const now = (key: string) => {
    const v = known.get(key);
    if (v && countExpired(v.fetchedAt)) {
      known.delete(key);
      held.delete(key);
      return undefined;
    }
    return v;
  };
  return {
    ask(key: string, run: () => Promise<T | null>): Promise<T | null> {
      now(key);
      let p = held.get(key);
      if (!p) {
        p = run().then(
          (v) => {
            if (held.get(key) === p) known.set(key, v);
            return v;
          },
          () => {
            if (held.get(key) === p) {
              held.delete(key);
              known.set(key, null); // settle the current view, allow another ask
            }
            return null;
          },
        );
        held.set(key, p);
      }
      return p;
    },
    now,
    /** A fresh answer (presentation mode's re-read) replaces the kept one. */
    keep(key: string, v: T): void {
      known.set(key, v);
      held.set(key, Promise.resolve(v));
    },
  };
}

const artists = asker<ArtistInfo>();
const albums = asker<AlbumInfo>();
const artistKey = (name: string) => name.trim().toLowerCase();
const albumKey = (artist: string, album: string) => `${artist.trim().toLowerCase()}\u001f${album.trim().toLowerCase()}`;

/**
 * The Last.fm facts for an artist, by name. `null` when the row *Show artist info on the
 * artist's page* (`showArtistInfo`) is off (no call is made), this build has no key, or
 * Last.fm could not be reached. Shared per name, like `listenersFor`. Its own row since
 * 2026-10-12 (his call), when the DevTools flag `deets.dev.artistBox` was removed.
 */
export function artistInfoFor(name: string): Promise<ArtistInfo | null> {
  const key = artistKey(name);
  if (!key || !setting("showArtistInfo")) return Promise.resolve(null);
  return artists.ask(key, () => invoke<ArtistInfo | null>("lastfm_artist_info", { name: name.trim() }));
}

/** The artist's facts if they have landed already this session, for the first paint.
 *  `undefined` while the answer is still on its way (the box holds its place under reduced
 *  motion, info-box.ts); `null` for no answer and with the row off. */
export function artistInfoNow(name: string): ArtistInfo | null | undefined {
  return setting("showArtistInfo") ? artists.now(artistKey(name)) : null;
}

/**
 * The Last.fm facts for an album, by Apple's artist and album names. Last.fm is asked under
 * `albumForms` (Spotify's form first, then Apple's; LISTENERS.md §7.1). `null` when the row
 * *Show album info on the album's page* (`showAlbumInfo`) is off (no call), no key, or no
 * answer.
 */
export function albumInfoFor(artist: string, album: string): Promise<AlbumInfo | null> {
  const forms = albumForms(artist, album);
  if (!forms.length || !setting("showAlbumInfo")) return Promise.resolve(null);
  return albums.ask(albumKey(artist, album), () =>
    invoke<AlbumInfo | null>("lastfm_album_info", { artist: artist.trim(), album: album.trim(), forms }),
  );
}

/** The album's facts if they have landed already this session, for the first paint;
 *  `undefined` and `null` as `artistInfoNow` has them. */
export function albumInfoNow(artist: string, album: string): AlbumInfo | null | undefined {
  return setting("showAlbumInfo") ? albums.now(albumKey(artist, album)) : null;
}

/**
 * A fresh read for presentation mode (PresentationMode.md): Last.fm is asked when the stored
 * answer is older than `maxAgeMs` (Rust floors it at a minute), and the new answer replaces the
 * kept one, so the box shows it too. `null` with the row off, no key, or no answer.
 */
export async function artistInfoFresh(name: string, maxAgeMs: number): Promise<ArtistInfo | null> {
  const key = artistKey(name);
  if (!key || !setting("showArtistInfo")) return null;
  const v = await invoke<ArtistInfo | null>("lastfm_artist_info", { name: name.trim(), maxAgeMs }).catch(() => null);
  if (v) artists.keep(key, v);
  return v;
}

/** The album's fresh read, as `artistInfoFresh`. */
export async function albumInfoFresh(artist: string, album: string, maxAgeMs: number): Promise<AlbumInfo | null> {
  const forms = albumForms(artist, album);
  if (!forms.length || !setting("showAlbumInfo")) return null;
  const v = await invoke<AlbumInfo | null>("lastfm_album_info", { artist: artist.trim(), album: album.trim(), forms, maxAgeMs }).catch(() => null);
  if (v) albums.keep(albumKey(artist, album), v);
  return v;
}

// ── the song facts box (LISTENERS.md §8) ──
//
// The same `lastfm_listeners` call the badge makes, asked with `facts`, so a song kept before
// its tags were is asked once more. Its own memory, beside the badge's: the box reads the
// answer at once in the first paint (`songInfoNow`), as the album's does.

const songs = asker<ListenCount>();

/** The facts for a song's page. `null` with *Show song info on the song's page*
 *  (`showSongInfo`) off (no call), no key, no artist or title, or no answer. */
export function songInfoFor(t: Track): Promise<ListenCount | null> {
  const key = keyOf(t);
  if (!key || !setting("showSongInfo")) return Promise.resolve(null);
  return songs.ask(key, () =>
    invoke<ListenCount | null>("lastfm_listeners", { trackId: key, artist: t.artistName ?? "", title: t.title, facts: true, forms: askForms(t.artistName ?? "", t.title) }),
  );
}

/** The song's facts if they have landed already this session; `undefined` and `null` as
 *  `artistInfoNow` has them. */
export function songInfoNow(t: Track): ListenCount | null | undefined {
  const key = keyOf(t);
  return key && setting("showSongInfo") ? songs.now(key) : null;
}

/** The song's fresh read for presentation mode, as `artistInfoFresh`. By the names the box
 *  carries (`data-song`, `data-artist`, `data-title`), since the view holds no Track. */
export async function songInfoFresh(key: string, artist: string, title: string, maxAgeMs: number): Promise<ListenCount | null> {
  if (!key || !setting("showSongInfo")) return null;
  const v = await invoke<ListenCount | null>("lastfm_listeners", { trackId: key, artist, title, maxAgeMs, facts: true, forms: askForms(artist, title) }).catch(() => null);
  if (v) songs.keep(key, v);
  return v;
}

/** The song's kept answer by its key, for presentation mode's first paint. */
export const songInfoByKey = (key: string): ListenCount | null | undefined => (setting("showSongInfo") ? songs.now(key) : null);

/** The key a song's facts are kept under: catalog first, then library (`play_stats`'s). */
export const songInfoKey = keyOf;

/** A facts box on a narrow card: open or folded under its *Artist Info* / *Album Info* line.
 *  The last choice is kept for the next artist or album and across restarts (his call,
 *  2026-10-12; one choice for both boxes); closed by default. A per-viewer convenience, so
 *  localStorage, not a setting. */
const INFO_OPEN_KEY = "deets.artistInfo.open";
export function infoBoxOpen(): boolean {
  try {
    return localStorage.getItem(INFO_OPEN_KEY) === "1";
  } catch {
    return false;
  }
}

/** The *Artist Info* / *Album Info* line was clicked: open or fold the box, and remember it.
 *  Handled in each view's click listener (collection-card.ts, search-card.ts). */
export function toggleInfoBox(btn: HTMLElement): void {
  const wrap = btn.closest<HTMLElement>(".artist-info-wrap");
  if (!wrap) return;
  const open = wrap.dataset.open !== "1";
  wrap.dataset.open = open ? "1" : "0";
  btn.setAttribute("aria-expanded", String(open));
  try {
    localStorage.setItem(INFO_OPEN_KEY, open ? "1" : "0");
  } catch {
    /* not kept: the box still opens now */
  }
}

/** 1234 → "1.2K", 4 567 890 → "4.6M"; under a thousand as is. One decimal under 10 of a unit,
 *  none from 10. A count that rounds up to the next unit takes it: 999 999 is "1.0M", not
 *  "1000K" (a test of the song box, 2026-10-17; tests/fmt-count.test.ts). */
export function fmtCount(n: number): string {
  const unit = (v: number, s: string) => {
    const one = Math.round(v * 10) / 10;
    return one >= 10 ? `${Math.round(v)}${s}` : `${one.toFixed(1)}${s}`;
  };
  if (n >= 999_500) return unit(n / 1_000_000, "M");
  if (n >= 1_000) return unit(n / 1_000, "K");
  return String(n);
}
