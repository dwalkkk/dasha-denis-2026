// Shared by the game and the web editor. Supports texts + calendar photo/video add/replace/delete + live cloud sync.
(() => {
  "use strict";
  const baseURL = new URL(".", document.currentScript.src);
  const draftKey = "dd2026_text_v1:" + baseURL.pathname;
  const localKey = draftKey + ":local";
  const PROJECT_ID = "dasha-denis-2026";
  const PUBLISHER_API = "https://album-publisher-api.vercel.app";
  const source = window.LOVE_DATA;
  const rows = [], fields = new Map(), setters = new Map(), literals = new Map();
  const monthIds = new Set();
  const memoryMeta = new Map();
  const blank = () => ({ version: 1, values: {} });
  const colors = ["pink", "green", "blue", "yellow"];
  const extImg = /\.(?:jpe?g|png|webp|gif|avif)$/i;
  const extVid = /\.(?:mp4|webm|mov|m4v)$/i;
  let published = blank(), active = blank();

  function cleanText(v, max, allowEmpty = false) {
    if (typeof v !== "string") return false;
    if (!allowEmpty && !v.trim()) return false;
    if (v.length > max) return false;
    return !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]|\p{Extended_Pictographic}/u.test(v);
  }

  function validMediaPath(v, kind = "media", optional = false) {
    if (v === "" && optional) return true;
    if (typeof v !== "string" || v.length > 520) return false;
    const isBlob = /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\/[^\s"'<>\\]+$/i.test(v);
    if (!isBlob) {
      if (!/^media\/(?:photos|thumbs|videos|audio)\//.test(v)) return false;
      if (/[\\%?#:<>"'\u0000-\u001f\u007f]/.test(v)) return false;
      if (v.split("/").some((s) => !s || s === "." || s === ".." || s.trim() !== s)) return false;
    }
    const clean = v.split("?")[0];
    if (kind === "photo" || kind === "image") return extImg.test(clean);
    if (kind === "video") return extVid.test(clean);
    return extImg.test(clean) || extVid.test(clean);
  }

  function add(id, group, label, value, max, setter, details = {}) {
    if (typeof value !== "string") return;
    const row = { id, group, label, value, max, ...details };
    if (fields.has(id)) throw Error("Повтор поля " + id);
    fields.set(id, row);
    rows.push(row);
    if (setter) setters.set(id, setter);
  }

  for (const [key, label, max] of [
    ["finaleLetter", "Письмо Денису от Даши", 20000],
    ["finaleTitle", "Заголовок письма", 140],
    ["titleLeft", "Заголовок слева", 24],
    ["titleRight", "Заголовок справа", 24],
    ["subtitle", "Подзаголовок игры", 100],
    ["girlName", "Имя Даши на карте", 28],
    ["boyName", "Имя Дениса на карте", 28],
  ]) {
    add("meta." + key, key.startsWith("finale") ? "letter" : "title", label, source.meta[key], max, (data, v) => (data.meta[key] = v));
  }

  function vk(path, label, max = 500) {
    const key = path.pop();
    const parent = (d) => path.reduce((o, k) => o[k], d.vkIntro);
    add(["vk", ...path, key].join("."), "vk", label, parent(source)[key], max, (data, v) => (parent(data)[key] = v));
  }
  for (const [key, label] of Object.entries({
    headerName: "Имя Даши в переписке",
    headerStatus: "Статус Даши",
    date: "Дата переписки",
    leftLabel: "Слева",
    rightLabel: "Справа",
    finishButton: "Кнопка продолжения",
    outroNote: "Подпись в конце",
  })) {
    vk([key], label, 180);
  }
  source.vkIntro.initialMessages.forEach((m, i) => vk(["initialMessages", i, "text"], (m.from === "dasha" ? "Даша" : "Денис") + " · " + m.time));
  source.vkIntro.turns.forEach((m, i) => {
    vk(["turns", i, "send"], "Даша · " + m.sendTime);
    if (m.quote) vk(["turns", i, "quote"], "Цитата Дениса · " + m.sendTime);
    m.replies.forEach((r, j) => vk(["turns", i, "replies", j, "text"], "Денис · " + r.time));
  });

  source.months.forEach((month, i) => {
    monthIds.add(month.id);
    const info = { monthId: month.id, chapter: month.name };
    for (const [k, label] of Object.entries({ name: "Название месяца", place: "Место", subtitle: "Подзаголовок" })) {
      add("month." + month.id + "." + k, "month", label, month[k], k === "name" ? 24 : 180, (data, v) => (data.months[i][k] = v), info);
    }
    add("voice." + month.id + ".label", "month", "Подпись голосового", month.voice.label, 120, (data, v) => (data.months[i].voice.label = v), info);
    month.memories.forEach((mem) => {
      memoryMeta.set(mem.id, { monthIndex: i, monthId: month.id, chapter: month.name, mem });
      for (const k of ["caption", "badge"]) {
        add(
          "memory." + mem.id + "." + k,
          "memory",
          mem.day + " · " + (k === "caption" ? "Подпись" : "Наклейка"),
          mem[k] ?? "",
          k === "caption" ? 1200 : 30,
          null,
          { ...info, memoryId: mem.id, day: mem.day, mediaType: mem.type, src: mem.src, thumb: mem.thumb || "", badgeColor: mem.badgeColor || "pink", image: mem.thumb || (mem.type === "photo" ? mem.src : null) }
        );
      }
    });
  });

  for (const [group, label, value, who, interior] of window.DD_LINES || []) {
    const kind = ["dialog", "npc"].includes(group) ? "line" : "copy";
    const id = kind + "." + value;
    literals.set(value, id);
    add(id, group, label, value, kind === "line" ? 1200 : group === "sign" ? 64 : 220, null, {
      who,
      interior,
      location: interior ? "room" : "world",
      speakerLabel: group === "npc" ? label : undefined,
    });
  }

  function validateAdditions(monthId, list) {
    if (!Array.isArray(list) || list.length > 120) {
      throw Error("Некорректный список добавленных фото/видео.");
    }
    const seen = new Set();
    return list.map((item, idx) => {
      if (!item || typeof item !== "object" || Array.isArray(item)) {
        throw Error(`Запись ${idx + 1}: некорректный объект.`);
      }
      const id = String(item.id || "");
      if (!/^custom-[a-zA-Z0-9_-]{1,72}$/.test(id) || seen.has(id)) {
        throw Error(`Запись ${idx + 1}: нужен уникальный ID custom-…`);
      }
      seen.add(id);
      const type = item.type === "video" ? "video" : "photo";
      const day = Number(item.day);
      if (!Number.isInteger(day) || day < 1 || day > 31) {
        throw Error(`Запись ${idx + 1}: день должен быть от 1 до 31.`);
      }
      if (!validMediaPath(item.src, type)) {
        throw Error(`Запись ${idx + 1}: некорректный путь к медиафайлу.`);
      }
      const thumb = item.thumb ? String(item.thumb) : "";
      if (thumb && !validMediaPath(thumb, "image", true)) {
        throw Error(`Запись ${idx + 1}: некорректный путь к миниатюре.`);
      }
      const caption = item.caption ?? "";
      const badge = item.badge ?? "";
      if (!cleanText(caption, 1200, true) || !cleanText(badge, 40, true)) {
        throw Error(`Запись ${idx + 1}: проверьте подпись и наклейку (без эмодзи).`);
      }
      const badgeColor = colors.includes(item.badgeColor) ? item.badgeColor : "pink";
      return {
        id,
        day,
        type,
        src: item.src,
        ...(thumb ? { thumb } : {}),
        caption,
        ...(badge ? { badge, badgeColor } : {}),
      };
    });
  }

  // v15 stored literal phrases as keys. Keep edited text and media together
  // when importing a draft made before the change of narrator.
  const previousPhrases = new Map([
    ["для тебя, Даша · начни наше путешествие по Перми 2026", "Любименький, давай проживём этот год ещё раз?"],
    ["Письмо", "Письмо от Даши"],
    ["Солнышко, добро пожаловать в нашу зимнюю Пермь! Посмотри рядом на снегу.", "Денис, с Новым годом! Я кое-что для тебя приготовила. Видишь огонёк на снегу?"],
    ["Ой, что там так тепло светится у Компроса?", "Вон там, у тропинки? Даш, а что это?"],
    ["Наш «Дневник 2026». Подними его — внутри все наши любимые места и воспоминания!", "Мой подарок тебе. Я собрала наш год в одну игру. Подними дневник, и я всё покажу!"],
    ["Пошли, любименький! Пройдём каждую страницу вместе!", "Целая игра про нас? Ну всё, пойдём смотреть!"],
    ["«Дневник нашего 2026 — Пермь»! Любименький, ты сам всё это собрал?", "«Дневник нашего 2026»… Даш, это же наш двор! А Твикс ты тоже сюда добавила?"],
    ["Да, солнышко! Здесь наш дом с Твикс, стадион «Звезда», «АРЕНА 24/7», «10studio», DDX и Эспланада.", "А как же! Она уже ждёт нас дома. А потом пойдём на «Звезду». Я хочу увидеть твой гол!"],
    ["Золотая стрелочка подскажет следующий шаг, но гулять по Перми можно свободно!", "Иди за золотой стрелкой или просто гуляй со мной. В самом конце тебя ждёт моё письмо."],
    ["Все 7 страниц нашего 2026 собраны! Идём на площадь к финальному сердцу!", "Все семь страниц на месте! Пойдём к ёлке, любименький. Там моё письмо для тебя."],
    ["Катка в PREMIUM на 5 часов сыграна! Лучшая напарница", "Пять часов пролетели! Ты мой лучший напарник"],
    ["Твоя связка в «10studio» прекрасна! Денис в восторге", "Спасибо, что помог мне с танцем, любименький!"],
    ["Загляни на танцпол в «10studio» — Денис смотрит с дивана!", "Подойди к танцполу и помоги мне поймать ритм!"],
    ["Шаг 4: потанцуй с Дашей в студии «10studio»", "Шаг 4: загляни на мою тренировку в «10studio»"],
    ["Шаг 5: потренируйтесь вместе в DDX Fitness в ЦУМе", "Шаг 5: давай потренируемся вместе в DDX Fitness в ЦУМе"],
    ["Шаг 7: подойди к главной ёлке Перми на Эспланаде!", "Шаг 7: найди моё письмо у ёлки на Эспланаде!"],
    ["«Ты сделала этот год самым счастливым. Выходи за меня?»", "Ты спросил, стану ли я твоей женой. Я сказала «да»!"],
    ["«Счастье не за горами» · Праздничный салют над Пермью", "Моё счастье рядом. Оно держит меня за руку."],
    ["Наш уютный дом, тёплый чай и любимая Твикс", "Ты, я, две кружки чая и Твикс между нами"],
    ["Даша, Денис и Твикс · Начало новой главы", "Я люблю тебя, Денис. Твоя Даша"],
  ]);

  function validate(doc) {
    if (doc?.version !== 1 || !doc.values || typeof doc.values !== "object" || Array.isArray(doc.values)) {
      throw Error("Нужен файл content-overrides.json из этого редактора.");
    }
    const result = blank();
    for (const [key, v] of Object.entries(doc.values)) {
      let id = key;
      if (!fields.has(key) && /^(line|copy)\./.test(key)) {
        const updated = previousPhrases.get(key.slice(5));
        if (updated && literals.has(updated)) id = literals.get(updated);
        if (id !== key && Object.hasOwn(doc.values, id)) continue;
      }
      // Calendar memory extra controls: enabled, day, type, src, thumb, badgeColor
      const memMatch = /^memory\.([^.]+)\.(enabled|day|type|src|thumb|badgeColor)$/.exec(id);
      if (memMatch && memoryMeta.has(memMatch[1])) {
        const prop = memMatch[2];
        if (prop === "enabled") {
          if (typeof v !== "boolean") throw Error("Поле enabled должно быть true/false.");
        } else if (prop === "day") {
          if (!Number.isInteger(v) || v < 1 || v > 31) throw Error("День должен быть целым от 1 до 31.");
        } else if (prop === "type") {
          if (v !== "photo" && v !== "video") throw Error("Вид должен быть photo или video.");
        } else if (prop === "src") {
          if (!validMediaPath(v, "media")) throw Error("Некорректный путь к файлу медиа.");
        } else if (prop === "thumb") {
          if (!validMediaPath(v, "image", true)) throw Error("Некорректный путь к миниатюре.");
        } else if (prop === "badgeColor") {
          if (!colors.includes(v)) throw Error("Некорректный цвет наклейки.");
        }
        result.values[id] = v;
        continue;
      }
      // Month added photos/videos
      const addMatch = /^month\.([^.]+)\.additions$/.exec(id);
      if (addMatch && monthIds.has(addMatch[1])) {
        result.values[id] = validateAdditions(addMatch[1], v);
        continue;
      }
      const row = fields.get(id);
      if (!row) throw Error("Неизвестное поле " + id.slice(0, 60));
      if (!cleanText(v, row.max, id.endsWith(".badge"))) {
        throw Error("Проверьте поле «" + row.label + "». Нужен текст без эмодзи до " + row.max + " знаков.");
      }
      result.values[id] = v;
    }
    return result;
  }

  function apply(doc) {
    active = validate(doc);
    const data = JSON.parse(JSON.stringify(source));
    const values = active.values;
    for (const [id, v] of Object.entries(values)) {
      setters.get(id)?.(data, v);
    }
    for (const m of data.months) {
      m.memories = m.memories.filter((mem) => values["memory." + mem.id + ".enabled"] !== false);
      for (const mem of m.memories) {
        const p = "memory." + mem.id + ".";
        const oldSrc = mem.src;
        if (Object.hasOwn(values, p + "day")) mem.day = values[p + "day"];
        if (Object.hasOwn(values, p + "type")) mem.type = values[p + "type"];
        if (Object.hasOwn(values, p + "src")) mem.src = values[p + "src"];
        if (Object.hasOwn(values, p + "thumb")) mem.thumb = values[p + "thumb"];
        if (Object.hasOwn(values, p + "caption")) mem.caption = values[p + "caption"];
        if (Object.hasOwn(values, p + "badge")) mem.badge = values[p + "badge"];
        if (Object.hasOwn(values, p + "badgeColor")) mem.badgeColor = values[p + "badgeColor"];
        if (mem.src !== oldSrc && !values[p + "thumb"] && mem.type === "photo") mem.thumb = mem.src;
      }
      const extra = values["month." + m.id + ".additions"];
      if (Array.isArray(extra)) {
        for (const item of extra) {
          m.memories.push({
            ...item,
            thumb: item.thumb || (item.type === "photo" ? item.src : ""),
          });
        }
      }
      m.memories.sort((a, b) => (a.day || 0) - (b.day || 0));
    }
    window.LOVE_DATA = data;
  }

  function line(text) {
    if (typeof text !== "string") return text;
    const id = literals.get(text.trim());
    return id ? active.values[id] ?? text : text;
  }

  async function fetchJsonWithTimeout(url, ms) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), ms);
    try {
      const res = await fetch(url, { cache: "no-store", signal: controller.signal });
      if (!res.ok) throw Error("HTTP " + res.status);
      return await res.json();
    } finally {
      clearTimeout(timeout);
    }
  }

  async function loadPublished() {
    const isLocalHost = location.hostname === "127.0.0.1" || location.hostname === "localhost";
    if (PUBLISHER_API && location.protocol !== "file:" && !isLocalHost) {
      try {
        const live = await fetchJsonWithTimeout(
          `${PUBLISHER_API}/api/state?project=${encodeURIComponent(PROJECT_ID)}`,
          3000
        );
        return (published = validate(live));
      } catch {}
    }
    const raw = await fetchJsonWithTimeout(new URL("content-overrides.json", baseURL), 6000);
    return (published = validate(raw));
  }

  function readDraft() {
    return validate(JSON.parse(localStorage.getItem(draftKey) || "null") ?? blank());
  }

  const combine = (base, draft) => ({ version: 1, values: { ...base.values, ...draft.values } });

  async function start() {
    if (location.protocol !== "file:") {
      try {
        await loadPublished();
      } catch (err) {
        console.warn(err.message);
      }
    }
    let doc = published;
    try {
      if (new URLSearchParams(location.search).get("preview") === "admin" || localStorage.getItem(localKey) === "1") {
        doc = combine(doc, readDraft());
      }
    } catch (err) {
      console.warn(err.message);
    }
    apply(doc);
  }

  window.MDContent = {
    baseURL,
    draftKey,
    localKey,
    publisherApi: PUBLISHER_API,
    projectId: PROJECT_ID,
    blank,
    loadPublished,
    readDraft,
    validate,
    combine,
    start,
    apply,
    line,
    current: () => active,
    catalog: () => rows,
    sourceMonths: () => JSON.parse(JSON.stringify(source.months)),
    hasOverrides: () => Object.keys(active.values).length > 0,
    lineFor: (id, text) => active.values[id] ?? line(text),
    speakerName: (who, fallback) =>
      active.values[who === "dasha" ? "meta.girlName" : who === "denis" || who === "misha" ? "meta.boyName" : ""] ?? fallback,
  };
})();
