// The settings store — one typed object under `deets.settings`, the single source
// for every user preference the Settings card edits (SETTINGS.md). Modules that
// USED to own a key (Always on Top, menu mode) migrate in on first load; modules
// with their own state (Library Add, the Rust minimize-to-tray) are NOT here — the
// card talks to them directly.
//
// Read sites call `setting("x")` at the moment they act (no fan-out needed); things
// that must react live (the window's always-on-top, the dropdown mode, the Rewind
// gate in the layout) subscribe with `onSettingsChange`.

import { defaultSkin, defaultTheme, resolveSkin, resolveTheme, type SkinName, type ThemeName } from "./look-ids";
import { customTheme } from "./custom-themes";
import type { EqPreset } from "./sound-presets";
import type { Stored } from "./rules-eval";
import { watchSet } from "./page-counts";
import { dropBadValues } from "./settings-check";

export interface Settings {
  // ── window ──
  /** Keep the window above others: always, only while it shows the player, or never.
   *  Was a boolean until 2026-09-14 (migrated: true → always). The row makes a rule on the window.onTop property (RULES.md §13). */
  alwaysOnTop: "always" | "player" | "off";
  /** The view the title bar's pin keeps on top (docs/features/PIN.md §3.2): the panel's last
   *  tile. "window" = the window as it is. The pin itself is its own hold (pin.ts), not this. */
  pinView: "cover" | "player" | "mini" | "window";
  /** What a click on the tray icon pops: mini with its card, or the player. main.ts reads it. */
  trayView: "cards" | "player";
  /** Every dropdown opens on hover instead of click (FUTURE-SETTINGS §9 is the per-menu future). */
  menuMode: "click" | "hover";
  /** Free resize flips the surface past its band (FUTURE-SETTINGS §8). Off = clamp only. */
  surfaceAutoFlip: boolean;
  /** The title bar's volume bar is a small pill that grows on click (or hover, per the
   *  menu mode) — off: the full bar shows all the time (NEXT-VERSION §20). */
  volumeShrink: boolean;
  /** Open sizes (FUTURE-SETTINGS §8a): the window size each view opens at, "WxH" in logical
   *  px. surface.ts applies them on every open; a resize by hand is not remembered. */
  sizeMini: string;
  sizePlayer: string;
  sizeCover: string;
  sizeMidi: string;
  sizeMax: string;
  /** Card grow (CARD-GROW.md §8): a card opens over its neighbor from the gap beside it, the
   *  hover button in its header, or its title menu. Off: no zones, no button, no menu items. */
  cardGrow: boolean;
  /** A click outside a grown card collapses it; Pin holds the card against that. */
  cardGrowOutside: boolean;
  /** A click outside the Compass bar closes it (COMPASS.md §4). Off: Escape, the button or a pick. */
  compassCloseAway: boolean;
  /** A pick in a grown card's title picker: keep the grow on the slot, or collapse first. */
  /** A Max window dragged shorter than the stage column can hold (docs/cards/STAGE-COLUMN.md §5):
   *  "flip" turns it into Midi, which is built for short windows; "floor" stops the drag at
   *  Max's own 750 px. Only "flip" needs `surfaceAutoFlip` on. */
  maxShortWindow: "flip" | "floor";
  /** Layout for Max (MAX-CARDS.md): four content cards in a 2×2, two side by side ("2cols"),
   *  two stacked ("2rows"), or one, beside the stage column. Midi and Mini do not change. */
  maxCards: "4" | "2cols" | "2rows" | "1";
  /** Max's stage column (Now Playing over the Queue) on the left or the right of the content
   *  cards (MAX-CARDS.md §13, his ask 2026-11-02). The cards keep their order on screen. */
  maxStageSide: "left" | "right";
  /** The full player in Max (fullscreen-player.md §18): the Queue on the left or the right of the
   *  cover. The strip on the Queue's edge and the side column's picker write it too. */
  fpQueueSide: "left" | "right";
  /** The full player, controls under the cover (fullscreen-player.md §16): the dark area behind
   *  the title, artist and album. "text" = a soft shade the size of the text; "band" = the band
   *  across the cover's width. Rows over the cover always keep the band. */
  npShade: "text" | "band";
  /** The full player (fullscreen-player.md §17): nothing on the cover. The title, artist and
   *  album take a row under it (as Metal's Zoetrope), and the close square sits above the cover
   *  or beside it, where the window leaves room. */
  npOffCover: boolean;
  cardGrowPick: "keep" | "collapse";
  /** A drill (Go to Album, a shelf tile, a playlist): the card it opens takes the place of the
   *  card you are reading and Back returns the chain (CARD-GROW.md §15), or it is summoned into
   *  another slot as before (a grown card then collapses, §7). */
  cardDrill: "inplace" | "summon";
  /** A drill whose card is ALREADY on screen: bring that card to the one you are reading (the two
   *  cards exchange slots), or open it where it sits and move nothing (CARD-GROW.md §15.2). */
  cardDrillBring: boolean;
  /** A grow or a collapse: keep the view you are in (only the tile size follows the card's
   *  size), or take that size's own remembered view (CARD-GROW.md §13a). */
  cardGrowView: "keep" | "size";
  /** Grow on album or artist (RULES.md §13): an album or artist that opens in a card grows it
   *  taller in Max ("vertical") or fills the window ("full"); in Midi it widens either way.
   *  Back off that level returns it. The rules engine makes the row's rules. */
  drillGrow: "vertical" | "full" | "off";
  /** Card memory (CARD-MEMORY.md): a remounted card comes back where it was. On: the places are
   *  also saved, so they survive a restart. */
  cardMemoryDisk: boolean;
  /** Theme/skin switches animate (NEXT-VERSION §6). The OS reduced-motion preference still wins. */
  appearanceMotion: boolean;
  /** A card swap, summon or replace plays the skin's swap motion (card-swap.ts). The OS
   *  reduced-motion preference still wins. */
  cardSwapMotion: boolean;
  /** The skins' scrubber handles with their own shape and motion (Press nib, Ocean float,
   *  Glass lens, Cyber charged bolt). Off: the plain masked handle each skin had
   *  before 2026-09-16, no motion. `data-fancy-scrub` on <html>. */
  fancyScrubber: boolean;
  /** The skins' moving backgrounds (Ocean swell, Glass aurora, Cyber storm, the NP
   *  aurora): on = 30 fps, reduced = 15 fps, off = still (the storm hides). The OS
   *  reduced-motion preference still wins. src/ambient.ts applies it. */
  backgroundMotion: "on" | "reduced" | "off";
  /** If graphics fail (GRAPHICS-FALLBACK.md §3): when the window draws in software (WARP),
   *  `save` holds the heavy effects off with a built-in rule and tells you, `tell` only tells
   *  you, `off` does neither. src/gpu.ts reads the renderer; rules-eval.ts makes the rule. */
  graphicsFallback: "save" | "tell" | "off";
  /** Reduce motion (GRAPHICS-FALLBACK.md §10.4): the catch-all that turns every animation and
   *  heavy effect off. Windows' reduced motion always turns it on, whatever this holds. The
   *  graphics rule sets it while the window draws in software. src/reduce-motion.ts applies it
   *  as `data-motion` on <html>; the built-in rule `row:reduceMotion` holds the heavy keys. */
  reduceMotion: boolean;
  /** Ocean only: the card edges break into grains of sand (a dark beach), or the plain soft
   *  glow. skin-settings.ts applies it as `data-ocean-edges` on <html>. */
  oceanEdges: "sand" | "soft";
  /** Ocean sand only, 0–100: how far the sand band reaches into a card (--sand-reach-min…max). */
  oceanSand: number;
  /** Ocean only, 0–100: how solid the sunken cards are (100 = solid, the skin's design; lower
   *  lets the swell show through). skin-settings.ts publishes it as --ocean-card-opacity. */
  oceanCardOpacity: number;
  /** Ocean only, 0–100: the album light. 0 = the plain sea (the glow from the deep at rest);
   *  higher lights the crest lines in the album's color as neon and raises the glow.
   *  skin-settings.ts publishes it as --ocean-light; ocean.ts paints the neon while it is > 0. */
  oceanLight: number;
  /** Press only, 0–100: the album light on the card edges. 0 = the theme's ink; higher lights the
   *  plate and the thin line in the album's color as neon (album-light.ts, --press-light). */
  pressLight: number;
  /** Cyber only, 0–100: the album light. 0 = the theme's edge and bolts; higher colors the thin
   *  card edge with the album's primary color and the bolts with its secondary. */
  cyberLight: number;
  /** Press and Cyber: a new album's color turns in around each card. Off: it changes at once. */
  albumWave: boolean;
  /** Glass only: the live frost. On = a real blur behind each card, the aurora drifts, and the
   *  four Glass sliders show. Off = the frost is painted into each card (no blur to redraw),
   *  the aurora holds still, and the sliders hold GLASS_LOCKED. `data-glass-fancy` on <html>. */
  glassFancy: boolean;
  /** Glass only, 0–100: how much theme color fills a card (0 = clear, the background glows
   *  through; 100 = solid). skin-settings.ts publishes it as --glass-tint. */
  glassTint: number;
  /** Glass only, 0–100: the light behind each card, under its tint (50 = the default glow).
   *  skin-settings.ts publishes it as --glass-backlight. */
  glassBacklight: number;
  /** Glass only, 0–100: how brightly the aurora glows on the background (50 = the skin's own
   *  strength, 100 = double). skin-settings.ts publishes it as --glass-canvas. */
  glassCanvasGlow: number;
  /** Glass only, 0–100: darkens the canvas between the cards; the cards keep their brightness
   *  (their frost undoes the dim). skin-settings.ts publishes it as --glass-canvas-dim. */
  glassCanvasDim: number;
  /** Glass only: what the canvas behind the cards shows (COVER-WALLPAPER.md). Aurora = the
   *  theme's glow alone; Covers = the playing album's cover and the queue's next albums;
   *  Picture = one picture the user chose. wallpaper.ts reads it. */
  glassCanvas: "aurora" | "covers" | "picture";
  /** Glass Covers only: how many tiles sit around the playing album's cover. "one" = the cover
   *  alone, filling the window (1A; kept as a choice by his call at the desk test, 2026-09-24). */
  glassTiles: "one" | "few" | "some" | "many";
  /** Glass Covers / Picture, 0–100: a blur over the whole picture, so it reads soft, not sharp.
   *  skin-settings.ts publishes it as --glass-diffusion; 100 = --wallpaper-diffusion-max. */
  glassDiffusion: number;
  /** Glass Covers / Picture: the aurora's colors come from the cover (or the picture), or stay
   *  the theme's own. */
  glassAuroraColor: "cover" | "theme";
  /** Glass Picture: the id of the picture behind the cards, "" = none yet. The pictures are the
   *  user's files (user_files.rs, `http://files.localhost/<id>`, RULEZ.md §5); a rule may hold
   *  another one (a rule key). Replaced `glassPicture` (a stamp) on 2026-09-27. */
  glassPictureId: string;
  /** Press only: the cover becomes a record that turns while music plays, a record that holds
   *  still, or the plain cover (docs/features/VINYL.md). skin-settings.ts applies it as `data-press-vinyl`. */
  pressVinyl: "spin" | "still" | "off";
  /** Press record only: where it shows — the stage (max, mini player view), the stage and the
   *  Now Playing card, or those and the tray panel. `data-press-vinyl-where` on <html>. */
  pressVinylWhere: "stage" | "card" | "everywhere";
  /** Press record only: the offset plate (the Press ink shadow) behind the record. Off: the record
   *  alone, as large as the box allows. `data-press-vinyl-plate` on <html>. */
  pressVinylPlate: boolean;
  /** Press record only, spin only: how fast the record turns, in turns each minute — the three
   *  real record speeds. vinyl.ts turns it into the period (docs/features/VINYL.md §4). */
  pressVinylSpeed: "16" | "33" | "45" | "78";
  /** Press record only, spin only: the most times a second the record redraws. vinyl.ts steps the
   *  spin at the display rate ÷ the whole number nearest this (spin-steps.ts, VINYL.md §12). */
  pressVinylFps: "60" | "120" | "144" | "240";
  /** Metal only (docs/features/metal.md): the material of the cards and controls, finely brushed
   *  stainless steel or thick acrylic paint. `data-metal-material` on <html>; metal.ts draws it. */
  metalMaterial: "steel" | "acrylic";
  /** Metal only: how strong the brush lines are. metal.ts draws the texture at this strength. */
  metalGrain: "faint" | "fine" | "medium" | "strong";
  /** Metal only: a song change turns the covers on a drum (the zoetrope), or the cover simply
   *  changes. `--cover-swap` on <html>; vinyl.ts runs the turn. */
  metalCoverChange: "zoetrope" | "off";
  /** Metal only, with the zoetrope: in Max and the player view, the previous and next songs'
   *  covers wait behind the cover, and the turn runs between them. `data-metal-peek` on <html>. */
  metalPeek: boolean;
  /** Happy only (docs/features/happy.md §2.3): the sky behind the cards. `follow` walks night,
   *  dawn, day and dusk on the sun's times where you are; the others hold one part. scene.ts. */
  happySky: "follow" | "day" | "sunrise" | "sunset" | "night";
  /** Happy only (his call H3 b): how solid the cards are, 0–100; lower shows the sky through
   *  them. skin-settings.ts publishes it as --card-opacity. */
  happyCardOpacity: number;
  /** Hover hints (ONBOARDING.md §1; src/hint.ts): the themed box every `title` becomes.
   *  Off = no hover text at all, of either kind. */
  hoverHints: boolean;
  /** How long the pointer rests before a hint shows. A song row waits 1.6× as long. */
  hoverHintDelay: "quick" | "normal" | "slow";
  /** The name box on a song row: on every row, only when the name is cut off, or never. */
  hoverSongNames: "always" | "cut" | "off";
  /** Which toasts show (TOASTS.md): failures = warn + error + the one-time notices;
   *  all = every kind, confirmations included. No "off": a failure always shows. */
  toasts: "failures" | "all";
  // ── theme and skin (RULES.md §7a; look.ts paints them) ──
  /** Your theme and skin. Rule keys: read `effective` for what shows (the look schedule may lay
   *  its look on top) and `ownSetting` for your pick. Moved here from `deets.theme` /
   *  `deets.skin` on 2026-09-26; those keys are still written as a mirror, for a roll back. */
  theme: ThemeName;
  skin: SkinName;
  // ── look schedule (LOOK-SCHEDULE.md; look-schedule.ts applies it) ──
  /** What changes the look between day and night: sun times from the time zone, set times,
   *  the Windows light/dark mode, or nothing. */
  lookSchedule: "off" | "sun" | "clock" | "windows";
  dayTheme: ThemeName;
  daySkin: SkinName;
  nightTheme: ThemeName;
  nightSkin: SkinName;
  /** The user picked a day or night theme or skin. Until then, each time the schedule turns on,
   *  all four start as the user's own look, so turning it on changes nothing on screen (his call
   *  2026-10-23). Written by `setSetting`, never by a row. */
  lookPairsPicked: boolean;
  /** Set times ("HH:MM", local): the day look starts at dayStart, the night look at nightStart. */
  dayStart: string;
  nightStart: string;
  /** Minutes added to sunrise and sunset (negative = earlier). */
  sunShift: number;
  /** A theme or skin picked by hand: holds until the next change, or turns the schedule off. */
  lookHold: "next" | "always";
  // ── sleep timer (NEXT-VERSION §17; sleep.ts) ──
  /** A sleep time that arms itself every day: at sunset (the time zone's sun), at a set
   *  time, or never. It pauses only if music is playing when the time comes. */
  sleepSchedule: "off" | "sun" | "clock";
  /** The set time ("HH:MM", local) for `sleepSchedule` = "clock". */
  sleepAt: string;
  /** The wind-down: over these last minutes the volume sinks to nothing, then the music
   *  pauses. 0 = a plain pause at the mark. */
  sleepWind: number;
  /** When the time runs out in the middle of a song, let the song play to its end first
   *  (the wind-down then fills the song's last minutes). Off: the mark is the silence. */
  sleepPlayOut: boolean;
  // ── listening rooms (ROOMS.md; room.ts, room-panel.ts) ──
  /** The name the other members see. Empty: the app joins as "Listener" ("Host" for a
   *  room you start) until you type one in the Room panel. */
  roomName: string;
  /** Which controls guests may use in a room you host (ROOMS.md §8). The host's last
   *  choice is the default for the next room. Pause is NOT here: it never greys out
   *  (§12.3) — under "host" it stops the guest's own app instead. */
  roomGuestControls: Record<string, string>;
  /** The DeetsMusicRooms worker (its own repo). Empty = the built-in address
   *  (rooms.deets.solutions). A DEV-ONLY route (his call, 2026-09-17): there is no
   *  Settings card row, so it is set from the DevTools console and read at the next
   *  launch — point it at a `npx wrangler dev --port <n>` worker to try a room with
   *  no deploy (ROOMS.md §16.3). */
  roomsUrl: string;
  /** The DeetsMusicFriends worker (its own repo). Empty = the built-in address
   *  (musicfriends.deets.solutions). DEV-ONLY, exactly like `roomsUrl`: no Settings row,
   *  set from the DevTools console, read at the next launch — point it at a
   *  `npx wrangler dev --port <n>` worker to try Friends with no deploy. */
  friendsUrl: string;
  // ── sound (SOUND.md; sound.ts, sound-panel.ts) — every effect off by default ──
  /** The equalizer is on. */
  soundEq: boolean;
  /** The active preset: a built-in id ("flat", "bass" …), "custom" (soundEqCustom) or a user id ("u:…"). */
  soundEqPreset: string;
  /** The bands edited from a built-in preset, until saved under a name. */
  soundEqCustom: EqPreset;
  /** Presets saved by the user, by id. */
  soundEqUser: Record<string, EqPreset>;
  /** The curve editor: ten fixed sliders ("graphic"), or a dot per band on the curve ("parametric"). */
  soundEqMode: "parametric" | "graphic";
  /** How the equalizer keeps a boost from clipping (SOUND.md §2.1a): never lower the song and let
   *  the limiter catch peaks; lower only by what the volume does not already leave; always lower
   *  by the curve's highest point; or a level set by hand. */
  soundEqPreamp: "limiter" | "needed" | "always" | "manual";
  /** The preamp for "manual", in dB. */
  soundEqPreampDb: number;
  /** Remember a preset per output (Windows device or AirPlay speaker) and switch with it. */
  soundEqPerOutput: boolean;
  /** Output key → preset id, written when a preset is picked while that output plays. */
  soundEqOutputs: Record<string, string>;
  /** Output key → its name when last seen, so the panel lists "Speakers (Realtek)", not a Windows id. */
  soundOutputNames: Record<string, string>;
  /** DeetsAdaptiveSound, the one switch over its three parts. */
  soundAdaptive: boolean;
  /** Match loudness: each song at the same loudness. Its own switch since 2026-11-04, outside
   *  Adaptive sound (SOUND.md § 11a-1). Songs are measured only while it is on. */
  soundMatch: boolean;
  /** Match loudness's target, in LUFS. */
  soundLoudTarget: number;
  /** Part A: an album played in order keeps one gain, so its quiet songs stay quiet. */
  soundLoudAlbum: boolean;
  /** Part A: a song never measured gets the library's median gain, or none. */
  /** Part B: Fuller at low volume, and how much. */
  soundLowVol: "off" | "gentle" | "full";
  /** Part B keys on the app slider × the Windows master volume, or the app slider only. */
  soundLowVolKey: "both" | "app";
  /** Part C: headphone crossfeed — on for headphones only, always, or off. */
  soundCrossfeed: "auto" | "always" | "off";
  soundCrossfeedLevel: "light" | "medium" | "strong";
  /** Days after the first effect was turned on to ask "keep it?" (SOUND.md §7). 0 = never. */
  soundReviewDays: number;
  /** When an effect was first turned on (epoch ms); 0 = never. Internal, no row. */
  soundFirstOn: number;
  /** The review question was answered (Keep). Internal, no row. */
  soundReviewed: boolean;
  // ── home (HOME.md §4) ──
  /** How long a Home tile stays hidden after a right-click › Hide: until you clear it,
   *  or until the app closes. "session" keeps the map in memory and leaves the stored
   *  one alone, so switching back restores it. */
  homeHideLasts: "forever" | "session";
  /** The hidden Home tiles: item key → when it was hidden (epoch-ms). A tile played
   *  again after that time unhides itself. Cleared from Settings › Home. */
  homeHidden: Record<string, number>;
  /** Home's Apple calls (HOME.md §9, §10): what you played and added on your other
   *  devices, and the "New" shelf of your artists' releases. Off, every shelf still
   *  builds from this machine alone — Home just stops seeing your phone. */
  homeApple: boolean;
  // ── playback ──
  /** MusicKit's stream bitrate: auto follows the network estimate live, high pins 256 kbps,
   *  low pins 64 kbps. player.ts `applyStreamQuality`; a change starts at the next song. */
  streamQuality: "auto" | "high" | "low";
  /** Right-click "Play Now": just the song, or the song then the rest of the list (§1). Default list. */
  playNowScope: "song" | "list";
  /** The History card says which day each play was, inside the row's own subtitle line
   *  (never as a divider — the card keeps its shape). NEXT-VERSION §16. */
  historyShowDay: boolean;
  /** Now Playing shows the song's Last.fm counts on a badge: plays and listeners in the full
   *  player, plays on the Max card (LISTENERS.md §4). Off: no Last.fm call is made. */
  showListeners: boolean;
  listenCount: "largest" | "exact";
  /** An artist's page shows the Last.fm facts box beside the photo: tags, plays and listeners,
   *  on tour, the Last.fm link (LISTENERS.md §6). Off: no artist call is made. */
  showArtistInfo: boolean;
  /** The artist page's Albums filter (All · Albums · Singles & EPs · Live) carries to the next
   *  artist (ARTIST-VIEW.md §12). Off: every artist page opens on All. */
  rememberArtistFilters: boolean;
  /** An album's page shows the Last.fm facts box beside the cover: tags, plays and listeners,
   *  the wiki's first sentences, the Last.fm link (LISTENERS.md §7). Off: no album call. */
  showAlbumInfo: boolean;
  /** A song's page (Song Credits) shows the Last.fm facts box beside the cover: tags, plays and
   *  listeners, About, the Last.fm link (LISTENERS.md §8). Off: no song facts are asked. */
  showSongInfo: boolean;
  /** Where an About cell's notes come from (LISTENERS.md §8.4): both in the order of §8.2 item
   *  3 (Apple first, the song before its album), one source, or none (the cell stays empty). */
  notesSource: "both" | "apple" | "lastfm" | "none";
  /** Settings › About › *Send usage counts* (USAGE-COUNTS.md): a day count, a weekly
   *  settings report and a weekly health report to DeetsSupport, with no ID. Off: nothing is
   *  sent, at once, and a report waiting for its moment is dropped (§2 rule 9). A consent
   *  gate: an agent may turn it off, never on; Reset never touches it. */
  usageReports: boolean;
  /** A drop on the Now Playing card: play it and keep Up Next after it, or replace Up Next
   *  as Play Now does (DRAG-DROP.md §3). */
  dropPlayQueue: "keep" | "replace";
  /** Where the right-click Add to Queue puts songs (QUEUE.md § Where Add to Queue puts songs). */
  addToQueueAt: "end" | "afterAdded";
  /** After a right-click Add to Queue, a notice gives the queue positions of the songs. */
  addToQueueToast: boolean;
  announcementToasts: boolean;
  /** The wheel anywhere on the Now Playing card steps the volume (WHEEL-VOLUME.md). Off: the wheel
   *  passes through. The title bar pill always takes the wheel. */
  playerWheelVolume: boolean;
  /** Space always plays or pauses, outside a text field: a focused button, row or switch no
   *  longer takes it (COMPASS.md §5). Off: Space presses the control that has the focus. */
  spacePlayPause: boolean;
  /** What Previous may rewind into: the parked list above the click, or only heard songs (§4). */
  previousReach: "lookback" | "heard";
  /** At launch: bring back last session's song as Now Playing (paused) + Up Next + Previous,
   *  only the queue (song parked at the top of Up Next, Now Playing idle), or nothing. */
  restoreQueue: "song" | "queue" | "off";
  /** At launch: empty Up Next (QUEUE.md § Clear Queue). The last song still follows
   *  `restoreQueue`. An update or graphics restart keeps the queue. */
  clearQueueOnLaunch: boolean;
  /** Minutes after a pause before MusicKit lets go of the song (QUEUE.md § Let go after a
   *  pause), or sooner, just before the license would renew. 0 = never. A rule key. */
  releaseAfterPause: number;
  /** When a list ends with Repeat off: play a temporary web from it (on), or load the list
   *  again at its first song, paused (off). QUEUE.md §The end of a list. */
  listEndWeb: boolean;
  /** Suggest Less (SUGGEST-LESS.md §4): a station song you marked, or one by an artist or from
   *  an album you marked, is skipped as it starts, under the hush (§5b). Live stations never. */
  suggestSkipStations: boolean;
  /** A new web leaves out the songs, artists and albums you marked Suggest Less. A web made
   *  before a mark is not changed (§2). */
  suggestSkipWebs: boolean;
  /** A marked song that comes up on its own in a playlist, an album or Up Next is stepped over
   *  before MusicKit gets it; its Queue card row is greyed, and a click on it plays it (§5a). */
  suggestSkipQueue: boolean;
  /** Where manual picks land on a one-shot shuffle (§5a). */
  shuffleManual: "top" | "hold" | "mix";
  /** Shuffle with nothing playing: play the whole library shuffled, or do nothing (§5b). */
  shuffleIdle: "library" | "noop";
  /** Menus › Go to opens (RULEZ.md §10.1): "fits" = the Library in place, every other card in
   *  Search (today's split); a value makes the built-in rule `row:goToTarget`. */
  goToTarget: "fits" | "search" | "library";
  /** The Shuffle button is a mode that stays on (NEXT-VERSION §14 A) — off: it shuffles Up
   *  Next once (the 2026-07-02 one-shot). */
  shuffleStays: boolean;
  /** The shuffle mode's live state (no Settings row: the Now Playing button and the toolbar
   *  Shuffle set it). Persisted like Apple's. Only read while `shuffleStays` is on. */
  shuffleMode: boolean;
  /** A press turns the mode off (QUEUE.md §Shuffle and unshuffle, 2026-10-12): the list goes
   *  on in its own order from the playing song (`order`, unshuffle), or Up Next stays as
   *  shuffled (`keep`, Spotify's way, the 2026-09-15 answer). Only read while `shuffleStays` is on. */
  shuffleOff: "order" | "keep";
  /** Repeat (NEXT-VERSION §12): the Now Playing button cycles it; no Settings row. */
  repeatMode: "off" | "all" | "one";
  /** When a play counts as listened-through (§7). */
  fullPlayRule: "fraction" | "end" | "scrobble";
  /** Make the weekly Replay playlist automatically (NEXT-VERSION §4). */
  replayAuto: boolean;
  /** The weekday the weekly Replay is made (first launch on/after it). */
  replayDay: "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";
  /** Each week gets its own dated Replay (off = one rolling playlist, replaced weekly). */
  replayKeep: boolean;
  /** The Rewind panel's Today number (docs/features/listening-time.md): minutes always, or
   *  hours and minutes. */
  rewindToday: "mins" | "hm";
  // ── library & playlists ──
  /** Backfill missing playlist song counts on the overview (§14). */
  playlistEagerCounts: boolean;
  /** New Playlist summons the Search card beside it (§16). */
  playlistCreateSummon: "on" | "off";
  /** …also when Playlists is the only card on screen, where Search takes its place (§16). */
  playlistCreateSummonSolo: boolean;
  /** Take a song out of the Later list after a full play or a skip: never, from the list, or from anywhere (LISTEN-LATER.md). */
  laterRemove: "off" | "here" | "anywhere";
  /** Offer Export ▸ Apple Music on local playlists (PLAYLISTS.md §6). Default on. */
  playlistExport: boolean;
  /** What Get New Songs and the refresh offer bring from a local playlist's Apple copy
   *  (PLAYLISTS.md §12): every song the copy has and the playlist lacks, or only the songs
   *  new on the copy since the last sync (a song removed here stays out). */
  playlistGetNew: "missing" | "since";
  /** The Add-to-Library square on a song row (add-square.ts): on, a song already in your
   *  library shows ✓ on hover; off, it shows no square. SEARCH.md § Add-to-Library square. */
  addSquareOwned: boolean;
  /** For a song played from a playlist, the Now Playing card and the tray panel show the
   *  album cover or the playlist's saved cover (PLAYLISTS.md §11). playlist-cover.ts reads it. */
  nowPlayingCover: "album" | "playlist";
  /** How a new playlist's cover starts: its letters or a ♪ drawn in the current theme and
   *  saved, or the derived mosaic (not saved). playlists.ts `playlistCreate` reads it. */
  newPlaylistCover: "letters" | "mosaic" | "note";
  /** The verb a NEW pinned tile starts with (PINS.md §8). It never touches a pin that
   *  already exists: a verb you set on a tile is yours for ever, and a pin made before this
   *  shipped keeps its card's own rule. A song and a station always play, whatever this says.
   *  pins.ts reads it at pin time and stamps it onto the row. */
  /** Share what you play on your Discord profile — Rich Presence (FRIENDS.md §8). OFF by
   *  default, and off means the pipe to Discord is never opened at all: a player that
   *  starts telling people what you play on the day it updates is the wrong surprise. */
  shareActivityDiscord: boolean;
  /** Share what you play with the friends you added — Friends presence (FRIENDS.md §3,
   *  fork P1). OFF by default, and off means your home socket is never opened, so nothing
   *  you play leaves this PC. Watching is separate: a person who shares nothing can still
   *  see their friends, and the panel says on its face that they cannot see you. */
  shareActivityApp: boolean;
  /** Let a friend press *Listen Along* on your box, which starts a room they can hear but
   *  not steer (FRIENDS.md §7, his design 2026-09-20). ON by default, and it is the only
   *  sharing row that is: it sits UNDER `shareActivityApp`, which is Off, and only a
   *  mutual friend can reach the button — two gates is enough, and a third Off switch
   *  would mean the feature never works for anyone who does not go hunting. */
  friendsListenAlong: boolean;
  /** Put your room code in the presence your friends see, so their box can join it. Its
   *  own switch for the reason `discordRoomInvite` is: the code is the only gate on the
   *  room (FRIENDS.md §8.5.3). OFF by default. */
  friendsRoomInvite: boolean;
  /** "Pause sharing for an hour": the ms timestamp it ends at, 0 = not paused. One row
   *  covers every sharing row (D11) — "stop telling anyone what I am playing" is one
   *  intention, and a pause that covered half of it would be a trap. */
  sharePauseUntil: number;
  /** Put a *Listen Along* button on the Discord card while you host a room. Its own switch,
   *  not a consequence of hosting: the button carries the room CODE, and the code is the
   *  only gate on the room (FRIENDS.md §8.5.3). OFF by default. */
  discordRoomInvite: boolean;
  pinNewAct: "open" | "play" | "shuffle";
  /** What a double-click on a new pin does (HOME.md §11.3a); each pin has its own row. */
  pinNewDouble: "open" | "play" | "shuffle";
  /** What a click and a double-click on an unpinned Home tile do (HOME.md §11.3a). */
  tileClick: "open" | "play" | "shuffle";
  tileDouble: "open" | "play" | "shuffle";
  /** What a click and a double-click do on an album, playlist or artist everywhere else: the
   *  Library, the Playlists card, Search and the artist page (HOME.md §11.5). */
  collectionClick: "open" | "play" | "shuffle";
  collectionDouble: "open" | "play" | "shuffle";
  /** How long a click waits for a second press, in ms, on a tile whose two verbs differ. */
  tilePressWait: number;
  /** Press and hold a section header to move it (MOVABLE-ROWS.md fork 6). Off leaves every
   *  header a plain fold and no section can be reordered — a pinned tile keeps its own grip
   *  bar either way, because that is not a hold. row-order.ts reads it. */
  moveSections: boolean;
  /** Both automatic playlist-refresh triggers: on open, and the day-change check
   *  (PLAYLIST-REFRESH.md D6). Off stops both; every per-playlist choice is REMEMBERED and
   *  resumes when this comes back on. The ⟳ button and the menu are untouched by it.
   *  playlist-refresh.ts reads it. */
  playlistAutoRefresh: boolean;
  /** How far a playlist web goes, in steps from the artist (PLAYLIST-WEB.md). web.ts reads it. */
  webReach: 1 | 2 | 3;
  /** How many songs a playlist web gets (PLAYLIST-WEB.md §4). */
  webSize: 25 | 50 | 100;
  /** Which web songs come first: the ones you have (♥, played, saved), the ones you don't, or no order. */
  webPrefer: "familiar" | "discover" | "mix";
  /** A picked genre chip filters the artist's own songs too ("all"), keeps at least 5 of
   *  them ("floor"), or leaves them all ("off"). PLAYLIST-WEB.md §3. */
  webSeedFilter: "all" | "floor" | "off";
  /** Make playlist in a web: the panel shrinks into the artist row before it flies ("shrink"),
   *  or pops out as the row flies ("pop"). PLAYLIST-WEB.md §2b. */
  webMakeMotion: "shrink" | "pop";
  /** A temporary web playlist's days: deleted this long after its last play. The web panel's
   *  Temp | N days button remembers it; every new web starts on Temp. No Settings row (PLAYLIST-WEB.md §10). */
  webTempDays: 1 | 3 | 5 | 7 | 30;
  /** A web whose seed is the song now playing plays when it is made, on every start (the
   *  right-click row, the web panel, the Compass). PLAYLIST-WEB.md §11. A rule key. */
  webPlayNew: boolean;
  /** How that web plays: it replaces the queue, plays now over Up Next, or plays after the
   *  song. No Settings row: a rule sets it (his call 2026-09-28). PLAYLIST-WEB.md §11. */
  webPlayMode: "replace" | "keep" | "after";
  /** The web skips its first song (the seed) when you heard at least `webSkipSeedAt` % of it. */
  webSkipSeed: boolean;
  /** The skip point, in % of the song. No Settings row: a rule sets it (his call 2026-09-28). */
  webSkipSeedAt: number;
  // ── Song of the Day (docs/integrations/DeetsOTD.md §8.4) ──
  /** Offer today's most-played song on the Home shelf, before the picks, with a dashed rim.
   *  Off by default: people prefer to find what they like themselves (owner's words). The
   *  feature's other five rows live in Rust (settings.rs), which is what enforces them. */
  sotdSuggest: boolean;
  // ── cards ──
  /** The cards the slot pickers do not offer (Settings › Cards, docs/features/HIDE-CARDS.md).
   *  Card ids from `HIDEABLE_CARDS` (layout-rules.ts). Hidden from the picker only: Compass,
   *  shortcuts, rules and drills still open them. Rewind leaves the list once, at 50 play
   *  starts (stats.ts). Replaced `rewindCard` on 2026-10-10. */
  hiddenCards: string[];
  /** The Rewind one-shot already fired (so a later hide sticks). */
  rewindAutoShown: boolean;
  /** The cards that show at once, with no wait for their covers and no wave (Settings › Cards,
   *  UX-COVERUPS.md §7.12). Card ids from `REVEAL_CARDS` (reveal.ts). An instant card keeps the
   *  keyed patch (no blinks, no wait); the launch does not wait for it. */
  instantCards: string[];
  /** Diary (docs/features/DIARY.md §5): when an entry's scale changes and it already holds
   *  scores — "ask" (a toast: Rescale / Keep numbers), "always" (move them in proportion,
   *  7/10 → 3.5/5), "never" (the numbers stay as typed; a score above the top is marked). */
  diaryRescale: "ask" | "always" | "never";
  /** Diary (DIARY.md §4a): when an entry opens, grow the card over one neighbour — taller in
   *  Max, wider in Midi. "new" = only the first open of a new entry, "every" = every entry
   *  that opens, "never". Obeys Settings › Window › Grow cards from edges. */
  diaryGrow: "new" | "every" | "never";
  // ── onboarding (docs/features/ONBOARDING.md §4) ──
  /** How far through the first-run walk the user is: the NEXT step to show, 1-based.
   *  0 = the walk is over (finished or skipped). A settings key, not a localStorage
   *  once-key (owner's call 2026-09-18): it survives a localStorage clear, the agent
   *  can read it, and Settings › Tips offers the walk again by writing 1 here. */
  onboardingStep: number;
  /** The grand opening (onboarding.ts) has not closed yet on this brand-new install. Saved, so
   *  every window agrees (the tray page can load the store first) and a user who quits during
   *  it sees it again on the next launch. Closing it writes false; the walk waits for that. */
  openingPending: boolean;
  /** The quick panel's icons already pressed (QUICK-SETTINGS.md §8), by `data-quick` id
   *  ("all" = the panel's cog). An icon not listed wears the New badge. A settings key for
   *  the same reasons as onboardingStep; Settings › Tips › Show the tour again clears it. */
  quickSeen: string[];
  // ── connections ──
  /** A settings change from an agent (AGENT.md §6): apply it, ask in the window each time,
   *  or refuse. Agents can never change this one. agent-settings.ts reads it. */
  agentSettings: "allow" | "ask" | "off";
  // ── rules (docs/architecture/RULES.md §12) ──
  /** The user's own rules. Empty until the rules editor; the built-in rules are never stored
   *  (each row makes its own). Internal: no row, no agent spec. */
  rules: Stored;
  // ── updates ──
  /** When to get updates (RELEASE.md §6.3): download in the background and then ask to
   *  restart, ask before the download, or no scheduled check. updater.ts reads it. */
  updateMode: "auto" | "ask" | "off";
  /** The version "Skip this version" (or a rollback) set aside; "" = none. A newer one is offered. */
  updateSkip: string;
  /** What opens by itself on the first start after an update (UPDATE-CARD.md §3.15): the update
   *  card, the Updates panel, or nothing. After which updates is his, not the user's (§3.17): a
   *  1.X update with a new setting, or a release he marked `### Show after update`.
   *  updates-btn.ts reads it. */
  afterUpdateShow: "card" | "panel" | "off";
}

