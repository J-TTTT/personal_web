// Run with Node 24: node --test journal-api/worker.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { JournalStore } from "./worker.mjs";

const origin = "https://tangjh-field-journal.561809993.workers.dev";
const path = origin+"/api/journal/";
const note = {id:"post-1-2-3",title:"观测",tag:"星轨",detail:"草稿",period:"2026-12-13"};
function fixture() {
  const db = new DatabaseSync(":memory:");
  const instance = new JournalStore({storage:{
    sql:{exec(query,...args) {
      if (query.trim().startsWith('CREATE TABLE')) return db.exec(query);
      const rows=db.prepare(query).all(...args);
      return {toArray:()=>rows};
    }},
    transactionSync(cb) {
      db.exec("BEGIN");
      try { const result=cb(); db.exec("COMMIT"); return result; }
      catch(error) { db.exec("ROLLBACK"); throw error; }
    }
  }});
  const send = (op,cookie="",body,source=origin) => instance.fetch(new Request(path+op,{
    method:body ? "POST" : "GET",
    headers:{Cookie:cookie, Origin:source, "Content-Type":"application/json"},
    body:body && JSON.stringify(body)
  }));
  return {db,send,instance};
}
const extract = (res,name) => res.headers.getSetCookie().find(x=>x.startsWith(name+"=")).split(";")[0];
const flowCookie = res => extract(res,"__Host-journal-flow");

test("Private GitHub app registration, owner-only login and editorial lifecycle",async t=>{
  const {db,send}=fixture();
  t.after(()=>db.close());
  let who=19;
  const github=t.mock.method(globalThis,"fetch",async (url,options)=>{
    if(url.startsWith("https://api.github.com/app-manifests/"))return Response.json({owner:{id:who},client_id:"app-id",client_secret:"private"});
    if(url==="https://github.com/login/oauth/access_token"){
      assert.equal(options.body.get("client_secret"),"private");
      assert.equal(options.body.get("code_verifier").length,43);
      return Response.json({access_token:"test-only"});
    }
    assert.equal(url,"https://api.github.com/user");
    assert.equal(options.headers.Authorization,"Bearer test-only");
    return Response.json({id:who,login:"J-TTTT"});
  });
  const install=async()=>{
    const start=await send("setup");
    const page=await start.text();
    const manifest=JSON.parse(page.match(/name="manifest" value='([^']+)'/)[1]);
    assert.ok(manifest.url);
    assert.equal(manifest.hook_attributes.url,path+'events');
    assert.equal(manifest.hook_attributes.active,false);
    assert.deepEqual(manifest.default_permissions,{});
    const state=page.match(/apps\/new\?state=([\w-]+)/)[1];
    return send("registered?state="+state+"&code=setup",flowCookie(start));
  };
  const login=async start=>{
    const auth=new URL(start.headers.get("Location"));
    assert.equal(auth.searchParams.get("code_challenge_method"),"S256");
    const state=auth.searchParams.get("state");
    return send("callback?state="+state+"&code=login",flowCookie(start));
  };
  const status=async(op,code,cookie="",body,source)=>assert.equal((await send(op,cookie,body,source)).status,code,op);
  const publicPosts=async()=> (await (await send("posts")).json()).posts;
  assert.match((await install()).headers.get("location"),/denied/);
  assert.equal(db.prepare("SELECT count(*) AS n FROM auth").get().n,0);
  who=98725770;
  const first=await install();
  assert.doesNotMatch(first.headers.get("location"),/private/);
  assert.match((await send("callback?code=wrong&state=wrong",flowCookie(first))).headers.get("location"),/cancelled/);
  assert.equal(github.mock.callCount(),2);
  who=19;
  assert.match((await login(first)).headers.get("location"),/denied/);
  assert.equal(db.prepare("SELECT count(*) AS n FROM sessions").get().n,0);
  who=98725770;
  const ok=await login(await send("login"));
  const owner=extract(ok,"__Host-journal");
  assert.match(ok.headers.get("set-cookie"),/Secure; HttpOnly; SameSite=Lax/);
  await status("desk",303);
  await status("desk",200,owner);
  assert.equal((await send("posts")).headers.get("access-control-allow-origin"),"https://tangjh-jt.cv");
  assert.equal((await send("me",owner)).headers.has("access-control-allow-origin"),false);
  const me=async()=> (await (await send("me",owner)).json());
  for(const op of ["draft","publish","withdraw","drop","import"]) await status(op,401,"__Host-journal=forged",{revision:0,item:note});
  await status("publish",403,owner,{revision:0,item:note},"https://other.example");
  await status("draft",200,owner,{revision:0,item:note});
  assert.deepEqual((await me()).drafts,[note]);
  assert.deepEqual(await publicPosts(),[]);
  const guest=await send("me");
  assert.match(guest.headers.get("cache-control"),/no-store/);
  assert.deepEqual(await guest.json(),{owner:false});
  await status("publish",409,owner,{revision:0,item:note});
  await status("publish",400,owner,{revision:1,item:{...note,title:""}});
  const live={...note,detail:"公开内容"};
  await status("publish",200,owner,{revision:1,item:{...live,draft:"secret"}});
  assert.deepEqual(await publicPosts(),[live]);
  assert.deepEqual((await me()).drafts,[]);
  await status("draft",200,owner,{revision:2,item:note});
  assert.deepEqual(await publicPosts(),[live]);
  await status("publish",200,owner,{revision:3,item:note});
  assert.deepEqual(await publicPosts(),[note]);
  await status("withdraw",200,owner,{revision:4,id:note.id});
  assert.deepEqual(await publicPosts(),[]);
  assert.deepEqual((await me()).drafts,[note]);
  await status("drop",200,owner,{revision:5,id:note.id});
  await status("import",200,owner,{revision:6,items:[note]});
  assert.deepEqual(await publicPosts(),[]);
  await status("logout",200,owner,{});
  assert.deepEqual(await me(),{owner:false});
  await status("draft",401,owner,{revision:7,item:note});
  const another=extract(await login(await send('login')),"__Host-journal");
  assert.deepEqual((await (await send("me",another)).json()).drafts,[note]);
  db.exec("UPDATE sessions SET expires=0");
  await status("publish",401,another,{revision:7,item:note});
});

