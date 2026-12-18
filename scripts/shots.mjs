// `node scripts/shots.mjs` — take the pictures of each feature from the web demo
// (docs/guide/SHOTS.md). It reads docs/guide/shots.json, starts the demo and headless Chrome for Testing
// on free ports, and saves each shot in each look to shots/<version>/, with a manifest and a
// contact sheet (index.html) to review the run.
//
//   node scripts/shots.mjs                          every shot, every look (F1)
//   node scripts/shots.mjs --only compass-open      one shot (repeat --only, or a comma list)
//   node scripts/shots.mjs --look lilac-press       one look, `theme-skin` (a comma list works)
//
// For debugging (SHOTS.md §5b):
//   --list <file>   another shot list: docs/guide/motion.json (the motion set), or a scratch list for one bug
//   --out <dir>     write there (default shots/[<list name>/]<version>[-slow<n>]/)
//   --slow <n>      CSS and Web Animations run n times slower (the clip plays slow too)
//   --raw           keep every real frame of a clip in <id>.<look>.raw/
//   --scratch <name>  the scratchpad: run shots/scratch/<name>.json into shots/scratch/<name>/;
//                   a new name writes a starter list to edit (SHOTS.md §5d)
// And on any clip step, `"frames": N` keeps the next N real paints after it.
//
// To compare (SHOTS.md §5f):
//   --tag <name>    write to <out>-<name> (`--tag now` = a timestamp), so a rerun keeps the old one
//   --vs "<spec>"   run each shot again with a change, beside the run as is (repeat for C, D…);
//                   a spec is `--token=value` or `settingKey=value`, several joined with ";"
//   --set "<spec>"  the same change on every run (the base of a comparison)
//   --repeat <n>    each shot n times; the log gives the median of each frames line and curve
//   --noise <pct>   the CPU load a shot waits for before it starts (default 35); over it, the
//                   row is marked noisy
//
// The loading set (docs/guide/LOADING-SET.md, SHOTS.md §5j):
//   --latency <p>   p50 | p90 | max: a demo shot waits the owner's real round trip per command
//                   and holds each Apple cover for a time drawn from his misses
//                   (docs/guide/latency.json); off (default) = the demo answers at once
//   --cold          the HTTP cache off for each demo shot (a first load after install)
// A step with "region" and "frames" also reports its pops (frames that change over 8 % of the
// region's whole change at once) and its settled time (the last command end, cover load or mosaic).
//
// Headless: use a temporary Chrome for Testing profile, separate from the owner's browser.
// No Apple API call: the demo
// refuses every cross-origin request (WEB-DEMO.md §9.4). Apple's covers and previews do load (images and audio, §15).
//
// Steps 2–3 of SHOTS.md §10: pictures and clips from the demo. A clip is an MP4, a poster and
// a frame strip (one PNG of the motion, for a review by eye).
//
// `"source": "dev"` (2026-10-17, UX-COVERUPS.md §7.13): the shot runs on the RUNNING dev app
// (`npm run dev:app`; `--second` for the second one), on the owner's real library. Nothing is
// seeded or changed; see `shootDev`. A `clearCache` step empties its HTTP cache. Every clip step
// also reports the pictures it brought (`loads`: ready at once, late, out of reading order,
// made again), from the recorder's insert and load records.

