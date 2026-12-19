// Layout manager — composes the bento per SURFACE (SURFACES-AND-CARDS.md §2/§4).
//
// Now Playing is mounted once into the anchored top slot and never swapped; the CSS
// composition for each surface restyles it in place. Every other slot comes from the
// active surface's Composition: which content slots it has, which cards are anchored
// (never offered by the pickers), the default assignment, and the localStorage key it
// persists to. mini rides midi's map (CSS hides the right slot); max has its own four
// content slots plus the Queue card anchored under the stage.
//
// Swap mechanism is destroy + remount. The picker is root-only (a card can only be picked
// while it shows its base title), so a pick never strands a drill. A summon, a surface flip
// and the drill swap DO remount a drilled card — card memory (CARD-MEMORY.md) carries its
// open levels and scroll place across, so the card comes back where it was.

import { registry, type CardDef, type CardId, type CardInstance, type MountOpts } from "./cards";
import { AHEAD_EVENT, AWAY_EVENT, setSwapForward } from "./list-keys";
import { setting, setSetting, effective, onSettingsChange } from "./settings-store";
import { makeDropdown } from "./dropdown";
import { enterRows } from "./pop";
import { onCardRequest, requestCard, setCardHostLookup, setDrillSlide, setDrillSwapCheck, takeNextStill, type RequestHow } from "./layout-bus";
import { readyIn } from "./reveal";
import { initCardMemory, cardMemory, rememberCard, setLiveSnapshots } from "./card-memory";
import { tokenMs } from "./boot-cover";
import * as frames from "./frames";
import * as diag from "./diag";
import { applySurface, currentSurface, isPlayerView, onSurfaceChange, type SurfaceName } from "./surface";
import { playSwap, playOut, flushSwapOut, onScreen, type SwapMove } from "./card-swap";
import { initFullPlayer, isFullPlayer, closeFullPlayer } from "./full-player";
import { initCardGrow, fillCard, attachGrowButton, isCovered, collapseGrow, grownState, onGrowChange, onRuleGrowStart, refreshGrowZones, ruleGrowComing, type Slot, type GrowButton } from "./card-grow";

import { repairAssignment, fillSlots, newlyHidden, canHide, HIDEABLE_CARDS, HIDE_LOCK_HINT, maxCardsOf, maxStageSideOf, maxSlots, keepCard, type MaxCards } from "./layout-rules";
import { openContextMenu } from "./context-menu";
import { toast } from "./toast";
import { cancelled, emit, registerAction, registerEvent, registerFact } from "./rules";
import { motionReduced } from "./motion";

type Assignment = Partial<Record<Slot, CardId>>;

interface Composition {
  /** localStorage key for the persisted assignment. */
  key: string;
  /** Content slots, in order. The LRU tie-break prefers the LATER slot (midi: right). */
  slots: Slot[];
  /** Cards the pickers never offer (they're on-screen by construction). */
  anchored: CardId[];
  defaults: Assignment;
  /** Mount the Queue card into the dedicated [data-slot="queue"] host (max). */
  queueSlot: boolean;
  /** A Max composition: Max-only cards (Rulez) may enter its slots. */
  max: boolean;
}

const MIDI: Composition = {
  key: "deets.layout.midi",
  slots: ["left", "right"],
  anchored: ["now-playing"],
  // Home first, Library beside it (owner's call 2026-09-18). A stranger has nothing in the
  // Queue for a while, and Home is the card that fills first — so the Queue is not a default.
  defaults: { left: "home", right: "library" },
  queueSlot: false,
  max: false,
};
// max (2026-09-09, option A): stage + anchored queue on the left, a 2×2 bento on the right.
const MAX: Composition = {
  key: "deets.layout.max",
  slots: maxSlots("4"),
  anchored: ["now-playing", "queue"],
  // The same first row as midi, then Playlists | Search (owner's call 2026-09-18). Max's
  // Queue is anchored in its own column, so nothing is lost by dropping it from the bento;
  // History is the card that steps aside.
  defaults: { left: "home", right: "library", c: "playlists", d: "search" },
  queueSlot: true,
  max: true,
};
// Layout for Max (MAX-CARDS.md): two cards or one beside the stage. Each count keeps its own
// map, so four-card Max is as you left it when you come back to it. 2 columns and 2 rows share
// one map: the shape is CSS only, so a shape change moves the same two cards.
const MAX_2: Composition = {
  key: "deets.layout.max2",
  slots: maxSlots("2cols"),
  anchored: ["now-playing", "queue"],
  defaults: { left: "home", right: "library" }, // his call 2026-10-11: Midi's first row
  queueSlot: true,
  max: true,
};
const MAX_1: Composition = {
  key: "deets.layout.max1",
  slots: maxSlots("1"),
  anchored: ["now-playing", "queue"],
  defaults: { left: "home" }, // his call 2026-10-11: the card that fills first for a new user
  queueSlot: true,
  max: true,
};
const COMPOSITIONS = [MIDI, MAX, MAX_2, MAX_1];

/** Max's layout now: a rule's value, or yours. */
const maxCardsNow = (): MaxCards => maxCardsOf(effective("maxCards"));
const maxComposition = (n: MaxCards): Composition => (n === "1" ? MAX_1 : n === "4" ? MAX : MAX_2);

/** mini shares midi's map — its composition only hides the right slot (CSS). */
const compositionFor = (s: SurfaceName): Composition => (s === "max" ? maxComposition(maxCardsNow()) : MIDI);

/** Cards a content slot can hold under a composition: everything not anchored, Max-only
 *  cards in Max only. Hidden cards included — a summon still brings one in. */
const allowedFor = (comp: Composition): CardDef[] =>
  (Object.values(registry).filter(Boolean) as CardDef[]).filter((c) => !comp.anchored.includes(c.id) && (!c.maxOnly || comp.max));

/** Cards the picker offers under a composition: the allowed ones minus Settings › Cards'
 *  hidden list (HIDE-CARDS.md; Rewind is on it until 50 play starts). */
const poolFor = (comp: Composition): CardDef[] => {
  const hidden = setting("hiddenCards");
  return allowedFor(comp).filter((c) => !hidden.includes(c.id));
};

/** One slot's picker list: the pool, plus the card in the slot when it is hidden (a menu
 *  shows what is on screen, HIDE-CARDS.md §3), in the registry order. */
const pickerList = (comp: Composition, current: CardId): CardDef[] => {
  const hidden = setting("hiddenCards");
  return allowedFor(comp).filter((c) => c.id === current || !hidden.includes(c.id));
};

/** The first offered card no slot holds — the fallback when a slot's card leaves. */
const freeCard = (comp: Composition, layout: Assignment): CardId | undefined => {
  const used = new Set(comp.slots.map((s) => layout[s]));
  return poolFor(comp).find((c) => !used.has(c.id) && !c.maxOnly)?.id;
};

function loadLayout(comp: Composition): Assignment {
  // Each slot keeps its stored card while the card is allowed; a slot whose card left takes
  // its default or a free card, and the others stay (HIDE-CARDS.md §3). A hidden card opened
  // by hand stays across a restart. The rule is layout-rules.ts, under test.
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(comp.key);
  } catch {
    /* storage disabled → default */
  }
  const pool = poolFor(comp);
  const ids = new Set<string>(pool.map((c) => c.id));
  const keep = new Set<string>(allowedFor(comp).map((c) => c.id).filter((id) => !ids.has(id)));
  const order = pool.filter((c) => !c.maxOnly).map((c) => c.id);
  return (
    repairAssignment<Slot, CardId>(comp.slots, raw, ids, comp.defaults, order, keep) ??
    fillSlots<Slot, CardId>(comp.slots, {}, ids, comp.defaults, order) ?? { ...comp.defaults }
  );
}

