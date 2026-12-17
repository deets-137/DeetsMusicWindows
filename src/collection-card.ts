// Collection card — a navigable, context-aware browser shared by the Library and
// Playlists cards. The card shows a stack of "contexts" (Library → Artist → Album,
// or Playlists → Playlist). Each context declares its own groupings, each grouping
// its own sort keys + how to render and (optionally) drill into a child context.
//
// Navigation is a horizontal PUSH stack: drilling in slides the current pane out to
// the left while the child slides in from the right to fill the card; backing out
// reverses it. The card header (back chevron + title) is fixed chrome; only the
// body (toolbar + list) slides. The transition's feel is skin-tokened
// (--nav-dur / --nav-ease) and honours reduced motion (motion.ts).
//
// Everything is client-side over data the card already holds in memory.

import { handleUnpin } from "./pins";
import { openUrl } from "@tauri-apps/plugin-opener";
import { toggleInfoBox } from "./listeners";
import { onReadAccess, readsEnabled } from "./lastfm-reads";
import { infoBoxAt, openInfoBoxMenu } from "./info-box-menu";
import { notesOpenIn, openNotes, openPresent, type NotesViewData } from "./present";
import { currentSurface } from "./surface";
import * as frames from "./frames";
import { wireListKeys, AHEAD_EVENT, AWAY_EVENT } from "./list-keys";
import { openContextMenu, openContextMenuUnder, type MenuItem } from "./context-menu";
import { windowView, WINDOW_MIN, type Windower } from "./collection-window";
import { rowDrag, registerDropTarget, isDragging, onDragEnd, type DragPayload, type DragRow } from "./row-drag";
import { registerFinder } from "./find-key";
import { isAddSquare } from "./add-square";
import { rowPick, canPick, picksText, objectId } from "./row-pick";
import { randomIndex, getCurrent } from "./queue";
import { clearMarks, noteRow, onNowSong, syncMarks } from "./now-mark";
import { rowsOfSong } from "./now-mark-rules";
import { onSkinChange } from "./skin";
import { albumFromTop, isShuffleOn, shuffledPlay } from "./player";
import { onSettingsChange, setting } from "./settings-store";
import { enterRows } from "./pop";
import { makeDropdown, type DropdownHandle } from "./dropdown";
import { setHeroAside } from "./hero-slide";
import { splitPillHTML, splitPick } from "./split-pill";
import { esc } from "./dom";
import { tokenMs } from "./boot-cover";
import * as diag from "./diag";
import { emit } from "./rules";
import { levelLeft, onRuleGrowStart, ruleGrowComing, ruleGrowEndsAt } from "./card-grow";
import { drillSlid, holdNextSlide } from "./layout-bus";
import { searchField, fieldClearHTML } from "./search-field";
import { patchHTML, keyRow } from "./keyed";
import { reveal, revealOf, readyIn } from "./reveal";
import { mark } from "./marks";
import { motionReduced } from "./motion";
import { sortItems } from "./sort-items";

export type Density = "lines" | "small" | "large";
export type SortDir = "asc" | "desc";
/** A grown card's row layout (CARD-GROW.md §9a): wide and full get columns; tall keeps the row. */
export type ColumnMode = "wide" | "full";
/** One column of a grown song list: the header cell, the sort it runs, its grid width. */
export interface ColumnSpec {
  key: string;
  label: string;
  /** The sort key a click on the header sets (a second click turns it around). */
  sortKey?: string;
  /** A grid track size (`minmax(0, 2fr)`, `var(--grow-col-time)`). */
  width: string;
  /** Extra class on the header cell (`lib-cols__cell--end` right-aligns). */
  cls?: string;
}

export interface SortSpec<T = any> {
  key: string;
  label: string;
  get: (x: T) => string | number | undefined; // undefined sinks to the bottom
  type: "str" | "num";
  /** Not offered in the Sort popover (a grown card's column header still sorts by it; the
   *  popover shows it only while it is the sort in force). The Library's Artist, Album,
   *  Genre: those are Views, the user's call 2026-09-17. */
  hidden?: boolean;
  /** One sentence the sort's option shows as its hover hint, and the Sort button adds to its own
   *  (the Library's Plays: only listens on DeetsMusic count, his ask 2026-10-23). */
  hint?: string;
}

/** The frame state a `list()` accessor may shape itself around (e.g. Radio's shelf
 *  headers exist only in featured order — an A–Z sort flattens the list). */
export interface ViewState {
  sortKey: string;
  sortDir: SortDir;
  density: Density;
  query: string;
}

export interface Grouping<T = any> {
  key: string;
  label: string;
  sorts: SortSpec<T>[];
  // live accessor — recomputed each render so syncs flow through; the optional view
  // state lets a heterogeneous list restructure per sort/density (most cards ignore it)
  list: (view?: ViewState) => T[];
  name: (x: T) => string; // search tiebreak + (for details) the drilled title
  match: (x: T, q: string) => boolean;
  render: (x: T, density: Density, idx: number, cols?: ColumnMode | null) => string; // root el must carry data-idx="${idx}"
  /** The columns a grown card's line rows take (CARD-GROW.md §9a). Absent: the plain row. */
  columns?: (cols: ColumnMode) => ColumnSpec[];
  open?: (x: T) => Context | null; // drill target, or null for a leaf (e.g. a song)
  // Leaf action on click (e.g. play a song). Takes precedence over `open`, and gets the
  // current sorted view + index so it can act on "everything from here onward".
  activate?: (x: T, index: number, items: T[], e?: MouseEvent) => void;
  /** A press on a row that opens: the click and double-click rule (collection-press.ts). `open`
   *  is the row's own drill. Without it, a press opens. */
  press?: (x: T, e: MouseEvent, open: () => void) => void;
  /** The rows are songs: a Play / Shuffle row under the hero (NEXT-VERSION §13) runs
   *  `activate` on the first row of the current sort + filter (Shuffle: of a shuffled copy).
   *  An object carries the hover text for each button (what exactly the list is). */
  playAll?: boolean | ActionTitles;
  /** The rows are one album's songs: Play, or a press on the top row, starts the album from
   *  the top (`runListAction`, RULEZ.md §10.2). */
  album?: boolean;
  // Right-click actions for an item (Play Now / Play Next / Add to Queue …). Omit for
  // groupings with no menu (e.g. Artists for now). Gets the sorted view + index too.
  menu?: (x: T, index: number, items: T[]) => MenuItem[];
  /** The highlighted item (a drilled-in song). Lets the engine find its index and reveal
   *  it when the pane is windowed and the element may not exist yet. */
  isSelected?: (x: T) => boolean;
  /** A song list (NOW-MARK.md): the mark shows on the playing song's row. `context` is the tag
   *  this list plays under, so it knows it is the source; `ids` are a row's song ids. */
  nowMark?: { context?: string; ids: (x: T) => readonly (string | undefined)[] };
  /** Items of unequal height (shelf headers among rows): never windowed. */
  mixed?: boolean;
  /** Drag-to-reorder (row-drag.ts), offered only in lines density, in THIS sort ascending,
   *  with no search — a drop position means nothing in another order or a filtered list.
   *  `move` gets splice indexes (remove at `from`, insert at `to`) into that order. */
  reorder?: { sortKey: string; move: (from: number, to: number) => void };
  /** Drag source (DRAG-DROP.md §2): the songs a press-and-drag on this item carries, or null
   *  when it carries none (a shelf header). */
  drag?: (x: T, index: number, items: T[]) => DragPayload | null;
  /** Drop target on an item (a playlist row, §3): the drop's action, or null when this item
   *  doesn't take the payload. */
  dropOn?: (x: T, p: DragPayload) => (() => void) | null;
  /**
   * Multi-select (row-pick.ts, NEXT-VERSION §19). Present = these rows take Ctrl+click,
   * Shift+click and Ctrl+A. Song rows only for now (the user's call 2026-09-15).
   *  - `id`: stable identity, so a sort, a filter or a sync keeps the picks. Omit it
   *    where the same song can sit in the list twice (a playlist): then each ROW is its
   *    own pick, by object identity.
   *  - `menu`: the right-click menu for the whole picked set.
   *  - `drag`: one payload carrying every picked song.
   *  - `play`: run the count row's Play / Shuffle on the picked set.
   */
  pick?: {
    /** What one item is, for the count row: "song" (the default), "album", "artist"… */
    noun?: string;
    /** Which rows take a pick, when the list is mixed (shelf headers among playlist rows). */
    can?: (x: T) => boolean;
    id?: (x: T) => string;
    menu: (xs: T[]) => MenuItem[];
    drag: (xs: T[]) => DragPayload;
    play: (xs: T[], start: number) => void;
  };
}

/**
 * The detail hero (UI-ARCHITECTURE.md §Detail hero): a big cover, the bold title, an
 * optional subtitle (tappable when it carries `run` — an album's artist drills to the
 * artist) and a muted meta line ("2016 · 17 songs · 1 hr 2 min"). Rendered as the first
 * block INSIDE the scrolling view, so it scrolls away with the list. Built by a function
 * so async facts (a playlist's tracks landing) fill in on the next render.
 */
export interface Hero {
  cover: string; // HTML for the cover slot — heroCover() in library-card.ts
  title: string;
  sub?: { text: string; run?: () => void };
  /** HTML drawn BESIDE the cover column (an artist's Last.fm facts box, LISTENERS.md §6): the
   *  hero becomes a row, the cover and its lines a column on the left. Empty: the column it was. */
  aside?: string;
  meta?: string;
  /** Makes the cover a button that opens this menu (a local playlist: image, remove, export). */
  coverMenu?: () => MenuItem[];
  /** Makes the cover a file drop target (needs `coverMenu`, which renders the button). */
  coverDrop?: (file: File) => void;
  /** The right-click menu anywhere on the hero — the view's own media menu (CONTEXT-MENUS.md
   *  §3a). A left-click on the cover still opens `coverMenu`. Absent: a right-click on the
   *  cover opens `coverMenu`, and the rest of the hero has no menu. */
  menu?: () => MenuItem[];
}

export interface Context {
  title: string;
  /** Card memory (CARD-MEMORY.md §5): what this level shows, as the card's `resolve` reads it
   *  back ("album:<key>", "playlist:<id>"). A level with no key ends a snapshot there. */
  key?: string;
  /** What this level opens, for the rules engine's album.open / artist.open (RULES.md §10).
   *  Set it where the key cannot say it: a Full level has no key until its id resolves. */
  opens?: "album" | "artist";
  /** What the card header shows while drilled ("Album", "Playlist") when a hero owns
   *  the title itself. Absent → the header shows `title`, as before. */
  headerLabel?: string;
  hero?: () => Hero;
  /** Ask again for the hero's Last.fm box: a box row turned on while the level shows, with no
   *  box drawn yet (LISTENERS.md §8.11). The answer lands through `heroAside`, as on open. */
  asideRefresh?: () => void;
  /** An album's full Apple note (features/album-notes.md): what its view needs from the level,
   *  the songs a mention plays. A click on the box's About opens it (present.ts `openNotes`). */
  notesView?: () => NotesViewData;
  /** Shelves under the hero (ARTIST-VIEW.md §2.2): HTML drawn right after the hero, inside
   *  the block the windower measures. A function, so async facts fill in on `reload()`.
   *  Items carry `data-shelf-item`: a click goes to `onShelf`, a right-click to `shelfMenu`. */
  shelves?: () => string;
  /** Shelves at the foot of the pane, after the last row (the artist page's Appears On,
   *  ARTIST-VIEW.md §11). The same `data-shelf-item` contract as `shelves`. */
  footer?: () => string;
  /** Draw the shelves ABOVE the Play / Shuffle row instead of under it (the Pinned shelf,
   *  PINS.md fork 9B). */
  shelvesFirst?: boolean;
  /** One choice pill inside the shelves (the artist page's Albums filter, ARTIST-VIEW.md §12).
   *  The shelf HTML draws it with `shelfPillHTML`; the engine opens it as the Sort pop's
   *  family, one column of options, and a pick closes it. `pick` re-renders the level. */
  shelfPop?: {
    /** The panel's name, for a screen reader. */
    label: string;
    options: () => { value: string; label: string; count?: number }[];
    active: () => string;
    pick: (value: string) => void;
  };
  onShelf?: (item: HTMLElement, e?: MouseEvent) => void;
  /** A press inside the shelves that starts a drag of its own — the grip on a pinned tile
   *  (MOVABLE-ROWS.md §5.2). Null when the press was somewhere else. */
  shelfDrag?: (target: HTMLElement) => DragRow | null;
  shelfMenu?: (item: HTMLElement) => MenuItem[];
  /** Draw the Sort / View / Search toolbar inside the scroll, under the hero and shelves,
   *  with this section label — for a context whose toolbar acts only on its rows (the Library
   *  artist view's Songs). Absent → the toolbar stays at the top of the pane. */
  toolbarBelow?: string;
  /** Press and hold a row to MOVE it (MOVABLE-ROWS.md fork 6, the owner 2026-09-20): a
   *  section header, or a playlist row inside its own section. The engine hands over the
   *  row, its index, the list element and a re-render it can call during the drag (fork
   *  5A folds the section shut as it lifts); the card answers with the drag that starts,
   *  or null when a hold means nothing there. A plain press and drag is untouched — it is
   *  the copy it has always been (DRAG-DROP.md §2). */
  holdDrag?: (row: HTMLElement, index: number, list: HTMLElement, view: ViewState & { items: any[] }, rerender: () => void) => DragRow | null;
  groupings: Grouping[]; // >= 1; >1 → View shows a grouping column
  density: boolean; // whether the density column applies
  /** An optional icon toggle between View and Search (Library: ♥ favorites only). The
   *  card owns the state and narrows its own lists; the engine draws the pill, flips
   *  it, and re-renders. */
  filter?: { label: string; icon: string; active: () => boolean; toggle: () => void };
  /** A third pop after Sort and View that the card draws itself (the Library's Filter,
   *  features/filter-rules.md §13.3). It rides the same dropdown; `draw` fills the panel on each
   *  open and again on the card's call; menus opened from inside it keep it open. */
  rulePop?: { label: string; title: string; active: () => boolean; draw: (panel: HTMLElement) => void; /** Before each open's draw (the Library starts fresh after a Rulez Playlist). */ opening?: () => void };
  /** Two ways to see the same thing, as chips in the card head (the Library's "Full | Lib",
   *  docs/features/FULL-LIB.md). A pick REPLACES this level with the context `to` returns, so
   *  Back still goes to where the drill came from. Needs a `[data-coll-views]` slot in the head. */
  views?: ViewSwitch;
  /** The level's own data on its way (Apple's page): a view switch to this level waits for it,
   *  so the level arrives once, full — no empty state, no second redraw (his call, 2026-10-13). */
  ready?: () => Promise<unknown>;
  /** The level's data is still loading (UX-COVERUPS.md §7.1): the reveal holds while it is
   *  true, and the empty state ("Nothing here yet.") never shows for a list on its way. The
   *  card draws again (`reload`) when the data lands. */
  loading?: () => boolean;
  defaults?: { grouping?: string; density?: Density; sortKey?: string; sortDir?: SortDir };
  /** A level below the root that keeps its own sort (PLAYLISTS.md §13): told of each change, and
   *  it gives the kept sort back through `defaults`. Card memory then leaves the sort alone. */
  onSort?: (sortKey: string, sortDir: SortDir) => void;
  emptyText?: string; // shown when the (unfiltered) list is empty, e.g. a fresh playlist's invite
  /** The pane takes dropped songs (an open playlist, DRAG-DROP.md §3). The action gets the
   *  insertion index while the grouping's reorder order shows, else null (the end). Null
   *  when the pane doesn't take the payload. */
  dropInto?: (p: DragPayload) => ((at: number | null) => void) | null;
}

/** One chip of a `ViewSwitch`. `off` is the hover hint of a chip that cannot be picked yet
 *  (the album is not in your library), or undefined when it can. */
export interface ViewOption {
  key: string;
  label: string;
  title: string;
  off?: () => string | undefined;
}
export interface ViewSwitch {
  options: ViewOption[];
  active: string;
  /** The level that shows `key`; null leaves the card as it is. */
  to: (key: string) => Context | null;
}

/** "1 hr 2 min" / "48 min" for a summed duration; "" below a minute or unknown. */
export function formatTotal(ms: number | undefined): string {
  if (!ms || ms < 60_000) return "";
  const min = Math.round(ms / 60_000);
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? `${h} hr${m ? ` ${m} min` : ""}` : `${m} min`;
}

/** Hover text for the Play / Shuffle row: say what the list is. */
export interface ActionTitles {
  play?: string;
  shuffle?: string;
}
const DEFAULT_TITLES: Required<ActionTitles> = { play: "Play these songs in this order", shuffle: "Shuffle these songs" };

/** The Play / Shuffle row (NEXT-VERSION §13): two half-width buttons, `data-act` = play | shuffle.
 *  Shared with the Search card's panes, which are not on this engine. */