import { spawn, execFileSync } from "node:child_process";
import { appendFileSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { cpus, tmpdir } from "node:os";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { readStep } from "./readability.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log("[shots]", ...a);

// ── the arguments ────────────────────────────────────────────────────────────

const argv = process.argv.slice(2);
const listArg = (flag) =>
  argv.flatMap((a, i) => (argv[i - 1] === flag ? a.split(",") : [])).map((s) => s.trim()).filter(Boolean);
const only = new Set(listArg("--only"));
const lookFilter = new Set(listArg("--look"));
const oneArg = (flag) => (argv.includes(flag) ? argv[argv.indexOf(flag) + 1] : undefined);
const slow = Number(oneArg("--slow") ?? 1);
if (!(slow >= 1)) throw new Error("[shots] --slow takes a number of 1 or more");
const raw = argv.includes("--raw");
const repeat = Math.max(1, Number(oneArg("--repeat") ?? 1) | 0);
const noiseLimit = Number(oneArg("--noise") ?? 35);
const tagArg = oneArg("--tag");
const tag = tagArg === "now" ? new Date().toISOString().slice(0, 19).replace(/[-:]/g, "").replace("T", "-") : tagArg;
if (tag !== undefined && !/^[a-z0-9][a-z0-9-]*$/i.test(tag)) throw new Error("[shots] --tag takes a plain name: letters, digits, dashes (or `now`)");

// The loading set (docs/guide/LOADING-SET.md §3.3–§3.4): the owner's waits, replayed in the demo.
// `--latency p50|p90|max` makes each command wait its value from docs/guide/latency.json (the
// first call of a page life its cold value, later calls the warm one) and holds each Apple cover
// for a time drawn from his cover misses. `off` (the default) is the demo as it always was.
// `--cold` turns the HTTP cache off for the shot, as on a first load after install.
const latencyMode = oneArg("--latency") ?? "off";
if (!["off", "p50", "p90", "max"].includes(latencyMode)) throw new Error("[shots] --latency takes p50, p90, max or off");
const coldCache = argv.includes("--cold");
const LATENCY_FILE = join(root, "docs", "guide", "latency.json");
/** The profile cut to one cold and one warm value per command, and the cover deciles. */
function latencyReplay() {
  if (latencyMode === "off") return null;
  if (!existsSync(LATENCY_FILE)) throw new Error("[shots] --latency needs docs/guide/latency.json: run `npm run latency:profile` first");
  const p = JSON.parse(readFileSync(LATENCY_FILE, "utf8"));
  const commands = {};
  for (const [cmd, c] of Object.entries(p.commands ?? {})) commands[cmd] = { cold: c.cold?.[latencyMode], warm: c.warm?.[latencyMode] };
  return { mode: latencyMode, commands, deciles: p.art?.deciles ?? null, hitShare: p.art?.hitShare ?? null, from: p.from, to: p.to, version: p.version };
}
const REPLAY = latencyReplay();
/** A seeded draw in [0, 1) for one key: the same shot, run and cover give the same wait. */
function seeded(key) {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  h ^= h >>> 13;
  h = Math.imul(h, 0x5bd1e995);
  return ((h ^ (h >>> 15)) >>> 0) / 2 ** 32;
}
/** A cover's hold: a point between two deciles of his misses, picked by the seeded draw. */
function coverHold(deciles, u) {
  if (!deciles?.length) return 0;
  const pts = [deciles[0], ...deciles]; // below p10 the profile has no point: hold at p10
  const x = u * deciles.length;
  const k = Math.min(deciles.length - 1, Math.floor(x));
  return Math.round(pts[k] + (pts[k + 1] - pts[k]) * (x - k));
}

/** A change for `--set` / `--vs`: `--token=value` sets a CSS custom property on <html> (it beats
 *  every theme and skin rule); any other key is a setting (the value read as JSON, else text). */
function parseSpec(spec) {
  const tokens = {};
  const settings = {};
  for (const part of spec.split(";").map((s) => s.trim()).filter(Boolean)) {
    const eq = part.indexOf("=");
    if (eq < 1) throw new Error(`[shots] "${part}" is not key=value`);
    const k = part.slice(0, eq).trim();
    const v = part.slice(eq + 1).trim();
    if (k.startsWith("--")) tokens[k] = v;
    else {
      try {
        settings[k] = JSON.parse(v);
      } catch {
        settings[k] = v;
      }
    }
  }
  return { tokens, settings };
}
const allArgs = (flag) => argv.flatMap((a, i) => (argv[i - 1] === flag ? [a] : []));
const setSpec = parseSpec(allArgs("--set").join(";"));
const vsSpecs = allArgs("--vs");
/** The runs of each shot: one as is, or A (as is) plus B, C… for each --vs. */
const VARIANTS = [
  { label: vsSpecs.length ? "A" : "", desc: allArgs("--set").join("; ") || "as is", ...setSpec },
  ...vsSpecs.map((spec, i) => {
    const v = parseSpec(spec);
    return { label: String.fromCharCode(66 + i), desc: spec, tokens: { ...setSpec.tokens, ...v.tokens }, settings: { ...setSpec.settings, ...v.settings } };
  }),
];

// ── staleness (his ask, 2026-10-17): when each shot was made, from what, and when it was read ──
// Every taken shot gets `<base>.meta.json` beside its files: `made` (the time, the app version,
// the commit and branch, whether src/ had changes not committed, the list and the flags) and
// `accessed` (each recorded read). A read is recorded by `--seen <file or folder>` (Claude runs it
// when it reads a strip; nothing on disk can tell a look in Explorer from a virus scan, so the
// file times are not used). `--stale` lists every shot under shots/ with its age, the src commits
// since it was made, and its last read, oldest first.
const SHOTS_ROOT = join(root, "shots");
const git = (...a) => {
  try {
    return execFileSync("git", a, { cwd: root, stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
  } catch {
    return "";
  }
};
const SRC_PATHS = ["src", "src-tauri/src", "demo", "web", "index.html"];
function madeInfo() {
  return {
    commit: git("rev-parse", "--short", "HEAD") || undefined,
    branch: git("rev-parse", "--abbrev-ref", "HEAD") || undefined,
    dirty: git("status", "--porcelain", "--", ...SRC_PATHS).length > 0,
  };
}
function metaFiles(dir) {
  const out = [];
  const walk = (d) => {
    let entries = [];
    try {
      entries = readdirSync(d, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      const p = join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name.endsWith(".meta.json")) out.push(p);
    }
  };
  walk(dir);
  return out;
}
const relPath = (p) => relative(root, p).replaceAll("\\", "/");
if (argv.includes("--seen")) {
  // Record a read: of one shot (any of its files) or of every shot in a folder.
  const target = resolve(oneArg("--seen"));
  const by = oneArg("--by") ?? "claude";
  const metas = existsSync(target) && statSync(target).isDirectory()
    ? metaFiles(target)
    : metaFiles(dirname(target)).filter((m) => basename(target).startsWith(basename(m, ".meta.json") + "."));
  if (!metas.length) {
    console.error(`[shots] no shot found for ${target}`);
    process.exit(1);
  }
  const at = new Date().toISOString();
  for (const m of metas) {
    const meta = JSON.parse(readFileSync(m, "utf8"));
    meta.accessed = [...(meta.accessed ?? []), { at, by }].slice(-20);
    writeFileSync(m, JSON.stringify(meta, null, 2));
  }
  console.log(`[shots] read recorded on ${metas.length} shot(s) by ${by}`);
  process.exit(0);
}
if (argv.includes("--stale")) {
  const rows = metaFiles(SHOTS_ROOT).map((m) => {
    const meta = JSON.parse(readFileSync(m, "utf8"));
    const since = meta.made?.commit ? Number(git("rev-list", "--count", `${meta.made.commit}..HEAD`, "--", ...SRC_PATHS) || NaN) : NaN;
    const last = meta.accessed?.at(-1);
    return { m, meta, since, last };
  });
  rows.sort((a, b) => String(a.meta.made?.at).localeCompare(String(b.meta.made?.at)));
  const day = (iso) => (iso ? iso.slice(0, 16).replace("T", " ") : "never");
  for (const { m, meta, since, last } of rows) {
    const src = Number.isNaN(since) ? "src ?" : since ? `${since} src commit(s) since` : "src current";
    console.log(`${day(meta.made?.at)} · ${meta.made?.version ?? "?"} @ ${meta.made?.commit ?? "?"}${meta.made?.dirty ? "+changes" : ""} · ${src} · read ${day(last?.at)}${last ? ` (${last.by})` : ""} · ${relPath(m).replace(/\.meta\.json$/, "")}`);
  }
  console.log(`[shots] ${rows.length} shot(s) with metadata under shots/`);
  process.exit(0);
}

// The scratchpad (SHOTS.md §5d): `--scratch <name>` runs shots/scratch/<name>.json into
// shots/scratch/<name>/ (gitignored, like all of shots/). A name with no list gets a starter
// list and the run stops, so the first command of a debug session makes the file to edit.
const scratch = oneArg("--scratch");
if (scratch !== undefined && !/^[a-z0-9][a-z0-9-]*$/i.test(scratch)) throw new Error("[shots] --scratch takes a plain name: letters, digits, dashes");
const scratchDir = join(root, "shots", "scratch");
const listFile = scratch
  ? join(scratchDir, `${scratch}.json`)
  : oneArg("--list")
    ? resolve(oneArg("--list"))
    : join(root, "docs", "guide", "shots.json");
if (scratch && !existsSync(listFile)) {
  mkdirSync(scratchDir, { recursive: true });
  writeFileSync(listFile, JSON.stringify(starter(scratch), null, 2) + "\n");
  console.log(`[shots] new scratch list: ${listFile}\n[shots] edit its steps, then run the same command again.`);
  process.exit(0);
}

/** A new scratch list: one clip that shows every debug tool once. `help` is for the reader;
 *  the runner ignores it. */
function starter(name) {
  return {
    help: [
      "A scratch list for one bug (SHOTS.md §5d). Run: node scripts/shots.mjs --scratch " + name,
      "Steps: click, rightclick, hover, key ('Ctrl+Space'), type, paste, wait (ms or a selector), drag {from,to}, wheel (+dy, times), resize [w,h] (+over, steps), reload, clearCache, eval, probe (+expect: the assertion), invoke ({cmd: {delay, fail, patch}} or 'reset'; calls counted in window.__shotsInvoke.calls), reducedMotion (true|false), network ('offline', 'slow', 'online'), snap, read (+scroll: the readability check, docs/ops/checks/README.md §2b).",
      "Dev source (\"source\": \"dev\", the running dev app): looks, size and settings are set for the shot and put back after it. Never click a text field there: set it by eval (DESK-TESTS.md §6.2).",
      "On any step: \"frames\": N keeps the next N real paints after it (a folder + a labeled PNG with marks, stalls and the change curve); \"region\": selector measures the curve in that box; \"strip\": true starts the strip there.",
      "Shot keys: size (mini, player, midi, max), seconds, prepare (steps before the recording), window (follow the app's set_size), settings, storage (raw localStorage keys, e.g. a DevTools flag), strip {fps, seconds, cols, width}.",
      "Flags: --slow 4 (CSS motion 4x slower), --raw (keep every real frame), --look theme-skin, --tag name (a folder of its own), --vs \"--token=value\" (a second run beside the first), --set, --repeat n (medians), --noise pct.",
      "Read: the log's frames and change lines, then <id>.<look>.console.txt, then the step's frames PNG (and <id>.<look>.s<n>.vs.png with --vs).",
    ],
    looks: [{ theme: "moonlight", skin: "glass" }],
    shots: [
      {
        id: name,
        kind: "clip",
        source: "demo",
        size: "midi",
        seconds: 2.5,
        prepare: [],
        steps: [
          { probe: "document.querySelector('.np__title')?.textContent" },
          { click: "[data-slot=\"left\"] .panel__title", frames: 12 },
          { wait: 800 },
          { snap: "open" },
          { key: "Escape", frames: 8 },
        ],
      },
    ],
  };
}

// ── what to shoot ────────────────────────────────────────────────────────────

const version = JSON.parse(readFileSync(join(root, "package.json"), "utf8")).version;
const list = JSON.parse(readFileSync(listFile, "utf8"));

/** The looks, read from the source so a new theme or skin joins the run by itself. */
function unionOf(file, type) {
  const src = readFileSync(join(root, "src", file), "utf8");
  const m = new RegExp(`export type ${type} = ([^;]+);`).exec(src);
  if (!m) throw new Error(`[shots] no \`${type}\` in src/${file}`);
  return [...m[1].matchAll(/"([a-z-]+)"/g)].map((x) => x[1]);
}
const THEMES = unionOf("look-ids.ts", "ThemeName");
const SKINS = unionOf("look-ids.ts", "SkinName");
const ALL_LOOKS = THEMES.flatMap((theme) => SKINS.map((skin) => ({ theme, skin })));
const lookId = (l) => `${l.theme}-${l.skin}`;

/** The window sizes (surface.ts MIN_SIZES and WEB-DEMO.md §9.6). */
const SIZES = {
  mini: { w: 385, h: 550, surface: "mini", miniView: "cards" },
  player: { w: 405, h: 675, surface: "mini", miniView: "player" },
  midi: { w: 495, h: 670, surface: "midi" },
  max: { w: 1100, h: 950, surface: "max" },
};

// ── free ports (never one fixed port: several Deets* apps run at once) ──────

function portFree(port) {
  return new Promise((resolve) => {
    const s = createServer();
    s.once("error", () => resolve(false));
    s.once("listening", () => s.close(() => resolve(true)));
    s.listen(port, "127.0.0.1");
  });
}
async function freePort(from) {
  for (let p = from; p < from + 200; p++) if (await portFree(p)) return p;
  throw new Error(`[shots] no free port from ${from}`);
}

// ── the processes ────────────────────────────────────────────────────────────

const children = [];
let profileDir = "";
function cleanup() {
  for (const child of children) {
    try {
      // Chrome and Vite both start child processes; /T takes the whole tree.
      execFileSync("taskkill", ["/PID", String(child.pid), "/T", "/F"], { stdio: "ignore" });
    } catch {
      /* already gone */
    }
  }
  children.length = 0;
  if (profileDir) {
    for (let i = 0; i < 5; i++) {
      try {
        rmSync(profileDir, { recursive: true, force: true });
        break;
      } catch {
        /* Chrome still holds a file for a moment */
      }
    }
  }
}
process.on("SIGINT", () => {
  cleanup();
  process.exit(130);
});

async function startDemo() {
  const port = await freePort(1430);
  const vite = join(root, "node_modules", "vite", "bin", "vite.js");
  const config = process.env.SHOTS_SCENE_SEED ? "docs/ops/checks/scene-demo.config.mjs" : "vite.demo.config.ts";
  const child = spawn(process.execPath, [vite, "--config", config, "--port", String(port), "--strictPort", "--host", "127.0.0.1"], {
    cwd: root,
    stdio: "ignore",
  });
  children.push(child);
  const url = `http://127.0.0.1:${port}/`;
  for (let i = 0; i < 120; i++) {
    try {
      if ((await fetch(url)).ok) return url;
    } catch {
      /* not up yet */
    }
    await sleep(500);
  }
  throw new Error("[shots] the demo did not start in 60 s");
}

// Never fall back to Edge. On Windows a fresh headless Edge profile started OneAuth
// and prompted for the owner's Windows Hello PIN on every run (2026-12-16).
// The demo needs no Microsoft account. Keep its test browser local to this checkout.
const CHROME = join(root, "shots", "browser", "chrome-win64", "chrome.exe");

async function startBrowser() {
  if (!existsSync(CHROME)) throw new Error("[shots] Missing Chrome for Testing. Extract the stable win64 chrome archive into shots/browser/ (docs/guide/SHOTS.md §2).");
  const port = await freePort(9300);
  profileDir = mkdtempSync(join(tmpdir(), "deets-shots-"));
  const child = spawn(CHROME, [
    "--headless=new",
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profileDir}`,
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-extensions",
    "--mute-audio",
    "--hide-scrollbars",
    "about:blank",
  ], { stdio: "ignore", windowsHide: true });
  children.push(child);
  let launchError;
  child.once("error", (error) => { launchError = error; });
  for (let i = 0; i < 60; i++) {
    if (launchError) throw launchError;
    if (child.exitCode !== null) throw new Error("[shots] Chrome for Testing exited with code " + child.exitCode);
    try {
      const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const page = targets.find((t) => t.type === "page");
      if (page) return page.webSocketDebuggerUrl;
    } catch {
      /* not up yet */
    }
    await sleep(250);
  }
  throw new Error("[shots] Chrome for Testing did not answer in 15 s");
}

// ── a small CDP client ───────────────────────────────────────────────────────

function cdp(wsUrl) {
  const ws = new WebSocket(wsUrl);
  let id = 0;
  const pending = new Map();
  const waiters = [];
  const listeners = new Map();
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.method) for (const fn of listeners.get(msg.method) ?? []) fn(msg.params);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(`${msg.error.message} (${msg.error.code})`));
      else resolve(msg.result);
      return;
    }
    for (const w of [...waiters]) {
      if (w.method === msg.method) {
        waiters.splice(waiters.indexOf(w), 1);
        w.resolve(msg.params);
      }
    }
  };
  const ready = new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = () => reject(new Error("[shots] CDP socket error"));
  });
  return {
    ready,
    send(method, params = {}) {
      return new Promise((resolve, reject) => {
        const n = ++id;
        pending.set(n, { resolve, reject });
        ws.send(JSON.stringify({ id: n, method, params }));
      });
    },
    once(method, ms = 30_000) {
      return new Promise((resolve, reject) => {
        const w = { method, resolve };
        waiters.push(w);
        setTimeout(() => {
          const i = waiters.indexOf(w);
          if (i >= 0) {
            waiters.splice(i, 1);
            reject(new Error(`[shots] no ${method} in ${ms} ms`));
          }
        }, ms);
      });
    },
    /** Every event of one kind until the returned function is called. */
    on(method, fn) {
      if (!listeners.has(method)) listeners.set(method, new Set());
      listeners.get(method).add(fn);
      return () => listeners.get(method).delete(fn);
    },
    close: () => ws.close(),
  };
}

// ── the dev app (SHOTS.md §4: the owner's real library) ─────────────────────

/** The running dev app's main window, as a CDP websocket URL. dev-app.mjs puts the port in the
 *  generated config, as webview-eval.mjs reads it; `--second` takes the second dev app. */
async function devTarget(tray = false) {
  const second = argv.includes("--second");
  let gen;
  try {
    gen = JSON.parse(readFileSync(join(root, "src-tauri", second ? ".tauri.dev2.gen.json" : ".tauri.dev.gen.json"), "utf8"));
  } catch {
    throw new Error("no generated dev config: start the app with `npm run dev:app`");
  }
  const args = gen.app.windows.find((w) => w.label === "main")?.additionalBrowserArgs ?? "";
  const port = /--remote-debugging-port=(\d+)/.exec(args)?.[1];
  if (!port) throw new Error("the dev config has no CDP port: restart `npm run dev:app`");
  let targets;
  try {
    targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  } catch {
    throw new Error(`nothing answers on CDP port ${port}: is the dev app running?`);
  }
  const page = targets.find((t) => t.type === "page" && t.url.startsWith(gen.build.devUrl) && t.url.includes("tray.html") === tray);
  if (!page) throw new Error(`no ${tray ? "tray" : "main-window"} page among ${targets.length} target(s)`);
  return { url: page.webSocketDebuggerUrl, port };
}

/**
 * One shot on the running dev app (UX-COVERUPS.md §7.13). Nothing is seeded: no store wipe, no
 * `--vs`. A shot may ask for a look (`looks`), a surface (`size`: mini, player, midi, max) and
 * `settings`; they are set through the app's own store and surface pick (`window.__store`,
 * `window.__surface`, dev builds only) and PUT BACK after the shot, whatever happened in it
 * (DESK-TESTS.md §6, his ask 2026-10-17: the dev app, not the demo). The page is not reloaded
 * unless the list has a `reload` step. The recorder goes in now and on any reload, and stays
 * passive between shots. The window must be on screen: WebView2 paints nothing when minimized.
 */
async function shootDev(page, shot, outDir, variant, look = DEV_LOOK) {
  if (shot.secondOnly && !argv.includes("--second")) throw new Error("this shot needs the isolated --second app");
  if (Object.keys(variant.tokens ?? {}).length || Object.keys(variant.settings ?? {}).length)
    throw new Error("the dev source takes no --vs or --set: a shot's own `looks`, `size` and `settings` are put back after it; a token is not");
  const base = `${shot.id}.${lookId(look)}${variant.label ? `.${variant.label}` : ""}`;
  Object.assign(journal, { t0: Date.now(), lines: [], errors: 0, fails: [], base, outDir, look: lookId(look), variant: variant.label || undefined, change: undefined });
  const install = `(() => { ${RECORDER} })();`;
  // A probe can sample the launch event before Page.reload returns.
  const preload = shot.preload ? `\n(() => { ${shot.preload} })();` : "";
  const { identifier } = await page.send("Page.addScriptToEvaluateOnNewDocument", { source: install + preload });
  let undo = null;
  try {
    undo = await devState(page, shot, look);
    await evaluate(page, `window.__shotsRec ? true : (${install.slice(0, -1)}, true)`);
    const size = await evaluate(page, "({ w: innerWidth, h: innerHeight, visible: document.visibilityState })");
    Object.assign(win, { w: size.w, h: size.h, follow: false, dev: true });
    note("window", `dev app ${size.w}×${size.h} css px, ${size.visible}`);
    if (size.visible !== "visible") throw new Error("the dev app's window is hidden or minimized: it paints no frames");
    if (slow !== 1) await page.send("Animation.setPlaybackRate", { playbackRate: 1 / slow });
    let out;
    if (shot.kind === "clip") out = await record(page, shot, base, outDir);
    else {
      for (const step of shot.steps ?? []) {
        if (!step.tray) await runStep(page, step);
        else {
          const tray = cdp((await devTarget(true)).url);
          try {
            await tray.ready;
            await runStep(tray, step);
          } finally { tray.close(); }
        }
      }
      const { data } = await page.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
      writeFileSync(join(outDir, `${base}.png`), Buffer.from(data, "base64"));
      out = { file: `${base}.png` };
    }
    failOnExpects();
    return { ...out, ...consoleFile() };
  } catch (e) {
    consoleFile(String(e.message ?? e));
    throw e;
  } finally {
    if (slow !== 1) await page.send("Animation.setPlaybackRate", { playbackRate: 1 }).catch(() => {});
    await undoShaping(page);
    if (undo) await undo().catch((e) => log(`WARN could not put the dev app back: ${e.message} — check its look, surface and settings by hand`));
    await page.send("Page.removeScriptToEvaluateOnNewDocument", { identifier }).catch(() => {});
    if (shot.cleanup && undo) await evaluate(page, shot.cleanup);
  }
}
const DEV_LOOK = { theme: "live", skin: "app" };

/**
 * Set a dev shot's look, surface and settings, and return the function that puts each one back
 * as it was. Nothing is touched for a shot that asks for none of them. The owner's look schedule
 * goes off for the shot (it would change the look under it) and comes back with the rest.
 */
async function devState(page, shot, look) {
  const settings = { ...(shot.settings ?? {}) };
  if (look !== DEV_LOOK) Object.assign(settings, { lookSchedule: "off", theme: look.theme, skin: look.skin });
  const size = shot.size ? SIZES[shot.size] : null;
  if (shot.size && !size) throw new Error(`unknown size "${shot.size}"`);
  const keys = Object.keys(settings);
  if (!keys.length && !size) return null;
  const has = await evaluate(page, "!!window.__store && !!window.__surface");
  if (!has) throw new Error("the dev app has no __store / __surface handle: it predates them (restart `npm run dev:app`)");
  const before = await evaluate(page, `({ settings: Object.fromEntries(${JSON.stringify(keys)}.map((k) => [k, window.__store.get(k)])), surface: window.__surface.now() })`);
  const set = (values) => evaluate(page, `(() => { const v = ${JSON.stringify(values)}; for (const k of Object.keys(v)) window.__store.set(k, v[k]); })()`);
  await set(settings);
  if (size) await evaluate(page, `window.__surface.set(${JSON.stringify(size.surface)}, ${JSON.stringify(size.miniView ?? undefined)})`);
  note("state", `set ${JSON.stringify({ ...settings, ...(size ? { surface: size.surface } : {}) })}; was ${JSON.stringify(before)}`);
  await sleep(1500); // a look's fade, a surface's resize and its cards' arrival
  return async () => {
    if (size) await evaluate(page, `window.__surface.set(${JSON.stringify(before.surface.surface)}, ${JSON.stringify(before.surface.view)})`);
    await set(before.settings);
    note("state", "put back");
    await sleep(800);
  };
}

// ── one shot ─────────────────────────────────────────────────────────────────

/**
 * The page's first script, on every load: a clean store in the shot's look and size, with
 * the first-run walk over — what the demo's Start over does, then the choices the shot needs.
 * Clearing on EVERY load is the point: each shot starts from the same state (SHOTS.md §4).
 */
function seedScript(look, size, extra = {}, badges = false, windowed = false, tokens = {}, storage = {}) {
  // The walk over and the look fixed (the store's theme and skin, RULES.md §7a). A shot's own `settings` go on top. The demo itself
  // marks the Rewind unlock done (vite.demo.config.ts), so its notice never covers a shot.
  const settings = { onboardingStep: 0, lookSchedule: "off", theme: look.theme, skin: look.skin, ...extra };
  return `(() => {
    ${RECORDER}
    ${tokensScript(tokens)}
    try {
      for (const k of Object.keys(localStorage)) if (k.startsWith("deets.") || k.startsWith("deets-")) localStorage.removeItem(k);
      localStorage.setItem("deets.surface", ${JSON.stringify(size.surface)});
      ${size.miniView ? `localStorage.setItem("deets.surface.mini", ${JSON.stringify(size.miniView)});` : ""}
      localStorage.setItem("deets.settings", ${JSON.stringify(JSON.stringify(settings))});
      // A shot's own keys, after the wipe: a DevTools flag such as deets.dev.fullPlayer (2026-10-11).
      for (const [k, v] of Object.entries(${JSON.stringify(storage)})) localStorage.setItem(k, v);
    } catch (e) {}
    ${badges ? "" : NO_BADGES}
    ${windowed ? `window.__deetsDemoHost = (kind, d) => { if (kind === "resize") __shotsWindow(JSON.stringify(d)); };` : ""}
  })();`;
}

/** A variant's tokens as inline style on <html>, which beats every theme and skin rule. The
 *  script runs before <html> exists, so it waits for it (a throw here stopped the whole seed). */
function tokensScript(tokens) {
  const entries = Object.entries(tokens);
  if (!entries.length) return "";
  const set = entries.map(([k, v]) => `el.style.setProperty(${JSON.stringify(k)}, ${JSON.stringify(v)});`).join(" ");
  return `const setTokens = (el) => { ${set} };
    if (document.documentElement) setTokens(document.documentElement);
    else new MutationObserver((_, o) => { if (document.documentElement) { o.disconnect(); setTokens(document.documentElement); } }).observe(document, { childList: true });`;
}

/**
 * The New badges read as seen (his call, 2026-09-26): a clean store has seen no mark, so the
 * cog, the quick panel and the Settings rows would all wear the N. The seen list is the app's
 * own (`quickSeen`, settings-card.ts NEW_MARKS), and copying it here would go stale with the
 * next mark, so the badge's three forms are hidden instead. A shot of a badge sets
 * `"badges": true`.
 */
const NO_BADGES = `document.addEventListener("DOMContentLoaded", () => {
      const style = document.createElement("style");
      style.textContent = ".new-badge { display: none !important; } [data-new]::after { display: none !important; }";
      document.head.append(style);
    });`;

/**
 * The page's own record while a clip runs (SHOTS.md §5f), on the page's clock (epoch ms): each
 * input's own timestamp (a step starts there, not when the runner sent it), every
 * requestAnimationFrame (the page's real frames: a gap here is a stall on the main thread; a
 * screencast gap without one is a late delivery), and the long tasks. The app adds its own
 * marks to `window.__marks` (src/marks.ts). Off until `record` starts it.
 */
const RECORDER = `const T = (ts) => performance.timeOrigin + ts;
    const rec = (window.__shotsRec = { on: false, inputs: [], rafs: [], longtasks: [] });
    for (const type of ["keydown", "pointerdown", "click", "wheel"])
      addEventListener(type, (e) => { if (rec.on) rec.inputs.push({ t: T(e.timeStamp), type, key: e.key || "" }); }, { capture: true });
    const loop = (ts) => { if (!rec.on) return; rec.rafs.push(T(ts)); requestAnimationFrame(loop); };
    rec.start = () => { if (rec.on) return; rec.on = true; requestAnimationFrame(loop); };
    rec.stop = () => { rec.on = false; };
    try { new PerformanceObserver((l) => { if (rec.on) for (const e of l.getEntries()) rec.longtasks.push({ t: T(e.startTime), d: e.duration }); }).observe({ type: "longtask" }); } catch {}
    rec.added = []; rec.loads = [];
    rec.reset = () => { rec.inputs = []; rec.rafs = []; rec.longtasks = []; rec.added = []; rec.loads = []; };
    const kindOf = (s) => (s.startsWith("blob:") ? "mosaic" : s.startsWith("data:") ? "data" : "cover");
    const boxOf = (el) => { const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), seen: r.width > 0 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth }; };
    document.addEventListener("load", (e) => { const el = e.target; if (rec.on && el instanceof HTMLImageElement) rec.loads.push({ t: T(performance.now()), src: el.src, kind: kindOf(el.src), ...boxOf(el) }); }, true);
    try { new MutationObserver((list) => {
      if (!rec.on) return;
      const t = T(performance.now());
      for (const m of list) for (const n of m.addedNodes) {
        if (!(n instanceof Element)) continue;
        const imgs = n instanceof HTMLImageElement ? [n] : [...n.querySelectorAll("img")];
        for (const im of imgs) rec.added.push({ t, src: im.src, kind: kindOf(im.src), complete: im.complete && im.naturalWidth > 0, ...boxOf(im) });
      }
    }).observe(document, { childList: true, subtree: true }); } catch {}`;

/** What the page recorded (and the app's marks), taken out of the page. */
async function takeRecord(page) {
  const json = await evaluate(page, `JSON.stringify({ rec: window.__shotsRec ? { inputs: __shotsRec.inputs, rafs: __shotsRec.rafs, longtasks: __shotsRec.longtasks, added: __shotsRec.added || [], loads: __shotsRec.loads || [] } : null, marks: window.__marks || [] })`);
  const { rec, marks } = JSON.parse(json);
  return { inputs: rec?.inputs ?? [], rafs: rec?.rafs ?? [], longtasks: rec?.longtasks ?? [], added: rec?.added ?? [], loads: rec?.loads ?? [], marks };
}
/** A clip in progress: a `reload` step keeps what the old page recorded. */
const recording = { on: false, kept: [] };

// ── the guide (2026-10-21, his ask) ─────────────────────────────────────────────
// `"guide": true` on a clip: Deets and Happy, the first-run walk's sprites, walk to each
// control before a click, rightclick or hover touches it, so a viewer sees where the input
// went (the runner shows no pointer). The tour's own sprites and walk.css, with no speech
// card (`"guide": { "scale": 3 }` draws them larger). `{ "walk": selector | "rest" }` moves them without an input; `"side"` on any of those
// steps picks below / above / left / right of the target; `"guide": false` on a step skips the walk.
const guide = { on: false, travel: 750, restAfter: 0 };
const GUIDE_JS = `(() => {
  document.querySelector(".shots-guide")?.remove();
  const layer = document.createElement("div");
  layer.className = "walk shots-guide";
  layer.style.zIndex = "2147483000"; // over menus and the full player, unlike the tour
  const stop = document.createElement("div");
  stop.className = "walk__stop";
  stop.dataset.tuck = "1";
  stop.dataset.point = "none";
  if (window.__shotsGuideScale) stop.style.setProperty("--walk-scale", String(window.__shotsGuideScale));
  const s = "/src/assets/sprites/";
  stop.style.setProperty("--walk-deets-idle", 'url("' + s + 'deets/idle_down.png")');
  stop.style.setProperty("--walk-deets-walk", 'url("' + s + 'deets/walk_side.png")');
  stop.style.setProperty("--walk-happy-sit", 'url("' + s + 'happy/sit_side.png")');
  stop.style.setProperty("--walk-happy-walk", 'url("' + s + 'happy/walk_side.png")');
  stop.innerHTML = '<div class="walk__pair"><div class="walk__sprite walk__deets"></div><div class="walk__sprite walk__happy"></div></div>';
  // Deets's speech bubble (his call, 2026-10-21: the captions are Deets talking, in Pixelify Sans,
  // the Happy skin's pixel face). Square, ink-edged, with a stepped tail down to his head; out of
  // the flow, so the pair's size (and the quiet-spot search) ignores it.
  const bubble = document.createElement("div");
  bubble.className = "shots-guide__say";
  bubble.style.cssText = "position:absolute;left:0;bottom:calc(100% + 14px);max-width:360px;width:max-content;padding:8px 14px 9px;background:#fffdf5;color:#141414;border:3px solid #141414;box-shadow:4px 4px 0 rgba(0,0,0,.45);font:500 24px/1.15 'Pixelify Sans',monospace;letter-spacing:.5px;white-space:pre-line;transform-origin:20px 100%;opacity:0;transform:scale(.6);transition:opacity 90ms steps(2),transform 120ms steps(3);pointer-events:none";
  const tail = document.createElement("div");
  tail.style.cssText = "position:absolute;left:18px;top:100%;width:12px;height:9px;background:#141414;clip-path:polygon(0 0,100% 0,100% 33%,67% 33%,67% 67%,33% 67%,33% 100%,0 100%)";
  bubble.append(tail);
  const words = document.createElement("span");
  bubble.prepend(words);
  stop.append(bubble);
  layer.append(stop);
  document.body.append(layer);
  // \`"guide": { "travel": ms }\` walks faster than the tour (a clip shown once, not a lesson).
  if (window.__shotsGuideTravel) stop.style.setProperty("--walk-travel", window.__shotsGuideTravel + "ms");
  const cs = getComputedStyle(stop);
  const tv = cs.getPropertyValue("--walk-travel").trim();
  const travel = tv.endsWith("ms") ? parseFloat(tv) : parseFloat(tv) * 1000 || 750;
  const px = (t, d) => parseFloat(cs.getPropertyValue(t)) || d;
  let lastX = null, timer = 0, restTimer = 0, sayTimer = 0;
  // How much the pair would hide at (x, y): a grid of points under its box, each one scored by
  // what is there. The song's cover, title and controls, a menu and a notice weigh most; any
  // picture, text or control weighs 1; a card's bare background or a gap weighs 0 (review 1,
  // 2026-10-21: the corner rest stood on the Queue's playing row).
  const HERO = ".np__art, .np__meta, .np__title, .np__controls, .ctx-menu, .toast, .compass, .metal-peek";
  const BUSY = "img, canvas, svg, button, a, input, [role=button], h1, h2, h3, p, span, li, [class*=title], [class*=row]";
  function cost(x, y, w, h) {
    let c = 0;
    for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) {
      const el = document.elementFromPoint(x + ((i + 0.5) * w) / 4, y + ((k + 0.5) * h) / 4);
      if (!el || el === document.documentElement || el === document.body) continue;
      c += el.closest(HERO) ? 4 : el.closest(BUSY) ? 1 : 0;
    }
    return c;
  }
  function quiet() {
    const vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight;
    const w = stop.offsetWidth, h = stop.offsetHeight, edge = px("--space-2", 8);
    const from = { x: parseFloat(stop.style.left) || edge, y: parseFloat(stop.style.top) || vh - h - edge };
    let best = null;
    for (let y = vh - h - edge; y >= edge; y -= 24) for (let x = edge; x <= vw - w - edge; x += 24) {
      // the least hidden; then lower on the screen (they stand on a floor); then the shorter walk
      const score = cost(x, y, w, h) * 10 + ((vh - h - y) / vh) * 4 + (Math.hypot(x - from.x, y - from.y) / Math.hypot(vw, vh)) * 3;
      if (!best || score < best.score) best = { x, y, score };
    }
    return best;
  }
  function place(x, y) {
    const vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight;
    const w = stop.offsetWidth, h = stop.offsetHeight, edge = px("--space-2", 8);
    x = Math.round(Math.max(edge, Math.min(x, vw - w - edge)));
    y = Math.round(Math.max(edge, Math.min(y, vh - h - edge)));
    if (lastX === null) { stop.style.transition = "none"; stop.style.left = x + "px"; stop.style.top = y + "px"; stop.offsetWidth; stop.style.transition = ""; lastX = x; return 0; }
    stop.dataset.way = x >= lastX ? "right" : "left";
    lastX = x;
    stop.dataset.move = "walk";
    stop.style.left = x + "px";
    stop.style.top = y + "px";
    clearTimeout(timer);
    timer = setTimeout(() => delete stop.dataset.move, travel);
    return travel;
  }
  window.__shotsGuide = {
    travel,
    to(r, side) {
      clearTimeout(restTimer);
      const w = stop.offsetWidth, h = stop.offsetHeight, gap = px("--walk-gap", 10);
      const vh = document.documentElement.clientHeight;
      const cx = r.x + r.w / 2 - w / 2;
      side = side || (r.y + r.h + gap + h <= vh ? "below" : "above");
      if (side === "below") return place(cx, r.y + r.h + gap);
      if (side === "above") return place(cx, r.y - gap - h);
      if (side === "left") return place(r.x - gap - w, r.y + r.h - h);
      return place(r.x + r.w + gap, r.y + r.h - h);
    },
    // the quietest place on screen now (not a fixed corner: a layout change moves what is there)
    rest() { clearTimeout(restTimer); const q = quiet(); return q ? place(q.x, q.y) : 0; },
    // after a press: stand by the control a beat, then step out of the way of what it changes
    restSoon(ms) { clearTimeout(restTimer); restTimer = setTimeout(() => window.__shotsGuide?.rest(), ms); },
    // a caption: the bubble pops in over Deets, holds \`ms\`, then goes
    say(text, ms) {
      clearTimeout(sayTimer);
      words.textContent = text;
      bubble.style.opacity = "1";
      bubble.style.transform = "scale(1)";
      sayTimer = setTimeout(() => { bubble.style.opacity = "0"; bubble.style.transform = "scale(.6)"; }, ms);
    },
    remove() { layer.remove(); delete window.__shotsGuide; },
  };
})()`;

/** Walk the guide to a selector's box (or its rest corner) and wait until it arrives. */
async function guideTo(page, target, side) {
  const ms = target === "rest"
    ? await evaluate(page, "__shotsGuide.rest()")
    : await evaluate(page, `(() => { const el = document.querySelector(${JSON.stringify(target)}); el.scrollIntoView({ block: "nearest" }); const r = el.getBoundingClientRect(); return __shotsGuide.to({ x: r.x, y: r.y, w: r.width, h: r.height }, ${JSON.stringify(side ?? null)}); })()`);
  if (ms) await sleep(ms + 150); // arrive, then stand a beat before the input
}

const KEYS = {
  Space: { key: " ", code: "Space", vk: 32 },
  Enter: { key: "Enter", code: "Enter", vk: 13 },
  Escape: { key: "Escape", code: "Escape", vk: 27 },
  Tab: { key: "Tab", code: "Tab", vk: 9 },
  ArrowDown: { key: "ArrowDown", code: "ArrowDown", vk: 40 },
  ArrowUp: { key: "ArrowUp", code: "ArrowUp", vk: 38 },
};
function keyOf(name) {
  if (KEYS[name]) return KEYS[name];
  if (/^[a-z0-9]$/i.test(name)) {
    const up = name.toUpperCase();
    return { key: name.toLowerCase(), code: /\d/.test(up) ? `Digit${up}` : `Key${up}`, vk: up.charCodeAt(0) };
  }
  throw new Error(`unknown key "${name}"`);
}

async function evaluate(page, expression) {
  const r = await page.send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true, userGesture: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
  return r.result?.value;
}

async function waitFor(page, selector, ms = 5000) {
  const until = Date.now() + ms;
  while (Date.now() < until) {
    if (await evaluate(page, `!!document.querySelector(${JSON.stringify(selector)})`)) return;
    await sleep(100);
  }
  throw new Error(`"${selector}" did not appear in ${ms} ms`);
}

async function centerOf(page, selector, [x, y] = [0.5, 0.5]) {
  await waitFor(page, selector);
  return evaluate(
    page,
    `(() => { const el = document.querySelector(${JSON.stringify(selector)}); el.scrollIntoView({ block: "nearest" });
      const r = el.getBoundingClientRect(); return { x: r.x + r.width * ${Number(x)}, y: r.y + r.height * ${Number(y)} }; })()`,
  );
}

async function mouse(page, type, at, extra = {}) {
  await page.send("Input.dispatchMouseEvent", { type, x: at.x, y: at.y, button: "left", ...extra });
}

async function runStep(page, step) {
  if ("walk" in step) {
    if (guide.on) await guideTo(page, step.walk === "rest" ? "rest" : (await waitFor(page, step.walk), step.walk), step.side);
    return;
  }
  if ("say" in step) {
    // `{ "say": "text", "ms": 1800 }`: Deets's speech bubble; it does not wait for the bubble
    if (guide.on) await evaluate(page, `__shotsGuide.say(${JSON.stringify(step.say)}, ${Number(step.ms) || 1800})`);
    return;
  }
  if (guide.on && step.guide !== false) {
    const target = step.click ?? step.rightclick ?? step.hover;
    if (typeof target === "string") {
      await waitFor(page, target);
      await guideTo(page, target, step.side);
    }
  }
  if ("wait" in step) {
    if (typeof step.wait === "number") return sleep(step.wait);
    return waitFor(page, step.wait);
  }
  if ("key" in step) {
    const parts = step.key.split("+");
    const k = keyOf(parts.pop());
    const modifiers = parts.reduce((m, p) => m | ({ Alt: 1, Ctrl: 2, Meta: 4, Shift: 8 }[p] ?? 0), 0);
    const base = { key: k.key, code: k.code, windowsVirtualKeyCode: k.vk, modifiers };
    await page.send("Input.dispatchKeyEvent", { type: modifiers & 2 ? "rawKeyDown" : "keyDown", ...base, ...(modifiers & 2 || k.key.length > 1 ? {} : { text: k.key }) });
    await page.send("Input.dispatchKeyEvent", { type: "keyUp", ...base });
    return;
  }
  if ("type" in step) {
    for (const ch of step.type) {
      await page.send("Input.insertText", { text: ch });
      await sleep(step.delay ?? 40);
    }
    return;
  }
  if ("paste" in step) {
    // The whole text at once, as a paste into the focused field (one input event).
    await page.send("Input.insertText", { text: step.paste });
    return;
  }
  if ("click" in step) {
    const at = await centerOf(page, step.click);
    const modifiers = (step.ctrl ? 2 : 0) | (step.shift ? 8 : 0);
    await mouse(page, "mouseMoved", at);
    await mouse(page, "mousePressed", at, { clickCount: 1, modifiers });
    await mouse(page, "mouseReleased", at, { clickCount: 1, modifiers });
    // `"guide": { "restAfter": ms }`: after a press they step out of the way of what it changes
    // (`"stay": true` on a step keeps them by the control, e.g. before a second press there)
    if (guide.on && guide.restAfter && step.stay !== true) await evaluate(page, `__shotsGuide.restSoon(${guide.restAfter})`);
    return;
  }
  if ("rightclick" in step) {
    const at = await centerOf(page, step.rightclick);
    await mouse(page, "mouseMoved", at);
    await mouse(page, "mousePressed", at, { button: "right", clickCount: 1 });
    await mouse(page, "mouseReleased", at, { button: "right", clickCount: 1 });
    return;
  }
  if ("hover" in step) {
    await mouse(page, "mouseMoved", await centerOf(page, step.hover));
    return;
  }
  if ("drag" in step) {
    const from = await centerOf(page, step.drag.from, step.drag.start);
    const to = await centerOf(page, step.drag.to, step.drag.end);
    await mouse(page, "mouseMoved", from);
    await mouse(page, "mousePressed", from, { clickCount: 1 });
    for (let i = 1; i <= 10; i++) {
      await mouse(page, "mouseMoved", { x: from.x + ((to.x - from.x) * i) / 10, y: from.y + ((to.y - from.y) * i) / 10 });
      await sleep(16);
    }
    await mouse(page, "mouseReleased", to, { clickCount: 1 });
    return;
  }
  if ("eval" in step) {
    await evaluate(page, step.eval);
    return;
  }
  if ("wheel" in step) {
    // `{ "wheel": selector, "dy": 400, "times": 4 }` — mouse-wheel notches over an element.
    const at = await centerOf(page, step.wheel);
    await mouse(page, "mouseMoved", at);
    for (let i = 0; i < (step.times ?? 1); i++) {
      await page.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: at.x, y: at.y, deltaX: 0, deltaY: step.dy ?? 120 });
      await sleep(step.delay ?? 60);
    }
    return;
  }
  if ("resize" in step) {
    // `{ "resize": [w, h], "over": 400, "steps": 16 }` — a hand drag of the window's corner,
    // from its size now, in even steps (the app's auto-flip sees each one). `over: 0` is a jump.
    const [w, h] = step.resize;
    const n = step.over === 0 ? 1 : step.steps ?? 16;
    const from = { w: win.w, h: win.h };
    note("window", `drag ${from.w}×${from.h} → ${w}×${h} over ${step.over ?? 400} ms`);
    for (let i = 1; i <= n; i++) {
      await setWindow(page, from.w + ((w - from.w) * i) / n, from.h + ((h - from.h) * i) / n);
      if (i < n) await sleep((step.over ?? 400) / n);
    }
    return;
  }
  if ("reload" in step) {
    // The page again from nothing, with the same seed: the boot and the cards' arrival. A clip
    // keeps recording across it.
    if (recording.on) recording.kept.push(await takeRecord(page));
    const loaded = page.once("Page.loadEventFired");
    // `"reload": "hard"` is Ctrl+F5: the page's resources bypass the cache.
    await page.send("Page.reload", { ignoreCache: step.reload === "hard" });
    await loaded;
    if (recording.on) await evaluate(page, "__shotsRec.start()");
    return;
  }
  if ("clearCache" in step) {
    // The page's HTTP cache emptied (covers load from the network again). On the dev app this is
    // the dev data folder's cache only; the installed app has its own (UX-COVERUPS.md §7.13).
    await page.send("Network.enable");
    await page.send("Network.clearBrowserCache");
    note("cache", "cleared");
    return;
  }
  if ("probe" in step) {
    // A question to the page for the record: its answer goes in the shot's console file.
    if (ipc.on) await evaluate(page, `window.__shotsInvoke = { calls: ${JSON.stringify(ipc.calls)} }`).catch(() => {});
    const v = await evaluate(page, step.probe).catch((e) => `threw: ${e.message}`);
    note("probe", `${step.probe} → ${JSON.stringify(v)}`);
    // `"expect"` makes the answer an assertion (DESK-TESTS.md §6): the shot runs on, and fails
    // at its end with every mismatch named. A JSON string answer is parsed first.
    if ("expect" in step) {
      const got = parseMaybe(v);
      const miss = mismatch(got, step.expect, "");
      if (miss) {
        journal.fails.push(`${step.name ?? step.probe.slice(0, 60)}: ${miss}`);
        note("EXPECT", `FAIL ${miss}`);
      } else note("EXPECT", "ok");
    }
    return;
  }
  if ("invoke" in step) {
    // `{ "invoke": { "lastfm_listeners": { "delay": 3000 } } }`, `{ ... { "fail": true } }`, or
    // `{ ... { "patch": { field: value } } }` or `{ "invoke": "reset" }`: the page's Tauri `invoke` delays, fails or patches the named commands, so a
    // race (an answer after the view left, a failure) can be scripted. Rust's own network is not
    // the webview's, so `network` cannot slow a Rust call; this can. Undone at the shot's end.
    // In the real app the page cannot be patched (ipc below); the demo's stand-in can.
    if (ipc.on || (await evaluate(page, `Object.getOwnPropertyDescriptor(window.__TAURI_INTERNALS__ ?? {}, "invoke")?.writable === false`))) {
      await ipcRules(page, step.invoke);
      note("invoke", JSON.stringify(step.invoke) + " (ipc)");
      return;
    }
    await evaluate(page, `(() => {
      const I = window.__TAURI_INTERNALS__;
      const s = (window.__shotsInvoke ??= { orig: I.invoke, rules: {}, calls: {} });
      if (I.invoke === s.orig) I.invoke = async (cmd, args, opts) => {
        s.calls[cmd] = (s.calls[cmd] ?? 0) + 1; // a probe reads window.__shotsInvoke.calls
        const r = s.rules[cmd];
        if (r?.delay) await new Promise((ok) => setTimeout(ok, r.delay));
        if (r?.fail) throw new Error(typeof r.fail === "string" ? r.fail : "shots: forced failure of " + cmd);
        const v = await s.orig(cmd, args, opts);
        // "patch": fields laid over the real answer (a data edge case with no database write).
        return r?.patch && v && typeof v === "object" ? { ...v, ...r.patch } : v;
      };
      const want = ${JSON.stringify(step.invoke)};
      if (want === "reset") { s.rules = {}; s.calls = {}; I.invoke = s.orig; } else Object.assign(s.rules, want);
    })()`);
    note("invoke", JSON.stringify(step.invoke));
    return;
  }
  if ("reducedMotion" in step) {
    // `{ "reducedMotion": true }`: the page's prefers-reduced-motion reads "reduce" (the app's
    // own still paths); false puts it back. Undone at the shot's end.
    await page.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: step.reducedMotion ? "reduce" : "" }] });
    journal.emulated = !!step.reducedMotion;
    note("media", `reduced motion ${step.reducedMotion ? "on" : "off"}`);
    return;
  }
  if ("network" in step) {
    // The webview's network (MusicKit, covers; not Rust's): "offline", "slow", "online", or
    // `{ latency, down, up }` (ms, bytes/s). Back to online at the shot's end.
    const n = step.network;
    const c =
      n === "offline" ? { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 }
      : n === "slow" ? { offline: false, latency: 800, downloadThroughput: 50_000, uploadThroughput: 20_000 }
      : n === "online" ? { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }
      : { offline: false, latency: n.latency ?? 0, downloadThroughput: n.down ?? -1, uploadThroughput: n.up ?? -1 };
    await page.send("Network.enable");
    await page.send("Network.emulateNetworkConditions", c);
    journal.shaped = n !== "online";
    note("network", JSON.stringify(n));
    return;
  }
  if ("read" in step) {
    // The readability step (scripts/readability.mjs): the contrast of every text box against
    // the pixels behind it, into <out>/readability.jsonl.
    const { base, outDir, look, variant, change } = journal;
    await readStep(page, evaluate, step, { base, outDir, look, variant, change, note });
    return;
  }
  if ("snap" in step) {
    // A picture of this moment (mid-clip too), named <id>.<look>.<snap>.png.
    const { data } = await page.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
    writeFileSync(join(journal.outDir, `${journal.base}.${step.snap}.png`), Buffer.from(data, "base64"));
    note("snap", `${journal.base}.${step.snap}.png`);
    return;
  }
  throw new Error(`unknown step ${JSON.stringify(step)}`);
}

// ── the console record (SHOTS.md §5b) ───────────────────────────────────────

/** What the page said during one shot: console lines, uncaught errors, probe answers. Each
 *  line carries its ms from the shot's navigation, so it lines up with `.frames.json`.
 *  `fails`: the `expect` mismatches, which fail the shot at its end. */
const journal = { t0: 0, lines: [], errors: 0, base: "", outDir: "", fails: [], shaped: false };

/** A probe's answer: a JSON string is read as the value it holds. */
function parseMaybe(v) {
  if (typeof v !== "string") return v;
  try {
    return JSON.parse(v);
  } catch {
    return v;
  }
}

/**
 * Why `got` does not satisfy `want`, or "" when it does. An object in `want` is a subset: only
 * its keys are checked. An array is checked whole, in order. A string "/…/flags" is a regex
 * against the text of `got`. `{ "$len": n }` checks a length, `{ "$has": x }` that an array holds
 * x, `{ "$not": x }` that it does not hold x (or is not x).
 */
function mismatch(got, want, at) {
  const where = at || "answer";
  if (want && typeof want === "object" && !Array.isArray(want)) {
    if ("$len" in want) return got?.length === want.$len ? "" : `${where}: length ${got?.length}, expected ${want.$len}`;
    if ("$has" in want) return Array.isArray(got) && got.some((g) => !mismatch(g, want.$has, "")) ? "" : `${where}: ${JSON.stringify(got)} has no ${JSON.stringify(want.$has)}`;
    if ("$not" in want) {
      const hit = Array.isArray(got) ? got.some((g) => !mismatch(g, want.$not, "")) : !mismatch(got, want.$not, "");
      return hit ? `${where}: ${JSON.stringify(got)} holds ${JSON.stringify(want.$not)}` : "";
    }
    if (!got || typeof got !== "object") return `${where}: ${JSON.stringify(got)}, expected an object`;
    for (const [k, w] of Object.entries(want)) {
      const m = mismatch(got[k], w, at ? `${at}.${k}` : k);
      if (m) return m;
    }
    return "";
  }
  if (Array.isArray(want)) {
    if (!Array.isArray(got) || got.length !== want.length) return `${where}: ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`;
    for (let i = 0; i < want.length; i++) {
      const m = mismatch(got[i], want[i], `${where}[${i}]`);
      if (m) return m;
    }
    return "";
  }
  if (typeof want === "string") {
    const re = /^\/(.*)\/([a-z]*)$/s.exec(want);
    if (re) return new RegExp(re[1], re[2]).test(String(got ?? "")) ? "" : `${where}: ${JSON.stringify(got)} does not match ${want}`;
  }
  return Object.is(got, want) ? "" : `${where}: ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`;
}

/** At a shot's end: an `expect` that missed fails the shot (its files are written already). */
function failOnExpects() {
  if (journal.fails.length) throw new Error(`${journal.fails.length} expect(s) failed — ${journal.fails.join(" · ")}`);
}

// ── `invoke` rules in the real app (2026-10-17) ──────────────────────────────
// Tauri defines `__TAURI_INTERNALS__.invoke` read-only, and the object on `window` too, so the
// page wrapper of the `invoke` step never took hold in WebView2: on the dev app its delay, fail
// and patch did nothing, and its call count stayed 0 (found on the song box's edge run). Each
// command is a POST to http://ipc.localhost/<cmd>, so the debugging protocol does it instead:
// Network events count the calls, and Fetch holds a request (delay) or rewrites its reply
// (fail: `Tauri-Response: error`; patch: fields laid over the JSON). Only the named commands
// are caught. Never a network failure: Tauri's page script would then send every later call
// by postMessage for the rest of the page's life.
const IPC = "http://ipc.localhost/";
const ipc = { on: false, rules: {}, calls: {}, offs: [] };
const ipcCmd = (url) => decodeURIComponent(url.slice(IPC.length).split("?")[0]);

async function ipcRules(page, want) {
  if (!ipc.on) {
    ipc.on = true;
    await page.send("Network.enable");
    ipc.offs.push(
      page.on("Network.requestWillBeSent", (e) => {
        if (e.request.method !== "POST" || !e.request.url.startsWith(IPC)) return;
        const cmd = ipcCmd(e.request.url);
        ipc.calls[cmd] = (ipc.calls[cmd] ?? 0) + 1;
      }),
      page.on("Fetch.requestPaused", (e) => void ipcPaused(page, e).catch((err) => note("invoke", `ipc rule failed: ${err.message}`))),
    );
  }
  if (want === "reset") {
    ipc.rules = {};
    ipc.calls = {};
  } else Object.assign(ipc.rules, want);
  const patterns = [];
  for (const [cmd, r] of Object.entries(ipc.rules)) {
    const urlPattern = IPC + encodeURIComponent(cmd) + "*";
    if (r.delay) patterns.push({ urlPattern, requestStage: "Request" });
    if (r.fail || r.patch) patterns.push({ urlPattern, requestStage: "Response" });
  }
  if (patterns.length) await page.send("Fetch.enable", { patterns });
  else await page.send("Fetch.disable").catch(() => {});
}

async function ipcPaused(page, e) {
  const { requestId } = e;
  const atResponse = e.responseStatusCode !== undefined;
  const r = e.request.method === "POST" ? ipc.rules[ipcCmd(e.request.url)] : undefined;
  const pass = () =>
    atResponse
      ? page.send("Fetch.continueResponse", { requestId }).catch(() => page.send("Fetch.continueRequest", { requestId }))
      : page.send("Fetch.continueRequest", { requestId });
  if (!r) return pass();
  if (!atResponse) {
    if (r.delay) await new Promise((ok) => setTimeout(ok, r.delay));
    return pass();
  }
  // The reply's own headers are kept (CORS, the exposed Tauri-Response), so the page reads it
  // as Tauri's.
  const headers = (e.responseHeaders ?? []).filter((h) => !/^content-length$/i.test(h.name));
  if (r.fail) {
    const msg = typeof r.fail === "string" ? r.fail : `shots: forced failure of ${ipcCmd(e.request.url)}`;
    const h = headers.filter((x) => !/^(tauri-response|content-type)$/i.test(x.name));
    h.push({ name: "Tauri-Response", value: "error" }, { name: "Content-Type", value: "text/plain" });
    return page.send("Fetch.fulfillRequest", { requestId, responseCode: 200, responseHeaders: h, body: Buffer.from(msg).toString("base64") });
  }
  const b = await page.send("Fetch.getResponseBody", { requestId });
  let v;
  try {
    v = JSON.parse(b.base64Encoded ? Buffer.from(b.body, "base64").toString("utf8") : b.body);
  } catch {
    return pass();
  }
  const out = v && typeof v === "object" ? { ...v, ...r.patch } : v;
  return page.send("Fetch.fulfillRequest", {
    requestId,
    responseCode: e.responseStatusCode,
    responseHeaders: headers,
    body: Buffer.from(JSON.stringify(out)).toString("base64"),
  });
}

async function ipcOff(page) {
  if (!ipc.on) return;
  ipc.offs.splice(0).forEach((off) => off());
  ipc.rules = {};
  ipc.calls = {};
  ipc.on = false;
  await page.send("Fetch.disable").catch(() => {});
  await evaluate(page, "delete window.__shotsInvoke").catch(() => {});
}

/** At a shot's end: the page's `invoke` and network as they were. */
async function undoShaping(page) {
  await ipcOff(page);
  await evaluate(page, `(() => { const s = window.__shotsInvoke; if (s) { s.rules = {}; s.calls = {}; window.__TAURI_INTERNALS__.invoke = s.orig; } })()`).catch(() => {});
  if (journal.shaped) await page.send("Network.emulateNetworkConditions", { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }).catch(() => {});
  if (journal.emulated) await page.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "" }] }).catch(() => {});
  journal.shaped = false;
  journal.emulated = false;
}

// ── the window (SHOTS.md §5c) ────────────────────────────────────────────────

/** The page's size now, in CSS px. The runner is the window: `"window": true` on a shot makes
 *  it follow the app's own set_size (a surface pick), and a `resize` step drags it. */
const win = { w: 0, h: 0, follow: false };
async function setWindow(page, w, h) {
  win.w = Math.round(w);
  win.h = Math.round(h);
  await page.send("Emulation.setDeviceMetricsOverride", { width: win.w, height: win.h, deviceScaleFactor: 2, mobile: false });
}
function listenWindow(page) {
  page.on("Runtime.bindingCalled", (e) => {
    if (e.name !== "__shotsWindow" || !win.follow) return;
    const { w, h } = JSON.parse(e.payload);
    note("window", `set_size ${w}×${h} (from ${win.w}×${win.h})`);
    setWindow(page, w, h).catch(() => {});
  });
}
function note(kind, text) {
  journal.lines.push(`${String(Date.now() - journal.t0).padStart(6)} ms  ${kind.padEnd(7)} ${text}`);
}
function listenConsole(page) {
  const arg = (a) => (a.value !== undefined ? (typeof a.value === "string" ? a.value : JSON.stringify(a.value)) : a.description ?? a.type);
  page.on("Runtime.consoleAPICalled", (e) => {
    if (e.type === "error") journal.errors++;
    note(e.type, (e.args ?? []).map(arg).join(" "));
  });
  page.on("Runtime.exceptionThrown", (e) => {
    journal.errors++;
    const d = e.exceptionDetails;
    note("THROWN", `${d.exception?.description ?? d.text} @ ${d.url ?? ""}:${d.lineNumber ?? ""}`);
  });
  page.on("Log.entryAdded", ({ entry }) => {
    if (entry.level === "error" && !/favicon\.ico/.test(entry.url ?? "")) journal.errors++; // the demo has no favicon: noise
    note(`log:${entry.level}`, `${entry.text}${entry.url ? ` @ ${entry.url}` : ""}`);
  });
}

/** Loaded, fonts in, and the cards' arrival motion over. */
async function settle(page) {
  const until = Date.now() + 15_000;
  while (Date.now() < until) {
    if (await evaluate(page, `document.readyState === "complete" && document.fonts.status === "loaded" && !!document.querySelector("#app, body > *")`)) break;
    await sleep(100);
  }
  await sleep(1500);
}

// ── the loading set's cover holds (LOADING-SET.md §3.3) ──────────────────────
// Each Apple cover (`*mzstatic*` image) is paused at the request. The runner fetches its bytes
// once per run (kept in memory) and answers after a time drawn from his misses, so the wait is
// the replay's and not this machine's network. Without --cold, a share of the covers equal to
// his hit share answers at once (a cache hit); with --cold, every cover waits.
const holds = { on: false, seed: "", n: 0, waited: [], hits: 0 };
const coverBytes = new Map();
async function coverPaused(page, e) {
  const { requestId } = e;
  const url = e.request.url;
  if (!holds.on || !/mzstatic/.test(url)) return page.send("Fetch.continueRequest", { requestId }).catch(() => {});
  const t0 = Date.now();
  const u = seeded(`${holds.seed}|${url}`);
  const hit = !coldCache && REPLAY.hitShare !== null && seeded(`hit|${holds.seed}|${url}`) < REPLAY.hitShare;
  const ms = hit ? 0 : coverHold(REPLAY.deciles, u);
  let got = coverBytes.get(url);
  if (!got) {
    try {
      const r = await fetch(url);
      got = { status: r.status, type: r.headers.get("content-type") ?? "image/jpeg", body: Buffer.from(await r.arrayBuffer()).toString("base64") };
      if (r.ok) coverBytes.set(url, got);
    } catch {
      return page.send("Fetch.failRequest", { requestId, errorReason: "Failed" }).catch(() => {});
    }
  }
  const left = ms - (Date.now() - t0);
  if (left > 0) await sleep(left);
  holds.n++;
  if (hit) holds.hits++;
  else holds.waited.push(ms);
  return page
    .send("Fetch.fulfillRequest", { requestId, responseCode: got.status, responseHeaders: [{ name: "Content-Type", value: got.type }, { name: "Access-Control-Allow-Origin", value: "*" }], body: got.body })
    .catch(() => {});
}
/** Turn the replay on for one demo shot; the returned function turns it off. */
async function replayOn(page, shot, look, variant, run) {
  const undo = [];
  if (REPLAY) {
    const { identifier } = await page.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__deetsLatency = ${JSON.stringify({ mode: REPLAY.mode, commands: REPLAY.commands })};` });
    undo.push(() => page.send("Page.removeScriptToEvaluateOnNewDocument", { identifier }));
    Object.assign(holds, { on: true, seed: `${shot.id}|${lookId(look)}|${variant.label}|${run}`, n: 0, waited: [], hits: 0 });
    if (REPLAY.deciles) {
      await page.send("Fetch.enable", { patterns: [{ urlPattern: "*mzstatic*", resourceType: "Image", requestStage: "Request" }] });
      undo.push(() => page.send("Fetch.disable"));
    }
    undo.push(() => {
      holds.on = false;
      const w = [...holds.waited].sort((a, b) => a - b);
      if (holds.n) note("latency", `${holds.n} covers: ${holds.hits} at once (hits), ${w.length} held ${w[0]}–${w.at(-1)} ms (median ${w[w.length >> 1] ?? 0})`);
    });
    note("latency", `replaying ${REPLAY.mode} from latency.json (${REPLAY.from} → ${REPLAY.to}, ${REPLAY.version})${coldCache ? " · cache off" : ""} · seed ${holds.seed}`);
  }
  if (coldCache) {
    await page.send("Network.enable");
    await page.send("Network.clearBrowserCache");
    await page.send("Network.setCacheDisabled", { cacheDisabled: true });
    undo.push(() => page.send("Network.setCacheDisabled", { cacheDisabled: false }));
  }
  return async () => {
    for (const f of undo.reverse()) await Promise.resolve().then(f).catch(() => {});
  };
}

