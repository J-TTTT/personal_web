(() => {
  "use strict";
  const $=id=>document.getElementById(id);
  const view=$("scope"), logs=$("logs"), status=$("status"), nav=$("channels");
  const api="/api/journal/", website="https://tangjh-jt.cv/";
  const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
  const keys=Object.keys(sections);
  const tracks={"":"不关联方向",ai:"人工智能",vision:"计算机视觉",embodied:"具身智能",neuro:"AI4Science · 脑科学"};
  const imageSrc=id=>id?.startsWith("data:image/webp;") ? id : api+"image/"+encodeURIComponent(id);
  const channel=typeof BroadcastChannel==="function"?new BroadcastChannel("journal-session"):null;
  let route="",key="",state,doc,dirty=false,preview=false,busy=false,generation=0,expiry,chosen=0,locked=false;
  const journalMode=()=>route==="journal" || route.startsWith("journal/");
  const current=()=>doc.entries ? doc.entries[chosen] : doc;
  const readRoute=()=>{
    const hash=location.hash.slice(1);
    return keys.includes(hash) || hash==="journal-intro" || /^journal\/post-\d+-\d+-\d+$/.test(hash) ? hash : "journal";
  };
  const note=(text,error=false)=>{
    status.textContent=text;
    status.classList.toggle("problem",error);
    status.hidden=!text;
  };
  function lock() {
    locked=true;
    generation++;
    clearTimeout(expiry);
    dirty=false;
    doc=state=null;
    nav.replaceChildren();
    logs.hidden=view.hidden=true;
    view.replaceChildren();
    root.replaceChildren();
    if ($("journal-editor").open) $("journal-editor").close();
    $("journal-editor").replaceChildren();
    status.hidden=false;
    status.innerHTML='登录已结束。 <a href="/api/journal/login">重新登录 ↗</a>';
  }
  async function request(path,body) {
    const res=await fetch(api+path,{credentials:"same-origin",cache:"no-store",redirect:"error",
      signal:AbortSignal.timeout(25000),
      ...(body ? {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}:{})});
    if (res.status===401) lock();
    if (!res.ok) throw Object.assign(new Error("request"),{status:res.status});
    return res.json();
  }
  function report(error) {
    if (locked) return;
    const message=({409:"另一个窗口已更新这个分栏。请复制需保留的修改，然后刷新页面。",400:"请检查字段长度和图片格式。链接请填写完整的 HTTPS 地址。",413:"本次修改过大，请分次添加图片，每次先保存草稿。"})[error.status] || "连接中断，尚未确认保存结果。请检查网络再试。";
    note(message,true);
    if ($("feedback")) $("feedback").textContent=message;
  }
  function navigation() {
    nav.innerHTML=keys.map((id,i)=>`<a href="#${id}" ${key===id?'aria-current="page"':""}>
      <img width="32" height="32" alt="" src="${website}art/world-${sections[id].planet}.webp">
      <span>${sections[id].label}</span>${state.drafts.includes(id)?'<b title="有私密草稿">草稿</b>':`<small>0${i}</small>`}</a>`).join("");
    const active=nav.querySelector("[aria-current]");
    if (active && nav.scrollWidth>nav.clientWidth) {
      nav.scrollLeft+=active.getBoundingClientRect().left-nav.getBoundingClientRect().left-(nav.clientWidth-active.offsetWidth)/2;
    }
    $("visit").href=website+"#"+key;
    $("visit").textContent="查看公开页面 ↗";
  }
  function renderState() {
    if (!$("feedback")) return;
    $("feedback").textContent=busy?"正在处理…":dirty?"有未保存的更改":state.draft?"已保存私密草稿":state.live?"当前为已发布版本":"当前为网站原始内容";
  }
  function modified() {
    dirty=true;
    note("");
    renderState();
  }
  function field(name,label,max,value,rows=0,hint="") {
    const attrs=`data-field="${name}" maxlength="${max}" placeholder="${esc(hint)}"`;
    return `<label class="field">${label}${rows?`<textarea ${attrs} rows="${rows}">${esc(value)}</textarea>`:`<input ${attrs} value="${esc(value)}">`}</label>`;
  }
  const group=(a,b)=>`<div class="field-pair">${a}${b}</div>`;
  const action=(id,text,cls="",disabled=false)=>`<button type="button" data-op="${id}" class="${cls}" ${disabled?"disabled":""}>${text}</button>`;
  function photo(item) {
    return `<div class="photo">${item.image?`<img alt="当前图片" src="${esc(imageSrc(item.image))}">`:""}
      <div><label class="upload">${item.image?"替换": "＋ 添加"}${key==="profile"?"头像":"封面图"}<input type="file" accept="image/jpeg,image/png,image/webp" id="upload"></label>
      ${item.image?action("remove-photo","移除","quiet"):""}<small>JPG / PNG / WebP，将自动压缩</small></div></div>`;
  }
  function links(item) {
    return group(field("url","外部链接",1500,item.url,0,"https://…"),field("linkText","链接文字",60,item.linkText,0,"例如  阅读论文、查看项目"));
  }
  function profile() {
    return `<div class="panel"><h2>首页与个人资料</h2>${photo(doc)}
      ${group(field("brand","网站名称",40,doc.brand),field("name","姓名 / 首页大标题",80,doc.name,0,"留空沿用星图封面标题"))}
      ${group(field("role","身份 / 职位",160,doc.role),field("location","所在地点",100,doc.location))}
      ${field("intro","首页简介",600,doc.intro,3)}
      ${field("bio","关于我的正文",20000,doc.bio,7)}
      ${group(field("email","公开邮箱",254,doc.email),field("label","分栏名称",20,doc.label))}
      ${links(doc)}</div>`;
  }
  function itemEditor(row) {
    if (!row) return '<p class="empty">还没有条目。点击「新增条目」开始编辑。</p>';
    const track=`<label class="field">关联研究方向<select data-field="track">${Object.entries(tracks).map(([id,t])=>`<option value="${id}" ${row.track===id?"selected":""}>${t}</option>`).join("")}</select></label>`;
    return `<div class="item-edit" data-row>
      <div class="row-head"><h2>编辑条目</h2><div>${action("up","↑ 上移","quiet",!chosen)}${action("down","↓ 下移","quiet",chosen===doc.entries.length-1)}${action("remove","移除","quiet danger")}</div></div>
      ${field("title","标题",180,row.title,0,key==="research-log"?"论文或成果名称":"输入条目标题")}
      ${group(field("period","时间 / 时间段",90,row.period,0,"例如  2025.09 — 至今"),track)}
      ${field("summary","列表摘要",1500,row.summary,3)}
      ${field("detail","详情正文",60000,row.detail,8,"空行可分隔段落")}
      ${photo(row)}${links(row)}
    </div>`;
  }
  function entries() {
    return `<div class="panel list-panel">
      <div class="row-head"><h2>分栏条目 <small>${doc.entries.length}</small></h2>${action("add","＋ 新增条目","outline")}</div>
      <div class="item-list">${doc.entries.map((row,i)=>`<button data-select="${i}" aria-pressed="${i===chosen}"><small>${String(i+1).padStart(2,"0")}</small><span>${esc(row.title||"未命名条目")}</span></button>`).join("")}</div>
      ${itemEditor(current())}</div>`;
  }
  function sectionFields() {
    return `<div class="panel">${field("label","分栏名称",20,doc.label)}${field("intro","分栏导语",600,doc.intro,3)}
    ${key==="journal"?'<a class="back-link" href="#journal">← 返回日志写作台</a>':""}</div>${doc.entries?entries():""}`;
  }
  function validLink(value) {
    if (!value) return true;
    try {
      const url=new URL(value);
      return /^https:\/\//i.test(value) && url.protocol==="https:" && !url.username && !url.password;
    } catch {return false;}
  }
  function previewCard(item) {
    const title=item.title||item.name||item.brand||"未命名条目";
    return `<article class="proof-card">${item.image?`<img alt="" src="${esc(imageSrc(item.image))}">`:""}
      <small>${[item.period,tracks[item.track]&&item.track?tracks[item.track]:"",item.role,item.location].filter(Boolean).map(esc).join(" · ")}</small>
      <h2>${esc(title)}</h2><p>${esc(item.summary)}</p><p>${esc(item.detail||item.bio)}</p><p>${esc(item.email)}</p>
      ${item.url && validLink(item.url)?`<a class="back-link" href="${esc(item.url)}" rel="noopener noreferrer" target="_blank">${esc(item.linkText||new URL(item.url).hostname)} ↗</a>`:""}</article>`;
  }
  function proof() {
    return `<div class="panel proof"><small>内容预览　/　仅你可见</small><h2>${esc(doc.label)}</h2><p>${esc(doc.intro)}</p>
    ${key==="profile"?previewCard(doc):doc.entries?.map(previewCard).join("")||""}</div>`;
  }
  function paint() {
    view.innerHTML=`<div class="head-title"><div><p class="desk-code">0${keys.indexOf(key)}　/　${key.toUpperCase()}</p>
    <h1>${key==="journal"?"日志分栏设置":sections[key].label}</h1></div>${action("preview",preview?"返回编辑":"预览内容","outline")}</div>
    <fieldset id="fields">${preview?proof():key==="profile"?profile():sectionFields()}</fieldset>
    <div class="commit-bar"><div><output id="feedback"></output>${state.draft?action("discard","放弃草稿","quiet danger"):""}</div>
    <div>${action("draft","保存草稿","outline")}${action("publish","发布此分栏","primary")}</div></div>`;
    renderState();
  }
  function pending(value) {
    busy=value;
    view.inert=value;
    $("signout").disabled=value;
    renderState();
  }
  async function save(op) {
    if (busy || !doc || locked) return;
    const publish=op==="publish", discard=op==="discard";
    if (!discard) {
      const rows=doc.entries || [doc];
      const invalid=rows.findIndex(row=>!validLink(row.url) || (publish && doc.entries && !row.title?.trim()));
      if (invalid>=0) {
        chosen=invalid; preview=false; paint();
        const name=!validLink(rows[invalid].url)?"url":"title";
        view.querySelector(`[data-field="${name}"]`)?.focus();
        note(name==="url"?"请填写有效的 HTTPS 链接，或留空。":"请填写条目标题。",true);
        return;
      }
      if (publish && (!doc.label.trim() || (key==="profile" && (!doc.brand.trim() || (doc.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(doc.email)))))) {
        note("请检查分栏名称、网站名称或公开邮箱。",true);
        window.scrollTo(0,0);
        return;
      }
    }
    if (discard && !confirm("放弃这个分栏的私密草稿和未保存更改？公开页面会保持原样。")) return;
    const before=state.live||seed[key];
    const removed=before.entries?.filter(a=>!doc.entries.some(b=>a.id===b.id)).length||0;
    if (publish && !confirm(`确认发布「${doc.label}」的全部修改？${removed?"将从公开页面移除 "+removed+" 条内容。":""}其他分栏和日志文章不受影响。`)) return;
    pending(true);
    try {
      const value=await request("section-"+op,{key,revision:state.revision,doc:discard?undefined:doc});
      if (locked) return;
      const drafts=state.drafts.filter(id=>id!==key);
      if (value.draft) drafts.push(key);
      state={...state,...value,drafts};
      doc=structuredClone(state.draft||state.live||seed[key]);
      dirty=false;
      if (discard) {chosen=0;preview=false;}
      navigation();
      paint();
      note(publish?"已发布。可在「查看公开页面」核对。":discard?"已放弃草稿，公开内容未变。":"草稿已保存，只有你可见。");
    } catch(error) { report(error); }
    finally { pending(false); if (status.classList.contains("problem") && $("feedback")) $("feedback").textContent=status.textContent; }
  }
  async function open(force=false) {
    if (locked) return;
    const next=readRoute();
    if (!force && next===route) return;
    if (!force && (busy || (dirty && !confirm("切换分栏会放弃尚未保存的修改。要继续吗？")))) {
      history.replaceState(history.state,"","#"+route);
      return;
    }
    const turn=++generation;
    route=next;
    key=route.startsWith("journal")?"journal":route;
    dirty=preview=false;
    doc=null;
    chosen=0;
    view.hidden=logs.hidden=true;
    view.replaceChildren();
    note("正在读取分栏…");
    try {
      const data=await request("manage?key="+encodeURIComponent(key));
      if (turn!==generation) return;
      state=data;
      clearTimeout(expiry);
      expiry=setTimeout(lock,Math.max(0,state.expires*1000-Date.now()));
      navigation();
      note("");
      if (journalMode()) {
        logs.hidden=false;
        draw();
        await desk.sync();
      } else {
        doc=structuredClone(state.draft||state.live||seed[key]);
        view.hidden=false;
        paint();
      }
      if (turn===generation) window.scrollTo(0,0);
    } catch(error) {
      if (turn!==generation || locked) return;
      note("分栏加载失败。",true);
      status.insertAdjacentHTML("beforeend",action("reload","重试","outline"));
    }
  }
  async function upload(file) {
    if (busy || !file || !current()) return;
    if (!["image/jpeg","image/png","image/webp"].includes(file.type) || file.size>20*1024*1024) {
      alert("请选择不超过 20 MB 的 JPG、PNG 或 WebP 图片。");return;
    }
    pending(true);
    let bitmap;
    try {
      bitmap=await createImageBitmap(file);
      const canvas=document.createElement("canvas");
      let scale=Math.min(1,(key==="profile"?560:1440)/Math.max(bitmap.width,bitmap.height));
      for (let attempt=0;attempt<8;attempt++,scale*=.8) {
        canvas.width=Math.max(1,Math.round(bitmap.width*scale));
        canvas.height=Math.max(1,Math.round(bitmap.height*scale));
        canvas.getContext("2d").drawImage(bitmap,0,0,canvas.width,canvas.height);
        const encoded=canvas.toDataURL("image/webp",.84);
        if (encoded.startsWith("data:image/webp;") && encoded.length<235000 && !locked) {
          current().image=encoded;modified();paint();return;
        }
      }
      throw new Error();
    } catch { alert("无法处理图片，请换一张图片或用支持 WebP 的浏览器重试。"); }
    finally {bitmap?.close();pending(false);}
  }
  view.addEventListener("input",event=>{
    const input=event.target, field=input.dataset.field;
    if (!field || !doc) return;
    const item=input.closest("[data-row]")?current():doc;
    item[field]=input.value;
    if (field==="title") view.querySelector('[data-select][aria-pressed="true"] span').textContent=input.value||"未命名条目";
    modified();
  });
  view.addEventListener("change",event=>{
    if (event.target.id==="upload") upload(event.target.files[0]);
  });
  status.addEventListener("click",event=>{if(event.target.closest("[data-op=reload]")) open(true);});
  view.addEventListener("click",event=>{
    const button=event.target.closest("button");
    if (!button || busy || !doc) return;
    const op=button.dataset.op;
    const rows=doc.entries;
    if (["draft","publish","discard"].includes(op)) return save(op);
    if (op==="preview") {
      preview=!preview;
      paint();
      window.scrollTo(0,0);
      return;
    }
    if (button.hasAttribute("data-select")) chosen=Number(button.dataset.select);
    else {
      if (op==="add") {
        if (rows.length>=200) return alert("每个分栏最多保存 200 条内容。");
        rows.unshift({id:"item-"+crypto.randomUUID(),kind:sections[key].kind,title:"",track:"",summary:"",detail:"",period:""});
        chosen=0;
      } else if (op==="remove") {
        if (!confirm("从编辑稿中移除这条内容？发布分栏后公开页面才会更新。")) return;
        rows.splice(chosen,1);
        chosen=Math.max(0,Math.min(chosen,rows.length-1));
      } else if (op==="up" || op==="down") {
        const to=chosen+(op==="up"?-1:1);
        if (!rows[to]) return;
        [rows[to],rows[chosen]]=[rows[chosen],rows[to]];
        chosen=to;
      } else if (op==="remove-photo") current().image="";
      else return;
      modified();
    }
    paint();
    if (op==="add") view.querySelector('[data-field="title"]').focus();
    if (button.hasAttribute("data-select") || op==="up" || op==="down") {
      view.querySelector('[aria-pressed="true"]')?.scrollIntoView({block:"nearest"});
    }
  });
  $("signout").addEventListener("click",async()=>{
    if (busy || (dirty && !confirm("还有未保存的修改，确认退出登录？"))) return;
    try {
      await request("logout",{});
      lock();
      channel?.postMessage("logout");
      location.replace(website+"#journal");
    } catch (error) {report(error);}
  });
  if (channel) channel.onmessage=event=>{ if (event.data==="logout") lock(); };
  window.addEventListener("keydown",event=>{
    if (doc && (event.ctrlKey||event.metaKey) && event.key.toLowerCase()==="s") {
      event.preventDefault();save("draft");
    }
  });
  window.addEventListener("beforeunload",event=>{
    if (dirty || busy) {event.preventDefault();event.returnValue="";}
  });
  window.addEventListener("hashchange",()=>open());
  window.addEventListener("pagehide",lock);
  window.addEventListener("pageshow",event=>{if(event.persisted) location.reload();});
  document.addEventListener("visibilitychange",()=>{
    if (!document.hidden && !locked && key && !journalMode() && !busy) {
      const turn=generation;
      request("manage?key="+key).then(remote=>{
        if (turn!==generation || busy || !state || state.revision===remote.revision) return;
        if (dirty) note("其他窗口已修改此分栏，请保留本页修改后刷新。",true);
        else open(true);
      }).catch(()=>{});
    }
  });
  open(true);
})();