test("Registration can resume in the same tab after a temporary failure without leaking credentials",async t=>{
  const {db,send}=fixture();
  t.after(()=>db.close());
  let recover=false;
  t.mock.method(globalThis,"fetch",async (url,options)=>{
    assert.equal(options.method,'POST');
    assert.equal(options.redirect,'manual');
    assert.equal(options.headers.Accept,'application/vnd.github+json');
    assert.equal(options.body,'');
    if(!recover)return new Response("private upstream detail",{status:403,headers:{"x-ratelimit-remaining":"0"}});
    return Response.json({owner:{id:98725770},client_id:"app-id",client_secret:"private"});
  });
  const start=await send("setup");
  assert.match(start.headers.get("set-cookie"),/Max-Age=3600/);
  const state=(await start.text()).match(/apps\/new\?state=([\w-]+)/)[1];
  const retry=()=>send("registered?state="+state+"&code=fixture-code",flowCookie(start));
  const failure=await retry();
  assert.equal(failure.status,503);
  assert.equal(failure.headers.get("referrer-policy"),"no-referrer");
  assert.equal(failure.headers.has("set-cookie"),false);
  const page=await failure.text();
  assert.match(page,/HTTP 403/);
  assert.match(page,/限制了请求频率/);
  assert.doesNotMatch(page,/fixture-code|private upstream detail/);
  assert.equal(db.prepare("SELECT count(*) AS n FROM auth").get().n,0);
  recover=true;
  assert.match((await retry()).headers.get("location"),/^https:\/\/github\.com\/login\/oauth\/authorize\?/);
  assert.equal((await retry()).headers.get("location"),"/api/journal/login");
  assert.equal((await send("setup")).status,401);
});

test("Build queue ignores drafts, retries errors, follows run status and keeps a newer edit",async t=>{
  const {db,instance,send}=fixture();
  t.after(()=>db.close());
  const {generateKeyPairSync}=await import("node:crypto");
  const pem=generateKeyPairSync("rsa",{modulusLength:2048}).privateKey.export({type:"pkcs1",format:"pem"});
  db.prepare("INSERT INTO auth VALUES ('pages',?)").run(JSON.stringify({id:"app",pem}));
  const hash=Buffer.from(await crypto.subtle.digest("SHA-256",new TextEncoder().encode("test"))).toString("base64url");
  db.prepare("INSERT INTO sessions VALUES (?,?)").run(hash,Math.floor(Date.now()/1000)+600);
  db.exec("UPDATE publication SET enabled=1,completed=1");
  const cookie="__Host-journal=test";
  const delays=[];
  instance.storage.setAlarm=async time=>delays.push(time-Date.now());
  let action="fail",dispatches=0;
  t.mock.method(globalThis,"fetch",async url=>{
    if (url.endsWith("/installation")) return Response.json({
      id:12,account:{id:98725770},repository_selection:"selected",permissions:{actions:"write"}
    });
    if (url.endsWith("/access_tokens")) return Response.json({token:"temp"});
    if (url.endsWith("/runs/234")) return Response.json({status:"completed",conclusion:action});
    assert.ok(url.endsWith("/workflows/pages.yml/dispatches"));
    dispatches++;
    if (action==="fail") return new Response(null,{status:503});
    if (action==="edit") await send("withdraw",cookie,{revision:2,id:note.id});
    return Response.json({workflow_run_id:234});
  });
  await send("draft",cookie,{revision:0,item:note});
  assert.equal(delays.length,0);
  await send("publish",cookie,{revision:1,item:note});
  assert.equal(delays.length,1);
  await instance.alarm();
  assert.equal(instance.publication().attempt,1);
  assert.ok(delays.at(-1)>28000);
  action="edit";
  await instance.alarm();
  assert.equal(instance.publication().run,0);
  assert.equal(instance.publication().revision,3);
  assert.deepEqual((await (await send("snapshot")).json()).posts,[]);
  action="failure";
  await instance.alarm();
  assert.equal(instance.publication().run,234);
  await instance.alarm();
  assert.equal(instance.publication().run,0);
  action="success";
  await instance.alarm();
  await instance.alarm();
  assert.equal(instance.publication().completed,3);
  await instance.alarm();
  assert.equal(dispatches,4);
});

