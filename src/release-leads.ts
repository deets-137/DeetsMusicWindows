// The release notes' bold leads (docs/ideas/UpdatesButton.md §6.3): the start of each paragraph
// in a RELEASE-NOTES.md entry, in bold, is also its bullet in the updates panel's What's new.
// Pure, with no imports: the updates panel reads it, the Vite build reads it to put the
// installed version's leads in the bundle, and docs:check reads it (Node strips the types).

/** The lead rule holds for every entry after this version (§6.3: the release that ships the
 *  panel). Older entries stay as they were written. */
export const LEAD_RULE_AFTER = "0.28.0";

/** "Fixes" may close an entry; the panel leaves it out (a fix list is not news). */
const FIXES = /^fixes\.?$/i;

/** A word-count range for a lead (§6.3 rule 4: about 2 to 8 words). The check allows a little
 *  either side: one word is a category ("Lists."), and past 10 it is a sentence again. */
const MIN_WORDS = 2;
const MAX_WORDS = 10;

/** Compare two dotted versions ("0.28.0" < "0.29.0"); a pre-release tail is ignored. */
export function versionAfter(a: string, b: string): boolean {
  const pa = a.split("-")[0].split(".").map(Number);
  const pb = b.split("-")[0].split(".").map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d) return d > 0;
  }
  return false;
}

export interface ReleaseEntry {
  version: string;
  date: string;
  /** The text the update offer shows: up to the first `###` or the next entry. */
  body: string;
  /** His intro to the version, from the entry's `### Intro` section (UPDATE-CARD.md §3.13): on
   *  the update card only. After a `###`, so the update offer and the website never carry it. */
  intro?: string;
  /** The leads that start open on the update card, from `### Start open` (one lead per line,
   *  §3.14). With the list, the entry's other paragraphs start closed at every size. */
  open?: string[];
  /** `### Show after update` (UPDATE-CARD.md §3.17): he marked this release substantial, so the
   *  card (or the panel) opens after an update that brings it, a patch too. The section may be
   *  empty; its heading is the mark. */
  shown?: boolean;
  /** A group named on the first line under `### Show after update` (UPDATE-CARD.md §3.23): the
   *  release opens only for users in that group. None: it opens for every user. */
  audience?: string;
}

/** The groups a release may name (§3.23, his call 2026-11-22, "room for similar future updates
 *  for specific user groups"). Each has its test in `update-audience.ts`; docs:check fails any
 *  other name, so a typo cannot quietly open the card for no one. */
export const AUDIENCES = ["explicit-sign-in", "explicit-storefronts"] as const;
export type Audience = (typeof AUDIENCES)[number];

/** A `### Show after update` group that `AUDIENCES` does not know, for docs:check. */
export function audienceFaults(e: ReleaseEntry): string[] {
  if (!e.audience || (AUDIENCES as readonly string[]).includes(e.audience)) return [];
  return [`### Show after update names the group "${e.audience}", which update-audience.ts does not know`];
}

/** A lead as the card and the lists compare it: no closing period, no case. */
export const leadKey = (s: string): string => s.trim().replace(/^[-*]\s+/, "").replace(/\*\*/g, "").replace(/\.$/, "").toLowerCase();

/** What the `### Start open` list names that is not a lead of its entry, for docs:check. */
export function openFaults(e: ReleaseEntry): string[] {
  const leads = new Set(releaseLeads(e.body).map(leadKey));
  return (e.open ?? []).filter((n) => !leads.has(leadKey(n))).map((n) => `### Start open names "${n}", which is not a lead of this entry`);
}

/** Every `## <version> — <date>` entry of RELEASE-NOTES.md, newest first, each body cut at its
 *  first `###` (the part `release:publish` copies into the update index). */
export function releaseEntries(md: string): ReleaseEntry[] {
  const text = md.replace(/\r\n/g, "\n");
  const out: ReleaseEntry[] = [];
  const heads = [...text.matchAll(/^## (\d+\.\d+\.\d+[\w.-]*) — (\S+)[^\n]*$/gm)];
  heads.forEach((m, i) => {
    const start = m.index! + m[0].length;
    const end = i + 1 < heads.length ? heads[i + 1].index! : text.length;
    const [lead, ...parts] = text.slice(start, end).split(/^### /m);
    const body = lead.trim();
    const section = (name: string) => {
      const head = new RegExp(`^${name}[ \\t]*(\\n|$)`);
      return parts.find((p) => head.test(p))?.replace(head, "").trim();
    };
    const entry: ReleaseEntry = { version: m[1], date: m[2], body };
    const intro = section("Intro");
    if (intro) entry.intro = intro;
    const open = section("Start open");
    if (open !== undefined) entry.open = open.split("\n").map((l) => l.trim()).filter(Boolean);
    const show = section("Show after update");
    if (show !== undefined) {
      entry.shown = true;
      const group = show.split("\n").map((l) => l.trim()).find(Boolean);
      if (group) entry.audience = group;
    }
    out.push(entry);
  });
  return out;
}

/** The bold lead of each paragraph, in order. A paragraph that does not start in bold gives
 *  none. A closing period is dropped, and "Fixes" is left out. */
export function releaseLeads(body: string): string[] {
  return body
    .replace(/\r\n/g, "\n")
    .split(/\n\s*\n/)
    .map((p) => /^\*\*([^*]+?)\*\*/.exec(p.trim())?.[1].trim() ?? "")
    .filter((l) => l && !FIXES.test(l))
    .map((l) => l.replace(/\.$/, ""));
}

/** What breaks the lead rule in one entry (§6.3), for docs:check. A paragraph with no bold
 *  lead, a lead of fewer than 2 or more than 10 words, and "Fixes" anywhere but last. */
export function leadFaults(body: string): string[] {
  const paras = body.replace(/\r\n/g, "\n").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const faults: string[] = [];
  paras.forEach((p, i) => {
    const lead = /^\*\*([^*]+?)\*\*/.exec(p)?.[1].trim();
    if (!lead) return faults.push(`a paragraph has no bold lead: "${p.slice(0, 40)}…"`);
    if (FIXES.test(lead)) {
      if (i !== paras.length - 1) faults.push(`"${lead}" must be the last paragraph`);
      return;
    }
    const words = lead.replace(/\.$/, "").split(/\s+/).filter((w) => w !== "|").length;
    if (words < MIN_WORDS) faults.push(`the lead "${lead}" is one word; say what changed`);
    if (words > MAX_WORDS) faults.push(`the lead "${lead}" has ${words} words; keep it to about 8`);
  });
  return faults;
}