/** With the replay on, the launch reads wait their cold values (seconds, at p90), so a shot
 *  starts once no replayed command has been in flight for 500 ms (at most 20 s). */
async function replayQuiet(page) {
  const until = Date.now() + 20_000;
  let quietSince = 0;
  while (Date.now() < until) {
    const open = await evaluate(page, `(() => { const m = (window.__marks || []).filter((x) => x.name.startsWith("ipc:")); const ends = new Set(m.filter((x) => x.name.endsWith(":end")).map((x) => x.detail)); return m.filter((x) => x.name.endsWith(":begin") && !ends.has(x.detail)).length; })()`);
    if (open === 0) {
      quietSince ||= Date.now();
      if (Date.now() - quietSince >= 500) return;
    } else quietSince = 0;
    await sleep(100);
  }
  note("latency", "the launch's replayed commands were still in flight after 20 s; the shot starts anyway");
}

let demoLoads = 0;
async function shoot(page, demoUrl, shot, look, outDir, variant, run = 1) {
  const size = SIZES[shot.size];
  if (!size) throw new Error(`unknown size "${shot.size}"`);
  win.follow = false; // not during the load: the boot's own set_size would move every shot
  win.dev = false;
  await setWindow(page, size.w, size.h);
  const settings = { ...(shot.settings ?? {}), ...variant.settings };
  const { identifier } = await page.send("Page.addScriptToEvaluateOnNewDocument", { source: seedScript(look, size, settings, shot.badges === true, shot.window === true, variant.tokens, shot.storage ?? {}) });
  const base = `${shot.id}.${lookId(look)}${variant.label ? `.${variant.label}` : ""}`;
  Object.assign(journal, { t0: Date.now(), lines: [], errors: 0, fails: [], base, outDir, look: lookId(look), variant: variant.label || undefined, change: variant.label ? variant.desc : undefined });
  let replayOff = async () => {};
  try {
    replayOff = await replayOn(page, shot, look, variant, run);
    // The first load of a run waits for the demo server's first compile: over 30 s at times on a
    // busy machine (the loading set's first shot, 2026-10-17).
    const loaded = page.once("Page.loadEventFired", demoLoads++ ? 30_000 : 90_000);
    await page.send("Page.navigate", { url: demoUrl });
    await loaded;
    await settle(page);
    if (REPLAY) await replayQuiet(page);
    win.follow = shot.window === true;
    // --slow: the page's animation clock (CSS and Web Animations; not requestAnimationFrame code).
    if (slow !== 1) await page.send("Animation.setPlaybackRate", { playbackRate: 1 / slow });
    let out;
    if (shot.kind === "clip") out = await record(page, shot, base, outDir);
    else {
      for (const step of shot.steps ?? []) await runStep(page, step);
      const { data } = await page.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
      writeFileSync(join(outDir, `${base}.png`), Buffer.from(data, "base64"));
      out = { file: `${base}.png` };
    }
    failOnExpects();
    return { ...out, ...consoleFile() };
  } catch (e) {
    consoleFile(String(e.message ?? e)); // a failed shot keeps what the page said: that is the evidence
    throw e;
  } finally {
    await replayOff();
    await undoShaping(page);
    await page.send("Page.removeScriptToEvaluateOnNewDocument", { identifier });
  }
}

