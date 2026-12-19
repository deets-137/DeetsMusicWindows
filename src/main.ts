// FIRST: the launch reads leave before any other module's calls, so the library is the
// database thread's first job (boot-prefetch.ts, DEBUGGING.md §Launch).
import "./boot-prefetch";
// SECOND, in telemetry builds: it wraps the timer functions, so it must load before any module
// can start a timer (page-sample.ts; DEBUGGING.md § The page sample). It makes no call.
import "./page-sample";
// THIRD: the fetch wrap sits under MusicKit and the license watch, so it loads before either
// (speedtest.md §5.3). It makes no call and starts no timer.
import "./fetch-wrap";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { type ThemeName, syncWindowBackground } from "./theme";
import { initLook, pickLook } from "./look";
import { showTheme, themes } from "./custom-themes";
import { type SkinName } from "./skin";
import { applySurface, currentSurface, fullSurface, initSurface, isNarrowWindow, isPlayerView, onNarrowChange, onSurfaceChange, type MiniView, type SurfaceName } from "./surface";
import { initStorm } from "./storm";
import { initAmbient } from "./ambient";
import { initOcean } from "./ocean";
import { initAlbumLight } from "./album-light";
import { initWallpaper } from "./wallpaper";
import { initArtworkHeal } from "./artwork-heal";
import { initBrowserDefaults } from "./browser-defaults";
import { initHints } from "./hint";
import { setting, effective, onSettingsChange, setSettingsVersion, onSettingChanged } from "./settings-store";
import { requestCard } from "./layout-bus";
import { cancelSignIn, connect, disconnect, isConnected, SignInError } from "./apple";
import { nextSyncEnd } from "./library";
import * as health from "./apple-health";
import { initLastfm } from "./lastfm";
import * as diag from "./diag";
import { initTrackStore, tracksLoaded } from "./track-store";
import { surfaceSized } from "./surface";
import { runBootCover } from "./boot-cover";
import { bootReadiness } from "./reveal";
import { warmMosaics } from "./mosaic";
import { initWalk } from "./walk";
import { initOnboarding } from "./onboarding";
import { initLayout } from "./layout";
import { initSkinSettings } from "./skin-settings";
import { initMetal } from "./metal";
import { initScene } from "./scene";
import { initPet } from "./pet";
import { wireWheelVolume, onWheelVolume } from "./wheel-volume";
import { getVolume, getLevel, setVolume, toggleMute, isMuted, onVolumeChange, onPlayerState, warmPlayer, noteSignedIn, clearMusicKitSignIn, playPause } from "./player";
import { toast } from "./toast";
import { initReportReplies } from "./report-replies";
import { repairText, type LoadProblems } from "./settings-repair";
import { ICON_VOL, ICON_MUTE } from "./volume-icons";
import { initNpBus } from "./np-bus";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { makeSlider } from "./slider";
import { makeDropdown, setDropdownMode, type DropdownMode } from "./dropdown";
import { initAirplay, mountAirplay } from "./airplay";
import { initLookSchedule } from "./look-schedule";
import { initSleep } from "./sleep";
import { initCompass, compassOpen, CARD_KEYS } from "./compass";
import { initPlaylistExpiry } from "./playlist-expiry";
import { initPlaylistRefresh } from "./playlist-refresh";
import { initFilters } from "./filters";
import { initSound, startSoundContext } from "./sound";
import { initSoundPanel } from "./sound-panel";
import { initRoomPanel } from "./room-panel";
import { initTitleWeb } from "./web";
import { formatCode, joinRoom, inRoom } from "./room";
import { initLoudness } from "./sound-loudness";
import * as frames from "./frames";
import { initFavorites } from "./favorites";
import { initSuggest } from "./suggest";
import { initPins } from "./pins";
import { initRowOrder } from "./row-order";
import { initPresence } from "./presence";
import { initFriends } from "./friends";
import { initRoomFriends } from "./room-friends";
import { initSotd } from "./sotd";
import { initQueuePersist } from "./queue-persist";
import { initUpdater } from "./updater";
import { initUpdatesButton } from "./updates-btn";
import { initAnnouncements } from "./announcements";
import { initRewindButton } from "./rewind-btn";
import { initAppearanceWidget } from "./appearance-widget";
import { initPin } from "./pin";
import { initNetwork } from "./net";
import { initDonateButton } from "./donate-btn";
import { openUrl } from "@tauri-apps/plugin-opener";
import { runWeeklyReplay, unfileReplays } from "./replay";
import { initQuickPanel } from "./quick-panel";
import { initRules, registerFact, registerProp, setAppleGate, holdRegistry } from "./rules";
import { initRulesPlayback } from "./rules-playback";
import { initRulesApp, emitAppOpen } from "./rules-app";
import { initRulesFiles } from "./rules-files";
import { initRulesFacts } from "./rules-facts";
import { initRulesWindow } from "./rules-window";
import { initGpu, softwareDrawing, onGraphicsChange } from "./gpu";
import { gateMaterial } from "./metal-material";
import { initReduceMotion } from "./reduce-motion";
import { initUsage } from "./usage";
import { appleBackingOff } from "./apple-health";
import { ruleChip } from "./rule-chip";
import { launchMark } from "./launch-perf";
import { watchCsp } from "./csp-watch";
import built from "virtual:release-notes";

launchMark("module");

// The settings change log (UPDATE-CARD.md §3.9): each change carries this version, and one
// diag line names the key and where the change came from. The value is never logged.
setSettingsVersion(built.version);
onSettingChanged((key, source) => diag.log("setting", { key, source }));

// Wire the custom traffic lights to the OS window. The titlebar drag is
// handled declaratively by data-tauri-drag-region="deep" on the <header> in index.html.
const appWindow = getCurrentWindow();

