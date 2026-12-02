// Apple's restriction flag (QUEUE.md § The real restriction flag, 2026-11-22; § Explicit songs
// lifted, 2026-12-02). Pure, with a test.
//
// MusicKit gets the account's explicit-content flag (`itre`) only from Apple's sign-in window.
// Our app hands MusicKit a bare token, so with no flag MusicKit guesses from the storefront:
// these 14 storefronts read as restricted, every other one as not restricted. The list is
// MusicKit's own (musickit.js v3, the `restrictedEnabled` getter). Since 2026-12-02 the app sets
// MusicKit's flag off, so neither the guess nor the saved flag blocks a song; both are only logged.

/** The storefronts MusicKit takes as restricted when it has no flag. */
export const GUESSED_RESTRICTED = ["br", "ch", "gt", "hu", "id", "in", "it", "kr", "la", "lt", "my", "ru", "sg", "tr"] as const;

/** The saved flag (`null` = not known) and the storefront, as Rust's `apple_restrict_state` returns them. */
export interface RestrictState {
  flag: boolean | null;
  storefront: string | null;
}

/** Is this one of the storefronts MusicKit would guess as restricted? (For the log line.) */
export function isGuessedRestricted(storefront: string | null): boolean {
  const sf = (storefront ?? "").trim().toLowerCase();
  return (GUESSED_RESTRICTED as readonly string[]).includes(sf);
}
