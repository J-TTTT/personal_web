// The public route never receives draft content. Only the owner desk asks for private data.
window.createJournal = function createJournal(options) {
  "use strict";
  const { esc, language, published, onChange, onRefresh } = options;
  const dialog = document.getElementById("journal-editor");
  const key = "fieldnotes-journal-v1";
  const words = {
    write:"写日志|寫日誌|Write a post|Escrever|Escribir|Écrire|글쓰기|記事を書く|اكتب تدوينة|Написать|Schreiben",
    list:"全部日志|全部日誌|All posts|Todos os artigos|Todos los artículos|Tous les articles|모든 글|記事一覧|جميع المقالات|Все записи|Alle Beiträge",
    drafts:"草稿箱|草稿匣|Drafts|Rascunhos|Borradores|Brouillons|임시 저장|下書き|المسودات|Черновики|Entwürfe",
    sample:"示例|範例|Example|Exemplo|Ejemplo|Exemple|예시|例|مثال|Пример|Beispiel",
    backup:"导出备份|匯出備份|Back up|Exportar|Exportar|Exporter|백업|バックアップ|نسخ احتياطي|Экспорт|Sichern",
    import:"导入备份|匯入備份|Import|Importar|Importar|Importer|가져오기|読み込む|استيراد|Импорт|Importieren",
    export:"导出分享页|匯出分享頁|Export HTML|Exportar HTML|Exportar HTML|Exporter en HTML|HTML 내보내기|HTML 保存|تصدير HTML|Скачать HTML|HTML speichern",
    edit:"编辑|編輯|Edit|Editar|Editar|Modifier|편집|編集|تحرير|Изменить|Bearbeiten",
    remove:"删除|刪除|Delete|Excluir|Eliminar|Supprimer|삭제|削除|حذف|Удалить|Löschen",
    preview:"预览|預覽|Preview", back:"继续写|繼續寫|Keep writing",
    save:"公开发布|公開發布|Publish", update:"发布更新|發布更新|Publish changes", draft:"保存草稿|儲存草稿|Save draft",
    login:"站长登录|站長登入|Owner sign-in|Entrar|Acceso del autor|Connexion auteur|관리자 로그인|管理者ログイン|دخول المالك|Вход автора|Anmelden",
    logout:"退出登录|登出|Sign out", withdraw:"转为私密草稿|轉為私密草稿|Unpublish",
    withdrawConfirm:"确认从网站撤下这篇文章？已有的编辑草稿会保留。|確認撤下這篇文章？|Unpublish this article and keep the draft?",
    publishConfirm:"确认公开发布？所有访客都能阅读这版内容。|確認公開發布？所有訪客都能閱讀這版內容。|Publish this version for everyone to read?",
    setup:"站长首次设置|站長首次設定|Set up owner login",
    denied:"此 GitHub 账号没有站长权限。|此帳號沒有站長權限。|This account is not the owner.",
    cancelled:"登录已取消或过期，请重试。|登入已取消或過期。|Sign-in cancelled or expired.",
    offline:"暂时无法连接日志服务。|暫時無法連接日誌服務。|Journal service unavailable.",
    visit:"打开在线日志|開啟線上日誌|Open live journal", localInfo:"请前往正式网站阅读日志，站长可用 GitHub 登录。|請前往正式網站閱讀日誌，站長可用 GitHub 登入。|Open the live journal to read or sign in with GitHub.",
    retry:"重新连接|重新連接|Retry", working:"正在保存…|正在儲存…|Saving…",
    private:"私密草稿|私密草稿|Private drafts", noPosts:"还没有公开日志。|還沒有公開日誌。|No published posts yet.",
    public:"已发布|已發布|Published", old:"导入本机旧稿|匯入本機舊稿|Import local notes",
    oldConfirm:"把本机旧版的文章和草稿复制到私密草稿箱？不会自动发布或删除原件。|複製到私密草稿箱？|Copy local notes into private drafts? No posts will be published or deleted.",
    loading:"正在读取日志…|正在讀取日誌…|Loading posts…", again:"登录已过期，请重新登录。|登入已過期。|Your session expired. Sign in again.",
    backupNote:"备份包含私密草稿，请妥善保管。|備份包含私密草稿。|Your backup contains private drafts.",
    copy:"复制文章链接|複製文章連結|Copy link", copied:"已复制链接|已複製連結|Copied",
    title:"标题|標題|Title", date:"日期|日期|Date", category:"标签（选填）|標籤（選填）|Tag (optional)",
    body:"正文|內文|Body", close:"关闭|關閉|Close", unnamed:"未命名草稿|未命名草稿|Untitled draft",
    prompt:"今天有什么值得记下？|今天有什麼值得記下？|What would you like to remember?",
    note:"自动保存为私密草稿。点「应用设置」才会更新内容和可见性，隐藏整个分栏时所有文章仅站长可见。|只會自動儲存至私密草稿箱，發布後訪客才會看見。|Autosaved privately. Visitors only see the version you publish.",
    required:"请填写标题、日期和正文。|請填寫標題、日期和內文。|Enter a title, date and text.",
    confirm:"确认永久删除这篇内容？|確認永久刪除這篇內容？|Permanently delete this entry?",
    leave:"更改未能保存，仍要退出吗？|變更未能儲存，仍要離開嗎？|Changes could not be saved. Discard them?",
    stored:"草稿已自动保存|草稿已自動儲存|Draft saved automatically",
    failed:"保存未完成，请检查网络后重试。|儲存未完成，請重試。|Save failed. Please retry.",
    stale:"其他设备已更新日志，请先复制当前文字再刷新。|資料已更新，請先複製再重新整理。|Another device made changes. Copy your edits before refreshing.",
    invalid:"无法读取这份日志备份。|無法讀取這份日誌備份。|Invalid journal backup.",
    restored:"已导入私密草稿，重复内容已跳过。|已匯入私密草稿。|Imported as private drafts. Duplicates skipped.",
    empty:"还没有草稿|還沒有草稿|No drafts yet"
  };
  function t(name) {
    const options = words[name].split("|");
    return options[language()] || options[2];
  }

  const excerpt = text => {
    const chars = Array.from(text.split("\n")[0]);
    return chars.slice(0,70).join("") + (chars.length > 70 ? "…" : "");
  };
  const today = () => {
    const now = new Date();
    return new Date(now - now.getTimezoneOffset()*60000).toISOString().slice(0,10);
  };
  const newId = () => "post-" + crypto.getRandomValues(new Uint32Array(3)).join("-");
  const route = id => "#journal/" + encodeURIComponent(id);
  const blank = () => ({ posts:[], drafts:[] });
  const dateOK = s => /^\d{4}-\d\d-\d\d$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().startsWith(s);
  function decode(json) {
    const data = JSON.parse(json);
    if (data.version !== 1) throw new Error("Incorrect version");
    const result = blank();
    for (const group of ["posts","drafts"]) {
      if (!Array.isArray(data[group])) throw new Error(group);
      const ids = new Set();
      result[group] = data[group].map(({ id, title, tag, period, detail, titleEn, tagEn, detailEn, visibility }) => {
        if (![id,title,tag,period,detail].every(s => typeof s === "string") ||
            !/^post-\d+-\d+-\d+$/.test(id) || ids.has(id) ||
            (period && !dateOK(period)) || (group === "posts" && !(title.trim() && period && detail.trim()))) {
          throw new Error("Invalid record");
        }
        ids.add(id);
        const item={id,title,tag,period,detail};
        for (const [key,value] of Object.entries({titleEn,tagEn,detailEn})) if (typeof value==="string") item[key]=value;
        if (["public","unlisted","private"].includes(visibility)) item.visibility=visibility;
        return item;
      });
    }
    return result;
  }
  const service = "https://tangjh-field-journal.561809993.workers.dev";
  const onDesk = location.origin===service;
  const base = (onDesk ? "" : service)+"/api/journal/";
  const live = "https://tangjh-jt.cv";
  const feed = location.origin===live ? options.publicFeed : null;
  const locationURL = new URL(location.href);
  const authMessage = locationURL.searchParams.get("journalAuth");
  const channel = typeof BroadcastChannel === "function" ? new BroadcastChannel("journal-session") : null;
  let shelf=blank(), owner=false, revision=null, expiry, editor=null, timer;
  let ready=false, offline=false, notice="", busy=false, epoch=0, synced=false;
  if (feed?.value) {
    shelf.posts=feed.value;
    ready=true;
  }
  const isJournal = () => /^#journal(?:$|[/?])/.test(location.hash);
  const hasLegacy = () => { try {return owner && !!localStorage.getItem(key);} catch {return false;} };
  if (authMessage) {
    notice = ["denied","cancelled","setup"].includes(authMessage) ? authMessage : "offline";
    locationURL.searchParams.delete("journalAuth");
    history.replaceState(history.state,"",locationURL.href);
  }
  function entries() {
    const posts = [...shelf.posts.map(e=>({...e,managed:true})),...published];
    return posts.map(e=>!onDesk && language()===2 ? {...e,title:e.titleEn||e.title,tag:e.tagEn||e.tag,detail:e.detailEn||e.detail} : e).map(e=>({...e,kind:"post",summary:e.summary||excerpt(e.detail||"")}))
      .sort((a,b)=>(b.period||"").localeCompare(a.period||""));
  }
  async function api(op,data) {
    const res = await fetch(base+op,{
      method:data ? "POST" : "GET", credentials:op==="posts" ? "omit" : "same-origin",
      cache:"no-store",redirect:"error",signal:AbortSignal.timeout(16000),
      ...(data && {headers:{"Content-Type":"application/json"},body:JSON.stringify(data)})
    });
    if (!res.ok) throw Object.assign(new Error("Journal"),{status:res.status});
    return res.json();
  }
  function lock(message="") {
    epoch++;
    clearTimeout(expiry);
    clearTimeout(timer);
    if (dialog.open) closeDialog();
    shelf.drafts=[];
    owner=false;
    revision=null;
    synced=false;
    notice=message;
  }
  function refreshUI() { onRefresh(); }
  // Only the public page receives a feed. The desk always loads its own
  // authenticated state directly and never passes it to the browser cache.
  if (feed) feed.onchange=()=>{
    ready=feed.value!==null;
    offline=feed.failed;
    if (ready) shelf.posts=feed.value;
    refreshUI();
  };
  async function sync() {
    if (feed) return feed.refresh();
    if (busy || editor || dialog.open) return;
    const turn=++epoch;
    try {
      const [feed,desk]=await Promise.all([api("posts"),onDesk && isJournal()?api("me"):null]);
      if (turn!==epoch || busy || dialog.open) return;
      const previous=JSON.stringify([shelf,owner,offline,ready]);
      if (desk?.owner && onDesk) {
        owner=true;
        synced=true;
        revision=desk.revision;
        shelf={posts:desk.posts,drafts:desk.drafts};
        clearTimeout(expiry);
        expiry=setTimeout(()=>{ lock("again"); refreshUI(); },Math.max(0,desk.expires*1000-Date.now()));
      } else {
        if(owner) lock();
        shelf={posts:feed.posts,drafts:[]};
      }
      offline=false;
      ready=true;
      if (previous!==JSON.stringify([shelf,owner,offline,ready])) refreshUI();
    } catch {
      if (turn!==epoch || busy || dialog.open) return;
      if (owner) lock();
      offline=true;
      ready=true;
      refreshUI();
    }
  }
  async function change(op,data) {
    if (!owner || !synced) return false;
    const turn=epoch;
    try {
      const result=await api(op,{ ...data,revision });
      if (epoch!==turn || !owner) return false;
      revision=result.revision;
      if (op==="publish" && result.item) Object.assign(data.item,result.item);
      return true;
    } catch(error) {
      if (epoch!==turn) return false;
      if (error.status===401) {lock("again"); refreshUI(); return false;}
      const message=t(error.status===409?"stale":error.status===400||error.status===413?"invalid":"failed");
      const out=dialog.open && dialog.querySelector("output");
      if (out) out.textContent=message;
      else alert(message);
      return false;
    }
  }
  const button=(action,label=action,cls="")=>`<button type="button" class="${cls}" data-journal="${action}">${t(label)}</button>`;
  const marker=e=>`<small>${owner&&e.visibility==="private"?"私密":owner&&e.visibility==="unlisted"?"仅链接":t("public")}</small>`;
  function actions() {
    const all=`<button type="button" data-jump="entries">${t("list")} <span aria-hidden="true">↓</span></button>`;
    if (offline && !onDesk && location.origin!==live) return button("visit");
    if (!owner) return all+(offline ? button("retry") : "")+(onDesk ? button("login","login","sign-in") : "");
    return `<button type="button" data-journal="write"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 16 16 4l4 4L8 20H4zM14 6l4 4"/></svg>${t("write")}</button>
      <button type="button" data-journal="drafts">${t("drafts")} <b data-count>${shelf.drafts.length}</b></button>${all}`;
  }
  function archive(number = "01") {
    const rows = entries().map(e => `<a class="journal-row" href="${esc(route(e.id))}">
      <time dir="ltr">${esc(e.period)}</time><div><div class="post-meta">${esc(e.tag)}${marker(e)}</div>
      <h3 dir="auto">${esc(e.title)}</h3><p dir="auto">${esc(e.summary)}</p></div><span aria-hidden="true">↗</span></a>`).join("");
    const tools = owner ? `<div class="journal-tools"><span class="desk-owner">J-TTTT</span>
      ${hasLegacy()?button("old"):""}${button("backup")}${button("import")}${button("logout")}
      <input type="file" id="journal-file" hidden accept=".json,application/json"></div>`:"";
    const info=offline && !feed ? (location.origin===live || onDesk?"offline":"localInfo") : notice;
    return `<section class="archive"><header><h2 class="list-heading" tabindex="-1" id="entries"><span class="index-tag" aria-hidden="true">${esc(number)}</span>${t("list")}</h2>
      ${tools}</header>
      ${info?`<p role="status" class="desk-state">${t(info)}</p>`:""}
      ${rows || (!info ? `<p class="desk-state">${feed && offline ? options.retryLabel() : t(ready?"noPosts":"loading")}</p>` : "")}</section>`;
  }
  function article(e) {
    const draft=shelf.drafts.some(d=>d.id===e.id);
    const canEdit=owner && e.managed;
    return `<div class="inner"><article class="reading-sheet log-sheet" data-id="${esc(e.id)}">
      <div class="reading-strip" dir="ltr"><span>09　/　FIELD JOURNAL</span><time>${esc(e.period)}</time></div>
      <div class="reading-body"><header class="reading-head"><div class="post-meta">${esc(e.tag)}${marker(e)}</div>
      <h1 id="page-title" dir="auto" tabindex="-1">${esc(e.title)}</h1>
      <div class="journal-tools">${canEdit && e.share?`<a href="/api/journal/share/${esc(e.share)}" target="_blank" rel="noreferrer">打开分享链接 ↗</a>`:""}${canEdit?button("edit",draft?"back":"edit"):""}${button("copy")}${button("export")}${canEdit?button("withdraw","withdraw","danger")+button("logout"):""}</div></header>
      <div dir="auto" class="log-prose">${esc(e.detail)}</div></div></article></div>`;
  }
  function download(filename,type,text) {
    const file = new Blob([text],{type:type + ";charset=utf-8"});
    const a = document.createElement("a");
    a.download = filename;
    a.href = URL.createObjectURL(file);
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href),60000);
  }
  function share(e) {
    const safeName = e.title.replace(/[\\/:*?"<>|]/g,"-").slice(0,64);
    download(`${e.period}-${safeName}.html`, "text/html", `<!doctype html>
<html lang="${esc(document.documentElement.lang)}"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(e.title)}</title>
<style>
body{margin:0 auto;max-width:44em;background:radial-gradient(ellipse at top right,#144467,transparent 55%) no-repeat #050d1c;color:#ecf6ff;font:17px/1.95 system-ui,sans-serif;padding:7vh 6vw;min-height:90vh;overflow-wrap:anywhere}
header{font:14px monospace;color:#89edff;border-top:2px solid;padding-top:18px}
h1{line-height:1.4;margin:1.5em 0 1em}article{white-space:pre-wrap}
@media print{body,header{color:black;background:white}}
</style><header>✧　FIELD JOURNAL　 /　${esc(e.period)}　${esc(e.tag)}</header>
<h1 dir="auto">${esc(e.title)}</h1><article dir="auto">${esc(e.detail)}</article></html>`);
  }
  async function importDrafts(source) {
    let incoming;
    try { incoming=decode(source); } catch { alert(t("invalid"));return; }
    const known=[...shelf.drafts,...shelf.posts];
    const items=[];
    for (const item of [...incoming.drafts,...incoming.posts]) {
      if (known.some(e=>["title","tag","period","detail"].every(k=>e[k]===item[k]))) continue;
      const copy={ ...item,id:newId() };
      items.push(copy);
      known.push(copy);
    }
    if (items.length && !(await change("import",{items}))) return;
    shelf.drafts.unshift(...items);
    refreshUI();
    alert(t("restored"));
  }
  document.addEventListener("change",async event=>{
    if (!owner || busy || event.target.id!=="journal-file") return;
    const file=event.target.files[0];
    event.target.value="";
    if (!file) return;
    busy=true;
    try { await importDrafts(await file.text()); } finally { busy=false; }
  });

  function header(title) {
    return `<header><div><div dir="ltr" class="editor-code">07　 /　FIELD JOURNAL</div>
      <h2 id="editor-title">${t(title)}</h2></div><button type="button" data-journal="close" aria-label="${t("close")}">×</button></header>`;
  }
  function showDrafts() {
    dialog.innerHTML = header("private") + `<div class="draft-list">${shelf.drafts.map(d =>
      `<div data-id="${esc(d.id)}"><button type="button" data-journal="resume">
        <time dir="ltr">${esc(d.period)}</time><strong>${esc(d.title || d.detail.slice(0,30) || t("unnamed"))}</strong>
      </button>${button("drop","remove","danger")}</div>`).join("") || `<p>${t("empty")}</p>`}</div>`;
    if (!dialog.open) dialog.showModal();
  }
  function edit(record) {
    const e = record || { id:newId(), title:"", tag:"", detail:"", period:today() };
    editor = { id:e.id, dirty:false, version:0 };
    dialog.innerHTML = header(record ? "edit" : "write") + `
      <form class="log-editor" novalidate>
        <div class="log-fields">
          <label>${t("title")}<input type="text" name="title" dir="auto" maxlength="140" required></label>
          <div class="log-attributes"><label>${t("date")}<input name="period" type="date" required></label>
          <label>${t("category")}<input type="text" dir="auto" name="tag" maxlength="30"></label></div>
          <label>${t("body")}<textarea maxlength="100000" name="detail" dir="auto" placeholder="${t("prompt")}" required></textarea></label>
          <label>保存后的可见性<select name="visibility"><option value="public">公开</option><option value="private">私密</option><option value="unlisted">仅链接访问</option></select></label>
          <details class="english"><summary>英文版 · English</summary><label>Title<input name="titleEn" maxlength="140"></label><label>Category<input name="tagEn" maxlength="30"></label><label>Article<textarea name="detailEn" maxlength="100000"></textarea></label></details>
        </div>
        <div class="log-preview" hidden></div>
        <p class="log-note">${t("note")}</p>
        <footer><output role="status"></output><div class="journal-tools">
          ${button("preview")}${button("draft")}<button class="primary" type="submit">应用设置</button>
        </div></footer>
      </form>`;
    const form = dialog.querySelector("form");
    for (const name of ["title","tag","detail","period","titleEn","tagEn","detailEn","visibility"]) form.elements.namedItem(name).value = e[name] || (name==="visibility"?"public":"");
    form.oninput = () => {
      editor.version++;
      editor.dirty=true;
      form.querySelector("output").textContent="";
      clearTimeout(timer);
      timer=setTimeout(saveDraft,1300);
    };
    form.onsubmit=async event=>{
      event.preventDefault();
      if (!owner || busy) return;
      const item=readForm();
      if (!item.title || !item.detail.trim() || !dateOK(item.period)) {
        form.querySelector("output").textContent=t("required");
        return;
      }
      if (!confirm(item.visibility==="private"?"应用修改并仅保留站长访问？":item.visibility==="unlisted"?"仅链接访问。任何拿到链接的人都能查看，确认继续？":t("publishConfirm"))) return;
      await finishEdit(async()=>{
        if (!await change("publish",{item})) return;
        shelf.posts=[item,...shelf.posts.filter(e=>e.id!==item.id)];
        shelf.drafts=shelf.drafts.filter(e=>e.id!==item.id);
        closeDialog();
        onChange(route(item.id));
      });
    };
    if (!dialog.open) dialog.showModal();
    form.elements.namedItem("title").focus();
  }
  function readForm() {
    const fields=Object.fromEntries(new FormData(dialog.querySelector("form")));
    return {id:editor.id,...fields,title:fields.title.trim(),tag:fields.tag.trim()};
  }
  // Finish any in-flight autosave before publishing. A slow response must
  // never restore a superseded draft or mark new keystrokes as saved.
  async function saveDraft() {
    const active=editor;
    if (!owner || !active?.dirty) return true;
    if (active.pending) return active.pending;
    const version=active.version;
    const item=readForm();
    dialog.querySelector("output").textContent=t("working");
    active.pending=change("draft",{item}).then(ok=>{
      if (!ok || active!==editor) return false;
      shelf.drafts=[item,...shelf.drafts.filter(e=>e.id!==item.id)];
      if (version===active.version) {
        active.dirty=false;
        dialog.querySelector("output").textContent=t("stored");
      }
      return true;
    }).finally(()=>{
      active.pending=null;
      if (active===editor && active.version!==version && !busy) {
        clearTimeout(timer);
        timer=setTimeout(saveDraft,900);
      }
    });
    return active.pending;
  }
  async function finishEdit(action) {
    if (busy || !editor) return;
    busy=true;
    clearTimeout(timer);
    const active=editor;
    const freeze=flag=>{
      dialog.querySelectorAll("input,textarea").forEach(el=>el.readOnly=flag);
      dialog.querySelectorAll("button").forEach(el=>el.disabled=flag);
    };
    freeze(true);
    try {
      await active.pending;
      if (owner && active===editor) await action();
    } finally {
      freeze(false);
      busy=false;
    }
  }
  function closeDialog() {
    clearTimeout(timer);
    editor=null;
    dialog.close();
    dialog.replaceChildren();
    const count=document.querySelector("[data-journal=drafts] [data-count]");
    if (count) count.textContent=shelf.drafts.length;
    const editButton=document.querySelector(".log-sheet [data-journal=edit]");
    if (editButton) {
      const id=editButton.closest("[data-id]").dataset.id;
      editButton.textContent=t(shelf.drafts.some(e=>e.id===id)?"back":"edit");
    }
  }
  function dismiss() {
    if (busy) return;
    if (!editor) return closeDialog();
    return finishEdit(async()=>{
      if (await saveDraft() || (editor && confirm(t("leave")))) closeDialog();
    });
  }
  function preview(control) {
    const fields = dialog.querySelector(".log-fields");
    const page = dialog.querySelector(".log-preview");
    fields.hidden = !fields.hidden;
    page.hidden = !fields.hidden;
    control.textContent = t(fields.hidden ? "back" : "preview");
    if (!page.hidden) {
      const item = readForm();
      page.innerHTML = `<p class="post-meta">${esc(item.period)}　${esc(item.tag)}</p>
        <h2 dir="auto">${esc(item.title || t("unnamed"))}</h2><div class="log-prose" dir="auto">${esc(item.detail)}</div>`;
    }
  }
  dialog.addEventListener("cancel",event => { event.preventDefault(); dismiss(); });
  dialog.addEventListener("keydown",event => {
    if (editor && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
      event.preventDefault();
      saveDraft();
    }
  });
  window.addEventListener("beforeunload",event=>{
    if (editor?.dirty || busy) {event.preventDefault();event.returnValue="";}
  });
  window.addEventListener("pagehide",()=>{ if (owner) {lock();refreshUI();} });
  window.addEventListener("pageshow",event=>{if(!feed && event.persisted)sync();});
  window.addEventListener("hashchange",()=>{
    if (!isJournal() && owner && !dialog.open) lock();
    if (isJournal()) sync();
  });
  document.addEventListener("visibilitychange",()=>{
    if (document.hidden) {if (!busy && editor?.dirty) saveDraft();}
    else if (!feed) sync();
  });
  if (channel) channel.onmessage=event=>{
    if (event.data==="logout") {lock(); refreshUI();}
  };
  async function act(op,id,control) {
    if (op==="visit") {location.assign(live+"/#journal");return;}
    if (op==="login") {location.assign(service+"/api/journal/login");return;}
    if (op==="retry") {await sync();return;}
    if (op==="copy") {
      const url=live+"/"+route(id);
      try {await navigator.clipboard.writeText(url);control.textContent=t("copied");}
      catch {prompt(t("copy"),url);}
      return;
    }
    if (op==="export") {share(entries().find(e=>e.id===id));return;}
    if (!owner || busy) return;
    const draft=shelf.drafts.find(d=>d.id===id);
    switch(op) {
      case "write": return edit();
      case "drafts": return showDrafts();
      case "resume": return edit(draft);
      case "edit": return edit(draft || shelf.posts.find(e=>e.id===id));
      case "close": return dismiss();
      case "preview": return preview(control);
      case "draft":
        editor.dirty=true;
        return finishEdit(async()=>{ if (await saveDraft()) closeDialog(); });
      case "import": return document.getElementById("journal-file").click();
      case "backup":
        if (confirm(t("backupNote"))) download("journal-"+today()+".json","application/json",JSON.stringify({version:1,...shelf}));
        return;
    }
    busy=true;
    try {
      if (op==="logout") {
        await api("logout",{});
        lock();
        channel?.postMessage("logout");
        refreshUI();
        if (onDesk) location.replace(live+"/#journal");
      } else if (op==="old" && confirm(t("oldConfirm"))) {
        await importDrafts(localStorage.getItem(key));
      } else if (op==="drop" && confirm(t("confirm")) && await change("drop",{id})) {
        shelf.drafts=shelf.drafts.filter(e=>e.id!==id);
        showDrafts();
      } else if (op==="withdraw" && confirm(t("withdrawConfirm")) && await change("withdraw",{id})) {
        if (!draft) shelf.drafts.unshift(shelf.posts.find(e=>e.id===id));
        shelf.posts=shelf.posts.filter(e=>e.id!==id);
        onChange("#journal");
      }
    } finally {busy=false;}
  }
  document.addEventListener("click",event=>{
    const control=event.target.closest("[data-journal]");
    if (!control) return;
    const id=control.closest("[data-id]")?.dataset.id;
    act(control.dataset.journal,id,control).catch(()=>alert(t("failed")));
  });
  return { entries,actions,archive,article,sync,loginLabel:()=>t("login") };
};