test("Section visibility, blind references and link capabilities are enforced before serving content",async t=>{
  const {db,send}=fixture();
  t.after(()=>db.close());
  const hash=Buffer.from(await crypto.subtle.digest("SHA-256",new TextEncoder().encode("test"))).toString("base64url");
  db.prepare("INSERT INTO sessions VALUES (?,?)").run(hash,Math.floor(Date.now()/1000)+600);
  const owner="__Host-journal=test";
  const read=async key=>(await send("manage?key="+key,owner)).json();
  const publish=async(key,doc,unlock=[])=>send("section-publish",owner,{key,doc,revision:(await read(key)).revision,unlock});
  const snap=async()=> (await send("snapshot")).json();
  const img="data:image/webp;base64,UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA";
  const ref={id:"reference",title:"See nebula69 in this lab",image:img};
  const paper={id:"sealed",title:"Sealed study",status:"review",blind:true,aliases:"Nebula69",image:img,visibility:"public"};
  const journal="research-log";
  await publish("projects",{label:"Projects",entries:[ref]});
  const image=(await snap()).sections.projects.entries[0].image;
  assert.equal((await send("image/"+image)).status,200);
  const doc={label:"Research",entries:[paper,{id:"open",title:"Open thesis",category:"thesis",visibility:"public"},
    {id:"draft",title:"Unfinished",visibility:"draft"},{id:"notes",title:"A & <demo>",image:img,visibility:"unlisted"}]};
  assert.equal((await publish(journal,doc)).status,200);
  const saved=(await read(journal)).live;
  const [hidden,,,listed]=saved.entries;
  assert.equal(hidden.visibility,"private");
  assert.equal((await send("image/"+hidden.image)).status,404);
  assert.equal((await send("image/"+image)).status,404);
  assert.equal((await send("image/"+hidden.image,owner)).status,200);
  assert.equal((await send("image/"+listed.image)).status,404);
  assert.equal((await send("manage?key="+journal)).status,401);
  const link="share/"+listed.share;
  const page=await send(link);
  assert.match(page.headers.get("x-robots-tag"),/noindex/);
  assert.match(await page.text(),/A &amp; &lt;demo&gt;/);
  const payload=await snap();
  assert.deepEqual(payload.sections.projects.entries,[]);
  assert.equal(payload.sections[journal].entries.length,1);
  assert.doesNotMatch(JSON.stringify(payload),/nebula69|sealed|Unfinished|demo|aliases|blind|visibility|share/i);
  const release=structuredClone(saved);
  Object.assign(release.entries[0],{blind:false,visibility:"public",status:"accepted"});
  assert.equal((await publish(journal,release)).status,422);
  const stillBlind=structuredClone(saved);
  Object.assign(stillBlind.entries[0],{status:"published",visibility:"unlisted"});
  assert.equal((await publish(journal,stillBlind)).status,200);
  assert.equal((await snap()).sections[journal].entries.length,1);
  await publish(journal,{...saved,visibility:"private"});
  assert.equal((await snap()).sections[journal],undefined);
  assert.equal((await send(link)).status,404);
  assert.equal((await send("image/"+hidden.image,owner)).status,200);
  assert.equal((await publish(journal,{...release,visibility:"public"},["sealed"])).status,200);
  assert.equal((await snap()).sections[journal].entries.length,2);
  assert.equal((await send(link)).status,404);
  assert.equal((await send("image/"+hidden.image)).status,200);
  await publish("profile",{label:"Profile",brand:"Owner",visibility:"private",image:img});
  assert.equal((await snap()).sections.profile,undefined);
  assert.equal((await send("image/"+(await read("profile")).live.image)).status,404);
  assert.equal((await publish("projects",{label:"X",entries:[{id:"t",title:"T",code:"javascript:foo"}]})).status,400);
  await send("publish",owner,{revision:0,item:{...note,titleEn:"Test",visibility:"unlisted"}});
  assert.deepEqual((await snap()).posts,[]);
  const url="share/"+(await (await send("me",owner)).json()).posts[0].share;
  assert.equal((await send(url)).status,200);
  await publish("journal",{label:"Logs",visibility:"private"});
  assert.equal((await send(url)).status,404);
  await send("publish",owner,{revision:1,item:{...note,visibility:"public"}});
  assert.deepEqual((await snap()).posts,[]);
  await publish("journal",{label:"Logs",visibility:"public"});
  assert.deepEqual((await snap()).posts,[note]);
});