export function actionsRowHTML(titles: ActionTitles = {}, disabled = false): string {
  const t = { ...DEFAULT_TITLES, ...titles };
  const off = disabled ? " disabled" : "";
  // A disabled button shows no tooltip, so the hint moves to the row while it waits for songs.
  const wait = disabled ? ` title="Add a song to play this list"` : "";
  return `<div class="lib-actions"${wait}>
    <button class="lib-action lib-action--play" data-act="play" type="button"${off} title="${esc(t.play)}">
      <svg class="lib-action__icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 2.5v11l9-5.5z"/></svg><span>Play</span>
    </button>
    <button class="lib-action" data-act="shuffle" type="button"${off} title="${esc(t.shuffle)}">
      <svg class="lib-action__icon lib-action__icon--stroke" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 4h2.5l6 8H14M14 4h-3.5l-1.5 2M2 12h2.5l1.5-2"/><path d="M12 2l2 2-2 2M12 10l2 2-2 2"/></svg><span>Shuffle</span>
    </button>
  </div>`;
}
/** The count row (NEXT-VERSION §19): while rows are picked, the Play / Shuffle row makes
 *  room for how many. Same two buttons, same `data-act`, so one handler serves both. No
 *  Clear button — a click on any row (or Escape) already drops the picks.
 *  `enter` is set only on the FIRST pick, so the count slides in and the two buttons
 *  shrink to make room once, not on every pick after it. */
export function picksRowHTML(n: number, enter: boolean, noun?: string): string {
  return `<div class="lib-actions lib-actions--picked">
    <span class="lib-picked${enter ? " is-entering" : ""}"><span class="lib-picked__text">${picksText(n, noun)}</span></span>
    <button class="lib-action lib-action--play" data-act="play" type="button" title="Play what you picked, in order">
      <svg class="lib-action__icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 2.5v11l9-5.5z"/></svg><span>Play</span>
    </button>
    <button class="lib-action" data-act="shuffle" type="button" title="Shuffle what you picked">
      <svg class="lib-action__icon lib-action__icon--stroke" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 4h2.5l6 8H14M14 4h-3.5l-1.5 2M2 12h2.5l1.5-2"/><path d="M12 2l2 2-2 2M12 10l2 2-2 2"/></svg><span>Shuffle</span>
    </button>
  </div>`;
}

/** The row for a song list (`Grouping.playAll`); "" for anything else. With no rows (a new
 *  playlist, an empty library, a filter that matches nothing) the row still draws, **disabled**:
 *  the pane keeps one shape, so the first song to arrive moves nothing on screen. */
function actionsHTML(g: Grouping, count: number, picked: number, enter: boolean): string {
  // Rows picked → the slot carries the count, then Play and Shuffle (§19). This comes
  // FIRST, so a grouping with no Play / Shuffle row of its own (albums, artists) still
  // shows the count while tiles are picked: the row appears with them and leaves with them.
  if (picked) return picksRowHTML(picked, enter, g.pick?.noun);
  if (!g.playAll) return "";
  return actionsRowHTML(g.playAll === true ? {} : g.playAll, count === 0);
}

/**
 * What a press on the row does: `run` gets the list and the index to play from. Play: the
 * rows as they are, from the top — or from a random song while the shuffle mode is on (as
 * Apple does; the queue shuffles the rest). Shuffle: `shuffledPlay` — the mode turns on
 * and the list goes over in order from a random song, so the plan keeps the order for
 * unshuffle (his call 3A, 2026-10-12); with "Shuffle button stays on" off, a shuffled copy.
 * `album`: the list is one album, so Play reports *You start an album from the top* first. A rule
 * that turns shuffle off there makes the start the top song and the queue the album's order.
 */
export function runListAction<T>(act: string, items: T[], run: (list: T[], start: number) => void, album = false): void {
  if (!items.length) return;
  if (act === "shuffle") return shuffledPlay(items, run, "panel");
  if (album) albumFromTop();
  run(items, isShuffleOn() ? randomIndex(items.length) : 0);
}

/** The column headers of a grown song list (CARD-GROW.md §9a). A sortable header is a button. */
function colsHTML(specs: ColumnSpec[], sortKey: string, sortDir: SortDir): string {
  const cells = specs
    .map((c) => {
      const cls = `lib-cols__cell${c.cls ? ` ${c.cls}` : ""}`;
      if (!c.sortKey) return `<span class="${cls}">${esc(c.label)}</span>`;
      const active = sortKey === c.sortKey;
      const arrow = active
        ? `<svg class="lib-cols__arrow" viewBox="0 0 12 12" aria-hidden="true">${sortDir === "asc" ? '<path d="M6 10V2M3 5l3-3 3 3"/>' : '<path d="M6 2v8M3 7l3 3 3-3"/>'}</svg>`
        : "";
      return `<button class="${cls}${active ? " is-active" : ""}" type="button" data-col-sort="${c.sortKey}" aria-sort="${
        active ? (sortDir === "asc" ? "ascending" : "descending") : "none"
      }" title="Sorts by ${esc(c.label.toLowerCase())}. Click again to turn it around">${esc(c.label)}${arrow}</button>`;
    })
    .join("");
  return `<div class="lib-cols" data-cols role="row">${cells}</div>`;
}

// ── the letter rail (CARD-GROW.md §9a) ────────────────────────────────────────
const RAIL_ALPHA = "#ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
/** The rail letter a name files under: its first letter without accents, else "#". */
function letterOf(name: string): string {
  const c = (name.trim().normalize("NFD")[0] ?? "#").toUpperCase();
  return c >= "A" && c <= "Z" ? c : "#";
}

function heroHTML(h: Hero | undefined): string {
  if (!h) return "";
  const sub = h.sub
    ? h.sub.run
      ? `<button class="lib-hero__sub lib-hero__sub--link" type="button" data-hero-sub>${esc(h.sub.text)}<span class="lib-hero__chev" aria-hidden="true">›</span></button>`
      : `<span class="lib-hero__sub">${esc(h.sub.text)}</span>`
    : "";
  const meta = h.meta ? `<span class="lib-hero__meta">${esc(h.meta)}</span>` : "";
  const cover = h.coverMenu
    ? `<button class="lib-hero__cover-btn" type="button" data-hero-cover${h.coverDrop ? " data-hero-drop" : ""} aria-haspopup="menu" aria-label="Cover options" title="Opens the menu for this cover">${h.cover}</button>`
    : h.cover;
  const main = `${cover}<span class="lib-hero__title">${esc(h.title)}</span>${sub}${meta}`;
  return h.aside
    ? `<div class="lib-hero lib-hero--aside"><div class="lib-hero__main">${main}</div>${h.aside}</div>`
    : `<div class="lib-hero">${main}</div>`;
}

export interface CardOptions {
  root: HTMLElement; // the .panel element (must hold .panel__title, .panel__back, .coll-body)
  storeKey: string; // localStorage key for the top-level prefs
  rootContext: () => Context; // built fresh from current data
  // Fires on every header change (drill in / back out). `atRoot` is true at the top level —
  // the slot picker uses it to be live only when the card shows its base title.
  onHeader?: (h: { title: string; atRoot: boolean }) => void;
  /** The host's grow state (CARD-GROW.md): wide / full → columns, any → the letter rail. */
  grown?: () => "wide" | "tall" | "full" | null;
  /** A card that takes the columns and the rail on some lists only (the Search card: an album,
   *  CARD-GROW.md §9b): the grow state for this grouping. Wins over `grown` for the rows. */
  grownRows?: (g: Grouping) => "wide" | "tall" | "full" | null;
  /** Card memory: turn a level's key back into its context; null when it is gone. */
  resolve?: (key: string) => Context | null;
  /** The drill swap (CARD-GROW.md §14): the next level this card opens returns through it. */
  onReturn?: () => boolean;
  /** The card that return goes to, for the Back button's hint. */
  returnTitle?: string;
  /** The root is the host's own page, not a level (the Search card's results, ARTIST-VIEW.md
   *  §10.1): the engine draws an empty, see-through root pane with no toolbar, and the host
   *  shows its page under the levels. `rootContext` then only has to be a valid shape. */
  bare?: boolean;
  /** False: Ctrl+F is the host's own (the Search card's field), not the level's search. */
  finder?: boolean;
}

/** A card's place (CARD-MEMORY.md §2): the key and view state of each level, root first. */
export interface CardSnapshot {
  v: 1;
  levels: LevelSnapshot[];
}
export interface LevelSnapshot {
  key: string;
  scroll: number;
  grouping?: string;
  sortKey?: string;
  sortDir?: SortDir;
  density?: Density;
  query?: string;
  /** An album's full note open on this level (features/album-notes.md): its catalog album id. */
  notes?: string;
}
const isSnapshot = (s: unknown): s is CardSnapshot =>
  !!s && typeof s === "object" && (s as CardSnapshot).v === 1 && Array.isArray((s as CardSnapshot).levels) && (s as CardSnapshot).levels.length > 0;

const BACK_HINT = "Goes back one step";

interface Frame {
  ctx: Context;
  grouping: string;
  density: Density;
  sortKey: string;
  sortDir: SortDir;
  query: string;
  searchOpen: boolean;
  items: any[]; // current view order, for tile-click index → item
  scroll: number; // remembered scroll position, restored on back
  /** The drill swap's way back (CARD-GROW.md §14.4): true = the layout took the Back. */
  onBack?: () => boolean;
}

// ── helpers ───────────────────────────────────────────────────────────────────
export { esc }; // from dom.ts; its older callers import it from here

/** The pill of `Context.shelfPop`, for the end of a shelf label (ARTIST-VIEW.md §12): the Sort
 *  pill's family, short enough to sit in the label's line (`.lib-pill--shelf`). */
export function shelfPillHTML(label: string, title: string): string {
  return (
    `<span class="lib-ctrl lib-ctrl--shelf" data-ctrl="shelf">` +
    `<button class="lib-pill lib-pill--shelf" data-pop="shelf" type="button" aria-haspopup="true" aria-expanded="false" title="${esc(title)}">` +
    `<span class="lib-pill__label">${esc(label)}</span>` +
    `<svg class="lib-pill__caret" viewBox="0 0 10 6" aria-hidden="true"><path d="M1 1l4 4 4-4" /></svg>` +
    `</button></span>`
  );
}

// ── controller ──────────────────────────────────────────────────────────────────
/** The handle a host card holds onto (declared, not inferred: a host whose own options
 *  reach back through the handle would otherwise build a circular inference). */
export interface CollectionCardHandle {
  /** Push a child context programmatically — the same slide/header path as a tile click.
   *  `still`: the level goes in place, no slide (a motion outside the card carries it). */
  drill(ctx: Context, still?: boolean): void;
  /** Put `ctx` in place of the open level (not the root): no new Back step (FULL-LIB.md). */
  replace(ctx: Context): void;
  /** Draw the open level again. With `ctx`: only when that level is the open one (a level
   *  still waiting to open, a Full | Lib switch on its way, draws when it opens). */
  reload(ctx?: Context): void;
  /** `ctx`'s Last.fm box has landed: put its `hero().aside` into the drawn hero in place, the
   *  cover sliding (hero-slide.ts), with no redraw of the card. A level not on screen draws it
   *  when it comes back. */
  heroAside(ctx: Context): void;
  /** Card memory: where the card is now (CARD-MEMORY.md §2). Null from a card whose
   *  host has no body to mount into — there is no place to remember. */
  snapshot(): CardSnapshot | null;
  /** Card memory: build a snapshot's levels once the card's own data is ready. */
  restore(s: unknown): boolean;
  /** Card memory: hide the viewport while a restore waits for that data. */
  hold(): void;
  /** How many levels are open (1 = the root). */
  depth(): number;
  /** The card's own pop (`Context.rulePop`, the Library's Filter). */
  rulePop: { open(): void; redraw(): void; isOpen(): boolean; mark(on: boolean): void };
  /** Close every level at once, with no slide: the root shows again (a new search in the
   *  Search card leaves the levels for its results). */
  toRoot(): void;
  /** Drop the multi-select picks (§19). A host action that removes the rows it acted on
   *  calls this, or the count row keeps counting rows that have left the list. */
  dropPicks(): void;
  /** Remove the engine's document-level listeners. */
  destroy(): void;
}

