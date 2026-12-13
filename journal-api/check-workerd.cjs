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
  throw new Error("Unexpected outbound request");
}
const cookie = (response,name) => response.headers.getSetCookie()
  .find(line=>line.startsWith("__Host-journal"+name+"=")).split(";")[0];

async function check() {
  const options = {
    name:"journal-test",cf:false,modules:true,compatibilityDate:config.compatibility_date,
    script:worker+'\nexport default gateway("demo desk");',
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
    assert.deepEqual(calls,["/app-manifests/demo/conversions","/login/oauth/access_token","/user"]);
    console.log("workerd registration, OAuth, desk access and draft privacy passed");
  } finally {
    await mf.dispose();
    scratch.remove();
  }
}
check().catch(error=>{console.error(error);process.exitCode=1;});
