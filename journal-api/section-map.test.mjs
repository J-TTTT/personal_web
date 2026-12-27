import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";

const window={};
runInNewContext(readFileSync(new URL("../surface.js",import.meta.url),"utf8"),{window});
runInNewContext(readFileSync(new URL("../notebook/map-figures.js",import.meta.url),"utf8"),{window});
runInNewContext(readFileSync(new URL("../notebook/section-map.js",import.meta.url),"utf8"),{
  window,PlanetSurface:window.PlanetSurface,MapFigures:window.MapFigures
});
const {paginate,related,diagram}=window.SectionMap;

test("Section map pages follow project groups, including new entries and long archives",()=>{
  const entries=Array.from({length:18},(_,i)=>({id:"p"+i,group:i%4?"earlier":"selected"}));
  delete entries[0].group;
  const pages=paginate(entries,{id:"projects",type:"ringed"});
  assert.deepEqual(Array.from(pages,s=>s.page.length),[5,6,6,1]);
  assert.deepEqual(Array.from(pages,s=>s.label),["mapFeatured","mapEarlier","mapEarlier","mapEarlier"]);
  const seen=new Set();
  for (const {page} of pages) {
    assert.equal(new Set(page.map(p=>p.type)).size,page.length);
    for (const {entry,index} of page) {
      assert.equal(entries[index],entry);
      seen.add(index);
    }
  }
  assert.equal(seen.size,entries.length);
});

test("Research filtering retains list numbers and uses different planets for the same track",()=>{
  const sector={id:"research",type:"gas"};
  const rows=["vision","embodied","embodied","ai"].map(track=>({track}));
  const [{page}]=paginate(rows,sector,"embodied");
  assert.deepEqual(Array.from(page,p=>p.index),[1,2]);
  assert.notEqual(page[0].type,page[1].type);
  assert.equal(paginate(rows,sector,"neuro").length,0);
});

test("Project illustrations follow the record across both map groups and direct links",()=>{
  const labels=[
    ["世界模型","World models","world"],["图书馆机器人","Library robots","library"],
    ["目标检测","Object detection","vision"],["拓扑结构","Topology decomposition","topology"],
    ["硬件安全","Hardware security","hardware"],["智能机器人","Intelligent robot design","robot"],
    ["五级 MIPS","Five-stage MIPS processor","pipeline"],
    ["电子系统设计","Electronic systems design","electronics"],["创意挑战赛","Innovation challenge","ideation"]
  ];
  const sector={id:"projects",type:"ringed"};
  for (const lang of ["zh-Hans","en"]) {
    const entries=labels.map(([zh,en,expected],i)=>({
      kind:"project",id:String(i),title:lang==="en"?en:zh,expected,
      track:i===1?"embodied":"",group:i<3?"selected":"earlier"
    })).reverse();
    const pages=paginate(entries,sector);
    assert.equal(pages.length,2);
    const unique=new Set();
    for (const {page} of pages) for (const {entry,type} of page) {
      const {kind,svg}=diagram(entry,type,lang);
      assert.equal(kind,entry.expected);
      assert.match(svg,/<path /);
      assert.doesNotMatch(svg,/NaN|undefined|Infinity/);
      unique.add(svg.replaceAll(/diagram-\d+|#[\da-f]{6}/gi,""));
    }
    assert.equal(unique.size,labels.length);
  }
  assert.equal(diagram({kind:"project",title:"Unclassified"},"earth","en"),null);
});

test("Research cards and previews share the correct illustration with independent SVG definitions",()=>{
  const entries=[
    ["Computer vision","vision","vision"],["具身智能","embodied","library"],
    ["机器人智能体","embodied","agents"],["World models","ai","world"],["AI for Science","neuro","alignment"]
  ].map(([title,track,expected])=>({kind:"topic",title,track,expected}));
  const ids=new Set();
  for (const track of ["","embodied"]) {
    const [{page}]=paginate(entries,{id:"research",type:"gas"},track);
    for (const {entry,type} of page) {
      const card=diagram(entry,type,"zh-Hans"),preview=diagram(entry,type,"zh-Hans");
      assert.equal(card.kind,entry.expected);
      const normalize=svg=>svg.replaceAll(/diagram-\d+/g,"diagram");
      assert.equal(normalize(card.svg),normalize(preview.svg));
      for (const {svg} of [card,preview]) {
        const own=new Set(Array.from(svg.matchAll(/id="([^"]+)"/g),m=>m[1]));
        assert.ok(own.size>0);
        for (const id of own) {
          assert.ok(!ids.has(id));
          ids.add(id);
        }
        for (const [,id] of svg.matchAll(/url\(#([^)]+)\)/g)) assert.ok(own.has(id));
      }
    }
  }
  assert.equal(diagram({kind:"topic",title:"New topic"},"earth","en"),null);
});

test("Related entries must exist in the current public feed and have an unambiguous match",()=>{
  const topic={kind:"topic",title:"Computer vision"};
  const matching={kind:"project",title:"Object detection on a boat"};
  const unrelated={kind:"project",title:"Remotely operated vehicle"};
  const lookup=rows=>id=>id==="projects"?rows:[];
  assert.equal(related(topic,lookup([unrelated,matching])).entry,matching);
  assert.equal(related(topic,lookup([matching,unrelated])).entry,matching);
  assert.equal(related(topic,lookup([])),undefined);
  assert.equal(related(topic,lookup([unrelated])),undefined);
  assert.equal(related(topic,lookup([matching,{...matching,title:"Object detection on land"}])),undefined);
  assert.equal(related(topic,lookup([{...matching,group:"earlier"}])),undefined);
});

test("School links use an explicitly mentioned thesis, not the first publication",()=>{
  const thesis={kind:"study",title:"Tides in spring",category:"thesis"};
  const school={kind:"education",detail:"Thesis: Tides in spring"};
  assert.equal(related(school,()=>[{...thesis,category:"publication"}]),undefined);
  assert.equal(related(school,()=>[thesis]).entry,thesis);
  assert.equal(related({...school,detail:""},()=>[thesis]),undefined);
});
