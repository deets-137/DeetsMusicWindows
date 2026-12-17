// Now Playing card — the transport strip (cover · title/artist · scrubber · prev/play/next),
// driven by real MusicKit playback state. Extracted from main.ts into the card registry so
// it can be mounted into a slot like any other card (in midi it's anchored to the top slot).
// Volume lives in the titlebar chrome, not here.

import {
  playPause, nextTrack, prevTrack, toggleShuffle, cycleRepeat, getRepeat, isShuffleOn, stopStation, onPlayerState, onPlayerProgress, seekToFraction,
  getVolume, setVolume, toggleMute, isMuted, onVolumeChange, type PlayerState, type PlayerProgress,
} from "./player";
import { playlistCoverFor, onPlaylistCoverChange } from "./playlist-cover";
import { makeSlider } from "./slider";
import { mountVinyl } from "./vinyl";
import { setting, onSettingsChange } from "./settings-store";
import { listenersFor, fmtCount, type ListenCount } from "./listeners";
import { onReadAccess } from "./lastfm-reads";
import { openUrl } from "@tauri-apps/plugin-opener";
import { ICON_VOL, ICON_MUTE } from "./volume-icons";
import { wireWheelVolume } from "./wheel-volume";
import { mountAirplay, type AirplayMount } from "./airplay";
import { onTracksChange } from "./track-store";
import { watchAlbumColor } from "./album-color";
import { requestCard } from "./layout-bus";
import * as queue from "./queue";
import { resolveEntry, artURL, coverArtPx } from "./queue-rows";
import { openContextMenu } from "./context-menu";
import { addTrackToLibrary, libraryAddOffered, libraryAddEnabled, onLibraryAddChange } from "./library-add";
import { favoriteOffered, isLoved, toggleLoved, onFavoritesChange } from "./favorites";
import { songMenu } from "./media-menu";
import { ICON_SHRINK } from "./card-grow";
import { closeFullPlayer, fullPlayerAvailable, isFullPlayer, openFullPlayer } from "./full-player";

const ICON_PLUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>';
const ICON_CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7" /></svg>';
import { explicitBadge } from "./library-card";
import type { CardDef } from "./cards";
import { rowDrag, registerDropTarget } from "./row-drag";
import { dropToPlay } from "./drop-actions";
import { WEB_ROOMS } from "./platform";

export const ICON_PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>';
// The cover placeholder: the ♪ glyph in a one-line box (styles.css .np__art-glyph).
export const GLYPH_NOTE = '<span class="np__art-glyph" aria-hidden="true">♪</span>';
// The Last.fm counts badge (LISTENERS.md §4; his calls 2026-10-12): "N Plays | M Listeners" at
// the right of the title block in the full player, "N Plays" on the cover's bottom-right
// corner in Max. Two elements, one paint; CSS shows the one for the place. Both hints are in
// ONBOARDING.md §1.
const LISTEN_HINT_COVER = "Plays of this song on Last.fm. Opens its Last.fm page";
const LISTEN_HINT_META = "Plays and listeners of this song on Last.fm. Opens its Last.fm page";
export const ICON_PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" /></svg>';

/** Exported for the grand opening's preview player (onboarding-preview.ts), which draws this same
 *  card with its own song: one markup, so the preview is the card. */