function consoleFile(failure) {
  if (failure) note("FAILED", failure);
  const file = `${journal.base}.console.txt`;
  writeFileSync(join(journal.outDir, file), journal.lines.join("\n") + "\n");
  // The app's own frame telemetry (src/frames.ts, on in the demo's dev build): the honest
  // smoothness number for each gesture, where the screencast's gaps are only paint times.
  // The first load's boot line is left out; the boot clip reloads, so its second one stays.
  const perf = journal.lines.map((l) => /\[perf\] frames (.*)$/.exec(l)?.[1]).filter(Boolean);
  const firstBoot = perf.findIndex((l) => l.startsWith("boot "));
  if (firstBoot >= 0) perf.splice(firstBoot, 1);
  return { console: file, consoleErrors: journal.errors, perf };
}

// ── a clip (SHOTS.md §5, §10 step 3) ────────────────────────────────────────

/**
 * `prepare` steps run before the recording (a state the clip starts from); `steps` run while it
 * records. The screencast sends a frame only when the page paints, each with its time, so the
 * frames go to ffmpeg as a concat list with their real durations: the clip plays at the real
 * speed, and a gap in the list is a gap on screen.
 */
async function record(page, shot, base, outDir) {
  for (const step of shot.prepare ?? []) await runStep(page, step);
  if (shot.guide) {
    // `"guide": { "scale": 3 }` draws the sprites larger than the tour's 2× (a clip shown small)
    await evaluate(page, `window.__shotsGuideScale = ${Number(shot.guide.scale) || 0}; window.__shotsGuideTravel = ${Number(shot.guide.travel) || 0}`);
    guide.restAfter = shot.guide.restAfter ?? 0;
    await evaluate(page, GUIDE_JS);
    guide.on = true;
    await guideTo(page, "rest"); // the first place is a jump: they start in the corner
  }
  const work = mkdtempSync(join(tmpdir(), "deets-clip-"));
  const frames = [];
  const marks = [];
  const off = page.on("Page.screencastFrame", (f) => {
    const n = frames.length;
    const file = join(work, `f${String(n).padStart(5, "0")}.jpg`);
    const buf = Buffer.from(f.data, "base64");
    writeFileSync(file, buf);
    frames.push({ file, t: f.metadata.timestamp, ...jpegSize(buf) });
    page.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
  });
  // A step that throws still stops the screencast (finally, below). Without it the next clip
  // failed at once with "Screencast is already active" (2026-10-11).
  let casting = false;
  try {
    const seconds = shot.seconds ?? 4;
    // The frames come at 1x (495 px wide for Midi), not the page's 2x; a `snap` is 2x. Do not
    // add maxWidth / maxHeight: with them headless Edge sent its own 756×454 window instead.
    await page.send("Page.startScreencast", { format: "jpeg", quality: 90, everyNthFrame: 1 });
    casting = true;
    recording.on = true;
    recording.kept = [];
    // A dev page keeps one recorder across shots: empty it first (a demo page is fresh).
    await evaluate(page, "__shotsRec.reset(); __shotsRec.start()");
    const t0 = Date.now() / 1000;
    await sleep(300); // a still lead-in, so the first action is seen from rest
    for (const step of shot.steps ?? []) {
      // `"strip": true` on a step starts the strip there (default: the first action).
      // `"frames": N` keeps the next N real paints after this step (§5b, frames at a step).
      // `"region": selector` measures the change curve in that element's box only (§5f).
      // `pageT`: the page's clock when the step starts; the step's time is its input's own.
      const pageT = await evaluate(page, "performance.timeOrigin + performance.now()");
      const region = step.region ? await rectOf(page, step.region) : null;
      marks.push({ t: Date.now() / 1000 - t0, pageT, region, step: Object.keys(step)[0], what: JSON.stringify(Object.values(step)[0]), strip: step.strip === true, frames: step.frames ?? 0 });
      await runStep(page, step);
    }
    const left = t0 + seconds - Date.now() / 1000;
    if (left > 0) await sleep(left * 1000);
    const tEnd = Date.now() / 1000;
    await page.send("Page.stopScreencast");
    casting = false;
    await sleep(100); // the last frames in flight
    const pageRec = [...recording.kept, await takeRecord(page)];
    recording.on = false;
    await evaluate(page, "__shotsRec.stop()").catch(() => {});
    if (frames.length < 2) throw new Error(`only ${frames.length} frame(s) recorded`);
    // In time order: the screencast can deliver a frame after a later one (a -12 ms gap, 2026-09-28).
    frames.sort((a, b) => a.t - b.t);
    const rec = mergeRecords(pageRec, marks, t0, frames);
    note("clock", rec.clockLine);
    const loadSets = loadSummary(pageRec, marks, t0);
    for (const s of loadSets) note("loads", `step ${s.step} (${s.kind}): ${s.line}`);
    // The dev app's frames come at the window's device pixels; only headless Edge's odd window
    // is a fault (below).
    const offSize = win.dev ? [] : frames.filter((f) => f.w !== win.w || f.h !== win.h);
    if (offSize.length) note("window", `${offSize.length} of ${frames.length} frames are ${offSize[0].w}×${offSize[0].h}, not the page's ${win.w}×${win.h}: headless Edge sent its own window. The page is top-left; the change curve reads only its box.`);

    // The concat list: each frame lasts until the next; the last one until the end.
    const lines = [];
    const gaps = [];
    for (let i = 0; i < frames.length; i++) {
      const next = i + 1 < frames.length ? frames[i + 1].t : Math.max(tEnd, frames[i].t + 0.05);
      const d = Math.max(0.001, next - frames[i].t);
      if (i + 1 < frames.length) gaps.push(d);
      lines.push(`file '${frames[i].file.replace(/\\/g, "/")}'`, `duration ${d.toFixed(4)}`);
    }
    lines.push(`file '${frames.at(-1).file.replace(/\\/g, "/")}'`); // ffmpeg's concat drops the last duration without it
    const listFile = join(work, "list.txt");
    writeFileSync(listFile, lines.join("\n"));

    const mp4 = `${base}.mp4`;
    // Every frame on one canvas, the size of the largest, anchored top-left as a Windows window
    // grows from its top-left corner: a clip whose window resizes (§5c) still has one size.
    const even = (n) => Math.ceil(n / 2) * 2;
    const W = even(Math.max(...frames.map((f) => f.w)));
    const H = even(Math.max(...frames.map((f) => f.h)));
    ffmpeg(["-f", "concat", "-safe", "0", "-i", listFile, "-vf", `pad=${W}:${H}:0:0:color=0x16161a,fps=60`, "-c:v", "libx264", "-preset", "slow", "-crf", "20", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", join(outDir, mp4)]);

    const poster = `${base}.poster.png`;
    const at = shot.poster === "first" ? 0 : typeof shot.poster === "number" ? shot.poster : Math.max(0, seconds - 0.05);
    ffmpeg(["-ss", String(at), "-i", join(outDir, mp4), "-frames:v", "1", join(outDir, poster)]);

    // The strip: the motion window at a fixed rate, one picture, for a review by eye (or by
    // Claude, who reads pictures and not video). It starts just before the first action. 60 fps
    // by default, so a 180 ms motion shows ~11 frames. The labels are app time: with --slow n,
    // the strip covers n times the seconds and each label is divided by n.
    const s = { fps: 60, seconds: 1, cols: 10, width: 240, ...(shot.strip ?? {}) };
    const firstAct = (marks.find((m) => m.strip) ?? marks.find((m) => m.step !== "wait"))?.t ?? 0.3;
    const from = s.from ?? Math.max(0, firstAct - 0.1);
    const count = Math.ceil(s.fps * s.seconds);
    const strip = `${base}.strip.png`;
    const label = `%{eif\\:n*1000/${s.fps * slow}\\:d} ms`;
    ffmpeg(["-ss", from.toFixed(3), "-t", String(s.seconds * slow), "-i", join(outDir, mp4), "-vf", `fps=${s.fps / slow},scale=${s.width}:-2,drawtext=fontfile='C\\:/Windows/Fonts/consola.ttf':text='${label}':x=6:y=6:fontsize=14:fontcolor=white:box=1:boxcolor=black@0.6:boxborderw=3,tile=${s.cols}x${Math.ceil(count / s.cols)}:padding=4:color=black`, "-frames:v", "1", join(outDir, strip)]);

    const sorted = [...gaps].sort((a, b) => a - b);
    const times = frames.map((f) => f.t - t0);
    const stats = {
      frames: frames.length,
      fps: Math.round(1 / sorted[Math.floor(sorted.length / 2)]),
      longestGapMs: Math.round(sorted.at(-1) * 1000),
      slow,
      marks: marks.map((m) => ({ ...m, t: Math.round(m.t * 1000) })),
      stripFromMs: Math.round(from * 1000),
      // Every gap over 25 ms after the first action, as [at ms, gap ms]. At rest the page does
      // not paint, so a gap there is quiet, not a drop; a gap inside a motion is a drop.
      gaps: gaps.flatMap((g, i) => (g > 0.025 && times[i] >= firstAct ? [[Math.round(times[i] * 1000), Math.round(g * 1000)]] : [])),
    };
    // Frames at a step: the next N REAL paints after it, not the MP4 resampled. A dropped frame
    // is a large gap here, where a resampled strip would show the same picture twice. Each set
    // gets its change curve (§5f): how far each frame is from the picture before the step to the
    // picture the step settles on.
    const frameSets = [];
    marks.forEach((m, i) => {
      if (!m.frames) return;
      const from = t0 + m.t;
      const picked = frames.filter((f) => f.t >= from).slice(0, m.frames);
      const name = `${base}.s${i + 1}-${m.step}`;
      if (!picked.length) {
        note("frames", `step ${i + 1} (${m.step}): no paint after it — nothing moved, or the clip ended`);
        return;
      }
      // The step settles before the next ACTION (a wait or a probe starts at once and acts on nothing).
      const nextAct = marks.slice(i + 1).find((x) => !["wait", "probe", "snap"].includes(x.step));
      const next = nextAct ? t0 + nextAct.t : Infinity;
      const before = frames.filter((f) => f.t < from).at(-1) ?? picked[0];
      const settled = frames.filter((f) => f.t < next).at(-1) ?? picked.at(-1);
      // The viewport crop is for headless Edge's odd window; a dev frame is the window itself.
      const curve = changeCurve(picked, before, settled, m.region, from, win.dev ? { w: Infinity, h: Infinity } : { w: win.w, h: win.h });
      keepFrames(picked, from, join(outDir, name));
      frameStrip(picked, from, join(outDir, `${name}.png`), shot.strip?.width ?? 240, shot.strip?.cols ?? 6, { rec, curve, prev: before });
      const short = picked.length < m.frames ? ` (asked ${m.frames}; the clip ended or the page stopped painting)` : "";
      note("frames", `step ${i + 1} (${m.step}): ${picked.length} frames → ${name}/ and ${name}.png${short}`);
      if (curve) note("change", `step ${i + 1} (${m.step})${m.region ? ` in ${m.region.selector}` : ""}: ${curve.line}`);
      const done = settledOf(rec, pageRec, from, next, m.region);
      if (done) note("settled", `step ${i + 1} (${m.step}): settled +${done.ms} ms (last: ${done.last}) · ${done.ends} command ends, ${done.covers} cover loads, ${done.mosaics} mosaics, ${done.renders} list redraws`);
      frameSets.push({ step: i + 1, kind: m.step, count: picked.length, asked: m.frames, dir: name, strip: `${name}.png`, anchor: m.anchored ?? "runner", change: curve?.summary ? { ...curve.summary, settled: done?.ms ?? null } : null });
    });
    stats.marks = marks.map(({ pageT: _p, ...m }) => ({ ...m, t: Math.round(m.t * 1000) }));
    writeFileSync(
      join(outDir, `${base}.frames.json`),
      JSON.stringify({
        ...stats,
        times: times.map((t) => Math.round(t * 1000)),
        // The page's own record, as ms from the clip's start: its frames, stalls, inputs, marks.
        page: {
          periodMs: +rec.period.toFixed(2),
          screencastLagMs: rec.lag,
          rafs: rec.rafs.map((t) => Math.round(t - t0 * 1000)),
          inputs: rec.inputs.map((x) => ({ ...x, t: Math.round(x.t - t0 * 1000) })),
          longtasks: rec.longtasks.map((x) => ({ t: Math.round(x.t - t0 * 1000), d: Math.round(x.d) })),
          marks: rec.appMarks.map((x) => ({ ...x, t: Math.round(x.t - t0 * 1000) })),
        },
        changes: frameSets.map((s) => ({ step: s.step, ...s.change })),
        loads: loadSets,
      }),
    );
    const { gaps: _all, marks: _m, ...brief } = stats;
    // --raw: every real frame of the clip, named by its ms from the start.
    if (raw) keepFrames(frames, t0, join(outDir, `${base}.raw`));

    return { file: mp4, poster, strip, stats: { ...brief, drops: stats.gaps.length }, frameSets, loadSets };
  } finally {
    if (casting) await page.send("Page.stopScreencast").catch(() => {});
    if (guide.on) {
      guide.on = false;
      await evaluate(page, "window.__shotsGuide?.remove()").catch(() => {});
    }
    if (recording.on) {
      recording.on = false;
      await evaluate(page, "__shotsRec.stop()").catch(() => {});
    }
    off();
    rmSync(work, { recursive: true, force: true });
  }
}

/**
 * When a step's loading ends (LOADING-SET.md §3.5): the last command end (`ipc:*:end`), mosaic
 * (`mosaic:drawn`) and cover load in the step's region (all the page when it has none), from the
 * step's input to the next action. `from` / `until` are epoch seconds. Null when none came.
 */
function settledOf(rec, parts, from, until, region) {
  const lo = from * 1000;
  const hi = Number.isFinite(until) ? until * 1000 : Infinity;
  const inside = (x) => !region || (x.x < region.x + region.w && x.x + x.w > region.x && x.y < region.y + region.h && x.y + x.h > region.y);
  const inWin = (t) => t >= lo && t < hi;
  const ends = rec.appMarks.filter((x) => /^ipc:.*:end$/.test(x.name) && inWin(x.t));
  const mosaics = rec.appMarks.filter((x) => x.name === "mosaic:drawn" && inWin(x.t));
  const renders = rec.appMarks.filter((x) => x.name === "coll:render" && inWin(x.t));
  const covers = parts.flatMap((p) => p.loads ?? []).filter((x) => x.kind === "cover" && x.seen && inWin(x.t) && inside(x));
  const all = [...ends.map((x) => ({ t: x.t, what: x.name.slice(4, -4) })), ...mosaics.map((x) => ({ t: x.t, what: "a mosaic" })), ...covers.map((x) => ({ t: x.t, what: "a cover" }))];
  if (!all.length) return null;
  const last = all.reduce((a, b) => (b.t > a.t ? b : a));
  return { ms: Math.round(last.t - lo), last: last.what, ends: ends.length, covers: covers.length, mosaics: mosaics.length, renders: renders.length };
}

/** An element's box in CSS px, with the page width it was read at (frames are scaled to it). */
async function rectOf(page, selector) {
  await waitFor(page, selector);
  const r = await evaluate(page, `(() => { const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })()`);
  return { selector, ...r, winW: win.w };
}

const median = (xs) => {
  if (!xs.length) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : Math.round(((s[m - 1] + s[m]) / 2) * 10) / 10;
};

/**
 * The page's record, on one clock with the frames (§5f): each step's time becomes its input's
 * own timestamp (the runner sends it a few ms later than it reads the clock); the rAF period;
 * the screencast's lag behind the page's frame (a frame's time − the last rAF before it). A
 * negative or huge lag means the two clocks disagree, and the clock line says so.
 */
function mergeRecords(parts, marks, t0, frames) {
  const inputs = parts.flatMap((p) => p.inputs).sort((a, b) => a.t - b.t);
  const rafs = parts.flatMap((p) => p.rafs).sort((a, b) => a - b);
  const longtasks = parts.flatMap((p) => p.longtasks);
  const appMarks = parts.flatMap((p) => p.marks).filter((m) => m.t >= t0 * 1000 - 50).sort((a, b) => a.t - b.t);
  const INPUT_STEPS = new Set(["key", "click", "rightclick", "type", "drag", "wheel"]);
  marks.forEach((m, i) => {
    if (!INPUT_STEPS.has(m.step)) return;
    const until = marks[i + 1]?.pageT ?? Infinity;
    const hit = inputs.find((x) => x.t >= m.pageT - 1 && x.t < until);
    if (!hit) return;
    m.anchored = `${hit.type}${hit.key ? ` ${hit.key}` : ""}`;
    m.t = hit.t / 1000 - t0;
  });
  const gaps = rafs.slice(1).map((t, i) => t - rafs[i]);
  const period = median(gaps.filter((g) => g > 0)) || 1000 / 60;
  const lags = [];
  for (const f of frames) {
    const ms = f.t * 1000;
    let lo = 0;
    let hi = rafs.length - 1;
    let best = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (rafs[mid] <= ms) {
        best = mid;
        lo = mid + 1;
      } else hi = mid - 1;
    }
    if (best >= 0) lags.push(ms - rafs[best]);
  }
  const lag = Math.round(median(lags));
  const odd = !Number.isFinite(lag) || lag < 0 || lag > 100;
  const clockLine = `page rAF period ${period.toFixed(1)} ms (${Math.round(1000 / period)} Hz) · ${rafs.length} rAF · screencast lag median ${lag} ms${odd ? " — THE CLOCKS DISAGREE: read the frame times as the runner's, not the page's" : ""} · ${appMarks.length} app marks · ${longtasks.length} long tasks`;
  return { inputs, rafs, longtasks, appMarks, period, lag, clockLine };
}

/**
 * The pictures each step brought (UX-COVERUPS.md §7.13): every `<img>` the page inserted in view
 * (in the step's `region` when it has one) between this action and the next, from the recorder's
 * insert and load records. A picture is "ready" when it was complete as it went in (the cache),
 * "late" when it loaded after it, "made again" when the same picture had already been put in
 * during the clip (a redraw that rebuilt it). "Out of reading order": in the late arrivals, in
 * time order, how many land above, or left on the same line of, the one before them.
 */
const LOAD_STEPS = new Set(["key", "click", "rightclick", "type", "paste", "drag", "wheel", "reload", "clearCache"]);
function loadSummary(parts, marks, t0) {
  const added = parts.flatMap((p) => p.added ?? []).sort((a, b) => a.t - b.t);
  const loads = parts.flatMap((p) => p.loads ?? []).sort((a, b) => a.t - b.t);
  const inside = (x, r) => !r || (x.x < r.x + r.w && x.x + x.w > r.x && x.y < r.y + r.h && x.y + x.h > r.y);
  const out = [];
  marks.forEach((m, i) => {
    if (!LOAD_STEPS.has(m.step)) return;
    const from = (t0 + m.t) * 1000;
    const nextAct = marks.slice(i + 1).find((x) => LOAD_STEPS.has(x.step));
    const until = nextAct ? (t0 + nextAct.t) * 1000 : Infinity;
    const add = added.filter((x) => x.t >= from - 5 && x.t < until && x.kind !== "data" && x.seen && inside(x, m.region));
    if (!add.length) return;
    // A picture put in again (a redraw) is not a cache hit: count only first inserts as ready.
    const isAgain = (x) => added.some((y) => y.src === x.src && y.t < x.t - 1);
    const again = add.filter(isAgain).length;
    const first = add.filter((x) => !isAgain(x));
    const late = first.filter((x) => !x.complete);
    const landed = late.map((x) => ({ x, l: loads.find((l) => l.src === x.src && l.t >= x.t - 5) })).filter((p) => p.l);
    const order = [...landed].sort((a, b) => a.l.t - b.l.t);
    let outOfOrder = 0;
    for (let k = 1; k < order.length; k++) {
      const p = order[k - 1].l;
      const q = order[k].l;
      if (q.y < p.y - 8 || (Math.abs(q.y - p.y) <= 8 && q.x < p.x)) outOfOrder++;
    }
    const ms = (t) => Math.round(t - from);
    const times = order.map((p) => ms(p.l.t));
    const summary = {
      step: i + 1,
      kind: m.step,
      inView: first.length,
      covers: first.filter((x) => x.kind === "cover").length,
      mosaics: first.filter((x) => x.kind === "mosaic").length,
      ready: first.length - late.length,
      late: late.length,
      firstLate: times[0] ?? null,
      lastLate: times.at(-1) ?? null,
      notLoaded: late.length - landed.length,
      outOfOrder,
      madeAgain: again,
      mosaicAt: first.filter((x) => x.kind === "mosaic").map((x) => ms(x.t)),
    };
    summary.line =
      `${summary.inView} new pictures in view (covers ${summary.covers}, mosaics ${summary.mosaics}${summary.mosaicAt.length ? ` at ${summary.mosaicAt.map((t) => `+${t}`).join(", ")}` : ""}); ` +
      `ready at once ${summary.ready}; late ${summary.late}${times.length ? ` (+${summary.firstLate} … +${summary.lastLate} ms)` : ""}; ` +
      `not loaded by the end ${summary.notLoaded}; out of reading order ${outOfOrder}; made again by a redraw ${again}`;
    out.push(summary);
  });
  return out;
}

/** A frame as small grey pixels (96 px wide), cut to `region` when one is given, else to the
 *  page's viewport: headless Edge at times sends its whole 756×454 window, and the strip outside
 *  the page snaps where the page fades (2026-09-28). */
function greyOf(frame, region, view) {
  let crop = `crop=${Math.min(frame.w, view.w)}:${Math.min(frame.h, view.h)}:0:0,`;
  if (region) {
    const s = frame.w / region.winW;
    const x = Math.max(0, Math.round(region.x * s));
    const y = Math.max(0, Math.round(region.y * s));
    const w = Math.max(2, Math.min(frame.w - x, Math.round(region.w * s)));
    const h = Math.max(2, Math.min(frame.h - y, Math.round(region.h * s)));
    crop = `crop=${w}:${h}:${x}:${y},`;
  }
  return execFileSync("ffmpeg", ["-loglevel", "error", "-i", frame.file, "-vf", `${crop}scale=96:-2,format=gray`, "-f", "rawvideo", "-"], { maxBuffer: 1 << 24 });
}
const distance = (a, b) => {
  if (a.length !== b.length) return NaN;
  let s = 0;
  for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]);
  return s / a.length;
};