/**
 * A default that changed in a release (UPDATE-CARD.md §3.1): one line, in the same commit as the
 * change to DEFAULTS. A user whose value is still `from` is offered `to` (§3.4); the app never
 * changes it without their press. `since` is the release that brings it. Its version also opens
 * the Updates panel by itself (§3.10).
 */
export interface DefaultChange {
  since: string;
  key: keyof Settings;
  from: unknown;
  to: unknown;
  why: string;
}
export const DEFAULT_CHANGES: DefaultChange[] = [];

const KEY = "deets.settings";

/** The Glass slider values while Fancy Glass is off (user's call 2026-09-16). They are also the
 *  sliders' defaults, so turning Fancy Glass on starts from the same look. */
export const GLASS_LOCKED = { glassTint: 65, glassBacklight: 85, glassCanvasGlow: 40, glassCanvasDim: 10 } as const;
export const DEFAULTS: Settings = {
  alwaysOnTop: "off",
  pinView: "player", // PIN.md §3.6: the view that already exists and has the controls
  trayView: "cards",
  menuMode: "click",
  surfaceAutoFlip: true,
  volumeShrink: false, // user's call 2026-09-16: the full bar by default
  sizeMini: "385x550", // user's numbers, desk-tested 2026-09-15: each view opens at its own floor
  sizePlayer: "405x675", // NP: 404 px wide is where the Press record stopped jittering
  sizeCover: "320x320", // the pin's Cover view (PIN.md §3.4): a square, small enough to sit in a corner
  sizeMidi: "495x670",
  sizeMax: "1100x950", // 2026-09-17: 948 is the tallest skin's (Press) need for a full-width
                       // square cover AND the Queue's 2.5 rows (docs/cards/STAGE-COLUMN.md §5);
                       // 950 clears every skin and still fits a 1080p work area (1032).
  cardGrow: true, // new and easy to turn off (CARD-GROW.md §8)
  cardGrowOutside: false, // his call 2026-10-01: a grown card stays open while you work beside it
                          // (the Queue, a menu); Esc, the X or Collapse closes it. Was true.
  compassCloseAway: true, // user's call 2026-09-17: the bar is a passing thing; a click elsewhere means "not now"
  maxShortWindow: "flip", // the width already behaves this way: a window that no longer fits a
                          // surface becomes the one that does, instead of refusing to move
  maxCards: "4", // today's layout, so an update changes nothing on screen (MAX-CARDS.md §3)
  maxStageSide: "left", // today's layout, so an update changes nothing on screen (MAX-CARDS.md §13)
  fpQueueSide: "left", // today's full player; a flip made with the strip before 2026-11-02 migrates in
  npShade: "text", // his call 2026-10-25: the band hid too much of the cover; the text keeps its shade
  npOffCover: false, // his call 2026-10-26: off by default; the cover keeps its full size
  cardGrowPick: "keep", // decided 6A
  cardDrill: "inplace", // user's call 2026-09-17: a drill belongs to the card you are reading
  cardDrillBring: false, // user's call 2026-09-17: a card already on screen is not worth moving two cards for
  cardGrowView: "keep", // user's call 2026-09-17: the view you are in comes with you; the size sets the tiles
  drillGrow: "vertical", // his call 2026-09-26 (RULES.md §2): an album or artist wants room for its songs
  cardMemoryDisk: false, // user's call 2026-09-17: memory only; an old drill after a restart can be stale
  appearanceMotion: true,
  cardSwapMotion: true, // user's call 2026-09-16: on by default (was off, 2026-09-15)
  fancyScrubber: true, // user's call 2026-09-16: on for now, a performance eval decides
  backgroundMotion: "on",
  graphicsFallback: "save", // his call 2026-09-29: every user gets the rule, Cruisin users too (GRAPHICS-FALLBACK.md §2)
  reduceMotion: false, // his call 2026-10-20 (GRAPHICS-FALLBACK.md §10.7 F3): off; Windows' reduced motion or the graphics rule turns it on
  oceanEdges: "soft", // user's call 2026-09-15: Soft is Ocean's true default; Sand is opt-in
  oceanSand: 15, // user's call 2026-09-15: ≈ 9px of sand when it is turned on
  oceanCardOpacity: 80, // his call 2026-10-11 (was 100, solid): the swell shows a little through the cards
  oceanLight: 80, // his call 2026-10-11 (was 0, opt-in): the album's neon on the crests out of the box
  pressLight: 80, // his call 2026-11-05 at the 1.4 polish: 80 %, as Ocean's
  cyberLight: 80, // his call 2026-11-05: as Press
  albumWave: true, // his call 2026-11-05: the turn is the way the color arrives
  glassFancy: false, // user's call 2026-09-16: the painted frost; the live blur failed on software drawing (DEBUGGING.md)
  glassTint: 65, // user's call 2026-09-16: GLASS_LOCKED, the look Glass holds with Fancy Glass off
  glassBacklight: 85,
  glassCanvasGlow: 40,
  glassCanvasDim: 10,
  glassCanvas: "covers", // his call 2026-10-11 (was aurora, 2026-09-24 COVER-WALLPAPER.md row 9)
  glassTiles: "one", // his call 2026-10-11 (was some, 12 tiles): the playing cover alone fills the window
  glassDiffusion: 30, // ≈ 6 px, the "soft blur" he picked 2026-09-24; set at the desk test
  glassAuroraColor: "cover", // user's call 2026-09-24 (U4): the glow follows the picture under it
  glassPictureId: "", // nothing chosen yet; the old wallpaper becomes the first picture at first load (user-files.ts)
  pressVinyl: "spin", // his call 2026-10-11 (was off, opt-in like Sand)
  pressVinylWhere: "everywhere", // user's call 2026-09-15 (VINYL.md 2C)
  pressVinylPlate: false, // his call 2026-10-11 (was on): the record alone, a little larger
  // 16⅔ rpm, one turn per 3.6 s (his call, 2026-10-11): a large disc at 33⅓ took the eye off
  // the rest of the window. A user who picked 33⅓ keeps it (only set keys are stored).
  pressVinylSpeed: "16",
  // 120 (his call, 2026-10-17): in a blind test on his 240 Hz display he took the 120 FPS spin
  // for the full rate, and it costs about half the CPU (21 % of one core, not 31–44 %).
  pressVinylFps: "120",
  // Metal (his calls 2026-10-20, metal.md §1): the draft's tuned values. Steel, the elegant
  // brushed stainless he asked for; acrylic is the other material.
  metalMaterial: "steel",
  metalGrain: "fine", // finely brushed (his "finely brushed stainless steel"); faint, medium, strong to taste
  metalCoverChange: "zoetrope", // his design: shrink and turn out while the next comes in from the right
  metalPeek: true, // "Let's test Peek" (2026-10-20): the neighbors wait at the sides
  happySky: "follow", // happy.md §2.3 (drafted, his "as written" 2026-10-21): the sky follows the day
  happyCardOpacity: 80, // Ocean's default (his call for Ocean, 2026-10-11): the sky shows a little through the cards
  hoverHints: true,
  hoverHintDelay: "normal",
  hoverSongNames: "always", // user's call 2026-09-15: name the song on every row, not only cut-off ones
  toasts: "all", // user's call 2026-09-13: Everything by default
  theme: "lilac", // resolved at load: the saved pick, else defaultTheme() (the OS light / dark pair)
  skin: "press",
  lookSchedule: "off",
  dayTheme: "lilac", // the day pair is the light first-launch pair; the night pair keeps Black & Red with Ocean
  daySkin: "press",
  nightTheme: "black-red",
  nightSkin: "ocean", // his call 2026-10-11 (was cyber, the dark first-launch skin)
  lookPairsPicked: false, // the four above are replaced by your own look when the schedule turns on (his call 2026-10-23)
  dayStart: "07:00",
  nightStart: "19:00",
  sunShift: 0,
  lookHold: "next", // user's call 2026-09-15: a hand pick holds until the next change
  sleepSchedule: "off",
  sleepAt: "22:00",
  sleepWind: 5, // user's call 2026-09-15: the fade fills the last minutes before the mark
  sleepPlayOut: false, // the mark is the silence unless you ask for the song's end
  roomName: "", // asked for in the Room panel the first time, then remembered
  roomGuestControls: { playPause: "everyone", skip: "everyone", seek: "everyone", add: "everyone", changeQueue: "everyone" },
  roomsUrl: "",
  friendsUrl: "",
  soundEq: false, // user's call 2026-09-16: every effect ships off (Apple DPLA §3.3.6.D, SOUND.md §0)
  soundEqPreset: "flat",
  soundEqCustom: { name: "Custom", bands: [], design: "matched" },
  soundEqUser: {},
  soundEqMode: "graphic", // user's call 2026-09-16: sliders are easier to read than dots; Dots is one click away
  soundEqPreamp: "limiter", // user's call 2026-09-16: a boost sounds as drawn; the limiter catches peaks
  soundEqPreampDb: 0,
  soundEqPerOutput: true, // user's call 2026-09-16: headphones and speakers want different curves
  soundEqOutputs: {},
  soundOutputNames: {}, // filled as presets are remembered: a Windows output's key is an unreadable id
  soundAdaptive: false, // user's call 2026-09-16: off like every effect. Hidden since 2026-09-25: read adaptiveOn(), which also needs the DevTools flag
  soundMatch: false, // his call 2026-11-04: back on its own, and off like every effect. A new key: `soundAdaptive` and the old `soundLoudness` hold choices made before the 2026-09-25 hide, and neither may turn it on with no word
  soundLoudTarget: -14, // user's call 2026-09-18: the level streaming services use; at −16 a library of modern masters (−8 to −10 LUFS) was a 6–8 dB cut on nearly everything (it was −16, Apple Sound Check's level, from 2026-09-16)
  soundLoudAlbum: true, // user's call 2026-09-16: an album keeps its own dynamics
  soundLowVol: "gentle", // half the ISO 226 boost: noticeable, never boomy
  soundLowVolKey: "both", // user's call 2026-09-16: app slider × Windows master
  soundCrossfeed: "auto", // user's call 2026-09-16: on for headphones only
  soundCrossfeedLevel: "medium",
  soundReviewDays: 7, // user's call 2026-09-16: judge after living with it (SOUND.md §7)
  soundFirstOn: 0,
  soundReviewed: false,
  homeHideLasts: "forever", // user's call 2026-09-15: a hide that dies at relaunch reads as a bug
  homeHidden: {},
  homeApple: true, // the shelves are about continuity across devices; four Apple calls a day
  streamQuality: "auto", // user's call 2026-09-16: Auto, and ours follows the network live (AUDIO-QUALITY.md)
  playNowScope: "list", // user's call 2026-09-10: Play Now = the song, then the rest of its list
  historyShowDay: false, // user's call 2026-09-15: History looks as it always did until you ask
  showListeners: true, // his call 2026-10-12: the badge shows for everyone; one Last.fm call per song, cached a month
  listenCount: "largest", // his call 2026-11-05: Last.fm counts each title text apart, so a song reads its largest page; Exact title is there for who wants the one page
  showArtistInfo: true, // his call 2026-10-12: on for everyone, its own row (not the badge's); one Last.fm call per artist, cached a month
  rememberArtistFilters: true, // his call 2026-10-27: someone who picks Albums wants it on every artist; the pill always names the pick
  showAlbumInfo: true, // 2026-10-13: its own row (his call), on like the artist's; one or two Last.fm calls per album, cached a month
  showSongInfo: true, // 2026-10-17: its own row, on like the album's (his artist call); rides the song's one Last.fm call, cached a month
  notesSource: "both", // his call 2026-10-17: Apple first, then Last.fm; the row is for a user who wants one or none (LISTENERS.md §8.4)
  usageReports: true, // his call 2026-09-29, again 2026-10-23: on, with a clear off switch on the grand opening's page 4; nothing leaves before that page was shown (USAGE-COUNTS.md §1, §7)
  dropPlayQueue: "keep", // user's call 2026-09-14: a drop on Now Playing keeps Up Next
  addToQueueAt: "end", // his call 2026-11-09: an existing install keeps what it does today; a new install is seeded "afterAdded" (seedOnboarding)
  addToQueueToast: true, // his call 2026-11-09: a success was silent, and the songs at the end of a long Up Next looked lost
  announcementToasts: true,
  spacePlayPause: false, // his call 2026-11-16 (live ticket Ifdw99vR5TYBOeLY): off, so a user who presses a focused button with Space keeps it
  playerWheelVolume: true, // his call 2026-10-27: on; the card has nothing that scrolls, and the sound itself is the feedback
  previousReach: "lookback",
  restoreQueue: "song", // user's call 2026-09-12: the last song back in Now Playing, paused, with its queue
  clearQueueOnLaunch: false, // his call 2026-10-29: off; the queue comes back as Restore on launch says
  releaseAfterPause: 10, // his call 2026-11-03: a paused app renewed its license and stopped a user's iPhone
  listEndWeb: true, // user's call 2026-09-29: an ended album goes on like autoplay, with a web of songs like it
  suggestSkipStations: true, // his call 2026-10-16 (SUGGEST-LESS.md F1, changed): a mark you made acts everywhere by default
  suggestSkipWebs: true, // his call 2026-10-12, kept 2026-10-16: a mark you made reads as "keep it out of new webs"
  suggestSkipQueue: true, // his call 2026-10-16 (changed from off): as stations, on
  shuffleManual: "top",
  shuffleIdle: "library",
  goToTarget: "fits", // RULEZ.md §10.1: what Go to did before the row existed, so nothing moves
  shuffleStays: true, // user's call 2026-09-15: shuffle is a mode (NEXT-VERSION §14 A)
  shuffleMode: false,
  shuffleOff: "order", // his call 1A, 2026-10-12: press off = the list goes on in order (unshuffle)
  repeatMode: "off",
  fullPlayRule: "fraction",
  replayAuto: true,
  replayDay: "mon",
  replayKeep: false,
  rewindToday: "mins", // his call 2026-10-19: "Today: XX mins", always minutes; the row is for a user who wants hours
  playlistEagerCounts: true,
  playlistCreateSummon: "on",
  playlistCreateSummonSolo: false, // user's call 2026-10-16: where Playlists is the only card, Search would replace the playlist you just made
  laterRemove: "off", // his call 2026-11-01: a saved song stays until you take it out
  playlistExport: true, // user's call 2026-09-14: on, like Add to Library
  playlistGetNew: "missing", // user's call 2026-09-29: today's behavior stays the default — for some users the Apple copy is the source of truth
  addSquareOwned: false, // user's call 2026-09-17: most playlist and History songs are yours, so a ✓ on each hover says nothing
  nowPlayingCover: "album",
  newPlaylistCover: "letters", // user's call 2026-09-15
  shareActivityDiscord: false, // private by default (FRIENDS.md §8.5.3): nothing is shared until you ask
  shareActivityApp: false, // the same rule: your friends see nothing until you say so
  friendsListenAlong: true, // the one sharing row that starts On, and §8.5.3's two-gates reason is in the type
  friendsRoomInvite: false, // the room code is a door, not a fact
  sharePauseUntil: 0,
  discordRoomInvite: false, // the button publishes the room code for as long as the card is up
  moveSections: true, // user's call 2026-09-20: on, at a 400 ms hold — long enough that a click-to-fold never trips it
  pinNewAct: "open", // user's call 2026-09-20: albums, playlists and artists open, as all three cards do today — so nothing changes verb on update day
  pinNewDouble: "play", // his call 2026-11-04: Open on a click, Play on a double-click, with no setup
  tileClick: "play", // HOME.md §11.2: nothing changes for a user who never opens the row
  tileDouble: "play", // his call 2026-11-04; the same verb as the click, so a default tile never waits
  collectionClick: "open", // what every one of these places did before 2026-11-04
  collectionDouble: "play", // his call 2026-11-04; an Open acts at once, so this costs no lag
  tilePressWait: 250, // his call 2026-11-04: short enough to feel instant, and a setting for slower hands
  playlistAutoRefresh: true, // the bug it fixes is silent: a mix serves last week until you press ⟳ (PLAYLIST-REFRESH.md §0)
  webReach: 2, // the artist's collaborators and theirs: a real web without drifting far (PLAYLIST-WEB.md §3)
  webSize: 50, // an afternoon of music; 100 at reach 3 is where unrelated artists start to show
  webPrefer: "mix", // no lean until you pick one: a web is both a comfort list and a find
  webSeedFilter: "all", // user's call 2026-09-16: a genre pick must not leave the artist's other-genre songs clashing
  webMakeMotion: "shrink", // user's call 2026-09-16: try the shrink first; Pop out is the one-beat close
  webTempDays: 7, // user's call 2026-09-17: a week leaves time to play it again or keep it
  webPlayNew: true, // user's call 2026-09-28: a web from the song you hear is a wish to hear more like it now
  webPlayMode: "replace", // user's call 2026-09-28: a web is a new list, as Play on a playlist is
  webSkipSeed: true, // user's call 2026-09-28: the song you just heard does not start over
  webSkipSeedAt: 75, // user's call 2026-09-28: most of the song heard; below that it plays again from the top
  sotdSuggest: false, // user's call 2026-09-17: a suggestion row is off until you ask for it
  hiddenCards: ["rewind"], // Rewind has nothing to show until 50 plays; every other card is offered (his call 2026-10-10)
  rewindAutoShown: false,
  instantCards: [], // his design (UX-COVERUPS.md §7, 2026-10-16): every card presents once, complete; instant is a choice per card (§7.12)
  diaryRescale: "ask", // user's call 2026-09-24 (7B): never change a number the user typed without telling them
  diaryGrow: "new", // user's call 2026-09-24: a new entry opens with room for its songs and the note panel
  onboardingStep: 1, // a fresh install starts at step 1; an upgrade is caught by migrate()
  openingPending: false, // only seedOnboarding sets it, on a brand-new install: an upgrade never sees the grand opening
  quickSeen: [], // user's call 2026-09-20: every icon starts New, on an upgrade too — the panel is new to everyone
  rules: { v: 1, rules: [] },
  agentSettings: "ask", // user's call 2026-09-15: a runtime permission on top of the off-only gates
  updateMode: "auto", // user's call 2026-09-14: download in the background, then ask to restart
  updateSkip: "",
  afterUpdateShow: "card", // his call 2026-11-02: the card itself opens, not the panel; a user can pick the panel or nothing
};

