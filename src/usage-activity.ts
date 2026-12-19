// Additional anonymous counts ride the daily report. Never store the input, media or message text.
import { setting } from "./settings-store";
import { utcDay, isoWeek, addUse, afterUses, type UseStore, type UsageState } from "./usage-rules";
const KEY = "deets-usage-activity";
type Activity = { counts?: UseStore; sent?: string[]; news?: string[]; batch?: {day:string; keys:string[]}; week?: string; once?: string[]; twice?: string[] };
function read(): Activity {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "{}") ?? {}; } catch { return {}; }
}
let data = read();
function save(): void {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* session only */ }
}

export function noteNews(id: string, event: "panel" | "opened" | "shown"): void {
  if (!setting("usageReports")) return;
  const key = event + "." + id;
  if (data.sent?.includes(key) || data.news?.includes(key)) return;
  (data.news ??= []).push(key);
  save();
}

function count(name: string, once = false): void {
  if (!setting("usageReports")) return;
  const day = utcDay(new Date());
  if (once && data.counts?.[day]?.[name]) return;
  data.counts = addUse(data.counts ?? {}, day, name);
  save();
}

export function initActivity(): void {
  const engaged = (e: Event) => { if (e.isTrusted) count("engaged", true); };
  for (const event of ["pointerdown","keydown","wheel"]) document.addEventListener(event, engaged, {capture:true, passive:true});
}

let attempt: { at: number; timer: number } | undefined;
export function cancelAttempt(): void {
  if (attempt) window.clearTimeout(attempt.timer);
  attempt = undefined;
}
export function startAttempt(): void {
  cancelAttempt();
  if (!setting("usageReports")) return;
  count("attempt");
  attempt = { at:performance.now(), timer:window.setTimeout(failAttempt, 30_000) };
}
export function failAttempt(): void {
  if (!attempt) return;
  cancelAttempt();
  count("failed");
}
let lastHeardDay = "";
export function heardProgress(): void {
  const day = utcDay(new Date());
  if (!setting("usageReports")) return;
  if (day !== lastHeardDay) { count("listening", true); lastHeardDay = day; }
  if (!attempt) return;
  const ms = performance.now() - attempt.at;
  cancelAttempt();
  count("started");
  count(ms < 1000 ? "under1" : ms < 5000 ? "under5" : "over5");
}
export function interruption(recovered: boolean): void {
  count("stall");
  if (recovered) count("recovered");
}

export function activityFields(state: UsageState, day: string | null, today: string, names: string[], sending: boolean) {
  const week = day ? isoWeek(new Date(day + "T00:00:00Z")) : undefined;
  const repeated = week && week === data.week ? names.filter(n => data.once?.includes(n) && !data.twice?.includes(n)) : [];
  // A retry reuses the same key. Never acknowledge events added after the first attempt.
  const news = data.batch?.day === today ? data.batch.keys : data.news?.slice(0,32) ?? [];
  if (sending && setting("usageReports")) { data.batch = {day:today, keys:news}; save(); }
  return {
    news,
    ...(!state.day && !state.settingsWeek && !state.healthWeek ? { cohort: today } :
      state.cohort && !state.returned && today > state.cohort && Date.parse(today)-Date.parse(state.cohort) <= 30*86400000
        ? { cohort: state.cohort } : {}),
    ...(day && day >= (state.activitySince ?? today) ? { activity: { ...data.counts?.[day], repeated } } : {}),
  };
}

export function activitySent(body: Record<string, unknown>, next: UsageState): void {
  const day = body.day as string;
  next.activitySince ??= day;
  if (typeof body.cohort === "string") {
    next.cohort = body.cohort;
    next.returned = day !== body.cohort;
  }
  const news = body.news as string[];
  delete data.batch;
  data.sent = [...new Set([...(data.sent ?? []), ...news])];
  data.news = data.news?.filter(n => !news.includes(n));
  const uses = body.uses as { day:string; n: Record<string,number> } | undefined;
  if (uses) {
    data.counts = afterUses(data.counts ?? {}, uses.day);
    const week = isoWeek(new Date(uses.day + "T00:00:00Z"));
    if (data.week !== week) { data.week = week; data.once = []; data.twice = []; }
    const names = Object.keys(uses.n);
    data.twice = [...new Set([...(data.twice ?? []), ...names.filter(n => data.once?.includes(n))])];
    data.once = [...new Set([...(data.once ?? []), ...names])];
  }
  save();
}

export function resetActivity(): void {
  cancelAttempt();
  lastHeardDay = "";
  data = { sent: data.sent };
  save();
}