function saveLayout(comp: Composition, l: Assignment): void {
  try {
    localStorage.setItem(comp.key, JSON.stringify(l));
  } catch {
    /* storage disabled — still applies for the session */
  }
}

// ── The grand opening's "Start with" column (GRAND-OPENING.md §7) ──
// The cards in a layout's places, read and set from outside the slots. A layout on screen goes
// through `setSlot` (its motion, its swap, its save); one off screen is swapped in its stored
// map, which it mounts from next time. Mini shows Midi's first place, so it is that map's `left`.

/** One layout's places, in order (place 1 first), the card in each, and the cards it may hold. */
export interface StartSet {
  slots: Slot[];
  cards: Partial<Record<Slot, CardId>>;
  allowed: CardId[];
}
/** Set by initLayout: the composition on screen, its live map, and its `setAll`. */
let live: { comp: () => Composition; layout: () => Assignment; setAll: (map: Assignment) => void } | null = null;
const startListeners = new Set<() => void>();
const startChanged = () => startListeners.forEach((cb) => cb());

const startComp = (s: SurfaceName, n: MaxCards): Composition => (s === "max" ? maxComposition(n) : MIDI);
const startSlots = (s: SurfaceName, comp: Composition): Slot[] => (s === "mini" ? comp.slots.slice(0, 1) : comp.slots);

export function startSet(s: SurfaceName, n: MaxCards): StartSet {
  const comp = startComp(s, n);
  const cards = live && live.comp() === comp ? live.layout() : loadLayout(comp);
  return { slots: startSlots(s, comp), cards: { ...cards }, allowed: allowedFor(comp).map((c) => c.id) };
}

/** Set that layout's places in order: `cards[0]` in place 1, and so on. Cards the layout may not
 *  hold, and repeats, are skipped; a place with no card left keeps the one it has. */
export function setStartCards(s: SurfaceName, n: MaxCards, cards: CardId[]): void {
  const comp = startComp(s, n);
  const slots = startSlots(s, comp);
  const ok = new Set<CardId>(allowedFor(comp).map((c) => c.id));
  const picked = [...new Set(cards)].filter((c) => ok.has(c)).slice(0, slots.length);
  const map: Assignment = {};
  slots.forEach((slot, i) => { if (picked[i]) map[slot] = picked[i]; });
  diag.log("layout:start", { surface: s, maxCards: n, cards: picked.join(",") });
  if (live && live.comp() === comp) return live.setAll(map); // its save tells the listeners
  saveLayout(comp, { ...loadLayout(comp), ...map });
  startChanged();
}

/** Called after any layout's cards change (a pick, a swap, a hide, a surface or Max layout change). */
export function onStartChange(cb: () => void): () => void {
  startListeners.add(cb);
  return () => startListeners.delete(cb);
}

interface SlotPicker {
  destroy(): void;
}

/** Turn a mounted content card's title into a card-picker menu — live only at the card's root. */
/** A card title's picker. `K` names the place it serves: a content slot, or the full player's
 *  side column ("side", 2026-10-11); it only goes back to the two callbacks. */
function makePicker<K>(
  slot: K,
  host: HTMLElement,
  currentId: CardId,
  inst: CardInstance,
  pool: () => CardDef[],
  onPick: (slot: K, id: CardId) => void,
  onHide: (slot: K, id: CardId) => void,
): SlotPicker {
  const head = host.querySelector<HTMLElement>(".panel__head");
  const title = host.querySelector<HTMLElement>(".panel__title");
  if (!head || !title) return { destroy() {} };

  const menu = document.createElement("div");
  menu.className = "slot-picker__menu pop"; // arrives like every dropdown (CLAUDE.md checklist 1)
  menu.dataset.frames = "title-menu"; // the arrival's [perf] frames line (frames.ts, through makeDropdown)
  menu.setAttribute("role", "menu");
  menu.hidden = true;
  // The list is read at each open, so a card shown or hidden in Settings › Cards
  // (HIDE-CARDS.md) is right the next time without a remount.
  const fill = () => {
    menu.innerHTML = pool()
      .map(
        (c) =>
          `<button class="flyout__item" type="button" role="menuitemradio" data-card-id="${c.id}" aria-checked="${
            c.id === currentId
          }">${c.title}</button>`,
      )
      .join("");
  };
  fill();
  head.appendChild(menu);

  // The title is the trigger — plain text, no caret (like the DeetsMusic settings title).
  title.setAttribute("aria-haspopup", "true");

  let atRoot = true;
  const setActive = (on: boolean) => {
    title.classList.toggle("is-pickable", on);
    if (on) title.setAttribute("tabindex", "0");
    else title.removeAttribute("tabindex");
  };
  setActive(true);

  // Fit the menu to the window on every open (the window may have changed size since): a list
  // taller than the room under the title goes to two columns; if even that doesn't fit (a
  // very short window) it scrolls; a menu past the right edge shifts left.
  // Measured from the layout box (offsetParent + offsets), never the menu's own rect: the .pop
  // arrival scales it from --pop-scale, so its rect at open is smaller than the menu.
  const FIT_PAD = 6; // px kept clear of the window edge, as the context menu keeps
  const box = () => {
    const base = (menu.offsetParent ?? head).getBoundingClientRect();
    return { top: base.top + menu.offsetTop, right: base.left + menu.offsetLeft + menu.offsetWidth };
  };
  const fit = () => {
    menu.classList.remove("slot-picker__menu--cols");
    menu.style.maxHeight = "";
    menu.style.left = "";
    const vw = document.documentElement.clientWidth;
    const vh = document.documentElement.clientHeight;
    const room = () => vh - box().top - FIT_PAD;
    if (menu.offsetHeight > room()) menu.classList.add("slot-picker__menu--cols");
    if (menu.offsetHeight > room()) menu.style.maxHeight = `${Math.max(0, room())}px`;
    const over = box().right - (vw - FIT_PAD);
    if (over > 0) menu.style.left = `${-over}px`;
  };
  const onOpen = () => {
    fill();
    fit();
    enterRows(menu.children, menu.children.length); // every card row, one after another
  };

  // The right-click menu on a card name is portaled to <body>: a press in it counts as
  // inside, so the picker stays open until its row runs (the quick panel's rule).
  const dd = makeDropdown({
    root: head, trigger: title, panel: menu, disabled: () => !atRoot, onOpen, use: "panel.cards",
    alsoInside: () => [...document.querySelectorAll<HTMLElement>(".ctx-menu")],
  });

  // Drilling cards report root/title state; off-root the picker goes inert and the title
  // reverts to the drilled context title (with the back chevron). Non-drilling cards never
  // call back, so they stay at root (always pickable).
  const unsubHeader = inst.onHeaderChange?.((h) => {
    atRoot = h.atRoot;
    setActive(atRoot);
    if (!atRoot) dd.close();
  });

  const onMenuClick = (e: Event) => {
    const btn = (e.target as HTMLElement).closest<HTMLElement>("[data-card-id]");
    if (!btn) return;
    e.stopPropagation();
    dd.close();
    onPick(slot, btn.dataset.cardId as CardId);
  };
  const onKey = (e: KeyboardEvent) => {
    if (!atRoot) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      dd.isOpen ? dd.close() : dd.open();
    }
  };
  // Right-click a card name: Hide from picker (HIDE-CARDS.md §5). Not on Settings, which is
  // always offered; greyed out when the hide would leave fewer than three cards.
  const onMenuContext = (e: MouseEvent) => {
    const btn = (e.target as HTMLElement).closest<HTMLElement>("[data-card-id]");
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    const id = btn.dataset.cardId as CardId;
    if (!(HIDEABLE_CARDS as readonly string[]).includes(id)) return;
    const ok = canHide(setting("hiddenCards"), id);
    openContextMenu(e.clientX, e.clientY, [
      {
        label: "Hide from picker",
        disabled: !ok,
        note: ok ? undefined : HIDE_LOCK_HINT,
        run: () => {
          dd.close();
          onHide(slot, id);
        },
      },
    ]);
  };
  menu.addEventListener("click", onMenuClick);
  menu.addEventListener("contextmenu", onMenuContext);
  title.addEventListener("keydown", onKey);

  return {
    destroy() {
      unsubHeader?.();
      dd.destroy(); // menu + title listeners drop with the host on the card's own teardown
    },
  };
}

