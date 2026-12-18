import type { SkinName, ThemeName } from "./look-ids";
import { schemeFor, titlebarEdge, type Scheme } from "./appearance-colors";

export const palette = {
  canvas: "Background", "card-background": "Card background", surface: "Menu background",
  "control-background": "Control background", "field-background": "Field background",
  title: "Headings", text: "Text", subtext: "Secondary text", icons: "Icons",
  accent: "Accent", "playback-accent": "Playback accent", "surface-hover": "Hover",
  border: "Border", "card-border": "Card border", "control-border": "Control border",
  pause: "Minimize", go: "Maximize", stop: "Close",
};
export const decorations: Record<SkinName, Record<string,string>> = {
  vanilla: {}, metal: {},
  press: { "print-shadow":"Print shadow", "wallpaper-dots":"Wallpaper dots", "record-detail":"Record detail" },
  ocean: { "ocean-water-top":"Surface water", "ocean-water-bottom":"Deep water", "ocean-swell-ink":"Wave crests", "sand-color":"Sand" },
  glass: { "aurora-one":"Aurora 1", "aurora-two":"Aurora 2", "aurora-three":"Aurora 3", "card-glow":"Card glow" },
  cyber: { "grid-color":"Grid", "storm-color":"Storm" },
  happy: {
    "sky-dawn":"Dawn upper", "sky-dawn-low":"Dawn lower", "sky-day":"Day upper", "sky-day-low":"Day lower",
    "sky-dusk":"Dusk upper", "sky-dusk-low":"Dusk lower", "sky-night":"Night upper", "sky-night-low":"Night lower",
  },
};
const decorative = new Set(Object.values(decorations).flatMap(d => Object.keys(d)));
export function activeEdits(edits: CustomTheme["edits"], skin: SkinName) {
  return Object.entries(edits).filter(([key]) => !decorative.has(key) || Object.prototype.hasOwnProperty.call(decorations[skin], key));
}
export const corners = {
  "panel-radius": "Cards", "radius-panel": "Menus", "radius-control": "Controls",
  "lib-pill-radius": "Pills", "lib-tile-radius": "Tiles", "lib-row-art-radius": "Artwork", "scrollbar-radius": "Scrollbars",
};
export const fonts = ["Anton", "IBM Plex Mono", "Cinzel", "Spectral", "Orbitron", "Rajdhani", "Baloo 2", "Quicksand",
  "Pixelify Sans", "Liberation Serif", "Liberation Sans", "Segoe UI", "Bahnschrift"];
export const typeKeys = ["font-title", "font-body"] as const;
export const builtins = ["lilac","green","sepia","moonlight","black-yellow","black-red"];
export const themeKey = "deets.customThemes";
export type CustomTheme = {
  id: ThemeName;
  name: string;
  base: ThemeName;
  skin: SkinName;
  edits: Record<string, string>;
};
export function validTheme(t: CustomTheme): boolean {
  return !!t && typeof t.id === "string" && /^custom-[a-f0-9-]{36}$/.test(t.id)
    && typeof t.name === "string" && !!t.name.trim() && t.name.length <= 40
    && builtins.includes(t.base) && ["press","ocean","glass","cyber","metal","happy","vanilla"].includes(t.skin)
    && !!t.edits && typeof t.edits === "object" && !Array.isArray(t.edits)
    && Object.entries(t.edits).every(([k,v]) => typeof v === "string" && (
      Object.prototype.hasOwnProperty.call(palette,k) || decorative.has(k) ? /^#[a-f0-9]{6}$/i.test(v) :
      Object.prototype.hasOwnProperty.call(corners,k) ? /^(?:[0-9]|1[0-9]|2[0-4])px$/.test(v) :
      typeKeys.some(key => key === k) && fonts.includes(v)));
}
export function readThemes(): CustomTheme[] {
  try {
    const stored = JSON.parse(localStorage.getItem(themeKey) ?? "[]");
    return Array.isArray(stored) ? stored.filter(validTheme) : [];
  } catch { return []; }
}
export const themes = readThemes();
export function keepDraft(saved: CustomTheme, draft: CustomTheme): boolean {
  const keys = new Set([...Object.keys(saved.edits), ...Object.keys(draft.edits)]);
  let changed = Number(saved.skin !== draft.skin);
  for (const k of keys) if (saved.edits[k] !== draft.edits[k]) changed++;
  return changed > 3;
}
export const customTheme = (id?: string) => themes.find(t => t.id === id);
export function saveTheme(t: CustomTheme): void {
  if (!validTheme(t)) throw new Error("Check the name and theme values.");
  const next = themes.filter(other => other.id !== t.id);
  if (next.some(other => other.name.toLowerCase() === t.name.toLowerCase())) throw new Error("That name is in use.");
  next.push(t);
  localStorage.setItem(themeKey, JSON.stringify(next));
  themes.splice(0, themes.length, ...next);
}