// ── The startup guard (DEBUGGING.md §Startup guard, 2026-09-29) ──────────────────
// About sixty parts start in the handler below. Before, one that threw skipped every part
// after it, and the window opened half-built with nothing said. Each part now starts through
// `boot`: a throw (or a rejected promise) is logged and the next part still starts, in the
// same order. After the launch, ONE toast says a part failed, with a Restart button.
const bootFailed: string[] = [];
function bootFail(part: string, e: unknown): void {
  bootFailed.push(part);
  diag.error("boot:partFailed", { part, err: e instanceof Error ? `${e.name}: ${e.message}` : String(e) });
  console.error(`[boot] ${part} failed`, e);
}
function boot<T>(part: string, fn: () => T): T | undefined {
  try {
    const r = fn();
    if (r instanceof Promise) r.catch((e) => bootFail(part, e));
    return r;
  } catch (e) {
    bootFail(part, e);
    return undefined;
  }
}
let bootTold = false;
function tellBootFailed(): void {
  if (bootTold || !bootFailed.length) return;
  bootTold = true;
  diag.warn("boot:toldFailed", { parts: bootFailed });
  toast({
    kind: "error",
    text: "Something didn't load. Restart DeetsMusic.",
    sticky: true,
    actions: [{ label: "Restart", run: () => void invoke("app_restart").catch((e) => console.error("[boot] restart", e)) }],
  });
}
// ── Under the cover (DEBUGGING.md §Launch, 2026-09-29) ─────────────────────────────
// The handler below starts only what the window needs to show: the look, the surface, the
// cards and their data, the title bar. Every other part goes on `later`, in the same order as
// before. The handler's end lets the launch reads leave for Rust (a call leaves only when the
// page task ends); `runLater` then starts the parts a few at a time, one short task each
// (about 8 ms), while the database answers. The launch cover waits for the last of them, so
// the window never shows a part missing, and the lift runs on a quiet page. The rules registry
// is held for the whole run: one relist and one check at its end (RULES.md §18c).
const LATER_SLICE_MS = 8;
const later: [string, () => unknown][] = [];
/** A macrotask that does not wait for a frame (setTimeout nests to 4 ms; this does not). */
function nextTask(fn: () => void): void {
  const ch = new MessageChannel();
  ch.port1.onmessage = () => fn();
  ch.port2.postMessage(null);
}
function runLater(): Promise<void> {
  const release = holdRegistry();
  return new Promise((resolve) => {
    let i = 0;
    const slice = () => {
      const t0 = performance.now();
      while (i < later.length) {
        const [part, fn] = later[i++];
        boot(part, fn);
        if (performance.now() - t0 > LATER_SLICE_MS) break;
      }
      if (i < later.length) return nextTask(slice);
      release();
      launchMark("late");
      diag.log("boot:later", { parts: later.length, ms: Math.round(performance.now() - begun) });
      resolve();
    };
    const begun = performance.now();
    nextTask(slice);
  });
}

// After the launch cover (the toast is seen, and the parts that start late have started),
// or after 15 s if the cover never ends. A part that fails later than that is logged only.
window.addEventListener("deets:boot-done", () => window.setTimeout(tellBootFailed, 1500), { once: true });
window.setTimeout(tellBootFailed, 15_000);

// settings.json values Rust could not read at launch reset one by one (safe_file.rs); say which,
// once, after the cover like the guard above. Rust hands them over once, so a reload is quiet.
window.addEventListener(
  "deets:boot-done",
  () =>
    window.setTimeout(() => {
      invoke<LoadProblems | null>("settings_load_problems")
        .then((p) => {
          const text = repairText(p);
          if (p) diag.warn("settings:repaired", { unreadable: p.unreadable, fields: p.fields, told: !!text });
          if (text) toast({ kind: "warn", text, sticky: true });
        })
        .catch((e) => console.error("[boot] settings problems", e));
    }, 1500),
  { once: true },
);

