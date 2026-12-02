// Apple's restriction flag (QUEUE.md § The real restriction flag, 2026-11-22; § Explicit songs lifted).
import { test } from "node:test";
import assert from "node:assert/strict";
import { isGuessedRestricted, GUESSED_RESTRICTED } from "../src/restrict-rules";

test("2026-11-22 MusicKit's 14 guessed storefronts, any case", () => {
  assert.equal(GUESSED_RESTRICTED.length, 14);
  assert.equal(isGuessedRestricted("in"), true);
  assert.equal(isGuessedRestricted("CH"), true); // case does not matter
  assert.equal(isGuessedRestricted(" ch "), true);
});

test("2026-11-22 a storefront MusicKit does not guess, or none known", () => {
  assert.equal(isGuessedRestricted("us"), false);
  assert.equal(isGuessedRestricted(null), false);
  assert.equal(isGuessedRestricted(""), false);
});