test("Honors keep school choices private until published and follow school visibility",async t=>{
  const {db,send}=fixture();
  t.after(()=>db.close());
  const hash=Buffer.from(await crypto.subtle.digest("SHA-256",new TextEncoder().encode("test"))).toString("base64url");
  db.prepare("INSERT INTO sessions VALUES (?,?)").run(hash,Math.floor(Date.now()/1000)+600);
  const owner="__Host-journal=test";
  const read=async key=>(await send("manage?key="+key,owner)).json();
  const save=async(key,doc,op="section-publish")=>send(op,owner,{key,doc,revision:(await read(key)).revision});
  const snap=async()=> (await send("snapshot")).json();
  const campus={id:"school",title:"Campus",period:"2001.09 — 2005.06"};
  const education={label:"Education",entries:[campus,{id:"excluded",title:"Hidden",visibility:"private"}]};
  const honor={id:"a",educationId:"school",title:"Scholarship",period:"2001.07"};
  const honors={label:"Awards",entries:[honor,{id:"b",title:"Other",visibility:"private"}]};
  assert.equal((await save("education",education)).status,200);
  assert.deepEqual((await read("honors")).schools,[campus]);
  assert.equal((await save("honors",honors,"section-draft")).status,200);
  assert.equal((await snap()).sections.honors,undefined);
  assert.equal((await read("honors")).draft.entries[0].educationId,"school");
  assert.equal((await save("honors",honors)).status,200);
  assert.deepEqual((await snap()).sections.honors.entries.map(e=>e.educationId),["school"]);
  assert.equal((await save("honors",{...honors,entries:[{...honor,educationId:"bad/id"}]})).status,400);
  const hidden={...education,entries:[{...campus,visibility:"private"}]};
  assert.equal((await save("education",hidden)).status,200);
  assert.deepEqual((await snap()).sections.honors.entries,[]);
  assert.deepEqual((await read("honors")).schools,[]);
  assert.equal((await save("education",{...hidden,visibility:"private"})).status,200);
  assert.equal((await snap()).sections.honors,undefined);
  assert.equal((await save("education",{...education,visibility:"public",entries:[{...campus,visibility:"public"}]})).status,200);
  assert.equal((await snap()).sections.honors.entries[0].id,"a");
});

test("Profile links can be unfinished in drafts but only HTTPS links go live",async t=>{
  const {db,send,instance}=fixture();
  t.after(()=>db.close());
  const hash=Buffer.from(await crypto.subtle.digest("SHA-256",new TextEncoder().encode("test"))).toString("base64url");
  db.prepare("INSERT INTO sessions VALUES (?,?)").run(hash,Math.floor(Date.now()/1000)+600);
  const save=(op,doc)=>send("section-"+op,"__Host-journal=test",{key:"profile",revision:instance.section("profile").revision,doc});
  const profile={label:"About",brand:"Demo",url:"   ",bio:"Published"};
  assert.equal((await save("publish",profile)).status,200);
  assert.equal(instance.publicationData().sections.profile.url,"");
  for (const [field,value] of Object.entries({url:"https://",github:"username",scholar:"http://example.org",orcid:"0000",cv:"example.org/cv"})) {
    const edit={...profile,[field]:value,bio:"Draft"};
    assert.equal((await save("draft",edit)).status,200);
    assert.equal(instance.section("profile").draft[field],value);
    assert.equal((await save("publish",edit)).status,400);
    assert.equal(instance.publicationData().sections.profile.bio,"Published");
    assert.equal(instance.section("profile").draft.bio,"Draft");
  }
  for (const url of ["javascript:alert(1)","https://user:pass@example.org"]) {
    for (const op of ["publish","draft"]) assert.equal((await save(op,{...profile,url})).status,400);
  }
  const updated={...profile,cv:" https://example.org/cv ",bio:"Updated"};
  assert.equal((await save("publish",updated)).status,200);
  assert.equal(instance.publicationData().sections.profile.cv,"https://example.org/cv");
  assert.equal(instance.section("profile").draft,null);
});
