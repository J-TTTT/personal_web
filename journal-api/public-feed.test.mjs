import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";

const source = readFileSync(new URL("../notebook/public-feed.js",import.meta.url),"utf8");
const tick = () => new Promise(resolve=>setImmediate(resolve));
const profile = name => ({sections:{profile:{name,brand:"Space",intro:"Hi",label:"Profile"}}});
const article = {id:"post-1-2-3",title:"Post",period:"2026-12-13",tag:"",detail:"Text"};
const data = value => new Response(JSON.stringify(value));

function fixture({saved={},bundled,origin="https://tangjh-jt.cv",blocked=false,late}={}) {
  const requests=[], timers=new Map(), handlers={};
  const store=new Map(Object.entries(saved));
  const path=url=>new URL(url).pathname.split("/").pop();
  const bucket={
    async match(url) {
      if (late) return typeof late==="function" ? late(path(url)) : late;
      if (store.has(path(url))) return data(store.get(path(url)));
    },
    async put(url,response) {store.set(path(url),await response.json());},
    async keys() {return [];}
  };
  const events={addEventListener(type,fn){handlers[type]=fn;}};
  const context={
    window:{...events},document:{...events,hidden:false,querySelectorAll:()=>[],getElementById:()=>({textContent:JSON.stringify(bundled)})},
    location:{origin}, Response,URL,AbortController,
    AtlasContent:{sections:{profile:{kind:""},projects:{kind:"project"}}},
    caches:{open(){if(blocked) throw Error("Storage disabled");return bucket;}},
    setTimeout(fn,ms){timers.set(fn,ms);return fn;},
    clearTimeout(fn){timers.delete(fn);},
    fetch(url,options) {
      assert.equal(options.credentials,"omit");
      requests.push(path(url));
      return context.respond(path(url));
    },
    respond:async()=>{throw Error("Offline");}
  };
  runInNewContext(source,context);
  return {app:context.window.AtlasPublic,store,requests,timers,handlers,context};
}

test("A failed load keeps both public snapshots and retries without reloading",async()=>{
  const f=fixture({saved:{site:profile("Earlier"),posts:{posts:[article]}}});
  f.app.refresh();
  await tick();
  assert.equal(f.app.site.value.profile.name,"Earlier");
  assert.equal(f.app.journal.value[0].detail,"Text");
  assert.deepEqual([...f.timers.values()],[1500,1500]);
  f.context.respond=async path=>data(path==="site"?profile("New"):{posts:[]});
  await Promise.all([...f.timers.keys()].map(retry=>retry()));
  await tick();
  assert.equal(f.app.site.value.profile.name,"New");
  assert.equal(f.app.journal.value.length,0);
  assert.equal(f.store.get("posts").posts.length,0);
  assert.equal(f.store.get("site").sections.profile.name,"New");
  assert.equal(f.timers.size,0);
  assert.deepEqual(f.requests.sort(),["posts","posts","site","site"]);
});

test("Never replace public snapshots with private, malformed, or failed responses",async()=>{
  const f=fixture({saved:{site:profile("Saved"),posts:{posts:[article]}}});
  f.context.respond=async path=>data(path==="site"?{sections:{profile:{name:"invalid"}}}:{owner:true,posts:[],drafts:[article]});
  f.app.refresh();
  await tick();
  assert.equal(f.app.journal.value.length,1);
  assert.equal(f.app.site.value.profile.name,"Saved");
  assert.equal(f.store.get("posts").drafts,undefined);
  f.context.respond=async()=>new Response("Busy",{status:503});
  for(let i=0;i<8;i++) await f.app.site.refresh();
  assert.ok(Math.max(...f.timers.values())<=30000);
  assert.equal(f.store.get("site").sections.profile.name,"Saved");
  f.context.respond=async path=>data(path==="site"?{sections:{}}:{posts:[]});
  f.handlers.online();
  await tick();
  assert.equal(Object.keys(f.app.site.value).length,0);
  assert.equal(f.app.journal.value.length,0);
  assert.equal(f.timers.size,0);
});