export const TEMPLATE = `
  <div class="np np--idle">
    <div class="np__aurora" aria-hidden="true"></div>
    <div class="np__art" id="np-art" aria-hidden="true">${GLYPH_NOTE}</div>
    <button class="panel__action np__close" type="button" aria-label="Back to the cards" title="Back to the cards">${ICON_SHRINK}</button>
    <div class="np__center">
      <div class="np__meta">
        <div class="np__line">
          <span class="np__title" id="np-title"><span class="np__title-text">Not playing</span></span>
          <span class="np__explicit" id="np-explicit"></span>
        </div>
        <div class="np__line">
          <span class="np__artist" id="np-artist"></span>
        </div>
        <span class="np__album" id="np-album"></span>
        <button class="np__listen np__listen--meta" id="np-listen-meta" type="button" title="${LISTEN_HINT_META}" hidden></button>
      </div>
      <div class="np__scrub scrub">
        <div class="scrub__track"><div class="scrub__fill"></div></div>
        <span class="scrub__handle" aria-hidden="true"></span>
        <span class="np__live" aria-hidden="true">LIVE</span>
      </div>
      <div class="np__times" aria-hidden="true"><span id="np-elapsed">0:00</span><span id="np-remaining">0:00</span></div>
      <div class="np__bottom">
        <div class="np__left">
          <button class="panel__action np__shuffle" id="np-shuffle" type="button" aria-label="Shuffle" aria-pressed="false" title="Shuffles the songs after this one">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <defs>
                <!-- The "passes under" cue. Feather cuts the lower wire into two stubs, which
                     reads as a gap the moment the wires part. Instead the wire is WHOLE and a
                     soft hole in this mask fades it out at the crossing only; the hole closes
                     while they run parallel, because nothing crosses then. Black and white
                     here are mask luminance, not palette colors — a mask has no other alphabet. -->
                <radialGradient id="np-sh-fade">
                  <stop class="np__sh-stop" offset="0" stop-color="#000" stop-opacity="1"></stop>
                  <stop class="np__sh-stop" offset="0.45" stop-color="#000" stop-opacity="1"></stop>
                  <stop offset="1" stop-color="#000" stop-opacity="0"></stop>
                </radialGradient>
                <mask id="np-sh-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
                  <rect x="0" y="0" width="24" height="24" fill="#fff" stroke="none"></rect>
                  <circle cx="12" cy="12" r="4.5" fill="url(#np-sh-fade)" stroke="none"></circle>
                </mask>
              </defs>
              <!-- One glyph for both states (his call, 2026-10-12: a helix for "on" was tried
                   and did not read at 14 px): the filled square says the mode is on, and the
                   cross-the-wires run answers each press. -->
              <g class="np__sh-up">
                <polyline points="16 3 21 3 21 8"></polyline>
                <line x1="4" y1="20" x2="21" y2="3"></line>
              </g>
              <!-- The mask sits on a still wrapper, so the hole stays put in the icon's frame
                   while the wire inside it turns. -->
              <g mask="url(#np-sh-mask)">
                <g class="np__sh-dn">
                  <polyline points="21 16 21 21 16 21"></polyline>
                  <line x1="4" y1="4" x2="21" y2="21"></line>
                </g>
              </g>
            </svg>
          </button>
          <button class="panel__action np__repeat" id="np-repeat" type="button" aria-label="Repeat" aria-pressed="false" data-state="off" title="Repeats the list, then one song, then off">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <polyline points="17 1 21 5 17 9"></polyline>
              <path d="M3 11V9a4 4 0 0 1 4-4h14"></path>
              <polyline points="7 23 3 19 7 15"></polyline>
              <path d="M21 13v2a4 4 0 0 1-4 4H3"></path>
            </svg>
            <span class="np__repeat-one" aria-hidden="true">1</span>
          </button>
          <button class="panel__action np__summon" id="np-summon" type="button" aria-label="Show queue" title="Shows the Queue card: what plays next">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <line x1="3" y1="6" x2="13" y2="6"></line>
              <line x1="3" y1="12" x2="13" y2="12"></line>
              <line x1="3" y1="18" x2="13" y2="18"></line>
              <path d="M17 8.5 22 12 17 15.5z" fill="none"></path>
            </svg>
          </button>
          <button class="panel__action np__search" id="np-search" type="button" aria-label="Show search" title="Shows the Search card: all of Apple Music">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"></circle><path d="M15.5 15.5 21 21"></path></svg>
          </button>
        </div>
        <div class="np__controls">
          <button class="np__btn" type="button" aria-label="Previous" title="Plays the song before this one">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6v12h2V6zM20 6 10 12 20 18z" /></svg>
          </button>
          <button class="np__btn np__btn--play" id="np-playpause" type="button" aria-label="Play" title="Play">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
          </button>
          <button class="np__btn" type="button" aria-label="Next" title="Plays the next song">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6 14 12 4 18zM16 6v12h2V6z" /></svg>
          </button>
        </div>
        <div class="np__right">
          <button class="panel__action np__fav" id="np-fav" type="button" aria-label="Favorite" aria-pressed="false" title="Favorite" disabled hidden>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z"></path></svg>
          </button>
          <button class="panel__action np__add" id="np-add" type="button" aria-label="Add to Library" title="Add to Library" disabled hidden>
            <svg viewBox="0 0 24 24" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
          </button>
        </div>
      </div>
      <div class="np__vol">
        <button class="panel__action np__vol-mute" id="np-vol-mute" type="button" aria-label="Mute" aria-pressed="false" title="Turns the sound off and on"></button>
        <div class="scrub np__vol-scrub" id="np-vol-scrub">
          <div class="scrub__track"><div class="scrub__fill"></div></div>
          <span class="scrub__handle" aria-hidden="true"></span>
        </div>
        <button class="panel__action np__airplay ap-square" id="np-airplay" type="button" aria-label="AirPlay" data-state="idle" title="Plays on a speaker or TV on your network">
          <svg viewBox="0 0 24 24" aria-hidden="true"><mask id="ap-cut-np" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="white" stroke="none"></rect><path class="ap-cut" d="M8 21l4-5 4 5z" fill="black" stroke="black"></path></mask><circle class="ap-ring" cx="12" cy="12" r="8" mask="url(#ap-cut-np)"></circle><path class="ap-caret" d="M8 21l4-5 4 5z"></path></svg>
        </button>
      </div>
    </div>
  </div>`;

