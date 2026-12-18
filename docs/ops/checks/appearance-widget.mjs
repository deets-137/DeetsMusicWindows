// node docs/ops/checks/appearance-widget.mjs
// node scripts/shots.mjs --second --list docs/ops/checks/appearance-widget.json
import { writeFileSync } from "node:fs";
import { watch } from "./sweep-helpers.mjs";

const pencil = "#appearance-open";
const open = { click: pencil, frames: 32, strip: true };
const pause = { wait: 550 };
const escape = { key: "Escape" };
const check = (name, probe, expect = true) => ({ name, probe, expect });
const panel = "document.querySelector('#appearance-panel')";
const shown = check("widget stays open", `!${panel}.hidden && !${panel}.querySelector('[role=menu]:not([hidden])')`);
const closed = check("closed", `${panel}.hidden && !${panel}.querySelector('[role=menu]:not([hidden])')`);
const previews = check("selected blocks match their menu rows", `['skin','theme'].every(k=>{
  const b=document.querySelector('#appearance-'+k);
  const row=document.querySelector('#appearance-'+k+'-list [aria-checked=true]');
  return row && (b.dataset.customTheme??b.dataset[k])===row.value && b.textContent.trim()===row.firstChild.textContent &&
    b.scrollWidth<=b.clientWidth && b.querySelector('svg').getBoundingClientRect().width>0 &&
    ['backgroundColor','color','fontFamily','fontSize','borderRadius','padding'].every(p=>getComputedStyle(b)[p]===getComputedStyle(row)[p]);
})`);
const shot = (id, steps, settings = {}, seconds = 5) => ({
  id, source: "dev", size: "max", kind: "clip", seconds,
  looks: [{ skin: "press", theme: "lilac" }],
  settings: { menuMode: "click", reduceMotion: false, ...settings },
  steps: [{ eval: "document.querySelector('#appearance-open[aria-expanded=true]')?.click()" }, pause, closed, ...steps, { eval: "document.querySelector('#appearance-open[aria-expanded=true],#pin-open[aria-expanded=true],#rewind-open[aria-expanded=true]')?.click()" }, pause, closed],
});
const shots = [
  shot("repeat", [
    { eval: `window.__wiggles=[]; window.__turn=e=>{
      if(e.animationName!=='appearance-write') return;
      if(e.type==='animationend'){__wiggles.at(-1).done=true;return}
      const w={min:0,max:0,done:false,steady:true}; __wiggles.push(w);
      const line=document.querySelector('.appearance-line');
      const ink=line.getScreenCTM();
      const tip=new DOMPoint(2.5,18.5).matrixTransform(ink);
      function sample(){
        const point=new DOMPoint(2.5,18.5).matrixTransform(e.target.getScreenCTM());
        w.steady &&= e.target.matches('.appearance-pencil') && line.getScreenCTM().toString()===ink.toString() && Math.hypot(point.x-tip.x,point.y-tip.y)<0.01;
        const m=new DOMMatrix(getComputedStyle(e.target).transform);
        const a=Math.round(Math.atan2(m.b,m.a)*1800/Math.PI)/10;
        w.min=Math.min(w.min,a); w.max=Math.max(w.max,a);
        if(!w.done && e.target.getAnimations().length) requestAnimationFrame(sample)
      }
      sample()
    }; for(const type of ['animationstart','animationend']) document.addEventListener(type,__turn)` },
    ...Array.from({length:4}, (_,i)=>[
      { click:pencil }, { wait:740 }, i%2 ? closed : shown,
    ]).flat(),
    { probe: "JSON.stringify(__wiggles)" },
    check("four complete turns with fixed tip and line", "__wiggles.length===4 && __wiggles.every(w=>w.done && w.steady && w.min<=-14.5 && w.max>=14.5)"),
    { eval: "for(const type of ['animationstart','animationend']) document.removeEventListener(type,__turn); delete window.__turn; delete window.__wiggles" },
  ]),
  shot("pencil", [
    { clearCache: true }, ...watch(["#appearance-open", "#appearance-panel", "#pin-open"], 3000),
    open, pause, shown,
    check("no jumps", "__mon.frames > 0 && ['flash','snap','teleport','jitter'].every(k=>!__mon[k].length)"),
    { click: pencil }, pause, closed,
    ...Array.from({ length: 5 }, () => [{ click: pencil }, { wait: 250 }]).flat(),
    pause, shown,
    check("at rest", "getComputedStyle(document.querySelector('.appearance-pencil')).transform === 'none'"),
  ]),
  shot("choices", [
    open, pause, previews, { click: "#appearance-theme" }, pause, { snap: "themes" },
    check("DM preview blocks", "['skin','theme'].every(k=>{const rows=[...document.querySelectorAll('#appearance-'+k+'-list .flyout__item')];return rows.length===document.querySelectorAll('[data-'+k+'-choice]').length && rows.length>=6 && rows.filter(r=>r.ariaChecked==='true').length===1 && rows.every(r=>{const dm=document.querySelector('[data-'+k+'-choice='+r.value+']');return (r.dataset.customTheme??r.dataset[k])===r.value && ['backgroundColor','color','fontFamily','borderRadius'].every(p=>getComputedStyle(dm)[p]===getComputedStyle(r)[p])})})"),
    { click: "#appearance-theme-list [value=black-yellow]" }, { wait: 1100 }, shown,
    { click: "#appearance-skin" }, pause, { snap: "skins" }, { click: "#appearance-skin-list [value=metal]" }, { wait: 1800 }, shown,
    previews, check("both picks visible", "['Metal','Black & Yellow'].every((v,i)=>document.querySelectorAll('.appearance-current')[i].textContent.trim()===v)"),
    { click: "#appearance-skin" }, pause, { click: "#appearance-skin-list [value=metal]" }, pause, shown,
    { click: "#pin-open" }, pause, closed,
  ], {}, 9),
  shot("keys", [
    { click: pencil }, pause, { key: "Tab" }, { key: "Enter" }, { key: "ArrowDown" },
    check("next skin", "document.activeElement.value==='ocean'"), escape, shown,
    check("focus returns", "document.activeElement.id==='appearance-skin'"),
    { key: "Tab" }, { key: "ArrowDown" }, { key: "ArrowDown" }, { key: "Enter" }, pause, shown,
    check("theme", "document.documentElement.dataset.theme==='green'"),
    escape, closed, check("back to pencil", "document.activeElement.id==='appearance-open'"),
    { click: pencil }, check("still", "!document.querySelector('#appearance-open svg').getAnimations({subtree:true}).length"),
    { eval: "window.__surface.set('midi')" }, pause, closed,
    check("hidden outside Max", "!document.querySelector('#appearance-open').offsetWidth"),
  ], { reduceMotion: true }),
  shot("hover", [
    { hover: ".drag-region" }, pause, { hover: pencil }, pause, { hover: "#appearance-theme" }, pause,
    check("theme list open", "!document.querySelector('#appearance-theme-list').hidden"),
    { hover: "#appearance-skin" }, pause,
    check("only one list", "document.querySelectorAll('.appearance-fields [role=menu]:not([hidden])').length===1"),
    { hover: "#rewind-open" }, pause, closed,
  ], { menuMode: "hover" }),
  {
    id: "max-fit", source: "dev", size: "max", kind: "still",
    looks: ["press", "metal", "ocean", "cyber", "happy", "glass"].map(skin => ({ skin, theme: "black-yellow" })),
    settings: { menuMode: "click", surfaceAutoFlip: false, sizeMax: "1100x950" },
    steps: [
      { click: pencil }, pause, previews, { click: "#appearance-theme" }, pause,
      check("fits", "['#appearance-panel','#appearance-theme-list','#appearance-open','#pin-open'].every(s=>{const r=document.querySelector(s).getBoundingClientRect();return r.width>0 && r.left>=0 && r.right<=innerWidth && r.bottom<=innerHeight})"),
      check("window controls", "innerWidth===1100 && document.querySelector('.lights').getBoundingClientRect().right<=innerWidth && document.querySelector('#compass-open').offsetWidth>0"),
      escape, escape, pause, closed,
    ],
  },
];
writeFileSync(new URL("appearance-widget.json", import.meta.url), JSON.stringify({ shots }, null, 2) + "\n");
