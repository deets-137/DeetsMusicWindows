import { invoke } from "@tauri-apps/api/core";
import { currentNews, verifiedNews, FIXTURE_PUBLIC_KEY, NEWS_PUBLIC_KEY, type Announcement, type Publishers } from "./announcement-rules";
import { updateMinimum } from "./updater";
import { openUpdatesPanel } from "./updates-btn";
import { setting, effective, onSettingsChange } from "./settings-store";
import { toast, type ToastHandle } from "./toast";
import { noteNews } from "./usage-activity";
import * as diag from "./diag";

let items: Announcement[] = [];
let expiry = 0;
let pending: Promise<void> | undefined;
let live: { item: Announcement; handle: ToastHandle } | undefined;
let seen = new Set<string>();
export function forgetFixture(): void {
  if (import.meta.env.DEV) seen.delete("00000000-0000-0000-0000-000000000001");
}
try { seen = new Set(JSON.parse(localStorage.getItem("deets-news-seen") ?? "[]")); } catch { /* session only */ }

// WebView2 keeps document.visible in the tray. Ambient tracks the native window.
const visible = () => !document.hidden && document.documentElement.dataset.ambient !== "paused";
const views = new IntersectionObserver(entries => {
  for (const e of entries) if (e.isIntersecting && visible() && e.target.isConnected) {
    noteNews((e.target as HTMLElement).dataset.newsId!, "panel");
    views.unobserve(e.target);
  }
});
export function mountAnnouncements(host: HTMLElement): void {
  host.querySelectorAll("article").forEach(el => views.unobserve(el));
  host.replaceChildren();
  host.hidden = !items.length;
  if (!items.length) return;
  const h = document.createElement("h3");
  h.className = "set__head";
  h.textContent = "Announcements";
  host.append(h);
  for (const a of items) {
    const row = document.createElement("article");
    row.dataset.newsId = a.id;
    row.tabIndex = -1;
    const date = document.createElement("time");
    date.dateTime = new Date(a.created).toISOString();
    date.textContent = new Date(a.created).toLocaleString(undefined, {dateStyle:"medium",timeStyle:"short"});
    row.append(date, a.text);
    host.append(row);
    views.observe(row);
  }
}

function announce(): void {
  if (!visible()) return;
  const fresh = items.filter(a => !seen.has(a.id));
  if (!fresh.length) return;
  for (const a of fresh) seen.add(a.id);
  try { localStorage.setItem("deets-news-seen", JSON.stringify([...seen])); } catch { /* session only */ }
  const item = fresh.find(a => a.toast);
  if (!item || !setting("announcementToasts")) return;
  live?.handle.dismiss();
  const text = Array.from(item.text);
  const handle = toast({ kind: "info", text: text.length > 120 ? text.slice(0,117).join("") + "…" : item.text,
    actions: [{ label: "View", run: () => {
      noteNews(item.id, "opened");
      openUpdatesPanel();
      requestAnimationFrame(() => {
        const row = [...document.querySelectorAll<HTMLElement>("[data-news-id]")].find(r => r.dataset.newsId === item.id && r.getClientRects().length);
        row?.focus({preventScroll:true});
        row?.scrollIntoView({block:"nearest"});
      });
    }}] });
  if (handle.shown) {
    live = { item, handle };
    noteNews(item.id, "shown");
  }
}

function apply(raw: unknown): void {
  const now = Date.now();
  const next = currentNews(raw, now);
  if (live && !next.some(a => a.id === live!.item.id && a.toast && a.text === live!.item.text)) {
    live.handle.dismiss();
    live = undefined;
  }
  if (JSON.stringify(next) !== JSON.stringify(items)) {
    items = next;
    document.querySelectorAll<HTMLElement>(".news").forEach(mountAnnouncements);
  }
  window.clearTimeout(expiry);
  const until = Math.min(...items.map(a => a.expires ?? Infinity)) - now;
  if (Number.isFinite(until)) expiry = window.setTimeout(() => apply(items), Math.min(until, 2_147_483_647));
  announce();
}

export function refreshAnnouncements(revalidate = false): Promise<void> {
  return pending ??= invoke<{ announcements?: unknown; minVersion?: string; publishers?: Publishers }>("public_config", { revalidate })
    .then(async cfg => {
      updateMinimum(cfg.minVersion);
      if (Array.isArray(cfg.announcements)) {
        const pinned = import.meta.env.DEV ? FIXTURE_PUBLIC_KEY : NEWS_PUBLIC_KEY;
        apply(await verifiedNews(cfg.announcements, Date.now(), pinned, cfg.publishers));
      }
    }).catch(e => diag.log("config:failed", { error:String(e) }))
    .finally(() => { pending = undefined; });
}

export function initAnnouncements(): void {
  void refreshAnnouncements();
  window.setInterval(() => void refreshAnnouncements(true), 15 * 60_000);
  window.addEventListener("online", () => void refreshAnnouncements(true));
  let wasVisible = visible();
  const changed = () => {
    if (wasVisible === visible()) return;
    wasVisible = visible();
    if (wasVisible) void refreshAnnouncements(true).then(() => {
      apply(items);
      document.querySelectorAll("[data-news-id]").forEach(row => { views.unobserve(row); views.observe(row); });
    });
  };
  document.addEventListener("visibilitychange", changed);
  new MutationObserver(changed).observe(document.documentElement, { attributes:true, attributeFilter:["data-ambient"] });
  onSettingsChange(k => {
    if ((k === "announcementToasts" && !setting(k)) || (k === "toasts" && effective(k) === "failures")) live?.handle.dismiss();
  });
}
