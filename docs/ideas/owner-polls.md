---
status: idea
desk_test: none
sources: [src/updates-btn.ts, src-tauri/src/report.rs, ../DeetsSupport/src/index.js]
updated: 2026-12-16
---
# Owner polls in Updates

Let listeners influence the next update. Aditya could ask which improvement
would help them most, then use the results to choose what to work on.
Interest in voice controls was his first example. A vote makes no release promise.

## What exists

The Max [Updates panel](../features/UpdatesButton.md) shows version information,
What's new, and Bugs and suggestions. A listener can already send a suggestion
to support. An owner poll goes the other way. The support board has signed-in
polls on threads. The app has no owner poll reader or voting controls yet.

## Decisions from October 30

The shared design lives in DeetsSolutions `docs/support.md`, under Deets posts
and Pictures on posts. These decisions replace the original October brainstorm.

- Aditya writes one poll or suggestion in the admin page. The forum pins it.
  The app receives the same signed post. A suggestion can have an action.
- Show one notice with **Answer** and **Not now** for a new poll. Keep the
  question in Updates with a New dot until the listener answers or it ends.
  Deferring it must not trigger another notice.
- The first app answer creates a random key for that poll on that PC.
  Reuse it to change the answer. Keep it separate from accounts, usage
  counts and other polls. Show app interest and signed-in forum votes
  separately to Aditya. A fresh install can vote again.
- Only count views when usage counts are enabled. A listener can still
  choose to submit an answer when usage counts are off.
- Sign in the admin browser and verify each post with the app's built-in
  public key before display. Accept plain text, internal actions and links
  to deets.solutions only. Use the project's own image host. Owner pictures
  are public. Keep listener report screenshots private by default.
- The proposed delivery uses the release app's launch configuration read
  and a six-hour refresh while running. Check the actual request schedule
  before adding traffic.

## Fit with the current widget

Draft placement for discussion: put the question between **What's new** and
**Bugs and suggestions**. A listener can read what changed, vote on what
comes next, or send a different suggestion. Keep a report draft intact.

Today `deets.updates.seen` tracks the installed version. Opening the panel
clears its New dot. Track an unanswered poll independently. Opening Updates
must leave that reason for the dot active. Answering a poll must never mark
release notes as read. Keep the update action available throughout.

## Open questions and checks

- How should Answer reach the poll from Mini or Midi when Updates lives in Max?
- Decide how to show a changed vote, an expired question, a failed submission
  and an owner suggestion that needs no answer.
- Decide whether a later What's new entry should link the result to what shipped.
- Test restart after Not now, simultaneous release and poll alerts, a poll
  closing during submission, offline retry, and a post that fails verification.
  Test keyboard focus and a report in progress when the question arrives.
