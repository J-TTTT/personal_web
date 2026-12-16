// Run with Node 24 and Miniflare available on NODE_PATH.
// No live requests or persisted sessions. Use the same compatibility date as Wrangler.
const { Miniflare, convertV4MiniflareOptions } = require("miniflare");
const { tmpdir } = require("node:os");
const { readFileSync, mkdtempDisposableSync } = require("node:fs");
const { join } = require("node:path");
const assert = require("node:assert/strict");
const config = require("./wrangler.json");
const worker = readFileSync(join(__dirname,"worker.mjs"),"utf8");
const base = "https://tangjh-field-journal.561809993.workers.dev/api/journal/";
const owner = 98725770;
const calls = [];
const {generateKeyPairSync,verify} = require("node:crypto");
const {privateKey,publicKey}=generateKeyPairSync("rsa",{modulusLength:2048});
const pem=privateKey.export({format:"pem",type:"pkcs1"});
let selected=false;
async function github(request) {
  const url = new URL(request.url);
  calls.push(url.pathname);
  if (url.href === "https://api.github.com/app-manifests/demo/conversions") {
    assert.equal(request.method,"POST");
    return Response.json({owner:{id:owner},client_id:"test-app",client_secret:"test-only"},{status:201});
  }
  if (url.href === "https://github.com/login/oauth/access_token") {
    assert.equal(request.method,"POST");
    const form = new URLSearchParams(await request.text());
    assert.equal(form.get("client_secret"),"test-only");
    assert.equal(form.get("code_verifier")?.length,43);
    return Response.json({access_token:"test-access"});
  }
  if (url.href === "https://api.github.com/user") {
    assert.equal(request.headers.get("authorization"),"Bearer test-access");
    return Response.json({id:owner});
  }
  if (url.href==="https://api.github.com/app-manifests/pages/conversions") {
    return Response.json({owner:{id:owner},client_id:"pages-app",slug:"pages-demo",pem,permissions:{actions:"write",metadata:"read"}});
  }
  if (url.pathname==="/repos/J-TTTT/personal_web/installation") {
    const [header,body,sig]=request.headers.get("authorization").slice(7).split(".");
    assert.ok(verify("RSA-SHA256",Buffer.from(header+"."+body),publicKey,Buffer.from(sig,"base64url")));
    assert.equal(JSON.parse(Buffer.from(body,"base64url")).iss,"pages-app");
    return Response.json({account:{id:owner},repository_selection:selected?"selected":"all",id:25,permissions:{actions:"write"}});
  }
  if (url.pathname==="/app/installations/25/access_tokens") {
    assert.deepEqual(await request.json(),{repositories:["personal_web"],permissions:{actions:"write"}});
    return Response.json({token:"only-on-server"});
  }
  if (url.pathname==="/repos/J-TTTT/personal_web/actions/workflows/pages.yml/dispatches") {
    assert.equal(request.headers.get("authorization"),"Bearer only-on-server");
    assert.deepEqual(await request.json(),{ref:"main"});
    return Response.json({workflow_run_id:222});
  }
  throw new Error("Unexpected outbound request");
}
const cookie = (response,name) => response.headers.getSetCookie()
  .find(line=>line.startsWith("__Host-journal"+name+"=")).split(";")[0];

