(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
  const { languages, index, text } = NotebookLanguage;
  const demo = window.SITE_DATA;
  const live=location.origin==="https://tangjh-jt.cv";
  const feeds=live ? window.AtlasPublic : null;
  const pending=()=>live && !feeds?.site.value;
  let published = feeds?.site.value || {};
  let catalog = live ? AtlasContent.catalog(published) : window.FIELDNOTES_FILE || NotebookSample.content;
  let profile = catalog.profile;
  const photo = id => /^img-[\w-]{43}$/.test(id||"") ? `data-photo="${id}"` : "";
  const samples = new Map(NotebookSample.content.entries.map(entry => [entry.id, entry]));
  const tracks = ["ai", "vision", "embodied", "neuro"];
  const trackLooks = {ai:"ringed", vision:"earth", embodied:"mars", neuro:"binary"};
  const types = {
    education:{kind:"education",key:"education",art:"deep-field",layout:"timeline",color:"#ffce94"},
    honors:{kind:"honor",key:"honors",art:"community-cluster",layout:"timeline",color:"#ffda85"},
    journal: { kind:"post", key:"journalTitle", art:"sky", layout:"journal", color:"#7aeaff" },
    "research-log": { kind:"study", key:"study", art:"research-veil", object:"veilName", layout:"studies", color:"#72daff" },
    research: { kind:"topic", key:"topic", art:"research-veil", object:"veilName", layout:"cards", color:"#c4a3ff" },
    projects: { kind:"project", key:"project", art:"project-spiral", object:"spiralName", layout:"projects", color:"#ffcc80" },
    work: { kind:"work", key:"work", art:"work-edge", object:"diskName", layout:"timeline", color:"#ff976b" },
    social: { kind:"social", key:"social", art:"community-cluster", object:"clusterName", layout:"timeline", color:"#63efce" },
    hobbies: { kind:"interest", key:"interest", art:"interest-milkyway", object:"milkyName", layout:"interests", color:"#ff9fc8" }
  };
  const names={profile:"About Me",education:"Education",research:"Research Interests","research-log":"Publications & Patents",
    work:"Experience",projects:"Selected Projects",honors:"Honors & Awards",social:"Leadership & Service",hobbies:"Beyond Research",journal:"Journal"};
  const origin={id:"profile",key:"about",en:names.profile,art:"deep-field",color:"#abc4ef",type:"binary"};
  const order=[origin,...Object.keys(AtlasContent.sections).filter(id=>id!=="profile").map(id=>({
    id,size:50,type:AtlasContent.sections[id].planet,...demo.sectors.find(s=>s.id===id),...types[id],en:names[id]}))];
  const browsePortal={id:"browse",key:"overview",size:48,color:"#e5cc98"};
  let sectors=[],allSectors=[],homePortals=[],sectorById=new Map();
  function syncSectors(){
    allSectors=order.filter(s=>!live || published[s.id] || (s.id==="journal" && feeds?.journal.value?.length));
    sectors=allSectors.filter(s=>s!==origin);
    homePortals=[...sectors,...(sectors.length?[browsePortal]:[])];
    sectorById=new Map(allSectors.map(s=>[s.id,s]));
  }
  syncSectors();
  const clouds = {
    education:{object:"LYRA"},honors:{object:"CORONA"},
    journal: {object:"AURORA"},
    profile: {image:"heic0515a", object:"M1", credit:"NASA, ESA and Allison Loll/Jeff Hester (Arizona State University). Acknowledgement: Davide De Martin (ESA/Hubble)"},
    "research-log": {image:"heic1520a", object:"NGC 6960", credit:"NASA, ESA, Hubble Heritage Team"},
    research: {image:"heic0414a", object:"NGC 6543", credit:"ESA, NASA, HEIC and The Hubble Heritage Team (STScI/AURA)"},
    projects: {image:"heic1310a", object:"M57", credit:"NASA, ESA, and C. Robert O’Dell (Vanderbilt University)"},
    work: {image:"heic1518a", object:"M2-9", credit:"ESA/Hubble & NASA. Acknowledgement: Judy Schmidt"},
    social: {image:"heic1608a", object:"NGC 7635", credit:"NASA, ESA, Hubble Heritage Team"},
    hobbies: {image:"heic0910h", object:"NGC 6302", credit:"NASA, ESA and the Hubble SM4 ERO Team"},
    browse: {image:"heic1501a", object:"M16", credit:"NASA, ESA/Hubble and the Hubble Heritage Team"}
  };
  // The atlas is an illustration. Its catalogue references remain attached to
  // the original photographs in the overview, not the fictional worlds.
  const sceneFor = s => clouds[s.id].image ? "./art/nebula-" + clouds[s.id].image + ".webp" : "./art/sky.webp";
  const sprites = {
    education:"0 100%",honors:"50% 50%",journal:"100% 100%",
    "research-log":"0 0", research:"50% 0", projects:"100% 0",
    work:"0 50%", social:"50% 50%", hobbies:"100% 50%", browse:"50% 100%"
  };
  for (const [id, sprite] of Object.entries(sprites)) clouds[id].sprite = sprite;
  const sectorCode = sector => String(order.indexOf(sector)).padStart(2,"0");

  const labels = {
    loading:["正在加载内容…","正在載入內容…","Loading…","A carregar…","Cargando…","Chargement…","불러오는 중…","読み込み中…","جارٍ التحميل…","Загрузка…","Wird geladen…"],
    retrying:["连接暂时中断，正在自动重试…","連線暫時中斷，正在自動重試…","Connection interrupted. Retrying…","Ligação interrompida. A tentar de novo…","Conexión interrumpida. Reintentando…","Connexion interrompue. Nouvelle tentative…","연결 재시도 중…","接続を再試行中…","جارٍ إعادة الاتصال…","Повторное подключение…","Verbindung wird wiederhergestellt…"],
    cached:["正在显示上次加载的内容，后台会自动重试。","正在顯示上次載入的內容，將自動重試。","Showing saved content. Retrying automatically.","A mostrar conteúdo guardado. A tentar de novo.","Mostrando contenido guardado. Reintentando.","Contenu enregistré affiché. Nouvelle tentative en cours.","저장된 내용을 표시 중입니다. 자동으로 다시 시도합니다.","保存済みの内容を表示しています。自動で再試行します。","يظهر المحتوى المحفوظ. سنعيد المحاولة تلقائيًا.","Показана сохранённая версия. Повторяем попытку.","Gespeicherte Inhalte. Neuer Versuch läuft."],
    retryNow:["立即重试","立即重試","Retry now","Tentar de novo","Reintentar","Réessayer","다시 시도","再試行","إعادة المحاولة","Повторить","Erneut versuchen"],
    journalTitle:["星际日志","星際日誌","Field journal","Diário de bordo","Diario de a bordo","Carnet de bord","항해 일지","航海日誌","سجل الرحلات","Бортовой журнал","Bordbuch"],
    journal:["写下实验台边的发现、项目里的弯路，还有抬头看星星的夜晚。","寫下實驗桌邊的發現、專案裡的彎路，還有抬頭看星星的夜晚。","Lab discoveries, lessons from projects and nights under the stars.","Descobertas no laboratório, lições de projetos e noites sob as estrelas.","Hallazgos, lecciones de proyectos y noches bajo las estrellas.","Découvertes au labo, retours de projets et nuits à la belle étoile.","실험실의 발견, 프로젝트에서 배운 것들, 별을 보던 밤.","実験の発見、プロジェクトの学び、星を眺めた夜の記録。","اكتشافات من المختبر ودروس من المشاريع وليالٍ تحت النجوم.","Находки в лаборатории, опыт проектов и ночи под звёздами.","Entdeckungen im Labor, Projekterfahrungen und Nächte unter den Sternen."],
    orbitGuides:["显示轨道线","顯示軌道線","Show orbit paths","Mostrar órbitas","Mostrar órbitas","Afficher les orbites","궤도선 표시","軌道線を表示","إظهار مسارات المدارات","Показать орбиты","Umlaufbahnen anzeigen"],
    credits:["天文影像来源","天文影像來源","Astronomical image credits","Créditos das imagens astronômicas","Créditos de las imágenes astronómicas","Crédits des images astronomiques","천체 사진 출처","天体画像の出典","مصادر الصور الفلكية","Источники астрономических снимков","Bildnachweise der Himmelsaufnahmen"],
    browse:["向下浏览","向下瀏覽","Browse below","Explorar abaixo","Explorar más abajo","Parcourir plus bas","아래로 둘러보기","下にスクロール","تصفح بالأسفل","Листать дальше","Weiter unten stöbern"],
    overview:["板块概览","板塊概覽","Section overview","Visão geral","Vista general","Vue d’ensemble","섹션 개요","セクション一覧","نظرة عامة","Обзор разделов","Bereichsübersicht"],
    surface:["星球地图","星球地圖","Planetary map","Mapa do planeta","Mapa del planeta","Carte de la planète","행성 지도","惑星地図","خريطة الكوكب","Карта планеты","Planetenkarte"],
    openSurface:["探索这颗星球","探索這顆星球","Explore this planet","Explorar este planeta","Explorar este planeta","Explorer cette planète","이 행성 탐색","この惑星を探索","استكشف هذا الكوكب","Исследовать планету","Planeten erkunden"],
    choosePlace:["点选地点，预览内容","點選地點，預覽內容","Select a location to preview it","Selecione um local para ver o conteúdo","Selecciona un lugar para ver su contenido","Choisissez un lieu pour un aperçu","지점을 선택해 미리 보기","地点を選んでプレビュー","اختر موقعاً لمعاينة محتواه","Выберите точку для просмотра","Ort für eine Vorschau auswählen"],
    contents:["条目列表","條目列表","Entries","Registros","Entradas","Articles","항목 목록","記事一覧","المدخلات","Записи","Einträge"],
    map:["返回星图","返回星圖","Star map","Mapa estelar","Mapa estelar","Carte du ciel","별 지도로","星図に戻る","خريطة النجوم","Звёздная карта","Sternkarte"],
    pause:["暂停动画","暫停動畫","Pause motion","Pausar animação","Pausar animación","Pause des animations","동작 멈추기","動きを止める","إيقاف الحركة","Остановить движение","Animation anhalten"],
    play:["开启动画","開啟動畫","Enable motion","Ativar animação","Activar animación","Activer les animations","동작 켜기","動きを有効にする","تشغيل الحركة","Включить движение","Animation aktivieren"],
    related:["继续探索","繼續探索","Explore further","Explorar mais","Seguir explorando","Poursuivre la lecture","이어서 살펴보기","続けて読む","استكشف المزيد","Читайте дальше","Weiter erkunden"],
    source:["网页源码","網頁原始碼","Website source","Código do site","Código del sitio","Code source du site","사이트 소스","サイトのソース","مصدر الموقع","Исходный код сайта","Quellcode der Website"],
    "research-log":["遮住星空背景，或让相机沿轨道转过一个角度。两组对照实验，追踪图像识别的变化。","從一個問題開始，記錄實驗設計和對照結果。","Experiments, controls and the questions behind them.","Experimentos, controles e as perguntas que os motivam.","Experimentos, controles y las preguntas que los motivan.","Des expériences, leurs témoins et les questions de départ.","질문에서 출발하는 실험 설계와 비교 기록.","問いから始まる実験設計と比較の記録。","التجارب ومجموعات المقارنة والأسئلة التي تنطلق منها.","Эксперименты, контрольные сравнения и исходные вопросы.","Experimente, Vergleiche und die Fragen dahinter."],
    research:["从环形山的三维重建到机械臂的采样动作，沿四条轨道探索感知与智能。","依方向探索研究問題，以及可以如何驗證它們。","Explore research questions by field and ways to test them.","Explore questões por área e formas de testá-las.","Explora preguntas por área y maneras de comprobarlas.","Parcourez les questions par domaine et les moyens de les tester.","분야별 연구 질문과 검증 방법을 살펴본다.","分野ごとの研究課題と検証方法をたどる。","استكشف أسئلة البحث حسب المجال وطرق اختبارها.","Вопросы по направлениям и способы их проверить.","Forschungsfragen nach Gebiet und Möglichkeiten, sie zu prüfen."],
    projects:["扫描一张桌子的点云，重建桌上的物体，再让机器人试着抓住它。","從三維重建到機器人抓取，開啟專案查看方法與展示。","From 3D reconstruction to robot grasping, explore methods and demos.","Da reconstrução 3D à preensão robótica, explore métodos e demonstrações.","De la reconstrucción 3D al agarre robótico, explora los métodos y las demos.","De la reconstruction 3D à la préhension robotique, découvrez méthodes et démos.","3D 재구성에서 로봇 파지까지 방법과 데모를 살펴본다.","3D再構成からロボット把持まで、手法とデモを探る。","من إعادة البناء ثلاثي الأبعاد إلى قبض الروبوت، استكشف الأساليب والعروض.","От трёхмерной реконструкции до захвата предметов — методы и демонстрации.","Von 3D-Rekonstruktion bis Robotergreifen: Methoden und Demos."],
    work:["从观测站换班到影像复核，记录任务里的分工，也记录怎样把实验交给下一位同伴。","工作中的任務、協作與交接記錄。","Tasks, collaboration and handovers.","Tarefas, colaboração e transições.","Tareas, colaboración y entregas.","Missions, collaborations et transmissions.","업무, 협업, 인수인계 기록.","仕事、協働、引き継ぎの記録。","المهام والتعاون وتسلّم العمل.","Задачи, сотрудничество и передача работы.","Aufgaben, Zusammenarbeit und Übergaben."],
    social:["从一张观测图开始，交换对深空影像的解读，留下下一次共读的问题。","讀書會、學術交流與社群活動。","Reading groups, academic exchange and community activities.","Grupos de leitura, intercâmbio acadêmico e atividades comunitárias.","Grupos de lectura, intercambio académico y comunidad.","Clubs de lecture, échanges et activités collectives.","독서 모임, 학술 교류와 지역 활동.","読書会、学術交流、コミュニティ活動。","حلقات القراءة والتبادل الأكاديمي والأنشطة المجتمعية.","Семинары, научное общение и общественная деятельность.","Lesekreise, wissenschaftlicher Austausch und Gemeinschaft."],
    hobbies:["在屋檐下追踪星星的移动，在科幻小说里想象另一片夜空。","夜空觀測、速寫和科幻閱讀。","Night-sky observations, sketches and science fiction.","Observação do céu, esboços e ficção científica.","Observación del cielo, bocetos y ciencia ficción.","Observations du ciel, croquis et science-fiction.","밤하늘 관측, 스케치와 공상 과학 소설.","夜空の観察、スケッチ、SF読書。","رصد السماء والرسم والخيال العلمي.","Наблюдения за небом, зарисовки и фантастика.","Himmelsbeobachtungen, Skizzen und Science-Fiction."]
  };
  function stored(key) {try {return localStorage.getItem(key);} catch {return null;}}
  function remember(key, value) {try {localStorage.setItem(key, value);} catch {}}
  const pageUrl = new URL(location.href);
  let lang = [pageUrl.searchParams.get("lang"), stored("fieldnotes-language"), "zh-Hans"].find(code => index(code) >= 0);
  const t = key => (!types[key] && labels[key] ? labels[key][index(lang)] : text(key,lang));
  function emptyLabel(id) {
    if (!live) return t("empty");
    const feed=id==="journal" ? feeds?.journal : feeds?.site;
    return feed?.value ? t("empty") : t(feed?.failed ? "retrying" : "loading");
  }
  function syncStatus() {
    const unavailable=feeds ? [feeds.site,feeds.journal].filter(source=>source.failed) : [];
    $("sync-status").hidden=!unavailable.length;
    $("sync-message").textContent=unavailable.length ? t(unavailable.every(source=>source.value)?"cached":"retrying") : "";
    $("retry-content").textContent=t("retryNow");
  }
  const tr = value => NotebookSample.dictionary.get(value)?.[index(lang)] ?? value ?? "";
  const link = (sector, entry) => "#" + sector.id + (entry ? "/" + encodeURIComponent(entry.id) : "");
  const reader=AtlasReader({esc,photo,lang:()=>lang,translate:tr});
  function localize(entry) {
    if (lang!=="en") return entry;
    const result={...entry};
    for (const [key,v] of Object.entries(entry)) if (key.endsWith("En") && v) result[key.slice(0,-2)]=v;
    return result;
  }
  function translateCatalog(){
    const source=live ? AtlasContent.catalog(published) : window.FIELDNOTES_FILE||NotebookSample.content;
    profile=localize(source.profile);
    catalog={profile,entries:source.entries.map(localize)};
  }
  translateCatalog();
  function sectionName(id) {
    if (id==="browse") return t("overview");
    if (lang==="en") return published[id]?.labelEn || names[id];
    const label=published[id]?.label;
    if (lang==="zh-Hans") return label||AtlasContent.sections[id].label;
    if (lang==="zh-Hant" && (!label || label===AtlasContent.sections[id].label)) return ({
      profile:"個人簡介",education:"教育經歷",research:"研究方向","research-log":"研究成果",work:"工作經歷",
      projects:"代表性項目",honors:"榮譽獎勵",social:"社會工作",hobbies:"研究之外",journal:"星際日誌"})[id];
    if (id==="education"||id==="honors") return label||names[id];
    return label && label!==AtlasContent.sections[id].label ? label : t(order.find(s=>s.id===id).key);
  }
  function introduction(id) {
    if (live) return localize(published[id]||{}).intro||"";
    return labels[id]?.[index(lang)] || AtlasContent.sections[id].intro;
  }
  const journal = createJournal({
    publicFeed:feeds?.journal, retryLabel:()=>t("retrying"),
    esc, language: () => index(lang), published: catalog.entries.filter(e => e.kind === "post"),
    onRefresh() {
      syncStatus();
      const visible=sectorById.has("journal");
      syncSectors();
      if (visible!==sectorById.has("journal")) {chrome();render({language:true});return;}
      homeOverview();
      if (["journal","academic"].includes(current?.id)) render({language:true});
    },
    onChange(hash) {
      homeOverview();
      chosenPlace.delete("journal");
      if (location.hash === hash) render();
      else location.hash = hash;
    }
  });
  const sectionEntries = sector => sector.id === "journal" ? journal.entries() : catalog.entries.filter(entry => entry.kind === sector.kind);
  function isSample(entry) {
    const sample = samples.get(entry.id);
    return sample && ["kind","track","title","summary","detail","period"].every(k => entry[k] === sample[k]);
  }
  const hasDemo = entry => entry.id === "atlas-example-cloud-slice" && isSample(entry);
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  let motionPreference = stored("universe-motion");
  const moves = () => motionPreference === null ? !media.matches : motionPreference === "on";
  const universe = makeUniverse(homePortals,clouds);
  const mast = document.querySelector(".mast");
  // Leave the shared star field visible through the navigation while articles scroll below it.
  function alignReadingEdge() {
    const home = $("destination").hidden;
    const reading = home ? $("home-reading") : $("destination");
    const bar = home ? $("dock") : mast;
    const overlap = bar.getBoundingClientRect().bottom - reading.getBoundingClientRect().top;
    reading.style.clipPath = overlap > 0 ? `inset(${overlap}px 0 0)` : "";
  }
  window.addEventListener("scroll", alignReadingEdge, {passive:true});
  new ResizeObserver(([entry]) => {
    const height = entry.target.offsetHeight + "px";
    document.documentElement.style.setProperty("--mast-height", height);
    if ($("destination").hidden) document.documentElement.style.setProperty("--home-mast-height", height);
    alignReadingEdge();
  }).observe(mast);
  new ResizeObserver(([entry]) => {
    const height = entry.target.offsetHeight;
    if (height) document.documentElement.style.setProperty("--dock-height", height + "px");
    alignReadingEdge();
  }).observe($("dock"));
  let pageSlide = null, renderRevision = 0;
  function motionControl() {
    const enabled = moves();
    document.body.classList.toggle("still", !enabled);
    $("motion").innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + (enabled ? '<path d="M8 5v14m8-14v14" stroke-width="2.6"/>' : '<path d="M7 4l12 8-12 8z"/>') + '</svg><span class="motion-word">' + esc(t(enabled ? "pause" : "play")) + '</span>';
    $("motion").setAttribute("aria-label", t(enabled ? "pause" : "play"));
    universe.setMotion(enabled);
    PlanetMotion.setMotion(enabled);
    if (!enabled) {
      pageSlide?.skipTransition();
      if (current?.browse) window.scrollTo({top:scrollY,behavior:"instant"});
    }
  }
  $("motion").onclick = () => {
    motionPreference = moves() ? "off" : "on";
    remember("universe-motion",motionPreference);
    motionControl();
  };
  media.addEventListener("change",motionControl);
  $("language").innerHTML = languages.map(([code,name]) => `<option value="${code}">${esc(name)}</option>`).join("");
  const macauTime = new Intl.DateTimeFormat("en-GB", {
    timeZone:"Asia/Macau", hourCycle:"h23", hour:"2-digit", minute:"2-digit", second:"2-digit"
  });
  function updateClock() {
    if (document.hidden || $("home").hidden) return;
    const now = new Date();
    $("macau-time").dateTime = now.toISOString();
    $("macau-time").textContent = macauTime.format(now);
  }
  setInterval(updateClock,1000);
  document.addEventListener("visibilitychange",updateClock);
  $("orbit-guides").checked = stored("atlas-orbits") !== "off";
  $("orbit-guides").onchange = e => remember("atlas-orbits",e.target.checked ? "on" : "off");
  function chrome() {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    $("language").value = lang;
    $("language").setAttribute("aria-label",t("lang"));
    $("orbit-guides-label").textContent = t("orbitGuides");
    $("source-label").textContent = t("source");
    $("owner-label").textContent = journal.loginLabel();
    syncStatus();
    $("home-kicker").textContent = t("profile");
    $("home-title").setAttribute("aria-busy",String(pending()));
    $("home-title").textContent = pending() ? "" :
      !profile.name || profile.name === NotebookSample.content.profile.name ? t("atlasTitle") : tr(profile.name);
    $("home-intro").textContent = pending() ? emptyLabel("profile") : tr(profile.intro);
    $("explore").innerHTML = esc(t("explore")) + ' <svg aria-hidden="true" viewBox="0 0 28 20"><path d="M1 10h24m-8-8 8 8-8 8"/></svg>';
    $("browse-link").innerHTML = '<svg aria-hidden="true" viewBox="0 0 20 24"><rect x="3.5" y="1" width="13" height="21" rx="6.5"/><path d="M10 6v4"/></svg>' + esc(t("browse"));
    $("skip").textContent = t("skip");
    $("skip").onclick = ev => { ev.preventDefault(); $("page").focus(); };
    $("dock").setAttribute("aria-label",t("mapLabel"));
    const codes = {education:"EDUCATION",research:"FIELDS","research-log":"RESULTS",work:"CAREER",projects:"PROJECTS",honors:"AWARDS",social:"SERVICE",hobbies:"BEYOND",journal:"JOURNAL"};
    const zh=lang.startsWith("zh");
    $("galaxy-label").textContent=zh?(lang==="zh-Hant"?"星圖":"星图"):"Galaxy";
    $("academic-label").textContent=zh?(lang==="zh-Hant"?"學術":"学术"):"Academic";
    for(const span of document.querySelectorAll(".long-mode")) span.textContent=zh?"模式":" View";
    $("brand").textContent=tr(profile.brand)||t("atlasTitle");
    if (!sectorById.has("research")) $("explore").textContent=sectors.length?sectionName(sectors[0].id):$("academic-label").textContent;
    $("explore").href=sectorById.has("research")?"#research":sectors.length?link(sectors[0]):"#academic";
    $("browse-link").href=sectorById.has("profile")?"#browse/profile":"#browse";
    $("browse-link").hidden=!allSectors.length;
    const sectorCard = (s,i) => `<a href="${link(s)}" style="--c:${s.color}">
      <span aria-hidden="true" class="nav-world planet t-${s.type}"></span>
      <span><small aria-hidden="true" dir="ltr">${sectorCode(s)} / ${codes[s.id]}</small><strong>${esc(sectionName(s.id))}</strong></span></a>`;
    $("dock").innerHTML = sectors.map(sectorCard).join("");
    $("sector-nav").setAttribute("aria-label", t("overview"));
    $("sector-nav").innerHTML = sectors.map(sectorCard).join("");
    homeOverview();
    universe.labels(sectionName,homePortals,sectorById.has("profile"));
    $("sun").title = sectorById.has("profile")?sectionName("profile"):"";
    motionControl();
  }
  function parse() {
    const [path, filter=""] = location.hash.slice(1).split("?");
    let [id, item] = path.split("/");
    if (id==="academic") return {id,anchor:sectorById.has(item)?item:""};
    if (id === "browse") return {id:"home", browse:sectorById.has(item) ? item : "overview"};
    id = ({life:"hobbies",experience:"work"})[id] || id;
    const sector = sectorById.get(id);
    if (!sector) return {id:"home"};
    let entry;
    if (item) {
      try { entry = sectionEntries(sector).find(e => e.id === decodeURIComponent(item)); } catch {}
    }
    const track = new URLSearchParams(filter).get("track") || (id === "research" && !filter ? new URL(location.href).searchParams.get("track") : null);
    return {id,sector,entry,track:tracks.includes(track) ? track : ""};
  }
  function meta(entry) {
    return [isSample(entry) ? t("sampleEntry") : "", tracks.includes(entry.track) ? t(entry.track) : "", tr(entry.period)].filter(Boolean).map(esc).join(" · ");
  }
  function imageFor(entry, sector) {
    if (photo(entry.image)) return photo(entry.image);
    return `src="${esc(artFor(entry,sector))}"`;
  }
  function artFor(entry, sector) {
    if (hasDemo(entry)) return "./art/cloud-slice.webp";
    const covers = {
      "atlas-example-handoff": "nebula-heic1518a",
      "atlas-example-community":"nebula-heic1608a",
      "atlas-example-sky-sketch":"sky",
      "atlas-example-background":"deep-field",
      "atlas-example-view-study":"diagram-orbit"
    };
    if (isSample(entry) && covers[entry.id]) return "./art/" + covers[entry.id] + (covers[entry.id].startsWith("diagram-")?".svg":".webp");
    if (entry.kind === "interest" && isSample(entry)) {
      if (entry.id === "atlas-example-sky") return "./art/deep-field.webp";
      if (entry.id === "atlas-example-fiction") return "./art/project-spiral.webp";
    }
    if (tracks.includes(entry.track)) return "./art/diagram-" + entry.track + ".svg";
    return "./art/" + sector.art + ".webp";
  }
  function homeOverview() {
    const sections = sectors.map(s => {
      const entries = sectionEntries(s);
      const rows = (s.id === "journal" ? entries.slice(0,3) : entries).map((entry,i) => `<li><a href="${esc(link(s,entry))}">
        <span class="overview-row-title">${esc(tr(entry.title))}</span>${entry.period ? `<small>${esc(tr(entry.period))}</small>` : ""}
        ${i === 0 && entry.summary ? `<span class="overview-excerpt">${esc(tr(entry.summary))}</span>` : ""}</a></li>`).join("");
      return `<section class="chapter" id="chapter-${s.id}" style="--accent:${s.color}">
        <div class="chapter-panel"><a class="chapter-cover" href="${link(s)}" style="--scene-image:url('${sceneFor(s)}')">
          <span class="eyebrow" dir="ltr">${sectorCode(s)} &nbsp; / &nbsp; ${clouds[s.id].object}</span><h3>${esc(sectionName(s.id))}</h3></a>
        <div class="chapter-copy"><p>${esc(introduction(s.id))}</p>
        ${rows ? `<ul class="overview-entries">${rows}</ul>` : `<p>${esc(emptyLabel(s.id))}</p>`}
        <a class="chapter-go" href="${link(s)}">${esc(t("openSurface"))} →</a></div></div></section>`;
    }).join("");
    const credits = [...allSectors,browsePortal].filter(s => clouds[s.id].image).map(s => {
      const cloud = clouds[s.id];
      return `<dt><a href="https://esahubble.org/images/${cloud.image}/">${esc(sectionName(s.id))} · <bdi>${cloud.object}</bdi></a></dt><dd><bdi>${esc(cloud.credit)}</bdi></dd>`;
    }).join("");
    $("home-overview").innerHTML = `<header class="overview-head"><h2 id="overview-title" tabindex="-1">${esc(t("overview"))}</h2></header><div class="chapters">${sections}</div>
      <details class="photo-credits"><summary>${esc(t("credits"))}</summary><p>ESA/Hubble · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></p><dl>${credits}</dl></details>`;
  }

  const shortNames = new Map([
    ["atlas-neuro","脑科学"], ["atlas-example-background","背景遮挡"],
    ["atlas-example-view-study","视角变化"], ["atlas-example-rebuild","多视角重建"],
    ["atlas-example-role","观测分工"], ["atlas-example-figure-club","一图共读"]
  ]);
  const chosenPlace = new Map();
  function mountMap(sector, track) {
    const root = $("planet-map");
    const orbitLinks = $("world-links");
    const orbitPages = $("world-pages");
    const entries = sectionEntries(sector);
    const pageSize = sector === origin && sectors.length<=7 ? sectors.length : PlanetSurface.sheetSize;
    const skinOffset = {work:2, social:4}[sector.id] || 0;
    const looks = ["ringed","earth","mars","binary","frost","volcanic","gas","aurora"].filter(type => type !== sector.type);
    const usedLooks = new Set();
    const allPlaces = sector === origin
      ? sectors.map((s,i) => ({id:s.id, index:i, type:s.type, title:sectionName(s.id), summary:introduction(s.id), url:link(s), action:t("openSurface")}))
      : entries.map((entry,i) => {
        if (i % pageSize === 0) usedLooks.clear();
        const preferred = sector.id === "research" && tracks.includes(entry.track) ? trackLooks[entry.track] : looks[(i + skinOffset) % looks.length];
        const type = usedLooks.has(preferred) ? looks.find(look => !usedLooks.has(look)) : preferred;
        usedLooks.add(type);
        return {id:entry.id,index:i,track:entry.track,type,title:tr(entry.title),summary:tr(entry.summary),url:link(sector,entry),action:t(hasDemo(entry) ? "tryDemo" : "details")};
      });
    const places = allPlaces.filter(p => sector.id !== "research" || !track || p.track === track);
    if (!places.length) {
      root.hidden = true;
      document.querySelector('[data-jump="planet-map"]')?.setAttribute("hidden","");
      return;
    }
    orbitLinks.hidden = false;
    const sheets = [...new Set(places.map(p => Math.floor(p.index / pageSize)))];
    let selected = places.find(p => p.id === chosenPlace.get(sector.id)) || places[0];
    const number = p => String(p.index+1).padStart(2,"0");
    root.tabIndex = -1;
    root.innerHTML = `<div class="map-heading"><h2><span class="index-tag" aria-hidden="true">${sector.id === "journal" ? "02" : "01"}</span>${esc(t("surface"))}</h2><p>${esc(t("choosePlace"))}</p></div>
      <div class="survey"><div class="map-plot" dir="ltr"><canvas width="960" height="440" aria-hidden="true"></canvas>
        <span class="latitude north" aria-hidden="true">60° N</span><span class="latitude equator" aria-hidden="true">0°</span><span class="latitude south" aria-hidden="true">60° S</span>
        <div class="map-pins" role="group" aria-label="${esc(t("surface"))}"></div><a class="map-caption" dir="auto"></a></div>
        <div class="map-aside"><div class="place-preview" aria-live="polite" aria-atomic="true"></div>
        <div class="map-pages" ${sheets.length < 2 ? "hidden" : ""}></div></div></div>`;
    const pins = root.querySelector(".map-pins");
    const caption = root.querySelector(".map-caption");
    const preview = root.querySelector(".place-preview");
    const pages = root.querySelector(".map-pages");
    function choose(place) {
      selected = place;
      chosenPlace.set(sector.id, place.id);
      if (visits.has(currentVisit)) visits.get(currentVisit).selected = place.id;
      for (const pin of pins.children) pin.setAttribute("aria-pressed",String(pin.dataset.place === place.id));
      const [x,y] = PlanetSurface.coordinate(sector.id,place.index);
      caption.style.setProperty("--pin-x",x*100+"%");
      caption.style.setProperty("--pin-y",y*100+"%");
      caption.classList.toggle("above",y>.69);
      caption.href = place.url;
      caption.textContent = place.title;
      const latitude = Math.round(90-y*180), longitude = Math.round(x*360-180);
      const coords = Math.abs(latitude)+"°"+(latitude>=0?"N":"S")+"  "+Math.abs(longitude)+"°"+(longitude>=0?"E":"W");
      preview.innerHTML = `<div class="pin-header" dir="ltr"><span class="place-index" aria-hidden="true">PT · ${number(place)}</span><span>${coords}</span></div>
        <h3><a href="${esc(place.url)}">${esc(place.title)}</a></h3><p>${esc(place.summary)}</p><a class="chapter-go" href="${esc(place.url)}">${esc(place.action)} →</a>`;
    }
    function sheet() {
      const group = Math.floor(selected.index / pageSize);
      const items = places.filter(p => Math.floor(p.index / pageSize) === group);
      const orbitItems = sector.id === "research" ? allPlaces.filter(p => Math.floor(p.index / pageSize) === group) : items;
      orbitLinks.innerHTML = orbitItems.map((p,i) => {
        const direction = sector.id === "research" && tracks.includes(p.track);
        const label = direction && allPlaces.filter(other => other.track === p.track).length === 1 ? t(p.track) : p.title;
        const name = label === p.title ? p.title : label + " · " + p.title;
        const small = lang==="zh-Hans" && shortNames.has(p.id) && entries[p.index] && isSample(entries[p.index])
          ? shortNames.get(p.id) : "";
        const orbitCaption = small ? `<span class="full-name">${esc(label)}</span><span class="brief-name">${esc(small)}</span>` : esc(label);
        const band = orbitItems.length === 1 ? .65 : i/(orbitItems.length-1);
        const roll = -8 + 6*band;
        return `<div class="world-orbit" data-band="${band}" style="--roll:${roll}deg">
          <a class="world-link" href="${esc(p.url)}" data-place="${esc(p.id)}" title="${esc(name)}" aria-label="${esc(name)}">
          <span class="world-art planet t-${esc(p.type)}" aria-hidden="true">${PlanetMotion.texture(p.type)}</span><span class="world-label">${orbitCaption}</span></a></div>`;
      }).join("");
      PlanetMotion.refresh();
      const coords = items.map(p => PlanetSurface.coordinate(sector.id,p.index));
      PlanetSurface.draw(root.querySelector("canvas"),sector.id,coords);
      pins.innerHTML = items.map((p,i) => {
        const [x,y] = coords[i];
        return `<button type="button" class="place-pin" data-place="${esc(p.id)}" style="left:${100*x}%;top:${100*y}%" title="${esc(p.title)}" aria-label="${esc(number(p)+" · "+p.title)}"><span>${number(p)}</span></button>`;
      }).join("");
      if (sheets.length > 1) {
        pages.innerHTML = sheets.map(n => `<button type="button" data-sheet="${n}" aria-pressed="${n === group}">${sheets.indexOf(n)+1}</button>`).join("");
        orbitPages.hidden = false;
        orbitPages.innerHTML = pages.innerHTML;
      }
      choose(selected);
    }
    pins.onclick = event => {
      const pin = event.target.closest("[data-place]");
      if (pin) choose(places.find(p => p.id === pin.dataset.place));
    };
    orbitLinks.onclick = event => {
      const planet = event.target.closest("a[data-place]");
      const place = planet && places.find(p => p.id === planet.dataset.place);
      if (place) choose(place);
    };
    pages.onclick = orbitPages.onclick = event => {
      const button = event.target.closest("[data-sheet]");
      if (!button) return;
      selected = places.find(p => Math.floor(p.index / pageSize) === Number(button.dataset.sheet));
      sheet();
      event.currentTarget.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
    };
    sheet();
  }
  function tile(s,entry,number) {
    const timeline = s.layout === "timeline";
    const illustrated = !timeline || !!photo(entry.image);
    const copy = `<p class="meta"><span class="entry-index">${String(number).padStart(2,"0")}</span>${meta(entry)}</p><h2>${esc(tr(entry.title))}</h2><p>${esc(tr(entry.summary))}</p>`;
    return `<a class="${timeline ? "record" : "tile"}${timeline && illustrated ? " with-cover" : ""}" href="${esc(link(s,entry))}">${illustrated ? `<img ${imageFor(entry,s)} referrerpolicy="no-referrer" alt="" loading="lazy">` : ""}<div class="tile-copy">${copy}<span class="read">${esc(t(hasDemo(entry) ? "tryDemo" : "details"))} →</span></div></a>`;
  }
  function filters(route) {
    if (route.id !== "research") return "";
    return `<nav class="filters" aria-label="${esc(t("filter"))}">${["",...tracks].map(key =>
        `<a href="#research?track=${key || "all"}"${key === route.track ? ' aria-current="true"' : ""}>${key ? '<i aria-hidden="true" class="track-orb planet t-' + trackLooks[key] + '"></i>' : ""}${esc(t(key || "allTracks"))}</a>`).join("")}</nav>`;
  }
  function listing(route) {
    const {sector:s,track} = route;
    const items = sectionEntries(s);
    if (items.length && s.id==="research-log") return reader.publications(items,e=>link(s,e));
    if (items.length && s.id==="projects") return reader.projects(items,e=>reader.row(e,link(s,e)));
    if (items.length && s.layout==="timeline") return items.map(e=>reader.row(e,link(s,e))).join("");
    const visible = s.id === "research" && track ? items.filter(e => e.track === track) : items;
    return visible.length ? `<div class="${s.layout}">${visible.map(e => tile(s,e,items.indexOf(e)+1)).join("")}</div>` : `<p>${esc(emptyLabel(s.id))}</p>`;
  }
  function experiment() {
    return `<div class="cloud-demo"><canvas width="900" height="390" role="img" aria-label="${esc(t("sliceView"))}"></canvas>
      <label for="height">${esc(t("sliceHeight"))}<output data-height for="height"></output></label><input id="height" type="range" min="0" max="90" value="75" dir="ltr">
      <p>${esc(t("pointCount"))} <span data-points></span></p></div>`;
  }
  function reading(s,e) {
    const related = tracks.includes(e.track) ? catalog.entries.filter(x => x.id !== e.id && x.track === e.track).slice(0,3) : sectionEntries(s).filter(x => x.id !== e.id).slice(0,2);
    const more = related.map(x => {
      const target = sectors.find(section => section.kind === x.kind);
      return target ? `<a class="text-link" href="${esc(link(target,x))}">${esc(tr(x.title))} →</a>` : "";
    }).join("");
    return `<div class="reader">${tr(e.detail).split(/\n\s*\n/).map(p => '<p>'+esc(p)+'</p>').join("")}${reader.meta(e)}${hasDemo(e) ? experiment() : ""}${more ? `<h2>${esc(t("related"))}</h2><div class="related">${more}</div>` : ""}</div>`;
  }
  function about() {
    if (live && !published.profile) return `<div class="reader profile-note">${esc(emptyLabel("profile"))}</div>`;
    const contact = reader.resources(profile);
    return `<div class="reader profile-note">${photo(profile.image) ? `<img class="site-portrait" alt="" ${photo(profile.image)}>` : ""}${profile.name && profile.name!==NotebookSample.content.profile.name ? `<h2 class="site-name">${esc(profile.name)}</h2>` : ""}<p class="site-bio">${esc(tr(profile.bio))}</p><p>${[tr(profile.role),tr(profile.location)].filter(Boolean).map(esc).join(" · ")}</p>
      ${contact ? `<div class="related">${contact}</div>` : ""}</div>`;
  }
  function sectorPage(route,heading) {
    const s = route.sector;
    const name = sectionName(s.id), sub = s === origin ? tr(profile.intro) : introduction(s.id);
    const isJournal = s.id === "journal";
    const actions = isJournal ? journal.actions() : `
            <button type="button" data-jump="planet-map">${esc(t("surface"))} <span aria-hidden="true">↓</span></button>
            ${s===origin?"":`<button type="button" data-jump="entries">${esc(t("contents"))} <span aria-hidden="true">↓</span></button>`}`;
    return `<header class="sector-hero inner" style="--scene-image:url('${sceneFor(s)}')"><div class="hero-copy">
          <p class="eyebrow" dir="ltr"><span>SECTOR ${sectorCode(s)}</span><span class="sub-code">${esc(s.en.toUpperCase())}</span></p>${heading}<p class="description">${esc(sub)}</p>
          <div class="sector-actions">${actions}</div></div>
          <div class="hero-orrery"><div class="world-system" data-sector="${esc(s.id)}"><span class="arrival-planet planet t-${esc(s.type)}" aria-hidden="true">${PlanetMotion.texture(s.type)}</span>
          <nav id="world-links" aria-label="${esc(name + ' · ' + t('contents'))}" hidden></nav></div>
          <div id="world-pages" hidden></div></div></header>
          <div class="inner content">${isJournal ? journal.archive() : s === origin ? about() : filters(route)}<section id="planet-map"></section>
          ${s === origin || isJournal ? "" : `<h2 class="list-heading" tabindex="-1" id="entries"><span class="index-tag" aria-hidden="true">02</span>${esc(t("contents"))}</h2>${listing(route)}`}</div>`;
  }
  document.addEventListener("click",ev => {
    const button = ev.target.closest("[data-jump]");
    if (!button) return;
    const target = $(button.dataset.jump);
    target.focus({preventScroll:true});
    target.scrollIntoView({block:"start",behavior:moves() ? "smooth" : "instant"});
  });
  function homeAbout() {
    if (!sectorById.has("profile")) {$("home-about").replaceChildren(); PlanetMotion.mount(null);return;}
    const heading = `<h2 tabindex="-1" id="home-about-title">${esc(sectionName("profile"))}</h2>`;
    $("home-about").innerHTML = sectorPage({sector:origin},heading) +
      `<div class="inner"><a class="browse-link" href="#browse">${esc(t("overview"))} ↓</a></div>`;
    mountMap(origin);
    PlanetMotion.mount($("home-about").querySelector(".world-system"));
  }
  function destination(route) {
    const {sector:s, entry:e} = route;
    const nav = $("sector-nav");
    const activeLink = nav.querySelector(`[href="${link(s)}"]`);
    nav.querySelector("[aria-current]")?.removeAttribute("aria-current");
    if (activeLink) {
      activeLink.setAttribute("aria-current", e || route.track ? "location" : "page");
      const tab = activeLink.getBoundingClientRect(), strip = nav.getBoundingClientRect();
      if (tab.left < strip.left || tab.right > strip.right) {
        nav.scrollBy({left:(tab.left + tab.right - strip.left - strip.right)/2, behavior:"instant"});
      }
    } else {
      nav.scrollLeft = 0;
    }
    const name = sectionName(s.id), title = e ? tr(e.title) : name;
    const crumb = `<nav class="crumb inner" aria-label="${esc(t("mapLabel"))}"><a href="#home">← ${esc(t("map"))}</a><span aria-hidden="true">/</span>${e ? `<a href="${link(s)}">${esc(name)}</a> <span aria-hidden="true">/</span> <span aria-current="page">${esc(t("details"))}</span>` : `<span aria-current="page">${esc(name)}</span>`}</nav>`;
    const i = allSectors.indexOf(s), next = allSectors[(i + 1) % allSectors.length];
    const prev = allSectors[(i + allSectors.length - 1) % allSectors.length];
    $("destination").style.setProperty("--accent",s.color);
    const heading = `<h1 tabindex="-1" id="page-title">${esc(title)}</h1>`;
    const page = e && s.id === "journal" ? journal.article(e) : e
      ? `<div class="inner"><article class="reading-sheet">
          <div class="reading-strip" dir="ltr"><span>SECTOR ${sectorCode(s)} &nbsp; / &nbsp; ${esc(s.en.toUpperCase())}</span><span>LOG · ${String(sectionEntries(s).indexOf(e)+1).padStart(2,"0")}</span></div>
          <img class="reading-art" ${imageFor(e,s)} referrerpolicy="no-referrer" alt="">
          <div class="reading-body"><header class="reading-head"><p class="eyebrow">${meta(e) || esc(name)}</p>${heading}<p class="lead">${esc(tr(e.summary))}</p></header>
          ${reading(s,e)}</div></article></div>`
      : sectorPage(route,heading);
    const overviewUrl = s === origin ? "#browse" : "#browse/" + s.id;
    $("destination").innerHTML = crumb + page + `<nav class="inner switcher" aria-label="${esc(t("related"))}">${e ? `<a href="${link(s)}">← ${esc(name)}</a>` : `<a href="${link(prev)}">← ${esc(sectionName(prev.id))}</a>`}<a href="${overviewUrl}">${esc(t("overview"))}</a>${!e ? `<a href="${link(next)}">${esc(sectionName(next.id))} →</a>` : ""}</nav>`;
    if (!e) mountMap(s,route.track);
    PlanetMotion.mount($("destination").querySelector(".world-system"));
    if (e && hasDemo(e)) window.mountCloudSlice($("destination").querySelector(".cloud-demo"));
    document.title = [title,tr(profile.brand)].filter(Boolean).join(" · ");
  }
  let current = null, transit, currentVisit, displayedHash, visitSerial = 0;
  const visits = new Map();
  history.scrollRestoration = "manual";
  // Start a refreshed or reopened section on the cover. Keep explicit links,
  // individual articles and history traversal independent of this startup rule.
  const navigationType = performance.getEntriesByType("navigation")[0]?.type;
  const resumed = navigationType === "reload" ||
    (navigationType === "navigate" && history.state?.atlasVisit?.hash === location.hash);
  if (location.hash && resumed && !location.hash.startsWith("#academic") && !/^#(?:education|honors|journal|projects|research|research-log|work|social|hobbies)\/[^/?]+/.test(location.hash) && !parse().entry) {
    pageUrl.hash = "";
    history.replaceState(history.state, "", pageUrl.href);
  }
  function visitId() {
    const saved = history.state?.atlasVisit;
    if (saved?.hash === location.hash) return saved.id;
    const id = Date.now() + "-" + (++visitSerial);
    try {
      history.replaceState({...history.state,atlasVisit:{id,hash:location.hash}}, "");
    } catch { return location.hash; }
    return id;
  }
  function savePosition(event) {
    if (location.hash !== displayedHash || !visits.has(currentVisit)) return;
    const place = visits.get(currentVisit);
    place.y = scrollY;
    if (!event.target?.closest) return;
    const control = event.target.closest("a[href],button[data-place]");
    if (!control) return;
    const scope = ["#world-links",".place-preview",".map-pins",".map-plot",".filters","#home-overview","#dock","#system","#sector-nav",".content",".switcher",".crumb","#home"].find(selector => control.closest(selector));
    if (scope) {
      const saved = {scope,href:control.getAttribute("href"),pin:control.dataset.place};
      saved.index = focusTargets(saved).indexOf(control);
      place.focus = saved;
    }
  }
  window.addEventListener("scroll",savePosition,{passive:true});
  document.addEventListener("click",savePosition,true);
  document.addEventListener("focusin",savePosition);
  function focusTargets(saved) {
    const controls = document.querySelector(saved.scope)?.querySelectorAll("a[href],button[data-place]") || [];
    return [...controls].filter(el => saved.pin ? el.dataset.place === saved.pin : el.getAttribute("href") === saved.href);
  }
  function restoreFocus(saved) {
    if (!saved) return;
    const matches = focusTargets(saved);
    (matches[saved.index] || matches[0])?.focus({preventScroll:true});
  }
  function browseTo(id, animate) {
    const chapter = $("chapter-" + id);
    const profileStop = id === origin.id;
    const section = chapter || $(profileStop ? "home-about" : "home-overview");
    const target = chapter ? chapter.querySelector(".chapter-cover") : $(profileStop ? "home-about-title" : "overview-title");
    target.focus({preventScroll:true});
    section.scrollIntoView({block:"start",behavior:animate ? "smooth" : "instant"});
  }
  // A second click on the same hash has no hashchange event.
  document.addEventListener("click",ev => {
    if (!current?.browse || ev.defaultPrevented || ev.button || ev.ctrlKey || ev.metaKey || ev.altKey || ev.shiftKey) return;
    const anchor = ev.target.closest?.("a[href]");
    if (anchor?.getAttribute("href") === location.hash) {
      ev.preventDefault();
      browseTo(current.browse,moves());
    }
  });
  function slideDirection(previous, route) {
    if (route.id === "home") return "up";
    if (previous.id === "home") return "down";
    const from = allSectors.indexOf(previous.sector);
    const to = allSectors.indexOf(route.sector);
    if (to === (from+1) % allSectors.length) return "down";
    if (from === (to+1) % allSectors.length) return "up";
    return to > from ? "down" : "up";
  }
  function render(options = {}) {
    const revision = ++renderRevision;
    pageSlide?.skipTransition();
    pageSlide = null;
    delete document.documentElement.dataset.verticalSlide;
    const route = parse(), previous = current;
    const nextVisit = visitId();
    const saved = nextVisit !== currentVisit ? visits.get(nextVisit) : null;
    clearTimeout(transit);
    document.body.classList.remove("departing");
    const show = () => {
      if (revision !== renderRevision) return;
      const home = route.id === "home";
      const academic = route.id==="academic";
      $("academic").hidden=!academic;
      $("home-reading").hidden=!home;
      $("motion").hidden=academic;
      $(academic?"academic-tab":"galaxy-tab").setAttribute("aria-current","page");
      $(academic?"galaxy-tab":"academic-tab").removeAttribute("aria-current");
      $("home").hidden = !home;
      $("home").inert = !home;
      $("dock").hidden = !home || !sectors.length;
      $("home-about").hidden = !home || !sectorById.has("profile");
      $("home-overview").hidden = !home;
      $("destination").hidden = home||academic;
      $("sector-nav").hidden = home||academic;
      universe.show(home);
      current = route;
      currentVisit = nextVisit;
      displayedHash = location.hash;
      if (!visits.has(nextVisit)) visits.set(nextVisit,{y:0});
      if (academic) {
        $("home-about").replaceChildren();
        $("destination").replaceChildren();
        PlanetMotion.mount(null);
        if (previous?.id!=="academic" || options.language) {
          reader.mount($("academic"),{sectors:allSectors,name:sectionName,code:sectorCode,profile,entries:sectionEntries,intro:introduction});
        }
        document.title=[profile.name||profile.brand,$("academic-label").textContent].filter(Boolean).join(" · ");
        if (!options.language) {
          const block=route.anchor && $("ac-"+route.anchor);
          if (block) block.scrollIntoView({block:"start"});
          else window.scrollTo(0,0);
        }
        feeds?.showImages();
        return;
      }
      reader.clear();
      $("academic").replaceChildren();
      if (home) {
        updateClock();
        if (previous?.id !== "home" || options.language) {
          $("destination").replaceChildren();
          if (saved?.selected) chosenPlace.set(origin.id,saved.selected);
          homeAbout();
        }
        document.title = [tr(profile.brand),t("atlasTitle")].filter(Boolean).join(" · ");
      } else {
        $("home-about").replaceChildren();
        if (saved?.selected) chosenPlace.set(route.id,saved.selected);
        destination(route);
      }
      if (!options.language) {
        if (saved) {
          window.scrollTo(0,saved.y);
          restoreFocus(saved.focus);
        } else if (home && route.browse) {
          browseTo(route.browse,previous?.id === "home" && moves());
        } else {
          window.scrollTo({top:0,behavior:home && previous?.id === "home" && moves() ? "smooth" : "instant"});
          let target = home ? $("explore") : $("page-title");
          if (!home && previous?.id === route.id && !route.entry) {
            if (previous.entry) target = [...$("destination").querySelectorAll(".tile,.record,.journal-row")].find(a => a.hash === link(route.sector,previous.entry)) || target;
            else target = $("destination").querySelector(".filters [aria-current]") || target;
          }
          if (previous) target?.focus({preventScroll:true});
          if (previous?.entry && !route.entry && route.id === previous.id) target?.scrollIntoView({block:"nearest"});
        }
      }
      document.body.classList.remove("departing");
      feeds?.showImages();
      alignReadingEdge();
    };
    const switching = previous && previous.id!=="academic" && route.id!=="academic" && route.id !== previous.id && !saved && !options.language && moves();
    if (switching && previous.id === "home" && $("home").getBoundingClientRect().bottom > innerHeight / 2 && !document.activeElement.closest("#home-overview")) {
      document.body.classList.add("departing");
      universe.depart(route.id);
      transit = setTimeout(show,340);
    } else if (switching && document.startViewTransition) {
      document.documentElement.dataset.verticalSlide = slideDirection(previous,route);
      const slide = document.startViewTransition(show);
      pageSlide = slide;
      slide.finished.finally(() => {
        if (pageSlide !== slide) return;
        delete document.documentElement.dataset.verticalSlide;
        pageSlide = null;
      });
    } else {
      show();
    }
  }
  $("language").addEventListener("change",ev => {
    lang = ev.target.value;
    translateCatalog();
    remember("fieldnotes-language",lang);
    const url = new URL(location.href);
    url.searchParams.set("lang",lang);
    try { history.replaceState(history.state,"",url.href); } catch {}
    chrome();
    render({language:true});
    $("language").focus();
  });
  window.addEventListener("hashchange",() => render());
  document.addEventListener("keydown", ev => {
    if ($("journal-editor").open || ev.defaultPrevented || ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.target.closest("input,select,textarea,[contenteditable=true]")) return;
    const route = parse();
    if (route.id === "home" || route.id==="academic") return;
    if (ev.key === "Escape") {ev.preventDefault(); location.hash = route.entry ? link(route.sector) : "#home";}
    if (!route.entry && (ev.key === "ArrowRight" || ev.key === "ArrowLeft")) {
      const step = (ev.key === "ArrowRight" ? 1 : -1) * (lang === "ar" ? -1 : 1);
      location.hash = link(allSectors[(allSectors.indexOf(route.sector) + step + allSectors.length) % allSectors.length]);
      ev.preventDefault();
    }
  });
  chrome();
  render();
  if (feeds) {
    feeds.site.onchange=()=>{
      const sections=feeds.site.value;
      syncStatus();
      if (sections===published) return;
      if (sections) {
        published=sections;
        translateCatalog();
        syncSectors();
      }
      chrome();
      render({language:true});
    };
    $("retry-content").addEventListener("click",feeds.refresh);
    feeds.refresh();
  } else {
    journal.sync();
  }
})();
