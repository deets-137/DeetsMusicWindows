// Run from DeetsMusic. Never print the input, including on validation failures.
// node scripts/pin-publishing-key.mjs [--check] <public-key-file>
import { readFileSync, writeFileSync } from "node:fs";
import { webcrypto } from "node:crypto";

const check = process.argv[2] === "--check";
const source = process.argv[check ? 3 : 2];
const app = new URL("../src/announcement-rules.ts", import.meta.url);
const worker = new URL("../../DeetsSupport/wrangler.jsonc", import.meta.url);
const read = file => readFileSync(file, "utf8");
let stage = "reading the public key";
try {
  const key = read(source).trim();
  stage = "validating the raw base64 P-256 public key";
  const raw = Buffer.from(key,"base64");
  if (raw.length !== 65 || raw[0] !== 4 || raw.toString("base64") !== key) throw Error();
  await webcrypto.subtle.importKey("raw", raw, {name:"ECDSA", namedCurve:"P-256"}, false, ["verify"]);
  stage = "checking the production slots and excluding the development key";
  const edits = [
    [app, /export const NEWS_PUBLIC_KEY = "([^"]*)";/g],
    [worker, /"NEWS_PUBLIC_KEY": "([^"]*)"/g],
  ].map(([file, pattern]) => {
    const before = read(file);
    const matches = [...before.matchAll(pattern)];
    if (matches.length !== 1 || (file === app && before.includes('FIXTURE_PUBLIC_KEY = "' + key + '"'))) throw Error();
    const [slot, current] = matches[0];
    if (current && current !== key) throw Error();
    return { file, before, after: current ? before : before.replace(slot, slot.replace('""', JSON.stringify(key))) };
  });
  if (!check) {
    stage = "pinning both copies without replacing any other settings";
    for (const {file,before,after} of edits) {
      if (before === after) continue;
      if (read(file) !== before) throw Error();
      writeFileSync(file,after);
    }
  }
  stage = "verifying both copies";
  for (const {file,after} of edits) if (read(file) !== after) throw Error();
  console.log("Verified the public key against both production slots. Development key is separate.");
} catch {
  console.error("Publishing key check stopped while " + stage + ".");
  process.exitCode = 1;
}
