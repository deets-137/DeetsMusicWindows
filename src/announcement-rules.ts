type Proof = { signer?: string; signature: string; revision: number };
export type Announcement = Proof & { id: string; text: string; created: number; expires: number | null; toast: boolean };
export type Publishers = { revision:number; keys:string[]; retained:[string,string][]; signature:string };
export type Donation = Proof & { dollars: number };
// Pin only a public key obtained from the owner's browser. Never read it from the feed.
export const NEWS_PUBLIC_KEY = "BPWCtxvwC9f8Y4C99efeX+5RXzFZeqdZ4DJn6AnWBNJpwYhbaKq6nyHjvohTxdMIuy7w74VPrHC6cvD9OSswmU4=";
export const FIXTURE_PUBLIC_KEY = "BBGpgUAW8yqOAUEuwug75DaWL0CFPkzFEYe9mxgcl5PD/4fgaTscEPzd4SbnwaXzfAhIF+7ur5e2o+g0rCloe+A=";
async function verify(key:string, sig:string, fields:unknown[]): Promise<boolean> {
  if (!key || key.length !== 88 || typeof sig !== "string" || sig.length !== 88) return false;
  try {
    const bytes = (s:string) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
    const imported = await crypto.subtle.importKey("raw",bytes(key),{name:"ECDSA",namedCurve:"P-256"},false,["verify"]);
    return await crypto.subtle.verify({name:"ECDSA",hash:"SHA-256"},imported,bytes(sig),new TextEncoder().encode(JSON.stringify(fields)));
  } catch { return false; }
}

const revisions = new Map<string,number>();
function acceptRevision(slot:string, rev:number): boolean {
  if (!Number.isSafeInteger(rev) || rev < 1) return false;
  let last = revisions.get(slot) ?? 0;
  try { last = Math.max(last, Number(localStorage.getItem(slot)) || 0); } catch { /* session only */ }
  if (last > rev) return false;
  if (last < rev) {
    revisions.set(slot,rev);
    try { localStorage.setItem(slot,String(rev)); } catch { /* session only */ }
  }
  return true;
}

async function trusted(root:string, list?:Publishers) {
  if (!root || !list || !Array.isArray(list.keys) || !Array.isArray(list.retained)) return undefined;
  if (!await verify(root,list.signature,["deetsmusic.publishers.v1",list.revision,list.keys,list.retained])) return undefined;
  return acceptRevision("deets.publisher."+root,list.revision) ? list : undefined;
}

function authorized(root:string, list:Publishers|undefined, item:Proof) {
  const key = item.signer ?? root;
  return key === root || list?.keys.includes(key) || list?.retained.some(([k,s])=>k===key && s===item.signature);
}

export async function verifiedDonation(d:Donation | undefined, root:string, publishers?:Publishers): Promise<number|null> {
  const list = await trusted(root,publishers);
  if (!root || !d || !Number.isSafeInteger(d.dollars) || d.dollars<0 || d.dollars>10000000 || !authorized(root,list,d)) return null;
  if (!await verify(d.signer ?? root,d.signature,["deetsmusic.donation.v1",d.revision,d.dollars])) return null;
  return acceptRevision("deets.donation."+root,d.revision) ? d.dollars : null;
}

export async function verifiedNews(raw: unknown, now: number, pinned: string, publishers?: Publishers): Promise<Announcement[]> {
  if (!pinned || !Array.isArray(raw)) return [];
  const list = await trusted(pinned,publishers);
  const out: Announcement[] = [];
  for (const a of currentNews(raw, now)) {
    if (!Number.isSafeInteger(a.revision) || a.revision < 1 || typeof a.signature !== "string" || a.signature.length !== 88) continue;
    const fields = ["deetsmusic.announcement.v1",a.id,a.created,a.revision,false,a.text,a.toast,a.expires];
    if (authorized(pinned,list,a) && await verify(a.signer ?? pinned,a.signature,fields)
        && acceptRevision("deets.news."+pinned+"."+a.id,a.revision)) out.push(a);
  }
  return out;
}
export function currentNews(raw: unknown, now: number): Announcement[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(a => a && typeof a.id === "string" && /^[0-9a-f-]{36}$/.test(a.id) &&
    typeof a.text === "string" && a.text.trim() && a.text.length <= 500 &&
    Number.isSafeInteger(a.created) && a.created > 0 && a.created < 8640000000000000 &&
    (a.expires === null || (Number.isSafeInteger(a.expires) && a.expires > now)) &&
    typeof a.toast === "boolean").sort((a,b) => b.created - a.created);
}
