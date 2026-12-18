import { enterRows } from "./pop";
// Adapted from DeetsFetch's palette picker.
// One popover for the whole palette. The row owns edits and undo.
function hsv(hex: string) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  const v = Math.max(r, g, b), d = v - Math.min(r, g, b);
  const sector = !d ? 0 : v === r ? (g - b) / d : v === g ? 2 + (b - r) / d : 4 + (r - g) / d;
  return { h: (sector * 60 + 360) % 360, s: v ? d / v : 0, v };
}

function rgb({ h, s, v }: ReturnType<typeof hsv>) {
  return "#" + [5, 3, 1].map(n => {
    const k = (n + h / 60) % 6;
    const channel = v * (1 - s * Math.max(0, Math.min(k, 4 - k, 1)));
    return Math.round(channel * 255).toString(16).padStart(2, "0");
  }).join("").toUpperCase();
}

const clamp = (n: number) => Math.min(1, Math.max(0, n));
export function makePicker(editor: HTMLElement, onDrag: (dragging: boolean) => void) {
  const panel = document.createElement("div");
  panel.id = "appearance-picker";
  panel.className = "pop";
  panel.popover = "auto";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-labelledby", "picker-title");
  panel.innerHTML = `
    <div class="picker-head"><strong id="picker-title"></strong><output></output></div>
    <button class="picker-plane" aria-label="Saturation and brightness"
      aria-description="Use Left and Right for saturation, Up and Down for brightness."><span></span></button>
    <input class="picker-hue" type="range" min="0" max="360" aria-label="Hue">
  `;
  editor.append(panel);
  const plane = panel.querySelector("button")!;
  const slider = panel.querySelector("input")!;
  const output = panel.querySelector("output")!;
  const heading = panel.querySelector("strong")!;
  let color: ReturnType<typeof hsv>;
  let field: HTMLInputElement;
  let trigger: HTMLButtonElement;

  function paint(hex = rgb(color)) {
    panel.style.setProperty("--picker-hue", rgb({ h: color.h, s: 1, v: 1 }));
    panel.style.setProperty("--picker-x", color.s * 100 + "%");
    panel.style.setProperty("--picker-y", (1 - color.v) * 100 + "%");
    panel.style.setProperty("--picked", hex);
    slider.value = String(color.h);
    output.value = hex;
    if (hex !== field.value) {
      field.value = hex;
      field.dispatchEvent(new Event("input", { bubbles: true }));
    }
  }
  function point(e: PointerEvent) {
    const r = plane.getBoundingClientRect();
    color.s = clamp((e.clientX - r.left) / r.width);
    color.v = clamp(1 - (e.clientY - r.top) / r.height);
    paint();
  }
  // Pointer capture ends on release or cancellation, including outside
  // the picker. Keyboard and hex edits always use exact contrast.
  for (const control of [plane, slider]) {
    control.addEventListener("lostpointercapture", () => onDrag(false));
  }
  slider.onpointerdown = e => {
    if (e.button !== 0) return;
    slider.setPointerCapture(e.pointerId);
    onDrag(true);
  };
  plane.onpointerdown = e => {
    if (e.button !== 0) return;
    plane.setPointerCapture(e.pointerId);
    onDrag(true);
    point(e);
  };
  plane.onpointermove = e => { if (plane.hasPointerCapture(e.pointerId)) point(e); };
  plane.onkeydown = e => {
    const step = e.shiftKey ? 0.1 : 0.01;
    if (e.key === "ArrowLeft") color.s = clamp(color.s - step);
    else if (e.key === "ArrowRight") color.s = clamp(color.s + step);
    else if (e.key === "ArrowUp") color.v = clamp(color.v + step);
    else if (e.key === "ArrowDown") color.v = clamp(color.v - step);
    else return;
    e.preventDefault();
    paint();
  };
  slider.oninput = () => { color.h = slider.valueAsNumber; paint(); };
  panel.onkeydown = e => {
    if (e.key === "Tab" && e.target === (e.shiftKey ? slider : plane)) {
      e.preventDefault();
      (e.shiftKey ? plane : slider).focus({ preventScroll: true });
      return;
    }
    if (e.key === "Escape" || e.key === "Enter" || e.key === "Tab") {
      e.stopPropagation();
      if (e.key !== "Tab") e.preventDefault();
      panel.hidePopover();
      trigger.focus({ preventScroll: true });
    }
  };
  function close() {
    if (panel.matches(":popover-open")) panel.hidePopover();
  }
  window.addEventListener("resize", close);
  window.addEventListener("blur", close);
  editor.addEventListener("scroll", close, true);
  panel.addEventListener("toggle", () => trigger.setAttribute("aria-expanded", String(panel.matches(":popover-open"))));

  return (swatch: HTMLButtonElement, hex: HTMLInputElement) => {
    swatch.popoverTargetElement = panel;
    swatch.setAttribute("aria-haspopup", "dialog");
    swatch.setAttribute("aria-expanded", "false");
    swatch.onclick = e => {
      e.preventDefault();
      if (panel.matches(":popover-open")) {
        close();
        if (trigger === swatch) return;
        trigger.setAttribute("aria-expanded", "false");
      }
      trigger = swatch;
      field = hex;
      color = hsv(swatch.value);
      heading.textContent = swatch.labels?.[0]?.textContent ?? "Color";
      panel.showPopover();
      enterRows(panel.children);
      paint(swatch.value);
      const gap = parseFloat(getComputedStyle(panel).paddingTop);
      const r = swatch.parentElement!.getBoundingClientRect();
      const above = r.top - panel.offsetHeight - gap;
      const below = r.bottom + gap;
      const top = below + panel.offsetHeight <= innerHeight - gap ? below : above;
      panel.style.left = Math.max(gap, Math.min(innerWidth - gap, r.right) - panel.offsetWidth) + "px";
      panel.style.top = Math.max(gap, Math.min(top, innerHeight - panel.offsetHeight - gap)) + "px";
      plane.focus({ preventScroll: true });
    };
  };
}
