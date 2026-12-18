// node docs/ops/checks/appearance-compare.mjs shots/readability/TAG-before shots/readability/TAG-after
// Compare the same visible text in two runs. Keep missing captures and
// unmatched text separate. A moved or renamed label still needs review.
// Append ,retry-dir to either argument to replace whole completed shots.
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

function pages(dirs) {
  const result = new Map();
  for (const dir of dirs.split(",")) {
    const replace = new Set();
    const batch = readPages(dir);
    for (const page of batch.values()) replace.add(page.base);
    for (const [key, page] of result) if (replace.has(page.base)) result.delete(key);
    for (const [key, page] of batch) result.set(key, page);
  }
  return result;
}

function readPages(dir) {
  const result = new Map();
  for (const line of readFileSync(join(dir, "readability.jsonl"), "utf8").split("\n")) {
    if (!line.trim()) continue;
    const page = JSON.parse(line);
    if (!existsSync(join(dir, page.base + ".meta.json"))) continue; // unfinished shot
    const key = JSON.stringify([page.base, page.change, page.label]);
    if (result.has(key)) throw Error("Repeated capture " + key + " in " + dir);
    result.set(key, page);
  }
  return result;
}

function readings(page, side) {
  const seen = new Map(), result = new Map();
  for (const row of page.rows) {
    // Relative history times drift between runs. The same clock value
    // can even land beside a different song on a different backdrop.
    if (row.sig.endsWith(".qrow__time") && /\d+:\d+\s*[AP]M$/i.test(row.text)) {
      totals[side]++;
      continue;
    }
    const key = JSON.stringify([row.sig, row.text]);
    const index = seen.get(key) ?? 0;
    seen.set(key, index + 1);
    result.set(key + index, row);
  }
  return result;
}

const before = pages(process.argv[2]), after = pages(process.argv[3]);
const totals = { paired: 0, beforeOnly: 0, afterOnly: 0, unmatchedBefore: 0, unmatchedAfter: 0,
  clocksBefore: 0, clocksAfter: 0, matched: 0, existing: 0, recovered: 0, newFailures: 0, inkChanges: 0 };
for (const [key, page] of before) {
  const other = after.get(key);
  if (!other) { totals.beforeOnly++; continue; }
  totals.paired++;
  const next = readings(other, "clocksAfter");
  for (const [id, row] of readings(page, "clocksBefore")) {
    const now = next.get(id);
    if (!now) { totals.unmatchedBefore++; continue; }
    next.delete(id);
    totals.matched++;
    const changed = String(row.rgb) !== String(now.rgb) || row.alpha !== now.alpha;
    if (changed) totals.inkChanges++;
    if (!row.pass && !now.pass) totals.existing++;
    if (!row.pass && now.pass) totals.recovered++;
    if (row.pass && !now.pass) totals.newFailures++;
    if (changed || row.pass !== now.pass) console.log(key, row.sig, row.text,
      row.ratio.toFixed(2), now.ratio.toFixed(2), changed ? [row.rgb, now.rgb] : "");
  }
  totals.unmatchedAfter += next.size;
}
totals.afterOnly = after.size - totals.paired;
console.log(totals);
if (!totals.matched || totals.newFailures || totals.inkChanges || totals.beforeOnly || totals.afterOnly) process.exitCode = 1;