/** Keys that lived on their own before the store (2026-09-10); read once, then owned here. */
function migrate(into: Partial<Settings>): void {
  // The grown card's drill rule became the rule for every card (2026-09-17, CARD-GROW.md §15):
  // one row, so a stored pick moves with its meaning.
  const drill = (into as Record<string, unknown>).cardGrowDrill as string | undefined;
  if (drill !== undefined && into.cardDrill === undefined) {
    into.cardDrill = drill === "collapse" ? "summon" : "inplace";
    delete (into as Record<string, unknown>).cardGrowDrill;
  }
  const aot = localStorage.getItem("deets.alwaysOnTop");
  if (aot !== null && into.alwaysOnTop === undefined) into.alwaysOnTop = aot === "true" ? "always" : "off";
  // Keep on top became a three-way choice (2026-09-14).
  const stored = into.alwaysOnTop as unknown;
  if (typeof stored === "boolean") into.alwaysOnTop = stored ? "always" : "off";
  const mode = localStorage.getItem("deets.menuMode");
  if (mode !== null && into.menuMode === undefined) into.menuMode = mode === "hover" ? "hover" : "click";
  // New playlist opens Search became a three-way choice (2026-09-15): in mini the Search card
  // takes the only slot, so it hid the playlist you had just made. A stored "on" lands on the
  // new default, which keeps the summon everywhere but mini.
  // On 2026-10-16 the three pills became On / Never plus a follow-up row, "Also when Playlists
  // is the only card" (Mini, Max with one card, a grow over every other card). Not in mini keeps
  // the follow-up off; Always turns it on, so neither pick changes in Mini.
  const summon = into.playlistCreateSummon as unknown;
  if (typeof summon === "boolean") into.playlistCreateSummon = summon ? "on" : "off";
  else if (summon === "notmini" || summon === "always") {
    into.playlistCreateSummon = "on";
    if (into.playlistCreateSummonSolo === undefined) into.playlistCreateSummonSolo = summon === "always";
  }
  const eager = localStorage.getItem("deets.playlists.eagerCounts");
  if (eager !== null && into.playlistEagerCounts === undefined) into.playlistEagerCounts = eager !== "off";
  // Show notices lost its "off" choice (2026-09-14): a failure must always show.
  if ((into.toasts as string | undefined) === "off") into.toasts = "failures";
  // Draw card edges: the wave edge and the smooth fade were both dropped (2026-09-15); they
  // were defaults, not picks, so they fall back to the skin's own Soft.
  const edges = into.oceanEdges as string | undefined;
  if (edges === "waves" || edges === "fade") into.oceanEdges = "soft";
  // Glass: "Backlight" first scaled the aurora; that slider became Canvas glow and Backlight
  // is now the light behind each card (2026-09-15). A stored value moves with its meaning.
  if (into.glassBacklight !== undefined && into.glassCanvasGlow === undefined) {
    into.glassCanvasGlow = into.glassBacklight;
    delete into.glassBacklight;
  }
  // Open sizes replaced the remembered window sizes (2026-09-15, FUTURE-SETTINGS §8a). A
  // remembered size is what made NP small, so they are removed, not copied.
  for (const k of ["mini", "midi", "max", "mini-player"]) localStorage.removeItem(`deets.surface.size.${k}`);
  // (Removed 2026-09-29: a Dots → Sliders reset for the few-hours Dots default of 2026-09-16.
  // It ran on every load, so it also undid a real Dots pick at each restart until the EQ was on.
  // Every install that held the old default has loaded since, so nothing is left for it to do.)
  // Auto preamp (on/off, a few hours on 2026-09-16) became a four-way choice; its old default
  // is dropped so the new one (Limiter only) applies.
  delete (into as Record<string, unknown>).soundEqAutoPreamp;
  // The Rewind toggle became one card of the Cards list (2026-10-10, HIDE-CARDS.md §4). A stored
  // "on" means nothing is hidden; "off" keeps Rewind out, as before.
  const rewind = (into as Record<string, unknown>).rewindCard;
  if (typeof rewind === "boolean") {
    if (into.hiddenCards === undefined) into.hiddenCards = rewind ? [] : ["rewind"];
    delete (into as Record<string, unknown>).rewindCard;
  }
  // The Retro-Future skin became Cyber (2026-09-17); migrateLook maps the look keys the same way.
  for (const k of ["daySkin", "nightSkin"] as const) if ((into[k] as string | undefined) === "retro-future") into[k] = "cyber";
  // `lookPairsPicked` (2026-10-23): a store from before it counts a day or night look that
  // differs from the default as picked, so turning the schedule on keeps it. Every save writes
  // all keys, so "stored" alone says nothing; "differs" does.
  if (into.lookPairsPicked === undefined) into.lookPairsPicked = LOOK_PAIR_KEYS.some((k) => into[k] !== undefined && into[k] !== DEFAULTS[k]);
  // The full player's Queue side lived in full-player.ts's own key until 2026-11-02, when it got
  // a Settings row (fullscreen-player.md §18.2). A flip made with the strip comes along.
  if (into.fpQueueSide === undefined) {
    try {
      const fp = JSON.parse(localStorage.getItem("deets.fullplayer.side") ?? "null");
      if (fp && fp.flip === true) into.fpQueueSide = "right";
    } catch {
      /* not JSON: the default */
    }
  }
}