// Restrict writes to known roles. Keep the built-in data-theme for derived colors,
// Metal paints and skin-specific CSS selectors.
const applied = new WeakMap<HTMLElement, string[]>();
export function applyEdits(el: HTMLElement, t?: CustomTheme, draggingFrom?: Scheme): void {
  for (const k of applied.get(el) ?? []) el.style.removeProperty(k);
  const keys: string[] = [];
  const put = (k: string, v: string) => {
    keys.push("--" + k);
    el.style.setProperty("--" + k, v);
  };
  // The CSS defaults already match each unedited canvas, including brass.
  // Clearing the edit lets the current skin supply its own scheme again.
  if (t?.edits.canvas) {
    keys.push("color-scheme");
    el.style.colorScheme = schemeFor(t.edits.canvas, draggingFrom);
    put("metal-floor", t.edits.canvas);
  }
  if (t) {
    const skin = (el.dataset.skin ?? document.documentElement.dataset.skin ?? t.skin) as SkinName;
    const metal = skin === "metal";
    const brass = t.base === "sepia" && metal;
    const baseLight = builtins.indexOf(t.base) < 3 && !brass;
    const light = t.edits.canvas ? el.style.colorScheme === "light" : baseLight;
    const menu = t.edits.surface ? schemeFor(t.edits.surface) : baseLight ? "light" : "dark";
    put("menu-scheme",menu);
    if (t.edits.canvas) {
      // Keep the band and its text a contrasting pair when a draft
      // reverses the original background without changing the text.
      put("np-band","color-mix(in srgb, var(--glyph-dark) var(--np-band-strength), transparent)");
      put("np-band-ink","var(--glyph-light)");
    }
    const edge = (v: string, alpha: number) => "color-mix(in srgb, " + v + " " + alpha + "%, transparent)";
    const thin = metal ? (light ? 22 : 12) : light ? 16 : 14;
    const strong = metal ? thin : 30;
    for (const [k,v] of activeEdits(t.edits,skin)) {
      if (k === "go" || k === "stop" || k === "pause") {
        put("window-" + k, v);
        put("glyph-" + k, schemeFor(v) === "light" ? "var(--glyph-dark)" : "var(--glyph-light)");
      } else if (k === "card-border" || k === "border" || k === "control-border") {
        put(k, edge(v,k === "card-border" ? strong : thin));
        if (k === "control-border") put("control-edge",edge(v,strong));
      } else if (k === "wallpaper-dots" || k === "grid-color" || k === "sand-color") {
        put(k,edge(v,k === "wallpaper-dots" ? 30 : thin));
      } else if (k === "card-background") {
        put(metal ? "metal" : k,v);
        put("card-inset",v);
      } else if (k === "control-background") {
        put(k,v);
        put("control-square",v);
      } else if (k === "icons") {
        put(k,v);
        put("muted-icon",v);
      } else if (k === "playback-accent" || k === "accent") {
        put(k,v);
        if (k === "accent") put("favorite-accent",v);
        put(k + "-ink",schemeFor(v) === "light" ? "var(--glyph-dark)" : "var(--glyph-light)");
      } else if (k.startsWith("font-")) put(k, '"' + v + '", sans-serif');
      else put(k, v);
    }
    // Match protected marks to the surface carrying them. Neither a dark
    // window nor a light menu determines the color of a control inside it.
    const card = t.edits["card-background"];
    if (card || t.edits.canvas) put("card-scheme", card ? schemeFor(card) : baseLight ? "light" : "dark");
    const control = t.edits["control-background"];
    if (control || t.edits.canvas || t.edits.surface) {
      put("control-scheme",control ? schemeFor(control) : baseLight ? "light" : "dark");
    }
    if (card) {
      put("focus-ink","contrast-color(var(--card-background))");
      put("now-mark","contrast-color(var(--card-background))");
      put("np-listen-ink","contrast-color(var(--card-background))");
      put("np-listen-sub","var(--np-listen-ink)");
    }
    if (t.edits.accent) {
      put("option-fill","var(--picked)");
      put("scrollbar",edge(t.edits.accent, light || brass ? 26 : 22));
      put("scrollbar-hover",edge(t.edits.accent, brass ? 46 : light ? 44 : 40));
    }
    if (t.edits["radius-panel"]) put("lib-pop-radius", t.edits["radius-panel"]);
    // Only the window and tray have a title bar. Read resolved defaults
    // here so Metal's floor and adjusted inks take part in the comparison.
    if (el === document.documentElement && ["canvas","title","icons","subtext","text","accent"].some(k => t.edits[k])) {
      const style = getComputedStyle(el);
      const color = (key: string) => style.getPropertyValue("--" + key).trim();
      const canvas = color("canvas");
      for (const role of ["title","muted-icon","subtext","text","accent"]) {
        const ink = color(role);
        if (!/^#[0-9a-f]{6}$/i.test(ink) || !/^#[0-9a-f]{6}$/i.test(canvas)) continue;
        const edge = titlebarEdge(ink, canvas, role === "title" ? 4.5 : 3);
        if (edge) put("bar-" + role + "-edge", "var(--glyph-" + edge + ")");
      }
    }
  }
  applied.set(el, keys);
  // Inline changes can leave both look IDs unchanged. Notify the existing
  // paint observers without watching their own style writes.
  if (el === document.documentElement) {
    const colors = ["canvas","surface","card-background","control-background","title","subtext","playback-accent",
      "border","ocean-water-top","ocean-water-bottom","ocean-swell-ink"].flatMap(k => t?.edits[k] ? [k + t.edits[k]] : []);
    if (colors.length) {
      const value = colors.join(" ") + el.style.colorScheme;
      if (el.dataset.themeColors !== value) el.dataset.themeColors = value;
    } else delete el.dataset.themeColors;
  }
}
export function showTheme(el: HTMLElement, id: string, t: CustomTheme | undefined = customTheme(id)): void {
  el.dataset.theme = t?.base ?? (builtins.includes(id) ? id : "lilac");
  if (t) el.dataset.customTheme = t.id;
  else delete el.dataset.customTheme;
  applyEdits(el, t);
}
export function shownTheme(): ThemeName {
  const d = document.documentElement.dataset;
  return (d.customTheme ?? d.theme) as ThemeName;
}
