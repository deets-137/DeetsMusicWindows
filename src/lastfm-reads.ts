// The backend authorizes every lookup. This mirror stops UI retries and
// wakes visible views when the same running app receives a new decision.
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";

let enabled = false;
const changes = new Set<() => void>();
export const readsEnabled = () => enabled;
export function onReadAccess(fn: () => void): () => void {
  changes.add(fn);
  return () => changes.delete(fn);
}

function update(next: boolean): void {
  if (enabled === next) return;
  enabled = next;
  for (const fn of changes) fn();
}

export async function initReadAccess(): Promise<void> {
  let changed = false;
  await listen<boolean>("lastfm-reads", ({ payload }) => {
    changed = true;
    update(payload);
  });
  const initial = await invoke<boolean>("lastfm_reads_enabled");
  if (!changed) update(initial);
}

// The same lifetime as LISTENERS_TTL_MS. A tray session can outlive a saved count.
export const countExpired = (fetchedAt: number) => Date.now() - fetchedAt >= 30 * 86400000;