/** The day and night look keys. */
const LOOK_PAIR_KEYS = ["dayTheme", "daySkin", "nightTheme", "nightSkin"] as const;
/**
 * What else changes with `key` (his call 2026-10-23). The schedule turning on, with no day or
 * night look ever picked: all four start as your own look, so nothing changes on screen until
 * you pick one. A pick of one of the four: from then on they are yours, and stay.
 */
function lookPairsWith(key: keyof Settings, value: unknown): Partial<Settings> {
  if (state.lookPairsPicked) return {};
  if (key === "lookSchedule" && state.lookSchedule === "off" && value !== "off")
    return { dayTheme: state.theme, nightTheme: state.theme, daySkin: state.skin, nightSkin: state.skin };
  if ((LOOK_PAIR_KEYS as readonly string[]).includes(key)) return { lookPairsPicked: true };
  return {};
}

function load(): Settings {
  let stored: Partial<Settings> = {};
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) stored = JSON.parse(raw) as Partial<Settings>;
  } catch {
    /* corrupt or unavailable — defaults */
  }
  seedOnboarding(stored); // first: it asks whether a look was ever saved
  migrate(stored);
  // After the old shapes migrate, before the look falls back: a bad theme takes the mirror's.
  const dropped = dropBadValues(stored as Record<string, unknown>, DEFAULTS as unknown as Record<string, unknown>);
  if (dropped.length) console.warn("[settings] dropped values no option matches; these keys read their defaults:", dropped);
  migrateLook(stored);
  return { ...DEFAULTS, ...stored };
}

