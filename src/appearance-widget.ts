// Max title bar. Use the same choices and hand-pick behavior as the title menu.
import { makeDropdown, type DropdownHandle } from "./dropdown";
import { keepRightInWindow } from "./quick-panel";
import { pickLook } from "./look";
import type { SkinName, ThemeName } from "./look-ids";
import { SKIN_OPTIONS, THEME_OPTIONS } from "./look-schedule";
import { currentSurface, onSurfaceChange } from "./surface";
import { enterRows } from "./pop";
import { motionReduced } from "./motion";
import { makeThemeEditor } from "./theme-editor";
import { customTheme, showTheme, shownTheme } from "./custom-themes";
import "./styles/appearance-widget.css";

let widget: DropdownHandle | undefined;

export function openAppearanceWidget(): void {
  if (currentSurface() !== "max") return;
  widget?.open();
  document.querySelector<HTMLElement>("#appearance-panel button")?.focus();
}

export function initAppearanceWidget(): void {
  const root = document.getElementById("appearance-widget");
  const trigger = document.getElementById("appearance-open");
  const panel = document.getElementById("appearance-panel");
  if (!root || !trigger || !panel) return;
  const fields = panel.querySelector<HTMLElement>(".appearance-fields")!;
  const page = document.documentElement;
  const editor = makeThemeEditor(panel);
  const refresh = () => {
    if (panel.hidden) return;
    editor.resume();
    editor.recovery();
    for (const box of boxes) box.sync();
    keepRightInWindow(root, panel);
  };
  // Register the parent first so Escape sees the child before it closes.
  const outer = widget = makeDropdown({
    root, trigger, panel,
    shouldStayOpen: why => (why === "escape" && (editor.picking() || boxes.some(b => b.drop.isOpen)))
      || (why === "leave" && (editor.changed() || editor.picking())),
    onOpen: () => {
      refresh();
      enterRows(panel.children);
    },
  });

  const boxes = (["skin", "theme"] as const).map(kind => {
    const name = kind === "skin" ? "Base skin" : "Theme";
    const options = kind === "skin" ? SKIN_OPTIONS : THEME_OPTIONS;
    const wrap = document.createElement("div");
    wrap.className = "rewind-top__view" + (kind === "theme" ? " rewind-top__view--end" : "");
    wrap.innerHTML = `
      <label for="appearance-${kind}">${name}</label>
      <button type="button" id="appearance-${kind}" class="flyout__item appearance-current" aria-haspopup="menu" aria-expanded="false" aria-controls="appearance-${kind}-list">
        <span></span><svg class="rewind-top__caret" viewBox="0 0 10 6" aria-hidden="true"><path d="M1 1l4 4 4-4"/></svg>
      </button>
      <div class="rewind-top__pop pop app-scroll" role="menu" aria-label="${name}" id="appearance-${kind}-list" data-frames="appearance-${kind}" hidden></div>`;
    fields.append(wrap);
    const button = wrap.querySelector("button")!;
    const label = button.querySelector("span")!;
    const list = wrap.querySelector<HTMLElement>('[role="menu"]')!;
    const drop = makeDropdown({
      root: wrap, trigger: button, panel: list,
      onOpen: () => enterRows(list.children),
    });
    const makeRows = () => options.map(({ value, label }) => {
      const row = document.createElement("button");
      row.type = "button";
      row.className = "flyout__item";
      // The DM menu previews each choice with its own skin or theme tokens.
      row.dataset[kind] = value;
      if (kind === "theme") showTheme(row, value);
      row.setAttribute("role", "menuitemradio");
      row.textContent = label;
      const custom = kind === "theme" && customTheme(value);
      if (custom) {
        const base = document.createElement("small");
        base.textContent = SKIN_OPTIONS.find(o => o.value === custom.skin)?.label ?? "Vanilla";
        row.append(base);
      }
      row.value = value;
      row.tabIndex = -1;
      row.onclick = () => {
        drop.close();
        button.focus();
        if (kind === "skin" && editor.changed()) { editor.skin(value as SkinName); return; }
        editor.close(true, editor.changed());
        pickLook(kind === "skin" ? { skin: value as SkinName } : { theme: value as ThemeName }, "panel", { after:refresh });
      };
      list.append(row);
      return row;
    });
    let rows = makeRows();
    const selected = () => kind === "skin" ? page.dataset.skin : shownTheme();
    const sync = () => {
      const current = selected();
      button.dataset[kind] = current;
      if (kind === "theme" && current) {
        showTheme(button,current);
        editor.previewBlock();
      } else if (kind === "skin") {
        // Bind the original palette locally so draft colors cannot leak in.
        button.dataset.theme = page.dataset.theme;
        // The material can adjust that palette, e.g. gold leaf on Black & Yellow.
        if (page.dataset.hookMaterial) button.dataset.hookMaterial = page.dataset.hookMaterial;
        else delete button.dataset.hookMaterial;
      }
      // A saved Vanilla skin can still be active, but is no longer offered.
      label.textContent = options.find(o => o.value === current)?.label ?? "Vanilla";
      button.setAttribute("aria-label", `${name}, ${label.textContent}`);
      for (const row of rows) {
        row.setAttribute("aria-checked", String(row.value === current));
      }
    };
    if (kind === "theme") document.addEventListener("custom-themes-changed", () => {
      list.replaceChildren();
      rows = makeRows();
      sync();
    });
    const focusChoice = () => (rows.find(r => r.value === selected()) ?? rows[0]).focus();
    button.addEventListener("click", e => { if (!e.detail && drop.isOpen) focusChoice(); });
    wrap.addEventListener("keydown", e => {
      if (e.key === "Enter" && e.target instanceof HTMLButtonElement) {
        e.preventDefault();
        e.stopPropagation();
        if (!e.repeat) e.target.click();
        return;
      }
      if (e.key === "Tab") {
        if (drop.isOpen) { drop.close(); button.focus(); }
        return;
      }
      if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
      e.preventDefault();
      e.stopPropagation();
      const i = rows.findIndex(r => r === document.activeElement);
      drop.open();
      if (e.key === "Home") rows[0].focus();
      else if (e.key === "End") rows[rows.length - 1].focus();
      else if (i < 0) focusChoice();
      else rows[(i + (e.key === "ArrowDown" ? 1 : -1) + rows.length) % rows.length].focus();
    });
    return { drop, button, sync };
  });

  root.addEventListener("keydown", e => {
    if (e.key !== "Escape" || panel.hidden) return;
    e.stopPropagation();
    e.preventDefault();
    const box = boxes.find(b => b.drop.isOpen);
    if (box) { box.drop.close(); box.button.focus(); }
    else { outer.close(); trigger.focus(); }
  });
  const icon = trigger.querySelector<SVGPathElement>(".appearance-pencil")!;
  const finish = () => icon.classList.remove("is-writing");
  icon.addEventListener("animationend", finish);
  icon.addEventListener("animationcancel", finish);
  trigger.addEventListener("click", () => {
    if (motionReduced()) return;
    icon.classList.add("is-writing");
    for (const animation of icon.getAnimations()) {
      if (animation instanceof CSSAnimation) animation.currentTime = 0;
    }
  });
  new MutationObserver(() => {
    if (panel.hidden) {
      for (const box of boxes) box.drop.close();
      editor.close(true);
    }
  }).observe(panel, { attributes: true, attributeFilter: ["hidden"] });
  // Read what was actually painted, including schedule and Rulez changes.
  new MutationObserver(refresh).observe(page, { attributes: true, attributeFilter: ["data-theme", "data-custom-theme", "data-skin"] });
  window.addEventListener("resize", refresh);
  onSurfaceChange(surface => { if (surface !== "max") outer.close(); });
}
