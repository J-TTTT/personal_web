// Bundle the existing editor into a private, same-origin page without external scripts.
import { readFileSync, writeFileSync } from "node:fs";
const read = path => readFileSync(new URL(path,import.meta.url),"utf8");
import { runInNewContext } from "node:vm";
import { linkIssue } from "./links.mjs";
// Compile the public starter data as inert JSON, never execute user content in the desk.
const context={FIELDNOTES_FILE:{}};
context.window=context;
for (const name of ["sections"]) {
  runInNewContext(read("../notebook/"+name+".js"),context,{timeout:1000});
}
const {sections}=context.AtlasContent;
const seed=Object.fromEntries(Object.entries(sections).map(([key,s])=>[key,{
  label:s.label,intro:"",visibility:"public",...(s.kind?{entries:[]}:{}),...(key==="profile"?{brand:"",name:"",email:"",bio:""}:{})
}]));
const data=JSON.stringify({sections,seed}).replaceAll("<","\\u003c");
const html=read("./desk.html")
  .replace("/* journal styles */",()=>read("../journal.css"))
  .replace("/* site styles */",()=>read("./admin.css"))
  .replace("/* site data */",()=>`const {sections,seed}=${data};`)
  .replace("/* site module */",()=>linkIssue.toString()+"\n"+read("./admin.js"))
  .replace("/* journal module */",()=>read("../notebook/journal.js"));
writeFileSync(new URL("./desk.generated.mjs",import.meta.url),"export default "+JSON.stringify(html)+";\n");