// The old keys: written as a mirror of YOUR theme and skin, for Settings › Updates › Roll
// back, which can install a build that reads only them (RULES.md §7a). Nothing new reads them.
const MIRROR: Record<string, string> = { theme: "deets.theme", skin: "deets.skin" };
const mirror = (key: string, value: unknown): void => {
  try {
    localStorage.setItem(MIRROR[key], String(value));
  } catch {
    /* storage disabled — the look still applies for the session */
  }
};

/** Theme and skin moved into the store (2026-09-26). A store with no `theme` takes
 *  `deets.theme` (a retired id mapped), else the first-launch pair; the same for the skin. */
function migrateLook(into: Partial<Settings>): void {
  into.theme = resolveTheme(into.theme) ?? resolveTheme(localStorage.getItem(MIRROR.theme)) ?? defaultTheme();
  if (into.theme.startsWith("custom-") && !customTheme(into.theme)) into.theme = defaultTheme();
  into.skin = resolveSkin(into.skin) ?? resolveSkin(localStorage.getItem(MIRROR.skin)) ?? defaultSkin();
  mirror("theme", into.theme);
  mirror("skin", into.skin);
}

/**
 * Decide ONCE whether this install has ever been used, and remember the answer
 * (ONBOARDING.md §4.4). The first-run walk must never start on an upgrade.
 *
 * The tell is a saved look: the store's `theme`, or `deets.theme` (every launch writes it,
 * before 2026-09-26 from applyTheme and since then as the store's mirror, including the launch
 * that resolved the OS default), so its presence means "this app has painted before" and
 * nothing else. It is read HERE, at module load, before `migrateLook` writes the mirror — on a
 * true first run both are still absent.
 *
 * The answer is persisted at once, alone. Without that, a user who quits during step 1
 * would come back with a saved theme and lose the walk they never finished. Only these keys
 * are written: every other absent key must stay absent, so a later change to a DEFAULT still
 * reaches them.
 *
 * Two pages load this store at launch: the main window and the tray panel. The first to load
 * writes the answer, and the second finds it already there. So the answer every page reads is
 * the persisted `openingPending`, never this page's own `freshInstall` alone (2026-10-23: the
 * tray page won the race and the main window skipped the grand opening).
 */
