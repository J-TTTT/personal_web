// Public website only. The owner desk does not load this script.
(() => {
  "use strict";
  const photoID = /^img-[\w-]{43}$/;
  // Only accept the public response contracts, including intentional empty
  // lists. A private envelope, bad link or malformed record is never persisted.
  function check(ok) { if (!ok) throw new Error("Invalid public response"); }
  const object = value => value && typeof value==="object" && !Array.isArray(value);
  function fields(record,keys,extra=[]) {
    check(object(record));
    for (const [key,value] of Object.entries(record)) {
      check(extra.includes(key) || (keys.includes(key) && typeof value==="string"));
    }
    for (const field of ["url","paper","code","demo","video","bibtex","scholar","github","orcid","cv"]) if (record[field]) {
      const url = new URL(record[field]);
      check(url.protocol==="https:" && !url.username && !url.password);
    }
    if (record.image) check(photoID.test(record.image));
  }
  function sections(data,types) {
    check(object(data) && Object.keys(data).length===1 && object(data.sections));
    for (const [key,doc] of Object.entries(data.sections)) {
      check(Object.hasOwn(types,key));
      const {kind}=types[key];
      if (key==="profile") {
        fields(doc,["label","intro","brand","name","role","location","bio","email","url","linkText","image","labelEn","introEn","nameEn","roleEn","bioEn","locationEn","brandEn","linkTextEn","scholar","github","orcid","cv"]);
        check(doc.brand?.trim());
      } else {
        fields(doc,["label","intro","labelEn","introEn"],kind?["entries"]:[]);
        if (kind) {
          check(Array.isArray(doc.entries));
          for (const entry of doc.entries) {
            fields(entry,["id","kind","title","period","summary","detail","track","image","url","linkText",
              "titleEn","periodEn","summaryEn","detailEn","linkTextEn",
              ...(kind==="honor"?["educationId"]:[]),
              ...(kind==="study"?["category","status","venue","venueEn","authors","authorsEn","highlight","highlightEn","paper","code","bibtex"]:[]),
              ...(kind==="project"?["group","contribution","contributionEn","result","resultEn","code","demo","video"]:[])]);
            check(entry.kind===kind && entry.id && entry.title?.trim() && typeof entry.detail==="string");
          }
        }
      }
      check(doc.label?.trim() && typeof doc.intro==="string");
    }
    return data.sections;
  }
  function posts(data) {
    check(object(data) && Object.keys(data).length===1 && Array.isArray(data.posts));
    for (const post of data.posts) {
      fields(post,["id","title","tag","period","detail","tagEn","titleEn","detailEn"]);
      check(post.id && post.title?.trim() && post.period && post.detail?.trim());
    }
    return data.posts;
  }

  function snapshot(data,types) {
    check(object(data) && Object.keys(data).length===3 && Number.isSafeInteger(data.revision) && data.revision>0);
    return {revision:data.revision,sections:sections({sections:data.sections},types),posts:posts({posts:data.posts})};
  }
  function photos(live) {
    const keep=new Set();
    for (const doc of Object.values(live)) {
      if (doc.image) keep.add(doc.image);
      for (const row of doc.entries||[]) if (row.image) keep.add(row.image);
    }
    return keep;
  }

  // The Pages builder uses the very same public contract without running the UI.
  if (typeof module!=="undefined" && module.exports) {
    module.exports={snapshot,photos};
    return;
  }
  if (location.origin !== "https://tangjh-jt.cv") return;
  let bundled;
  try {
    const json=document.getElementById("published-snapshot")?.textContent;
    if (json) bundled=snapshot(JSON.parse(json),AtlasContent.sections);
    document.getElementById("published-snapshot")?.remove?.();
  } catch {} // A missing or damaged build must not block the API/cache.
  const bundledPhotos=photos(bundled?.sections || {});

  const api = "https://tangjh-field-journal.561809993.workers.dev/api/journal/";
  const storage = Promise.resolve().then(async()=>{
    try {await caches.delete("atlas-published-v1");} catch {}
    return caches.open("atlas-published-v2");
  }).catch(()=>null);

  // A broken cache or a storage quota must never block a successful request.
  async function read(path,decode) {
    try {
      const hit = await (await storage)?.match(api+path);
      if (hit) return await decode(hit);
    } catch {}
    return null;
  }
  async function write(path,response) {
    try { await (await storage)?.put(api+path,response); } catch {}
  }
  async function download(path,decode,base=api) {
    const controller = new AbortController();
    const timeout = setTimeout(()=>controller.abort(),10000);
    try {
      const response = await fetch(base+path,{
        credentials:"omit",cache:"no-store",redirect:"error",signal:controller.signal
      });
      if (response.status!==200) throw new Error("Public content unavailable");
      return await decode(response);
    } finally { clearTimeout(timeout); }
  }

  // Each feed has one outstanding request and one retry timer. A late cache
  // read cannot overwrite a fresh response, even when the fresh list is empty.
  function feed(path,validate,initial) {
    let revision=bundled?.revision || 0;
    let timer, running=false, fresh=false, attempts=0, previous=JSON.stringify(initial);
    const state={value:initial ?? null,failed:false,refresh,onchange:null};
    async function decode(response) {
      const version=Number(response.headers.get("X-Atlas-Revision") || 0);
      check(Number.isSafeInteger(version) && version>=0);
      return {version,value:validate(await response.json(),AtlasContent.sections)};
    }
    function apply(value,failed) {
      const version=JSON.stringify(value);
      if (previous===version && failed===state.failed) return;
      if (previous!==version) state.value=value;
      previous=version;
      state.failed=failed;
      state.onchange?.();
    }
    // Read while the graphics scripts initialise, without waiting to start the network.
    read(path,decode).then(cached=>{
      if (!cached || cached.version<revision || (cached.version===revision && (fresh || bundled))) return;
      revision=cached.version;
      apply(cached.value,state.failed);
    });
    async function refresh() {
      if (running) return;
      clearTimeout(timer);
      if (document.hidden) return;
      running=true;
      let value;
      try {
        const latest=await download(path,decode);
        check(latest.version>=revision);
        revision=latest.version;
        value=latest.value;
      } catch {
        timer=setTimeout(refresh,Math.min(30000,1500*2**Math.min(attempts++,5)));
        apply(state.value,true);
        return;
      } finally { running=false; }
      fresh=true;
      attempts=0;
      const envelope=path==="site" ? {sections:value} : {posts:value};
      write(path,new Response(JSON.stringify(envelope),{headers:{"Content-Type":"application/json","X-Atlas-Revision":String(revision)}}));
      if (path==="site") pruneImages(value);
      apply(value,false);
    }
    return state;
  }

  // Photo keys change on replacement. Only load public WebP images used by
  // the visible page, and release old URLs when they leave the published set.
  const images=new Map();
  async function webp(response) {
    const blob=await response.blob();
    check(blob.type==="image/webp" && blob.size>0);
    return blob;
  }
  async function loadImage(id,entry) {
    if (entry.running || entry.url || document.hidden) return;
    entry.running=true;
    const path="image/"+id;
    clearTimeout(entry.timer);
    try {
      let blob=await read(path,webp);
      if (!blob) {
        if (bundledPhotos.has(id)) {
          try { blob=await download("published/"+id+".webp",webp,location.origin+"/"); } catch {}
        }
        if (!blob) blob=await download(path,webp);
        if (entry!==images.get(id)) return;
        write(path,new Response(blob));
      }
      if (entry!==images.get(id)) return;
      entry.url=URL.createObjectURL(blob);
      for (const img of document.querySelectorAll('img[data-photo="'+id+'"]')) img.src=entry.url;
    } catch {
      if (images.get(id)===entry && document.querySelector('img[data-photo="'+id+'"]')) {
        entry.timer=setTimeout(()=>loadImage(id,entry),entry.delay);
        entry.delay=Math.min(30000,entry.delay*2);
      }
    } finally {entry.running=false;}
  }
  function attach(img) {
    const id=img.dataset.photo;
    if (!photoID.test(id)) return;
    if (!images.has(id)) images.set(id,{delay:1500});
    const entry=images.get(id);
    if (entry.url) img.src=entry.url;
    else loadImage(id,entry);
  }
  // Don't compete with the feed requests by loading an entire gallery at once.
  const nearby=typeof IntersectionObserver!=="undefined" && new IntersectionObserver(entries=>{
    for (const {target,isIntersecting} of entries) if (isIntersecting && target.isConnected) {
      nearby.unobserve(target);
      attach(target);
    }
  },{rootMargin:"400px"});
  function showImages() {
    if (nearby) nearby.disconnect();
    for (const img of document.querySelectorAll("img[data-photo]")) {
      if (nearby && img.loading==="lazy") nearby.observe(img);
      else attach(img);
    }
  }
  async function pruneImages(live) {
    const keep=photos(live);
    for (const [id,entry] of images) {
      if (keep.has(id)) continue;
      clearTimeout(entry.timer);
      if (entry.url) URL.revokeObjectURL(entry.url);
      images.delete(id);
    }
    try {
      const bucket=await storage;
      if (!bucket) return;
      const prefix=api+"image/";
      for (const req of await bucket.keys()) {
        if (req.url.startsWith(prefix) && !keep.has(req.url.slice(prefix.length))) await bucket.delete(req);
      }
    } catch {}
  }

  const site=feed("site",sections,bundled?.sections), journal=feed("posts",posts,bundled?.posts);
  if (bundled) pruneImages(bundled.sections);
  function refresh() {
    if (document.hidden) return;
    site.refresh();
    journal.refresh();
    showImages();
  }
  window.addEventListener("online",refresh);
  window.addEventListener("pageshow",event=>{ if (event.persisted) refresh(); });
  document.addEventListener("visibilitychange",refresh);
  window.AtlasPublic={site,journal,refresh,showImages};
})();
