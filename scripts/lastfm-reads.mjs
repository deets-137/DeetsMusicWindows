// Sign only. This prints the D1 command for the owner and never contacts the worker.
// --fixture exercises the same signer with a disposable test key and no credentials.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const mode = process.argv[2];
if (!["on", "off", "--fixture"].includes(mode) || process.argv.length !== 3) {
  console.error("Usage: npm run lastfm:reads -- on|off|--fixture");
  process.exit(1);
}
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const fixture = mode === "--fixture";
const dir = mkdtempSync(join(tmpdir(), "deets-lfm-"));
const cli = join(root, "node_modules", "@tauri-apps", "cli", "tauri.js");
const opts = { windowsHide: true, stdio: ["ignore", "ignore", "inherit"] };
try {
  const key = fixture ? join(dir, "test.key") : process.env.DEETSMUSIC_UPDATER_KEY ||
    join(homedir(), "Documents", "Deets' Secrets", "deetsmusic-updater.key");
  if (fixture) execFileSync(process.execPath, [cli, "signer", "generate", "--ci", "-w", key, "-p", "fixture"], opts);
  const password = fixture ? "fixture" : execFileSync("powershell.exe",
    ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File", join(root, "scripts", "cred-read.ps1"), "-Target", "DeetsMusicUpdaterKey"],
    { windowsHide: true, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });
  const payload = JSON.stringify({ deetsmusicLastfmReads: mode !== "off", revision: fixture ? 1 : Date.now() });
  const file = join(dir, "reads.json");
  writeFileSync(file, payload);
  const env = { ...process.env, TAURI_SIGNING_PRIVATE_KEY_PASSWORD: password };
  delete env.TAURI_SIGNING_PRIVATE_KEY;
  delete env.TAURI_SIGNING_PRIVATE_KEY_PATH;
  execFileSync(process.execPath, [cli, "signer", "sign", "-f", key, file], { ...opts, env });
  const sig = readFileSync(file + ".sig", "utf8").trim();
  if (fixture) {
    console.log(JSON.stringify({ pub: readFileSync(key + ".pub", "utf8").trim(), payload, sig }));
  } else {
    // Hex avoids shell quoting of nested JSON in PowerShell.
    const hex = Buffer.from(JSON.stringify({ payload, sig })).toString("hex");
    console.log("Signed only. To publish in ../DeetsSupport after review:", payload);
    console.log(`npx wrangler d1 execute deets-support --remote --command "INSERT OR REPLACE INTO config (app,key,value) VALUES ('deetsmusic','lastfmReads',CAST(X'${hex}' AS TEXT))"`);
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