/**
 * The change curve of one step (§5f): for each real frame, how far it has come from the picture
 * before the step (`before`) to the picture the step settles on (`settled`, the last frame before
 * the next step). `onset` is the first frame 5 % of the way; 50 % and 90 % the first to reach
 * them. Times are ms from the step's input. A frame set with no visible change says so.
 */
const POP_SHARE = 0.08; // start value (LOADING-SET.md §3.5); tune it on the first loading run
function changeCurve(list, before, settled, region, from, view) {
  const greyOf_ = (f) => greyOf(f, region, view);
  try {
    const a = greyOf_(before);
    const z = greyOf_(settled);
    const total = distance(a, z);
    const ms = (f) => Math.round((f.t - from) * 1000);
    const greys = list.map(greyOf_);
    // A step that ends where it began (a reload: the card comes back as it was) has no whole
    // change; its pops are then measured against its largest move away from the first picture.
    const away = Math.max(0, ...greys.map((g) => distance(a, g)).filter(Number.isFinite));
    const scale = total >= 0.3 ? total : away;
    // A pop (LOADING-SET.md §3.5): a frame that differs from the one before it by POP_SHARE of
    // the step's whole change or more, so a large part of the box changed at once. A fade
    // spreads the same change over many frames and makes few pops or none.
    const jumps = greys.map((g, i) => {
      const j = distance(i ? greys[i - 1] : a, g) / scale;
      return Number.isFinite(j) ? j : null;
    });
    const pops = scale >= 0.3 ? jumps.flatMap((j, i) => (j !== null && j >= POP_SHARE ? [i] : [])) : [];
    const popText = ` · pops ${pops.length}${pops.length ? ` (${pops.map((i) => `+${ms(list[i])}`).join(", ")})` : ""}`;
    if (!(total >= 0.3)) {
      const line = scale >= 0.3 ? `no change at the end (the box comes back as it was; it moved up to ${away.toFixed(1)} grey levels on the way)${popText}` : "no visible change between the picture before the step and the one it settles on";
      return { per: list.map(() => null), pops: new Set(pops), summary: { visible: false, pops: pops.map((i) => ms(list[i])) }, line };
    }
    const per = greys.map((g) => {
      const fromStart = distance(a, g) / total;
      const toEnd = distance(g, z) / total;
      // A frame of another size (a resize, the window fault above) cannot be compared: no value.
      return Number.isFinite(fromStart) && Number.isFinite(toEnd) ? Math.max(0, Math.min(1, (fromStart + (1 - toEnd)) / 2)) : null;
    });
    const at = (p) => {
      const i = per.findIndex((v) => v !== null && v >= p);
      return i < 0 ? null : ms(list[i]);
    };
    const summary = { visible: true, onset: at(0.05), p50: at(0.5), p90: at(0.9), lastFrame: ms(list.at(-1)), settledAt: ms(settled), size: +total.toFixed(1), pops: pops.map((i) => ms(list[i])) };
    const t = (v) => (v === null ? `past +${summary.lastFrame}` : `+${v}`);
    return { per, pops: new Set(pops), summary, line: `onset ${t(summary.onset)} ms · 50% ${t(summary.p50)} · 90% ${t(summary.p90)}${popText} (from the input; change size ${summary.size} grey levels)` };
  } catch (e) {
    return { per: list.map(() => null), summary: { visible: false, error: String(e.message ?? e) }, line: `no curve: ${e.message ?? e}` };
  }
}

