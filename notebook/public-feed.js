// Public website only. The owner desk does not load this script.
(() => {
  "use strict";
  if (location.origin !== "https://tangjh-jt.cv") return;
  const api = "https://tangjh-field-journal.561809993.workers.dev/api/journal/";
  const storage = Promise.resolve().then(()=>caches.open("atlas-published-v1")).catch(()=>null);
  const photoID = /^img-[\w-]{43}$/;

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
  async function download(path,decode) {
    const controller = new AbortController();
    const timeout = setTimeout(()=>controller.abort(),10000);
    try {
      const response = await fetch(api+path,{
        credentials:"omit",cache:"no-store",redirect:"error",signal:controller.signal
      });
      if (response.status!==200) throw new Error("Public content unavailable");
      return await decode(response);
    } finally { clearTimeout(timeout); }
  }

  // Only accept the public response contracts, including intentional empty
  // lists. A private envelope, bad link or malformed record is never persisted.
  function check(ok) { if (!ok) throw new Error("Invalid public response"); }
  const object = value => value && typeof value==="object" && !Array.isArray(value);
  function fields(record,keys,extra=[]) {
    check(object(record));
    for (const [key,value] of Object.entries(record)) {
      check(extra.includes(key) || (keys.includes(key) && typeof value==="string"));
    }
    if (record.url) {
      const url = new URL(record.url);
      check(url.protocol==="https:" && !url.username && !url.password);
    }
    if (record.image) check(photoID.test(record.image));
  }
  async function sections(response) {
    const data=await response.json();
    check(object(data) && Object.keys(data).length===1 && object(data.sections));
    for (const [key,doc] of Object.entries(data.sections)) {
      check(Object.hasOwn(AtlasContent.sections,key));
      const {kind}=AtlasContent.sections[key];
      if (key==="profile") {
        fields(doc,["label","intro","brand","name","role","location","bio","email","url","linkText","image"]);
        check(doc.brand?.trim());
      } else {
        fields(doc,["label","intro"],kind?["entries"]:[]);
        if (kind) {
          check(Array.isArray(doc.entries));
          for (const entry of doc.entries) {
            fields(entry,["id","kind","title","period","summary","detail","track","image","url","linkText"]);
            check(entry.kind===kind && entry.id && entry.title?.trim() && typeof entry.detail==="string");
          }
        }
      }
      check(doc.label?.trim() && typeof doc.intro==="string");
    }
    return data.sections;
  }
  async function posts(response) {
    const data=await response.json();
    check(object(data) && Object.keys(data).length===1 && Array.isArray(data.posts));
    for (const post of data.posts) {
      fields(post,["id","title","tag","period","detail"]);
      check(post.id && post.title?.trim() && post.period && post.detail?.trim());
    }
    return data.posts;
  }

  // Each feed has one outstanding request and one retry timer. A late cache
  // read cannot overwrite a fresh response, even when the fresh list is empty.
  function feed(path,decode) {
    let timer, running=false, fresh=false, attempts=0, previous;
    const state={value:null,failed:false,refresh,onchange:null};
    function apply(value,failed) {
      const version=JSON.stringify(value);
      if (previous===version && failed===state.failed) return;
      if (previous!==version) state.value=value;
      previous=version;
      state.failed=failed;
      state.onchange?.();
    }
    // Read while the graphics scripts initialise, without waiting to start the network.
    read(path,decode).then(value=>{
      if (!fresh && value!==null) apply(value,state.failed);
    });
    async function refresh() {
      if (running) return;
      clearTimeout(timer);
      if (document.hidden) return;
      running=true;
      let value;
      try {
        value=await download(path,decode);
      } catch {
        timer=setTimeout(refresh,Math.min(30000,1500*2**Math.min(attempts++,5)));
        apply(state.value,true);
        return;
      } finally { running=false; }
      fresh=true;
      attempts=0;
      const envelope=path==="site" ? {sections:value} : {posts:value};
      write(path,new Response(JSON.stringify(envelope),{headers:{"Content-Type":"application/json"}}));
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
        blob=await download(path,webp);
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
    const keep=new Set([live.profile?.image]);
    for (const doc of Object.values(live)) for (const row of doc.entries||[]) keep.add(row.image);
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

  const site=feed("site",sections), journal=feed("posts",posts);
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
