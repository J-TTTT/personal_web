// Public section maps. Positions and illustrations are schematic, not locations or measurements.
window.SectionMap = (() => {
  "use strict";
  const pad = n => String(n).padStart(2,"0");
  const colors = {
    earth:"#70eed9", mars:"#ffbd86", gas:"#caa6ff", ringed:"#ffcf81", binary:"#a2cdff",
    frost:"#7cddff", volcanic:"#ff9464", aurora:"#8cffc9", dunes:"#ffc276", medal:"#ffc379"
  };
  const trackLooks = {ai:"ringed", vision:"earth", embodied:"mars", neuro:"binary"};
  const captions = {
    vision:"mapVision", library:"mapLibrary", agents:"mapAgents", world:"mapWorld", alignment:"mapAlignment",
    topology:"mapTopology", hardware:"mapHardware", robot:"mapRobot", pipeline:"mapPipeline",
    electronics:"mapElectronics", ideation:"mapIdeation"
  };

  // Match concepts in the published text, never a record's position in the editor.
  function subject(e) {
    if (!["topic","project","study","work"].includes(e.kind)) return "";
    if (e.kind==="study" && e.category!=="thesis") return "";
    const title=[e.title,e.titleEn,e.kind==="work"?e.detail:""].join(" ");
    if (/世界模型|world models?/i.test(title)) return "world";
    if (/图书馆|圖書館|library/i.test(title) && e.kind==="project" && e.track==="embodied") return "library";
    if (/机器人智能体|機器人智能體|agentic robotics|robot agents?/i.test(title)) return "agents";
    if (/计算机视觉|計算機視覺|目标检测|目標檢測|computer vision|(?:object|controllable) detection/i.test(title)) return "vision";
    if (/ai\s*(?:for|4)\s*science|脑科学|腦科學/i.test(title)) return "alignment";
    if (/具身智能|embodied ai/i.test(title)) return "embodied";
    if (e.kind==="project") {
      if (/拓扑结构|拓撲結構|topology decomposition/i.test(title)) return "topology";
      if (/硬件安全|硬體安全|hardware security/i.test(title)) return "hardware";
      if (/智能机器人|智能機器人|intelligent robot design/i.test(title)) return "robot";
      if (/MIPS/i.test(title) && /五[级級]|five[- ]stage/i.test(title)) return "pipeline";
      if (/电子系统|電子系統|electronic systems? design/i.test(title)) return "electronics";
      if (/创意大赛|創意大賽|创意挑战|創意挑戰|innovation challenge/i.test(title)) return "ideation";
    }
    return "";
  }
  function diagram(entry,type,lang) {
    const concept=subject(entry);
    const kind=concept==="embodied"?"library":concept;
    if (!kind || entry.kind==="work") return null;
    const svg=`<svg class="mini-diagram" dir="ltr" viewBox="0 0 500 172" aria-hidden="true">${MapFigures.draw(kind,colors[type],lang)}</svg>`;
    return {kind,svg};
  }
  function related(entry,relatedEntries) {
    if (entry.kind==="education") {
      const thesis=relatedEntries("research-log").find(e=>e.category==="thesis" &&
        [e.title,e.titleEn].some(title=>title && [entry.detail,entry.detailEn].some(s=>s?.includes(title))));
      return thesis && {id:"research-log",entry:thesis};
    }
    const topic=subject(entry);
    if (!topic) return;
    const projects=entry.kind!=="project";
    const id=projects?"projects":"research";
    const match=projects ? {embodied:"library",agents:"world",alignment:"vision"} : {library:"embodied"};
    const wanted=match[topic]||topic;
    const options=relatedEntries(id).filter(e=>e.group!=="earlier" && subject(e)===wanted);
    // Prefer an explicit mention if several public projects cover the same topic.
    const target=options.length===1?options[0]:options.find(e=>entry.detail?.includes(e.title));
    return target && {id,entry:target};
  }
  function caption(entry,title) {
    // Keep the full title in the preview, tooltip and accessible name.
    if (entry.kind==="project" || entry.kind==="study") {
      const key=title.match(/.{0,2}世界模型|图书馆[^· ]*赛|可控目标检测|硬件安全|智能机器人|MIPS\s*处理器|电子系统(?:设计)?|.{2}挑战赛|world models?|library challenge|(?:object|controllable) detection|MIPS processor/i);
      if (key) return key[0];
      return title.replace(/^(.{2,4})分解与生成(算法)$/,"$1$2");
    }
    if (entry.kind==="work" || entry.kind==="social") {
      const parts=title.split(/\s*·\s*/);
      if (entry.kind==="social" && /班$/.test(title) && entry.summary?.length<=6) return entry.summary;
      const concise=parts.at(-1).replace(/^.+?大学(?=.+)/,"").replace(/^.{1,5}工程系(?=.+)/,"");
      return concise.replace(/^中国科学院/,"中科院").split(/[（(]/)[0] || title;
    }
    return title;
  }

  function paginate(entries,sector,track) {
    const rows=entries.map((entry,index)=>({entry,index}));
    const sheets=[];
    const looks=[...new Set([sector.type,"ringed","earth","mars","binary","frost","volcanic","gas","aurora","dunes","medal"])];
    function group(items,label) {
      const size=PlanetSurface.sheetSize;
      for (let start=0;start<items.length;start+=size) {
        const used=new Set();
        const page=items.slice(start,start+size);
        for (const p of page) {
          const look=sector.id==="research" && Object.hasOwn(trackLooks,p.entry.track)
            ? trackLooks[p.entry.track] : looks[p.index%looks.length];
          p.type=used.has(look) ? looks.find(type=>!used.has(type)) : look;
          used.add(p.type);
        }
        sheets.push({page,label,number:1+start/size,total:Math.ceil(items.length/size)});
      }
    }
    if (sector.id==="projects") {
      group(rows.filter(p=>p.entry.group!=="earlier"),"mapFeatured");
      group(rows.filter(p=>p.entry.group==="earlier"),"mapEarlier");
    } else {
      group(rows.filter(p=>sector.id!=="research" || !track || p.entry.track===track),"");
    }
    return sheets;
  }

  const positions={
    1:[[50,44]],
    2:[[26,56],[73,31]],
    3:[[18,54],[50,26],[82,56]],
    4:[[24,24],[75,23],[76,65],[24,66]],
    5:[[18,24],[50,44],[82,23],[79,66],[21,67]],
    6:[[17,22],[50,22],[83,22],[83,65],[50,65],[17,65]]
  };
  // Each edge is [from, to, control point offset] in the SVG viewBox.
  const connections={
    2:[[0,1,-64]],
    3:[[0,1,-82],[1,2,-82],[0,2,108]],
    4:[[0,1,-86],[1,2,-84],[2,3,123],[3,0,80],[0,2,-28]],
    5:[[0,1,-40],[1,2,-40],[1,3,20],[1,4,20],[0,2,-131],[2,3,-100],[3,4,120],[4,0,100]],
    6:[[0,1,-100],[1,2,-80],[2,3,-97],[3,4,110],[4,5,100],[5,0,85],[1,4,64]]
  };
  const placeAt=(x,y)=>"left:"+x+"%;top:"+y+"%";
  function rails(points) {
    if (points.length===1) return '<ellipse cx="500" cy="223" rx="352" ry="171"/><ellipse cx="500" cy="223" rx="430" ry="217" opacity=".38"/>';
    return connections[points.length].map(([i,j,bow])=>{
      const [x,y]=points[i], [u,v]=points[j];
      const vertical=Math.abs(x-u)<10;
      const dx=5*(x+u)-(vertical?bow:0),dy=2.5*(y+v)+(vertical?0:bow);
      return '<path d="M'+x*10+" "+y*5+" Q"+dx+" "+dy+" "+u*10+" "+v*5+'"/>';
    }).join("");
  }
  // Route the active line through the gaps between labels.
  function connector(pin,count,at,rtl) {
    const x=parseFloat(pin.style.left)*10, y=parseFloat(pin.style.top)*5;
    const edge=rtl?0:1000;
    let curve="C"+[x+(edge-x)*.38,y-96,edge-(edge-x)*.13,y<210?127:224,edge,250].join(" ");
    if (!rtl) {
      if (count===5 && at===1) curve="C 640 221 721 265 1000 250";
      if (count===5 && at===4) curve="C 390 369 320 469 664 472 S 949 352 1000 250";
      if (count===4 && at===3) curve="C 370 246 672 232 1000 250";
      if (count>=4 && y<200 && x<650) curve="C "+(x+140)+" -14 940 -18 1000 250";
      if (count===6 && y>300 && x<650) curve="C "+(x+138)+" 237 780 307 1000 250";
      if (count===3 && at===0) curve="C 310 146 719 186 1000 250";
      if (count===2 && at===0) curve="C 530 278 775 303 1000 250";
      if (count===1 && x<500 && y>350) curve="C 530 504 891 496 1000 250";
      if (count===1 && x<225) curve="C 200 10 864 11 1000 250";
    }
    return "M"+x+" "+y+" "+curve;
  }
  function starField(canvas,id) {
    PlanetSurface.draw(canvas,id,[]);
    const ctx=canvas.getContext("2d"),rnd=MapFigures.seeded(11+id.length);
    if (!ctx) return;
    ctx.fillStyle="#040f24ba";
    ctx.fillRect(0,0,canvas.width,canvas.height);
    for (let i=0;i<920;i++) {
      const x=rnd()*canvas.width,y=rnd()*canvas.height,r=.33+Math.pow(rnd(),4)*1.7;
      ctx.beginPath();
      ctx.arc(x,y,r,0,Math.PI*2);
      ctx.fillStyle="rgba(200,225,255,"+(.33+rnd()*.64)+")";
      ctx.fill();
      if(r>1.86) {
        const g=ctx.createRadialGradient(x,y,1,x,y,14);
        g.addColorStop(0,"#8fcbff60");
        g.addColorStop(1,"#8fcbff00");
        ctx.fillStyle=g;
        ctx.fillRect(x-14,y-14,28,28);
      }
    }
  }

  function mount(root,options) {
    const {sector,track,lang,esc,t,tr,moves,hasDemo,rememberPlace,selectedId,entries,relatedEntries,href}=options;
    const sheets=paginate(entries,sector,track);
    const places=sheets.flatMap(s=>s.page);
    if (!places.length) {
      root.hidden=true;
      return;
    }
    const featured=sector.id==="research" ? places.find(p=>subject(p.entry)==="embodied") :
      sector.id==="research-log" ? places.find(p=>p.entry.category==="thesis") : null;
    let selected=places.find(p=>p.entry.id===selectedId)||featured||places[0];
    let currentSheet,awardIndex=-1,stopPlayback;
    const q=selector=>root.querySelector(selector);
    const mapTitle=esc(t("surface"));
    const title=e=>tr(e.title);
    const short=e=>esc(caption(e,title(e)));
    const previous=esc(t("mapPrevious")),next=esc(t("mapNext"));

    function pageMenu() {
      if (sheets.length===1) return "";
      const choice=s=>[s.label && t(s.label),s.total>1 && s.number+"/"+s.total].filter(Boolean).join(" ");
      if (sheets.length>2) {
        return `<select class="sheets" aria-label="${mapTitle}">${sheets.map((s,i)=>
          `<option value="${i}">${esc(choice(s))}</option>`).join("")}</select>`;
      }
      return `<div class="sheets" role="group" aria-label="${mapTitle}">${sheets.map((s,i)=>
        `<button type="button" data-sheet="${i}">${esc(choice(s))}${s.label && s.total===1 ? " <span>"+pad(s.page.length)+"</span>" : ""}</button>`
      ).join("")}</div>`;
    }
    root.classList.add("section-map");
    root.tabIndex=-1;
    root.innerHTML=`<div class="map-heading"><h2><span class="index-tag" aria-hidden="true">01</span>${mapTitle}</h2><p>${esc(t("choosePlace"))}</p></div>
      <div class="survey">
        <div class="map-plot" dir="ltr">
          <canvas aria-hidden="true" width="1160" height="560"></canvas>
          <svg class="veins" aria-hidden="true" viewBox="0 0 1000 500" preserveAspectRatio="none"><g class="rails"></g><path class="light-line"/></svg>
          <div class="map-pins" role="group" aria-label="${mapTitle}"></div>
          ${pageMenu()}
        </div>
        <div class="map-aside">
          <div class="map-commands">
            <span class="spot"></span>
            <div class="adjust">
              <button type="button" data-inc="-1" aria-label="${previous}"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20"><path d="M12 4L6 10l6 6"/></svg></button>
              <button type="button" data-inc="1" aria-label="${next}"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20"><path d="m8 4 6 6-6 6"/></svg></button>
            </div>
          </div>
          <div class="place-preview" aria-live="polite" aria-atomic="true"></div>
        </div>
      </div>`;
    const preview=q(".place-preview"),pins=q(".map-pins");
    starField(q("canvas"),sector.id);

    function drawPage(sheet) {
      currentSheet=sheet;
      const rows=sheet.page;
      const points=positions[rows.length].map(([x,y])=>[x,sheets.length>1 ? 16+.82*y : y]);
      q(".map-plot").dataset.count=rows.length;
      q(".rails").innerHTML=rails(points);
      pins.innerHTML=rows.map(({entry,index,type},i)=>`
        <button type="button" class="place-pin" style="${placeAt(...points[i])};--hue:${colors[type]}"
          data-place="${esc(entry.id)}" title="${esc(title(entry))}" aria-label="${esc(pad(index+1)+" · "+title(entry))}">
          <span class="pin-planet planet t-${type}" aria-hidden="true"></span>
          <span class="orbit-name" dir="auto"><span>${pad(index+1)}</span> ${short(entry)}</span>
        </button>`).join("");
      // With more schools or many honors, use the panel controls to avoid overlapping targets.
      const honors=rows[0].entry.honors;
      if (rows.length===1 && honors?.length && honors.length<=8) {
        pins.insertAdjacentHTML("beforeend",honors.map((a,i)=>{
          const angle=2*Math.PI*i/honors.length-Math.PI/2;
          const style=placeAt(50+35.2*Math.cos(angle),44.6+34.2*Math.sin(angle));
          return `<button type="button" class="satellite" data-award="${i}" title="${esc(title(a))}" aria-label="${esc(title(a))}" style="${style}"><i></i></button>`;
        }).join(""));
      }
      root.querySelectorAll("[data-sheet]").forEach(b=>b.setAttribute("aria-pressed",sheets[b.dataset.sheet]===sheet));
      if (q("select.sheets")) q("select.sheets").value=sheets.indexOf(sheet);
    }

    function relatedLink(entry) {
      const target=related(entry,relatedEntries);
      if (!target) return "";
      const label=target.id==="research-log" ? t("mapThesis") :
        target.id==="projects" ? NotebookLanguage.text("projects",lang) : t("track");
      return `<a class="paired" title="${esc(title(target.entry))}" href="${esc(href(target.id,target.entry))}">
        <span>${esc(label)} · </span>${short(target.entry)} ↗</a>`;
    }
    function illustrate(entry,type) {
      const figure=diagram(entry,type,lang);
      if (!figure) return "";
      const {kind,svg}=figure;
      return `<div class="map-figure" dir="ltr">
        ${svg}
        <span>${esc(t(captions[kind]))}</span>
        ${kind==="library"?`<button type="button" class="run-path">▷ ${esc(t("mapPlay"))}</button>`:""}
      </div>`;
    }
    function showPreview({entry,index,type},award) {
      const date=tr((award||entry).period);
      const hrefValue=esc(href(sector.id,entry));
      const meta=award?t("mapHonors"):date || (entry.kind==="topic"?entry.titleEn:"");
      const number=award?awardIndex:index, count=award?entry.honors.length:entries.length;
      q(".adjust").hidden=(award?count:places.length)<2;
      q(".spot").innerHTML=`<b>${pad(number+1)}</b><i> / ${pad(count)}</i><span>${esc(meta)}</span>`;
      let note=tr(entry.summary || entry.venue || (entry.kind==="study"?entry.detail:""));
      let extra="",action="";
      if (award) {
        note=[title(entry),date,award.beforeEnrollment && t("mapBefore")].filter(Boolean).join(" · ");
        extra=`<button type="button" class="go-honors">← ${esc(title(entry))}</button>`;
        action=`<button class="paired" type="button" data-honor-jump="${esc(award.id)}">${esc(t("mapJump"))} ↓</button>`;
      } else {
        extra=illustrate(entry,type);
        if (entry.kind==="project" && entry.contribution) {
          extra+=`<p class="synopsis"><b>${esc(t("mapMyRole"))}</b> ${esc(tr(entry.contribution))}</p>`;
        }
        if (["work","social"].includes(entry.kind) && entry.detail && entry.detail!==entry.summary) {
          extra+=`<p class="role-detail">${esc(tr(entry.detail))}</p>`;
        }
        if (entry.honors?.length) {
          extra+=`<button type="button" class="go-honors"><span>✦</span> ${entry.honors.length} ${esc(t("mapHonors"))} <span>→</span></button>`;
        }
        action=relatedLink(entry);
      }
      preview.innerHTML=`<h3><a href="${hrefValue}">${esc(title(award||entry))}</a></h3>
        ${note?`<p class="sketch-note">${esc(note)}</p>`:""}${extra}
        <div class="go-row">
          <a class="jump-detail" href="${hrefValue}">${esc(t(hasDemo(entry)?"tryDemo":"details"))} <span>→</span></a>
          ${action}
        </div>`;
    }

    function choose(place,moon=-1) {
      stopPlayback?.();
      stopPlayback=null;
      selected=place;
      awardIndex=moon;
      rememberPlace(place.entry.id);
      const sheet=sheets.find(s=>s.page.includes(place));
      if (currentSheet!==sheet) drawPage(sheet);
      const award=place.entry.honors?.[moon];
      const active=award && pins.querySelector('[data-award="'+moon+'"]') ||
        [...pins.children].find(pin=>pin.dataset.place===place.entry.id);
      for (const button of pins.children) button.setAttribute("aria-pressed",button===active);
      root.style.setProperty("--tint",colors[place.type]);
      q(".light-line").setAttribute("d",connector(active,sheet.page.length,sheet.page.indexOf(place),lang==="ar"));
      showPreview(place,award);
    }
    function step(delta) {
      if (awardIndex>=0) {
        const n=selected.entry.honors.length;
        choose(selected,(awardIndex+delta+n)%n);
      } else {
        choose(places[(places.indexOf(selected)+delta+places.length)%places.length]);
      }
    }
    pins.onclick=event=>{
      const b=event.target.closest("button");
      if (!b) return;
      if (b.dataset.award!=null) choose(selected,Number(b.dataset.award));
      else choose(currentSheet.page.find(p=>p.entry.id===b.dataset.place));
    };
    root.querySelectorAll("[data-inc]").forEach(b=>b.onclick=()=>step(Number(b.dataset.inc)));
    root.querySelectorAll("[data-sheet]").forEach(b=>b.onclick=()=>{
      const sheet=sheets[b.dataset.sheet];
      if (sheet!==currentSheet) choose(sheet.page[0]);
    });
    if (q("select.sheets")) q("select.sheets").onchange=e=>choose(sheets[e.target.value].page[0]);
    preview.onclick=event=>{
      const b=event.target.closest("button");
      if (!b) return;
      if (b.classList.contains("run-path")) {
        stopPlayback?.();
        stopPlayback=MapFigures.play(preview);
        b.textContent="↻ "+t("mapReplay");
      }
      if (b.classList.contains("go-honors")) {
        choose(selected,awardIndex<0?0:-1);
        q(".go-honors").focus({preventScroll:true});
      }
      if (b.dataset.honorJump) {
        const line=[...root.parentElement.querySelectorAll("[data-honor-id]")].find(el=>el.dataset.honorId===b.dataset.honorJump);
        line?.focus({preventScroll:true});
        line?.scrollIntoView({block:"center",behavior:moves()?"smooth":"instant"});
      }
    };
    root.onkeydown=e=>{
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !["ArrowLeft","ArrowRight"].includes(e.key) ||
          !e.target.closest(".map-pins,.adjust")) return;
      e.preventDefault();
      step((e.key==="ArrowRight"?1:-1)*(lang==="ar"?-1:1));
      if (e.target.closest(".map-pins")) pins.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
    };
    choose(selected);
  }
  return {mount,paginate,related,subject,diagram};
})();