/** Copy real frames out, each named `<n>_+<ms>ms.jpg` from `from` (epoch s). */
function keepFrames(list, from, dir) {
  rmSync(dir, { recursive: true, force: true }); // a rerun replaces, never mixes
  mkdirSync(dir, { recursive: true });
  list.forEach((f, i) => copyFileSync(f.file, join(dir, `${String(i).padStart(3, "0")}_+${Math.round((f.t - from) * 1000)}ms.jpg`)));
}

/** One PNG of real frames. Each frame's label (§5f):
 *  - line 1: its ms from `from` (the step's input) and the gap before it. Red: the page itself
 *    stalled (a rAF gap over 1.5 periods, or a long task, in that gap). Yellow: the gap is over
 *    25 ms but the page kept its frames, so the screencast delivered late. White: on time.
 *  - line 2: what happened in that gap: inputs (`⌨ Enter`) and the app's marks (src/marks.ts).
 *  - line 3 and the bar at the bottom: the change curve, how far the frame is toward where the
 *    step settles.
 *  Frames of different sizes go on one top-left canvas, as in the MP4. */
function frameStrip(list, from, out, width, cols, ctx = null) {
  const tmp = mkdtempSync(join(tmpdir(), "deets-strip-"));
  const font = "fontfile='C\\:/Windows/Fonts/consola.ttf'";
  const pathArg = (p) => p.replace(/\\/g, "/").replace(/:/g, "\\:");
  try {
    // Even, as for the MP4: ffmpeg's pad rounds an odd size DOWN, below the frame (495 px).
    const W = Math.ceil(Math.max(...list.map((f) => f.w)) / 2) * 2;
    const H = Math.ceil(Math.max(...list.map((f) => f.h)) / 2) * 2;
    list.forEach((f, i) => {
      const ms = Math.round((f.t - from) * 1000);
      const prevT = i ? list[i - 1].t : ctx?.prev?.t ?? from;
      const gap = i ? Math.round((f.t - list[i - 1].t) * 1000) : null;
      let line1 = gap === null ? `+${ms} ms` : `+${ms} ms  gap ${gap}`;
      let color = "white";
      const lines = [];
      if (ctx?.rec) {
        const { rafs, period, longtasks, inputs, appMarks } = ctx.rec;
        const lo = prevT * 1000;
        const hi = f.t * 1000;
        let rafMax = 0;
        for (let k = 1; k < rafs.length; k++) if (rafs[k] > lo && rafs[k - 1] < hi) rafMax = Math.max(rafMax, rafs[k] - rafs[k - 1]);
        const lt = longtasks.filter((x) => x.t < hi && x.t + x.d > lo);
        // A missed page frame is printed; red is kept for one you would see at 60 Hz (over 25 ms)
        // or a long task: at 240 Hz a 12 ms gap is a miss, and it painted most labels red.
        const stall = rafMax > period * 1.5 || lt.length > 0;
        if (stall) {
          if (rafMax > 25 || lt.length) color = "0xff6b6b";
          line1 += `  stall ${Math.round(rafMax)}${lt.length ? ` LT${Math.round(Math.max(...lt.map((x) => x.d)))}` : ""}`;
        }
        if (!(rafMax > 25 || lt.length) && gap !== null && gap > 25) {
          color = "0xffd166";
          line1 += "  late";
        }
        const events = [
          ...inputs.filter((x) => x.t > lo && x.t <= hi).map((x) => `> ${x.key || x.type}`),
          ...appMarks.filter((x) => x.t > lo && x.t <= hi).map((x) => x.name),
        ];
        if (events.length) lines.push(events.join(", ").slice(0, 34));
      } else if (gap !== null && gap > 25) color = "0xff6b6b";
      const p = ctx?.curve?.per?.[i];
      if (p !== null && p !== undefined) lines.push(`change ${Math.round(p * 100)}%${ctx.curve.pops?.has(i) ? "  POP" : ""}`);
      else if (ctx?.curve?.pops?.has(i)) lines.push("POP");
      const txt = join(tmp, `t${String(i).padStart(3, "0")}.txt`);
      writeFileSync(txt, [line1, ...lines].join("\n"));
      const bar = p !== null && p !== undefined ? `,drawbox=x=0:y=ih-5:w=iw*${p.toFixed(3)}:h=5:color=0x4cc9f0:t=fill` : "";
      ffmpeg(["-i", f.file, "-vf", `pad=${W}:${H}:0:0:color=0x16161a,scale=${width}:-2,drawtext=${font}:textfile='${pathArg(txt)}':expansion=none:x=6:y=6:fontsize=13:line_spacing=2:fontcolor=${color}:box=1:boxcolor=black@0.65:boxborderw=3${bar}`, join(tmp, `l${String(i).padStart(3, "0")}.png`)]);
    });
    const c = Math.min(cols, list.length);
    ffmpeg(["-framerate", "1", "-i", join(tmp, "l%03d.png"), "-vf", `tile=${c}x${Math.ceil(list.length / c)}:padding=4:color=black`, "-frames:v", "1", out]);
  } finally {
    if (!process.env.SHOTS_DEBUG) rmSync(tmp, { recursive: true, force: true }); else console.log("[shots] kept", tmp);
  }
}

