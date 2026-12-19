import { applyEdits, corners, customTheme, decorations, fonts, keepDraft, palette, saveTheme, shownTheme, typeKeys, type CustomTheme } from "./custom-themes";
import { pickLook } from "./look";
import { syncThemes, THEME_OPTIONS } from "./look-schedule";
import { enterRows } from "./pop";
import { effective, onSettingsChange } from "./settings-store";
import { countUse } from "./use-counts";
import { currentSkin, paintSkin, type SkinName } from "./skin";
import { paintTheme } from "./theme";
import { makePicker } from "./theme-picker";
import { luminance, type Scheme } from "./appearance-colors";
import "./styles/theme-editor.css";

const hex = /^#[0-9a-f]{6}$/i;

// Read the actual skin (including Metal adjustments), without the draft or saved overrides.
// Resolve color-mix and alpha to sRGB through a single offscreen pixel.
function defaults() {
  const root = document.documentElement;
  applyEdits(root);
  const style = getComputedStyle(root);
  const probe = document.createElement("canvas");
  probe.hidden = true;
  probe.width = probe.height = 1;
  document.body.append(probe);
  const pixel = probe.getContext("2d", { willReadFrequently: true })!;
  const values: Record<string,string> = {};
  for (const k of [...Object.keys(palette), ...Object.keys(decorations[currentSkin()])]) {
    pixel.clearRect(0,0,1,1);
    // Read edge RGB before alpha premultiplication loses precision.
    // Canvas fillStyle alone cannot evaluate light-dark() in the skin's
    // color scheme. Resolve the CSS color first, including nested mixes.
    probe.style.color = "var(--" + k + ")";
    const value = getComputedStyle(probe).color;
    pixel.fillStyle = value.replace(/^rgba\(([^,]+,[^,]+,[^,]+),[^)]+\)$/, "rgb($1)");
    pixel.fillRect(0,0,1,1);
    values[k] = "#" + Array.from(pixel.getImageData(0,0,1,1).data.slice(0,3), n => n.toString(16).padStart(2,"0")).join("").toUpperCase();
  }
  probe.remove();
  for (const k of [...typeKeys,...Object.keys(corners)]) values[k] = style.getPropertyValue("--" + k).trim();
  return values;
}