let freshInstall = false;
/** True on a brand-new install until the grand opening closes (the answer above), in every
 *  window. The New marks read it: a setting that already exists is not new to a new user. */
export function isFreshInstall(): boolean {
  return freshInstall || state.openingPending;
}

function seedOnboarding(stored: Partial<Settings>): void {
  if (stored.onboardingStep !== undefined) return;
  stored.onboardingStep = stored.theme === undefined && localStorage.getItem("deets.theme") === null ? 1 : 0;
  freshInstall = stored.onboardingStep === 1;
  // A value already there wins: the web demo writes `false` before the app loads, so a visitor
  // gets the tour without the grand opening (WEB-DEMO.md; no file in src/ knows the demo).
  if (stored.openingPending === undefined) stored.openingPending = freshInstall;
  // His call 2026-11-09: only a new install starts on this; the default stays "end" for the rest.
  if (freshInstall) stored.addToQueueAt = "afterAdded";
  try {
    const raw = localStorage.getItem(KEY);
    const blob = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
    blob.onboardingStep = stored.onboardingStep;
    blob.openingPending = stored.openingPending;
    if (freshInstall) blob.addToQueueAt = stored.addToQueueAt;
    localStorage.setItem(KEY, JSON.stringify(blob));
  } catch {
    /* storage disabled — the walk still runs this session, it just won't be remembered */
  }
}