/** A JPEG's pixel size, from its start-of-frame marker. */
function jpegSize(buf) {
  for (let i = 2; i + 9 < buf.length; ) {
    if (buf[i] !== 0xff) return { w: 0, h: 0 };
    const marker = buf[i + 1];
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) };
    i += 2 + buf.readUInt16BE(i + 2);
  }
  return { w: 0, h: 0 };
}

function ffmpeg(args) {
  try {
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...args], { stdio: ["ignore", "ignore", "pipe"] });
  } catch (e) {
    if (process.env.SHOTS_DEBUG) console.log("[shots] ffmpeg failed:", JSON.stringify(args), String(e.stderr));
    throw new Error(`ffmpeg: ${String(e.stderr ?? e.message).trim().split("\n").at(-1)}`);
  }
}

// ── the contact sheet (F4) ───────────────────────────────────────────────────

function contactSheet(manifest) {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const byShot = new Map();
  for (const row of manifest.shots) {
    if (!byShot.has(row.id)) byShot.set(row.id, []);
    byShot.get(row.id).push(row);
  }
  const sections = [...byShot].map(([id, rows]) => {
    const tiles = rows
      .map((r) => {
        if (!r.file) return `<figure class="bad"><figcaption>${esc(r.look)} — ${esc(r.error ?? "not taken")}</figcaption></figure>`;
        const made = r.made ? ` · made ${esc(r.made.at.slice(0, 16).replace("T", " "))} @ ${esc(r.made.commit ?? "?")}${r.made.dirty ? "+changes" : ""}` : "";
        const note = (r.ok ? "" : " — kept from an earlier run") + made;
        if (r.kind === "clip") {
          const perf =
            (r.perf ?? []).map((p) => `<br><code>${esc(p)}</code>`).join("") +
            (r.frameSets ?? []).map((s) => `<br><a href="${esc(s.strip)}">step ${s.step} ${esc(s.kind)}: ${s.count} real frames</a>${s.change?.visible ? ` <code>${esc(changeText(s.change))}</code>` : ""}`).join("") +
            (r.repeat?.lines ?? []).map((l) => `<br><code>median: ${esc(l)}</code>`).join("");
          const errs = r.consoleErrors ? ` · <b class="err">${r.consoleErrors} error(s)</b>` : "";
          const which = `${r.variant ? ` · <b>${esc(r.variant)}</b> ${esc(r.change ?? "")}` : ""}${r.noisy ? ` · <b class="err">noisy (cpu ${r.cpu}%)</b>` : ""}`;
          return `<figure><video src="${esc(r.file)}" poster="${esc(r.poster ?? "")}" muted autoplay loop playsinline controls></video><figcaption>${esc(r.look)}${which} · <a href="${esc(r.strip ?? "")}">strip</a> · <a href="${esc(r.console ?? "")}">console</a>${errs}${note}${perf}</figcaption></figure>`;
        }
        return `<figure><a href="${esc(r.file)}"><img src="${esc(r.file)}" loading="lazy" alt="${esc(id)} in ${esc(r.look)}"></a><figcaption>${esc(r.look)}${note}</figcaption></figure>`;
      })
      .join("");
    const about = rows[0].about ? `<p>${esc(rows[0].about)}</p>` : "";
    return `<section><h2>${esc(id)} <small>${esc(rows[0].covers ?? "")}</small></h2>${about}<div class="grid">${tiles}</div></section>`;
  });
  const failed = manifest.shots.filter((r) => !r.ok).length;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Shots ${esc(manifest.version)}</title>
<style>
:root { color-scheme: light dark; --bg: #f6f6f4; --fg: #1d1d1f; --muted: #6e6e73; --line: #d9d9d6; --bad: #b3261e; }
@media (prefers-color-scheme: dark) { :root { --bg: #161618; --fg: #ececec; --muted: #9a9aa0; --line: #2c2c30; --bad: #ff8a80; } }
body { margin: 0; padding: 24px; background: var(--bg); color: var(--fg); font: 14px/1.4 system-ui, sans-serif; }
h1 { margin: 0 0 4px; font-size: 20px; } p { margin: 0 0 24px; color: var(--muted); }
h2 { font-size: 16px; margin: 32px 0 12px; } small { color: var(--muted); font-weight: normal; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 16px; }
code { font-size: 11px; } .err { color: var(--bad); }
figure { margin: 0; } video { width: 100%; border-radius: 6px; display: block; } a { color: inherit; } img { width: 100%; height: auto; border: 1px solid var(--line); border-radius: 6px; display: block; }
figcaption { color: var(--muted); font-size: 12px; margin-top: 4px; } .bad figcaption { color: var(--bad); }
</style></head><body>
<h1>Shots — DeetsMusic ${esc(manifest.version)}</h1>
<p>${esc(manifest.taken)} · ${manifest.shots.length} shots · ${failed ? `${failed} failed` : "none failed"}</p>
${sections.join("\n")}
</body></html>`;
}

// ── comparing (SHOTS.md §5f) ────────────────────────────────────────────────

/** The machine's CPU load over `ms`, in % (every core). */
async function cpuBusy(ms) {
  const read = () => cpus().reduce((a, c) => ({ idle: a.idle + c.times.idle, all: a.all + c.times.user + c.times.nice + c.times.sys + c.times.idle + c.times.irq }), { idle: 0, all: 0 });
  const a = read();
  await sleep(ms);
  const b = read();
  return Math.round(100 * (1 - (b.idle - a.idle) / Math.max(1, b.all - a.all)));
}
/** The noise gate: wait up to 8 s for the load to fall under --noise; return the last reading.
 *  bench.mjs refuses a noisy machine; a picture is still worth having, so here the row is marked. */
async function quietCpu() {
  let busy = await cpuBusy(500);
  const until = Date.now() + 8000;
  while (busy > noiseLimit && Date.now() < until) busy = await cpuBusy(1000);
  return busy;
}

const changeText = (c) => {
  const tail = `${c?.pops ? ` · pops ${c.pops.length}` : ""}${c?.settled !== undefined && c?.settled !== null ? ` · settled +${c.settled}` : ""}`;
  if (!c?.visible) return `no change at the end${tail}`;
  const t = (v) => (v === null || v === undefined ? `>${c.lastFrame}` : `+${v}`);
  const pops = c.pops ? ` · pops ${c.pops.length}` : "";
  const settled = c.settled !== undefined && c.settled !== null ? ` · settled +${c.settled}` : "";
  return `onset ${t(c.onset)} · 50% ${t(c.p50)} · 90% ${t(c.p90)} ms${pops}${settled}`;
};

const PERF_LINE = /^(.*?) (\d+) ms · (\d+) frames @\d+ Hz · dropped \d+ \(([\d.]+)%\) · worst (\d+) ms/;
/** --repeat: the median of each frames line (by its name) and of each step's curve, with the
 *  range of the dropped share, so a noisy run shows as a wide range, not as a number. */
function medianOfRuns(runs) {
  const groups = new Map();
  for (const run of runs)
    for (const line of run.perf) {
      const m = PERF_LINE.exec(line);
      if (!m) continue;
      if (!groups.has(m[1])) groups.set(m[1], []);
      groups.get(m[1]).push({ ms: +m[2], frames: +m[3], pct: +m[4], worst: +m[5] });
    }
  const lines = [];
  const perf = [];
  for (const [name, xs] of groups) {
    const pcts = xs.map((x) => x.pct);
    const row = { name, n: xs.length, ms: median(xs.map((x) => x.ms)), frames: median(xs.map((x) => x.frames)), dropped: median(pcts), droppedMin: Math.min(...pcts), droppedMax: Math.max(...pcts), worst: median(xs.map((x) => x.worst)) };
    perf.push(row);
    lines.push(`frames ${name} ${row.ms} ms · ${row.frames} frames · dropped ${row.dropped}% (${row.droppedMin}–${row.droppedMax}) · worst ${row.worst} ms · ${row.n} runs`);
  }
  const steps = [...new Set(runs.flatMap((r) => r.changes.map((c) => c.step)))];
  const changes = steps.map((step) => {
    const cs = runs.map((r) => r.changes.find((c) => c.step === step)).filter((c) => c?.visible);
    const med = (k) => {
      const v = cs.map((c) => c[k]).filter((x) => x !== null && x !== undefined);
      return v.length ? median(v) : null;
    };
    const c = { step, visible: cs.length > 0, onset: med("onset"), p50: med("p50"), p90: med("p90"), lastFrame: med("lastFrame") };
    lines.push(`step ${step}: ${changeText(c)}`);
    return c;
  });
  return { perf, changes, lines };
}

/** Beside each other: for each step with frames, one PNG with each variant's strip under a
 *  banner (its change and its curve), and the same rows in compare.txt. */
function compareRows(rows, outDir) {
  const ok = rows.filter((r) => r.ok);
  if (ok.length < 2) return;
  const text = [`${ok[0].id} · ${ok[0].look} · ${new Date().toISOString()}`];
  const steps = [...new Set(ok.flatMap((r) => (r.frameSets ?? []).map((s) => s.step)))];
  for (const step of steps) {
    const sets = ok.map((r) => ({ r, s: (r.frameSets ?? []).find((x) => x.step === step) })).filter((x) => x.s);
    if (sets.length < 2) continue;
    const banners = sets.map(({ r, s }) => {
      const c = r.repeat?.changes.find((x) => x.step === step) ?? s.change;
      const perf = r.repeat ? r.repeat.lines.filter((l) => l.startsWith("frames ")).join(" | ") : (r.perf ?? []).join(" | ");
      return { file: join(outDir, s.strip), line: `${r.variant}: ${r.change} — ${changeText(c)}${r.noisy ? " — NOISY" : ""}`, perf };
    });
    for (const b of banners) text.push(`  step ${step}  ${b.line}`, `           ${b.perf}`);
    const name = `${ok[0].id}.${ok[0].look}.s${step}.vs.png`;
    const tmp = mkdtempSync(join(tmpdir(), "deets-vs-"));
    try {
      const args = [];
      const chains = [];
      banners.forEach((b, i) => {
        const txt = join(tmp, `b${i}.txt`);
        writeFileSync(txt, b.line);
        args.push("-i", b.file);
        const p = txt.replace(/\\/g, "/").replace(/:/g, "\\:");
        chains.push(`[${i}:v]pad=iw:ih+30:0:30:color=0x101014,drawtext=fontfile='C\\:/Windows/Fonts/consola.ttf':textfile='${p}':expansion=none:x=8:y=8:fontsize=16:fontcolor=white[v${i}]`);
      });
      // vstack needs one width: pad each to the widest (a set with fewer frames than columns is narrower).
      const W = Math.max(...banners.map((b) => pngSize(b.file).w));
      const padded = banners.map((_, i) => `[v${i}]pad=${W}:ih:0:0:color=0x101014[w${i}]`);
      ffmpeg([...args, "-filter_complex", `${chains.join(";")};${padded.join(";")};${banners.map((_, i) => `[w${i}]`).join("")}vstack=inputs=${banners.length}`, "-frames:v", "1", join(outDir, name)]);
      text.push(`           → ${name}`);
    } catch (e) {
      text.push(`           (no side-by-side image: ${e.message ?? e})`);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  }
  for (const l of text) log(`vs ${l}`);
  appendFileSync(join(outDir, "compare.txt"), text.join("\n") + "\n\n");
}

/** A PNG's pixel size, from its header. */
function pngSize(file) {
  const b = readFileSync(file);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
}

// ── the run ──────────────────────────────────────────────────────────────────

// shots.json → shots/<version>/; another list → shots/<list name>/<version>/ (motion.json →
// shots/motion/0.25.1/); --slow n adds `-slow<n>`. So a debug run never lands among the shots of
// a version. --out names any other place.
const listName = listFile === join(root, "docs", "guide", "shots.json") ? "" : basename(listFile, ".json");
// A scratch run writes beside its list, no version folder: it is for now, not for a release.
const outDir = `${oneArg("--out")
  ? resolve(oneArg("--out"))
  : scratch
    ? join(scratchDir, `${scratch}${slow !== 1 ? `-slow${slow}` : ""}`)
    : join(root, "shots", listName, `${version}${slow !== 1 ? `-slow${slow}` : ""}`)}${tag ? `-${tag}` : ""}`;
mkdirSync(outDir, { recursive: true });
const manifestPath = join(outDir, "manifest.json");
const previous = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, "utf8")) : { shots: [] };
const rowKey = (r) => `${r.id}|${r.look}|${r.variant ?? ""}`;
const results = new Map(previous.shots.map((r) => [rowKey(r), r]));

const shots = list.shots.filter((s) => !only.size || only.has(s.id));
if (only.size && !shots.length) throw new Error(`[shots] no shot named ${[...only].join(", ")}`);

let taken = 0;
let failed = 0;
let skipped = 0;
const MADE = madeInfo(); // once per run: every shot of a run is made from the same tree
try {
  log(`DeetsMusic ${version} — ${shots.length} shot(s); ${THEMES.length} themes × ${SKINS.length} skins → ${outDir}`);
  if (VARIANTS.length > 1) for (const v of VARIANTS) log(`variant ${v.label}: ${v.desc}`);
  rmSync(join(outDir, "compare.txt"), { force: true }); // this run's comparison only
  if (repeat > 1) log(`each shot ${repeat} times; the log gives the medians`);
  log(`cpu ${await cpuBusy(1000)}% now; a shot waits for under ${noiseLimit}% (--noise)`);
  // The demo and Chrome for Testing start only for a demo shot; the dev app is attached only for a
  // dev shot (it is never started or stopped here).
  let demoUrl = null;
  let page = null;
  const demoPage = async () => {
    if (page) return page;
    demoUrl = await startDemo();
    log(`demo on ${demoUrl}`);
    page = cdp(await startBrowser());
    await page.ready;
    await page.send("Page.enable");
    await page.send("Runtime.enable");
    await page.send("Log.enable");
    await page.send("Animation.enable");
    listenConsole(page);
    await page.send("Runtime.addBinding", { name: "__shotsWindow" }); // kept across loads
    page.on("Fetch.requestPaused", (e) => void coverPaused(page, e)); // --latency's cover holds
    listenWindow(page);
    // Motion on: a picture is taken after it settles, and a clip needs it (SHOTS.md §5).
    await page.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
    return page;
  };
  let devPage = null;
  const devPageGet = async () => {
    if (devPage) return devPage;
    const t = await devTarget();
    devPage = cdp(t.url);
    await devPage.ready;
    await devPage.send("Page.enable");
    await devPage.send("Runtime.enable");
    await devPage.send("Log.enable");
    await devPage.send("Animation.enable");
    listenConsole(devPage);
    log(`dev app on CDP port ${t.port}`);
    return devPage;
  };

  for (const shot of shots) {
    if (shot.source !== "demo" && shot.source !== "dev") {
      log(`skip ${shot.id}: no source "${shot.source}"`);
      skipped++;
      continue;
    }
    // `"*"` in a look is every theme or every skin: `{ "theme": "moonlight", "skin": "*" }` is
    // one theme in each skin, the set for motion (a skin owns its motion tokens). A dev shot is
    // the app as it is, unless the shot itself names `looks` (each one is put back after).
    const expand = (ls) =>
      ls
        .flatMap((l) => (l.theme === "*" ? THEMES : [l.theme]).flatMap((theme) => (l.skin === "*" ? SKINS : [l.skin]).map((skin) => ({ theme, skin }))))
        .filter((l) => !lookFilter.size || lookFilter.has(lookId(l)));
    const looks = shot.source === "dev"
      ? (shot.looks ? expand(shot.looks) : [DEV_LOOK])
      : expand(shot.looks ?? list.looks ?? ALL_LOOKS);
    for (const look of looks) {
      const rows = [];
      for (const variant of VARIANTS) {
        const row = { id: shot.id, kind: shot.kind, look: lookId(look), variant: variant.label || undefined, change: variant.label ? variant.desc : undefined, covers: shot.covers, size: shot.size, source: shot.source, about: shot.about };
        const key = rowKey(row);
        const runs = [];
        try {
          for (let r = 1; r <= repeat; r++) {
            // The noise gate (§5f): wait for a quiet CPU; a shot taken over the limit is marked.
            const cpu = await quietCpu();
            const out = shot.source === "dev"
              ? await shootDev(await devPageGet(), shot, outDir, variant, look)
              : await shoot(await demoPage(), demoUrl, shot, look, outDir, variant, r);
            runs.push({ cpu, perf: out.perf ?? [], changes: (out.frameSets ?? []).map((s) => ({ step: s.step, ...s.change })), loads: out.loadSets ?? [] });
            Object.assign(row, out, { cpu, noisy: cpu > noiseLimit || undefined });
            const tagLine = `${variant.label ? ` [${variant.label}]` : ""}${repeat > 1 ? ` run ${r}/${repeat}` : ""} · cpu ${cpu}%${cpu > noiseLimit ? " NOISY" : ""}`;
            log(`ok   ${row.file}${tagLine}${row.consoleErrors ? ` — ${row.consoleErrors} console error(s), see ${row.console}` : ""}`);
            for (const p of row.perf ?? []) log(`       frames ${p}`);
            for (const s of row.frameSets ?? []) log(`       step ${s.step} (${s.kind}, from ${s.anchor}): ${s.count}/${s.asked} real frames → ${s.strip}${s.change ? ` · ${changeText(s.change)}` : ""}`);
            for (const s of row.loadSets ?? []) log(`       loads step ${s.step} (${s.kind}): ${s.line}`);
          }
          if (repeat > 1) {
            row.repeat = medianOfRuns(runs);
            log(`       median of ${repeat}${variant.label ? ` [${variant.label}]` : ""} (cpu ${runs.map((x) => x.cpu).join("/")}%):`);
            for (const l of row.repeat.lines) log(`         ${l}`);
          }
          row.ok = true;
          row.at = new Date().toISOString();
          // Staleness (above): a new take starts with no reads; the old take's reads were of
          // the old files.
          row.made = { at: row.at, version, ...MADE, list: relPath(listFile), args: argv.join(" ") };
          const base = String(row.console).replace(/\.console\.txt$/, "");
          writeFileSync(join(outDir, `${base}.meta.json`), JSON.stringify({ id: row.id, look: row.look, variant: row.variant, source: row.source, covers: row.covers, made: row.made, accessed: [] }, null, 2));
          taken++;
        } catch (e) {
          // The last good capture stays, and the report says this one failed (SHOTS.md §6).
          const old = results.get(key);
          const b = `${shot.id}.${lookId(look)}${variant.label ? `.${variant.label}` : ""}`;
          Object.assign(row, { ok: false, error: String(e.message ?? e), file: old?.file, poster: old?.poster, strip: old?.strip, stats: old?.stats, at: old?.at, console: `${b}.console.txt` });
          failed++;
          log(`FAIL ${shot.id} ${lookId(look)}${variant.label ? ` [${variant.label}]` : ""} — ${row.error}`);
        }
        results.set(key, row);
        rows.push(row);
      }
      if (VARIANTS.length > 1) compareRows(rows, outDir);
    }
  }
  page?.close();
  devPage?.close(); // the socket only: the dev app keeps running
} finally {
  cleanup();
}

const manifest = { version, taken: new Date().toISOString(), shots: [...results.values()] };
writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
writeFileSync(join(outDir, "index.html"), contactSheet(manifest));
log(`${taken} taken, ${failed} failed, ${skipped} skipped → ${outDir}`);
log(`contact sheet: ${join(outDir, "index.html")}`);
process.exit(failed ? 1 : 0);
