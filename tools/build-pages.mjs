// Static Pages build. No credentials, cookies, repository writes or private endpoints.
import {cp,mkdir,readFile,writeFile} from "node:fs/promises";
import {runInNewContext} from "node:vm";
import {fileURLToPath,pathToFileURL} from "node:url";
import {join} from "node:path";
import contract from "../notebook/public-feed.js";

const root=fileURLToPath(new URL("../",import.meta.url));
const api="https://tangjh-field-journal.561809993.workers.dev/api/journal/";
const marker="<!-- published-snapshot -->";
const files=["index.html","favicon.svg","CNAME","data.js","journal.css","main.js","orbit.js",
  "style.css","surface.js","notebook","vendor","art"];

export function embed(template,snapshot) {
  if (template.split(marker).length!==2) throw new Error("Missing or duplicate snapshot marker");
  const encoded=JSON.stringify(snapshot).replaceAll("<","\\u003c").replaceAll("&","\\u0026")
    .replaceAll("\u2028","\\u2028").replaceAll("\u2029","\\u2029");
  return template.replace(marker,()=>`<script id="published-snapshot" type="application/json">${encoded}</script>`);
}

async function request(path,type) {
  const response=await fetch(api+path,{
    signal:AbortSignal.timeout(30000),redirect:"error",credentials:"omit",cache:"no-store"
  });
  if (response.status!==200 || response.headers.get("content-type")?.split(";")[0]!==type ||
      response.headers.get("access-control-allow-origin")!=="https://tangjh-jt.cv") {
    throw new Error("Public data unavailable");
  }
  return response;
}

export async function prepare() {
  const globals={window:{FIELDNOTES_FILE:{}}};
  runInNewContext(await readFile(join(root,"notebook/sections.js"),"utf8"),globals,{timeout:1000});
  const types=globals.window.AtlasContent.sections;
  const read=async()=>contract.snapshot(await (await request("snapshot","application/json")).json(),types);
  const snapshot=await read();
  const keys=[...contract.photos(snapshot.sections)];
  const images=new Map();
  // Keep concurrency modest, even for a large gallery.
  await Promise.all(Array.from({length:Math.min(keys.length,4)},async()=>{
    while (keys.length) {
      const id=keys.pop();
      const image=Buffer.from(await (await request("image/"+id,"image/webp")).arrayBuffer());
      if (image.length>180000 || image.toString("ascii",0,4)!=="RIFF" ||
          image.toString("ascii",8,15)!=="WEBPVP8") throw new Error("Invalid published image");
      images.set(id,image);
    }
  }));
  if (images.size && (await read()).revision!==snapshot.revision) throw new Error("Publication changed during build");
  const html=embed(await readFile(join(root,"index.html"),"utf8"),snapshot);
  return {html,images,revision:snapshot.revision};
}

export async function build(output=join(root,"_site")) {
  const {html,images,revision}=await prepare();
  // Require a new output directory. Never retain withdrawn files from a prior build.
  await mkdir(output);
  for (const file of files) {
    const dest=join(output,file);
    if (file==="index.html") await writeFile(dest,html);
    else await cp(join(root,file),dest,{recursive:true,filter:path=>!/[\\/]world-[\w-]+\.mp4$/.test(path)});
  }
  await mkdir(join(output,"published"));
  for (const [id,bytes] of images) await writeFile(join(output,"published",id+".webp"),bytes);
  console.log("Public website prepared, revision",revision);
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  // A transient failure must not replace the live deployment with a blank site.
  for (let attempt=1;attempt<=4;attempt++) {
    try {
      await build();
      break;
    } catch {
      if (attempt===4) throw new Error("Unable to prepare a consistent public site");
      console.warn("Public build unavailable, retrying");
      await new Promise(resolve=>setTimeout(resolve,attempt*5000));
    }
  }
}
