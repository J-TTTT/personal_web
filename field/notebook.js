window.Fieldnotes = (() => {
  const $ = (id) => document.getElementById(id);
  const e = (value) =>
    String(value ?? "").replace(
      /[&<>"']/g,
      (ch) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[ch],
    );
  const paths = {
    globe:
      '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c4 4.5 4 13.5 0 18-4-4.5-4-13.5 0-18Z"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>',
    menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
    book: '<path d="M3 4.8c3.1-1 6.2-.6 9 1.2 2.8-1.8 5.9-2.2 9-1.2v13.8c-3.1-.9-6.2-.5-9 1.3-2.8-1.8-5.9-2.2-9-1.3ZM12 6v13.7"/>',
    person:
      '<circle cx="12" cy="8" r="3.4"/><path d="M5 20v-2a7 7 0 0 1 14 0v2"/>',
    pin: '<path d="M19.5 9.5c0 5.8-7.5 11.5-7.5 11.5S4.5 15.3 4.5 9.5a7.5 7.5 0 0 1 15 0Z"/><circle cx="12" cy="9.5" r="2.4"/>',
    briefcase:
      '<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12c5 2.5 13 2.5 18 0M10 13h4"/>',
    people:
      '<circle cx="9" cy="8" r="3"/><path d="M2 20v-2a7 7 0 0 1 14 0v2M16 5a3 3 0 0 1 0 6M22 20v-2a6 6 0 0 0-4-5.6"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    edit: '<path d="m15 5 4 4M4 20l4.5-.8L20 7.5a2 2 0 0 0-3.5-3.5L5 15.5Z"/>',
    plus: '<path d="M5 12h14M12 5v14"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/>',
  };
  const icon = (k) =>
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">' +
    (paths[k] || "") +
    "</svg>";
  const languages = NotebookLanguage.languages,
    validLang = (l) => NotebookLanguage.index(l) >= 0;
  let storedLang = "";
  try {
    storedLang = localStorage.getItem("fieldnotes-language");
  } catch {}
  let desired = new URL(location.href).searchParams.get("lang");
  const offline =
    location.protocol === "file:" || window.FIELDNOTES_PORTABLE === true;
  const visitorReadOnly =
    window.FIELDNOTES_VISITOR_READ_ONLY === true &&
    location.protocol !== "file:" &&
    !(window.FIELDNOTES_MODEL_SERVER === true &&
      ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname));
  const storageKey = "fieldnotes-content-v1:" + location.pathname;
  const tracks = ["ai", "vision", "embodied", "neuro"];
  const trackFromURL = () => {
    const track = new URL(location.href).searchParams.get("track");
    return tracks.includes(track) ? track : "all";
  };
  const state = {
    lang: validLang(desired)
      ? desired
      : validLang(storedLang)
        ? storedLang
        : "zh-Hans",
    data: structuredClone(NotebookSample.content),
    revision: 0,
    canEdit: offline && !visitorReadOnly,
    offline,
    filter: "all",
    track: trackFromURL(),
    remoteReady: false,
    modal: null,
  };
  const t = (k) => NotebookLanguage.text(k, state.lang);
  const raw = (s) => NotebookTranslate.known(s, state.lang) ?? s;
  const tr = (s) => e(raw(s));
  const diagramFor = (track) =>
    "./art/diagram-" + (tracks.includes(track) ? track : "orbit") + ".svg";
  const nav = [
    ["home", "home"],
    ["research", "research"],
    ["projects", "projects"],
    ["experience", "experience"],
    ["life", "life"],
  ];
  const kinds = ["topic", "study", "project", "work", "social", "interest"];
  function validContent(d) {
    if (
      !d ||
      d.version !== 1 ||
      typeof d.sample !== "boolean" ||
      !d.profile ||
      !Array.isArray(d.entries) ||
      d.entries.length > 100
    )
      return false;
    const limits = {
      brand: 240,
      name: 240,
      role: 240,
      location: 240,
      intro: 6000,
      bio: 6000,
      email: 254,
    };
    for (const [k, max] of Object.entries(limits))
      if (typeof d.profile[k] !== "string" || d.profile[k].length > max)
        return false;
    if (
      !d.profile.brand.trim() ||
      !d.profile.name.trim() ||
      (d.profile.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.profile.email))
    )
      return false;
    const ids = new Set();
    for (const x of d.entries) {
      if (
        !x ||
        !kinds.includes(x.kind) ||
        (x.image !== undefined &&
          !["terrain", "river", "cyanotype", "fern-study"].includes(x.image)) ||
        (x.track !== undefined && x.track !== "" && !tracks.includes(x.track))
      )
        return false;
      for (const [k, max] of Object.entries({
        id: 80,
        title: 240,
        summary: 6000,
        detail: 6000,
        period: 80,
      }))
        if (typeof x[k] !== "string" || x[k].length > max) return false;
      if (!x.id || !x.title.trim() || ids.has(x.id)) return false;
      ids.add(x.id);
    }
    return true;
  }
  function brand() {
    return (
      '<a class="brand" href="#home"><img src="./favicon.svg" alt=""><span class="brand-name">' +
      tr(state.data.profile.brand) +
      "</span></a>"
    );
  }
  function header() {
    $("header").innerHTML =
      brand() +
      '<nav id="nav" aria-label="' +
      e(t("menu")) +
      '">' +
      nav
        .map(
          ([id, k]) => '<a class="navlink" href="#' + id + '">' + t(k) + "</a>",
        )
        .join("") +
      '</nav><div class="nav-tools"><label class="lang"><span class="globe">' +
      icon("globe") +
      '</span><select id="language" aria-label="' +
      e(t("lang")) +
      '">' +
      languages
        .map(
          ([id, label]) =>
            '<option lang="' +
            id +
            '" value="' +
            id +
            '"' +
            (id === state.lang ? " selected" : "") +
            ">" +
            label +
            "</option>",
        )
        .join("") +
      '</select><span class="chev">' +
      icon("chevron") +
      '</span></label><button type="button" class="icon-button menu-toggle" data-act="menu" aria-label="' +
      e(t("menu")) +
      '" aria-controls="nav" aria-expanded="false">' +
      icon("menu") +
      "</button></div>";
    if (state.canEdit) {
      const tool = document.createElement("button");
      tool.type = "button";
      tool.className = "icon-button edit-shortcut";
      tool.dataset.act = "quick-edit";
      tool.setAttribute("aria-label", t("edit"));
      tool.title = t("edit");
      tool.innerHTML = icon("edit");
      document
        .querySelector(".nav-tools")
        .insertBefore(tool, document.querySelector(".menu-toggle"));
    }
    updateNav();
  }
  function meta() {
    const p = state.data.profile;
    return (
      '<div class="meta">' +
      [
        ["briefcase", p.role],
        ["pin", p.location],
      ]
        .filter(([, s]) => s)
        .map(([k, s]) => "<span>" + icon(k) + tr(s) + "</span>")
        .join("") +
      "</div>"
    );
  }
  function researchLink(track) {
    const url = new URL(location.href);
    url.searchParams.delete("edit");
    if (track === "all") url.searchParams.delete("track");
    else url.searchParams.set("track", track);
    return url.search + "#research";
  }
  function skyMap() {
    const paths = `<svg class="orbits" viewBox="0 0 650 390" preserveAspectRatio="none" aria-hidden="true">
      <g transform="rotate(-14 329 197)" fill="none">
        <ellipse cx="329" cy="197" rx="137" ry="66"/>
        <ellipse cx="329" cy="197" rx="220" ry="103"/>
        <ellipse cx="329" cy="197" rx="290" ry="143"/>
        <ellipse class="outer-orbit" cx="329" cy="197" rx="303" ry="151"/>
      </g>
      <g class="crosshairs"><path d="M62 132h9m-4.5-4.5v9M567 227h8m-4-4v8M390 47h8m-4-4v8"/></g>
    </svg>`;
    const planets = tracks
      .map(
        (
          key,
        ) => `<a class="planet-spot planet-${key}" data-planet="${key}" href="${e(researchLink(key))}" title="${e(t(key))}" aria-label="${e(t(key) + " · " + t("researchTitle"))}"${state.track === key ? ' aria-current="true"' : ""}>
      <span aria-hidden="true" class="planet-surface"></span><span class="planet-label" dir="auto"><span class="label-full">${t(key)}</span><span class="label-short">${t(key + "Short")}</span></span></a>`,
      )
      .join("");
    return `<div class="sky-panel"><div class="atlas-map" role="group" aria-label="${e(t("mapLabel"))}">${paths}${planets}</div>
      <p class="map-hint">${icon("globe")}<span>${t("mapHint")}</span></p></div>`;
  }
  function cover() {
    const p = state.data.profile;
    const heading =
      p.name === NotebookSample.content.profile.name ? t("ai") : tr(p.name);
    $("cover").innerHTML = `<div class="hero-copy">
      <div class="eyebrow"><span class="metarule" aria-hidden="true"></span>${t("profile")}${state.data.sample ? '<span class="sample-tag">' + t("sample") + "</span>" : ""}</div>
      <h1><span class="hero-name">${heading}</span> <span class="atlas-title">${t("atlasTitle")}</span></h1>
      ${p.location || p.role ? meta() : ""}
      ${p.intro ? '<p class="intro">' + tr(p.intro) + "</p>" : ""}
      <div class="actions"><a class="button" data-show-all href="${e(researchLink("all"))}">${icon("book")}${t("explore")}</a>
      <button type="button" class="soft-button" data-act="about">${icon("person")}${t("about")}</button></div></div>${skyMap()}`;
  }
  const scenes = {
    research: { art: "research-veil", label: "veilName", text: "veilText" },
    project: { art: "project-spiral", label: "spiralName", text: "spiralText" },
    work: { art: "work-edge", label: "diskName", text: "diskText" },
    social: {
      art: "community-cluster",
      label: "clusterName",
      text: "clusterText",
    },
    interest: {
      art: "interest-milkyway",
      label: "milkyName",
      text: "milkyText",
    },
  };
  const sceneArt = (kind) => "./art/" + scenes[kind].art + ".webp";
  const samples = new Map(
    NotebookSample.content.entries.map((entry) => [entry.id, entry]),
  );
  function isOriginalExample(entry) {
    const original = samples.get(entry.id);
    return (
      original &&
      ["title", "summary", "detail", "period", "kind", "track"].every(
        (field) => entry[field] === original[field],
      )
    );
  }
  // Coordinates use the same 220 × 100 frame as the connecting lines.
  const sceneStars = {
    research: [[29, 72], [99, 36], [182, 19]],
    project: [[33, 70], [120, 21], [185, 49]],
    work: [[27, 72], [111, 50], [192, 29]],
    social: [[38, 50], [118, 18], [172, 78]],
    interest: [[30, 80], [113, 36], [184, 20]],
  };
  const sceneSelection = new Map();
  function starChart(kind, entries, selected) {
    const points = sceneStars[kind].slice(0, entries.length);
    const lines = points.slice(1).map(([x, y], i) => {
      const [fromX, fromY] = points[i];
      const dx = x - fromX, dy = y - fromY;
      return `<i class="star-line" style="left:${fromX / 2.2}%;top:${fromY}%;width:${Math.hypot(dx, dy) / 2.2}%;rotate:${Math.atan2(dy, dx)}rad" aria-hidden="true"></i>`;
    }).join("");
    const stars = entries.map((entry, i) => {
      const [x, y] = points[i];
      const label = tr(entry.title);
      return `<button type="button" class="scene-star" style="left:${x / 2.2}%;top:${y}%" data-star="${e(entry.id)}" aria-label="${label}" title="${label}" aria-pressed="${entry.id === selected.id}"><span aria-hidden="true"></span></button>`;
    }).join("");
    return `<div class="scene-explorer"><div class="scene-chart" dir="ltr" role="group" aria-label="${e(t("chooseEntry"))}"><i class="scene-trace" aria-hidden="true"></i>${lines}${stars}</div>
      ${entries.length > 1 ? `<p class="chart-hint">${t("chooseEntry")}</p>` : ""}</div>`;
  }
  const hasSliceDemo = (entry) => entry.id === "atlas-example-cloud-slice" && isOriginalExample(entry);
  function sceneReading(entry) {
    const label = hasSliceDemo(entry) ? "tryDemo" : isOriginalExample(entry) ? "readExample" : "details";
    return `<button type="button" class="scene-read" data-entry="${e(entry.id)}"><span class="scene-read-label">${t(label)}</span><span class="scene-read-title">${tr(entry.title)}<b aria-hidden="true">→</b></span></button>`;
  }
  function sceneHeading(kind, titleKey, entries, headingTag = "h2") {
    const scene = scenes[kind];
    const featured = entries.slice(0, sceneStars[kind].length);
    const selected = featured.find((entry) => entry.id === sceneSelection.get(kind)) || featured[0];
    return `<div class="scene scene-${kind}" data-scene="${kind}"><img class="scene-image" src="${sceneArt(kind)}" width="1400" height="500" loading="lazy" decoding="async" alt="${e(t(scene.text))}">
      <div class="scene-copy"><p class="scene-object">${t(scene.label)}</p>
      <${headingTag}>${t(titleKey)}</${headingTag}></div>
      ${selected ? starChart(kind, featured, selected) + `<div class="scene-reading" aria-live="polite">${sceneReading(selected)}</div>` : ""}
      </div>`;
  }
  const date = (entry) =>
    entry.period ? '<span class="date">' + tr(entry.period) + "</span>" : "";
  function entryMeta(entry, showTrack = false) {
    const trackTag =
      showTrack && tracks.includes(entry.track)
        ? `<span class="tag tint-${entry.track}">${t(entry.track)}</span>`
        : "";
    const mark = isOriginalExample(entry)
      ? '<span class="example-mark">' + t("sampleEntry") + "</span>"
      : "";
    const content = trackTag + mark + date(entry);
    return content ? '<span class="entry-meta">' + content + "</span>" : "";
  }
  function emptySection(kind) {
    const add =
      state.canEdit && kind
        ? `<button type="button" class="text-button" data-edit-section="${kind}">${icon("plus")}${t("add")}</button>`
        : "";
    return `<div class="empty-block"><p class="empty">${t("empty")}</p>${add}</div>`;
  }
  function research() {
    const buttons = ["all", "topic", "study"]
      .map(
        (key) =>
          `<button type="button" class="filter" data-filter="${key}" aria-pressed="${state.filter === key}">${t(key)}</button>`,
      )
      .join("");
    const options = ["all", ...tracks]
      .map(
        (key) =>
          `<option value="${key}"${state.track === key ? " selected" : ""}>${t(key === "all" ? "allTracks" : key)}</option>`,
      )
      .join("");
    const filters = `<div class="research-tools"><div class="filters" role="group" aria-label="${e(t("filter"))}">${buttons}</div>
      <label class="track-picker"><select id="research-track" aria-label="${e(t("track"))}">${options}</select>${icon("chevron")}</label></div>`;
    const cards = state.data.entries.filter(
      (x) =>
        ["topic", "study"].includes(x.kind) &&
        (state.filter === "all" || x.kind === state.filter) &&
        (state.track === "all" || x.track === state.track),
    );
    const topics = cards
      .filter((x) => x.kind === "topic")
      .map((x) => {
        const key = tracks.includes(x.track) ? x.track : "";
        return `<button type="button" class="card" data-entry="${e(x.id)}"><img class="card-art" src="${diagramFor(key)}" alt="" width="400" height="148" loading="lazy">
        <span class="card-body"><span class="card-meta"><span class="tag tint-${key || "orbit"}">${t(key || x.kind)}</span>${date(x)}</span>
        <span class="card-title">${tr(x.title)}</span><span class="card-summary">${tr(x.summary)}</span></span></button>`;
      })
      .join("");
    const studies = cards
      .filter((x) => x.kind === "study")
      .map(
        (x) => `<button type="button" class="study-row" data-entry="${e(x.id)}">
      <span class="study-kind">${icon("book")}${t("study")}</span><span class="study-main"><span class="card-title">${tr(x.title)}</span>
      <span class="record-summary">${tr(x.summary)}</span></span>${entryMeta(x, true)}</button>`,
      )
      .join("");
    const body =
      (topics ? '<div class="cards">' + topics + "</div>" : "") +
      (studies ? '<div class="study-list">' + studies + "</div>" : "");
    $("research").innerHTML =
      sceneHeading("research", "researchTitle", cards) +
      filters +
      (body || emptySection(state.filter === "study" ? "study" : "topic"));
  }
  function selectTrack(track, navigate = false, clearKind = false) {
    if (track !== "all" && !tracks.includes(track)) return;
    state.track = track;
    if (clearKind) state.filter = "all";
    if (navigate && location.protocol !== "file:")
      history.pushState(null, "", researchLink(track));
    research();
    document.querySelectorAll("[data-planet]").forEach((link) => {
      if (link.dataset.planet === track)
        link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
  }
  function projects() {
    const list = state.data.entries.filter((x) => x.kind === "project");
    const rows = list
      .map(
        (
          x,
        ) => `<button type="button" class="project-row" data-entry="${e(x.id)}">
      <img src="${diagramFor(x.track)}" width="260" height="180" alt="" loading="lazy">
      <span class="flat-copy">${entryMeta(x, true)}<span class="card-title">${tr(x.title)}</span>
      <span class="record-summary">${tr(x.summary)}</span></span></button>`,
      )
      .join("");
    $("project-list").innerHTML =
      '<div class="project-feature">' +
      sceneHeading("project", "project", list) +
      '<div class="project-entries">' +
      (rows || emptySection("project")) +
      "</div></div>";
  }
  function recordEntries(kind, entries, className, titleTag) {
    if (!entries.length) return emptySection(kind);
    return entries
      .map(
        (x) => `<article class="${className}">${entryMeta(x)}
      <${titleTag}>${tr(x.title)}</${titleTag}>${x.summary ? "<p>" + tr(x.summary) + "</p>" : ""}
      ${x.detail ? '<button type="button" class="text-button" data-entry="' + e(x.id) + '">' + t("details") + "</button>" : ""}</article>`,
      )
      .join("");
  }
  function records() {
    const groups = ["work", "social"]
      .map(
        (kind) => {
          const entries = state.data.entries.filter((entry) => entry.kind === kind);
          return '<div class="record-group">' +
          sceneHeading(kind, kind, entries, "h3") +
          '<div class="timeline">' +
          recordEntries(kind, entries, "record", "h4") +
          "</div></div>";
        },
      )
      .join("");
    $("experience").innerHTML =
      '<div class="section-head"><h2>' +
      t("journey") +
      '</h2></div><div class="record-groups">' +
      groups +
      "</div>";
    const interests = state.data.entries.filter((entry) => entry.kind === "interest");
    $("interest-list").innerHTML =
      sceneHeading("interest", "offHours", interests) +
      '<div class="interest-grid">' +
      recordEntries("interest", interests, "interest-card", "h3") +
      "</div>";
  }
  function footer() {
    let ownerControl = "";
    if (state.canEdit)
      ownerControl = `<button type="button" class="text-button" data-act="edit">${icon("edit")}${t("edit")}</button>`;
    else if (state.remoteReady) {
      const returnTo =
        "/?" + new URLSearchParams({ lang: state.lang, edit: "1" }).toString();
      ownerControl = `<a class="text-button" rel="nofollow" target="_top" href="/signin-with-chatgpt?return_to=${encodeURIComponent(returnTo)}">${t("signin")}</a>`;
    }
    $("footer").innerHTML =
      brand() +
      `<div class="foot-end">${ownerControl}<a class="text-button" href="#home">${t("top")}</a></div>`;
  }
  function dialogBar(title) {
    return (
      '<div class="dialog-top"><h2 id="dialog-title" class="dialog-title">' +
      title +
      '</h2><button type="button" class="icon-button" data-act="close" aria-label="' +
      e(t("close")) +
      '">' +
      icon("close") +
      "</button></div>"
    );
  }
  function showDialog(html, type) {
    const dlg = $("dialog");
    state.modal = type;
    dlg.classList.toggle("editor-dialog", type === "edit");
    $("dialog-body").innerHTML = html;
    dlg.setAttribute("aria-labelledby", "dialog-title");
    if (!dlg.open) dlg.showModal();
  }
  function about() {
    const p = state.data.profile;
    showDialog(
      '<div class="dialog-inner">' +
        dialogBar(t("about")) +
        "<h3>" +
        tr(p.name) +
        "</h3>" +
        meta() +
        '<p class="rich">' +
        tr(p.bio || p.intro) +
        "</p>" +
        (p.email
          ? '<a class="soft-button" href="mailto:' +
            e(encodeURIComponent(p.email).replace("%40", "@")) +
            '">' +
            icon("mail") +
            "<bdi>" +
            e(p.email) +
            "</bdi></a>"
          : "") +
        "</div>",
      "about",
    );
  }
  function detail(id) {
    const x = state.data.entries.find((item) => item.id === id);
    if (!x) return;
    const showSlice = hasSliceDemo(x);
    showDialog(
      '<img class="dialog-art" src="' +
        (scenes[x.kind] ? sceneArt(x.kind) : diagramFor(x.track)) +
        '" alt=""><div class="dialog-inner">' +
        dialogBar(tr(x.title)) +
        '<p class="dialog-meta">' +
        t(x.kind) +
        (isOriginalExample(x) ? " · " + t("sampleEntry") : "") +
        (tracks.includes(x.track) ? " · " + t(x.track) : "") +
        (x.period ? " · " + tr(x.period) : "") +
        '</p><p class="rich">' +
        tr(x.summary) +
        "</p>" +
        (x.detail ? '<p class="rich">' + tr(x.detail) + "</p>" : "") +
        (showSlice ? `<div class="cloud-demo"><canvas width="900" height="390" role="img" aria-label="${e(t("sliceView"))}"></canvas>
          <label for="slice-height">${t("sliceHeight")} <output data-height for="slice-height"></output></label>
          <input id="slice-height" type="range" min="0" max="90" value="75" dir="ltr">
          <p>${t("pointCount")} <span data-points></span></p></div>` : "") +
        "</div>",
      { entry: id },
    );
    if (showSlice) window.mountCloudSlice($("dialog-body").querySelector(".cloud-demo"));
  }
  function closeDialog() {
    if (
      state.modal === "edit" &&
      window.NotebookEditor &&
      !NotebookEditor.canClose()
    )
      return;
    $("dialog").close();
    state.modal = null;
  }
  function render() {
    document.documentElement.lang = state.lang;
    document.documentElement.dir = state.lang === "ar" ? "rtl" : "ltr";
    document.title = raw(state.data.profile.brand) + " · " + t("profile");
    document.querySelector('meta[name="description"]').content = raw(
      state.data.profile.intro,
    );
    $("skip").textContent = t("skip");
    header();
    cover();
    research();
    projects();
    records();
    footer();
    if (state.modal === "about") about();
    else if (state.modal?.entry) detail(state.modal.entry);
  }
  let generation = 0,
    noticeTimer;
  function notice(key, options = {}) {
    clearTimeout(noticeTimer);
    const node = $("notice");
    node.replaceChildren();
    node.hidden = !key;
    if (!key) return;
    node.append(document.createTextNode(t(key)));
    if (options.retry) {
      const b = document.createElement("button");
      b.textContent = t("retry");
      b.onclick = options.retry;
      node.append(b);
    }
    if (options.duration)
      noticeTimer = setTimeout(() => {
        node.hidden = true;
      }, options.duration);
  }
  function localise() {
    const seq = ++generation,
      lang = state.lang;
    render();
    notice(null);
    const { profile, entries } = state.data;
    const fields = [
      profile.brand,
      profile.name,
      profile.role,
      profile.location,
      profile.intro,
      profile.bio,
      ...entries.flatMap((x) => [x.title, x.summary, x.detail, x.period]),
    ];
    if (fields.every((s) => NotebookTranslate.known(s, lang) !== undefined))
      return;
    notice("translating");
    NotebookTranslate.fill(fields, lang, () => seq === generation)
      .then(() => {
        if (seq === generation) {
          render();
          notice(null);
        }
      })
      .catch(() => {
        if (seq === generation) {
          render();
          notice("translateError", { retry: localise });
        }
      });
  }
  function updateNav() {
    const atBottom =
      window.scrollY > 0 &&
      window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 3;
    let active = atBottom ? "life" : "home";
    if (!atBottom)
      for (const [id] of nav)
        if ($(id).getBoundingClientRect().top <= 130) active = id;
    document.querySelectorAll("nav .navlink").forEach((el) => {
      if (el.hash === "#" + active) el.setAttribute("aria-current", "location");
      else el.removeAttribute("aria-current");
    });
  }
  let scrollFrame;
  window.addEventListener(
    "scroll",
    () => {
      if (!scrollFrame)
        scrollFrame = requestAnimationFrame(() => {
          scrollFrame = 0;
          updateNav();
        });
    },
    { passive: true },
  );
  document.addEventListener("change", (ev) => {
    if (ev.target.id === "research-track") {
      selectTrack(ev.target.value, true);
      $("research-track").focus({ preventScroll: true });
      return;
    }
    if (ev.target.id !== "language" || !validLang(ev.target.value)) return;
    state.lang = ev.target.value;
    try {
      localStorage.setItem("fieldnotes-language", state.lang);
    } catch {}
    try {
      const u = new URL(location.href);
      u.searchParams.set("lang", state.lang);
      history.replaceState(null, "", u);
    } catch {}
    localise();
    $("language").focus({ preventScroll: true });
  });
  document.addEventListener("click", (ev) => {
    const b = ev.target.closest("button,a");
    if (!b) return;
    if (b.hasAttribute("data-star")) {
      const entry = state.data.entries.find((item) => item.id === b.dataset.star);
      const scene = b.closest("[data-scene]");
      if (!scene || !entry) return;
      sceneSelection.set(scene.dataset.scene, entry.id);
      scene.querySelectorAll("[data-star]").forEach((star) =>
        star.setAttribute("aria-pressed", String(star === b))
      );
      scene.querySelector(".scene-reading").innerHTML = sceneReading(entry);
      return;
    }
    if (b.hasAttribute("data-planet") || b.hasAttribute("data-show-all")) {
      if (
        ev.ctrlKey ||
        ev.metaKey ||
        ev.shiftKey ||
        ev.altKey ||
        ev.button !== 0
      )
        return;
      ev.preventDefault();
      selectTrack(b.dataset.planet || "all", true, true);
      $("research").focus({ preventScroll: true });
      $("research").scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
        block: "start",
      });
      return;
    }
    if (b.hasAttribute("data-edit-section") && state.canEdit) {
      window.NotebookEditor.open(b.dataset.editSection, state.track);
      return;
    }
    if (b.hasAttribute("data-filter")) {
      state.filter = b.dataset.filter;
      research();
      $("research")
        .querySelector('[data-filter="' + state.filter + '"]')
        .focus({ preventScroll: true });
      return;
    }
    if (b.hasAttribute("data-entry")) {
      detail(b.dataset.entry);
      return;
    }
    if (b.dataset.act === "about") about();
    if (b.dataset.act === "close") closeDialog();
    if (
      (b.dataset.act === "edit" || b.dataset.act === "quick-edit") &&
      state.canEdit
    )
      window.NotebookEditor.open();
    if (b.dataset.act === "menu") {
      const open = $("nav").classList.toggle("open");
      b.setAttribute("aria-expanded", String(open));
    }
    if (b.matches("nav a")) {
      $("nav").classList.remove("open");
      document
        .querySelector('[data-act="menu"]')
        .setAttribute("aria-expanded", "false");
    }
  });
  $("dialog").addEventListener("cancel", (ev) => {
    ev.preventDefault();
    closeDialog();
  });
  $("dialog").addEventListener("click", (ev) => {
    if (ev.target === $("dialog")) {
      const box = $("dialog").getBoundingClientRect();
      if (
        ev.clientX < box.left ||
        ev.clientX > box.right ||
        ev.clientY < box.top ||
        ev.clientY > box.bottom
      )
        closeDialog();
    }
  });
  window.addEventListener("popstate", () => {
    selectTrack(trackFromURL());
  });
  function resumeOwnerEdit() {
    const url = new URL(location.href);
    if (url.searchParams.get("edit") !== "1") return;
    url.searchParams.delete("edit");
    history.replaceState(null, "", url);
    if (!state.canEdit) {
      notice("noEditor", { duration: 5500 });
      return;
    }
    if (window.NotebookEditor) window.NotebookEditor.open();
    else
      window.addEventListener("load", () => window.NotebookEditor.open(), {
        once: true,
      });
  }
  async function init() {
    if (visitorReadOnly) {
      const url = new URL(location.href);
      if (url.searchParams.has("edit")) {
        url.searchParams.delete("edit");
        history.replaceState(null, "", url);
      }
      if (validContent(window.FIELDNOTES_FILE)) state.data = window.FIELDNOTES_FILE;
      localise();
      return;
    }
    if (offline) {
      let d = window.FIELDNOTES_FILE;
      try {
        const saved = JSON.parse(localStorage.getItem(storageKey));
        if (validContent(saved)) d = saved;
      } catch {}
      if (validContent(d)) state.data = d;
      localise();
      return;
    }
    render();
    try {
      const r = await fetch("./api/notebook", { cache: "no-store" });
      if (!r.ok) throw Error();
      const result = await r.json();
      if (result.content !== null && !validContent(result.content))
        throw Error();
      if (result.content) state.data = result.content;
      state.remoteReady = true;
      state.canEdit = result.canEdit === true;
      state.revision = result.revision;
      localise();
      resumeOwnerEdit();
    } catch {
      localise();
      notice("loadError", { retry: init });
    }
  }
  async function save(d) {
    if (visitorReadOnly) throw Error("readOnly");
    if (!validContent(d)) throw Error("invalid");
    if (offline) {
      try {
        localStorage.setItem(storageKey, JSON.stringify(d));
      } catch {
        throw Error("saveError");
      }
    } else {
      const r = await fetch("./api/notebook", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ revision: state.revision, content: d }),
      });
      if (!r.ok)
        throw Error(
          r.status === 409
            ? "conflict"
            : r.status === 422 || r.status === 413
              ? "invalid"
              : "saveError",
        );
      const result = await r.json();
      state.revision = result.revision;
    }
    state.data = structuredClone(d);
    state.modal = null;
    $("dialog").close();
    localise();
    if ($("notice").hidden) notice("saved", { duration: 2600 });
  }
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((changes) => {
      for (const change of changes) {
        change.target.toggleAttribute("data-in-view", change.isIntersecting);
      }
    });
    document.querySelectorAll("main > .section").forEach((section) => observer.observe(section));
  }
  init();
  return {
    state,
    visitorReadOnly,
    t,
    e,
    icon,
    dialogBar,
    showDialog,
    closeDialog,
    validContent,
    save,
    kinds,
    tracks,
  };
})();