declare global {
  interface Window {
    /** Dev handle: why a drill opened where it did (CARD-GROW.md §15.2). */
    __drill?: { state: () => unknown; slotFor: (id: CardId) => Slot | null };
  }
}

export function initLayout(): void {
  initCardMemory(); // the saved places, before the first card mounts (CARD-MEMORY.md §3)
  // The rules engine's summon action (RULES.md §13): a card comes into a slot, as a request.
  registerEvent("playlist.create", { facts: ["surface", "soloCard"] });
  registerAction("summon", { cost: "free", run: (card) => requestCard(card as CardId) });
  const npHost = document.querySelector<HTMLElement>('[data-slot="np"]');
  const npDef = registry["now-playing"];
  if (npHost && npDef) npDef.mount(npHost); // anchored in every surface; never swapped

  const queueHost = document.querySelector<HTMLElement>('[data-slot="queue"]');
  // The four content slots, plus max's two anchored hosts: card grow needs them so the Queue
  // can grow up over Now Playing (docs/cards/STAGE-COLUMN.md §7). They are NOT in comp.slots, so
  // nothing else here treats them as content slots.
  const hosts: Record<Slot, HTMLElement | null> = {
    left: document.querySelector<HTMLElement>('[data-slot="left"]'),
    right: document.querySelector<HTMLElement>('[data-slot="right"]'),
    c: document.querySelector<HTMLElement>('[data-slot="c"]'),
    d: document.querySelector<HTMLElement>('[data-slot="d"]'),
    np: npHost,
    queue: queueHost,
  };

  let comp: Composition = compositionFor(currentSurface());
  let layout: Assignment = loadLayout(comp);
  const mounted: Partial<Record<Slot, { inst: CardInstance; picker: SlotPicker; grow: GrowButton }>> = {};
  let queueInst: CardInstance | null = null;
  let queueGrow: GrowButton | null = null;

  // Card grow (CARD-GROW.md): the zones, the header button, the covered-card rules. Wired
  // before this module's own surface listener, so a grow ends before the slots remount.
  const bento = document.querySelector<HTMLElement>(".bento");
  const body = document.querySelector<HTMLElement>(".app-body");
  if (bento && body)
    initCardGrow({
      hosts,
      bento,
      body,
      slots: () => comp.slots,
      maxCards: maxCardsNow,
      titleOf: (s) => {
        if (s === "np") return registry["now-playing"]?.title ?? "Now Playing";
        if (s === "queue") return registry.queue?.title ?? "Queue";
        return layout[s] ? registry[layout[s]!]?.title ?? "" : "";
      },
      slotOf: (name) => {
        const n = name.trim().toLowerCase();
        // The anchored hosts answer to their own names in max (the agent's `/grow` route).
        if (comp.queueSlot && (n === "queue" || n === "up next")) return "queue";
        if (comp.queueSlot && (n === "np" || n === "now playing" || n === "now-playing")) return "np";
        if (comp.slots.includes(n as Slot)) return n as Slot;
        return comp.slots.find((s) => {
          const id = layout[s];
          return !!id && (id === n || (registry[id]?.title ?? "").toLowerCase() === n);
        }) ?? null;
      },
    });
  // The full player (features/fullscreen-player.md §12): after the grow, so its surface listener
  // also runs before this module remounts the slots.
  // Its side column (his calls, 2026-10-11): any card but Now Playing and Rulez, with the
  // slots' own title picker; Queue in that list flips the columns (full-player.ts).
  const sidePool = (current: CardId): CardDef[] => {
    const hidden = setting("hiddenCards");
    return (Object.values(registry).filter(Boolean) as CardDef[]).filter(
      (c) => c.id !== "now-playing" && c.id !== "rulez" && (c.id === current || !hidden.includes(c.id)),
    );
  };
  const mountSide = (host: HTMLElement, id: string, onPick: (id: string) => void) => {
    const def = (id !== "now-playing" && id !== "rulez" && id !== "queue" ? registry[id as CardId] : undefined) ?? registry.history!;
    const inst = def.mount(host);
    const picker = makePicker("side" as const, host, def.id, inst, () => sidePool(def.id), (_, pick) => onPick(pick), hideFromPicker);
    return {
      destroy() {
        picker.destroy();
        inst.destroy();
      },
    };
  };
  if (bento) initFullPlayer({
    hosts, bento, slots: () => comp.slots, mountSide,
    mountQueue: (host) => registry.queue!.mount(host),
  });
  // A slot that shows its card: on screen and not under a grown card.
  const shown = (s: Slot): boolean => onScreen(hosts[s]) && !isCovered(s);
  // The one content card you can see: Mini, Max with one card, or a grow over every other
  // card. A summon there takes its place (New playlist opens Search reads it).
  registerFact("soloCard", () => {
    const open = comp.slots.filter(shown);
    return open.length === 1 ? layout[open[0]] ?? "none" : "none";
  });

  // ── Slot recency — which content slot the user interacted with least recently.
  // Any pointerdown inside a slot counts (capture phase, so drills/scrolls/menus all
  // register), as does a card being swapped in. Session-only; on the launch tie the
  // LRU is the LAST slot of the composition (midi: right — queue's default home, so a
  // fresh-launch summon lands where you'd expect).
  const lastTouch: Record<Slot, number> = { left: 0, right: 0, c: 0, d: 0, np: 0, queue: 0 };
  const touch = (slot: Slot) => { lastTouch[slot] = Date.now(); };
  (Object.keys(hosts) as Slot[]).forEach((slot) => {
    hosts[slot]?.addEventListener("pointerdown", () => touch(slot), { capture: true });
  });
  // A covered slot is never the landing place: the grown slot is the freshest, so the LRU
  // would be a card nobody can see (CARD-GROW.md §14.5). Null = every other slot is covered.
  const lruSlot = (): Slot | null => {
    const open = comp.slots.filter((s) => !isCovered(s));
    if (!open.length) return null;
    let best = open[0];
    for (const s of open) if (lastTouch[s] <= lastTouch[best]) best = s; // ties → later slot
    return best;
  };

  // The slot whose card the user acted in last (CARD-GROW.md §14.2). A press in a portaled
  // overlay (a context menu, a dropdown, the hint box) keeps the answer, so "Go to Album" in a
  // row's menu still counts as that card; a press anywhere else in the app clears it.
  let lastInput: { slot: Slot | null; at: number } = { slot: null, at: 0 };
  const OVERLAY = ".ctx-menu, .lib-pop, .slot-picker__menu, .flyout, .hint, .toast, .pop";
  const noteInput = (e: Event) => {
    const t = e.target as HTMLElement | null;
    if (!t || (t.closest && t.closest(OVERLAY))) {
      if (lastInput.slot) lastInput = { slot: lastInput.slot, at: Date.now() };
      return;
    }
    const slot = comp.slots.find((s) => hosts[s]?.contains(t)) ?? null;
    lastInput = { slot, at: Date.now() };
  };
  document.addEventListener("pointerdown", noteInput, true);
  document.addEventListener("keydown", noteInput, true);

  const mountSlot = (slot: Slot, mountOpts?: MountOpts) => {
    const host = hosts[slot];
    const id = layout[slot];
    const def = id ? registry[id] : undefined;
    if (!host || !id || !def) return;
    // Card memory (CARD-MEMORY.md §4): the card takes back the place it left, unless it is
    // mounting to take a held request — the card itself decides that.
    host.dataset.mounted = id; // which card the host shows (the rules engine's `card`)
    const onClose = def.maxOnly ? () => closeCard(slot) : undefined;
    const inst = def.mount(host, { memory: cardMemory(id), onClose, ...mountOpts });
    const picker = makePicker(slot, host, id, inst, () => pickerList(comp, id), setSlot, hideFromPicker);
    const grow = attachGrowButton(slot, host);
    mounted[slot] = { inst, picker, grow };
  };

  const unmountSlot = (slot: Slot) => {
    const m = mounted[slot];
    if (!m) return;
    const id = layout[slot];
    if (id) rememberCard(id, m.inst.snapshot?.()); // where this card was (CARD-MEMORY.md §4)
    m.grow.destroy();
    m.picker.destroy();
    m.inst.destroy();
    delete mounted[slot];
  };

  // A Max-only card (Rulez, RULES.md §20.6) remembers the card it replaced, per slot, so its X
  // puts that card back. Saved with the layout's key, so a restart keeps the way back.
  const REPLACED_KEY = "deets.layout.replaced";
  const replaced: Partial<Record<Slot, CardId>> = (() => {
    try {
      return JSON.parse(localStorage.getItem(REPLACED_KEY) ?? "{}") as Partial<Record<Slot, CardId>>;
    } catch {
      return {};
    }
  })();
  const saveReplaced = () => {
    try {
      localStorage.setItem(REPLACED_KEY, JSON.stringify(replaced));
    } catch {
      /* storage off: the way back lasts this session */
    }
  };
  /** The X on a Max-only card: the grow ends, and the card it replaced comes back. */
  function closeCard(slot: Slot): void {
    const was = replaced[slot];
    const used = new Set(comp.slots.map((s) => layout[s]));
    const back = was && !used.has(was) ? was : poolFor(comp).find((c) => !used.has(c.id) && !c.maxOnly)?.id;
    delete replaced[slot];
    saveReplaced();
    diag.log("card:close", { slot, card: layout[slot] ?? "", back: back ?? "" });
    if (!back) return;
    const go = () => setSlot(slot, back);
    if (grownState()) void collapseGrow("close").then(go);
    else go();
  }

  /** Hide from picker (HIDE-CARDS.md §5): the card joins the hidden list (the settings
   *  handler below moves it out of its slot), and a toast offers Undo, which shows it again
   *  and puts it back in the slot it left. */
  function hideFromPicker(_from: unknown, id: CardId): void {
    const before = setting("hiddenCards");
    if (before.includes(id) || !canHide(before, id)) return;
    const where = comp.slots.find((s) => layout[s] === id);
    setSetting("hiddenCards", [...before, id], "panel");
    const name = registry[id]?.title ?? id;
    toast({
      kind: "info",
      text: `${name} is hidden from the picker. Show it again in Settings › Cards.`,
      actions: [{
        label: "Undo",
        run: () => {
          setSetting("hiddenCards", setting("hiddenCards").filter((c) => c !== id), "panel");
          if (where) setSlot(where, id);
          diag.log("card:hide-undo", { card: id, slot: where ?? "" });
        },
      }],
    });
  }

  function setSlot(slot: Slot, id: CardId): void {
    flushSwapOut(); // a remount still waiting on its out step lands first, so `layout` is current
    if (!comp.slots.includes(slot) || layout[slot] === id) return; // not in this composition / already here
    if (registry[id]?.maxOnly && layout[slot] && !registry[layout[slot]!]?.maxOnly) {
      replaced[slot] = layout[slot];
      saveReplaced();
    }
    const other = comp.slots.find((s) => layout[s] === id);
    wipeChain(slot); // a pick in this slot ends its way back (CARD-GROW.md §15.3)
    wipeAhead(slot); // and its way forward (DRAG-DROP.md §6b)
    // A pick that touches a grown card (CARD-GROW.md §7, fork 6): "Keep" swaps the cards and
    // the span stays on the slot; "Collapse" ends the grow first, then the pick runs.
    const g = grownState();
    if (g && setting("cardGrowPick") === "collapse" && (slot === g.slot || other === g.slot || isCovered(slot) || (other !== undefined && isCovered(other)))) {
      void collapseGrow("pick").then(() => setSlot(slot, id));
      return;
    }
    // Motion (card-swap.ts): a skin with an out step plays the leaving cards out before the
    // remount; then each new card plays from the slot it left. A slot off screen (mini's
    // right) or under a grown card has no start: the card coming out of it rises in, the one
    // going into it is unseen.
    const a = shown(slot) ? hosts[slot] : null;
    const b = other && shown(other) ? hosts[other] : null;
    const detail = other ? `swap ${slot}↔${other}` : `replace ${slot}`;
    playOut([a, b].filter(onScreen), () => {
      if (other) {
        // chosen card is in another slot → exchange the two
        const prev = layout[slot];
        unmountSlot(slot);
        unmountSlot(other);
        layout = { ...layout, [slot]: id, [other]: prev };
        mountSlot(slot);
        mountSlot(other);
        const moves: SwapMove[] = [];
        if (onScreen(a)) moves.push({ el: a, from: onScreen(b) ? b : undefined });
        if (onScreen(b)) moves.push({ el: b, from: onScreen(a) ? a : undefined });
        playSwap(moves, detail);
      } else {
        // bring an unplaced card into this slot (the displaced card goes unplaced)
        unmountSlot(slot);
        layout = { ...layout, [slot]: id };
        mountSlot(slot);
        playSwap(onScreen(a) ? [{ el: a }] : [], detail);
      }
      saveLayout(comp, layout);
      startChanged(); // the grand opening's Start with column
      touch(slot); // acting on a slot (picker or summon) makes it the freshest
      refreshGrowZones(); // the zones' hints name the cards
      emit("card.open", { card: id }); // Rulez: "You open a card" (RULES.md §20.3)
      if (registry[id]?.maxOnly) void fillCard(id, "open"); // Rulez opens at Fill (RULES.md §20.6)
    }, detail);
  }

  // ── the drill swap (CARD-GROW.md §14) ──
  // A drill from the grown card: the card it opens takes the grown card's place, at the same
  // size, and Back brings the first card back. Card memory carries both cards across.
  const INPUT_FRESH_MS = 1500; // an agent's request follows no press of ours, so it never swaps
  const CHAIN_CAP = 20; // a runaway guard, not a rule (CARD-GROW.md §15.3): ~1 KB an entry
  /** The way back per slot: the card that was there, with ITS OWN place (card memory holds only
   *  one place per card id, and a chain can hold the same card at two places). */
  const chains: Partial<Record<Slot, { card: CardId; snap: unknown }[]>> = {};
  const wipeChain = (slot: Slot) => { delete chains[slot]; };

  /** The way forward per slot (DRAG-DROP.md §6b, his call F1 A): each card a Back sent away
   *  across a drill swap, with the place it had BEFORE that Back (the level it went back from
   *  still on it), newest last. The mouse's forward button swaps it in again. A new drill, a
   *  pick, a new composition or a new step inside the card that came back clears it. */
  const aheads: Partial<Record<Slot, { card: CardId; snap: unknown }[]>> = {};
  const wipeAhead = (slot: Slot) => { delete aheads[slot]; };
  /** The leaving card's place, taken as its Back starts (before its level leaves the stack);
   *  kept only if the swap back runs (`returnFrom`). */
  const aheadPending: Partial<Record<Slot, { card: CardId; snap: unknown }>> = {};
  for (const s of Object.keys(hosts) as Slot[]) {
    const host = hosts[s];
    if (!host) continue;
    host.addEventListener(AHEAD_EVENT, () => {
      const card = layout[s];
      if (card) aheadPending[s] = { card, snap: mounted[s]?.inst.snapshot?.() };
    });
    host.addEventListener(AWAY_EVENT, () => wipeAhead(s));
  }
  // The mouse's forward button when the card under the pointer has no step of its own.
  setSwapForward((at) => {
    const slot = (Object.keys(hosts) as Slot[]).find((s) => !!at && !!hosts[s]?.contains(at));
    if (!slot || !comp.slots.includes(slot)) return false;
    const list = aheads[slot];
    const e = list?.pop();
    if (!e) return false;
    if (layout[slot] === e.card || !drillInPlace(slot, e.card, e.snap)) {
      wipeAhead(slot); // the slot moved on: nothing to step into
      return false;
    }
    return true;
  });

  /** The grand opening's Start with (GRAND-OPENING.md §7): every place of the layout on screen
   *  at once. A move in its list shifts several cards down a place in one step, so a run of
   *  `setSlot` swaps would remount the same slot twice. The slots that change remount where
   *  they are and rise in (the swap motion's replace); a grown card collapses first. */
  const setAll = (map: Assignment): void => {
    flushSwapOut();
    if (grownState()) {
      void collapseGrow("pick").then(() => setAll(map));
      return;
    }
    const changed = comp.slots.filter((s) => map[s] && map[s] !== layout[s]);
    if (!changed.length) return;
    for (const s of changed) {
      wipeChain(s);
      wipeAhead(s);
      unmountSlot(s);
    }
    layout = { ...layout, ...map };
    for (const s of changed) mountSlot(s);
    playSwap(changed.filter(shown).map((s) => ({ el: hosts[s]! })), `start ${changed.join(",")}`);
    saveLayout(comp, layout);
    startChanged();
    refreshGrowZones();
    for (const s of changed) {
      emit("card.open", { card: layout[s]! }); // Rulez: "You open a card" (RULES.md §20.3)
      if (registry[layout[s]!]?.maxOnly) void fillCard(layout[s]!, "open"); // Rulez opens at Fill
    }
  };
  live = { comp: () => comp, layout: () => layout, setAll };

  /** The slot a drill for `id` should open in: the one the user is reading. Null = summon it. */
  const drillSlot = (id: CardId): Slot | null => {
    if (setting("cardDrill") !== "inplace") return null;
    const s = lastInput.slot;
    if (!s || Date.now() - lastInput.at >= INPUT_FRESH_MS) return null; // no press of ours (an agent)
    if (!comp.slots.includes(s) || isCovered(s)) return null; // you cannot be reading a covered card
    if (layout[s] === id || comp.anchored.includes(id)) return null;
    // The card is already on screen (CARD-GROW.md §15.2): bringing it here costs TWO cards moving
    // — it takes this slot, and the card here takes its old one. Off by default: it opens where
    // it sits instead, and nothing moves.
    if (!setting("cardDrillBring") && visibleSlotOf(id)) return null;
    return s;
  };
  setDrillSwapCheck((id) => drillSlot(id) !== null);
  // A grow that ends takes its slot's way back with it (CARD-GROW.md §15.3).
  onGrowChange((s) => { if (!s) (Object.keys(hosts) as Slot[]).forEach(wipeChain); });
  // Dev handle: why a drill opened where it did (DEBUGGING.md, CARD-GROW.md §15.2).
  if (import.meta.env.DEV) {
    window.__drill = {
      state: () => ({
        lastInput,
        grown: grownState(),
        setting: setting("cardDrill"),
        layout,
        chains: Object.fromEntries((Object.keys(chains) as Slot[]).map((s) => [s, (chains[s] ?? []).map((e) => e.card)])),
      }),
      slotFor: (id: CardId) => drillSlot(id),
    };
  }

  /** A still copy of a card's body, over its host, for the slide (§14.6). */
  const SCROLLERS = ".lib-view, .spane__scroll, .qcard__list, .panel__body, .search__scroller";
  // The card's own body. A copy is a `.panel__body` too, and one left from a slide still
  // running sits FIRST in the host (2026-10-21: a Back mid-slide moved the old copy).
  const BODY = ":scope > :is(.panel__body, .coll-body):not(.drill-swap__ghost)";
  /** The slide running in each slot: a new swap ends it first. */
  const slides = new Map<HTMLElement, () => void>();
  const bodyCopy = (host: HTMLElement): HTMLElement | null => {
    const body = host.querySelector<HTMLElement>(BODY);
    if (!body) return null;
    // Where the body is now: a swap pressed mid-slide carries its copy on from there.
    const at = getComputedStyle(body).transform;
    slides.get(host)?.();
    const copy = body.cloneNode(true) as HTMLElement;
    copy.classList.add("drill-swap__ghost");
    copy.inert = true;
    copy.setAttribute("aria-hidden", "true");
    if (at && at !== "none") copy.dataset.drillFrom = at;
    // The copy stands exactly where the body is, and keeps every scroll place it showed.
    copy.style.top = `${body.offsetTop}px`;
    copy.style.left = `${body.offsetLeft}px`;
    copy.style.width = `${body.offsetWidth}px`;
    copy.style.height = `${body.offsetHeight}px`;
    const from = [body, ...body.querySelectorAll<HTMLElement>(SCROLLERS)];
    const to = [copy, ...copy.querySelectorAll<HTMLElement>(SCROLLERS)];
    from.forEach((el, i) => {
      const t = to[i];
      if (!t) return;
      t.dataset.drillScroll = String(el.scrollTop);
      t.dataset.drillScrollX = String(el.scrollLeft);
    });
    // The old title stays until the page moves (§22.6): the new card's head comes with its
    // mount, up to --drill-wait before its page is ready.
    const head = host.querySelector<HTMLElement>(":scope > .panel__head");
    if (head) {
      const h = head.cloneNode(true) as HTMLElement;
      h.classList.add("drill-swap__head");
      h.inert = true;
      h.setAttribute("aria-hidden", "true");
      h.style.top = `${head.offsetTop}px`;
      h.style.left = `${head.offsetLeft}px`;
      h.style.width = `${head.offsetWidth}px`;
      h.style.height = `${head.offsetHeight}px`;
      heads.set(copy, h);
    }
    return copy;
  };
  const heads = new WeakMap<HTMLElement, HTMLElement>();

  /** When a `cubic-bezier()` ease has covered `share` of its way, as a share of its time (a
   *  keyword or a bad value: `share` itself). */
  const timeAt = (ease: string, share: number): number => {
    const m = /cubic-bezier\(([^)]+)\)/.exec(ease);
    const p = m?.[1].split(",").map(Number);
    if (!p || p.length !== 4 || p.some(Number.isNaN) || share <= 0) return Math.max(0, share);
    const [x1, y1, x2, y2] = p;
    const at = (a: number, b: number, s: number) => 3 * a * s * (1 - s) ** 2 + 3 * b * s * s * (1 - s) + s ** 3;
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2;
      if (at(y1, y2, mid) < share) lo = mid;
      else hi = mid;
    }
    return at(x1, x2, hi);
  };

  /** The drill slide between two cards in one slot: the old body out, the new one in. */
  const slideBodies = (host: HTMLElement, ghost: HTMLElement | null, way: "in" | "back", id: CardId) => {
    const body = host.querySelector<HTMLElement>(BODY);
    const dur = tokenMs("--nav-dur");
    // A rule grow is on its way for the card that came in (an album or artist opened, RULES.md
    // §18): the grow is the one motion, as in a card's own drill. The slide under it moved a
    // blanked body and ended with a jump (2026-10-21). A Back that ends that grow asks for no
    // slide too: the shrink is its one motion (his call 4A, 2026-10-21).
    const still = takeNextStill();
    // A rule grow opens this card (his row on): the old card's copy and title stay over the
    // slot until the grow's first frame, while the new page fills unseen under the grow's blank
    // (§22.6, his call 3A). No slide: the grow is the motion.
    if (body && ghost && dur > 0 && !motionReduced() && ruleGrowComing(id) && !still) {
      host.appendChild(ghost);
      const head = heads.get(ghost);
      const newHead = head ? host.querySelector<HTMLElement>(":scope > .panel__head:not(.drill-swap__head)") : null;
      if (head) host.appendChild(head);
      if (newHead) newHead.style.visibility = "hidden";
      [ghost, ...ghost.querySelectorAll<HTMLElement>(SCROLLERS)].forEach((el) => {
        if (el.dataset.drillScroll) el.scrollTop = Number(el.dataset.drillScroll);
      });
      let gone = false;
      const drop = () => {
        if (gone) return;
        gone = true;
        ghost.remove();
        head?.remove();
        if (newHead) newHead.style.visibility = "";
      };
      slides.set(host, drop);
      onRuleGrowStart(id, drop);
      window.setTimeout(drop, tokenMs("--drill-wait") + 1500); // a grow that never comes
      return;
    }
    if (!body || !ghost || dur <= 0 || motionReduced() || ruleGrowComing(id) || still) {
      ghost?.remove();
      // No slide: the grow or the shrink is the motion. A page whose data is in shows at once
      // with that motion, not a second wave of its own after it (his call 2, 2026-10-21).
      if (body) void readyIn(body, tokenMs("--drill-wait"));
      return;
    }
    // The skin's own page motion, as a card's level slide has it (his call 1A, 2026-10-21):
    // Vanilla, Press and Metal slide, Ocean sinks, Glass scales and fades, Cyber skews.
    const css = getComputedStyle(host);
    const tok = (n: string, d: string) => css.getPropertyValue(n).trim() || d;
    let ease = tok("--nav-ease", "ease");
    const center = tok("--nav-at-center", "none");
    let from = tok(way === "in" ? "--nav-at-right" : "--nav-at-left", "none");
    const to = tok(way === "in" ? "--nav-at-left" : "--nav-at-right", "none");
    const off = Number(tok("--nav-off-opacity", "1"));
    let ms = dur;
    // A swap pressed mid-slide (a Back 120 ms into a Go to): the copy leaves from where the
    // body was, at speed, over the distance left, and the new body comes in right beside it.
    // On the skin's ease-in-out it stood still ~100 ms with a gap beside it (2026-10-21).
    const left = ghost.dataset.drillFrom ? 1 - Math.min(1, Math.abs(new DOMMatrix(ghost.dataset.drillFrom).m41) / (body.offsetWidth || 1)) : 1;
    if (left < 1) {
      ease = "cubic-bezier(0, 0, 0.2, 1)";
      ms = Math.max(120, dur * left);
      from = `translateX(${(way === "in" ? 1 : -1) * left * 100}%)`;
    }
    // The copy covers the slot at once, where the body was; the new body waits under it,
    // unseen, until its page is ready (at most --drill-wait, his call 3A), then both move.
    host.classList.add("is-drill-swap");
    host.appendChild(ghost);
    const head = heads.get(ghost);
    const newHead = head ? host.querySelector<HTMLElement>(":scope > .panel__head:not(.drill-swap__head)") : null;
    if (head) host.appendChild(head);
    if (newHead) newHead.style.visibility = "hidden";
    const showHead = () => {
      head?.remove();
      if (newHead) newHead.style.visibility = "";
    };
    if (ghost.dataset.drillFrom) ghost.style.transform = ghost.dataset.drillFrom;
    [ghost, ...ghost.querySelectorAll<HTMLElement>(SCROLLERS)].forEach((el) => {
      if (el.dataset.drillScroll) el.scrollTop = Number(el.dataset.drillScroll);
      if (el.dataset.drillScrollX) el.scrollLeft = Number(el.dataset.drillScrollX);
    });
    body.style.visibility = "hidden";
    let a: Animation | null = null;
    let b: Animation | null = null;
    let done = false;
    let slid = () => {};
    setDrillSlide(new Promise<void>((r) => (slid = r)));
    let end = () => {};
    const finish = () => {
      if (done) return;
      done = true;
      a?.cancel();
      b?.cancel();
      ghost.remove();
      showHead();
      body.style.visibility = "";
      if (slides.get(host) === finish) slides.delete(host);
      host.classList.remove("is-drill-swap");
      end();
      slid();
    };
    slides.set(host, finish);
    const wait = left < 1 ? 0 : tokenMs("--drill-wait");
    void readyIn(body, wait).then(() => {
      if (done) return; // a newer swap ended this one while it waited
      body.style.visibility = "";
      // The title changes when the page is seen to move: --drill-title-at of the way along the
      // skin's own ease (Ocean's slow start held still ~100 ms under the new title, 2026-10-21).
      window.setTimeout(showHead, ms * timeAt(ease, Number(tok("--drill-title-at", "0"))));
      end = frames.begin("grow-drill", way);
      // A skin whose pages fade (Ocean, Glass, Cyber): the old page is mostly gone before the
      // new one shows, so the two never read as one muddle mid-way (the review, 2026-10-21).
      const fades = off < 1 && left === 1;
      const outBy = fades ? Number(tok("--drill-out-by", "1")) : 1;
      const inFrom = fades ? Number(tok("--drill-in-from", "0")) : 0;
      a = body.animate(
        [
          { transform: from, opacity: left < 1 ? 1 : off },
          ...(inFrom > 0 ? [{ opacity: off, offset: inFrom }] : []),
          { transform: center, opacity: 1 },
        ],
        { duration: ms, easing: ease },
      );
      b = ghost.animate(
        [
          { transform: ghost.dataset.drillFrom ?? center, opacity: 1 },
          ...(outBy < 1 ? [{ opacity: off, offset: outBy }] : []),
          { transform: to, opacity: off },
        ],
        { duration: ms, easing: ease },
      );
      b.onfinish = finish;
      b.oncancel = finish;
      window.setTimeout(finish, ms + 150); // a hidden panel sends no finish
    });
  };

  /** Put `id` in `slot`, the card that was there going where `id` came from (or off screen).
   *  `memory` is the place the returning card left; `armReturn` says the chain goes deeper. */
  const drillSwap = (
    slot: Slot,
    id: CardId,
    way: "in" | "back",
    memory?: unknown,
    armReturn = false,
    returnTitle?: string,
  ): boolean => {
    if (!comp.slots.includes(slot)) return false;
    const source = layout[slot];
    if (!source || source === id) return false;
    flushSwapOut();
    const host = hosts[slot];
    if (!host) return false;
    const ghost = bodyCopy(host);
    const other = comp.slots.find((s) => layout[s] === id);
    const opts: MountOpts = { memory, onReturn: armReturn ? () => returnFrom(slot) : undefined, returnTitle, drilled: way === "in" };
    unmountSlot(slot);
    if (other) unmountSlot(other);
    layout = { ...layout, [slot]: id, ...(other ? { [other]: source } : {}) };
    mountSlot(slot, opts);
    if (other) mountSlot(other);
    saveLayout(comp, layout);
    startChanged(); // the grand opening's Start with column
    touch(slot);
    refreshGrowZones();
    slideBodies(host, ghost, way, id);
    diag.log("drill", { slot, from: source, to: id, way, exchanged: other ?? "", chain: chains[slot]?.length ?? 0 });
    return true;
  };

  /** A drill: the target takes the slot you are reading, and the card that was there is pushed
   *  onto that slot's way back, with its own place (CARD-GROW.md §15.3). */
  const drillInPlace = (slot: Slot, id: CardId, memory?: unknown): boolean => {
    const source = layout[slot];
    if (!source) return false;
    const snap = mounted[slot]?.inst.snapshot?.();
    // `memory`: a Forward step brings the card back where it was; any other drill is somewhere
    // new, and the way forward goes.
    if (!drillSwap(slot, id, "in", memory, true, registry[source]?.title)) return false;
    if (memory === undefined) wipeAhead(slot);
    const stack = (chains[slot] ??= []);
    stack.push({ card: source, snap });
    if (stack.length > CHAIN_CAP) stack.shift();
    return true;
  };

  /** Back on a level a drill opened: the card before it comes back, where it was. False when
   *  the chain is gone (a pick, a surface change, a collapse), so the card does a plain Back. */
  function returnFrom(slot: Slot): boolean {
    const pending = aheadPending[slot];
    delete aheadPending[slot];
    const stack = chains[slot];
    if (!stack?.length || !comp.slots.includes(slot)) return false;
    const entry = stack[stack.length - 1];
    if (layout[slot] === entry.card) return false; // nothing to swap back to
    stack.pop();
    const deeper = stack.length > 0;
    const ok = drillSwap(slot, entry.card, "back", entry.snap, deeper, deeper ? registry[stack[stack.length - 1].card]?.title : undefined);
    if (!ok) stack.push(entry); // put it back: the swap did not run
    else if (!deeper) wipeChain(slot); // back at the resting state: the chain goes
    if (ok && pending) (aheads[slot] ??= []).push(pending); // Forward can bring it again
    return ok;
  }

  const compose = () => {
    comp.slots.forEach((s) => mountSlot(s));
    if (comp.queueSlot && queueHost && registry.queue && !queueInst) {
      queueInst = registry.queue.mount(queueHost);
      // The anchored Queue takes the Grow button and its edge strips too — one of them acts:
      // the top one, up over Now Playing (docs/cards/STAGE-COLUMN.md §7).
      queueGrow = attachGrowButton("queue", queueHost);
    }
    refreshGrowZones(); // the zones' hints name the mounted cards
  };
  /** Tear the slots down; the anchored Queue stays when the next map has it too (a Layout
   *  for Max change: the stage column does not move, so its Queue keeps its place). */
  const decompose = (keepQueue = false) => {
    (Object.keys(hosts) as Slot[]).forEach(wipeChain); // a new composition has no way back
    (Object.keys(hosts) as Slot[]).forEach(wipeAhead); // nor a way forward
    (Object.keys(mounted) as Slot[]).forEach(unmountSlot);
    if (keepQueue) return;
    queueGrow?.destroy();
    queueGrow = null;
    queueInst?.destroy();
    queueInst = null;
  };

  // Layout for Max (MAX-CARDS.md §4.2): the CSS reads the attribute under [data-surface="max"].
  // index.html's pre-paint sets it first, so the first frame already has the right grid.
  // The title menu's Max item names the count (his call, 2026-10-11, MAX-CARDS.md §9.2).
  const MAX_HINT: Record<MaxCards, string> = {
    "4": "The wide window: the stage, the queue, and four cards",
    "2cols": "The wide window: the stage, the queue, and two cards",
    "2rows": "The wide window: the stage, the queue, and two cards",
    "1": "The wide window: the stage, the queue, and one card",
  };
  const markMax = () => {
    const n = maxCardsNow();
    document.documentElement.dataset.maxCards = n;
    const item = document.querySelector<HTMLElement>('[data-surface-choice="max"]');
    if (item) item.title = MAX_HINT[n];
  };
  markMax();
  compose();

  /** Swap in another composition: the content slots remount from its map. `keep` is a card
   *  that stays on screen: when the new map does not hold it, it takes the last slot for now
   *  (layout-rules.ts `keepCard`); the map in storage is not changed. */
  const recompose = (next: Composition, cause: string, keep?: CardId) => {
    if (next === comp) return;
    flushSwapOut(); // a pick still in its out step lands in the old map before it is torn down
    decompose(comp.queueSlot && next.queueSlot);
    comp = next;
    layout = loadLayout(comp);
    if (keep) layout = keepCard(comp.slots, layout, keep);
    compose();
    startChanged();
    // Back in Max, a Max-only card comes back where it was, at Fill as it opens (RULES.md §20.6).
    for (const s of comp.slots) if (layout[s] && registry[layout[s]!]?.maxOnly) void fillCard(layout[s]!, cause);
  };

  // A surface flip between compositions (midi/mini ↔ max) remounts the content slots
  // from the new map; mini ↔ midi share a map, so nothing remounts (CSS does the work).
  onSurfaceChange((s) => recompose(compositionFor(s), "surface"));

  // Layout for Max changed (your pick or a rule's, MAX-CARDS.md §4.1). Card grow and the full
  // player hear the key first and end with no motion. 2 columns ↔ 2 rows share one map, so only
  // the attribute changes and nothing remounts.
  let lastMax = maxCardsNow();
  onSettingsChange((k) => {
    if (k !== "maxCards") return;
    const now = maxCardsNow();
    if (now === lastMax) return;
    // The Settings card you made the pick in stays on screen (his call, 2026-10-11,
    // MAX-CARDS.md §9.3). Read before the attribute moves the grid: a slot the new layout
    // hides is off screen after it.
    // Not while the grand opening's card covers the cards (GRAND-OPENING.md §7): the pick came
    // from that page, Settings is under it, and keeping it put Settings in Max's one place.
    const keepSettings =
      document.documentElement.dataset.onboarding !== "open" && comp.slots.some((s) => layout[s] === "settings" && onScreen(hosts[s]));
    diag.log("layout:max-cards", { from: lastMax, to: now, surface: currentSurface(), keepSettings });
    lastMax = now;
    markMax();
    if (currentSurface() === "max") recompose(maxComposition(now), "layout", keepSettings ? "settings" : undefined);
  });

  // Now Playing and Queue in Max (MAX-CARDS.md §13, his ask 2026-11-02): the stage column on the
  // left or the right of the cards. Nothing remounts: the attribute moves the grid, and the stage
  // and the cards slide from their old places to the new ones, as the full player's columns do
  // when the Queue changes sides (the same tokens). Card grow hears the key first and collapses.
  const stageSideNow = () => maxStageSideOf(effective("maxStageSide"));
  const markStage = () => { document.documentElement.dataset.stageSide = stageSideNow(); };
  markStage();
  let lastStage = stageSideNow();
  onSettingsChange((k) => {
    if (k !== "maxStageSide") return;
    const now = stageSideNow();
    if (now === lastStage) return;
    const motion = currentSurface() === "max" && !isFullPlayer() && !motionReduced() && tokenMs("--player-dur") > 0;
    diag.log("layout:stage-side", { from: lastStage, to: now, surface: currentSurface(), motion });
    lastStage = now;
    const bento = document.querySelector<HTMLElement>(".bento");
    const stage = bento?.querySelector<HTMLElement>(":scope > .stage") ?? null;
    const moving = motion && bento && stage
      ? [stage, ...bento.querySelectorAll<HTMLElement>(":scope > .panel[data-slot]")].filter((p) => p === stage || onScreen(p))
      : [];
    // Where each one is now (mid-slide after a quick second change), then the slide that runs
    // ends: the new one starts from that place, so a change back reverses with no jump.
    const before = moving.map((p) => p.getBoundingClientRect());
    moving.forEach((p) => p.getAnimations().forEach((a) => a.id === "stage-side" && a.cancel()));
    markStage();
    if (!moving.length) return;
    const dur = tokenMs("--player-dur");
    const ease = getComputedStyle(document.documentElement).getPropertyValue("--player-ease").trim() || "ease";
    moving.forEach((p, i) => {
      const dx = before[i].left - p.getBoundingClientRect().left;
      if (Math.abs(dx) < 1) return;
      // The stage passes over the cards; the cards keep their own order.
      if (p === stage) p.style.zIndex = "3";
      const anim = p.animate([{ transform: `translateX(${dx}px)` }, { transform: "none" }], { duration: dur, easing: ease });
      anim.id = "stage-side";
      void anim.finished.finally(() => {
        if (p === stage && !p.getAnimations().some((a) => a.id === "stage-side")) p.style.removeProperty("z-index");
      }).catch(() => {});
    });
    frames.during("stage-side", dur, now);
  });

  // ── Summon requests (e.g. the NP card's queue button) — bring the card into the
  // LRU slot. setSlot already covers every case: unplaced card → mounts there;
  // visible in another slot → the two exchange ("flip"); already in the LRU slot →
  // no-op. A drilled card in the target slot remounts at root — deliberate, no guard
  // (recency means a drilled slot is rarely the LRU one).
  // In mini only the LEFT slot is on-screen (the right one is display:none), so a
  // summon must land there or it lands nowhere visible. An anchored card (max's
  // queue) is already on-screen by construction → no-op.
  // The player has no visible slot: a request first switches mini to its card view
  // (synchronous — the slot is on-screen before setSlot mounts into it).
  // A slot of this composition that shows `id` on screen (mini's hidden right slot doesn't count).
  const visibleSlotOf = (id: CardId): Slot | undefined => comp.slots.find((s) => layout[s] === id && shown(s));
  // Rulez (RULEZ.md §10.1, his case 2026-09-27: Playlists grown in Max, the Queue pressed): a
  // request for the Queue that would change the layout — end the grow over it, or push a card out
  // of the slot it takes — is a cancel event. In = the card it would replace (the grown card, or
  // the card in that slot). Keep leaves the layout as it is. A request with no change asks nothing.
  const grownCard = (): string | undefined => {
    const g = grownState();
    return g ? hosts[g.slot]?.dataset.mounted : undefined;
  };
  const queueKept = (id: CardId, replaces: string | undefined): boolean =>
    id === "queue" && !!replaces && cancelled("queue.summon", { card: replaces });
  onCardRequest((id, how: RequestHow) => {
    // The full player covers every content card: a request closes it first, with no motion,
    // then runs as it would at rest (features/fullscreen-player.md §12.3).
    if (isFullPlayer()) void closeFullPlayer("request", false);
    if (comp.anchored.includes(id)) {
      // An anchored card is on screen by construction — unless a grow covers it. In max the
      // Queue can cover Now Playing (STAGE-COLUMN.md §7), so a request for it ends the grow.
      const anchored: Slot | null = id === "now-playing" ? "np" : id === "queue" && comp.queueSlot ? "queue" : null;
      if (anchored && isCovered(anchored) && !queueKept(id, grownCard())) void collapseGrow("request");
      return;
    }
    if (isPlayerView()) void applySurface("mini", "cards");
    // A drill (CARD-GROW.md §15): the card it opens takes the place of the card you are reading,
    // and Back walks the chain back. A grown slot keeps its span.
    const inPlace = how === "drill" ? drillSlot(id) : null;
    if (inPlace && drillInPlace(inPlace, id)) return;
    // Under a grown card (CARD-GROW.md §7, fork 5): the grow collapses, and the card is on screen.
    if (comp.slots.some((s) => layout[s] === id && isCovered(s))) {
      if (!queueKept(id, grownCard())) void collapseGrow("request");
      return;
    }
    // Already on screen: leave the layout as it is. It used to exchange the two slots
    // whenever the least-recently-touched slot was the other one (ARTIST-VIEW.md §6).
    if (visibleSlotOf(id)) return;
    if (currentSurface() === "mini") {
      if (!queueKept(id, layout.left)) setSlot("left", id);
      return;
    }
    const slot = lruSlot();
    // Every other slot is under the grown card (Midi, or a filled card in Max): the grow ends
    // first, so the card lands where it can be seen (CARD-GROW.md §14.5).
    if (slot) {
      if (!queueKept(id, layout[slot])) setSlot(slot, id);
    } else if (!queueKept(id, grownCard())) void collapseGrow("request").then(() => setSlot(lruSlot() ?? comp.slots[0], id));
  });
  setCardHostLookup((id) => {
    const s = visibleSlotOf(id);
    if (s) return hosts[s];
    // max's anchored Queue is on screen but has no content slot: Compass's "grow queue" and
    // the handoff need its host (docs/cards/STAGE-COLUMN.md §7).
    if (id === "queue" && comp.queueSlot) return queueHost;
    return null;
  });
  // A quit saves the places of the cards on screen too, not only of destroyed ones.
  setLiveSnapshots(() =>
    comp.slots
      .map((s) => [layout[s], mounted[s]?.inst.snapshot?.()] as [CardId | undefined, unknown])
      .filter((e): e is [CardId, unknown] => !!e[0] && e[1] != null),
  );

  // Settings › Cards changed (HIDE-CARDS.md §3). Pickers read the list at each open, so only
  // the cards this change hid move: each one on screen gives its slot to a free card, with
  // the usual swap motion. A hidden card opened by hand earlier stays where it is. The other
  // surface's saved layout drops them too, so a surface flip does not bring one back.
  let lastHidden = [...setting("hiddenCards")];
  onSettingsChange((k) => {
    if (k !== "hiddenCards") return;
    const now = setting("hiddenCards");
    const gone = newlyHidden(lastHidden, now) as CardId[];
    lastHidden = [...now];
    if (!gone.length) return;
    for (const other of COMPOSITIONS) if (other !== comp) dropFromSaved(other, gone);
    for (const id of gone) {
      const slot = comp.slots.find((s) => layout[s] === id);
      if (!slot) continue;
      const fallback = freeCard(comp, layout);
      diag.log("card:hide", { card: id, slot, fallback: fallback ?? "" });
      if (fallback) setSlot(slot, fallback);
    }
  });
}

/** Take hidden cards out of a composition's saved layout; loadLayout fills the open slots. */
function dropFromSaved(comp: Composition, gone: readonly CardId[]): void {
  try {
    const raw = localStorage.getItem(comp.key);
    if (!raw) return;
    const s = JSON.parse(raw) as Assignment;
    if (!s || typeof s !== "object") return;
    let changed = false;
    for (const slot of comp.slots) if (s[slot] && gone.includes(s[slot]!)) { delete s[slot]; changed = true; }
    if (changed) localStorage.setItem(comp.key, JSON.stringify(s));
  } catch {
    /* storage off or not JSON: loadLayout repairs it on the flip */
  }
}