export function initCollectionCard(opts: CardOptions): CollectionCardHandle {
  const titleEl = opts.root.querySelector<HTMLElement>(".panel__title");
  const backEl = opts.root.querySelector<HTMLButtonElement>(".panel__back");
  const bodyHost = opts.root.querySelector<HTMLElement>(".coll-body");
  if (!bodyHost)
    return {
      reload: () => {},
      heroAside: (_ctx: Context) => {},
      drill: (_ctx: Context) => {},
      replace: (_ctx: Context) => {},
      destroy: () => {},
      snapshot: (): CardSnapshot | null => null,
      restore: (_s: unknown): boolean => false,
      hold: () => {},
      depth: () => 1,
      rulePop: { open: () => {}, redraw: () => {}, isOpen: () => false, mark: () => {} },
      toRoot: () => {},
      dropPicks: () => {},
    };

  const baseTitle = titleEl?.textContent ?? "";
  bodyHost.innerHTML = `<div class="coll-viewport" data-viewport></div>`;
  const viewport = bodyHost.querySelector<HTMLElement>("[data-viewport]")!;

  const stack: Frame[] = [];
  let curPane: HTMLElement | null = null;
  let paneFrame: Frame | null = null; // the frame curPane shows (its live scroll is the true one)
  // The drill swap's return, for the next level this card opens. It goes stale after a while,
  // so a request that opened nothing cannot arm a later, unrelated drill.
  const RETURN_TTL_MS = 5000;
  let pendingReturn: { cb: () => boolean; at: number } | null = opts.onReturn ? { cb: opts.onReturn, at: Date.now() } : null;
  // A grown card (CARD-GROW.md §9a) keeps its own top-level view prefs per size, under the
  // store key with the size as a suffix, and opens with the size's own density the first
  // time: small tiles wide or tall, large tiles when it fills the window.
  const GROW_DENSITY: Record<string, Density> = { wide: "small", tall: "small", full: "large" };
  const modeKey = (): string => {
    const m = opts.grown?.();
    return m ? `${opts.storeKey}:${m}` : opts.storeKey;
  };
  let lastMode: string | null = opts.grown?.() ?? null;
  // one windower per pane view while its list is above WINDOW_MIN (collection-window.ts)
  const windowers = new WeakMap<HTMLElement, Windower>();
  // per view: the last head block (toolbarBelow) — `top` is its hero + shelves markup, `html`
  // the whole block as mounted — so a render that changes neither keeps the live head
  const heads = new WeakMap<HTMLElement, { top: string; html: string }>();
  // The hero each view last drew, and its aside: `heroAside` changes the box alone only when
  // nothing else in the hero has changed since.
  const heroDrawn = new WeakMap<HTMLElement, { html: string; aside: string }>();
  const dropWindower = (pane: HTMLElement | null) => {
    const v = pane?.querySelector<HTMLElement>("[data-view]");
    if (!v) return;
    windowers.get(v)?.destroy();
    windowers.delete(v);
  };
  let animating = false;

  // ── the stuck header (2026-09-29) ──
  // A view's sticky bar (`.lib-view-bar`, a toolbarBelow context) or column header (`.lib-cols`,
  // a grown card) covers the rows that scroll under it. Everything that puts a row at the top
  // — the rail, the search's first match, a sort that keeps its place, the keys — must land the
  // row UNDER it, so its height is read in one place.
  const stuckOf = (view: HTMLElement) => view.querySelector<HTMLElement>(":scope > .lib-cols, :scope > .lib-view-bar");
  /** The first row whose bottom shows under the stuck header, or -1 with no row there. */
  const topRowIndex = (view: HTMLElement): number => {
    const under = view.getBoundingClientRect().top + (stuckOf(view)?.offsetHeight ?? 0) + 1;
    for (const el of view.querySelectorAll<HTMLElement>("[data-idx]")) {
      if (el.getBoundingClientRect().bottom > under) return Number(el.dataset.idx);
    }
    return -1;
  };
  /** Scroll so row `i` sits exactly under the stuck header (windowed or not). */
  const revealAtTop = (view: HTMLElement, i: number) => {
    const w = windowers.get(view);
    if (w) w.reveal(i, "start");
    else view.querySelector(`[data-idx="${i}"]`)?.scrollIntoView({ block: "start" });
    const row = view.querySelector<HTMLElement>(`[data-idx="${i}"]`);
    if (row) view.scrollTop += row.getBoundingClientRect().top - view.getBoundingClientRect().top - (stuckOf(view)?.offsetHeight ?? 0);
  };
  // The keys (list-keys.ts) scroll a focused row into view with `scrollIntoView`, which knows
  // nothing of a sticky child: Arrow Up put the row under the header. `scroll-padding-top` on
  // the view (styles.css, the `--lib-stuck-h` token) keeps the row clear of it; the height is
  // measured, since the bar grows when its search opens and changes with the skin. One
  // observer per view, re-pointed when a render replaces the head.
  const stuckObs = new WeakMap<HTMLElement, { ro: ResizeObserver; el: HTMLElement | null }>();
  const syncStuck = (view: HTMLElement) => {
    const stuck = stuckOf(view);
    const had = stuckObs.get(view);
    if (had && had.el === stuck) return;
    had?.ro.disconnect();
    stuckObs.delete(view);
    if (!stuck || typeof ResizeObserver !== "function") {
      view.style.removeProperty("--lib-stuck-h");
      return;
    }
    const ro = new ResizeObserver(() => view.style.setProperty("--lib-stuck-h", `${stuck.offsetHeight}px`));
    ro.observe(stuck);
    stuckObs.set(view, { ro, el: stuck });
  };
  // The toolbar below a hero paints the card's fill only while it is stuck (`data-stuck`), so
  // the rows pass under a solid bar; at rest it has no box of its own (his call, 2026-10-26: on a
  // see-through card the fill read as a dark band behind Top Songs). The bar sits right after
  // the head, so it is stuck exactly while no part of the head is in the view.
  const barObs = new WeakMap<HTMLElement, { io: IntersectionObserver; el: HTMLElement }>();
  const syncBarFill = (view: HTMLElement) => {
    const head = view.querySelector<HTMLElement>(":scope > [data-view-head]");
    const had = barObs.get(view);
    if (had && had.el === head) return;
    had?.io.disconnect();
    barObs.delete(view);
    const bar = view.querySelector<HTMLElement>(":scope > [data-view-bar]");
    if (!head || !bar) return;
    const setStuck = (stuck: boolean) => {
      const b = view.querySelector<HTMLElement>(":scope > [data-view-bar]");
      if (!b) return;
      if (stuck) b.dataset.stuck = "";
      else delete b.dataset.stuck;
    };
    // A head made again while the bar is stuck: marked now, not one frame late.
    setStuck(head.getBoundingClientRect().bottom <= view.getBoundingClientRect().top);
    if (typeof IntersectionObserver !== "function") return;
    const io = new IntersectionObserver(([e]) => setStuck(!e.isIntersecting), { root: view });
    io.observe(head);
    barObs.set(view, { io, el: head });
  };
  /** A pane leaves the DOM: its windower and its header observer go with it. */
  const dropPane = (pane: HTMLElement | null) => {
    dropWindower(pane);
    const v = pane?.querySelector<HTMLElement>("[data-view]");
    if (!v) return;
    revealOf(v)?.cancel(); // a level swapped away or drilled past drops its hold (§7.1)
    stuckObs.get(v)?.ro.disconnect();
    stuckObs.delete(v);
    barObs.get(v)?.io.disconnect();
    barObs.delete(v);
  };
  /** What a row IS across a re-render: the grouping's pick id, else the item's own id or key,
   *  else its name — so a sort or a filter can find the same song, album or artist again
   *  when the list accessor built fresh objects. */
  const idOf = (g: Grouping, x: any): string => {
    if (g.pick?.id) return `pick:${g.pick.id(x)}`;
    if (x && typeof x === "object") {
      if (typeof x.id === "string") return `id:${x.id}`;
      if (typeof x.key === "string") return `key:${x.key}`;
    }
    return `name:${g.name(x)}`;
  };

  const cur = () => stack[stack.length - 1];
  /** The card this engine runs in, as the layout mounted it ("library"). */
  const cardId = (): string => opts.root.dataset.mounted ?? opts.storeKey;
  const groupingOf = (f: Frame) => f.ctx.groupings.find((g) => g.key === f.grouping)!;

  const frameFor = (ctx: Context, isTop: boolean): Frame => {
    const d = ctx.defaults ?? {};
    const g = ctx.groupings.find((x) => x.key === d.grouping) ?? ctx.groupings[0];
    const f: Frame = {
      ctx,
      grouping: g.key,
      density: d.density ?? "lines",
      sortKey: d.sortKey ?? g.sorts[0].key,
      sortDir: d.sortDir ?? "asc",
      query: "",
      searchOpen: false,
      items: [],
      scroll: 0,
    };
    if (isTop) {
      const m = opts.grown?.();
      if (m && GROW_DENSITY[m] && ctx.density) f.density = GROW_DENSITY[m];
      try {
        const raw = localStorage.getItem(modeKey());
        if (raw) {
          const s = JSON.parse(raw);
          if (ctx.groupings.some((x) => x.key === s.grouping)) f.grouping = s.grouping;
          const ag = ctx.groupings.find((x) => x.key === f.grouping)!;
          if (ag.sorts.some((x) => x.key === s.sortKey)) f.sortKey = s.sortKey;
          if (s.sortDir === "asc" || s.sortDir === "desc") f.sortDir = s.sortDir;
          if (["lines", "small", "large"].includes(s.density)) f.density = s.density;
        }
      } catch {
        /* ignore corrupt prefs */
      }
    }
    return f;
  };

  const persist = () => {
    const { grouping, density, sortKey, sortDir, ctx } = cur();
    if (stack.length !== 1) {
      ctx.onSort?.(sortKey, sortDir); // only the top level persists here; a level keeps its own
      return;
    }
    try {
      localStorage.setItem(modeKey(), JSON.stringify({ grouping, density, sortKey, sortDir }));
    } catch {
      /* storage unavailable */
    }
  };

  // ── markup builders (pure; take a frame) ──
  const sortPopBody = (f: Frame) => {
    const g = groupingOf(f);
    const keys = g.sorts
      .filter((s) => !s.hidden || s.key === f.sortKey)
      .map(
        (s) =>
          `<button class="lib-pop__opt${s.key === f.sortKey ? " is-active" : ""}" type="button" data-sort-key="${s.key}"${
            s.hint ? ` title="${esc(s.hint)}"` : ""
          }>${esc(s.label)}</button>`,
      )
      .join("");
    const dirs = (["asc", "desc"] as SortDir[])
      .map(
        (d) =>
          `<button class="lib-pop__dir${d === f.sortDir ? " is-active" : ""}" type="button" data-sort-dir="${d}" aria-label="${
            d === "asc" ? "Ascending" : "Descending"
          }" title="${d === "asc" ? "First to last: A to Z, newest first" : "Last to first: Z to A, oldest first"}"><svg viewBox="0 0 12 12" aria-hidden="true">${
            d === "asc" ? '<path d="M6 10V2M3 5l3-3 3 3" />' : '<path d="M6 2v8M3 7l3 3 3-3" />'
          }</svg></button>`,
      )
      .join("");
    return `<div class="lib-pop__cols"><div class="lib-pop__col" role="group" aria-label="Sort by">${keys}</div><div class="lib-pop__col lib-pop__col--dir" role="group" aria-label="Direction">${dirs}</div></div>`;
  };

  // A shelf's choices: one column of the Sort pop's rows, each with its count.
  const shelfPopBody = (f: Frame) => {
    const sp = f.ctx.shelfPop;
    if (!sp) return "";
    const on = sp.active();
    const rows = sp
      .options()
      .map(
        (o) =>
          `<button class="lib-pop__opt${o.value === on ? " is-active" : ""}" type="button" data-shelf-pick="${esc(o.value)}">${esc(o.label)}${
            o.count !== undefined ? `<span class="lib-pop__count">${o.count}</span>` : ""
          }</button>`,
      )
      .join("");
    return `<div class="lib-pop__cols"><div class="lib-pop__col" role="group" aria-label="${esc(sp.label)}">${rows}</div></div>`;
  };

  const viewPopBody = (f: Frame) => {
    const ctx = f.ctx;
    const groupCol =
      ctx.groupings.length > 1
        ? `<div class="lib-pop__col" role="group" aria-label="Group by">${ctx.groupings
            .map(
              (g) =>
                `<button class="lib-pop__opt${g.key === f.grouping ? " is-active" : ""}" type="button" data-group="${g.key}">${esc(
                  g.label,
                )}</button>`,
            )
            .join("")}</div>`
        : "";
    const dIcon: Record<Density, string> = {
      lines: '<path d="M2 4h12M2 8h12M2 12h12" />',
      small:
        '<g fill="currentColor" stroke="none"><rect x="2" y="2" width="5" height="5" rx="1"/><rect x="9" y="2" width="5" height="5" rx="1"/><rect x="2" y="9" width="5" height="5" rx="1"/><rect x="9" y="9" width="5" height="5" rx="1"/></g>',
      large: '<rect x="2" y="2" width="12" height="12" rx="1.5" fill="currentColor" stroke="none"/>',
    };
    const densCol = ctx.density
      ? `<div class="lib-pop__col lib-pop__col--dir" role="group" aria-label="Density">${(["lines", "small", "large"] as Density[])
          .map(
            (d) =>
              `<button class="lib-pop__dir${d === f.density ? " is-active" : ""}" type="button" data-density="${d}" aria-label="${d}" title="${
                d === "lines" ? "Rows: one line each" : d === "small" ? "Small tiles" : "Large tiles"
              }"><svg viewBox="0 0 16 16" aria-hidden="true">${dIcon[d]}</svg></button>`,
          )
          .join("")}</div>`
      : "";
    return `<div class="lib-pop__cols">${groupCol}${densCol}</div>`;
  };

  const toolbarHTML = (f: Frame) => {
    const showView = f.ctx.groupings.length > 1 || f.ctx.density;
    // Auto-hide, same doctrine as View: a context whose every grouping has a single
    // fixed order (e.g. Radio's featured shelves) gets no one-option Sort pill.
    const showSort = f.ctx.groupings.some((g) => g.sorts.length > 1);
    // A sort's own hint (the Library's Plays) rides the button's too, so the hover says it
    // before the pop opens.
    const sortHints = [...new Set(groupingOf(f).sorts.filter((s) => s.hint && !s.hidden).map((s) => s.hint!))];
    const sortTitle = ["Changes the order of this list", ...sortHints].join(". ");
    return `
      <div class="lib-toolbar">
        <div class="lib-pills">
          ${
            showSort
              ? `<div class="lib-ctrl" data-ctrl="sort">
            <button class="lib-pill" data-pop="sort" type="button" aria-haspopup="true" aria-expanded="false" title="${esc(sortTitle)}">
              <span class="lib-pill__label">Sort</span>
              <svg class="lib-pill__caret" viewBox="0 0 10 6" aria-hidden="true"><path d="M1 1l4 4 4-4" /></svg>
            </button>
          </div>`
              : ""
          }
          ${
            showView
              ? `<div class="lib-ctrl" data-ctrl="view">
            <button class="lib-pill" data-pop="view" type="button" aria-haspopup="true" aria-expanded="false" title="Changes what the list groups by and how big the rows are">
              <span class="lib-pill__label">View</span>
              <svg class="lib-pill__caret" viewBox="0 0 10 6" aria-hidden="true"><path d="M1 1l4 4 4-4" /></svg>
            </button>
          </div>`
              : ""
          }
          ${
            f.ctx.rulePop
              ? `<div class="lib-ctrl" data-ctrl="rule">
            <button class="lib-pill${f.ctx.rulePop.active() ? " is-active" : ""}" data-pop="rule" type="button" aria-haspopup="true" aria-expanded="false" aria-label="${esc(f.ctx.rulePop.label)}" title="${esc(f.ctx.rulePop.title)}">
              <svg class="lib-pill__icon lib-pill__icon--funnel" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 3h11l-4.25 5v4.5l-2.5 1.25V8z"/></svg>
              <span class="lib-pill__label">${esc(f.ctx.rulePop.label)}</span>
              <svg class="lib-pill__caret" viewBox="0 0 10 6" aria-hidden="true"><path d="M1 1l4 4 4-4" /></svg>
            </button>
          </div>`
              : ""
          }
          ${
            f.ctx.filter
              ? `<div class="lib-ctrl" data-ctrl="filter">
            <button class="lib-pill lib-pill--icon${f.ctx.filter.active() ? " is-active" : ""}" data-pop="filter" type="button" aria-pressed="${f.ctx.filter.active()}" aria-label="${esc(f.ctx.filter.label)}" title="${esc(f.ctx.filter.label)}">${f.ctx.filter.icon}</button>
          </div>`
              : ""
          }
          <div class="lib-ctrl" data-ctrl="search">
            <button class="lib-pill lib-pill--icon${f.query ? " is-active" : ""}" data-pop="search" type="button" aria-expanded="${f.searchOpen}" aria-label="Search" title="Finds a name in this list">
              <svg class="lib-pill__icon" viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.5"/><path d="M11 11l3 3"/></svg>
            </button>
          </div>
        </div>
        <div class="lib-searchbar${f.searchOpen ? " is-open" : ""}">
          <div class="lib-searchbar__inner">
            <label class="lib-search">
              <svg class="lib-search__icon" viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.5"/><path d="M11 11l3 3"/></svg>
              <input class="lib-search__input" data-search type="search" placeholder="Search…" autocomplete="off" spellcheck="false" />
              ${fieldClearHTML(!!f.query)}
            </label>
          </div>
        </div>
      </div>`;
  };

  // ── multi-select (row-pick.ts, NEXT-VERSION §19) ─────────────────────────────
  // One store per card. It keys on the grouping's own `pick.id`, so the picks survive a
  // sort, a filter, a search and a background sync; only a drill (in or out) drops them,
  // because the rows you picked are no longer the rows on screen.
  const pick = rowPick<any>({
    id: (x) => {
      const p = groupingOf(cur()).pick;
      return p?.id ? p.id(x) : objectId(x);
    },
    items: () => (groupingOf(cur()).pick ? cur().items : []),
    can: (x) => groupingOf(cur()).pick?.can?.(x) !== false,
    onChange: () => {
      // A pick only adds a mark and the count row — the rows and their order are the same,
      // so the list must not move (2026-09-17: a Ctrl+click far down jumped to the top).
      if (curPane) rerenderInPlace(curPane, cur());
    },
  });
  // Which card Ctrl+A acts on. A row carries no tabindex, so a click leaves the focus on
  // <body> and `contains(document.activeElement)` would almost never be true — the last
  // press inside this card is the honest signal instead.
  let touched = false;
  viewport.addEventListener("pointerdown", () => {
    touched = true;
  });
  const onDocDown = (e: PointerEvent) => {
    if (!opts.root.contains(e.target as Node)) touched = false;
  };
  document.addEventListener("pointerdown", onDocDown);

  let lastPicked = 0; // picks at the last render — tells a first pick from a later one

  /** A row's HTML, with the pick mark added when it is one of the picked (§19). */
  const renderRow = (g: Grouping, x: any, density: Density, i: number, cols: ColumnMode | null): string =>
    g.pick ? pick.markHTML(g.render(x, density, i, cols), x, i) : g.render(x, density, i, cols);

  /** The column mode a frame renders in: a wide or full card, line rows, a grouping with columns. */
  const rowsGrown = (g: Grouping) => (opts.grownRows ? opts.grownRows(g) : opts.grown?.());
  const colsOf = (f: Frame, g: Grouping): ColumnMode | null => {
    const mode = rowsGrown(g);
    return f.density === "lines" && g.columns && (mode === "wide" || mode === "full") ? mode : null;
  };

  // ── the letter rail (CARD-GROW.md §9a): A–Z down the right side of a grown card's list
  // under an A–Z sort. A click reveals the first row of that letter. Kept per pane; rebuilt
  // only when its letters or their first rows change, so a scroll never re-animates it.
  const railKeys = new WeakMap<HTMLElement, string>();
  const railViews = new WeakSet<HTMLElement>();
  const litLetter = (pane: HTMLElement, f: Frame, g: Grouping) => {
    const rail = pane.querySelector<HTMLElement>(":scope > .lib-rail");
    const view = pane.querySelector<HTMLElement>("[data-view]");
    if (!rail || !view) return;
    // The first row that shows under the sticky header (a windowed view renders ~60 rows).
    const i = topRowIndex(view);
    const x = f.items[i];
    const l = x === undefined ? "" : letterOf(g.name(x));
    rail.querySelectorAll<HTMLElement>("[data-rail-letter]").forEach((el) => el.classList.toggle("is-lit", el.dataset.railLetter === l));
  };
  const syncRail = (pane: HTMLElement, f: Frame, g: Grouping) => {
    const view = pane.querySelector<HTMLElement>("[data-view]");
    const on = !!rowsGrown(g) && f.sortKey === "az" && !g.mixed && f.items.length > 0 && !!view;
    let rail = pane.querySelector<HTMLElement>(":scope > .lib-rail");
    if (!on) {
      rail?.remove();
      railKeys.delete(pane);
      return;
    }
    const first = new Map<string, number>();
    f.items.forEach((x, i) => {
      const l = letterOf(g.name(x));
      if (!first.has(l)) first.set(l, i);
    });
    const order = f.sortDir === "asc" ? RAIL_ALPHA : [...RAIL_ALPHA].reverse();
    const key = order.map((l) => `${l}${first.get(l) ?? ""}`).join(",");
    const fresh = !rail;
    if (!rail) {
      rail = document.createElement("div");
      rail.className = "lib-rail";
      rail.setAttribute("role", "navigation");
      rail.setAttribute("aria-label", "Jump to a letter");
      pane.appendChild(rail);
    }
    if (railKeys.get(pane) !== key) {
      rail.innerHTML = order
        .map((l) => {
          const i = first.get(l);
          const what = l === "#" ? "numbers and symbols" : l;
          return i === undefined
            ? `<button class="lib-rail__letter is-empty" type="button" data-rail-letter="${l}" disabled aria-label="No ${what} here">${l}</button>`
            : `<button class="lib-rail__letter" type="button" data-rail-letter="${l}" data-rail-index="${i}" title="Jump to ${what}">${l}</button>`;
        })
        .join("");
      railKeys.set(pane, key);
    }
    rail.style.top = `${view!.offsetTop}px`; // beside the scroller, under the toolbar
    if (fresh) enterRows(rail.children, 27);
    if (!railViews.has(view!)) {
      railViews.add(view!);
      let queued = 0;
      view!.addEventListener(
        "scroll",
        () => {
          if (queued) return;
          queued = requestAnimationFrame(() => {
            queued = 0;
            if (curPane) litLetter(curPane, cur(), groupingOf(cur()));
          });
        },
        { passive: true },
      );
    }
    litLetter(pane, f, g);
  };

  const buildPane = (f: Frame): HTMLElement => {
    const pane = document.createElement("div");
    pane.className = "coll-pane";
    pane.dataset.pos = "center";
    // A bare root (`opts.bare`): nothing in it, so the host's own page shows through.
    if (opts.bare && f === stack[0]) {
      pane.classList.add("coll-pane--bare");
      return pane;
    }
    // `data-switch`: a level with a view switch (Full | Lib) keeps the bar's place (styles.css).
    pane.innerHTML = `${f.ctx.toolbarBelow != null ? "" : toolbarHTML(f)}<div class="lib-view" data-view data-list-keys tabindex="0" aria-label="Songs"${f.ctx.views ? " data-switch" : ""}></div>`;
    const input = pane.querySelector<HTMLInputElement>("[data-search]");
    if (input) input.value = f.query;
    wireSearch(pane);
    renderViewInto(pane, f);
    return pane;
  };

  /** The playing song's mark on this list (NOW-MARK.md). A row's place is its own box when it
   *  exists, else the windower's sum. */
  const paintMark = (pane: HTMLElement, f: Frame, how: "move" | "still") => {
    const view = pane.querySelector<HTMLElement>("[data-view]");
    if (!view) return;
    const spec = f.density === "lines" ? groupingOf(f).nowMark : undefined;
    if (!spec) return clearMarks(view);
    const now = getCurrent();
    syncMarks(
      view,
      {
        hits: now ? rowsOfSong(f.items, spec.ids, [now.catalogId, now.libraryId]) : [],
        // A song added by hand (Play Next) carries the list it was added from, but it does not
        // play from that list: only the list's own run shows the chevron.
        source: !!now?.context && now.context === spec.context && now.origin === "auto",
        place: (row) => {
          const el = view.querySelector<HTMLElement>(`[data-idx="${row}"]`);
          if (!el) return windowers.get(view)?.centerOf(row) ?? null;
          return el.offsetHeight ? el.offsetTop + el.offsetHeight / 2 : null; // a pane not in the page yet
        },
        again: () => paintMark(pane, f, "still"),
      },
      how,
    );
  };
  const unsubNowSong = onNowSong(() => curPane && paintMark(curPane, cur(), "move"));
  // A skin can change the row's height: the marks follow once its sheet has applied.
  const unsubNowSkin = onSkinChange(() => requestAnimationFrame(() => curPane && paintMark(curPane, cur(), "still")));

  const renderViewInto = (pane: HTMLElement, f: Frame) => {
    const view = pane.querySelector<HTMLElement>("[data-view]");
    if (!view) return;
    const g = groupingOf(f);
    const q = f.query.trim().toLowerCase();
    let items = g.list({ sortKey: f.sortKey, sortDir: f.sortDir, density: f.density, query: f.query });
    if (q) items = items.filter((x) => g.match(x, q));
    const spec = g.sorts.find((s) => s.key === f.sortKey) ?? g.sorts[0];
    items = sortItems(items, spec, f.sortDir, g.name);
    f.items = items;
    // Each rebuild of a list, so a strip shows the second and third redraw (LOADING-SET.md §3.5).
    mark("coll:render", `${f.ctx.key ?? f.ctx.title} ${f.grouping} ${items.length}`);

    view.dataset.grid = f.density; // CSS hook for column sizing (NOT data-density —
    // that collides with the density buttons). Openable = pointer-cursor affordance:
    // rows that drill OR activate (play a song, toggle a section) are clickable.
    view.dataset.openable = g.open || g.activate ? "1" : "";
    // The hero and its shelves ride inside the scroll, above the rows (1A; ARTIST-VIEW.md §2.2).
    // Play / Shuffle (NEXT-VERSION §13, user's call 2026-09-15): a row of two half-width
    // buttons under the hero — or at the top of a song list with no hero — inside the head
    // block, so the windower measures it and a View switch to a non-song grouping drops it.
    // The count slides in on the FIRST pick only — a later pick just retypes the number,
    // and re-running the animation on every Ctrl+click would jitter the row.
    const nPicked = g.pick ? pick.size() : 0;
    const entering = nPicked > 0 && lastPicked === 0;
    lastPicked = nPicked;
    // Columns (CARD-GROW.md §9a): a grown wide/full card's line rows, with a sticky header
    // row right above them. The header is part of the head block, so the windower measures it.
    const cols = colsOf(f, g);
    const specs = cols ? g.columns!(cols) : null;
    const colsHead = specs ? colsHTML(specs, f.sortKey, f.sortDir) : "";
    if (specs) view.style.setProperty("--cols-template", specs.map((c) => c.width).join(" "));
    else view.style.removeProperty("--cols-template");
    if (cols) view.dataset.cols = cols;
    else delete view.dataset.cols; // no attribute at rest (CARD-GROW.md §0)
    const actions = actionsHTML(g, items.length, nPicked, entering);
    const shelves = f.ctx.shelves?.() ?? "";
    const footer = f.ctx.footer?.() ?? "";
    const heroData = f.ctx.hero?.();
    const heroStr = heroHTML(heroData);
    heroDrawn.set(view, { html: heroStr, aside: heroData?.aside ?? "" });
    const top = heroStr + (f.ctx.shelvesFirst ? shelves + actions : actions + shelves) + (f.ctx.toolbarBelow != null ? "" : colsHead);
    // toolbarBelow: after them comes a bar — the section label + the toolbar — right above the
    // rows it acts on. The bar is its own child of the scroll view (not inside the head), so
    // it can stick to the top once the hero and shelves scroll away (a sticky box stops at
    // its parent's edge). Both are rebuilt only when the hero or shelves change, so a sort, a
    // filter or a keystroke keeps the live pills (an open pop's anchor) and the search focus.
    const focused = document.activeElement;
    const searchHadFocus = focused instanceof HTMLInputElement && focused.matches("[data-search]") && view.contains(focused);
    let hero = top;
    let keepHead = false;
    if (f.ctx.toolbarBelow != null) {
      const prev = heads.get(view);
      keepHead = !!prev && prev.top === top + colsHead && !!view.querySelector(":scope > [data-view-bar]");
      hero =
        keepHead && prev
          ? prev.html
          : `<div class="lib-view-head" data-view-head>${top}</div>` +
            `<div class="lib-view-bar" data-view-bar><div class="search__label">${esc(f.ctx.toolbarBelow)}</div>${toolbarHTML(f)}${colsHead}</div>`;
      heads.set(view, { top: top + colsHead, html: hero });
    }
    // Put `rows` in the view: after a kept bar, else under a fresh hero.
    // A keyed patch (keyed.ts, UX-COVERUPS.md §7.7 step 2): a row, a shelf tile or a head part
    // whose markup is the same keeps its node and its loaded cover, so a background sync, a ♥
    // or a count never makes the list again.
    const fill = (rows: string) => {
      const bar = keepHead ? view.querySelector<HTMLElement>(":scope > [data-view-bar]") : null;
      if (!bar) {
        patchHTML(view, hero + rows);
        return;
      }
      patchHTML(view, rows, bar);
    };
    // The head is in place: a rebuilt one has new pills, so the Sort / View dropdowns re-bind
    // (wirePops; a kept head keeps its handles), and a new search field gets the query and the
    // focus it had.
    const settleHead = () => {
      wirePops(pane);
      syncStuck(view);
      syncBarFill(view);
      wireSearch(view);
      const input = view.querySelector<HTMLInputElement>("[data-search]");
      if (!input) return;
      if (input.value !== f.query) input.value = f.query;
      if (searchHadFocus && document.activeElement !== input) {
        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);
      }
    };
    if (!items.length) {
      dropWindower(pane);
      syncRail(pane, f, g);
      view.className = "lib-view lib-empty";
      // A pane that takes a drop (an open playlist) draws the invite as one row-shaped slot
      // with a dashed rim, where the first row will land — the pane is already a drop target
      // (`dropInto` below), and now it says so. A filter with no matches is a plain line.
      const msg = f.query ? "No matches." : esc(f.ctx.emptyText ?? "Nothing here yet.");
      fill(
        !f.query && f.ctx.loading?.()
          ? "" // on its way: the reveal holds, and nothing says "empty" (§7.1)
          : !f.query && f.ctx.dropInto
          ? `<div class="lib-empty__slot"><span class="lib-empty__art" aria-hidden="true">♪</span><span class="lib-empty__msg">${msg}</span></div>`
          : `<p class="lib-empty__msg">${msg}</p>` + footer,
      );
      settleHead();
      paintMark(pane, f, "still");
      revealOf(view)?.check();
      return;
    }
    view.className = f.density === "lines" ? "lib-view lib-list" : "lib-view lib-grid";
    // Long homogeneous lists are windowed (only the rows near the viewport exist); the
    // rest render whole, exactly as before. The gate keeps every small pane untouched.
    if (items.length > WINDOW_MIN && !g.mixed) {
      const spec = { count: items.length, render: (i: number) => renderRow(g, items[i], f.density, i, cols), hero, tail: footer };
      const w = windowers.get(view);
      if (w) w.update(spec);
      else windowers.set(view, windowView(view, spec));
      settleHead();
      syncRail(pane, f, g);
      paintMark(pane, f, "still");
      revealOf(view)?.check();
      return;
    }
    dropWindower(pane);
    fill(items.map((x, i) => keyRow(renderRow(g, x, f.density, i, cols), idOf(g, x))).join("") + footer);
    settleHead();
    syncRail(pane, f, g);
    paintMark(pane, f, "still");
    revealOf(view)?.check();
    // scroll restore / highlight scrolling is done post-mount in applyScroll()
  };

  // ── the reveal (reveal.ts, UX-COVERUPS.md §7.1–7.2) ──
  // A level holds when it is first shown: the card opened, a drill, a Back, a View switch, a
  // restore. The pane's frame and toolbar show at once; its view (the rows) waits for its
  // first screen, then enters as one diagonal wave. A scroll, a filter, a sort or a
  // background update never holds: the keyed patch keeps their rows in place.
  const REVEAL_TILES =
    ".lib-hero, .lib-actions, .search__label, [data-shelf-item], .lib-view-bar, .lib-cols, [data-idx], .now-mark__glyph, .lib-empty__msg, .lib-empty__slot";
  const holdView = (pane: HTMLElement, why: string) => {
    if (pane.classList.contains("coll-pane--bare")) return;
    const view = pane.querySelector<HTMLElement>("[data-view]");
    if (!view) return;
    reveal({
      card: cardId(),
      body: view,
      root: opts.root,
      tiles: () => [...view.querySelectorAll<HTMLElement>(REVEAL_TILES)],
      // The frame the pane shows, read live: a Full | Lib switch puts a new one in place.
      loading: () => !!(pane === curPane ? paneFrame : null)?.ctx.loading?.(),
      why,
    });
  };

  // The view chips (`Context.views`) in the head's `[data-coll-views]` slot. Drawn on every
  // header change: a level with no switch empties the slot and hides it.
  const viewsEl = opts.root.querySelector<HTMLElement>("[data-coll-views]");
  // The half last pressed (FULL-LIB.md §5.2): the pill shows it at once, before the level
  // switches, so a fast second press always lands on the half you see. `waiting`: its level's
  // data is not in yet, and the half breathes.
  let viewTarget: { frame: Frame; key: string; waiting: boolean } | null = null;
  const paintViews = (ctx: Context | null) => {
    if (!viewsEl) return;
    const v = ctx?.views;
    viewsEl.hidden = !v;
    if (!v) {
      viewsEl.innerHTML = "";
      return;
    }
    const t = viewTarget && viewTarget.frame === cur() && cur().ctx === ctx ? viewTarget : null;
    const fresh = !viewsEl.childElementCount;
    viewsEl.innerHTML = splitPillHTML(
      v.options.map((o) => ({ key: o.key, label: o.label, title: o.title, off: o.off?.() })),
      t?.key ?? v.active,
      "Show",
    );
    if (t?.waiting) viewsEl.querySelector(`[data-split="${t.key}"]`)?.setAttribute("aria-busy", "true");
    if (fresh) enterRows(viewsEl.children);
  };

  const setHeader = (isTop: boolean, title: string, returns = false, ctx: Context | null = null) => {
    const shown = isTop ? baseTitle : title;
    paintViews(isTop ? null : ctx);
    if (titleEl) titleEl.textContent = shown;
    if (backEl) {
      backEl.hidden = isTop;
      // A level the drill swap opened goes back to the card it came from (CARD-GROW.md §14.4).
      backEl.title = returns && opts.returnTitle ? `Goes back to ${opts.returnTitle}` : BACK_HINT;
    }
    opts.onHeader?.({ title: shown, atRoot: isTop });
  };

  // ── transition (push / pop) ──
  // Restore scroll once the pane is in the DOM and laid out (doing it while the
  // pane is detached silently no-ops). A highlighted item wins over saved scroll.
  // `scrollWins`: a restored place (CARD-MEMORY.md §4 rule 4) beats a highlighted row.
  const applyScroll = (pane: HTMLElement, f: Frame, scrollWins = false) => {
    const v = pane.querySelector<HTMLElement>("[data-view]");
    if (!v) return;
    const w = windowers.get(v);
    if (w) {
      // windowed: the selected element may not exist — find its index in the model
      const g = groupingOf(f);
      const i = !scrollWins && g.isSelected ? f.items.findIndex(g.isSelected) : -1;
      if (i >= 0) w.reveal(i, "center");
      else w.scrollTo(f.scroll);
      return;
    }
    const sel = scrollWins ? null : v.querySelector(".is-selected");
    if (sel) sel.scrollIntoView({ block: "center" });
    else v.scrollTop = f.scroll;
  };

  const slide = (incoming: HTMLElement, dir: "push" | "pop", frame: Frame, onDone?: () => void, outgoing = curPane) => {
    animating = true;
    const endFrames = frames.begin("slide", dir);
    paneFrame = frame;
    incoming.dataset.pos = dir === "push" ? "right" : "left";
    incoming.style.transition = "none"; // place off-screen without animating
    viewport.appendChild(incoming);
    void incoming.offsetWidth; // force reflow so the start position is committed
    applyScroll(incoming, frame); // now laid out → scroll sticks
    incoming.style.transition = "";
    incoming.dataset.pos = "center";
    if (outgoing) outgoing.dataset.pos = dir === "push" ? "left" : "right";
    curPane = incoming;
    wirePops(incoming); // a pane coming back (Back) has its own pills: the dropdowns re-bind

    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      incoming.removeEventListener("transitionend", finish);
      if (outgoing) {
        dropPane(outgoing);
        outgoing.remove();
      }
      animating = false;
      endFrames();
      onDone?.();
      if (reloadPending && !isDragging()) reload(); // a reload that landed mid-slide
      // A box that landed mid-slide slides in now: the drill arrives, then the cover moves.
      const box = asidePending;
      asidePending = null;
      if (box) heroAside(box);
    };
    const durStr = getComputedStyle(incoming).transitionDuration;
    const durMs = (parseFloat(durStr) || 0) * (durStr.includes("ms") ? 1 : 1000);
    if (durMs <= 0) finish();
    else {
      incoming.addEventListener("transitionend", finish);
      setTimeout(finish, durMs + 80); // safety net if transitionend is missed
    }
  };

  /** A level's slide waits for its page (CARD-GROW.md §22.6, his calls 2026-10-21): the old page
   *  stays while the new one fills, unseen, beside it, at most --drill-wait. Ready in time, it
   *  slides in drawn with no wave; later, it slides and waves in when its data lands. While it
   *  waits it is already the pane the renders draw into (`curPane`), so data that lands is
   *  drawn into it; `gating` keeps a second drill or Back out. `before` runs as it moves (the
   *  title changes with the page). */
  let gating = false;
  const gatedSlide = (pane: HTMLElement, dir: "push" | "pop", f: Frame, why: string, before: () => void, onDone?: () => void) => {
    const outgoing = curPane;
    gating = true;
    pane.dataset.pos = dir === "push" ? "right" : "left";
    pane.style.transition = "none";
    pane.style.visibility = "hidden";
    viewport.appendChild(pane);
    curPane = pane;
    paneFrame = f;
    applyScroll(pane, f); // the first screen the hold waits for is the one that will show
    holdView(pane, why);
    void readyIn(pane, tokenMs("--drill-wait")).then(() => {
      gating = false;
      if (!pane.isConnected) return; // the card went while it waited
      pane.style.visibility = "";
      before();
      slide(pane, dir, f, onDone, outgoing);
    });
  };

  // ── forward (DRAG-DROP.md §6b): what each Back step closed, newest last ──
  // A level keeps its own frame (its context, place and view are still good while the card
  // lives); a closed search keeps its text and the level it was on. A new drill, a typed
  // search, a view pick or a jump to the root clears the list; a remount starts with none.
  type Forward = { kind: "level"; frame: Frame } | { kind: "search"; frame: Frame; query: string };
  const fwd: Forward[] = [];
  const clearForward = () => {
    fwd.length = 0;
    // Somewhere new: the slot's way forward across a drill swap goes too (layout.ts `aheads`).
    opts.root.dispatchEvent(new Event(AWAY_EVENT, { bubbles: true }));
  };
  const forward = (): boolean => {
    if (animating || gating) return false;
    const step = fwd.pop();
    if (!step) return false;
    if (step.kind === "search") {
      if (cur() !== step.frame) {
        clearForward(); // the page it was on is gone: nothing left to step into
        return false;
      }
      reopenSearch(step.query);
      return true;
    }
    drill(step.frame.ctx, false, step.frame);
    return true;
  };

  const drill = (childCtx: Context, still = false, again?: Frame) => {
    if (animating || gating) return;
    pick.clear(); // a drill changes which rows are on screen — the picks go with them (§19)
    // remember where we were so back restores scroll
    const v = curPane?.querySelector<HTMLElement>("[data-view]");
    if (v) cur().scroll = v.scrollTop;
    // A Forward step brings back the frame Back took (its place and view); any other drill is
    // somewhere new, and the forward list goes (his words: "resetting after I navigate away").
    const f = again ?? frameFor(childCtx, false);
    if (!again) clearForward();
    if (pendingReturn && Date.now() - pendingReturn.at < RETURN_TTL_MS) f.onBack = pendingReturn.cb;
    pendingReturn = null;
    stack.push(f);
    const header = () => setHeader(false, f.ctx.headerLabel ?? f.ctx.title, !!f.onBack, f.ctx);
    // The rules engine (RULES.md §10): an album or an artist opened. Not from `replace` (the
    // Lib | Full chips) or a card-memory restore, which never come through here. It is told
    // BEFORE the slide: when a rule grow is coming, the level goes in place with no slide and
    // the grow is the one motion (his call, 2026-09-26 — the slide then the grow read as two
    // separate steps, and both at once dropped frames, RULES.md §18 Performance).
    const key = f.ctx.key ?? "";
    const opens = f.ctx.opens ?? (key.startsWith("album:") ? "album" : key.startsWith("artist:") ? "artist" : null);
    if (opens) emit(`${opens}.open`, { card: cardId(), facts: { cause: "hand" }, depth: stack.length });
    if (opens && ruleGrowComing(cardId()) && !still) {
      // A rule grow is the motion (RULES.md §18). The old page stays on screen until the grow's
      // first frame; the new one is built now, unseen, so its hold can be ready by then
      // (§22.6, his call 3A): the grow opens on a drawn page, the title with it.
      opts.root.classList.remove("is-grow-rebuild"); // the grow blanks the card itself as it starts
      const old = curPane;
      const pane = buildPane(f);
      pane.dataset.pos = "center";
      pane.style.visibility = "hidden";
      viewport.appendChild(pane);
      curPane = pane;
      paneFrame = f;
      applyScroll(pane, f);
      holdView(pane, "drill");
      gating = true;
      onRuleGrowStart(cardId(), () => {
        gating = false;
        header();
        dropPane(old);
        old?.remove();
        pane.style.visibility = "";
      });
    } else if (opens && ruleGrowComing(cardId())) {
      // The drill swap's card (`still`): its slot keeps the old card's copy until the grow.
      header();
      place(f);
    } else if (still) {
      // The drill swap's slide carries the card in with this level on it (2026-10-21: the
      // level slid in again inside the card that slid in). The swap waits for its hold.
      header();
      place(f);
      holdView(curPane!, "drill");
    } else gatedSlide(buildPane(f), "push", f, "drill", header);
  };

  /** A new level in place, no slide: a rule grow is the motion, and it enters the rows. */
  const place = (f: Frame) => {
    dropPane(curPane);
    curPane?.remove();
    const pane = buildPane(f);
    pane.dataset.pos = "center";
    viewport.appendChild(pane);
    curPane = pane;
    paneFrame = f;
    applyScroll(pane, f);
  };

  // ── the view switch (FULL-LIB.md §5.1–§5.2, "Full | Lib"; his calls 2026-10-13) ──
  // The same level seen another way. It takes the open level's place, so Back is unchanged and
  // so is the drill swap's way back. Measured before (2026-10-13): the whole pane was rebuilt,
  // so the same hero rose in again, and a Full level drew an empty "Loading…" state, then
  // redrew when Apple answered. Now:
  //  1. the pill shows the pressed half at once; the level waits for its data (`Context.ready`,
  //     the half breathes) and switches once. Each view is built once and kept with the level,
  //     so toggling back and forth reuses it: no new load, no wait;
  //  2. what is the same stays: the drawn hero (only a line that changed rises in, the facts
  //     box changes in place) and a part under it whose markup is the same (Play / Shuffle);
  //  3. the rest of the list fades out quickly, and the new one rises in (`enterRows`);
  //  4. a press during the fade calls it back: the old list returns, or the switch retargets;
  //  5. the reader keeps their place: above the rows, the same scroll; in the rows, the top
  //     of the new rows, under the sticky bar.
  const reducedMotion = () => motionReduced();
  /** What a view shows under its hero: every part but the hero, one level into the head. */
  const listParts = (view: HTMLElement): HTMLElement[] => {
    const out: HTMLElement[] = [];
    for (const el of [...view.children] as HTMLElement[]) {
      if (el.matches(".lib-hero, .now-mark")) continue;
      if (el.querySelector(".lib-hero")) {
        for (const c of [...el.children] as HTMLElement[]) if (!c.matches(".lib-hero")) out.push(c);
        continue;
      }
      out.push(el);
    }
    return out;
  };
  /** The reader is down in the rows: the first drawn row starts at or above the stuck bar. */
  const readingRows = (view: HTMLElement): boolean => {
    const row = view.querySelector<HTMLElement>("[data-idx]");
    if (!row) return false;
    return row.getBoundingClientRect().top <= view.getBoundingClientRect().top + (stuckOf(view)?.offsetHeight ?? 0) + 1;
  };
  // A drawn element's `title` has become `data-hint` (hint.ts), and the motion leaves its marks
  // on it (`--pop-i`, `pop-enter`, `is-view-leaving`). So two parts are compared on a copy with
  // the hints and the marks taken out, and a kept part takes the new hints.
  const unhinted = (el: HTMLElement): HTMLElement => {
    const c = el.cloneNode(true) as HTMLElement;
    for (const n of [c, ...c.querySelectorAll<HTMLElement>("*")]) {
      n.removeAttribute("title");
      n.removeAttribute("data-hint");
      n.style.removeProperty("--pop-i");
      if (!n.getAttribute("style")) n.removeAttribute("style");
      n.classList.remove("pop-enter", "is-view-leaving");
      if (!n.getAttribute("class")) n.removeAttribute("class");
    }
    return c;
  };
  const same = (a: HTMLElement, b: HTMLElement) => unhinted(a).isEqualNode(unhinted(b));
  /** `kept` stays in place of `fresh` (the same markup): it takes `fresh`'s hover hints. */
  const keepPart = (kept: HTMLElement, fresh: HTMLElement) => {
    const ks = [kept, ...kept.querySelectorAll<HTMLElement>("*")];
    [fresh, ...fresh.querySelectorAll<HTMLElement>("*")].forEach((n, i) => {
      const hint = n.getAttribute("title") ?? n.getAttribute("data-hint");
      if (hint === null || !ks[i]) return;
      ks[i].removeAttribute("title");
      ks[i].setAttribute("data-hint", hint);
    });
    fresh.replaceWith(kept);
  };
  /** Keep the drawn hero in place of the new one when it shows the same picture: only a line
   *  that changed is swapped (and rises in), and the facts box changes beside the cover.
   *  Returns the lines that changed, or null when the hero is another one (it is drawn new). */
  const keepHero = (drawn: HTMLElement, fresh: HTMLElement): HTMLElement[] | null => {
    const coverOf = (h: HTMLElement) => h.querySelector<HTMLElement>("[data-hero-cover], .lib-hero__cover");
    const oc = coverOf(drawn);
    const nc = coverOf(fresh);
    if (!oc || !nc || !same(oc, nc)) return null;
    const mainOf = (h: HTMLElement) => h.querySelector<HTMLElement>(":scope > .lib-hero__main") ?? h;
    const lines = (h: HTMLElement, cover: HTMLElement) => ([...mainOf(h).children] as HTMLElement[]).filter((c) => !c.contains(cover));
    const was = lines(drawn, oc);
    const now = lines(fresh, nc);
    const changed: HTMLElement[] = [];
    if (was.length === now.length) {
      was.forEach((el, i) => {
        if (same(el, now[i])) return;
        el.replaceWith(now[i]);
        changed.push(now[i]);
      });
    } else {
      was.forEach((el) => el.remove());
      mainOf(drawn).append(...now);
      changed.push(...now);
    }
    const asideParts = (h: HTMLElement) =>
      h.matches(".lib-hero--aside") ? ([...h.children] as HTMLElement[]).filter((c) => !c.matches(".lib-hero__main")) : [];
    const wasA = asideParts(drawn);
    const nowA = asideParts(fresh);
    if (wasA.length !== nowA.length || wasA.some((el, i) => !same(el, nowA[i]))) setHeroAside(drawn, nowA.map((c) => c.outerHTML).join(""));
    fresh.replaceWith(drawn);
    return changed;
  };

  /** The views of the open level, each built once (a toggle reuses it: no new load). */
  const viewsOf = new WeakMap<Frame, Map<string, Context>>();
  const viewsFor = (f: Frame): Map<string, Context> => {
    let m = viewsOf.get(f);
    if (!m) {
      m = new Map(f.ctx.views ? [[f.ctx.views.active, f.ctx]] : []);
      viewsOf.set(f, m);
    }
    return m;
  };
  /** The fade on its way: the parts fading, its timer, the switch's frames window. */
  let fade: { leaving: HTMLElement[]; timer: number; endFrames: () => void } | null = null;
  const callBackFade = () => {
    if (!fade) return;
    window.clearTimeout(fade.timer);
    fade.leaving.forEach((el) => el.classList.remove("is-view-leaving")); // they fade back in
    fade.endFrames();
    fade = null;
    animating = false;
  };

  /** The level in place: the new pane, with what is the same carried over from the old one. */
  const swapView = (f: Frame, pane: HTMLElement, keep: [HTMLElement, HTMLElement][], endFrames: () => void) => {
    const old = cur();
    const oldView = curPane?.querySelector<HTMLElement>("[data-view]") ?? null;
    const oldHero = oldView?.querySelector<HTMLElement>(".lib-hero") ?? null;
    const inRows = oldView ? readingRows(oldView) : false;
    const keepTop = oldView?.scrollTop ?? 0;
    f.onBack = old.onBack;
    viewsOf.set(f, viewsFor(old)); // the level's views go with it
    stack[stack.length - 1] = f;
    viewTarget = null;
    setHeader(false, f.ctx.headerLabel ?? f.ctx.title, !!f.onBack, f.ctx);
    const view = pane.querySelector<HTMLElement>("[data-view]");
    const fresh = view?.querySelector<HTMLElement>(".lib-hero") ?? null;
    // What is the same moves into the new pane before the old one leaves the DOM.
    const changed = oldHero && fresh ? keepHero(oldHero, fresh) : null;
    keep.forEach(([kept, freshPart]) => keepPart(kept, freshPart));
    dropPane(curPane);
    curPane?.remove();
    viewport.appendChild(pane);
    curPane = pane;
    paneFrame = f;
    wirePops(pane);
    if (view) {
      if (inRows) revealAtTop(view, 0);
      else {
        const w = windowers.get(view);
        if (w) w.scrollTo(keepTop);
        else view.scrollTop = keepTop;
      }
      const stays = new Set(keep.map(([kept]) => kept));
      enterRows([...(changed ?? (fresh ? [fresh] : [])), ...listParts(view).filter((el) => !stays.has(el))]);
    }
    endFrames();
    diag.log("ui:act", { at: opts.storeKey, do: "view", to: f.ctx.views?.active ?? "", hero: changed ? "kept" : "new", kept: keep.length, place: inRows ? "rows" : "kept" });
    if (reloadPending && !isDragging()) reload(); // a reload that landed during the switch
  };

  /** Switch to `ctx` now: the new pane is built, what differs fades out, then it is in. */
  const replace = (ctx: Context) => {
    if (animating || stack.length <= 1) return;
    clearForward();
    pick.clear();
    closePops();
    const endFrames = frames.begin("view", ctx.views?.active ?? "");
    const f = frameFor(ctx, false);
    const pane = buildPane(f);
    const oldView = curPane?.querySelector<HTMLElement>("[data-view]") ?? null;
    const view = pane.querySelector<HTMLElement>("[data-view]");
    // The leading parts under the hero that are the same (Play / Shuffle) stay; the first one
    // that differs, and all after it, change.
    const keep: [HTMLElement, HTMLElement][] = [];
    if (oldView && view) {
      const was = listParts(oldView);
      const now = listParts(view);
      for (let i = 0; i < Math.min(was.length, now.length) && same(was[i], now[i]); i++) keep.push([was[i], now[i]]);
    }
    const stays = new Set(keep.map(([kept]) => kept));
    const leaving = oldView ? listParts(oldView).filter((el) => !stays.has(el)) : [];
    if (!leaving.length || reducedMotion()) return swapView(f, pane, keep, endFrames);
    // The rest of the old list fades out first, quickly; nothing else moves meanwhile.
    animating = true;
    leaving.forEach((el) => el.classList.add("is-view-leaving"));
    fade = {
      leaving,
      endFrames,
      timer: window.setTimeout(() => {
        fade = null;
        animating = false;
        swapView(f, pane, keep, endFrames);
      }, tokenMs("--view-leave-dur")),
    };
  };

  /** A press on a half: show it at once, then switch when its level is ready. */
  const requestView = (f: Frame, key: string) => {
    const v = f.ctx.views;
    if (!v) return;
    callBackFade(); // a press during a fade calls it back first
    if (key === v.active) {
      // Back to the view that shows: nothing to switch (a wait on its way is dropped).
      viewTarget = null;
      paintViews(f.ctx);
      return;
    }
    const views = viewsFor(f);
    let next = views.get(key);
    if (!next) {
      next = v.to(key) ?? undefined;
      if (!next) return paintViews(f.ctx);
      views.set(key, next);
    }
    const ready = next.ready?.();
    const ticket = { frame: f, key, waiting: !!ready };
    viewTarget = ticket;
    paintViews(f.ctx);
    const go = (waited: number | null) => {
      if (viewTarget !== ticket || cur() !== f) {
        if (waited !== null) diag.log("view:wait", { to: key, ms: waited, dropped: true });
        return;
      }
      if (waited !== null) diag.log("view:wait", { to: key, ms: waited });
      ticket.waiting = false;
      if (animating) return void window.setTimeout(() => go(null), tokenMs("--nav-dur")); // a slide is on its way
      replace(next!);
    };
    if (!ready) return go(null);
    const t0 = performance.now();
    void ready
      .catch(() => {}) // a failed read is the level's own to show (its empty text)
      .then(() => go(Math.round(performance.now() - t0)));
  };
  viewsEl?.addEventListener("click", (e) => {
    const key = splitPick(e);
    if (!key || stack.length <= 1) return;
    clearForward();
    requestView(cur(), key);
  });

  const back = () => {
    if (animating || gating || stack.length <= 1) return;
    const top = cur();
    // A level a grown card's drill opened: the layout brings the first card back (CARD-GROW.md
    // §14.4). The level leaves the stack FIRST, so the snapshot taken at the destroy that
    // follows holds the level under it. A layout that declines leaves a plain Back.
    if (top.onBack) {
      const ret = top.onBack;
      // The layout takes this card's place NOW, the level still on it, so the mouse's forward
      // button can bring the card back at this level (DRAG-DROP.md §6b, his call F1 A).
      const leaving = curPane?.querySelector<HTMLElement>("[data-view]");
      if (leaving) top.scroll = leaving.scrollTop;
      opts.root.dispatchEvent(new Event(AHEAD_EVENT, { bubbles: true }));
      top.onBack = undefined;
      stack.pop();
      // The card that leaves is the one a rule grew: after `ret` the slot holds the card that
      // came back, so its id is read first (2026-10-21: the grow stayed on the card that came
      // back). When that grow ends here, the swap plays no slide and the shrink is the one
      // motion (his call 4A); otherwise the grow ends once the slide has.
      const id = cardId();
      const depth = stack.length;
      const shrinks = ruleGrowEndsAt(id, depth);
      holdNextSlide(shrinks);
      if (ret()) {
        if (shrinks) levelLeft(id, depth);
        else void drillSlid().then(() => levelLeft(id, depth));
        return;
      }
      holdNextSlide(false);
      stack.push(top);
    }
    pick.clear();
    const prev = stack[stack.length - 2];
    const header = () => setHeader(stack.length === 1, prev.ctx.headerLabel ?? prev.ctx.title, !!prev.onBack, prev.ctx);
    // The level leaves the stack now: while the page under it waits and slides, the renders
    // draw that page (`cur()` and `curPane` agree; 2026-09-29 drew a child under its parent).
    // It waits on the forward list with its place, so Forward brings the same page back
    // (DRAG-DROP.md §6b).
    const leaving = curPane?.querySelector<HTMLElement>("[data-view]");
    if (leaving) top.scroll = leaving.scrollTop;
    stack.pop();
    fwd.push({ kind: "level", frame: top });
    // Back past the level a rule grow opened: the page goes in place and the shrink is the one
    // motion, as the open had the grow alone (his call 4A, 2026-10-21).
    if (ruleGrowEndsAt(cardId(), stack.length)) {
      header();
      place(prev);
      levelLeft(cardId(), stack.length);
      return;
    }
    // The level comes back rebuilt: warm, it slides in drawn; late, it waves in (§22.6).
    gatedSlide(buildPane(prev), "pop", prev, "back", header, () => levelLeft(cardId(), stack.length));
  };

  /** Every level closes at once, no slide: the root is on screen again (`toRoot`). */
  const toRoot = () => {
    if (stack.length <= 1) return;
    clearForward();
    pick.clear();
    stack.length = 1;
    dropPane(curPane);
    curPane?.remove();
    const pane = buildPane(stack[0]);
    viewport.appendChild(pane);
    curPane = pane;
    paneFrame = stack[0];
    animating = false;
    applyScroll(pane, stack[0]);
    setHeader(true, stack[0].ctx.title);
    levelLeft(cardId(), 1);
  };

  // ── card memory (CARD-MEMORY.md §4) ──
  const liveScroll = (f: Frame): number => {
    if (f !== paneFrame || !curPane) return f.scroll;
    return curPane.querySelector<HTMLElement>("[data-view]")?.scrollTop ?? f.scroll;
  };

  /** Where the card is: each level with a key, root first. A level with no key ends it. */
  const snapshot = (): CardSnapshot => {
    const levels: LevelSnapshot[] = [];
    stack.every((f, i) => {
      if (i === 0) {
        levels.push({ key: "", scroll: liveScroll(f), query: f.query || undefined });
        return true;
      }
      if (!f.ctx.key) return false;
      levels.push({
        key: f.ctx.key,
        scroll: liveScroll(f),
        grouping: f.grouping,
        sortKey: f.sortKey,
        sortDir: f.sortDir,
        density: f.density,
        query: f.query || undefined,
      });
      return true;
    });
    // An open full note comes back open (CARD-MEMORY.md), on the level that showed it.
    const notes = notesOpenIn(opts.root);
    if (notes && levels.length > 1 && levels.length === stack.length) levels[levels.length - 1].notes = notes;
    return { v: 1, levels };
  };

  /** After a restore: open the note the snapshot had open, once its About is drawn (the notes
   *  land in place, so it may take a moment). No motion. Gives up after --memory-wait. */
  const reopenNotes = (id: string, ctx: Context) => {
    const until = Date.now() + Math.max(tokenMs("--memory-wait"), 1500);
    const tryOpen = () => {
      if (cur().ctx !== ctx) return;
      const cell = curPane?.querySelector<HTMLElement>(`[data-notes="${CSS.escape(id)}"]`);
      if (cell) return void openNotes(cell, ctx.notesView?.(), true);
      if (Date.now() < until) window.setTimeout(tryOpen, 150);
      else diag.log("memory", { card: opts.storeKey, cause: "notes-gone", id });
    };
    tryOpen();
  };

  // While a restore waits for the card's data, the viewport stays hidden, for at most
  // --memory-wait, so the root never flashes first. A press in the card cancels the restore.
  let holding = 0;
  let cancelled = false;
  const release = () => {
    if (!holding) return;
    window.clearTimeout(holding);
    holding = 0;
    viewport.style.visibility = "";
  };
  // A press, or a wheel scroll (2026-09-29): the user has taken the card, so a late restore
  // must not rebuild the root under them at the remembered scroll.
  const onHoldDown = () => {
    cancelled = true;
    release();
  };
  const unwatchHold = () => {
    opts.root.removeEventListener("pointerdown", onHoldDown, { capture: true });
    opts.root.removeEventListener("wheel", onHoldDown, { capture: true });
  };
  const hold = () => {
    if (holding || cancelled) return;
    viewport.style.visibility = "hidden";
    holding = window.setTimeout(release, tokenMs("--memory-wait"));
    opts.root.addEventListener("pointerdown", onHoldDown, { capture: true });
    opts.root.addEventListener("wheel", onHoldDown, { capture: true, passive: true });
  };
  // The last restore of a snapshot: how many levels under the root it resolved. A retry that
  // resolves no more (the album is still gone) must not rebuild the root — that wiped the
  // query the user had typed and the rows they had picked in the meantime (2026-09-29).
  let lastRestore: { s: unknown; resolved: number } | null = null;

  /** Build the levels a snapshot names, with no slide. False when there is nothing to build,
   *  or the user moved first (a press, a drill), or it is not a snapshot. */
  const restore = (s: unknown): boolean => {
    const wasHeld = !!holding;
    release();
    unwatchHold();
    if (!isSnapshot(s)) return false;
    if (cancelled || stack.length !== 1 || animating) {
      diag.log("memory", { card: opts.storeKey, cause: cancelled ? "cancelled" : "moved" });
      return false;
    }
    const [rootLevel, ...deeper] = s.levels;
    // Resolve first, build after: a retry with nothing new to show leaves the card alone.
    const contexts: Context[] = [];
    let stale = false;
    for (const l of deeper) {
      const ctx = typeof l.key === "string" ? opts.resolve?.(l.key) ?? null : null;
      if (!ctx) {
        stale = true;
        break;
      }
      contexts.push(ctx);
    }
    if (lastRestore?.s === s && contexts.length <= lastRestore.resolved) {
      diag.log("memory", { card: opts.storeKey, cause: "nothing-new", levels: stack.length });
      return !stale;
    }
    lastRestore = { s, resolved: contexts.length };
    const f0 = stack[0];
    const query = typeof rootLevel.query === "string" ? rootLevel.query : "";
    // The root alone, with no deeper level to build: the pane on screen stays, and only its
    // place and its query come back. Building it again made every cover again and restarted
    // the reveal (17 covers and a blank 200 ms on a warm Playlists open, 2026-10-17).
    if (!contexts.length && curPane && paneFrame === f0) {
      const queryChanged = query !== f0.query;
      f0.query = query;
      f0.searchOpen = !!query;
      f0.scroll = Number(rootLevel.scroll) || 0;
      if (queryChanged) {
        const input = curPane.querySelector<HTMLInputElement>("[data-search]");
        if (input) input.value = query;
        curPane.querySelector(".lib-searchbar")?.classList.toggle("is-open", f0.searchOpen);
        markSearchPill();
        renderViewInto(curPane, f0);
      }
      applyScroll(curPane, f0, true);
      diag.log("memory", { card: opts.storeKey, cause: "restore", levels: 1, kept: true });
      return !stale;
    }
    f0.query = query;
    f0.searchOpen = !!f0.query;
    f0.scroll = Number(rootLevel.scroll) || 0;
    contexts.forEach((ctx, k) => {
      const l = deeper[k];
      const f = frameFor(ctx, false);
      if (ctx.groupings.some((x) => x.key === l.grouping)) f.grouping = l.grouping!;
      if (!ctx.onSort) {
        if (groupingOf(f).sorts.some((x) => x.key === l.sortKey)) f.sortKey = l.sortKey!;
        if (l.sortDir === "asc" || l.sortDir === "desc") f.sortDir = l.sortDir;
      }
      if (ctx.density && (l.density === "lines" || l.density === "small" || l.density === "large")) f.density = l.density;
      f.query = typeof l.query === "string" ? l.query : "";
      f.searchOpen = !!f.query;
      f.scroll = Number(l.scroll) || 0;
      stack.push(f);
    });
    const top = cur();
    // The chain goes deeper (CARD-GROW.md §15.3): Back on the level a restore builds returns
    // the card before it, exactly as Back on a level a drill opened does.
    if (stack.length > 1 && pendingReturn && Date.now() - pendingReturn.at < RETURN_TTL_MS) top.onBack = pendingReturn.cb;
    pendingReturn = null;
    dropPane(curPane);
    curPane?.remove();
    const pane = buildPane(top);
    viewport.appendChild(pane);
    curPane = pane;
    paneFrame = top;
    setHeader(stack.length === 1, top.ctx.headerLabel ?? top.ctx.title, !!top.onBack, top.ctx);
    applyScroll(pane, top, true);
    holdView(pane, "restore");
    diag.log("memory", {
      card: opts.storeKey,
      cause: stale ? "stale-key" : "restore",
      levels: stack.length,
      late: !wasHeld && deeper.length > 0,
    });
    const openNote = !stale ? deeper[contexts.length - 1]?.notes : undefined;
    if (typeof openNote === "string" && openNote) reopenNotes(openNote, top.ctx);
    // A stale key means the data is not here (yet): the caller may hold and try again.
    return !stale;
  };

  backEl?.addEventListener("click", back);

  // ── Sort/View popover — a dropdown on the shared primitive (2026-09-27) ──
  // One panel per kind, made once and mounted on <body> so it can overflow the card: the
  // pane's transform + the viewport's overflow:hidden would clip an in-pane popover
  // (UI-ARCHITECTURE.md §4a Toolbar). It rides `makeDropdown` (dropdown.ts), as the Settings
  // menus do, so it follows Open menus on hover, arrives as a `.pop`, closes on a click away,
  // Escape or its pill, and closes every other dropdown as it opens. A click inside keeps it
  // open, so tweaks can continue. The pills are rebuilt with the head on a render, so
  // `wirePops` re-binds each kind's handle to the live pill. Before this day it was its own
  // mechanism (built and placed on each open), the one popover off the primitive.
  type PopKind = "sort" | "view" | "rule" | "shelf";
  const pops = new Map<PopKind, { panel: HTMLElement; handle: DropdownHandle | null; pill: HTMLElement | null }>();
  const popCols = (panel: HTMLElement) =>
    [...panel.querySelectorAll<HTMLElement>(".lib-pop__col")].map((c) => [...c.querySelectorAll<HTMLButtonElement>("button")]);

  // Apply a control click within the open pop; keep it open so tweaks can continue.
  const onPopClick = (e: MouseEvent, pop: HTMLElement) => {
    const t = e.target as HTMLElement;
    const pane = curPane;
    if (!pane) return;
    const setActive = (attr: string, val: string) =>
      pop.querySelectorAll<HTMLElement>(`[${attr}]`).forEach((el) => el.classList.toggle("is-active", el.getAttribute(attr) === val));

    // A shelf's choice: the level draws again, its pill with it, so the pop closes first.
    const sp = t.closest<HTMLElement>("[data-shelf-pick]");
    if (sp) {
      closePops();
      cur().ctx.shelfPop?.pick(sp.dataset.shelfPick!);
      return;
    }
    const sk = t.closest<HTMLElement>("[data-sort-key]");
    if (sk) {
      cur().sortKey = sk.dataset.sortKey!;
      persist();
      setActive("data-sort-key", sk.dataset.sortKey!);
      renderKeepingPlace(pane, cur()); // the top row stays the top row (2026-09-29)
      return;
    }
    const sd = t.closest<HTMLElement>("[data-sort-dir]");
    if (sd) {
      cur().sortDir = sd.dataset.sortDir as SortDir;
      persist();
      setActive("data-sort-dir", sd.dataset.sortDir!);
      renderKeepingPlace(pane, cur());
      return;
    }
    const dn = t.closest<HTMLElement>("[data-density]");
    if (dn) {
      cur().density = dn.dataset.density as Density;
      persist();
      setActive("data-density", dn.dataset.density!);
      // The same rows in the same order, at a different size (the user's call 2026-09-17):
      // keep the place. The rows are taller or shorter, so the offset lands near where you
      // were, not exactly on it — a windowed list re-anchors on its own row pitch.
      rerenderInPlace(pane, cur());
      holdView(pane, "density");
      return;
    }
    const gr = t.closest<HTMLElement>("[data-group]");
    if (gr) {
      const f = cur();
      f.grouping = gr.dataset.group!;
      const g = groupingOf(f);
      if (!g.sorts.some((s) => s.key === f.sortKey)) f.sortKey = g.sorts[0].key; // sorts differ per grouping
      f.scroll = 0;
      persist();
      setActive("data-group", f.grouping);
      // Another kind of row: the top row is not in the new list, so this lands at the top —
      // and a windowed list no longer keeps a meaningless scrollTop across the switch.
      renderKeepingPlace(pane, f);
      holdView(pane, "grouping");
    }
  };

  // The keyboard inside a pop (COMPASS.md §5, 2026-09-26). The pop sits at the end of <body>, so
  // Tab never reached it. A pill opened from the keyboard puts the focus on the choice in
  // force (`onOpen`); a click leaves the focus where it was. Up / Down move in a column, Left /
  // Right between columns, Enter or Space picks (the button's own click). Escape and Tab close
  // it and give the focus back to the pill.
  const onPopKey = (e: KeyboardEvent, which: PopKind, panel: HTMLElement) => {
    const grid = popCols(panel);
    const ci = grid.findIndex((c) => c.includes(document.activeElement as HTMLButtonElement));
    if (e.key === "Escape" || e.key === "Tab") {
      e.preventDefault();
      e.stopPropagation();
      const bound = pops.get(which)?.pill;
      const back = bound?.isConnected ? bound : curPane?.querySelector<HTMLElement>(`[data-pop="${which}"]`);
      closePops();
      back?.focus();
      return;
    }
    if (ci < 0) return;
    const col = grid[ci];
    const ri = col.indexOf(document.activeElement as HTMLButtonElement);
    let to: HTMLButtonElement | undefined;
    if (e.key === "ArrowDown") to = col[(ri + 1) % col.length];
    else if (e.key === "ArrowUp") to = col[(ri - 1 + col.length) % col.length];
    else if (e.key === "Home") to = col[0];
    else if (e.key === "End") to = col[col.length - 1];
    else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      const next = grid[ci + (e.key === "ArrowRight" ? 1 : -1)];
      if (next) to = next.find((b) => b.classList.contains("is-active")) ?? next[Math.min(ri, next.length - 1)];
    }
    if (!to) return;
    e.preventDefault();
    to.focus();
  };

  /** The panel of one kind: made on the first need, kept for the card's life. */
  const popPanel = (which: PopKind): HTMLElement => {
    const panel = document.createElement("div");
    panel.hidden = true;
    if (which === "rule") {
      // The card's own panel: it draws and handles itself (filter-panel.ts). It scrolls.
      panel.className = "lib-pop lib-pop--rule pop app-scroll";
      panel.dataset.frames = "lib-pop-rule";
      panel.setAttribute("role", "dialog");
      panel.setAttribute("aria-label", "Filter");
      document.body.appendChild(panel);
      return panel;
    }
    panel.className = "lib-pop pop";
    panel.dataset.frames = "lib-pop"; // the arrival's frames (frames.ts, through makeDropdown)
    panel.setAttribute("role", "menu");
    panel.setAttribute("aria-label", which === "sort" ? "Sort" : which === "shelf" ? (cur().ctx.shelfPop?.label ?? "Show") : "View");
    panel.addEventListener("click", (e) => onPopClick(e, panel));
    panel.addEventListener("keydown", (e) => onPopKey(e, which, panel));
    document.body.appendChild(panel);
    return panel;
  };
  /** A context menu opened from inside a pop (the Filter panel's blanks) is part of it: a
   *  click there, the pointer on it, or its Escape does not close the pop under it. */
  const ctxMenus = (): Element[] => [...document.querySelectorAll(".ctx-menu")];
  const menuUp = (): boolean => ctxMenus().length > 0;

  /** Under the pill's left edge, clamped to the live viewport; above the pill when there is no
   *  room below (`data-above` turns the arrival around). The gap is the panel's own margin and
   *  the edge pad its `--panel-edge-gap`, as the Settings menus read theirs. Layout, not the
   *  rect, so the .pop arrival's scale does not skew it. */
  const placePop = (panel: HTMLElement, pill: HTMLElement) => {
    // A pill the narrow rule hides (the Library's Filter in a Midi card) has no box: the
    // panel opens under its row instead.
    const shown = pill.getClientRects().length > 0;
    const r = (shown ? pill : (pill.closest<HTMLElement>(".lib-pills") ?? pill)).getBoundingClientRect();
    const cs = getComputedStyle(panel);
    const gap = parseFloat(cs.marginTop) || 0;
    const pad = parseFloat(cs.getPropertyValue("--panel-edge-gap")) || 0;
    const vw = document.documentElement.clientWidth;
    const vh = document.documentElement.clientHeight;
    const w = panel.offsetWidth;
    const h = panel.offsetHeight;
    panel.style.left = `${Math.max(pad, Math.min(r.left, vw - w - pad))}px`;
    const above = r.bottom + gap + h + pad > vh;
    panel.toggleAttribute("data-above", above);
    panel.style.top = `${above ? Math.max(pad, r.top - h - 2 * gap) : r.bottom}px`;
  };

  /** Bind each kind's dropdown to the pane's live pill. Called after every head render and on
   *  a pane slide; a pill that is the same element keeps its handle (a kept head). */
  const wirePops = (pane: HTMLElement) => {
    for (const which of ["sort", "view", "rule", "shelf"] as PopKind[]) {
      const pill = pane.querySelector<HTMLElement>(`[data-pop="${which}"]`);
      const bound = pops.get(which);
      if (bound && bound.pill === pill) continue;
      bound?.handle?.destroy();
      if (!pill) {
        if (bound) pops.set(which, { ...bound, handle: null, pill: null });
        continue;
      }
      const panel = bound?.panel ?? popPanel(which);
      const rule = which === "rule";
      const handle = makeDropdown({
        root: pill.closest<HTMLElement>(".lib-ctrl") ?? pill, // the hover region: the pill's own wrap
        trigger: pill,
        panel,
        disabled: () => animating || pane !== curPane,
        // The Filter panel opens menus of its own (the blanks): they are inside it.
        alsoInside: rule ? ctxMenus : undefined,
        shouldStayOpen: rule ? (why) => (why === "escape" || why === "leave") && menuUp() : undefined,
        onOpen: () => {
          if (rule) {
            panel.dataset.enter = "1"; // an arrival: the rows enter (filter-panel.ts)
            cur().ctx.rulePop?.opening?.();
            cur().ctx.rulePop?.draw(panel);
            placePop(panel, pill);
            return; // the panel enters its own rows (filter-panel.ts)
          }
          panel.innerHTML = which === "sort" ? sortPopBody(cur()) : which === "shelf" ? shelfPopBody(cur()) : viewPopBody(cur());
          placePop(panel, pill);
          if (pill.matches(":focus-visible")) {
            const first = popCols(panel)[0] ?? [];
            (first.find((b) => b.classList.contains("is-active")) ?? first[0])?.focus();
          }
          enterRows(panel.querySelectorAll("button"));
        },
      });
      pops.set(which, { panel, handle, pill });
    }
  };

  const closePops = () => {
    for (const b of pops.values()) b.handle?.close();
  };
  // Fixed-positioned, so a scroll or a resize would leave an open pop mis-anchored: it closes.
  const onPopAway = (e?: Event) => {
    // A scroll INSIDE a pop (the Filter panel scrolls) or a menu it opened is not a move of its anchor.
    const t = e?.target;
    if (t instanceof Node && ([...pops.values()].some((b) => b.panel.contains(t)) || ctxMenus().some((m) => m.contains(t)))) return;
    if ([...pops.values()].some((b) => b.handle?.isOpen)) closePops();
  };
  document.addEventListener("scroll", onPopAway, true);
  window.addEventListener("resize", onPopAway);
  const markSearchPill = () => {
    curPane?.querySelector('[data-pop="search"]')?.classList.toggle("is-active", !!cur().query);
  };
  /** Escape on the open search: close the bar and clear its query, so the whole list is back
   *  (the field's own Escape cleared it the same way). The row at the top stays the row at
   *  the top. True when there was a bar to close — the key is then spent (2026-09-29: one
   *  Escape closed the bar AND went Back; now the first closes, the second goes back). */
  /** Open the search again with its text: a Forward step over the Back that closed it. */
  const reopenSearch = (query: string) => {
    const f = cur();
    const pane = curPane;
    if (!f || !pane) return;
    f.searchOpen = true;
    pane.querySelector(".lib-searchbar")?.classList.add("is-open");
    pane.querySelector('[data-pop="search"]')?.setAttribute("aria-expanded", "true");
    if (!query) return;
    f.query = query;
    const input = pane.querySelector<HTMLInputElement>("[data-search]");
    if (input) input.value = query;
    if (input) fields.get(input)?.sync();
    markSearchPill();
    renderKeepingPlace(pane, f);
  };

  const closeSearch = (): boolean => {
    const f = cur();
    const pane = curPane;
    if (!f?.searchOpen || !pane) return false;
    f.searchOpen = false;
    pane.querySelector(".lib-searchbar")?.classList.remove("is-open");
    pane.querySelector('[data-pop="search"]')?.setAttribute("aria-expanded", "false");
    if (f.query) {
      f.query = "";
      const input = pane.querySelector<HTMLInputElement>("[data-search]");
      if (input) input.value = "";
      if (input) fields.get(input)?.sync();
      markSearchPill();
      renderKeepingPlace(pane, f);
    }
    return true;
  };
  // The search field's own parts (search-field.ts, SEARCH-FIELDS.md §3): the ×, Escape (clears
  // the filter and closes the bar, as `closeSearch`), and ↓ to the first row. The toolbar is
  // rebuilt with the head, so each new field is wired once, here. Ctrl+F stays the card's own
  // (`registerFinder` below): the field comes and goes with the pane.
  const fields = new WeakMap<HTMLInputElement, ReturnType<typeof searchField>>();
  const wireSearch = (within: HTMLElement) => {
    const input = within.querySelector<HTMLInputElement>("[data-search]");
    if (!input || fields.has(input)) return;
    fields.set(
      input,
      searchField(input, {
        onTerm: () => onQuery(input),
        onClose: () => {
          closeSearch();
          input.blur(); // the bar is shut: the caret must not stay in a field no one sees
        },
        first: () => {
          const n = cur().items.length;
          if (!n) return null;
          const v = curPane?.querySelector<HTMLElement>("[data-view]");
          const w = v ? windowers.get(v) : undefined;
          if (w) w.reveal(0, "nearest");
          return curPane?.querySelector<HTMLElement>('[data-idx="0"]') ?? null;
        },
      }),
    );
  };

  // Row drag (row-drag.ts, DRAG-DROP.md §4): a reorder where the grouping offers one
  // (`reorder`, in lines density, its sort ascending, no search — a drop position means
  // nothing in another order or a filtered list), else a copy of the item's songs (`drag`).
  // A data reload that arrives during ANY card's drag waits for its end, so no row or
  // insertion line is rebuilt under the pointer.
  let reloadPending = false;
  const reorderable = (f: Frame) => {
    const r = groupingOf(f).reorder;
    return !!r && f.sortKey === r.sortKey && f.sortDir === "asc" && !f.query.trim() && f.density === "lines";
  };
  const drag = rowDrag({
    root: viewport,
    label: "collection",
    rowAt: (target) => {
      if (animating || isAddSquare(target)) return null; // a press on the + adds; it never drags the row
      const pane = target.closest<HTMLElement>(".coll-pane");
      if (!pane || pane !== curPane) return null;
      // A pinned tile's grip, in the shelves above the list (MOVABLE-ROWS.md §5.2).
      const shelfHit = cur().ctx.shelfDrag?.(target);
      if (shelfHit) return shelfHit;
      const row = target.closest<HTMLElement>("[data-idx]");
      const list = pane.querySelector<HTMLElement>("[data-view]");
      if (!row || !list) return null;
      const f = cur();
      const index = Number(row.dataset.idx);
      // Movable rows: a HOLD moves the row, when this context offers one (§4.2).
      const held = f.ctx.holdDrag?.(row, index, list, f, () => rerenderInPlace(curPane!, cur()));
      if (held) return held;
      const x = f.items[index];
      if (x === undefined) return null;
      const g0 = groupingOf(f);
      // A drag that starts on a picked row carries every picked song as ONE payload, and
      // is a copy, never a reorder — a block of rows has no single new position (§19).
      if (g0.pick && pick.size() > 1 && pick.isPicked(x)) return { row, index, payload: g0.pick.drag(pick.picked()) };
      const payload = g0.drag?.(x, index, f.items) ?? undefined;
      if (reorderable(f)) return { row, index, list, count: f.items.length, payload };
      return payload ? { row, index, payload } : null;
    },
    onEnd: (from, to) => {
      if (to != null) groupingOf(cur()).reorder?.move(from, to); // the card reloads with its new order
    },
  });
  const unsubDragEnd = onDragEnd(() => {
    if (reloadPending) reload();
  });

  // Ctrl+F opens this card's own search field (MOVABLE-ROWS.md §10.7, fork S3 = 9B).
  // In a release build the key does nothing at all today — the browser accelerators are
  // off (DRAG-DROP.md §6) — so this gives a Windows user the key back.
  const unsubFind = opts.finder === false ? () => {} : registerFinder(opts.root, () => {
    const pane = curPane;
    const f = cur();
    if (!pane || !f) return;
    f.searchOpen = true;
    pane.querySelector(".lib-searchbar")?.classList.add("is-open");
    pane.querySelector('[data-pop="search"]')?.setAttribute("aria-expanded", "true");
    const input = pane.querySelector<HTMLInputElement>("[data-search]");
    input?.focus();
    input?.select();
  });

  // Drops (DRAG-DROP.md §3): an item that takes songs (`dropOn`, a playlist row), or the
  // whole pane (`dropInto`, an open playlist) — at the insertion line while the reorder
  // order shows, else at the end. A card with neither lets an outer target answer (the
  // Library card's own).
  const unregisterDrop = registerDropTarget({
    el: viewport,
    over: (under, _x, _y, p) => {
      if (animating || !curPane || under.closest(".coll-pane") !== curPane) return null;
      const f = cur();
      const g = groupingOf(f);
      const view = curPane.querySelector<HTMLElement>("[data-view]") ?? undefined;
      const item = under.closest<HTMLElement>("[data-idx]");
      if (g.dropOn && item) {
        const x = f.items[Number(item.dataset.idx)];
        const run = x === undefined ? null : g.dropOn(x, p);
        if (run) return { highlight: item, scroll: view, drop: run };
      }
      const into = f.ctx.dropInto?.(p);
      if (into) {
        if (view && reorderable(f) && f.items.length)
          return { slots: { list: view, count: f.items.length }, scroll: view, drop: into };
        // Empty: light the invite slot itself, not the whole pane.
        const slot = view?.querySelector<HTMLElement>(".lib-empty__slot");
        return { highlight: slot ?? view ?? curPane, scroll: view, drop: () => into(null) };
      }
      return g.dropOn || f.ctx.dropInto ? { scroll: view } : null; // no drop here, but the list still scrolls
    },
  });

  // The album box's About is a press (role="button"): Enter and Space open the note, as a click.
  viewport.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const about = (e.target as HTMLElement).closest?.<HTMLElement>("[data-notes]");
    if (!about || about !== e.target) return;
    e.preventDefault();
    e.stopPropagation();
    void openNotes(about, cur().ctx.notesView?.());
  });

  viewport.addEventListener("click", (e) => {
    if (drag.consumeClick()) return; // the tail of a drag, not a play
    const t = e.target as HTMLElement;
    const pane = t.closest<HTMLElement>(".coll-pane");
    if (!pane || pane !== curPane || animating) return; // ignore off-screen / mid-transition panes

    // Play / Shuffle (NEXT-VERSION §13): the rows in the current sort and filter, from the
    // first — through the grouping's own row click, so Play Now scope and the queue rules hold.
    // Shuffle (or Play while the shuffle mode is on) starts a shuffled copy; with "Shuffle
    // stays on" the toolbar Shuffle also turns the mode on, as Apple does.
    const act = t.closest<HTMLElement>("[data-act]");
    if (act) {
      e.stopPropagation();
      closePops();
      const f = cur();
      const g = groupingOf(f);
      const what = act.dataset.act ?? "";
      // The click trail (LOGGING.md §The click trail): the Play / Shuffle row, and what
      // list it was pressed over. Reading the play that follows is guesswork without it.
      diag.log("ui:act", { at: `${opts.storeKey}:${g.key}`, do: what, n: pick.size() || f.items.length, picked: pick.size() > 0 });
      // The count row (§19): Clear drops the picks; Play / Shuffle act on them alone.
      if (g.pick && pick.size()) {
        const picked = pick.picked();
        runListAction(what, picked, (list, start) => g.pick!.play(list, start));
        return;
      }
      if (!g.activate) return;
      runListAction(what, f.items, (list, start) => g.activate!(list[start], start, list), g.album);
      return;
    }

    // A column header (CARD-GROW.md §9a): sorts by that column; the same header again turns it around.
    const col = t.closest<HTMLElement>("[data-col-sort]");
    if (col) {
      e.stopPropagation();
      closePops();
      const f = cur();
      const key = col.dataset.colSort!;
      if (f.sortKey === key) f.sortDir = f.sortDir === "asc" ? "desc" : "asc";
      else {
        f.sortKey = key;
        f.sortDir = "asc";
      }
      persist();
      renderKeepingPlace(pane, f);
      return;
    }

    const pop = t.closest<HTMLElement>("[data-pop]");
    if (pop) {
      e.stopPropagation();
      const which = pop.dataset.pop!;
      if (which === "filter") {
        const filter = cur().ctx.filter;
        if (!filter) return;
        closePops();
        filter.toggle();
        const on = filter.active();
        pop.classList.toggle("is-active", on);
        pop.setAttribute("aria-pressed", String(on));
        renderKeepingPlace(pane, cur()); // the top row stays, or the top when the filter took it
        return;
      }
      if (which === "search") {
        const open = !cur().searchOpen;
        closePops();
        cur().searchOpen = open;
        pane.querySelector(".lib-searchbar")?.classList.toggle("is-open", open);
        pop.setAttribute("aria-expanded", String(open));
        if (open) pane.querySelector<HTMLInputElement>("[data-search]")?.focus();
        return;
      }
      // Sort / View: their pills are dropdown triggers (wirePops), and the primitive stops the
      // click before it reaches here; nothing to do.
      return;
    }

    // Sort/View popover controls are handled in onPopClick (the pop lives on <body>).

    // The Artist Info / Album Info line over a facts box on a narrow card: open or fold it (LISTENERS.md §6, §7).
    const fold = t.closest<HTMLElement>("[data-artist-info-toggle]");
    if (fold) return toggleInfoBox(fold);
    // The Last.fm link in an artist hero's facts box (its Links section) → the artist's Last.fm page
    // (LISTENERS.md §6). Opened here, not through artist-view.ts: that module imports this one.
    const lfm = t.closest<HTMLElement>("[data-artist-lastfm]");
    if (lfm) {
      if (lfm.dataset.url) void openUrl(lfm.dataset.url);
      return;
    }
    // The box's Listening Stats cell, in Max: presentation mode (present.ts, PresentationMode.md).
    const stats = t.closest<HTMLElement>("[data-present]");
    if (stats && currentSurface() === "max") return void openPresent(stats);
    // The album box's About, when Apple has a full note: the note, on every surface
    // (features/album-notes.md §2, his call N2).
    const about = t.closest<HTMLElement>("[data-notes]");
    if (about) return void openNotes(about, cur().ctx.notesView?.());
    // the hero's tappable subtitle (an album's artist) → its own drill
    if (t.closest("[data-hero-sub]")) {
      cur().ctx.hero?.()?.sub?.run?.();
      return;
    }

    // the hero's cover button (a local playlist) → its cover menu, under the cover
    const coverBtn = t.closest<HTMLElement>("[data-hero-cover]");
    if (coverBtn) {
      const items = cur().ctx.hero?.()?.coverMenu?.();
      if (items?.length) openContextMenuUnder(coverBtn, items);
      return;
    }

    // a pinned tile's badge → unpin (pins.ts), not the tile's own press
    if (handleUnpin(e)) return;
    // a shelf tile under the hero → the context's own handler
    const shelfItem = t.closest<HTMLElement>("[data-shelf-item]");
    if (shelfItem) {
      cur().ctx.onShelf?.(shelfItem, e);
      return;
    }

    // a tile/row → activate the leaf (play) if it offers one, else drill in
    const item = t.closest<HTMLElement>("[data-idx]");
    if (item) {
      const g = groupingOf(cur());
      const idx = Number(item.dataset.idx);
      const x = cur().items[idx];
      if (!x) return;
      // Ctrl / Shift → a pick, not a play. A plain click falls through and also drops
      // whatever was picked, so the list always returns to its normal state (§19).
      if (g.pick && pick.click(e, x)) return;
      if (g.activate) {
        diag.log("ui:act", { at: `${opts.storeKey}:${g.key}`, do: "row", i: idx, n: cur().items.length });
        if (g.album && idx === 0) albumFromTop();
        const list = item.closest<HTMLElement>("[data-view]");
        if (list) noteRow(list, idx); // a song listed twice: this copy
        g.activate(x, idx, cur().items, e);
        return;
      }
      if (g.open) {
        const open = () => {
          const child = g.open!(x);
          if (child) drill(child);
        };
        if (g.press) g.press(x, e, open);
        else open();
      }
    }
  });

  // An image file dragged onto a hero cover that takes drops (`data-hero-drop`). The cover's
  // children ignore the pointer (styles.css), so the target is always the button itself.
  const dropTarget = (e: DragEvent): HTMLElement | null => {
    if (!e.dataTransfer?.types.includes("Files") || animating) return null;
    const el = (e.target as HTMLElement).closest<HTMLElement>("[data-hero-drop]");
    return el && el.closest(".coll-pane") === curPane ? el : null;
  };
  viewport.addEventListener("dragover", (e) => {
    const el = dropTarget(e);
    if (!el) return;
    e.preventDefault();
    e.dataTransfer!.dropEffect = "copy";
    el.classList.add("is-drop");
  });
  viewport.addEventListener("dragleave", (e) => {
    (e.target as HTMLElement).closest?.("[data-hero-drop]")?.classList.remove("is-drop");
  });
  viewport.addEventListener("drop", (e) => {
    const el = dropTarget(e);
    if (!el) return;
    e.preventDefault();
    el.classList.remove("is-drop");
    const file = e.dataTransfer!.files[0];
    if (file) cur().ctx.hero?.()?.coverDrop?.(file);
  });

  // The letter rail: a click reveals the first row of that letter at the top of the list.
  viewport.addEventListener("click", (e) => {
    const letter = (e.target as HTMLElement).closest<HTMLElement>("[data-rail-index]");
    if (!letter || !curPane || animating) return;
    e.stopPropagation();
    const i = Number(letter.dataset.railIndex);
    const view = curPane.querySelector<HTMLElement>("[data-view]");
    if (!view || !Number.isFinite(i)) return;
    revealAtTop(view, i); // the row's top exactly under the sticky column header (or bar)
    litLetter(curPane, cur(), groupingOf(cur()));
  });

  /** A typed filter: the list redraws at once (a local filter has no delay). */
  const onQuery = (input: HTMLInputElement) => {
    const pane = input.closest<HTMLElement>(".coll-pane");
    if (pane !== curPane) return;
    clearForward();
    cur().query = input.value;
    cur().scroll = 0;
    markSearchPill();
    renderViewInto(pane!, cur());
    // The first match in view. The windower keeps scrollTop on new items, so a search typed
    // at the S's of a long list opened at its END, and read as "few matches" (2026-09-29).
    // Only when the first row is above the view: at the top, the hero stays in view.
    const v = pane!.querySelector<HTMLElement>("[data-view]");
    if (!v) return;
    const under = v.getBoundingClientRect().top + (stuckOf(v)?.offsetHeight ?? 0);
    const first = v.querySelector<HTMLElement>('[data-idx="0"]');
    if (first && first.getBoundingClientRect().top >= under) return;
    revealAtTop(v, 0);
  };

  // Right-click a tile/row → open its grouping's context menu (cursor-anchored). Only
  // groupings that declare `menu` participate; others fall through to the native menu.
  viewport.addEventListener("contextmenu", (e) => {
    const t = e.target as HTMLElement;
    const pane = t.closest<HTMLElement>(".coll-pane");
    if (!pane || pane !== curPane || animating) return;
    // A Last.fm facts box beside the hero: its own small menu (LISTENERS.md §7.1 item 5).
    const box = infoBoxAt(t);
    if (box) return openInfoBoxMenu(e, box);
    // The hero: its own media menu anywhere on it (his call 1A, 2026-09-24). A hero without
    // one keeps the old rule: a right-click on the cover button opens the cover menu.
    if (t.closest(".lib-hero")) {
      const hero = cur().ctx.hero?.();
      const items = hero?.menu ? hero.menu() : t.closest("[data-hero-cover]") ? hero?.coverMenu?.() : undefined;
      if (!items?.length) return;
      e.preventDefault();
      openContextMenu(e.clientX, e.clientY, items);
      return;
    }
    const shelfItem = t.closest<HTMLElement>("[data-shelf-item]");
    if (shelfItem) {
      const items = cur().ctx.shelfMenu?.(shelfItem);
      if (!items?.length) return;
      e.preventDefault();
      shelfItem.classList.add("is-context");
      openContextMenu(e.clientX, e.clientY, items, () => shelfItem.classList.remove("is-context"));
      return;
    }
    const el = t.closest<HTMLElement>("[data-idx]");
    if (!el) return;
    const g = groupingOf(cur());
    const x = cur().items[Number(el.dataset.idx)];
    if (!x) return;
    // Right-click one of the picked rows → one menu for the whole set (§19). Right-click
    // anywhere else → the single-row menu, and the picks stay as they were.
    const items =
      g.pick && pick.size() && pick.isPicked(x)
        ? g.pick.menu(pick.picked())
        : g.menu
          ? g.menu(x, Number(el.dataset.idx), cur().items)
          : [];
    if (!items.length) return;
    e.preventDefault();
    el.classList.add("is-context");
    openContextMenu(e.clientX, e.clientY, items, () => el.classList.remove("is-context"));
  });

  // Named (not inline) so destroy() can remove them — these are the only listeners the
  // engine attaches outside its own DOM subtree, so they're what would leak on remount.
  // (A click away from an open Sort / View pop is the dropdown primitive's, since 2026-09-27.)
  const onDocKey = (e: KeyboardEvent) => {
    // Ctrl+A takes every row in the current sort and filter — only while this card holds
    // the focus, and never in a text field (the search box keeps its own select-all).
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "a") {
      const t = e.target as HTMLElement | null;
      if (!canPick() || !touched || t?.closest("input, textarea, [contenteditable]")) return;
      if (!groupingOf(cur()).pick) return;
      e.preventDefault();
      pick.all();
      return;
    }
    if (e.key !== "Escape") return;
    pick.clear();
    closePops();
    // From a row, the list's own keys closed it already (the `back` below, first in line);
    // from the field or anywhere else, here.
    closeSearch();
  };
  document.addEventListener("keydown", onDocKey);
  // The keyboard inside the list (list-keys.ts): arrows, Enter, the Menu key, Escape = Back.
  // A windowed list reveals the row first, so an arrow reaches every row.
  // The tab stop is the rows' own element (`[data-view]`), which comes after the hero's cover
  // and the Play / Shuffle row in the DOM — so Tab walks cover, Play, Shuffle, then the rows.
  const unwireKeys = wireListKeys(viewport, {
    rows: "[data-idx]",
    within: () => curPane,
    tabStop: "[data-view]",
    revealIndex: (i) => {
      const pane = curPane;
      if (!pane) return null;
      const n = cur().items.length;
      const idx = Math.max(0, Math.min(n - 1, i));
      const v = pane.querySelector<HTMLElement>("[data-view]");
      const w = v ? windowers.get(v) : undefined;
      if (w) w.reveal(idx, "nearest");
      return pane.querySelector<HTMLElement>(`[data-idx="${idx}"]`);
    },
    count: () => cur().items.length,
    back: () => {
      // The first Escape closes the search; the next goes back. Forward opens it again.
      const f = cur();
      const query = f?.query ?? "";
      if (closeSearch()) {
        fwd.push({ kind: "search", frame: f, query });
        return true;
      }
      if (animating || stack.length <= 1) return false;
      back();
      return true;
    },
    forward,
  });

  // ── start ──
  const f0 = frameFor(opts.rootContext(), true);
  stack.push(f0);
  setHeader(true, "");
  curPane = buildPane(f0);
  paneFrame = f0;
  curPane.dataset.pos = "center";
  viewport.appendChild(curPane);
  holdView(curPane, "open");

  /** Re-render a pane and keep the list where it is. `renderViewInto` replaces the rows'
   *  HTML, which drops scrollTop to 0 — so anything that changes how the SAME rows look
   *  (a pick, a background sync) has to put the place back. A change that reorders or
   *  refilters the list calls `renderViewInto` directly: the top is right there. */
  const rerenderInPlace = (pane: HTMLElement, f: Frame) => {
    const v = pane.querySelector<HTMLElement>("[data-view]");
    const keep = v ? v.scrollTop : 0;
    renderViewInto(pane, f);
    const v2 = pane.querySelector<HTMLElement>("[data-view]");
    if (!v2) return;
    const w = windowers.get(v2);
    if (w) w.scrollTo(keep);
    else v2.scrollTop = keep;
  };

  /** Re-render after a change that REORDERS or REFILTERS the list (a sort, the ♥ filter, a
   *  group) and keep the user's place by the ROW, not the pixel (his call, 2026-09-29): the
   *  row at the top of the visible list before the change is found again by its identity
   *  (`idOf`) and put back at the top, under the stuck header, wherever the new order took it
   *  — "Sure — Monsune" at the top stays at the top. A row the change removed (a filter),
   *  or a new kind of row (a group switch): the top of the list. At the top already (the first
   *  row whole under the header, or the hero in view): the place stays as it is. */
  const renderKeepingPlace = (pane: HTMLElement, f: Frame) => {
    const v = pane.querySelector<HTMLElement>("[data-view]");
    const g0 = groupingOf(f);
    const keep = v ? v.scrollTop : 0;
    const i = v ? topRowIndex(v) : -1;
    const x = i >= 0 ? f.items[i] : undefined;
    const first = i === 0 ? v!.querySelector<HTMLElement>('[data-idx="0"]') : null;
    const atTop =
      !v || x === undefined || (!!first && first.getBoundingClientRect().top >= v.getBoundingClientRect().top + (stuckOf(v)?.offsetHeight ?? 0));
    const id = x === undefined ? null : idOf(g0, x);
    renderViewInto(pane, f);
    const v2 = pane.querySelector<HTMLElement>("[data-view]");
    if (!v2) return;
    const w = windowers.get(v2);
    if (atTop) {
      // the same top: the plain render reset it, the windower kept it
      if (w) w.scrollTo(keep);
      else v2.scrollTop = keep;
      return;
    }
    const g = groupingOf(f);
    const j = id === null ? -1 : f.items.findIndex((y) => y === x || idOf(g, y) === id);
    if (j >= 0) revealAtTop(v2, j);
    else if (w) w.scrollTo(0);
    else v2.scrollTop = 0;
  };

  // A level's Last.fm box landed (LISTENERS.md §6b): into its drawn hero alone, never a redraw.
  // The redraw re-made every row and cover just after the drill's slide: the flicker
  // (2026-10-13). Mid-slide it waits for the slide's end, so the drill arrives, then the cover
  // moves. When something else in the hero changed since its draw (the photo landed), the
  // plain redraw, as before.
  // A box's row changed while a level shows (LISTENERS.md §8.11, a test of the song box,
  // 2026-10-17). On: hero-slide.ts brings back a box it parked; a level drawn with the row off
  // has none parked, so it asks now. *Notes from*: the About is drawn again from the answers in
  // hand. Off is hero-slide's alone. A tick later, so hero-slide's own move goes first.
  const offReadAccess = onReadAccess(() => {
    const ctx = cur()?.ctx;
    if (!readsEnabled() || !ctx?.asideRefresh) return;
    ctx.asideRefresh();
    heroAside(ctx);
  });
  const offBoxRows = onSettingsChange((key) => {
    if (key === "showListeners" || key === "listenCount") return reload(); // the pills and the Stats column (LISTENERS.md §10)
    if (key !== "showArtistInfo" && key !== "showAlbumInfo" && key !== "showSongInfo" && key !== "notesSource") return;
    if (key !== "notesSource" && !setting(key)) return;
    window.setTimeout(() => {
      const ctx = cur()?.ctx;
      if (!ctx?.hero) return;
      ctx.asideRefresh?.();
      heroAside(ctx);
    }, 0);
  });
  let asidePending: Context | null = null;
  function heroAside(ctx: Context) {
    if (!curPane || cur().ctx !== ctx) return; // not on screen: the level draws it when it comes back
    if (animating || isDragging()) {
      asidePending = ctx;
      return;
    }
    const view = curPane.querySelector<HTMLElement>("[data-view]");
    const hero = view?.querySelector<HTMLElement>(".lib-hero");
    const drawn = view ? heroDrawn.get(view) : undefined;
    const h = ctx.hero?.();
    if (!view || !hero || !drawn || !h) return reload();
    // The answer is in: a place still held for it (reduced motion) is let go.
    const aside = h.aside?.includes("data-info-pending") ? "" : (h.aside ?? "");
    if (aside === drawn.aside) return;
    if (heroHTML({ ...h, aside: drawn.aside || undefined }) !== drawn.html) return reload();
    const html = heroHTML({ ...h, aside: aside || undefined });
    // A kept head compares its hero on the next draw: it holds the new one now.
    const head = heads.get(view);
    if (head) heads.set(view, { top: head.top.replace(drawn.html, () => html), html: head.html.replace(drawn.html, () => html) });
    heroDrawn.set(view, { html, aside });
    setHeroAside(hero, aside);
  }

  // Refresh data without losing the user's place. Live grouping closures pick up
  // new data; we just re-render the visible pane (deeper frames re-render on back).
  function reload() {
    // After a drag (onDragEnd above), and after a slide (`slide`'s finish): mid-Back, `curPane`
    // is already the parent pane while `cur()` is still the child level, so a reload drew the
    // child's rows under the parent's header, and a click played another song (2026-09-29).
    if (isDragging() || animating) {
      reloadPending = true;
      return;
    }
    reloadPending = false;
    if (stack.length === 1) {
      stack[0].ctx = opts.rootContext();
      if (!groupingOf(stack[0])) stack[0].grouping = stack[0].ctx.groupings[0].key;
    }
    // The card's size changed (a grow or a collapse): the top level takes that size's own
    // view prefs — what the user last set at this size, else the size's default density.
    const mode = opts.grown?.() ?? null;
    if (mode !== lastMode) {
      lastMode = mode;
      if (stack.length === 1) {
        const f = frameFor(stack[0].ctx, true);
        // "Keep view when grown" (the user's call 2026-09-17): the grouping and the sort you are
        // in come with you; only the density follows the new size, because tiles want a
        // different size when the room changes. "Per size" takes that size's whole stored view.
        Object.assign(
          stack[0],
          setting("cardGrowView") === "keep"
            ? { density: f.density }
            : { grouping: f.grouping, density: f.density, sortKey: f.sortKey, sortDir: f.sortDir },
        );
      }
    }
    if (!curPane) return;
    if (stack.length > 1 && cur().ctx.views) paintViews(cur().ctx); // a chip's "can" may have changed
    rerenderInPlace(curPane, cur()); // a background sync shouldn't yank the user to the top
  }

  return {
    // Push a child context programmatically — same slide/header path as clicking a
    // tile (e.g. Playlists drills straight into a just-created playlist).
    drill(ctx: Context, still = false) {
      drill(ctx, still);
    },
    replace,
    reload: (ctx?: Context) => {
      if (ctx && cur().ctx !== ctx) return;
      reload();
    },
    heroAside,
    /** Card memory: where the card is now (CARD-MEMORY.md §2). */
    snapshot,
    /** Card memory: build a snapshot's levels once the card's own data is ready. */
    restore,
    /** Card memory: hide the viewport while a restore waits for that data. */
    hold,
    /** How many levels are open (1 = the root). */
    depth: () => stack.length,
    /** The card's own pop (`rulePop`): open it (an edit asked for from elsewhere), draw it
     *  again in place (its state changed), and read whether it is open. */
    rulePop: {
      open: (): void => pops.get("rule")?.handle?.open(),
      redraw: (): void => {
        const b = pops.get("rule");
        if (!b?.handle?.isOpen || !b.pill) return;
        cur().ctx.rulePop?.draw(b.panel);
        placePop(b.panel, b.pill);
      },
      isOpen: (): boolean => !!pops.get("rule")?.handle?.isOpen,
      /** The pill's look follows the filter in force. */
      mark: (on: boolean): void => void curPane?.querySelector('[data-pop="rule"]')?.classList.toggle("is-active", on),
    },
    toRoot,
    /** Drop the multi-select picks (§19). A host action that removes the rows it acted on
     *  calls this, or the count row keeps counting rows that have left the list. */
    dropPicks: (): void => pick.clear(),
    // Remove the engine's document-level listeners. The viewport/back listeners live on
    // the host subtree, so they're discarded when the card clears its host on unmount.
    destroy() {
      release();
      unsubFind();
      unsubNowSong();
      unsubNowSkin();
      unwatchHold();
      drag.destroy(); // a drag's document listeners would outlive the card
      unsubDragEnd();
      unregisterDrop();
      dropPane(curPane); // its observers outlive the subtree otherwise
      // The pops live on <body>, not the host subtree — drop their handles and panels explicitly.
      for (const b of pops.values()) {
        b.handle?.destroy();
        b.panel.remove();
      }
      pops.clear();
      document.removeEventListener("scroll", onPopAway, true);
      window.removeEventListener("resize", onPopAway);
      document.removeEventListener("keydown", onDocKey);
      offReadAccess();
      offBoxRows();
      unwireKeys();
      document.removeEventListener("pointerdown", onDocDown);
    },
  };
}
