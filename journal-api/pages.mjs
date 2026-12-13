// A separate private GitHub App can request a build, never edit site sources.
// Do not include a post, its title, a draft, or even a revision in the event.
const repository = "personal_web";
const repo = "/repos/J-TTTT/"+repository;
const encoder = new TextEncoder();
const encode = value => btoa(String.fromCharCode(...new Uint8Array(value)))
  .replaceAll("+","-").replaceAll("/","_").replaceAll("=","");

async function sign(app) {
  const pem = app.pem;
  let der = Uint8Array.from(atob(pem.replace(/-----[^-]*-----|\s/g,"")),c=>c.charCodeAt(0));
  if (pem.includes("BEGIN RSA PRIVATE KEY")) {
    // GitHub supplies PKCS#1. Wrap it in PKCS#8 for Web Crypto (RSA-2048+).
    const block = (type,b) => [type,0x82,b.length>>8,b.length&255,...b];
    der = Uint8Array.from(block(0x30,[
      2,1,0, 0x30,13,6,9,42,134,72,134,247,13,1,1,1,5,0, ...block(4,der)
    ]));
  }
  const key = await crypto.subtle.importKey("pkcs8",der,
    {name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["sign"]);
  const time = Math.floor(Date.now()/1000);
  const payload = [{alg:"RS256",typ:"JWT"},{iat:time-60,exp:time+540,iss:app.id}]
    .map(value=>encode(encoder.encode(JSON.stringify(value)))).join(".");
  return payload+"."+encode(await crypto.subtle.sign("RSASSA-PKCS1-v1_5",key,encoder.encode(payload)));
}

export async function pagesClient(app,owner,github) {
  const call = (token,path,body) => github("https://api.github.com"+path,{
    headers:{Authorization:"Bearer "+token,Accept:"application/vnd.github+json",
      "Content-Type":"application/json","X-GitHub-Api-Version":"2026-03-10"},
    ...(body ? {method:"POST",body:JSON.stringify(body)} : {})
  });
  const jwt = await sign(app);
  const install = await call(jwt,repo+"/installation");
  if (install.account?.id!==owner || !Number.isSafeInteger(install.id) ||
      install.repository_selection!=="selected" || install.permissions?.actions!=="write" ||
      install.suspended_at) throw new Error("Check the installation scope");
  const access = await call(jwt,"/app/installations/"+install.id+"/access_tokens",{
    repositories:[repository],permissions:{actions:"write"}
  });
  if (!access.token) throw new Error("Missing installation token");
  return {
    dispatch:()=>call(access.token,repo+"/actions/workflows/pages.yml/dispatches",{ref:"main"}),
    status:run=>call(access.token,repo+"/actions/runs/"+run)
  };
}
