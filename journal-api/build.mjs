// Bundle the existing editor into a private, same-origin page without external scripts.
import { readFileSync, writeFileSync } from "node:fs";
const read = path => readFileSync(new URL(path,import.meta.url),"utf8");
const html=read("./desk.html")
  .replace("/* journal styles */",()=>read("../journal.css"))
  .replace("/* journal module */",()=>read("../notebook/journal.js"));
writeFileSync(new URL("./desk.generated.mjs",import.meta.url),"export default "+JSON.stringify(html)+";\n");
