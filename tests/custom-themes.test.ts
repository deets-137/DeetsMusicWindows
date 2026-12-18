import test from "node:test";
import assert from "node:assert/strict";
import { type CustomTheme, validTheme, saveTheme, readThemes, keepDraft } from "../src/custom-themes";
import { dropBadValues } from "../src/settings-check";

const saved: CustomTheme = {
  id: "custom-00000000-0000-4000-8000-000000000001",
  name: "Sunset Vinyl", skin:"press", base:"lilac", edits:{ title:"#334455" },
};

test("three changed items are discarded, four survive. A reset counts only if the saved value differs", () => {
  const edits = { title:"#445566", "font-body":"Spectral", "radius-panel":"8px" };
  assert.equal(keepDraft(saved,{...saved, edits}), false);
  assert.equal(keepDraft(saved,{...saved, edits, skin:"ocean"}), true);
  assert.equal(keepDraft(saved,{...saved, edits:{...edits, canvas:"#BADA55"}}), true);
  assert.equal(keepDraft(saved,{...saved, edits:{...edits, title:saved.edits.title}, skin:"ocean"}), false);
});

test("custom themes accept only known tokens and bounded values", () => {
  assert.ok(validTheme(saved));
  for (const [k,v] of [["background","url(x)"],["constructor","red"],["title","#XYZ123"],["font-body","url(x)"],["radius-panel","25px"]]) {
    assert.ok(!validTheme({...saved, edits:{ [k]:v }}));
  }
});

test("update by ID, copy independently, reject collisions and retain valid choices on reload", () => {
  saveTheme(saved);
  const copy: CustomTheme = {...saved,id:"custom-00000000-0000-4000-8000-000000000002"};
  assert.throws(() => saveTheme(copy));
  saveTheme({...copy,name:"Dawn"});
  saveTheme({...saved,skin:"cyber",edits:{title:"#FFFFFF"}});
  assert.equal(readThemes().length,2);
  assert.equal(readThemes().find(t=>t.id===copy.id)?.edits.title,"#334455");
  assert.equal(readThemes().find(t=>t.id===saved.id)?.skin,"cyber");
  const store = {theme:saved.id, dayTheme:copy.id, nightTheme:"custom-missing"};
  assert.deepEqual(dropBadValues(store,{}),["nightTheme"]);
});
