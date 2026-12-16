# DeetsMusic — project guide for Codex

A lightweight Apple Music player for Windows 11 (Tauri v2 + WebView2, vanilla TS
front-end, Rust back-end).

**Read [`CLAUDE.md`](CLAUDE.md) first.** Follow the full guide, including its doc map,
verification steps, build list and conventions. Only the Codex rules below override it.
Keep shared rules in `CLAUDE.md`. The rest of this file is a quick reference.

## Codex rules
- **Work in the main session by default.** Explore, build and test here. Review how a user
  could break the feature yourself. This replaces the Sonnet instructions in `CLAUDE.md`
  and [DESK-TESTS.md](docs/ops/DESK-TESTS.md) §§6.5–6.7.
- **For motion, keep all three reviews.** Check workflows and keyboard, data and timing,
  then nearby controls and load. Do all three yourself by default. If an independent
  motion review is needed, use as few Sol agents as possible. Check each finding against
  the code and run the tests yourself. All motion tests and timing limits still apply.
- **Commit only when the user asks.** In the `Co-Authored-By` trailer, name the model that
  did the work. For this session, use `Co-Authored-By: GPT-6 <noreply@openai.com>`.
  Use the active model's name if it changes.

## Start here
- **`docs/HANDOFF.md`** — cold start: run, ship, **Open now** (everything not finished),
  gotchas, file map. **`docs/WORKLOG.md`** — the record of each sitting, newest first.
- **`docs/LESSONS.md`** — what the owner tends to want. It shapes what you recommend; it never
  closes a fork.
- The docs sit in folders by area: `architecture/ cards/ features/ integrations/ ops/ ideas/
  guide/ legal/ archive/`. Each doc's state is in its front matter (`status`, `shipped_in`,
  `desk_test`). Run `npm run docs:check` after a doc or code edit; move a doc only with
  `node scripts/docs-move.mjs NAME=area` (DOCS-ORG.md).
- `docs/ideas/` — not built; never tell a user the app does these.

## The rules that cost the most when missed
- **He decides every fork.** A default, a wording, a placement, a motion value, a new row, a
  schema shape: bring him the choice before you build it, your recommendation first. Inside a
  fork he chose, build the full, polished thing.
- **Verify before handoff.** Run `npm run check`. For front-end changes also run
  `npx vite build`. For a feature, run its desk test, edge cases and race conditions on
  the dev app with the existing shots runner. Keep the scripts in `docs/ops/checks/`.
  For motion, follow DESK-TESTS.md §§6.6–6.7. See CLAUDE.md › How to verify your work.
  Do not build throwaway test harnesses.
- **Everything is token-based**: never hardcode a color, px, font, or motion value in a
  component. Color → theme role (`themes.css`); geometry, type, spacing, motion → skin token
  (`skin.css`).
- **A new control builds on the app's existing pattern** for that kind of control, and walks
  the build list in CLAUDE.md › Working style (hints, toasts, settings keys, scrollbars,
  right-click, keys, popovers, the CSP).
- **A synchronous `#[tauri::command]` runs on the UI thread.** Never let one reach blocking
  I/O; make it `async fn` + `spawn_blocking`.
- Front-end only ever sees the normalized model (`Track`/`Album`/…); normalization lives in Rust.
- Minimize Apple API calls; ask the cost before a fetch-heavy approach.
- A worker deploy is always his call.

## How to explain things to me
- Write in ASD-STE100 (Simplified Technical English): short sentences, active voice, one
  idea per sentence, plain approved words, no metaphor.
- Name the exact control or gesture. Define the terms once, at the start.
- Test each option against the code BEFORE you show it to me. Show the real forks only.
- For UI questions, check localStorage and the `surface`, `theme` and `skin` modules first.

## Run
```
npm install
npm run tauri dev     # compiles Rust (first run slow), opens the 480×864 window
npm run dev:app       # same, isolated from the INSTALLED app (own identifier/data dir)
npm run check         # tsc + tests + docs:check + cargo check + cargo test (the pre-push hook)
npx vite build        # check the front-end bundle separately
npm run release       # build + sign the installer (→ installers/; see docs/ops/RELEASE.md §0)
```