test("A late cache read cannot undo a success, parallel refreshes coalesce",async()=>{
  let resolve;
  const late=new Promise(done=>{resolve=done;});
  const f=fixture({late});
  f.context.respond=async()=>data(profile("Current"));
  await Promise.all([f.app.site.refresh(),f.app.site.refresh()]);
  resolve(data(profile("Old")));
  await tick();
  assert.equal(f.app.site.value.profile.name,"Current");
  assert.deepEqual(f.requests,["site"]);
});

test("No sample fallback or cache dependency, no public feed on the private desk",async()=>{
  const f=fixture({blocked:true});
  await f.app.site.refresh();
  assert.equal(f.app.site.value,null);
  f.context.respond=async()=>data(profile("Online"));
  await f.app.site.refresh();
  assert.equal(f.app.site.value.profile.name,"Online");
  const desk=fixture({origin:"https://tangjh-field-journal.561809993.workers.dev"});
  assert.equal(desk.app,undefined);
  assert.deepEqual(desk.requests,[]);
});

test("First paint has public content even without storage and before any request",async()=>{
  const bundled={revision:8,...profile("Published"),posts:[article]};
  const f=fixture({bundled,blocked:true});
  assert.equal(f.app.site.value.profile.name,"Published");
  assert.equal(f.app.journal.value[0].title,"Post");
  assert.equal(f.requests.length,0);
  f.app.refresh();
  await tick();
  assert.equal(f.app.site.value.profile.name,"Published");
  assert.equal(f.app.journal.value[0].detail,"Text");
  assert.equal(fixture({bundled:{...bundled,drafts:[]}}).app.site.value,null);
});

test("A stale cache or backend cannot replace a newer publication or resurrect withdrawals",async()=>{
  const bundled={revision:7,...profile("Build"),posts:[]};
  const f=fixture({bundled,saved:{site:profile("Old"),posts:{posts:[article]}}});
  await tick();
  assert.equal(f.app.site.value.profile.name,"Build");
  assert.equal(f.app.journal.value.length,0);
  const live=(doc,n)=>new Response(JSON.stringify(doc),{headers:{"X-Atlas-Revision":String(n)}});
  const cached=fixture({bundled:{...bundled,posts:[article]},late:key=>key==="posts"?live({posts:[]},9):null});
  await tick();
  assert.equal(cached.app.journal.value.length,0);
  cached.context.respond=()=>live({posts:[article]},8);
  await cached.app.journal.refresh();
  assert.equal(cached.app.journal.value.length,0);
  cached.context.respond=()=>live({posts:[article]},10);
  await cached.app.journal.refresh();
  assert.equal(cached.app.journal.value.length,1);
});

test("Education matches original dates, labels early scholarships and respects explicit assignments",()=>{
  const window={FIELDNOTES_FILE:{}};
  runInNewContext(readFileSync(new URL("../notebook/sections.js",import.meta.url),"utf8"),{window});
  const {groupEducation}=window.AtlasContent;
  const school={id:"college",kind:"education",period:"2001.09 — 2005.06"};
  const earlier={id:"secondary",kind:"education",period:"1998.09 — 2001.06"};
  const first={kind:"honor",period:"2001.07",periodEn:"Jul 2001",title:"Scholarship"};
  const entries=[school,first,{kind:"honor",period:"2002 — 2004"},{kind:"honor",period:""}];
  const grouped=groupEducation(entries);
  assert.equal(grouped.entries.length,1);
  assert.equal(grouped.entries[0].honors.length,2);
  assert.equal(grouped.entries[0].honors[0].beforeEnrollment,true);
  assert.equal(grouped.entries[0].honors[1].beforeEnrollment,false);
  assert.equal(grouped.unplaced.length,1);
  assert.equal(school.honors,undefined);
  const linked={...first,educationId:"secondary"};
  const moved=groupEducation([school,earlier,linked]);
  assert.equal(moved.entries[0].honors.length,0);
  assert.equal(moved.entries[1].honors[0].beforeEnrollment,false);
  assert.equal(groupEducation([school,linked]).entries[0].honors.length,0);
  assert.equal(groupEducation([school,{...school,id:"duplicate"},first]).unplaced.length,1);
});
