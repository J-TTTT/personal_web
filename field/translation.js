// Original text stays on the device. Only language model binaries are downloaded.
window.NotebookTranslate = (() => {
  const { index } = NotebookLanguage;
  const memories = new Map();
  const loaders = new Map();
  try {
    const saved = JSON.parse(
      localStorage.getItem("fieldnotes-translations-v1") || "[]",
    );
    if (Array.isArray(saved))
      for (const pair of saved.slice(-1200)) {
        if (
          Array.isArray(pair) &&
          pair.length === 2 &&
          pair.every((v) => typeof v === "string")
        )
          memories.set(pair[0], pair[1]);
      }
  } catch {}
  function key(text, locale) {
    return JSON.stringify([locale, text]);
  }
  function known(text, locale) {
    if (!text || locale === "zh-Hans") return text;
    const sample = NotebookSample.dictionary.get(text);
    if (sample) return sample[index(locale)];
    if (
      !/\p{L}/u.test(text) ||
      /^\s*(?:https?:\/\/\S+|[\w.+-]+@[\w.-]+\.\w+)\s*$/i.test(text)
    )
      return text;
    return memories.get(key(text, locale));
  }
  function remember(text, locale, result) {
    if (typeof result !== "string" || !result.trim())
      throw Error("Empty translation");
    memories.set(key(text, locale), result);
    if (memories.size > 1200) memories.delete(memories.keys().next().value);
  }
  function persist() {
    try {
      localStorage.setItem(
        "fieldnotes-translations-v1",
        JSON.stringify(Array.from(memories)),
      );
    } catch {}
  }
  function classic(src) {
    if (!loaders.has(src))
      loaders.set(
        src,
        new Promise((resolve, reject) => {
          const script = document.createElement("script");
          script.src = src;
          script.onload = resolve;
          script.onerror = () => {
            loaders.delete(src);
            reject(Error("Language resource unavailable"));
          };
          document.head.append(script);
        }),
      );
    return loaders.get(src);
  }
  let active = null,
    activeTarget = "";
  async function release() {
    const previous = active;
    active = null;
    activeTarget = "";
    if (previous) {
      try {
        await previous.delete();
      } catch {}
    }
  }
  async function engineFor(locale) {
    if (active && activeTarget === locale) return active;
    await release();
    const root = new URL("./vendor/bergamot/", document.baseURI);
    const { BatchTranslator } = await import(
      new URL("translator.js", root).href
    );
    const registry =
      window.FIELDNOTES_PORTABLE && !window.FIELDNOTES_MODEL_SERVER
        ? "models.json"
        : "site-models.json";
    active = new BatchTranslator({
      registryUrl: new URL(registry, root).href,
      workers: 1,
      batchSize: 5,
      cacheSize: 2000,
      downloadTimeout: 110000,
    });
    activeTarget = locale;
    return active;
  }
  async function withDeadline(promise, ms) {
    let timer;
    try {
      return await Promise.race([
        promise,
        new Promise((_, reject) => {
          timer = setTimeout(
            () => reject(Error("Language pack timed out")),
            ms,
          );
        }),
      ]);
    } finally {
      clearTimeout(timer);
    }
  }
  async function translateGroup(strings, from, to, targetLocale, stillCurrent) {
    if (!strings.length) return;
    if (from === to) {
      strings.forEach((s) => remember(s, targetLocale, s));
      return;
    }
    let native;
    try {
      if (
        window.Translator &&
        (await Translator.availability({
          sourceLanguage: from,
          targetLanguage: to,
        })) === "available"
      ) {
        native = await Translator.create({
          sourceLanguage: from,
          targetLanguage: to,
        });
        for (const s of strings) {
          if (!stillCurrent()) return;
          remember(
            s,
            targetLocale,
            await withDeadline(native.translate(s), 20000),
          );
        }
        return;
      }
    } catch {
      /* A portable WebAssembly engine also works on mobile browsers. */
    } finally {
      native?.destroy();
    }
    if (!stillCurrent()) return;
    const engine = await engineFor(to);
    const pending = strings.filter((s) => known(s, targetLocale) === undefined);
    for (let i = 0; i < pending.length && stillCurrent(); i += 5) {
      await withDeadline(
        Promise.all(
          pending.slice(i, i + 5).map(async (s) => {
            const translated = await engine.translate({
              from,
              to,
              text: s,
              html: false,
            });
            remember(s, targetLocale, translated.target.text);
          }),
        ),
        130000,
      );
    }
  }
  let queue = Promise.resolve();
  function fill(strings, locale, stillCurrent) {
    const job = queue.then(async () => {
      if (!stillCurrent()) return;
      const pending = Array.from(new Set(strings)).filter(
        (s) => typeof s === "string" && known(s, locale) === undefined,
      );
      if (!pending.length) return;
      try {
        if (locale === "zh-Hant") {
          await classic("./vendor/opencc/cn2t.js");
          const convert = OpenCC.Converter({ from: "cn", to: "tw" });
          pending.forEach((s) => remember(s, locale, convert(s)));
        } else {
          const chinese = pending.filter((s) => /\p{Script=Han}/u.test(s));
          // Loading a single model at a time also fits memory-constrained mobile browsers.
          // Reuse the English pivot for all subsequent language switches.
          const missingEnglish = chinese.filter(
            (s) => known(s, "en") === undefined,
          );
          await translateGroup(missingEnglish, "zh", "en", "en", stillCurrent);
          if (!stillCurrent()) return;
          const pivots = chinese.map((s) => known(s, "en"));
          const english = pending.filter((s) => !/\p{Script=Han}/u.test(s));
          if (locale === "en") english.forEach((s) => remember(s, "en", s));
          else {
            const targets = Array.from(new Set([...pivots, ...english])).filter(
              (s) => known(s, locale) === undefined,
            );
            await translateGroup(targets, "en", locale, locale, stillCurrent);
            if (stillCurrent())
              chinese.forEach((s, i) =>
                remember(s, locale, known(pivots[i], locale)),
              );
          }
        }
      } catch (error) {
        await release();
        throw error;
      } finally {
        persist();
      }
    });
    queue = job.catch(() => {});
    return job;
  }
  return { known, fill };
})();
