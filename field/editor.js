window.NotebookEditor = (() => {
  if (Fieldnotes.visitorReadOnly) return undefined;
  const {
    state,
    t,
    e,
    icon,
    dialogBar,
    showDialog,
    validContent,
    kinds,
    tracks,
  } = Fieldnotes;
  const get = (id) => document.getElementById(id);
  let suggestedTrack = "";
  let draft = null,
    baseline = "",
    tab = "basic",
    busy = false;
  const limits = {
    brand: 240,
    name: 240,
    role: 240,
    location: 240,
    intro: 6000,
    bio: 6000,
    email: 254,
    title: 240,
    period: 80,
    summary: 6000,
    detail: 6000,
  };
  function field(key, value, multiline = false, required = false) {
    const attr =
      ' data-key="' +
      key +
      '" maxlength="' +
      limits[key] +
      '" dir="auto" lang="zh-Hans"' +
      (required ? " required" : "");
    const control = multiline
      ? '<textarea rows="' +
        (key === "detail" || key === "bio" ? "4" : "2") +
        '"' +
        attr +
        ">" +
        e(value) +
        "</textarea>"
      : '<input type="' +
        (key === "email" ? "email" : "text") +
        '" value="' +
        e(value) +
        '"' +
        attr +
        ">";
    return (
      '<label class="field' +
      (multiline ? " wide" : "") +
      '"><span>' +
      t(key) +
      (required ? " *" : "") +
      "</span>" +
      control +
      "</label>"
    );
  }
  const status = (key) => {
    const node = get("edit-status");
    if (node) node.textContent = key ? t(key) : "";
  };
  function basic() {
    const p = draft.profile;
    return (
      '<div class="edit-fields">' +
      ["brand", "name", "role", "location"]
        .map((k) => field(k, p[k], false, k === "brand" || k === "name"))
        .join("") +
      field("intro", p.intro, true) +
      field("bio", p.bio, true) +
      field("email", p.email) +
      '<label class="checkline"><input type="checkbox" id="example-check"' +
      (draft.sample ? " checked" : "") +
      ">" +
      t("isSample") +
      "</label></div>"
    );
  }
  function group() {
    return (
      draft.entries
        .filter((x) => x.kind === tab)
        .map(
          (x) =>
            '<div class="edit-item" data-edit-id="' +
            e(x.id) +
            '"><div class="edit-fields">' +
            field("title", x.title, false, true) +
            field("period", x.period) +
            field("summary", x.summary, true) +
            field("detail", x.detail, true) +
            (["topic", "study", "project"].includes(tab)
              ? '<label class="field">' +
                t("track") +
                '<select data-key="track">' +
                ["", ...tracks]
                  .map(
                    (value) =>
                      '<option value="' +
                      value +
                      '"' +
                      ((x.track || "") === value ? " selected" : "") +
                      ">" +
                      t(value || "unassigned") +
                      "</option>",
                  )
                  .join("") +
                "</select></label>"
              : "") +
            '</div><button type="button" class="text-button" data-edit-cmd="remove">' +
            t("remove") +
            "</button></div>",
        )
        .join("") +
      '<button type="button" class="soft-button" data-edit-cmd="add">' +
      icon("plus") +
      t("add") +
      "</button>"
    );
  }
  function backup() {
    return (
      '<p class="hint">' +
      t("backupHint") +
      '</p><div class="actions"><button class="soft-button" type="button" data-edit-cmd="export">' +
      t("export") +
      '</button><button class="soft-button" type="button" data-edit-cmd="import">' +
      t("import") +
      '</button><input type="file" id="backup-file" accept=".json,application/json" hidden></div>'
    );
  }
  function draw(message) {
    const tabs = ["basic", ...kinds, "backup"]
      .map(
        (k) =>
          '<button type="button" class="edit-tab" data-tab="' +
          k +
          '" aria-pressed="' +
          (k === tab) +
          '">' +
          t(k) +
          "</button>",
      )
      .join("");
    showDialog(
      '<div class="dialog-inner">' +
        dialogBar(t("edit")) +
        '<p class="hint">' +
        t("editorHint") +
        "</p>" +
        (state.offline ? '<p class="hint">' + t("offline") + "</p>" : "") +
        '<div class="edit-tabs" role="group" aria-label="' +
        e(t("category")) +
        '">' +
        tabs +
        '</div><form id="edit-form"><div id="edit-panel">' +
        (tab === "basic" ? basic() : tab === "backup" ? backup() : group()) +
        '</div><div class="editor-actions"><span id="edit-status" class="form-msg" role="status"></span><button class="button" id="submit-changes" type="submit">' +
        t("save") +
        "</button></div></form></div>",
      "edit",
    );
    status(message);
  }
  function open(section = "basic", track = "") {
    suggestedTrack = tracks.includes(track) ? track : "";
    draft = structuredClone(state.data);
    baseline = JSON.stringify(draft);
    tab = kinds.includes(section) ? section : "basic";
    busy = false;
    draw();
  }
  function canClose() {
    return (
      !busy &&
      (JSON.stringify(draft) === baseline || window.confirm(t("discard")))
    );
  }
  function sync(target) {
    if (!draft || state.modal !== "edit") return;
    if (target.id === "example-check") {
      draft.sample = target.checked;
      return;
    }
    const key = target.dataset.key;
    if (!key) return;
    const parent = target.closest("[data-edit-id]");
    const obj = parent
      ? draft.entries.find((x) => x.id === parent.dataset.editId)
      : draft.profile;
    if (obj && (Object.hasOwn(obj, key) || (parent && key === "track")))
      obj[key] = target.value;
  }
  document.addEventListener("input", (ev) => sync(ev.target));
  document.addEventListener("change", async (ev) => {
    sync(ev.target);
    if (ev.target.id !== "backup-file") return;
    const file = ev.target.files[0];
    if (!file) return;
    try {
      if (file.size > 1000000) throw Error();
      const item = JSON.parse(await file.text());
      const data = item.format === "fieldnotes-backup" ? item.content : item;
      if (!validContent(data)) throw Error();
      draft = structuredClone(data);
      tab = "basic";
      draw("imported");
      get("dialog").scrollTop = 0;
    } catch {
      status("badFile");
      ev.target.value = "";
    }
  });
  document.addEventListener("click", (ev) => {
    if (state.modal !== "edit" || busy) return;
    const b = ev.target.closest("button");
    if (!b) return;
    if (b.dataset.tab) {
      tab = b.dataset.tab;
      draw();
      document
        .querySelector('[data-tab="' + tab + '"]')
        .focus({ preventScroll: true });
      return;
    }
    switch (b.dataset.editCmd) {
      case "remove": {
        const id = b.closest("[data-edit-id]").dataset.editId;
        draft.entries = draft.entries.filter((x) => x.id !== id);
        draw();
        break;
      }
      case "add": {
        if (draft.entries.length >= 100) {
          status("invalid");
          break;
        }
        const id = crypto.randomUUID
          ? crypto.randomUUID()
          : "entry-" +
            Date.now().toString(36) +
            Math.random().toString(36).slice(2);
        draft.entries.push({
          id,
          kind: tab,
          title: "",
          period: "",
          summary: "",
          detail: "",
          track: suggestedTrack,
        });
        draw();
        const items = document.querySelectorAll(
          '[data-edit-id] input[data-key="title"]',
        );
        items[items.length - 1]?.focus();
        break;
      }
      case "export": {
        const file = new Blob(
          [
            JSON.stringify(
              { format: "fieldnotes-backup", version: 1, content: draft },
              null,
              2,
            ),
          ],
          { type: "application/json" },
        );
        const url = URL.createObjectURL(file),
          a = document.createElement("a");
        a.href = url;
        a.download =
          "fieldnotes-" + new Date().toISOString().slice(0, 10) + ".json";
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
        break;
      }
      case "import":
        get("backup-file").click();
        break;
    }
  });
  document.addEventListener("submit", async (ev) => {
    if (ev.target.id !== "edit-form") return;
    ev.preventDefault();
    if (busy) return;
    if (!validContent(draft)) {
      const missing = draft.entries.find((x) => !x.title.trim());
      tab = missing ? missing.kind : "basic";
      draw("invalid");
      get("edit-form").reportValidity();
      return;
    }
    busy = true;
    get("submit-changes").disabled = true;
    status("saving");
    const form = get("edit-form");
    form.inert = true;
    document.querySelector(".edit-tabs").inert = true;
    try {
      await Fieldnotes.save(draft);
      draft = null;
    } catch (error) {
      const key = ["invalid", "conflict"].includes(error.message)
        ? error.message
        : "saveError";
      status(key);
    } finally {
      busy = false;
      if (get("submit-changes")) {
        get("submit-changes").disabled = false;
        form.inert = false;
        document.querySelector(".edit-tabs").inert = false;
      }
    }
  });
  return { open, canClose };
})();
