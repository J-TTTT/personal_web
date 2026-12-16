// Private fields never belong to the visitor schema, including share capabilities.
const controls=new Set(["visibility","blind","aliases","share"]);
const modes=["public","private","unlisted","draft"];
const isPublic=item=>!!item && !item.blind && (item.visibility===undefined || item.visibility==="public");
export const strip=item=>Object.fromEntries(Object.entries(item).filter(([key])=>!controls.has(key)));
export const visibleDoc=doc=>doc && isPublic(doc) ? {
  ...strip(doc),...(doc.entries?{entries:doc.entries.filter(isPublic).map(strip)}:{})
} : null;

export function preferences(item,source,study=false) {
  if (source.visibility!==undefined) {
    if (!modes.includes(source.visibility)) return false;
    item.visibility=source.visibility;
  }
  if (study) {
    if (source.blind!==undefined && typeof source.blind!=="boolean") return false;
    if (source.blind) {
      item.blind=true;
      item.visibility="private";
    }
  }
  return true;
}

// Never trust a capability submitted by the client. A link is invalidated
// when the owner withdraws it or hides its section.
export function sharing(item,old,random) {
  if (item.visibility==="unlisted" && !item.blind) item.share=old?.share || random();
}
export function safeTransition(item,old,confirmed) {
  if (!old) return true;
  if (old.blind && !item.blind && !confirmed) return false;
  if (old.visibility && old.visibility!=="public" && !item.visibility) return false;
  return true;
}

// Detect repeated titles and explicit aliases across public fields and languages.
// The owner still needs to check less literal references and external documents.
export function project(records,posts) {
  const blocked=new Set();
  for (const item of records["research-log"]?.entries || []) if (item.blind) {
    for (const phrase of [item.title,item.titleEn,...(item.aliases||"").split(/[,，;\n]/)]) {
      if (phrase?.trim().length>=2) blocked.add(phrase.trim().normalize("NFKC").toLowerCase());
    }
  }
  const conflicts=item=>Object.values(strip(item)).some(value=>{
    if (typeof value!=="string") return false;
    const text=value.normalize("NFKC").toLowerCase();
    for (const phrase of blocked) if (text.includes(phrase)) return true;
    return false;
  });
  const sections={},links=new Map();
  function include(item) {
    if (item.blind || conflicts(item)) return false;
    if (item.visibility==="unlisted" && item.share) links.set(item.share,strip(item));
    return isPublic(item);
  }
  for (const [name,doc] of Object.entries(records)) {
    if (!isPublic(doc) || conflicts(doc)) continue;
    const out=strip(doc);
    if (doc.entries) out.entries=doc.entries.filter(include).map(strip);
    sections[name]=out;
  }
  // A public honor must never name or reveal the ID of a withheld school.
  if (!sections.education) delete sections.honors;
  else if (sections.honors?.entries) {
    const schools=new Set(sections.education.entries?.map(entry=>entry.id));
    sections.honors.entries=sections.honors.entries.filter(entry=>!entry.educationId || schools.has(entry.educationId));
  }
  return {sections,posts:(!records.journal || sections.journal) ? posts.filter(include).map(strip) : [],links};
}

const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
export function linkPage(item,photo,security,nonce) {
  const resources=["url","paper","code","demo","video","bibtex"].filter(k=>item[k]).map(k=>
    `<a rel="noreferrer" href="${esc(item[k])}">${esc(k==="url"?item.linkText||"Link":k)} ↗</a>`).join(" ");
  return new Response(`<!doctype html><html lang="zh-Hans"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow,noarchive">
<title>仅链接可见 · 星图手记</title>
<style nonce="${nonce}">body{max-width:45rem;margin:8vh auto;padding:2rem;background:#071123;color:#e4edf9;font:17px/1.85 system-ui;overflow-wrap:anywhere}small,a{color:#7ce8ff}p{white-space:pre-wrap}img{max-width:100%}h1{line-height:1.35}a{margin-right:1em}</style>
<small>星图手记　 /　仅链接可见　 ${esc(item.period)}</small>
<h1>${esc(item.title)}</h1>${photo?'<img alt="" src="data:image/webp;base64,'+photo+'">':""}
${["venue","authors","summary","detail","contribution","result","titleEn","summaryEn","detailEn","contributionEn","resultEn"].filter(k=>item[k]).map(k=>"<p>"+esc(item[k])+"</p>").join("")}
${resources}</html>`,{headers:{...security,"Content-Type":"text/html; charset=utf-8",
    "X-Robots-Tag":"noindex, nofollow, noarchive, nosnippet",
    "Content-Security-Policy":"default-src 'none'; base-uri 'none'; frame-ancestors 'none'; img-src data:; style-src 'nonce-"+nonce+"'"}
  });
}