type Session = { draft: CustomTheme; saved: CustomTheme; copy: boolean; name: string };
export function makeThemeEditor(panel: HTMLElement) {
  const page = document.documentElement;
  const drafts = new Map<string, Session>();
  let session: Session | undefined;
  let original: Record<string,string> = {};
  const host = document.createElement("div");
  host.className = "theme-editor";
  host.innerHTML = `
    <button type="button" class="sound__chip" id="theme-reset">Reset to default</button>
    <div id="theme-edit" hidden>
      <div class="theme-scroll app-scroll">
        <div class="theme-sample" aria-label="Theme preview">
          <span class="theme-cover" aria-hidden="true">♪</span>
          <div><strong></strong><span></span></div>
          <i></i><i></i><i></i>
        </div>
        <details><summary>Colors <span id="theme-strip"></span></summary><div id="theme-colors"></div></details>
        <details id="theme-decoration"><summary></summary><div></div></details>
        <div class="theme-line"><strong>Fonts</strong><button class="sound__chip" id="theme-reset-fonts">Use skin fonts</button></div>
        <div class="theme-pair"><label>Headings<select id="theme-heading"></select></label><label>Body<select id="theme-body"></select></label></div>
        <div class="theme-line"><strong>Corners</strong><button class="sound__chip" id="theme-reset-corners">Use skin corners</button></div>
        <div id="theme-round"></div>
        <details><summary>Individual corners</summary><div id="theme-corners"></div></details>
      </div>
      <form>
        <div id="theme-modes" class="theme-pair"><button class="sound__pill" type="button">Update theme</button><button class="sound__pill" type="button">Save as new</button></div>
        <label for="theme-name">Theme name</label>
        <div class="theme-line"><input id="theme-name" maxlength="40" autocomplete="off" placeholder="Name your theme"><button id="theme-save" class="sound__chip">Save</button><button id="theme-cancel" type="button" class="sound__chip">Cancel</button></div>
        <div id="theme-error" role="alert"></div>
        <div id="theme-warning" role="status"></div>
      </form>
    </div>`;
  panel.append(host);
  const find = <T extends HTMLElement = HTMLElement>(sel: string) => host.querySelector<T>(sel)!;
  const resetAll = find<HTMLButtonElement>("#theme-reset");
  const edit = find("#theme-edit");
  const name = find<HTMLInputElement>("#theme-name");
  const save = find<HTMLButtonElement>("#theme-save");
  const modes = find("#theme-modes");
  const [update, copy] = modes.querySelectorAll("button");
  const error = find("#theme-error");
  const warning = find("#theme-warning");
  let draggingFrom: Scheme | undefined;
  const attach = makePicker(host, dragging => {
    if (dragging) draggingFrom = getComputedStyle(page).colorScheme as Scheme;
    else {
      draggingFrom = undefined;
      preview();
    }
  });
  const picker = find("#appearance-picker");
  const sample = find(".theme-sample");
  const cover = find(".theme-cover");
  function updateSample() {
    find(".theme-sample strong").textContent = document.querySelector("#np-title .np__title-text")?.textContent || "Now Playing";
    find(".theme-sample div span").textContent = document.querySelector("#np-artist")?.textContent || "DeetsMusic";
    const art = document.querySelector<HTMLImageElement>("#np-art img");
    // Reuse decoded cover pixels. Never fetch art to preview a theme.
    if (art?.complete && art.naturalWidth) {
      const canvas = document.createElement("canvas");
      canvas.height = canvas.width = 128;
      canvas.getContext("2d")?.drawImage(art,0,0,128,128);
      cover.replaceChildren(canvas);
    } else cover.textContent = "♪";
  }
  const song = new MutationObserver(updateSample);
  const decoration = find<HTMLDetailsElement>("#theme-decoration");
  function makeRow([key,label]: [string,string]) {
    const line = document.createElement("div");
    line.className = "theme-color";
    line.innerHTML = `<label for="sw-${key}">${label}</label><button id="sw-${key}" class="sound__chip"></button><input aria-label="${label} hex" maxlength="7" spellcheck="false"><button class="sound__chip" aria-label="Reset ${label}">↶</button>`;
    const [sw, reset] = line.querySelectorAll("button");
    const field = line.querySelector("input")!;
    const dot = document.createElement("i");
    if (["canvas","title","text","go","stop","pause"].includes(key)) find("#theme-strip").append(dot);
    (key in palette ? find("#theme-colors") : find("#theme-decoration div")).append(line);
    attach(sw,field);
    field.oninput = () => {
      if (/^[0-9a-f]{6}$/i.test(field.value)) field.value = "#" + field.value;
      if (hex.test(field.value)) change(key,field.value.toUpperCase());
      else { reset.style.visibility = ""; validate(); }
    };
    reset.onclick = () => { field.value = original[key]; change(key); };
    return { key, field, sw, reset, dot };
  }
  const sharedRows = Object.entries(palette).map(makeRow);
  let rows = sharedRows;

  const selects = typeKeys.map((key,i) => {
    const sel = find<HTMLSelectElement>(i ? "#theme-body" : "#theme-heading");
    sel.add(new Option("Skin default",""));
    for (const f of fonts) {
      const opt = new Option(f,f);
      opt.style.fontFamily = '"' + f + '"';
      sel.add(opt);
    }
    sel.onchange = () => change(key,sel.value);
    return sel;
  });
  const radii = Object.keys(corners);
  const sliders = Object.entries({ all: "Roundness", ...corners }).map(([key,label]) => {
    const line = document.createElement("label");
    line.className = "theme-range";
    line.innerHTML = `${label}<input type="range" min="0" max="24"><output></output>`;
    find(key === "all" ? "#theme-round" : "#theme-corners").append(line);
    const slider = line.querySelector("input")!;
    slider.oninput = () => {
      for (const k of key === "all" ? radii : [key]) set(k,slider.value + "px");
      preview();
    };
    return { slider, output: line.querySelector("output")! };
  });
  function set(key: string, value?: string) {
    const edits = session!.draft.edits;
    if (!value || value === original[key]) delete edits[key];
    else edits[key] = value;
  }
  function change(key: string, value?: string) { set(key,value); preview(); }
  function reset(keys: readonly string[]) {
    keys.forEach(k => set(k));
    preview();
  }
  find("#theme-reset-fonts").onclick = () => reset(typeKeys);
  find("#theme-reset-corners").onclick = () => reset(radii);

  function changed() {
    if (!session) return false;
    const { saved, draft } = session;
    return draft.skin !== effective("skin") ||
      [...Object.keys(saved.edits), ...Object.keys(draft.edits)].some(k => draft.edits[k] !== saved.edits[k]);
  }
  function validate() {
    if (!session) return;
    const { draft, saved, copy } = session;
    const updating = !copy && !!saved.name;
    const n = name.value.trim();
    const collision = !updating && THEME_OPTIONS.some(o => o.label.toLowerCase() === n.toLowerCase());
    const invalid = rows.filter(r => !hex.test(r.field.value));
    resetAll.disabled = !invalid.length && !Object.keys(draft.edits).length;
    for (const r of rows) r.field.setAttribute("aria-invalid",String(invalid.includes(r)));
    error.textContent = collision ? "That name is in use." : invalid.length ? "Enter six hex digits." : "";
    const same = saved.skin === draft.skin && [...Object.keys(saved.edits), ...Object.keys(draft.edits)].every(k => draft.edits[k] === saved.edits[k]);
    save.disabled = !n || !!error.textContent || (updating && same) || (!saved.name && !Object.keys(draft.edits).length);
    save.textContent = updating ? "Save" : "Save new";
  }

  function previewBlock() {
    const button = panel.querySelector<HTMLElement>("#appearance-theme");
    if (session && button) applyEdits(button,session.draft,draggingFrom);
  }
  function preview(refresh = false) {
    if (!session) return;
    const { draft } = session;
    applyEdits(page,draft,draggingFrom);
    if (draggingFrom && draft.edits.canvas) draggingFrom = page.style.colorScheme as Scheme;
    previewBlock();
    const values = { ...original, ...draft.edits };
    for (const k of ["canvas","title","subtext","go","pause","stop"]) sample.style.setProperty("--" + k, values[k]);
    for (const { key, sw, field, reset, dot } of rows) {
      sw.style.backgroundColor = dot.style.backgroundColor = sw.value = values[key];
      if (refresh) field.value = values[key];
      reset.style.visibility = key in draft.edits || !hex.test(field.value) ? "" : "hidden";
    }
    selects.forEach((sel,i) => {
      const key = typeKeys[i];
      const inherited = original[key].split(",")[0].replace(/"/g,"");
      sel.options[0].textContent = inherited;
      for (const opt of sel.options) opt.hidden = !!opt.value && opt.value === inherited && draft.edits[key] !== opt.value;
      sel.value = draft.edits[key] ?? "";
      sel.style.fontFamily = values[key];
    });
    sliders.forEach(({slider,output},i) => {
      const v = values[radii[Math.max(0,i-1)]];
      slider.value = String(Math.min(24,parseFloat(v) || 0));
      output.value = !i && radii.some(k => values[k] !== v) ? "Mixed" : parseFloat(v) > 24 ? "Full" : slider.value + " px";
      slider.setAttribute("aria-valuetext",output.value);
    });
    const low: string[] = [];
    for (const k of ["title","text","subtext"] as const) {
      for (const bg of ["canvas","surface","card-background","field-background","control-background"] as const) {
        const r = luminance(values[k]) / luminance(values[bg]);
        const ratio = Math.max(r,1/r);
        if (ratio < (k === "title" ? 3 : 4.5)) low.push(palette[k] + " on " + palette[bg] + " " + ratio.toFixed(1) + ":1");
      }
    }
    warning.textContent = low.length ? "Low contrast · " + low[0] + (low.length > 1 ? " (+" + (low.length-1) + ")" : "") : "";
    warning.title = low.join("\n");
    panel.classList.toggle("theme-safe", !!low.length);
    validate();
  }

  function mode(asNew: boolean, text: string) {
    session!.copy = asNew;
    update.setAttribute("aria-pressed",String(!asNew));
    copy.setAttribute("aria-pressed",String(asNew));
    name.readOnly = !asNew;
    name.value = text;
    validate();
  }
  name.oninput = validate;
  update.onclick = () => mode(false,session!.saved.name);
  copy.onclick = () => {
    if (!session!.copy) mode(true,session!.saved.name.slice(0,35) + " copy");
    name.select();
  };
  function skin(value: SkinName) {
    session!.draft.skin = value;
    if (currentSkin() !== value) paintSkin(value);
    const extra = Object.entries(decorations[value]);
    decoration.hidden = !extra.length;
    find("#theme-decoration summary").textContent = value[0].toUpperCase() + value.slice(1) + " colors";
    find("#theme-decoration div").replaceChildren();
    rows = [...sharedRows, ...extra.map(makeRow)];
    original = defaults();
    preview(true);
  }
  function open() {
    countUse("appearance.open");
    const id = shownTheme();
    const saved = customTheme(id) ?? { id, base:id, skin:currentSkin(), name:"", edits:{} };
    const draft = { ...saved, skin: currentSkin(), edits: { ...saved.edits } };
    session = drafts.get(id) ?? { saved, draft, name: saved.name, copy: !saved.name };
    drafts.delete(id);
    modes.hidden = !saved.name;
    edit.hidden = false;
    updateSample();
    for (const el of document.querySelectorAll("#np-title, #np-artist, #np-art")) {
      song.observe(el, { childList:true, subtree:true, attributeFilter:["src"] });
    }
    mode(session.copy,session.name);
    skin(session.draft.skin);
  }
  function close(keep: boolean, restore = true) {
    if (!session) return;
    const { saved, draft } = session;
    const restoreLook = restore && changed();
    if (keep && keepDraft(saved,draft)) drafts.set(saved.id,{ ...session, name:name.value });
    session = undefined;
    draggingFrom = undefined;
    song.disconnect();
    if (picker.matches(":popover-open")) picker.hidePopover();
    edit.hidden = true;
    if (restoreLook) {
      if (currentSkin() !== effective("skin")) paintSkin(effective("skin"));
      paintTheme(effective("theme"));
    }
    if (restore) recovery();
  }
  function recovery() {
    if (session) return;
    if (!customTheme(shownTheme())) { panel.classList.remove("theme-safe"); return; }
    const values = getComputedStyle(page);
    const bg = values.getPropertyValue("--surface").trim();
    panel.classList.toggle("theme-safe", ["title","text","subtext"].some(k => {
      const fg = values.getPropertyValue("--" + k).trim();
      if (!hex.test(bg) || !hex.test(fg)) return true;
      const ratio = luminance(fg) / luminance(bg);
      return Math.max(ratio,1/ratio) < (k === "title" ? 3 : 4.5);
    }));
  }
  // End the preview before the look painter applies a schedule, rule or outside pick.
  onSettingsChange(key => {
    if (session && (key === "theme" || key === "skin")) close(true,false);
  });
  function resume() {
    if (!panel.hidden && !session && shownTheme() === effective("theme") && currentSkin() === effective("skin")) open();
  }
  resetAll.onclick = () => {
    if (!session) return;
    session.draft.edits = {};
    preview(true);
  };
  find("#theme-cancel").onclick = () => { close(false); resume(); };
  find("form").onsubmit = e => {
    e.preventDefault();
    if (!session || save.disabled) return;
    const { draft, copy } = session;
    const t: CustomTheme = { ...draft, id:copy ? `custom-${crypto.randomUUID()}` : draft.id, name:name.value.trim() };
    try { saveTheme(t); } catch { error.textContent = "Could not save this theme. Your edits are still here."; return; }
    countUse("appearance.saved");
    syncThemes();
    document.dispatchEvent(new Event("custom-themes-changed"));
    close(false,false);
    pickLook({ theme:t.id, skin:t.skin },"panel",{ after:resume });
  };
  for (const d of host.querySelectorAll("details")) d.ontoggle = () => {
    if (d.open) enterRows(d.querySelector("div")!.children);
  };
  return {
    changed,
    picking: () => picker.matches(":popover-open"),
    skin, close, recovery, resume, previewBlock,
  };
}
