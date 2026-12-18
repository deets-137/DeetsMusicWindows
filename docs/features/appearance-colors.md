---
status: built
desk_test: passed 2026-12-18
sources: [src/custom-themes.ts, src/theme-editor.ts, src/styles/themes.css, src/styles/skin.css, src/styles.css, src/styles/theme-editor.css, src/album-color.ts, src/album-light.ts, src/metal-material.ts, src/ocean.ts, src/tray.ts]
updated: 2026-12-18
---
# Appearance colors

This page records the color decisions and acceptance tests. The local implementation
is documented in [Appearance in Max](APPEARANCE.md).

**Goal.** A listener can change Headings without recoloring Play, or Close
without recoloring errors. A skin author can use the shared colors without
writing a palette for every theme.

The [local editor](APPEARANCE.md#editable-tokens) has 18 shared
color controls. This refactor covers colors only. Fonts, corners, motion and
[effect settings](../ideas/customization-widget.md#effects-adapted-from-other-skins)
stay separate.

**Agreed direction, December 17.** Separate the general and playback accents.
Show editable decorative colors for the selected skin. Keep core indicators
and readability safeguards out of the editor. Preserve the built-in looks.
Choose Light or Dark [automatically](#automatic-scheme). No manual switch.
Aditya approved both tables and a separate collapsible section below Colors
named for the active skin. Happy has upper and lower sky colors for dawn,
day, dusk and night. See the [checkpoint](#verification-checkpoint) before resuming.

## What a new skin must supply

Keep the [existing three layers](../architecture/UI-ARCHITECTURE.md#1-the-three-token-tiers).
A palette names colors. A theme assigns them jobs. A skin chooses how to
draw them. Keep the common defaults in the shared theme and skin rules.

1. Start with the shared skin. A plain skin should need **zero new color
   definitions**. Check it with every built-in theme.
2. Override only what changes. For a translucent card, use the shared card
   color and set the skin's opacity. Buttons, fields, focus and selection
   already have defaults. The card still exposes a plain color for contrast
   checks even if its visible paint has several layers.
3. For a unique decoration, give it a default from an existing theme color.
   Add a picker only if a listener would want to change it independently.
   A skin with one stripe could add just one stripe color. It needs no
   entries for Ocean waves, Glass lighting or Metal textures.
4. Add custom drawing code only for effects CSS cannot draw. Document what
   must refresh when the listener edits a color.

**Test for complexity.** Adding a shared control must not require a change to
every skin. Adding a skin must not require copying the 18 controls, adding a
branch in each component or defining a color for every skin and theme pair.
Keep measured exceptions such as Metal on Sepia local. Skin registration
and saved-theme validation still need to recognize a new skin ID.

## How defaults and edits interact

Two roles can start with the same color and change independently. For
example, Headings, Accent and Playback accent start with the built-in
heading color for the current look. Editing Headings alone leaves the other
two alone. An alias that reads the **edited** heading would break this.

Use the original palette and skin adjustments as the source for independent
defaults. Apply explicit edits, then calculate dependent colors such as
selection from the edited Accent. Keep opacity, texture, lighting and
readability adjustments in their existing owners. Components ask for the
color they use. They should not need to know which editor setting supplied it.

Save only explicit edits. Reset removes the edit and restores the current
skin's default. A skin change keeps general edits. A Press shadow edit must
stay out of Ocean and return when Press returns. Derived and protected
colors should never become saved edits or count toward draft retention.

## General colors

| Group | Controls | What changes |
|---|---|---|
| Backgrounds (5) | Background, Card background, Menu background, Control background, Field background | Separate the window, cards, popovers, buttons and inputs. Today these share `--canvas`, `--surface` and skin-specific paints. |
| Text and icons (4) | Headings, Text, Secondary text, Icons | Keep prominent titles distinct from ordinary names. Separate resting icons from metadata. Retain deliberate exceptions for readability. |
| Interaction (3) | Accent, Playback accent, Hover | Accent covers active controls, links, hearts and spinners. Playback covers Play, progress, volume and the EQ controls. Hover covers pointer feedback. |
| Borders (3) | Border, Card border, Control border | Separate dividers and menu edges from card outlines and control edges. Preserve opacity and width. A borderless skin stays borderless. |
| Window buttons (3) | Minimize, Maximize, Close | Change only the button fills. Keep the symbols legible on each fill. |

### Reuse existing roles first

- The editor's card sample should use the actual card fill and edge rules.
  Use the menu treatment for the picker where it remains readable. Keep
  Base skin independent of the draft. The Theme block shows edits.
- Move resting button fills and missing artwork off Hover. Derive a quiet
  placeholder from the surrounding surface. Check cached playlist mosaics too.
- Use the existing selection role for selected rows. Retain the fill and
  border for Shuffle and Repeat. A color change alone once gave no visible
  indication that they were on. See [transport controls](../architecture/UI-ARCHITECTURE.md#3-skin-tokens).
- Keep the equalizer plot on its canvas. Keep its second curve distinct
  from the first, independent of the Press shadow. Derive the unfilled
  progress track independently of card outlines.
- Preserve scrollbar and selection strengths. Black & Red uses 0.64 times
  the skin's selection strength after the October 14 [readability review](../WORKLOG.md).
  Preserve [Metal's text and control adjustments](metal.md).

## Decorative colors

| Skin | Offer | Preserve |
|---|---|---|
| Press | Print shadow, wallpaper dots, record detail | The scrubber's print detail follows the shadow. Album light can still tint the plate and edge. |
| Ocean | Surface water, deep water, wave crests, sand | Ripples follow the crest ink. Keep [Album light](OCEAN.md#7-album-light) and opacity independent. |
| Glass | Three aurora colors and card glow | Start from the original theme accents. Keep frost, tint strength and reflections. Editing a window button must leave the lighting alone. |
| Cyber | Grid and storm | Preserve album lighting and legibility over the grid. |
| Metal | Use Card background and Background for plate and floor | Keep the material, grain, shading and control tint. Avoid duplicate pickers. |
| Happy | Sky gradient colors | Keep the scene assets and [title bar outline and halo](happy.md). Check day, dusk and night. |

## Protected colors and contrast

- Keep success, warning, error, Live, update and rule indicators independent
  of decorative edits. Keep [Network's intensity differences](speedtest.md#8-as-built-2026-10-19)
  and words, including in monochrome themes. Keep focus and disabled states
  distinguishable. Reuse existing roles where they express the right job.
- Preserve the [playing marker's measured choices](NOW-MARK.md#4-the-color).
  Check the marker against the actual card and title after edits.
- Check text and symbols on filled buttons, selections, artwork and the
  full player band against their actual backgrounds. Preserve album text
  guards. Keep warnings and a readable path to Reset and Cancel even when
  a listener saves low-contrast text. Check translucent layers on screen.

## What Light and Dark mean

Today the listener picks a theme. Lilac, Green and Sepia use Light.
Moonlight, Black & Yellow and Black & Red use Dark. Metal turns Sepia
into dark brass. A custom theme starts there until Background changes. Windows can
influence the initial look and scheduled choices separately.

The scheme selects between two prepared colors for details such as the
Apple Music and Discord marks, New badge, rule indicators, playing marker,
full player band, Ocean crests and Metal highlights. It also affects native
controls. Switching the scheme alone would leave the listener's explicit
colors intact. For example, a black card on Lilac could still show a black
mark if it inherits Light.

Check the actual surface behind each protected detail. A dark card can sit
beside a light menu. A single scheme cannot guarantee contrast on both.
Check border opacity separately, including Metal's light and dark edges.

## Automatic scheme

**Decided December 17.** This replaces the September switch proposal.
Derive the scheme each time the effective background changes. Do not store
a mode, add a picker or count a mode change as a draft edit. Leave Windows
preferences, schedules and Rulez in charge of selecting looks as today.

1. Resolve the window background (`--canvas`) after the base palette, skin
   and explicit background edit. Use Metal's floor for Metal. Keep this
   input independent of the resulting scheme. Album lighting and animated
   scenery must never flip the whole window.
2. Compare black and white contrast against that color. With relative
   luminance L, black scores (L + 0.05) / 0.05 and white scores
   1.05 / (L + 0.05). Higher black contrast means Light. Higher white
   contrast means Dark. Reuse the editor's sRGB calculation. Its current
   `luminance()` already adds 0.05. Add that offset only once.
3. Apply the scheme to the appropriate preview or window. Keep Base skin
   independent. Recompute on first paint, look changes, draft edits,
   reset and Cancel. During a drag, avoid flicker near equal scores.
   On release, keyboard entry, save and reload, use the exact comparison.
4. Check protected foregrounds against their own surfaces, including
   button fills, menu marks and album overlays. Preserve the listener's
   explicit text colors and the warning and recovery path. Keep the
   existing album contrast checks. Use rendered checks for translucent
   skins. No continuous screen sampling is needed.

The palette calculation matched all 36 visible built-in combinations.
See the [rendered comparisons](#release-comparison-across-42-looks) for all 42 looks.

## Implementation and verification

1. Capture the six visible skins across all six themes before changing
   defaults. Include the saved Vanilla fallback. Compare unchanged looks
   with the same song, settings and effect state. Use the existing
   [readability runner](../ops/checks/readability.mjs) and visual checks.
2. Create a test theme with the new controls. Test save, update,
   copy, reload, reset, cancel, draft retention and a switch away and back.
   Preserve theme IDs in Rulez, schedules and the tray.
3. Change one color at a time. Check both what moves and what stays fixed.
   Try identical button colors, dark text on dark cards, high transparency
   and extreme accents. Check keyboard focus, hover, selection and playback
   across Mini, Midi, Max, the full player and tray.
4. Test two custom themes with the same base, edits to the active theme
   and Cancel. Inline edits can leave `data-theme` and `data-skin` unchanged.
   Check [Ocean waves](../../src/ocean.ts), [Metal tints](../../src/metal-material.ts),
   [album text](../../src/album-color.ts), [album lighting](../../src/album-light.ts)
   and the [tray](../../src/tray.ts) for stale colors. If needed, notify
   these consumers when effective colors change. Reuse cached cover data.
   Measure rapid picker drags and ensure the last edit wins.

## Scope for the refactor

**Closed, December 17.** Aditya confirmed there are no earlier custom
themes to migrate during development. No migration work is needed.

## Verification checkpoint

**2026-12-17, local, uncommitted.** Both tables above are approved.
Use normal Max at 1100 × 950. Aditya excluded 495 × 750 from testing.
Do not overwrite the frozen copy or its evidence. All paths below are
relative to the project root. The shots directory is ignored by Git.

- **Pass.** The second dev app passed 25 probes in
  `docs/ops/checks/custom-theme.json` including dragging to black,
  keyboard, save, reload, update, copy, draft retention and Cancel.
  See `shots/custom-theme/1.5.3-drag/`. The seven skin groups and Cancel
  passed in `shots/appearance-colors/1.5.3-review/`. The six Max menu fit
  checks passed in `shots/appearance-widget/1.5.3-colors/`. Reviewed these
  editor and fit pictures. The fit pictures show the closed menus.
- **Pass.** Main and tray in the second profile both changed from Light
  to Dark after saving a black background under the same ID. Reload kept
  Dark. A store change to the other Lilac-based theme on Ocean interrupted
  a white draft, cleared the Press shadow and restored Light in both windows.
  This exercised an outside setting change, not a timed Rulez or schedule event.
- **Partial.** Ignore the first tags without `-fixed`. The update card
  replaced the requested cards and some frames showed the launch cover.
  The revised `docs/ops/checks/readability.json` waits for boot to finish,
  disables the update card and background motion, and fixes Happy to night.
  The full runs stopped after the first matched Max set at the owner's
  request for a handoff. Later sets are incomplete.
- **Original comparison.** The `read-max-a.*` rows of `readability.jsonl` in
  `shots/colors-baseline-20261218/DeetsMusic/shots/readability/1.5.3-colors-before-fixed/`
  and `shots/readability/1.5.3-colors-after-fixed/` covered 42 looks with
  3,096 matching text positions by look, row index, selector and text.
  All foreground RGB values matched. 333 readings fell below the threshold
  before and 340 after. All 15 newly failing rows were Happy on Lilac,
  Moonlight or Black & Red. Eight went the other way. Ocean on Lilac
  had 34 failures in both. These counts cover one Max set only.

**Fixed clouds, December 17.** In `shots/readability/cloud1-before` and
`cloud1-after`, all 456 text ratios matched for Max A across six Happy
themes. Both runs had 97 below threshold. The background PNGs matched
exactly for four. Sepia and Black & Red still had pixel differences
(maximum channel changes of 8 and 10). No measured text changed sides.
One seed does not establish readability at every cloud position.

Run both sides from this checkout. Set `SHOTS_SCENE_SEED=20261218` on
both and `SHOTS_DEMO_ROOT=shots/colors-baseline-20261218/DeetsMusic`
only for before. The [demo config](../ops/checks/scene-demo.config.mjs)
fixes only the cloud draw in memory. The live scene stays random.
Use `node scripts/shots.mjs --list docs/ops/checks/readability.json --only read-max-a --out shots/readability/NEW`
with a fresh folder. Use `node docs/ops/checks/readability.mjs --tag NAME`
for a full run. Chrome for Testing needed execution outside the sandbox.

**Other Max layouts.** In `shots/readability/cards1-before` and
`cards1-after` all 42 looks completed for each layout. The History layout
had 4,008 exact matches by row position, selector and text. Excluded 84
changing clock labels. Failures went from 410 to 408, with two recoveries
on Happy Green. Diary and Rulez had 3,426 matches and 496 failures on
each side. All matched foreground RGB values were unchanged. The runs
overlapped CSS edits to focus and hover. Those states need separate checks.

**Fancy Glass.** Max A on Moonlight and Black & Red at defaults and both
ends of each slider had 1,296 matching text rows. Both sides had 655
failures. No row crossed the threshold. In `shots/readability` use
`glass1-before` and `glass1-after` with these replacements on both sides.
Use `glass3` A and B for defaults and Canvas dim 0 after a boot timeout.
Use `glass4` for Moonlight defaults. A loading note took the place of
playlist art on alternating runs. Max A now waits for visible mosaics.
These results show parity only. Tint 0 still had 59 failures on Moonlight
and 57 on Black & Red. Tint 100 had none on either in this layout.

**Dev app.** See `shots/appearance-colors/isolation4`. At 1100 × 950 on
Lilac Press, both menus opened. Tab and Shift+Tab returned to Theme name
with a visible ring. Editing Headings and Hover left protected defaults
alone. Both playhead shadows changed together. The EQ comparison token
stayed unchanged. Reversing window, menu, control and Close colors passed
the computed scheme and glyph checks. The quick panel was closed for
those checks. The warning and Cancel remained readable in both pictures.
No records were saved. The second app returned to Cyber and Black & Red.

### Comparison with release 1.5.3

**December 17.** The running Windows player reported 1.5.3. Use the
release source at `5f6376b` for comparisons with live. The earlier frozen
copy already includes the Appearance pencil. The new comparison used the
same demo in Chrome for Testing for both sides. It did not drive the
installed player. `shots/live-153` contains the release versions of
`src`, `demo`, `web`, `index.html`, `package.json` and `tsconfig.json`
from `git archive`. Set `SHOTS_DEMO_ROOT` to that directory for before.

**204 paired captures, 11,837 matched readings.** Foreground RGB and
pass/fail matched throughout. Each side had 2,003 below threshold,
including repeated labels. Match selector, text and occurrence within
the same shot, look, variant and page. Exclude changing update times
and the weekly Replay notice. Those counts do not imply identical images.
Max has a new pencil and the pin moved. Record rotation, clouds, waves,
notification timing and glass rendering can affect the pixels.

Evidence under `shots/readability` uses `-before` and `-after`. The seven
sample looks were Lilac Press, Lilac Ocean, Green Cyber, Sepia Metal,
Moonlight Glass, Black & Yellow Happy and Black & Red Vanilla.

- `live1` covered 89 Settings pages, Compass, Quick settings, toasts
  and hints. Use `live4` for hints. The reader now includes the hint in
  the hit test just while measuring. All seven hints scored on each side.
- `live2` used [surface shots](../ops/checks/appearance-surfaces.json)
  for Mini cards and player, Midi, Max, Sound and expanded Now Playing.
  Use `live3` for Moonlight Glass Max. A weekly Replay toast overlapped
  the original EQ measurement. The repeat suppressed that toast.
- `live5` covered Max A Fancy Glass defaults and both ends of each of
  four sliders on Lilac, Green, Sepia and Black & Yellow. Use `live9-after`
  for Sepia A/B after a CSS reload interrupted B. The earlier Moonlight
  and Black & Red results above used the pre-edit copy.
- `live6-before` and `live7-after` cover Library hover, Sort and right-click
  on Lilac Press, Moonlight Glass and Sepia Metal. The selected Sort row
  and arrow were darker in `live6-after`. Restored the release tint for
  those choices, active pills and filters. Afterward the Sort region
  matched exactly on Press and Metal. Glass differed by at most 2 per
  channel. `live8-after` checks Hover and Accent with demo themes.
  The second Windows app passed the edit and reset probes in
  `shots/appearance-colors/selection1`. It returned to Cyber Black & Red.
- `pill2-before` and `pill2-after` added the open Filter and active
  Library pills at 1100 × 950. Verified the extracted files against
  the archive of `5f6376b`. In Lilac Press, Moonlight Glass and Sepia
  Metal, the selected saved row and the Filter, Favorites only and
  Search pills matched pixel for pixel. Checked the row with keyboard
  focus, then Favorites only with keyboard focus after closing Filter.
  The demo uses two in-memory filters. The second row is hovered.
  The entire Metal panel matched. Press differed at 88 edge pixels on
  the two More icons. The solid ink was identical. Glass also differed
  around More and the translucent panel. The central panel area
  (x 1520–2119, y 275–711 in the 2× capture) differed by at most one
  per RGB channel. `pill3` repeated Press and Glass with the same results.
  No change to the built-in colors.
- `pill-edits3` ran `colors-filter-edits` on Lilac Press. Hover changed
  only the hovered row. Accent changed all four selected fills and the
  pill borders and icons. Reset to default restored the original colors.
  Opening Appearance closes Filter, so Reset checks the row still in
  the document and the three visible pills.

**Ocean decision, December 17.** Aditya chose to keep live colors exactly.
Lilac, Green and Sepia each had 34 secondary text failures on Max A.
Minimum ratios were 3.69, 3.58 and 3.47 respectively. The two alternatives
in `ocean-balance-after` B and C cleared those failures in that scene.
They were test overrides only. Keep the built-in colors unchanged.

### Playing mark, Sound, artwork and Quick settings

**December 18.** Compare `shots/readability/play3-before` (1.5.3)
with `play4-after` (current) for the seven sample looks. Run
`colors-playback` with the same seed and separate demo ports. Start
the second runner after the first reports its URL. Both passed all
seven looks. The checks use the actual renderer with fixed demo inputs.

- A Library click shows the chevron. The mark renderer then draws the
  line for a list outside the source. The second and third songs have
  missing and transparent artwork. Both mark colors and both cover
  backgrounds matched. Ocean had differences of up to two RGB levels
  around the mark and covers. Press had 43 different edge pixels on the
  transparent SVG circle. The other five looks matched pixel for pixel.
- `cover2-before` and `cover2-after` let the background settle and
  compared Library, Queue and Now Playing on Lilac Press, Lilac Ocean
  and Moonlight Glass. All three chevrons, every missing cover and both
  Queue covers matched exactly. Transparent covers matched except
  for the Press Library circle edge above and 134 pixels on the
  Ocean Now Playing circle. The transparent ground matched throughout.
  The Press record was held at zero rotation. The Glass run flagged
  high CPU. Use these captures for colors only.
- The silent demo supplies fixed frequency samples to the analyser.
  Bass lift makes the dashed What you hear curve visible. The full plot,
  including the solid EQ curve, dashed curve and fills, matched pixel
  for pixel on all seven looks. This checks rendering, not audio output.
- The open Quick settings panel matched exactly on all seven. With
  Apple Music selected the Ocean panel edge varied. The symbol colors
  and sizes matched. The other six expanded panels matched exactly.
- `play-edits2` checks the draft painter on Lilac Press. Headings,
  Accent, Hover, Close and Print shadow leave both EQ curves, the
  chevron and cover backgrounds unchanged. Playback accent changes
  the solid curve and fill. The dashed curve and song fill stay put.
- `play-edits1` caught four failures in the open Quick settings panel.
  Apple Music and Discord kept the resting color on hover and selection.
  Fixed the two backgrounds used for contrast. Checked opposite window,
  menu and control schemes and a gray menu where the selection tint
  changes the best symbol. The demo and hidden Windows app passed
  (`shots/appearance-colors/quick-mark1`). Restored Cyber Black & Red
  and closed the second app. Explicit low-contrast text and ordinary
  icons can still be difficult to read on custom fills.

### Component colors and cached playlist mosaics

**December 18.** Compare `shots/readability/roles2-before` (1.5.3)
and `roles2-after`. In the release commands below use
`--only colors-roles,colors-mosaics` and the seven sample looks
`lilac-press,moonlight-glass,sepia-metal,lilac-ocean,black-yellow-happy,black-red-vanilla,green-cyber`.
The roles check cycles the CSS attributes and skin hooks in one demo.
The mosaic check cycles six themes per skin. Both sides passed eight
shots with none skipped. Use the console probes for the full results.

- Compared the remaining uses of Headings, Menu background, Hover and
  Border with the controls they paint. Across all 42 looks, Accent,
  Icons and Playback accent matched the original title. Muted icons
  matched secondary text. Control border matched the original border.
  Field background matched the canvas, card insets matched the surface,
  and selection and placeholder fills matched the original hover tint.
  These are resolved CSS values. They do not prove every screen matches.
- The actual playlist worker drew mixed local images with transparency
  and one undecodable tile. All 126 JPEG hashes (42 looks × 96, 192
  and 480 px) matched the release. Warming from first-screen records
  with separate cache keys produced identical bytes. Repeated requests
  reused the image. A theme switch kept the finished JPEG as on live.
  Metal produced one set of hashes across its six themes on both builds.
  This tests the warm function directly, not Windows cold-start timing.
- In `comp2-before` and `comp2-after`, Sleep timer, Compass and the
  inspected Sort controls matched pixel for pixel on Lilac Press,
  Moonlight Glass and Sepia Metal. Keep on top moved 24 CSS pixels with
  the pencil. Its colors matched. After alignment the Press and Metal
  interiors matched exactly. Glass differed by up to six RGB levels
  inside the panel over the shifted backdrop.
- `comp1-after` checked custom colors and clearing the draft in
  `colors-component-edits`. Keep on top and Sleep timer also passed in
  the hidden second app (`shots/appearance-colors/components1`).
  Restored Cyber Black & Red and closed it. No theme saved.

## Final color checks

### December 18 verification

**Cold start and playback passed.** The second Windows profile used Cyber
with a Lilac base and five edits to Background, Accent, Playback accent,
Icons and Grid. The first native sample showed the saved blue background.
The cards faded in over it. No other theme appeared in the reviewed frames.
The first PrintWindow capture finished 39 ms after sampling started on the
visible window. This cannot rule out a shorter flash before that sample.
See `shots/appearance-colors/cold-native.png`.

MusicKit reported active playback at 2, 4 and 6 seconds in Mini, Midi and Max.
All three sizes and the visible tray kept the same custom ID, Dark scheme
and #132846 background. Playback was paused. The test theme was removed.
Both windows returned to Black & Red Cyber before exit.

Use the [editor shots](../ops/checks/custom-theme.json) and
[skin checks](../ops/checks/appearance-colors.json) on the second profile.
The folders below are under `shots/appearance-colors/`. Tests used
WebView2 with the Radeon RX 6700 XT renderer. The installed player and
main dev profile were outside the test.

- **Editor and persistence.** `editor-final1` passed 55 assertions in
  seven shots. Default Max was 1100 × 950 and wide Max was 1550 × 950.
  At 135% of the editor's text token sizes, the last corner control,
  Save and Cancel were reachable. This checks the layout with larger
  text. It does not change the Windows text scale.
- **Scheme.** Dragging to #757575 from above and #767676 from below
  matched typing the same grays, including the border and playing mark.
  Resetting Background kept Accent and Border. Only `canvas` was stored
  in the one-edit test. The same ID updated both windows. At the
  `deets:window-shown` event and the first animation frame on reload,
  the saved ID, Light and #767676 were present. The body also resolved
  to rgb(118, 118, 118). Day, night and a disabled Rulez reference kept
  that ID through reload (`reveal1`). See `saved-surfaces` for Mini cards, Mini
  player, Midi, Max, full player and both tray images.
- **Interruptions.** A timed user rule switched a three-edit draft to
  Green Press. The next clock schedule boundary selected Sepia Ocean.
  Both removed the draft background, accent and Press shadow. The
  second profile returned to Black & Red Cyber, Max, schedule off,
  no user rules and no test themes.
- **Cold start.** A separate restart with a temporary Lilac-based
  Cyber theme showed #132846 in the main window and tray. See
  `saved1/cold-main.png` and `cold-tray.png`. These are settled images.
  That earlier run did not capture startup. The pencil's ink (#166688)
  measured 2.32:1 against the background. Aditya chose Happy's edge.
  A second test used a new ID with the same colors. The visible tray
  and main window kept that ID and Dark through Mini, Midi and Max.
  The `edge3/native-*.png` review caught a missing edge on Donate.
  After the fix `edge4` checked all visible bare title bar icons, dark
  and light edits, a readable Accent and Cancel. The volume pill and
  window buttons keep their own fills.
- **Skins.** `skins-final1` covered each decoration, reduced motion,
  light and opacity extremes and Cancel. Twelve rapid sets of changes
  per look made zero additional `album_palette` calls across eight looks.
  Happy kept its edge over dawn, day, dusk and night. Two Metal checks
  compared temporary image addresses and failed. The retest
  (`metal-pixels1`) compared SHA-256 of the decoded plate pixels before
  edits and after Cancel. Sepia brass and Black & Yellow gold both matched.
- **Demo.** Under `shots/readability/`, `extra1-after` covered the
  Album Reviews note and open Rulez row, Rooms menu, onboarding, both
  EQ curves, Quick settings, Filter, selection and delayed album colors.
  Three rapid song starts on Press, Cyber and Ocean kept the final
  cover's palette after the older replies arrived. `interact1-after`
  covered Ctrl and Shift selection, the playing mark, Search focus,
  growing a card, seek, volume, Shuffle, Repeat, Network, Live and
  notices. The Network strip used all three sample levels. These runs
  used the silent demo and did not join a room or run a speed test.
  `album1-after` checked an Ocean ripple, Go to Album and independent
  title and playback colors.

### Release comparison across 42 looks

- **Artwork and playback.** In `shots/readability`, use `surfaces42-before`
  with `repair-before`, and `surfaces42-after` with `playfresh-after`.
  [Pixel comparison](../ops/checks/appearance-pixels.py) checked 1,008
  regions. All computed paints and dimensions matched. 937 matched
  exactly. The other 71 varied by up to 14 channel levels on covers and
  marks, and one on Quick settings. The EQ plots matched exactly.
- **Fancy Glass.** `glass-final-before` and `glass-final-after` covered
  Moonlight and Black & Red across Max A, B and C. All 54 pairs completed.
  4,464 text readings matched in foreground and pass/fail. Both had
  2,433 below threshold. Excluded 108 changing clock labels per run.

Sharing, Album theme and new skins remain separate work. Keep the
[release evidence](#comparison-with-release-153) and original Ocean colors.

### Repeat a release comparison

Use two fresh output names. Run from the working tree in a new PowerShell
session. Check free space before large batches. Keep the ignored
evidence and both source copies intact.
The sample below repeats the existing Library checks. Keep the source
unchanged until both runs finish. A Vite reload invalidates a capture.

```powershell
$env:SHOTS_SCENE_SEED = '20261218'
$env:SHOTS_DEMO_ROOT = 'shots/live-153'
$tag = Get-Date -Format 'yyyyMMdd-HHmmss'
node scripts/shots.mjs --list docs/ops/checks/appearance-surfaces.json --only colors-library --look lilac-press,moonlight-glass,sepia-metal --out "shots/readability/$tag-before"
Remove-Item Env:SHOTS_DEMO_ROOT
node scripts/shots.mjs --list docs/ops/checks/appearance-surfaces.json --only colors-library --look lilac-press,moonlight-glass,sepia-metal --out "shots/readability/$tag-after"
Remove-Item Env:SHOTS_SCENE_SEED
```

For Settings and overlays use `docs/ops/checks/readability.json` with
`--only read-settings,read-compass,read-quick,read-toasts,read-hint`.
Check the runner's failed and skipped counts. Compare the same
`.clean.png` region and corresponding `readability.jsonl` rows.
The last code pass regenerated tokens. `npm run check` passed 566 JS
and 147 Rust tests. `npx vite build` passed with import and size warnings.
Repeat both after code fixes. Release remains separate.

## Desk test checklist

See [December 18 verification](#december-18-verification) for results,
screenshots and limits. Earlier runs are in the [checkpoint](#verification-checkpoint).

### Setup and evidence

- [ ] Follow [Desk tests](../ops/DESK-TESTS.md#61-the-method). Use the demo
  for repeatable comparisons. Fix song, cover, layout and motion state.
  Use [fresh comparison folders](#repeat-a-release-comparison). Check the actual
  output for all 36 visible pairs plus six saved Vanilla combinations.
  The shots runner reads all seven skin IDs. Add any missing cases.
  Compare text readings and inspect the images, including icons and overlays.
  Use the runner's 4.5:1 body and 3:1 large text thresholds. Flag any new
  failure and record existing ones separately. For deliberately unreadable
  drafts, verify the warning and recovery controls instead.
- [x] After token sheet edits, regenerate the token reference with
  `npm run tokens`. Run `npm run check` and `npx vite build`. Follow the
  [isolated editor run](APPEARANCE.md#verification)
  for persistence and real-window checks. Use only test themes. Restore the
  starting look and remove only records created by this run.
- [x] Extend the [editor shots](../ops/checks/custom-theme.json) with each
  new interaction and explicit pass conditions. Probe the computed colors of
  the edited element and a control that must stay unchanged. Capture the
  actual open menu, card or overlay. Review each picture and mark it seen.

### Automatic scheme checks

- [x] Unit test the built-in classifications, including Sepia Light and
  Metal Sepia Dark. Check blue and red, plus the adjacent grays
  `#757575` (Dark) and `#767676` (Light). Compare with the independent
  [readability calculation](../../scripts/readability.mjs).
- [x] Start on Lilac. Set Background to black, menus to white and a button
  to yellow. Expect a Dark window, dark marks on the white menu and a
  readable symbol on yellow. Check the reverse combination. Editing only
  a menu, card or accent must leave the global scheme alone.
- [x] Drag across the boundary in both directions. Type the same final
  hex. Compare the computed scheme, marks and edges after release, save,
  reload, tray refresh, Cancel and Reset. Check that a scheme change alone
  adds no saved key and cannot trigger draft retention.

### Screens, interactions and expected results

| Done | Screen | Exercise | Pass condition |
|---|---|---|---|
| [x] | Max → pencil | Open at 1100 × 950 and wide. Increase text size. Scroll to the last field. Tab, arrow through the picker, Escape, enter invalid hex, correct it, reset one color and reset all. | Every field and Cancel remain reachable. Focus returns to the swatch. Invalid input blocks Save. Only Theme previews the draft. |
| [x] | Library, Search, Queue and a grown card | Hover rows and tiles. Ctrl/Shift select, right-click, open Sort, focus Search and view missing art. Edit Hover, Icons, Accent and each surface and border separately. | No resting icon or placeholder takes Hover. Selection, keyboard focus and the playing mark remain distinct. Menu edits leave cards alone. |
| [x] | Album detail, Now Playing and Sound | Edit Headings, Accent and Playback accent in turn. Seek, adjust volume, toggle Shuffle and Repeat, open EQ, change tracks and try missing artwork. | Play, progress, volume and EQ follow playback. The two curves remain distinct. Active states retain shape. Album text and the full player band remain legible. |
| [x] | Title bar, Network, Settings and notices | Set all window buttons to one color. Show success, warning, error, Live, update and rule states in the demo. Tab through controls. | Button symbols remain readable. Status, focus and lighting do not follow the buttons. Network levels still differ in monochrome. |
| [x] | Mini, Midi, Max, full player and tray | Resize, switch surfaces, open the tray, update the same theme ID, reload and cold start. | No clipping or stale tint. Inspect the first visible frame as well as the settled view. |
| [x] | Theme picker, Rulez and schedules | Save, copy and update. Close with three edits, then four. Interrupt a draft with a scheduled or rule change. Cancel a rapid picker drag. | Only explicit edits count. Three edits clear and four persist on ordinary close. Cancel discards the draft. The effective look wins and references survive reload. |
| [x] | Skin switch and protected controls | Switch away and back with a decoration edited. Try both schemes, low contrast and reduced motion. | Decorations stay local. General edits follow the theme. Warnings remain readable and Reset works. No extra album request occurs. |

### Skin close-ups

- [x] **Press and Cyber.** Compare print, dots, grid, storm and card edges
  with album light off and on. Skip rapidly. The last cover wins.
- [x] **Ocean and Glass.** Drag color and opacity controls through their
  extremes. Inspect ripples, waves, glow, frosted panels and open menus.
  Check Glass on Moonlight and Black & Red. Cancel restores every layer.
- [x] **Metal and Happy.** Check brass on Sepia and gold on Black & Yellow.
  Switch between same-base drafts and inspect textures. Check the title bar
  and icons over day, dusk and night skies. No stale texture or lost halo.
