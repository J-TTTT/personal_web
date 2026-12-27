import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";

const window={};
runInNewContext(readFileSync(new URL("../surface.js",import.meta.url),"utf8"),{window});
runInNewContext(readFileSync(new URL("../notebook/section-map.js",import.meta.url),"utf8"),{
  window,PlanetSurface:window.PlanetSurface
});
const {paginate,related}=window.SectionMap;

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
