import { test } from "node:test";
import assert from "node:assert/strict";
import { verifiedNews, verifiedDonation, FIXTURE_PUBLIC_KEY, type Publishers } from "../src/announcement-rules.ts";
import { activityFields, activitySent, noteNews, resetActivity } from "../src/usage-activity.ts";
import { listenDay, type UsageState } from "../src/usage-rules.ts";

const item = {id:"00000000-0000-0000-0000-000000000001",created:1750000000000,revision:1,
  text:"<b>Update</b> · Last.fm is back online.",toast:true,expires:null,
  signature:"xxhSZqVB8Cb1nZR6iaPN0DRrDw//f3vLcRgYBR3qmmC2tjGfrTAUktUuIJWSJWahZtstfM9nFRB6j8Id5CbtVA=="};

test("announcement verification covers the message, ID, date, toast, expiry and revision", async () => {
  assert.deepEqual(await verifiedNews([item], Date.now(), ""), []);
  const altered = [{text:"other"},{toast:false},{expires:Date.now()+5000},{revision:2},
    {created:item.created+1},{id:item.id.replace("1","2")},{signature:""},{signature:"!".repeat(88)}];
  assert.deepEqual(await verifiedNews([...altered.map(change => ({...item, ...change})),item],Date.now(),FIXTURE_PUBLIC_KEY),[item]);
});

test("a signed message disappears at expiry", async () => {
  const keys = await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"P-256"},false,["sign","verify"]);
  const key = Buffer.from(await crypto.subtle.exportKey("raw",keys.publicKey)).toString("base64");
  const expires = item.created+100;
  const bytes = new TextEncoder().encode(JSON.stringify(["deetsmusic.announcement.v1",item.id,item.created,1,false,item.text,true,expires]));
  const signature = Buffer.from(await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},keys.privateKey,bytes)).toString("base64");
  const message = {...item,expires,signature};
  assert.deepEqual(await verifiedNews([message],expires-1,key),[message]);
  assert.deepEqual(await verifiedNews([message],expires,key),[]);
});

test("a report retry cannot discard a later View click or count a display twice", () => {
  resetActivity();
  const day = "2026-12-14", next = "2026-12-15";
  noteNews(item.id,"shown");
  noteNews(item.id,"shown");
  const first = activityFields({},null,day,[],true);
  assert.deepEqual(first.news,["shown."+item.id]);
  noteNews(item.id,"opened");
  assert.deepEqual(activityFields({},null,day,[],true),first);
  const state: UsageState = {day};
  activitySent({...first,day},state);
  noteNews(item.id,"shown");
  const second = activityFields(state,day,next,[],true);
  assert.deepEqual(second.news,["opened."+item.id]);
  assert.equal(second.cohort,day);
  activitySent({...second,day:next,uses:{day,n:{"panel.quick":1}}},state);
  const third = activityFields(state,next,"2026-12-16",["panel.quick"],false);
  assert.equal(third.cohort,undefined);
  assert.deepEqual(third.activity?.repeated,["panel.quick"]);
  assert.deepEqual(activityFields(state,"2026-12-21","2026-12-22",["panel.quick"],false).activity?.repeated,[]);
});

test("no listening reconstruction across consent gaps and no old install in a new cohort", () => {
  const state = {day:"2026-12-14",excludedThrough:"2026-12-16"};
  assert.equal(listenDay(state,new Date("2026-12-17")),null);
  assert.equal(activityFields(state,null,"2026-12-17",[],false).cohort,undefined);
  assert.equal(listenDay({...state,day:"2026-12-17"},new Date("2026-12-18")),"2026-12-17");
});

test("one approved browser signs both types. A revoked browser cannot sign new content or replay its directory", async () => {
  const browser = async () => {
    const pair = await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"P-256"},false,["sign","verify"]);
    const key = Buffer.from(await crypto.subtle.exportKey("raw",pair.publicKey)).toString("base64");
    const sign = async (fields:unknown[]) => Buffer.from(await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},
      pair.privateKey,new TextEncoder().encode(JSON.stringify(fields)))).toString("base64");
    return {key,sign};
  };
  const root = await browser(), laptop = await browser();
  const list = async (revision:number, keys:string[], retained:Publishers["retained"]):Promise<Publishers> =>
    ({revision,keys,retained,signature:await root.sign(["deetsmusic.publishers.v1",revision,keys,retained])});
  const approved = await list(1,[laptop.key],[]);
  const total = {signer:laptop.key,revision:1,dollars:75,signature:await laptop.sign(["deetsmusic.donation.v1",1,75])};
  const msg = {...item,signer:laptop.key,signature:await laptop.sign(
    ["deetsmusic.announcement.v1",item.id,item.created,1,false,item.text,true,null])};
  assert.equal(await verifiedDonation(total,root.key),null);
  assert.equal(await verifiedDonation(total,root.key,approved),75);
  assert.equal(await verifiedDonation({...total,dollars:0},root.key,approved),null);
  assert.equal(await verifiedDonation({...total,signature:msg.signature},root.key,approved),null);
  assert.deepEqual(await verifiedNews([msg],Date.now(),root.key,approved),[msg]);
  const revoked = await list(2,[],[[laptop.key,total.signature],[laptop.key,msg.signature]]);
  assert.equal(await verifiedDonation(total,root.key,revoked),75);
  assert.deepEqual(await verifiedNews([msg],Date.now(),root.key,revoked),[msg]);
  const altered = {...total,dollars:85,revision:2,signature:await laptop.sign(["deetsmusic.donation.v1",2,85])};
  for (const directory of [revoked,approved,{...revoked,keys:[laptop.key]}])
    assert.equal(await verifiedDonation(altered,root.key,directory),null);
  assert.equal(await verifiedDonation({...altered,signer:root.key,signature:await root.sign(["deetsmusic.donation.v1",2,85])},root.key,revoked),85);
  assert.equal(await verifiedDonation(total,root.key,revoked),null);
});
