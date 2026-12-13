// A local writing desk for the static site. Drafts are separate from saved articles.
window.createJournal = function createJournal(options) {
  "use strict";
  const { esc, language, published, onChange } = options;
  const dialog = document.getElementById("journal-editor");
  const key = "fieldnotes-journal-v1";
  const words = {
    write:"写日志|寫日誌|Write a post|Escrever|Escribir|Écrire|글쓰기|記事を書く|اكتب تدوينة|Написать|Schreiben",
    list:"全部日志|全部日誌|All posts|Todos os artigos|Todos los artículos|Tous les articles|모든 글|記事一覧|جميع المقالات|Все записи|Alle Beiträge",
    drafts:"草稿箱|草稿匣|Drafts|Rascunhos|Borradores|Brouillons|임시 저장|下書き|المسودات|Черновики|Entwürfe",
    sample:"示例|範例|Example|Exemplo|Ejemplo|Exemple|예시|例|مثال|Пример|Beispiel",
    local:"仅本机|僅本機|Local only|Apenas local|Solo local|En local|로컬 전용|端末内のみ|محلي فقط|Локально|Nur lokal",
    backup:"导出备份|匯出備份|Back up|Exportar|Exportar|Exporter|백업|バックアップ|نسخ احتياطي|Экспорт|Sichern",
    import:"导入备份|匯入備份|Import|Importar|Importar|Importer|가져오기|読み込む|استيراد|Импорт|Importieren",
    export:"导出分享页|匯出分享頁|Export HTML|Exportar HTML|Exportar HTML|Exporter en HTML|HTML 내보내기|HTML 保存|تصدير HTML|Скачать HTML|HTML speichern",
    edit:"编辑|編輯|Edit|Editar|Editar|Modifier|편집|編集|تحرير|Изменить|Bearbeiten",
    remove:"删除|刪除|Delete|Excluir|Eliminar|Supprimer|삭제|削除|حذف|Удалить|Löschen",
    preview:"预览|預覽|Preview", back:"继续写|繼續寫|Keep writing",
    save:"保存日志|儲存日誌|Save post", draft:"保存草稿|儲存草稿|Save draft",
    title:"标题|標題|Title", date:"日期|日期|Date", category:"标签（选填）|標籤（選填）|Tag (optional)",
    body:"正文|內文|Body", close:"关闭|關閉|Close", unnamed:"未命名草稿|未命名草稿|Untitled draft",
    prompt:"今天有什么值得记下？|今天有什麼值得記下？|What would you like to remember?",
    note:"仅保存在当前浏览器。可导出单篇 HTML 分享，或备份全部日志和草稿。|僅儲存在目前的瀏覽器。可匯出單篇 HTML 分享，或備份全部日誌和草稿。|Saved in this browser. Export a single HTML page to share, or back up all posts and drafts.",
    required:"请填写标题、日期和正文。|請填寫標題、日期和內文。|Enter a title, date and text.",
    confirm:"确认永久删除这篇内容？|確認永久刪除這篇內容？|Permanently delete this entry?",
    leave:"更改未能保存，仍要退出吗？|變更未能儲存，仍要離開嗎？|Changes could not be saved. Discard them?",
    stored:"草稿已自动保存|草稿已自動儲存|Draft saved automatically",
    failed:"浏览器无法保存。请检查存储权限或剩余空间。|瀏覽器無法儲存。請檢查儲存權限或剩餘空間。|Could not save. Check browser storage permissions and space.",
    stale:"其他标签页有更新，请先复制更改再刷新。|其他分頁有更新，請先複製變更再重新整理。|Changes in another tab. Copy your edits before reloading.",
    invalid:"无法读取这份日志备份。|無法讀取這份日誌備份。|Invalid journal backup.",
    restored:"已导入日志和草稿，重复内容已跳过。|已匯入日誌和草稿，重複內容已略過。|Imported posts and drafts. Duplicates skipped.",
    empty:"还没有草稿|還沒有草稿|No drafts yet"
  };
  function t(name) {
    const options = words[name].split("|");
    return options[language()] || options[2];
  }

  const examples = [
    { id:"note-cloud", period:"2026-12-10", tag:"调试笔记", title:"点云里有两张桌子",
      detail:"明明只扫了一张桌子，转到侧面，却能看见两条几乎平行的桌沿。正面那张彩色截图看起来毫无破绽。\n\n我先关掉了颜色。把第一帧染成青色，最后一帧染成橙色，重叠的位置一下就清楚了。靠近相机的那条边几乎完全重合，另一头却慢慢岔开。\n\n现在每次合并点云，我都会留一张侧视图，固定同一个观察角度。下次再改配准参数，把两张图叠起来，先看远端那条桌沿有没有收拢。" },
    { id:"note-night", period:"2026-12-06", tag:"观星日记", title:"屋檐旁的三颗星",
      detail:"十点出门时，三颗排成一线的星刚好挨着屋檐。我在纸的右上角画下那道斜线，点了三个小点。\n\n半小时后回到同一块地砖上，最右边那颗已经离开了屋檐。我用另一支笔在原图上补了一遍，把两次的时间都写在旁边。\n\n这张纸后来夹进了观测手册。下次带上红光小灯，再试一次。" },
    { id:"note-review", period:"2026-11-28", tag:"经验分享", title:"复盘从一张失败截图开始",
      detail:"整理项目文件夹时，我发现自己只保存了最后跑通的画面。三周前那个反复出现的小错，已经记不清是怎么解决的了。\n\n我给下一次复盘留了三个问题。预期会看到什么？实际发生了什么？只改哪一步就能让差异消失？\n\n现在我把失败和成功的截图放在同一页，下面贴上能重现差异的最短操作。遇到相似问题，先翻这页，往往就能决定从哪里查起。" }
  ].map(e => ({ ...e, example:true }));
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
      result[group] = data[group].map(({ id, title, tag, period, detail }) => {
        if (![id,title,tag,period,detail].every(s => typeof s === "string") ||
            !/^post-\d+-\d+-\d+$/.test(id) || ids.has(id) ||
            (period && !dateOK(period)) || (group === "posts" && !(title.trim() && period && detail.trim()))) {
          throw new Error("Invalid record");
        }
        ids.add(id);
        return { id, title, tag, period, detail };
      });
    }
    return result;
  }
  let shelf = blank(), snapshot, warning = "";
  try {
    snapshot = localStorage.getItem(key);
    if (snapshot !== null) shelf = decode(snapshot);
  } catch { warning = "failed"; }
  function commit(next) {
    try {
      if (warning) throw new Error(warning);
      if (snapshot !== localStorage.getItem(key)) throw new Error("stale");
      const json = JSON.stringify({ version:1, ...next });
      localStorage.setItem(key,json);
      snapshot = json;
      shelf = next;
      return true;
    } catch (error) {
      const message = t(error.message === "stale" ? "stale" : "failed");
      const status = dialog.open && dialog.querySelector("[role=status]");
      if (status) status.textContent = message;
      else alert(message);
      return false;
    }
  }
  function entries() {
    const posts = [...shelf.posts.map(e => ({ ...e, local:true })), ...published];
    return (posts.length ? posts : examples)
      .map(e => ({ ...e, kind:"post", summary:e.summary || excerpt(e.detail || "") }))
      .sort((a,b) => (b.period || "").localeCompare(a.period || ""));
  }

  const button = (action,label=action,cls="") => `<button type="button" class="${cls}" data-journal="${action}">${t(label)}</button>`;
  const marker = e => e.example || e.local ? `<small>${t(e.example ? "sample" : "local")}</small>` : "";
  function actions() {
    return `<button type="button" data-journal="write"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 16 16 4l4 4L8 20H4zM14 6l4 4"/></svg>${t("write")}</button>
      <button type="button" data-jump="entries">${t("list")} <span aria-hidden="true">↓</span></button>
      <button type="button" data-journal="drafts">${t("drafts")} <b data-count>${shelf.drafts.length}</b></button>`;
  }
  function archive() {
    const rows = entries().map(e => `<a class="journal-row" href="${esc(route(e.id))}">
      <time dir="ltr">${esc(e.period)}</time><div><div class="post-meta">${esc(e.tag)}${marker(e)}</div>
      <h3 dir="auto">${esc(e.title)}</h3><p dir="auto">${esc(e.summary)}</p></div><span aria-hidden="true">↗</span></a>`).join("");
    return `<section class="archive"><header><h2 class="list-heading" tabindex="-1" id="entries"><span class="index-tag" aria-hidden="true">01</span>${t("list")}</h2>
      <div class="journal-tools"><button type="button" data-journal="backup" ${shelf.posts.length || shelf.drafts.length ? "" : "hidden"}>${t("backup")}</button>${button("import")}
      <input type="file" id="journal-file" hidden accept=".json,application/json"></div></header>
      ${warning ? `<p role="alert">${t(warning)}</p>` : ""}${rows}</section>`;
  }
  function article(e) {
    const draft = shelf.drafts.some(d => d.id === e.id);
    return `<div class="inner"><article class="reading-sheet log-sheet" data-id="${esc(e.id)}">
      <div class="reading-strip" dir="ltr"><span>07　/　FIELD JOURNAL</span><time>${esc(e.period)}</time></div>
      <div class="reading-body"><header class="reading-head"><div class="post-meta">${esc(e.tag)}${marker(e)}</div>
      <h1 id="page-title" dir="auto" tabindex="-1">${esc(e.title)}</h1>
      <div class="journal-tools">${e.local ? button("edit",draft ? "back" : "edit") : ""}${button("export")}${e.local ? button("remove","remove","danger") : ""}</div></header>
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
  async function importFile(file) {
    let incoming;
    try { incoming = decode(await file.text()); }
    catch { alert(t("invalid")); return; }
    const next = { posts:[...shelf.posts], drafts:[...shelf.drafts] };
    const reserved = new Set([...next.posts,...next.drafts,...published].map(e => e.id));
    const ids = new Map();
    // Never overwrite local work. Keep an imported post and its draft together.
    for (const group of ["posts","drafts"]) {
      for (const e of incoming[group]) {
        const same = next[group].find(x => ["period","title","detail","tag"].every(k => x[k] === e[k]));
        if (same) {
          if (!ids.has(e.id)) ids.set(e.id,same.id);
          continue;
        }
        let id = ids.get(e.id) || e.id;
        if ((!ids.has(e.id) && reserved.has(id)) || next[group].some(x => x.id === id)) id = newId();
        reserved.add(id);
        ids.set(e.id,id);
        next[group].push({ ...e,id });
      }
    }
    if (commit(next)) {
      onChange("#journal");
      alert(t("restored"));
    }
  }
  document.addEventListener("change",event => {
    if (event.target.id !== "journal-file") return;
    const file = event.target.files[0];
    event.target.value = "";
    if (file) importFile(file);
  });

  let editor = null, timer;
  function header(title) {
    return `<header><div><div dir="ltr" class="editor-code">07　 /　FIELD JOURNAL</div>
      <h2 id="editor-title">${t(title)}</h2></div><button type="button" data-journal="close" aria-label="${t("close")}">×</button></header>`;
  }
  function showDrafts() {
    dialog.innerHTML = header("drafts") + `<div class="draft-list">${shelf.drafts.map(d =>
      `<div data-id="${esc(d.id)}"><button type="button" data-journal="resume">
        <time dir="ltr">${esc(d.period)}</time><strong>${esc(d.title || d.detail.slice(0,30) || t("unnamed"))}</strong>
      </button>${button("drop","remove","danger")}</div>`).join("") || `<p>${t("empty")}</p>`}</div>`;
    if (!dialog.open) dialog.showModal();
  }
  function edit(record) {
    const e = record || { id:newId(), title:"", tag:"", detail:"", period:today() };
    editor = { id:e.id, dirty:false };
    dialog.innerHTML = header(record ? "edit" : "write") + `
      <form class="log-editor" novalidate>
        <div class="log-fields">
          <label>${t("title")}<input type="text" name="title" dir="auto" maxlength="140" required></label>
          <div class="log-attributes"><label>${t("date")}<input name="period" type="date" required></label>
          <label>${t("category")}<input type="text" dir="auto" name="tag" maxlength="30"></label></div>
          <label>${t("body")}<textarea name="detail" dir="auto" placeholder="${t("prompt")}" required></textarea></label>
        </div>
        <div class="log-preview" hidden></div>
        <p class="log-note">${t("note")}</p>
        <footer><output role="status"></output><div class="journal-tools">
          ${button("preview")}${button("draft")}<button class="primary" type="submit">${t("save")}</button>
        </div></footer>
      </form>`;
    const form = dialog.querySelector("form");
    for (const name of ["title","tag","detail","period"]) form.elements.namedItem(name).value = e[name];
    form.oninput = () => {
      editor.dirty = true;
      form.querySelector("output").textContent = "";
      clearTimeout(timer);
      timer = setTimeout(saveDraft,500);
    };
    form.onsubmit = event => {
      event.preventDefault();
      const item = readForm();
      if (!item.title || !item.detail.trim() || !dateOK(item.period)) {
        form.querySelector("output").textContent = t("required");
        return;
      }
      const posts = [item,...shelf.posts.filter(x => x.id !== item.id)];
      if (commit({posts,drafts:shelf.drafts.filter(x => x.id !== item.id)})) {
        closeDialog();
        onChange(route(item.id));
      }
    };
    if (!dialog.open) dialog.showModal();
    form.elements.namedItem("title").focus();
  }
  function readForm() {
    const fields = Object.fromEntries(new FormData(dialog.querySelector("form")));
    return { id:editor.id, ...fields, title:fields.title.trim(), tag:fields.tag.trim() };
  }
  function saveDraft() {
    if (!editor?.dirty) return true;
    const item = readForm();
    const drafts = [item,...shelf.drafts.filter(e => e.id !== item.id)];
    if (!commit({ ...shelf,drafts })) return false;
    editor.dirty = false;
    dialog.querySelector("output").textContent = t("stored");
    return true;
  }
  function closeDialog() {
    clearTimeout(timer);
    editor = null;
    dialog.close();
    dialog.replaceChildren();
    const count = document.querySelector("[data-journal=drafts] [data-count]");
    if (count) count.textContent = shelf.drafts.length;
    const backup = document.querySelector("[data-journal=backup]");
    if (backup) backup.hidden = !shelf.posts.length && !shelf.drafts.length;
    const editButton = document.querySelector(".log-sheet [data-journal=edit]");
    if (editButton) {
      const id = editButton.closest("[data-id]").dataset.id;
      editButton.textContent = t(shelf.drafts.some(e => e.id === id) ? "back" : "edit");
    }
  }
  function dismiss() {
    if (saveDraft() || confirm(t("leave"))) closeDialog();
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
  window.addEventListener("pagehide",saveDraft);
  document.addEventListener("visibilitychange",() => { if (document.hidden) saveDraft(); });
  document.addEventListener("click",event => {
    const control = event.target.closest("[data-journal]");
    if (!control) return;
    const id = control.closest("[data-id]")?.dataset.id;
    const draft = shelf.drafts.find(d => d.id === id);
    switch (control.dataset.journal) {
      case "write": edit(); break;
      case "drafts": showDrafts(); break;
      case "resume": edit(draft); break;
      case "edit": edit(draft || shelf.posts.find(e => e.id === id)); break;
      case "close": dismiss(); break;
      case "preview": preview(control); break;
      case "draft":
        editor.dirty = true;
        if (saveDraft()) closeDialog();
        break;
      case "drop":
        if (confirm(t("confirm")) && commit({ ...shelf,drafts:shelf.drafts.filter(e => e.id !== id) })) showDrafts();
        break;
      case "remove":
        if (confirm(t("confirm")) && commit({ posts:shelf.posts.filter(e => e.id !== id),drafts:shelf.drafts.filter(e => e.id !== id) })) onChange("#journal");
        break;
      case "export": share(entries().find(e => e.id === id)); break;
      case "backup": download("journal-"+today()+".json","application/json",snapshot); break;
      case "import": document.getElementById("journal-file").click(); break;
    }
  });
  return { entries,actions,archive,article };
};
