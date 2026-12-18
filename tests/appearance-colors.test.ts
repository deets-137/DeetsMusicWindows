import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { wcag } from "../scripts/readability.mjs";
import { schemeFor, titlebarEdge } from "../src/appearance-colors";
import { activeEdits, builtins, decorations, palette, validTheme, type CustomTheme } from "../src/custom-themes";

test("18 shared colors and only the selected skin's decorations apply, without discarding other edits", () => {
  assert.equal(Object.keys(palette).length,18);
  const all = [...Object.keys(palette), ...Object.values(decorations).flatMap(d => Object.keys(d))];
  const theme: CustomTheme = {
    id:"custom-00000000-0000-4000-8000-000000000001", name:"All colors", base:"lilac", skin:"press",
    edits:Object.fromEntries(all.map(k => [k,"#123456"])),
  };
  assert.ok(validTheme(theme));
  for (const skin of Object.keys(decorations) as (keyof typeof decorations)[]) {
    assert.deepEqual(activeEdits(theme.edits,skin).map(([k]) => k), [...Object.keys(palette),...Object.keys(decorations[skin])]);
  }
  assert.deepEqual(Object.keys(theme.edits),all);
  for (const key of ["color-scheme","default-title","net-bad","glyph-go","picked","traffic-glyph","default-floor"]) {
    assert.ok(!validTheme({...theme,edits:{[key]:"#123456"}}));
  }
});

test("scheme matches the readability runner, including the two grays at the crossover", () => {
  for (const [hex, expected] of Object.entries({
    "#000000":"dark", "#FFFFFF":"light", "#0000FF":"dark", "#FF0000":"light",
    "#757575":"dark", "#767676":"light",
  })) {
    const rgb = hex.slice(1).match(/../g)!.map(pair => parseInt(pair,16));
    assert.equal(schemeFor(hex), expected);
    assert.equal(schemeFor(hex), wcag(rgb,[0,0,0]) > wcag(rgb,[255,255,255]) ? "light" : "dark");
  }
});

test("title bar edges protect dark and light ink only below the contrast threshold", () => {
  assert.equal(titlebarEdge("#166688", "#132846", 3), "light");
  assert.equal(titlebarEdge("#FFFFEE", "#FFFFFF", 3), "dark");
  assert.equal(titlebarEdge("#FFFFFF", "#000000", 4.5), undefined);
  assert.equal(titlebarEdge("#888888", "#FFFFFF", 3), undefined);
  assert.equal(titlebarEdge("#888888", "#FFFFFF", 4.5), "dark");
});

test("drag holds the previous scheme near equal contrast, release uses the exact value", () => {
  assert.equal(schemeFor("#757575","light"), "light");
  assert.equal(schemeFor("#767676","dark"), "dark");
  assert.equal(schemeFor("#777777","dark"), "light");
  assert.equal(schemeFor("#747474","light"), "dark");
  assert.equal(schemeFor("#757575"), "dark");
  assert.equal(schemeFor("#767676"), "light");
});

test("built-in schemes match the actual palette, including the brass floor", () => {
  const css = (name: string) => readFileSync(new URL("../src/styles/" + name + ".css", import.meta.url), "utf8");
  const paints = new Map(Array.from(css("palette").matchAll(/(--paint-[\w-]+):\s*(#[\da-f]{6})/gi), m => [m[1],m[2]]));
  const themes = css("themes");
  for (const id of builtins) {
    const block = themes.split('[data-theme="' + id + '"] {')[1].split("}")[0];
    const brass = themes.split('[data-hook-material="metal"][data-theme="sepia"] {')[1].split("}")[0];
    for (const role of ["default-canvas","default-floor"]) {
      const source = role === "default-floor" && id === "sepia" ? brass : block;
      const paint = source.match(new RegExp("--" + role + ":\\s*var\\((--paint-[\\w-]+)\\)"))![1];
      const expected = ["lilac","green","sepia"].includes(id) && source !== brass ? "light" : "dark";
      assert.equal(schemeFor(paints.get(paint)!), expected, id + " " + role);
      assert.ok(source.includes("color-scheme: " + expected + ";"));
    }
  }
});
