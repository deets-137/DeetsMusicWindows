---
status: built
desk_test: passed 2026-12-18
sources: [index.html, src/appearance-widget.ts, src/theme-editor.ts, src/custom-themes.ts, src/theme-picker.ts, src/styles/appearance-widget.css, src/styles/theme-editor.css, src/styles.css, src/styles/skin.css, src/styles/themes.css, src/look.ts, src/look-ids.ts, src/look-schedule.ts, src/theme.ts, src/skin.ts, src/settings-check.ts, src/settings-store.ts, src/main.ts, src/np-bus.ts, src/tray.ts, src/agent-settings.ts, tests/custom-themes.test.ts, docs/ops/checks/custom-theme.json, docs/ops/checks/appearance-widget.mjs]
updated: 2026-12-18
---
# Appearance in Max

This is the local dev implementation. The [color verification checklist](appearance-colors.md#desk-test-checklist)
records the results. The
[ideas page](../ideas/customization-widget.md) covers later work.

## Open the editor

In Max, click the pencil between Rewind and Pin, or open Appearance from
Compass. The editor opens immediately. The former **Custom theme** button
is now **Reset to default**. The look applies across window sizes.

The pencil rotates 15° each way around its tip over 420 ms. The line stays
still. Reduced motion keeps both still. As Max narrows, the volume bar
shrinks first. The app title then changes to DM.

**Base skin** sets the starting type, shapes, material, effects and motion.
**Theme** selects a built-in palette or a named custom theme. The app offers
six of each built-in kind. It can still load a saved Vanilla skin. Custom
themes belong in the existing Theme list. There is no third selector.

## What each action does

| Action | Result |
|---|---|
| Pick a built-in theme | Keep the current skin. Use the built-in palette. |
| Pick a saved theme | Restore its base skin, palette and edits. The widget lists the base skin beside the name. |
| Pick a skin without edits | Change the active skin immediately. Keep saved overrides. Untouched settings follow the incoming skin. Selecting the saved theme again restores its stored skin. |
| Pick a skin during edits | Preview that skin with the draft. Save records the selected skin. |
| Change a color, font or radius | Preview valid changes on the player and Theme block. The sample uses the current song and decoded cover pixels without a new Apple request. |
| Reset to default | Clear all draft overrides. Keep the currently selected skin and underlying built-in palette. Reset does not delete or overwrite a saved theme. |
| Use skin fonts or Use skin corners | Clear only that group's overrides. A color row's reset clears that role. |
| Save new | Enter a name next to Save new. A built-in theme needs an edit first. The built-in remains available. |
| Update theme → Save | Keep the selected custom theme's ID and locked name. Replace its edits and base skin. |
| Save as new → Save new | Start with an editable copy name. Save under a new ID. The source stays intact. |
| Cancel | Discard the draft at any size. Restore the effective look and keep the editor available. |

Names are trimmed, required and limited to 40 characters. The editor rejects
case-insensitive collisions with built-in and saved names. A failed write
keeps the draft. The UI has no separate rename, delete, import or export action.

### Closing and returning

Escape closes the picker or selector list first. Another Escape closes the
panel. Closing also includes clicking away, toggling the pencil and leaving
Max. Restore the effective look on close. When a theme or skin changes
externally, the look painter takes over.

Keep a draft in memory for its source theme only if **more than three**
settings differ from the saved state. Compare the union of saved and draft
keys. A changed skin counts once. Changing one color repeatedly counts once.
Reverting it to its saved value removes it from the count. Clearing a saved
override counts as a difference. Roundness can change seven settings at once.
The name and copy mode do not count. They return with a retained draft.
Three or fewer differences are discarded. Reloading ends the session.

## How the two blocks work

Both selected buttons use `.flyout__item` in `src/styles.css`. The widget
adds `.appearance-current`. Its caret replaces the selection dot. Labels
above the buttons use `--subtext`. The grid divides space 2:3.

| Part | Tokens |
|---|---|
| Fill, lettering, edge | `--canvas`, `--title`, `--border` |
| Heading family, weight, size | `--font-title`, `--fw-title`, `--fs-text` |
| Corners | `--radius-control` |
| Gap, vertical and horizontal padding | `--space-2`, `--space-2`, `--space-3` |
| Hover ring | `--surface`, `--text`, `--flyout-ring-w` |
| Caret | `--caret-size`, current text color |

**Base skin** binds the skin, original palette and material hook locally.
**Theme** uses the current draft via `previewBlock()`. The option lists
represent saved choices. A body font or card radius change is easiest to
see in the player. The two buttons use the heading font and control radius.

The former bug came from inheritance. Base skin inherited the edited root
colors while Theme reapplied its saved palette. To reproduce the corrected
behavior, select Cyber and Black & Red. Change Background to `#234567`.
Base skin stays `#0F0F0F`. Theme changes to `#234567`.

Metal needs the material hook for its gold leaf heading on Black & Yellow
(`#E8C773`). In `defaults()`, let the browser resolve `light-dark()` and
`color-mix()` before converting to hex. Passing the unresolved expression
to canvas reused the previous swatch and triggered false contrast warnings.
The verified menu swatch was `#2B2B2D`. Read the edge RGB before applying
alpha to avoid rounding errors.

## Editable tokens

| Color in the editor | Theme role |
|---|---|
| Background | `--canvas` |
| Card background | `--card-background`, the plate on Metal |
| Menu background | `--surface` |
| Control background | `--control-background` and `--control-square` |
| Field background | `--field-background` |
| Headings | `--title` |
| Text | `--text` |
| Secondary text | `--subtext` |
| Icons | `--icons` and `--muted-icon` |
| Accent | `--accent` |
| Playback accent | `--playback-accent` |
| Hover | `--surface-hover` |
| Border | `--border` |
| Card border | `--card-border` |
| Control border | `--control-border` and `--control-edge` |
| Minimize | `--window-pause` |
| Maximize | `--window-go` |
| Close | `--window-stop` |

Open the section below Colors for the selected skin's decorations.
Press has three, Ocean and Glass have four each, Cyber has two and
Happy has eight. Metal and Vanilla use only the shared controls.
The stored theme keeps all explicit edits. Only the active skin's
decorations apply. The three window keys retain their short names
in storage. Their colors never replace the status or lighting tokens.

The picker follows DeetsFetch's color square and hue strip. Drag in the
square or use Left/Right for saturation and Up/Down for brightness.
Shift increases the step from 1% to 10%. Tab moves between the square
and strip. Enter or Escape closes the picker and returns to its swatch.
The row accepts six hex digits with or without a leading #. Invalid
input stays in the field, blocks saving and leaves the last valid preview.

The window takes its scheme from the background. The built-in CSS
includes the brass floor on Metal. For an edited background,
`src/appearance-colors.ts` compares black and white contrast. Only a
pointer drag can hold the previous scheme near the crossover. Release
and typed input use the exact comparison. The scheme is never saved.

In Quick settings, Apple Music and Discord use the control scheme
at rest. On hover, the symbol follows the hover fill. When selected,
the symbol follows the accent tint over the menu, even during hover.
The selected fill and symbol use the same `--picked-weight`. This
includes Black & Red's softer tint. Older engines without
`contrast-color()` keep the resting symbol.

The editor checks Headings at 3:1 and Text and Secondary text at 4.5:1
against the five background swatches. It reports the first issue and a
count of the rest. Low contrast enables readable fallback controls.
The listener can still save. Translucent layers also need rendered tests.

On the title bar, a custom ink below 3:1 against Background gets the
same one-pixel edge and soft halo as [Happy](happy.md). The title uses
4.5:1. The edge is black or white, whichever contrasts more with the ink.
The ink itself stays as chosen. The pencil remains visible so the listener
can get back to Reset. Happy retains its usual edge over a changing sky
when the ink already reads against Background. The volume pill and
window buttons have their own fills and do not get the edge.

| Control | Token |
|---|---|
| Headings font | `--font-title` |
| Body font | `--font-body` |
| Cards | `--panel-radius` |
| Menus | `--radius-panel` and the `--lib-pop-radius` alias |
| Controls | `--radius-control` |
| Pills | `--lib-pill-radius` |
| Tiles | `--lib-tile-radius` |
| Artwork | `--lib-row-art-radius` |
| Scrollbars | `--scrollbar-radius` |

Both font selectors use the approved font list in `src/custom-themes.ts`.
The inherited choice follows the skin. Weight and size remain skin settings.
Roundness sets all seven radii from 0 to 24 px. Individual corners controls
each separately. Mixed means the values differ. Full denotes a larger
inherited radius such as a pill. Reset restores that inherited value.

## Storage and code map

- `src/custom-themes.ts` reads and validates the local array
  `deets.customThemes`. Each record has `id` (custom- plus a UUID), `name`,
  `base` (built-in palette ID), `skin` and `edits`. Keys omit the leading
  double hyphen. Values are six-digit hex colors, allowed font names or
  integer pixel strings. Store only overrides. Never accept arbitrary CSS.
- `src/appearance-widget.ts` owns the dropdowns and keyboard handling.
  `src/theme-editor.ts` owns the session, sample, reset, contrast and save.
  `src/theme-picker.ts` owns the picker. See `src/styles/appearance-widget.css`
  and `src/styles/theme-editor.css` for layout and scrolling.
- `src/look.ts` handles hand picks through `pickLook`. A supplied skin
  wins, then the picked theme's saved skin, then the effective skin.
  `src/theme.ts` and `src/skin.ts` paint the result. The root keeps
  `data-theme` for the built-in palette and `data-custom-theme` for identity.
  Use `shownTheme()` when the distinction matters.
- `src/settings-check.ts` checks IDs against the local list at load.
  `src/settings-store.ts` handles a missing custom ID in the old mirror.
  `src/look-schedule.ts` refreshes the shared theme choices. Schedule and
  Rulez can specify a skin separately.
- `src/main.ts` refreshes the DM menu used by Compass. `src/np-bus.ts`
  publishes the selected ID. `src/tray.ts` reads the same local list.
  `src/agent-settings.ts` omits custom IDs from usage reports.

## Verification

Run `npm run check` and `npx vite build`. The pure tests in
`tests/custom-themes.test.ts` cover the threshold, value validation,
copy, update, collision and settings restore.

Use a separate dev profile for the UI checks. The editor tests use a
random name for the test theme and its copy. After restoring the selected
look they remove just those records. The clock test spans a minute boundary.

```powershell
npm run dev:app -- --second --hidden --perf
```

In a second terminal, use the existing shots runner.

```powershell
node scripts/shots.mjs --second --list docs/ops/checks/custom-theme.json
node scripts/shots.mjs --second --list docs/ops/checks/appearance-colors.json
node scripts/shots.mjs --second --list docs/ops/checks/appearance-widget.json --only choices,keys,hover,max-fit
```

On December 17 the editor passed 25 checks at 1100 × 950.
They include direct opening, both preview blocks, reset, picker focus,
three versus four or more changes, duplicate names, save, reload, skin
switch, update, copy, invalid hex, contrast recovery, Cancel and fit.
The skin section, edit and Cancel checks passed across all seven skins.
Use the normal Max size for subsequent checks. Aditya excluded 495 × 750.

The second Windows app also passed the Hover, Accent and Reset checks.
Library choices use `--option-fill`. It starts at the original theme tint.
An explicit Accent edit changes it to `--picked`. Reset restores the
original tint. Hover changes pointer feedback independently.

The [component and mosaic checks](appearance-colors.md#component-colors-and-cached-playlist-mosaics)
cover the remaining shared color assignments and cached playlist images.
Card background also colors the inset artist facts, presentation and
open Rulez boxes. They retain the original surface until edited.

The [December 18 run](appearance-colors.md#december-18-verification)
covered the same saved ID in both windows, a clock schedule, a timed
Rulez change, larger text, cold startup and live playback across sizes.
The visible tray kept the saved theme.
