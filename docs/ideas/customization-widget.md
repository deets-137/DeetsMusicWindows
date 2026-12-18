---
status: idea
desk_test: none
sources: [src/look.ts, src/look-ids.ts, src/appearance-widget.ts, src/theme-editor.ts, src/custom-themes.ts, src/theme-picker.ts, src/styles/themes.css]
updated: 2026-12-17
---
# Customization widget for Max

## Appearance in Max

See [Appearance in Max](../features/APPEARANCE.md) for the built editor,
the two preview blocks, saved themes, draft rules and desk checks.
The editor opens directly from the pencil. This page keeps the original
sketch and future proposals.

See [Appearance colors](../features/appearance-colors.md) for the shared
and decorative colors, protected indicators and defaults for new skins.

![Original sketch of a tilted pencil touching a wavy line](../assets/customization-pencil.png)

## Sharing custom themes

The intended unit of sharing is a named theme built on an existing skin.
Keep the base skin, built-in palette and allowed overrides together.
The local theme ID belongs to the current installation. File format,
import, name collisions across installations, publishing and discovery
remain open. See [downloadable mods](mods.md) for an earlier proposal.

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
settings as Skin settings. Keep effect controls separate from theme overrides.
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

Text size, spacing and motion speed stay parked. Leave card
fill to the existing Glass and Ocean controls. Before adding sliders, check
local size and duration tokens, skin-specific overrides, reduced motion and
clipping in Mini at maximum text size and spacing.
