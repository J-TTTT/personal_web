// Both modes use the same published records and rendering helpers.
window.AtlasReader = function({esc,photo,lang,translate}) {
  const say=(cn,en,tw=cn)=>lang()==="zh-Hans"?cn:lang()==="zh-Hant"?tw:en;
  const paragraph=value=>value?`<p>${esc(translate(value))}</p>`:"";
  const status={
    review:["审稿中","Under review"],submitted:["已投稿","Submitted"],manuscript:["撰写中","Manuscript"],
    rebuttal:["作者回复","Rebuttal"],accepted:["已录用","Accepted"],published:["已发表","Published"],
    completed:["已完成","Completed"],preprint:["预印本","Preprint"]
  };
  function anchor(url,title) {
    if (!/^https:\/\//i.test(url||"")) return "";
    return `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(title)} <span aria-hidden="true">↗</span></a>`;
  }
  function resources(row) {
    const seen=new Set();
    const html=[["scholar","Google Scholar"],["github","GitHub"],["orcid","ORCID"],["cv","CV"],
      ["paper","Paper"],["demo","Demo"],["video","Video"],["code","Code"],["bibtex","BibTeX"],["url",row.linkText||say("相关链接","Link")]]
      .map(([k,label])=>{
        const url=row[k];
        if (!url || seen.has(url)) return "";
        seen.add(url);
        return anchor(url,label);
      }).join("");
    const mail=row.email?`<a href="mailto:${esc(row.email)}">${esc(row.email)}</a>`:"";
    return html||mail?`<div class="ac-resources">${mail}${html}</div>`:"";
  }
  function authors(row) {
    const line=row.authors||"";
    const mark=row.highlight;
    const at=mark ? line.indexOf(mark) : -1;
    if (!line) return "";
    return `<p class="byline">${at<0?esc(line):esc(line.slice(0,at))+"<strong>"+esc(mark)+"</strong>"+esc(line.slice(at+mark.length))}</p>`;
  }
  function venue(row) {
    const type=row.category==="patent"?say("专利","Patent"):row.category==="thesis"?say("学位论文","Thesis"):"";
    return [type,row.venue,status[row.status]?say(...status[row.status]):""].filter(Boolean).map(esc).join(" · ");
  }
  function project(row) {
    return [["contribution","个人贡献","My role"],["result","结果","Results"]].map(([k,zh,en])=>
      row[k]?`<p><b>${say(zh,en)}</b>　${esc(row[k])}</p>`:"").join("");
  }
  function meta(row) {
    return honors(row.honors)+(row.kind==="study"?`<small class="ac-venue">${venue(row)}</small>${authors(row)}`:"")+project(row)+resources(row);
  }
  function publication(row,href) {
    const tag=["review","submitted","rebuttal"].includes(row.status)?"review":row.category||"publication";
    return `<article data-category="${tag}" class="ac-paper">
      <small class="ac-venue">${[venue(row),esc(row.period)].filter(Boolean).join(" · ")}</small>
      <h3>${href?`<a href="${esc(href)}">${esc(translate(row.title))}</a>`:esc(translate(row.title))}</h3>${authors(row)}
      ${paragraph(row.summary)}<div class="ac-tools">${row.detail?`<details><summary>${say("摘要","Abstract")}</summary>${paragraph(row.detail)}</details>`:""}${resources(row)}</div></article>`;
  }
  function publications(rows,href) {
    const filters=[["all","全部","All"],["publication","论文","Publications"],["review","审稿中","Under Review"],["patent","专利","Patents"],["thesis","学位论文","Thesis"]];
    return `<div class="ac-papers"><div class="ac-filters" role="group" aria-label="${say("筛选成果","Filter research outputs")}">${filters.map(([k,cn,en])=>
      `<button type="button" data-paper="${k}" aria-pressed="${k==="all"}">${say(cn,en)}</button>`).join("")}</div>
      ${rows.map(row=>publication(row,href?.(row))).join("")}<p hidden data-empty>${say("此分类暂无公开成果。","No public entries in this category.")}</p></div>`;
  }
  document.addEventListener("click",event=>{
    const button=event.target.closest("[data-paper]");
    if (!button) return;
    const box=button.closest(".ac-papers");
    for(const b of box.querySelectorAll("[data-paper]")) b.setAttribute("aria-pressed",String(b===button));
    for(const entry of box.querySelectorAll("[data-category]")) entry.hidden=button.dataset.paper!=="all" && button.dataset.paper!==entry.dataset.category;
    box.querySelector("[data-empty]").hidden=!!box.querySelector("[data-category]:not([hidden])");
  });
  function honors(items,compact=false) {
    if (!items?.length) return "";
    return `<div class="education-honors">
      <div class="honor-heading"><span aria-hidden="true">✦</span> ${say("荣誉与奖学金","Honors & Scholarships","榮譽與獎學金")} <small>${String(items.length).padStart(2,"0")}</small></div>
      <ul>${items.map(item=>`<li data-honor-id="${esc(item.id)}" tabindex="-1">
        <span class="honor-date" dir="auto">${esc(translate(item.period))}</span>
        <div>${item.beforeEnrollment?`<span class="before-enrollment">${say("入学前","Before enrollment","入學前")}</span>`:""}<span class="honor-title">${esc(translate(item.title))}</span>
        ${compact?"":paragraph(item.summary)+(item.detail===item.summary?"":paragraph(item.detail))+resources(item)+
          (photo(item.image)?`<img loading="lazy" alt="" ${photo(item.image)}>`:"")}</div>
      </li>`).join("")}</ul></div>`;
  }
  function row(e,href) {
    const image=photo(e.image);
    const title=esc(translate(e.title));
    const note=e.kind==="post"?"":paragraph(e.summary);
    const detail=e.detail===e.summary?"":paragraph(e.detail);
    return `<article class="ac-row${image?" illustrated":""}"><time dir="auto">${esc(translate(e.period))}</time><div>
      <h3>${href?`<a href="${esc(href)}">${title} <span>↗</span></a>`:title}</h3>
      ${note}${e.kind==="post" && e.tag?`<small>${esc(e.tag)}</small>`:""}${detail}${project(e)}${resources(e)}${honors(e.honors)}</div>
      ${image?`<img loading="lazy" alt="" ${image}>`:""}</article>`;
  }
  function projects(items,render) {
    const older=items.filter(e=>e.group==="earlier");
    return items.filter(e=>e.group!=="earlier").map(render).join("")+(older.length?
      `<details class="ac-earlier"><summary>${say("早期项目","Earlier projects")} <span>${older.length}</span></summary>${older.map(render).join("")}</details>`:"");
  }
  const menuEntry=(s,name,code)=>`<a href="#academic/${s.id}" data-ac-nav="${s.id}" style="--tone:${s.color}"><i class="planet t-${s.type}" aria-hidden="true"></i><span>${esc(name(s.id))}</span><small>${code(s)}</small></a>`;
  let observer;
  function clear(){observer?.disconnect();}
  function mount(root,{sectors,name,code,profile,entries,intro,unplaced}) {
    clear();
    const display=profile.name||profile.brand||"";
    const short=lang().startsWith("zh") && profile.nameEn && display.match(/^[\p{Script=Han}·]+(?=\s+[A-Za-z])/u);
    const head=sectors.find(s=>s.id==="profile");
    const content=sectors.filter(s=>s!==head).map(s=>{
      const items=entries(s);
      const list=s.id==="research-log" && items.length ? publications(items) :
        s.id==="projects"?projects(items,e=>row(e)):items.map(e=>row(e)).join("");
      return `<section class="ac-section" id="ac-${s.id}" style="--tone:${s.color}">
        <header><span>${code(s)}</span><h2>${esc(name(s.id))}</h2>${lang().startsWith("zh")?`<small>${esc(s.en)}</small>`:""}</header>
        ${intro(s.id)?`<p class="ac-intro">${esc(intro(s.id))}</p>`:""}${list}${s.id==="education"?honors(unplaced):""}</section>`;
    }).join("");
    root.innerHTML=`<div class="ac-frame">
      <nav class="ac-index" aria-label="${say("学术目录","Contents")}">${sectors.map(s=>menuEntry(s,name,code)).join("")}</nav>
      <div class="ac-main">${head?`<section id="ac-profile" class="ac-head">
        <div class="ac-ident"><div><div class="ac-kicker"><i></i>${esc(name(head.id))}</div>
        <h1 id="academic-title" tabindex="-1">${esc(short?.[0]||display)}${lang().startsWith("zh")&&profile.nameEn&&profile.nameEn!==display?` <small>${esc(profile.nameEn)}</small>`:""}</h1>
        <div class="ac-role">${[profile.role,profile.location].filter(Boolean).map(esc).join("　·　")}</div></div>
        ${photo(profile.image)?`<img alt="" ${photo(profile.image)}>`:""}</div>
        <div class="ac-bio">${(profile.bio||profile.intro||"").split(/\n\s*\n/).map(paragraph).join("")}</div>${resources(profile)}</section>`:""}
        ${content || (head?"":paragraph(say("暂无公开内容。","No public content.")))}</div></div>`;
    const nav=root.querySelector(".ac-index");
    const blocks=[...root.querySelectorAll(".ac-main>section")];
    const active=()=>{
      const pos=innerHeight*.3;
      const current=blocks.filter(node=>node.getBoundingClientRect().top<=pos).pop()||blocks[0];
      for(const a of nav.children) {
        if ("ac-"+a.dataset.acNav===current?.id) {
          a.setAttribute("aria-current","location");
          if(nav.scrollWidth>nav.clientWidth) nav.scrollLeft+=a.getBoundingClientRect().left-nav.getBoundingClientRect().left-(nav.clientWidth-a.offsetWidth)/2;
        } else a.removeAttribute("aria-current");
      }
    };
    observer=new IntersectionObserver(active,{rootMargin:"-20% 0px -65% 0px"});
    for(const node of blocks) observer.observe(node);
    active();
  }
  return {mount,clear,meta,resources,publications,projects,row,honors};
};