let state: Settings = load();
const listeners = new Set<(changed: keyof Settings) => void>();
watchSet("settings", listeners); // the page sample reads its size (page-counts.ts)

// ── the rules overlay (docs/architecture/RULES.md §7) ────────────────────────
// A state rule lays its value on top of yours while its condition holds; it never replaces
// yours. A key a rule may set is a `RuleKey`, and `setting()` refuses it at compile time:
// each reader must say which value it wants — `effective` (the value to act on) or
// `ownSetting` (your value: the Settings card, the agent, a toggle that reads then writes).
// Add a key here and `npx tsc --noEmit` lists every read of it that must choose.
export const RULE_KEYS = ["theme", "skin", "shareActivityApp", "shareActivityDiscord", "discordRoomInvite", "soundEqPreset", "cardGrowOutside", "glassCanvas", "glassPictureId",
  // Option 1 of the rule keys (RULES.md §18, 2026-09-27): motion and graphics for Battery saver,
  // the two Friends switches for Focus, and the notices.
  "backgroundMotion", "appearanceMotion", "cardSwapMotion", "fancyScrubber", "glassFancy",
  "friendsListenAlong", "friendsRoomInvite", "toasts",
  // Play a web from the song playing (PLAYLIST-WEB.md §11, 2026-09-28): the mode and the skip
  // point have no Settings row; a rule is how a pro user changes them.
  "webPlayNew", "webPlayMode", "webSkipSeed", "webSkipSeedAt",
  // Layout for Max (MAX-CARDS.md §4.9, his call 2026-10-11): e.g. two cards while on battery.
  "maxCards",
  // The two sides in Max (MAX-CARDS.md §13, fullscreen-player.md §18.2, 2026-11-02).
  "maxStageSide", "fpQueueSide",
  // Match loudness's level: the Quieter after sunset recipe (SOUND.md § 11a-2, 2026-11-05).
  "soundLoudTarget",
  // Metal's cover change (docs/features/metal.md §6.7): the graphics fallback turns the 3D turn off.
  "metalCoverChange",
  // Reduce motion (GRAPHICS-FALLBACK.md §10.4): the graphics rule holds it on in software.
  "reduceMotion",
  // Let go after a pause (QUEUE.md § Let go after a pause, 2026-11-03): e.g. Never while AirPlay plays.
  "releaseAfterPause",
  // Play/Pause on Space (COMPASS.md §5, his call 2026-11-16): a rule may set it too.
  "spacePlayPause"] as const;