async function check() {
  const options = {
    name:"journal-test",cf:false,compatibilityDate:config.compatibility_date,
    modules:[{type:"ESModule",path:join(__dirname,"worker.mjs"),contents:worker+'\nexport default gateway("demo desk");'},
      {type:"ESModule",path:join(__dirname,"pages.mjs")},
      {type:"ESModule",path:join(__dirname,"links.mjs")},
      {type:"ESModule",path:join(__dirname,"visibility.mjs")}],
    durableObjects:{JOURNAL:{className:"JournalStore",useSQLite:true}},
    outboundService:github
  };
  // Give workerd an isolated SQLite directory and remove it on disposal.
  const scratch = mkdtempDisposableSync(join(tmpdir(),"jrn-"));
  const runtime = convertV4MiniflareOptions ? convertV4MiniflareOptions(options) : options;
  if (convertV4MiniflareOptions) runtime.resourcePersistencePath = scratch.path;
  else runtime.durableObjectsPersist = scratch.path;
  const mf = new Miniflare(runtime);
  const get = (op,value="") => mf.dispatchFetch(base+op,{redirect:"manual",headers:{Cookie:value}});
  try {
    const setup = await get("setup");
    assert.equal(setup.status,200);
    const state = (await setup.text()).match(/apps\/new\?state=([\w-]+)/)[1];
    const registered = await get("registered?code=demo&state="+state,cookie(setup,"-flow"));
    assert.equal(registered.status,303);
    const next = new URL(registered.headers.get("location"));
    assert.equal(next.origin,"https://github.com");
    const authorized = await get("callback?code=demo&state="+next.searchParams.get("state"),cookie(registered,"-flow"));
    assert.equal(authorized.status,303);
    assert.equal(authorized.headers.get("location"),base+"desk#journal");
    const session = cookie(authorized,"");
    assert.equal(await (await get("desk",session)).text(),"demo desk");
    assert.equal((await get("desk")).status,303);
    const item = {id:"post-1-2-3",title:"test",detail:"private",period:"2026-12-13",tag:""};
    const draft = await mf.dispatchFetch(base+"draft",{method:"POST",
      headers:{Cookie:session,Origin:new URL(base).origin,"Content-Type":"application/json"},
      body:JSON.stringify({revision:0,item})});
    assert.equal(draft.status,200);
    assert.deepEqual((await (await get("me",session)).json()).drafts,[item]);
    assert.deepEqual(await (await get("me")).json(),{owner:false});
    assert.deepEqual(await (await get("posts")).json(),{posts:[]});
    const write=(op,body,cookie=session,origin=new URL(base).origin)=>mf.dispatchFetch(base+op,{method:"POST",
      headers:{Cookie:cookie,Origin:origin,"Content-Type":"application/json"},body:JSON.stringify(body)});
    const live=async()=> (await (await get("site")).json()).sections;
    const scope=async key=>(await (await get("manage?key="+key,session)).json());
    const key="projects";
    const photo="data:image/webp;base64,UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA";
    const section={label:"My projects",intro:"PRIVATE",entries:[{id:"item-example",title:"Own",kind:"work",image:photo,url:"https://example.org"}]};
    const change={key,revision:0,doc:section};
    assert.equal((await get("manage?key=projects")).status,401);
    for (const op of ["section-draft","section-discard","section-publish"]) {
      assert.equal((await write(op,change,"")).status,401);
      assert.equal((await write(op,change,session,"https://other.example")).status,403);
    }
    assert.equal((await write("section-publish",{...change,doc:{...section,entries:[{id:"item-test",title:"untrusted",url:"javascript:alert(1)"}]}})).status,400);
    assert.equal((await write("section-draft",change)).status,200);
    const draftSite=await scope(key);
    const image="image/"+draftSite.draft.entries[0].image;
    assert.equal(draftSite.draft.entries[0].kind,"project");
    assert.deepEqual(await live(),{});
    assert.equal((await get(image)).status,404);
    const privatePhoto=await get(image,session);
    assert.equal(privatePhoto.status,200);
    assert.equal(privatePhoto.headers.has("Access-Control-Allow-Origin"),false);
    assert.equal((await write("section-publish",change)).status,409);
    assert.equal((await write("section-publish",{...change,revision:1,doc:draftSite.draft})).status,200);
    assert.equal((await get(image)).status,200);
    assert.deepEqual((await live()).projects,draftSite.draft);
    assert.equal((await write("section-draft",{key,revision:2,doc:{...section,entries:[],intro:"edits"}})).status,200);
    assert.deepEqual((await live()).projects,draftSite.draft);
    assert.equal((await write("section-publish",{key:"profile",revision:0,doc:{label:"Bio",brand:"Name",name:"Demo"}})).status,200);
    assert.equal((await scope(key)).draft.intro,"edits");
    assert.equal((await write("section-discard",{key,revision:3})).status,200);
    assert.equal((await scope(key)).draft,null);
    assert.deepEqual((await live()).projects,draftSite.draft);
    assert.equal((await write("section-publish",{key,revision:4,doc:{label:"Projects",entries:[]}})).status,200);
    assert.equal((await get(image)).status,404);
    assert.deepEqual((await (await get("me",session)).json()).drafts,[item]);
    console.log("Section draft isolation, publishing, photos, session checks and concurrent editing passed");
    assert.deepEqual(calls,["/app-manifests/demo/conversions","/login/oauth/access_token","/user"]);
    console.log("workerd registration, OAuth, desk access and draft privacy passed");
    const snapshot=await (await get("snapshot",session)).json();
    assert.deepEqual(snapshot,{revision:4,sections:await live(),posts:[]});
    assert.equal((await get("site")).headers.get("X-Atlas-Revision"),"4");
    assert.equal((await get("pages-setup")).status,303);
    assert.equal((await get("pages-installed")).status,401);
    const form=await get("pages-setup",session);
    const html=await form.text();
    const manifest=JSON.parse(html.match(/name="manifest" value='([^']+)'/)[1]);
    assert.equal(manifest.public,false);
    assert.deepEqual(manifest.default_permissions,{actions:"write"});
    assert.equal(manifest.setup_url,base+"pages-installed");
    const pageState=html.match(/apps\/new\?state=([\w-]+)/)[1];
    const install=await get("pages-registered?code=pages&state="+pageState,session+"; "+cookie(form,"-flow"));
    assert.equal(install.headers.get("location"),"https://github.com/apps/pages-demo/installations/new");
    assert.match(await (await get("pages-installed",session)).text(),/请确认安装范围/);
    assert.ok(!calls.includes("/app/installations/25/access_tokens"));
    selected=true;
    assert.match(await (await get("pages-installed?installation_id=333",session)).text(),/自动发布已连接/);
    async function expectBuilds(n) {
      const count=()=>calls.filter(path=>path.endsWith("pages.yml/dispatches")).length;
      for (let i=0; i<55 && count()<n; ++i) await new Promise(resolve=>setTimeout(resolve,100));
      assert.equal(count(),n);
    }
    await expectBuilds(1);
    assert.equal((await write("publish",{item,revision:1})).status,200);
    assert.deepEqual((await (await get("snapshot")).json()).posts,[item]);
    assert.equal((await write("withdraw",{id:item.id,revision:2})).status,200);
    assert.deepEqual(await (await get("snapshot")).json(),{...snapshot,revision:6});
    await expectBuilds(2);
    console.log("Public snapshot, separate signed GitHub App, scoped dispatch and coalesced edits passed");
  } finally {
    await mf.dispose();
    scratch.remove();
  }
}
check().catch(error=>{console.error(error);process.exitCode=1;});