window.addEventListener("DOMContentLoaded", () => {
  launchMark("handler:begin");
  boot("watchCsp", () => watchCsp()); // what the Content Security Policy blocked, to the ring and the log (CSP.md §6)
  // The rules registry is held in groups (RULES.md §18c): each group's registrations end in ONE
  // relist and check. A group ends where the next part reads what the rules decide: the look
  // (initLook), then the cards (initLayout).
  let releaseRules = holdRegistry();
  boot("initRules", () => initRules()); // the rules engine (RULES.md): before the look and the cards, which register into it
  boot("setAppleGate", () => setAppleGate(appleBackingOff)); // a rule's Apple action waits while Apple asks us to (RULES.md §20.5)
  boot("initLookSchedule", () => initLookSchedule()); // the day/night rules' facts first (LOOK-SCHEDULE.md), so the first paint has them
  releaseRules(); // the check: the schedule's look is on the store before the first paint
  releaseRules = holdRegistry();
  boot("initLook", () => initLook()); // the theme and skin from the store, with the schedule's look on top (RULES.md §7a)
  boot("initSkinSettings", () => initSkinSettings()); // before the first paint, so a card never flashes the default look
  // In software drawing, with *If graphics fail* on its default (the rule turns heavy effects
  // off), Metal's material is not drawn: its flat colors stay (metal.md §6.7, 2026-10-21).
  gateMaterial(
    () => softwareDrawing() && setting("graphicsFallback") === "save",
    (cb) => {
      onGraphicsChange(cb);
      onSettingsChange((k) => k === "graphicsFallback" && cb());
    },
  );
  boot("initMetal", () => initMetal()); // the Metal skin's textures, side covers and word fade (docs/features/metal.md)
  boot("initSurface", () => initSurface());
  // The rules engine's `surface` fact (RULES.md §5), registered here and not in surface.ts:
  // the unit tests load surface.ts, and the engine's log keeps Node running.
  boot("surfaceFact", () => registerFact("surface", () => (isPlayerView() ? "player" : currentSurface()), { seam: (cb) => onSurfaceChange(cb) }));
  // Reduce motion (GRAPHICS-FALLBACK.md §10.4): its fact before the cards mount, so a Windows
  // reduced-motion start never shows a heavy effect for a moment.
  boot("initReduceMotion", () => initReduceMotion());
  boot("initStorm", () => initStorm()); // storm-layer position re-roll; inert unless the skin opts in
  boot("initAlbumLight", () => initAlbumLight()); // the album's neon on the card edges; inert under a skin without --hook-light
  boot("initOcean", () => initOcean()); // the Ocean sea's textures, album light, breath and ripples; inert under other skins
  boot("initAmbient", () => initAmbient()); // pause the skins' decorative loops while the window is minimized / in the tray
  boot("initWallpaper", () => initWallpaper()); // Glass › Canvas: the album covers or a chosen picture behind the cards; inert otherwise
  boot("initScene", () => initScene()); // a scene skin's sky, sun, clouds and ground (Happy, docs/features/happy.md); inert otherwise
  boot("initPet", () => initPet()); // its pet and friend: fetch, the rest pose, the cover pushes; inert otherwise
  boot("initArtworkHeal", () => initArtworkHeal()); // retry cover <img>s that fail to load (sleep/wake, network blips)
  boot("initSound", () => initSound()); // before MusicKit's first play: routes its <audio> through the effects when one is on (SOUND.md §1)
  // Match loudness: measures songs and sets each one's gain (SOUND.md §3A, § 11a-1). It reads
  // the `loudness` table and registers Rulez's Song loudness; it measures only while it is on.
  boot("initLoudness", () => initLoudness());
  // File drops belong to the page (tauri.conf.json `dragDropEnabled: false`, for the playlist
  // cover). A drop no element took must not navigate the webview to the file.
  window.addEventListener("dragover", (e) => {
    if (e.defaultPrevented) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = "none";
  });
  window.addEventListener("drop", (e) => e.preventDefault());
  boot("initBrowserDefaults", () => initBrowserDefaults()); // no native drag or right-click menu; text fields get our own (DRAG-DROP.md §6)
  boot("initHints", () => initHints()); // every `title` becomes the themed hover box (ONBOARDING.md §1)
  boot("initNpBus", () => initNpBus()); // tray panel + the bridge's hub + Windows media session (TRAY.md / AGENT.md / smtc.rs)

  // ── Menu mode (click vs hover) — one setting drives every dropdown. The dropdown
  //    primitive owns the cross-instance fan-out (setDropdownMode); here we own the
  //    persistence + the Hover-Menu toggle UI. ──
  boot("setDropdownMode", () => setDropdownMode(setting("menuMode"))); // seed the primitive's global mode before any dropdown is made

  // ── Window controls ──────────────────────────────────────────
  // Rust decides: a tray-popped window has no taskbar button, so its − hides it to the tray;
  // a minimized flyout was later opened at its old place and size (2026-10-23, tray.rs).
  document.getElementById("tl-min")?.addEventListener("click", () => void invoke("main_minimize").catch(() => appWindow.minimize()));
  document.getElementById("tl-max")?.addEventListener("click", () => appWindow.toggleMaximize());
  document.getElementById("tl-close")?.addEventListener("click", () => appWindow.close());

  // ── Settings that act on the window / the dropdown primitive: applied here on
  //    launch and whenever the Settings card changes them (SETTINGS.md). ──
  // Keep on top: always, only while the window shows the player, or off. The row makes a
  // state rule (RULES.md §13) that holds this window property: while `surface` = player, or
  // always. The engine applies it on launch, on the row, and on every surface / view change.
  boot("onTopProp", () =>
    registerProp("window.onTop", {
      apply: (on) => void appWindow.setAlwaysOnTop(on === true).catch((e) => console.error("[aot]", e)),
      off: false,
    }),
  );
  // The title bar's pin (docs/features/PIN.md): its own hold on the same property, through the
  // `pinned` fact. Here, beside the property: a pinned launch is on top from the first check.
  boot("initPin", () => initPin());
  onSettingsChange((k) => {
    if (k === "menuMode") setDropdownMode(setting("menuMode") as DropdownMode);
  });

  // ── Settings menu (mode follows the Hover-Menu setting; submenus stay hover) ──
  const settingsRoot = document.querySelector<HTMLElement>(".settings");
  const trigger = document.getElementById("settings-trigger");
  const menu = document.getElementById("settings-menu");
  if (!settingsRoot || !trigger || !menu) {
    releaseRules(); // a broken page still gets its rules checked
    return;
  }

  menu.classList.add("pop"); // arrives and leaves like the Vol. and "Play on" panels
  menu.dataset.frames = "settings";
  const settingsDropdown = makeDropdown({ root: settingsRoot, trigger, panel: menu });
  const close = () => settingsDropdown.close();

  // ── Settings… → summon the Settings card into a slot (the hybrid, SETTINGS.md). ──
  document.getElementById("settings-open")?.addEventListener("click", () => {
    requestCard("settings");
    close();
  });

  // ── The cog (title bar, right of the Compass) → the quick panel (QUICK-SETTINGS.md). ──
  // Its old job, Settings as big as the window allows, is the panel's "All settings"
  // button. Before the Account row below: the panel holds its second copy.
  //
  // The angle only grows: every press adds --cog-step and nothing resets it, so the cog
  // always turns the same way, whether it is opening or collapsing. The glyph has six
  // teeth, so each step ends on an identical tooth. The CSS transition does the motion.
  boot("initQuickPanel", () => initQuickPanel());

  // Theme choices — a hand pick crossfades: the menu leaves on its own exit first, then the
  // colors fade (UX-COVERUPS.md §6c.2). With a cover, the menu closes under it.
  const themeList = document.querySelector<HTMLElement>("[data-theme-choice]")!.parentElement!;
  const syncCustom = () => {
    themeList.querySelectorAll("[data-custom-theme]").forEach(el => el.remove());
    for (const t of themes) {
      const el = document.createElement("button");
      el.type = "button";
      el.className = "flyout__item";
      el.setAttribute("role", "menuitemradio");
      el.dataset.themeChoice = t.id;
      el.textContent = t.name;
      el.setAttribute("aria-checked", String(document.documentElement.dataset.customTheme === t.id));
      showTheme(el, t.id);
      themeList.append(el);
    }
  };
  syncCustom();
  document.addEventListener("custom-themes-changed", syncCustom);
  themeList.addEventListener("click", e => {
    const id = (e.target as Element).closest<HTMLElement>("[data-theme-choice]")?.dataset.themeChoice;
    if (id) pickLook({ theme: id as ThemeName }, "panel", { close });
  });

  // Skin choices (same pattern as Theme) — the incoming skin's own entrance.
  document.querySelectorAll<HTMLElement>("[data-skin-choice]").forEach((el) => {
    el.addEventListener("click", () => pickLook({ skin: el.dataset.skinChoice as SkinName }, "panel", { close }));
  });
  // The rule chip (RULES.md §9): a bolt while the look schedule shows its look, a hand while
  // your pick holds (a press gives the look back to the schedule).
  boot("ruleChips", () => {
    document.querySelector('.menu__row[data-row="theme"] .menu__label')?.after(ruleChip("key:theme").el);
    document.querySelector('.menu__row[data-row="skin"] .menu__label')?.after(ruleChip("key:skin").el);
  });

  // Keyboard shortcuts (NEXT-VERSION §5): summon a card. Fixed set; ignored while a
  // text field has focus. Rebinding is deferred (FUTURE-SETTINGS).
  const SHORTCUTS = CARD_KEYS; // one list, shared with the bar's own handler (compass.ts)
  // Play/Pause on Space (spacePlayPause, COMPASS.md §5): in the capture phase, so a focused
  // button, row, switch or list (list-keys.ts) never sees the key. A text field and the
  // Compass keep it. A held Space does not toggle again.
  document.addEventListener(
    "keydown",
    (e) => {
      if (e.key !== " " || e.ctrlKey || e.altKey || e.metaKey || !effective("spacePlayPause")) return;
      if ((e.target as HTMLElement | null)?.closest("input, textarea, select, [contenteditable]") || compassOpen()) return;
      e.preventDefault();
      e.stopPropagation();
      if (!e.repeat) void playPause("space").catch((err) => console.error("[keys] space", err));
    },
    true,
  );
  document.addEventListener("keydown", (e) => {
    const target = e.target as HTMLElement | null;
    const inField = !!target?.closest("input, textarea, [contenteditable]");
    // Space plays or pauses when nothing that takes Space has the focus (COMPASS.md §5): a
    // button, a slider, a text field and a row that is a button keep the key for themselves.
    if (e.key === " " && !e.ctrlKey && !e.altKey && !e.metaKey && !inField && !compassOpen()) {
      const takes = target?.closest("button, a, [role='button'], [role='slider'], [role='switch'], [role='menuitem'], [role='menuitemradio'], [tabindex]");
      if (takes && takes !== document.body && !takes.hasAttribute("data-list-keys")) return; // a list's box is a tab stop, not a control
      e.preventDefault();
      void playPause("space").catch((err) => console.error("[keys] space", err));
      return;
    }
    if (!e.ctrlKey || e.altKey || e.shiftKey || e.metaKey) return;
    if (inField) return;
    const id = SHORTCUTS[e.key.toLowerCase()];
    if (!id) return;
    e.preventDefault();
    requestCard(id);
  });

  // Surface choices (same pattern). A deliberate pick also pins a tray-popped window
  // (it stops hiding on blur) — the user has made it theirs. The "Mini | Player" halves also
  // name mini's view.
  document.querySelectorAll<HTMLElement>("[data-surface-choice]").forEach((el) => {
    el.addEventListener("click", () => {
      void applySurface(el.dataset.surfaceChoice as SurfaceName, el.dataset.miniChoice as MiniView | undefined);
      invoke("tray_pin_main").catch(() => {});
      close();
    });
  });

  // Tray left-click (TRAY.md §1): go mini (the view "Tray icon opens" names), then let Rust
  // anchor + show the window at the click. Order matters — the anchor needs the mini size,
  // so we resize first.
  void listen("tray-pop", () => {
    syncWindowBackground(true); // a pop under the launch cover: the window's own color first (theme.ts)
    applySurface("mini", setting("trayView"), "tray-pop")
      .catch((e) => console.error("[tray] mini", e))
      .then(() => invoke("tray_place_main"))
      .catch((e) => console.error("[tray] place", e));
  });
  // The database stopped accepting writes (DB-HEALTH.md §4). Rust sends this once a
  // session. Silence is the worst outcome here: the app looks fine and remembers nothing.
  void listen("db-unwritable", () => {
    toast({
      kind: "error",
      text: "DeetsMusic can't save right now. Plays, playlists and settings won't be kept until this is fixed. Check the disk has free space, then restart the app.",
      dismissKey: "dbUnwritable",
    });
  });
  // An invite link (`deetsmusic://room?code=…`, ROOMS.md §1). A link can be opened by any
  // page, so nothing joins on its own: the toast asks first, and names the code.
  void listen<string>("room-invite", (event) => {
    const code = event.payload;
    if (!code) return;
    if (inRoom()) {
      toast({ kind: "info", text: "Leave the room you are in before you join another." });
      return;
    }
    toast({
      kind: "info",
      text: `Join listening room ${formatCode(code)}?`,
      sticky: true,
      actions: [{ label: "Join", run: () => void joinRoom(code) }, { label: "Not now" }],
    });
  });

  // Tray menu "Open DeetsMusic": the real app — back to the full surface (midi/max) at
  // its own remembered size; Rust then restores the pre-pop position and pins it.
  void listen("tray-open", () => {
    syncWindowBackground(true);
    applySurface(fullSurface(), undefined, "tray-open")
      .catch((e) => console.error("[tray] full", e))
      .then(() => invoke("tray_place_main"))
      .catch((e) => console.error("[tray] place", e));
  });

  // ── Account (Apple Music — loopback browser auth) ────────────
  // Two copies of the row: the title menu › Account and the quick panel's Apple Music part
  // (QUICK-SETTINGS.md §4). Both are painted and both answer a click, so they cannot differ.
  const acctStatuses = [...document.querySelectorAll<HTMLElement>("[data-acct-status]")];
  const acctBtns = [...document.querySelectorAll<HTMLElement>("[data-acct-btn]")];
  const acctIcons = [...document.querySelectorAll<HTMLElement>("[data-acct-icon]")];

  const ICON_CHECK =
    '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3.2L13 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const ICON_X =
    '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  const ICON_SPINNER = '<span class="account__spinner"></span>';

  type AcctState = "in" | "out" | "loading";
  // `fallback`: the hosted sign-in is waiting in the browser; offer the loopback page
  // under the note (DATA-ARCHITECTURE §2a fork 5 — a Worker outage or a blocked domain).
  const setAccount = (state: AcctState, note?: string, fallback?: () => void) => {
    for (const acctIcon of acctIcons) acctIcon.innerHTML = state === "in" ? ICON_CHECK : state === "out" ? ICON_X : ICON_SPINNER;
    for (const acctBtn of acctBtns) {
      acctBtn.dataset.state = state === "loading" ? acctBtn.dataset.state ?? "out" : state;
      acctBtn.toggleAttribute("disabled", state === "loading");
    }
    for (const acctStatus of acctStatuses) {
      acctStatus.textContent =
        note ?? (state === "in" ? "Connected" : state === "out" ? "Not connected" : "Working…");
      if (fallback) {
        const link = document.createElement("button");
        link.type = "button";
        link.className = "account__link";
        link.textContent = "Browser page didn't load? Use local sign-in";
        link.addEventListener("click", fallback);
        acctStatus.append(link);
      }
    }
  };
  // The row follows Apple health too (apple-health.ts): a token on disk only means the
  // user signed in once, not that Apple still accepts it. An expired sign-in reads as
  // signed out (the button signs in); an Apple-side problem keeps "Connected" and says so.
  let acctTrouble: health.Trouble = "none";
  const paintAccount = async (note?: string) => {
    const hasToken = await isConnected();
    if (!hasToken) return setAccount("out", note);
    if (acctTrouble === "signin") return setAccount("out", note ?? "Sign-in expired");
    const troubleNote =
      acctTrouble === "app" ? "Connected · Apple Music isn't responding" : acctTrouble === "offline" ? "Connected · Offline" : undefined;
    setAccount("in", note ?? troubleNote);
  };
  health.onTrouble((t) => {
    acctTrouble = t;
    void paintAccount();
  });

  // Sign-in failures in plain words, each with the button that helps (TOASTS.md §Apple
  // health). The flyout is usually closed by the time a sign-in ends, so the toast is
  // the visible half; the raw reason stays in the console and the log.
  const signInFailed = (e: unknown) => {
    const retry = [{ label: "Try again", run: () => void signIn() }];
    const code = e instanceof SignInError ? e.code : "other";
    diag.warn("account:signInFailed", { code, reason: e instanceof Error ? e.message : String(e) });
    if (code === "unavailable") health.show("app", true, "signin");
    else if (code === "offline") health.show("offline", true, "signin");
    else if (code === "timeout")
      // A hosted sign-in that never returned (the link was not followed, or the scheme is not
      // registered — DATA-ARCHITECTURE §2a) ends here too, so the local page is offered next to Try again.
      toast({ kind: "error", text: "Sign-in didn't finish in time.", actions: [...retry, { label: "Use local sign-in", run: () => void signIn(true) }] });
    else if (code === "ports") toast({ kind: "warn", text: "Another sign-in page is still open. Close it, then try again.", actions: retry });
    else if (code === "rejected")
      // Apple said Unauthorized: an Apple-side problem gets its own toast; otherwise say it plainly.
      void health.check(true, true, "signin", true).then((r) => {
        if (r.trouble !== "app" && r.trouble !== "offline")
          toast({ kind: "warn", text: "Apple Music didn't accept the sign-in. Try again in a few minutes.", actions: retry });
      });
    else toast({ kind: "warn", text: "Sign-in didn't finish. Try again.", actions: retry });
  };

  // One sign-in at a time owns the row: the fallback link starts a second `connect()`
  // while the first still polls, and both resolve on the same capture. Only the newest
  // paints, resets health, or toasts; the older one returns quietly.
  let signInSeq = 0;
  let signInPending = false;
  /** The longest the sign-in toast waits for the songs: a big library still gets it. */
  const SIGNIN_TOAST_CAP_MS = 30_000;
  const signIn = async (local = false) => {
    const mine = ++signInSeq;
    signInPending = true;
    setAccount("loading", "Continue in your browser, or click again to cancel.", local ? undefined : () => void signIn(true));
    for (const b of acctBtns) b.removeAttribute("disabled"); // the second click cancels (below)
    try {
      await connect(local);
      if (mine !== signInSeq) return;
      signInPending = false;
      noteSignedIn(); // the first playback failure after this gets the subscription hint
      health.reset();
      // Heard before the event below starts the sign-in sync, so its `done` cannot slip by.
      const songsIn = nextSyncEnd(SIGNIN_TOAST_CAP_MS);
      // Step 1 of the first-run walk waits for this (walk.ts): the sign-in finishes in the
      // browser, minutes after the click, so the walk cannot watch the button.
      window.dispatchEvent(new Event("deets:signed-in"));
      await paintAccount();
      // This says the app took the token (`all` tier, TOASTS.md §5). It waits for the songs
      // (2026-10-23, his pick): "Enjoy!" over empty cards promised what was not there yet.
      // Meanwhile the empty Library and Home say how far the sync is.
      void songsIn.then(() => {
        if (mine === signInSeq) toast({ kind: "success", text: "Sign-in complete! Enjoy!" });
      });
    } catch (e) {
      if (mine !== signInSeq) return;
      signInPending = false;
      // The user's own cancel: back to the row as it was, no toast.
      if (e instanceof SignInError && e.message === "cancelled") return void (await paintAccount());
      console.error("[account] sign-in failed", e);
      await paintAccount("Sign-in didn't finish");
      signInFailed(e);
    }
  };
  const cancelPending = async () => {
    signInPending = false;
    try {
      await cancelSignIn();
    } catch (e) {
      console.error("[account] cancel failed", e);
    }
  };

  const signOut = async () => {
    setAccount("loading", "Disconnecting…");
    try {
      await disconnect();
      clearMusicKitSignIn(); // MusicKit's own copy too (no Apple logout call)
      health.reset();
      await paintAccount();
    } catch (e) {
      console.error("[account] sign-out failed", e);
      await paintAccount();
      toast({ kind: "warn", text: "Couldn't sign out. Try again." });
    }
  };

  for (const acctBtn of acctBtns)
    acctBtn.addEventListener("click", async () => {
      if (signInPending) return void cancelPending();
      const signedIn = (await isConnected()) && acctTrouble !== "signin";
      void (signedIn ? signOut() : signIn());
    });
  window.addEventListener("deets:sign-in", () => void signIn()); // the "Sign in" toast button
  boot("paintAccount", () => paintAccount());
  later.push(["initLastfm", () => initLastfm()]); // the flyout's second account (LASTFM.md §4)

  // No developer token at all (a first run offline, or the mint's KILL switch —
  // RELEASE.md §7): Rust logged it at setup and every Apple call will fail with the
  // same text, but the window looks fine. Say so once, at launch (TOASTS.md). Local,
  // zero-cost: the command reads the static the setup step resolved.
  invoke<string>("apple_developer_token").catch((e) => {
    console.warn("[boot] no developer token:", e);
    const noToken = toast({ kind: "error", text: "No connection to Apple Music yet. DeetsMusic will connect when you are back online." });
    // The network came back (2026-09-29): try the mint again (Rust holds a 30 s cooldown),
    // and on success MusicKit configures with the new token — no restart. The toast goes,
    // the launch sync that failed without the token runs (track-store.ts), and the player
    // warms up as it would have at launch.
    const retry = () => {
      diag.log("boot:devTokenRetry");
      invoke<boolean>("apple_developer_token_retry")
        .then((ok) => {
          if (!ok) return; // inside the cooldown: the next `online` tries again
          window.removeEventListener("online", retry);
          noToken.dismiss();
          diag.log("boot:devTokenLate");
          window.dispatchEvent(new Event("deets:dev-token-ready"));
          warmPlayer();
        })
        .catch((err) => diag.warn("boot:devTokenRetryFailed", { err: String(err) }));
    };
    window.addEventListener("online", retry);
  });

  // Remote notice (support.md): the Worker's CONFIG `notice` rides the /token response,
  // so an outage message reaches installs without a release. It refreshes when the token
  // does (about weekly). Shown once per distinct text; "Don't show again" silences that text.
  // `noticeUrl` (optional, https only) adds an Open button: the lost-updater-key runbook
  // (RELEASE.md §6.6) points every install at a hand download this way.
  invoke<{ notice?: unknown; noticeUrl?: unknown }>("apple_remote_config")
    .then((cfg) => {
      const text = typeof cfg?.notice === "string" ? cfg.notice.trim() : "";
      if (!text) return;
      let h = 5381;
      for (const ch of text) h = (h * 33 + ch.charCodeAt(0)) >>> 0;
      const link = typeof cfg?.noticeUrl === "string" && cfg.noticeUrl.startsWith("https://") ? cfg.noticeUrl : "";
      toast({
        kind: "info",
        text,
        dismissKey: `deets.notice.remote.${h.toString(36)}`,
        actions: link ? [{ label: "Open", run: () => void openUrl(link) }] : undefined,
      });
    })
    .catch((e) => console.warn("[boot] remote config:", e));

  // ── Shared library store: one load, read by every card ──
  boot("initTrackStore", () => initTrackStore());
  boot("initFavorites", () => initFavorites()); // the ♥ mirror (favorites.ts) — local, zero Apple calls
  boot("initSuggest", () => initSuggest()); // the Suggest Less marks (suggest.ts, SUGGEST-LESS.md) — local, zero Apple calls
  boot("initPins", () => initPins()); // the pins mirror (pins.ts, PINS.md) — local, zero Apple calls
  boot("initRowOrder", () => initRowOrder()); // the saved row order (row-order.ts, MOVABLE-ROWS.md) — local, one read
  later.push(["initPresence", () => initPresence()]); // Discord Rich Presence (presence.ts, FRIENDS.md §8) — opens nothing until you switch it on
  later.push(["initFriends", () => initFriends()]); // Friends (friends.ts, FRIENDS.md §5) — mints the key, then one socket
                      // per friend. No heartbeat, and nothing you play leaves this PC until
                      // Settings › Sharing says so.
  later.push(["initRoomFriends", () => initRoomFriends()]); // add a room member as a friend (room-friends.ts, FRIENDS.md §18) — listens only
  later.push(["initSotd", () => initSotd()]); // Song of the Day (sotd.ts, DeetsOTD.md) — the picks mirror, the Ask toast
                   // and the posts that were left waiting. Local, zero Apple calls.
  // Last session's song + Up Next + Previous, per Settings › Restore on launch. A throw still
  // gives the launch cover a settled promise, so the window shows.
  const restored = boot("initQueuePersist", () => initQueuePersist()) ?? Promise.resolve();
  later.push(["initUpdater", () => initUpdater()]); // RELEASE.md §6: scheduled checks per Settings › Updates
  later.push(["initUpdatesButton", () => initUpdatesButton()]); // the Max title bar's updates button (docs/features/UpdatesButton.md)
  later.push(["initRewindButton", () => initRewindButton()]); // the Max title bar's Rewind button (docs/features/listening-time.md)
  later.push(["initAppearanceWidget", initAppearanceWidget]);
  later.push(["initNetwork", () => initNetwork()]); // the Max title bar's Network button (docs/features/speedtest.md)
  later.push(["initDonateButton", () => initDonateButton()]); // the Max title bar's Donate button (docs/features/donate.md)
  // Warm MusicKit + the DRM module under the launch cover, as the window shows, so the
  // session's first click pays neither (player.ts warmPlayer; measured ~1 s + ~0.6–1.3 s on the
  // click before this). It waited a fixed 1.5 s after the handler until 2026-09-29.
  window.addEventListener("deets:window-shown", () => boot("warmPlayer", () => warmPlayer()), { once: true });
  // The sound effects' context, once the lift is done (sound.ts startSoundContext; SOUND.md §1a).
  window.addEventListener("deets:boot-done", () => boot("startSoundContext", () => startSoundContext()), { once: true });
  boot("frames", () => frames.init()); // dev-only frame telemetry (frames.ts): scroll / scrub / slide / drag windows

  // The weekly Replay (replay.ts): once per week on/after the chosen day, after the
  // store has had a moment to load so the ranking can resolve titles.
  window.setTimeout(() => void runWeeklyReplay().catch((e) => console.warn("[replay] weekly", e)), 8000);
  // Once per install: the Replays leave the old "Replay" folder for DeetsMusic Lists (replay.ts).
  window.setTimeout(() => void unfileReplays().catch((e) => console.warn("[replay] unfile", e)), 8000);
  // Aditya's replies to the user's reports, as a toast (report-replies.ts).
  boot("initReportReplies", () => initReportReplies());

  // ── Cards + layout: mount Now Playing (anchored top) + the two swappable content slots
  //    from the persisted assignment, and wire each slot's title picker. ──
  releaseRules(); // the check: the cards mount on what the rules decide (surface, output, on top)
  releaseRules = holdRegistry();
  boot("initLayout", () => initLayout());  // The launch cover (boot-cover.ts, UX-COVERUPS.md §6): the window shows once the queue is
  // restored, the library loaded, the window at its size and the `later` parts started; then
  // the cards rise into place.
  let lateDone: () => void = () => {};
  const late = new Promise<void>((r) => (lateDone = r));
  // Each visible card's first screen joins the wait (UX-COVERUPS.md §7.5): the window shows
  // once, complete, and the launch lift is the cards' reveal (reveal.ts holds no body under it).
  const covered = boot("runBootCover", () => (runBootCover(restored, [tracksLoaded(), surfaceSized(), late, ...bootReadiness()]), true));
  // The mosaics last seen on a card's first screen, drawn at idle before that card opens (§7.4 part 3).
  window.addEventListener("deets:boot-done", () => requestIdleCallback(() => boot("warmMosaics", () => warmMosaics()), { timeout: 3000 }), { once: true });
  // No cover (it threw): nothing will hand the window its color, so give it now (theme.ts).
  if (!covered) syncWindowBackground(true);

  // The first-run walk (walk.ts, ONBOARDING.md §4). It waits for the launch cover, because
  // a sprite standing under a control the cover still hides points at nothing. It returns
  // at once unless `onboardingStep` says there is a step left, so this costs a stranger's
  // first launch and nothing else.
  // The grand opening (onboarding.ts) comes first on a brand-new install; the walk waits
  // for its card to close, because the card covers every control the walk points at.
  window.addEventListener("deets:boot-done", () => {
    const opening = boot("initOnboarding", () => initOnboarding()) ?? Promise.resolve();
    void opening.then(() => boot("initWalk", () => initWalk()));
  }, { once: true });
  // Rulez's words (RULES.md §20): playback, window, the value-writing actions. "The app opens"
  // fires once the launch cover is done, so a rule acts on cards you can see.
  later.push(["initRulesPlayback", () => initRulesPlayback()]);
  later.push(["initRulesApp", () => initRulesApp()]);
  later.push(["initRulesFacts", () => initRulesFacts()]); // route 5: the ♥, Diary score, plays, queue, idle, battery, network (RULEZ.md §3)
  later.push(["initRulesFiles", () => initRulesFiles()]); // RULEZ.md §5: your own pictures and sounds in a rule; loads the file list (and the old wallpaper, once)
  later.push(["initRulesWindow", () => initRulesWindow()]); // RULEZ.md §10.1: the window's width and height, one recheck per settled resize
  later.push(["initGpu", () => initGpu()]); // GRAPHICS-FALLBACK.md: the `graphics` fact, the toast, the GPU-process watch
  later.push(["initUsage", () => initUsage()]); // USAGE-COUNTS.md: the notice once, then each report at its own random moment
  later.push(["initAnnouncements", initAnnouncements]);
  window.addEventListener("deets:boot-done", () => boot("emitAppOpen", () => emitAppOpen()), { once: true });

  // ── Volume: the titlebar pill (NEXT-VERSION §20). A level meter when small; on hover it
  //    grows in place into a horizontal slider with the mute speaker and the AirPlay square
  //    at its ends. No flyout. ──
  const volRoot = document.getElementById("vol");
  const volPill = document.getElementById("vol-pill");
  const volMute = document.getElementById("vol-mute");
  if (volRoot && volPill && volMute) boot("volume", () => {
    // Paint a 0..1 level into the fill (the slider's own --slider-fill), the glyph, and ARIA.
    const reflect = (v: number) => {
      slider.setValue(v);
      volPill.setAttribute("aria-valuenow", String(Math.round(Math.max(0, Math.min(1, v)) * 100)));
      volMute.innerHTML = isMuted() || v === 0 ? ICON_MUTE : ICON_VOL;
      volMute.setAttribute("aria-pressed", String(isMuted()));
    };

    // The whole pill is the slider, so the fill (which sweeps under the glyph squares) and
    // the pointer agree. The squares stop their pointerdown so a press on them never scrubs.
    const slider = makeSlider(volPill, {
      axis: "x",
      onDrag: (frac) => { setVolume(frac); reflect(getVolume()); },
      onCommit: (frac) => { setVolume(frac); reflect(getVolume()); },
    });
    const volAirplay = document.getElementById("vol-airplay");
    volMute.addEventListener("pointerdown", (e) => e.stopPropagation());
    volAirplay?.addEventListener("pointerdown", (e) => e.stopPropagation());

    reflect(getVolume()); // seed from the persisted level
    onVolumeChange(() => reflect(getVolume())); // the stage row, tray, agent routes, the sleep fade

    // Shrink volume bar (Settings › Window; default off = the full bar all the time). On, the
    // pill is small and grows the way the menus open: a click toggles it (a click away or
    // Escape shrinks it), or a hover grows it and it shrinks a moment after the pointer
    // leaves. A drag or the open "Play on" panel (portaled to <body>) holds it either way.
    // The grow is timed like a menu (frames.ts).
    const GRACE_MS = 400;
    let shrinkTimer = 0;
    // A thin window forces the small pill whatever the setting says: below 455 px the full
    // bar pushes the window buttons off the right end of the title bar (2026-09-18). Mini and
    // Midi force it too (his call, 2026-10-11): the title bar needs the room to drag the
    // window. So the setting decides Max only.
    let tightMax = false;
    const shrinkMode = () => tightMax || setting("volumeShrink") || isNarrowWindow() || currentSurface() !== "max";
    const hoverMode = () => setting("menuMode") === "hover";
    const isGrown = () => volPill.classList.contains("is-grown");
    const held = () => slider.dragging || volAirplay?.getAttribute("aria-expanded") === "true";
    // The small pill grows left over its neighbors, never pushing the window buttons
    // (WHEEL-VOLUME.md §3b). The title bar buttons and the app title it will cover fade out
    // while it is grown; a button's open panel (a child with its own role) is not touched.
    const under = () => {
      const right = volRoot.getBoundingClientRect().right;
      const grownW = parseFloat(getComputedStyle(volPill).getPropertyValue("--vol-pill-grown-w")) || 0;
      const left = right - grownW;
      return [...document.querySelectorAll<HTMLElement>(".titlebar button, .titlebar .app-title")].filter((el) => {
        if (el.closest(".vol, .lights, .pop, [role=menu], [role=dialog], [role=group]")) return false;
        if (el.getAttribute("aria-expanded") === "true") return false; // its panel is open: keep the trigger it hangs from
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.right > left && r.left < right;
      });
    };
    const coverNeighbors = (on: boolean) => {
      for (const el of document.querySelectorAll<HTMLElement>("[data-vol-under=on]")) el.dataset.volUnder = "off";
      if (on) for (const el of under()) el.dataset.volUnder = "on";
    };
    const grow = () => {
      window.clearTimeout(shrinkTimer);
      if (!shrinkMode() || isGrown()) return;
      frames.during("menu", 300, "volume");
      coverNeighbors(true);
      volPill.classList.add("is-grown");
    };
    const shrinkNow = () => {
      window.clearTimeout(shrinkTimer);
      volPill.classList.remove("is-grown");
      coverNeighbors(false);
    };
    const shrinkSoon = () => {
      window.clearTimeout(shrinkTimer);
      if (!isGrown()) return;
      shrinkTimer = window.setTimeout(() => {
        if (held() || volRoot.matches(":hover") || volPill.matches(":focus-within")) return shrinkSoon();
        shrinkNow();
      }, GRACE_MS);
    };
    const applyShrink = () => {
      volRoot.classList.toggle("vol--shrink", shrinkMode());
      if (!shrinkMode()) shrinkNow();
    };
    // In Max, make room for the window buttons. Measure the full name even in
    // DM mode and the volume slot independently of its grow animation.
    const bar = volRoot.closest<HTMLElement>(".titlebar")!;
    const fullName = bar.querySelector<HTMLElement>(".app-title__full")!;
    const initials = bar.querySelector<HTMLElement>(".app-title__short")!;
    const spacer = bar.querySelector<HTMLElement>(".drag-region")!;
    const right = volRoot.parentElement!;
    const fitTitle = () => {
      let short = false;
      tightMax = false;
      if (currentSurface() === "max") {
        const style = getComputedStyle(bar);
        const extra = initials.offsetWidth ? fullName.offsetWidth - initials.offsetWidth : 0;
        const fixed = spacer.offsetLeft + extra + right.offsetWidth - volRoot.offsetWidth
          + parseFloat(style.paddingRight);
        const room = bar.clientWidth - fixed;
        tightMax = room < parseFloat(style.getPropertyValue("--vol-pill-grown-w"));
        short = room < parseFloat(style.getPropertyValue("--vol-pill-w"));
      }
      bar.classList.toggle("is-short-title", short);
      applyShrink();
    };
    const titleSize = new ResizeObserver(fitTitle);
    for (const el of [bar, fullName, right]) titleSize.observe(el);
    fitTitle();
    onNarrowChange(() => applyShrink()); // the window crossed the thin edge, either way
    onSurfaceChange(fitTitle);
    onSettingsChange((k) => {
      if (k === "volumeShrink") applyShrink();
      if (k === "menuMode" && !hoverMode()) shrinkSoon();
    });
    // Click mode: a press on the SMALL pill grows it and does not scrub (capture runs before
    // the slider's own pointerdown at the target). Hover mode: the pointer grows it.
    volPill.addEventListener("pointerdown", (e) => {
      if (!shrinkMode() || isGrown()) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      grow();
    }, { capture: true });
    volRoot.addEventListener("pointerenter", () => { if (hoverMode()) grow(); });
    volRoot.addEventListener("pointerleave", () => { if (hoverMode()) shrinkSoon(); });
    volPill.addEventListener("focusin", grow);
    volPill.addEventListener("focusout", shrinkSoon);
    document.addEventListener("pointerdown", (e) => {
      if (!isGrown() || hoverMode() || held()) return;
      const t = e.target as Node | null;
      if (t && volRoot.contains(t)) return;
      shrinkNow();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && isGrown() && !held()) shrinkNow();
    });

    // The arrow keys step the level by 5 %; the wheel does too, by its own rule (wheel-volume.ts:
    // the scroll added up per notch, a trackpad's rise capped). Both step from the user's own
    // level, not a wind-down's.
    const step = (dir: number) => {
      setVolume(Math.max(0, Math.min(1, getLevel() + dir * 0.05)));
      reflect(getVolume());
    };
    wireWheelVolume(volPill, "pill");
    // The wheel grows the small pill while it turns, when no other volume bar is on screen
    // (his call, 2026-10-27; WHEEL-VOLUME.md §3a): Mini and Midi without the stage volume row.
    // It shrinks on the pill's own grace after the last wheel event.
    onWheelVolume(() => {
      if (!shrinkMode()) return;
      const other = [...document.querySelectorAll<HTMLElement>(".np__vol")].some((el) => el.checkVisibility());
      if (other) return;
      grow();
      shrinkSoon();
    });
    volPill.addEventListener("keydown", (e) => {
      if (e.target !== volPill) return; // the mute or AirPlay square has its own keys
      if (e.key === "ArrowUp" || e.key === "ArrowRight") step(1);
      else if (e.key === "ArrowDown" || e.key === "ArrowLeft") step(-1);
      else if (e.key.toLowerCase() === "m") toggleMute();
      else return;
      e.preventDefault();
      reflect(getVolume());
    });

    if (volAirplay) boot("mountAirplay", () => mountAirplay(volAirplay));
    boot("initAirplay", () => initAirplay());

    volMute.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleMute();
      reflect(getVolume());
    });
  });

  // ── Sleep timer (NEXT-VERSION §17): the alarm clock left of the pill ──
  later.push(["initSoundPanel", () => initSoundPanel()]); // the title bar's Sound item (SOUND.md §2.3)
  later.push(["initSleep", () => initSleep()]);
  later.push(["initRoomPanel", () => initRoomPanel()]); // the title bar's Room item (ROOMS.md §1)
  later.push(["initTitleWeb", () => initTitleWeb()]); // the title bar's Web item (PLAYLIST-WEB.md §1a)
  // The copy editor's pencil (COPY-EDIT.md): dev only, so the release bundle drops the import.
  if (import.meta.env.DEV) later.push(["initCopyEdit", () => void import("./copy-edit").then((m) => m.initCopyEdit())]);
  later.push(["initCompass", () => initCompass()]); // Ctrl+Space's bar (COMPASS.md); after the Sound and Sleep panels it can open
  later.push(["initPlaylistExpiry", () => initPlaylistExpiry()]); // temporary web playlists (PLAYLIST-WEB.md §10)
  later.push(["initPlaylistRefresh", () => initPlaylistRefresh()]); // how often a mirrored Apple playlist re-reads its songs (PLAYLIST-REFRESH.md)
  later.push(["initFilters", () => initFilters()]); // saved filters and Rulez Playlists: Live, Daily, Weekly (features/filter-rules.md)

  // The skins' scrubber motion (UI-ARCHITECTURE §3 SCRUBBERS) runs only while music plays:
  // one attribute on <html>, so the CSS loops never tick over a paused player.
  boot("playingAttr", () =>
    onPlayerState((s) => {
      document.documentElement.dataset.playing = s.playing ? "on" : "off";
    }),
  );
  releaseRules(); // the critical path's check; `runLater` holds the registry again for its parts
  launchMark("handler:end");
  void runLater().finally(lateDone);
});