export type RuleKey = (typeof RULE_KEYS)[number];
const isRuleKey = (k: string): k is RuleKey => (RULE_KEYS as readonly string[]).includes(k);

/** In memory only: key → the rule's value and the rule. */
const overlay = new Map<RuleKey, { value: unknown; ruleId: string }>();
const ownListeners = new Set<(key: RuleKey) => void>();

/** Read one setting (always current). A `RuleKey` is read with `effective` or `ownSetting`. */
export function setting<K extends Exclude<keyof Settings, RuleKey>>(key: K): Settings[K] {
  return state[key];
}
/** The value to act on: an active rule's value, or yours. */
export function effective<K extends RuleKey>(key: K): Settings[K] {
  const o = overlay.get(key);
  return o ? (o.value as Settings[K]) : state[key];
}
/** Your value, whatever a rule lays on top. It takes any key, so generic code (a Settings row,
 *  an agent spec, a Reset snapshot) reads every key the same way: as yours. */
export function ownSetting<K extends keyof Settings>(key: K): Settings[K] {
  return state[key];
}
/** The rule that sets `key` now, or null (the chip, rule-chip.ts). */
export const overlayOf = (key: RuleKey): string | null => overlay.get(key)?.ruleId ?? null;

/**
 * rules.ts alone calls this (RULES.md §7): lay a rule's value on `key`, or lift it with
 * `undefined`. Listeners hear the key when its effective value changes.
 */
export function _setOverlay(key: RuleKey, value: unknown, ruleId: string): void {
  const before = effective(key);
  if (value === undefined) overlay.delete(key);
  else overlay.set(key, { value, ruleId });
  if (effective(key) !== before) listeners.forEach((cb) => cb(key));
}

/** Your value changed while a rule sets the key (a hand change, RULES.md §8). The engine and
 *  the chip listen. Returns an unsubscribe fn. */
export function onOwnChange(cb: (key: RuleKey) => void): () => void {
  ownListeners.add(cb);
  return () => ownListeners.delete(cb);
}

/**
 * Adaptive sound is hidden (his call, 2026-09-25, SOUND.md §11a). It is off for everyone,
 * whatever `soundAdaptive` holds, unless `localStorage["deets.dev.adaptiveSound"] = "on"` is
 * set in DevTools, then a reload. The flag also shows its Settings rows, its Sound panel section
 * and its agent specs, so the parts can be tried. Read once: the flag needs the reload.
 */
const ADAPTIVE_UNHIDDEN = (() => {
  try {
    return localStorage.getItem("deets.dev.adaptiveSound") === "on";
  } catch {
    return false;
  }
})();
export const adaptiveUnhidden = (): boolean => ADAPTIVE_UNHIDDEN;
/** Adaptive sound is on right now: unhidden AND switched on. Read this, never `soundAdaptive`. */
export const adaptiveOn = (): boolean => ADAPTIVE_UNHIDDEN && state.soundAdaptive;

// ── the change log (docs/features/UPDATE-CARD.md §3.9, his call 7, 2026-10-29) ─────
// Every write names where it came from. One record per key (the last write), kept beside the
// store, plus one diag line per change. The value is never logged: it can be personal.
/** Where a change came from. `app` is the app's own state (the walk's step, the New marks seen,
 *  a skipped update): logged, never a user's pick. `before`: set before this log existed. */
export type SettingSource =
  | "onboarding" | "walk" | "settings" | "quick" | "compass" | "panel" | "update" | "agent" | "rule" | "app" | "before";
export interface SettingChange {
  source: SettingSource;
  /** ms since the epoch; 0 for `before`. */
  at: number;
  /** The app version that made the change; "" for `before`. */
  version: string;
}
const LOG_KEY = "deets.settings.log";
let appVersion = "";
/** main.ts and tray.ts give the version at boot (the store cannot import the virtual module:
 *  the unit tests load this file). A write before that records "". */
export const setSettingsVersion = (v: string): void => void (appVersion = v);
let changeLog: Record<string, SettingChange> = loadLog();
function loadLog(): Record<string, SettingChange> {
  try {
    const raw = localStorage.getItem(LOG_KEY);
    if (raw) return JSON.parse(raw) as Record<string, SettingChange>;
  } catch {
    /* corrupt or unavailable — start a new log */
  }
  // The first run with the log: a key that is not its default was set by hand before.
  const log: Record<string, SettingChange> = {};
  for (const k of Object.keys(DEFAULTS) as (keyof Settings)[])
    if (JSON.stringify(state[k]) !== JSON.stringify(DEFAULTS[k])) log[k] = { source: "before", at: 0, version: "" };
  saveLog(log);
  return log;
}
function saveLog(log: Record<string, SettingChange>): void {
  try {
    localStorage.setItem(LOG_KEY, JSON.stringify(log));
  } catch {
    /* storage disabled — the log lives for the session */
  }
}
const changeListeners = new Set<(key: string, source: SettingSource) => void>();
/** diag.ts cannot be imported here (the tests load this file); main.ts wires the log line. */
export function onSettingChanged(cb: (key: string, source: SettingSource) => void): () => void {
  changeListeners.add(cb);
  return () => changeListeners.delete(cb);
}
/** Record a change. `setSetting` calls it; so do the writes of Rust's own settings (Close to
 *  tray, Start with Windows, Agent control), which are not in this store. */
export function recordSetting(key: string, source: SettingSource): void {
  changeLog = { ...changeLog, [key]: { source, at: Date.now(), version: appVersion } };
  saveLog(changeLog);
  changeListeners.forEach((cb) => cb(key, source));
}
/** The last change to `key`, or null (never changed since the log began, or still a default). */
export const lastChange = (key: string): SettingChange | null => changeLog[key] ?? null;

/** Write one setting (your value), persist, and notify subscribers. No-op if unchanged.
 *  Under an active rule the effective value does not move: `onOwnChange` hears it instead.
 *  `source` says where the change came from (the change log above). */
export function setSetting<K extends keyof Settings>(key: K, value: Settings[K], source: SettingSource): void {
  if (state[key] === value) {
    // Your value already, but a rule shows another: still a hand change (you picked what you
    // have, to see it again), so the rule hears it and stands aside.
    if (isRuleKey(key) && overlay.has(key) && effective(key) !== value) ownListeners.forEach((cb) => cb(key));
    return;
  }
  const extra = lookPairsWith(key, value);
  const before = state;
  state = { ...state, ...extra, [key]: value };
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage disabled — still applies for the session */
  }
  for (const k of Object.keys(extra) as (keyof Settings)[]) if (before[k] !== state[k]) recordSetting(k, source);
  recordSetting(key, source);
  // The day and night looks first: the schedule that turns on reads them.
  for (const k of Object.keys(extra) as (keyof Settings)[]) if (before[k] !== state[k]) listeners.forEach((cb) => cb(k));
  if (key in MIRROR) mirror(key, value);
  if (isRuleKey(key) && overlay.has(key)) ownListeners.forEach((cb) => cb(key));
  else listeners.forEach((cb) => cb(key));
}

/** The whole store as it is now (your values), for the rules engine's built-in rules. */
export const allSettings = (): Readonly<Settings> => state;

/** Subscribe to changes; the callback gets the key that changed. Returns an unsubscribe fn. */
export function onSettingsChange(cb: (changed: keyof Settings) => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

// The tray panel reads this store too (same origin, same localStorage). A save in the main
// window reaches it as a `storage` event: reload, and notify each key that changed.
window.addEventListener("storage", (e) => {
  if (e.key !== KEY) return;
  const prev = state;
  state = load();
  changeLog = loadLog(); // the other window recorded its own change
  (Object.keys(state) as (keyof Settings)[]).forEach((k) => {
    if (prev[k] !== state[k]) listeners.forEach((cb) => cb(k));
  });
});

// Values the store does not own (Rust's Close to tray, Start with Windows, Agent control)
// changed outside the Settings card — an agent set them (agent-settings.ts). The card caches
// them, so it reads them again.
const ownedListeners = new Set<() => void>();
export function onOwnedSettingChange(cb: () => void): () => void {
  ownedListeners.add(cb);
  return () => ownedListeners.delete(cb);
}
/** `key` is the agent's name for the Rust row (`closeToTray`, `agentControl`): the change log
 *  records it under that name (UPDATE-CARD.md §3.9). */
export const notifyOwnedSettingChange = (key: string, source: SettingSource): void => {
  recordSetting(key, source);
  ownedListeners.forEach((cb) => cb());
};

declare global {
  interface Window {
    /** The shots runner's handle on the dev app (DESK-TESTS.md §6, SHOTS.md §5h): it reads a
     *  key, sets it for a shot, and puts it back after. Dev builds only. */
    __store?: { get: (key: string) => unknown; set: (key: string, value: unknown) => void };
  }
}
// `?.`: the unit tests load this module in Node, where `import.meta.env` does not exist.
if (import.meta.env?.DEV && typeof window !== "undefined")
  window.__store = {
    get: (key) => ownSetting(key as keyof Settings),
    set: (key, value) => setSetting(key as keyof Settings, value as never, "app"),
  };