export const nowPlayingCard: CardDef = {
  id: "now-playing",
  title: "Now Playing",
  mount(host) {
    host.innerHTML = TEMPLATE;

    const playBtn = host.querySelector<HTMLElement>("#np-playpause")!;
    const npArt = host.querySelector<HTMLElement>("#np-art");
    const npTitle = host.querySelector<HTMLElement>("#np-title");
    const npArtist = host.querySelector<HTMLElement>("#np-artist");
    const npAlbum = host.querySelector<HTMLElement>("#np-album");
    const npBadge = host.querySelector<HTMLElement>("#np-explicit");
    // The explicit badge sits after the title while the title fits. When the title is
    // cut off, the badge moves to the right end of the artist line. The badge is always
    // measured in the title line first, so the choice can't oscillate. The full song
    // and artist are the hover box's job now (src/hint.ts owns `.np` as a row shape).
    const placeBadge = () => {
      if (!npTitle || !npBadge || !npArtist) return;
      npTitle.after(npBadge);
      if (npTitle.scrollWidth > npTitle.clientWidth) npArtist.after(npBadge);
    };
    let titleKey = ""; // title + badge last placed — re-measured only on change
    // A cut-off title slides to its end while the pointer rests on it (his call, 2026-10-12:
    // the badge or the card's width may cut it). The text sits in its own span, so the box
    // keeps its clip while the span moves; the time comes from the distance and the skin's
    // rate token. Reduced motion: styles.css leaves the ellipsis in place.
    const titleText = npTitle?.querySelector<HTMLElement>(".np__title-text") ?? document.createElement("span");
    npTitle?.addEventListener("pointerenter", () => {
      if (!npTitle) return;
      const over = npTitle.scrollWidth - npTitle.clientWidth;
      if (over <= 0) return;
      const rate = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--np-title-scroll-rate")) || 40;
      npTitle.style.setProperty("--np-title-shift", `${-over}px`);
      npTitle.style.setProperty("--np-title-scroll-dur", `${Math.round((over / rate) * 1000)}ms`);
      npTitle.classList.add("is-scrolling");
    });
    npTitle?.addEventListener("pointerleave", () => npTitle?.classList.remove("is-scrolling"));
    const npElapsed = host.querySelector<HTMLElement>("#np-elapsed");
    const npRemaining = host.querySelector<HTMLElement>("#np-remaining");
    const fmt = (s: number) => {
      const t = Math.max(0, Math.floor(s));
      return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
    };
    const npEl2 = host.querySelector<HTMLElement>(".np");
    const prevBtn = host.querySelector<HTMLButtonElement>('.np__controls [aria-label="Previous"]');
    const nextBtn = host.querySelector<HTMLButtonElement>('.np__controls [aria-label="Next"]');

    // Drive the icon, title/artist, cover, and radio transport caps from playback
    // state. A LIVE station has no seek and no skip (STATIONS.md §1): `.np--live`
    // swaps the scrubber for a LIVE marker and the prev/next buttons disable.
    let onStation = false; // radio mode → the menu offers Stop Station
    let artKey = ""; // what the cover box currently shows — rebuilt only on change
    let shownEntry: ReturnType<typeof queue.getCurrent> = null; // the queue entry the cover shows
    let lastState: PlayerState | undefined;
    // The cover box's art slot: the Press record player where it is on (docs/features/VINYL.md),
    // the plain cover everywhere else.
    const vinyl = npArt ? mountVinyl(npArt, GLYPH_NOTE) : null;
    let liveNow = false;
    let lastDuration = 0;
    // The two mode squares (NEXT-VERSION §12, §14): Repeat cycles off → all → one and hides
    // in radio mode (a station never repeats); Shuffle shows pressed while the mode is on.
    const repeatBtn = host.querySelector<HTMLButtonElement>("#np-repeat");
    const shuffleBtn = host.querySelector<HTMLButtonElement>("#np-shuffle");
    let refit = () => {}; // the transport-row stack check (below) — a hidden square changes the row's need
    const REPEAT_LABEL = { off: "Repeat", all: "Repeat all", one: "Repeat one" } as const;
    const REPEAT_HINT = {
      off: "Repeats the list, then one song, then off",
      all: "Repeats the list. Press again: one song",
      one: "Repeats this song. Press again: off",
    } as const;
    const paintModes = (repeat: PlayerState["repeat"], shuffle: boolean, station: boolean) => {
      if (repeatBtn) {
        repeatBtn.dataset.state = repeat;
        repeatBtn.setAttribute("aria-pressed", String(repeat !== "off"));
        repeatBtn.setAttribute("aria-label", REPEAT_LABEL[repeat]);
        repeatBtn.title = REPEAT_HINT[repeat];
        if (repeatBtn.hidden !== station) {
          repeatBtn.hidden = station;
          refit();
        }
      }
      if (shuffleBtn) {
        shuffleBtn.setAttribute("aria-pressed", String(shuffle));
        // Off → the list goes on in order (unshuffle) or stays as shuffled: Settings › Playback › Shuffle off plays.
        shuffleBtn.title = shuffle
          ? setting("shuffleOff") === "order" ? "Shuffle is on. Press again to play the list in order" : "Shuffle is on. Press again to turn it off"
          : "Shuffles the songs after this one";
      }
    };
    paintModes(getRepeat(), isShuffleOn(), false); // the persisted modes, before the first state event
    const render = (s: PlayerState) => {
      onStation = !!s.station;
      paintModes(s.repeat, s.shuffle, onStation);
      playBtn.innerHTML = s.playing ? ICON_PAUSE : ICON_PLAY;
      playBtn.setAttribute("aria-label", s.playing ? "Pause" : "Play");
      playBtn.title = s.playing ? "Pause" : "Play";
      // Between songs MusicKit reports no item for a beat. The queue already knows what
      // is about to play, so fill the gap from its current entry instead of showing the
      // placeholder and the "Not playing" text for a frame (the between-songs jitter).
      const cur = queue.getCurrent();
      const next = !s.station && cur ? resolveEntry(cur) : undefined;
      const title = s.title ?? next?.title;
      const artist = s.artist ?? next?.artistName;
      const album = s.album ?? next?.albumName;
      // "Show cover: Playlist" (PLAYLISTS.md §11): a song from a playlist with a saved cover
      // shows that cover; everything else (and the tint) stays on the album.
      const px = coverArtPx();
      const artwork = (s.station ? undefined : playlistCoverFor(cur?.context, px)) ?? s.artworkUrl ?? artURL(next, px) ?? undefined;
      const text = title ?? "Not playing";
      const badge = next ? explicitBadge(next) : "";
      if (npArtist) npArtist.textContent = artist ?? (s.station ? s.station.name : "");
      // data-cid: the hover hint reads the song's writers off it (CREDITS.md §7, hint.ts).
      if (npEl2) {
        if (cur?.catalogId) npEl2.dataset.cid = cur.catalogId;
        else delete npEl2.dataset.cid;
      }
      if (npTitle && `${text}|${badge}` !== titleKey) {
        titleKey = `${text}|${badge}`;
        titleText.textContent = text;
        npTitle.classList.remove("is-scrolling");
        if (npBadge) npBadge.innerHTML = badge;
        placeBadge();
      }
      if (npAlbum) npAlbum.textContent = album ?? "";
      // The cover is rebuilt ONLY when the artwork or station changes: state fires on
      // every play/pause/loading tick, and re-creating the <img> each time flashed the
      // placeholder between identical covers.
      // The song's identity, not its cover, decides a record's slide: two songs from one
      // album share a cover but are still two records.
      // The queue entry alone names a song: MusicKit's title lags a beat behind a song change,
      // and a key built from both slid the record twice.
      const song = s.station ? `station:${s.station.id}|${title ?? ""}` : `song:${cur?.catalogId ?? cur?.libraryId ?? title ?? ""}`;
      const key = `${artwork ?? ""}|${s.station?.name ?? ""}|${song}`;
      // Radio: between two station songs MusicKit reports the station with no title and no
      // cover for a moment. That is a gap, not a song: keep the record that is up (the log
      // showed record → ♪ → record, 143 ms apart, at the start of a station).
      const radioGap = !!s.station && !title;
      if (npArt && vinyl && key !== artKey && !(radioGap && artKey)) {
        artKey = key;
        // The turn's direction from the queue, the one place that knows it: after Previous the
        // song we left waits first in Up Next. A list of songs shown took a run of Previous
        // presses for steps forward, and the next Next then turned back (the stress test,
        // 2026-10-20). A station or a jump has no answer here; vinyl.ts falls back to its list.
        const left = shownEntry;
        const up = queue.getUpcoming()[0];
        const same = (a?: { catalogId?: string; libraryId?: string } | null, b?: { catalogId?: string; libraryId?: string } | null) =>
          !!a && !!b && ((!!a.catalogId && a.catalogId === b.catalogId) || (!!a.libraryId && a.libraryId === b.libraryId));
        const hist = queue.getHistory();
        const back = same(left, up) ? true : same(left, hist[hist.length - 1]) ? false : undefined;
        shownEntry = cur ?? null;
        vinyl.show(song, artwork, back);
        npArt.querySelector(".np__station")?.remove();
        // Radio: the station's name rides the cover as a hover chip (STATIONS.md §3b).
        if (s.station) {
          const chip = document.createElement("span");
          chip.className = "np__station";
          chip.textContent = s.station.name;
          npArt.appendChild(chip);
        }
      }
      const live = !!s.station?.live;
      liveNow = live;
      vinyl?.playing(s.playing);
      npEl2?.classList.toggle("np--live", live);
      // Idle (nothing queued, no station): the aurora goes dark so the card matches its
      // neighbors instead of glowing over an empty placeholder (Glass).
      npEl2?.classList.toggle("np--idle", !title && !s.station);
      if (prevBtn) prevBtn.disabled = live;
      if (nextBtn) nextBtn.disabled = live;
    };
    const unsubState = onPlayerState((s) => {
      lastState = s;
      render(s);
    });
    // The setting flipped or a playlist's cover changed: redraw from the last state.
    const unsubCover = onPlaylistCoverChange(() => {
      if (lastState) render(lastState);
    });

    playBtn.addEventListener("click", () => {
      playPause("np-card").catch((e) => console.error("[player] play/pause failed:", e));
    });

    // Prev / Next — native skip within MusicKit's fed window.
    host.querySelector<HTMLElement>('.np__controls [aria-label="Previous"]')?.addEventListener("click", () => {
      prevTrack("np-card").catch((e) => console.error("[player] prev failed:", e));
    });
    host.querySelector<HTMLElement>('.np__controls [aria-label="Next"]')?.addEventListener("click", () => {
      nextTrack("np-card").catch((e) => console.error("[player] next failed:", e));
    });

    // Add to Library square (option B, 2026-09-10), the tray panel's four states: hidden
    // (toggle off / no catalog id), "+" to add, a spinner while adding, and a check once
    // the song is in the library. Re-evaluated on every song
    // change, library reload, and toggle flip.
    const addBtn = host.querySelector<HTMLButtonElement>("#np-add");
    const currentTrack = () => {
      const cur = queue.getCurrent();
      return cur ? resolveEntry(cur) : undefined;
    };
    let adding = false;
    const setAdd = (state: "hidden" | "idle" | "add" | "added" | "busy") => {
      if (!addBtn) return;
      addBtn.hidden = state === "hidden";
      addBtn.disabled = state !== "add";
      addBtn.classList.toggle("is-busy", state === "busy");
      addBtn.innerHTML = state === "added" ? ICON_CHECK : ICON_PLUS;
      addBtn.setAttribute("aria-label", state === "added" ? "In your library" : "Add to Library");
      addBtn.title = state === "added" ? "In your library" : "Add to Library";
    };
    const refreshAdd = () => {
      // The toggle is the only thing that removes it; on the web there is no library (WebRooms.md §9.3 F).
      if (WEB_ROOMS || !libraryAddEnabled()) return setAdd("hidden");
      const t = currentTrack();
      if (!t?.catalogId) return setAdd("idle"); // nothing playing / no catalog id: greyed, in place
      if (adding) return setAdd("busy");
      setAdd(libraryAddOffered(t) ? "add" : "added");
    };
    addBtn?.addEventListener("click", () => {
      const t = currentTrack();
      if (!t || adding) return;
      adding = true;
      refreshAdd();
      addTrackToLibrary(t)
        .catch((e) => console.error("[np] add to library", e))
        .finally(() => {
          adding = false;
          refreshAdd();
        });
    });
    const unsubAddState = onPlayerState(refreshAdd);
    const unsubAddTracks = onTracksChange(refreshAdd, "np.add");
    const unsubAddToggle = onLibraryAddChange(refreshAdd);
    refreshAdd();

    // The Last.fm counts badge (LISTENERS.md §4). One ask per song change while the row is on;
    // listeners.ts holds the promise and Rust the month's cache. A station's songs get it too
    // (his call, 2026-10-13); a live broadcast, a song with no id, a song Last.fm does not
    // know, or the row off: no badge. A click opens the song's page.
    // The cover badge is appended AFTER the record player mounts: mountVinyl empties the cover
    // box (vinyl.ts `box.replaceChildren()`), so a badge in the template would be gone. The
    // record's slots are placed before the station chip and stay under the badge (z-index).
    const listenCover = document.createElement("button");
    listenCover.className = "np__listen np__listen--cover";
    listenCover.id = "np-listen-cover";
    listenCover.type = "button";
    listenCover.title = LISTEN_HINT_COVER;
    listenCover.hidden = true;
    npArt?.appendChild(listenCover);
    const listenMeta = host.querySelector<HTMLElement>("#np-listen-meta");
    let listenKey = ""; // the song the badge is for, or "" for none
    let listenUrl: string | undefined;
    const paintListen = (c: ListenCount | null) => {
      const have = !!c && c.state === "have";
      listenUrl = have ? c.url : undefined;
      if (listenCover) {
        listenCover.hidden = !have;
        if (have) listenCover.textContent = `${fmtCount(c.playcount)} Plays`;
      }
      if (listenMeta) {
        listenMeta.hidden = !have;
        if (have) listenMeta.innerHTML = `<span class="np__listen-line">${fmtCount(c.playcount)} Plays</span><span class="np__listen-line">${fmtCount(c.listeners)} Listeners</span>`;
      }
    };
    const refreshListen = () => {
      const t = lastState?.station?.live ? undefined : currentTrack();
      const key = setting("showListeners") && !WEB_ROOMS && t ? (t.catalogId ?? t.libraryId ?? "") : "";
      if (key === listenKey) return;
      listenKey = key;
      paintListen(null);
      if (!key || !t) return;
      void listenersFor(t).then((c) => {
        if (listenKey === key) paintListen(c); // the song moved on while Last.fm answered
      });
    };
    const openListen = () => {
      if (listenUrl) void openUrl(listenUrl);
    };
    listenCover?.addEventListener("click", openListen);
    listenMeta?.addEventListener("click", openListen);
    const offReadAccess = onReadAccess(() => {
      listenKey = "\0";
      refreshListen();
    });
    const unsubListenState = onPlayerState(refreshListen);
    const unsubListenSetting = onSettingsChange((k) => {
      if (k !== "showListeners" && k !== "listenCount") return;
      listenKey = "\0"; // never a real key: the next refresh repaints
      refreshListen();
    });
    refreshListen();

    // ♥ square (NEXT-VERSION §3): hidden without consent or a catalog id; filled
    // when loved. Optimistic — favorites.ts flips the state and rolls back on error.
    const favBtn = host.querySelector<HTMLButtonElement>("#np-fav");
    const refreshFav = () => {
      if (!favBtn) return;
      favBtn.hidden = WEB_ROOMS || !libraryAddEnabled(); // same consent as the "+"; only the toggle removes it
      const t = currentTrack();
      if (!favoriteOffered(t)) { // nothing playing / no catalog id: greyed, in place
        favBtn.disabled = true;
        favBtn.setAttribute("aria-pressed", "false");
        favBtn.dataset.state = "off";
        return;
      }
      favBtn.disabled = false;
      const on = isLoved(t);
      favBtn.setAttribute("aria-pressed", String(on));
      favBtn.dataset.state = on ? "on" : "off";
      favBtn.setAttribute("aria-label", on ? "Unfavorite" : "Favorite");
      favBtn.title = on ? "Unfavorite" : "Favorite";
    };
    favBtn?.addEventListener("click", () => {
      const t = currentTrack();
      if (!favoriteOffered(t)) return;
      toggleLoved(t).catch((e) => console.error("[np] favorite", e));
    });
    const unsubFavState = onPlayerState(refreshFav);
    const unsubFavChange = onFavoritesChange(refreshFav);
    const unsubFavToggle = onLibraryAddChange(refreshFav);
    const unsubFavTracks = onTracksChange(refreshFav, "np.fav");
    refreshFav();

    // Stage volume row (max only, CSS-gated): the same app gain the titlebar pill
    // drives, on the horizontal scrubber primitive. onVolumeChange keeps every
    // control in step whoever moved the level. The AirPlay square opens the
    // "Play on" panel (airplay.ts); the pill's panel has the same square for mini/midi.
    const volMute = host.querySelector<HTMLButtonElement>("#np-vol-mute");
    const volScrub = host.querySelector<HTMLElement>("#np-vol-scrub");
    let unsubVolume = () => {};
    let airplay: AirplayMount | null = null;
    const airplaySquare = host.querySelector<HTMLElement>("#np-airplay");
    if (airplaySquare && WEB_ROOMS) airplaySquare.hidden = true; // a browser sends no AirPlay
    else if (airplaySquare) airplay = mountAirplay(airplaySquare);
    if (volMute && volScrub) {
      const volSlider = makeSlider(volScrub, {
        axis: "x",
        onDrag: (frac) => setVolume(frac),
        onCommit: (frac) => setVolume(frac),
      });
      const reflectVolume = () => {
        const v = getVolume();
        volSlider.setValue(v);
        volMute.innerHTML = isMuted() || v === 0 ? ICON_MUTE : ICON_VOL;
        volMute.setAttribute("aria-pressed", String(isMuted()));
      };
      volMute.addEventListener("click", () => toggleMute());
      unsubVolume = onVolumeChange(reflectVolume);
      reflectVolume();
    }
    // The wheel anywhere on the card steps the volume (WHEEL-VOLUME.md), while Settings › Playback ›
    // *Scroll over the Player for volume* is on. Off, the wheel passes through untouched.
    const unwireWheel = wireWheelVolume(host, "player", () => setting("playerWheelVolume"));

    // Shuffle — the mode (press = on + Up Next shuffles now, press again = off), or the
    // one-shot when "Shuffle stays on" is off (player.toggleShuffle / FUTURE-SETTINGS §5).
    shuffleBtn?.addEventListener("click", () => {
      // Cross the wires (user's call 2026-09-16): the two arrows swing to parallel, then
      // re-cross. It fires on every press, on and off — while `shuffleStays` is off there
      // is no mode to paint, so this run is the only sign the press landed.
      shuffleBtn.classList.remove("is-crossing");
      void shuffleBtn.offsetWidth; // reflow, so a second press inside the run replays it
      shuffleBtn.classList.add("is-crossing");
      toggleShuffle("panel").catch((e) => console.error("[player] shuffle failed:", e));
    });
    // Both wires end together; the first event clears the class for the next press.
    shuffleBtn?.addEventListener("animationend", () => shuffleBtn.classList.remove("is-crossing"));
    // Repeat — off → all → one (NEXT-VERSION §12).
    // The press that lands on "one" sends the loop right round once (user's call 2026-09-16):
    // one song, going round and round. Only that press — "all" and "off" stay still, so the
    // turn means the mode it names. The "1" sits outside the <svg> and does not turn with it.
    repeatBtn?.addEventListener("click", () => {
      if (cycleRepeat("panel") !== "one" || !repeatBtn) return;
      repeatBtn.classList.remove("is-looping");
      void repeatBtn.offsetWidth; // reflow, so cycling back round to "one" replays the turn
      repeatBtn.classList.add("is-looping");
    });
    repeatBtn?.addEventListener("animationend", () => repeatBtn.classList.remove("is-looping"));

    // The full player's close square (features/fullscreen-player.md §7.4): over the cover, top right.
    // CSS shows it only while the player is full.
    host.querySelector<HTMLElement>(".np__close")?.addEventListener("click", () => void closeFullPlayer("button"));

    // Queue summon — bring the Queue card into the least-recently-touched slot
    // (flips if it's already on-screen in the other slot; see layout.ts).
    host.querySelector<HTMLElement>("#np-summon")?.addEventListener("click", () => requestCard("queue"));
    // Search square (NEXT-VERSION §5): same bus, the Search card.
    host.querySelector<HTMLElement>("#np-search")?.addEventListener("click", () => requestCard("search"));
    // The web port shows all four cards at once and has no slots to summon into (WebRooms.md §9.3 B).
    if (WEB_ROOMS) for (const id of ["#np-summon", "#np-search"]) host.querySelector<HTMLElement>(id)?.remove();

    // Right-click the song identity (cover / title / artist) → drill or seed from the
    // CURRENT track. Mirrors the Queue now-hero menu, but always reachable since NP is
    // anchored. Keys off the queue's current entry (player state carries no catalog id).
    const npMenu = (e: MouseEvent) => {
      const cur = queue.getCurrent();
      // Expand / Shrink: the full player, Midi and Max only (features/fullscreen-player.md §7).
      // It stays in the menu with nothing playing, since the full player opens then too.
      const sizeRow = fullPlayerAvailable()
        ? isFullPlayer()
          ? { label: "Shrink Player", quick: "shrink" as const, run: () => void closeFullPlayer("menu") }
          : { label: "Expand Player", quick: "expand" as const, run: () => void openFullPlayer("menu") }
        : null;
      if (!cur) {
        if (!sizeRow) return; // nothing playing, nothing to offer → let the native menu through
        e.preventDefault();
        openContextMenu(e.clientX, e.clientY, [sizeRow]);
        return;
      }
      const t = resolveEntry(cur);
      // The song that is playing: the song menu without the Play group (CONTEXT-MENUS.md §3.1).
      const items = songMenu(t, {
        context: "now-playing",
        catalogId: cur.catalogId,
        play: null,
        own: [
          sizeRow,
          onStation
            ? { label: "Stop Station", run: () => void stopStation().catch((err) => console.error("[np] stop station", err)) }
            : null,
        ],
      });
      if (!items.length) return;
      e.preventDefault();
      openContextMenu(e.clientX, e.clientY, items);
    };
    host.querySelector<HTMLElement>(".np__art")?.addEventListener("contextmenu", npMenu);
    host.querySelector<HTMLElement>(".np__meta")?.addEventListener("contextmenu", npMenu);

    // Drag the cover (the current song) to another card; a drop on this card plays at once
    // (DRAG-DROP.md §2–3, fork 2). It is also mini's one drop target.
    const artEl = host.querySelector<HTMLElement>(".np__art");
    const drag = artEl
      ? rowDrag({
          root: artEl,
          label: "now-playing",
          rowAt: () => {
            const cur = queue.getCurrent();
            const t = cur ? resolveEntry(cur) : undefined;
            return cur && t
              ? { row: artEl, index: 0, payload: { source: "now-playing", kind: "song", tracks: () => [t], context: cur.context } }
              : null;
          },
        })
      : null;
    const unregisterDrop = registerDropTarget({
      el: host,
      over: (_under, _x, _y, p) =>
        p.source === "now-playing" || p.source === "queue-now" ? null : { highlight: host, drop: () => dropToPlay(p) },
    });

    // Transport row overflow (mini at minimum width): when shuffle + prev/play/next +
    // summon can't fit one row, drop the two side buttons to a second row. Measured
    // from the rendered buttons (their widths don't change when stacked) and the one-row
    // gap token --np-bottom-gap. Not the live column-gap: the stacked rule sets it to 0,
    // so the threshold moved with the state and a width near it flipped the row every
    // frame (a ResizeObserver loop error on mini → max, 2026-09-15).
    const bottom = host.querySelector<HTMLElement>(".np__bottom");
    const leftCluster = host.querySelector<HTMLElement>(".np__left"); // shuffle · queue · search
    const controls = host.querySelector<HTMLElement>(".np__controls");
    const rightCluster = host.querySelector<HTMLElement>(".np__right"); // ♥ · "+"
    let stackObserver: ResizeObserver | undefined;
    if (bottom && leftCluster && controls && rightCluster) {
      const fit = () => {
        const gap = parseFloat(getComputedStyle(bottom).getPropertyValue("--np-bottom-gap")) || 0;
        const needed = leftCluster.offsetWidth + controls.offsetWidth + rightCluster.offsetWidth + gap * 2;
        bottom.classList.toggle("np__bottom--stacked", bottom.clientWidth < needed);
      };
      stackObserver = new ResizeObserver(fit);
      stackObserver.observe(bottom);
      refit = fit;
      fit();
    }
    // A width change (window resize, surface switch, skin font) can cut the title off
    // or free it, so the badge is placed again.
    const meta = host.querySelector<HTMLElement>(".np__meta");
    const badgeObserver = new ResizeObserver(placeBadge);
    if (meta) badgeObserver.observe(meta);

    // Album Color — tint the card's aurora with the current album's real palette.
    const npEl = host.querySelector<HTMLElement>(".np")!;
    const unsubAlbumColor = watchAlbumColor(npEl);

    // Scrubber — live progress + drag-to-seek (shared slider primitive).
    let unsubProgress = () => {};
    // The record's angle follows the play position (VINYL.md §4). MusicKit's count is whole
    // seconds, rounded down (measured 2026-09-15: 3 while its <audio> read 3.145), which made
    // the disc snap about a second in. Its audio element keeps the exact time; use that, and
    // the count only when the element is missing or disagrees (a stream swap mid-read).
    const audio = () => document.getElementById("apple-music-player") as HTMLAudioElement | null;
    const unsubVinyl = onPlayerProgress((p) => {
      lastDuration = p.duration;
      // MusicKit makes the element only while a song plays, so it can be missing at a start.
      // While it exists its clock wins, even against MusicKit's count: at a song change the
      // count lags, and falling back to it started the new disc on the play flag, which
      // flickers on before the stream loads (the disc turned 7°, stopped, then started).
      // The old song's time on the element is ignored by vinyl.ts (a stale reading).
      const t = audio()?.currentTime;
      const exact = t !== undefined && isFinite(t);
      vinyl?.position(exact ? t : p.currentTime, liveNow ? 0 : p.duration, exact);
    });
    const npScrub = host.querySelector<HTMLElement>(".np__scrub");
    if (npScrub) {
      const seek = makeSlider(npScrub, {
        axis: "x",
        onDrag: (frac) => vinyl?.scrub(frac * lastDuration), // the record follows the hand
        onCommit: (frac) => {
          vinyl?.scrub(frac * lastDuration, true);
          seekHold = frac;
          seekHoldUntil = performance.now() + 1500;
          seekToFraction(frac).catch((err) => console.error("[player] seek failed:", err));
        },
      });
      // After a seek is let go, MusicKit reports the old position for a moment; those reports
      // pulled the handle back before it jumped forward again (a flicker). Hold the handle
      // where it was let go until a report lands within a second of it, for up to 1.5 s.
      let seekHold = -1;
      let seekHoldUntil = 0;
      // While the window cannot be seen (minimized, hidden to the tray: ambient.ts sets
      // `data-ambient="paused"`), WebView2 still paints every write. These three writes per
      // MusicKit report kept the hidden window compositing at ~5 fps (GPU process 8.3 % against
      // 1.8 % paused, 2026-09-29, DEBUGGING.md §The 2026-09-29 idle pass). So the report is kept
      // and painted once when the window shows again.
      const root = document.documentElement;
      let heldProgress: PlayerProgress | null = null;
      const paint = (p: PlayerProgress) => {
        seek.setValue(p.progress); // no-op while dragging
        // Only on a change: the reports come ~4 a second and a text write is a layout.
        const elapsed = fmt(p.currentTime);
        const remaining = p.duration ? `-${fmt(p.duration - p.currentTime)}` : "0:00";
        if (npElapsed && npElapsed.textContent !== elapsed) npElapsed.textContent = elapsed;
        if (npRemaining && npRemaining.textContent !== remaining) npRemaining.textContent = remaining;
      };
      const unsubTick = onPlayerProgress((p) => {
        if (seekHold >= 0) {
          if (performance.now() < seekHoldUntil && Math.abs(p.progress - seekHold) * p.duration > 1) return;
          seekHold = -1;
        }
        if (root.dataset.ambient === "paused") {
          heldProgress = p;
          return;
        }
        heldProgress = null;
        paint(p);
      });
      const ambientWatch = new MutationObserver(() => {
        if (root.dataset.ambient !== "paused" && heldProgress) {
          paint(heldProgress);
          heldProgress = null;
        }
      });
      ambientWatch.observe(root, { attributes: true, attributeFilter: ["data-ambient"] });
      unsubProgress = () => {
        unsubTick();
        ambientWatch.disconnect();
      };
    }

    return {
      destroy() {
        unsubState();
        unsubCover();
        unsubProgress();
        unsubVinyl();
        vinyl?.destroy();
        unsubAlbumColor();
        unsubAddState();
        unsubAddTracks();
        unsubAddToggle();
        unsubListenState();
        offReadAccess();
        unsubListenSetting();
        unsubFavState();
        unsubFavChange();
        unsubFavToggle();
        unsubFavTracks();
        unsubVolume();
        unwireWheel();
        airplay?.destroy();
        stackObserver?.disconnect();
        badgeObserver.disconnect();
        drag?.destroy();
        unregisterDrop();
        host.innerHTML = "";
      },
    };
  },
};
