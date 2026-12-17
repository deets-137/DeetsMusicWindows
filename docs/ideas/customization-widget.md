---
status: idea
desk_test: none
sources: [src/look.ts, src/look-ids.ts, src/rewind-btn.ts, src/styles/themes.css]
updated: 2026-12-16
---
# Customization widget for Max

## Appearance in Max

> **Part:** built · 2026-12-16

The pencil between Rewind and Pin opens **Appearance**. Compass also opens
it in Max. Skin and Theme sit side by side. A pick closes its list and
keeps the panel open. Escape closes the list first, then the panel.
Each list uses the DM menu's preview blocks and selection dot. Each button
shows the selected block with a dropdown arrow in place of the dot. The pencil
turns 15° each way around its tip over 420 ms on click. The line stays still.
Reduced motion keeps both still. See `src/appearance-widget.ts`. The editor below is still planned.

Change the look of the player while you can still see your music. A **skin**
sets shapes, type and motion. A **theme** sets colors. A **role** is the job
of one color, such as Background or Headings.

## The request

![Original sketch of a tilted pencil touching a wavy line](../assets/customization-pencil.png)

- Use the pencil and line as the button for a Max widget. On click, move
  only the pencil. Keep the icon still with reduced motion.
- Let the listener select a skin and a theme independently.
- Include a **Custom theme** button. Let the listener change individual
  colors with a dropdown color picker or a hex code.

The sketch gives the shape. The app supplies the icon color and motion tokens.
The first section records the chosen placement, labels and motion. As Max
narrows, the volume bar shrinks first. Then the app title changes to DM.

## What exists

The player offers six skins and six themes. It can also load a saved Vanilla
skin. Select the look through `pickLook`
in `src/look.ts` so the widget follows the same rules as the menu. Read the
look on screen, since a schedule can override the saved choice in `deets.settings`.
Max limits where the widget opens. The player shares its look across window sizes.

## Decisions · 2026-12-16

- **1A.** Custom theme expands inside the widget. Keep the player visible.
  Test the picker at the smallest Max size and with larger text. Only if
  space proves insufficient, consider a button here to open a larger card.
  That card could stay hidden from card pickers by default. It would use
  the same editor and keep any draft when the listener moves to the card.
- **2A.** Preview valid edits on the player as the listener makes them.
  **Apply** saves the draft together. **Cancel** discards it and restores
  the saved colors. Choosing a skin or theme uses the normal selectors.
  Keep palette edits separate from those choices.

This document replaces the [Skinz card proposal](../archive/SKINZ.md).
The palette design below carries forward the September decisions. The card
layout and automatic opening at full size no longer apply.

## Editing a theme

Keep the six built-in themes. Each is a **slot** with a stable ID. Save only
what differs from the original. Edit Lilac, use Moonlight, then return to
Lilac. The edits return too. A rule that selects Lilac gets those colors.
Rules select a theme by ID. They cannot set individual colors.

- Show the active theme. A sample can show its background, heading and accent.
  Selecting a theme to use is distinct from previewing an inactive slot.
  Keep an inactive preview inside the editor until the listener uses that theme.
- Allow Rename, Copy from another theme's original colors, and Reset.
  Reset one role to inherit its original value. Reset the whole slot to remove
  all overrides. Keep resets in the draft until Apply. Retain Undo for an
  applied whole-theme reset.
- Start **Light / Dark** at the theme's own setting. It controls the color
  scheme, window button symbols and other colors that follow the scheme.
- Use the saved name in the menu, schedule, Rulez, Compass and agent choices.
  Replace outdated color descriptions in hints with the original theme name
  and current light or dark setting. Renaming leaves stored IDs intact.

## Palette

| Color in the editor | Theme role |
|---|---|
| Background | `--canvas` |
| Headings | `--title` |
| Text | `--text` |
| Dim text | `--subtext` |
| Menus | `--surface` |
| Menu hover | `--surface-hover` |
| Menu edge | `--border` |
| Card edge | `--panel-border` |
| Accent 1 (maximize) | `--go` |
| Accent 2 (close) | `--stop` |
| Accent 3 (minimize) | `--pause` |
| Second plate (Press) | `--ink-2` |

Each row has a name, swatch, hex value and a reset control when edited.
The swatch opens an in-app dropdown with a hue strip, a color square and a
hex field. Keep the controls in sync. Keep the original opacity of both
edges. The picker changes their color only.

Let derived colors follow the roles. For custom Headings, the earlier design
uses the heading color at 26% opacity for the scrollbar and 44% on hover.
Preserve the Now Playing album text override when enabled. Use a visible
example of the edited role even when album colors mask it on the player.

Show the contrast ratio for Text, Dim text and Headings against both
Background and Menus. Warn below 4.5 to 1 for text and 3 to 1 for headings.
Let the listener keep the color. Keep warnings and Cancel readable.

## Draft interaction

Click the pencil. Choose Press and Lilac. Click **Custom theme**, then the
**Headings** swatch. Drag in the square or paste `#8040B0`. Watch the
headings change. Try a second color. Cancel restores both previous colors.
Repeat and click Apply. Reopen the app to check that both edits survived.

Keep incomplete hex input in the field. Preview only valid six-digit colors.
Escape closes the picker first and returns focus to its swatch. If a schedule
switches to Moonlight mid-edit, keep the draft tied to Lilac. Cancel must
respect the look now in effect.

## Implementation notes

- The proposed `themeEdits` setting starts empty. Key it by theme ID.
  Each entry has optional name and scheme overrides and a map of edited
  roles. Validate known IDs, roles, schemes and six-digit hex colors on
  read and write. Keep transient previews out of storage. Apply only the
  edited slot and preserve unrelated changes.
- Use the [app style policy](../architecture/CSP.md). Set validated theme
  properties through `style.setProperty` and clear obsolete overrides.
  The old inline style block conflicts with the current policy. Check skin
  overrides and the native window background on preview, Apply and Cancel.
- A role change can leave the theme ID unchanged. Refresh consumers such
  as album text contrast and Ocean lighting. Reuse the color math in
  `src/album-color.ts` and test it separately. Existing generated covers
  can keep the colors they had when created.
- Paint saved edits before the first frame in both `index.html` and
  `tray.html`. Refresh the tray on Apply. The extension and DeetsSolutions
  keep built-in names and colors. File sharing stays with future export work.
- Use the Max Rewind panel as a reference. Use the app dropdown, keyboard,
  scroll and reduced-motion patterns. Include Compass access, hints, reset
  undo, settings and agent records, change logs and frame measurements.

## Open before building

- What happens to an unfinished draft on outside click, Escape from the
  panel, a manual theme switch or leaving Max?
- Check window symbols against all three accents and selected rows against
  their text. Decide which warnings to add and how to recover a saved
  unreadable theme. Decide if one color needs Undo as well as Reset.
- Decide how an agent can edit one role without replacing other edits.
  Keep the Ask gate for appearance changes.
- Test rapid dragging, keyboard use, invalid paste, schedule changes,
  switching skins, tray updates and restart. Check that music keeps playing.

## Album theme

The September decision was to build cover-based themes with the palette
editor. The details remain open. Reuse the playing cover's cached palette,
the existing contrast guard and the same role painter. Avoid a second Apple
lookup. See [Album color](../features/ALBUM-COLOR.md) and [Rulez](../features/RULEZ.md).

Decide whether a slot follows the cover or Album gets its own ID. A new ID
would affect startup, rules and external clients. Decide which roles follow,
how to choose light or dark, and when to repaint. Measure track and album
changes before choosing motion. Test missing artwork, no song, the tray
and covers across all ten color groups. Preserve the listener's saved edits.

## Effects adapted from other skins

The [Cross-skin notes](../archive/cross-skin.md) led to two decisions on
November 1. Each supported effect belongs in the receiving skin's own
Skin settings. Fit it to that skin's shapes and behavior. For example,
Press can color its offset card edge with the album's light while Ocean
lights the sea.

**Already in the app.** Press and Cyber have Album light controls
(`pressLight` and `cyberLight` in `src/skin-settings.ts`). Ocean has
`oceanLight`. These change how the skin uses the cover colors. They are
separate from the proposed Album theme, which changes the palette.

**Proposed widget fit.** Once the listener picks a skin, offer access to
that skin's existing controls beside the skin selector. Reuse the same
settings as Skin settings. Keep Custom theme focused on the palette.
Decide whether to show controls here or open the matching settings section.
If inline, settle how preview and Cancel affect skin edits before building.

**Candidates for discussion.** Try the Glass halo, Press dots or the
offset shadow where they fit. Consider moving backgrounds or record
effects only after testing the following limits.

- A sea hidden behind opaque cards adds work with no visible benefit.
  Ripples need the sea. Music-driven movement also needs the sound graph.
- Only one effect can own the cover change. Check the Press record,
  Metal zoetrope and Happy pet together with the skin's existing behavior.
- Use public tokens and hooks where possible. Check reduced motion,
  graphics fallback, missing cover colors, contrast, tray and onboarding
  previews. Decide which combinations to expose and whether rules can set them.

## Later skin controls

Selecting a skin is in scope now. Editing its corners, bundled fonts, text
size, spacing or motion speed stays parked. Keep edits per skin. Leave card
fill to the existing Glass and Ocean controls. Before adding sliders, check
local size and duration tokens, skin-specific overrides, reduced motion and
clipping in Mini at maximum text size and spacing.
