/* ==========================================================================
   sprites.js — Даша и Денис · Пермь 2026
   Настоящий 16-битный пиксель-арт: процедурные 32×32 8-dir спрайты
   (Денис, Даша, кошка Твикс), 16×16 моргающие портреты, сезонный гардероб,
   8 реальных 3D-зданий Перми и единая система NW→SE теней.
   ========================================================================== */
(function () {
  "use strict";

  function saveAppearance(key, value) {
    try {
      if (new URLSearchParams(location.search).get("preview") !== "admin") {
        localStorage.setItem(key, value);
      }
    } catch {}
  }

  const STORAGE_WARDROBE = "dd2026_wardrobe_v10";
  const STORAGE_DASHA_PANTS = "dd2026_dasha_pants_v10";
  const procSheetCache = new Map();

  function normHero(who) {
    const k = String(who || "denis").toLowerCase();
    if (k === "dasha" || k === "даша") return "dasha";
    if (k === "twix" || k === "твикс" || k === "cat") return "twix";
    if (k === "denis" || k === "денис" || k === "misha" || k === "миша") return "denis";
    return "denis";
  }

  function normSeason(seasonOrWinter) {
    if (seasonOrWinter === true || seasonOrWinter === "winter") return "winter";
    if (seasonOrWinter === "spring") return "spring";
    if (seasonOrWinter === false || seasonOrWinter === "summer") return "summer";
    if (seasonOrWinter === "autumn") return "autumn";
    if (seasonOrWinter === "amkar") return "amkar";
    if (seasonOrWinter === "proposal") return "proposal";
    if (seasonOrWinter === "elder") return "elder";
    return "winter";
  }

  /* ==================== ГАРДЕРОБ (4 реальных сезона + Амкар #23 + Предложение) ==================== */
  const WARDROBE_CATALOG = {
    dasha: {
      top: [
        { id: "auto", label: "По сезону" },
        { id: "winter_puffer", label: "Тёмно-коричневый пуховик" },
        { id: "spring_leather", label: "Чёрная кожанка" },
        { id: "summer_red", label: "Красный топ" },
        { id: "autumn_vest", label: "Бежевая жилетка" },
        { id: "proposal_black", label: "Чёрный топ (вечер)" },
      ],
      bottom: [
        { id: "auto", label: "По сезону" },
        { id: "burgundy_pants", label: "Бордовые спортивки" },
        { id: "grey_tracksuit", label: "Серый костюм" },
        { id: "brown_shorts", label: "Коричневые шорты" },
        { id: "black_pants", label: "Чёрные брюки" },
        { id: "blue_jeans", label: "Широкие джинсы" },
      ],
      acc: [
        { id: "auto", label: "По сезону" },
        { id: "none", label: "Нет" },
        { id: "headband", label: "Коричневая повязка" },
        { id: "ring", label: "Кольцо (блеск)" },
        { id: "bouquet", label: "Букет роз" },
        { id: "shades", label: "Чёрные очки" },
        { id: "pin", label: "Заколка-сердечко" },
      ],
    },
    denis: {
      top: [
        { id: "auto", label: "По сезону" },
        { id: "winter_puffer", label: "Серый пуховик" },
        { id: "spring_bomber", label: "Чёрный бомбер" },
        { id: "summer_white", label: "Белая футболка" },
        { id: "autumn_jacket", label: "Чёрная куртка" },
        { id: "amkar_23", label: "Форма Амкар #23" },
        { id: "proposal_white", label: "Белая оверсайз" },
      ],
      bottom: [
        { id: "auto", label: "По сезону" },
        { id: "grey_pants", label: "Серые брюки" },
        { id: "black_pants", label: "Чёрные брюки" },
        { id: "black_shorts", label: "Чёрные шорты" },
        { id: "cream_jeans", label: "Светлые джинсы" },
      ],
      acc: [
        { id: "none", label: "Нет" },
        { id: "shades", label: "Чёрные очки" },
        { id: "beanie", label: "Шапка бини" },
        { id: "cap", label: "Кепка Амкар" },
      ],
    },
  };
  // Backward-compat alias so legacy wardrobe UI referencing "misha" works identically
  WARDROBE_CATALOG.misha = WARDROBE_CATALOG.denis;

  function sanitizeWardrobeSlot(who, slot, val) {
    const key = normHero(who) === "dasha" ? "dasha" : "denis";
    const list = WARDROBE_CATALOG[key] && WARDROBE_CATALOG[key][slot];
    if (!list) return "auto";
    for (let i = 0; i < list.length; i++) {
      if (list[i].id === val) return val;
    }
    return list[0].id;
  }

  function initWardrobePrefs() {
    const def = {
      dasha: { top: "auto", bottom: "auto", acc: "auto" },
      denis: { top: "auto", bottom: "auto", acc: "none" },
    };
    try {
      const raw = localStorage.getItem(STORAGE_WARDROBE);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.dasha) {
          def.dasha.top = sanitizeWardrobeSlot("dasha", "top", parsed.dasha.top);
          def.dasha.bottom = sanitizeWardrobeSlot("dasha", "bottom", parsed.dasha.bottom);
          def.dasha.acc = sanitizeWardrobeSlot("dasha", "acc", parsed.dasha.acc);
        }
        const dp = parsed && (parsed.denis || parsed.misha);
        if (dp) {
          def.denis.top = sanitizeWardrobeSlot("denis", "top", dp.top);
          def.denis.bottom = sanitizeWardrobeSlot("denis", "bottom", dp.bottom);
          def.denis.acc = sanitizeWardrobeSlot("denis", "acc", dp.acc);
        }
      }
    } catch {}
    return def;
  }

  const wardrobePrefs = initWardrobePrefs();

  function saveWardrobePrefs() {
    try { saveAppearance(STORAGE_WARDROBE, JSON.stringify(wardrobePrefs)); } catch {}
  }

  function getWardrobe() {
    return {
      dasha: { ...wardrobePrefs.dasha },
      denis: { ...wardrobePrefs.denis },
      misha: { ...wardrobePrefs.denis },
    };
  }

  function setWardrobe(who, patch) {
    const key = normHero(who);
    if ((key !== "dasha" && key !== "denis") || !patch) return getWardrobe();
    ["top", "bottom", "acc"].forEach((slot) => {
      if (patch[slot] !== undefined) {
        wardrobePrefs[key][slot] = sanitizeWardrobeSlot(key, slot, patch[slot]);
      }
    });
    procSheetCache.clear();
    saveWardrobePrefs();
    return getWardrobe();
  }

  function resetWardrobe() {
    wardrobePrefs.dasha = { top: "auto", bottom: "auto", acc: "auto" };
    wardrobePrefs.denis = { top: "auto", bottom: "auto", acc: "none" };
    procSheetCache.clear();
    saveWardrobePrefs();
    return getWardrobe();
  }

  const charPrefs = { res: "32", pants: "burgundy_pants", slim: true };
  function getCharRes() { return "32"; }
  function setCharRes() { charPrefs.res = "32"; return "32"; }
  function getDashaAutumnPants() { return charPrefs.pants; }
  function setDashaAutumnPants(mode) { charPrefs.pants = mode || "burgundy_pants"; saveAppearance(STORAGE_DASHA_PANTS, charPrefs.pants); return charPrefs.pants; }
  function getDashaSlim() { return true; }
  function setDashaSlim() { return true; }

  /* ==================== ПАЛИТРЫ ДЕНИСА, ДАШИ И ТВИКС ==================== */
  const COLOR_RAMPS = {
    grey_puffer:     { o: "#292337", d: "#868397", m: "#b9bbc9", h: "#e1e2e7", s: "#fff6ee" },
    blue_jeans:      { o: "#17243c", d: "#314968", m: "#4b7298", h: "#7399bc", s: "#aac1d1" },
    grey_pants:      { o: "#1d2028", d: "#454c57", m: "#636a74", h: "#828b96", s: "#9fa8b3" },
    black_bomber:    { o: "#101116", d: "#1c1f26", m: "#2a2e36", h: "#414752", s: "#5e6675" },
    black_jacket:    { o: "#111218", d: "#1f232a", m: "#2e333c", h: "#48505e", s: "#646e80" },
    black_pants:     { o: "#0f1014", d: "#16181f", m: "#1d2026", h: "#313640", s: "#4c5361" },
    white_tee:       { o: "#2c303a", d: "#bcc4cf", m: "#e2e6ec", h: "#f2f4f7", s: "#ffffff" },
    cream_jeans:     { o: "#383842", d: "#a4aab5", m: "#c7cdd6", h: "#d8dce2", s: "#edf0f5" },
    amkar_kit:       { o: "#141013", d: "#1e1e22", m: "#c8232c", h: "#e34249", s: "#f5f5f5" },
    black_boots:     { o: "#0c0d11", d: "#17191f", m: "#202329", h: "#383e4a", s: "#697080" },
    black_sneakers:  { o: "#0c0d11", d: "#14161a", m: "#1a1c20", h: "#3a3f4a", s: "#e8ecf2" },
    grey_nike:       { o: "#1c1f26", d: "#5f6670", m: "#8d949e", h: "#bcc2cc", s: "#f5f7fa" },
    red_cleats:      { o: "#2e0d0d", d: "#991b18", m: "#d93025", h: "#f25c54", s: "#ffffff" },

    brown_puffer:    { o: "#1f1410", d: "#36221a", m: "#4d3328", h: "#6c4a3b", s: "#8d6452" },
    burgundy_pants:  { o: "#240d14", d: "#571b27", m: "#7d2838", h: "#a33c4f", s: "#c45a6e" },
    grey_tracksuit:  { o: "#252930", d: "#6c727a", m: "#9ca2aa", h: "#bec4cc", s: "#dce1e8" },
    leather_jacket:  { o: "#101015", d: "#191b22", m: "#24272e", h: "#3b404c", s: "#636b7c" },
    red_top:         { o: "#381115", d: "#9c2224", m: "#d63638", h: "#ed5c5e", s: "#ff999b" },
    brown_shorts:    { o: "#261812", d: "#4d3326", m: "#6f4b39", h: "#946851", s: "#b5866d" },
    beige_vest:      { o: "#382c20", d: "#b0997b", m: "#dac5a6", h: "#ebdac0", s: "#f7ecda" },
    brown_ugg:       { o: "#291911", d: "#69442c", m: "#8f6142", h: "#b5815c", s: "#d9b08e" },
    red_nike:        { o: "#2e0e10", d: "#9c1f22", m: "#d63638", h: "#f05e60", s: "#ffffff" },
  };

  function resolveOutfit(who, seasonOrWinter, opts) {
    const hero = normHero(who);
    const s = normSeason(seasonOrWinter);
    const o = opts || {};
    const forced = o.outfit || (s === "proposal" ? s : null);
    const w = (!o.ignoreWardrobe && !forced) ? ((o.wardrobeOverride) || wardrobePrefs[hero]) : null;

    if (hero === "denis") {
      const seasonPreset = s === "amkar" || forced === "amkar"
        ? { top: "amkar_23", bottom: "black_shorts", shoe: "red_cleats" }
        : (s === "proposal" || forced === "proposal")
          ? { top: "proposal_white", bottom: "cream_jeans", shoe: "red_nike" }
          : s === "spring"
            ? { top: "spring_bomber", bottom: "black_pants", shoe: "black_sneakers" }
            : s === "summer"
              ? { top: "summer_white", bottom: "black_shorts", shoe: "grey_nike" }
              : s === "autumn"
                ? { top: "autumn_jacket", bottom: "black_pants", shoe: "black_sneakers" }
                : { top: "winter_puffer", bottom: "black_pants", shoe: "black_boots" };

      const top = (w && w.top && w.top !== "auto") ? w.top : seasonPreset.top;
      const bottom = (w && w.bottom && w.bottom !== "auto") ? w.bottom : (top === "amkar_23" ? "black_shorts" : seasonPreset.bottom);
      const shoe = (top === "amkar_23") ? "red_cleats"
        : (top === "proposal_white") ? "red_nike"
          : (bottom === "black_shorts") ? "grey_nike"
            : (top === "winter_puffer") ? "black_boots"
              : "black_sneakers";
      const acc = (w && w.acc && w.acc !== "auto") ? w.acc : "none";
      return { hero, season: s, top, bottom, shoe, acc, isElder: s === "elder" || Boolean(o.elder) };
    }

    // Dasha
    const seasonPreset = (s === "proposal" || forced === "proposal")
      ? { top: "proposal_black", bottom: "black_pants", shoe: "red_nike", acc: "ring" }
      : (s === "amkar" || forced === "amkar")
        ? { top: "summer_red", bottom: "black_pants", shoe: "red_nike", acc: "none" }
        : s === "spring"
          ? { top: "spring_leather", bottom: "blue_jeans", shoe: "red_nike", acc: "none" }
          : s === "summer"
            ? { top: "summer_red", bottom: "black_pants", shoe: "red_nike", acc: "none" }
            : s === "autumn"
              ? { top: "autumn_vest", bottom: "grey_tracksuit", shoe: "red_nike", acc: "none" }
              : { top: "winter_puffer", bottom: "burgundy_pants", shoe: "brown_ugg", acc: "headband" };

    const top = (w && w.top && w.top !== "auto") ? w.top : seasonPreset.top;
    const bottom = (w && w.bottom && w.bottom !== "auto") ? w.bottom : seasonPreset.bottom;
    const shoe = top === "winter_puffer" ? "brown_ugg" : top === "spring_leather" ? "black_boots" : "red_nike";
    let acc = seasonPreset.acc;
    if (w && w.acc && w.acc !== "auto") acc = w.acc;
    if (o.ringGlow || s === "proposal" || forced === "proposal") acc = acc === "none" ? "ring" : acc;
    return { hero, season: s, top, bottom, shoe, acc, isElder: s === "elder" || Boolean(o.elder) };
  }

  function getRamp(name) {
    const map = {
      winter_puffer: "grey_puffer",
      spring_bomber: "black_bomber",
      summer_white: "white_tee",
      autumn_jacket: "black_jacket",
      amkar_23: "amkar_kit",
      proposal_white: "white_tee",
      grey_pants: "grey_pants",
      black_pants: "black_pants",
      black_shorts: "black_pants",
      cream_jeans: "cream_jeans",
      black_boots: "black_boots",
      black_sneakers: "black_sneakers",
      grey_nike: "grey_nike",
      red_cleats: "red_cleats",
      burgundy_pants: "burgundy_pants",
      grey_tracksuit: "grey_tracksuit",
      brown_shorts: "brown_shorts",
      brown_ugg: "brown_ugg",
      red_nike: "red_nike",
    };
    return COLOR_RAMPS[map[name] || name] || COLOR_RAMPS.grey_puffer;
  }

  function getDashaTopRamp(name) {
    const map = {
      winter_puffer: "brown_puffer",
      spring_leather: "leather_jacket",
      summer_red: "red_top",
      autumn_vest: "beige_vest",
      proposal_black: "leather_jacket",
    };
    return COLOR_RAMPS[map[name] || "brown_puffer"];
  }

  // Pixel masks are drawn directly on the 32×32 grid. The portrait uses the
  // same face as the world, so changing clothes never swaps the character.
  function stamp(rect, x, y, palette, rows) {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const color = palette[row[i]];
        if (color) rect(x + i, y + j, 1, 1, color);
      }
    });
  }

  // Indexed masks from the two 4×4 winter sheets supplied for this game.
  // Each source pixel is an 8×8 block in the WebP. The key colour and lossy
  // edge colours are omitted. Each direction shares one head through the gait.
  const WALK_ART = {
    dasha: {
      palette: {
        0: "#241624", 3: "#44162a", 4: "#462d2b", 6: "#422226", 7: "#304326", 8: "#7f1e3c",
        9: "#71313b", A: "#62413a", D: "#795049", E: "#b5324b", F: "#63382f", G: "#609945",
        I: "#945336", K: "#a14a53", M: "#e88474", R: "#f6a58f", S: "#c3cad9", U: "#ffcab0",
        V: "#fdfdf6",
      },
      front: {
        head: [
          ".....000000.....", "....0FF66FF0....", "...0F000000F0...", "..0D09999990F0..",
          "..006999999600..", ".09060000006690.", ".0966RUUUUM6690.", ".0F0RUUUUUUR0F0.",
          ".0F0R00UU00U0F0.", ".0I60S7UU7S06I0.", ".0I6RVGUUGVR6I0.", "0IF6MRUUUUUM6F0.",
          "0IF609RUUR906FF0",
        ],
        idle: [
          "0F600A0MM0A006I0", "0F04A040040A40F0", "00AA0AA40AA0A400", "0D404444044404A0",
          "KR004444044400RK", "KUR04AAA0AA40RUK", ".KK0000000000KK.", "...3388888883...",
          "...3EEE33EEE3...", "....3EE33EE3....", "....03300333....", "....09900990....",
          "...09660066F0...", "...0000..0000...",
        ],
        left: [
          "0F400A0MM0A006I0", "0F04A040040A40F0", "00AA0AA40AA0AA00", "0A404444044404A0",
          "KUU0044404440RUK", "KUM04AAA0AA40KK.", ".KK0000000000...", "...3EEE838883...",
          "....3E933EEE3...", "....33333EE3....", "....06600003....", ".....03.0990....",
          "........069F0...", ".........0000...",
        ],
        right: [
          "0F600A0MR0A006I0", "0D04A040040A40F0", "00AA0AA40AA0AA00", "0A404444044404A0",
          "9UR0444404400UUK", ".KK04AAA0AA40MUK", "...0000000000KK.", "...388838EEE3...",
          "...3EEE339E3....", "....3EE33333....", "....00003663....", "....0990.00.....",
          "...09660........", "...0000.........",
        ],
      },
      side: {
        head: [
          ".....00000......", "....0FFFF60.....", "...0FFF60000....", "..0IIF9099960...",
          "..0II90999990...", ".0FF909990000...", ".0FF06960RRRK...", ".0F60660R00UK...",
          ".0F6000RRS7UK...", ".0I600RUUVGUU...", ".0I600UUUUUUK...", ".0I6600MUUUK....",
          "0FF66000KK9.....",
        ],
        idle: [
          "0I66044AA00.....", "0I600A4000A0....", "096044A0AA0A0...", ".060440A44040...",
          "...0000K04040...", "...0KUUKA40A0...", "....KUM00000....",
        ],
        left: [
          "0I69044AD00.....", "0I640A400040....", "096004A0AA0A0...", ".06040A4A0040...",
          "...044040UUK0...", "...044409UUK0...", "....00000KK3....",
        ],
        right: [
          "0I66044AA00.....", "0I600A4000A0....", ".096044A0AA0A0..", "..060440A44040..",
          "....0000K04040..", "....0KUUKA40A0..", ".....KUM00000...",
        ],
      },
      back: {
        head: [
          ".....000000.....", "....0FF66FF0....", "...09FFF6FFF0...", "..0IIFIFFIFIF0..",
          "..0FFIFIFIIFF0..", ".0606FFFFF90060.", ".06960000006960.", ".00699999999600.",
          ".09069999999060.", ".0I9000000009I0.", ".0I6F666666F6I0.", ".0IFFFFF6FFFFI0.",
          "0IIFIFFFFFFFFII0",
        ],
        idle: [
          "09IFIFIFFIFIFI90", "0FIFIFIFFIFIFI90", "06F0I0IFFI0I0I60", "0D600609F66006D0",
          "900040444404000K", "9UR04AAAAAA40RUK", ".KK0000000000KK.", "...0888888883...",
          "...3EEE33EEE3...", "....3EE33EE3....", "....33300333....", "....09900990....",
          "...09690066F3...", "....00000000....",
        ],
        left: [
          "09IFIFIFFIFIFI90", "09IFIFIFFIFIFI90", "06F0I0IFFI6I0F60", "0A400669F60004A0",
          "KUM0404444040MUK", ".KK04AAAAAA40KK.", "...0000000000...", "...3888338883...",
          "....3EE338EE3...", "....333338E3....", "....06600333....", "....06600990....",
          ".....03.06690...", "........0000....",
        ],
        right: [
          "09IFIFIFFIFIFI90", "09IFIFIFFIFIFI90", "06F0I0IFFI0I0I60", "0A400669F06004A0",
          "KUR0404444040MUK", ".KK04AAAAAA40KK.", "...0000000000...", "...3888338883...",
          "...3EE833EE3....", "....3E833333....", "....00300660....", "....09900660....",
          "...06660.00.....", "....0000........",
        ],
      },
    },
    denis: {
      palette: {
        0: "#1c1628", 1: "#302f41", 2: "#281c30", 4: "#53312c", 5: "#504d65", B: "#895039",
        C: "#417aad", D: "#676780", F: "#a46540", H: "#ba6861", I: "#b77843", J: "#86859c",
        L: "#cf904d", N: "#e3a65b", O: "#adaec2", P: "#ea9885", R: "#ffda91", S: "#f5ac95",
        T: "#d7d9e3", U: "#ffca9f", V: "#fcfaf7",
      },
      front: {
        head: [
          ".....444444.....", "...44NNLNII4....", "...BRNRNNNIL4...", "..4NNRLLFNIRN4..",
          ".4NNRFFFLFFNR4..", "..4NFSUUUUSFN4..", "..4IPUUUUUUPI4..", "..4FUIFUUFIUF4..",
          ".4UFU22UU22UFU4.", ".4UPPVCUUCVPPS4.", "..44UVCUUCVU44..", "....PUUUUUUP....",
          "....4HUUUUH4....",
        ],
        idle: [
          "...5OT5HH5TO5...", "..5OJJT55TOJO5..", ".5OTTTJJJJTTTO5.", ".5T5OTTOOTTO5T5.",
          "5TO5JOOOOOOJ5OT5", "5TO5TTTOOTTT5OT5", "5OO5OOOJOOOO5OO5", "4555JTTOOTTO5554",
          "4US5JOTOOTOJ5SU4", ".44201111110244.", "....15500550....", "....15100151....",
          "....11100110....", "....01100110....", "...0551001550...", "...0000..0000...",
        ],
        left: [
          "..5OOT5HH5TOO5..", ".5OTOJT55TJOTO5.", ".5TJTTOJOOTTDT5.", "5TO5JOOOOOOJ5OT5",
          "5O44OTTOOTTO5OO5", "54UU4OOJOTOO5DD5", "4UUP4OTJOTTO5SU4", ".444JTTOOTTJ544.",
          "...011111111....", "...015511551....", "...055501551....", "....01001551....",
          "....01101110....", ".....00.01550...", "........01110...", ".........000....",
        ],
        right: [
          "..5OOT5HH5TOO5..", ".5OTOJT55TJOTO5.", ".5TDTTOOOOTTJT5.", "5TO5JOOOOOOJ5OT5",
          "5TO5OTTOOTTO44O5", "5DD5OOTOOOO4UUB5", "4UP5JTTOOTO4PUU4", ".445JTTOOTTJ444.",
          "....111111110...", "....555115550...", "....555005550...", "....55500100....",
          "....01100110....", "...05510.00.....", "...01110........", "....000.........",
        ],
      },
      side: {
        head: [
          ".....44444......", "...44LNNNL444...", "..4LRNNNNNRN4...", "..4RRRNNNRNRR4..",
          ".4INNRNRNFFFR4..", ".4NNNNNIFSSII4..", ".4LFNNIHPUUU4...", ".4FFFFFUUFFU4...",
          ".4FFBUFUU22U4...", "..4IBUPUUVCU4...", "...4FPUUUVCUU4..", "....44PUUUUU4...",
          "...5DDDHUUU4....",
        ],
        idle: [
          "...5OOOTH44.....", "....5OODT55.....", "...5OTTTJJT5....", "..5OOO5TTOT5....",
          "..5TTT5JOOO5....", "..5OOO5TTOT5....", "..5TTT5JOOO5....", "..55555JTOT5....",
          "...4PUU4OOO5....",
        ],
        left: [
          "...5OOOTH44.....", "....5OODT55.....", "..55JTTODJT5....", ".5O5DTTT5TT5....",
          ".5J5J5TOT5O5....", ".5J5O5OTOT44....", ".4S5JJ5OTDPU4...", ".4H5JOO55DUU4...",
          "...5JJOOO544....",
        ],
        right: [
          "...5OOOTH44.....", "....5OODT55.....", "....5OTTTJJT5...", "...5OOO5TTOT5...",
          "...5TTT5JOOO5...", "...5OOO5TTOT5...", "...5TTT5JOOO5...", "...55555JTOT5...",
          "....4PUU4OOO5...",
        ],
      },
      back: {
        head: [
          ".....444444.....", "....4IINNNN44...", "...4LININNNNB...", "..4NRNINNNNRR4..",
          "..4RRRNNNNRNNI4.", "..4LNNRNRNNNN4..", "..4INNNNNNNNL4..", "..4FLNNNNNNIF4..",
          ".4UFFLNNNNLFFU4.", ".4SFFFIFLFFFFP4.", "...4FFFFFFFF4...", "....4FFFFFF4....",
          "....54444445....",
        ],
        idle: [
          "...5JOTTTTOJ5...", "..5OTJJJJJJTO5..", ".5OTTTTTTTTTTO5.", ".5T5OTTTTTTO5T5.",
          "5TO5JOOOOOOJ5OT5", "5TO5OTTTTTTO5OT5", "5OO5JOOOOOOJ5OO5", "4555OTTTTTTO5554",
          "4UP5JOTTTTOJ5SU4", ".44211111110244.", "....15100150....", "....15100151....",
          "....11100110....", "....01100110....", "...0551001550...", "...0000000000...",
        ],
        left: [
          "..5OJOTTTTOJO5..", ".5OTTJJJJJJTTO5.", ".5TDOTTTTTTODT5.", "5TO5JOOOOOOJ5TT5",
          "5TO5OTTTTTTO5OT5", "5OO5JOOOOOOJ5OO5", ".5D5OTTTTTTO5554", ".445OTTTTTOJ5UU4",
          "...011111111044.", "...0111115510...", "...0551005510...", "...055500151....",
          "....11100111....", "...01110.000....", "...01110........", "....000.........",
        ],
        right: [
          "..5OJOTTTTOOO5..", ".5OTTJJJJJJTTO5.", ".5TDOTTTTTTODT5.", "5TO5JOOOOOOJ5OT5",
          "5TO5OTTTTTTO5OT5", "5OO5JOOOOOOJ5OO5", "4555OTTTTTTO5D5.", "4US5OTTTTTOO544.",
          ".440111111110...", "...0155111110...", "...0155001550...", "....151005550...",
          "....11100111....", "....000.01110...", "........01110...", ".........000....",
        ],
      },
    },
  };

  const LOOSE_HAIR = {
    front: [
      ".....000000.....","....0FFF6FF0....","...0FIIFF6FF0...","..0FIFFF66FIF0..",
      "..0FFF66066FF0..",".0FIF60RR06FIF0.",".0FF60UUUUU06F0.",
    ],
    side: [
      ".....00000......","....0FFFF60.....","...0FIIFF660....","..0FIFF6FFFF0...",
      "..0IFF6FIIFF0...",".0FF66FFF6600...",".0FF6FF60RRRK...",
    ],
    back: [
      ".....000000.....","....0FF66FF0....","...0FFFF6FFF0...","..0FIIFFF6FIF0..",
      "..0FFIFIFIIFF0..",".06FF6FFFF66FF0.",".0FF6FFFFF6FIF0.",".0FF6FFF6FF6FF0.",
      ".0FIFF6FFFF6FF0.",".0FI6F6FFFF6FI0.",
    ],
  };

  function drawWalkHead(r, outfit, view, y, diagonal, opts) {
    const girl = outfit.hero === "dasha";
    const art = WALK_ART[outfit.hero];
    const side = view === "side", back = view === "back";
    const x = 8 + (diagonal ? 1 : 0);
    const palette = outfit.isElder ? {
      ...art.palette, F: "#817d91", I: "#acabb8", N: "#d0ced2", R: girl ? art.palette.R : "#ede6df", L: "#a9a7b5", 6: "#636073",
    } : art.palette;
    const loose = girl && outfit.acc !== "headband" ? LOOSE_HAIR[view] : null;
    const rows = art[view].head;
    if (loose) stamp(r, x, y, palette, loose);
    const skip = loose ? loose.length : 0;
    stamp(r, x, y + skip, palette, rows.slice(skip));
    if (diagonal && back) {
      r(x + 13, y + 8, 1, 2, palette.U);
      r(x + 12, y + 10, 2, 1, girl ? palette.M : palette.P);
    }
    if (!back) {
      const eyeY = y + (side && girl ? 7 : 8);
      // A blink is its own state. The supplied front sheet used it as step 3.
      for (const i of side ? [9] : [5, 9]) {
        const shift = diagonal && i === 5 ? 1 : 0;
        if (opts.blink || shift) r(x + i, eyeY, 2, 3, palette.U);
        const ex = x + i + shift;
        if (opts.blink) {
          r(ex, eyeY + 2, 2, 1, palette[0]);
        } else {
          const left = side || i === 5;
          r(ex, eyeY, 2, 1, palette[0]);
          r(ex, eyeY + 1, 2, 2, "#fff9e9");
          r(ex + (left ? 1 : 0), eyeY + 1, 1, 2, girl ? "#365333" : "#244574");
          r(ex + (left ? 1 : 0), eyeY + 2, 1, 1, girl ? "#74b74e" : "#639ed7");
        }
      }
      if (opts.smile) r(x + (side ? 10 : 7), eyeY + 3, 2, 1, girl ? "#ba5a62" : "#b16053");
    }
  }

  function paintWinterWalk(r, outfit, view, diagonal, frame, opts) {
    const art = WALK_ART[outfit.hero];
    const pose = art[view];
    // Swing the near sleeve opposite the leading leg.
    const phase = view === "side" ? (4 - frame) & 3 : frame;
    const body = phase === 1 ? pose.left : phase === 3 ? pose.right : pose.idle;
    const start = (view === "side" ? 24 : 31) - body.length;
    const pass = frame === 2;
    const stride = frame === 1 || frame === 3;
    // Keep the contact boot on row 30. The far boot comes forward and
    // rises by one pixel on the passing frame. Profile legs are drawn separately.
    for (let j = 0; j < body.length; j++) {
      const y = start + j;
      const shift = diagonal && y < 22 ? 1 : 0;
      const row = body[j];
      for (let i = 0; i < row.length; i++) {
        const c = art.palette[row[i]];
        if (!c) continue;
        const raised = pass && y > 26 && i < 8;
        r(8 + i + shift, y - (raised ? 1 : 0), 1, 1, c);
      }
    }
    // A one-pixel dip is enough to give the repeated silhouette a pulse.
    const headY = start - 13 + (stride ? 1 : 0);
    drawWalkHead(r, outfit, view, headY, diagonal, opts);
  }

  function paintHumanCell(ctx, outfit, dir, frame, opts) {
    const girl = outfit.hero === "dasha";
    const side = dir === "left" || dir === "right";
    const back = dir.startsWith("up");
    const diagonal = dir.includes("_");
    const mirror = dir.endsWith("left");
    const r = (x, y, w, h, color) => {
      if (w <= 0 || h <= 0) return;
      ctx.fillStyle = color;
      ctx.fillRect(mirror ? 32 - x - w : x, y, w, h);
    };
    const dot = (x, y, color) => r(x, y, 1, 1, color);
    const top = girl ? getDashaTopRamp(outfit.top) : getRamp(outfit.top);
    const pants = getRamp(outfit.bottom);
    const shoe = getRamp(outfit.shoe);
    const kit = outfit.top === "amkar_23";
    const padded = outfit.top === "winter_puffer";
    const shorts = outfit.bottom.endsWith("_shorts");
    const shortSleeve = kit || ["summer_white", "summer_red", "proposal_white", "proposal_black"].includes(outfit.top);
    const acc = outfit.acc;
    const view = side ? "side" : back ? "back" : "front";
    const winterSet = padded && !outfit.isElder && !opts.pose && !opts.ringGlow &&
      (!opts.maskArms || opts.maskArms === "none") &&
      (girl ? outfit.bottom === "burgundy_pants" && acc === "headband" : outfit.bottom === "black_pants" && acc === "none");
    if (winterSet && !side) {
      paintWinterWalk(r, outfit, view, diagonal, frame, opts);
      return;
    }
    const skin = { n: "#ce8267", f: girl ? "#ffcab0" : "#ffca9f" };
    const edge = "#261929";
    const step = [0, 1, 0, -1][frame];
    const bob = opts.pose === "jump" ? -2 : -Math.abs(step);
    const headY = (girl ? 4 : 2) + bob;
    const shoulder = headY + 11;
    const hem = (girl ? 23 : 22) + bob;
    const half = side ? 4 : girl ? 5 : 6;
    const left = 16 - half, right = 16 + half;
    // Both shoes point right in the source cell. Mirror the complete pose only.
    // Key the knee and ankle separately so the trailing foot clears the turf.
    const stride = diagonal ? 1 : 0;
    const leg = (sign, far) => {
      const kick = opts.pose === "kick" && sign > 0;
      const advance = step * sign;
      const lift = kick ? 4 : advance < 0 ? 2 : frame === 2 && sign > 0 ? 1 : 0;
      const floor = 30 - lift;
      const hip = side ? (far ? 12 : 15) : (sign < 0 ? 11 : 16);
      const toe = kick ? hip + 5 : side && step ? 14 + advance * 3 :
        side && frame === 2 ? (far ? 14 : 12) : hip + advance * stride;
      const light = far ? pants.m : pants.h;
      const mid = far ? pants.d : pants.m;
      for (let y = hem - 1; y <= floor - 2; y++) {
        const u = (y - hem + 1) / (floor - hem - 1);
        const bend = side && lift && !kick ? Math.round(1.6 * Math.sin(Math.PI * u)) : 0;
        const x = hip + Math.round((toe - hip) * u) + bend;
        const bare = shorts && y >= hem + 3;
        const flare = !shorts && girl && y >= floor - 3;
        const w = flare ? 6 : 5;
        const lx = flare && sign < 0 && !side ? x - 1 : x;
        r(lx, y, w, 1, pants.o);
        r(lx + 1, y, w - 2, 1, bare ? (kit && y > hem + 3 ? "#852039" : skin.n) : mid);
        if (bare) {
          r(lx + 1, y, 2, 1, kit && y > hem + 3 ? "#df3346" : far ? skin.n : skin.f);
        } else {
          dot(lx + 1 + (y === hem + 2 ? 1 : 0), y, light);
          if (y === floor - 3) dot(lx + w - 2, y, pants.d);
          if (outfit.bottom === "blue_jeans" && y === floor - 2) r(lx + 1, y, w - 2, 1, pants.s);
          if (kit && shorts && y === hem + 2) r(lx + 1, y, 3, 1, "#f5eee3");
        }
      }
      const x = toe - (!side && sign < 0 ? 1 : 0);
      const boot = outfit.shoe === "brown_ugg";
      r(x + 1, floor - 2, 4, 1, shoe.o);
      r(x, floor - 1, 6, 2, shoe.o);
      r(x + 1, floor - 1, 4, 1, far ? shoe.d : shoe.m);
      r(x + 1, floor, 4, 1, boot || outfit.shoe === "black_boots" ? shoe.d : "#e4e1dc");
      r(x + 1, floor - 2, 3, 1, boot ? "#e6bb92" : shoe.d);
      dot(x + (side ? 4 : 2), floor - 1, boot ? shoe.h : shoe.s);
    };
    leg(-1, side);
    leg(1, false);
    if (winterSet) {
      paintWinterWalk(r, outfit, view, diagonal, frame, opts);
      return;
    }
    if (!side) {
      r(12, hem, 8, 2, pants.d);
      r(13, hem + 1, 2, 1, pants.m);
      r(17, hem + 1, 2, 1, pants.m);
    }

    const arm = (sign, far) => {
      if (opts.maskArms === "both" || (side && !far && opts.maskArms === "outer")) return;
      const up = opts.pose === "cheer" || opts.pose === "jump";
      const kick = opts.pose === "kick";
      const x = side ? (far ? 17 : 13) : (sign < 0 ? left - (girl ? 3 : 2) : right - (girl ? 1 : 2));
      const swing = kick ? sign * 6 : up ? sign * 2 : side ? -step * sign * 3 : 0;
      const y0 = shoulder + 1;
      const length = kick ? 5 : (girl ? 8 : 9) + (side ? 0 : step * sign);
      const sleeve = outfit.top === "autumn_vest" ? COLOR_RAMPS.grey_tracksuit : top;
      for (let j = 0; j <= length; j++) {
        const bend = !side && !up && !kick && j === length - 2 ? -sign : 0;
        const xx = x + bend + Math.round(swing * j / length);
        const yy = y0 + j * (up ? -1 : 1);
        const bare = j >= length - 1 || (shortSleeve && j >= 3);
        if (j === 0 || j === length) {
          r(xx + 1, yy, 2, 1, bare ? edge : sleeve.o);
          continue;
        }
        r(xx, yy, 4, 1, bare ? edge : sleeve.o);
        r(xx + 1, yy, 2, 1, bare ? skin.n : (far || (padded && j === 4) ? sleeve.d : sleeve.m));
        if (j === 1 && !side) dot(xx + (sign < 0 ? 3 : 0), yy, sleeve.m);
        if (!far) dot(xx + 1, yy, bare ? skin.f : (j === 1 ? sleeve.s : sleeve.h));
        if (kit && j === 2) r(xx + 1, yy, 2, 1, "#fff3de");
        if (girl && j === length - 1 && (acc === "ring" || opts.ringGlow) && (side ? !far : sign === -1)) {
          dot(xx + 1, yy, "#fff6be");
          dot(xx + 2, yy, "#edac48");
        }
      }
    };
    if (side) arm(-1, true);
    // Jacket folds, collar, open lapels and the club colours.
    r(left, shoulder + 1, half * 2, hem - shoulder, top.o);
    r(left + 1, shoulder, half * 2 - 2, hem - shoulder, top.d);
    r(left + 1, shoulder + 1, half * 2 - 3, hem - shoulder - 2, top.m);
    r(left + 2, shoulder + 1, 2, hem - shoulder - 3, top.h);
    r(left + 1, shoulder + 1, half * 2 - 3, 1, top.h);
    if (padded) {
      for (let y = shoulder + 3; y < hem; y += 3) {
        r(left + 1, y, half * 2 - 2, 1, top.d);
        r(left + 2, y + 1, 3, 1, top.h);
      }
      if (back) {
        r(left + 2, shoulder + 1, half * 2 - 4, 3, top.h);
        r(left + 3, shoulder + 4, half * 2 - 6, 1, top.d);
      } else {
        const zip = side ? 18 : girl ? 17 : 16;
        r(zip, shoulder + 1, 1, hem - shoulder - 1, top.o);
        dot(zip, shoulder + 3, "#e4d7c6");
        r(14, shoulder, 4, 3, girl ? "#eddec9" : "#32303b");
        r(15, shoulder + 2, 2, 1, girl ? "#c4ab93" : "#494758");
      }
    } else if (kit) {
      for (let i = left + 1; i < right - 1; i += 4) r(i, shoulder + 1, 2, hem - shoulder - 1, "#27212f");
      if (back && !side) {
        // Preserve the reading direction of the number even on a mirrored turn.
        const digits = ["aaa.aaa","..a...a","aaa..aa","a.....a","aaa.aaa"];
        stamp(r, mirror ? 12 : 13, shoulder + 2, { a: "#fff5db" },
          mirror ? digits.map(row => [...row].reverse().join("")) : digits);
      } else if (!side) {
        r(18, shoulder + 2, 2, 2, "#f6e5c4");
        dot(18, shoulder + 3, "#ea3147");
      }
    } else if (!back && !side) {
      if (outfit.top === "spring_leather" || outfit.top === "autumn_vest") {
        r(14, shoulder + 1, 4, hem - shoulder - 1, outfit.top === "spring_leather" ? "#fff2d6" : "#594137");
        r(13, shoulder + 2, 1, 3, top.s);
        r(18, shoulder + 2, 1, 3, top.h);
      } else if (!shortSleeve) {
        r(16, shoulder + 1, 1, hem - shoulder - 1, top.o);
        dot(16, shoulder + 3, "#b3b0ae");
        if (outfit.top === "spring_bomber") r(14, shoulder + 1, 4, 2, "#d5d9d4");
      } else {
        r(14, shoulder, 4, 2, skin.n);
        r(15, shoulder + 2, 2, 1, top.d);
        if (girl) {
          dot(16, shoulder + 2, "#ffd98e");
          dot(16, shoulder + 4, top.s);
          dot(16, shoulder + 6, top.s);
        }
      }
    }
    if (!side && !kit) {
      // Softly curved hem with a small fold at each hip.
      r(left + 2, hem - 1, 2, 1, top.d);
      dot(right - 3, hem - 2, top.h);
      if (!back && outfit.top === "spring_leather") {
        dot(14, shoulder + 2, top.h);
        dot(17, shoulder + 2, top.h);
        r(14, hem - 1, 4, 1, "#d0bfa1");
      }
    }
    if (!side) arm(-1, false);
    arm(1, false);

    const hx = 9 + (diagonal ? 1 : 0), hy = headY;
    if (girl) {
      const hair = WALK_ART.dasha.palette;
      if (back) {
        stamp(r, hx - 1, hy + 13, hair, [
          "0FIFIFIFFIFIFI60", ".0FF6F6FFF6F6F0.", ".06F6IF6FFFI6F0.", "..060FFIFF6F00..", "....006F6600....", "......0000......",
        ]);
      } else if (side) {
        stamp(r, hx - 1, hy + 13, hair, ["0IF60.","0IF60.","0FF60.","06F60.",".060..","..0..."]);
      } else {
        stamp(r, hx - 1, hy + 13, hair, [
          "0F660......06IF0","0F60........0FF0","0F60........06F0",".060........060.", "..0..........0..",
        ]);
      }
    }
    drawWalkHead(r, outfit, view, hy, diagonal, opts);
    if (acc === "beanie" || acc === "cap") {
      const cap = acc === "cap";
      stamp(r, hx, hy - 1, { a: edge, b: cap ? "#b32035" : "#3e4056", c: cap ? "#ef4856" : "#66697f" },
        ["....aaaaaa....","..aabbbbbbaa..",".abccccbbbbba.",".acbbbbbbbbba.","abbbbbbbbbbbba","aaaaaaaaaaaaaa"]);
      if (cap && !back) {
        r(hx + (side ? 9 : 2), hy + 4, side ? 7 : 10, 1, edge);
        dot(hx + (side ? 10 : 7), hy + 2, "#ffffff");
      }
    }
    if (!back) {
      const eyeY = hy + (girl && side ? 7 : 8);
      if (acc === "shades") {
        const x = hx + (side ? 7 : 2);
        r(x, eyeY, side ? 6 : 10, 1, edge);
        for (const lens of side ? [x + 2] : [x, x + 6]) {
          r(lens, eyeY, 4, 3, "#262239");
          dot(lens + 1, eyeY, "#95c6d3");
        }
      }
      if (acc === "pin") {
        stamp(r, hx + (side ? 4 : 1), hy + 4, { a: "#ff5d70", b: "#ffe7ad" }, ["a.a","aba",".a."]);
      }
      if (acc === "bouquet") {
        stamp(r, side ? 18 : 12, shoulder + 2, { a: "#562338", b: "#c62942", c: "#ff766a", d: "#336146", e: "#ffdea5" },
          [".aa..aa.", "acbaacba","abbaabba",".dacbad.", "..dbbd..","..eeee..","...de...","...dd..."]);
      }
    }
  }

  // Twix: user-supplied 4x4 atlas. Technical conversion lives in
  // docs/evidence/twix-atlas/build_twix_atlas.py. 32x32, grounded at y=30.
  // Rows: down, left, right, up; columns: reference poses (not a timed strip).
  const TWIX_ATLAS_PALETTE = {"0":"#fce2b5","1":"#f7d39d","2":"#ecb978","3":"#e2a660","4":"#d39253","5":"#b77840","6":"#a06335","7":"#86512c","8":"#6a3c23","9":"#4c2b21","A":"#9cb16a","B":"#647944","C":"#edbc90","D":"#ffedcc","E":"#342621"};
  const TWIX_ATLAS_CELLS = [
    ["................................","................................","................................","................................","................................","................................","................................","................................","................................","................................","................................","...........9........9...........","...........39......93...........","...........0039999200...........","...........02385533C0...........","...........3333665333...........","..........933EE33EE339..........","..........973AE33AE379..........","..........933303333339..........",".........79733011033797.........","...........5200550024...........","...........955CCC5559..9........","...........973CCC2479.989.......","...........9350003639.989.......","...........7520000357.939.......","..........936330033539389.......","..........938336633839639.......","..........93883886883959........","...........8883886887...........","...........C87299288C...........","...........9900993D99...........","................................"],
    ["................................","................................","................................","................................","................................","................................","................................","................................","................................",".............9889...............",".............9883...............","..............9339..............","...............989..............","...........9..977...9...........","...........49.933..94...........","...........0038778300...........","...........0238543320...........","...........C33456533C...........","..........933EE33EE339..........","..........983AE33AE389..........",".........89353333335397.........",".........89633011033697.........","...........41005500C5...........","...........9850000589...........","...........953CCC6349...........","...........9352003549...........","...........9533316449...........","............98399239............",".............939.029............",".............929.99.............","............9009................","................................"],
    ["................................","................................","................................","................................","................................","................................","................................","................................","................................","................................","................................","...........9........9...........","...........49......93...........","...........0039999200...........","...........02385533C0...........","...........3333665333...........","..........933EE33EE339..........","..........933333333339..........","..........933302203339..........",".........79630055503698.........","...........4205000024...........","...........955CCC5559..9........","...........973CCC2479.989.......","...........9350003639.989.......","...........7520000357.939.......","..........936340033539379.......","..........938336633839529.......","..........93883886883958........","...........8883995888...........","...........C872992782...........","...........9900993D99...........","................................"],
    ["................................","................................","................................","................................","................................","................................","................................","................................","................................","...............9889.............","..............93889.............","..............933...............","..............579...............","..............978...............","...........9..933...9...........","...........D399999930...........","...........D038668200...........","...........0237553320...........","...........3333665333...........","..........933EE33EE339..........","..........973AE33AE379..........","..........933313433339..........",".........897330C1033797.........","...........4C00550024...........","...........9650000569...........","...........9650002559...........","...........9452003359...........","............93999589............","............929.968.............",".............9..938.............","................9308............","................................"],
    ["................................","................................","................................","................................","................................","................................","................................","................................","................................","................................","................................",".......................99.......","......................9889......",".......93.939...........339.....",".......9399349..........958.....",".......9333036..........933.....","......935333339.........988.....","......93EE33339.........964.....",".....943EA33769..99999..539.....",".....9202376357996775588398.....",".....900033353575757344739......",".......99C133637373735339.......",".........0037363353533359.......",".........0073333333333339.......",".........9023333333833369.......","..........98339200387357........","..........995399999993369.......","..........99339....959339.......",".........93923....922952........",".........99C03....999002........","...........999.......999........","................................"],
    ["................................","................................","................................","................................","................................","................................","................................","................................","................................","................................","................................",".......................99.......","......................9889......",".......999C.............339.....",".......93909............958.....","......93633489..........933.....",".....945333346..........987.....",".....93EE33336..........963.....",".....33EA337739996885699439.....",".....303366353584748337569......",".....00004353337373833539.......","......9990334635373535339.......",".........0036353333353339.......",".........0063353335633639.......",".........9033333335935339.......",".........9973599999993539.......",".........953899...98853369......",".........339959...96599339......","........949..89..9229..929......","........99..929..999..9009......","............99.........99.......","................................"],
    ["................................","................................","................................","................................","................................","................................","................................","................................","................................","................................","................................",".........9..99..................",".........399C3..................",".........987009.................",".........4533069................","........939333369...............","........9EE687339...............",".......94EA337339...............",".......9000335339......989......","........900033375.....9489......",".........98C4377399...939.......",".........920273373769.939.......",".........900533637327.989.......",".........900333333376..989......",".........9C33373337839.939......","..........993399633479.989......","..........996679336639.939......","..........993369333359959.......",".........939339985333569........",".........93024900333599.........","...........9999999999...........","................................"],
    ["................................","................................","................................","................................","................................","................................","................................","................................","................................","................................","................................",".......................99.......","......................9889......",".......989C.............338.....",".......93919............858.....","......94633489..........933.....",".....945333345..........988.....",".....93EE33335..........963.....",".....33EA337739996775699339.....",".....402366353575847337569......",".....00004353337383733639.......","......9990334635373535339.......",".........0046363333363339.......",".........0063353335633639.......",".........9033333335935339.......","..........973699999993539.......",".........963499...98843369......",".........485959...96599339......","........933.929..9229..9C9......","........939.999..999..9009......","........89.............99.......","................................"],
    ["................................","................................","................................","................................","................................","................................","................................","................................","................................","................................","................................",".......99.......................","......9889......................",".....9339..........929.99.......",".....969..........9329949.......",".....339.........95303359.......",".....789.........633333339......",".....459.........53333EE39......",".....9349.9999...36733AE338.....",".....9925955878993536633029.....","......935433757576353330009.....",".......953537333737331C99.......",".......93333436333373009........",".......933333353333370D8........",".......9633383333633309.........","........94388200C63389..........",".......953399999933699..........",".......933969....83399..........","........949329...933939.........","........900999...931C99.........",".........99.......999...........","................................"],
    ["................................","................................","................................","................................","................................","................................","................................","................................","................................","................................","................................",".......99.......................","......9889......................",".....9239............39.9.......",".....868............90999.......",".....339..........98333349......",".....889.........9543333539.....",".....359.........963333EE39.....",".....924995677699937733AE33.....","......965733845576353663303.....",".......95633835376335343000.....",".......9335353336365330199......",".......96335336333373009........",".......95633556333336009........",".......9335395333733309.........",".......935399999995379..........","......97534999...695359.........","......93399559...5598339........","......922..922...229.941........","......9129..99...999..99........",".......99.......................","................................"],
    ["................................","................................","................................","................................","................................","................................","................................","................................","................................","................................","................................","..................99..99........",".................9319949........",".................3007899........","................93033539........","...............963333333........","...............933786EE3........","...............937733AE39.......","......988......9355330009.......","......9879....9675330002........",".......939...9837334C999........",".......939.96736377C0C9.........",".......958.733335334009.........","......988..673633333009.........","......934.9387333333429.........","......983.975336933399..........","......934.936533966699..........",".......969953333993399..........","........965333889932939.........",".........9953330D932039.........","...........999999.999...........","................................"],
    ["................................","................................","................................","................................","................................","................................","................................","................................","................................","................................","................................",".......99.......................","......9889......................",".....9339............29.9.......",".....869............90999.......",".....339..........98333349......",".....889.........9543333539.....",".....359.........963333EE39.....",".....933995587699937733AE33.....","......865733845576353663304.....",".......95533836376335343000.....",".......9335353336365330199......",".......96335336333363009........",".......96633556333336009........",".......9335395333733309.........",".......935399999995379..........","......96535999...997359.........","......93399559...6599339........","......9C2..922...29..931........","......9029..99...229..99........",".......99........999............","................................"],
    ["................................","................................","................................","................................","................................","................................","................................","................................","................................","...........39......93...........","...........339....933...........","...........3339999333...........","...........3337665333...........","...........5334556335...........","..........933335553339..........","..........933335553339..........",".........89533355533598.........","...........5355875535...........","............94577339............","...........9337778439...........","...........9663663669...........","...........5377787735...........","...........3654783563...........","..........953377753359..........","..........933757777539..........","..........933377763339..........","..........937758837739.9........","...........5337783335..89.......","............9985399999839.......","..............9637337384........","...............987338339........","................................"],
    ["................................","................................","................................","................................","................................","................................","................................","................................","................................","...........99......99...........","...........339....933...........","...........3339999333...........","...........3337555333...........","...........3399555333...........","..........939889653339..........","..........933937963339..........",".........89533973533598.........","...........5559335555...........","...........9859733379...........","...........9339356339...........","...........6359883534...........","...........5333853337...........","...........3333553353...........","...........7533333335...........","...........3333553358...........","...........953698339............","...........95599.449............","...........9529..2299...........","............929..999............","...........9729.................","...........9229.................","................................"],
    ["................................","................................","................................","................................","................................","................................","................................","................................","................................","................................","...........99......99...........","...........359....953...........","...........3339999333...........","...........5337555335...........","...........5335665335...........",".........79333366533398.........","..........933335553339..........",".........89333355533398.........","...........9558777559...........","............93577339............","...........9457776639...........","...........6337776336..9........","...........3575773763.989.......","...........5535773355.9889......","..........933377773339.979......","..........953377833359.989......","..........9535777755399399......","..........937757757779749.......","...........9667538337338........","............99995833749.........","................999999..........","................................"],
    ["................................","................................","................................","................................","................................","................................","................................","................................","................................","...........99......99...........","...........339....933...........","...........3339999333...........","...........3337555333...........","...........3335559933...........","..........933335988939..........","..........933339896339..........",".........89533938533598.........","...........4449335555...........","...........9839373489...........","...........9339536339...........","...........6359773535...........","...........6333693336...........","...........3333553563...........","...........5633333337...........","...........5333553333...........","...........9556993349...........","...........9429990059...........","............929..229............","...........9929..2229...........","...........9229..999............","............99..................","................................"]
  ];
  const TWIX_EYES = {"0":[[13,16],[17,16]],"1":[[13,18],[17,18]],"2":[[13,16],[17,16]],"3":[[13,19],[17,19]],"4":[[8,17]],"5":[[7,17]],"6":[[9,16]],"7":[[7,17]],"8":[[22,17]],"9":[[23,17]],"10":[[21,16]],"11":[[23,17]]};
  const TWIX_WALK = [
    [1,3,1,3],          // two actual front strides; seated frames are excluded.
    [4,5,4,7],          // neutral, stride, neutral, stride (left).
    [8,9,8,11],         // neutral, stride, neutral, stride (right).
    [13,15,13,15],      // two rear strides.
  ];
  const TWIX_IDLE = [0,4,8,12];
  const TWIX_SIT = [0,6,10,12];

  function paintTwixCell(ctx, dir, frame, opts) {
    // No diagonal reference is supplied. Face the horizontal movement
    // component in diagonals, without stretching or mirroring any drawings.
    const facing = dir.includes("left") ? 1 : dir.includes("right") ? 2 : dir === "up" ? 3 : 0;
    const pose = opts.pose || "";
    const happy = pose === "pet" || opts.petted;
    let index = TWIX_WALK[facing][frame & 3];
    if (pose === "idle") index = TWIX_IDLE[facing];
    if (pose === "sit" || pose === "tail") {
      index = TWIX_SIT[facing];
      if (facing === 3 && pose === "tail" && Math.sin((opts.t || 0) * 2.4) > 0) index = 14;
    }
    // A literal lying pose is missing in the supplied atlas; use its relaxed
    // side-seated silhouette instead of manufacturing an incompatible cat.
    if (pose === "loaf") index = 10;
    if (happy) index = 2;
    const cell = TWIX_ATLAS_CELLS[index];
    const rect = (x,y,w,h,color) => { ctx.fillStyle = color; ctx.fillRect(x,y,w,h); };
    stamp(rect, 0, 0, TWIX_ATLAS_PALETTE, cell);

    if (opts.blink && index !== 2) {
      // Close the eye on this exact pose, never snap to a different body.
      for (const [x,y] of TWIX_EYES[index] || []) {
        rect(x,y,2,1,TWIX_ATLAS_PALETTE.E);
        rect(x,y+1,2,1,TWIX_ATLAS_PALETTE[3]);
      }
    }
  }

  function getProceduralCell(who, seasonOrWinter, dir, frame, opts) {
    const hero = normHero(who);
    const outfit = resolveOutfit(hero, seasonOrWinter, opts);
    const o = opts || {};
    const f = frame & 3;
    const key = [
      hero, outfit.season, outfit.top, outfit.bottom, outfit.shoe, outfit.acc,
      dir || "down", outfit.isElder, f, o.blink ? 1 : 0, o.smile ? 1 : 0,
      o.maskArms || "none", o.pose || "", o.ringGlow ? 1 : 0,
      hero === "twix" ? Math.round(Math.sin((o.t || 0) * 4.2)) : 0,
      o.petted ? 1 : 0,
    ].join("|");
    let c = procSheetCache.get(key);
    if (!c) {
      c = document.createElement("canvas");
      c.width = 32;
      c.height = 32;
      const g = c.getContext("2d");
      g.imageSmoothingEnabled = false;
      if (hero === "twix") paintTwixCell(g, dir || "down", f, o);
      else paintHumanCell(g, outfit, dir || "down", f, o);
      if (procSheetCache.size > 600) procSheetCache.clear();
      procSheetCache.set(key, c);
    }
    return c;
  }

  function resolveBlinkAndFrame(hero, dir, frame, opts) {
    const o = opts || {};
    const staticFrame = Boolean(o.staticFrame);
    const now = staticFrame ? 1.0 : (typeof o.t === "number" ? o.t : (typeof performance !== "undefined" ? performance.now() * 0.001 : 0));
    const period = hero === "dasha" ? 3.45 : (hero === "twix" ? 3.9 : 4.25);
    const offset = hero === "dasha" ? 0.85 : (hero === "twix" ? 1.6 : 2.35);
    const phase = (now + offset) % period;
    const blink = !staticFrame && (hero === "twix" ? dir !== "up" : !String(dir || "").startsWith("up")) && (phase < 0.14 || Boolean(o.blink) || Boolean(o.closedEyes));
    const f = typeof frame === "string" ? 0 : (frame || 0);
    return { blink, f, now };
  }

  // All world actors share one integer art scale. The 3× calendar uses
  // larger anchor offsets, but its canvas still fits two 2× sprites.
  function actorUnit(scale) {
    return Math.max(1, Math.min(2, Math.round(scale || 2)));
  }

  function drawCharacter(ctx, who, x, y, scale, frame, seasonOrWinter, flipX, dir, opts) {
    const hero = normHero(who);
    const o = opts || {};
    let d = dir || (flipX ? "left" : "right");
    if (d === "side") d = flipX ? "left" : "right";
    const { blink, f, now } = resolveBlinkAndFrame(hero, d, frame, o);
    const sc = scale || 2;
    const unit32 = actorUnit(sc);
    const drawW = 32 * unit32;
    const drawH = 32 * unit32;
    const cx = x + 8 * sc;
    const footY = y + 23 * sc;
    const snap = (v) => Math.round(v / unit32) * unit32;
    const dx = snap(cx - 16 * unit32);
    const dy = snap(footY - 30 * unit32);

    const cell = getProceduralCell(hero, seasonOrWinter, d, f, { ...o, blink, t: now });
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(cell, 0, 0, 32, 32, dx, dy, drawW, drawH);
    ctx.restore();
  }

  function drawElderCharacter(ctx, who, x, y, scale, frame, dir, opts) {
    drawCharacter(ctx, who, x, y, scale, frame, "elder", false, dir, { ...(opts || {}), elder: true });
    return true;
  }

  function drawTwix(ctx, x, y, s, t, opts) {
    const o = opts || {};
    const time = typeof t === "number" ? t : (typeof performance !== "undefined" ? performance.now() * 0.001 : 0);
    const unit = actorUnit(s || 2);
    const dir = o.direction || o.dir || (o.facingLeft == null ? "down" : o.facingLeft ? "left" : "right");
    const frame = o.frame ?? (o.moving ? Math.floor(o.phase ?? time / .14) % 4 : 0);
    const pose = o.pose || (o.purr || o.petted ? "pet" : (o.sit ? "sit" : o.moving || o.frame != null ? "" : "idle"));
    const { blink } = resolveBlinkAndFrame("twix", dir, frame, { ...o, t: time });
    const cell = getProceduralCell("twix", "winter", dir, frame, { ...o, pose, blink, t: time });
    const bx = Math.round(x / unit) * unit;
    const by = Math.round(y / unit) * unit;
    if (!o.noShadow) {
      drawUnifiedShadowWorld(ctx, bx, by, unit, { kind: "oval", rx: 6, ry: 2, castY: 2, yBase: 0 });
    }
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(cell, 0, 0, 32, 32, bx - 16 * unit, by - 30 * unit, 32 * unit, 32 * unit);
    if (o.purr || o.petted || pose === "pet") {
      const hBob = Math.round(Math.sin(time * 5.2) * 2);
      drawPixelHeart(ctx, bx - 3 * unit, by - 28 * unit + hBob, unit, "#ff4d6d", "#ffd0d9");
    }
    ctx.restore();
  }

  function drawPixelCat(ctx, x, y, s, t, opts) {
    drawTwix(ctx, x, y, s, t, opts);
  }

  function getEmoteCharCanvas(sheetKey, row, col, maskSide) {
    const k = String(sheetKey || "denis");
    const isDasha = k.startsWith("dasha");
    const hero = isDasha ? "dasha" : "denis";
    const season = k.includes("winter") ? "winter"
      : k.includes("spring") ? "spring"
        : k.includes("summer") ? "summer"
          : k.includes("autumn") ? "autumn"
            : k.includes("amkar") ? "amkar"
              : k.includes("proposal") ? "proposal"
                : "winter";
    const dir = row === 1 ? "left" : row === 2 ? "right" : row === 3 ? "up" : "down";
    const blink = col === 5 || col === 6;
    return getProceduralCell(hero, season, dir, 0, { blink, maskArms: maskSide || "none", ignoreWardrobe: false });
  }

  function renderRotateCouple(canvasEl, frame, seasonOrWinter) {
    if (!canvasEl || typeof canvasEl.getContext !== "function") return;
    const f = frame || 0;
    if (canvasEl.width !== 104) canvasEl.width = 104;
    if (canvasEl.height !== 76) canvasEl.height = 76;
    const ctx = canvasEl.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, 104, 76);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "rgba(30, 20, 40, 0.22)";
    ctx.fillRect(16, 66, 72, 6);
    drawCharacter(ctx, "dasha", 16, 22, 2, f, seasonOrWinter, false, "down", { staticFrame: true });
    drawCharacter(ctx, "denis", 54, 22, 2, f ? ((f + 1) % 4) + 1 : 0, seasonOrWinter, false, "down", { staticFrame: true });
    drawPixelHeart(ctx, 46, 4, 2, "#ff4d6d", "#ff99ac");
  }

  function resolveSeasonalSheetKey(who, seasonOrWinter) {
    return normHero(who) + "_" + normSeason(seasonOrWinter);
  }
  function getMcpSheetCanvas() { return null; }
  function getRawMcpSheetRgba() { return null; }
  function drawKorolevaBoss() {}
  function drawComicPixelPoop() {}
  function drawSchoolVictoryTrophy() {}
  function drawMarshrutka30() {}
  function getMarshrutka30Geometry() { return null; }
  function drawCar8(ctx, x, y, s, color, dir8) {
    drawCar(ctx, x, y, s || 2, color || "#3d4d66", dir8 === 3 || dir8 === 4 || dir8 === 5);
  }
  function getAudiDoorLayout() { return { misha: { x: 0, y: 0 }, dasha: { x: 0, y: 0 } }; }

  /* ==================== ПРОЦЕДУРНЫЕ SIT / LIE / SNOW-ANGEL ==================== */
  function drawSitLieCharacter(ctx, who, mode, x, y, scale, seasonOrWinter, t, lookDir) {
    const hero = normHero(who);
    const isDasha = hero === "dasha";
    const unit = actorUnit(scale || 2);
    const snap = (v) => Math.round(v / unit) * unit;
    const bx = snap(x);
    const by = snap(y);
    const outfit = resolveOutfit(hero, seasonOrWinter);
    const TOP = isDasha ? getDashaTopRamp(outfit.top) : getRamp(outfit.top);
    const BOT = getRamp(outfit.bottom);
    const SHU = getRamp(outfit.shoe);
    const now = typeof t === "number" ? t : (typeof performance !== "undefined" ? performance.now() * 0.001 : 0);
    const blink = ((now + (isDasha ? 0.6 : 2.1)) % 3.6) < 0.14;

    if (mode === "lie") {
      // Cozy lying pose on blanket / couch / snow
      const cell = getProceduralCell(hero, seasonOrWinter, lookDir === "left" ? "left" : "right", 0, { blink, t: now });
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(bx, by - 4 * unit);
      ctx.rotate(isDasha ? -Math.PI * 0.44 : Math.PI * 0.44);
      ctx.drawImage(cell, 0, 0, 32, 32, -16 * unit, -16 * unit, 32 * unit, 32 * unit);
      ctx.restore();
      return;
    }

    const dir = lookDir === "left" || lookDir === "right" ? lookDir : "down";
    const cell = getProceduralCell(hero, seasonOrWinter, dir, 0, { blink, smile: true, t: now });
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(cell, 0, 0, 32, 22, bx - 16 * unit, by - 25 * unit, 32 * unit, 22 * unit);
    const r = (ox, oy, w, h, c) => {
      ctx.fillStyle = c;
      ctx.fillRect(bx + ox * unit, by + oy * unit, w * unit, h * unit);
    };
    r(-6, -4, 12, 4, BOT.o);
    r(-5, -3, 10, 2, BOT.m);
    r(-4, -3, 3, 1, BOT.h);
    r(1, -3, 3, 1, BOT.h);
    // Feet resting on ground
    r(-5, 0, 4, 2, SHU.o); r(-4, 0, 2, 1, SHU.m);
    r(1, 0, 4, 2, SHU.o); r(2, 0, 2, 1, SHU.m);
    ctx.restore();
  }

  function getEmoteCoupleLayout(px, py, sc, em) {
    const scale = sc || 2;
    const unit = actorUnit(scale);
    const baseY = py - 23 * scale;
    if (!em) {
      return {
        dCx: px - 9 * scale,
        dY: baseY,
        dFootY: py,
        dGroundY: py,
        mCx: px + 9 * scale,
        mY: baseY,
        mFootY: py,
        dDir: "right",
        mDir: "left",
        dFront: true,
        liftK: 0,
        ang: 0,
        z: 0,
        gap: 9,
        hugPeak: false,
        extra: null,
      };
    }

    const dur = em.dur || (em.kind === "spin" ? 2.6 : 2.4);
    const tt = Math.max(0, Math.min(dur, em.t || 0));
    const clamp01 = (v) => Math.max(0, Math.min(1, v));
    const smooth = (v) => {
      const k = clamp01(v);
      return k * k * (3 - 2 * k);
    };
    const lerp = (a, b, k) => a + (b - a) * clamp01(k);

    if (em.kind === "spin") {
      // 3 фазы: 0..0.32s мягкий подхват -> 0.32..2.22s 2 полных оборота 360° с cubic ease-in-out -> 2.22..2.60s плавное опускание
      const tInEnd = 0.32;
      const tSpinEnd = Math.max(tInEnd + 0.5, dur - 0.38);
      let liftK = 0;
      let ang = 0;
      if (tt < tInEnd) {
        liftK = smooth(tt / tInEnd);
        ang = 0;
      } else if (tt < tSpinEnd) {
        liftK = 1;
        const su = clamp01((tt - tInEnd) / (tSpinEnd - tInEnd));
        const eased = su < 0.5
          ? 4 * su * su * su
          : 1 - Math.pow(-2 * su + 2, 3) / 2;
        ang = eased * Math.PI * 4;
      } else {
        liftK = smooth((dur - tt) / Math.max(0.01, dur - tSpinEnd));
        ang = Math.PI * 4;
      }

      const theta = Math.PI - ang;
      const cosT = Math.cos(theta);
      const z = Math.sin(theta);
      const mStandX = px + 8 * scale;
      const dStandX = px - 8.5 * scale;
      const mSpinX = px - cosT * 2.5 * scale;
      const dSpinX = px + cosT * 10.5 * scale;
      const mCx = lerp(mStandX, mSpinX, liftK);
      const dCx = lerp(dStandX, dSpinX, liftK);

      const dGroundY = py + z * 5.6 * scale * liftK;
      const dLift = (3.8 + (1 - Math.abs(z)) * 2.4 + Math.sin(ang * 2) * 0.6) * scale * liftK;
      const dFootY = dGroundY - dLift;
      const mFootY = py;

      let mDir = "left";
      let dDir = "right";
      if (liftK >= 0.14) {
        const nt = ((theta % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        if (nt >= 0.75 * Math.PI && nt < 1.25 * Math.PI) {
          mDir = "left";
          dDir = "right";
        } else if (nt >= 0.25 * Math.PI && nt < 0.75 * Math.PI) {
          mDir = "down";
          dDir = "down";
        } else if (nt >= 1.25 * Math.PI && nt < 1.75 * Math.PI) {
          mDir = "up";
          dDir = "up";
        } else {
          mDir = "right";
          dDir = "left";
        }
      }

      return {
        dCx,
        dY: dFootY - 23 * scale,
        dFootY,
        dGroundY,
        mCx,
        mY: mFootY - 23 * scale,
        mFootY,
        dDir,
        mDir,
        dFront: z >= 0,
        liftK,
        ang,
        theta,
        z,
        gap: Math.abs(dCx - mCx) / (2 * scale),
        hugPeak: false,
        extra: null,
      };
    }

    const inE = smooth(tt / 0.32);
    const outRaw = (tt - (dur - 0.35)) / 0.35;
    const outE = smooth(outRaw);
    let gap = 9;
    let dLift = 0;
    let mLift = 0;
    let extra = null;
    let hugPeak = false;
    let sway = 0;

    if (em.kind === "hug") {
      gap = outRaw > 0 ? lerp(5.4, 9, outE) : lerp(9, 5.4, inE);
      hugPeak = tt > 0.32 && tt < dur - 0.35;
      if (hugPeak) {
        sway = Math.round(Math.sin(tt * 4.5) * 0.6) * unit;
      }
    } else if (em.kind === "makeout") {
      const mIn = smooth(tt / 0.28);
      const mOutRaw = (tt - (dur - 0.32)) / 0.32;
      const mOut = smooth(mOutRaw);
      const baseGap = 4.9 + Math.sin(tt * 3.8) * 0.2;
      gap = mOutRaw > 0 ? lerp(baseGap, 8.6, mOut) : lerp(8.6, baseGap, mIn);
      hugPeak = tt > 0.24 && tt < dur - 0.28;
      if (hugPeak) {
        dLift = 1 + (Math.sin(tt * 3.2) > 0.15 ? 0.5 : 0);
        sway = Math.round(Math.sin(tt * 2.9) * 0.8) * unit;
        extra = "makeout";
      }
    } else if (em.kind === "kiss") {
      gap = outRaw > 0 ? lerp(5.0, 9, outE) : lerp(9, 5.0, inE);
      hugPeak = tt > 0.38 && tt < dur - 0.40;
      if (hugPeak) {
        dLift = 1;
        extra = "kiss";
      }
    } else if (em.kind === "bump") {
      if (tt < 0.45) gap = lerp(9, 3.6, tt / 0.45);
      else if (tt < 0.75) gap = lerp(3.6, 7, (tt - 0.45) / 0.3);
      else gap = lerp(7, 9, (tt - 0.75) / Math.max(0.1, dur - 0.75));
      if (tt > 0.42 && tt < 0.85) extra = "bump";
    } else if (em.kind === "hearts") {
      gap = outRaw > 0 ? lerp(6, 9, outE) : lerp(9, 6, inE);
      dLift = Math.sin(tt * 9) > 0.3 ? 2 : 0;
      mLift = Math.sin(tt * 9 + 1.6) > 0.3 ? 2 : 0;
    } else if (em.kind === "slap") {
      // Игривый комедийный «Шлёп» (1.9s): Денис слева подходит к Даше (смотрящей вправо), делает лёгкий хлопок + звёздочку, Даша подпрыгивает на 4px и поворачивается с румянцем!
      let mOff = -8.4;
      let dOff = 5.2;
      let dDir = "right";
      let slapLift = 0;
      let slapExtra = "slap_windup";
      if (tt < 0.42) {
        const u = smooth(tt / 0.42);
        mOff = lerp(-8.4, -4.0, u);
        slapExtra = "slap_windup";
      } else if (tt < 0.68) {
        const u = clamp01((tt - 0.42) / 0.26);
        mOff = lerp(-3.5, -4.4, u);
        dOff = 5.2 + Math.sin(u * Math.PI) * 0.8;
        slapExtra = "slap_hit";
      } else {
        dDir = "left";
        const hopU = clamp01((tt - 0.68) / 0.36);
        slapLift = Math.sin(hopU * Math.PI) * 2.2; // ~4.4px прыжок при scale=2!
        const backU = smooth((tt - 0.68) / Math.max(0.1, dur - 0.68));
        mOff = lerp(-4.4, -7.4, backU);
        dOff = lerp(5.6, 6.6, backU);
        slapExtra = "slap_react";
      }
      const dCxS = px + dOff * scale;
      const mCxS = px + mOff * scale;
      const dFootYS = py - slapLift * scale;
      return {
        dCx: dCxS,
        dY: dFootYS - 23 * scale,
        dFootY: dFootYS,
        dGroundY: py,
        mCx: mCxS,
        mY: baseY,
        mFootY: py,
        dDir,
        mDir: "right",
        dFront: true,
        liftK: 0,
        ang: 0,
        z: 0,
        gap: Math.abs(dCxS - mCxS) / (2 * scale),
        hugPeak: false,
        extra: slapExtra,
      };
    }

    const dCx = px - gap * scale + sway;
    const mCx = px + gap * scale + sway;
    const dFootY = py - dLift * scale;
    const mFootY = py - mLift * scale;

    return {
      dCx,
      dY: dFootY - 23 * scale,
      dFootY,
      dGroundY: py,
      mCx,
      mY: mFootY - 23 * scale,
      mFootY,
      dDir: "right",
      mDir: "left",
      dFront: true,
      liftK: 0,
      ang: 0,
      z: 0,
      gap,
      hugPeak,
      extra,
    };
  }

  function drawCoupleEmote(ctx, px, py, sc, seasonOrWinter, em, t) {
    if (!em) return;
    const scale = sc || 2;
    const unit = actorUnit(scale);
    const snap = (v) => Math.round(v / unit) * unit;
    const lay = getEmoteCoupleLayout(px, py, scale, em);

    let sMode = "autumn";
    if (seasonOrWinter === true || seasonOrWinter === "winter") sMode = "winter";
    else if (seasonOrWinter === false || seasonOrWinter === "summer") sMode = "summer";

    const dSheetKey = resolveSeasonalSheetKey("dasha", seasonOrWinter);
    const mSheetKey = resolveSeasonalSheetKey("denis", seasonOrWinter);
    const dirToRow = (d) => (d === "left" ? 1 : d === "right" ? 2 : d === "up" ? 3 : 0);

    const drawRectArt = (ax, ay, aw, ah, col) => {
      ctx.fillStyle = col;
      ctx.fillRect(snap(ax), snap(ay), Math.round(aw) * unit, Math.round(ah) * unit);
    };

    if (em.kind === "spin") {
      // 1) Заземлённая единая SE-тень под Денисом + отдельная мягкая тень на земле прямо под кружащейся Дашей!
      drawUnifiedShadowWorld(ctx, snap(lay.mCx), snap(py), unit, {
        kind: "oval",
        rx: 6,
        ry: 2,
        castY: 3,
        yBase: 0,
      });
      drawUnifiedShadowWorld(ctx, snap(lay.dCx), snap(lay.dGroundY), unit, {
        kind: "oval",
        rx: lay.liftK > 0.3 ? 4 : 5,
        ry: 2,
        castY: 2,
        yBase: 0,
      });

      const mRow = dirToRow(lay.mDir);
      const dRow = dirToRow(lay.dDir);
      const mCell = getEmoteCharCanvas(mSheetKey, mRow, 1, lay.liftK > 0.12 ? "both" : "none");
      const dMask = (lay.liftK > 0.12 && (dRow === 1 || dRow === 2)) ? "outer" : "none";
      const dCell = getEmoteCharCanvas(dSheetKey, dRow, 1, dMask);

      const mDx = snap(lay.mCx - 16 * unit);
      const mDy = snap(lay.mFootY - 29 * unit);
      const dDx = snap(lay.dCx - 16 * unit);
      const dDy = snap(lay.dFootY - 29 * unit);

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (!lay.dFront) {
        // Даша ЗА спиной Дениса (z < 0): сначала Даша, затем Денис спереди — НИКАКОЙ чёрной полосы поперёк спины Дениса!
        ctx.drawImage(dCell, 0, 0, 32, 32, dDx, dDy, 32 * unit, 32 * unit);
        ctx.drawImage(mCell, 0, 0, 32, 32, mDx, mDy, 32 * unit, 32 * unit);
      } else {
        // Даша СПЕРЕДИ / СБОКУ (z >= 0): сначала Денис, затем поднятая Даша, затем аккуратные пиксельные предплечья и ладони Дениса на её талии!
        ctx.drawImage(mCell, 0, 0, 32, 32, mDx, mDy, 32 * unit, 32 * unit);
        ctx.drawImage(dCell, 0, 0, 32, 32, dDx, dDy, 32 * unit, 32 * unit);

        if (lay.liftK > 0.14) {
          const mOut = "#15141a";
          const armOut = sMode === "summer" ? "#5e2920" : mOut;
          const mSlv = sMode === "summer" ? "#fdcaa9" : "#242329";
          const mHi = sMode === "summer" ? "#fdd8be" : "#383744";
          const wy = snap(lay.dFootY - 9 * unit);

          const drawWaistHand = (hxWorld, hyWorld) => {
            drawRectArt(hxWorld - unit, hyWorld, 4, 2, "#3b2318");
            drawRectArt(hxWorld, hyWorld - unit, 2, 4, "#3b2318");
            drawRectArt(hxWorld, hyWorld, 2, 1, "#fdccaa");
            drawRectArt(hxWorld, hyWorld + unit, 2, 1, "#eea288");
          };

          if (lay.mDir === "down") {
            const dxSepArt = Math.round((lay.dCx - lay.mCx) / unit);
            if (Math.abs(dxSepArt) >= 4) {
              const sgn = dxSepArt > 0 ? 1 : -1;
              const sx0 = snap(lay.mCx) + sgn * 3 * unit;
              const sy0 = snap(lay.mFootY - 11 * unit);
              const ex0 = snap(lay.dCx) - sgn * 3 * unit;
              const steps = Math.max(1, Math.round(Math.abs(ex0 - sx0) / unit));
              for (let st = 0; st <= steps; st++) {
                const u = st / steps;
                const cx = snap(sx0 + (ex0 - sx0) * u);
                const cy = snap(sy0 + (wy - sy0) * u);
                drawRectArt(cx, cy - unit, 1, 1, armOut);
                drawRectArt(cx, cy, 1, 1, st === 1 ? mHi : mSlv);
                drawRectArt(cx, cy + unit, 1, 1, armOut);
              }
            }
            drawWaistHand(snap(lay.dCx) - 5 * unit, wy);
            drawWaistHand(snap(lay.dCx) + 3 * unit, wy);
          } else {
            const sgn = lay.dCx >= lay.mCx ? 1 : -1;
            const sx0 = snap(lay.mCx) + sgn * 2 * unit;
            const sy0 = snap(lay.mFootY - 11 * unit);
            const ex0 = snap(lay.dCx) - sgn * 2 * unit;
            const steps = Math.max(1, Math.round(Math.abs(ex0 - sx0) / unit));
            for (let st = 0; st <= steps; st++) {
              const u = st / steps;
              const cx = snap(sx0 + (ex0 - sx0) * u);
              const cy = snap(sy0 + (wy - sy0) * u);
              const isCuff = st <= 1 && sMode === "summer";
              drawRectArt(cx, cy - unit, 1, 1, isCuff ? mOut : armOut);
              drawRectArt(cx, cy, 1, 1, isCuff ? "#222125" : (st === Math.floor(steps * 0.5) ? mHi : mSlv));
              drawRectArt(cx, cy + unit, 1, 1, isCuff ? mOut : armOut);
            }
            const hx = ex0 - (sgn < 0 ? unit : 0);
            drawWaistHand(hx, wy);
          }
        }
      }

      // Нежные снежные/золотистые искорки и маленькое сердечко по орбите кружения Даши!
      if (lay.liftK > 0.25 && lay.theta != null) {
        const spColA = sMode === "winter" ? "#ffffff" : "#ffe066";
        const spColB = sMode === "winter" ? "#cbe5ff" : "#fff4bd";
        const tr1 = lay.theta + 0.62;
        const tr2 = lay.theta + 1.28;
        const sx1 = snap(px + Math.cos(tr1) * 13 * scale);
        const sy1 = snap(py - 14 * scale + Math.sin(tr1) * 4.5 * scale);
        const sx2 = snap(px + Math.cos(tr2) * 14 * scale);
        const sy2 = snap(py - 17 * scale + Math.sin(tr2) * 4.5 * scale);
        drawRectArt(sx1, sy1 - unit, 1, 3, spColA);
        drawRectArt(sx1 - unit, sy1, 3, 1, spColA);
        drawRectArt(sx2, sy2, 1, 1, spColB);
        const hBob = Math.round(Math.sin((em.t || 0) * 8) * 1.5) * unit;
        drawPixelHeart(ctx, snap(lay.dCx - 3 * unit), snap(dDy - 6 * unit + hBob), unit, "#ff4d6d", "#ffd0d9");
      }
      ctx.restore();
      return;
    }

    // Единая пиксельная SE-тень, плавно подстраивающаяся под сближение пары!
    const halfSpanArt = Math.max(9, Math.round(Math.abs(lay.mCx - lay.dCx) / (2 * unit)) + 5);
    drawUnifiedShadowWorld(ctx, snap((lay.dCx + lay.mCx) * 0.5), snap(py), unit, {
      kind: "box",
      xLeft: -halfSpanArt,
      xRight: halfSpanArt,
      yBase: 0,
      height: 18,
      scale: 0.22,
    });

    if (em.kind === "hug" || em.kind === "makeout" || em.kind === "kiss") {
      const isKissLike = em.kind === "makeout" || em.kind === "kiss";
      const useClosedEyes = lay.hugPeak;
      const cellCol = useClosedEyes ? 5 : 1;
      const maskMode = lay.gap < 7.2 ? "outer" : "none";
      const dCell = getEmoteCharCanvas(dSheetKey, 2, cellCol, maskMode);
      const mCell = getEmoteCharCanvas(mSheetKey, 1, cellCol, maskMode);

      const dDx = snap(lay.dCx - 16 * unit);
      const dDy = snap(lay.dFootY - 29 * unit);
      const mDx = snap(lay.mCx - 16 * unit);
      const mDy = snap(lay.mFootY - 29 * unit);

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(dCell, 0, 0, 32, 32, dDx, dDy, 32 * unit, 32 * unit);
      ctx.drawImage(mCell, 0, 0, 32, 32, mDx, mDy, 32 * unit, 32 * unit);

      // Тёплый румянец 1 арт-px на щёчках обоих на пике объятия / поцелуя!
      if (lay.hugPeak) {
        drawRectArt(dDx + 18 * unit, dDy + 13 * unit, 1, 1, isKissLike ? "#f2798d" : "#f48b9a");
        drawRectArt(mDx + 13 * unit, mDy + 12 * unit, 1, 1, isKissLike ? "#e8767d" : "#eb8588");
      }

      // Изящные 1-арт-px обнимающие руки по сезону (вместо толстых прямоугольных полос!)
      if (lay.gap < 6.8) {
        const footW = snap(lay.mFootY);
        const armLift = isKissLike ? unit : 0;
        // 1) Предплечье Даши мягко ложится на плечо/шею Дениса
        const dOut = sMode === "winter" ? "#14131b" : (sMode === "summer" ? "#87262a" : "#381912");
        const dSlv = sMode === "winter" ? "#23222b" : (sMode === "summer" ? "#fdcbb8" : "#794529");
        const dHi = sMode === "winter" ? "#343240" : (sMode === "summer" ? "#fdd4c5" : "#9c5d38");
        const ax0 = snap(lay.dCx + 2 * unit);
        const ax1 = snap(lay.mCx - 4 * unit);
        const wD = Math.max(2, Math.round((ax1 - ax0) / unit) + 1);
        drawRectArt(ax0, footW - 13 * unit - armLift, wD, 1, dOut);
        drawRectArt(ax0, footW - 12 * unit - armLift, wD, 1, dSlv);
        drawRectArt(ax0 + unit, footW - 12 * unit - armLift, Math.max(1, wD - 1), 1, dHi);
        drawRectArt(ax0, footW - 11 * unit - armLift, wD, 1, dOut);
        drawRectArt(ax0 + wD * unit, footW - 14 * unit - armLift, 2, 1, dOut);
        drawRectArt(ax0 + wD * unit, footW - 13 * unit - armLift, 2, 1, "#fdd1bb");

        // 2) Рукав Дениса плавно огибает спину/талию Даши и заканчивается аккуратной 2x2 ладонью на её спине!
        const mOut = "#15141a";
        const mSlv = sMode === "summer" ? "#222125" : "#242329";
        const mHi = "#383744";
        const mx1 = snap(lay.mCx - unit);
        const hx = snap(lay.dCx - 4 * unit);
        const span = Math.max(2, Math.round((mx1 - (hx + 2 * unit)) / unit) + 1);
        if (sMode === "summer") {
          drawRectArt(hx + 2 * unit, footW - 11 * unit, span, 1, "#5e2920");
          drawRectArt(hx + 2 * unit, footW - 10 * unit, span, 1, "#fdcaa9");
          drawRectArt(hx + 2 * unit, footW - 9 * unit, span, 1, "#5e2920");
          drawRectArt(mx1 - 2 * unit, footW - 11 * unit, 3, 1, mOut);
          drawRectArt(mx1 - 2 * unit, footW - 10 * unit, 3, 1, mSlv);
        } else {
          drawRectArt(hx + 2 * unit, footW - 11 * unit, span, 1, mOut);
          drawRectArt(hx + 2 * unit, footW - 10 * unit, span, 1, mSlv);
          drawRectArt(hx + 3 * unit, footW - 10 * unit, Math.max(1, span - 2), 1, mHi);
          drawRectArt(hx + 2 * unit, footW - 9 * unit, span, 1, mOut);
        }
        // Аккуратная 2x2 ладонь Дениса на спинке Даши
        drawRectArt(hx - unit, footW - 10 * unit, 1, 2, "#3b2318");
        drawRectArt(hx, footW - 11 * unit, 2, 1, "#3b2318");
        drawRectArt(hx, footW - 8 * unit, 2, 1, "#3b2318");
        drawRectArt(hx, footW - 10 * unit, 2, 1, "#fdccaa");
        drawRectArt(hx, footW - 9 * unit, 2, 1, "#eea288");
      }

      if (lay.hugPeak) {
        const cxMid = (lay.dCx + lay.mCx) * 0.5;
        if (em.kind === "makeout") {
          const tt0 = em.t || 0;
          const r1 = Math.round(((tt0 * 18) % 16)) * unit;
          const r2 = Math.round((((tt0 + 0.45) * 18) % 16)) * unit;
          const sw1 = Math.round(Math.sin(tt0 * 5.5) * 3) * unit;
          const sw2 = Math.round(Math.cos(tt0 * 4.8) * 4) * unit;
          drawPixelHeart(ctx, snap(cxMid - 3.5 * unit + sw1), snap(mDy - 5 * unit - r1), unit, "#ff3b6b", "#ffd0d9");
          drawPixelHeart(ctx, snap(cxMid - 2 * unit - sw2), snap(mDy - 3 * unit - r2), unit, "#ff7aa2", "#fff0f3");
        } else {
          const rise = Math.round(Math.sin((em.t || 0) * 5.2) * 1.5) * unit;
          drawPixelHeart(ctx, snap(cxMid - 3.5 * unit), snap(mDy - 6 * unit + rise), unit, "#ff4d6d", "#ffd0d9");
        }
      }
      ctx.restore();
      return;
    }

    if (em.kind === "slap") {
      const tt0 = em.t || 0;
      const isWindup = lay.extra === "slap_windup";
      const isHit = lay.extra === "slap_hit";
      const isReact = lay.extra === "slap_react";
      const dRow = dirToRow(lay.dDir);
      const mMask = (isWindup || isHit) ? "outer" : "none";
      const mCell = getEmoteCharCanvas(mSheetKey, 2, 1, mMask);
      const dCell = getEmoteCharCanvas(dSheetKey, dRow, 1, "none");

      const mDx = snap(lay.mCx - 16 * unit);
      const mDy = snap(lay.mFootY - 29 * unit);
      const dDx = snap(lay.dCx - 16 * unit);
      const dDy = snap(lay.dFootY - 29 * unit);

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(mCell, 0, 0, 32, 32, mDx, mDy, 32 * unit, 32 * unit);
      ctx.drawImage(dCell, 0, 0, 32, 32, dDx, dDy, 32 * unit, 32 * unit);

      const mOut = "#15141a";
      const mSlv = sMode === "summer" ? "#fdcaa9" : "#242329";
      const armOut = sMode === "summer" ? "#5e2920" : mOut;

      if (isWindup) {
        // 0..0.42s: Денис игриво приподнимает руку позади Даши
        const u = Math.min(1, tt0 / 0.42);
        const raise = Math.round(Math.sin(u * Math.PI * 0.75) * 3) * unit;
        const sx0 = snap(lay.mCx + unit);
        const sy0 = snap(lay.mFootY - 11 * unit);
        const hx = snap(lay.mCx + 4 * unit);
        const hy = snap(lay.mFootY - 10 * unit - raise);
        drawRectArt(sx0, sy0 - unit, 3, 1, armOut);
        drawRectArt(sx0, sy0, 3, 1, mSlv);
        drawRectArt(sx0, sy0 + unit, 3, 1, armOut);
        drawRectArt(hx - unit, hy, 4, 2, "#3b2318");
        drawRectArt(hx, hy - unit, 2, 4, "#3b2318");
        drawRectArt(hx, hy, 2, 1, "#fdccaa");
        drawRectArt(hx, hy + unit, 2, 1, "#eea288");
      } else if (isHit) {
        // 0.42..0.68s: Лёгкий игривый хлопок + комичная бело-золотая 4-лучевая звёздочка и искры «*шлёп*»!
        const sx0 = snap(lay.mCx + 2 * unit);
        const sy0 = snap(lay.mFootY - 10 * unit);
        const tapX = snap(lay.dCx - 4 * unit);
        const tapY = snap(lay.dFootY - 8 * unit);
        const span = Math.max(2, Math.round((tapX - sx0) / unit));
        drawRectArt(sx0, sy0 - unit, span, 1, armOut);
        drawRectArt(sx0, sy0, span, 1, mSlv);
        drawRectArt(sx0, sy0 + unit, span, 1, armOut);
        drawRectArt(tapX - unit, tapY - unit, 3, 3, "#3b2318");
        drawRectArt(tapX, tapY, 2, 2, "#fdccaa");

        // Комичная 4-лучевая бело-золотая вспышка-звезда!
        const stX = snap(tapX + 2 * unit);
        const stY = snap(tapY - 2 * unit);
        drawRectArt(stX, stY - 4 * unit, 1, 9, "#ffe066");
        drawRectArt(stX - 4 * unit, stY, 9, 1, "#ffe066");
        drawRectArt(stX - unit, stY - 2 * unit, 3, 5, "#fff4bd");
        drawRectArt(stX - 2 * unit, stY - unit, 5, 3, "#fff4bd");
        drawRectArt(stX - unit, stY - unit, 3, 3, "#ffffff");
        // Диагональные искорки «*шлёп*»
        drawRectArt(stX - 3 * unit, stY - 3 * unit, 1, 1, "#ff6b9d");
        drawRectArt(stX + 3 * unit, stY - 3 * unit, 1, 1, "#ff6b9d");
        drawRectArt(stX + 4 * unit, stY + 2 * unit, 1, 1, "#ffe066");
      } else if (isReact) {
        // 0.68..1.90s: Даша повернулась к Денису с ярким розовым румянцем, Денис смущённо улыбается с румянцем!
        drawRectArt(dDx + 12 * unit, dDy + 13 * unit, 2, 1, "#ff5c8a");
        drawRectArt(mDx + 18 * unit, mDy + 12 * unit, 2, 1, "#eb8588");
        // Искорка-восклицание в начале поворота + парящее сердечко!
        if (tt0 < 1.05) {
          drawRectArt(snap(lay.dCx), snap(dDy - 5 * unit), 1, 3, "#ff4d6d");
          drawRectArt(snap(lay.dCx), snap(dDy - 1 * unit), 1, 1, "#ffe066");
        }
        const hRise = Math.round(((tt0 - 0.68) * 10) % 10) * unit;
        drawPixelHeart(ctx, snap((lay.mCx + lay.dCx) * 0.5 - 3 * unit), snap(mDy - 5 * unit - hRise), unit, "#ff4d6d", "#ffd0d9");
      }
      ctx.restore();
      return;
    }

    // Остальные парные эмоции: kiss, bump, hearts (с чистой SE-тенью)
    drawCharacter(ctx, "dasha", snap(lay.dCx - 8 * scale), snap(lay.dY), scale, 0, seasonOrWinter, false, "right", { t });
    drawCharacter(ctx, "denis", snap(lay.mCx - 8 * scale), snap(lay.mY), scale, 0, seasonOrWinter, false, "left", { t });

    if (lay.extra === "kiss") {
      const rise = Math.round((((em.t || 0) - 0.45) * 26) % 14);
      drawPixelHeart(ctx, snap(px - 6), snap(py - 23 * scale - 2 - rise), 2, "#ff4d6d", "#fff0f3");
    } else if (lay.extra === "bump") {
      const cx = snap(px);
      const cy = snap(py - 19 * scale);
      ctx.fillStyle = "#ffe066";
      ctx.fillRect(cx - 2, cy - 10, 4, 20);
      ctx.fillRect(cx - 10, cy - 2, 20, 4);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(cx - 2, cy - 2, 4, 4);
    }
  }

  function drawPixelHeart(ctx, x, y, s, fill, highlight) {
    const rows = [
      ".XX.XX.",
      "XHXXXxX",
      "XXXXXXX",
      ".XXXXX.",
      "..XXX..",
      "...X...",
    ];
    const step = Math.max(1, Math.round(s));
    for (let r = 0; r < rows.length; r++) {
      for (let col = 0; col < rows[r].length; col++) {
        const ch = rows[r][col];
        if (ch === ".") continue;
        ctx.fillStyle = ch === "H" ? (highlight || "#ffd0d9") : ch === "x" ? "#c9184a" : (fill || "#ff4d6d");
        ctx.fillRect(Math.round(x + col * step), Math.round(y + r * step), step, step);
      }
    }
  }

  /* ==================== ПИКСЕЛЬНЫЕ ПРИМИТИВЫ (0 ВЕКТОРОВ, 0 КУБИКОВ!) ==================== */
  function pxHelper(ctx, ox, oy, s) {
    const step = Math.max(1, Math.round(s));
    const bx = Math.round(ox / step) * step;
    const by = Math.round(oy / step) * step;
    return (dx, dy, w, h, col) => {
      ctx.fillStyle = col;
      ctx.fillRect(bx + Math.round(dx) * step, by + Math.round(dy) * step, Math.round(w) * step, Math.round(h) * step);
    };
  }

  

  function drawPixelOval(px, cx, cy, rx, ry, col) {
    for (let dy = -ry; dy <= ry; dy++) {
      const span = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry + 0.25))));
      if (span >= 0) px(cx - span, cy + dy, span * 2 + 1, 1, col);
    }
  }

  // ==================== ЕДИНАЯ СИСТЕМА ПИКСЕЛЬНЫХ ТЕНЕЙ (СВЕТ NW -> ТЕНЬ SE) ====================
  // Один цвет, одна прозрачность, чёткий пиксельный край без двойного наложения, 0px просвета от основания!
  const UNIFIED_SHADOW_COL = "rgba(18, 24, 42, 0.26)";
  const SUN_SLANT_X = 1.32; // на каждый 1 арт-px вниз тень сдвигается на +1.32 арт-px вправо (строго SE!)

  function createShadowAccumulator() {
    const rows = new Map();
    return {
      span(ry, x0, x1) {
        const iy = Math.round(ry);
        const a = Math.round(x0);
        const b = Math.round(x1);
        if (b < a) return;
        let list = rows.get(iy);
        if (!list) {
          rows.set(iy, [[a, b]]);
          return;
        }
        list.push([a, b]);
      },
      oval(cx, cy, rx, ry) {
        const irx = Math.max(1, Math.round(rx));
        const iry = Math.max(1, Math.round(ry));
        for (let dy = -iry; dy <= iry; dy++) {
          const w = Math.floor(irx * Math.sqrt(Math.max(0, 1 - (dy * dy) / (iry * iry + 0.28))));
          if (w >= 0) this.span(cy + dy, cx - w, cx + w);
        }
      },
      flush(px) {
        rows.forEach((intervals, ry) => {
          intervals.sort((u, v) => u[0] - v[0]);
          let cur0 = intervals[0][0];
          let cur1 = intervals[0][1];
          for (let i = 1; i < intervals.length; i++) {
            const nxt = intervals[i];
            if (nxt[0] <= cur1 + 1) {
              if (nxt[1] > cur1) cur1 = nxt[1];
            } else {
              px(cur0, ry, cur1 - cur0 + 1, 1, UNIFIED_SHADOW_COL);
              cur0 = nxt[0];
              cur1 = nxt[1];
            }
          }
          px(cur0, ry, cur1 - cur0 + 1, 1, UNIFIED_SHADOW_COL);
        });
      },
    };
  }

  function drawUnifiedShadow(px, spec) {
    if (!px || !spec) return;
    const acc = createShadowAccumulator();
    const kind = spec.kind || "box";

    if (kind === "building") {
      // Полное основание 3D-здания: фасад [xLeft..xRight] на y=0 + уходящая правая 3D-стена [xRight..xRight+sideDepth]
      const xL = Math.round(spec.xLeft);
      const xR = Math.round(spec.xRight);
      const depth = Math.max(0, Math.round(spec.sideDepth || 0));
      const castY = Math.max(3, Math.min(12, Math.round((spec.height || 36) * 0.12)));
      // Тень от передней стены вплотную от y=-1..0 вниз-вправо (SE) без единого пикселя отрыва!
      acc.span(-1, xL, xR);
      for (let r = 0; r <= castY; r++) {
        const dx = Math.round(r * SUN_SLANT_X);
        acc.span(r, xL + dx, xR + dx);
      }
      // Тень от правой 3D боковой стены (идёт вдоль её нижнего края sy = -floor(d*0.5) и падает вправо-вниз SE!)
      const sideCastX = Math.round(castY * SUN_SLANT_X) + Math.max(3, Math.min(11, Math.round((spec.height || 36) * 0.14)));
      for (let d = 0; d <= depth; d++) {
        const sy = -Math.floor(d * 0.5);
        for (let r = 0; r <= castY; r++) {
          const t = r / Math.max(1, castY);
          const dx = Math.round(t * sideCastX);
          const spanW = Math.max(2, Math.round(sideCastX * 0.55));
          acc.span(sy + r, xR + d + Math.floor(dx * 0.45) - 1, xR + d + dx + Math.floor(spanW * (1 - t * 0.35)));
        }
      }
    } else if (kind === "tree") {
      // Вплотную от корней ствола (y=-1..0) -> наклонная тень ствола -> эллипс тени кроны строго вправо-вниз (SE)!
      const rootR = Math.max(3, Math.round(spec.rootR || 4));
      const rx = Math.max(5, Math.round(spec.rx || 11));
      const ry = Math.max(3, Math.round(spec.ry || 4));
      const trunkH = Math.max(8, Math.round(spec.trunkH || 16));
      const shY = Math.max(3, Math.round(trunkH * 0.28));
      const shX = Math.round(shY * SUN_SLANT_X);
      acc.oval(0, 0, rootR, 1);
      for (let r = 0; r <= shY; r++) {
        const cx = Math.round((r / shY) * shX);
        acc.span(r, cx - Math.max(2, rootR - 1), cx + Math.max(2, rootR - 1));
      }
      for (let dy = -ry; dy <= ry; dy++) {
        const span = Math.floor((rx + 1) * Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry + 0.3))));
        const skew = Math.round((dy + ry) * 0.55);
        if (span >= 0) {
          acc.span(shY + dy, shX + 2 + skew - span, shX + 2 + skew + span);
        }
      }
    } else if (kind === "oval") {
      const rx = Math.max(2, Math.round(spec.rx || 6));
      const ry = Math.max(1, Math.round(spec.ry || 2));
      const castY = Math.max(1, Math.min(9, Math.round(spec.castY != null ? spec.castY : (spec.height || 8) * 0.20)));
      const oy = spec.yBase != null ? Math.round(spec.yBase) : 0;
      const ox = spec.xOff != null ? Math.round(spec.xOff) : 0;
      for (let r = 0; r <= castY; r++) {
        const dx = Math.round(r * SUN_SLANT_X);
        acc.oval(ox + dx, oy + r, Math.max(1, rx - Math.floor(r * 0.15)), ry);
      }
      if (spec.topRx && spec.topRy) {
        const tipX = ox + Math.round(castY * SUN_SLANT_X);
        const tipY = oy + castY;
        acc.oval(tipX, tipY, spec.topRx, spec.topRy);
      }
    } else if (kind === "car") {
      // Вращающаяся вместе с кузовом тень Audi RS / маршрутки:
      // 1) Точный контур реальных колёс и днища текущего ракурса (0px просвета под каждым колесом!)
      // 2) Повёрнутый по углу машины контур базы, сдвинутый строго вправо-вниз (SE) на (+4, +2) арт-px!
      const ang = typeof spec.angle === "number" ? spec.angle : 0;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const halfL = spec.halfL || 32;
      const halfW = spec.halfW || 13;
      const foreshorten = 0.56;
      const centerY = spec.centerY != null ? spec.centerY : -6;
      const castSteps = spec.castSteps != null ? spec.castSteps : 2;

      // Если передан точный нижний контур спрайта [(x0, yBot), ...], прижимаем тень вплотную к каждому колесу и порогу!
      if (Array.isArray(spec.contour)) {
        for (let i = 0; i < spec.contour.length; i++) {
          const pt = spec.contour[i];
          const cx0 = pt[0];
          const cy0 = pt[1];
          const thick = pt[2] || 3;
          for (let t = 0; t <= castSteps; t++) {
            const sx = cx0 + Math.round(t * SUN_SLANT_X);
            const sy = cy0 + t;
            for (let ty = -thick; ty <= 0; ty++) {
              acc.span(sy + ty, sx, sx + 1);
            }
          }
        }
      } else {
        const maxR = Math.ceil(halfL + halfW) + 4;
        for (let gy = -maxR; gy <= maxR; gy++) {
          const wy = gy / foreshorten;
          let rowMin = Infinity;
          let rowMax = -Infinity;
          for (let gx = -maxR; gx <= maxR; gx++) {
            const u = gx * ca + wy * sa;
            const v = -gx * sa + wy * ca;
            const nu = Math.abs(u) / halfL;
            const nv = Math.abs(v) / halfW;
            if (nu <= 1 && nv <= 1 && (nu * nu * nu * nu + nv * nv * nv * nv) <= 1.12) {
              if (gx < rowMin) rowMin = gx;
              if (gx > rowMax) rowMax = gx;
            }
          }
          if (rowMin <= rowMax) {
            for (let t = 0; t <= castSteps; t++) {
              const dx = Math.round(t * SUN_SLANT_X);
              acc.span(centerY + gy + t, rowMin + dx, rowMax + dx);
            }
          }
        }
      }
    } else {
      // Прямоугольное основание объекта [xLeft..xRight] вплотную от y=0 со сдвигом вправо-вниз (SE)
      const xL = Math.round(spec.xLeft != null ? spec.xLeft : -6);
      const xR = Math.round(spec.xRight != null ? spec.xRight : 6);
      const yb = Math.round(spec.yBase != null ? spec.yBase : 0);
      const castY = Math.max(2, Math.min(11, Math.round((spec.height || 12) * (spec.scale || 0.22))));
      acc.span(yb - 1, xL, xR);
      for (let r = 0; r < castY; r++) {
        const dx = Math.round(r * SUN_SLANT_X);
        const shrink = Math.floor(r * 0.16);
        acc.span(yb + r, xL + dx, Math.max(xL + dx + 1, xR + dx - shrink));
      }
    }

    acc.flush(px);
  }

  function drawUnifiedShadowWorld(ctx, x, y, s, spec) {
    const px = pxHelper(ctx, x, y, s || 2);
    drawUnifiedShadow(px, spec);
  }

  // Обратная совместимость: все старые вызовы теней идут через ОДНУ общую функцию drawUnifiedShadow!
  function drawSunShadow(px, xLeft, xRight, yBase, height, opts) {
    const o = opts || {};
    drawUnifiedShadow(px, {
      kind: "box",
      xLeft,
      xRight,
      yBase: (yBase == null || yBase <= 2) ? 0 : yBase,
      height: height || 12,
      scale: o.scale || 0.22,
    });
  }

  function drawBuildingGroundShadow(px, xLeft, xRight, sideDepth, height) {
    drawUnifiedShadow(px, {
      kind: "building",
      xLeft,
      xRight,
      sideDepth: sideDepth || 10,
      height: height || 40,
    });
  }

  function drawTreeSunShadow(px, rx, ry, trunkH) {
    drawUnifiedShadow(px, {
      kind: "tree",
      rootR: 5,
      rx: rx || 11,
      ry: ry || 4,
      trunkH: trunkH || 16,
    });
  }

  // ==================== ОБЪЁМНАЯ 3D АРХИТЕКТУРА: БОКОВАЯ СТЕНА + ВЕРХНЯЯ ПЛОСКОСТЬ КРЫШИ ====================
  // Правая 3D-стена: темнее фасада, верхний и нижний края строго параллельны (-1:2),
  // высота в углу sx=0 (sy=0) в точности равна высоте фасада (yBot - yTop)!
  function draw3DSideWall(px, xRight, yTop, yBot, depth, pal, opts) {
    const o = opts || {};
    const O = pal.out || "#2d2420";
    const wall = pal.wall || "#8c6b54";
    const wallDark = pal.wallDark || shadeHex(wall, 0.82);
    const plinth = pal.plinth || "#434852";
    const winCol = pal.win || "#273b52";
    const litCol = pal.lit || "#dec06d";
    const h = Math.max(4, yBot - yTop);
    for (let sx = 0; sx < depth; sx++) {
      const sy = -Math.floor(sx * 0.5);
      const isBackEdge = sx === depth - 1;
      const isCorner = sx === 0;
      const col = isBackEdge || isCorner ? O : (sx > depth * 0.58 ? wallDark : wall);
      px(xRight + sx, yTop + sy, 1, h + 1, col);
      if (!isBackEdge && !isCorner && o.plinthH) {
        px(xRight + sx, yBot - o.plinthH + sy, 1, o.plinthH, plinth);
      }
      px(xRight + sx, yTop + sy, 1, 1, O);
      px(xRight + sx, yBot + sy, 1, 1, O);
    }
    if (o.floors && o.floors > 0 && depth >= 8) {
      const floorStep = Math.max(7, Math.floor((h - 10) / o.floors));
      for (let fl = 0; fl < o.floors; fl++) {
        const fyBase = yTop + 4 + fl * floorStep;
        if (fyBase + 5 >= yBot - 4) continue;
        for (let sx = 3; sx <= Math.min(depth - 4, 9); sx += 4) {
          const sy = -Math.floor(sx * 0.5);
          const lit = ((fl * 3 + sx) % 4 === 0);
          px(xRight + sx, fyBase + sy, 2, 4, O);
          px(xRight + sx, fyBase + sy + 1, 2, 2, lit ? litCol : winCol);
        }
      }
    }
  }

  // Настоящая 3D ПЛОСКАЯ КРЫША С БОРТИКОМ (параллелограмм верхней плоскости накрывает И фасад [xLeft..xRight], И весь бок [xRight..xRight+depth]!)
  function draw3DFlatRoof(px, xLeft, xRight, yTop, depth, pal, opts) {
    const o = opts || {};
    const O = pal.out || "#2d2420";
    const paraFront = o.winter ? "#e6f0fc" : (pal.parapet || "#dfd7c5");
    const paraHi = o.winter ? "#ffffff" : shadeHex(paraFront, 1.12);
    const paraSide = o.winter ? "#b7cbe3" : (pal.parapetSide || shadeHex(paraFront, 0.74));
    const deck = o.winter ? "#d3e3f7" : (pal.deck || "#636a78");
    const deckDark = o.winter ? "#b5cae3" : shadeHex(deck, 0.84);
    const paraH = o.paraH || 3;
    const dMax = Math.max(4, Math.round(depth || 10));
    const w = Math.max(4, xRight - xLeft);
    const yRoof = yTop - paraH;

    // 1. Верхняя плоскость крыши (косоугольный параллелограмм от z=dMax до z=0) с каменным бортиком по всем 4 сторонам!
    for (let sx = dMax - 1; sx >= 0; sx--) {
      const sy = -Math.floor(sx * 0.5);
      const rx = xLeft + sx;
      const ry = yRoof + sy;
      if (sx >= dMax - 2) {
        // Дальний (северный) бортик крыши + контур
        px(rx, ry, w + 1, 1, sx === dMax - 1 ? O : paraFront);
      } else if (sx === 0) {
        // Передний край верхней площадки
        px(rx, ry, w + 1, 1, paraHi);
        px(rx, ry, 1, 1, O);
        px(rx + w, ry, 1, 1, O);
      } else {
        // Внутренняя плоскость кровли (рубероид/бетон или снег зимой) + левый и правый бортики!
        px(rx, ry, w + 1, 1, sx >= dMax - 4 ? deckDark : deck);
        px(rx, ry, 1, 1, O);
        px(rx + 1, ry, 2, 1, paraFront);
        px(rx + w - 2, ry, 2, 1, paraSide);
        px(rx + w, ry, 1, 1, O);
      }
    }

    // Аккуратные вентиляционные люки на верхней плоскости широких крыш
    if (w >= 34 && dMax >= 10 && !o.noVents) {
      const vx = xLeft + Math.round(w * 0.28) + Math.round(dMax * 0.5);
      const vy = yRoof - Math.floor(dMax * 0.25) - 2;
      px(vx, vy, 6, 3, O);
      px(vx + 1, vy + 1, 4, 1, o.winter ? "#f5faff" : "#9aa2b0");
    }

    // 2. Передняя вертикальная грань парапета крыши над фасадом
    px(xLeft, yRoof, w + 1, paraH + 1, O);
    px(xLeft + 1, yRoof + 1, w - 1, Math.max(1, paraH - 1), paraFront);
    px(xLeft + 1, yRoof + 1, w - 1, 1, paraHi);

    // 3. Боковая 3D-грань парапета крыши над правой стеной (стыкуется с углом фасада 1-в-1 без ступеньки!)
    for (let sx = 0; sx < dMax; sx++) {
      const sy = -Math.floor(sx * 0.5);
      const isEdge = sx === 0 || sx === dMax - 1;
      px(xRight + sx, yRoof + sy, 1, paraH + 1, isEdge ? O : paraSide);
      px(xRight + sx, yRoof + sy, 1, 1, O);
      px(xRight + sx, yTop + sy, 1, 1, O);
    }
  }

  // Настоящая 3D СКАТНАЯ ЧЕРЕПИЧНАЯ КРЫША (передний скат + темнее треугольный боковой 3D-скат вальмы, точно сходящийся к заднему карнизу без «плавника»!)
  function draw3DPitchedRoof(px, xLeft, xRight, yTop, depth, roofH, rPal, opts) {
    const o = opts || {};
    const p = rPal || { out: "#45151e", dark: "#7a2331", mid: "#a83445", light: "#cc4b5b", hi: "#e3707e", ridge: "#5e1a25" };
    const winter = !!o.winter;
    const O = p.out || "#38181c";
    const dMax = Math.max(0, Math.round(depth == null ? 10 : depth));
    const rh = Math.max(6, Math.round(roofH || 14));
    const over = o.overhang != null ? o.overhang : 1;
    const fL = xLeft - over;
    const fR = xRight;
    const eaveFrontY = yTop + 1;
    const peakSx = dMax > 1 ? Math.max(2, Math.round(dMax * 0.45)) : 0;
    const ridgeY = eaveFrontY - rh - Math.floor(peakSx * 0.35);
    const ridgeRightX = fR + peakSx;
    const ridgeLeftX = fL + Math.max(2, Math.round(peakSx * 0.65) + 2);

    // 1. Правый боковой 3D-скат вальмы: треугольник (FR -> RR -> BR), темнее переднего ската,
    // от конька RR плавно спускается ВНИЗ-ВПРАВО ровно к заднему углу боковой 3D-стены BR!
    if (dMax > 1 && !o.noSideHip) {
      const sideBaseCol = winter ? "#b8cde6" : p.dark;
      const sideShadeCol = winter ? "#9cb5d4" : (p.ridge || shadeHex(p.dark, 0.80));
      const backEaveY = eaveFrontY - Math.floor((dMax - 1) * 0.5);
      for (let sx = 0; sx < dMax; sx++) {
        const eaveY = eaveFrontY - Math.floor(sx * 0.5);
        let topY;
        if (sx <= peakSx) {
          const tUp = sx / Math.max(1, peakSx);
          topY = Math.round(eaveFrontY + (ridgeY - eaveFrontY) * tUp);
        } else {
          const tDown = (sx - peakSx) / Math.max(1, (dMax - 1) - peakSx);
          topY = Math.round(ridgeY + (backEaveY - ridgeY) * tDown);
        }
        topY = Math.min(topY, eaveY - 1);
        const colH = Math.max(2, eaveY - topY + 1);
        const isOuter = sx === dMax - 1;
        px(fR + sx, topY, 1, colH, isOuter ? O : (sx > peakSx ? sideShadeCol : sideBaseCol));
        px(fR + sx, topY, 1, 1, O);
        px(fR + sx, eaveY, 1, 1, O);
        if (!isOuter && !winter && colH > 5) {
          for (let ry = topY + 3; ry < eaveY - 1; ry += 4) {
            px(fR + sx, ry, 1, 1, O);
          }
        }
      }
    }

    // 2. Передний освещённый скат крыши: трапеция (FL -> FR -> RR -> RL) с чёткой черепицей и ребром стыка с боковым 3D-скатом!
    const totalRows = Math.max(4, eaveFrontY - ridgeY);
    for (let row = 0; row <= totalRows; row++) {
      const t = row / totalRows;
      const ry = eaveFrontY - row;
      const curL = Math.round(fL + (ridgeLeftX - fL) * t);
      const curR = Math.round(fR + (ridgeRightX - fR) * t);
      const spanW = Math.max(3, curR - curL + 1);
      const isBottom = row === 0;
      const isTop = row >= totalRows - 1;

      if (isBottom || isTop) {
        px(curL, ry, spanW, 1, O);
      } else if (winter) {
        const snowCol = row >= totalRows - 3 ? "#ffffff" : (row % 4 === 0 ? "#c8daf0" : "#eaf3fc");
        px(curL, ry, spanW, 1, O);
        px(curL + 1, ry, Math.max(1, spanW - 2), 1, snowCol);
      } else {
        const isShingleLine = (row % 4) === 0;
        const baseCol = row >= totalRows - 2 ? p.hi : (isShingleLine ? p.dark : (row > totalRows * 0.55 ? p.light : p.mid));
        px(curL, ry, spanW, 1, O);
        px(curL + 1, ry, Math.max(1, spanW - 2), 1, baseCol);
        if (!isShingleLine && spanW > 8) {
          const tabOff = ((row >> 2) & 1) * 3;
          for (let cx = curL + 3 + tabOff; cx < curR - 2; cx += 6) {
            px(cx, ry, 1, 1, p.dark);
            if (cx - 2 > curL) px(cx - 2, ry, 2, 1, row > totalRows * 0.5 ? p.hi : p.light);
          }
        }
      }
      // Тёмное диагональное ребро стыка переднего ската и боковой 3D-вальмы
      px(curR, ry, 1, 1, O);
    }
  }

  // Живые корни и пучки травы / клевера / снега вокруг основания ствола дерева (0 эффекта «наклейки»!)
  function drawTreeBaseGrass(px, season, seedX) {
    const s = season || "summer";
    const flip = ((Math.round(seedX || 0) >> 3) & 1) === 1 ? -1 : 1;
    if (s === "winter") {
      px(-6, 0, 12, 2, "#b8cce3");
      px(-5, -1, 10, 2, "#e8f2fc");
      px(-3, -1, 6, 1, "#ffffff");
      return;
    }
    const gDark = s === "autumn" ? "#6e4214" : (s === "spring" ? "#467d22" : "#163d16");
    const gMid = s === "autumn" ? "#b86b1e" : (s === "spring" ? "#6eb835" : "#256624");
    const gHi = s === "autumn" ? "#edb43a" : (s === "spring" ? "#aae65c" : "#4ca33e");
    // Травинки и кустики у самых корней перекрывают нижний срез ствола!
    px(-6, 0, 3, 2, gDark);
    px(-5, -1, 2, 2, gMid);
    px(-6, -2, 1, 2, gHi);
    px(-1, 0, 3, 2, gDark);
    px(0, -1, 2, 2, gMid);
    px(0, -2, 1, 1, gHi);
    px(4, 0, 3, 2, gDark);
    px(4, -1, 2, 2, gMid);
    px(5, -2, 1, 2, gHi);
    if (s === "spring" || s === "summer") {
      px(3 * flip, 0, 1, 1, s === "spring" ? "#ff9ec4" : "#ffe066");
    }
  }

  function drawPixelDitherHalo(px, cx, cy, rx, ry, colInner, colOuter) {
    for (let dy = -ry; dy <= ry; dy += 2) {
      const span = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry + 0.25))));
      for (let dx = -span; dx <= span; dx += 2) {
        const d = Math.hypot(dx / rx, dy / ry);
        if (d < 0.55) {
          px(cx + dx, cy + dy, 2, 2, colInner);
        } else if (d < 0.98 && ((dx + dy) & 2) === 0) {
          px(cx + dx, cy + dy, 1, 1, colOuter);
        }
      }
    }
  }

  /* ==================== 16-БИТНАЯ ПРИРОДА В СТИЛЕ STARDEW VALLEY ==================== */
  function drawPineTree(ctx, x, y, s, season) {
    const palettes = {
      winter: { out: "#1e323d", trunkOut: "#362018", trunk: "#66402b", trunkHi: "#8a5a3c", deep: "#1c453c", mid: "#2a6354", light: "#42856f", hi: "#5ea38a", snow: "#e6f0fc", snowHi: "#ffffff", snowSh: "#b7cee8" },
      spring: { out: "#2a4a24", trunkOut: "#3b2316", trunk: "#754c32", trunkHi: "#9c6c4a", deep: "#3f7d3a", mid: "#63b04a", light: "#96db68", hi: "#cbf28a", snow: "#ffb3cc", snowHi: "#ffe6f0", snowSh: "#de85a6" },
      summer: { out: "#112b16", trunkOut: "#382115", trunk: "#663e26", trunkHi: "#8a5838", deep: "#144222", mid: "#206130", light: "#388c40", hi: "#62b554", snow: null, snowHi: null, snowSh: null },
      autumn: { out: "#3d1e14", trunkOut: "#361e14", trunk: "#633c26", trunkHi: "#855436", deep: "#853118", mid: "#bd5324", light: "#e38c30", hi: "#f7be4a", snow: "#f5c84c", snowHi: "#ffe885", snowSh: "#cc972b" },
    };
    const p = palettes[season] || palettes.winter;
    const px = pxHelper(ctx, x, y, s);

    // Единая тень дерева вплотную от корней (солнце NW -> тень строго SE!)
    drawUnifiedShadow(px, { kind: "tree", rootR: 5, rx: 12, ry: 4, trunkH: 16 });

    // Ствол с расходящимися корнями и пучками травы/снега у земли
    px(-4, -5, 8, 6, p.trunkOut);
    px(-6, -1, 12, 2, p.trunkOut);
    px(-7, 0, 3, 2, p.trunkOut);
    px(4, 0, 3, 2, p.trunkOut);
    px(-3, -5, 6, 5, p.trunk);
    px(-5, -1, 10, 2, p.trunk);
    px(-6, 0, 2, 1, p.trunk);
    px(4, 0, 2, 1, p.trunk);
    px(-2, -4, 2, 5, p.trunkHi);
    drawTreeBaseGrass(px, season || "winter", x);

    // 5 пышных ярусов еловых лап с тёплой подсветкой сверху-слева
    const tiers = [
      { ty: -4, hw: 14, h: 7 },
      { ty: -10, hw: 12, h: 7 },
      { ty: -16, hw: 10, h: 7 },
      { ty: -22, hw: 7, h: 6 },
      { ty: -27, hw: 4, h: 5 },
    ];
    tiers.forEach((tr) => {
      for (let row = 0; row < tr.h; row++) {
        const w = Math.max(1, tr.hw - Math.floor((row * tr.hw) / (tr.h + 1)));
        const ry = tr.ty - row;
        px(-w - 1, ry, w * 2 + 2, 1, p.out);
        px(-w, ry, w * 2, 1, row < 2 ? p.deep : row < 4 ? p.mid : p.light);
        // Свет сверху-слева
        if (row >= 2 && w > 2) px(-w + 1, ry, Math.max(1, Math.floor(w * 0.7)), 1, row >= 4 ? p.hi : p.light);
      }
      // Органичные свисающие зубцы лап
      px(-tr.hw + 1, tr.ty + 1, 3, 1, p.out);
      px(-tr.hw + 2, tr.ty, 2, 1, p.deep);
      px(tr.hw - 4, tr.ty + 1, 3, 1, p.out);
      px(tr.hw - 3, tr.ty, 2, 1, p.deep);
      px(-Math.floor(tr.hw / 2), tr.ty + 1, 3, 1, p.deep);
      px(Math.floor(tr.hw / 2) - 2, tr.ty + 1, 3, 1, p.deep);
      // Кластеры иголок
      px(-tr.hw + 3, tr.ty - 2, 3, 2, p.hi);
      px(1, tr.ty - 3, 2, 2, p.light);
      if (p.snow) {
        const sw = Math.max(2, Math.floor(tr.hw * 0.72));
        px(-tr.hw + 1, tr.ty - tr.h + 2, sw, 2, p.snowSh);
        px(-tr.hw + 2, tr.ty - tr.h + 1, sw - 1, 1, p.snow);
        px(-tr.hw + 3, tr.ty - tr.h + 1, Math.max(1, sw - 3), 1, p.snowHi);
        px(tr.hw - sw, tr.ty - tr.h + 2, sw - 1, 2, p.snowSh);
        px(tr.hw - sw + 1, tr.ty - tr.h + 1, Math.max(1, sw - 2), 1, p.snow);
      }
    });
    px(-1, -33, 2, 2, p.out);
    px(-1, -32, 2, 2, p.hi);
    if (p.snowHi) px(-1, -33, 2, 1, p.snowHi);
  }

  function drawBirchTree(ctx, x, y, s, t, season) {
    // 16-битная марийская берёза в стиле Stardew Valley для всех 4 времён года!
    const st = season || "winter";
    const px = pxHelper(ctx, x, y, s);
    const sway = Math.round(Math.sin((t || 0) * 1.5 + x * 0.03) * 0.5);

    const palettes = {
      winter: { out: "#374d6e", deep: "#6381ab", mid: "#94b4db", light: "#d6e8fb", hi: "#ffffff", twig: "#8faed4" },
      spring: { out: "#3b5e22", deep: "#68b038", mid: "#94db52", light: "#c7f279", hi: "#ebffad", twig: "#94db52" },
      summer: { out: "#133318", deep: "#1d5724", mid: "#2f8234", light: "#52ab48", hi: "#85d164", twig: "#2f8234" },
      autumn: { out: "#543514", deep: "#b5741f", mid: "#e3a62b", light: "#f7cf48", hi: "#fff08c", twig: "#e3a62b" },
    };
    const cp = palettes[st] || palettes.winter;

    drawUnifiedShadow(px, { kind: "tree", rootR: 5, rx: 11, ry: 4, trunkH: 18 });

    // Стройный белый берёзовый ствол с живыми расходящимися корнями и травой вокруг основания!
    px(-3, -18, 6, 19, "#303847");
    px(-5, -2, 10, 3, "#303847");
    px(-7, -1, 4, 2, "#303847");
    px(3, -1, 4, 2, "#303847");
    px(-2, -18, 4, 18, "#f0f3f7");
    px(-4, -2, 8, 2, "#d8e0eb");
    px(-6, -1, 3, 1, "#c4cedb");
    px(3, -1, 3, 1, "#aeb9c9");
    px(1, -18, 1, 18, "#c4d0e0");
    // Тёмный комлевой узор у корней берёзы + чечевички коры
    px(-3, -2, 2, 2, "#464e5e");
    px(1, -1, 2, 2, "#333947");
    px(-2, -15, 2, 1, "#333947");
    px(0, -11, 2, 1, "#333947");
    px(-2, -7, 3, 1, "#333947");
    px(0, -4, 2, 1, "#333947");
    drawTreeBaseGrass(px, st, x);

    // Веточки
    px(-6 + sway, -21, 4, 1, "#455269");
    px(3 + sway, -22, 4, 1, "#455269");

    // Пышная берёзовая крона с мягким цветным контуром (4 оттенка)
    const puffs = [
      { cx: -9 + sway, cy: -22, rx: 5, ry: 4 },
      { cx: 9 + sway, cy: -22, rx: 5, ry: 4 },
      { cx: -6 + sway, cy: -28, rx: 6, ry: 5 },
      { cx: 6 + sway, cy: -28, rx: 6, ry: 5 },
      { cx: 0 + sway, cy: -32, rx: 7, ry: 5 },
      { cx: 0 + sway, cy: -24, rx: 9, ry: 5 },
    ];
    puffs.forEach((pf) => drawPixelOval(px, pf.cx, pf.cy, pf.rx + 1, pf.ry + 1, cp.out));
    puffs.forEach((pf) => drawPixelOval(px, pf.cx, pf.cy + 1, pf.rx, pf.ry - 1, cp.deep));
    puffs.forEach((pf) => drawPixelOval(px, pf.cx, pf.cy, pf.rx - 1, pf.ry - 1, cp.mid));
    puffs.forEach((pf) => drawPixelOval(px, pf.cx - 1, pf.cy - 2, Math.max(2, pf.rx - 2), Math.max(1, pf.ry - 2), cp.light));
    px(-7 + sway, -30, 3, 2, cp.hi);
    px(-2 + sway, -34, 5, 2, cp.hi);
    px(4 + sway, -29, 3, 1, cp.hi);
    px(-10 + sway, -24, 2, 1, cp.hi);
    // Свисающие плакучие веточки берёзы
    px(-12 + sway, -18, 1, 4, cp.twig);
    px(-7 + sway, -17, 1, 4, cp.light);
    px(7 + sway, -17, 1, 4, cp.light);
    px(11 + sway, -18, 1, 4, cp.twig);
  }

  function drawCottage(ctx, x, y, s, winter) {
    const px = pxHelper(ctx, x, y, s);
    px(-14, -14, 28, 16, "#5a4235");
    px(-14, -14, 28, 2, "#3f2c22");
    px(-17, -18, 34, 4, "#3b2429");
    px(-14, -22, 28, 4, "#4b2d34");
    px(-10, -25, 20, 3, "#5a373f");
    if (winter) {
      px(-17, -19, 34, 2, "#eef4ff");
      px(-14, -23, 28, 2, "#dce8ff");
      px(-10, -26, 20, 2, "#eef4ff");
    }
    px(6, -28, 4, 6, "#6f5650");
    if (winter) px(6, -29, 4, 2, "#eef4ff");
    px(-3, -7, 6, 9, "#36221b");
    px(1, -3, 1, 1, "#f2c54b");
    px(-11, -10, 5, 5, "#2b1d17");
    px(-10, -9, 3, 3, "#ffd966");
    px(6, -10, 5, 5, "#2b1d17");
    px(7, -9, 3, 3, "#ffd966");
  }

  function drawStreetlamp(ctx, x, y, s, flicker) {
    const px = pxHelper(ctx, x, y, s);
    const isLit = flicker !== false && (flicker === undefined || flicker >= 0);
    const bright = (flicker || 0) > 0.45;
    if (isLit) {
      // Пиксельный дизеринг тёплого света (0 размытых градиентов!)
      drawPixelDitherHalo(
        px, 0, -24, 15, 13,
        bright ? "rgba(255, 226, 132, 0.24)" : "rgba(255, 220, 120, 0.18)",
        "rgba(255, 204, 96, 0.22)"
      );
      drawPixelDitherHalo(
        px, 0, 2, 13, 5,
        "rgba(255, 224, 135, 0.22)",
        "rgba(255, 210, 110, 0.18)"
      );
    }
    // Направленная тень столба фонаря строго вправо-вниз (SE)
    drawSunShadow(px, -2, 2, 1, 24, { scale: 0.28, slant: 1.65 });
    // Основание + кованый столб
    px(-3, 0, 6, 2, "#141822");
    px(-2, -2, 4, 3, "#232a3b");
    px(-1, -24, 2, 23, "#1a202e");
    px(0, -23, 1, 21, "#354059"); // ребро света
    // Фонарный плафон + кованый завиток
    px(-3, -22, 6, 1, "#141822");
    px(-3, -27, 6, 5, "#141822");
    px(-2, -26, 4, 4, isLit ? "#ffdc75" : "#4b5568");
    px(-1, -25, 2, 2, isLit ? "#fff9db" : "#6f7d94");
    px(-4, -28, 8, 2, "#1f2536");
    px(-3, -29, 6, 1, "#eef6ff");
    px(-2, -30, 4, 1, "#ffffff");
    px(3, -26, 1, 2, "#c2e4ff"); // сосулька!
  }

  function drawBrickNeighbor(ctx, x, y, s) {
    // Настоящее 16-битное краснокирпичное здание с текстурой кирпичей, снегом, сосульками и трубой!
    const px = pxHelper(ctx, x, y, s);
    drawBuildingGroundShadow(px, -26, 26, 0, 32);

    // Контур и кирпичная кладка
    px(-26, -30, 52, 31, "#1f2538");
    px(-25, -29, 50, 29, "#8a3a2e");
    px(-25, -29, 50, 2, "#a34a3c");
    px(-25, -3, 50, 3, "#494d59"); // цоколь
    // Текстура отдельных кирпичиков (шахматная кладка!)
    for (let by = -27; by <= -5; by += 3) {
      const off = ((by + 30) % 6 === 0) ? 0 : 2;
      for (let bx = -24 + off; bx < 24; bx += 5) {
        px(bx, by, 3, 2, ((bx + by) % 4 === 0) ? "#9e4638" : "#783026");
      }
    }

    // Двускатная заснеженная крыша + фронтон + труба
    px(12, -41, 6, 9, "#1f2538");
    px(13, -40, 4, 8, "#703229");
    px(12, -42, 6, 2, "#eef6ff");
    // Пышный дымок из трубы
    px(15, -45, 2, 2, "rgba(235, 244, 255, 0.7)");
    px(17, -48, 3, 2, "rgba(235, 244, 255, 0.45)");

    px(-28, -32, 56, 4, "#2c303d");
    px(-28, -34, 56, 3, "#ddeafa");
    px(-26, -35, 52, 2, "#f7fbff");
    // Сосульки вдоль карниза
    [-22, -13, -4, 7, 19].forEach((ix, i) => {
      px(ix, -29, 1, 2 + (i % 2), "#cbe8ff");
    });

    // Центральный фронтон
    px(-11, -38, 22, 7, "#1f2538");
    px(-10, -37, 20, 6, "#8a3a2e");
    px(-12, -39, 24, 2, "#eef6ff");
    px(-9, -40, 18, 2, "#ffffff");
    px(-2, -35, 4, 3, "#ffd97d"); // чердачное окошко

    // Детализированные тёплые окна с рамами, подоконниками и снежком!
    [-20, -9, 2, 13].forEach((wx, i) => {
      // 2 этаж
      px(wx, -24, 7, 8, "#1b202e");
      px(wx + 1, -23, 5, 6, i % 2 === 0 ? "#ffd97d" : "#44688f");
      px(wx + 1, -23, 2, 3, i % 2 === 0 ? "#fff6c7" : "#7cb0de");
      px(wx + 3, -23, 1, 6, "#dfe6f0"); // переплёт рамы
      px(wx + 1, -20, 5, 1, "#dfe6f0");
      px(wx - 1, -16, 9, 1, "#eef5ff"); // снег на подоконнике!
      // 1 этаж
      px(wx, -13, 7, 8, "#1b202e");
      px(wx + 1, -12, 5, 6, i === 2 ? "#44688f" : "#ffe082");
      px(wx + 1, -12, 2, 3, i === 2 ? "#7cb0de" : "#fff7cc");
      px(wx + 3, -12, 1, 6, "#dfe6f0");
      px(wx + 1, -9, 5, 1, "#dfe6f0");
      px(wx - 1, -5, 9, 1, "#eef5ff");
    });

    // Органичный сугроб у основания
    px(-27, -1, 54, 3, "#d6e6fa");
    px(-25, -2, 18, 2, "#eef6ff");
    px(5, -2, 20, 2, "#eef6ff");
  }

  // Stage 2 world art. Fixed native raster: one art pixel is two world units,
  // independent of a legacy fixture's scale (which still owns its collider).
  const nanoPaths = {
    stop: "media/sprites/nano/bus_stop_unified.png",
    bench: "media/sprites/nano/bench_unified.png",
    easel: "media/sprites/nano/photo_stand_unified.png",
    lamp: "media/sprites/nano/lamp_unified.png",
    bed: "media/sprites/nano/flower_bed_unified.png",
    normal_closed: "media/sprites/nano/chest_normal_closed.png",
    normal_open: "media/sprites/nano/chest_normal_open.png",
    spring_closed: "media/sprites/nano/chest_boss_spring_closed.png",
    spring_open: "media/sprites/nano/chest_boss_spring_open.png",
    autumn_closed: "media/sprites/nano/chest_boss_autumn_closed.png",
    autumn_open: "media/sprites/nano/chest_boss_autumn_open.png",
    winter_closed: "media/sprites/nano/chest_boss_winter_closed.png",
    winter_open: "media/sprites/nano/chest_boss_winter_open.png",
  };
  const nanoImages = new Map(), nanoShadows = new Map();
  let nanoLoading;
  function preloadNano() {
    // Publish each decoded sprite independently. A failed asset never blocks
    // startup or other fixtures; their old procedural renderers remain usable.
    return nanoLoading ||= Promise.all(Object.entries(nanoPaths).map(async ([key, path]) => {
      const img = new Image();
      const loaded = new Promise((ok, fail) => { img.onload = ok; img.onerror = fail; });
      img.decoding = "async";
      img.src = path;
      try {
        await loaded;
        if (typeof img.decode === "function") {
          try { await img.decode(); }
          catch (err) { if (!img.complete || !img.naturalWidth) throw err; }
        }
        nanoImages.set(key, img);
      } catch (_) { /* Missing/offline image: keep the original drawing. */ }
    }));
  }

  // Shadows are tiny native-resolution stamps, generated once per used pose.
  // Never mirror a painted SE shadow: it still falls SE on the return trip.
  function nanoShadow(key, img, flip) {
    const id = key + (flip ? "-left" : "");
    if (nanoShadows.has(id)) return nanoShadows.get(id);
    const w=img.naturalWidth, h=img.naturalHeight, stamp=document.createElement("canvas");
    stamp.width=w+16; stamp.height=h+12;
    const g=stamp.getContext("2d", {willReadFrequently:true});
    g.imageSmoothingEnabled=false;
    const box=(xLeft,xRight,yBase,height,scale)=>({kind:"box",xLeft,xRight,yBase,height,scale});
    let spec;
    switch(key) {
      case "stop":  spec=box(3,54,38,34,.18); break;
      case "bench": spec=box(3,32,19,19,.23); break;
      case "easel": spec=box(2,25,35,28,.25); break;
      case "lamp":  spec={kind:"oval",xOff:8,yBase:35,rx:3,ry:1,castY:7,topRx:5,topRy:2}; break;
      // Same v150 cast (-13..12, base +3), touching the front board.
      case "bed":   spec=box(3,28,20,12,.45); break;
      case "normal_closed": case "normal_open": spec=box(4,27,27,18,.30); break;
      default: {
        // Wheels, isometric chest feet and broken chains do not lie on one
        // horizontal row. Project their actual lower contour, not a floating box.
        g.drawImage(img,0,0);
        try {
          const rgba=g.getImageData(0,0,w,h).data, contour=[];
          for (let x=0;x<w;x++) {
            for(let y=h-1;y>=Math.floor(h*.55);y--) {
              if(rgba[(y*w+x)*4+3]>214){contour.push([flip?w-1-x:x,y,1]);break;}
            }
          }
          spec={kind:"car",contour,castSteps:key==="bus"?5:4};
        } catch (_) { spec=box(4,w-5,h-1,24,.2); } // file:// without pixel readback
        g.clearRect(0,0,stamp.width,stamp.height);
      }
    }
    drawUnifiedShadow((x,y,rw,rh,color)=>{g.fillStyle=color;g.fillRect(x,y,rw,rh);},spec);
    nanoShadows.set(id,stamp);
    return stamp;
  }

  // under/over callbacks paint in SOURCE pixels; masks, thumbnails, the bus
  // doors and passengers therefore use the same snap as the image itself.
  function nanoSprite(ctx,key,x,y,under=null,over=null,flip=false) {
    const img=nanoImages.get(key);
    if(!img) return false;
    const w=img.naturalWidth, h=img.naturalHeight;
    const ox=key==="bus"?53:w/2, oy=key==="bus"?43:key==="stop"?39:key==="bed"?17:h;
    ctx.save();
    ctx.imageSmoothingEnabled=false;
    ctx.translate(2*Math.round(x/2),2*Math.round(y/2));
    ctx.scale(2,2);
    ctx.drawImage(nanoShadow(key,img,flip),flip?ox-w:-ox,-oy);
    if(flip) ctx.scale(-1,1);
    ctx.translate(-ox,-oy);
    if(under) under(ctx,img);
    ctx.drawImage(img,0,0);
    if(over) over(ctx,img);
    ctx.restore();
    return true;
  }

  function nanoLamp(ctx,x,y,lit) {
    return nanoSprite(ctx,"lamp",x,y,null,lit ? null : c=>{
      // October's unlit quest lamps must not glow before the player lights them.
      c.fillStyle="#615c59";c.fillRect(5,6,1,1);c.fillRect(7,6,2,1);
      c.fillStyle="#74767a";c.fillRect(6,7,3,2);
      c.fillStyle="#888d8b";c.fillRect(7,7,2,1);
      c.fillStyle="#514f52";c.fillRect(9,8,1,1);
    });
  }

  function nanoChest(ctx,x,y,theme,open,ready,t,calm) {
    const family=theme ? theme.family : "normal", key=family+(open?"_open":"_closed");
    if(!nanoImages.has(key)) return false;
    const phase=calm ? .5 : .5+.5*Math.sin(t*2.7+x*.012);
    const halo=theme ? c=>{
      // A low, sparse, two-tone corona. The seal remains readable even with
      // reduced motion, and the glowing interior stays visible after the win.
      c.save(); c.globalAlpha *= (open ? .09 : .12)+.07*phase; c.fillStyle=theme.gem;
      for(let row=-13;row<=13;row++){
        const span=Math.round(20*Math.sqrt(Math.max(0,1-row*row/180)));
        c.fillRect(18-span,16+row,2*span+1,1);
      }
      c.restore();
    } : null;
    return nanoSprite(ctx,key,x,y,halo,c=>{
      if(!theme && !ready) return;
      const glint=(xx,yy,col)=>{c.fillStyle=col;c.fillRect(xx,yy,1,1);};
      if(theme) {
        const rise=calm?1:Math.round(phase*3);
        glint(-1,15-rise,theme.light);glint(33,8+rise,theme.gem);
        glint(7,2-rise,theme.light);
        if(open && phase>.55) glint(18,13,theme.light);
      } else if(phase>.58) {
        const yy=open?3:7;
        glint(8,yy,"#fff0b5");
        if(phase>.9){glint(7,yy,"#e6c678");glint(8,yy-1,"#e6c678");}
      }
    });
  }


  const nanoWorld = Object.freeze({
    preload: preloadNano,
    image: key => nanoImages.get(key),
    draw: nanoSprite,
    lamp: nanoLamp,
    chest: nanoChest,
  });

  function drawBusStopFallback(ctx, x, y, s, t, opts) {
    const isWinter = !(opts && opts.winter === false);
    const px = pxHelper(ctx, x, y, s);
    drawBuildingGroundShadow(px, -24, 14, 7, 24);
    draw3DSideWall(px, 14, -21, 0, 7, {
      out: "#151924", wall: "#3c5e80", wallDark: "#2c4661", plinth: "#202636",
    }, { plinthH: 3, winter: isWinter });
    draw3DFlatRoof(px, -25, 14, -21, 7, {
      out: "#151924", parapet: "#2c549c", parapetSide: "#1d396e", deck: "#365f9c",
    }, { paraH: 3, winter: isWinter, noVents: true });

    // Задняя стеклянная стенка павильона
    px(-24, -21, 38, 21, "#151924");
    px(-22, -19, 34, 17, "#4d769e");
    px(-21, -18, 15, 15, "#7eb1db");
    px(-20, -17, 4, 13, "#a8d2f2"); // блик стекла
    px(-4, -18, 15, 15, "#5d8ab5");
    // Рама стекла
    px(-6, -19, 2, 17, "#222838");

    // Подсвеченное расписание №30
    px(-18, -14, 10, 8, "#1c2233");
    px(-17, -13, 8, 6, "#ffea99");
    px(-16, -11, 6, 1, "#2a3040");
    px(-16, -9, 5, 1, "#2a3040");

    // Сосульки вдоль карниза павильона только зимой
    if (isWinter) {
      [-23, -14, -4, 6, 12].forEach((ix, i) => {
        px(ix, -20, 1, 2 + (i % 2), "#c8e7ff");
      });
    }

    // Стойки + деревянная скамейка со снежком по краям
    px(-24, -20, 2, 21, "#252c3d");
    px(12, -20, 2, 21, "#252c3d");
    px(-18, -6, 26, 3, "#1a1410");
    px(-17, -5, 24, 2, "#b57c45");
    px(-17, -5, 24, 1, "#dba369");
    px(-15, -3, 2, 4, "#252c3d");
    px(3, -3, 2, 4, "#252c3d");
    // Урна
    px(16, -7, 5, 8, "#151924");
    px(17, -6, 3, 6, "#454e63");
    px(17, -7, 3, 1, "#eef6ff");

    // Столб со знаком «30»
    px(23, -26, 3, 27, "#151924");
    px(24, -26, 1, 26, "#7b869e");
    px(19, -33, 11, 9, "#141824");
    px(20, -32, 9, 7, "#2464c9");
    px(21, -31, 7, 5, "#ffe066");
    // Пиксельные цифры «30» прямо на знаке!
    px(22, -30, 2, 1, "#141824"); px(23, -29, 1, 1, "#141824"); px(22, -28, 2, 1, "#141824");
    px(25, -30, 2, 3, "#141824"); px(26, -29, 1, 1, "#ffe066");
    px(20, -34, 9, 1, "#ffffff");
    if (Math.sin((t || 0) * 4) > 0) px(24, -35, 1, 1, "#fff6c2");
  }

  function drawBusStop(ctx, x, y, s, label, t, opts) {
    if (!nanoSprite(ctx,"stop",x,y)) drawBusStopFallback(ctx,x,y,s,t,opts);
    if (label) {
      ctx.save();
      ctx.font = '16px "MinecraftPixel", monospace';
      ctx.textAlign = "center";
      const tw = ctx.measureText(label).width + 12;
      const bx = Math.round(x - tw / 2);
      const by = Math.round(y - 42 * s);
      ctx.fillStyle = "rgba(16, 22, 38, 0.94)";
      ctx.fillRect(bx, by, tw, 18);
      ctx.strokeStyle = "#ffe07d";
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, by, tw, 18);
      ctx.fillStyle = "#fff8e8";
      ctx.fillText(label, Math.round(x), by + 13);
      ctx.restore();
    }
  }

  function drawCar(ctx, x, y, s, color, facingLeft) {
    const wPx = pxHelper(ctx, Math.round(x), Math.round(y), s);
    drawUnifiedShadow(wPx, { kind: "box", xLeft: -17, xRight: 16, yBase: 0, height: 14, scale: 0.24 });
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    if (facingLeft) ctx.scale(-1, 1);
    const px = pxHelper(ctx, 0, 0, s);
    const baseCol = color || "#3d4d66";
    const OB = shadeHex(baseCol, 0.34);
    const OT = "#1c2336";
    const bodySh = shadeHex(baseCol, 0.72);
    const bodyMid = shadeHex(baseCol, 0.88);
    const bodyHi = shadeHex(baseCol, 1.24);
    const bodySpec = shadeHex(baseCol, 1.44);
    const roofCol = shadeHex(baseCol, 1.12);
    // Мягкий пиксельный свет фар
    for (let bx = 2; bx <= 12; bx += 2) {
      px(16 + bx, -7, 2, 3, bx > 8 ? "rgba(255, 244, 184, 0.14)" : "rgba(255, 244, 184, 0.24)");
    }
    // Скруглённый металлический кузов с 3-тоновым шейдингом и цветным sel-out контуром
    px(-16, -10, 32, 10, OB);
    px(-17, -9, 34, 8, OB);
    px(-16, -9, 32, 8, baseCol);
    px(-15, -9, 30, 2, bodyHi);
    px(-13, -9, 25, 1, bodySpec);
    px(-16, -5, 32, 2, bodyMid);
    px(-16, -3, 32, 2, bodySh);
    // Стойки и скруглённая крыша
    px(-9, -16, 17, 7, OB);
    px(-10, -15, 19, 6, OB);
    px(-9, -15, 17, 6, roofCol);
    px(-8, -15, 15, 1, bodySpec);
    px(-8, -16, 14, 1, "#eef6ff");
    // Стёкла с небесным градиентом и диагональным бликом
    px(-8, -14, 6, 4, "#4e7fa8");
    px(-7, -14, 4, 3, "#7eb7e6");
    px(-6, -14, 2, 2, "#c8e9ff");
    px(0, -14, 7, 4, "#5b8fba");
    px(1, -14, 5, 3, "#96ccf5");
    px(2, -14, 2, 2, "#effaff");
    // Дверной шов, ручки и бамперы
    px(-1, -9, 1, 7, bodySh);
    px(-6, -7, 2, 1, "#d8e2f2");
    px(2, -7, 2, 1, "#d8e2f2");
    px(-17, -4, 3, 3, "#262d40");
    px(14, -4, 3, 3, "#262d40");
    // Фара и рубиновый задний фонарь
    px(15, -8, 2, 3, "#fff4ad");
    px(16, -8, 1, 2, "#ffffff");
    px(-17, -8, 2, 3, "#e63946");
    px(-17, -8, 1, 1, "#ff8fa0");
    // 3D колёса с литыми дисками
    [-12, 6].forEach((wx) => {
      px(wx, -3, 6, 5, OT);
      px(wx + 1, -2, 4, 3, "#2c3345");
      px(wx + 2, -2, 2, 3, "#9aa6bd");
      px(wx + 2, -1, 1, 1, "#eef4ff");
    });
    ctx.restore();
  }

  function shadeHex(hex, f) {
    if (typeof hex !== "string" || !hex.startsWith("#")) return hex || "#3d4d66";
    let h = hex.slice(1);
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    if (h.length !== 6) return hex;
    const n = parseInt(h, 16);
    if (Number.isNaN(n)) return hex;
    const r0 = (n >> 16) & 255;
    const g0 = (n >> 8) & 255;
    const b0 = n & 255;
    const adj = (c) => {
      const v = f >= 1 ? c + (255 - c) * Math.min(1, f - 1) : c * Math.max(0, f);
      return Math.max(0, Math.min(255, Math.round(v)));
    };
    const toH = (v) => v.toString(16).padStart(2, "0");
    return `#${toH(adj(r0))}${toH(adj(g0))}${toH(adj(b0))}`;
  }

  function getSnowAngelOffsets(opts) {
    let v = 0;
    let mir = 1;
    if (opts && typeof opts === "object") {
      if (Number.isInteger(opts.variant)) {
        v = ((opts.variant % 5) + 5) % 5;
      } else if (Number.isFinite(opts.x)) {
        const hx = Math.round(opts.x);
        const hy = Math.round(opts.y || 0);
        v = Math.abs((hx * 73856093) ^ (hy * 19349663)) % 5;
      }
      if (opts.mirror === 1 || opts.mirror === true) mir = -1;
      else if (opts.mirror == null && Number.isFinite(opts.x)) {
        mir = ((Math.abs((Math.round(opts.x) * 19349663) ^ (Math.round(opts.y || 0) * 83492791)) >> 2) & 1) ? -1 : 1;
      }
    }
    if (v === 1) {
      return { variant: 1, mir, dOx: -17, dOy: -2 * mir, mOx: 17, mOy: 2 * mir };
    }
    if (v === 2) {
      return { variant: 2, mir, dOx: -14, dOy: 0, mOx: 14, mOy: 0 };
    }
    if (v === 3) {
      return { variant: 3, mir, dOx: -16, dOy: mir, mOx: 16, mOy: -mir };
    }
    if (v === 4) {
      return { variant: 4, mir, dOx: -18, dOy: -mir, mOx: 18, mOy: mir };
    }
    return { variant: 0, mir, dOx: -17, dOy: 0, mOx: 17, mOy: 0 };
  }

  function drawSnowAngelOne(px, ox, oy, prog, isDenis, variant, mir) {
    const p = Math.max(0.15, Math.min(1, prog == null ? 1 : prog));
    const v = variant || 0;
    const mSign = mir === -1 ? -1 : 1;
    const C_RIM = "#f5faff";
    const C_OUT = "#8aaad4";
    const C_MID = "#adc7e8";
    const C_DEEP = "#7c9dc9";
    const C_SWEEP = "#9bb9e0";

    const wScale = isDenis ? 1.05 : 0.96;
    const hShift = isDenis ? -1 : 0;

    // Параметры 5 живых органичных вариантов отпечатка (0 копипасты!)
    const shY = oy - 3 + hShift;
    let baseWingR = 4.2 + p * 7.8;
    let baseMinAng = -0.34;
    let baseMaxAng = 0.26 + p * 0.86;
    let skirtScale = 1.0;

    if (v === 1) {
      // Variant 1: Игривый с лёгким наклоном крыльев и широким веером ног
      baseWingR = 4.1 + p * 7.6;
      skirtScale = 1.18;
    } else if (v === 2) {
      // Variant 2: Уютная пара ближе друг к другу с пышными округлыми крыльями и снежным сердечком между ними
      baseWingR = 4.0 + p * 7.0;
      baseMinAng = -0.44;
      baseMaxAng = 0.22 + p * 0.76;
      skirtScale = 0.96;
    } else if (v === 3) {
      // Variant 3: Изящные воздушные крылья с брызгами снежной пудры и стройной юбочкой
      baseWingR = 3.8 + p * 6.9;
      baseMinAng = -0.18;
      baseMaxAng = 0.30 + p * 0.82;
      skirtScale = 0.80;
    } else if (v === 4) {
      // Variant 4: Энергичный широкий взмах выше головы с глубокими дугами и лунками от пяток ботинок
      baseWingR = 4.6 + p * 8.6;
      baseMinAng = -0.48;
      baseMaxAng = 0.34 + p * 0.96;
      skirtScale = 1.14;
    }

    const wingR = Math.max(4, baseWingR * wScale);

    // 1. Два РАЗДЕЛЬНЫХ веерных крыла по дуге от плеч
    for (let side = -1; side <= 1; side += 2) {
      const tilt = v === 1 ? (side * (isDenis ? -1 : 1) * mSign * 0.13) : 0;
      const minAng = baseMinAng + tilt;
      const maxAng = baseMaxAng + tilt;
      const shX = ox + side * (isDenis ? 3 : 2.5);
      const rimPts = [];
      const bodyPts = [];
      const rInt = Math.ceil(wingR) + 2;
      for (let dy = -rInt - 1; dy <= rInt; dy++) {
        for (let dx = 1; dx <= rInt + 1; dx++) {
          const dist = Math.hypot(dx, dy);
          if (dist < 1.8 || dist > wingR + 1.35) continue;
          const ang = Math.atan2(-dy, dx);
          if (ang < minAng - 0.14 || ang > maxAng + 0.14) continue;
          const gx = Math.round(shX + side * dx);
          const gy = Math.round(shY + dy);
          // Чистая снежная V-выемка у головы
          if (Math.abs(gx - ox) <= 4 && gy < oy - 7 + hShift) continue;
          // Чистая снежная V-выемка у талии
          if (gy >= oy + 2 && Math.abs(gx - ox) > 3 && dist < wingR * 0.62) continue;
          // Для Variant 2 внутренние крылья мягко стыкуются к центральному сердечку без грязи
          if (v === 2 && ((isDenis && side === -1 && gx < -2) || (!isDenis && side === 1 && gx > 2))) continue;

          const insideAng = ang >= minAng && ang <= maxAng;
          const insideR = dist <= wingR;
          if (insideAng && insideR) {
            const isEdge = dist > wingR - 1.15 || ang < minAng + 0.12 || ang > maxAng - 0.12;
            let fillCol = C_MID;
            if (isEdge) {
              fillCol = C_OUT;
            } else if (v === 0 && p > 0.42) {
              // Слоистые перьевые дуги Classic Feathered
              if (Math.abs(dist - wingR * 0.54) < 0.52 || Math.abs(dist - wingR * 0.78) < 0.48) fillCol = C_SWEEP;
            } else if (v === 4 && p > 0.42) {
              // Яркие двойные снежные борозды Energetic Wide Sweep
              if (Math.abs(dist - wingR * 0.62) < 0.55) fillCol = C_DEEP;
              else if (Math.abs(dist - wingR * 0.62 - 1.0) < 0.48) fillCol = C_RIM;
            } else if (p > 0.45 && Math.abs(dist - wingR * 0.68) < 0.55) {
              fillCol = C_SWEEP;
            }
            bodyPts.push([gx, gy, fillCol]);
          } else {
            rimPts.push([gx, gy]);
          }
        }
      }
      for (let i = 0; i < rimPts.length; i++) {
        px(rimPts[i][0], rimPts[i][1], 1, 1, C_RIM);
      }
      for (let i = 0; i < bodyPts.length; i++) {
        px(bodyPts[i][0], bodyPts[i][1], 1, 1, bodyPts[i][2]);
      }

      // Для Variant 3 (Dainty & Airy) — нежные снежные брызги-пушинки вокруг кончиков крыльев!
      if (v === 3 && p > 0.5) {
        const tipX = Math.round(shX + side * (wingR + 2.2));
        const tipY1 = Math.round(shY - wingR * 0.55);
        const tipY2 = Math.round(shY - wingR * 0.12);
        px(tipX, tipY1, 1, 1, "#ffffff");
        px(tipX + side, tipY1 + 2, 1, 1, C_MID);
        px(tipX, tipY2 + 1, 1, 1, "#ffffff");
      }
    }

    // 2. Голова ангела и шея (точно под каноничной головой 32x32 спрайта при dy = y - 18*unit!)
    drawPixelOval(px, ox, oy - 11 + hShift, 4, 4, C_RIM);
    drawPixelOval(px, ox, oy - 11 + hShift, 3, 3, C_OUT);
    drawPixelOval(px, ox, oy - 11 + hShift, 2, 2, C_DEEP);
    px(ox - 1, oy - 8 + hShift, 3, 2, C_OUT);

    // 3. Аккуратный торс и талия
    for (let dy = -6 + hShift; dy <= 3; dy++) {
      const hw = dy >= 1 ? (isDenis ? 2 : 1) : (isDenis ? 3 : 2);
      px(ox - hw - 1, oy + dy, (hw + 1) * 2 + 1, 1, C_OUT);
      px(ox - hw, oy + dy, hw * 2 + 1, 1, C_DEEP);
    }

    // 4. «Юбочка» от махов ногами с уникальной кромкой у каждого из 5 вариантов
    const skirtMax = Math.max(3, Math.round((3.4 + p * 5.6) * wScale * skirtScale));
    for (let dy = 4; dy <= 12; dy++) {
      const u = (dy - 3) / 9;
      const hw = Math.max(2, Math.round(1.6 + u * (skirtMax - 1.6)));
      const skew = v === 1 ? Math.round((dy - 4) * 0.16 * mSign * (isDenis ? -1 : 1)) : 0;
      const cx0 = ox + skew;
      px(cx0 - hw - 1, oy + dy, 1, 1, C_RIM);
      px(cx0 + hw + 1, oy + dy, 1, 1, C_RIM);
      if (dy === 12) {
        if (v === 0) {
          // Classic Feathered: волнистый фестончатый край юбочки
          for (let sx = -hw; sx <= hw; sx++) {
            const wave = (Math.abs(sx) % 2 === 0) ? 1 : 0;
            px(cx0 + sx, oy + dy, 1, 1, Math.abs(sx) <= 1 ? C_RIM : C_OUT);
            px(cx0 + sx, oy + dy + 1 + wave, 1, 1, C_RIM);
          }
        } else {
          px(cx0 - hw, oy + dy + 1, hw * 2 + 1, 1, C_RIM);
          px(cx0 - hw, oy + dy, Math.max(2, hw - 1), 1, C_OUT);
          px(cx0 + 2, oy + dy, Math.max(2, hw - 1), 1, C_OUT);
        }
      } else {
        px(cx0 - hw, oy + dy, hw * 2 + 1, 1, C_OUT);
        if (hw >= 3) {
          px(cx0 - hw + 1, oy + dy, (hw - 1) * 2 + 1, 1, C_MID);
        }
        if (v === 3 && dy >= 6 && p > 0.4) {
          // Dainty & Airy: чёткий приподнятый белый снежный гребень по центру
          px(cx0, oy + dy, 1, 1, C_RIM);
        } else if (dy >= 10 && p > 0.45) {
          px(cx0, oy + dy, 1, 1, C_RIM);
        } else if (dy >= 8 && p > 0.45) {
          px(cx0, oy + dy, 1, 1, C_OUT);
        }
      }
    }

    // Для Variant 4 (Energetic Wide Sweep) — отчётливые лунки от пяток зимних ботинок по краям внизу!
    if (v === 4 && p > 0.5) {
      const heelOff = Math.max(3, skirtMax - 1);
      [-heelOff, heelOff - 1].forEach((hx) => {
        px(ox + hx - 1, oy + 12, 4, 3, C_RIM);
        px(ox + hx, oy + 12, 2, 2, C_DEEP);
      });
    }
  }

  function drawSnowAngelImprint(ctx, x, y, s, progress, opts, canDrawWorldFn) {
    const step = Math.max(1, Math.round(s || 2));
    const bx = Math.round(x / step) * step;
    const by = Math.round(y / step) * step;
    const basePx = pxHelper(ctx, bx, by, step);
    // Попиксельное отсечение отпечатков снежных ангелов по границе дороги, бордюра, площади и не-зимней земли!
    const px = typeof canDrawWorldFn === "function"
      ? (dx, dy, w, h, col) => {
          const ix0 = Math.round(dx);
          const iy0 = Math.round(dy);
          const iw = Math.round(w);
          const ih = Math.round(h);
          if (iw <= 0 || ih <= 0) return;
          ctx.fillStyle = col;
          for (let iy = 0; iy < ih; iy++) {
            const wy = by + (iy0 + iy) * step + step * 0.5;
            let runStart = -1;
            let runLen = 0;
            for (let ix = 0; ix < iw; ix++) {
              const wx = bx + (ix0 + ix) * step + step * 0.5;
              if (canDrawWorldFn(wx, wy)) {
                if (runLen === 0) runStart = ix;
                runLen++;
              } else if (runLen > 0) {
                ctx.fillRect(bx + (ix0 + runStart) * step, by + (iy0 + iy) * step, runLen * step, step);
                runLen = 0;
              }
            }
            if (runLen > 0) {
              ctx.fillRect(bx + (ix0 + runStart) * step, by + (iy0 + iy) * step, runLen * step, step);
            }
          }
        }
      : basePx;

    const p = Math.max(0.15, Math.min(1, progress == null ? 1 : progress));
    const off = getSnowAngelOffsets(opts);
    drawSnowAngelOne(px, off.dOx, off.dOy, p, false, off.variant, off.mir);
    drawSnowAngelOne(px, off.mOx, off.mOy, p, true, off.variant, off.mir);

    // Для Variant 2 (Cozy Heart-Rim Couple) — нежное снежное сердечко на стыке внутренних крыльев Дениса и Даши!
    if (off.variant === 2 && p > 0.35) {
      const hy = -5;
      const heartRim = [
        "##.##",
        "#####",
        "#####",
        ".###.",
        "..#..",
      ];
      for (let r = 0; r < heartRim.length; r++) {
        const line = heartRim[r];
        for (let c = 0; c < line.length; c++) {
          if (line[c] === "#") px(c - 2, hy + r, 1, 1, "#ffffff");
        }
      }
      px(-1, hy + 1, 1, 1, "#9bb9e0");
      px(1, hy + 1, 1, 1, "#9bb9e0");
      px(-1, hy + 2, 3, 1, "#adc7e8");
      px(0, hy + 3, 1, 1, "#9bb9e0");
    }
  }

  function drawSnowAngelCharacter(ctx, who, x, y, scale, t) {
    const hero = normHero(who);
    const unit = actorUnit(scale || 2);
    const snap = (v) => Math.round(v / unit) * unit;
    const now = typeof t === "number" ? t : (typeof performance !== "undefined" ? performance.now() * 0.001 : 0);
    const wave = Math.sin(now * 4.8 + (hero === "dasha" ? 0 : 0.42));
    const lift = wave > 0.3 ? -2 : (wave < -0.3 ? 1 : 0);
    const cell = getProceduralCell(hero, "winter", "down", 0, { smile: true, pose: wave > 0.35 ? "cheer" : "", t: now });
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(cell, 0, 0, 32, 32, snap(x - 16 * unit), snap(y - 18 * unit + lift * unit), 32 * unit, 32 * unit);
    ctx.restore();
  }

  function drawDiaryPickup(ctx, x, y, s, t) {
    const step = Math.max(1, Math.round(s || 2));
    const px = pxHelper(ctx, x, y, step);
    const time = typeof t === "number" ? t : 0;
    const bob = Math.round(Math.sin(time * 4.2) * 1.4);

    // Единая SE-тень на земле под дневником
    drawUnifiedShadow(px, { kind: "oval", rx: 7, ry: 3, castY: 2, yBase: 0 });

    // Мягкое золотистое свечение вокруг дневника, чтобы Даша сразу его заметила!
    const pulse = 0.55 + 0.45 * Math.sin(time * 5.2);
    px(-8, -11 + bob, 17, 13, `rgba(255, 224, 102, ${(0.18 + pulse * 0.16).toFixed(2)})`);

    // Обложка дневника «Наш 2026» (винно-розовая кожа + кремовые страницы + золотой корешок и сердечко!)
    px(-6, -10 + bob, 13, 11, "#3b1320");
    px(-5, -9 + bob, 11, 9, "#a82d4c");
    px(-5, -9 + bob, 2, 9, "#7d1d36"); // корешок
    px(-3, -9 + bob, 9, 2, "#d95070"); // верхний блик обложки
    // Кремовый обрез страниц справа и снизу
    px(5, -8 + bob, 2, 8, "#fff4d9");
    px(-4, 0 + bob, 10, 1, "#e8d5b3");
    // Золотой замочек и крошечное сердечко в центре обложки
    px(-1, -6 + bob, 1, 1, "#ffe066");
    px(1, -6 + bob, 1, 1, "#ffe066");
    px(-1, -5 + bob, 3, 1, "#ffe066");
    px(0, -4 + bob, 1, 1, "#fff6bd");
    // Алая ленточка-закладка выглядывает снизу
    px(2, 1 + bob, 2, 2, "#ff4d6d");

    // Мерцающие золотые искорки вокруг дневника
    const sp = Math.floor(time * 4) % 4;
    if (sp === 0 || sp === 2) {
      px(-8, -12 + bob, 1, 3, "#fff6bd");
      px(-9, -11 + bob, 3, 1, "#ffe066");
    }
    if (sp === 1 || sp === 3) {
      px(8, -9 + bob, 1, 3, "#fff6bd");
      px(7, -8 + bob, 3, 1, "#ffe066");
    }
    if (sp === 2) {
      px(1, -13 + bob, 2, 2, "#ffd0dc");
    }
  }

  function drawPicnicBlanket(ctx, x, y, s, season, lieDown) {
    const px = pxHelper(ctx, x, y, s || 2);
    if (season === "winter") {
      // Мягкие снежные ангелы / уютная снежная ложбинка зимой!
      drawPixelOval(px, 0, -2, lieDown ? 26 : 21, lieDown ? 13 : 8, "rgba(138, 166, 206, 0.42)");
      drawPixelOval(px, 0, -3, lieDown ? 23 : 18, lieDown ? 11 : 6, "#edf5ff");
      return;
    }
    const hw = lieDown ? 25 : 21;
    const hh = lieDown ? 14 : 9;
    px(-hw - 1, -hh - 1, hw * 2 + 2, hh * 2 + 2, "#3b1b1e");
    px(-hw, -hh, hw * 2, hh * 2, "#d94b58");
    // Клетчатый узор уютного пледа + бахрома по краям
    for (let gx = -hw + 2; gx < hw - 2; gx += 6) {
      px(gx, -hh, 3, hh * 2, "#f7ebe1");
    }
    for (let gy = -hh + 2; gy < hh - 2; gy += 5) {
      px(-hw, gy, hw * 2, 2, "rgba(255, 240, 225, 0.55)");
    }
    for (let fx = -hw; fx < hw; fx += 3) {
      px(fx, hh + 1, 1, 2, "#f2e2d2");
      px(fx, -hh - 2, 1, 2, "#f2e2d2");
    }
  }

  function drawHeldTreat(ctx, x, y, s, kind, t) {
    const px = pxHelper(ctx, x, y, s || 2);
    if (kind === "coffee") {
      px(-2, -5, 4, 6, "#2b1c16");
      px(-1, -4, 2, 4, "#f5efe6");
      px(-1, -3, 2, 2, "#c77846");
      const st = Math.round(Math.sin((t || 0) * 5));
      px(st, -7, 1, 2, "rgba(255,255,255,0.75)");
    } else if (kind === "croissant") {
      px(-3, -3, 6, 4, "#4a2610");
      px(-2, -2, 4, 2, "#e89428");
      px(-1, -3, 2, 1, "#ffd97d");
    } else if (kind === "bouquet") {
      px(-2, -2, 4, 4, "#c99b68");
      px(-3, -5, 6, 4, "#2b6e39");
      px(-2, -6, 2, 2, "#ff5c8a");
      px(1, -5, 2, 2, "#ffb3cc");
      px(0, -6, 1, 1, "#fff5f8");
    }
  }


  // Sprite coordinates relative to the foot of each facade.
  function buildingDoor(landmark) {
    let dx = -6, dy = -18, dw = 12, dh = 18, doubleDoor = false;
    if (landmark === "apartment" || landmark === "dasha_house") {
      dx = -8; dy = -17; dw = 10; dh = 17; doubleDoor = false;
    } else if (landmark === "zvezda_stadium") {
      dx = -12; dy = -17; dw = 24; dh = 17; doubleDoor = true;
    } else if (landmark === "magnit") {
      dx = -12; dy = -17; dw = 16; dh = 17; doubleDoor = true;
    } else if (landmark === "bakery_chudo") {
      dx = -8; dy = -17; dw = 12; dh = 17; doubleDoor = false;
    } else if (landmark === "arena_pc") {
      dx = -9; dy = -19; dw = 18; dh = 19; doubleDoor = true;
    } else if (landmark === "dance_10studio") {
      dx = -10; dy = -18; dw = 14; dh = 18; doubleDoor = true;
    } else if (landmark === "tsum_ddx") {
      dx = -10; dy = -9; dw = 20; dh = 9; doubleDoor = true;
    }

    return { dx, dy, dw, dh, doubleDoor };
  }

  function drawBuildingOpenDoor(ctx, landmark, x, y, s, openProgress) {
    const k = Math.max(0, Math.min(1, openProgress || 0));
    if (k <= 0.02) return;
    const step = Math.max(1, Math.round(s || 3));
    const px = pxHelper(ctx, x, y, step);

    const { dx, dy, dw, dh, doubleDoor } = buildingDoor(landmark);
    px(dx, dy, dw, dh, "#3b2314");
    px(dx + 1, dy + 1, dw - 2, dh - 1, "#ffdf85");
    px(dx + 2, dy + 2, Math.max(2, dw - 4), Math.max(3, dh - 4), "#fff4c7");
    px(dx - 1, 0, dw + 2, 2, "rgba(255, 228, 138, 0.42)");

    if (doubleDoor) {
      const leafW = Math.max(1, Math.round((dw * 0.5) * (1 - k * 0.85)));
      px(dx, dy, leafW, dh, "#28323d");
      px(dx + dw - leafW, dy, leafW, dh, "#28323d");
    } else {
      const swingW = Math.max(2, Math.round(3 + k * 4));
      px(dx - swingW + 1, dy + 1, swingW, dh, "#261d1a");
      px(dx - swingW + 2, dy + 2, Math.max(1, swingW - 2), dh - 2, "#6e452b");
    }
  }

  function drawSnowman(ctx, x, y, s) {
    const px = pxHelper(ctx, x, y, s);
    drawSunShadow(px, -7, 7, 1, 20, { winter: true, scale: 0.30, slant: 1.45 });
    // Нижний ком (округлый пиксельный с контуром и голубой тенью!)
    drawPixelOval(px, 0, -4, 7, 5, "#23304a");
    drawPixelOval(px, 0, -4, 6, 4, "#dce8fa");
    drawPixelOval(px, -1, -5, 4, 3, "#f7fbff");
    // Средний ком
    drawPixelOval(px, 0, -11, 5, 4, "#23304a");
    drawPixelOval(px, 0, -11, 4, 3, "#e4effc");
    drawPixelOval(px, -1, -12, 3, 2, "#ffffff");
    // Веточки-руки
    px(-8, -13, 3, 1, "#593b2a"); px(-9, -14, 1, 1, "#593b2a");
    px(5, -13, 3, 1, "#593b2a"); px(8, -14, 1, 1, "#593b2a");
    // Пуговки-угольки
    px(0, -12, 1, 1, "#1a1d28");
    px(0, -10, 1, 1, "#1a1d28");
    // Красный вязаный шарф
    px(-5, -15, 10, 2, "#b52b38");
    px(-4, -15, 8, 1, "#e64958");
    px(2, -13, 2, 4, "#d93b49");
    px(2, -11, 2, 1, "#ffe066");
    // Голова
    drawPixelOval(px, 0, -18, 4, 3, "#23304a");
    drawPixelOval(px, 0, -18, 3, 2, "#f7fbff");
    px(-2, -19, 1, 1, "#1a1d28");
    px(1, -19, 1, 1, "#1a1d28");
    px(0, -18, 4, 1, "#f27d29"); // морковка!
    // Цилиндр со снежком
    px(-5, -21, 10, 1, "#1b1f2b");
    px(-3, -25, 6, 4, "#1b1f2b");
    px(-2, -24, 4, 2, "#2f364a");
    px(-3, -22, 6, 1, "#d93b49");
    px(-3, -26, 5, 1, "#ffffff");
  }


  /* ==================== ЧЁТКИЙ 3×5 ПИКСЕЛЬНЫЙ ШРИФТ ДЛЯ ВЫВЕСОК ПЕРМИ ==================== */
  const PFONT_3X5 = {
    "А": ["010","101","111","101","101"],
    "Б": ["111","100","111","101","111"],
    "В": ["110","101","110","101","110"],
    "Г": ["111","100","100","100","100"],
    "Д": ["011","011","101","111","101"],
    "Е": ["111","100","110","100","111"],
    "Ж": ["101","101","010","101","101"],
    "З": ["111","001","011","001","111"],
    "И": ["101","101","111","101","101"],
    "Й": ["101","010","101","111","101"],
    "К": ["101","110","100","110","101"],
    "Л": ["011","101","101","101","101"],
    "М": ["101","111","111","101","101"],
    "Н": ["101","101","111","101","101"],
    "О": ["111","101","101","101","111"],
    "П": ["111","101","101","101","101"],
    "Р": ["111","101","111","100","100"],
    "С": ["111","100","100","100","111"],
    "Т": ["111","010","010","010","010"],
    "У": ["101","101","011","001","110"],
    "Ф": ["111","111","111","010","010"],
    "Х": ["101","101","010","101","101"],
    "Ц": ["101","101","101","111","001"],
    "Ч": ["101","101","111","001","001"],
    "Ш": ["101","101","101","111","111"],
    "Щ": ["101","101","101","111","001"],
    "Ь": ["100","100","110","101","110"],
    "Ы": ["101","101","111","101","111"],
    "Э": ["111","001","011","001","111"],
    "Ю": ["101","111","101","111","101"],
    "Я": ["111","101","111","011","101"],
    "A": ["010","101","111","101","101"],
    "B": ["110","101","110","101","110"],
    "C": ["111","100","100","100","111"],
    "D": ["110","101","101","101","110"],
    "E": ["111","100","110","100","111"],
    "F": ["111","100","110","100","100"],
    "G": ["111","100","101","101","111"],
    "H": ["101","101","111","101","101"],
    "I": ["111","010","010","010","111"],
    "K": ["101","110","100","110","101"],
    "L": ["100","100","100","100","111"],
    "M": ["101","111","111","101","101"],
    "N": ["101","111","111","111","101"],
    "O": ["111","101","101","101","111"],
    "P": ["111","101","111","100","100"],
    "R": ["110","101","110","101","101"],
    "S": ["111","100","111","001","111"],
    "T": ["111","010","010","010","010"],
    "U": ["101","101","101","101","111"],
    "V": ["101","101","101","101","010"],
    "W": ["101","101","111","111","101"],
    "X": ["101","101","010","101","101"],
    "Y": ["101","101","010","010","010"],
    "Z": ["111","001","010","100","111"],
    "0": ["111","101","101","101","111"],
    "1": ["010","110","010","010","111"],
    "2": ["111","001","111","100","111"],
    "3": ["111","001","111","001","111"],
    "4": ["101","101","111","001","001"],
    "5": ["111","100","111","001","111"],
    "6": ["111","100","111","101","111"],
    "7": ["111","001","010","010","010"],
    "8": ["111","101","111","101","111"],
    "9": ["111","101","111","001","111"],
    "/": ["001","001","010","100","100"],
    "-": ["000","000","111","000","000"],
    "—": ["000","000","111","000","000"],
    " ": ["000","000","000","000","000"],
    ".": ["000","000","000","000","010"],
  };

  function drawPixelText(px, str, x0, y0, col, opts) {
    const o = opts || {};
    const s = String(str || "").toUpperCase();
    const scale = o.scale || 1;
    const gap = o.gap != null ? o.gap : 1;
    const shadow = o.shadow || null;
    let cx = Math.round(x0);
    if (o.align === "center") {
      const totalW = s.length * (3 * scale + gap) - gap;
      cx = Math.round(x0 - totalW * 0.5);
    }
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      const g = PFONT_3X5[ch] || PFONT_3X5[" "];
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 3; c++) {
          if (g[r][c] === "1") {
            if (shadow) px(cx + c * scale, y0 + r * scale + 1, scale, scale, shadow);
            px(cx + c * scale, y0 + r * scale, scale, scale, col);
          }
        }
      }
      cx += (ch === " " ? 2 * scale : 3 * scale) + gap;
    }
  }

  /* ==================== АРТ-ОБЪЕКТ НАБЕРЕЖНОЙ КАМЫ: «СЧАСТЬЕ НЕ ЗА ГОРАМИ» ==================== */
  function drawHappinessSign(ctx, x, y, s, t) {
    const px = pxHelper(ctx, x, y, s || 2);
    const time = typeof t === "number" ? t : 0;
    const pulse = 0.85 + 0.15 * Math.sin(time * 2.6);

    // Единая тень NW->SE на снежной набережной
    drawUnifiedShadow(px, { kind: "box", xLeft: -56, xRight: 56, yBase: 0, height: 18, scale: 0.28 });

    // Бетонный парапет-цоколь набережной под снегом
    px(-58, -5, 116, 6, "#2c3442");
    px(-57, -4, 114, 4, "#8a94a6");
    px(-57, -5, 114, 1, "#eaf3fc");
    px(-55, -2, 110, 2, "#6c7687");

    // 3D тень-объём красных букв (строго вправо-вверх)
    const R_OUT = "#420d14";
    const R_SIDE = "#7d1924";
    const R_MAIN = pulse > 0.92 ? "#e83545" : "#d62839";
    const R_HI = "#ff6b78";

    // Верхняя строка: СЧАСТЬЕ (3D красные объёмные блоки)
    const line1 = "СЧАСТЬЕ";
    const line2 = "НЕ ЗА ГОРАМИ";
    const drawRedLine = (str, yTop, sc) => {
      const cw = 3 * sc;
      const gap = sc;
      const tw = str.length * (cw + gap) - gap;
      let cx = -Math.round(tw * 0.5);
      for (let i = 0; i < str.length; i++) {
        const ch = str[i];
        const g = PFONT_3X5[ch] || PFONT_3X5[" "];
        if (ch !== " ") {
          for (let r = 0; r < 5; r++) {
            for (let c = 0; c < 3; c++) {
              if (g[r][c] === "1") {
                px(cx + c * sc - 1, yTop + r * sc - 1, sc + 3, sc + 2, R_OUT);
                px(cx + c * sc + sc, yTop + r * sc, 1, sc, R_SIDE);
              }
            }
          }
          for (let r = 0; r < 5; r++) {
            for (let c = 0; c < 3; c++) {
              if (g[r][c] === "1") {
                px(cx + c * sc, yTop + r * sc, sc, sc, r === 0 ? R_HI : R_MAIN);
              }
            }
          }
          // Маленькая снежная шапка на верхушке буквы!
          if (g[0].includes("1")) px(cx, yTop - 1, Math.max(2, cw - 1), 1, "#f2f8ff");
        }
        cx += cw + gap;
      }
    };

    drawRedLine(line1, -29, 3);
    drawRedLine(line2, -13, 2);

    // Аккуратная тёплая подсветка снизу на снегу
    drawPixelDitherHalo(px, 0, -2, 54, 4, "rgba(255, 86, 102, 0.22)", "rgba(255, 190, 196, 0.14)");
  }

  /* ==================== 8 РЕАЛЬНЫХ 3D-ЗДАНИЙ ПЕРМИ (ChatExport photos!) ==================== */
  function drawLandmark(ctx, type, x, y, s, t, seasonOverride) {
    const px = pxHelper(ctx, x, y, s);
    const time = typeof t === "number" ? t : 0;
    const curSeason = seasonOverride
      || ((window.TrailWorld && typeof window.TrailWorld.seasonAt === "function")
        ? window.TrailWorld.seasonAt(x, y)
        : "winter");
    const isWinter = curSeason === "winter";

    switch (type) {
      case "apartment":
      case "dasha_house": {
        // ПЕРМСКАЯ КИРПИЧНАЯ КВАРТИРА (photo_14..18): светло-серый кирпич, зелёная дверь,
        // металлический козырёк, пандус-лестница с перилами справа, балконы и тёплое окно!
        const O = "#2c2a2e";
        drawBuildingGroundShadow(px, -48, 48, 12, 74);

        // Снежный тротуар / отмостка
        px(-50, -1, 102, 2, isWinter ? "#cfe0f5" : "#6c7380");
        px(-48, -1, 98, 1, isWinter ? "#ecf4fd" : "#949aa6");

        // 3D боковая стена (+48..+60) + плоская заснеженная кровля
        draw3DSideWall(px, 48, -68, 0, 12, {
          out: O, wall: "#9e988e", wallDark: "#827c73", plinth: "#3a3d45", win: "#39526b", lit: "#ffd97d",
        }, { plinthH: 7, floors: 4, winter: isWinter });
        draw3DFlatRoof(px, -48, 48, -68, 12, {
          out: O, parapet: "#d8d3c9", deck: "#616875",
        }, { paraH: 3, winter: isWinter });

        // Основной фасад (5-этажка из светло-серого пермского кирпича)
        px(-48, -68, 96, 68, O);
        px(-47, -67, 94, 66, "#bab4a8");
        px(-47, -67, 94, 2, "#d8d2c7");
        px(-47, -7, 94, 6, "#3b3e47");
        px(-47, -7, 94, 1, "#5c6270");
        // Кирпичная текстура
        for (let ky = -63; ky <= -9; ky += 3) {
          const off = ((ky + 70) % 6 === 0) ? 0 : 2;
          for (let kx = -45 + off; kx < 45; kx += 5) {
            px(kx, ky, 3, 2, ((kx + ky) & 2) === 0 ? "#c8c2b7" : "#a8a296");
          }
        }

        // Окна 4 верхних этажей + тёплое уютное окно Даши и Дениса!
        const winXs = [-40, -25, -10, 8, 23, 36];
        [-58, -45, -32].forEach((wy, fi) => {
          winXs.forEach((wx, wi) => {
            const isOurs = (fi === 2 && wi === 2);
            const lit = isOurs || ((fi * 3 + wi) % 3 === 0);
            px(wx, wy, 9, 9, "#36383e");
            px(wx + 1, wy + 1, 7, 7, "#eef2f7");
            px(wx + 1, wy + 1, 7, 6, isOurs ? "#ffeb99" : (lit ? "#ffd97d" : "#4b6f91"));
            px(wx + 4, wy + 1, 1, 7, "#eef2f7");
            if (isOurs) {
              // Нежное сердечко на окошке нашей квартиры
              px(wx + 2, wy + 3, 1, 1, "#ff4d6d");
              px(wx + 5, wy + 3, 1, 1, "#ff4d6d");
              px(wx + 2, wy + 4, 4, 1, "#ff4d6d");
            }
            px(wx - 1, wy + 8, 11, 1, isWinter ? "#f0f7ff" : "#d8d3c9");
          });
        });

        // Белые застеклённые балконы слева и справа (как на photo_14!)
        [[-44, -44], [28, -44], [-44, -31]].forEach(([bx, by]) => {
          px(bx, by, 14, 10, "#2f333d");
          px(bx + 1, by + 1, 12, 4, "#6f9bc2");
          px(bx + 2, by + 2, 3, 2, "#b5d9f5");
          px(bx + 1, by + 5, 12, 4, "#dce3ec");
          if (isWinter) px(bx - 1, by - 1, 16, 1, "#f2f8ff");
        });

        // Светлая жёлто-бежевая штукатурка первого этажа справа под пандусом
        px(12, -23, 34, 22, "#383430");
        px(13, -22, 32, 20, "#d4c390");
        px(13, -22, 32, 2, "#e8dab0");
        // Окно-витрина слева от двери
        px(-34, -22, 13, 15, "#33353b");
        px(-33, -21, 11, 13, "#f0f4f8");
        px(-32, -20, 9, 11, "#ffe38f");
        px(-28, -20, 1, 11, "#f0f4f8");
        px(-32, -15, 9, 1, "#f0f4f8");

        // Подъезд: тёмный козырёк, зелёная металлическая дверь и ступеньки!
        drawPixelDitherHalo(px, -3, -6, 14, 8, "rgba(255, 226, 136, 0.28)", "rgba(255, 196, 98, 0.14)");
        px(-14, -21, 20, 3, "#1f242e");
        px(-13, -20, 18, 1, "#4e5666");
        if (isWinter) px(-14, -22, 20, 1, "#f2f8ff");
        px(-9, -18, 12, 18, "#1e2624");
        px(-8, -17, 10, 17, "#315447"); // та самая зелёная дверь с photo_14!
        px(-7, -16, 8, 16, "#3c6958");
        px(0, -9, 1, 2, "#d8e0eb"); // домофон/ручка
        px(-12, -2, 18, 3, "#6c727d");
        px(-12, -2, 18, 1, isWinter ? "#eef6ff" : "#969da8");

        // Фирменная металлическая лестница-пандус справа (photo_14 & photo_16!)
        px(7, -12, 24, 3, "#363b47");
        px(8, -11, 22, 1, "#8f98a8");
        // Стойки перил
        [8, 15, 22, 29].forEach((rx) => px(rx, -18, 1, 18, "#6f7787"));
        px(8, -18, 22, 1, "#a6b0c2");
        px(8, -15, 22, 1, "#8a94a6");
        // Спускающиеся ступени к тротуару
        for (let st = 0; st < 6; st++) {
          px(28 + st * 3, -10 + st * 2, 4, 2, "#4a505e");
          px(28 + st * 3, -10 + st * 2, 4, 1, isWinter ? "#e8f2fc" : "#9ba3b0");
        }
        break;
      }

      case "zvezda_stadium": {
        // СТАДИОН «ЗВЕЗДА» · ФК «АМКАР ПЕРМЬ» (photo_2, photo_9, photo_11)
        const O = "#292224";
        const Y_WALL = "#d9c273";
        const Y_DARK = "#b39c54";
        drawBuildingGroundShadow(px, -74, 74, 14, 62);

        // 2 высокие мачты освещения (решётчатые вышки с горящими прожекторами!)
        [-64, 62].forEach((tx, ti) => {
          px(tx, -84, 5, 84, "#3b404c");
          for (let ly = -80; ly < -20; ly += 6) {
            px(tx + 1, ly, 3, 4, "#7f8799");
            px(tx + 1, ly + 2, 3, 1, "#2a2e38");
          }
          // Блок прожекторов наверху
          px(tx - 5, -90, 15, 8, "#222630");
          px(tx - 4, -89, 13, 6, "#555c6e");
          const lampCol = Math.sin(time * 2.5 + ti) > -0.7 ? "#fff8d6" : "#ffe082";
          drawPixelDitherHalo(px, tx + 2, -86, 12, 8, "rgba(255, 248, 200, 0.25)", "rgba(255, 224, 130, 0.14)");
          px(tx - 3, -88, 3, 2, lampCol);
          px(tx + 1, -88, 3, 2, lampCol);
          px(tx + 5, -88, 3, 2, lampCol);
          px(tx - 3, -85, 3, 1, lampCol);
          px(tx + 1, -85, 3, 1, lampCol);
          px(tx + 5, -85, 3, 1, lampCol);
        });

        // 3D боковая стена стадиона (жёлтая, как на photo_9!)
        draw3DSideWall(px, 72, -46, 0, 14, {
          out: O, wall: Y_DARK, wallDark: "#968141", plinth: "#3a3f4a", win: "#4a657d", lit: "#ffe28a",
        }, { plinthH: 7, floors: 2, winter: isWinter });

        // Нависающий тёмный 3D-козырёк трибуны
        draw3DPitchedRoof(px, -72, 72, -46, 14, 11, {
          out: "#1e1a1c", dark: "#3b3538", mid: "#544c50", light: "#6e6569", hi: "#877c82", ridge: "#292427",
        }, { winter: isWinter, overhang: 2 });

        // Основной фасад чаши «ЗВЕЗДЫ»
        px(-72, -46, 144, 46, O);
        px(-71, -45, 142, 44, Y_WALL);
        for (let py = -42; py <= -10; py += 4) px(-71, py, 142, 1, "rgba(120,100,45,0.22)");
        px(-71, -7, 142, 6, "#3b404c");

        // Верхние окна ложи/подтрибунки
        for (let wx = -64; wx <= 56; wx += 12) {
          px(wx, -42, 8, 6, "#2c313d");
          px(wx + 1, -41, 6, 4, "#ffdf85");
          px(wx + 4, -41, 1, 4, "#2c313d");
        }

        // Знаменитые красно-чёрно-белые трибуны «АМКАР ПЕРМЬ» (photo_2, photo_11)!
        px(-68, -35, 136, 13, "#1f1d20");
        px(-67, -34, 134, 11, "#f2f2f2");
        // Красно-чёрные сектора по краям и сплошная тёмно-бордовая лента под надписью для 100% читаемости!
        px(-67, -34, 134, 2, "#c8232c");
        px(-67, -25, 134, 2, "#c8232c");
        px(-67, -32, 134, 7, "#1a1718");
        drawPixelText(px, "АМКАР ПЕРМЬ", 0, -31, "#ffffff", { align: "center", scale: 1, gap: 2, shadow: "#6e0f14" });

        // Контрастная лента «ЗВЕЗДА» под трибуной
        px(-44, -21, 88, 7, "#1a1718");
        px(-43, -20, 86, 5, "#c8232c");
        drawPixelText(px, "ЗВЕЗДА", 0, -20, "#fff6d6", { align: "center", scale: 1, gap: 2, shadow: "#38090c" });

        // Входная белая арочная галерея и стеклянные двери (photo_2!)
        px(-16, -21, 32, 21, "#262b36");
        px(-15, -20, 30, 3, "#e8eef5");
        px(-14, -17, 28, 17, "#2e3542");
        px(-12, -16, 11, 16, "#7aa5cc");
        px(1, -16, 11, 16, "#7aa5cc");
        px(-10, -14, 3, 5, "#cbe7ff");
        px(3, -14, 3, 5, "#cbe7ff");
        px(-18, -1, 36, 2, isWinter ? "#eef6ff" : "#a8b0bd");
        break;
      }

      case "magnit": {
        // ПЕРМСКИЙ «МАГНИТ» (photo_26): светло-бежевые плиточные крылья,
        // большой тёмно-синий стеклянный атриум по центру и яркая красно-белая вывеска «МАГНИТ»!
        const O = "#2c292b";
        drawBuildingGroundShadow(px, -54, 54, 12, 58);

        px(-56, -1, 112, 2, isWinter ? "#cfe0f5" : "#6c7380");

        draw3DSideWall(px, 54, -56, 0, 12, {
          out: O, wall: "#b8b2a6", wallDark: "#969084", plinth: "#4a4e57", win: "#3b5670", lit: "#ffe28a",
        }, { plinthH: 7, floors: 2, winter: isWinter });
        draw3DFlatRoof(px, -54, 54, -56, 12, {
          out: O, parapet: "#e3ded4", deck: "#5c6473",
        }, { paraH: 3, winter: isWinter });

        // Бежево-серые облицованные крылья по бокам
        px(-54, -56, 108, 56, O);
        px(-53, -55, 106, 54, "#dfd9ce");
        for (let ty = -51; ty <= -9; ty += 6) {
          px(-53, ty, 106, 1, "#c4bdb0");
        }
        // Серые горизонтальные полосы как на photo_26
        [-47, -33, -19].forEach((gy) => px(-53, gy, 106, 2, "#8d929c"));

        // Центральный стеклянный атриум (синее зеркальное остекление!)
        px(-26, -54, 52, 33, "#252c38");
        px(-25, -53, 50, 31, "#3b5d80");
        px(-23, -51, 12, 27, "#5e8ab5");
        px(-9, -51, 18, 27, "#4d769e");
        px(11, -51, 12, 27, "#6c9ac4");
        // Переплёт стеклянной сетки
        for (let gx = -18; gx <= 20; gx += 9) px(gx, -53, 1, 31, "#222936");
        for (let gy = -45; gy <= -27; gy += 8) px(-25, gy, 50, 1, "#222936");
        px(-21, -48, 5, 12, "rgba(215,240,255,0.45)");
        px(14, -44, 5, 10, "rgba(215,240,255,0.35)");

        // ЯРКАЯ КРАСНО-БЕЛАЯ ВЫВЕСКА «МАГНИТ»
        px(-32, -26, 64, 9, "#7d141d");
        px(-31, -25, 62, 7, "#e32636");
        px(-31, -25, 62, 1, "#ff6b78");
        drawPixelText(px, "МАГНИТ", -4, -24, "#ffffff", { align: "center", scale: 1, gap: 2, shadow: "#630d15" });
        // Мини-эмблема «24» справа
        px(19, -24, 10, 5, "#ffffff");
        drawPixelText(px, "24", 21, -24, "#e32636", { scale: 1, gap: 1 });

        // Вход и широкие ступени
        drawPixelDitherHalo(px, -4, -6, 16, 7, "rgba(255, 224, 150, 0.25)", "rgba(255, 200, 110, 0.14)");
        px(-48, -15, 96, 14, "#383d47");
        px(-46, -14, 92, 12, "#58728c");
        px(-14, -18, 20, 18, "#252930");
        px(-12, -17, 16, 17, "#fff2c2");
        px(-5, -17, 2, 17, "#383d47");
        // Ступени входа
        px(-20, -2, 32, 3, "#4f5561");
        px(-22, 0, 36, 1, isWinter ? "#eef6ff" : "#9ba3b0");
        // Аккуратное окно на правом и левом крыле (без висящей красной полосы!)
        [-45, 31].forEach((wx) => {
          px(wx, -43, 14, 7, "#3a3e47");
          px(wx + 1, -42, 12, 5, "#4d769e");
          px(wx + 2, -41, 4, 2, "#8dbce0");
          px(wx + 7, -42, 1, 5, "#3a3e47");
        });
        break;
      }

      case "bakery_chudo": {
        // ПЕКАРНЯ «ЧУДО» (photo_27): уютное светло-бежевое 2-этажное здание с коричневыми рамами,
        // треугольным фронтоном справа, тёплой витриной выпечки и вывеской «ЧУДО»!
        const O = "#332a24";
        drawBuildingGroundShadow(px, -50, 50, 11, 48);

        px(-52, -1, 104, 2, isWinter ? "#cfe0f5" : "#6c7380");

        draw3DSideWall(px, 50, -42, 0, 11, {
          out: O, wall: "#b8ab9a", wallDark: "#968a7a", plinth: "#4f4640", win: "#4a657d", lit: "#ffd97d",
        }, { plinthH: 5, floors: 2, winter: isWinter });

        draw3DPitchedRoof(px, -50, 50, -42, 11, 12, {
          out: "#2c292b", dark: "#575a63", mid: "#707480", light: "#8b909e", hi: "#aeb4c2", ridge: "#3e414a",
        }, { winter: isWinter, overhang: 2 });

        // Светлый бежево-кремовый фасад
        px(-50, -42, 100, 42, O);
        px(-49, -41, 98, 40, "#dfd3c0");
        for (let ty = -37; ty <= -6; ty += 5) px(-49, ty, 98, 1, "rgba(120,100,82,0.18)");
        px(-49, -5, 98, 4, "#594f47");

        // Фронтон правого входа (как на photo_27!)
        px(19, -29, 28, 28, O);
        px(20, -28, 26, 27, "#4d352a");
        px(22, -26, 22, 25, "#dfd3c0");
        draw3DPitchedRoof(px, 17, 49, -29, 4, 8, {
          out: "#2b1c15", dark: "#4a2f22", mid: "#664332", light: "#825944", hi: "#a1725a", ridge: "#382218",
        }, { winter: isWinter, overhang: 1, noSideHip: true });

        // Коричневые квадратные окна 2-го этажа (photo_27!)
        [-38, -14, 7, 29].forEach((wx, idx) => {
          px(wx, -36, 11, 11, "#4d3124");
          px(wx + 1, -35, 9, 9, "#e8ecf2");
          px(wx + 2, -34, 7, 7, idx === 1 ? "#ffe28a" : "#5e85a8");
          px(wx + 2, -34, 2, 3, idx === 1 ? "#fff9d6" : "#a3cae8");
          px(wx, -25, 11, 1, isWinter ? "#f2f8ff" : "#cbbda8");
        });

        // Вывеска «ЧУДО» (тёплая оранжево-кремовая пекарня!)
        drawPixelDitherHalo(px, -3, -15, 22, 8, "rgba(255, 200, 100, 0.25)", "rgba(255, 176, 80, 0.14)");
        px(-21, -24, 34, 8, "#4f260c");
        px(-20, -23, 32, 6, "#f7efe1");
        px(-19, -22, 4, 4, "#e67e22"); // иконка булочки-солнышка
        px(-18, -21, 1, 1, "#ffe07d");
        drawPixelText(px, "ЧУДО", 0, -22, "#c84f14", { align: "center", scale: 1, gap: 1 });

        // Тёплая витрина свежей выпечки слева + дверь пекарни
        px(-41, -18, 16, 11, "#4d3124");
        px(-40, -17, 14, 9, "#ffe28a");
        px(-39, -15, 12, 2, "#fff5cc");
        px(-38, -12, 3, 2, "#c96f28"); // круассаны!
        px(-33, -12, 3, 2, "#e08e36");
        px(-28, -12, 3, 2, "#b55d1e");
        // Входная дверь и пандус
        px(-9, -17, 14, 17, "#4d3124");
        px(-8, -16, 12, 16, "#eef3f8");
        px(-7, -15, 10, 14, "#ffd97d");
        px(-14, -2, 24, 3, "#6c727d");
        px(-14, -2, 24, 1, isWinter ? "#eef6ff" : "#a1a8b5");
        // Справа витрина цветочной/соседней двери
        px(27, -17, 12, 16, "#4d3124");
        px(28, -16, 10, 14, "#e8f0f7");
        px(29, -15, 8, 12, "#7ca5c7");
        break;
      }

      case "arena_pc": {
        // КИБЕРКЛУБ «АРЕНА 24/7» (photo_19..23):
        // тёмный графитовый фасад, широкая чёрная вывеска со стильной белой «АРЕНА»,
        // 2 алых логотипа AK по бокам, панорамные белые витрины и дверь «24/7»!
        const O = "#0f1014";
        const glow = 0.8 + 0.2 * Math.sin(time * 4.0);
        drawBuildingGroundShadow(px, -58, 58, 12, 42);

        px(-60, -1, 120, 2, isWinter ? "#cfe0f5" : "#4b515c");

        draw3DSideWall(px, 58, -36, 0, 12, {
          out: O, wall: "#252830", wallDark: "#191b22", plinth: "#121318",
        }, { plinthH: 5, winter: isWinter });
        draw3DFlatRoof(px, -58, 58, -36, 12, {
          out: O, parapet: "#353a47", deck: "#1e2129",
        }, { paraH: 3, winter: isWinter });

        // Верхняя тёмная фризовая панель вывески
        px(-58, -36, 116, 15, O);
        px(-57, -35, 114, 13, "#1b1d24");
        px(-57, -35, 114, 1, "#383d4a");
        px(-57, -23, 114, 1, glow > 0.88 ? "#e63946" : "#9c1e28");

        // Красные эмблемы «AK» по краям вывески (photo_19!)
        drawPixelText(px, "AK", -48, -31, glow > 0.88 ? "#ff4d5a" : "#e32636", { scale: 1, gap: 1, shadow: "#38080c" });
        drawPixelText(px, "AK", 40, -31, glow > 0.88 ? "#ff4d5a" : "#e32636", { scale: 1, gap: 1, shadow: "#38080c" });

        // Светящаяся белая надпись «АРЕНА 24/7» в центре
        drawPixelDitherHalo(px, 0, -29, 32, 6, "rgba(255, 65, 85, 0.22)", "rgba(120, 200, 255, 0.14)");
        drawPixelText(px, "АРЕНА 24/7", 0, -31, "#ffffff", { align: "center", scale: 1, gap: 1, shadow: "#12151f" });

        // Панорамный 1-й этаж с белыми пластиковыми рамами (photo_19 & photo_20!)
        px(-58, -21, 116, 21, O);
        px(-57, -20, 114, 19, "#2d323d");
        // Стеклянные витрины с неоновыми отблесками игровых мониторов внутри!
        const panes = [-53, -38, -23, 12, 27, 42];
        panes.forEach((wx, idx) => {
          px(wx, -19, 13, 17, "#f0f4f8");
          px(wx + 1, -18, 11, 15, "#1a2230");
          // Неоновый отсвет мониторов внутри (жёлтый/синий/красный, как в photo_21..22!)
          px(wx + 2, -12, 4, 4, idx % 3 === 0 ? "#4cc9f0" : (idx % 3 === 1 ? "#ffb703" : "#e63946"));
          px(wx + 7, -11, 4, 3, idx % 2 === 0 ? "#ff4d6d" : "#72efdd");
          px(wx + 2, -17, 3, 2, "rgba(200,235,255,0.28)");
        });

        // Двойная белая стеклянная входная дверь с красным «24/7»
        px(-10, -20, 20, 20, "#f0f4f8");
        px(-9, -19, 8, 18, "#18202c");
        px(1, -19, 8, 18, "#18202c");
        px(2, -13, 6, 3, "#e32636"); // красная наклейка АРЕНА 24/7
        drawPixelDitherHalo(px, 0, -4, 16, 6, "rgba(255, 70, 90, 0.22)", "rgba(80, 190, 255, 0.12)");
        // Внешний кондиционер справа (как на photo_19!)
        px(48, -14, 7, 5, "#dce3ec");
        px(49, -13, 3, 3, "#4f5666");
        break;
      }

      case "dance_10studio": {
        // ТАНЦЕВАЛЬНАЯ СТУДИЯ «10STUDIO» (photo_25):
        // тёплый терракотовый кирпич + изогнутое сине-зеркальное стеклянное крыло справа
        // и стильный голубо-стальной входной портик с треугольной крышей!
        const O = "#291d1c";
        drawBuildingGroundShadow(px, -54, 54, 12, 56);

        px(-56, -1, 112, 2, isWinter ? "#cfe0f5" : "#6c7380");

        draw3DSideWall(px, 54, -48, 0, 12, {
          out: O, wall: "#8f4e3c", wallDark: "#6e3b2d", plinth: "#3d3a3a", win: "#3d6a91", lit: "#ffd97d",
        }, { plinthH: 6, floors: 2, winter: isWinter });
        draw3DFlatRoof(px, -54, 54, -48, 12, {
          out: O, parapet: "#b86b52", deck: "#525866",
        }, { paraH: 3, winter: isWinter });

        // Левый кирпичный корпус (терракота)
        px(-54, -48, 56, 48, O);
        px(-53, -47, 54, 46, "#a65540");
        for (let ky = -44; ky <= -8; ky += 3) {
          const off = ((ky + 50) % 6 === 0) ? 0 : 2;
          for (let kx = -51 + off; kx < 0; kx += 5) {
            px(kx, ky, 3, 2, ((kx + ky) & 2) === 0 ? "#bd6851" : "#8f4432");
          }
        }
        [-44, -28].forEach((wx) => {
          px(wx, -38, 10, 11, "#2c313d");
          px(wx + 1, -37, 8, 9, "#eef2f7");
          px(wx + 2, -36, 6, 7, "#ffdf85");
          px(wx + 5, -36, 1, 7, "#eef2f7");
        });

        // Правое эффектное витражное синее крыло (как на photo_25!)
        px(2, -48, 52, 48, O);
        px(3, -47, 50, 46, "#9c5644");
        px(6, -39, 44, 30, "#242c38");
        px(7, -38, 42, 28, "#4d789e");
        px(9, -36, 12, 24, "#6fa2cc");
        px(23, -36, 12, 24, "#5d90ba");
        px(37, -36, 10, 24, "#7db2de");
        for (let gx = 15; gx <= 42; gx += 11) px(gx, -38, 1, 28, "#222936");
        px(7, -25, 42, 1, "#222936");
        // Розовый/золотой отблеск танцзала внутри
        drawPixelDitherHalo(px, 28, -22, 18, 9, "rgba(255, 175, 205, 0.20)", "rgba(255, 224, 150, 0.12)");

        // Центральный голубо-серый входной портик с треугольной крышей (photo_25!)
        px(-16, -34, 24, 34, "#1e2a36");
        px(-15, -33, 22, 32, "#4f728f");
        draw3DPitchedRoof(px, -18, 10, -34, 4, 8, {
          out: "#2a2b30", dark: "#9e988e", mid: "#ccc6ba", light: "#e3ded4", hi: "#f5f1e8", ridge: "#6b6760",
        }, { winter: isWinter, overhang: 1, noSideHip: true });

        // Стильная вывеска «10STUDIO»
        px(-21, -28, 34, 8, "#18141c");
        px(-20, -27, 32, 6, "#282230");
        drawPixelText(px, "10STUDIO", -4, -26, "#ffe89e", { align: "center", scale: 1, gap: 0, shadow: "#120c14" });

        // Входная стеклянная дверь
        px(-10, -18, 14, 18, "#202630");
        px(-9, -17, 12, 17, "#ffd97d");
        px(-4, -17, 1, 17, "#202630");
        px(-13, -1, 20, 2, isWinter ? "#eef6ff" : "#9ba3b0");
        break;
      }

      case "tsum_ddx": {
        // ПЕРМСКИЙ ЦУМ · DDX FITNESS · ВКУСНО — И ТОЧКА (photo_28):
        // монументальный кремово-белый фасад с вертикальными витражами,
        // знаменитая ЗЕЛЁНАЯ крышная вывеска «ЦУМ», коричневый фриз 1 этажа с «ВКУСНО — И ТОЧКА» и «DDX FITNESS»!
        const O = "#2c2b29";
        drawBuildingGroundShadow(px, -74, 74, 14, 68);

        px(-76, -1, 152, 2, isWinter ? "#cfe0f5" : "#6c7380");

        draw3DSideWall(px, 74, -56, 0, 14, {
          out: O, wall: "#b5b0a4", wallDark: "#969186", plinth: "#4f3b2e", win: "#405c78", lit: "#ffd97d",
        }, { plinthH: 14, floors: 3, winter: isWinter });
        draw3DFlatRoof(px, -74, 74, -56, 14, {
          out: O, parapet: "#e8e3d8", deck: "#616875",
        }, { paraH: 3, winter: isWinter });

        // ЗНАМЕНИТАЯ ЗЕЛЁНАЯ ВЫВЕСКА «ЦУМ» НА КРЫШЕ!
        px(-22, -70, 44, 12, "#13331e");
        px(-21, -69, 42, 10, "#1d5c32");
        drawPixelDitherHalo(px, 0, -64, 22, 6, "rgba(100, 235, 140, 0.22)", "rgba(80, 200, 120, 0.10)");
        drawPixelText(px, "ЦУМ", 0, -69, "#6ee88c", { align: "center", scale: 2, gap: 2, shadow: "#0b2413" });

        // Монументальный светло-кремовый фасад ЦУМа
        px(-74, -56, 148, 56, O);
        px(-73, -55, 146, 54, "#e6e1d6");
        px(-73, -55, 146, 2, "#f5f1e8");
        // Декоративные узкие прорези под самым карнизом (photo_28!)
        for (let sx = -64; sx <= 64; sx += 12) px(sx, -51, 2, 4, "#3b3a36");

        // Высокие вертикальные зеркальные витражи с белыми пилонами (6 пролётов, photo_28!)
        for (let bi = 0; bi < 6; bi++) {
          const bx = -66 + bi * 22;
          px(bx, -45, 16, 28, "#222a36");
          px(bx + 1, -44, 14, 26, "#4d7196");
          px(bx + 2, -43, 5, 24, "#74a1cc");
          // Неоновый фиолетово-оранжевый отблеск DDX внутри правых витражей!
          if (bi >= 3) {
            px(bx + 2, -32, 12, 8, bi === 4 ? "rgba(155, 89, 255, 0.55)" : "rgba(255, 136, 51, 0.48)");
          }
          // Декоративная сетка-узор
          px(bx + 7, -44, 1, 26, "#2c3442");
          px(bx + 1, -35, 14, 1, "#2c3442");
          px(bx + 1, -26, 14, 1, "#2c3442");
        }

        // Тёплый коричнево-бронзовый фриз 1-го этажа («ВКУСНО — И ТОЧКА» + «DDX FITNESS»!)
        px(-73, -17, 146, 7, "#382214");
        px(-72, -16, 144, 5, "#8a522d");
        drawPixelText(px, "ВКУСНО", -38, -16, "#ffe8b3", { align: "center", scale: 1, gap: 1, shadow: "#2b160a" });
        // Неоновый акцент DDX справа (фиолетовый + оранжевый + бирюза, photo_29..32!)
        px(16, -16, 48, 5, "#2b183d");
        drawPixelText(px, "DDX", 28, -16, "#ffb703", { align: "center", scale: 1, gap: 1 });
        drawPixelText(px, "GYM", 50, -16, "#56cfe1", { align: "center", scale: 1, gap: 1 });

        // Стеклянные витрины 1-го этажа и главный вход ЦУМ / DDX
        px(-72, -10, 144, 10, "#242830");
        for (let vx = -68; vx <= 58; vx += 18) {
          px(vx, -9, 14, 8, vx >= 18 ? "#7a4cc2" : (vx >= -14 && vx <= 4 ? "#ffe596" : "#5e7d99"));
        }
        // Центральный вход (светящийся золотой портал!)
        drawPixelDitherHalo(px, 0, -4, 18, 6, "rgba(255, 224, 130, 0.25)", "rgba(255, 190, 90, 0.14)");
        px(-12, -10, 24, 10, "#1c2026");
        px(-10, -9, 20, 9, "#fff0bd");
        px(-1, -9, 2, 9, "#2d323d");
        px(-18, -1, 36, 2, isWinter ? "#eef6ff" : "#a1a8b5");
        break;
      }

      case "newyear_tree": {
        drawUnifiedShadow(px, { kind: "tree", rootR: 6, rx: 18, ry: 5, trunkH: 22 });
        px(-4, -5, 8, 7, "#362016");
        px(-3, -5, 6, 6, "#66402b");
        px(-1, -4, 2, 5, "#8a5a3c");

        const tiers = [
          { ty: -6, hw: 21, h: 10 },
          { ty: -15, hw: 17, h: 9 },
          { ty: -23, hw: 13, h: 9 },
          { ty: -31, hw: 9, h: 8 },
          { ty: -38, hw: 5, h: 7 },
        ];
        tiers.forEach((tr) => {
          for (let row = 0; row < tr.h; row++) {
            const w = Math.max(1, tr.hw - Math.floor((row * tr.hw) / (tr.h + 1)));
            const ry = tr.ty - row;
            px(-w - 1, ry, w * 2 + 2, 1, "#183328");
            px(-w, ry, w * 2, 1, row < 2 ? "#1c4a35" : row < 5 ? "#286b4c" : "#3b8f68");
            if (row >= 3 && w > 2) px(-w + 1, ry, Math.max(1, Math.floor(w * 0.65)), 1, "#54b082");
          }
          px(-tr.hw + 2, tr.ty - tr.h + 2, Math.max(2, Math.floor(tr.hw * 0.45)), 1, "#eef6ff");
          px(Math.floor(tr.hw * 0.4), tr.ty - tr.h + 2, Math.max(2, Math.floor(tr.hw * 0.45)), 1, "#eef6ff");
        });

        const starGlow = Math.sin(time * 5) > 0;
        drawPixelDitherHalo(px, 0, -48, 8, 8, "rgba(255, 224, 102, 0.30)", "rgba(255, 210, 90, 0.16)");
        px(-1, -52, 2, 7, starGlow ? "#fff7bd" : "#f2c54b");
        px(-4, -49, 8, 2, starGlow ? "#fff7bd" : "#f2c54b");
        px(-2, -50, 4, 4, "#ffe066");
        px(-1, -49, 2, 2, "#ffffff");

        const bulbCols = ["#ff4d6d", "#ffe066", "#72efdd", "#ff99c8"];
        const bulbs = [
          [-14, -9], [-5, -8], [4, -10], [13, -8],
          [-11, -18], [-2, -17], [7, -18], [11, -16],
          [-8, -26], [2, -25], [7, -26],
          [-4, -34], [3, -33], [-1, -40],
        ];
        bulbs.forEach(([bx, by], i) => {
          const on = Math.sin(time * 4.2 + i * 1.1) > -0.2;
          const col = bulbCols[i % bulbCols.length];
          if (on) {
            px(bx - 1, by, 4, 2, "rgba(255, 240, 180, 0.28)");
            px(bx, by - 1, 2, 4, "rgba(255, 240, 180, 0.28)");
          }
          px(bx, by, 2, 2, on ? col : "#2a3f36");
          if (on) px(bx, by, 1, 1, "#ffffff");
        });

        // Подарки у подножия ёлки
        px(-17, -4, 7, 6, "#3b1b26"); px(-16, -3, 5, 4, "#ff4d6d"); px(-14, -3, 1, 4, "#ffe066"); px(-15, -5, 3, 1, "#ffe066");
        px(10, -4, 7, 6, "#1b2e47"); px(11, -3, 5, 4, "#4fa8eb"); px(13, -3, 1, 4, "#ffffff"); px(12, -5, 3, 1, "#ffffff");
        px(-6, -3, 6, 5, "#422b15"); px(-5, -2, 4, 3, "#f2c54b"); px(-4, -2, 2, 3, "#ff4d6d");
        break;
      }

      case "happiness_sign":
      case "kama_sign":
        drawHappinessSign(ctx, x, y, s, time);
        break;

      default:
        drawCottage(ctx, x, y, s, isWinter);
    }
  }

  function drawGopnik() {}

  /* ==================== СПРАЙТЫ STARDEW VALLEY ДЛЯ ТРОПИНКИ И ЛЕТНИХ ЛОКАЦИЙ ==================== */
  function drawRoundTree(ctx, x, y, s, season) {
    const px = pxHelper(ctx, x, y, s);
    drawUnifiedShadow(px, { kind: "tree", rootR: 5, rx: 12, ry: 4, trunkH: 16 });

    if (season === "winter") {
      // Зимнее заснеженное раскидистое деревце с корнями и снегом у основания
      px(-3, -15, 6, 16, "#36251c");
      px(-6, -2, 12, 3, "#36251c");
      px(-7, -1, 3, 2, "#36251c");
      px(4, -1, 3, 2, "#36251c");
      px(-2, -14, 4, 14, "#5e4334");
      px(-5, -1, 10, 1, "#5e4334");
      px(-2, -14, 1, 14, "#7d5b48");
      drawTreeBaseGrass(px, "winter", x);
      for (let i = 0; i < 7; i++) {
        px(-3 - i, -15 - i, 3, 2, "#36251c");
        px(-2 - i, -15 - i, 1, 1, "#705140");
        px(1 + i, -16 - i, 3, 2, "#36251c");
        px(2 + i, -16 - i, 1, 1, "#705140");
      }
      px(-1, -25, 3, 10, "#36251c");
      px(0, -24, 1, 9, "#705140");
      // Шапочки снега на ветках
      px(-9, -22, 4, 1, "#eef5fc");
      px(6, -23, 4, 1, "#eef5fc");
      px(-2, -26, 4, 1, "#ffffff");
      px(-2, -16, 4, 1, "#dce8f7");
      return;
    }

    const palettes = {
      // Весна: пышные цветущие розово-белые яблони/вишни (ярко отличается от изумрудного лета!)
      spring: { out: "#542238", trunkOut: "#422a1b", trunk: "#82583a", trunkHi: "#a67551", deep: "#b55078", mid: "#eb82a8", light: "#ffb8d2", hi: "#ffe8f1", dot: "#ffffff" },
      // Лето: глубокая сочная изумрудная крона июля
      summer: { out: "#112b15", trunkOut: "#382115", trunk: "#694126", trunkHi: "#8c5a38", deep: "#154720", mid: "#286e2e", light: "#4aa142", hi: "#7ed15e", dot: "#ffe066" },
      autumn: { out: "#472112", trunkOut: "#3b2215", trunk: "#6e4429", trunkHi: "#915f3d", deep: "#963316", mid: "#d46522", light: "#f2a433", hi: "#ffd966", dot: "#fff099" },
    };
    const p = palettes[season] || palettes.summer;

    // Толстый ствол Stardew с расходящимися корнями и пучками травы вокруг корней
    px(-4, -14, 8, 15, p.trunkOut);
    px(-6, -2, 12, 3, p.trunkOut);
    px(-8, -1, 4, 2, p.trunkOut);
    px(4, -1, 4, 2, p.trunkOut);
    px(-3, -13, 6, 13, p.trunk);
    px(-5, -2, 10, 2, p.trunk);
    px(-7, -1, 3, 1, p.trunk);
    px(4, -1, 3, 1, p.trunk);
    px(-2, -12, 2, 12, p.trunkHi);
    px(-5, -1, 2, 1, p.trunkHi);
    drawTreeBaseGrass(px, season || "summer", x);

    // Богатая многокластерная крона Stardew (4 оттенка + свет сверху-слева!)
    const puffs = [
      { cx: -9, cy: -16, rx: 6, ry: 5 },
      { cx: 9, cy: -16, rx: 6, ry: 5 },
      { cx: -6, cy: -24, rx: 7, ry: 6 },
      { cx: 6, cy: -24, rx: 7, ry: 6 },
      { cx: 0, cy: -28, rx: 8, ry: 6 },
      { cx: 0, cy: -18, rx: 10, ry: 6 },
    ];
    puffs.forEach((pf) => drawPixelOval(px, pf.cx, pf.cy, pf.rx + 1, pf.ry + 1, p.out));
    puffs.forEach((pf) => drawPixelOval(px, pf.cx, pf.cy + 1, pf.rx, pf.ry - 1, p.deep));
    puffs.forEach((pf) => drawPixelOval(px, pf.cx, pf.cy, pf.rx - 1, pf.ry - 1, p.mid));
    drawPixelOval(px, -4, -27, 6, 4, p.light);
    drawPixelOval(px, 4, -24, 5, 3, p.light);
    drawPixelOval(px, -7, -18, 4, 3, p.light);
    drawPixelOval(px, -5, -29, 4, 2, p.hi);
    drawPixelOval(px, 2, -27, 3, 2, p.hi);
    px(-9, -20, 3, 2, p.hi);
    // Теневые просветы листвы для глубины
    px(-2, -14, 3, 2, p.deep);
    px(5, -16, 3, 2, p.deep);
    if (p.dot) {
      px(-7, -23, 2, 2, p.dot);
      px(3, -28, 2, 2, p.dot);
      px(7, -18, 2, 2, p.dot);
      px(-1, -18, 2, 2, p.dot);
      px(-4, -30, 2, 1, "#ffffff");
    }
  }

  function drawBush(ctx, x, y, s, season) {
    const px = pxHelper(ctx, x, y, s);
    drawSunShadow(px, -8, 8, 1, 10, { winter: season === "winter", scale: 0.35, slant: 1.4 });
    const palettes = {
      winter: { out: "#2a3c4a", dark: "#3b5957", mid: "#567d75", light: "#c8dcf0", hi: "#f0f7ff" },
      spring: { out: "#33591f", dark: "#5fa334", mid: "#92db56", light: "#c4f27c", hi: "#ffb8d0" },
      summer: { out: "#122b15", dark: "#16471f", mid: "#286e2e", light: "#4ba142", hi: "#7ed15e" },
      autumn: { out: "#472112", dark: "#8c3d18", mid: "#c76c24", light: "#eba838", hi: "#ffd966" },
    };
    const p = palettes[season] || palettes.summer;
    drawPixelOval(px, -5, -3, 5, 4, p.out);
    drawPixelOval(px, 5, -3, 5, 4, p.out);
    drawPixelOval(px, 0, -5, 7, 5, p.out);
    drawPixelOval(px, -5, -2, 4, 3, p.dark);
    drawPixelOval(px, 5, -2, 4, 3, p.dark);
    drawPixelOval(px, 0, -4, 6, 4, p.mid);
    drawPixelOval(px, -2, -6, 4, 2, p.light);
    drawPixelOval(px, 3, -5, 3, 2, p.light);
    px(-4, -7, 3, 1, p.hi);
    if (season === "spring") {
      px(-5, -4, 2, 1, "#ffb3cc");
      px(3, -3, 2, 1, "#fff099");
      px(0, -7, 1, 1, "#ffffff");
    } else if (season === "summer") {
      // Ягодки на летнем кустике
      px(-4, -3, 1, 1, "#e63956");
      px(3, -4, 1, 1, "#e63956");
      px(0, -2, 1, 1, "#ff6b85");
    }
  }

  function drawRock(ctx, x, y, s, winter) {
    const px = pxHelper(ctx, x, y, s);
    drawUnifiedShadow(px, { kind: "oval", rx: 7, ry: 2, castY: 2, yBase: 0 });
    drawPixelOval(px, 0, -2, 7, 4, "#363c4a");
    drawPixelOval(px, 0, -2, 6, 3, "#6e7687");
    drawPixelOval(px, -1, -3, 5, 2, "#97a0b3");
    px(-4, -4, 4, 1, winter ? "#eef5fc" : "#c5cddc");
    if (!winter) {
      // Капелька мха снизу
      px(-5, 0, 3, 1, "#4e8a38");
      px(2, 0, 2, 1, "#3f732c");
    }
  }

  function drawSnowMound(ctx, x, y, s) {
    const px = pxHelper(ctx, x, y, s);
    drawUnifiedShadow(px, { kind: "oval", rx: 7, ry: 2, castY: 2, yBase: 0 });
    drawPixelOval(px, -4, -2, 5, 3, "#687e9e");
    drawPixelOval(px, 4, -2, 5, 3, "#687e9e");
    drawPixelOval(px, 0, -4, 6, 4, "#687e9e");
    drawPixelOval(px, -4, -2, 4, 2, "#c6d5ea");
    drawPixelOval(px, 4, -2, 4, 2, "#c6d5ea");
    drawPixelOval(px, 0, -4, 5, 3, "#e3edf9");
    px(-4, -6, 6, 1, "#ffffff");
  }

  function drawFlowers(ctx, x, y, s, season) {
    const px = pxHelper(ctx, x, y, s);
    if (season === "autumn") {
      px(-6, -1, 4, 2, "#bf491d");
      px(-2, 0, 4, 2, "#e8942a");
      px(3, -2, 4, 2, "#f5cc4c");
      px(-4, -3, 3, 2, "#9e2e16");
      px(1, -3, 3, 2, "#d97024");
      return;
    }
    const cols = season === "spring"
      ? ["#ff99bd", "#ffffff", "#ffe470", "#d4b3ff"]
      : ["#ff5978", "#ffe066", "#7cc6fe", "#ffffff"];
    const spots = [[-6, -2], [-2, 0], [3, -2], [0, -4], [6, 0], [-4, 1]];
    spots.forEach(([fx, fy], idx) => {
      px(fx, fy + 1, 1, 2, "#35732b");
      px(fx - 1, fy, 3, 1, cols[idx % cols.length]);
      px(fx, fy - 1, 1, 3, cols[idx % cols.length]);
      px(fx, fy, 1, 1, "#fff6b0");
    });
  }

  function drawBench(ctx, x, y, s, withHeart, t) {
    const px = pxHelper(ctx, x, y, s);
    drawSunShadow(px, -15, 15, 1, 10, { scale: 0.35, slant: 1.45 });
    // Кованые ножки и подлокотники (увеличенная двухместная ширина ~32 арт-px, чтобы оба помещались с запасом!)
    px(-14, -7, 3, 9, "#2d2428");
    px(11, -7, 3, 9, "#2d2428");
    px(-1, -3, 2, 5, "#2d2428");
    px(-13, -6, 1, 7, "#52464d");
    px(12, -6, 1, 7, "#52464d");
    // Тёплые медовые доски сиденья и спинки (Stardew oak)
    px(-16, -5, 32, 4, "#3d2415");
    px(-15, -4, 30, 2, "#b57644");
    px(-15, -4, 30, 1, "#d99d66");
    px(-16, -12, 32, 7, "#3d2415");
    px(-15, -11, 30, 2, "#cf9057");
    px(-15, -11, 30, 1, "#e6b078");
    px(-15, -8, 30, 2, "#9c6036");
    if (withHeart) {
      const sway = Math.round(Math.sin((t || 0) * 2.6));
      px(12, -19, 1, 8, "#3a2e38");
      const hx = x + (9 + sway) * s;
      const hy = y - 25 * s;
      drawPixelHeart(ctx, hx, hy, Math.max(1, Math.round(s * 0.9)), "#ff4268", "#ffb3c6");
    }
  }

  function drawChest(ctx, x, y, s, opts) {
    // Классический деревянный сундук в стиле Stardew Valley (18×13 арт-px, БЕЗ фиолетового пьедестала!)
    const o = opts || {};
    const px = pxHelper(ctx, x, y, s);
    drawSunShadow(px, -9, 9, 1, 14, { scale: 0.30, slant: 1.45 });
    const t = o.t || 0;
    const pulse = 0.5 + 0.5 * Math.sin(t * 3.6);
    const open = !!o.open;
    const locked = !!o.locked;

    // Единая тень сундука уже отрисована через drawUnifiedShadow без двойного наложения

    // Тёплое золотое сияние, если это следующий доступный сундук
    if (o.glow && !locked) {
      drawPixelDitherHalo(
        px, 0, -6, 13, 9,
        pulse > 0.5 ? "rgba(255, 234, 140, 0.28)" : "rgba(255, 212, 102, 0.18)",
        "rgba(255, 244, 190, 0.18)"
      );
    }

    const O = "#3d2415";
    // Корпус сундука (18×13 арт-px от -9..+9, -13..0)
    px(-9, -12, 18, 13, O);
    // Нижние дубовые доски
    px(-8, -7, 16, 7, "#8c5226");
    px(-8, -6, 16, 2, "#ad6a34");
    px(-8, -3, 16, 1, "#6b3b19");
    px(-8, -1, 16, 1, "#572e12");

    // Тёмные железные вертикальные обручи + золотые заклёпки/уголки
    px(-6, -11, 2, 11, "#2f3440");
    px(-6, -11, 1, 11, "#4d5569");
    px(4, -11, 2, 11, "#2f3440");
    px(4, -11, 1, 11, "#4d5569");
    // Золотые уголки корпуса
    px(-8, -2, 2, 2, "#d99d26");
    px(6, -2, 2, 2, "#d99d26");

    if (open) {
      // Приоткрытая выпуклая крышка с тёплым золотым сиянием внутри!
      px(-9, -18, 18, 6, O);
      px(-8, -17, 16, 4, "#75431f");
      px(-8, -17, 16, 1, "#b8743b");
      px(-6, -17, 2, 4, "#383f4f");
      px(4, -17, 2, 4, "#383f4f");
      // Сияние сокровищ внутри
      px(-8, -12, 16, 5, "#f5be2c");
      px(-6, -11, 12, 3, "#fff099");
      px(-3, -10, 6, 2, "#ffffff");
      // Искорка над открытым сундуком
      const sy = -20 - Math.round(pulse * 2);
      px(0, sy, 1, 3, "#fff8c2");
      px(-1, sy + 1, 3, 1, "#fff8c2");
    } else {
      // Закрытая выпуклая крышка сундука (3/4 вид сверху!)
      px(-8, -13, 16, 1, O);
      px(-8, -12, 16, 5, "#a86732");
      px(-7, -12, 14, 2, "#d18f52"); // блик дуги крышки
      px(-5, -12, 10, 1, "#ebae6e");
      px(-8, -8, 16, 1, O);          // линия стыка крышки
      // Железные обручи на крышке
      px(-6, -12, 2, 4, "#3a404f");
      px(4, -12, 2, 4, "#3a404f");
      // Золотой замок в центре
      px(-2, -10, 4, 5, O);
      px(-1, -9, 2, 3, locked ? "#a8b0bf" : "#f7cc3e");
      px(-1, -9, 1, 1, locked ? "#e2e8f2" : "#fff7bd");
      px(0, -7, 1, 1, "#573210");
    }

    // Искры по бокам, если сундук активен и не заблокирован
    if (o.glow && !open && !locked) {
      const spOff = Math.round(Math.sin(t * 5) * 2);
      px(-11, -13 + spOff, 1, 3, "#fff6b3");
      px(-12, -12 + spOff, 3, 1, "#fff6b3");
      px(10, -9 - spOff, 1, 3, "#fff6b3");
      px(9, -8 - spOff, 3, 1, "#fff6b3");
    }

    // Маленький замочек над сундуком, если условие главы ещё не выполнено
    if (locked && !open) {
      const ly = -21 + Math.round(Math.sin(t * 3.2));
      px(-2, ly - 3, 4, 3, "#2b2f3a");
      px(-1, ly - 2, 2, 2, "#d8e0ed");
      px(-3, ly, 6, 5, "#2b2f3a");
      px(-2, ly + 1, 4, 3, "#f2c54b");
      px(-2, ly + 1, 2, 1, "#fff2a6");
      px(0, ly + 2, 1, 2, "#593712");
    }
  }

  function drawHouseSmall(ctx, x, y, s, roof, winter) {
    const PK = window.PixelKit;
    const step = Math.max(1, Math.round(s));
    const bx = Math.round(x / step) * step;
    const by = Math.round(y / step) * step;
    const px = pxHelper(ctx, bx, by, step);

    drawBuildingGroundShadow(px, -22, 22, 10, 38);
    draw3DSideWall(px, 22, -25, 0, 10, {
      out: "#4a4035", wall: "#b8ac90", wallDark: "#998e75", plinth: "#54504b",
    }, { plinthH: 4, floors: 1, winter: !!winter });

    const rPal = (PK && PK.PAL.roof[roof || "red"]) || {
      out: "#45151e", dark: "#7a2331", mid: "#a83445", light: "#cc4b5b", hi: "#e3707e", ridge: "#5e1a25",
    };
    if (PK) {
      PK.sidingWall(ctx, bx - 21 * step, by - 25 * step, 42 * step, 25 * step, PK.PAL.wall.cream, step, false);
      px(-22, -25, 44, 1, PK.PAL.wall.cream.out);
      px(-22, -25, 1, 26, PK.PAL.wall.cream.out);
      px(21, -25, 1, 26, PK.PAL.wall.cream.out);
      px(-22, 0, 44, 1, PK.PAL.wall.cream.out);
      px(-21, -4, 42, 4, "#7a7570");
      px(-21, -4, 42, 1, "#9c968e");
      px(-21, -24, 42, 2, "rgba(30, 20, 40, 0.22)");

      PK.door(ctx, bx - 4 * step, by - 17 * step, 9 * step, 17 * step, { fill: "#7a4a2b", hi: "#a3673f" }, step);
      px(-6, 0, 13, 1, "#9c948a");

      PK.window(ctx, bx - 18 * step, by - 19 * step, 9 * step, 9 * step, { lit: true }, step);
      PK.window(ctx, bx + 9 * step, by - 19 * step, 9 * step, 9 * step, { lit: !!winter }, step);
      if (!winter) {
        px(-18, -9, 9, 2, "#6e4226");
        px(-17, -10, 2, 1, "#ff7a94");
        px(-13, -10, 2, 1, "#ffe066");
      }
    } else {
      px(-22, -25, 44, 26, "#4a4035");
      px(-21, -24, 42, 24, "#ebe3ce");
    }
    // Настоящая объёмная 3D скатная крыша (накрывает И фасад -22..+22, И боковую 3D-стену +22..+32!) + кирпичная труба
    draw3DPitchedRoof(px, -22, 22, -25, 10, 15, rPal, { winter: !!winter });
    px(11, -45, 6, 9, "#3d1e16");
    px(12, -44, 4, 7, "#a8573c");
    px(15, -44, 1, 7, "#753723");
    if (winter) px(11, -46, 6, 2, "#f0f7ff");
  }

  function drawPhotoSign(ctx, x, y, s, img) {
    const px = pxHelper(ctx, x, y, s);
    drawUnifiedShadow(px, { kind: "oval", rx: 2, ry: 1, castY: 6, yBase: 0, topRx: 7, topRy: 2 });
    // Дубовый столбик
    px(-2, -9, 4, 11, "#3d2415");
    px(-1, -8, 2, 9, "#8c5733");
    px(-1, -8, 1, 9, "#b37649");
    // Полароидная карточка в деревянной рамке с козырьком
    px(-11, -31, 22, 3, "#3d2415");
    px(-10, -30, 20, 2, "#a3673c");
    px(-10, -29, 20, 22, "#3d2415");
    px(-9, -28, 18, 20, "#f7f4eb");
    const step = Math.max(1, Math.round(s));
    const bx = Math.round(x / step) * step;
    const by = Math.round(y / step) * step;
    const fx = bx - 7 * step;
    const fy = by - 26 * step;
    const fw = 14 * step;
    const fh = 14 * step;

    if (img && img.complete && img.naturalWidth > 0) {
      const iw = img.naturalWidth;
      const ih = img.naturalHeight;
      const side = Math.min(iw, ih);
      const sx = (iw - side) / 2;
      const sy = Math.max(0, (ih - side) * 0.28);
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(img, sx, sy, side, side, fx, fy, fw, fh);
      ctx.restore();
    } else {
      px(-7, -26, 14, 14, "#303647");
      drawPixelHeart(ctx, bx - 4 * step, by - 22 * step, Math.max(1, step), "#ff5c7c", "#ffb3c6");
    }
    ctx.strokeStyle = "#3d2415";
    ctx.lineWidth = Math.max(1, Math.round(step * 0.5));
    ctx.strokeRect(fx, fy, fw, fh);
  }

  function drawMailbox(ctx, x, y, s, color) {
    const px = pxHelper(ctx, x, y, s);
    drawUnifiedShadow(px, { kind: "oval", rx: 2, ry: 1, castY: 5, yBase: 0, topRx: 4, topRy: 2 });
    px(-2, -10, 4, 12, "#3d2415");
    px(-1, -9, 2, 10, "#8c5733");
    px(-5, -17, 10, 8, "#222b45");
    px(-4, -16, 8, 6, color || "#3f5fa8");
    px(-4, -16, 8, 2, "#7394db");
    px(4, -15, 2, 3, "#e04652");
  }

  function drawYearSign(ctx, x, y, s) {
    const px = pxHelper(ctx, x, y, s);
    drawUnifiedShadow(px, { kind: "oval", rx: 2, ry: 1, castY: 6, yBase: 0, topRx: 8, topRy: 2 });
    px(-2, -12, 4, 14, "#3d2415");
    px(-1, -11, 2, 12, "#875331");
    px(-13, -24, 26, 13, "#3d2415");
    px(-12, -23, 24, 11, "#9c623b");
    px(-12, -23, 24, 2, "#c28253");
    px(-12, -14, 24, 2, "#6e4226");
  }

  function drawFence(ctx, x, y, s, len, opts) {
    if (window.PixelKit) {
      window.PixelKit.fence(ctx, x, y, (len || 48) * s, opts || {}, s);
    }
  }

  function drawFlowerBed(ctx, x, y, s, season) {
    const px = pxHelper(ctx, x, y, s);
    drawUnifiedShadow(px, { kind: "box", xLeft: -12, xRight: 12, yBase: 0, height: 10, scale: 0.26 });
    // Деревянная клумба-коробок
    px(-12, -6, 24, 8, "#3d2415");
    px(-11, -5, 22, 6, "#8c5834");
    px(-11, -5, 22, 2, "#b5784c");
    px(-10, -4, 20, 3, season === "winter" ? "#dce8f7" : "#4a3322");
    if (season === "winter") {
      px(-8, -5, 16, 2, "#f2f8ff");
      return;
    }
    const cols = season === "autumn"
      ? ["#d95b24", "#f2b838", "#b33219"]
      : ["#ff6b8b", "#ffe066", "#7cc6fe", "#ffffff"];
    for (let i = 0; i < 6; i++) {
      const fx = -9 + i * 3 + (i % 2);
      px(fx, -6, 2, 2, "#3c7d31");
      px(fx, -8, 2, 2, cols[i % cols.length]);
      px(fx, -8, 1, 1, "#fff8cc");
    }
  }

  function drawStump(ctx, x, y, s, winter) {
    const px = pxHelper(ctx, x, y, s);
    drawUnifiedShadow(px, { kind: "oval", rx: 6, ry: 2, castY: 3, yBase: 0 });
    px(-6, -1, 12, 3, "#3d2415");
    px(-5, -6, 10, 7, "#3d2415");
    px(-4, -5, 8, 5, "#784c2e");
    px(-3, -4, 2, 4, "#9c6742");
    // Срез пня сверху
    drawPixelOval(px, 0, -6, 5, 2, "#3d2415");
    drawPixelOval(px, 0, -6, 4, 1, winter ? "#eef5fc" : "#d9b07e");
    if (!winter) px(-1, -6, 2, 1, "#b58550");
  }

  function drawLog(ctx, x, y, s, winter) {
    const px = pxHelper(ctx, x, y, s);
    drawUnifiedShadow(px, { kind: "box", xLeft: -11, xRight: 11, yBase: 0, height: 10, scale: 0.25 });
    px(-11, -5, 22, 6, "#3d2415");
    px(-10, -4, 20, 4, "#75492c");
    px(-10, -4, 20, 1, winter ? "#eef5fc" : "#a36c45");
    // Срез слева
    px(-11, -4, 3, 4, "#c99e6b");
    px(-10, -3, 1, 2, "#8f6239");
    if (!winter) {
      // Мох на бревне
      px(-2, -5, 5, 2, "#4d913a");
      px(-1, -5, 3, 1, "#7cc458");
    }
  }

  function drawPond(ctx, x, y, s, season, t) {
    const px = pxHelper(ctx, x, y, s);
    const isWinter = season === "winter";
    // Берег
    drawPixelOval(px, 0, 0, 32, 16, isWinter ? "#7f96b8" : "#6e5338");
    drawPixelOval(px, 0, 0, 30, 14, isWinter ? "#a9c2e3" : "#40809c");
    drawPixelOval(px, 0, 1, 28, 12, isWinter ? "#cde2f7" : "#4fa0bd");
    drawPixelOval(px, -2, 0, 22, 9, isWinter ? "#dff0fc" : "#63b8d4");

    if (isWinter) {
      // Трещины на льду и заснеженные края
      px(-12, -4, 8, 1, "#ffffff");
      px(-6, -3, 6, 1, "#ffffff");
      px(4, 2, 10, 1, "#9cb8db");
      drawPixelOval(px, -22, -6, 6, 3, "#f0f7ff");
      drawPixelOval(px, 20, 5, 7, 3, "#e6f0fc");
      return;
    }

    // Мерцающие блики на воде
    const sh = Math.round(Math.sin((t || 0) * 2.2) * 2);
    px(-10 + sh, -3, 7, 1, "#b8efff");
    px(6 - sh, 2, 8, 1, "#b8efff");
    px(-4 + sh, 5, 5, 1, "#99e2fa");

    // Кувшинки и розовый лотос
    drawPixelOval(px, -12, 3, 4, 2, "#2f7836");
    px(-11, 2, 2, 1, "#5bb552");
    px(-12, 1, 2, 2, "#ff94b8");
    drawPixelOval(px, 11, -3, 4, 2, "#2f7836");
    px(12, -4, 2, 1, "#5bb552");

    // Камыши у берега
    [[-26, -6], [-23, -8], [24, -5], [27, -7]].forEach(([rx, ry]) => {
      px(rx, ry - 6, 1, 8, "#33692c");
      px(rx - 1, ry - 7, 2, 3, "#6b4226");
    });
  }

  function drawParkFountain(ctx, x, y, s, t) {
    // Многоярусный каменный фонтан площади в стиле Stardew Valley (с резной чашей, бирюзовой водой, дугами струй и пеной!)
    const px = pxHelper(ctx, x, y, s);
    const time = t || 0;

    // 1. Мозаичная каменная площадка вокруг фонтана с терракотовыми ромбами
    drawPixelOval(px, 0, 2, 34, 13, "#544c52");
    drawPixelOval(px, 0, 1, 33, 12, "#b5ada4");
    drawPixelOval(px, 0, 1, 30, 10, "#cbc3ba");
    // Плиточные швы и терракотовые акценты бульвара
    for (let tx = -26; tx <= 26; tx += 8) px(tx, -7, 1, 16, "rgba(112, 102, 96, 0.35)");
    [[-25, 1], [23, 1], [0, 9], [0, -8]].forEach(([ax, ay]) => {
      px(ax - 1, ay, 3, 2, "#b8634a");
      px(ax, ay, 1, 1, "#e0896d");
    });

    // 2. Единая SE-тень и резная каменная чаша нижнего бассейна
    drawUnifiedShadow(px, { kind: "oval", rx: 25, ry: 7, castY: 4, yBase: 3 });
    // Фронтальная каменная стенка бассейна (объёмные тёсаные блоки)
    drawPixelOval(px, 0, 3, 25, 8, "#3d3745");
    drawPixelOval(px, 0, 2, 24, 7, "#7d7787");
    for (let bx = -20; bx <= 18; bx += 6) {
      px(bx, 3, 4, 5, bx < 0 ? "#a39cad" : "#706a7a");
      px(bx + 4, 3, 1, 5, "#595363");
    }
    // Верхний каменный бортик чаши с солнечным бликом слева-сверху
    drawPixelOval(px, 0, -1, 25, 8, "#3d3745");
    drawPixelOval(px, 0, -1, 24, 7, "#c9c3d4");
    drawPixelOval(px, -2, -2, 20, 5, "#e8e3f2");

    // 3. Многотоновая искрящаяся вода в бассейне (4 оттенка лазури + кольца ряби)
    drawPixelOval(px, 0, -1, 21, 5, "#235f85");
    drawPixelOval(px, 0, 0, 20, 4, "#3484ad");
    drawPixelOval(px, -1, 0, 16, 3, "#50aed4");
    drawPixelOval(px, -2, 0, 10, 2, "#82dcf7");

    const rip = Math.round(Math.sin(time * 3.8) * 2);
    px(-15 + rip, -1, 5, 1, "#c4f4ff");
    px(9 - rip, 1, 6, 1, "#c4f4ff");
    px(-6 - rip, 2, 5, 1, "#ffffff");
    px(3 + rip, -2, 4, 1, "#e6fbff");

    // 4. Центральная резная колонна, 2-й ярус чаши и верхушка-финиал
    // Кипящая белая пена у основания колонны
    drawPixelOval(px, 0, 0, 7, 2, "#aeeeff");
    px(-5, 0, 10, 1, "#ffffff");
    // Нижний пьедестал
    px(-5, -11, 10, 11, "#3d3745");
    px(-4, -10, 8, 10, "#8d8699");
    px(-4, -10, 3, 10, "#b8b1c4");
    px(2, -10, 2, 10, "#6c6678");

    // Средняя резная каменная чаша (2-й ярус)
    drawPixelOval(px, 0, -11, 12, 4, "#3d3745");
    drawPixelOval(px, 0, -12, 11, 3, "#9c95a8");
    drawPixelOval(px, -1, -13, 10, 3, "#dfd9eb");
    drawPixelOval(px, 0, -13, 8, 2, "#3993bd");
    px(-5, -13, 10, 1, "#8ce3fc");

    // Верхний шпиль-финиал (3-й ярус)
    px(-3, -19, 6, 6, "#3d3745");
    px(-2, -18, 4, 5, "#9c95a8");
    px(-2, -18, 2, 5, "#dfd9eb");
    px(-1, -21, 2, 3, "#ebe6f5");

    // 5. Струящиеся водопады со 2-й чаши в главный бассейн + живая пена
    const wfPhase = Math.floor(time * 8) % 3;
    [-8, -3, 2, 7].forEach((wx, idx) => {
      px(wx, -10, 2, 10, "#6fd2f2");
      px(wx, -10 + ((wfPhase + idx) % 3) * 3, 1, 3, "#ffffff");
      px(wx + 1, -9 + ((wfPhase + idx + 1) % 3) * 3, 1, 2, "#ccf6ff");
      // Пенные барашки в точке падения струи
      const foamW = ((wfPhase + idx) % 2 === 0) ? 4 : 3;
      px(wx - 1, -1, foamW, 2, "#d4f7ff");
      px(wx, 0, 2, 1, "#ffffff");
    });

    // 6. Анимированные параболические пиксельные дуги воды и брызги!
    const pShift = (time * 4.6) % 1;
    // Верхний фонтанчик из шпиля во 2-ю чашу
    const topLift = Math.round(Math.sin(time * 6) * 1);
    px(-1, -25 - topLift, 2, 4 + topLift, "#b5f0ff");
    px(-1, -26 - topLift, 2, 2, "#ffffff");
    [-1, 1].forEach((dir) => {
      px(dir * 2, -25 - topLift, 2, 1, "#ffffff");
      px(dir * 4, -23 - topLift, 2, 2, "#9be8ff");
      px(dir * 6, -19, 1, 3, "#7cd9f7");
      px(dir * 7, -15, 2, 2, "#ffffff");
    });

    // Широкие боковые параболические струи из центра в нижний бассейн
    [-1, 1].forEach((dir) => {
      const arcPts = [
        [dir * 6, -14],
        [dir * 9, -16],
        [dir * 12, -16],
        [dir * 15, -14],
        [dir * 17, -10],
        [dir * 18, -5],
        [dir * 19, -1],
      ];
      arcPts.forEach(([ax, ay], idx) => {
        const sparkle = ((idx + Math.floor(pShift * 7)) % 3) === 0;
        px(ax - (dir < 0 ? 1 : 0), ay, 2, 2, sparkle ? "#ffffff" : "#8ce2fc");
      });
      // Всплеск и капельки пены на воде по краям
      const splash = Math.round(Math.sin(time * 7 + dir) * 1);
      px(dir * 18 - 1, -1, 4, 2, "#c8f5ff");
      px(dir * 19, -2 + splash, 2, 2, "#ffffff");
      px(dir * 21, -4 - splash, 1, 1, "#ffffff");
      px(dir * 15, -3 + splash, 1, 1, "#dff9ff");
    });
  }

  function swingOffset(t) {
    const wave=Math.sin((t || 0)*2.8);
    return {x:Math.round(wave*2),y:-Math.round(Math.abs(wave))};
  }
  function drawPergola(ctx, x, y, s, t) {
    const px = pxHelper(ctx, x, y, s);
    drawUnifiedShadow(px, { kind: "box", xLeft: -24, xRight: 24, yBase: 0, height: 24, scale: 0.22 });
    // Задняя резная решётка и 4 деревянных столба
    px(-24, -26, 4, 27, "#331e12");
    px(-23, -25, 2, 25, "#6e4226");
    px(20, -26, 4, 27, "#331e12");
    px(21, -25, 2, 25, "#6e4226");
    px(-20, -20, 40, 14, "#4a2c1a");
    for (let gx = -18; gx <= 16; gx += 4) {
      px(gx, -19, 2, 12, "#6e4226");
    }
    // Подвесные качели-лавочка внутри (синхронизировано 1:1 с парой: Math.sin(t * 2.8))
    const {x:swArt,y:liftArt}=swingOffset(t);
    const pSteps = 15;
    for (let ci = 0; ci <= pSteps; ci++) {
      const u = ci / pSteps;
      const col = ci % 2 === 0 ? "#4a5263" : "#262a33";
      px(Math.round(-11 + swArt * u), -24 + ci + Math.round(liftArt * u), 1, 1, col);
      px(Math.round(10 + swArt * u), -24 + ci + Math.round(liftArt * u), 1, 1, col);
    }
    px(-13 + swArt, -9 + liftArt, 26, 4, "#331e12");
    px(-12 + swArt, -8 + liftArt, 24, 2, "#cf8544");
    px(-12 + swArt, -8 + liftArt, 24, 1, "#eba463");
    // Крыша-решётка перголы сверху
    px(-26, -30, 52, 6, "#2b190f");
    px(-25, -29, 50, 4, "#5e3820");
    for (let rx = -22; rx <= 20; rx += 5) {
      px(rx, -29, 2, 4, "#875434");
    }
  }

  function drawYasnayaTower(ctx, x, y, s, variant) {
    // Жилой дом Перми (реалистичный масштаб: 1-й торговый этаж 25 арт-px = 75 world px, намного выше персонажей, 0 левитации!)
    const PK = window.PixelKit;
    const step = Math.max(1, Math.round(s));
    const bx = Math.round(x / step) * step;
    const by = Math.round(y / step) * step;
    const px = pxHelper(ctx, bx, by, step);
    const v = variant || 0;
    const floors = v === 1 ? 4 : 3;
    const levelPitch = 20;
    const bodyH = floors * levelPitch + 8;
    const groundH = 25;
    const topY = -groundH - bodyH;

    drawBuildingGroundShadow(px, -32, 32, 14, bodyH + groundH);

    // 1. Единая 3D боковая правая стена от фундамента (y=0) ровно до карниза фасада (topY)
    draw3DSideWall(px, 32, topY, 0, 14, {
      out: "#453930",
      wall: v === 2 ? "#7a5c44" : "#bd5c22",
      wallDark: v === 2 ? "#5e4633" : "#994818",
      plinth: "#252a33",
      win: "#2c4663",
      lit: "#ffe28a",
    }, { plinthH: groundH - 5, floors: floors, winter: false });
    for (let sx = 0; sx < 13; sx++) {
      const sy = -Math.floor(sx * 0.5);
      px(32 + sx, -groundH + sy, 1, 6, sx === 0 || sx === 12 ? "#453930" : "#b8410d");
      if (sx > 0 && sx < 12) px(32 + sx, -groundH + sy, 1, 1, "#f05e1d");
    }

    // 2. Объёмная 3D плоская крыша с бортиком, накрывающая И фасад (-32..+32), И всю боковую стену (+32..+46)!
    draw3DFlatRoof(px, -32, 32, topY, 14, {
      out: "#453930", parapet: "#e6e0d3", parapetSide: "#b5aea0", deck: "#686f7d",
    }, { paraH: 4 });
    // Лифтовая будка: передняя и боковая стены плюс собственная кровля.
    draw3DSideWall(px, 11, topY - 13, topY - 6, 8, {
      out: "#453930", wall: "#b5aea0", wallDark: "#9b958c",
    }, {});
    draw3DFlatRoof(px, -5, 11, topY - 13, 8, {
      out: "#453930", parapet: "#ddd6c9", parapetSide: "#aaa294", deck: "#848b9b",
    }, { paraH: 2, noVents: true });
    px(-5, topY - 13, 16, 8, "#453930");
    px(-4, topY - 12, 14, 6, "#ded8cb");
    px(-4, topY - 12, 14, 1, "#c2b9a8");

    if (PK) {
      PK.brickWall(ctx, bx - 31 * step, by + topY * step, 62 * step, bodyH * step, {
        base: "#efeae0", shade: "#d4cdc0", hi: "#fcfaf5", mortar: "#bdb6a8",
      }, step);
      const sideCol = v === 2
        ? { base: "#9c785c", shade: "#785a43", hi: "#ba9475", mortar: "#5e4431" }
        : { base: "#e67f3e", shade: "#bf5f24", hi: "#f7a063", mortar: "#9e4b19" };
      PK.brickWall(ctx, bx - 29 * step, by + (topY + 2) * step, 15 * step, (bodyH - 4) * step, sideCol, step);
      PK.brickWall(ctx, bx + 14 * step, by + (topY + 2) * step, 15 * step, (bodyH - 4) * step, sideCol, step);
      px(-31, topY, 62, 2, "rgba(58, 44, 34, 0.28)");
    }
    px(-32, topY, 1, -topY, "#453930");
    px(31, topY, 1, -topY, "#453930");

    // Жилые этажи с глубокими синими лоджиями (13 арт-px на этаж)
    for (let fl = 0; fl < floors; fl++) {
      const fy = topY + 4 + fl * levelPitch;
      px(-31, fy + 15, 62, 1, "#d5b393");
      px(-12, fy, 24, 13, "#2c3c52");
      px(-11, fy + 1, 22, 8, "#5386bd");
      px(-11, fy + 1, 22, 1, "#9ed0fa");
      px(-9, fy + 2, 4, 2, "#cde9ff");
      px(3, fy + 2, 4, 2, "#cde9ff");
      px(-11, fy + 9, 22, 3, "#dfe5ed");
      px(-4, fy + 1, 1, 11, "#f2f6fa");
      px(3, fy + 1, 1, 11, "#f2f6fa");
      if (PK) {
        PK.window(ctx, bx - 25 * step, by + fy * step, 8 * step, 9 * step, { lit: (fl + v) % 3 === 0 }, step);
        PK.window(ctx, bx + 17 * step, by + fy * step, 8 * step, 9 * step, { lit: (fl + v) % 2 === 1 }, step);
      }
    }

    // ПОЛНОРОСТОВОЙ 1-Й ТОРГОВЫЙ ЭТАЖ (25 арт-px = 75 world px, вровень со стенами -32..+32, стоит плотно на y=0!)
    px(-32, -groundH, 64, groundH + 1, "#4f1e09");
    px(-31, -groundH + 1, 62, 5, "#f05e1d");
    px(-31, -groundH + 1, 62, 1, "#ff935c");
    px(-31, -groundH + 5, 62, 1, "#b8410d");
    px(-31, -groundH + 6, 62, groundH - 6, "#2c323d");
    px(-31, -2, 62, 2, "#464d59"); // каменный цоколь вплотную к земле
    for (let wx = -29; wx <= 23; wx += 9) {
      if (v === 0 && wx >= -9 && wx <= 5) continue;
      px(wx, -17, 7, 13, "#1f2936");
      px(wx + 1, -16, 5, 11, "#4a6580");
      px(wx + 1, -16, 5, 2, "#98c2e6");
      px(wx + 2, -11, 2, 4, (wx + v) % 18 === 0 ? "#ffe28a" : "#6b90b3");
    }

    // Полноростовой вход с дверями (на v===0 красная арка + розовая лавочка, на остальных аккуратный стеклянный вход)
    if (v === 0) {
      px(-8, -23, 16, 23, "#4f151b");
      px(-7, -22, 14, 5, "#db2b33");
      px(-7, -22, 14, 1, "#ff6169");
      px(-5, -20, 10, 1, "#ffffff");
      px(-6, -17, 12, 17, "#edf2f7");
      px(-5, -16, 4, 15, "#5e8fb3");
      px(1, -16, 4, 15, "#5e8fb3");
      px(-4, -14, 2, 4, "#b8e2ff");

      // Фирменная розовая лавочка с двумя сердечками на тротуаре перед башней
      px(-25, 0, 16, 3, "#5c2237");
      px(-24, 1, 14, 1, "#ff9ebb");
      px(-24, 0, 14, 1, "#ffc9da");
      px(-23, -3, 6, 3, "#ff6b98");
      px(-16, -3, 6, 3, "#ff6b98");
    } else {
      px(-6, -18, 12, 18, "#1e2430");
      px(-5, -17, 10, 17, "#cfd8e3");
      px(-4, -16, 3, 15, "#5c86ad");
      px(1, -16, 3, 15, "#5c86ad");
    }
  }

  function drawBoulevardBench(ctx, x, y, s) {
    // Тёплая просторная парковая лавочка 3/4 в стиле Stardew Valley (36 арт-px: кованые чугунные боковины + 3D медово-оранжевые рейки)
    const px = pxHelper(ctx, x, y, s);
    drawSunShadow(px, -18, 18, 1, 11, { scale: 0.34, slant: 1.45 });

    // Чугунные ножки и изогнутые подлокотники с бликом металла
    px(-17, -7, 3, 9, "#24222e");
    px(14, -7, 3, 9, "#24222e");
    px(-1, -3, 2, 5, "#24222e");
    px(-16, -6, 1, 7, "#50586b");
    px(15, -6, 1, 7, "#50586b");
    px(-17, -7, 3, 1, "#79839c");
    px(14, -7, 3, 1, "#79839c");

    // Спинка из отдельных объёмных деревянных реек с фаской и болтиками
    px(-16, -11, 32, 6, "#4d220c");
    px(-15, -10, 30, 2, "#e07a34");
    px(-15, -10, 30, 1, "#ffa866");
    px(-15, -8, 30, 2, "#c76424");
    px(-15, -8, 30, 1, "#eb8842");
    px(-13, -10, 1, 4, "#7a3916");
    px(0, -10, 1, 4, "#7a3916");
    px(12, -10, 1, 4, "#7a3916");

    // Объёмное сиденье 3/4 с солнечной передней гранью
    px(-18, -4, 36, 4, "#4d220c");
    px(-17, -3, 34, 2, "#e6833c");
    px(-17, -3, 34, 1, "#ffb87a");
    px(-17, -1, 34, 1, "#9e4918");
  }

  function drawLLamp(ctx, x, y, s, lit) {
    // Современный тёмный Г-образный фонарь бульвара (park_1..4.png!)
    const px = pxHelper(ctx, x, y, s);
    drawSunShadow(px, -2, 2, 1, 24, { scale: 0.28, slant: 1.65 });
    // Основание и стойка
    px(-2, -2, 5, 3, "#22262e");
    px(-1, -24, 3, 23, "#262b34");
    px(0, -23, 1, 21, "#4a5263");
    // Г-образная консоль
    px(-1, -25, 11, 3, "#262b34");
    px(0, -24, 9, 1, "#525b6e");
    // LED-плафон снизу консоли
    if (lit !== false) {
      px(3, -22, 6, 1, "#fff6c2");
      drawPixelDitherHalo(px, 6, -15, 9, 9, "rgba(255, 242, 178, 0.20)", "rgba(255, 226, 130, 0.12)");
    } else {
      px(3, -22, 6, 1, "#596273");
    }
  }

  function drawPuppy(ctx, x, y, s, t, opts) {
    // Малышка Твикс в вязаной фиолетовой шапочке: 4 направления + настоящая 4-кадровая анимация бега и SE-тень!
    const o = opts || {};
    const dir = o.dir || "left";
    const moving = Boolean(o.moving);
    const phase = typeof o.phase === "number" ? o.phase : (t || 0) * (moving ? 13 : 5);
    const wag = Math.round(Math.sin((t || 0) * (moving ? 16 : 11)));
    const stride = moving ? Math.round(Math.sin(phase) * 2) : 0;
    const strideOpp = -stride;
    const hop = moving
      ? (Math.abs(Math.sin(phase)) > 0.55 ? -1 : 0)
      : (Math.abs(Math.sin((t || 0) * 5.2)) > 0.72 ? -1 : 0);
    const earBob = moving ? (hop < 0 ? -1 : 0) : 0;

    // Единая тень SE ДО зеркалирования Твикс (всегда падает вправо-вниз SE!)
    const shPx = pxHelper(ctx, Math.round(x), Math.round(y), s);
    drawUnifiedShadow(shPx, { kind: "oval", rx: 5, ry: 1, castY: 3, yBase: 0 });
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    if (dir === "right") ctx.scale(-1, 1);
    const px = pxHelper(ctx, 0, 0, s);

    if (dir === "down") {
      // Вид спереди (бежит на камеру, 4 подпалые лапки по очереди!)
      px(3, -6 + hop + wag, 2, 2, "#1c1a22");
      px(-4, -6 + hop, 8, 6, "#17151c");
      px(-3, -5 + hop, 6, 4, "#282530");
      // Передние и задние бегущие лапки
      px(-4, -1 + (stride > 0 ? -1 : 0), 2, 2, "#c98852");
      px(2, -1 + (strideOpp > 0 ? -1 : 0), 2, 2, "#c98852");
      px(-2, 0 + (strideOpp > 0 ? -1 : 0), 2, 1, "#a66b3c");
      px(0, 0 + (stride > 0 ? -1 : 0), 2, 1, "#a66b3c");
      // Голова с ушками
      px(-5, -12 + hop, 10, 7, "#231d2e");
      px(-4, -11 + hop, 8, 5, "#23202b");
      px(-6, -10 + hop + earBob, 2, 4, "#1a1820");
      px(4, -10 + hop + earBob, 2, 4, "#1a1820");
      px(-3, -10 + hop, 1, 1, "#c98852");
      px(2, -10 + hop, 1, 1, "#c98852");
      px(-3, -7 + hop, 6, 2, "#c98852");
      px(-1, -7 + hop, 2, 1, "#231d2e");
      px(-3, -9 + hop, 1, 1, "#ffffff");
      px(2, -9 + hop, 1, 1, "#ffffff");
      // Фиолетовая вязаная шапочка с розовым бантиком
      px(-5, -13 + hop, 10, 3, "#6b28a8");
      px(-4, -13 + hop, 8, 2, "#b55cf0");
      px(-3, -13 + hop, 6, 1, "#dfa3ff");
      px(-1, -6 + hop, 2, 2, "#ff9ec2");
    } else if (dir === "up") {
      // Вид со спины (убегает вперёд, виляет хвостиком и перебирает лапками!)
      px(-4, -6 + hop, 8, 6, "#17151c");
      px(-3, -5 + hop, 6, 4, "#282530");
      px(-3, -1 + (stride > 0 ? -1 : 0), 2, 2, "#c98852");
      px(1, -1 + (strideOpp > 0 ? -1 : 0), 2, 2, "#c98852");
      // Затылок в фиолетовой шапочке
      px(-5, -12 + hop, 10, 7, "#231d2e");
      px(-6, -10 + hop + earBob, 2, 4, "#1a1820");
      px(4, -10 + hop + earBob, 2, 4, "#1a1820");
      px(-5, -13 + hop, 10, 4, "#6b28a8");
      px(-4, -13 + hop, 8, 3, "#b55cf0");
      px(-3, -13 + hop, 6, 1, "#dfa3ff");
      // Весёлый хвостик сзади
      px(-1 + wag, -7 + hop, 2, 3, "#1c1a22");
      px(wag, -8 + hop, 1, 2, "#353140");
    } else {
      // Профиль ВЛЕВО (и зеркально ВПРАВО): полноценный 4-лапый бег трусцой!
      px(4, -5 + hop + wag, 2, 2, "#1c1a22");
      px(5, -6 + hop + wag, 1, 2, "#353140");
      // Дальние лапки (тёмно-подпалые, в противофазе!)
      px(-3 + strideOpp, -1, 2, 2, "#9e6437");
      px(1 + stride, -1, 2, 2, "#9e6437");
      // Тельце
      px(-4, -5 + hop, 9, 5, "#17151c");
      px(-3, -4 + hop, 7, 3, "#282530");
      // Ближние лапки (яркие рыже-подпалые, перебирают вперёд-назад!)
      px(-4 + stride, -1 + (stride < 0 ? -1 : 0), 2, 2, "#d9985f");
      px(2 + strideOpp, -1 + (strideOpp < 0 ? -1 : 0), 2, 2, "#d9985f");
      // Голова, мордочка и хлопающие на бегу ушки
      px(-6, -11 + hop, 8, 7, "#231d2e");
      px(-5, -10 + hop, 6, 5, "#23202b");
      px(-7, -9 + hop + earBob, 2, 3, "#1a1820");
      px(1, -9 + hop + earBob, 2, 3, "#1a1820");
      px(-4, -9 + hop, 1, 1, "#c98852");
      px(-1, -9 + hop, 1, 1, "#c98852");
      px(-5, -6 + hop, 4, 2, "#c98852");
      px(-5, -6 + hop, 2, 1, "#231d2e");
      px(-4, -8 + hop, 1, 1, "#ffffff");
      px(-1, -8 + hop, 1, 1, "#ffffff");
      // Фиолетовая шапочка с розовым бантиком
      px(-6, -12 + hop, 8, 3, "#6b28a8");
      px(-5, -12 + hop, 6, 2, "#b55cf0");
      px(-4, -12 + hop, 4, 1, "#dfa3ff");
      px(-1, -6 + hop, 2, 2, "#ff9ec2");
    }
    ctx.restore();
  }

  function drawTrailFlower(ctx, x, y, s, t, colorIdx) {
    // Весенний цветок для сбора букета в марте (переливается и покачивается!)
    const px = pxHelper(ctx, x, y, s);
    const bob = Math.round(Math.sin((t || 0) * 4.5 + (colorIdx || 0) * 1.4));
    const cols = [
      { main: "#ff5c8a", hi: "#ffb8cc", dark: "#b52652" },
      { main: "#ffcf40", hi: "#fff4b3", dark: "#c78d16" },
      { main: "#b572ff", hi: "#e8ccff", dark: "#6d38b5" },
    ];
    const c = cols[(colorIdx || 0) % cols.length];
    drawUnifiedShadow(px, { kind: "oval", rx: 3, ry: 1, castY: 2, yBase: 0 });
    drawPixelDitherHalo(px, 0, -6, 8, 7, "rgba(255, 240, 160, 0.22)", "rgba(255, 180, 210, 0.16)");
    // Стебель и листики
    px(-1, -5, 2, 6, "#2c6b27");
    px(-3, -3, 2, 2, "#4ea340");
    px(1, -3, 2, 2, "#4ea340");
    // Бутон тюльпана
    px(-3, -10 + bob, 6, 5, c.dark);
    px(-2, -9 + bob, 4, 4, c.main);
    px(-2, -10 + bob, 2, 2, c.hi);
    px(1, -10 + bob, 1, 2, c.hi);
  }

  function drawSodaCan(ctx, x, y, s) {
    // Газява + пачка хрумок для сценки на лавочке в июле!
    const px = pxHelper(ctx, x, y, s);
    // Баночка газировки
    px(-6, -7, 5, 8, "#2b1620");
    px(-5, -6, 3, 6, "#e63946");
    px(-5, -4, 3, 2, "#ffffff");
    px(-5, -7, 3, 1, "#cfd6e3");
    // Пачка хрумок
    px(1, -8, 7, 9, "#3d2210");
    px(2, -7, 5, 7, "#f2a922");
    px(2, -5, 5, 2, "#d93b2b");
    px(3, -6, 2, 1, "#fff4b3");
  }

  function drawPlayground(ctx, x, y, s, t) {
    // Живая детская площадка в стиле Stardew Valley 3/4: деревянная башенка с синей черепичной крышей и флажком,
    // лесенка, объёмная горка с бортиками, широкие парные зелёные А-образные качели и яркая качалка на тёплом покрытии!
    const px = pxHelper(ctx, x, y, s);
    drawUnifiedShadow(px, { kind: "box", xLeft: -24, xRight: 32, yBase: 5, height: 20, scale: 0.20 });

    // Тёплое терракотовое покрытие с деревянным бордюром и цветными классиками (расширено под двухместные качели x = -24..32)
    px(-24, -5, 56, 12, "#523224");
    px(-23, -4, 54, 10, "#a86148");
    px(-22, -3, 52, 8, "#c4795e");
    px(-22, -3, 52, 1, "#db9276");
    // Яркие вставки-кружочки на покрытии
    px(-3, 1, 3, 2, "#f2c94c");
    px(2, 2, 3, 2, "#6fcf97");
    px(7, 1, 3, 2, "#66b3ff");

    // Деревянная лесенка слева к башенке
    px(-20, -14, 1, 13, "#4a2b17");
    px(-17, -14, 1, 13, "#4a2b17");
    for (let ly = -12; ly <= -3; ly += 3) px(-19, ly, 2, 1, "#d99b5e");

    // Деревянный игровой домик-башенка 3/4 с арочным окошком и синей черепичной крышей
    px(-17, -17, 13, 16, "#452714");
    px(-16, -16, 11, 14, "#ba7a45");
    px(-16, -16, 2, 14, "#d99b62");
    for (let py = -13; py <= -4; py += 3) px(-16, py, 11, 1, "#8f582c");
    // Уютное арочное окошко в башенке
    px(-13, -14, 5, 5, "#361e10");
    px(-12, -13, 3, 4, "#543828");
    px(-13, -9, 5, 1, "#f0c28d");
    // Скатная синяя черепичная крыша с золотым флажком на шпиле!
    px(-19, -23, 17, 7, "#1a3059");
    px(-18, -22, 15, 5, "#325fa8");
    px(-17, -22, 13, 2, "#5487d9");
    px(-15, -23, 9, 2, "#7aaaf5");
    px(-11, -27, 1, 4, "#452714");
    px(-10, -27, 4, 2, "#ff5978");
    px(-10, -27, 2, 1, "#ffe066");

    // Объёмная горка с высокими солнечными бортиками
    for (let i = 0; i < 9; i++) {
      px(-5 + i, -12 + i, 4, 3, "#783a0e");
      px(-5 + i, -12 + i, 3, 2, "#e88b25");
      px(-5 + i, -13 + i, 2, 1, "#ffc95c"); // верхний бортик горки
    }
    px(3, -3, 4, 2, "#e88b25");

    // Широкие двухместные зелёные парковые качели (x = 4..30 арт-px, центр сиденья x = 17 арт-px = +34 world-px)
    const {x:swArt,y:liftArt}=swingOffset(t);
    px(5, -25, 3, 25, "#183d22");
    px(6, -24, 1, 23, "#469e56");
    px(27, -25, 3, 25, "#183d22");
    px(28, -24, 1, 23, "#469e56");
    px(4, -26, 27, 3, "#183d22");
    px(5, -25, 25, 2, "#2f7d40");
    px(5, -25, 25, 1, "#5ec26f");
    px(5, -25, 2, 2, "#e6495c");
    px(28, -25, 2, 2, "#e6495c");
    // Цепи под наклоном и широкое парное сиденье (18 арт-px = 36 world-px, 0 касаний стоек!)
    const cSteps = 15;
    for (let ci = 0; ci <= cSteps; ci++) {
      const u = ci / cSteps;
      const col = ci % 2 === 0 ? "#687387" : "#38404f";
      px(Math.round(9 + swArt * u), -23 + ci + Math.round(liftArt * u), 1, 1, col);
      px(Math.round(24 + swArt * u), -23 + ci + Math.round(liftArt * u), 1, 1, col);
    }
    px(8 + swArt, -8 + liftArt, 18, 3, "#4d2812");
    px(9 + swArt, -8 + liftArt, 16, 2, "#f5c84c");
    px(9 + swArt, -8 + liftArt, 16, 1, "#ffe88a");

    // Маленькая пружинная лошадка-качалка спереди слева
    px(-15, 0, 2, 3, "#38404f");
    px(-17, -3, 6, 3, "#4d2812");
    px(-16, -3, 4, 2, "#ffe066");
    px(-13, -4, 2, 2, "#ff6b8b");
  }

  function drawHeartGate(ctx, x, y, s, t) {
    const px = pxHelper(ctx, x, y, s);
    const pulse = 0.5 + 0.5 * Math.sin((t || 0) * 3.8);
    drawPixelDitherHalo(
      px, 0, -24, 24, 16,
      "rgba(255, 110, 148, 0.24)",
      "rgba(255, 224, 125, 0.22)"
    );
    drawUnifiedShadow(px, { kind: "box", xLeft: -20, xRight: -15, yBase: 1, height: 28, scale: 0.24 });
    drawUnifiedShadow(px, { kind: "box", xLeft: 16, xRight: 21, yBase: 1, height: 28, scale: 0.24 });
    [-20, 16].forEach((gx) => {
      px(gx, -30, 5, 32, "#3d2415");
      px(gx + 1, -29, 3, 30, "#8c5938");
      px(gx + 1, -29, 1, 30, "#ba7e54");
      px(gx - 1, -32, 7, 3, "#f2c54b");
    });
    px(-21, -35, 43, 5, "#3d2415");
    px(-20, -34, 41, 3, "#f2c54b");
    px(-20, -34, 41, 1, "#fff2a8");
    const step = Math.max(1, Math.round(s));
    const bx = Math.round(x / step) * step;
    const by = Math.round(y / step) * step;
    drawPixelHeart(ctx, bx - 7 * step, by - (47 + Math.round(pulse * 2)) * step, Math.round(step * 1.6), "#ff3b6b", "#ffb8cc");
  }

  /* ==================== ЭТАП 1: ЕДИНЫЙ 1:1 АРТ-ПИКСЕЛЬ И 3/4 ДЕТАЛИ ОСЕННЕГО ЭКРАНА ==================== */
  function stage1Seed(x, y) {
    let n = Math.imul(Math.round(x) | 0, 374761393) ^ Math.imul(Math.round(y) | 0, 668265263);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return (n ^ (n >>> 16)) >>> 0;
  }

  function drawStage1AutumnTree(ctx, x, y, artStep) {
    const step = artStep || 2;
    const px = pxHelper(ctx, x, y, step);
    const h = stage1Seed(x, y);
    const v = h % 4;
    const palettes = [
      { out: "#3d1d11", deep: "#822914", sh: "#a63e1b", mid: "#d1621f", light: "#f09c30", hi: "#fad65c", leaf: "#d94b22" },
      { out: "#3b1912", deep: "#752017", sh: "#9c2f1d", mid: "#c74c20", light: "#e8842a", hi: "#f7c24c", leaf: "#bf361d" },
      { out: "#3f2212", deep: "#8c3816", sh: "#b3521d", mid: "#de7b24", light: "#f5b338", hi: "#ffe473", leaf: "#e88925" },
      { out: "#3d1f12", deep: "#7d2c15", sh: "#a1441c", mid: "#cc6822", light: "#ed9e34", hi: "#fad460", leaf: "#d45820" },
    ];
    const p = palettes[v];
    const j1 = ((h >>> 3) % 3) - 1;
    const j2 = ((h >>> 6) % 3) - 1;

    // Мягкая ступенчатая тень 3/4 + пара опавших листьев у корней
    drawPixelOval(px, 2, 2, 18, 5, "rgba(30, 20, 40, 0.26)");
    px(-11 + j1, 3, 2, 1, p.leaf);
    px(8 + j2, 4, 2, 1, "#f2b838");

    // Ствол с корнями, текстурой коры и глубокой тенью под кроной (строго 1 арт-px контур)
    px(-7, 0, 14, 3, "#3b2215");
    px(-5, -21, 10, 22, "#3b2215");
    px(-6, 0, 12, 2, "#59351f");
    px(-4, -20, 8, 21, "#6e4429");
    px(-3, -19, 3, 19, "#94603e");
    px(1, -19, 3, 19, "#54321d");
    px(0, -15, 1, 12, "#452817");
    px(-4, -20, 8, 3, "#381f13");

    // Объёмная многокластерная крона Stardew (9 пучков с тёмным тёплым контуром и светом NW)
    const boughs = [
      { cx: -14 + j1, cy: -24, rx: 8, ry: 6 },
      { cx: 14 + j2, cy: -23, rx: 8, ry: 6 },
      { cx: 0, cy: -23, rx: 13, ry: 7 },
      { cx: -11 - j2, cy: -33, rx: 9, ry: 7 },
      { cx: 11 + j1, cy: -32, rx: 9, ry: 7 },
      { cx: 0 + j1, cy: -32, rx: 13, ry: 8 },
      { cx: -6 + j2, cy: -41, rx: 9, ry: 7 },
      { cx: 6 - j1, cy: -40, rx: 8, ry: 7 },
      { cx: 0 + j1, cy: -44, rx: 9, ry: 6 },
    ];
    boughs.forEach((b) => drawPixelOval(px, b.cx, b.cy, b.rx + 1, b.ry + 1, p.out));
    boughs.forEach((b) => drawPixelOval(px, b.cx, b.cy + 1, b.rx, b.ry, p.deep));
    boughs.forEach((b) => drawPixelOval(px, b.cx, b.cy, b.rx, b.ry - 1, p.sh));
    boughs.forEach((b) => drawPixelOval(px, b.cx - 1, b.cy - 1, b.rx - 1, Math.max(2, b.ry - 2), p.mid));

    // Внутренние теневые складки между нижним и верхним ярусами кроны (объём 3/4!)
    drawPixelOval(px, -7 + j1, -27, 5, 2, p.deep);
    drawPixelOval(px, 6 + j2, -26, 6, 2, p.deep);
    drawPixelOval(px, 2, -36, 5, 2, p.sh);

    // Освещённые солнцем верхне-левые шапки листвы
    drawPixelOval(px, -6 + j2, -43, 7, 4, p.light);
    drawPixelOval(px, 2 + j1, -45, 6, 4, p.light);
    drawPixelOval(px, -11 - j2, -35, 6, 4, p.light);
    drawPixelOval(px, 6 + j1, -34, 5, 3, p.light);
    drawPixelOval(px, -13 + j1, -26, 5, 3, p.light);
    drawPixelOval(px, -2, -32, 6, 3, p.light);

    // Аккуратные кластеры солнечных листьев (без белых квадратов!)
    drawPixelOval(px, -5 + j2, -46, 5, 2, p.hi);
    drawPixelOval(px, 1 + j1, -47, 4, 2, p.hi);
    px(-13 - j2, -37, 4, 2, p.hi);
    px(-10 - j2, -38, 3, 1, p.hi);
    px(-16 + j1, -28, 3, 2, p.hi);
    px(4 + j1, -36, 3, 2, p.hi);
    px(-4, -34, 4, 2, p.hi);
  }

  function drawStage1AutumnBirch(ctx, x, y, artStep, t) {
    const step = artStep || 2;
    const px = pxHelper(ctx, x, y, step);
    const h = stage1Seed(x, y);
    const j = (h % 3) - 1;
    const sway = Math.round(Math.sin((t || 0) * 1.4 + x * 0.03) * 0.5);

    drawPixelOval(px, 2, 2, 15, 4, "rgba(30, 20, 40, 0.24)");
    px(-8, 3, 2, 1, "#e3a62b");
    px(6, 3, 2, 1, "#f7cf48");

    // Стройный берёзовый ствол с тонкими 1-px чечевичками коры
    px(-5, 0, 10, 3, "#303847");
    px(-4, -27, 8, 28, "#303847");
    px(-4, 0, 8, 2, "#dfe6f0");
    px(-3, -26, 6, 27, "#eef2f7");
    px(-3, -26, 2, 26, "#ffffff");
    px(1, -26, 2, 26, "#c2cedf");
    px(-3, -21, 3, 1, "#2f3645");
    px(0, -17, 3, 1, "#2f3645");
    px(-3, -12, 3, 1, "#2f3645");
    px(0, -8, 2, 1, "#2f3645");
    px(-3, -4, 3, 1, "#2f3645");
    px(-8 + sway, -30, 5, 2, "#394254");
    px(4 + sway, -31, 5, 2, "#394254");

    const puffs = [
      { cx: -12 + sway + j, cy: -32, rx: 7, ry: 5 },
      { cx: 12 + sway - j, cy: -31, rx: 7, ry: 5 },
      { cx: 0 + sway, cy: -33, rx: 12, ry: 6 },
      { cx: -8 + sway, cy: -41, rx: 8, ry: 6 },
      { cx: 8 + sway, cy: -40, rx: 8, ry: 6 },
      { cx: 0 + sway + j, cy: -47, rx: 9, ry: 6 },
    ];
    puffs.forEach((pf) => drawPixelOval(px, pf.cx, pf.cy, pf.rx + 1, pf.ry + 1, "#4d3012"));
    puffs.forEach((pf) => drawPixelOval(px, pf.cx, pf.cy + 1, pf.rx, pf.ry - 1, "#a86719"));
    puffs.forEach((pf) => drawPixelOval(px, pf.cx, pf.cy, pf.rx - 1, pf.ry - 1, "#de9e26"));
    puffs.forEach((pf) => drawPixelOval(px, pf.cx - 1, pf.cy - 2, Math.max(2, pf.rx - 2), Math.max(2, pf.ry - 2), "#f7cf48"));
    drawPixelOval(px, -3 + sway + j, -50, 5, 2, "#fff08c");
    px(-10 + sway, -44, 4, 2, "#fff08c");
    px(-14 + sway + j, -35, 3, 2, "#fff08c");
    // Тонкие плакучие золотистые веточки 1 арт-px
    px(-16 + sway + j, -27, 1, 5, "#b5741f");
    px(-10 + sway, -26, 1, 5, "#e3a62b");
    px(9 + sway, -26, 1, 5, "#b5741f");
    px(15 + sway - j, -27, 1, 4, "#a86719");
  }

  function drawStage1AutumnPine(ctx, x, y, artStep) {
    const step = artStep || 2;
    const px = pxHelper(ctx, x, y, step);
    drawPixelOval(px, 2, 2, 17, 5, "rgba(30, 20, 40, 0.25)");

    px(-6, 0, 12, 2, "#361e14");
    px(-4, -8, 8, 9, "#361e14");
    px(-3, -7, 6, 8, "#633c26");
    px(-2, -7, 2, 7, "#8a5738");

    const tiers = [
      { ty: -6, hw: 19, h: 9 },
      { ty: -14, hw: 16, h: 9 },
      { ty: -22, hw: 13, h: 9 },
      { ty: -30, hw: 10, h: 8 },
      { ty: -37, hw: 7, h: 7 },
      { ty: -43, hw: 4, h: 6 },
    ];
    tiers.forEach((tr) => {
      for (let row = 0; row < tr.h; row++) {
        const w = Math.max(1, tr.hw - Math.floor((row * tr.hw) / (tr.h + 1)));
        const ry = tr.ty - row;
        px(-w - 1, ry, w * 2 + 2, 1, "#3d1e14");
        px(-w, ry, w * 2, 1, row < 2 ? "#7d2c16" : row < 5 ? "#bd5324" : "#e38c30");
        if (row >= 2 && w > 2) {
          px(-w + 1, ry, Math.max(1, Math.floor(w * 0.65)), 1, row >= 5 ? "#f7be4a" : "#e38c30");
        }
      }
      px(-tr.hw + 2, tr.ty + 1, 3, 1, "#3d1e14");
      px(tr.hw - 5, tr.ty + 1, 3, 1, "#3d1e14");
      px(-Math.floor(tr.hw * 0.5), tr.ty + 1, 3, 1, "#7d2c16");
      px(Math.floor(tr.hw * 0.4) - 1, tr.ty + 1, 3, 1, "#7d2c16");
      if (tr.hw >= 7) {
        px(-tr.hw + 3, tr.ty - 3, 3, 2, "#f7be4a");
        px(-Math.floor(tr.hw * 0.35), tr.ty - 4, 3, 2, "#ffe078");
      }
    });
    px(-1, -50, 2, 2, "#3d1e14");
    px(-1, -49, 2, 2, "#ffe078");
  }

  function drawStage1AutumnCottage(ctx, x, y, artStep, roof) {
    const step = artStep || 2;
    const px = pxHelper(ctx, x, y, step);
    const PK = window.PixelKit;
    const rPal = (PK && PK.PAL.roof[roof || "red"]) || {
      out: "#45151e", dark: "#7a2331", mid: "#a83445", light: "#cc4b5b", hi: "#e3707e",
    };
    const Ow = "#4a4035";

    // Мягкая тень 3/4
    drawPixelOval(px, 3, 2, 28, 5, "rgba(30, 20, 40, 0.26)");

    // 1. Правая боковая стена 3/4 (x = +17..+26, уходит вверх-вправо под углом 2:1, в тени NW!)
    for (let dx = 0; dx < 10; dx++) {
      const sh = Math.floor(dx / 2);
      const wx = 17 + dx;
      const yBot = 1 - sh;
      const yTop = -23 - sh;
      px(wx, yTop - 1, 1, yBot - yTop + 2, Ow);
      px(wx, yTop, 1, yBot - yTop, "#cfc3a8");
      for (let sy = yTop + 3; sy < yBot - 3; sy += 3) px(wx, sy, 1, 1, "#b8ab8e");
      px(wx, yBot - 3, 1, 3, "#595552");
      px(wx, yBot - 3, 1, 1, "#75706c");
    }
    // Треугольный боковой фронтон под правым скатом крыши + боковое окошко
    for (let ry = 0; ry < 14; ry++) {
      const span = Math.max(1, 10 - Math.floor(ry * 0.72));
      const xStart = 17 + Math.floor((10 - span) * 0.5);
      px(xStart, -24 - ry, span, 1, "#c7ba9d");
      px(xStart + span, -24 - ry, 1, 1, Ow);
    }
    px(20, -18, 4, 6, "#423529");
    px(21, -17, 2, 4, "#5882a6");
    px(21, -17, 1, 2, "#8db8db");

    // 2. Фронтальная стена с сайдингом (x = -25..+17, ширина 42 арт-px, высота 25 арт-px)
    px(-26, -24, 44, 26, Ow);
    px(-25, -23, 42, 24, "#ede5d0");
    px(-25, -23, 2, 21, "#f8f3e6"); // солнечный левый угол
    for (let sy = -20; sy <= -5; sy += 3) {
      px(-25, sy, 42, 1, "#d6cbb0");
    }
    // Каменный цоколь
    px(-25, -3, 42, 4, "#75706b");
    px(-25, -3, 42, 1, "#9c968e");
    for (let kx = -21; kx <= 13; kx += 7) px(kx, -2, 1, 3, "#595450");
    // Глубокая тень под свесом крыши
    px(-25, -23, 42, 2, "#b8ad93");

    // 3. Соразмерная персонажам дубовая дверь (10 x 19 арт-px) + каменное крыльцо 3/4
    px(-9, 1, 14, 2, "#59534d");
    px(-8, 0, 12, 2, "#9c948a");
    px(-8, 0, 12, 1, "#bab2a6");
    px(-7, -19, 10, 20, "#3d2415");
    px(-6, -18, 8, 18, "#804d2c");
    px(-6, -18, 8, 1, "#b07146");
    px(-5, -16, 6, 6, "#693d21");
    px(-4, -15, 4, 4, "#995f39");
    px(-5, -8, 6, 6, "#693d21");
    px(-4, -7, 4, 4, "#995f39");
    px(0, -10, 1, 2, "#f5cc4c");

    // 4. Два окна 9x9 арт-px с рамами, ставнями и осенним цветочным ящиком
    [-21, 5].forEach((wx, idx) => {
      px(wx, -17, 9, 9, "#423223");
      px(wx + 1, -16, 7, 7, "#f5f0e4");
      px(wx + 2, -15, 2, 5, idx === 0 ? "#628eb5" : "#ffe28a");
      px(wx + 5, -15, 2, 5, idx === 0 ? "#4f789e" : "#f5c864");
      px(wx + 2, -15, 1, 2, idx === 0 ? "#9ec9ed" : "#fff7cf");
      px(wx + 1, -13, 7, 1, "#f5f0e4");
      px(wx - 1, -9, 11, 2, "#dfd6c1");
      px(wx - 1, -8, 11, 1, Ow);
    });
    px(-21, -7, 9, 3, "#3d2415");
    px(-20, -6, 7, 2, "#78492a");
    px(-20, -8, 7, 2, "#467d2b");
    px(-19, -8, 2, 1, "#e05328");
    px(-16, -8, 2, 1, "#f7c948");

    // 5. Кирпичная печная труба 3/4 на правом скате
    px(8, -48, 7, 11, "#452016");
    px(9, -47, 4, 9, "#c2654c");
    px(9, -47, 1, 9, "#de856d");
    px(13, -47, 1, 9, "#8c412e");
    px(9, -44, 5, 1, "#7d3928");
    px(9, -41, 5, 1, "#7d3928");
    px(7, -49, 9, 2, "#452016");
    px(8, -49, 6, 1, "#9e4b36");

    // 6. Скатная черепичная крыша 3/4 с боковым уступом вверх-вправо
    for (let row = 0; row < 20; row++) {
      const yRow = -23 - row;
      const rightEdge = 19 + Math.min(8, Math.floor(row * 0.45));
      const leftEdge = -28 + Math.floor(row * 0.15);
      const wRow = rightEdge - leftEdge;
      px(leftEdge - 1, yRow, wRow + 2, 1, rPal.out);
      let col = rPal.mid;
      if (row <= 1) col = rPal.dark;
      else if (row >= 17) col = rPal.hi;
      else if (row >= 12) col = rPal.light;
      px(leftEdge, yRow, wRow, 1, col);
      // Фактура отдельных черепичек (строго 1 арт-px!)
      if (row > 1 && row < 18 && row % 3 === 0) {
        const off = ((row / 3) & 1) * 2;
        for (let tx = leftEdge + 1 + off; tx < rightEdge - 2; tx += 4) {
          px(tx, yRow, 2, 1, row >= 12 ? rPal.mid : rPal.dark);
        }
      }
      // Тёмный правый торец кровли 3/4
      px(rightEdge - 2, yRow, 2, 1, rPal.dark);
    }
    px(-26, -43, 52, 1, rPal.out);
  }

  function drawStage1DashaHouse(ctx, x, y, artStep, t) {
    const step = artStep || 2;
    const px = pxHelper(ctx, x, y, step);
    const Ob = "#453218";
    const Om = "#3d141c";

    // Ступенчатая тень 3/4 + асфальтовая дорожка и фирменный зелёно-жёлтый бордюр ул. Мира, 18
    drawPixelOval(px, 4, 3, 82, 7, "rgba(30, 20, 40, 0.26)");
    px(-80, -1, 158, 3, "#545963");
    px(-80, -1, 158, 1, "#6c7380");
    for (let kx = -79; kx < 73; kx += 10) {
      px(kx, 2, 5, 1, "#4ca64c");
      px(kx + 5, 2, 5, 1, "#ebd042");
    }
    px(-79, 3, 156, 2, "#9c7438");
    [-66, -44, -21, 14, 38, 61].forEach((lx, i) => {
      px(lx, 3, 3, 1, i % 2 === 0 ? "#db6e25" : "#f2be38");
    });

    // 1. Дальняя угловая 8-этажная секция справа (x = +42..+78, y = -82..0) + её правая боковая стена 3/4
    for (let dx = 0; dx < 6; dx++) {
      const sh = Math.floor(dx / 2);
      const wx = 78 + dx;
      px(wx, -83 - sh, 1, 83, Ob);
      px(wx, -82 - sh, 1, 10, "#5e1c25");
      px(wx, -72 - sh, 1, 43, "#a38338");
      px(wx, -29 - sh, 1, 12, "#8c422f");
      px(wx, -17 - sh, 1, 16, "#414752");
    }
    px(42, -82, 36, 82, Ob);
    px(43, -3, 34, 2, "#302724");
    px(43, -16, 34, 13, "#565d68");
    px(43, -12, 34, 1, "#d4b052");
    px(43, -7, 34, 1, "#d4b052");
    px(43, -28, 34, 12, "#b85e46");
    px(43, -71, 34, 43, "#cca752");
    for (let ky = -68; ky <= -31; ky += 4) px(43, ky, 34, 1, "#ad8939");
    px(41, -83, 38, 12, Om);
    px(42, -82, 36, 10, "#7d2632");
    px(42, -82, 36, 2, "#a33a49");
    for (let wy = -78; wy <= -22; wy += 11) {
      [47, 57, 67].forEach((wx) => {
        const lit = (wx + wy) % 3 !== 0;
        px(wx, wy, 5, 6, "#3b342b");
        px(wx + 1, wy + 1, 3, 4, lit ? "#ffe28a" : "#5680a6");
        px(wx + 2, wy + 1, 1, 4, "#e6edf5");
      });
    }

    // 2. Правая боковая стена 3/4 основного 6-этажного корпуса (x = +55..+61, делает корпус объёмным!)
    for (let dx = 0; dx < 7; dx++) {
      const sh = Math.floor(dx / 2);
      const wx = 55 + dx;
      px(wx, -73 - sh, 1, 74, Ob);
      px(wx, -61 - sh, 1, 33, "#a88738");
      px(wx, -28 - sh, 1, 11, "#8f432f");
      px(wx, -17 - sh, 1, 16, "#434954");
      px(wx, -72 - sh, 1, 11, "#631d27");
    }

    // 3. Основной 6-этажный кирпичный корпус ул. Мира, 18 (x = -79..+55, ширина 134 арт-px, высота 73 арт-px)
    px(-79, -72, 134, 72, Ob);
    px(-78, -3, 132, 2, "#302724");
    // 1-й этаж: графитовый кирпич + 2 жёлтые полосы + светлый карниз (высота 16 арт-px)
    px(-78, -17, 132, 14, "#5c646e");
    for (let gy = -15; gy <= -5; gy += 3) px(-78, gy, 132, 1, "#4b525c");
    px(-78, -13, 132, 1, "#d9b452");
    px(-78, -8, 132, 1, "#d9b452");
    px(-78, -18, 132, 1, "#f2ead5");
    // Синяя адресная табличка «ул. Мира, 18» слева
    px(-74, -21, 13, 3, "#153870");
    px(-73, -20, 11, 1, "#eef5ff");

    // 2-й этаж: тёплый терракотовый кирпич (высота 11 арт-px)
    px(-78, -28, 132, 10, "#c2654c");
    px(-78, -28, 132, 1, "#de836a");
    for (let ty = -25; ty <= -20; ty += 3) px(-78, ty, 132, 1, "#9c4b36");

    // 3–5-й этажи: сочный жёлто-охристый кирпич (33 арт-px, по 11 арт-px на этаж)
    px(-78, -61, 132, 33, "#d9b760");
    px(-78, -61, 132, 2, "#ad8632"); // тень под карнизом мансарды
    for (let ky = -58; ky <= -31; ky += 3) {
      px(-78, ky, 132, 1, "#bf9b45");
      for (let kx = -76 + (ky % 2) * 3; kx <= 50; kx += 7) {
        px(kx, ky + 1, 3, 1, (kx + ky) % 4 === 0 ? "#edd182" : "#c7a34c");
      }
    }

    // 4. Бордовая мансарда 3/4 (6-й этаж) + верхняя площадка плоской крыши с парапетом
    for (let r = 0; r < 5; r++) {
      px(-79 + r, -75 - r, 135, 1, r === 4 ? Ob : "#656d7a");
    }
    px(-76, -79, 130, 1, "#828b99");
    px(-80, -74, 136, 14, Om);
    px(-79, -73, 134, 12, "#852b37");
    px(-79, -73, 134, 2, "#ad4050");
    px(-79, -73, 134, 1, "#c45465");
    px(-79, -62, 134, 1, "#5c1a23");
    for (let rx = -75; rx <= 51; rx += 6) {
      px(rx, -71, 1, 9, "#691e28");
      px(rx + 1, -71, 1, 9, "#9c3544");
    }

    // 5. Три выступающих в 3/4 терракотовых ризалита подъездов (1, 2, 3) с боковой теневой гранью и водостоками
    const risers = [-53, -13, 27];
    risers.forEach((rx) => {
      px(rx, -73, 13, 71, "#4f2318");
      px(rx + 1, -73, 10, 71, "#c4664d");
      px(rx + 1, -73, 1, 71, "#e0876e"); // левое солнечное ребро
      px(rx + 11, -73, 2, 71, "#823a29"); // правая теневая грань 3/4 ризалита!
      // Башенка выхода на кровлю
      px(rx + 1, -81, 11, 8, Ob);
      px(rx + 2, -80, 8, 6, "#d4af57");
      px(rx + 10, -80, 1, 6, "#9e7e34");
      px(rx + 1, -82, 11, 2, "#852b37");
      // Окна лестничной клетки
      for (let sy = -68; sy <= -24; sy += 11) {
        px(rx + 3, sy, 5, 6, "#382b25");
        px(rx + 4, sy + 1, 3, 4, "#ffe285");
        px(rx + 4, sy + 3, 3, 1, "#e8eef7");
      }
      // Белая водосточная труба слева от ризалита
      px(rx - 1, -72, 1, 70, "#eef4fc");
      px(rx - 2, -72, 1, 70, "rgba(65, 50, 35, 0.28)");
    });

    // 6. Квартирные окна 6x7 арт-px с белыми Т-переплётами и тёплое окно Даши с сердечком
    const winXs = [-72, -63, -35, -25, 5, 15, 44];
    const floorsY = [-71, -58, -47, -36, -26, -15];
    floorsY.forEach((wy, fi) => {
      winXs.forEach((wx, wi) => {
        if (fi === 5 && (wi === 2 || wi === 4)) return;
        const lit = (fi + wi) % 3 !== 1;
        if (fi === 0) {
          px(wx - 1, wy - 2, 8, 2, "#5c1a23");
          px(wx, wy - 1, 6, 1, "#eef4fc");
        }
        px(wx, wy, 6, 7, "#3d342b");
        px(wx + 1, wy + 1, 4, 5, lit ? "#ffe28a" : "#5885ab");
        px(wx + 1, wy + 1, 1, 3, lit ? "#fff8d6" : "#99c9f0");
        px(wx + 1, wy + 2, 4, 1, "#f2f6fc");
        px(wx + 3, wy + 2, 1, 4, "#f2f6fc");
        px(wx, wy + 6, 6, 1, "#e6edf5");
        // Окно Даши над 2-м подъездом с маленьким сердечком
        if (fi === 2 && wi === 4) {
          px(wx + 1, wy + 1, 4, 5, "#ffed9e");
          px(wx + 2, wy + 3, 2, 2, "#ff4d6d");
        }
      });
    });

    // 7. Соразмерные персонажам двустворчатые двери подъездов (10 x 16 арт-px) под козырьками 3/4 + табличка «2»
    risers.forEach((rx, idx) => {
      const isMain = idx === 1;
      if (isMain) {
        drawPixelDitherHalo(px, rx + 6, -6, 14, 7, "rgba(255, 226, 136, 0.24)", "rgba(255, 196, 98, 0.14)");
      }
      const cw = isMain ? 17 : 15;
      const cx0 = isMain ? rx - 2 : rx - 1;
      px(cx0, -19, cw, 4, Om);
      px(cx0 + 1, -18, cw - 3, 2, isMain ? "#ad3b4a" : "#9c3240");
      px(cx0 + 1, -18, cw - 3, 1, "#c75262");
      px(cx0 + cw - 2, -18, 2, 2, "#631c26");
      // Двустворчатая металлическая дверь в человеческий рост (10 x 15 арт-px)
      px(rx + 1, -15, 10, 15, "#232833");
      px(rx + 2, -14, 5, 14, "#495163");
      px(rx + 8, -14, 2, 14, "#3b4252");
      px(rx + 2, -14, 1, 14, "#667085");
      px(rx + 3, -12, 3, 4, isMain ? "#ffe596" : "#6c8cab");
      px(rx + 6, -7, 1, 2, "#d8e0ed");
    });

    // Синие таблички номеров подъездов 1, 2, 3 (чёткие 3x5 пиксельные цифры, над средним подъездом «2»)
    risers.forEach((rx, idx) => {
      px(rx + 3, -27, 7, 7, "#153870");
      px(rx + 4, -26, 5, 5, "#2164c4");
      if (idx === 0) {
        px(rx + 5, -25, 1, 1, "#ffffff");
        px(rx + 6, -26, 1, 5, "#ffffff");
      } else if (idx === 1) {
        px(rx + 5, -26, 3, 1, "#ffffff");
        px(rx + 7, -25, 1, 1, "#ffffff");
        px(rx + 5, -24, 3, 1, "#ffffff");
        px(rx + 5, -23, 1, 1, "#ffffff");
        px(rx + 5, -22, 3, 1, "#ffffff");
      } else {
        px(rx + 5, -26, 3, 1, "#ffffff");
        px(rx + 7, -25, 1, 1, "#ffffff");
        px(rx + 6, -24, 2, 1, "#ffffff");
        px(rx + 7, -23, 1, 1, "#ffffff");
        px(rx + 5, -22, 3, 1, "#ffffff");
      }
    });

    const puff = Math.floor(((t || 0) * 4) % 6);
    px(-6 + Math.round(puff * 0.5), -84 - puff, 2, 2, "rgba(248, 244, 236, 0.55)");
  }

  function drawStage1AutumnBench(ctx, x, y, artStep, withHeart, t) {
    const step = artStep || 2;
    const px = pxHelper(ctx, x, y, step);
    drawPixelOval(px, 1, 2, 18, 3, "rgba(30, 20, 40, 0.26)");
    // Кованые ножки и подлокотники 3/4 (~34 арт-px ширины)
    px(-15, -8, 3, 10, "#241e24");
    px(12, -8, 3, 10, "#241e24");
    px(-14, -7, 1, 8, "#4d434d");
    px(13, -7, 1, 8, "#4d434d");
    // Спинка из двух дубовых реек с верхней толщиной 3/4
    px(-17, -14, 34, 7, "#3d2415");
    px(-16, -13, 32, 2, "#d99b62");
    px(-16, -13, 32, 1, "#edc08a");
    px(-16, -10, 32, 2, "#ad6f3e");
    // Сиденье 3/4 (видна верхняя плоскость и передний торец на уровне колен персонажа)
    px(-17, -6, 34, 5, "#3d2415");
    px(-16, -5, 32, 2, "#cfa872");
    px(-16, -5, 32, 1, "#e8bd84");
    px(-16, -3, 32, 1, "#965b32");
    if (withHeart) {
      const sway = Math.round(Math.sin((t || 0) * 2.4));
      px(14, -21, 1, 8, "#3a2e38");
      drawPixelHeart(ctx, Math.round(x + (11 + sway) * step), Math.round(y - 27 * step), step, "#ff4d6d", "#ffd0d9");
    }
  }

  function drawStage1AutumnLamp(ctx, x, y, artStep, flicker) {
    const step = artStep || 2;
    const px = pxHelper(ctx, x, y, step);
    const isLit = flicker !== false && (flicker === undefined || flicker >= 0);
    const bright = (flicker || 0) > 0.45;
    drawPixelOval(px, 2, 1, 6, 2, "rgba(30, 20, 40, 0.25)");
    if (isLit) {
      drawPixelDitherHalo(
        px, 0, -28, 14, 12,
        bright ? "rgba(255, 226, 132, 0.22)" : "rgba(255, 220, 120, 0.16)",
        "rgba(255, 204, 96, 0.16)"
      );
      drawPixelDitherHalo(
        px, 0, 2, 12, 4,
        "rgba(255, 224, 135, 0.20)",
        "rgba(255, 210, 110, 0.14)"
      );
    }
    // Кованая база и столб высотой 36 арт-px (чуть выше персонажа, БЕЗ зимнего снега и сосульки!)
    px(-4, 0, 8, 2, "#1c2230");
    px(-3, -3, 6, 3, "#273042");
    px(-2, -2, 2, 2, "#465370");
    px(-1, -27, 3, 25, "#1c2230");
    px(-1, -26, 1, 23, "#43506b");
    px(0, -26, 1, 23, "#2b3447");
    // 4-гранный фонарь 3/4 с кованой крышкой и шпилем
    px(-3, -28, 7, 1, "#1c2230");
    px(-4, -34, 9, 6, "#1c2230");
    px(-3, -33, 4, 4, isLit ? "#ffe07d" : "#4b5568");
    px(1, -33, 2, 4, isLit ? "#e8ae48" : "#394152"); // правая боковая грань 3/4
    px(-2, -32, 2, 2, isLit ? "#fff9db" : "#6f7d94");
    px(0, -33, 1, 4, "#1c2230");
    px(-5, -35, 11, 2, "#232b3d");
    px(-4, -35, 7, 1, "#485573");
    px(-3, -36, 7, 1, "#2c354a");
    px(-1, -38, 3, 2, "#232b3d");
    px(0, -38, 1, 1, "#556487");
  }

  function drawStage1AutumnChest(ctx, x, y, artStep, opts) {
    const step = artStep || 2;
    const o = opts || {};
    const px = pxHelper(ctx, x, y, step);
    const t = o.t || 0;
    const pulse = 0.5 + 0.5 * Math.sin(t * 3.6);
    const open = !!o.open;
    const locked = !!o.locked;

    drawPixelOval(px, 1, 2, 12, 3, "rgba(30, 20, 40, 0.28)");
    if (o.glow && !locked) {
      drawPixelDitherHalo(
        px, 0, -7, 14, 9,
        pulse > 0.5 ? "rgba(255, 234, 140, 0.24)" : "rgba(255, 212, 102, 0.16)",
        "rgba(255, 244, 190, 0.14)"
      );
    }

    const O = "#3d2415";
    // Сундук 3/4 с видимой правой боковой стенкой (22 x 16 арт-px)
    px(-10, -14, 21, 15, O);
    // Правая боковая грань 3/4
    px(8, -13, 2, 13, "#613517");
    // Передние дубовые доски
    px(-9, -8, 17, 8, "#8c5226");
    px(-9, -7, 17, 2, "#b06d37");
    px(-9, -4, 17, 1, "#6b3b19");
    px(-9, -1, 17, 1, "#572e12");
    // Кованые обручи
    px(-7, -13, 2, 13, "#2f3440");
    px(-7, -13, 1, 13, "#50596e");
    px(4, -13, 2, 13, "#2f3440");
    px(4, -13, 1, 13, "#50596e");
    px(-9, -2, 2, 2, "#d99d26");
    px(6, -2, 2, 2, "#d99d26");

    if (open) {
      px(-10, -20, 20, 6, O);
      px(-9, -19, 17, 4, "#75431f");
      px(-9, -19, 17, 1, "#bd783e");
      px(-7, -19, 2, 4, "#383f4f");
      px(4, -19, 2, 4, "#383f4f");
      px(-9, -14, 17, 5, "#f5be2c");
      px(-7, -13, 13, 3, "#fff099");
    } else {
      px(-9, -15, 18, 1, O);
      px(-9, -14, 17, 5, "#a86732");
      px(-8, -14, 15, 2, "#d18f52");
      px(-6, -14, 11, 1, "#ebae6e");
      px(8, -14, 2, 5, "#75431f");
      px(-9, -9, 19, 1, O);
      px(-7, -14, 2, 5, "#3a404f");
      px(4, -14, 2, 5, "#3a404f");
      px(-2, -11, 4, 5, O);
      px(-1, -10, 2, 3, locked ? "#a8b0bf" : "#f7cc3e");
      px(-1, -10, 1, 1, locked ? "#e2e8f2" : "#fff7bd");
    }
  }

  /* ==================== РАЗНООБРАЗНАЯ ГОРОДСКАЯ АРХИТЕКТУРА И ПРОПЫ v57 ==================== */
  function drawTownhouse2F(ctx, x, y, s, style, winter) {
    const PK = window.PixelKit;
    const step = Math.max(1, Math.round(s));
    const bx = Math.round(x / step) * step;
    const by = Math.round(y / step) * step;
    const px = pxHelper(ctx, bx, by, step);
    const pal = style === "sage"
      ? { w: "#a8bfa8", hi: "#c7dbc7", sh: "#7f9680", roof: "green", trim: "#eef2eb" }
      : style === "terracotta"
        ? { w: "#cf8263", hi: "#e69e80", sh: "#a15c42", roof: "blue", trim: "#f5ebd8" }
        : { w: "#e2c88f", hi: "#f5dfb0", sh: "#ba9f68", roof: "red", trim: "#f7f3e8" };
    const O = "#342a26";
    // Заземлённая тень + 2 высоких этажа (1-й этаж 25 арт-px = 75 world px, выше персонажей!)
    drawBuildingGroundShadow(px, -25, 25, 11, 56);
    draw3DSideWall(px, 25, -45, 0, 11, {
      out: O, wall: pal.sh, wallDark: shadeHex(pal.sh, 0.80), plinth: "#524e4b",
    }, { plinthH: 5, floors: 2, winter: !!winter });

    px(-25, -45, 50, 46, O);
    px(-24, -44, 48, 44, pal.w);
    px(-24, -44, 48, 2, pal.sh);
    px(-24, -24, 48, 2, pal.trim);
    px(-24, -22, 48, 1, pal.sh);
    px(-24, -5, 48, 5, "#6d6864");
    px(-24, -5, 48, 1, "#948e88");
    // Полноростовая дверь (18 арт-px = 54 world px!) с козырьком
    px(-6, -18, 12, 18, O);
    px(-5, -17, 10, 17, "#6b4228");
    px(-4, -15, 8, 6, "#96603b");
    px(-8, -20, 16, 2, "#3a404c");
    px(-8, 0, 16, 1, "#9a948c");
    // Крупные окна 1-го и 2-го этажей
    [[-20, -18], [11, -18], [-20, -39], [-4, -39], [11, -39]].forEach(([wx, wy], idx) => {
      px(wx, wy, 9, 10, pal.trim);
      px(wx + 1, wy + 1, 7, 8, (winter || idx % 2 === 0) ? "#ffdf85" : "#4d789e");
      px(wx + 1, wy + 1, 3, 3, (winter || idx % 2 === 0) ? "#fff5c4" : "#8cc2eb");
      px(wx + 4, wy + 1, 1, 8, pal.trim);
    });
    // Балкончик на 2-м этаже
    px(-7, -29, 15, 2, "#2a2f3a");
    for (let rx = -6; rx <= 6; rx += 2) px(rx, -32, 1, 4, "#3c4352");
    px(-7, -33, 15, 1, "#4c5566");

    const rPal2 = (PK && PK.PAL.roof[pal.roof]) || {
      out: "#45151e", dark: "#7a2331", mid: "#a83445", light: "#cc4b5b", hi: "#e3707e", ridge: "#5e1a25",
    };
    draw3DPitchedRoof(px, -25, 25, -45, 11, 16, rPal2, { winter: !!winter });
    px(14, -65, 6, 10, O);
    px(15, -64, 4, 8, "#a35339");
    px(18, -64, 1, 8, "#733522");
    if (winter) px(14, -66, 6, 2, "#eef6ff");
    // Мансардное слуховое окошко на переднем скате
    px(-4, -55, 10, 8, O);
    px(-3, -54, 8, 6, pal.trim);
    px(-2, -53, 6, 4, winter ? "#ffe694" : "#5d8db5");
  }

  function drawMidRise5F(ctx, x, y, s, style, winter) {
    const step = Math.max(1, Math.round(s));
    const bx = Math.round(x / step) * step;
    const by = Math.round(y / step) * step;
    const px = pxHelper(ctx, bx, by, step);
    const pal = style === "panel"
      ? { w: "#d6d4cc", hi: "#eae8e1", sh: "#aba89e", acc: "#8fa8ba" }
      : style === "slate"
        ? { w: "#b8c2cf", hi: "#d2dce8", sh: "#8994a3", acc: "#d6a96c" }
        : { w: "#c97b59", hi: "#e09572", sh: "#965438", acc: "#e8dfc8" };
    const O = "#2d2626";
    // Заземлённая тень + полноценные 5 этажей (высота 80 арт-px = 240 world px, 1-й этаж 23 арт-px = 69 world px!)
    drawBuildingGroundShadow(px, -34, 34, 14, 84);
    draw3DSideWall(px, 34, -80, 0, 14, {
      out: O, wall: pal.sh, wallDark: shadeHex(pal.sh, 0.80), plinth: "#45484f",
    }, { plinthH: 6, floors: 5, winter: !!winter });

    // Объёмная верхняя 3D-плоскость плоской крыши с парапетом на всю ширину фасада и боковой стены!
    draw3DFlatRoof(px, -34, 34, -80, 14, {
      out: O, parapet: pal.hi, parapetSide: pal.sh, deck: "#5b6270",
    }, { paraH: 3, winter: !!winter });

    // Лифтовая надстройка и антенна прямо на 3D-плоскости кровли
    draw3DSideWall(px, 11, -91, -85, 5, { out: O, wall: shadeHex(pal.sh, 0.82) }, {});
    draw3DFlatRoof(px, -7, 11, -91, 5, { out: O, parapet: pal.w, deck: "#525866" }, { paraH: 2, winter: !!winter, noVents: true });
    px(-7, -91, 18, 7, O);
    px(-6, -90, 16, 5, pal.sh);
    px(20, -98, 1, 12, "#3a404d");
    px(17, -96, 7, 1, "#3a404d");

    px(-34, -80, 68, 81, O);
    px(-33, -79, 60, 79, pal.w);
    px(27, -79, 6, 79, pal.sh);
    px(-33, -79, 66, 2, pal.hi);
    px(-33, -77, 66, 2, pal.sh);
    px(-33, -6, 66, 6, "#595c63");
    px(-33, -6, 66, 1, "#7c808a");

    // Полноростовой подъезд (18 арт-px = 54 world px!) с козырьком
    px(-7, -18, 13, 18, O);
    px(-6, -17, 11, 17, "#454c57");
    px(-4, -15, 7, 15, "#2b3038");
    px(-9, -20, 17, 2, "#353c47");
    if (winter) px(-9, -21, 17, 1, "#f0f7ff");
    for (let fl = 0; fl < 4; fl++) {
      const fy = -71 + fl * 13;
      px(-4, fy, 7, 8, "#3a4b5e");
      px(-3, fy + 1, 5, 6, fl % 2 === 0 ? "#85b6db" : "#f7db86");
      px(-1, fy + 1, 1, 6, "#eef2f5");
    }
    for (let fl = 0; fl < 5; fl++) {
      const fy = fl === 4 ? -17 : (-73 + fl * 13);
      [-29, -18, 9, 19].forEach((wx, wi) => {
        const lit = ((fl * 3 + wi * 5) % 4 === 0);
        px(wx, fy, 7, 8, "#f0f2f0");
        px(wx + 1, fy + 1, 5, 6, lit ? "#ffe388" : "#3d5e7d");
        px(wx + 1, fy + 1, 2, 2, lit ? "#fff6cc" : "#7cb0d9");
        if (fl < 4 && (wi === 0 || wi === 2)) {
          px(wx - 1, fy + 5, 9, 4, O);
          px(wx, fy + 6, 7, 2, pal.acc);
          if (winter) px(wx, fy + 5, 7, 1, "#eef6ff");
        }
      });
    }
  }

  function drawKiosk(ctx, x, y, s, kind, t) {
    // Полноценный уютный 1-этажный уличный павильон (Пекарня / Цветочная лавка / Кофейня):
    // 1-й этаж 26 арт-px = 78 world px (выше персонажей, как 1-й этаж К&Б!), входная дверь в полный рост + широкая витрина!
    const step = Math.max(1, Math.round(s));
    const bx = Math.round(x / step) * step;
    const by = Math.round(y / step) * step;
    const px = pxHelper(ctx, bx, by, step);
    const k = kind || "coffee";
    const O = "#2d2420";
    const main = k === "flowers" ? "#548a5b" : (k === "bakery" ? "#cf8b46" : "#634636");
    const stripe1 = k === "flowers" ? "#ff7aa2" : (k === "bakery" ? "#f0a830" : "#d94a38");
    const stripe2 = "#f7f3eb";

    drawBuildingGroundShadow(px, -22, 22, 10, 32);
    // 1. Объёмная боковая 3D-стена (строго той же высоты 26 арт-px, что и фасад, темнее фасада, без торчащего забора!)
    draw3DSideWall(px, 22, -26, 0, 10, {
      out: O, wall: shadeHex(main, 0.72), wallDark: shadeHex(main, 0.58), plinth: "#423e3b",
    }, { plinthH: 4 });

    // 2. Полноценная верхняя 3D-плоскость крыши с каменным бортиком, накрывающая И фасад (-22..+22), И всю боковую стену (+22..+32)!
    const roofDeckCol = k === "flowers" ? "#4e6b54" : (k === "bakery" ? "#7a583b" : "#524640");
    draw3DFlatRoof(px, -22, 22, -26, 10, {
      out: O, parapet: "#e8dec8", deck: roofDeckCol,
    }, { paraH: 3, noVents: true });

    // 3. Фасад павильона 44x26 арт-px + каменный цоколь
    px(-22, -26, 44, 27, O);
    px(-21, -25, 42, 25, main);
    px(-21, -9, 42, 6, shadeHex(main, 0.80));
    px(-21, -3, 42, 3, "#54504c");
    px(-21, -3, 42, 1, "#7d7770");

    // Visually usable 39×63 world-px opening; keep the existing centered approach and collision.
    px(-21, -22, 15, 22, O);
    px(-20, -21, 13, 21, "#70452a");
    px(-20, -21, 1, 21, "#976645");
    px(-19, -19, 10, 11, "#312b2e");
    px(-18, -18, 8, 9, k === "bakery" ? "#ffe49c" : "#82b7dc");
    px(-17, -17, 3, 5, "#fff9e2");
    px(-18, -7, 8, 5, "#815438");
    px(-10, -8, 1, 2, "#ffd966");
    px(-21, 0, 15, 1, "#a69e94");

    // Большая тёплая витрина справа (-6..+19, y=-19..-7)
    px(-6, -19, 25, 12, "#262f3b");
    px(-5, -18, 23, 10, k === "bakery" ? "#ffe294" : (k === "flowers" ? "#9ad1b0" : "#6ea1c7"));
    px(-4, -17, 6, 3, "#fff9de");
    px(6, -18, 1, 10, "#3b4554");
    if (k === "bakery") {
      px(-4, -13, 21, 1, "#8c5327");
      [-3, 2, 8, 13].forEach((bx0) => {
        px(bx0, -15, 3, 2, "#d97d24");
        px(bx0 + 1, -15, 1, 1, "#ffd27d");
        px(bx0, -11, 4, 2, "#c76a1c");
      });
    }
    px(-6, -7, 26, 2, "#ede2cc");

    // Аккуратный полосатый козырёк-маркиза НА ФАСАДЕ над дверью и витриной (под карнизом крыши, с мягкой тенью!)
    px(-21, -20, 42, 1, "rgba(20, 18, 28, 0.28)");
    px(-22, -25, 44, 5, O);
    for (let sx = -21; sx < 21; sx += 4) {
      px(sx, -24, 2, 3, stripe1);
      px(sx + 2, -24, 2, 3, stripe2);
    }

    // Фирменные детали и объёмная вывеска прямо НА верхней 3D-плоскости крыши!
    if (k === "flowers") {
      [-4, 4, 11, 17].forEach((fx, fi) => {
        px(fx, -4, 3, 4, "#4b5563");
        px(fx - 1, -6, 5, 2, fi % 2 === 0 ? "#ff6b9d" : "#ffe066");
        px(fx, -7, 3, 1, "#fff0f5");
      });
      // Цветочная клумба-вывеска на крыше
      px(-4, -35, 14, 5, O);
      px(-3, -34, 12, 3, "#ff7aa2");
      px(-1, -34, 3, 2, "#ffe066");
      px(5, -34, 3, 2, "#fff5f8");
    } else if (k === "coffee") {
      px(-3, -36, 10, 6, O);
      px(-2, -35, 8, 4, "#f7f3eb");
      const steam = Math.round(Math.sin((t || 0) * 4));
      px(1 + steam, -39, 1, 3, "rgba(255,255,255,0.78)");
      px(4 - steam, -40, 1, 3, "rgba(255,255,255,0.62)");
    } else {
      px(-4, -37, 14, 6, O);
      px(-3, -36, 12, 4, "#f0a830");
      px(-1, -35, 3, 2, "#5c3418");
      px(4, -35, 3, 2, "#5c3418");
      px(-2, -36, 10, 1, "#ffe89e");
    }
  }

  function drawGazebo(ctx, x, y, s, winter) {
    const step = Math.max(1, Math.round(s));
    const bx = Math.round(x / step) * step;
    const by = Math.round(y / step) * step;
    const px = pxHelper(ctx, bx, by, step);
    const O = "#3a2518";
    drawBuildingGroundShadow(px, -19, 19, 6, 36, { winter: !!winter, scale: 0.25 });
    px(-19, -3, 38, 4, O);
    px(-18, -2, 36, 2, "#9c6d45");
    px(-18, -2, 36, 1, "#bf8d5e");
    px(-13, -9, 26, 3, "#7a4e2c");
    px(-17, -10, 34, 2, "#b58255");
    [-17, -7, 6, 16].forEach((cx) => {
      px(cx, -25, 2, 23, O);
      px(cx, -25, 1, 22, "#c99666");
    });
    px(-1, -24, 3, 4, "#382b24");
    px(0, -23, 1, 2, "#ffe880");
    const roofOut = winter ? "#435570" : "#52281f";
    const eaveY = -25;
    const roofH = 14;
    // Тёмная окантовка и карниз сохраняют силуэт даже на белом снегу.
    for (let row = 0; row <= roofH; row++) {
      const span = Math.max(0, Math.round(22 * (1 - row / roofH)));
      const y = eaveY - row;
      const seam = row % 4 === 1;
      const lit = winter ? (seam ? "#b9d1eb" : "#e5f1fc") : (seam ? "#913b29" : "#b94836");
      const shade = winter ? (seam ? "#88a6cc" : "#abc8e8") : (seam ? "#702e23" : "#8e392c");
      // Соседние строки нахлёстываются, не образуя пунктир на скате.
      const prevSpan = Math.min(22, Math.round(22 * (1 - (row - 1) / roofH)));
      px(-prevSpan, y, prevSpan * 2 + 1, 1, roofOut);
      if (span > 1) {
        px(-span + 1, y, span * 2 - 1, 1, lit);
        const darkWidth = Math.max(1, Math.round(span * 0.62));
        px(span - darkWidth, y, darkWidth, 1, shade);
      }
    }
    px(-22, eaveY + 1, 45, 2, roofOut);
    px(-21, eaveY + 1, 43, 1, winter ? "#7897bd" : "#864736");
    px(-1, eaveY - roofH - 2, 3, 2, "#e8be4a");
  }

  function drawBenchVariant(ctx, x, y, s, variant, withHeart, t) {
    if (!variant || variant === "classic") {
      drawBench(ctx, x, y, s, withHeart, t);
      return;
    }
    if (variant === "boulevard") {
      drawBoulevardBench(ctx, x, y, s);
      return;
    }
    const step = Math.max(1, Math.round(s));
    const px = pxHelper(ctx, Math.round(x), Math.round(y), step);
    const shHalf = variant === "stone" ? 15 : 14;
    drawSunShadow(px, -shHalf, shHalf, 1, 10, { scale: 0.35, slant: 1.45 });
    if (variant === "iron") {
      // Кованая тёмно-зелёная парковая скамья с деревянными рейками (ширина 28 арт-px)
      px(-14, -8, 28, 7, "#1b2b24");
      px(-13, -7, 26, 2, "#7d5233");
      px(-13, -4, 26, 2, "#9c6b46");
      px(-14, -8, 2, 10, "#243b31");
      px(12, -8, 2, 10, "#243b31");
      px(-1, -3, 2, 5, "#1b2b24");
      px(-15, -5, 2, 2, "#3d6151");
      px(13, -5, 2, 2, "#3d6151");
    } else if (variant === "stone") {
      // Каменная скверная скамья со светлой мраморной плитой (ширина 30 арт-px)
      px(-15, -6, 30, 6, "#454a54");
      px(-14, -5, 28, 3, "#cfd4de");
      px(-14, -5, 28, 1, "#eef2fa");
      px(-12, -2, 5, 4, "#7a808f");
      px(7, -2, 5, 4, "#7a808f");
    }
    if (withHeart) {
      const bob = Math.round(Math.sin((t || 0) * 4) * 1.2);
      drawPixelHeart(ctx, Math.round(x + 11 * step), Math.round(y - 16 * step + bob), Math.max(1, Math.round(step * 0.7)), "#ff4d6d", "#ffd0d9");
    }
  }

  function drawLampVariant(ctx, x, y, s, variant, lit) {
    if (!variant || variant === "vintage") {
      drawStreetlamp(ctx, x, y, s, lit);
      return;
    }
    if (variant === "l_lamp") {
      drawLLamp(ctx, x, y, s, lit !== false);
      return;
    }
    const step = Math.max(1, Math.round(s));
    const px = pxHelper(ctx, Math.round(x), Math.round(y), step);
    const isLit = lit !== false;
    if (variant === "double") {
      // Двойной парковый фонарь с двумя тёплыми плафонами + SE-тень столба!
      drawSunShadow(px, -2, 2, 1, 24, { scale: 0.28, slant: 1.65 });
      px(-2, -2, 5, 3, "#252b38");
      px(-1, -24, 3, 23, "#2e3647");
      px(0, -24, 1, 22, "#515e78");
      px(-7, -23, 15, 2, "#252b38");
      [-7, 5].forEach((gx) => {
        if (isLit) drawPixelDitherHalo(px, gx + 1, -24, 5, 5, "rgba(255, 232, 130, 0.24)", "rgba(255, 214, 96, 0.10)");
        px(gx, -27, 3, 4, "#1e232e");
        px(gx + 1, -26, 1, 2, isLit ? "#fff4a8" : "#7e8ea3");
      });
    } else if (variant === "bollard") {
      // Низкий уютный садовый столбик-светильник + SE-тень!
      drawSunShadow(px, -2, 2, 1, 10, { scale: 0.35, slant: 1.5 });
      if (isLit) drawPixelDitherHalo(px, 0, -7, 4, 4, "rgba(255, 234, 140, 0.26)", "rgba(255, 210, 96, 0.12)");
      px(-2, -10, 4, 11, "#262c38");
      px(-1, -9, 2, 9, "#3d4657");
      px(-1, -8, 2, 3, isLit ? "#fff2a3" : "#7d8b9e");
    }
  }

  function drawPlanterUrn(ctx, x, y, s, season) {
    const step = Math.max(1, Math.round(s));
    const px = pxHelper(ctx, Math.round(x), Math.round(y), step);
    drawSunShadow(px, -5, 5, 1, 10, { winter: season === "winter", scale: 0.32, slant: 1.4 });
    px(-5, -5, 10, 6, "#4d4742");
    px(-4, -4, 8, 4, "#b8afa2");
    px(-5, -5, 10, 1, "#dfd8cc");
    const leaf = season === "winter" ? "#3b6e58" : (season === "autumn" ? "#c96228" : "#44913b");
    const bloom = season === "winter" ? "#eef6ff" : (season === "spring" ? "#ff99bb" : (season === "autumn" ? "#f5c242" : "#ff5978"));
    px(-4, -8, 8, 3, leaf);
    px(-3, -9, 6, 2, shadeHex(leaf, 1.2));
    px(-3, -8, 2, 1, bloom);
    px(1, -9, 2, 1, bloom);
  }

  function drawNoticeBoard(ctx, x, y, s, winter) {
    const step = Math.max(1, Math.round(s));
    const px = pxHelper(ctx, Math.round(x), Math.round(y), step);
    drawSunShadow(px, -8, 8, 1, 16, { winter: !!winter, scale: 0.30, slant: 1.45 });
    px(-7, -15, 2, 16, "#4a2e1b");
    px(5, -15, 2, 16, "#4a2e1b");
    px(-9, -16, 18, 11, "#3d2415");
    px(-8, -15, 16, 9, "#b38759");
    // Пёстрые объявления и сердечко-записка
    px(-6, -14, 4, 4, "#fff8dc");
    px(-1, -13, 5, 4, "#d9ecff");
    px(-5, -9, 4, 2, "#ffd1dc");
    px(1, -8, 4, 2, "#fff2a6");
    px(-10, -18, 20, 3, winter ? "#e8f2fc" : "#7a4427");
  }

  /* ==================== ЖИВЫЕ 32×32 NPC NANO BANANA (Stardew Valley PNG + HSV-перекрас) ==================== */
  const NPC_BASE_RLE = {"npc_girl_long":{"w":128,"h":128,"pal":["#281c2c","#752928","#642720","#170b1b","#1d1121","#6b2627","#2d2131","#c87941","#a15532","#964c2b","#8b3333","#a65734","#190714","#c4753d","#a6572b","#7a3326","#c26d39","#792835","#e69b58","#e79265","#b75a4d","#fec295","#fdba8a","#e8b59a","#f0cdab","#af8e7e","#dc7268","#b64b4c","#a94749","#862a38","#db6966","#8d3244","#dc736c","#c65857","#f7e6da","#342838","#4e698f","#47587d","#6c2b46","#587ba2","#2f2f59","#6182a5","#342958","#3c4f74","#b1989d","#3c5881","#9b7a89"],"rle":[0,525,1,1,2,1,3,1,2,2,4,1,0,26,5,1,2,1,6,1,2,2,3,1,0,26,7,1,2,2,6,1,2,1,7,1,0,56,4,1,6,1,8,3,9,1,10,2,6,1,5,1,0,22,5,1,6,1,9,1,8,2,10,1,11,1,12,1,2,1,13,1,0,23,6,1,14,1,8,2,15,1,10,2,1,1,4,1,0,53,5,1,8,2,14,1,12,1,9,1,8,1,16,1,14,2,17,1,1,1,0,20,4,1,9,1,14,2,12,1,15,1,9,1,11,1,8,1,14,1,10,1,4,1,0,20,18,1,11,1,8,1,14,1,9,1,15,1,14,1,9,1,14,2,2,1,0,24,1,1,2,1,3,1,2,2,4,1,0,23,2,1,19,1,8,1,14,2,8,1,9,1,10,1,14,1,8,1,19,1,5,1,0,20,4,1,20,1,8,1,14,2,8,1,11,1,9,1,14,2,19,1,2,1,0,20,4,1,19,1,20,1,8,1,14,1,21,1,11,1,10,1,14,1,8,1,20,1,5,1,0,21,4,1,6,1,8,3,9,1,10,2,6,1,5,1,0,21,6,1,19,2,8,1,3,2,22,1,20,2,8,1,14,1,6,1,0,20,3,1,14,1,20,2,3,1,16,1,22,1,10,1,14,2,20,1,2,1,0,20,6,1,14,1,20,1,8,1,3,1,16,1,23,1,20,1,8,2,14,1,6,1,0,20,5,1,8,2,14,1,12,1,9,1,8,1,16,1,14,2,17,1,1,1,0,20,2,1,14,2,8,1,20,1,23,2,22,1,24,1,21,1,14,1,2,1,0,20,2,1,14,2,9,1,20,1,23,1,25,1,23,1,10,1,8,1,14,1,2,1,0,20,2,1,14,2,3,1,20,1,23,3,20,1,21,1,14,1,2,1,0,20,2,1,19,1,8,1,14,2,8,1,9,1,10,1,14,1,8,1,19,1,5,1,0,20,2,1,14,2,9,1,24,1,22,1,23,2,21,1,10,1,8,1,2,1,0,20,6,1,8,2,11,1,24,1,22,1,23,2,24,1,9,1,8,1,6,1,0,20,2,1,14,1,9,1,3,1,22,1,25,1,23,1,25,1,22,1,9,1,14,1,2,1,0,20,6,1,19,2,8,1,3,2,22,1,20,2,8,1,14,1,6,1,0,20,3,1,8,1,3,1,13,1,3,1,22,2,3,3,8,1,2,1,0,20,2,1,9,1,6,1,13,1,3,1,23,1,22,1,3,1,13,1,3,1,21,1,2,1,0,20,2,1,8,1,3,3,22,2,3,3,15,1,2,1,0,20,2,1,14,2,8,1,20,1,23,2,22,1,24,1,21,1,14,1,2,1,0,20,2,1,8,1,3,1,21,1,16,1,22,2,9,1,26,1,13,1,9,1,6,1,0,20,2,1,8,1,3,1,21,1,3,1,23,1,22,1,3,1,21,1,3,1,10,1,2,1,0,20,6,1,8,1,3,1,21,1,3,1,22,2,3,1,21,1,3,1,11,1,6,1,0,20,2,1,14,2,9,1,24,1,22,1,23,2,21,1,10,1,8,1,2,1,0,20,2,1,9,2,20,1,15,1,22,2,15,1,20,2,9,1,6,1,0,20,2,1,9,2,25,1,15,1,22,1,23,1,15,1,23,1,20,1,9,1,16,1,0,20,6,1,12,1,27,1,20,1,15,1,22,2,15,1,20,2,16,1,6,1,0,20,3,1,8,1,3,1,13,1,3,1,22,2,3,3,8,1,2,1,0,20,2,1,12,1,18,1,23,1,22,2,27,1,23,1,22,1,27,1,11,1,16,1,0,20,16,1,9,2,23,1,22,1,24,1,22,2,23,1,18,1,11,1,16,1,0,20,2,1,16,1,11,1,22,1,23,1,22,3,23,1,18,1,16,1,2,1,0,20,2,1,8,1,3,1,21,1,16,1,22,2,9,1,26,1,13,1,9,1,6,1,0,19,3,1,20,1,12,1,11,1,28,1,22,3,23,1,28,1,3,1,9,1,20,1,18,1,0,18,18,1,8,1,10,1,11,1,21,1,24,1,23,2,22,1,28,1,18,1,10,1,14,1,3,1,0,18,2,1,8,1,10,1,11,1,29,1,24,3,22,1,27,1,18,1,9,1,20,1,1,1,0,19,2,1,9,2,20,1,15,1,22,2,15,1,20,2,9,1,6,1,0,18,18,1,9,2,11,2,21,1,18,1,27,1,20,1,11,1,28,1,18,2,15,1,12,1,7,1,0,16,2,1,9,2,11,2,29,1,18,1,27,2,18,1,28,1,11,1,18,1,10,1,9,1,18,1,0,16,18,1,9,1,15,1,3,1,18,1,28,1,11,1,27,2,18,1,28,1,11,2,10,1,19,1,2,1,0,18,2,1,12,1,18,1,23,1,22,2,27,1,23,1,22,1,27,1,11,1,16,1,0,18,2,1,8,1,30,1,18,1,31,1,27,1,18,1,20,1,25,1,11,1,27,1,28,1,18,1,9,1,8,1,6,1,0,16,18,1,8,1,12,1,18,1,31,1,27,1,11,1,23,1,24,1,32,1,27,1,31,1,18,1,9,1,8,1,2,1,0,16,2,1,8,1,11,1,21,2,33,1,11,1,24,2,29,1,33,1,31,1,18,1,11,1,20,1,2,1,0,17,3,1,20,1,12,1,11,1,28,1,22,3,23,1,28,1,3,1,9,1,20,1,18,1,0,17,2,1,9,1,30,1,31,2,34,1,29,1,25,1,24,1,32,1,27,1,33,1,27,1,30,1,9,1,18,1,0,16,18,1,10,1,30,1,27,1,31,1,34,1,29,1,25,2,29,1,34,1,31,1,27,1,11,1,10,1,18,1,0,16,18,1,10,1,11,1,27,1,33,1,34,1,21,1,24,1,25,1,21,1,34,1,31,2,11,1,12,1,18,1,0,16,18,1,9,2,11,2,21,1,18,1,27,1,20,1,11,1,28,1,18,2,15,1,12,1,7,1,0,17,3,1,31,1,27,1,28,1,27,1,29,1,35,1,25,1,29,1,31,1,28,1,27,1,31,1,18,1,0,18,18,1,34,1,33,1,21,1,33,1,29,1,25,2,29,1,31,1,34,1,27,1,33,1,18,1,0,18,18,1,31,1,27,1,33,2,29,1,35,2,29,1,33,1,28,1,27,1,34,1,18,1,0,17,2,1,8,1,30,1,18,1,31,1,27,1,18,1,20,1,25,1,11,1,27,1,28,1,18,1,9,1,8,1,6,1,0,17,18,1,31,1,28,1,30,1,31,1,32,1,35,2,29,1,33,1,30,1,31,2,36,1,0,18,1,1,31,2,30,1,27,1,29,1,35,2,29,1,33,1,30,1,28,1,31,1,36,1,0,18,30,1,33,1,31,1,30,1,27,1,29,1,35,1,25,1,29,1,33,1,11,1,31,2,7,1,0,17,2,1,9,1,30,1,31,2,34,1,29,1,25,1,24,1,32,1,27,1,33,1,27,1,30,1,9,1,18,1,0,16,36,1,25,1,34,1,11,1,20,1,31,1,32,1,25,1,35,1,29,1,27,1,31,1,18,1,31,1,25,1,1,1,0,16,7,1,25,1,31,1,32,1,31,1,33,1,29,1,35,1,25,1,29,1,31,1,20,1,30,1,34,1,25,1,1,1,0,16,1,1,25,1,27,1,30,1,31,1,27,1,29,1,35,2,29,1,27,1,20,1,11,1,31,1,25,1,1,1,0,17,3,1,31,1,27,1,28,1,27,1,29,1,35,1,25,1,29,1,31,1,28,1,27,1,31,1,18,1,0,17,36,1,22,1,27,1,11,1,27,1,31,1,29,1,25,2,29,1,27,1,34,1,30,1,25,1,22,1,2,1,0,16,36,1,22,1,20,1,30,1,21,1,31,1,29,1,25,2,29,1,31,1,34,1,11,1,31,1,23,1,36,1,0,16,7,1,23,1,33,1,30,1,34,1,31,1,29,1,25,2,29,1,31,2,30,1,20,1,24,1,36,1,0,17,18,1,31,1,28,1,30,1,31,1,32,1,35,2,29,1,33,1,30,1,31,2,36,1,0,18,32,1,36,1,7,1,18,1,32,1,37,3,38,1,31,1,27,1,36,3,5,1,0,17,36,1,7,1,32,2,34,1,39,1,37,3,31,1,32,1,36,3,1,1,0,17,36,1,18,1,32,1,27,1,18,1,37,2,40,1,37,1,32,1,39,1,36,2,32,1,0,17,36,1,25,1,34,1,11,1,20,1,31,1,32,1,25,1,35,1,29,1,27,1,31,1,18,1,31,1,25,1,1,1,0,20,41,1,37,1,42,1,40,3,37,1,41,1,0,24,41,1,40,3,37,1,40,1,37,1,41,1,0,24,39,1,40,3,37,1,40,1,42,1,41,1,0,20,36,1,22,1,27,1,11,1,27,1,31,1,29,1,25,2,29,1,27,1,34,1,30,1,25,1,22,1,2,1,0,20,41,1,40,2,41,1,38,1,42,1,40,1,43,1,0,24,41,1,40,2,37,1,44,1,40,2,41,1,0,24,41,1,40,2,41,2,37,1,40,1,41,1,0,24,41,1,40,2,41,1,38,1,42,1,40,1,43,1,0,24,5,1,37,1,40,1,38,1,37,1,40,1,37,1,43,1,0,24,41,1,37,1,40,1,38,1,44,1,40,2,41,1,0,24,1,1,40,3,44,1,40,1,44,1,5,1,0,24,5,1,37,1,40,1,38,1,37,1,40,1,37,1,43,1,0,25,41,1,40,1,37,1,44,1,42,1,41,1,0,25,5,1,37,1,38,1,41,1,44,1,37,1,40,1,1,1,0,25,41,1,40,1,37,1,39,2,36,1,0,26,41,1,40,1,37,1,44,1,42,1,41,1,0,25,4,1,38,2,37,1,44,2,38,1,4,1,0,25,7,1,3,1,39,1,38,1,37,1,36,1,0,26,44,1,37,2,24,2,7,1,0,25,4,1,38,2,37,1,44,2,38,1,4,1,0,24,36,1,35,2,45,1,39,1,24,1,35,1,7,1,0,25,1,2,39,1,45,2,1,1,0,26,36,1,35,1,24,1,7,2,0,26,36,1,35,2,45,1,39,1,24,1,35,1,7,1,0,24,36,2,7,1,13,1,1,2,36,1,1,1,0,27,4,1,45,2,1,1,0,26,36,1,24,1,1,1,0,28,36,2,7,1,13,1,1,2,36,1,1,1,0,60,4,1,1,2,0,26,13,1,7,1,13,1,0,574,6,2,3,1,2,2,0,58,1,1,6,1,2,2,3,1,0,57,4,1,18,1,2,1,14,1,8,3,14,1,6,1,4,1,0,25,18,1,2,1,6,1,2,1,1,1,0,24,18,1,2,1,9,1,14,1,8,3,2,1,18,1,0,54,13,1,8,1,19,1,8,2,14,1,8,1,14,1,8,2,21,1,4,1,0,21,5,1,18,1,6,1,8,2,14,3,18,1,4,1,0,21,1,1,20,1,14,4,8,3,19,1,1,1,0,25,6,2,3,1,2,2,0,23,1,1,20,2,9,1,8,1,14,2,8,2,19,2,1,1,0,20,13,1,12,1,19,1,8,1,14,2,8,1,14,2,19,1,21,1,4,1,0,20,2,1,14,1,9,1,12,1,14,4,8,1,19,1,3,1,0,22,4,1,18,1,2,1,14,1,8,3,14,1,6,1,4,1,0,20,5,1,2,1,9,2,20,1,3,1,9,1,14,1,15,1,8,1,14,2,2,1,0,20,4,1,20,1,27,1,10,1,14,1,8,1,14,3,19,1,20,1,3,1,0,19,2,1,19,1,9,1,3,1,11,1,19,1,14,2,20,1,8,1,14,1,8,1,2,1,0,20,13,1,8,1,19,1,8,2,14,1,8,1,14,1,8,2,21,1,4,1,0,19,4,1,8,1,16,1,24,2,20,1,3,1,14,1,8,1,15,1,14,2,16,1,0,19,4,1,19,1,14,1,3,1,16,1,11,1,8,1,14,1,15,1,20,1,14,1,8,1,2,1,0,19,6,1,14,1,33,1,24,1,20,1,16,1,14,1,8,1,20,1,14,1,8,1,14,1,2,1,0,20,1,1,20,2,9,1,8,1,14,2,8,2,19,2,1,1,0,19,5,1,21,1,2,1,24,1,13,1,3,1,20,1,21,1,14,1,8,2,14,1,16,1,0,19,4,1,20,1,11,1,21,1,24,1,20,1,8,1,14,1,8,2,14,1,8,1,2,1,0,19,2,1,8,1,23,1,22,1,3,2,11,1,8,1,14,2,8,2,2,1,0,19,5,1,2,1,9,2,20,1,3,1,9,1,14,1,15,1,8,1,14,2,2,1,0,19,5,1,30,1,11,1,23,1,10,1,24,1,3,1,10,1,16,1,3,1,8,1,14,1,6,1,0,19,4,1,9,1,2,1,22,1,3,1,13,1,20,1,12,1,14,2,8,1,14,1,2,1,0,19,4,1,12,1,22,2,16,1,13,1,24,1,10,1,16,1,10,1,8,2,6,1,0,19,4,1,8,1,16,1,24,2,20,1,3,1,14,1,8,1,15,1,14,2,16,1,0,21,18,1,22,1,9,1,35,1,22,1,12,1,24,1,22,1,8,1,14,1,6,1,0,19,13,1,12,1,18,1,24,1,9,1,45,1,3,1,11,1,16,1,22,1,14,1,8,1,2,1,0,20,1,1,22,1,23,1,9,1,35,1,23,1,12,1,22,1,10,1,14,1,9,1,2,1,0,19,5,1,21,1,2,1,24,1,13,1,3,1,20,1,21,1,14,1,8,2,14,1,16,1,0,21,36,1,22,1,23,1,22,3,23,1,12,1,8,1,14,1,2,1,0,20,7,1,30,1,22,1,15,1,35,1,25,1,12,1,23,1,24,1,8,2,2,1,0,21,7,1,22,4,23,1,12,1,10,1,14,1,8,1,2,1,0,19,5,1,30,1,11,1,23,1,10,1,24,1,3,1,10,1,16,1,3,1,8,1,14,1,6,1,0,22,1,1,25,1,22,1,23,1,22,1,21,1,9,1,10,1,8,1,14,1,18,1,0,20,36,1,23,2,22,1,23,1,22,1,24,1,9,1,8,2,6,1,0,22,7,1,24,1,23,1,22,1,20,1,9,1,10,1,8,2,2,1,0,21,18,1,22,1,9,1,35,1,22,1,12,1,24,1,22,1,8,1,14,1,6,1,0,23,7,1,11,1,20,1,18,1,30,1,9,1,10,1,14,1,8,1,2,1,0,21,1,1,24,1,23,3,21,1,10,2,14,2,4,1,0,22,36,1,27,1,20,1,30,1,18,1,10,1,9,1,14,2,6,1,0,20,36,1,22,1,23,1,22,3,23,1,12,1,8,1,14,1,2,1,0,23,36,1,27,1,24,1,32,1,31,1,27,1,30,1,12,1,8,1,10,1,0,22,36,1,30,1,33,1,30,1,32,1,30,1,10,1,8,2,3,1,0,22,18,1,24,1,30,2,27,1,30,1,15,1,8,1,14,1,2,1,0,21,1,1,25,1,22,1,23,1,22,1,21,1,9,1,10,1,8,1,14,1,18,1,0,21,7,1,25,1,24,1,30,1,21,1,33,1,21,1,30,1,12,1,9,1,14,1,0,22,36,1,33,1,30,2,33,1,31,1,18,1,15,1,14,1,8,1,0,21,36,1,35,1,18,1,31,1,27,1,29,1,30,1,15,1,9,1,8,1,6,1,0,22,7,1,11,1,20,1,18,1,30,1,9,1,10,1,14,1,8,1,2,1,0,21,36,1,25,2,29,1,27,1,31,1,33,1,29,1,2,1,9,2,0,21,1,1,25,1,35,1,28,1,33,2,31,1,9,1,11,1,10,1,8,1,0,20,7,1,35,2,29,1,34,1,27,3,30,1,15,1,9,1,2,1,0,22,36,1,27,1,24,1,32,1,31,1,27,1,30,1,12,1,8,1,10,1,0,21,1,1,35,1,25,1,29,1,33,1,28,1,27,1,31,1,18,1,2,1,6,1,0,21,36,1,25,1,24,1,28,1,31,1,27,1,31,1,30,1,9,2,10,1,0,20,7,1,35,2,21,1,28,1,11,1,27,2,30,1,12,1,30,1,18,1,0,21,7,1,25,1,24,1,30,1,21,1,33,1,21,1,30,1,12,1,9,1,14,1,0,22,30,1,25,1,29,1,27,2,30,1,33,1,18,1,0,23,1,1,35,1,24,1,30,1,27,2,30,1,28,1,30,1,9,1,18,1,0,20,7,1,30,1,24,1,28,1,27,1,34,2,27,1,33,1,36,1,0,23,36,1,25,2,29,1,27,1,31,1,33,1,29,1,2,1,9,2,0,21,36,1,18,1,24,1,29,1,28,1,34,1,30,1,21,1,36,1,0,22,36,1,27,1,30,2,31,2,11,1,30,1,28,1,30,1,7,1,0,20,7,1,20,1,30,2,28,1,31,1,34,2,27,2,36,1,0,23,1,1,35,1,25,1,29,1,33,1,28,1,27,1,31,1,18,1,2,1,6,1,0,21,36,1,11,1,25,1,29,1,31,1,11,1,31,1,27,1,1,1,0,22,36,1,30,2,27,2,34,1,11,1,34,1,30,1,36,1,0,21,7,1,1,1,30,2,29,1,31,1,27,1,11,1,24,1,22,1,7,1,0,24,30,1,25,1,29,1,27,2,30,1,33,1,18,1,0,24,36,1,37,2,21,2,22,1,23,1,1,1,0,22,1,1,36,1,24,3,32,1,21,1,34,1,30,1,1,1,0,23,1,1,43,1,37,1,21,1,18,1,30,1,32,1,7,2,0,23,36,1,18,1,24,1,29,1,28,1,34,1,30,1,21,1,36,1,0,24,43,1,44,1,41,1,37,1,38,1,3,1,36,1,0,25,18,2,27,1,18,1,40,1,39,1,4,1,0,24,43,1,40,4,46,1,43,1,0,25,36,1,11,1,25,1,29,1,31,1,11,1,31,1,27,1,1,1,0,24,41,1,37,1,41,1,40,1,37,1,44,1,0,26,46,2,41,1,40,3,41,1,0,24,41,1,40,4,41,1,46,1,43,1,0,25,41,1,37,1,41,1,40,1,37,1,44,1,0,26,43,1,42,1,44,1,40,1,37,1,46,1,0,25,41,1,46,3,41,1,40,2,46,1,41,1,0,20,4,2,41,1,40,3,41,1,37,1,46,3,1,1,0,24,43,1,42,1,44,1,40,1,37,1,46,1,0,26,41,1,38,1,44,1,37,1,40,1,41,1,0,24,1,1,46,3,43,2,41,1,40,1,46,2,41,1,5,1,0,17,4,1,35,2,40,3,41,1,0,1,4,1,44,1,46,2,37,1,1,1,0,23,41,1,38,1,44,1,37,1,40,1,41,1,0,25,13,1,35,2,41,1,37,2,41,1,0,22,13,1,5,1,35,1,46,2,41,1,0,3,41,1,46,1,37,1,24,1,5,1,0,17,13,1,35,2,37,2,41,1,0,3,1,1,46,2,24,2,13,1,0,21,13,1,35,2,41,1,37,2,41,1,0,25,7,2,45,1,35,3,7,1,0,22,13,1,5,1,35,1,24,1,43,1,0,5,41,1,24,2,4,1,0,18,13,1,24,2,41,1,43,1,0,4,43,1,35,1,24,1,13,1,0,22,7,2,45,1,35,3,7,1,0,27,7,1,1,1,7,3,0,24,5,3,0,5,5,1,4,2,0,20,13,1,4,1,13,1,0,4,4,4,0,25,7,1,1,1,7,3,0,666,2,2,3,1,6,2,0,60,3,1,2,2,6,1,1,1,0,56,4,1,6,1,14,1,8,3,14,1,2,1,18,1,4,1,0,24,1,1,2,1,6,1,2,1,18,1,0,26,18,1,2,1,8,3,14,1,9,1,2,1,18,1,0,53,4,1,21,1,8,2,14,1,8,1,14,1,8,2,19,1,8,1,13,1,0,21,4,1,18,1,14,3,8,2,6,1,18,1,5,1,0,22,1,1,19,1,8,3,14,4,20,1,1,1,0,23,2,2,3,1,6,2,0,24,1,1,19,2,8,2,14,2,8,1,9,1,20,2,1,1,0,20,4,1,21,1,19,1,14,2,8,1,14,2,8,1,19,1,12,1,13,1,0,21,3,1,19,1,8,1,14,4,12,1,9,1,14,1,2,1,0,21,4,1,6,1,14,1,8,3,14,1,2,1,18,1,4,1,0,21,2,1,14,2,8,1,15,1,14,1,9,1,3,1,20,1,9,2,2,1,5,1,0,19,3,1,20,1,19,1,14,3,8,1,14,1,10,1,27,1,20,1,4,1,0,20,2,1,8,1,14,1,8,1,20,1,14,2,19,1,11,1,3,1,9,1,19,1,2,1,0,19,4,1,21,1,8,2,14,1,8,1,14,1,8,2,19,1,8,1,13,1,0,20,16,1,14,2,15,1,8,1,14,1,3,1,20,1,24,2,16,1,8,1,4,1,0,19,2,1,8,1,14,1,20,1,15,1,14,1,8,1,11,1,16,1,3,1,14,1,19,1,4,1,0,19,2,1,14,1,8,1,14,1,20,1,8,1,14,1,16,1,20,1,24,1,33,1,14,1,6,1,0,19,1,1,19,2,8,2,14,2,8,1,9,1,20,2,1,1,0,20,16,1,14,1,8,2,14,1,21,1,20,1,3,1,13,1,24,1,2,1,21,1,5,1,0,19,2,1,8,1,14,1,8,2,14,1,8,1,20,1,24,1,21,1,11,1,20,1,4,1,0,19,2,1,8,2,14,2,8,1,11,1,3,2,22,1,23,1,8,1,2,1,0,19,2,1,14,2,8,1,15,1,14,1,9,1,3,1,20,1,9,2,2,1,5,1,0,19,6,1,14,1,8,1,3,1,16,1,10,1,3,1,24,1,10,1,23,1,11,1,30,1,5,1,0,19,2,1,14,1,8,1,14,2,12,1,20,1,13,1,3,1,22,1,2,1,9,1,4,1,0,19,6,1,8,2,10,1,16,1,10,1,24,1,13,1,16,1,22,2,12,1,4,1,0,19,16,1,14,2,15,1,8,1,14,1,3,1,20,1,24,2,16,1,8,1,4,1,0,19,6,1,14,1,8,1,22,1,24,1,12,1,22,1,35,1,9,1,22,1,18,1,0,21,2,1,8,1,14,1,22,1,16,1,11,1,3,1,45,1,9,1,24,1,18,1,12,1,13,1,0,19,2,1,9,1,14,1,10,1,22,1,12,1,23,1,35,1,9,1,23,1,22,1,1,1,0,20,16,1,14,1,8,2,14,1,21,1,20,1,3,1,13,1,24,1,2,1,21,1,5,1,0,19,2,1,14,1,8,1,12,1,23,1,22,3,23,1,22,1,36,1,0,21,2,1,8,2,24,1,23,1,12,1,25,1,35,1,15,1,22,1,30,1,7,1,0,20,2,1,8,1,14,1,10,1,12,1,23,1,22,4,7,1,0,21,6,1,14,1,8,1,3,1,16,1,10,1,3,1,24,1,10,1,23,1,11,1,30,1,5,1,0,18,18,1,14,1,8,1,10,1,9,1,21,1,22,1,23,1,22,1,25,1,1,1,0,22,6,1,8,2,9,1,24,1,22,1,23,1,22,1,23,2,36,1,0,21,2,1,8,2,10,1,9,1,20,1,22,1,23,1,24,1,7,1,0,22,6,1,14,1,8,1,22,1,24,1,12,1,22,1,35,1,9,1,22,1,18,1,0,20,2,1,8,1,14,1,10,1,9,1,30,1,18,1,20,1,11,1,7,1,0,22,4,1,14,2,10,2,21,1,23,3,24,1,1,1,0,21,6,1,14,2,9,1,10,1,18,1,30,1,20,1,27,1,36,1,0,23,2,1,14,1,8,1,12,1,23,1,22,3,23,1,22,1,36,1,0,20,10,1,8,1,12,1,30,1,27,1,31,1,32,1,24,1,27,1,36,1,0,22,3,1,8,2,10,1,30,1,32,1,30,1,33,1,30,1,36,1,0,22,2,1,14,1,8,1,15,1,30,1,27,1,30,2,24,1,18,1,0,22,18,1,14,1,8,1,10,1,9,1,21,1,22,1,23,1,22,1,25,1,1,1,0,21,14,1,9,1,12,1,30,1,21,1,33,1,21,1,30,1,24,1,25,1,7,1,0,21,8,1,14,1,15,1,18,1,31,1,33,1,30,2,33,1,36,1,0,22,6,1,8,1,9,1,15,1,30,1,29,1,27,1,31,1,18,1,35,1,36,1,0,21,2,1,8,1,14,1,10,1,9,1,30,1,18,1,20,1,11,1,7,1,0,22,9,2,2,1,29,1,33,1,31,1,27,1,29,1,25,2,36,1,0,21,8,1,10,1,11,1,9,1,31,1,33,2,28,1,35,1,25,1,1,1,0,21,2,1,9,1,15,1,30,1,27,3,34,1,29,1,35,2,7,1,0,20,10,1,8,1,12,1,30,1,27,1,31,1,32,1,24,1,27,1,36,1,0,22,6,1,2,1,18,1,31,1,27,1,28,1,33,1,29,1,25,1,35,1,1,1,0,21,10,1,9,2,30,1,31,1,27,1,31,1,28,1,24,1,25,1,36,1,0,21,18,1,30,1,12,1,30,1,27,2,11,1,28,1,21,1,35,2,7,1,0,20,14,1,9,1,12,1,30,1,21,1,33,1,21,1,30,1,24,1,25,1,7,1,0,23,18,1,33,1,30,1,27,2,29,1,25,1,30,1,0,22,18,1,9,1,30,1,28,1,30,1,27,2,30,1,24,1,35,1,1,1,0,23,36,1,33,1,27,1,34,2,27,1,28,1,24,1,30,1,7,1,0,20,9,2,2,1,29,1,33,1,31,1,27,1,29,1,25,2,36,1,0,23,36,1,21,1,30,1,34,1,28,1,29,1,24,1,18,1,36,1,0,22,7,1,30,1,28,1,30,1,11,1,31,2,30,2,27,1,36,1,0,22,36,1,27,2,34,2,31,1,28,1,30,2,20,1,7,1,0,19,6,1,2,1,18,1,31,1,27,1,28,1,33,1,29,1,25,1,35,1,1,1,0,23,1,1,27,1,31,1,11,1,31,1,29,1,25,1,11,1,36,1,0,23,36,1,30,1,34,1,11,1,34,1,27,2,30,2,36,1,0,22,7,1,22,1,24,1,11,1,27,1,31,1,29,1,30,2,1,1,7,1,0,21,18,1,33,1,30,1,27,2,29,1,25,1,30,1,0,24,1,1,23,1,22,1,21,2,37,2,36,1,0,24,1,1,30,1,34,1,21,1,32,1,24,3,36,1,1,1,0,22,7,2,32,1,30,1,18,1,21,1,37,1,43,1,1,1,0,23,36,1,21,1,30,1,34,1,28,1,29,1,24,1,18,1,36,1,0,24,36,1,3,1,38,1,37,1,41,1,44,1,43,1,0,25,4,1,39,1,40,1,18,1,27,1,18,2,0,26,43,1,46,1,40,4,43,1,0,23,1,1,27,1,31,1,11,1,31,1,29,1,25,1,11,1,36,1,0,25,44,1,37,1,40,1,41,1,37,1,41,1,0,25,41,1,40,3,41,1,46,2,0,25,43,1,46,1,41,1,40,4,41,1,0,25,44,1,37,1,40,1,41,1,37,1,41,1,0,26,46,1,37,1,40,1,44,1,42,1,43,1,0,24,41,1,46,1,40,2,41,1,46,3,41,1,0,23,1,1,46,3,37,1,41,1,40,3,41,1,4,2,0,22,46,1,37,1,40,1,44,1,42,1,43,1,0,26,41,1,40,1,37,1,44,1,38,1,41,1,0,22,5,1,41,1,46,2,40,1,41,1,43,2,46,3,1,1,0,21,1,1,37,1,46,2,44,1,4,1,0,1,41,1,40,3,35,2,4,1,0,21,41,1,40,1,37,1,44,1,38,1,41,1,0,26,41,1,37,2,41,1,35,2,13,1,0,21,5,1,24,1,37,1,46,1,41,1,0,3,41,1,46,2,35,1,5,1,13,1,0,18,13,1,24,2,46,2,1,1,0,3,41,1,37,2,35,2,13,1,0,21,41,1,37,2,41,1,35,2,13,1,0,25,7,1,35,3,45,1,7,2,0,21,4,1,24,2,41,1,0,5,43,1,24,1,35,1,5,1,13,1,0,19,13,1,24,1,35,1,43,1,0,4,43,1,41,1,24,2,13,1,0,22,7,1,35,3,45,1,7,2,0,25,7,3,1,1,7,1,0,24,4,2,5,1,0,5,5,3,0,22,4,4,0,4,13,1,4,1,13,1,0,23,7,3,1,1,7,1,0,539,7,1,2,2,6,2,1,1,0,121,18,1,9,2,12,2,14,1,8,1,18,1,1,1,0,25,2,2,1,1,2,1,0,28,2,2,6,1,7,1,0,56,18,1,2,1,8,1,14,2,15,1,8,1,15,1,14,2,21,1,1,1,0,22,1,1,6,1,10,1,12,1,8,1,14,1,6,1,1,1,0,23,1,1,2,1,3,1,9,1,12,1,8,2,11,1,30,1,0,25,7,1,2,2,6,2,1,1,0,23,2,1,20,2,8,2,14,2,8,3,19,1,6,1,0,21,30,1,8,1,14,1,15,1,8,2,14,3,30,1,0,22,2,1,8,2,10,2,8,3,9,1,1,1,0,23,18,1,9,2,12,2,14,1,8,1,18,1,1,1,0,21,6,1,14,1,20,1,8,1,9,1,14,2,19,1,8,1,19,1,14,1,2,1,0,21,2,1,8,3,14,2,8,3,2,1,0,22,2,1,14,4,8,1,14,2,9,1,2,1,0,21,18,1,2,1,8,1,14,2,15,1,8,1,15,1,14,2,21,1,1,1,0,20,2,1,14,4,8,1,14,5,2,1,0,20,6,1,14,1,8,1,14,1,20,1,8,1,20,1,14,2,8,2,3,1,0,20,6,1,14,3,19,1,8,1,20,1,14,3,8,1,2,1,0,20,2,1,20,2,8,2,14,2,8,3,19,1,6,1,0,20,2,1,14,10,2,1,0,20,2,1,14,3,8,2,14,5,2,1,0,20,2,1,14,4,8,1,14,5,6,1,0,20,6,1,14,1,20,1,8,1,9,1,14,2,19,1,8,1,19,1,14,1,2,1,0,20,2,1,14,10,2,1,0,20,2,1,14,10,2,1,0,20,2,1,14,10,3,1,0,20,2,1,14,4,8,1,14,5,2,1,0,20,6,1,8,2,14,4,8,1,14,3,6,1,0,20,2,1,8,1,14,8,8,1,2,1,0,20,2,1,14,10,2,1,0,20,2,1,14,10,2,1,0,20,6,1,8,3,14,3,8,2,14,2,6,1,0,20,6,1,8,2,14,6,8,2,2,1,0,20,6,1,8,1,15,1,14,6,10,1,8,1,2,1,0,20,2,1,14,10,2,1,0,19,4,1,9,1,14,1,8,3,12,1,8,1,14,1,8,1,9,1,14,2,18,1,0,19,6,1,8,1,15,1,8,1,14,4,8,1,15,1,8,1,6,1,0,20,3,1,14,1,10,1,8,1,14,5,15,1,14,1,2,1,0,20,6,1,8,2,14,4,8,1,14,3,6,1,0,18,2,1,8,1,14,3,8,1,15,1,8,1,10,1,21,1,14,1,8,3,14,1,13,1,0,18,2,1,14,1,8,2,14,2,8,1,14,2,8,1,14,1,2,1,0,19,2,1,8,1,14,1,9,1,14,2,8,1,14,1,10,1,14,1,8,3,18,1,0,19,6,1,8,3,14,3,8,2,14,2,6,1,0,18,7,1,14,1,8,1,10,1,14,1,8,1,15,1,14,2,10,1,14,2,12,1,14,2,2,1,0,16,13,1,2,1,14,1,8,7,14,2,8,2,2,1,1,1,0,16,7,1,8,3,14,2,8,1,14,2,8,1,14,2,8,1,14,2,18,1,0,17,4,1,9,1,14,1,8,3,12,1,8,1,14,1,8,1,9,1,14,2,18,1,0,17,18,1,2,1,12,1,16,1,8,2,10,1,14,1,8,2,14,1,9,1,2,1,12,1,30,1,5,1,0,16,1,1,8,1,14,1,12,1,8,1,14,1,15,1,8,1,14,1,15,1,8,1,14,1,12,1,14,1,8,1,7,1,0,16,7,1,12,1,9,1,11,1,12,1,8,1,10,1,14,2,8,2,12,1,9,1,8,1,12,1,18,1,0,16,2,1,8,1,14,3,8,1,15,1,8,1,10,1,21,1,14,1,8,3,14,1,13,1,0,17,5,1,32,1,27,1,16,1,9,1,10,1,8,2,12,2,6,1,2,2,0,18,1,1,9,1,8,1,16,1,21,1,8,1,15,1,14,2,8,2,15,1,6,1,12,1,9,1,18,1,0,17,18,1,6,2,11,1,8,1,10,2,8,1,9,1,8,1,11,1,3,1,12,1,6,1,0,17,7,1,14,1,8,1,10,1,14,1,8,1,15,1,14,2,10,1,14,2,12,1,14,2,2,1,0,18,18,1,31,1,34,1,6,1,12,4,11,1,28,1,33,1,18,1,0,19,7,1,2,1,28,1,2,1,9,5,10,1,2,1,21,1,2,1,18,1,0,19,18,1,29,1,21,1,2,1,9,2,12,1,10,1,6,1,21,2,18,1,0,18,18,1,2,1,12,1,16,1,8,2,10,1,14,1,8,2,14,1,9,1,2,1,12,1,30,1,5,1,0,17,36,1,33,1,29,1,30,1,27,1,2,4,31,1,30,1,28,1,27,1,7,1,0,19,36,1,29,1,21,1,6,2,12,1,9,2,2,1,21,1,27,1,30,1,0,19,7,1,31,1,11,1,21,3,2,3,21,1,31,1,33,1,31,1,1,1,0,18,5,1,32,1,27,1,16,1,9,1,10,1,8,2,12,2,6,1,2,2,0,18,5,1,25,1,29,1,18,1,21,1,33,1,27,1,33,4,34,1,30,1,21,1,20,1,1,1,0,17,36,1,27,1,31,1,21,2,28,1,2,1,21,1,2,1,21,1,33,1,18,1,27,1,1,1,0,18,27,2,32,1,31,1,33,3,21,1,27,2,31,1,30,1,31,1,34,1,0,19,18,1,31,1,34,1,6,1,12,4,11,1,28,1,33,1,18,1,0,18,36,1,23,1,20,1,30,1,21,1,33,3,27,2,33,1,34,1,30,1,20,1,23,1,7,1,0,17,36,1,27,1,28,1,33,6,31,2,21,1,27,1,30,1,0,17,7,1,20,1,27,1,11,1,21,1,33,6,34,1,30,1,34,1,20,1,36,1,0,17,36,1,33,1,29,1,30,1,27,1,2,4,31,1,30,1,28,1,27,1,7,1,0,18,7,2,36,1,32,1,39,1,32,1,37,2,39,3,5,1,30,1,36,1,4,1,0,16,36,1,27,1,28,1,21,1,34,1,31,1,33,4,31,1,21,2,34,1,33,1,7,1,0,16,36,1,25,1,36,1,32,1,39,3,32,2,30,1,18,1,32,2,11,1,30,1,36,1,0,16,5,1,25,1,29,1,18,1,21,1,33,1,27,1,33,4,34,1,30,1,21,1,20,1,1,1,0,20,43,1,40,1,42,1,40,2,42,2,43,1,0,20,36,1,1,1,7,1,32,2,37,1,32,1,39,1,37,3,39,1,32,1,1,3,0,19,43,1,37,3,40,3,37,2,36,1,0,19,36,1,23,1,20,1,30,1,21,1,33,3,27,2,33,1,34,1,30,1,20,1,23,1,7,1,0,20,41,1,37,1,44,1,41,2,44,1,40,1,43,1,0,23,43,1,37,1,40,3,44,1,42,2,37,1,43,1,0,22,4,1,37,2,41,3,37,3,5,1,0,20,7,2,36,1,32,1,39,1,32,1,37,2,39,3,5,1,30,1,36,1,4,1,0,20,43,1,40,2,41,1,37,1,40,2,43,1,0,23,4,1,37,2,41,4,37,2,43,1,0,22,13,1,38,1,37,1,44,1,41,2,37,1,40,1,37,1,4,1,0,23,43,1,40,2,41,1,37,1,40,2,43,1,0,24,5,1,44,1,40,1,37,2,40,1,38,1,4,1,0,24,41,1,37,2,41,2,37,1,46,1,43,1,0,24,41,1,46,1,37,1,41,2,37,1,44,1,41,1,0,24,5,1,44,1,40,1,37,2,40,1,38,1,4,1,0,24,4,1,37,1,42,1,37,2,42,1,37,1,4,1,0,24,43,1,35,2,41,2,37,1,46,1,41,1,0,24,43,1,44,1,46,1,41,2,35,2,43,1,0,24,4,1,37,1,42,1,37,2,42,1,37,1,4,1,0,24,36,1,35,1,37,1,44,1,47,1,38,1,35,1,1,1,0,24,1,1,35,1,45,1,39,1,41,1,37,1,44,1,1,1,0,24,4,1,45,2,39,2,45,1,35,1,1,1,0,24,36,1,35,1,37,1,44,1,47,1,38,1,35,1,1,1,0,24,1,1,35,2,47,1,45,1,35,2,1,1,0,24,1,1,45,2,1,3,36,1,13,1,0,25,1,3,7,1,45,2,1,1,0,24,1,1,35,2,47,1,45,1,35,2,1,1,0,25,36,1,7,1,13,2,7,1,36,1,0,26,1,2,0,34,36,1,7,1,0,26,36,1,7,1,13,2,7,1,36,1,0,141]},"npc_girl_ponytail":{"w":128,"h":128,"pal":["#7a4425","#884826","#954e29","#342938","#87481d","#e49a59","#fdcd74","#873d29","#fbc464","#f8bb59","#d79447","#fac15d","#cf893a","#d18c43","#fed996","#c27e37","#efa68d","#da766a","#241524","#fec59a","#fcc8a2","#b0625b","#331826","#28131e","#ebe7e8","#281724","#612b32","#553643","#44474a","#506159","#3c4a49","#485351","#779c84","#a1c6aa","#9cc5a6","#6e917b","#4b4d51","#3d514d","#943744","#3a363a","#535355","#3e3941","#0c0010","#5d6f81","#97af9d","#c7bdc3","#86947d"],"rle":[0,398,1,1,2,2,0,29,3,1,2,2,4,1,0,27,4,1,5,1,2,1,3,1,0,60,3,1,6,1,7,2,4,1,0,27,8,1,6,1,9,1,10,1,6,1,4,1,0,26,2,1,10,1,7,1,10,1,3,1,0,59,2,2,3,1,2,2,0,27,2,3,3,1,2,2,0,26,2,2,3,1,2,2,0,28,1,1,2,2,0,27,1,1,9,2,10,3,3,1,0,25,2,1,11,1,12,1,9,2,10,1,2,1,0,25,3,1,9,2,10,3,5,1,0,26,3,1,6,1,7,2,4,1,0,25,2,1,13,1,11,1,12,1,11,2,9,2,2,1,0,23,2,1,11,2,9,1,11,1,14,1,10,1,9,1,3,1,0,23,5,1,13,1,9,1,12,1,11,1,13,1,12,1,9,1,3,1,0,25,2,2,3,1,2,2,0,24,4,1,10,1,9,1,10,1,5,1,12,1,9,1,15,2,10,1,2,1,0,21,2,1,6,1,9,1,10,1,3,1,9,1,12,1,9,1,15,1,10,1,2,1,0,21,4,1,10,3,3,1,12,2,15,2,10,1,2,1,0,23,1,1,9,2,10,3,3,1,0,23,10,1,15,1,10,1,3,1,6,1,3,1,6,2,15,2,10,1,0,21,2,1,15,1,10,1,6,2,3,1,16,1,6,1,15,2,2,1,0,21,3,1,15,1,10,1,6,2,5,1,13,1,10,1,15,1,7,1,2,1,0,22,2,1,13,1,11,1,12,1,11,2,9,2,2,1,0,22,2,1,9,1,14,1,3,1,6,1,17,1,2,2,6,1,7,1,9,1,0,21,5,1,7,1,14,1,6,3,3,1,2,1,6,1,15,1,9,1,0,21,5,1,7,1,11,1,2,1,6,2,2,2,6,1,15,1,9,1,0,21,4,1,10,1,9,1,10,1,5,1,12,1,9,1,15,2,10,1,2,1,0,21,2,1,11,1,18,1,19,1,20,3,19,1,2,1,10,1,9,1,0,21,10,2,3,1,19,1,20,2,21,1,19,1,22,1,10,2,0,21,10,1,3,2,19,1,20,3,19,1,3,1,10,2,0,21,10,1,15,1,10,1,3,1,6,1,3,1,6,2,15,2,10,1,0,21,2,2,23,1,24,1,21,1,20,2,25,1,23,1,5,1,6,1,0,21,11,1,2,1,19,1,26,1,20,3,25,1,19,1,1,1,6,1,0,21,11,1,5,1,19,1,23,1,20,3,24,1,19,1,2,1,10,1,0,21,2,1,9,1,14,1,3,1,6,1,17,1,2,2,6,1,7,1,9,1,0,21,11,1,1,1,17,1,25,1,20,2,21,1,25,1,17,1,1,1,11,1,0,21,11,1,2,1,17,1,25,1,20,3,25,1,17,1,2,1,6,1,0,21,11,1,5,1,17,1,25,1,20,3,25,1,17,1,27,1,6,1,0,21,2,1,11,1,18,1,19,1,20,3,19,1,2,1,10,1,9,1,0,22,1,1,6,1,20,4,6,2,2,1,4,1,0,22,2,1,18,1,20,1,21,1,20,2,17,1,6,1,2,1,4,1,0,22,8,1,6,1,21,1,20,3,6,2,2,1,3,1,0,21,2,2,23,1,24,1,21,1,20,2,25,1,23,1,5,1,6,1,0,23,19,1,21,1,20,2,21,2,27,1,11,1,3,1,0,23,19,1,28,1,21,1,20,1,21,1,28,1,6,1,14,1,3,1,0,23,19,1,27,1,21,1,20,1,21,1,27,1,8,1,11,1,9,1,0,21,11,1,1,1,17,1,25,1,20,2,21,1,25,1,17,1,1,1,11,1,0,22,29,3,20,2,17,1,29,2,30,1,12,1,3,1,0,21,29,1,31,1,30,1,20,3,32,1,29,2,9,1,7,1,0,21,29,1,31,1,29,1,17,1,20,2,29,1,31,1,30,1,12,1,3,1,0,21,1,1,6,1,20,4,6,2,2,1,4,1,0,21,31,1,33,1,34,1,32,1,21,1,20,1,21,1,35,2,33,1,31,1,3,1,0,20,28,1,36,1,34,2,20,2,21,1,34,2,33,1,1,1,6,1,0,20,28,1,36,1,34,2,21,1,20,1,21,1,34,1,35,1,33,1,29,1,3,1,0,22,19,1,21,1,20,2,21,2,27,1,11,1,3,1,0,21,29,1,35,1,34,3,30,1,34,3,35,1,29,1,0,21,29,1,34,1,35,2,34,1,30,1,34,1,35,3,30,1,0,21,29,1,35,1,34,3,31,1,34,1,35,3,29,1,0,22,29,3,20,2,17,1,29,2,30,1,12,1,3,1,0,19,29,1,34,1,35,1,36,1,34,2,31,1,35,1,34,1,36,1,35,1,34,1,28,1,0,19,29,1,35,2,36,1,35,1,34,1,31,1,34,1,35,1,32,1,33,1,35,1,37,1,0,20,30,1,35,1,36,1,35,1,34,1,31,1,35,2,30,1,35,2,29,1,0,20,31,1,33,1,34,1,32,1,21,1,20,1,21,1,35,2,33,1,31,1,3,1,0,19,29,1,35,1,30,1,31,1,34,1,35,1,31,1,35,1,34,1,32,1,36,1,34,1,37,1,0,19,31,1,35,1,30,1,38,1,35,2,31,1,35,1,34,1,38,1,31,1,35,1,29,1,0,19,29,1,35,1,36,1,30,1,35,2,31,1,35,2,32,1,30,1,35,1,29,1,0,20,29,1,35,1,34,3,30,1,34,3,35,1,29,1,0,20,29,1,34,1,31,2,36,1,35,1,30,1,34,1,36,1,32,1,31,1,34,1,29,1,0,19,1,1,36,1,31,2,33,1,35,1,31,1,35,1,33,1,31,2,36,1,29,1,0,19,28,1,35,1,31,2,33,1,35,1,31,1,35,1,33,1,31,2,34,1,29,1,0,19,29,1,34,1,35,1,36,1,34,2,31,1,35,1,34,1,36,1,35,1,34,1,28,1,0,18,19,1,20,2,29,1,28,1,17,1,21,3,17,1,29,1,28,1,20,1,17,1,26,1,0,17,19,1,21,2,27,1,28,1,6,1,34,1,21,2,17,1,22,1,27,1,20,1,21,1,27,1,0,17,26,1,20,2,28,1,8,1,17,1,34,1,21,2,36,1,39,1,27,1,20,2,26,1,0,18,29,1,35,1,30,1,31,1,34,1,35,1,31,1,35,1,34,1,32,1,36,1,34,1,37,1,0,18,4,1,20,2,24,1,40,1,29,5,4,1,19,1,21,1,20,1,26,1,0,18,27,1,4,1,0,1,23,1,29,2,32,1,29,2,40,1,26,1,4,2,0,18,4,1,20,1,17,1,28,1,24,1,29,5,4,1,24,1,20,2,26,1,0,18,29,1,34,1,31,2,36,1,35,1,30,1,34,1,36,1,32,1,31,1,34,1,29,1,0,19,19,1,26,1,24,1,29,1,41,2,30,1,41,2,42,1,26,1,4,2,0,22,26,1,41,2,32,1,41,2,37,1,24,1,0,21,26,1,4,2,26,1,41,2,37,1,32,3,26,2,19,1,0,18,19,1,20,2,29,1,28,1,17,1,21,3,17,1,29,1,28,1,20,1,17,1,26,1,0,20,19,1,29,1,41,1,4,1,43,1,19,1,41,1,28,1,26,1,0,24,23,1,41,1,37,1,26,2,41,2,23,1,0,24,26,1,32,2,26,1,40,1,32,2,23,1,0,23,19,1,29,1,41,1,4,1,43,1,19,1,41,1,28,1,26,1,0,24,24,1,41,1,26,1,0,1,23,1,41,1,24,1,0,25,26,1,37,1,32,1,19,1,26,1,37,2,0,25,19,1,41,1,32,1,26,1,40,1,32,1,29,1,0,25,24,1,41,1,26,1,0,1,23,1,41,1,24,1,0,25,24,1,41,1,26,1,0,1,23,1,41,1,24,1,0,26,26,1,29,1,4,1,26,1,29,1,26,1,0,26,24,1,37,1,26,1,29,2,24,1,0,25,24,1,41,1,26,1,0,1,23,1,41,1,24,1,0,25,24,1,37,1,23,1,0,1,24,1,41,1,26,1,0,26,23,1,25,1,29,1,26,1,29,1,26,1,0,26,26,1,29,1,26,1,29,1,25,1,19,1,0,25,24,1,37,1,23,1,0,1,24,1,41,1,26,1,0,24,43,1,25,2,26,1,0,1,26,1,25,2,43,1,0,25,43,1,24,1,26,2,25,2,43,1,0,24,19,1,25,2,24,1,27,1,26,1,43,1,0,24,43,1,25,2,26,1,0,1,26,1,25,2,43,1,0,23,19,1,23,2,26,1,0,1,19,1,23,2,26,1,0,28,24,1,25,2,19,1,0,24,19,1,25,2,19,1,0,27,19,1,23,2,26,1,0,1,19,1,23,2,26,1,0,61,23,1,19,1,0,26,19,2,0,580,2,2,0,30,2,1,3,1,42,1,0,29,2,1,3,2,0,53,4,1,2,1,6,1,2,3,1,1,15,1,9,1,7,1,15,1,0,21,4,2,2,2,11,2,42,1,15,1,10,1,7,2,4,1,0,21,2,4,14,1,4,1,2,1,11,1,9,2,0,52,42,1,16,1,10,2,12,1,10,2,12,1,3,1,11,1,6,1,15,1,39,1,0,19,2,1,10,1,9,1,10,1,12,1,9,1,10,2,3,1,6,2,7,1,2,1,0,19,4,1,3,1,6,1,10,1,9,1,12,1,10,1,9,1,3,1,6,2,9,1,2,1,0,28,2,2,0,20,2,1,6,1,9,1,10,1,15,1,10,2,9,1,12,1,7,1,2,1,13,1,10,2,0,18,5,1,12,3,15,1,9,1,12,1,10,1,9,1,11,1,5,1,13,1,10,2,2,1,0,17,4,1,6,1,10,1,9,1,15,1,10,1,12,1,9,2,7,1,2,1,13,1,9,2,0,20,4,1,2,1,6,1,2,3,1,1,15,1,9,1,7,1,15,1,0,18,4,1,13,1,10,1,9,1,11,1,15,2,9,3,15,1,5,1,13,1,9,2,0,17,3,1,10,2,11,1,13,1,15,2,10,1,15,1,9,1,6,1,5,1,16,1,10,2,2,1,0,16,4,1,13,1,10,1,9,1,14,1,15,2,9,3,15,1,6,1,14,1,9,2,0,19,42,1,16,1,10,2,12,1,10,2,12,1,3,1,11,1,6,1,15,1,39,1,0,17,4,1,9,1,10,1,2,1,17,1,3,2,11,1,12,1,10,3,3,1,10,1,12,1,0,17,2,1,10,1,3,1,17,2,3,1,15,1,11,1,12,1,10,1,12,1,11,1,2,1,6,1,10,1,2,1,0,16,4,1,9,1,13,1,1,1,17,1,22,1,3,1,9,1,11,1,12,2,11,1,2,1,11,1,10,1,0,18,2,1,6,1,9,1,10,1,15,1,10,2,9,1,12,1,7,1,2,1,13,1,10,2,0,17,4,1,13,1,2,1,20,1,17,1,1,1,2,1,12,1,14,1,10,1,12,1,11,1,3,1,6,2,0,17,2,1,6,1,21,1,17,1,27,1,2,1,5,1,11,1,13,1,10,1,11,2,5,1,11,2,2,1,0,16,4,1,13,1,2,1,20,1,27,1,2,2,10,1,11,1,12,2,11,1,2,1,11,1,14,1,0,17,4,1,13,1,10,1,9,1,11,1,15,2,9,3,15,1,5,1,13,1,9,2,0,18,4,1,27,1,20,1,24,2,2,1,12,1,5,1,6,1,10,1,11,1,2,1,10,1,3,1,0,18,27,2,20,1,23,1,19,1,9,1,13,1,2,1,11,2,16,1,2,1,10,1,3,1,0,18,27,2,20,1,24,2,2,1,10,1,2,1,14,1,11,1,14,1,2,1,9,1,3,1,0,17,4,1,9,1,10,1,2,1,17,1,3,2,11,1,12,1,10,3,3,1,10,1,12,1,0,19,27,1,20,1,44,1,25,1,27,1,5,1,21,1,2,1,11,2,5,1,12,1,2,1,0,19,4,1,20,1,30,1,25,1,11,1,3,1,20,1,2,1,11,1,3,1,2,1,10,1,5,1,0,19,4,1,20,2,25,1,27,1,14,1,21,1,2,1,11,2,2,1,6,1,3,1,0,17,4,1,13,1,2,1,20,1,17,1,1,1,2,1,12,1,14,1,10,1,12,1,11,1,3,1,6,2,0,18,26,1,4,1,20,2,17,1,20,1,21,1,20,1,14,1,11,1,2,1,11,1,12,1,3,1,0,18,26,1,21,1,20,1,21,1,17,1,20,2,3,1,11,1,14,1,2,2,11,1,2,1,0,19,4,1,21,1,20,1,6,1,20,1,21,1,20,1,11,2,2,1,11,1,10,1,2,1,0,18,4,1,27,1,20,1,24,2,2,1,12,1,5,1,6,1,10,1,11,1,2,1,10,1,3,1,0,20,19,1,20,4,2,1,14,1,3,1,0,1,11,1,9,2,0,20,19,1,20,4,2,1,14,1,0,2,2,1,10,2,3,1,0,19,19,1,20,4,2,1,14,1,42,1,4,1,11,1,10,2,0,19,27,1,20,1,44,1,25,1,27,1,5,1,21,1,2,1,11,2,5,1,12,1,2,1,0,21,26,1,20,3,2,2,0,2,4,1,14,1,10,1,2,1,0,20,4,1,20,1,21,1,6,1,2,1,0,4,14,1,9,1,10,1,0,20,26,1,20,3,2,1,39,1,0,2,4,1,11,1,9,1,3,1,0,17,26,1,4,1,20,2,17,1,20,1,21,1,20,1,14,1,11,1,2,1,11,1,12,1,3,1,0,22,4,1,18,1,30,1,36,1,37,1,0,4,3,1,4,1,0,20,4,1,6,2,22,1,28,1,0,5,4,1,39,1,0,21,27,1,6,1,30,1,33,1,37,1,0,4,4,2,0,19,19,1,20,4,2,1,14,1,3,1,0,1,11,1,9,2,0,21,29,1,31,1,30,1,36,1,34,1,33,1,29,1,0,24,29,1,45,1,29,1,36,1,35,2,29,1,0,26,29,2,30,1,36,2,45,1,29,1,0,25,26,1,20,3,2,2,0,2,4,1,14,1,10,1,2,1,0,19,29,1,34,1,32,1,35,1,34,1,35,2,33,1,29,1,0,22,4,1,45,1,38,1,35,5,37,1,0,24,37,1,34,1,30,1,34,1,35,3,38,1,31,1,0,25,4,1,18,1,30,1,36,1,37,1,0,4,3,1,4,1,0,19,29,1,34,2,35,2,30,1,34,2,31,1,0,22,37,1,32,1,31,1,35,3,45,1,35,1,32,1,0,24,37,1,31,1,34,1,35,1,34,1,35,2,31,1,33,1,38,1,0,23,29,1,31,1,30,1,36,1,34,1,33,1,29,1,0,24,29,1,31,1,34,2,36,1,38,1,30,1,34,1,29,1,0,21,4,1,30,1,35,3,38,1,35,1,36,2,33,1,29,1,0,22,19,1,36,1,35,1,34,1,38,1,36,3,31,1,33,1,17,1,4,1,0,21,29,1,34,1,32,1,35,1,34,1,35,2,33,1,29,1,0,23,4,1,36,1,35,1,34,2,31,1,32,1,34,1,29,1,0,20,26,1,21,2,30,1,36,1,38,1,45,1,35,1,36,2,22,1,6,1,26,1,0,20,4,1,17,1,45,1,35,1,31,1,36,1,34,1,36,2,31,1,29,1,21,1,20,1,26,1,0,20,29,1,34,2,35,2,30,1,34,2,31,1,0,22,4,1,20,1,27,1,15,2,17,1,28,2,21,1,4,1,0,20,4,1,21,1,19,1,4,1,28,1,21,2,20,1,17,2,20,2,4,1,0,19,26,1,21,1,20,1,19,1,36,1,27,1,21,3,18,1,4,1,0,1,26,2,0,21,29,1,31,1,34,2,36,1,38,1,30,1,34,1,29,1,0,23,19,1,23,1,40,3,26,1,39,1,21,1,19,1,0,21,26,1,0,2,24,1,40,1,41,1,32,1,29,1,42,1,28,1,19,1,0,21,26,2,0,1,24,1,28,1,32,1,41,1,37,1,40,1,19,1,0,24,4,1,36,1,35,1,34,2,31,1,32,1,34,1,29,1,0,24,23,1,37,1,41,2,42,1,27,1,19,1,26,1,0,24,26,1,37,1,32,1,41,1,42,1,26,1,43,1,0,25,26,2,29,1,41,2,40,1,26,1,0,23,4,1,20,1,27,1,15,2,17,1,28,2,21,1,4,1,0,24,37,1,19,1,26,1,41,1,42,1,26,1,0,26,26,1,32,2,40,1,26,1,40,1,43,1,0,25,40,1,26,2,28,1,41,1,32,1,24,1,0,25,37,1,19,1,26,1,41,1,42,1,26,1,0,26,29,1,37,1,26,1,41,1,42,1,19,1,0,25,26,1,32,1,41,1,29,1,24,1,40,3,43,1,0,23,24,1,40,2,26,1,19,1,37,1,41,2,43,1,0,24,29,1,37,1,26,1,41,1,42,1,19,1,0,26,43,1,30,1,42,1,26,1,42,1,23,1,0,22,43,1,26,2,41,1,32,1,40,1,43,1,0,1,19,1,40,3,43,1,0,20,43,1,26,1,27,1,40,1,19,1,0,2,26,1,29,1,41,1,29,1,19,1,0,23,43,1,30,1,42,1,26,1,42,1,23,1,0,26,26,1,29,1,40,1,26,1,28,1,23,1,0,22,19,1,25,1,45,1,29,2,43,1,0,3,26,1,40,1,46,1,26,1,0,20,43,1,25,2,26,1,0,4,24,1,29,1,37,1,25,1,19,1,43,1,0,21,26,1,29,1,40,1,26,1,28,1,23,1,0,25,43,1,25,2,27,1,25,1,17,1,19,1,0,23,43,1,25,2,19,1,0,4,19,1,25,1,46,1,19,1,0,21,43,1,46,1,19,1,0,5,19,1,25,2,43,1,0,21,43,1,25,2,27,1,25,1,17,1,19,1,0,25,23,2,26,1,24,1,26,1,23,1,19,1,0,24,43,1,19,1,43,1,0,4,19,3,0,23,43,1,19,1,0,5,19,2,43,1,0,22,23,2,26,1,24,1,26,1,23,1,19,1,0,665,2,2,0,29,42,1,3,1,2,1,0,29,3,2,2,1,0,61,15,1,7,1,9,1,15,1,1,1,2,3,6,1,2,1,4,1,0,20,4,1,7,2,10,1,15,1,42,1,11,2,2,2,4,2,0,21,9,2,11,1,2,1,4,1,14,1,2,4,0,53,39,1,15,1,6,1,11,1,3,1,12,1,10,2,12,1,10,2,16,1,42,1,0,19,2,1,7,1,6,2,3,1,10,2,9,1,12,1,10,1,9,1,10,1,2,1,0,19,2,1,9,1,6,2,3,1,9,1,10,1,12,1,9,1,10,1,6,1,3,1,4,1,0,21,2,2,0,28,10,2,13,1,2,1,7,1,12,1,9,1,10,2,15,1,10,1,9,1,6,1,2,1,0,17,2,1,10,2,13,1,5,1,11,1,9,1,10,1,12,1,9,1,15,1,12,3,5,1,0,18,9,2,13,1,2,1,7,1,9,2,12,1,10,1,15,1,9,1,10,1,6,1,4,1,0,19,15,1,7,1,9,1,15,1,1,1,2,3,6,1,2,1,4,1,0,20,9,2,13,1,5,1,15,1,9,3,15,2,11,1,9,1,10,1,13,1,4,1,0,16,2,1,10,2,16,1,5,1,6,1,9,1,15,1,10,1,15,2,13,1,11,1,10,2,3,1,0,17,9,2,14,1,6,1,15,1,9,3,15,2,14,1,9,1,10,1,13,1,4,1,0,17,39,1,15,1,6,1,11,1,3,1,12,1,10,2,12,1,10,2,16,1,42,1,0,19,12,1,10,1,3,1,10,3,12,1,11,1,3,2,17,1,2,1,10,1,9,1,4,1,0,16,2,1,10,1,6,1,2,1,11,1,12,1,10,1,12,1,11,1,15,1,3,1,17,2,3,1,10,1,2,1,0,17,10,1,11,1,2,1,11,1,12,2,11,1,9,1,3,1,22,1,17,1,1,1,13,1,9,1,4,1,0,17,10,2,13,1,2,1,7,1,12,1,9,1,10,2,15,1,10,1,9,1,6,1,2,1,0,18,6,2,3,1,11,1,12,1,10,1,14,1,12,1,2,1,1,1,17,1,20,1,2,1,13,1,4,1,0,16,2,1,11,2,5,1,11,2,10,1,13,1,11,1,5,1,2,1,27,1,17,1,21,1,6,1,2,1,0,17,14,1,11,1,2,1,11,1,12,2,11,1,10,1,2,2,27,1,20,1,2,1,13,1,4,1,0,17,9,2,13,1,5,1,15,1,9,3,15,2,11,1,9,1,10,1,13,1,4,1,0,17,3,1,10,1,2,1,11,1,10,1,6,1,5,1,12,1,2,1,24,2,20,1,27,1,4,1,0,18,3,1,10,1,2,1,16,1,11,2,2,1,13,1,9,1,19,1,23,1,20,1,27,2,0,18,3,1,9,1,2,1,14,1,11,1,14,1,2,1,10,1,2,1,24,2,20,1,27,2,0,18,12,1,10,1,3,1,10,3,12,1,11,1,3,2,17,1,2,1,10,1,9,1,4,1,0,17,2,1,12,1,5,1,11,2,2,1,21,1,5,1,27,1,25,1,44,1,20,1,27,1,0,19,5,1,10,1,2,1,3,1,11,1,2,1,20,1,3,1,11,1,25,1,30,1,20,1,4,1,0,19,3,1,6,1,2,1,11,2,2,1,21,1,14,1,27,1,25,1,20,2,4,1,0,19,6,2,3,1,11,1,12,1,10,1,14,1,12,1,2,1,1,1,17,1,20,1,2,1,13,1,4,1,0,17,3,1,12,1,11,1,2,1,11,1,14,1,20,1,21,1,20,1,17,1,20,2,4,1,26,1,0,18,2,1,11,1,2,2,14,1,11,1,3,1,20,2,17,1,21,1,20,1,21,1,26,1,0,18,2,1,10,1,11,1,2,1,11,2,20,1,21,1,20,1,6,1,20,1,21,1,4,1,0,19,3,1,10,1,2,1,11,1,10,1,6,1,5,1,12,1,2,1,24,2,20,1,27,1,4,1,0,18,9,2,11,1,0,1,3,1,14,1,2,1,20,4,19,1,0,19,3,1,10,2,2,1,0,2,14,1,2,1,20,4,19,1,0,20,10,2,11,1,4,1,42,1,14,1,2,1,20,4,19,1,0,20,2,1,12,1,5,1,11,2,2,1,21,1,5,1,27,1,25,1,44,1,20,1,27,1,0,18,2,1,10,1,14,1,4,1,0,2,2,2,20,3,26,1,0,20,10,1,9,1,14,1,0,4,2,1,6,1,21,1,20,1,4,1,0,20,3,1,9,1,11,1,4,1,0,2,39,1,2,1,20,3,26,1,0,21,3,1,12,1,11,1,2,1,11,1,14,1,20,1,21,1,20,1,17,1,20,2,4,1,26,1,0,17,4,1,3,1,0,4,37,1,36,1,30,1,18,1,4,1,0,21,39,1,4,1,0,5,28,1,22,1,6,2,4,1,0,20,4,2,0,4,37,1,33,1,30,1,6,1,27,1,0,22,9,2,11,1,0,1,3,1,14,1,2,1,20,4,19,1,0,24,29,1,33,1,34,1,36,1,30,1,31,1,29,1,0,26,29,1,35,2,36,1,29,1,45,1,29,1,0,24,29,1,45,1,36,2,30,1,29,2,0,20,2,1,10,1,14,1,4,1,0,2,2,2,20,3,26,1,0,24,29,1,33,1,35,2,34,1,35,1,32,1,34,1,29,1,0,24,37,1,35,5,38,1,45,1,4,1,0,22,31,1,38,1,35,3,34,1,30,1,34,1,37,1,0,19,4,1,3,1,0,4,37,1,36,1,30,1,18,1,4,1,0,25,31,1,34,2,30,1,35,2,34,2,29,1,0,24,32,1,35,1,45,1,35,3,31,1,32,1,37,1,0,21,38,1,33,1,31,1,35,2,34,1,35,1,34,1,31,1,37,1,0,24,29,1,33,1,34,1,36,1,30,1,31,1,29,1,0,24,29,1,34,1,30,1,38,1,36,1,34,2,31,1,29,1,0,23,29,1,33,1,36,2,35,1,38,1,35,3,30,1,4,1,0,19,4,1,17,1,33,1,31,1,36,3,38,1,34,1,35,1,36,1,19,1,0,22,29,1,33,1,35,2,34,1,35,1,32,1,34,1,29,1,0,23,29,1,34,1,32,1,31,1,34,2,35,1,36,1,4,1,0,22,26,1,6,1,22,1,36,2,35,1,45,1,38,1,36,1,30,1,21,2,26,1,0,17,26,1,20,1,21,1,29,1,31,1,36,2,34,1,36,1,31,1,35,1,45,1,17,1,4,1,0,21,31,1,34,2,30,1,35,2,34,2,29,1,0,23,4,1,21,1,28,2,17,1,15,2,27,1,20,1,4,1,0,21,4,1,20,2,17,2,20,1,21,2,28,1,4,1,19,1,21,1,4,1,0,18,26,2,0,1,4,1,18,1,21,3,27,1,36,1,19,1,20,1,21,1,26,1,0,20,29,1,34,1,30,1,38,1,36,1,34,2,31,1,29,1,0,23,19,1,21,1,39,1,26,1,40,3,23,1,19,1,0,23,19,1,28,1,42,1,29,1,32,1,41,1,40,1,24,1,0,2,26,1,0,22,19,1,40,1,37,1,41,1,32,1,28,1,24,1,0,1,26,2,0,21,29,1,34,1,32,1,31,1,34,2,35,1,36,1,4,1,0,23,26,1,19,1,27,1,42,1,41,2,37,1,23,1,0,25,43,1,26,1,42,1,41,1,32,1,37,1,26,1,0,25,26,1,40,1,41,2,29,1,26,2,0,24,4,1,21,1,28,2,17,1,15,2,27,1,20,1,4,1,0,24,26,1,42,1,41,1,26,1,19,1,37,1,0,25,43,1,40,1,26,1,40,1,32,2,26,1,0,25,24,1,32,1,41,1,28,1,26,2,40,1,0,26,26,1,42,1,41,1,26,1,19,1,37,1,0,26,19,1,42,1,41,1,26,1,37,1,29,1,0,24,43,1,40,3,24,1,29,1,41,1,32,1,26,1,0,23,43,1,41,2,37,1,19,1,26,1,40,2,24,1,0,25,19,1,42,1,41,1,26,1,37,1,29,1,0,26,23,1,42,1,26,1,42,1,30,1,43,1,0,23,43,1,40,3,19,1,0,1,43,1,40,1,32,1,41,1,26,2,43,1,0,19,19,1,29,1,41,1,29,1,26,1,0,2,19,1,40,1,27,1,26,1,43,1,0,23,23,1,42,1,26,1,42,1,30,1,43,1,0,26,23,1,28,1,26,1,40,1,29,1,26,1,0,23,26,1,46,1,40,1,26,1,0,3,43,1,29,2,45,1,25,1,19,1,0,17,43,1,19,1,25,1,37,1,29,1,24,1,0,4,26,1,25,2,43,1,0,23,23,1,28,1,26,1,40,1,29,1,26,1,0,26,19,1,17,1,25,1,27,1,25,2,43,1,0,22,19,1,46,1,25,1,19,1,0,4,19,1,25,2,43,1,0,19,43,1,25,2,19,1,0,5,19,1,46,1,43,1,0,24,19,1,17,1,25,1,27,1,25,2,43,1,0,25,19,1,23,1,26,1,24,1,26,1,23,2,0,23,19,3,0,4,43,1,19,1,43,1,0,21,43,1,19,2,0,5,19,1,43,1,0,25,19,1,23,1,26,1,24,1,26,1,23,2,0,664,4,1,2,3,4,1,0,28,3,1,2,2,42,1,0,27,4,1,2,3,4,1,0,58,3,1,9,1,5,1,9,1,11,1,10,1,2,1,0,26,2,1,6,1,9,2,6,1,2,1,0,25,2,1,6,1,9,2,13,1,11,1,3,1,0,56,14,1,6,2,9,1,10,1,5,1,11,1,7,1,11,1,0,24,6,1,5,1,10,1,12,2,6,1,5,1,6,1,0,23,11,1,9,1,14,1,10,2,11,1,6,1,11,1,13,1,0,25,4,1,2,3,4,1,0,24,2,1,10,2,3,1,9,1,10,2,5,1,7,1,9,1,2,1,0,22,2,1,15,1,3,1,10,4,3,1,15,1,3,1,0,21,2,1,9,2,14,1,10,2,9,1,2,1,9,2,2,1,0,23,3,1,9,1,5,1,9,1,11,1,10,1,2,1,0,23,11,1,10,1,13,1,2,1,10,2,12,1,2,1,11,1,10,1,2,1,0,21,4,1,10,2,3,1,15,1,10,2,15,1,3,1,9,1,10,1,0,21,6,1,10,1,11,1,2,1,10,1,12,2,2,1,11,1,10,1,2,1,0,22,14,1,6,2,9,1,10,1,5,1,11,1,7,1,11,1,0,22,3,1,10,1,14,1,5,1,15,1,9,1,10,1,5,1,11,1,9,1,6,1,0,21,4,1,10,2,2,1,12,2,9,1,12,1,3,1,10,2,0,21,6,1,9,1,14,1,15,3,10,1,5,1,11,1,9,2,0,21,2,1,10,2,3,1,9,1,10,2,5,1,7,1,9,1,2,1,0,21,10,2,14,1,2,1,9,2,12,1,5,1,14,1,10,1,2,1,0,21,4,1,9,1,10,1,5,1,10,1,12,2,11,1,2,1,12,1,9,1,4,1,0,20,10,2,14,1,2,1,9,2,10,1,2,1,11,1,9,2,0,21,11,1,10,1,13,1,2,1,10,2,12,1,2,1,11,1,10,1,2,1,0,21,13,1,10,2,2,1,9,1,12,2,2,1,11,1,10,1,13,1,0,21,4,1,11,1,10,1,13,1,9,1,10,1,12,1,2,1,14,1,9,1,11,1,4,1,0,20,13,1,10,2,2,1,9,1,12,1,10,1,2,1,11,1,10,1,11,1,0,21,3,1,10,1,14,1,5,1,15,1,9,1,10,1,5,1,11,1,9,1,6,1,0,21,2,1,10,2,11,1,10,2,12,1,2,1,11,1,10,1,6,1,0,22,11,1,13,1,6,1,5,1,10,1,12,1,3,1,10,1,6,1,2,1,0,21,6,1,10,1,9,1,6,1,10,2,12,1,2,1,11,2,14,1,0,21,10,2,14,1,2,1,9,2,12,1,5,1,14,1,10,1,2,1,0,22,2,1,11,2,10,3,1,1,11,1,6,1,0,24,14,2,5,1,12,2,5,1,6,1,3,1,28,1,0,22,3,1,11,1,6,1,10,2,9,1,2,1,11,1,22,1,0,22,13,1,10,2,2,1,9,1,12,2,2,1,11,1,10,1,13,1,0,23,8,1,14,1,12,2,10,1,1,2,0,26,1,1,2,1,11,1,10,1,11,1,2,1,4,1,0,24,2,1,6,1,10,3,2,1,3,1,0,23,2,1,10,2,11,1,10,2,12,1,2,1,11,1,10,1,6,1,0,24,1,1,10,1,12,1,9,1,2,1,4,1,0,25,29,1,30,1,1,1,11,1,10,1,6,1,1,1,29,1,0,24,4,1,3,1,12,1,10,2,29,1,42,1,0,24,2,1,11,2,10,3,1,1,11,1,6,1,0,23,29,1,34,1,1,1,10,2,11,1,34,2,37,1,0,23,29,1,35,1,34,2,11,1,14,1,10,1,30,1,34,1,29,1,0,22,37,1,45,2,10,2,14,1,1,1,34,1,37,1,0,24,8,1,14,1,12,2,10,1,1,2,0,23,29,1,35,1,34,1,2,1,10,1,13,1,1,1,34,2,35,1,29,1,0,21,4,1,34,2,35,1,34,1,36,1,2,2,1,1,34,2,4,1,0,20,31,1,34,2,36,1,10,1,11,1,47,1,34,2,35,1,29,1,0,24,1,1,10,1,12,1,9,1,2,1,4,1,0,23,32,1,35,1,30,1,1,1,2,2,36,1,35,1,36,1,35,1,29,1,0,21,29,1,34,1,36,1,35,2,34,1,36,2,35,1,33,1,34,1,29,1,0,20,38,1,35,1,33,1,1,2,2,1,34,1,35,1,36,1,35,1,34,1,0,22,29,1,34,1,1,1,10,2,11,1,34,2,37,1,0,21,29,1,34,2,31,1,45,1,36,1,34,2,35,1,38,1,34,2,37,1,0,20,31,1,34,1,31,1,34,3,35,2,34,1,38,1,34,1,29,1,0,19,28,1,35,2,32,1,45,1,36,1,33,1,34,1,35,1,38,1,35,1,34,1,29,1,0,20,29,1,35,1,34,1,2,1,10,1,13,1,1,1,34,2,35,1,29,1,0,20,31,1,35,1,32,2,35,3,34,2,38,1,45,1,34,1,31,1,0,19,4,1,33,1,31,1,32,1,36,1,34,1,35,2,34,2,30,1,32,1,29,1,0,19,32,1,34,1,45,1,31,1,34,2,35,2,34,1,32,2,35,1,31,1,0,20,32,1,35,1,30,1,1,1,2,2,36,1,35,1,36,1,35,1,29,1,0,20,37,1,34,1,29,1,27,1,17,1,21,3,17,1,28,1,31,1,34,1,29,1,0,19,19,1,20,1,21,1,28,1,22,1,21,4,22,1,27,1,21,2,4,1,0,18,29,1,45,1,29,2,21,4,17,1,30,2,36,1,29,1,0,19,29,1,34,2,31,1,45,1,36,1,34,2,35,1,38,1,34,2,37,1,0,18,26,1,20,1,21,1,23,1,19,1,37,1,29,2,42,1,37,1,4,1,27,1,20,1,21,1,4,1,0,18,26,1,20,1,4,1,23,1,28,1,42,1,29,1,28,1,37,1,40,1,23,1,4,3,0,17,26,1,20,1,21,1,27,1,23,1,40,1,37,1,29,3,40,1,27,1,21,2,26,1,0,18,31,1,35,1,32,2,35,3,34,2,38,1,45,1,34,1,31,1,0,18,19,2,26,2,41,7,26,1,4,2,19,1,0,19,19,1,0,1,26,1,28,1,30,1,41,2,42,2,23,1,0,20,19,2,26,1,4,1,26,1,37,1,41,3,37,1,40,1,23,1,4,2,19,1,0,18,37,1,34,1,29,1,27,1,17,1,21,3,17,1,28,1,31,1,34,1,29,1,0,21,26,1,41,2,24,2,26,1,41,2,26,1,0,24,24,1,28,2,26,2,42,1,29,1,26,1,0,24,26,1,28,1,26,3,19,1,29,1,23,1,0,20,26,1,20,1,21,1,23,1,19,1,37,1,29,2,42,1,37,1,4,1,27,1,20,1,21,1,4,1,0,20,43,1,41,2,26,1,0,1,26,1,41,2,43,1,0,24,43,1,28,2,26,1,24,1,29,2,23,1,0,24,23,1,28,1,40,1,26,1,23,1,29,2,26,1,0,23,43,1,41,2,26,1,0,1,26,1,41,2,43,1,0,24,24,1,41,1,23,1,0,1,26,1,41,1,26,1,0,26,26,1,40,1,26,1,30,1,25,1,40,1,43,1,0,24,26,1,42,2,23,2,28,1,40,1,43,1,0,24,24,1,41,1,23,1,0,1,26,1,41,1,26,1,0,25,24,1,41,1,23,1,0,1,26,1,41,1,26,1,0,26,23,1,41,1,26,1,45,2,26,1,0,25,43,1,27,1,28,2,26,1,37,1,26,1,0,25,24,1,41,1,23,1,0,1,26,1,41,1,26,1,0,25,26,1,41,1,24,1,0,1,23,1,41,1,24,1,0,25,43,1,46,1,25,1,23,1,45,2,23,1,0,26,26,1,25,1,46,1,24,1,45,1,26,1,0,25,26,1,41,1,24,1,0,1,23,1,41,1,24,1,0,24,19,1,25,2,24,1,0,1,23,1,25,2,23,1,0,24,26,1,45,2,23,1,26,1,19,1,0,28,19,1,23,1,26,1,25,2,26,1,0,23,19,1,25,2,24,1,0,1,23,1,25,2,23,1,0,24,26,1,23,1,24,1,0,1,26,1,23,2,0,25,43,1,23,1,26,1,43,1,0,32,26,1,45,1,17,1,26,1,0,24,26,1,23,1,24,1,0,1,26,1,23,2,0,93,43,1,23,2,0,45]},"npc_guy_hoodie":{"w":128,"h":128,"pal":["#291d2d","#662635","#652c2f","#2b2132","#150919","#c28756","#bd8354","#98623d","#935d3c","#a76749","#1c0e1b","#885239","#996240","#b97c4d","#e1976e","#bd804c","#312536","#7b4135","#e88972","#fec496","#fec8a2","#f8ac8c","#e4e0df","#5a2435","#d77962","#282b46","#3d5775","#533048","#516d8a","#415a78","#597b98","#60829e","#29324a","#363c58","#3c4562","#38415c","#322e4b","#484760","#364f6c","#211d34","#1e1d33","#1c1426","#aaa6a7","#493a54","#99a3b1","#433649","#82343e"],"rle":[0,397,1,2,2,2,3,1,1,1,0,26,1,1,4,2,1,1,4,1,1,1,0,26,4,1,1,2,2,1,4,1,5,1,0,56,4,1,1,1,6,3,7,1,6,2,4,1,1,1,0,22,1,1,2,1,6,1,7,2,6,3,1,1,5,1,0,22,1,1,4,1,8,1,6,2,7,1,6,1,7,1,4,1,1,1,0,53,1,1,9,1,6,4,7,2,6,2,10,1,11,1,0,20,1,1,12,1,6,8,13,1,5,1,0,20,1,1,12,1,8,1,7,1,6,2,7,2,6,2,10,1,5,1,0,23,1,2,2,2,3,1,1,1,0,22,5,1,14,1,6,2,7,3,6,4,10,1,1,1,0,19,5,1,14,1,6,1,7,2,6,7,1,1,0,19,5,1,13,1,7,1,6,1,7,2,6,6,1,1,0,21,4,1,1,1,6,3,7,1,6,2,4,1,1,1,0,20,1,1,6,1,15,1,7,3,6,2,15,1,16,1,15,1,6,1,1,1,0,19,4,1,6,3,7,2,6,3,16,1,15,1,6,1,4,1,0,19,1,1,6,1,15,1,7,1,6,8,4,1,0,20,1,1,9,1,6,4,7,2,6,2,10,1,11,1,0,19,1,1,16,1,6,2,3,2,10,1,6,1,15,1,6,1,16,1,7,1,2,1,0,19,4,1,16,1,7,1,6,1,3,1,10,1,6,2,8,1,6,2,7,1,4,1,0,19,4,1,6,2,13,1,3,2,10,1,6,1,10,1,6,1,7,1,6,1,17,1,0,19,5,1,14,1,6,2,7,3,6,4,10,1,1,1,0,19,1,1,7,2,12,1,15,2,10,2,18,1,10,1,7,2,2,1,0,19,4,1,6,1,7,1,3,1,15,2,18,1,12,1,18,1,10,1,7,2,4,1,0,19,4,1,7,1,6,1,3,1,19,1,15,1,10,1,9,1,18,1,10,1,7,2,4,1,0,19,1,1,6,1,15,1,7,3,6,2,15,1,16,1,15,1,6,1,1,1,0,19,4,1,8,1,3,1,15,1,20,2,21,1,3,1,15,1,3,1,10,2,2,1,0,19,1,1,8,1,10,1,22,1,20,2,22,1,3,1,15,1,22,1,14,1,7,1,4,1,0,19,1,1,8,1,3,1,21,1,22,1,20,1,21,1,3,1,19,1,3,1,12,1,7,1,4,1,0,19,1,1,16,1,6,2,3,2,10,1,6,1,15,1,6,1,16,1,7,1,2,1,0,19,1,1,10,1,3,3,20,3,3,3,13,1,1,1,0,19,4,1,10,1,3,1,11,2,20,3,3,3,10,1,17,1,0,19,4,1,10,1,2,1,11,1,3,1,20,3,3,3,10,1,1,1,0,19,1,1,7,2,12,1,15,2,10,2,18,1,10,1,7,2,2,1,0,19,5,1,22,1,15,1,23,1,24,1,20,3,2,1,23,1,25,1,22,1,5,1,0,19,4,1,21,1,15,1,22,1,3,1,20,3,3,1,23,1,25,1,21,1,5,1,0,19,5,1,21,1,15,1,23,1,3,1,20,3,3,1,23,1,19,1,22,1,5,1,0,19,4,1,8,1,3,1,15,1,20,2,21,1,3,1,15,1,3,1,10,2,2,1,0,20,1,1,3,1,22,1,3,1,20,3,3,1,23,1,25,1,1,1,0,21,5,1,19,1,23,1,3,1,20,4,23,1,25,1,5,1,0,21,1,1,19,1,22,1,3,1,20,3,22,1,21,2,5,1,0,20,1,1,10,1,3,3,20,3,3,3,13,1,1,1,0,21,4,1,22,1,20,4,22,1,15,1,4,1,0,23,1,1,15,1,20,5,15,1,4,1,0,23,17,1,19,1,22,1,20,4,15,1,1,1,0,21,5,1,22,1,15,1,23,1,24,1,20,3,2,1,23,1,25,1,22,1,5,1,0,20,26,1,27,1,28,1,2,1,10,1,19,1,10,1,24,1,29,1,30,1,5,1,0,21,26,1,30,1,28,1,24,1,10,1,19,1,10,1,24,1,29,1,30,1,26,1,0,21,26,1,30,1,28,1,24,1,10,1,19,1,10,1,24,1,28,1,27,1,26,1,0,21,1,1,3,1,22,1,3,1,20,3,3,1,23,1,25,1,1,1,0,21,26,1,31,1,32,1,33,1,22,1,20,1,22,1,33,1,30,1,31,1,26,1,0,21,26,1,31,2,26,1,22,1,20,1,22,1,29,1,30,1,31,1,26,1,0,21,26,1,31,2,29,1,22,1,20,1,22,1,29,1,32,1,31,1,26,1,0,22,4,1,22,1,20,4,22,1,15,1,4,1,0,21,26,1,30,1,32,1,30,1,34,1,27,1,30,1,27,1,35,1,32,1,31,1,30,1,26,1,0,19,26,1,27,1,31,2,36,1,30,2,27,1,36,1,30,1,31,1,30,1,37,1,0,19,26,1,29,1,31,1,30,1,35,1,27,1,30,1,27,1,36,1,38,1,32,1,30,1,26,1,0,20,26,1,27,1,28,1,2,1,10,1,19,1,10,1,24,1,29,1,30,1,5,1,0,20,26,1,32,1,31,2,34,1,31,3,35,1,31,3,26,1,0,19,26,1,31,3,36,1,31,3,36,1,31,3,35,1,0,19,30,1,31,3,36,1,31,3,35,1,31,3,26,1,0,20,26,1,31,1,32,1,33,1,22,1,20,1,22,1,33,1,30,1,31,1,26,1,0,20,26,1,31,1,27,1,31,5,35,1,31,1,35,1,31,1,37,1,0,19,26,1,31,1,39,1,31,1,34,1,31,3,36,1,31,1,35,1,31,2,37,1,0,17,37,1,31,2,27,1,31,5,36,1,31,1,39,1,31,1,26,1,0,19,26,1,30,1,32,1,30,1,34,1,27,1,30,1,27,1,35,1,32,1,31,1,30,1,26,1,0,19,33,1,31,1,26,1,31,2,32,1,27,1,31,3,26,1,31,1,26,1,0,19,26,1,31,1,33,1,31,3,27,1,31,3,26,1,30,1,31,1,37,1,0,17,37,1,31,1,30,1,26,1,31,7,26,1,31,1,34,1,0,19,26,1,32,1,31,2,34,1,31,3,35,1,31,3,26,1,0,19,37,1,30,1,26,1,31,1,30,1,32,1,31,2,27,1,31,1,26,1,27,1,37,1,0,18,4,1,32,1,30,1,26,1,31,1,30,1,31,3,30,1,32,1,24,1,20,2,2,1,0,17,4,1,20,1,19,1,24,1,31,1,30,1,31,3,30,1,31,1,37,1,30,1,32,1,1,1,0,18,26,1,31,1,27,1,31,5,35,1,31,1,35,1,31,1,37,1,0,18,1,1,15,1,22,1,33,1,31,3,27,1,31,2,30,1,26,1,22,2,4,1,0,17,17,1,20,1,22,1,33,1,27,1,31,5,30,1,28,1,20,2,17,1,0,17,4,1,20,1,21,1,24,1,31,6,30,1,33,1,20,2,4,1,0,18,33,1,31,1,26,1,31,2,32,1,27,1,31,3,26,1,31,1,26,1,0,18,1,1,20,1,19,1,40,1,26,2,31,1,26,1,31,2,26,1,41,1,15,1,20,1,4,1,0,17,1,1,2,2,40,1,26,5,31,1,26,1,4,1,3,2,1,1,0,17,1,1,2,2,42,1,26,1,31,1,26,3,4,1,26,1,40,1,2,1,17,1,1,1,0,18,37,1,30,1,26,1,31,1,30,1,32,1,31,2,27,1,31,1,26,1,27,1,37,1,0,19,4,2,40,1,33,1,38,1,35,4,38,1,41,1,1,2,0,21,40,1,35,2,36,1,34,1,35,3,41,1,0,23,40,1,35,3,26,1,35,1,38,1,35,1,40,1,0,20,1,1,15,1,22,1,33,1,31,3,27,1,31,2,30,1,26,1,22,2,4,1,0,20,40,1,35,3,26,1,35,3,40,1,0,23,40,1,35,1,36,1,35,1,41,1,35,3,40,1,0,23,40,1,35,1,36,1,35,1,41,1,35,3,40,1,0,23,40,1,35,3,26,1,35,3,40,1,0,23,40,1,35,2,33,1,40,1,37,1,35,2,40,1,0,23,41,1,36,1,35,1,36,1,40,1,34,1,33,2,11,1,0,23,11,1,26,1,33,2,4,1,36,2,35,1,40,1,0,23,40,1,35,2,33,1,40,1,37,1,35,2,40,1,0,23,40,1,36,1,35,1,33,1,40,1,37,1,35,1,36,1,40,1,0,23,40,1,33,2,36,1,41,3,40,1,0,25,40,1,4,2,40,1,36,1,33,1,26,1,40,1,0,23,40,1,36,1,35,1,33,1,40,1,37,1,35,1,36,1,40,1,0,23,40,1,33,1,36,1,33,1,41,1,33,1,34,2,40,1,0,23,4,1,23,2,34,1,41,1,37,1,43,1,44,1,0,25,44,1,43,2,41,1,36,1,23,2,4,1,0,23,40,1,33,1,36,1,33,1,41,1,33,1,34,2,40,1,0,22,37,1,45,1,23,1,43,2,44,1,43,2,23,2,46,1,0,22,44,1,43,2,45,1,37,1,0,1,46,1,0,27,44,1,46,1,42,1,43,3,46,1,0,22,37,1,45,1,23,1,43,2,44,1,43,2,23,2,46,1,0,22,46,2,44,1,37,1,0,1,46,1,44,2,46,1,0,24,44,1,46,2,0,33,46,3,0,24,46,2,44,1,37,1,0,1,46,1,44,2,46,1,0,665,1,6,0,26,4,1,1,5,0,26,4,2,1,4,0,56,1,1,2,1,6,1,7,2,6,3,2,1,1,1,0,22,1,1,4,1,6,6,2,1,1,1,0,22,1,1,2,1,6,2,7,2,6,2,2,1,1,1,0,53,1,1,15,2,6,1,7,2,6,3,15,1,7,1,1,1,0,20,4,1,25,1,15,1,6,2,7,1,6,5,4,1,0,20,2,1,14,1,15,1,16,1,6,1,7,1,6,3,16,1,7,1,1,1,0,23,1,6,0,22,1,1,9,1,15,1,14,1,10,1,6,4,15,2,6,1,2,1,0,19,1,1,9,1,15,1,14,1,7,2,6,2,7,1,6,1,15,1,6,1,1,1,0,19,1,1,9,1,15,1,14,1,10,1,7,1,6,3,16,1,15,1,6,1,4,1,0,21,1,1,2,1,6,1,7,2,6,3,2,1,1,1,0,20,1,1,14,2,9,1,3,1,15,1,6,1,15,1,16,1,15,1,6,2,12,1,4,1,0,18,1,1,14,2,9,2,15,1,6,1,14,1,6,1,15,1,6,2,9,1,1,1,0,18,1,1,14,2,13,1,9,1,15,1,16,1,15,1,16,1,15,1,6,1,7,1,12,1,4,1,0,19,1,1,15,2,6,1,7,2,6,3,15,1,7,1,1,1,0,19,1,1,14,1,3,1,22,1,15,1,12,1,13,1,8,1,10,1,6,2,7,1,9,1,4,1,0,18,1,1,14,1,3,1,22,1,15,1,3,1,9,1,8,1,6,2,7,1,6,1,9,1,4,1,0,18,1,1,10,1,2,1,22,2,12,1,8,1,9,1,10,1,6,2,7,1,9,1,4,1,0,18,1,1,9,1,15,1,14,1,10,1,6,4,15,2,6,1,2,1,0,20,1,1,2,1,20,1,15,1,25,1,3,1,12,1,8,1,6,1,7,1,8,2,2,1,0,19,4,1,15,1,20,1,22,1,19,1,3,1,8,1,13,1,7,1,6,1,9,2,4,1,0,19,4,1,19,1,20,1,22,1,15,1,3,1,12,1,8,1,6,1,7,1,8,2,4,1,0,18,1,1,14,2,9,1,3,1,15,1,6,1,15,1,16,1,15,1,6,2,12,1,4,1,0,20,4,1,20,1,11,1,19,1,15,1,9,1,8,4,2,1,17,1,0,20,17,1,20,1,3,1,15,2,9,2,8,3,24,1,1,1,0,20,4,1,20,1,11,1,19,2,9,2,8,3,2,1,1,1,0,18,1,1,14,1,3,1,22,1,15,1,12,1,13,1,8,1,10,1,6,2,7,1,9,1,4,1,0,20,4,1,20,1,3,1,23,1,20,1,10,1,20,1,8,2,9,1,1,1,0,21,1,1,20,1,3,1,20,2,10,1,20,1,8,1,9,1,8,1,1,1,0,21,4,1,20,1,3,1,23,1,20,1,10,1,20,1,9,1,8,2,1,1,0,20,1,1,2,1,20,1,15,1,25,1,3,1,12,1,8,1,6,1,7,1,8,2,2,1,0,20,4,1,20,5,22,1,8,2,24,1,0,22,4,1,20,5,22,1,8,1,9,1,24,1,0,22,4,1,20,6,9,2,2,1,0,22,4,1,20,1,11,1,19,1,15,1,9,1,8,4,2,1,17,1,0,21,4,1,20,4,15,1,8,1,2,1,0,24,2,1,20,3,21,1,12,1,9,1,2,1,0,24,17,1,20,4,12,1,10,1,24,1,0,23,4,1,20,1,3,1,23,1,20,1,10,1,20,1,8,2,9,1,1,1,0,23,4,1,47,1,22,1,19,1,26,1,4,1,37,1,0,25,17,1,47,1,22,1,19,1,37,1,26,1,17,1,0,25,17,1,2,1,19,1,25,1,17,1,37,2,0,23,4,1,20,5,22,1,8,2,24,1,0,24,42,1,3,1,22,1,37,1,32,1,31,2,26,1,0,24,42,1,3,1,22,1,37,1,35,1,31,2,42,1,0,24,1,1,28,1,22,1,26,2,32,1,31,1,26,1,0,23,4,1,20,4,15,1,8,1,2,1,0,25,37,1,29,1,39,1,31,2,26,1,35,1,31,1,26,1,0,23,26,1,30,2,32,1,26,1,33,1,29,1,26,1,0,24,26,1,30,1,39,1,27,1,30,1,26,1,27,1,32,1,26,1,0,23,4,1,47,1,22,1,19,1,26,1,4,1,37,1,0,24,37,1,45,1,29,1,31,4,26,1,30,1,26,1,0,22,26,1,45,1,27,1,32,1,31,1,32,1,31,1,30,1,37,1,0,23,26,1,32,1,31,4,27,1,26,1,27,1,26,1,0,23,42,1,3,1,22,1,37,1,32,1,31,2,26,1,0,23,26,1,45,1,31,5,30,1,26,1,0,23,26,1,45,1,39,1,31,2,38,1,31,2,37,1,0,23,26,1,33,1,31,3,27,2,33,1,26,2,0,23,37,1,29,1,39,1,31,2,26,1,35,1,31,1,26,1,0,22,37,1,45,1,31,3,26,1,31,2,26,1,0,22,1,1,26,1,45,1,31,3,26,2,32,1,31,1,26,1,0,21,26,1,39,1,31,2,27,1,26,1,27,2,26,1,27,1,26,1,0,22,37,1,45,1,29,1,31,4,26,1,30,1,26,1,0,22,37,1,45,1,31,3,33,1,31,2,26,1,0,21,1,1,22,1,4,1,45,1,31,3,30,1,26,1,31,2,22,1,42,1,0,18,1,2,39,1,31,2,38,1,31,2,27,2,26,1,30,1,22,1,1,1,0,21,26,1,45,1,31,5,30,1,26,1,0,23,26,1,45,1,31,3,27,1,22,2,4,1,0,21,1,1,15,1,26,1,45,1,31,1,27,1,31,1,32,1,4,1,28,1,20,2,4,1,0,18,1,1,20,2,29,1,27,1,31,1,30,1,31,2,27,1,26,1,15,1,22,1,1,1,0,21,37,1,45,1,31,3,26,1,31,2,26,1,0,23,37,1,45,1,31,3,20,3,17,1,0,22,1,1,4,1,45,1,31,3,30,1,26,1,28,1,17,1,21,1,5,1,0,18,5,1,1,2,44,1,26,1,32,1,31,2,26,1,30,1,26,1,1,1,20,1,1,1,0,21,37,1,45,1,31,3,33,1,31,2,26,1,0,24,41,1,36,1,26,1,38,1,37,1,2,2,0,24,40,1,26,1,35,2,36,1,26,1,11,1,40,1,0,1,42,1,0,22,40,1,11,1,36,1,26,1,35,2,33,1,40,1,0,1,42,1,0,22,26,1,45,1,31,3,27,1,22,2,4,1,0,24,41,2,35,2,26,1,40,1,0,24,11,1,35,2,36,1,33,2,37,1,26,1,41,1,0,24,40,1,33,1,11,1,36,1,35,2,33,2,5,1,0,24,41,2,35,2,26,1,40,1,0,26,42,1,35,1,41,1,35,1,34,1,40,1,0,24,11,1,34,1,35,1,33,1,26,1,11,1,33,2,26,2,0,22,42,1,33,3,41,1,36,1,35,2,36,1,33,1,5,1,0,23,42,1,35,1,41,1,35,1,34,1,40,1,0,26,41,1,33,1,41,1,36,2,4,1,0,22,44,1,37,1,36,3,33,1,11,2,26,2,33,1,26,1,46,2,0,18,44,1,26,1,33,4,5,2,35,1,36,2,33,1,26,1,46,1,0,22,41,1,33,1,41,1,36,2,4,1,0,26,40,1,33,1,42,1,26,1,34,1,40,1,0,22,44,1,23,1,34,2,26,1,11,1,0,2,11,1,26,1,33,1,43,1,45,1,44,1,0,18,37,1,23,1,33,2,26,1,42,1,0,2,42,1,36,2,34,1,43,1,46,1,0,22,40,1,33,1,42,1,26,1,34,1,40,1,0,25,46,1,23,1,45,1,23,1,45,1,34,1,40,1,0,22,46,1,38,1,23,1,26,2,11,1,0,3,4,1,43,2,44,1,0,19,46,2,23,1,4,1,42,1,0,4,26,1,36,1,43,1,46,1,0,22,46,1,23,1,45,1,23,1,45,1,34,1,40,1,0,24,46,1,28,1,46,2,44,1,38,1,46,2,0,24,46,2,5,1,0,4,38,1,44,1,38,1,0,22,46,2,17,1,0,4,46,1,44,1,46,1,0,22,46,1,28,1,46,2,44,1,38,1,46,2,0,666,1,6,0,26,1,5,4,1,0,26,1,4,4,2,0,56,1,1,2,1,6,3,7,2,6,1,2,1,1,1,0,22,1,1,2,1,6,6,4,1,1,1,0,22,1,1,2,1,6,2,7,2,6,2,2,1,1,1,0,53,1,1,7,1,15,1,6,3,7,2,6,1,15,2,1,1,0,20,4,1,6,5,7,1,6,2,15,1,25,1,4,1,0,20,1,1,7,1,16,1,6,3,7,1,6,1,16,1,15,1,14,1,2,1,0,23,1,6,0,23,2,1,6,1,15,2,6,4,10,1,14,1,15,1,9,1,1,1,0,19,1,1,6,1,15,1,6,1,7,1,6,2,7,2,14,1,15,1,9,1,1,1,0,19,4,1,6,1,15,1,16,1,6,3,7,1,10,1,14,1,15,1,9,1,1,1,0,20,1,1,2,1,6,3,7,2,6,1,2,1,1,1,0,20,4,1,12,1,6,2,15,1,16,1,15,1,6,1,15,1,3,1,9,1,14,2,1,1,0,18,1,1,9,1,6,2,15,1,6,1,14,1,6,1,15,1,9,2,14,2,1,1,0,18,4,1,12,1,7,1,6,1,15,1,16,1,15,1,16,1,15,1,9,1,13,1,14,2,1,1,0,19,1,1,7,1,15,1,6,3,7,2,6,1,15,2,1,1,0,19,4,1,9,1,7,1,6,2,10,1,8,1,13,1,12,1,15,1,22,1,3,1,14,1,1,1,0,18,4,1,9,1,6,1,7,1,6,2,8,1,9,1,3,1,15,1,22,1,3,1,14,1,1,1,0,18,4,1,9,1,7,1,6,2,10,1,9,1,8,1,12,1,22,2,2,1,10,1,1,1,0,19,2,1,6,1,15,2,6,4,10,1,14,1,15,1,9,1,1,1,0,18,2,1,8,2,7,1,6,1,8,1,12,1,3,1,25,1,15,1,20,1,2,1,1,1,0,19,4,1,9,2,6,1,7,1,13,1,8,1,3,1,19,1,22,1,20,1,15,1,4,1,0,19,4,1,8,2,7,1,6,1,8,1,12,1,3,1,15,1,22,1,20,1,19,1,4,1,0,19,4,1,12,1,6,2,15,1,16,1,15,1,6,1,15,1,3,1,9,1,14,2,1,1,0,18,17,1,2,1,8,4,9,1,15,1,19,1,11,1,20,1,4,1,0,20,1,1,24,1,8,3,9,2,15,2,3,1,20,1,17,1,0,20,1,1,2,1,8,3,9,2,19,2,11,1,20,1,4,1,0,20,4,1,9,1,7,1,6,2,10,1,8,1,13,1,12,1,15,1,22,1,3,1,14,1,1,1,0,19,1,1,9,1,8,2,20,1,10,1,20,1,23,1,3,1,20,1,4,1,0,21,1,1,8,1,9,1,8,1,20,1,10,1,20,2,3,1,20,1,1,1,0,21,1,1,8,2,9,1,20,1,10,1,20,1,23,1,3,1,20,1,4,1,0,20,2,1,8,2,7,1,6,1,8,1,12,1,3,1,25,1,15,1,20,1,2,1,1,1,0,21,24,1,8,2,22,1,20,5,4,1,0,22,24,1,9,1,8,1,22,1,20,5,4,1,0,22,2,1,9,2,20,6,4,1,0,20,17,1,2,1,8,4,9,1,15,1,19,1,11,1,20,1,4,1,0,23,2,1,8,1,15,1,20,4,4,1,0,24,2,1,9,1,12,1,21,1,20,3,2,1,0,24,24,1,10,1,12,1,20,4,17,1,0,22,1,1,9,1,8,2,20,1,10,1,20,1,23,1,3,1,20,1,4,1,0,23,37,1,4,1,26,1,19,1,22,1,47,1,4,1,0,25,17,1,26,1,37,1,19,1,22,1,47,1,17,1,0,25,37,2,17,1,25,1,19,1,2,1,17,1,0,24,24,1,8,2,22,1,20,5,4,1,0,22,26,1,31,2,32,1,37,1,22,1,3,1,42,1,0,24,42,1,31,2,35,1,37,1,22,1,3,1,42,1,0,24,26,1,31,1,32,1,26,2,22,1,28,1,1,1,0,25,2,1,8,1,15,1,20,4,4,1,0,22,26,1,31,1,35,1,26,1,31,2,39,1,29,1,37,1,0,24,26,1,29,1,33,1,26,1,32,1,30,2,26,1,0,23,26,1,32,1,27,1,26,1,30,1,27,1,39,1,30,1,26,1,0,25,37,1,4,1,26,1,19,1,22,1,47,1,4,1,0,23,26,1,30,1,26,1,31,4,29,1,45,1,37,1,0,23,37,1,30,1,31,1,32,1,31,1,32,1,27,1,45,1,26,1,0,22,26,1,27,1,26,1,27,1,31,4,32,1,26,1,0,23,26,1,31,2,32,1,37,1,22,1,3,1,42,1,0,24,26,1,30,1,31,5,45,1,26,1,0,23,37,1,31,2,38,1,31,2,39,1,45,1,26,1,0,22,26,2,33,1,27,2,31,3,33,1,26,1,0,22,26,1,31,1,35,1,26,1,31,2,39,1,29,1,37,1,0,24,26,1,31,2,26,1,31,3,45,1,37,1,0,22,26,1,31,1,32,1,26,2,31,3,45,1,26,1,1,1,0,21,26,1,27,1,26,1,27,2,26,1,27,1,31,2,39,1,26,1,0,21,26,1,30,1,26,1,31,4,29,1,45,1,37,1,0,23,26,1,31,2,33,1,31,3,45,1,37,1,0,21,42,1,22,1,31,2,26,1,30,1,31,3,45,1,4,1,22,1,1,1,0,19,1,1,22,1,30,1,26,1,27,2,31,2,38,1,31,2,39,1,1,2,0,20,26,1,30,1,31,5,45,1,26,1,0,23,4,1,22,2,27,1,31,3,45,1,26,1,0,21,4,1,20,2,28,1,4,1,32,1,31,1,27,1,31,1,45,1,26,1,15,1,1,1,0,19,1,1,22,1,15,1,26,1,27,1,31,2,30,1,31,1,27,1,29,1,20,2,1,1,0,20,26,1,31,2,26,1,31,3,45,1,37,1,0,23,17,1,20,3,31,3,45,1,37,1,0,21,5,1,21,1,17,1,28,1,26,1,30,1,31,3,45,1,4,1,1,1,0,20,1,1,20,1,1,1,26,1,30,1,26,1,31,2,32,1,26,1,44,1,1,2,5,1,0,20,26,1,31,2,33,1,31,3,45,1,37,1,0,24,2,2,37,1,38,1,26,1,36,1,41,1,0,23,42,1,0,1,40,1,11,1,26,1,36,1,35,2,26,1,40,1,0,22,42,1,0,1,40,1,33,1,35,2,26,1,36,1,11,1,40,1,0,23,4,1,22,2,27,1,31,3,45,1,26,1,0,25,40,1,26,1,35,2,41,2,0,25,41,1,26,1,37,1,33,2,36,1,35,2,11,1,0,22,5,1,33,2,35,2,36,1,11,1,33,1,40,1,0,25,40,1,26,1,35,2,41,2,0,26,40,1,34,1,35,1,41,1,35,1,42,1,0,24,26,2,33,2,11,1,26,1,33,1,35,1,34,1,11,1,0,21,5,1,33,1,36,1,35,2,36,1,41,1,33,3,42,1,0,24,40,1,34,1,35,1,41,1,35,1,42,1,0,26,4,1,36,2,41,1,33,1,41,1,0,22,46,2,26,1,33,1,26,2,11,2,33,1,36,3,37,1,44,1,0,18,46,1,26,1,33,1,36,2,35,1,5,2,33,4,26,1,44,1,0,22,4,1,36,2,41,1,33,1,41,1,0,26,40,1,34,1,26,1,42,1,33,1,40,1,0,22,44,1,45,1,43,1,33,1,26,1,11,1,0,2,11,1,26,1,34,2,23,1,44,1,0,18,46,1,43,1,34,1,36,2,42,1,0,2,42,1,26,1,33,2,23,1,37,1,0,22,40,1,34,1,26,1,42,1,33,1,40,1,0,26,40,1,34,1,45,1,23,1,45,1,23,1,46,1,0,22,44,1,43,2,4,1,0,3,11,1,26,2,23,1,38,1,46,1,0,19,46,1,43,1,36,1,26,1,0,4,42,1,4,1,23,1,46,2,0,22,40,1,34,1,45,1,23,1,45,1,23,1,46,1,0,25,46,2,38,1,44,1,46,2,28,1,46,1,0,22,38,1,44,1,38,1,0,4,5,1,46,2,0,22,46,1,44,1,46,1,0,4,17,1,46,2,0,24,46,2,38,1,44,1,46,2,28,1,46,1,0,535,1,5,4,1,0,26,42,1,1,2,4,1,1,2,0,26,5,1,1,5,0,56,5,1,1,1,6,4,10,1,13,1,1,1,4,1,1,1,0,21,5,1,4,1,6,1,7,1,6,3,10,1,4,1,1,1,5,1,0,21,1,1,4,1,6,5,10,1,4,2,11,1,0,52,4,1,10,1,6,4,13,3,6,2,13,1,5,1,0,19,4,1,10,1,6,3,7,1,13,1,8,1,10,1,6,2,10,1,5,1,0,19,5,1,10,1,6,3,7,1,10,1,13,1,8,1,6,2,10,1,1,1,0,22,1,5,4,1,0,23,42,1,14,1,15,1,6,1,7,1,6,2,8,1,6,2,15,1,14,1,1,1,0,19,42,1,10,1,15,1,6,3,7,1,13,1,6,3,14,1,5,1,0,19,17,1,7,1,15,1,7,2,6,2,10,1,6,2,15,1,14,1,4,1,0,20,5,1,1,1,6,4,10,1,13,1,1,1,4,1,1,1,0,20,1,1,6,2,15,1,6,5,15,1,6,1,14,1,4,1,0,19,4,1,15,1,6,1,15,1,6,5,15,1,6,1,14,1,4,1,0,19,4,1,7,1,6,1,15,1,6,5,15,1,6,2,4,1,0,19,4,1,10,1,6,4,13,3,6,2,13,1,5,1,0,19,4,1,7,1,6,4,15,1,6,4,7,1,4,1,0,19,4,1,7,3,6,2,15,1,6,3,7,2,2,1,0,19,4,1,10,1,7,1,6,3,15,1,6,5,4,1,0,19,42,1,14,1,15,1,6,1,7,1,6,2,8,1,6,2,15,1,14,1,1,1,0,19,4,1,7,11,4,1,0,19,1,1,7,11,2,1,0,19,1,1,7,9,6,2,17,1,0,19,1,1,6,2,15,1,6,5,15,1,6,1,14,1,4,1,0,19,4,1,7,10,6,1,4,1,0,19,1,1,7,11,4,1,0,19,1,1,6,1,7,10,4,1,0,19,4,1,7,1,6,4,15,1,6,4,7,1,4,1,0,19,1,1,9,1,7,8,8,1,9,1,5,1,0,19,4,1,10,1,13,1,7,8,10,1,1,1,0,19,4,1,10,1,9,1,7,8,9,1,4,1,0,19,4,1,7,11,4,1,0,19,1,1,10,1,8,1,6,1,8,1,7,3,8,1,6,1,8,1,13,1,1,1,0,19,1,1,9,1,8,1,6,1,8,1,6,1,7,1,6,1,8,1,6,1,8,1,10,1,5,1,0,19,1,1,10,2,8,2,7,2,6,1,8,1,6,1,8,1,9,1,1,1,0,19,4,1,7,10,6,1,4,1,0,20,1,1,13,2,8,2,7,1,8,2,13,2,1,1,0,21,1,1,13,2,8,2,6,1,8,2,13,2,5,1,0,21,1,1,13,1,8,1,9,1,8,1,6,1,8,3,13,1,5,1,0,20,1,1,9,1,7,8,8,1,9,1,5,1,0,21,5,1,3,1,13,1,9,1,8,3,24,1,5,1,0,23,5,1,3,1,9,1,8,3,9,1,24,1,5,1,0,23,5,1,24,1,8,4,9,1,3,1,5,1,0,21,1,1,10,1,8,1,6,1,8,1,7,3,8,1,6,1,8,1,13,1,1,1,0,22,26,1,24,1,9,2,13,1,24,1,26,1,0,25,26,1,24,1,8,3,24,1,26,1,0,25,26,1,24,1,13,1,10,1,13,1,24,1,37,1,0,23,1,1,13,2,8,2,7,1,8,2,13,2,1,1,0,22,26,1,32,1,38,4,30,1,35,1,26,1,0,23,26,2,38,5,33,1,26,1,0,23,26,1,32,1,30,1,38,4,32,1,26,1,0,23,5,1,3,1,13,1,9,1,8,3,24,1,5,1,0,22,26,1,31,1,27,1,31,1,30,3,31,1,26,1,31,1,26,1,0,21,26,1,32,1,27,1,31,1,30,3,31,1,33,1,29,1,37,1,0,21,26,1,31,1,26,1,30,2,27,1,30,2,26,1,31,1,26,1,0,23,26,1,24,1,9,2,13,1,24,1,26,1,0,22,33,1,31,2,33,1,31,5,33,1,31,2,26,1,0,19,5,1,31,2,27,1,31,5,35,1,32,1,31,1,26,1,0,19,26,1,31,2,37,1,31,5,26,1,31,1,32,1,37,1,0,21,26,1,32,1,38,4,30,1,35,1,26,1,0,21,26,1,31,1,39,1,31,1,33,1,30,1,27,1,30,1,33,1,31,1,27,1,31,1,26,1,0,19,34,1,31,1,27,1,31,1,26,1,27,1,30,1,27,1,33,1,31,1,27,1,31,1,32,1,5,1,0,17,5,1,31,2,27,1,31,1,26,1,27,2,30,1,26,1,31,1,27,1,32,1,26,1,0,20,26,1,31,1,27,1,31,1,30,3,31,1,26,1,31,1,26,1,0,20,26,1,31,1,33,1,31,7,33,1,31,1,26,1,0,19,33,1,31,1,26,1,31,7,26,1,31,2,26,1,0,17,26,1,31,2,30,1,31,7,26,1,31,1,26,1,0,19,33,1,31,2,33,1,31,5,33,1,31,2,26,1,0,19,37,1,30,1,33,1,31,7,26,1,38,1,26,1,0,19,26,1,31,1,26,1,31,7,26,1,30,1,31,1,26,1,0,17,26,1,31,1,30,1,26,1,31,7,26,1,31,1,37,1,0,19,26,1,31,1,39,1,31,1,33,1,30,1,27,1,30,1,33,1,31,1,27,1,31,1,26,1,0,18,4,1,15,1,22,1,33,1,31,7,26,1,15,1,19,1,17,1,0,17,4,1,29,1,31,1,26,1,31,7,26,1,15,1,20,1,4,1,0,17,17,1,20,1,19,1,26,1,31,7,26,1,29,2,4,1,0,18,26,1,31,1,33,1,31,7,33,1,31,1,26,1,0,18,17,1,20,1,15,1,4,1,26,4,31,1,26,2,4,1,19,1,20,1,3,1,0,17,4,1,20,1,15,1,41,1,26,2,31,1,26,2,31,1,26,1,4,1,1,1,4,1,1,1,0,17,5,1,17,1,4,1,42,1,26,4,31,2,26,2,22,1,20,1,4,1,0,18,37,1,30,1,33,1,31,7,26,1,38,1,26,1,0,19,2,1,17,1,4,1,36,2,35,4,36,1,40,1,17,1,4,1,0,19,1,1,4,1,40,1,36,1,35,2,36,1,35,1,38,1,33,1,40,1,0,23,40,1,33,1,35,4,36,1,38,1,40,1,17,2,0,18,4,1,15,1,22,1,33,1,31,7,26,1,15,1,19,1,17,1,0,20,4,1,36,2,33,1,26,1,33,2,35,1,40,1,0,23,41,1,36,2,35,1,41,1,4,1,33,2,40,1,0,23,40,1,33,1,4,1,11,1,40,1,35,3,41,1,0,23,4,1,36,2,33,1,26,1,33,2,35,1,40,1,0,23,40,1,36,2,33,1,41,1,33,1,36,1,35,1,40,1,0,23,4,1,36,2,33,1,40,1,33,3,40,1,0,23,40,1,33,3,40,1,35,3,41,1,0,23,40,1,36,2,33,1,41,1,33,1,36,1,35,1,40,1,0,23,42,1,36,2,34,1,41,1,33,1,36,2,40,1,0,23,40,1,35,1,36,2,40,1,33,3,40,1,0,23,41,1,33,3,41,1,34,1,36,2,40,1,0,23,42,1,36,2,34,1,41,1,33,1,36,2,40,1,0,23,1,1,36,2,34,1,41,1,33,1,36,2,42,1,0,23,42,1,23,2,35,1,41,1,45,2,43,1,46,1,0,23,37,1,43,3,41,1,34,1,23,2,40,1,0,23,1,1,36,2,34,1,41,1,33,1,36,2,42,1,0,22,46,1,43,1,23,1,43,2,37,1,43,2,23,1,45,1,46,1,0,22,42,1,45,1,43,1,23,1,40,1,37,1,44,2,17,1,0,23,42,1,44,2,37,1,42,1,23,1,43,2,42,1,0,22,46,1,43,1,23,1,43,2,37,1,43,2,23,1,45,1,46,1,0,22,38,1,44,1,38,2,0,1,46,1,44,3,0,23,44,1,43,1,45,1,43,1,1,1,0,31,46,1,43,3,38,1,0,23,38,1,44,1,38,2,0,1,46,1,44,3,0,56,44,1,46,2,0,33,28,1,46,1,44,1,0,45]},"npc_guy_sport":{"w":128,"h":128,"pal":["#381915","#2c1312","#0c0010","#49271d","#4c2a20","#522b21","#3d2019","#522b1d","#67382a","#6a271e","#784130","#421b16","#feb57e","#feba85","#ea8965","#2b1216","#f19168","#322835","#fec593","#251b29","#2d2431","#872634","#7b1d19","#fbfafa","#dd7154","#e2deda","#fec28c","#852529","#942721","#7a2316","#c43c19","#ba3718","#852417","#d14a1f","#d65726","#1d1921","#a23141","#28262a","#1b171d","#343336","#544857","#a29e9d","#574b5a","#a8a6a6","#453b48","#ffab82","#bc503f"],"rle":[0,398,1,1,2,1,1,2,0,28,3,1,1,3,3,1,0,27,3,1,1,1,2,1,1,1,3,1,0,57,4,1,1,1,5,1,4,2,5,1,2,1,1,1,0,24,3,1,5,1,6,1,5,2,4,1,7,1,4,1,0,24,3,1,4,1,6,1,5,3,4,1,7,1,0,55,5,1,4,3,8,1,4,1,1,2,5,1,3,1,0,22,3,1,5,1,4,1,8,1,9,1,5,2,1,1,5,1,6,1,0,22,3,1,5,1,4,3,6,1,5,1,1,1,4,1,5,1,0,25,1,1,2,1,1,2,0,23,3,1,4,1,6,1,8,1,9,1,4,1,9,1,10,1,1,1,5,1,6,1,1,1,0,21,4,2,10,1,4,1,10,2,11,1,5,2,8,1,11,1,3,1,0,19,3,1,12,1,4,1,10,1,8,1,4,1,9,1,11,1,1,1,5,1,4,1,10,1,3,1,0,22,4,1,1,1,5,1,4,2,5,1,2,1,1,1,0,22,2,1,4,1,6,1,1,1,4,3,1,2,5,1,10,1,1,1,0,20,3,1,5,3,4,3,5,1,1,1,6,1,4,1,1,1,0,20,3,1,8,2,4,5,1,1,6,2,10,1,0,21,5,1,4,3,8,1,4,1,1,2,5,1,3,1,0,21,4,2,1,1,12,1,5,1,4,1,13,1,14,1,1,2,5,1,1,1,0,20,3,1,6,1,5,1,15,1,12,1,5,1,1,1,14,1,15,1,1,1,5,1,1,1,0,19,3,1,16,1,6,1,4,1,15,1,5,1,4,1,1,1,13,1,17,1,7,1,5,2,0,19,3,1,4,1,6,1,8,1,9,1,4,1,9,1,10,1,1,1,5,1,6,1,1,1,0,22,12,1,17,2,13,1,14,4,12,1,1,1,0,22,12,1,1,1,15,1,13,1,14,3,13,1,15,1,12,1,3,1,0,21,1,2,17,2,14,1,13,2,14,1,15,1,1,1,3,1,0,20,2,1,4,1,6,1,1,1,4,3,1,2,5,1,10,1,1,1,0,20,18,1,16,1,17,1,16,2,14,2,16,1,1,2,19,1,20,1,0,21,21,1,12,1,15,1,1,1,14,2,16,1,1,1,15,1,12,1,10,1,0,21,22,1,1,1,15,1,16,1,14,2,16,1,1,1,17,1,12,1,21,1,0,20,4,2,1,1,12,1,5,1,4,1,13,1,14,1,1,2,5,1,1,1,0,20,21,1,23,1,14,1,24,1,6,1,14,2,6,1,24,1,16,1,22,1,0,22,21,1,12,1,25,1,4,1,14,2,8,1,24,1,14,1,12,1,20,1,0,21,21,1,10,1,25,1,10,1,14,2,8,1,26,1,25,1,1,1,20,1,0,21,12,1,17,2,13,1,14,4,12,1,1,1,0,22,20,1,19,2,13,1,14,3,19,1,22,1,0,24,21,1,13,2,14,4,13,1,20,1,0,23,22,1,14,5,13,1,19,1,20,1,0,21,18,1,16,1,17,1,16,2,14,2,16,1,1,2,19,1,20,1,0,22,20,1,14,3,13,1,14,1,18,1,0,26,22,1,14,4,27,1,20,1,0,25,18,1,14,4,13,1,20,1,0,22,21,1,23,1,14,1,24,1,6,1,14,2,6,1,24,1,16,1,22,1,0,24,20,1,17,1,14,1,13,1,17,1,21,1,0,26,20,1,17,1,13,1,14,1,13,1,18,1,0,26,20,1,28,1,14,3,29,1,0,24,20,1,19,2,13,1,14,3,19,1,22,1,0,23,29,1,30,1,31,1,32,1,27,1,19,1,31,1,32,1,23,1,16,1,0,23,30,1,19,1,32,1,14,1,13,1,14,1,31,1,33,1,10,1,0,23,30,1,14,1,31,1,19,1,14,1,13,1,34,1,30,1,10,1,0,23,20,1,14,3,13,1,14,1,18,1,0,23,23,1,27,1,35,2,32,1,31,3,35,2,19,1,33,1,0,21,23,1,35,3,32,1,25,1,32,1,35,3,28,1,0,21,33,1,35,2,31,2,25,1,31,1,35,3,29,1,0,23,20,1,17,1,14,1,13,1,17,1,21,1,0,23,33,1,14,1,35,8,19,1,23,1,0,20,33,1,34,1,35,4,31,1,35,4,23,1,0,20,10,1,19,1,35,4,32,1,35,4,14,1,23,1,0,20,29,1,30,1,31,1,32,1,27,1,19,1,31,1,32,1,23,1,16,1,0,20,23,1,27,1,35,8,32,1,35,1,13,1,23,1,0,18,16,1,33,1,34,1,32,1,35,3,32,1,35,3,32,1,34,1,33,1,0,18,16,1,30,1,34,2,35,3,32,1,35,3,29,1,14,1,30,1,0,19,23,1,27,1,35,2,32,1,31,3,35,2,19,1,33,1,0,19,30,1,33,2,35,3,32,1,35,3,33,4,0,18,18,1,14,1,23,1,30,1,35,3,32,1,35,2,32,1,30,1,25,1,18,1,0,18,36,1,33,1,32,1,23,1,35,3,32,1,35,3,30,1,25,1,19,1,0,19,33,1,14,1,35,8,19,1,23,1,0,19,22,1,15,2,35,7,30,1,15,1,17,1,29,1,0,18,18,1,14,1,30,1,33,1,35,3,32,1,35,2,29,1,22,1,14,1,18,1,0,18,36,1,14,1,25,1,10,1,34,1,35,2,32,1,35,3,30,1,28,1,14,1,0,18,23,1,27,1,35,8,32,1,35,1,13,1,23,1,0,18,22,1,14,1,17,1,32,1,35,6,30,1,17,1,19,1,22,1,0,18,18,1,14,1,17,1,30,1,32,1,35,2,32,1,35,1,28,1,29,1,14,2,22,1,0,18,36,1,22,1,13,1,29,2,35,2,32,1,35,2,32,1,30,1,14,2,0,18,30,1,33,2,35,3,32,1,35,3,33,4,0,17,18,1,14,3,30,1,32,1,35,1,29,2,33,1,29,1,22,1,13,2,18,1,0,18,18,1,14,1,29,1,12,1,32,1,30,1,33,2,35,1,30,1,22,1,14,2,22,1,0,18,36,1,22,1,14,2,37,1,30,1,35,1,33,1,35,1,30,1,10,1,2,1,14,2,0,18,22,1,15,2,35,7,30,1,15,1,17,1,29,1,0,17,20,1,14,2,25,1,38,1,21,1,38,5,20,1,25,1,14,1,18,1,0,19,18,1,0,1,39,1,38,1,40,4,38,2,10,1,18,1,0,19,16,1,18,1,14,1,25,1,10,1,38,1,40,4,38,1,39,1,20,1,18,1,0,18,22,1,14,1,17,1,32,1,35,6,30,1,17,1,19,1,22,1,0,18,20,2,39,1,38,1,40,6,36,1,22,1,21,1,0,22,36,1,40,3,38,1,40,2,38,1,2,1,0,22,18,1,10,1,20,1,40,2,38,1,40,3,39,1,0,19,18,1,14,3,30,1,32,1,35,1,29,2,33,1,29,1,22,1,13,2,18,1,0,21,40,3,36,1,38,1,40,3,0,24,20,1,40,2,38,1,36,1,40,3,20,1,0,23,20,1,40,3,36,1,40,3,36,1,0,23,40,3,36,1,38,1,40,3,0,24,40,3,16,1,36,1,40,2,36,1,0,24,39,1,40,2,36,2,40,2,39,1,20,1,0,23,20,1,40,3,36,1,39,1,40,2,3,1,0,23,40,3,16,1,36,1,40,2,36,1,0,24,20,1,40,2,36,2,40,2,20,1,0,24,39,1,38,2,36,1,41,1,20,1,36,1,39,1,0,25,39,1,36,1,38,1,41,1,36,1,40,1,38,1,39,1,0,23,20,1,40,2,36,2,40,2,20,1,0,23,18,1,36,1,38,1,36,1,20,1,36,1,20,2,36,1,0,24,36,1,38,2,20,1,41,1,42,2,43,1,0,25,43,1,42,2,41,1,36,1,38,2,36,1,0,22,18,1,36,1,38,1,36,1,20,1,36,1,20,2,36,1,0,23,43,1,24,2,44,1,0,1,41,1,26,1,24,2,43,1,0,23,26,1,24,1,44,1,38,1,43,1,44,1,26,1,0,26,41,1,26,1,43,1,41,1,20,1,44,1,24,1,26,1,0,22,43,1,24,2,44,1,0,1,41,1,26,1,24,2,43,1,0,22,43,4,0,1,43,5,0,22,43,1,42,2,44,1,43,1,0,33,43,1,42,3,0,22,43,4,0,1,43,5,0,55,43,4,0,33,43,4,0,441,1,2,2,2,0,27,3,1,1,3,3,1,0,27,3,1,1,3,3,1,0,57,3,1,5,1,1,1,4,1,8,1,4,1,5,1,1,1,3,1,0,23,3,1,5,1,4,3,6,1,5,2,0,24,3,1,1,1,4,1,6,1,4,2,5,2,0,55,3,1,4,1,9,2,4,2,5,1,6,1,8,1,9,1,3,1,0,21,12,1,4,1,9,1,8,2,4,1,6,1,5,1,9,1,4,1,0,22,6,1,5,1,9,2,4,2,8,1,4,1,9,1,4,1,0,26,1,2,2,2,0,25,12,1,4,3,9,1,11,1,8,1,9,1,4,1,1,1,0,21,12,1,9,1,4,2,8,2,4,1,9,1,4,1,11,1,3,1,0,21,3,1,11,1,4,2,9,1,4,1,8,2,4,1,9,1,3,1,0,22,3,1,5,1,1,1,4,1,8,1,4,1,5,1,1,1,3,1,0,22,1,1,4,2,1,2,4,2,9,1,4,1,9,2,1,1,0,20,4,3,1,1,6,1,9,1,4,3,9,2,0,21,4,2,5,1,1,1,4,1,9,1,8,1,4,1,9,2,10,1,0,21,3,1,4,1,9,2,4,2,5,1,6,1,8,1,9,1,3,1,0,21,3,1,1,1,12,1,15,1,17,1,12,1,1,1,4,4,1,1,0,20,4,1,8,1,25,1,15,2,7,1,1,1,4,3,7,1,0,21,3,1,1,1,15,3,4,6,0,22,12,1,4,3,9,1,11,1,8,1,9,1,4,1,1,1,0,23,10,1,1,1,16,1,15,1,1,3,4,2,1,1,0,21,10,1,13,1,1,1,15,2,1,2,4,3,0,22,21,1,14,1,16,1,15,2,1,2,4,2,7,1,0,21,1,1,4,2,1,2,4,2,9,1,4,1,9,2,1,1,0,22,28,1,1,1,26,1,17,1,12,1,15,1,14,1,1,2,0,22,21,1,13,1,4,1,17,1,14,1,12,1,14,1,1,3,0,22,21,1,14,1,1,1,15,1,14,1,12,1,14,1,1,1,7,1,1,1,0,21,3,1,1,1,12,1,15,1,17,1,12,1,1,1,4,4,1,1,0,21,20,1,14,2,26,1,14,4,1,2,0,22,22,1,14,1,8,1,14,2,8,1,14,1,1,1,7,1,16,1,0,22,21,1,19,2,13,2,10,1,19,1,1,1,7,1,1,1,0,23,10,1,1,1,16,1,15,1,1,3,4,2,1,1,0,22,18,1,14,4,15,1,12,1,1,1,3,1,0,22,18,1,14,5,16,1,1,1,12,1,0,23,20,1,14,4,13,1,12,1,4,1,12,1,0,24,28,1,1,1,26,1,17,1,12,1,15,1,14,1,1,2,0,23,20,1,13,1,14,2,25,1,28,1,1,1,16,1,0,24,20,1,14,3,17,1,1,2,0,25,18,1,13,1,14,2,17,1,1,2,0,24,20,1,14,2,26,1,14,4,1,2,0,24,20,1,22,2,15,1,22,1,0,27,21,1,22,1,25,2,20,1,0,27,20,1,22,1,25,2,20,1,0,26,18,1,14,4,15,1,12,1,1,1,3,1,0,24,20,1,31,2,32,1,17,1,23,1,0,27,22,1,17,1,34,1,33,1,29,1,0,27,28,1,32,1,35,1,19,1,20,1,0,25,20,1,13,1,14,2,25,1,28,1,1,1,16,1,0,25,30,1,35,4,27,1,33,1,0,25,36,1,34,4,32,1,23,1,0,25,29,1,34,1,35,2,19,1,34,1,29,1,0,25,20,1,22,2,15,1,22,1,0,26,23,1,34,1,35,2,32,1,35,1,27,1,23,1,0,25,33,1,29,1,35,1,19,1,34,1,32,1,33,1,0,25,33,1,34,1,35,2,19,1,35,1,33,1,29,1,0,24,20,1,31,2,32,1,17,1,23,1,0,25,30,1,35,3,33,1,35,1,27,1,23,1,0,25,33,1,13,1,19,1,35,2,31,1,33,1,16,1,0,23,20,1,29,1,35,2,29,1,35,1,27,1,34,1,21,1,0,24,30,1,35,4,27,1,33,1,0,24,33,1,35,4,22,1,15,1,28,1,0,23,20,2,14,2,34,1,23,1,31,2,30,1,21,1,0,21,20,1,21,1,17,1,10,1,34,1,35,1,34,1,29,1,17,1,14,1,13,1,20,1,0,22,23,1,34,1,35,2,32,1,35,1,27,1,23,1,0,24,23,1,35,3,32,1,22,1,14,1,28,1,0,22,20,1,14,2,13,1,29,1,28,1,31,1,32,1,31,1,33,1,15,1,21,1,0,19,20,1,14,1,17,2,10,1,34,2,32,2,29,1,13,2,14,1,21,1,0,21,30,1,35,3,33,1,35,1,27,1,23,1,0,24,30,1,31,1,35,2,32,1,22,1,14,1,22,1,0,22,21,1,14,2,28,1,29,1,32,1,31,1,32,2,30,1,14,1,21,1,0,19,20,1,37,1,13,1,25,1,32,1,34,2,32,2,30,1,37,1,14,2,20,1,0,21,33,1,35,4,22,1,15,1,28,1,0,24,33,1,29,1,10,2,22,1,14,2,22,1,0,22,20,1,22,2,29,1,32,2,10,4,22,1,20,1,0,19,20,1,21,1,29,1,21,1,30,2,32,3,30,2,18,2,20,1,0,21,23,1,35,3,32,1,22,1,14,1,28,1,0,24,3,1,40,3,18,1,22,2,20,1,0,25,38,2,16,3,38,1,36,1,0,25,36,1,38,1,40,3,38,1,36,1,0,24,30,1,31,1,35,2,32,1,22,1,14,1,22,1,0,24,3,1,21,1,36,1,40,1,38,2,36,1,0,25,36,1,40,1,36,1,38,4,39,1,0,24,36,1,38,1,36,1,40,4,36,1,0,24,33,1,29,1,10,2,22,1,14,2,22,1,0,24,39,1,21,1,20,1,40,2,38,1,36,1,0,25,40,3,36,1,38,5,0,22,39,1,38,3,39,1,40,4,3,1,0,23,39,1,21,1,20,1,40,2,38,1,36,1,0,26,40,1,21,1,36,1,40,1,38,1,20,1,0,22,41,2,40,4,39,2,38,4,16,1,0,19,41,2,38,4,39,1,36,1,40,4,0,24,40,1,21,1,36,1,40,1,38,1,20,1,0,26,20,1,21,1,39,1,40,1,38,1,20,1,0,21,45,1,24,2,38,1,40,2,20,1,0,2,3,1,38,3,42,1,45,1,0,17,43,1,24,2,38,4,0,2,20,1,40,2,38,1,43,1,0,23,20,1,21,1,39,1,40,1,38,1,20,1,0,25,41,1,42,1,38,1,36,1,38,2,36,1,0,22,43,1,24,1,44,1,38,2,0,4,16,1,36,1,42,2,43,1,0,17,43,1,42,1,24,1,44,1,38,2,0,4,20,2,44,2,45,1,0,21,41,1,42,1,38,1,36,1,38,2,36,1,0,25,43,1,44,1,24,2,26,1,42,1,43,1,0,23,43,1,44,2,43,1,0,5,26,2,42,1,0,19,43,1,26,1,44,2,43,1,0,4,45,1,24,2,41,1,0,22,43,1,44,1,24,2,26,1,42,1,43,1,0,26,43,5,41,1,0,24,41,1,43,1,0,5,43,3,0,22,43,2,0,4,43,3,41,1,0,24,43,5,41,1,0,539,2,2,1,2,0,28,3,1,1,3,3,1,0,27,3,1,1,3,3,1,0,57,3,1,1,1,5,1,4,1,8,1,4,1,1,1,5,1,3,1,0,24,5,2,6,1,4,3,5,1,3,1,0,24,5,2,4,2,6,1,4,1,1,1,3,1,0,54,3,1,9,1,8,1,6,1,5,1,4,2,9,2,4,1,3,1,0,22,4,1,9,1,5,1,6,1,4,1,8,2,9,1,4,1,12,1,0,22,4,1,9,1,4,1,8,1,4,2,9,2,5,1,6,1,0,24,2,2,1,2,0,25,1,1,4,1,9,1,8,1,11,1,9,1,4,3,12,1,0,22,3,1,11,1,4,1,9,1,4,1,8,2,4,2,9,1,12,1,0,21,3,1,9,1,4,1,8,2,4,1,9,1,4,2,11,1,3,1,0,22,3,1,1,1,5,1,4,1,8,1,4,1,1,1,5,1,3,1,0,21,1,1,9,2,4,1,9,1,4,2,1,2,4,2,1,1,0,21,9,2,4,3,9,1,6,1,1,1,4,3,0,21,10,1,9,2,4,1,8,1,9,1,4,1,1,1,5,1,4,2,0,21,3,1,9,1,8,1,6,1,5,1,4,2,9,2,4,1,3,1,0,20,1,1,4,4,1,1,12,1,17,1,15,1,12,1,1,1,3,1,0,21,7,1,4,3,1,1,7,1,15,2,25,1,8,1,4,1,0,21,4,6,15,3,1,1,3,1,0,21,1,1,4,1,9,1,8,1,11,1,9,1,4,3,12,1,0,21,1,1,4,2,1,3,15,1,16,1,1,1,10,1,0,23,4,3,1,2,15,2,1,1,13,1,10,1,0,22,7,1,4,2,1,2,15,2,16,1,14,1,21,1,0,21,1,1,9,2,4,1,9,1,4,2,1,2,4,2,1,1,0,21,1,2,14,1,15,1,12,1,17,1,26,1,1,1,28,1,0,23,1,3,14,1,12,1,14,1,17,1,4,1,13,1,21,1,0,22,1,1,7,1,1,1,14,1,12,1,14,1,15,1,1,1,14,1,21,1,0,21,1,1,4,4,1,1,12,1,17,1,15,1,12,1,1,1,3,1,0,21,1,2,14,4,26,1,14,2,20,1,0,22,16,1,7,1,1,1,14,1,8,1,14,2,8,1,14,1,22,1,0,22,1,1,7,1,1,1,19,1,10,1,13,2,19,2,21,1,0,21,1,1,4,2,1,3,15,1,16,1,1,1,10,1,0,23,3,1,1,1,12,1,15,1,14,4,18,1,0,24,12,1,1,1,16,1,14,5,18,1,0,23,12,1,4,1,12,1,13,1,14,4,20,1,0,22,1,2,14,1,15,1,12,1,17,1,26,1,1,1,28,1,0,24,16,1,1,1,28,1,25,1,14,2,13,1,20,1,0,25,1,2,17,1,14,3,20,1,0,25,1,2,17,1,14,2,13,1,18,1,0,23,1,2,14,4,26,1,14,2,20,1,0,25,22,1,15,1,22,2,20,1,0,27,20,1,25,2,22,1,21,1,0,27,20,1,25,2,22,1,20,1,0,24,3,1,1,1,12,1,15,1,14,4,18,1,0,25,23,1,17,1,32,1,31,2,20,1,0,26,29,1,33,1,34,1,17,1,22,1,0,27,20,1,19,1,35,1,32,1,28,1,0,26,16,1,1,1,28,1,25,1,14,2,13,1,20,1,0,24,33,1,27,1,35,4,30,1,0,25,23,1,32,1,34,4,36,1,0,25,29,1,34,1,19,1,35,2,34,1,29,1,0,27,22,1,15,1,22,2,20,1,0,25,23,1,27,1,35,1,32,1,35,2,34,1,23,1,0,24,33,1,32,1,34,1,19,1,35,1,29,1,33,1,0,24,29,1,33,1,35,1,19,1,35,2,34,1,33,1,0,26,23,1,17,1,32,1,31,2,20,1,0,25,23,1,27,1,35,1,33,1,35,3,30,1,0,23,16,1,33,1,31,1,35,2,19,1,13,1,33,1,0,24,21,1,34,1,27,1,35,1,29,1,35,2,29,1,20,1,0,24,33,1,27,1,35,4,30,1,0,25,28,1,15,1,22,1,35,4,33,1,0,23,21,1,30,1,31,2,23,1,34,1,14,2,20,2,0,21,20,1,13,1,14,1,17,1,29,1,34,1,35,1,34,1,10,1,17,1,21,1,20,1,0,22,23,1,27,1,35,1,32,1,35,2,34,1,23,1,0,24,28,1,14,1,22,1,32,1,35,3,23,1,0,22,21,1,15,1,33,1,31,1,32,1,31,1,28,1,29,1,13,1,14,2,20,1,0,19,21,1,14,1,13,2,29,1,32,2,34,2,10,1,17,2,14,1,20,1,0,21,23,1,27,1,35,1,33,1,35,3,30,1,0,24,22,1,14,1,22,1,32,1,35,2,31,1,30,1,0,22,21,1,14,1,30,1,32,2,31,1,32,1,29,1,28,1,14,2,21,1,0,19,20,1,14,2,37,1,30,1,32,2,34,2,32,1,25,1,13,1,37,1,20,1,0,21,28,1,15,1,22,1,35,4,33,1,0,24,22,1,14,2,22,1,10,2,29,1,33,1,0,22,20,1,22,1,10,4,32,2,29,1,22,2,20,1,0,19,20,1,18,2,30,2,32,3,30,2,21,1,29,1,21,1,20,1,0,21,28,1,14,1,22,1,32,1,35,3,23,1,0,24,20,1,22,2,18,1,40,3,3,1,0,24,36,1,38,1,16,3,38,2,0,25,36,1,38,1,40,3,38,1,36,1,0,25,22,1,14,1,22,1,32,1,35,2,31,1,30,1,0,25,36,1,38,2,40,1,36,1,21,1,3,1,0,24,39,1,38,4,36,1,40,1,36,1,0,24,36,1,40,4,36,1,38,1,36,1,0,24,22,1,14,2,22,1,10,2,29,1,33,1,0,25,36,1,38,1,40,2,20,1,21,1,39,1,0,23,38,5,36,1,40,3,0,23,3,1,40,4,39,1,38,3,39,1,0,24,36,1,38,1,40,2,20,1,21,1,39,1,0,25,20,1,38,1,40,1,36,1,21,1,40,1,0,23,16,1,38,4,39,2,40,4,41,2,0,20,40,4,36,1,39,1,38,4,41,2,0,22,20,1,38,1,40,1,36,1,21,1,40,1,0,26,20,1,38,1,40,1,39,1,21,1,20,1,0,22,45,1,42,1,38,3,3,1,0,2,20,1,40,2,38,1,24,2,45,1,0,18,43,1,38,1,40,2,20,1,0,2,38,4,24,2,43,1,0,21,20,1,38,1,40,1,39,1,21,1,20,1,0,26,36,1,38,2,36,1,38,1,42,1,41,1,0,21,43,1,42,2,36,1,16,1,0,4,38,2,44,1,24,1,43,1,0,18,45,1,44,2,20,2,0,4,38,2,44,1,24,1,42,1,43,1,0,21,36,1,38,2,36,1,38,1,42,1,41,1,0,25,43,1,42,1,26,1,24,2,44,1,43,1,0,22,42,1,26,2,0,5,43,1,44,2,43,1,0,20,41,1,24,2,45,1,0,4,43,1,44,2,26,1,43,1,0,22,43,1,42,1,26,1,24,2,44,1,43,1,0,25,41,1,43,5,0,24,43,3,0,5,43,1,41,1,0,22,41,1,43,3,0,4,43,2,0,24,41,1,43,5,0,410,3,1,1,1,2,1,1,1,3,1,0,28,1,1,2,1,1,2,0,28,1,1,2,1,1,2,0,58,2,1,1,1,4,1,5,3,1,1,0,25,12,1,1,1,5,2,6,1,5,1,1,1,16,1,0,24,4,1,1,1,6,1,4,1,5,1,4,1,5,2,0,55,5,1,4,2,1,2,5,1,4,3,0,23,16,1,4,3,1,2,4,3,3,1,0,22,3,1,4,3,1,2,4,3,3,1,0,24,3,1,1,1,2,1,1,1,3,1,0,24,3,1,10,1,8,1,4,6,10,1,4,1,0,22,1,1,4,8,10,1,3,1,0,21,1,1,4,8,9,1,3,1,0,22,2,1,1,1,4,1,5,3,1,1,0,23,4,2,10,1,4,5,10,1,8,1,4,1,0,21,1,1,5,1,8,1,4,5,8,2,4,1,0,21,1,1,4,9,1,1,0,22,5,1,4,2,1,2,5,1,4,3,0,22,5,1,4,7,5,3,0,21,1,1,4,2,8,2,4,4,5,1,4,1,1,1,0,20,1,1,4,2,8,1,4,3,8,2,5,1,4,1,2,1,0,20,3,1,10,1,8,1,4,6,10,1,4,1,0,21,12,1,5,1,4,2,5,1,8,1,4,3,5,1,1,1,0,21,1,2,4,8,16,1,0,21,1,2,4,8,1,1,0,21,4,2,10,1,4,5,10,1,8,1,4,1,0,21,20,1,1,1,4,2,5,3,4,2,1,2,0,21,21,1,1,1,4,9,20,1,0,20,21,1,4,8,5,1,4,1,20,1,0,20,5,1,4,7,5,3,0,21,20,1,16,1,1,1,5,2,4,3,1,1,2,1,21,1,0,21,21,1,17,1,1,2,4,5,1,1,17,1,20,1,0,20,21,1,46,1,1,1,7,1,4,4,1,2,17,1,21,1,0,20,12,1,5,1,4,2,5,1,8,1,4,3,5,1,1,1,0,21,16,1,1,2,7,1,1,6,36,1,0,22,18,1,1,3,7,2,1,3,20,1,0,22,18,1,1,3,7,2,1,3,18,1,0,21,20,1,1,1,4,2,5,3,4,2,1,2,0,23,1,7,0,25,1,7,12,1,0,24,1,8,0,22,20,1,16,1,1,1,5,2,4,3,1,1,2,1,21,1,0,24,1,5,0,26,20,1,12,1,1,4,12,1,20,1,0,24,20,1,12,1,1,3,7,1,12,1,20,1,0,22,16,1,1,2,7,1,1,6,36,1,0,22,33,1,10,1,35,1,32,2,31,1,35,1,10,1,23,1,0,23,29,1,30,1,29,1,10,1,16,2,10,1,29,2,16,1,0,22,20,1,33,1,29,1,10,1,16,2,10,1,29,1,30,1,29,1,0,23,1,7,0,23,23,1,35,9,29,1,0,21,36,1,35,9,32,1,29,1,0,20,28,1,34,1,35,9,16,1,0,23,1,5,0,24,33,1,35,9,33,1,0,20,23,1,35,11,33,1,0,20,33,1,35,11,23,1,0,20,33,1,10,1,35,1,32,2,31,1,35,1,10,1,23,1,0,21,33,1,35,1,32,1,35,7,31,1,35,1,23,1,0,19,23,1,35,12,23,1,0,18,29,1,35,12,23,1,0,19,23,1,35,9,29,1,0,20,30,1,29,1,30,1,35,7,30,1,33,2,0,19,22,1,25,1,29,1,35,8,33,3,0,18,30,1,29,1,33,1,35,8,23,1,25,1,18,1,0,19,33,1,35,9,33,1,0,20,33,1,17,1,30,1,34,1,35,5,31,1,30,1,15,1,28,1,0,19,22,1,14,1,22,1,23,1,35,6,30,1,25,1,15,1,22,1,0,18,22,1,15,2,34,1,35,6,31,1,10,1,14,1,22,1,0,18,33,1,35,1,32,1,35,7,31,1,35,1,23,1,0,19,28,1,17,1,30,1,34,1,35,5,32,1,30,1,17,1,28,1,0,19,22,1,13,1,25,1,32,1,35,6,31,1,25,1,14,1,18,1,0,18,22,1,14,1,15,1,34,1,35,6,32,1,25,1,14,1,22,1,0,18,30,1,29,1,30,1,35,7,30,1,33,2,0,18,21,1,14,2,10,1,32,2,35,3,32,2,33,1,17,1,14,1,22,1,0,18,18,1,14,1,30,2,32,1,35,4,32,1,30,1,13,2,22,1,0,18,18,1,14,2,10,1,32,2,35,3,32,1,29,1,30,1,14,1,18,1,0,18,33,1,17,1,30,1,34,1,35,5,31,1,30,1,15,1,28,1,0,18,21,1,14,1,47,1,36,1,38,1,40,1,18,1,40,3,38,1,36,1,13,1,14,1,18,1,0,18,20,1,18,1,0,1,38,1,18,5,21,1,38,1,15,1,14,1,22,1,0,18,18,1,13,1,15,1,36,1,21,1,40,2,18,1,40,2,39,1,0,1,21,1,18,1,0,18,28,1,17,1,30,1,34,1,35,5,32,1,30,1,17,1,28,1,0,19,22,2,36,1,38,1,40,5,38,1,39,1,18,2,0,22,38,1,18,4,21,2,36,1,18,1,20,1,0,20,21,1,18,1,38,2,40,5,38,1,0,20,21,1,14,2,10,1,32,2,35,3,32,2,33,1,17,1,14,1,22,1,0,20,20,1,40,2,39,2,36,1,40,2,36,1,0,24,21,1,40,2,36,2,20,1,21,1,38,1,0,24,38,2,36,3,40,3,0,20,21,1,14,1,47,1,36,1,38,1,40,1,18,1,40,3,38,1,36,1,13,1,14,1,18,1,0,20,36,1,40,2,36,1,0,1,36,1,40,2,36,1,0,24,40,1,18,1,36,3,38,3,0,24,38,3,36,1,20,1,40,2,39,1,0,23,36,1,40,2,36,1,0,1,36,1,40,2,36,1,0,23,36,1,40,2,38,1,0,1,36,1,40,2,36,1,0,24,40,2,18,1,20,2,38,2,3,1,0,24,36,1,38,2,36,1,20,1,40,1,18,1,36,1,0,23,36,1,40,2,38,1,0,1,36,1,40,2,36,1,0,23,36,1,40,2,36,1,0,1,36,1,40,2,36,1,0,24,36,1,20,1,36,1,39,1,20,1,36,1,39,1,20,1,0,24,36,1,39,1,36,1,20,2,39,2,20,1,0,23,36,1,40,2,36,1,0,1,36,1,40,2,36,1,0,23,45,1,24,1,21,1,39,1,0,1,38,1,21,1,36,1,40,1,0,24,20,1,24,1,26,1,41,1,43,1,26,1,24,1,43,1,0,24,43,1,24,1,26,1,41,2,42,1,24,1,18,1,0,23,45,1,24,1,21,1,39,1,0,1,38,1,21,1,36,1,40,1,0,22,43,1,42,1,24,2,43,1,0,1,41,1,24,2,42,1,43,1,0,22,43,1,26,1,42,2,43,5,0,24,43,5,42,2,26,1,45,1,0,21,43,1,42,1,24,2,43,1,0,1,41,1,24,2,42,1,43,1,0,22,41,1,43,3,0,1,43,2,41,1,43,1,0,23,41,1,42,3,45,1,0,32,43,1,42,3,41,1,0,22,41,1,43,3,0,1,43,2,41,1,43,1,0,56,43,3,0,34,43,3,0,44]},"npc_grandpa":{"w":128,"h":128,"pal":["#2d2331","#251d29","#27212b","#413d43","#524c51","#444246","#2f1a27","#5e595d","#312b34","#373439","#3e3b41","#d56d61","#d77364","#a9a7a6","#878585","#906a69","#febd91","#feba8c","#d3d0cd","#7a797a","#d4b2a9","#4a1b2b","#592b25","#e88c71","#f6c29c","#762939","#672536","#3a2816","#541c32","#47281b","#684a25","#735729","#93323d","#5b4121","#892f3c","#6d5127","#6b4226","#4b3519","#533a1b","#923143","#381822","#81452e","#807f80","#753943","#a7a7a6","#80807f","#5b2134"],"rle":[0,398,1,1,2,2,1,2,0,27,2,1,3,1,1,1,3,1,2,1,0,27,1,1,3,1,2,2,1,1,0,56,2,2,4,4,5,2,6,1,2,1,7,1,0,21,2,2,4,6,6,1,2,2,0,21,2,3,4,3,8,1,4,1,6,1,2,2,0,52,7,1,9,1,4,9,10,1,7,1,0,19,7,1,9,1,4,9,10,1,7,1,0,19,7,1,9,1,4,9,9,1,7,1,0,23,1,1,2,2,1,2,0,23,9,1,4,3,5,4,4,3,6,1,9,1,0,19,9,1,4,3,5,4,6,1,4,2,6,1,9,1,0,19,9,1,11,1,4,2,5,4,4,4,9,1,0,20,2,2,4,4,5,2,6,1,2,1,7,1,0,20,2,1,4,1,2,2,3,2,2,1,3,4,9,2,0,19,3,1,9,1,3,4,5,3,3,1,6,1,4,1,1,1,0,19,1,1,11,2,3,8,4,1,1,1,0,19,7,1,9,1,4,9,10,1,7,1,0,19,2,2,9,1,3,2,2,4,9,2,2,2,0,19,7,1,3,1,9,1,3,1,2,1,3,3,2,1,3,1,9,1,3,1,7,1,0,19,2,2,9,1,3,4,2,1,3,2,9,1,3,1,2,1,0,19,9,1,4,3,5,4,4,3,6,1,9,1,0,19,5,1,2,2,3,1,12,2,13,2,12,1,3,1,2,2,5,1,0,19,5,1,2,2,3,1,12,1,13,3,12,1,3,3,8,1,0,19,5,1,2,2,3,1,12,2,13,1,12,2,3,1,2,2,8,1,0,19,2,1,4,1,2,2,3,2,2,1,3,4,9,2,0,19,1,1,14,1,8,1,15,1,16,1,17,1,12,1,13,1,15,2,8,1,14,1,5,1,0,19,1,1,14,1,8,1,16,2,13,1,18,1,13,1,16,2,8,1,19,1,8,1,0,19,9,1,14,1,8,1,15,2,12,3,16,1,20,1,8,1,15,1,5,1,0,19,2,2,9,1,3,2,2,4,9,2,2,2,0,19,1,1,20,1,16,1,21,1,22,1,17,3,22,1,19,1,16,1,8,1,9,1,0,19,9,1,8,1,16,1,21,1,22,1,18,3,23,1,19,1,16,1,8,1,9,1,0,19,9,1,8,1,16,1,21,1,22,1,18,2,17,1,22,1,21,1,16,1,20,1,9,1,0,19,5,1,2,2,3,1,12,2,13,2,12,1,3,1,2,2,5,1,0,19,9,1,12,1,18,1,24,1,23,1,17,3,23,1,19,1,18,1,12,1,9,1,0,19,9,1,12,1,18,1,19,1,23,1,17,1,18,1,17,1,23,1,19,1,17,1,12,1,9,1,0,19,1,1,12,1,18,1,19,1,23,1,17,3,23,1,24,1,18,1,12,1,9,1,0,19,1,1,14,1,8,1,15,1,16,1,17,1,12,1,13,1,15,2,8,1,14,1,5,1,0,20,9,1,18,2,17,2,18,2,17,1,18,2,9,1,0,21,9,1,18,2,17,2,18,1,17,1,18,2,25,1,26,1,0,21,9,1,18,3,17,1,18,2,17,2,18,1,9,1,0,20,1,1,20,1,16,1,21,1,22,1,17,3,22,1,19,1,16,1,8,1,9,1,0,21,9,1,17,1,14,1,25,1,13,1,25,1,14,1,17,1,9,1,0,23,1,1,17,1,14,1,19,1,13,1,19,1,14,1,25,1,27,1,0,23,1,1,17,1,14,1,19,1,13,1,19,1,14,1,17,1,26,1,0,21,9,1,12,1,18,1,24,1,23,1,17,3,23,1,19,1,18,1,12,1,9,1,0,21,2,1,12,1,18,5,12,1,2,1,0,23,2,1,12,1,18,5,26,1,2,1,0,23,22,1,26,1,18,5,12,1,2,1,0,22,9,1,18,2,17,2,18,2,17,1,18,2,9,1,0,21,28,1,23,1,29,1,12,1,18,3,16,1,29,1,22,1,30,1,0,21,28,1,22,1,29,1,13,1,18,3,16,1,26,1,22,1,28,1,0,21,28,1,22,1,27,1,13,1,18,3,16,1,29,1,22,1,30,1,0,22,9,1,17,1,14,1,25,1,13,1,25,1,14,1,17,1,9,1,0,21,31,1,32,1,31,1,22,1,29,1,33,4,23,1,31,1,32,1,28,1,0,19,34,1,32,1,31,1,22,1,26,1,33,1,35,3,29,1,31,1,32,1,30,1,0,19,31,1,32,1,31,1,23,1,26,1,35,1,33,3,23,1,31,1,32,1,30,1,0,21,2,1,12,1,18,5,12,1,2,1,0,21,28,1,32,2,31,1,29,1,23,1,22,1,23,1,29,1,26,1,32,2,28,1,0,18,28,1,32,3,31,1,22,3,29,1,23,1,29,1,32,2,36,1,0,19,36,1,32,2,34,1,22,3,23,1,29,1,26,1,32,3,28,1,0,19,28,1,23,1,29,1,12,1,18,3,16,1,29,1,22,1,30,1,0,19,28,1,32,4,31,2,23,2,27,1,29,1,31,1,32,2,28,1,0,17,31,1,32,1,36,2,32,1,37,1,34,2,22,1,27,2,32,1,36,1,32,1,28,1,0,17,28,1,32,1,36,1,32,1,31,1,32,1,31,1,38,1,22,1,27,1,29,1,31,1,32,2,31,1,0,18,31,1,32,1,31,1,22,1,29,1,33,4,23,1,31,1,32,1,28,1,0,17,30,1,28,1,32,1,28,1,32,1,31,1,32,2,36,1,22,1,35,1,23,1,32,1,28,1,32,1,31,1,28,1,0,15,28,1,31,1,32,1,28,1,32,3,36,1,32,1,22,1,33,1,22,1,28,1,39,2,30,1,0,17,28,1,39,1,38,1,28,1,36,1,32,2,36,1,22,1,35,1,23,1,32,1,28,1,32,2,30,1,0,17,28,1,32,2,31,1,29,1,23,1,22,1,23,1,29,1,26,1,32,2,28,1,0,17,28,1,32,1,31,1,28,1,31,1,32,3,38,1,31,1,23,1,38,1,32,1,28,1,31,1,32,1,28,1,0,15,28,1,39,2,28,1,32,1,39,1,36,1,32,2,36,1,39,1,38,1,28,1,12,1,17,1,12,1,1,1,0,15,1,1,24,1,25,1,13,1,28,1,39,1,36,1,32,1,38,1,31,1,23,1,38,1,36,1,28,1,39,2,28,1,0,16,28,1,32,4,31,2,23,2,27,1,29,1,31,1,32,2,28,1,0,16,28,1,38,1,39,1,28,1,32,1,39,1,31,1,32,1,38,1,32,2,36,1,32,1,28,1,38,2,28,1,0,15,26,1,18,1,12,1,28,1,31,2,32,2,38,1,32,1,36,1,39,1,38,1,18,3,9,1,0,15,1,1,17,2,25,1,30,1,38,1,32,2,38,1,32,2,39,1,36,1,28,1,13,1,17,1,26,1,0,15,30,1,28,1,32,1,28,1,32,1,31,1,32,2,36,1,22,1,35,1,23,1,32,1,28,1,32,1,31,1,28,1,0,15,9,1,18,1,13,1,28,1,31,1,32,3,38,1,36,3,37,1,28,1,12,1,17,1,9,1,0,15,9,1,18,1,12,1,28,10,26,3,2,1,0,15,1,1,9,2,23,1,28,9,30,1,12,1,18,1,9,1,0,15,28,1,32,1,31,1,28,1,31,1,32,3,38,1,31,1,23,1,38,1,32,1,28,1,31,1,32,1,28,1,0,15,9,1,18,1,16,1,28,11,40,1,17,1,9,1,0,16,1,2,0,1,3,1,10,3,9,1,10,3,1,1,2,1,0,21,2,1,1,1,10,3,9,2,10,2,3,1,0,1,2,1,1,1,0,16,28,1,38,1,39,1,28,1,32,1,39,1,31,1,32,1,38,1,32,2,36,1,32,1,28,1,38,2,28,1,0,16,1,2,2,1,9,9,2,1,9,2,0,20,3,1,4,3,3,1,10,3,1,1,2,1,0,21,2,1,9,1,10,1,11,2,3,1,11,2,4,1,3,1,0,20,1,2,2,1,9,9,2,1,9,2,0,19,2,1,11,1,4,1,9,1,2,2,3,1,4,3,2,1,0,22,3,1,10,1,4,2,3,2,10,2,3,1,0,23,9,2,1,1,3,1,2,1,4,3,3,1,0,22,2,1,11,1,4,1,9,1,2,2,3,1,4,3,2,1,0,21,3,1,9,1,11,1,10,1,2,1,0,1,3,1,4,2,9,1,2,1,0,22,3,1,9,1,11,1,10,1,3,1,30,1,3,2,0,25,3,1,2,1,30,1,3,1,10,1,4,1,9,1,2,1,0,22,3,1,9,1,11,1,10,1,2,1,0,1,3,1,4,2,9,1,2,1,0,21,2,2,10,1,9,1,2,1,0,1,2,1,9,1,11,1,3,1,2,1,0,22,41,1,42,1,37,1,9,1,41,1,23,2,7,1,0,25,23,1,30,2,3,1,9,1,37,2,41,1,0,22,2,2,10,1,9,1,2,1,0,1,2,1,9,1,11,1,3,1,2,1,0,20,41,1,37,1,42,1,23,1,30,1,41,1,0,1,2,1,30,1,23,1,42,2,41,1,0,20,41,1,23,4,41,4,0,25,7,1,41,3,23,4,41,1,0,20,41,1,37,1,42,1,23,1,30,1,41,1,0,1,2,1,30,1,23,1,42,2,41,1,0,20,41,3,7,1,0,3,41,4,0,22,41,4,0,33,41,4,0,22,41,3,7,1,0,3,41,4,0,536,2,4,3,2,0,26,2,3,3,3,2,1,0,26,2,5,3,1,0,54,2,1,4,1,8,1,5,1,8,2,5,3,2,1,0,23,3,1,6,1,5,1,8,1,5,2,8,3,1,1,0,22,2,1,4,1,8,1,5,1,8,1,5,3,8,1,11,1,0,52,3,1,4,1,5,7,4,2,11,1,0,21,11,1,8,1,5,5,6,1,4,2,6,1,3,1,0,20,3,1,11,1,5,4,8,1,5,2,4,1,11,1,3,1,0,23,2,4,3,2,0,21,1,1,6,1,5,3,8,1,5,1,4,4,11,1,4,1,3,1,0,19,1,1,5,2,8,1,5,2,6,1,11,1,4,1,11,1,4,2,3,2,0,18,7,1,6,1,5,2,8,1,5,2,4,1,11,4,4,1,3,1,0,19,2,1,4,1,8,1,5,1,8,2,5,3,2,1,0,19,7,1,2,1,10,2,5,1,9,1,10,1,4,2,11,1,10,2,4,1,3,2,0,17,7,1,3,1,8,1,10,3,11,5,4,2,3,3,0,16,7,2,3,1,10,3,9,1,11,6,4,1,3,2,0,18,3,1,4,1,5,7,4,2,11,1,0,18,7,1,2,4,3,2,2,1,3,7,0,18,2,2,3,2,2,1,3,10,0,17,7,1,2,3,3,11,0,17,1,1,6,1,5,3,8,1,5,1,4,4,11,1,4,1,3,1,0,20,26,1,20,3,12,1,8,1,14,2,10,1,3,2,0,21,26,1,13,1,20,2,13,2,8,1,14,1,8,1,6,1,3,2,0,21,27,1,43,1,20,2,12,1,8,1,14,2,6,1,3,2,0,17,7,1,2,1,10,2,5,1,9,1,10,1,4,2,11,1,10,2,4,1,3,2,0,20,26,1,13,1,23,1,44,1,13,1,16,1,19,1,15,1,45,1,20,1,14,1,0,21,26,1,24,2,23,1,12,1,13,1,15,1,20,3,14,1,8,1,0,21,26,1,24,1,23,1,44,1,13,1,20,1,19,1,16,1,45,1,15,1,14,1,0,17,7,1,2,4,3,2,2,1,3,7,0,19,2,1,18,2,23,1,19,1,18,1,17,1,8,1,25,1,20,1,19,1,8,1,0,21,9,1,17,1,18,1,23,1,24,1,18,1,20,1,24,1,25,1,15,2,8,1,0,20,1,1,24,1,18,1,23,1,19,1,24,1,17,1,20,1,25,1,46,1,19,1,15,1,0,20,26,1,20,3,12,1,8,1,14,2,10,1,3,2,0,20,1,1,18,2,25,1,18,1,17,1,18,1,24,1,18,1,15,1,14,1,20,1,0,21,9,1,18,3,17,1,18,2,25,1,16,1,15,1,20,1,8,1,0,20,1,1,18,5,17,1,24,1,18,1,15,1,19,1,20,1,0,20,26,1,13,1,23,1,44,1,13,1,16,1,19,1,15,1,45,1,20,1,14,1,0,21,1,1,19,1,17,1,18,1,17,1,18,1,24,1,8,2,20,1,0,22,1,1,19,1,14,1,18,1,24,1,17,2,8,1,14,1,20,1,8,1,0,22,1,1,19,1,17,1,24,1,18,2,24,1,8,1,14,1,20,1,0,20,2,1,18,2,23,1,19,1,18,1,17,1,8,1,25,1,20,1,19,1,8,1,0,21,2,1,12,1,18,3,13,1,27,1,29,1,22,1,0,24,9,1,12,1,17,1,18,1,13,1,27,1,29,2,22,1,0,23,2,1,24,1,17,1,18,2,13,1,47,1,29,1,23,1,0,21,1,1,18,2,25,1,18,1,17,1,18,1,24,1,18,1,15,1,14,1,20,1,0,22,2,1,26,2,29,1,47,1,35,2,22,1,0,25,2,1,26,2,47,1,26,1,35,1,27,1,22,1,0,24,9,1,26,2,47,2,35,1,27,1,22,1,0,22,1,1,19,1,17,1,18,1,17,1,18,1,24,1,8,2,20,1,0,24,2,1,33,3,29,1,22,2,0,25,2,1,29,1,27,1,33,1,22,4,0,24,47,1,29,1,27,2,33,1,22,2,30,1,28,1,0,21,2,1,12,1,18,3,13,1,27,1,29,1,22,1,0,24,22,2,29,1,22,2,34,1,32,2,28,1,0,24,23,1,22,2,28,1,32,2,31,1,28,1,0,24,22,5,32,4,28,1,0,21,2,1,26,2,29,1,47,1,35,2,22,1,0,24,31,1,22,1,26,1,22,1,31,1,39,1,32,2,28,1,0,24,30,1,34,1,23,1,28,1,32,2,31,2,28,1,0,22,28,2,22,1,27,1,26,1,34,1,32,1,31,1,36,1,32,1,36,1,30,1,0,21,2,1,33,3,29,1,22,2,0,24,28,1,22,1,33,1,22,1,32,1,34,1,28,1,32,1,31,1,28,1,0,23,28,1,34,1,28,1,31,1,32,2,30,1,32,1,28,1,0,21,28,1,36,1,32,1,23,1,35,1,22,1,32,2,34,1,36,2,32,2,30,1,0,19,22,2,29,1,22,2,34,1,32,2,28,1,0,23,28,1,38,1,23,1,31,1,32,1,34,1,28,1,32,2,30,1,0,22,1,1,12,1,32,4,31,2,32,1,38,1,30,1,0,17,2,1,1,1,27,1,38,1,36,2,30,1,23,2,36,1,32,2,34,1,31,1,38,1,21,1,30,1,0,19,31,1,22,1,26,1,22,1,31,1,39,1,32,2,28,1,0,23,28,1,38,1,32,1,39,1,32,1,34,1,28,1,36,1,32,1,28,1,0,21,1,1,17,2,34,1,32,1,31,1,28,1,31,1,32,1,28,1,17,1,18,1,9,1,0,16,2,1,26,1,18,1,24,1,30,1,28,1,38,1,32,1,38,1,36,1,32,1,34,1,31,1,28,1,27,1,25,1,26,1,0,19,28,1,22,1,33,1,22,1,32,1,34,1,28,1,32,1,31,1,28,1,0,22,28,1,38,1,32,2,23,1,37,1,24,1,39,1,38,1,28,1,0,21,1,1,18,1,17,1,34,2,28,1,31,1,32,1,31,1,32,1,13,1,9,1,0,17,2,1,9,1,24,2,9,1,28,1,38,1,32,2,39,1,31,1,32,1,31,1,28,1,26,1,18,1,25,1,0,19,28,1,38,1,23,1,31,1,32,1,34,1,28,1,32,2,30,1,0,22,28,1,38,1,32,2,28,1,26,1,17,1,18,1,26,1,0,23,9,1,26,1,28,4,31,2,28,1,1,1,0,20,9,2,0,1,28,4,32,1,31,1,28,3,0,1,9,2,0,19,28,1,38,1,32,1,39,1,32,1,34,1,28,1,36,1,32,1,28,1,0,22,3,2,9,4,35,1,40,1,2,1,0,24,3,1,9,1,3,1,9,1,1,1,9,2,2,2,0,23,3,2,10,2,4,1,9,2,2,2,0,22,28,1,38,1,32,2,23,1,37,1,24,1,39,1,38,1,28,1,0,22,2,1,10,1,3,1,11,1,9,3,3,1,0,24,2,1,9,2,3,2,9,1,4,1,10,1,9,1,3,1,0,23,3,1,10,3,9,1,10,1,3,1,1,1,9,1,1,1,0,21,2,1,10,1,3,1,11,1,9,3,3,1,0,25,3,3,10,1,1,1,9,1,3,1,0,22,41,1,2,1,9,4,3,2,10,4,9,1,0,20,2,2,10,1,11,1,10,1,9,2,3,1,9,3,2,1,41,1,0,21,3,3,10,1,1,1,9,1,3,1,0,25,3,1,9,1,3,1,10,2,9,1,3,1,0,21,41,1,37,1,30,1,9,3,3,1,0,2,3,1,10,3,23,2,0,18,23,1,42,1,23,1,10,2,9,1,10,1,0,2,9,2,3,1,30,1,22,1,0,21,3,1,9,1,3,1,10,2,9,1,3,1,0,24,2,1,3,1,9,1,3,1,9,3,3,1,0,22,7,1,23,1,30,1,9,2,0,4,2,1,11,1,23,3,0,18,7,1,23,2,10,2,1,1,2,1,0,2,2,1,3,1,23,1,30,1,0,21,2,1,3,1,9,1,3,1,9,3,3,1,0,24,41,1,30,1,41,1,42,2,23,1,30,1,41,1,0,23,7,1,30,2,2,1,0,4,41,1,23,3,0,20,41,1,23,2,41,1,2,1,0,3,41,1,7,1,23,2,0,21,41,1,30,1,41,1,42,2,23,1,30,1,41,1,0,24,7,2,41,5,0,25,41,1,2,1,0,5,41,2,7,1,0,23,41,1,0,30,7,2,41,5,0,537,3,2,2,4,0,25,2,1,3,3,2,3,0,25,3,1,2,5,0,58,2,1,5,3,8,2,5,1,8,1,4,1,2,1,0,21,1,1,8,3,5,2,8,1,5,1,6,1,3,1,0,22,11,1,8,1,5,3,8,1,5,1,8,1,4,1,2,1,0,54,11,1,4,2,5,7,4,1,3,1,0,19,3,1,6,1,4,2,6,1,5,5,8,1,11,1,0,20,3,1,11,1,4,1,5,2,8,1,5,4,11,1,3,1,0,23,3,2,2,4,0,23,3,1,4,1,11,1,4,4,5,1,8,1,5,3,6,1,1,1,0,17,3,2,4,2,11,1,4,1,11,1,6,1,5,2,8,1,5,2,1,1,0,18,3,1,4,1,11,4,4,1,5,2,8,1,5,2,6,1,7,1,0,21,2,1,5,3,8,2,5,1,8,1,4,1,2,1,0,20,3,2,4,1,10,2,11,1,4,2,10,1,9,1,5,1,10,2,2,1,7,1,0,16,3,3,4,2,11,5,10,3,8,1,3,1,7,1,0,16,3,2,4,1,11,6,9,1,10,3,3,1,7,2,0,18,11,1,4,2,5,7,4,1,3,1,0,19,3,7,2,1,3,2,2,4,7,1,0,16,3,10,2,1,3,2,2,2,0,17,3,11,2,3,7,1,0,18,3,1,4,1,11,1,4,4,5,1,8,1,5,3,6,1,1,1,0,19,3,2,10,1,14,2,8,1,12,1,20,3,26,1,0,20,3,2,6,1,8,1,14,1,8,1,13,2,20,2,13,1,26,1,0,20,3,2,6,1,14,2,8,1,12,1,20,2,43,1,27,1,0,21,3,2,4,1,10,2,11,1,4,2,10,1,9,1,5,1,10,2,2,1,7,1,0,18,14,1,20,1,45,1,15,1,19,1,16,1,13,1,44,1,23,1,13,1,26,1,0,20,8,1,14,1,20,3,15,1,13,1,12,1,23,1,24,2,26,1,0,20,14,1,15,1,45,1,16,1,19,1,20,1,13,1,44,1,23,1,24,1,26,1,0,21,3,7,2,1,3,2,2,4,7,1,0,18,8,1,19,1,20,1,25,1,8,1,17,1,18,1,19,1,23,1,18,2,2,1,0,19,8,1,15,2,25,1,24,1,20,1,18,1,24,1,23,1,18,1,17,1,9,1,0,20,15,1,19,1,46,1,25,1,20,1,17,1,24,1,19,1,23,1,18,1,24,1,1,1,0,21,3,2,10,1,14,2,8,1,12,1,20,3,26,1,0,21,20,1,14,1,15,1,18,1,24,1,18,1,17,1,18,1,25,1,18,2,1,1,0,19,8,1,20,1,15,1,16,1,25,1,18,2,17,1,18,3,9,1,0,20,20,1,19,1,15,1,18,1,24,1,17,1,18,5,1,1,0,21,14,1,20,1,45,1,15,1,19,1,16,1,13,1,44,1,23,1,13,1,26,1,0,22,20,1,8,2,24,1,18,1,17,1,18,1,17,1,19,1,1,1,0,21,8,1,20,1,14,1,8,1,17,2,24,1,18,1,14,1,19,1,1,1,0,21,20,1,14,1,8,1,24,1,18,2,24,1,17,1,19,1,1,1,0,22,8,1,19,1,20,1,25,1,8,1,17,1,18,1,19,1,23,1,18,2,2,1,0,22,22,1,29,1,27,1,13,1,18,3,12,1,2,1,0,22,22,1,29,2,27,1,13,1,18,1,17,1,12,1,9,1,0,23,23,1,29,1,47,1,13,1,18,2,17,1,24,1,2,1,0,22,20,1,14,1,15,1,18,1,24,1,18,1,17,1,18,1,25,1,18,2,1,1,0,22,22,1,35,2,47,1,29,1,26,2,2,1,0,23,22,1,27,1,35,1,26,1,47,1,26,2,2,1,0,24,22,1,27,1,35,1,47,2,26,2,9,1,0,24,20,1,8,2,24,1,18,1,17,1,18,1,17,1,19,1,1,1,0,23,22,2,29,1,33,3,2,1,0,24,22,4,33,1,27,1,29,1,2,1,0,23,28,1,30,1,22,2,33,1,27,2,29,1,47,1,0,25,22,1,29,1,27,1,13,1,18,3,12,1,2,1,0,22,28,1,32,2,34,1,22,2,29,1,22,2,0,23,28,1,31,1,32,2,28,1,22,2,23,1,0,22,28,1,32,4,22,5,0,25,22,1,35,2,47,1,29,1,26,2,2,1,0,23,28,1,32,2,39,1,31,1,22,1,26,1,22,1,31,1,0,22,28,1,31,2,32,2,28,1,23,1,34,1,30,1,0,21,30,1,36,1,32,1,36,1,31,1,32,1,34,1,26,1,27,1,22,1,28,2,0,24,22,2,29,1,33,3,2,1,0,23,28,1,31,1,32,1,28,1,34,1,32,1,22,1,33,1,22,1,28,1,0,22,28,1,32,1,30,1,32,2,31,1,28,1,34,1,28,1,0,20,30,1,32,2,36,2,34,1,32,2,22,1,35,1,23,1,32,1,36,1,28,1,0,22,28,1,32,2,34,1,22,2,29,1,22,2,0,22,30,1,32,2,28,1,34,1,32,1,31,1,23,1,38,1,28,1,0,21,30,1,38,1,32,1,31,2,32,4,12,1,1,1,0,19,30,1,21,1,38,1,31,1,34,1,32,2,36,1,23,2,30,1,36,2,38,1,27,1,1,1,2,1,0,19,28,1,32,2,39,1,31,1,22,1,26,1,22,1,31,1,0,22,28,1,32,1,36,1,28,1,34,1,32,1,39,1,32,1,38,1,28,1,0,20,9,1,18,1,17,1,28,1,32,1,31,1,28,1,31,1,32,1,34,1,17,2,1,1,0,18,26,1,25,1,27,1,28,1,31,1,34,1,32,1,36,1,38,1,32,1,38,1,28,1,30,1,24,1,18,1,26,1,2,1,0,18,28,1,31,1,32,1,28,1,34,1,32,1,22,1,33,1,22,1,28,1,0,22,28,1,38,1,39,1,24,1,37,1,23,1,32,2,38,1,28,1,0,21,9,1,13,1,32,1,31,1,32,1,31,1,28,1,34,2,17,1,18,1,1,1,0,18,25,1,18,1,26,1,28,1,31,1,32,1,31,1,39,1,32,2,38,1,28,1,9,1,24,2,9,1,2,1,0,18,30,1,32,2,28,1,34,1,32,1,31,1,23,1,38,1,28,1,0,23,26,1,18,1,17,1,26,1,28,1,32,2,38,1,28,1,0,22,1,1,28,1,31,2,28,4,26,1,9,1,0,19,9,2,0,1,28,3,31,1,32,1,28,4,0,1,9,2,0,20,28,1,32,1,36,1,28,1,34,1,32,1,39,1,32,1,38,1,28,1,0,23,2,1,40,1,35,1,9,4,3,2,0,22,2,2,9,2,1,1,9,1,3,1,9,1,3,1,0,23,2,2,9,2,4,1,10,2,3,2,0,23,28,1,38,1,39,1,24,1,37,1,23,1,32,2,38,1,28,1,0,24,3,1,9,3,11,1,3,1,10,1,2,1,0,22,3,1,9,1,10,1,4,1,9,1,3,2,9,2,2,1,0,21,1,1,9,1,1,1,3,1,10,1,9,1,10,3,3,1,0,25,3,1,9,3,11,1,3,1,10,1,2,1,0,24,3,1,9,1,1,1,10,1,3,3,0,22,9,1,10,4,3,2,9,4,2,1,41,1,0,18,41,1,2,1,9,3,3,1,9,2,10,1,11,1,10,1,2,2,0,23,3,1,9,1,1,1,10,1,3,3,0,25,3,1,9,1,10,2,3,1,9,1,3,1,0,21,23,2,10,3,3,1,0,2,3,1,9,3,30,1,37,1,41,1,0,17,22,1,30,1,3,1,9,2,0,2,10,1,9,1,10,2,23,1,42,1,23,1,0,22,3,1,9,1,10,2,3,1,9,1,3,1,0,25,3,1,9,3,3,1,9,1,3,1,2,1,0,20,23,3,11,1,2,1,0,4,9,2,30,1,23,1,7,1,0,19,30,1,23,1,3,1,2,1,0,2,2,1,1,1,10,2,23,2,7,1,0,22,3,1,9,3,3,1,9,1,3,1,2,1,0,24,41,1,30,1,23,1,42,2,41,1,30,1,41,1,0,21,23,3,41,1,0,4,2,1,30,2,7,1,0,20,23,2,7,1,41,1,0,3,2,1,41,1,23,2,41,1,0,23,41,1,30,1,23,1,42,2,41,1,30,1,41,1,0,25,41,5,7,2,0,22,7,1,41,2,0,5,2,1,41,1,0,30,41,1,0,26,41,5,7,2,0,538,3,1,2,4,0,27,3,1,2,3,3,1,0,27,3,1,2,4,0,56,3,1,2,1,11,1,6,1,4,3,5,1,6,1,2,2,0,21,2,1,3,1,6,2,4,3,6,1,3,2,2,1,0,21,2,2,4,6,3,1,2,2,0,52,3,1,4,8,11,2,6,1,3,1,0,19,3,1,11,1,4,6,6,1,4,2,6,1,3,1,0,19,1,1,4,11,7,1,0,23,3,1,2,4,0,23,10,2,4,1,6,1,4,6,11,1,6,1,10,1,0,19,10,2,4,4,6,2,4,3,6,1,10,1,0,19,9,2,4,10,9,1,0,20,3,1,2,1,11,1,6,1,4,3,5,1,6,1,2,2,0,20,9,2,10,1,6,1,4,5,6,2,9,1,3,1,0,19,3,1,10,2,4,7,6,1,10,1,3,1,0,19,9,3,4,8,9,2,0,19,3,1,4,8,11,2,6,1,3,1,0,19,2,1,10,2,9,1,10,8,3,1,0,19,3,1,9,1,10,10,3,1,0,19,2,1,9,11,2,1,0,19,10,2,4,1,6,1,4,6,11,1,6,1,10,1,0,19,3,3,9,1,10,6,3,2,2,1,0,19,2,1,3,2,10,7,3,3,0,19,2,1,3,2,9,4,10,1,9,2,3,1,2,1,3,1,0,19,9,2,10,1,6,1,4,5,6,2,9,1,3,1,0,19,9,1,20,1,2,1,3,8,20,1,9,1,0,19,1,1,20,1,2,1,3,8,20,1,5,1,0,19,1,1,20,1,2,4,3,4,2,1,8,1,1,1,0,19,2,1,10,2,9,1,10,8,3,1,0,19,9,1,8,1,19,1,20,1,45,4,14,2,19,1,8,1,9,1,0,19,9,1,8,1,19,1,45,6,14,1,19,1,8,1,9,1,0,19,9,1,8,1,21,1,45,6,14,1,25,1,8,1,9,1,0,19,3,3,9,1,10,6,3,2,2,1,0,19,1,1,8,1,14,2,19,1,45,3,19,1,14,2,8,1,9,1,0,19,1,1,8,1,14,1,45,1,19,1,45,3,19,1,14,2,8,1,9,1,0,19,1,1,8,1,14,1,45,1,19,1,45,3,19,1,14,2,8,1,1,1,0,19,9,1,20,1,2,1,3,8,20,1,9,1,0,20,27,1,20,1,45,3,19,1,45,1,15,1,14,1,20,1,44,1,0,21,27,1,20,1,45,1,14,1,45,1,19,2,14,2,20,1,23,1,0,21,9,1,20,1,45,1,14,1,45,1,19,2,15,1,14,1,16,1,9,1,0,20,9,1,8,1,19,1,20,1,45,4,14,2,19,1,8,1,9,1,0,21,47,1,8,1,15,2,14,1,15,1,20,1,14,1,2,1,0,23,2,1,8,1,15,1,14,1,15,1,14,2,8,1,2,1,0,23,2,1,8,1,15,3,14,1,20,1,8,1,2,1,0,21,1,1,8,1,14,2,19,1,45,3,19,1,14,2,8,1,9,1,0,21,23,1,47,3,27,1,47,2,27,1,2,1,0,23,2,1,27,1,47,5,27,1,2,1,0,23,2,1,47,1,29,2,47,3,27,1,2,1,0,22,27,1,20,1,45,3,19,1,45,1,15,1,14,1,20,1,44,1,0,21,28,1,31,1,47,1,26,1,33,2,35,2,22,1,31,1,30,1,0,21,28,1,34,1,22,1,35,2,33,1,35,2,22,1,31,1,30,1,0,21,28,1,34,1,29,1,35,1,33,1,35,1,33,1,35,1,47,1,31,1,30,1,0,22,47,1,8,1,15,2,14,1,15,1,20,1,14,1,2,1,0,21,28,1,31,1,32,1,31,7,32,1,31,2,0,19,28,1,31,1,32,1,31,7,32,3,0,19,30,1,36,1,32,1,31,7,32,1,31,2,0,21,23,1,47,3,27,1,47,2,27,1,2,1,0,21,31,1,32,4,36,1,32,1,36,1,32,2,31,1,32,1,31,1,0,19,31,1,32,1,31,1,32,2,31,1,32,1,31,1,32,2,31,2,32,1,28,1,0,17,28,1,32,1,31,2,32,2,36,1,32,1,36,1,32,2,31,1,32,1,31,1,0,20,28,1,31,1,47,1,26,1,33,2,35,2,22,1,31,1,30,1,0,19,28,1,32,2,28,1,32,2,36,1,32,1,36,1,32,2,28,1,32,2,28,1,0,17,28,1,32,2,28,1,32,1,31,1,32,1,36,1,32,1,31,1,32,1,30,1,39,1,32,1,30,1,0,17,28,1,32,1,39,1,28,1,32,1,31,1,32,3,31,1,32,1,28,1,32,2,30,1,0,18,28,1,31,1,32,1,31,7,32,1,31,2,0,17,28,1,31,1,32,1,28,1,31,1,36,1,32,1,36,1,32,1,36,1,32,2,31,1,28,1,32,1,31,1,28,1,0,15,28,1,32,2,28,1,31,1,32,2,31,1,32,1,36,1,32,2,31,1,28,1,32,2,28,1,0,15,28,1,32,2,28,1,31,1,32,2,31,1,32,1,36,1,32,2,31,1,28,1,32,2,28,1,0,17,31,1,32,4,36,1,32,1,36,1,32,2,31,1,32,1,31,1,0,17,28,1,32,2,28,1,31,1,32,2,31,1,32,1,36,1,32,2,36,1,28,1,32,2,30,1,0,15,28,1,32,2,28,1,31,1,32,1,31,1,32,1,31,1,32,1,31,1,32,1,31,1,28,1,39,2,28,1,0,15,28,1,39,2,28,1,31,1,32,1,31,1,32,1,31,1,32,1,36,2,31,1,28,1,32,2,30,1,0,16,28,1,32,2,28,1,32,2,36,1,32,1,36,1,32,2,28,1,32,2,28,1,0,16,30,1,39,1,37,1,28,1,31,3,32,1,36,1,32,1,36,1,32,1,36,1,28,1,34,1,39,1,30,1,0,15,28,1,39,2,28,1,31,1,32,2,31,1,32,1,31,1,32,2,31,1,28,1,37,1,18,1,1,1,0,15,1,1,18,1,37,1,28,1,31,1,32,2,31,1,32,1,36,1,32,2,31,1,28,1,39,2,30,1,0,15,28,1,31,1,32,1,28,1,31,1,36,1,32,1,36,1,32,1,36,1,32,2,31,1,28,1,32,1,31,1,28,1,0,15,27,1,17,1,12,1,28,1,31,1,32,2,36,1,32,1,36,1,32,1,31,2,28,1,18,1,25,1,26,1,0,15,1,1,17,1,12,1,28,2,31,3,32,1,31,1,32,1,31,1,28,2,9,1,1,1,7,1,0,15,1,1,9,2,28,1,31,3,32,1,31,1,32,1,31,3,28,1,24,1,25,1,9,1,0,15,28,1,32,2,28,1,31,1,32,2,31,1,32,1,36,1,32,2,36,1,28,1,32,2,30,1,0,15,26,1,17,1,12,1,2,1,10,1,28,7,9,1,2,1,24,1,17,1,1,1,0,16,1,2,2,1,9,1,28,7,9,1,2,1,0,21,3,1,9,1,28,7,10,1,3,1,26,1,9,1,0,16,30,1,39,1,37,1,28,1,31,3,32,1,36,1,32,1,36,1,32,1,36,1,28,1,34,1,39,1,30,1,0,16,9,2,2,1,10,2,9,1,10,1,9,2,10,2,9,1,2,1,9,2,0,19,2,1,9,6,10,1,11,1,9,1,2,1,0,21,2,1,9,1,11,2,10,3,9,3,3,1,0,19,9,2,2,1,10,2,9,1,10,1,9,2,10,2,9,1,2,1,9,2,0,19,2,1,9,1,4,2,2,3,4,2,9,1,2,1,0,21,2,1,9,1,4,2,2,1,3,2,11,2,9,1,2,1,0,21,2,1,1,1,4,2,3,3,4,2,9,1,2,1,0,21,2,1,9,1,4,2,2,3,4,2,9,1,2,1,0,21,2,1,9,1,11,2,2,1,0,1,2,1,10,1,4,1,9,1,2,1,0,21,2,1,9,3,11,1,2,1,9,1,4,1,11,1,2,1,0,22,2,1,3,1,4,2,9,1,2,1,4,1,9,1,4,1,9,1,2,1,0,21,2,1,9,1,11,2,2,1,0,1,2,1,10,1,4,1,9,1,2,1,0,21,2,1,9,1,11,1,10,1,3,1,0,1,2,1,10,1,4,1,9,1,2,1,0,22,2,1,23,2,9,1,2,1,23,1,9,2,2,1,0,23,3,1,9,2,10,1,2,1,7,1,23,2,2,1,0,22,2,1,9,1,11,1,10,1,3,1,0,1,2,1,10,1,4,1,9,1,2,1,0,20,41,1,23,1,7,1,23,1,30,1,2,1,0,1,3,1,23,1,10,1,23,2,22,1,0,21,41,1,30,3,41,1,30,1,23,2,41,1,0,23,2,1,30,2,23,1,41,1,30,3,41,1,0,21,41,1,23,1,7,1,23,1,30,1,2,1,0,1,3,1,23,1,10,1,23,2,22,1,0,20,41,2,7,2,41,1,0,1,41,2,7,3,0,22,41,1,30,3,41,1,0,31,41,1,30,3,41,1,0,22,41,2,7,2,41,1,0,1,41,2,7,3,0,55,41,3,0,33,41,3,0,44]},"npc_grandma":{"w":128,"h":128,"pal":["#a297a1","#655768","#584b5b","#666162","#c4baba","#e8c7ba","#cbc4c3","#a19c99","#978a95","#eedfdb","#e6dcda","#927c87","#e98f73","#e9a993","#fdc5a3","#a16668","#fec397","#febb93","#2e314e","#d47363","#632b37","#291d2c","#553246","#352737","#42283b","#1d1122","#251929","#872e4c","#43474a","#fcd7c7","#384643","#667663","#839979","#73836d","#36433e","#8d9d7d","#7d9776","#241b43","#34404a","#22193a","#374067","#2c3156","#0c0010","#363e65","#1d1737","#c6bcc2","#9d939c"],"rle":[0,524,1,1,2,2,1,1,3,3,0,26,2,1,3,1,4,1,2,1,3,2,0,26,3,2,2,2,3,2,0,56,3,1,5,1,6,1,7,1,8,1,9,1,5,1,7,1,10,1,0,23,9,1,8,1,7,1,6,1,5,1,9,1,5,1,7,1,5,1,9,1,0,22,9,1,5,1,7,1,5,2,9,1,5,2,10,1,1,1,0,53,2,1,11,1,5,2,6,1,8,1,5,1,7,2,6,1,3,1,0,22,10,1,11,1,5,2,1,1,8,1,6,2,11,1,5,1,2,1,0,21,5,1,10,1,5,1,7,1,8,1,4,1,5,2,10,1,5,1,0,23,1,1,2,2,1,1,3,3,0,22,3,1,8,1,10,1,7,1,5,1,9,1,4,1,9,1,7,2,10,1,1,1,2,1,0,20,1,1,11,1,7,1,5,1,9,1,4,1,12,1,8,1,5,1,7,1,10,1,8,1,0,20,8,1,10,1,5,2,9,1,4,2,9,1,5,2,11,1,5,1,0,21,3,1,5,1,6,1,7,1,8,1,9,1,5,1,7,1,10,1,0,21,3,1,9,1,5,1,1,1,4,2,13,1,14,1,4,1,9,1,5,2,2,1,0,20,1,1,5,1,7,1,8,1,4,1,13,2,4,1,8,1,7,1,5,2,0,20,8,1,7,2,9,1,4,1,13,1,15,1,4,1,9,1,5,3,0,20,2,1,11,1,5,2,6,1,8,1,5,1,7,2,6,1,3,1,0,20,2,1,9,1,16,1,13,1,8,1,17,1,18,2,13,1,4,1,16,1,8,1,2,1,0,20,2,1,5,1,13,1,14,1,13,1,17,1,18,1,13,1,14,1,13,1,4,1,5,1,0,20,4,2,13,1,14,1,13,1,14,1,18,1,13,1,14,2,7,1,2,1,0,19,3,1,8,1,10,1,7,1,5,1,9,1,4,1,9,1,7,2,10,1,1,1,2,1,0,19,19,1,6,1,20,1,21,1,22,1,17,2,14,1,22,1,23,1,14,1,18,1,24,1,0,20,24,1,4,1,13,1,25,2,18,2,17,1,25,1,14,1,4,1,24,1,0,20,21,1,4,1,14,1,25,1,17,2,14,1,18,1,23,1,13,1,4,1,23,1,0,19,3,1,9,1,5,1,1,1,4,2,13,1,14,1,4,1,9,1,5,2,2,1,0,19,22,1,18,1,4,1,10,1,23,1,17,2,18,1,21,1,10,1,16,1,18,1,24,1,0,20,24,1,13,1,4,1,10,1,21,1,18,1,17,1,18,1,10,1,4,1,13,1,24,1,0,20,24,1,14,1,16,1,10,1,21,1,17,1,14,1,21,1,10,1,16,1,13,1,24,1,0,19,2,1,9,1,16,1,13,1,8,1,17,1,18,2,13,1,4,1,16,1,8,1,2,1,0,20,26,1,15,2,18,2,17,2,18,1,13,1,15,1,24,1,0,22,22,1,15,1,18,2,17,2,18,2,17,1,24,1,0,22,24,1,18,3,17,2,18,2,15,1,13,1,0,20,19,1,6,1,20,1,21,1,22,1,17,2,14,1,22,1,23,1,14,1,18,1,24,1,0,21,22,1,18,1,14,2,13,1,17,1,18,1,14,1,27,1,0,24,21,1,18,2,13,1,17,3,24,1,0,24,21,1,17,2,15,2,14,2,21,1,0,21,22,1,18,1,4,1,10,1,23,1,17,2,18,1,21,1,10,1,16,1,18,1,24,1,0,22,24,1,20,1,15,1,18,2,20,1,24,1,0,25,19,1,28,1,18,2,17,2,23,1,24,1,0,24,24,1,28,1,18,1,14,1,18,1,15,1,23,1,24,1,0,22,26,1,15,2,18,2,17,2,18,1,13,1,15,1,24,1,0,22,3,1,6,1,16,1,28,1,23,2,16,1,15,1,29,1,23,1,0,22,23,1,14,1,30,1,21,2,23,2,30,1,14,1,23,1,0,22,4,1,30,1,10,1,21,2,23,2,10,1,6,1,23,1,0,22,22,1,18,1,14,2,13,1,17,1,18,1,14,1,27,1,0,22,29,1,4,1,10,2,16,1,13,1,16,1,10,2,4,1,31,1,29,1,0,20,23,1,32,1,8,1,6,2,14,2,30,2,14,1,4,1,23,1,0,20,23,1,32,1,14,1,6,1,30,1,13,2,6,1,30,1,14,1,4,1,23,1,0,22,24,1,20,1,15,1,18,2,20,1,24,1,0,23,29,1,33,1,4,1,30,1,10,1,16,1,30,1,6,1,34,1,8,1,33,1,29,1,0,20,31,1,8,1,33,1,4,1,30,2,16,1,30,1,4,2,8,1,29,1,0,20,31,1,33,2,4,1,30,1,10,1,16,1,6,1,4,1,8,2,29,1,0,21,3,1,6,1,16,1,28,1,23,2,16,1,15,1,29,1,23,1,0,20,29,1,33,4,4,1,14,1,32,1,4,1,33,1,8,2,33,1,19,1,0,18,31,1,33,1,32,1,33,3,14,1,29,1,32,1,8,1,33,1,32,1,33,1,35,1,0,18,31,1,33,1,32,1,33,2,4,1,14,1,4,3,33,1,32,1,33,1,35,1,0,19,29,1,4,1,10,2,16,1,13,1,16,1,10,2,4,1,31,1,29,1,0,19,29,1,8,1,4,1,33,3,4,1,33,3,8,1,32,1,33,1,31,1,0,18,31,1,33,1,35,1,33,4,4,1,33,3,31,1,33,1,29,1,0,18,31,1,33,1,31,1,33,4,4,1,36,1,33,2,31,1,32,1,31,1,0,19,29,1,33,1,4,1,30,1,10,1,16,1,30,1,6,1,34,1,8,1,33,1,29,1,0,19,29,1,36,1,4,1,37,2,33,1,32,1,33,2,8,1,31,2,36,1,23,1,0,18,29,1,32,1,31,1,32,1,33,2,21,1,32,1,36,2,33,1,35,1,4,1,14,1,0,18,29,1,33,1,31,1,8,1,33,2,24,1,4,1,33,3,35,1,34,1,29,1,0,18,29,1,33,4,4,1,14,1,32,1,4,1,33,1,8,2,33,1,19,1,0,17,24,1,17,2,31,1,8,1,37,2,4,1,37,1,36,1,32,2,31,1,15,1,24,1,0,17,24,1,18,1,17,1,4,1,34,1,33,2,34,1,4,1,36,2,32,1,23,1,18,1,17,1,24,1,0,16,24,1,14,1,18,1,23,1,32,1,36,1,37,1,24,1,4,1,33,1,8,1,32,1,35,1,13,1,18,1,24,1,0,17,29,1,8,1,4,1,33,3,4,1,33,3,8,1,32,1,33,1,31,1,0,17,22,1,18,1,13,1,22,1,33,1,36,1,37,1,33,2,37,1,33,2,23,1,13,1,24,1,0,17,22,1,17,1,15,1,35,1,8,1,33,2,37,1,4,1,37,2,8,1,21,1,18,1,17,1,27,1,0,16,27,1,18,1,16,1,23,1,33,4,31,1,33,2,8,1,31,1,28,1,17,1,27,1,0,17,29,1,36,1,4,1,37,2,33,1,32,1,33,2,8,1,31,2,36,1,23,1,0,18,22,1,27,1,22,1,33,3,29,1,32,1,33,2,4,1,22,1,24,1,27,1,0,18,24,1,38,1,4,1,32,1,36,2,4,1,19,1,32,1,37,1,4,1,39,1,28,1,24,1,0,18,27,1,24,1,19,1,4,1,33,2,31,1,19,1,32,1,33,1,32,1,29,1,23,1,22,1,0,17,24,1,17,2,31,1,8,1,37,2,4,1,37,1,36,1,32,2,31,1,15,1,24,1,0,20,40,1,31,1,22,1,19,2,41,1,19,1,31,1,19,2,0,21,40,1,19,2,31,2,42,1,19,3,31,1,19,1,43,1,0,21,40,1,19,4,42,1,39,1,19,3,43,1,0,18,22,1,18,1,13,1,22,1,33,1,36,1,37,1,33,2,37,1,33,2,23,1,13,1,24,1,0,19,43,1,42,1,44,1,19,1,44,2,41,2,44,2,19,1,43,1,0,20,19,1,44,1,41,1,44,1,41,1,42,1,19,1,44,1,41,1,42,1,19,2,0,20,43,1,19,1,44,3,42,2,41,1,44,2,19,2,0,20,43,1,42,1,44,1,19,1,44,2,41,2,44,2,19,1,43,1,0,20,38,1,44,2,19,1,44,3,41,1,42,1,41,2,38,1,0,20,44,1,41,2,44,1,19,2,42,2,41,1,19,1,44,2,43,1,0,19,43,1,19,1,42,1,41,1,19,1,42,1,41,1,42,1,41,1,44,3,0,20,38,1,44,2,19,1,44,3,41,1,42,1,41,2,38,1,0,20,40,1,19,1,44,1,42,1,44,4,19,1,41,1,19,1,38,1,0,20,19,2,40,2,19,2,44,1,42,1,44,1,42,1,19,2,43,1,0,19,40,1,19,1,42,1,41,1,42,1,19,3,40,2,19,2,0,20,40,1,19,1,44,1,42,1,44,4,19,1,41,1,19,1,38,1,0,20,43,1,19,1,38,1,42,1,41,1,44,1,41,1,44,1,19,1,45,1,19,1,43,1,0,21,27,1,4,1,3,1,40,1,43,2,38,1,40,2,38,1,43,1,0,20,43,1,19,1,45,2,42,1,40,1,27,1,40,1,24,1,4,1,22,1,43,1,0,20,43,1,19,1,38,1,42,1,41,1,44,1,41,1,44,1,19,1,45,1,19,1,43,1,0,21,43,1,4,1,25,1,24,1,43,1,26,1,40,2,26,1,0,23,27,1,24,1,23,1,27,1,0,2,43,1,27,1,26,2,0,22,27,1,22,1,40,2,43,1,0,1,24,1,25,2,27,1,0,22,43,1,4,1,25,1,24,1,43,1,26,1,40,2,26,1,0,24,22,1,26,1,43,1,0,2,26,3,0,24,26,1,27,1,43,1,0,34,43,1,27,1,26,1,0,24,22,1,26,1,43,1,0,2,26,3,0,409,3,1,4,1,2,1,3,2,0,26,3,1,2,2,4,1,3,1,0,27,3,2,4,1,3,2,0,58,2,1,5,5,7,1,2,1,3,1,0,22,7,1,5,2,6,2,5,2,7,1,0,24,5,6,7,2,1,1,0,55,8,2,11,1,10,1,5,2,7,2,5,1,2,1,0,21,3,1,11,2,10,1,6,1,5,3,10,1,2,1,0,22,2,1,46,1,11,1,10,1,5,3,7,1,10,1,3,1,0,26,3,1,4,1,2,1,3,2,0,24,8,2,5,2,11,1,7,2,10,1,5,1,9,1,4,1,0,20,4,1,8,1,46,1,5,1,11,1,5,1,7,1,10,1,7,1,9,1,3,1,0,21,3,1,12,1,46,1,5,1,11,1,7,2,11,1,5,1,47,1,3,1,0,23,2,1,5,5,7,1,2,1,3,1,0,22,2,1,16,2,4,1,8,1,10,2,5,2,8,1,2,1,0,20,2,1,4,3,10,3,5,1,8,1,9,1,2,1,0,21,2,1,4,3,5,1,7,1,10,1,5,2,47,1,4,1,0,22,8,2,11,1,10,1,5,2,7,2,5,1,2,1,0,23,17,1,13,1,8,1,16,1,1,1,5,3,8,1,2,1,0,21,21,1,13,1,8,1,14,1,1,1,5,3,47,1,4,1,0,22,14,1,16,1,8,1,14,1,8,1,5,3,47,1,2,1,0,22,8,2,5,2,11,1,7,2,10,1,5,1,9,1,4,1,0,22,24,1,25,2,36,1,4,1,2,1,4,1,1,1,47,1,2,1,5,1,10,1,0,19,24,1,22,1,25,1,16,1,4,1,2,2,47,2,2,1,8,1,5,1,0,20,22,2,25,1,16,1,4,2,2,1,47,2,2,1,5,1,7,1,0,20,2,1,16,2,4,1,8,1,10,2,5,2,8,1,2,1,0,22,21,1,25,1,10,1,13,1,16,1,4,1,15,1,1,1,47,1,2,1,6,1,4,1,0,19,15,1,22,1,10,1,8,1,16,1,4,1,15,1,4,1,9,1,2,1,5,1,10,1,3,1,0,19,22,1,25,1,10,1,12,1,16,1,4,1,15,1,4,1,47,1,2,1,5,1,11,1,3,1,0,20,17,1,13,1,8,1,16,1,1,1,5,3,8,1,2,1,0,21,22,1,18,1,16,1,18,4,15,1,9,1,2,1,47,1,5,1,2,1,0,18,27,1,14,1,16,1,18,2,14,1,15,1,10,1,9,3,5,1,46,1,3,1,0,18,27,1,18,1,16,1,18,2,14,2,15,1,9,1,2,1,1,1,5,2,3,1,0,20,24,1,25,2,36,1,4,1,2,1,4,1,1,1,47,1,2,1,5,1,10,1,0,20,24,1,13,1,18,2,17,1,20,1,4,1,47,1,9,1,47,1,46,1,8,1,0,19,24,1,17,1,18,4,4,1,1,1,9,3,2,1,0,20,27,1,13,1,18,3,20,1,2,1,9,2,47,1,8,1,1,1,0,21,21,1,25,1,10,1,13,1,16,1,4,1,15,1,1,1,47,1,2,1,6,1,4,1,0,20,27,1,18,1,15,1,18,1,14,1,20,1,2,1,0,2,3,2,0,21,18,1,17,2,13,1,20,1,2,1,0,2,3,2,0,21,26,1,14,1,18,3,20,1,4,1,0,2,3,2,0,21,22,1,18,1,16,1,18,4,15,1,9,1,2,1,47,1,5,1,2,1,0,21,27,1,28,1,16,2,14,2,0,25,22,1,23,1,16,2,14,2,0,26,27,1,28,1,16,2,14,2,0,26,24,1,13,1,18,2,17,1,20,1,4,1,47,1,9,1,47,1,46,1,8,1,0,22,24,1,14,1,30,1,6,1,14,1,23,1,0,25,10,1,30,1,10,2,14,1,19,1,0,26,24,1,14,1,10,1,30,1,4,1,23,1,0,25,27,1,18,1,15,1,18,1,14,1,20,1,2,1,0,2,3,2,0,22,30,2,6,1,4,1,32,1,8,1,19,1,0,24,6,1,10,2,4,1,33,2,31,1,0,25,30,2,6,1,4,1,33,1,4,1,31,1,0,26,27,1,28,1,16,2,14,2,0,25,14,1,6,1,16,1,32,1,33,1,32,1,36,1,35,1,0,23,14,1,6,1,16,1,32,1,37,3,29,1,0,24,14,1,30,1,16,1,32,1,33,1,37,1,33,1,35,1,0,27,24,1,14,1,30,1,6,1,14,1,23,1,0,24,14,1,4,1,32,1,33,2,31,1,33,1,35,1,0,23,14,1,32,2,37,4,31,1,0,24,14,1,4,1,32,1,33,2,4,1,37,1,33,1,23,1,0,25,30,2,6,1,4,1,32,1,8,1,19,1,0,23,24,1,32,1,33,3,32,1,35,1,33,1,31,1,0,23,31,1,37,1,31,1,37,3,31,1,35,1,0,23,23,1,32,1,37,1,33,1,37,2,35,1,32,1,37,2,31,1,0,23,14,1,6,1,16,1,32,1,33,1,32,1,36,1,35,1,0,23,23,1,32,1,33,3,32,1,33,2,31,1,0,23,21,1,22,1,33,2,34,1,32,1,4,1,32,1,29,1,0,21,23,1,4,1,31,1,37,4,4,2,37,1,33,1,37,1,23,1,0,22,14,1,4,1,32,1,33,2,31,1,33,1,35,1,0,23,27,1,32,1,24,1,33,2,4,2,36,1,4,1,23,1,0,21,27,1,18,2,32,2,37,1,4,3,31,1,0,21,20,1,4,1,31,1,24,1,37,3,4,2,31,1,37,1,34,1,24,1,0,21,24,1,32,1,33,3,32,1,35,1,33,1,31,1,0,23,27,1,31,1,37,2,33,1,17,2,14,1,23,1,31,1,0,21,27,1,18,1,20,1,29,1,31,1,4,4,35,1,0,21,20,2,22,1,37,3,4,4,18,1,17,2,27,1,0,20,23,1,32,1,33,3,32,1,33,2,31,1,0,23,43,1,19,1,32,3,23,1,15,2,23,1,19,1,0,22,24,1,23,1,32,1,4,4,19,1,45,1,0,21,27,2,19,1,4,1,37,1,39,1,32,1,4,1,22,1,19,1,23,1,17,1,27,1,0,21,27,1,32,1,24,1,33,2,4,2,36,1,4,1,23,1,0,22,43,1,38,1,42,1,19,5,42,1,45,1,0,22,19,1,44,1,41,5,44,1,19,1,43,1,0,22,44,1,41,1,44,1,41,2,19,2,42,1,38,1,22,1,0,22,27,1,31,1,37,2,33,1,17,2,14,1,23,1,31,1,0,22,19,1,41,3,42,1,41,1,44,1,42,3,43,1,0,20,38,1,44,2,42,1,41,1,42,1,41,1,44,1,41,1,42,1,38,1,0,21,22,1,44,1,42,1,44,3,42,4,40,1,0,22,43,1,19,1,32,3,23,1,15,2,23,1,19,1,0,22,44,2,41,2,42,1,44,2,41,2,42,1,45,1,0,20,38,1,44,2,42,1,41,1,42,1,41,1,44,3,19,1,26,1,0,20,40,1,44,1,42,1,44,4,42,2,19,1,40,1,0,22,44,2,41,2,42,1,44,2,41,2,42,1,45,1,0,21,44,1,42,1,41,1,44,3,41,1,19,1,41,1,42,1,38,1,0,19,43,1,45,1,41,1,42,1,41,1,44,1,41,1,42,1,44,2,19,2,43,1,0,20,45,1,42,1,44,6,42,1,45,1,40,1,0,22,44,1,42,1,41,1,44,3,41,1,19,1,41,1,42,1,38,1,0,21,43,1,40,1,38,1,40,1,45,1,40,3,45,2,0,20,3,1,24,2,38,1,45,3,40,1,38,1,40,1,19,1,25,1,43,1,0,19,26,1,40,2,45,2,44,1,45,1,44,1,45,1,40,1,24,1,25,1,22,1,0,21,43,1,40,1,38,1,40,1,45,1,40,3,45,2,0,26,26,1,4,1,16,1,27,1,0,22,27,1,25,1,24,1,26,1,0,5,26,1,25,2,43,1,0,19,23,3,22,1,0,4,22,1,23,2,22,1,0,26,26,1,4,1,16,1,27,1,0,26,26,1,27,1,23,1,25,2,26,1,0,23,26,2,0,5,26,1,23,2,43,1,0,20,22,1,26,1,25,1,43,1,0,4,22,3,0,25,26,1,27,1,23,1,25,2,26,1,0,26,43,1,27,1,26,2,43,2,0,30,43,1,26,2,0,23,43,1,0,33,43,1,27,1,26,2,43,2,0,412,3,2,2,1,4,1,3,1,0,28,3,1,4,1,2,2,3,1,0,27,3,2,4,1,3,2,0,56,3,1,2,1,7,1,5,5,2,1,0,25,7,1,5,2,6,2,5,2,7,1,0,23,1,1,7,2,5,6,0,54,2,1,5,1,7,2,5,2,10,1,11,1,8,2,0,23,2,1,10,1,5,3,6,1,10,1,11,2,3,1,0,22,3,1,10,1,7,1,5,3,10,1,11,1,46,1,2,1,0,23,3,2,2,1,4,1,3,1,0,24,4,1,9,1,5,1,10,1,7,2,11,1,5,2,8,2,0,22,3,1,9,1,7,1,10,1,7,1,5,1,11,1,5,1,46,1,8,1,4,1,0,21,3,1,47,1,5,1,11,1,7,2,11,1,5,1,46,1,12,1,3,1,0,21,3,1,2,1,7,1,5,5,2,1,0,22,2,1,8,1,5,2,10,2,8,1,4,1,16,2,2,1,0,22,2,1,9,1,8,1,5,1,10,3,4,3,2,1,0,21,4,1,47,1,5,2,10,1,7,1,5,1,4,3,2,1,0,21,2,1,5,1,7,2,5,2,10,1,11,1,8,2,0,21,2,1,8,1,5,3,1,1,16,1,8,1,13,1,17,1,0,23,4,1,47,1,5,3,1,1,14,1,8,1,13,1,21,1,0,22,2,1,47,1,5,3,8,1,14,1,8,1,16,1,14,1,0,21,4,1,9,1,5,1,10,1,7,2,11,1,5,2,8,2,0,19,10,1,5,1,2,1,47,1,1,1,4,1,2,1,4,1,36,1,25,2,24,1,0,21,5,1,8,1,2,1,47,2,2,2,4,1,16,1,25,1,22,1,24,1,0,20,7,1,5,1,2,1,47,2,2,1,4,2,16,1,25,1,22,2,0,21,2,1,8,1,5,2,10,2,8,1,4,1,16,2,2,1,0,19,4,1,6,1,2,1,47,1,1,1,15,1,4,1,16,1,13,1,10,1,25,1,21,1,0,20,3,1,10,1,5,1,2,1,9,1,4,1,15,1,4,1,16,1,8,1,10,1,22,1,15,1,0,19,3,1,11,1,5,1,2,1,47,1,4,1,15,1,4,1,16,1,12,1,10,1,25,1,22,1,0,21,2,1,8,1,5,3,1,1,16,1,8,1,13,1,17,1,0,20,2,1,5,1,47,1,2,1,9,1,15,1,18,4,16,1,18,1,22,1,0,19,3,1,46,1,5,1,9,3,10,1,15,1,14,1,18,2,16,1,14,1,27,1,0,18,3,1,5,2,1,1,2,1,9,1,15,1,14,2,18,2,16,1,18,1,27,1,0,18,10,1,5,1,2,1,47,1,1,1,4,1,2,1,4,1,36,1,25,2,24,1,0,20,8,1,46,1,47,1,9,1,47,1,4,1,20,1,17,1,18,2,13,1,24,1,0,21,2,1,9,3,1,1,4,1,18,4,17,1,24,1,0,20,1,1,8,1,47,1,9,2,2,1,20,1,18,3,13,1,27,1,0,19,4,1,6,1,2,1,47,1,1,1,15,1,4,1,16,1,13,1,10,1,25,1,21,1,0,21,3,2,0,2,2,1,20,1,14,1,18,1,15,1,18,1,27,1,0,22,3,2,0,2,2,1,20,1,13,1,17,2,18,1,0,22,3,2,0,2,4,1,20,1,18,3,14,1,26,1,0,19,2,1,5,1,47,1,2,1,9,1,15,1,18,4,16,1,18,1,22,1,0,24,14,2,16,2,28,1,27,1,0,27,14,2,16,2,23,1,22,1,0,26,14,2,16,2,28,1,27,1,0,20,8,1,46,1,47,1,9,1,47,1,4,1,20,1,17,1,18,2,13,1,24,1,0,24,23,1,14,1,6,1,30,1,14,1,24,1,0,27,19,1,14,1,10,2,30,1,10,1,0,26,23,1,4,1,30,1,10,1,14,1,24,1,0,22,3,2,0,2,2,1,20,1,14,1,18,1,15,1,18,1,27,1,0,24,19,1,8,1,32,1,4,1,6,1,30,2,0,26,31,1,33,2,4,1,10,2,6,1,0,25,31,1,4,1,33,1,4,1,6,1,30,2,0,25,14,2,16,2,28,1,27,1,0,25,35,1,36,1,32,1,33,1,32,1,16,1,6,1,14,1,0,25,29,1,37,3,32,1,16,1,6,1,14,1,0,24,35,1,33,1,37,1,33,1,32,1,16,1,30,1,14,1,0,23,23,1,14,1,6,1,30,1,14,1,24,1,0,26,35,1,33,1,31,1,33,2,32,1,4,1,14,1,0,25,31,1,37,4,32,2,14,1,0,23,23,1,33,1,37,1,4,1,33,2,32,1,4,1,14,1,0,23,19,1,8,1,32,1,4,1,6,1,30,2,0,25,31,1,33,1,35,1,32,1,33,3,32,1,24,1,0,24,35,1,31,1,37,3,31,1,37,1,31,1,0,22,31,1,37,2,32,1,35,1,37,2,33,1,37,1,32,1,23,1,0,22,35,1,36,1,32,1,33,1,32,1,16,1,6,1,14,1,0,24,31,1,33,2,32,1,33,3,32,1,23,1,0,23,29,1,32,1,4,1,32,1,34,1,33,2,22,1,21,1,0,21,23,1,37,1,33,1,37,1,4,2,37,4,31,1,4,1,23,1,0,21,35,1,33,1,31,1,33,2,32,1,4,1,14,1,0,23,23,1,4,1,36,1,4,2,33,2,24,1,32,1,27,1,0,23,31,1,4,3,37,1,32,2,18,2,27,1,0,20,24,1,34,1,37,1,31,1,4,2,37,3,24,1,31,1,4,1,20,1,0,21,31,1,33,1,35,1,32,1,33,3,32,1,24,1,0,22,31,1,23,1,14,1,17,2,33,1,37,2,31,1,27,1,0,23,35,1,4,4,31,1,29,1,20,1,18,1,27,1,0,19,27,1,17,2,18,1,4,4,37,3,22,1,20,2,0,21,31,1,33,2,32,1,33,3,32,1,23,1,0,22,19,1,23,1,15,2,23,1,32,3,19,1,43,1,0,23,45,1,19,1,4,4,32,1,23,1,24,1,0,21,27,1,17,1,23,1,19,1,22,1,4,1,32,1,39,1,37,1,4,1,19,1,27,2,0,20,23,1,4,1,36,1,4,2,33,2,24,1,32,1,27,1,0,22,45,1,42,1,19,5,42,1,38,1,43,1,0,22,43,1,19,1,44,1,41,5,44,1,19,1,0,22,22,1,38,1,42,1,19,2,41,2,44,1,41,1,44,1,0,22,31,1,23,1,14,1,17,2,33,1,37,2,31,1,27,1,0,21,43,1,42,3,44,1,41,1,42,1,41,3,19,1,0,22,38,1,42,1,41,1,44,1,41,1,42,1,41,1,42,1,44,2,38,1,0,21,40,1,42,4,44,3,42,1,44,1,22,1,0,21,19,1,23,1,15,2,23,1,32,3,19,1,43,1,0,21,45,1,42,1,41,2,44,2,42,1,41,2,44,2,0,21,26,1,19,1,44,3,41,1,42,1,41,1,42,1,44,2,38,1,0,21,40,1,19,1,42,2,44,4,42,1,44,1,40,1,0,20,45,1,42,1,41,2,44,2,42,1,41,2,44,2,0,21,38,1,42,1,41,1,19,1,41,1,44,3,41,1,42,1,44,1,0,21,43,1,19,2,44,2,42,1,41,1,44,1,41,1,42,1,41,1,45,1,43,1,0,20,40,1,45,1,42,1,44,6,42,1,45,1,0,20,38,1,42,1,41,1,19,1,41,1,44,3,41,1,42,1,44,1,0,22,45,2,40,3,45,1,40,1,38,1,40,1,43,1,0,21,43,1,25,1,19,1,40,1,38,1,40,1,45,3,38,1,24,2,3,1,0,19,22,1,25,1,24,1,40,1,45,1,44,1,45,1,44,1,45,2,40,2,26,1,0,20,45,2,40,3,45,1,40,1,38,1,40,1,43,1,0,24,27,1,16,1,4,1,26,1,0,25,43,1,25,2,26,1,0,5,26,1,24,1,25,1,27,1,0,20,22,1,23,2,22,1,0,4,22,1,23,3,0,22,27,1,16,1,4,1,26,1,0,28,26,1,25,2,23,1,27,1,26,1,0,24,43,1,23,2,26,1,0,5,26,2,0,22,22,3,0,4,43,1,25,1,26,1,22,1,0,22,26,1,25,2,23,1,27,1,26,1,0,26,43,2,26,2,27,1,43,1,0,25,26,2,43,1,0,37,43,1,0,24,43,2,26,2,27,1,43,1,0,537,3,2,2,1,3,1,0,29,3,1,2,3,0,28,4,1,8,1,4,1,3,1,0,58,7,1,5,2,9,1,5,1,7,1,5,1,0,25,7,2,5,1,47,1,5,2,7,1,10,1,0,24,8,1,5,2,9,1,5,2,7,1,46,1,0,55,5,1,11,1,5,5,11,1,5,1,0,23,3,1,11,1,5,6,10,1,2,1,0,22,2,1,10,1,5,6,11,1,2,1,0,24,3,2,2,1,3,1,0,25,2,1,7,1,11,1,5,5,10,1,5,1,4,1,0,22,4,1,11,1,5,5,11,1,10,1,3,1,0,22,5,1,11,1,5,5,11,1,10,1,4,1,0,23,7,1,5,2,9,1,5,1,7,1,5,1,0,23,5,2,7,1,5,4,11,1,5,3,0,21,2,1,5,2,10,1,11,1,5,2,10,2,5,2,3,1,0,20,2,1,5,2,11,2,5,2,10,1,11,1,5,2,2,1,0,21,5,1,11,1,5,5,11,1,5,1,0,22,9,1,5,2,7,1,2,3,5,3,1,1,0,21,2,1,5,3,2,2,4,1,8,1,5,3,2,1,0,20,2,1,5,3,2,3,1,1,5,3,3,1,0,20,2,1,7,1,11,1,5,5,10,1,5,1,4,1,0,21,8,1,5,2,46,1,11,2,10,1,5,3,8,1,0,21,2,1,1,1,5,1,4,1,8,1,11,2,4,1,7,1,5,1,9,1,2,1,0,20,3,1,9,1,5,1,2,1,8,1,11,1,10,1,4,1,7,1,5,1,9,1,4,1,0,20,5,2,7,1,5,4,11,1,5,3,0,21,9,1,1,1,4,1,8,1,5,2,11,1,4,1,1,1,47,1,9,1,0,21,2,1,47,1,4,1,5,3,11,1,5,1,2,1,47,2,3,1,0,20,3,1,9,1,4,1,5,5,4,1,8,1,9,1,3,1,0,20,9,1,5,2,7,1,2,3,5,3,1,1,0,21,1,1,8,1,2,1,47,1,5,1,6,1,5,1,2,1,8,2,9,1,0,22,9,1,2,1,5,2,7,1,5,2,2,1,9,1,2,1,0,22,47,1,2,1,5,2,7,1,5,2,2,1,8,2,0,21,8,1,5,2,46,1,11,2,10,1,5,3,8,1,0,22,2,2,4,1,5,1,1,1,8,1,2,1,9,1,8,1,0,24,2,1,8,1,47,1,5,1,8,1,47,1,4,1,2,1,0,24,2,1,8,2,5,1,1,1,8,1,2,1,12,1,0,22,9,1,1,1,4,1,8,1,5,2,11,1,4,1,1,1,47,1,9,1,0,23,4,1,12,1,9,2,1,1,4,1,16,1,0,25,4,1,2,1,9,2,8,1,4,1,2,1,0,26,2,1,9,2,8,1,4,2,0,23,1,1,8,1,2,1,47,1,5,1,6,1,5,1,2,1,8,2,9,1,0,22,16,1,30,2,2,2,4,1,30,1,6,1,3,1,0,23,4,1,30,1,14,1,2,2,4,1,14,1,10,1,14,1,0,24,10,1,6,1,2,3,14,1,10,1,14,1,0,23,2,2,4,1,5,1,1,1,8,1,2,1,9,1,8,1,0,22,23,1,32,1,8,1,14,1,30,1,6,1,30,1,10,1,33,1,4,1,23,1,0,21,22,1,33,1,14,1,30,1,32,1,30,2,32,1,14,1,34,1,23,1,0,22,19,1,8,1,30,2,6,1,30,1,4,1,14,1,33,1,29,1,0,23,4,1,12,1,9,2,1,1,4,1,16,1,0,23,31,1,33,9,8,1,0,20,29,1,33,5,32,1,33,5,19,1,0,20,29,1,37,2,33,2,32,1,33,1,4,1,33,3,35,1,0,21,16,1,30,2,2,2,4,1,30,1,6,1,3,1,0,22,33,1,4,1,33,7,32,1,8,1,22,1,0,19,29,1,33,1,4,1,33,7,4,1,33,1,29,1,0,19,29,1,33,1,8,1,37,1,33,7,37,1,29,1,0,20,23,1,32,1,8,1,14,1,30,1,6,1,30,1,10,1,33,1,4,1,23,1,0,20,29,1,36,1,31,1,33,7,4,1,33,1,31,1,0,18,23,1,33,2,31,1,33,7,31,1,33,2,31,1,0,17,23,1,37,2,32,1,33,8,37,1,8,1,19,1,0,19,31,1,33,9,8,1,0,20,31,1,4,2,8,1,33,6,31,1,4,1,31,1,0,18,29,1,37,1,31,2,33,7,32,1,33,2,31,1,0,17,4,1,33,1,37,1,35,1,32,1,33,6,32,1,31,1,33,1,31,1,0,19,33,1,4,1,33,7,32,1,8,1,22,1,0,18,24,1,4,1,31,1,32,1,33,7,4,1,35,1,4,1,27,1,0,17,19,1,32,1,31,1,4,1,33,7,32,3,23,1,0,17,24,1,4,1,32,1,35,1,4,1,33,6,32,1,35,1,32,1,21,1,0,18,29,1,36,1,31,1,33,7,4,1,33,1,31,1,0,18,24,1,13,1,31,1,32,1,37,1,33,6,32,1,29,1,20,1,24,1,0,17,24,1,14,1,35,1,4,1,33,7,35,1,13,1,17,1,15,1,22,1,0,16,24,1,14,1,13,1,31,1,33,7,37,1,4,1,13,1,15,1,27,1,0,17,31,1,4,2,8,1,33,6,31,1,4,1,31,1,0,18,24,1,15,1,22,1,4,1,32,1,33,5,34,1,4,1,29,1,15,1,27,1,0,17,24,1,13,1,31,1,32,1,37,1,33,6,31,1,20,1,17,1,15,1,27,1,0,16,22,1,15,1,13,1,31,1,32,1,33,6,32,1,35,1,13,1,15,1,27,1,0,16,24,1,4,1,31,1,32,1,33,7,4,1,35,1,4,1,27,1,0,19,45,1,19,1,31,7,19,1,27,1,0,20,27,1,45,1,19,1,31,7,40,1,24,1,27,1,22,1,0,18,22,1,27,1,40,1,19,2,31,3,19,4,22,1,27,1,0,17,24,1,13,1,31,1,32,1,37,1,33,6,32,1,29,1,20,1,24,1,0,19,38,1,41,1,44,2,41,3,19,3,43,1,0,21,40,1,41,1,44,3,41,2,44,1,41,2,0,23,19,1,41,4,42,1,41,1,44,2,38,1,0,19,24,1,15,1,22,1,4,1,32,1,33,5,34,1,4,1,29,1,15,1,27,1,0,18,43,1,44,4,41,3,44,4,43,1,0,19,43,1,42,1,44,1,19,1,41,2,42,1,44,2,41,2,38,1,0,21,45,1,19,1,41,2,42,1,44,1,41,2,42,1,44,1,19,1,43,1,0,19,43,1,44,4,41,3,44,4,43,1,0,19,43,1,44,1,19,1,44,1,41,3,44,1,41,2,42,1,19,1,43,1,0,19,40,1,19,1,22,1,40,2,4,1,42,1,44,1,41,2,19,1,45,1,0,21,45,1,44,2,41,1,42,1,44,1,19,1,40,3,19,1,45,1,0,19,43,1,44,1,19,1,44,1,41,3,44,1,41,2,42,1,19,1,43,1,0,19,43,1,19,2,41,1,42,1,44,3,41,2,42,1,19,1,43,1,0,19,43,1,40,1,22,1,4,1,22,1,40,1,42,1,41,3,19,1,45,1,0,21,40,1,42,1,41,2,44,2,45,1,25,1,4,1,22,1,27,1,43,1,0,19,43,1,19,2,41,1,42,1,44,3,41,2,42,1,19,1,43,1,0,20,19,1,38,2,45,3,40,2,38,1,19,1,0,23,24,1,25,1,24,1,43,1,38,1,40,1,45,2,19,1,43,1,0,21,43,1,38,2,45,2,38,1,43,1,23,1,24,2,0,22,19,1,38,2,45,3,40,2,38,1,19,1,0,23,27,1,24,1,3,1,26,1,0,1,27,1,24,2,26,1,0,23,43,1,27,2,0,2,26,1,25,1,23,1,43,1,0,23,43,1,22,1,23,1,26,1,0,2,43,1,26,1,43,1,0,23,27,1,24,1,3,1,26,1,0,1,27,1,24,2,26,1,0,24,26,1,27,1,0,3,27,1,26,1,0,29,43,1,27,2,43,1,0,24,26,1,27,1,43,1,0,29,26,1,27,1,0,3,27,1,26,1,0,141]}};

  const NPC_PRESETS = {
    amkar_fan: { g: "m", base: "npc_guy_hoodie", hair: "#65392b", top: "#ae2336", coat: "#383449", scarf: "#de2e46", pants: "#26304a", gymTop: "#ae2336", gymPants: "#26304a", acc: { hat: "beanie", hatColor: "#b61e37", pom: "#fff2dd" } },
    zvezda_coach:  { g: "m", base: "npc_guy_sport",     hair: "#5c4940", top: "#49556d", coat: "#49556d", pants: "#343748", acc: { glasses: true } },
    counter_barista: { g: "m", base: "npc_guy_hoodie",    hair: "#4b3324", top: "#3f7a5a", pants: "#34383c", acc: { apron: "#2d4f3d", cap: "#2b2f38" } },
    counter_baker:   { g: "m", base: "npc_guy_sport",     hair: "#773f26", top: "#efe4cc", pants: "#494342", acc: { apron: "#f7f1e3", hat: "chef" } },
    counter_florist: { g: "f", base: "npc_girl_ponytail", hair: "#8d4528", top: "#679081", pants: "#3d495b", acc: { apron: "#d8ead9", bow: "#ff88aa" } },
    counter_cashier: { g: "f", base: "npc_girl_long",     hair: "#55351f", top: "#c43442", pants: "#302b38", acc: { apron: "#9e1f2d", cap: "#c43442" } },

    // Уникальные жители (27 отдельных пресетов без повторов на карте!)
    alina:           { g: "f", base: "npc_girl_long",     nativeSummer: false, hair: "#b86b35", top: "#e8849a", coat: "#4c6d8a", scarf: "#ffe6b3", pants: "#385682", gymTop: "#ff6b9d", gymPants: "#262b38", acc: { hat: "beret", hatColor: "#a83856", apron: "#f5ead6" } },
    artem:           { g: "m", base: "npc_guy_sport",     nativeSummer: false, hair: "#4a2e20", top: "#2b8a6b", coat: "#24594a", scarf: "#e8983c", pants: "#2f384a", gymTop: "#2b8a6b", gymPants: "#242836", acc: { hat: "headband", hatColor: "#ffd166" } },
    vika:            { g: "f", base: "npc_girl_ponytail", nativeSummer: true,  hair: "#e5a84b", top: "#72b385", coat: "#9c4654", scarf: "#fff2d6", pants: "#383e4f", gymTop: "#38b89a", gymPants: "#252936", acc: { hat: "headband", hatColor: "#ff7aa2" } },
    gym_guy:         { g: "m", base: "npc_guy_sport",     nativeSummer: false, hair: "#2b1d17", top: "#e0642b", coat: "#3b4c6e", scarf: "#c7d4e8", pants: "#2d303d", gymTop: "#e3641e", gymPants: "#232633", acc: { headphones: "#2d3548", headphonePad: "#ff9b42" } },
    katya:           { g: "f", base: "npc_girl_long",     nativeSummer: false, hair: "#8a3e28", top: "#8c61bd", coat: "#c98b44", scarf: "#f5e9d3", pants: "#384763", gymTop: "#9b6be0", gymPants: "#2a2e3d", acc: { glasses: true, backpack: "#5b417a" } },
    max:             { g: "m", base: "npc_guy_hoodie",    nativeSummer: false, hair: "#a67549", top: "#4278b8", coat: "#573d2e", scarf: "#e8b856", pants: "#3d4460", gymTop: "#3f87d9", gymPants: "#222633", acc: { hat: "cap", hatColor: "#2e4e82", backpack: "#3c5470" } },
    olya:            { g: "f", base: "npc_girl_ponytail", nativeSummer: false, hair: "#422b23", top: "#5ca88a", coat: "#476e54", scarf: "#ffd4dc", pants: "#384559", gymTop: "#f0a63b", gymPants: "#2c3140", acc: { apron: "#fff2df", bow: "#ff88a8" } },
    ilya:            { g: "m", base: "npc_guy_hoodie",    nativeSummer: false, hair: "#5c402c", top: "#5c6c8a", coat: "#2c3d59", scarf: "#c9444e", pants: "#2d313d", gymTop: "#5a6b8a", gymPants: "#252836", acc: { headphones: "#303442", headphonePad: "#70b8ff" } },
    polina:          { g: "f", base: "npc_girl_long",     nativeSummer: false, hair: "#d49b4b", top: "#3898d4", coat: "#3b7ca8", scarf: "#f7f3eb", pants: "#2a354d", gymTop: "#3aa6eb", gymPants: "#252d3e", acc: { hat: "headband", hatColor: "#ff6b6b" } },
    egor:            { g: "m", base: "npc_guy_sport",     nativeSummer: false, hair: "#3b2820", top: "#b54348", coat: "#8f343c", scarf: "#f0e2c2", pants: "#333945", gymTop: "#d9454f", gymPants: "#222530", acc: { hat: "beanie", hatColor: "#2f3e52", alwaysScarf: true } },
    sonya:           { g: "f", base: "npc_girl_long",     nativeSummer: false, hair: "#593425", top: "#e0725c", coat: "#d96d62", scarf: "#ffe6a3", pants: "#2c3240", gymTop: "#ff8566", gymPants: "#252936", acc: { hat: "beanie", hatColor: "#5aa0d4", pom: "#fff5e0" } },
    sasha:           { g: "m", base: "npc_guy_hoodie",    nativeSummer: false, hair: "#b8894d", top: "#5c8c4a", coat: "#5a7542", scarf: "#dce8f5", pants: "#3b4559", gymTop: "#63b848", gymPants: "#242834", acc: { hat: "beanie", hatColor: "#d99d3b", backpack: "#6e4b30" } },
    mama:            { g: "f", base: "npc_grandma",       nativeSummer: false, hair: "#784e35", top: "#b55b6c", coat: "#784050", scarf: "#f5dfb5", pants: "#2e3552", gymTop: "#b55b6c", gymPants: "#2e3552", acc: { glasses: true, alwaysScarf: true } },
    babushka:        { g: "f", base: "npc_grandma",       nativeSummer: true,  hair: null,      top: "#82997b", coat: "#58705e", scarf: "#d9756c", pants: "#363f65", gymTop: "#82997b", gymPants: "#363f65", acc: { glasses: true } },
    ded:             { g: "m", base: "npc_grandpa",       nativeSummer: true,  hair: null,      top: "#755629", coat: "#54493a", scarf: "#963b3b", pants: "#3a3d47", gymTop: "#755629", gymPants: "#3a3d47" },

    // Дополнительные уникальные пресеты для каждого жителя на карте
    babushka_galina: { g: "f", base: "npc_grandma",       nativeSummer: false, hair: "#c2c7d1", top: "#7c5878", coat: "#684866", scarf: "#f2c6c2", pants: "#343b57", gymTop: "#7c5878", gymPants: "#343b57", acc: { hat: "beanie", hatColor: "#9c4d6b", pom: "#f7e6ea" } },
    babushka_nina:   { g: "f", base: "npc_grandma",       nativeSummer: false, hair: "#d1d5de", top: "#4f8c73", coat: "#457561", scarf: "#f5cf8e", pants: "#354059", gymTop: "#4f8c73", gymPants: "#354059", acc: { glasses: true, hat: "beret", hatColor: "#b85c6b", alwaysScarf: true } },
    ded_nikolay:     { g: "m", base: "npc_grandpa",       nativeSummer: false, hair: null,      top: "#5c6648", coat: "#49543c", scarf: "#a63d40", pants: "#333742", gymTop: "#5c6648", gymPants: "#333742", acc: { beard: "#dfe4ec", alwaysScarf: true } },
    ded_petr:        { g: "m", base: "npc_grandpa",       nativeSummer: false, hair: null,      top: "#4e5c78", coat: "#3f4c66", scarf: "#d99b38", pants: "#2e313b", gymTop: "#4e5c78", gymPants: "#2e313b", acc: { glasses: true, beard: "#cdd4e0" } },
    anya_plaza:      { g: "f", base: "npc_girl_long",     nativeSummer: false, hair: "#e0b36b", top: "#a97cc4", coat: "#8c65a8", scarf: "#fff1d1", pants: "#3c4b6e", gymTop: "#b88cd4", gymPants: "#2a2e3d", acc: { hat: "beret", hatColor: "#f0d7a8", bow: "#ff7fa0" } },
    dima_plaza:      { g: "m", base: "npc_guy_hoodie",    nativeSummer: false, hair: "#3d2a20", top: "#388a8c", coat: "#2d6d73", scarf: "#ffd479", pants: "#323847", gymTop: "#388a8c", gymPants: "#252936", acc: { headphones: "#2d3240", headphonePad: "#6ee0d6", backpack: "#b56945" } },
    kirill_magnit:       { g: "m", base: "npc_guy_sport",     nativeSummer: false, hair: "#6b472a", top: "#e3b341", coat: "#b58931", scarf: "#3a4b63", pants: "#2e3b52", gymTop: "#e3b341", gymPants: "#242836", acc: { hat: "cap", hatColor: "#2f4363", glasses: true } },
    lera_bakery:     { g: "f", base: "npc_girl_ponytail", nativeSummer: false, hair: "#6e3e28", top: "#e88a68", coat: "#b56045", scarf: "#fff2d4", pants: "#3d465c", gymTop: "#e88a68", gymPants: "#252936", acc: { apron: "#fff4df", bow: "#e05555" } },
    marina_blvd:     { g: "f", base: "npc_girl_long",     nativeSummer: false, hair: "#472c22", top: "#73a86b", coat: "#5a8a52", scarf: "#ffe6b8", pants: "#384c66", gymTop: "#73a86b", gymPants: "#252936", acc: { hat: "sunhat", hatColor: "#ebd098", ribbon: "#e87898" } },
    ksyusha_arena:  { g: "f", base: "npc_girl_long",     nativeSummer: false, hair: "#2c2233", top: "#cf703a", coat: "#b3582c", scarf: "#f7e8cc", pants: "#2f384a", gymTop: "#cf703a", gymPants: "#252936", acc: { hat: "beret", hatColor: "#753844", glasses: true, alwaysScarf: true } },
    pavel_studio:    { g: "m", base: "npc_guy_hoodie",    nativeSummer: false, hair: "#402a1d", top: "#b88f62", coat: "#8f6b46", scarf: "#384d69", pants: "#303645", gymTop: "#b88f62", gymPants: "#252936", acc: { hat: "beanie", hatColor: "#384d69", glasses: true, alwaysScarf: true } },
    nastya_spring:   { g: "f", base: "npc_girl_ponytail", nativeSummer: false, hair: "#2e2436", top: "#eb7894", coat: "#bd5973", scarf: "#fff2c2", pants: "#385075", gymTop: "#eb7894", gymPants: "#252936", acc: { hat: "headband", hatColor: "#ffe066", bow: "#ff5c8a" } },

    perm_f1:       { g: "f", base: "npc_girl_ponytail", nativeSummer: false, hair: "#593624", top: "#384c73", coat: "#2c3e63", scarf: "#d94558", pants: "#26304a", gymTop: "#384c73", gymPants: "#26304a", acc: { bow: "#e0485e", backpack: "#8f4252" } },
    perm_f2:       { g: "f", base: "npc_girl_long",     nativeSummer: false, hair: "#cfa057", top: "#3e5480", coat: "#31446b", scarf: "#4f8cd4", pants: "#28334d", gymTop: "#3e5480", gymPants: "#28334d", acc: { glasses: true, bow: "#4f8cd4" } },
    perm_m1:       { g: "m", base: "npc_guy_hoodie",    nativeSummer: false, hair: "#422d21", top: "#354869", coat: "#2a3954", scarf: "#3b6eb5", pants: "#252c3d", gymTop: "#354869", gymPants: "#252c3d", acc: { backpack: "#2e5c4a" } },
    perm_m2:       { g: "m", base: "npc_guy_sport",     nativeSummer: false, hair: "#8a5c34", top: "#3b4d70", coat: "#2e3d5c", scarf: "#8a3644", pants: "#242b3b", gymTop: "#3b4d70", gymPants: "#242b3b", acc: { hat: "cap", hatColor: "#2d3e5e" } },
  };
  const NPC_PRESET_KEYS = Object.keys(NPC_PRESETS).filter(k => k !== 'denis' && k !== 'dasha' && k !== 'twix' && k !== 'misha');
  const npcBaseCanvasCache = new Map();
  const npcImageLoadStarted = new Set();
  const npcSheetCache = new Map();

  function rgbToHsv01(r, g, b) {
    const rf = r / 255, gf = g / 255, bf = b / 255;
    const mx = Math.max(rf, gf, bf), mn = Math.min(rf, gf, bf);
    const d = mx - mn;
    let h = 0;
    if (d > 1e-5) {
      if (mx === rf) h = ((gf - bf) / d) % 6;
      else if (mx === gf) h = (bf - rf) / d + 2;
      else h = (rf - gf) / d + 4;
      h *= 60;
      if (h < 0) h += 360;
    }
    const s = mx <= 1e-5 ? 0 : d / mx;
    return [h, s, mx];
  }

  function hsv01ToRgb(h, s, v) {
    const c = v * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = v - c;
    let rf = 0, gf = 0, bf = 0;
    if (h < 60) { rf = c; gf = x; }
    else if (h < 120) { rf = x; gf = c; }
    else if (h < 180) { gf = c; bf = x; }
    else if (h < 240) { gf = x; bf = c; }
    else if (h < 300) { rf = x; bf = c; }
    else { rf = c; bf = x; }
    return [
      Math.max(0, Math.min(255, Math.round((rf + m) * 255))),
      Math.max(0, Math.min(255, Math.round((gf + m) * 255))),
      Math.max(0, Math.min(255, Math.round((bf + m) * 255))),
    ];
  }

  function parseHexHsv(hex) {
    if (!hex || typeof hex !== "string") return null;
    const h = hex.startsWith("#") ? hex.slice(1) : hex;
    if (h.length !== 6) return null;
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);
    return rgbToHsv01(r, g, b);
  }

  const npcBasePixelsCache = new Map();

  function getNpcBasePixels(baseKey) {
    const key = NPC_BASE_RLE[baseKey] ? baseKey : "npc_girl_long";
    if (npcBasePixelsCache.has(key)) return npcBasePixelsCache.get(key);
    const spec = NPC_BASE_RLE[key];
    const palRgb = spec.pal.map((hex) => {
      const h = hex.startsWith("#") ? hex.slice(1) : hex;
      return [
        parseInt(h.slice(0, 2), 16),
        parseInt(h.slice(2, 4), 16),
        parseInt(h.slice(4, 6), 16),
      ];
    });
    const buf = new Uint8ClampedArray(128 * 128 * 4);
    const rle = spec.rle;
    let p = 0;
    for (let i = 0; i < rle.length; i += 2) {
      const ci = rle[i];
      const count = rle[i + 1];
      if (ci > 0) {
        const rgb = palRgb[ci - 1];
        for (let k = 0; k < count; k++) {
          const off = (p + k) * 4;
          buf[off] = rgb[0];
          buf[off + 1] = rgb[1];
          buf[off + 2] = rgb[2];
          buf[off + 3] = 255;
        }
      }
      p += count;
    }
    npcBasePixelsCache.set(key, buf);
    return buf;
  }

  function classifyNpcBasePixel(baseKey, row, col, lx, ly, h, s, v) {
    // 1. Тёмно-сливовые контуры и зрачки глаз + чистые белые блики/подошвы/майки никогда не трогаем!
    if (v < 0.27) return null;
    if (s < 0.13 && v > 0.78 && baseKey !== "npc_grandma") return null;
    const sitOff = col === 3 ? 2 : 0;
    // 2. Персиковая кожа лица, шеи и ладоней + кремовая майка строго защищены, но без захвата блонда (h >= 28) и седины бабушки!
    if ((baseKey !== "npc_grandma" || ly >= 14 + sitOff) && v >= 0.86 && s >= 0.14 && s <= 0.33 && h >= 8 && h <= 36) return null;
    if (v >= 0.76 && s >= 0.22 && s <= 0.51 && h >= 7 && h <= 27) return null;
    if (ly >= 12 + sitOff && ly <= 15 + sitOff && v >= 0.80 && s >= 0.24 && s <= 0.56 && (h <= 25 || h >= 350)) return null;

    // Skin and pupils are not outfit fabric, including the shaded eye in profile.
    if(row!==3 && ly>=9+sitOff && ly<=13+sitOff &&
      (row===0 ? ((lx>=12&&lx<=14)||(lx>=17&&lx<=19)) :
       row===1 ? (lx>=11&&lx<=14) : (lx>=17&&lx<=20)))return null;
    if (baseKey === "npc_girl_long") {
      const inLongEye = (row === 0 && ly >= 11 + sitOff && ly <= 12 + sitOff && ((lx >= 12 && lx <= 14) || (lx >= 17 && lx <= 19)))
        || (row === 1 && ly >= 10 + sitOff && ly <= 12 + sitOff && lx >= 12 && lx <= 14)
        || (row === 2 && ly >= 10 + sitOff && ly <= 12 + sitOff && lx >= 17 && lx <= 19);
      const inLongHairZone = row === 0
        ? (ly <= 15 + sitOff || (ly <= 19 + sitOff && (lx <= 10 || lx >= 21)))
        : (row === 1
          ? (ly <= 14 + sitOff || (ly <= 19 + sitOff && lx >= 19))
          : (row === 2
            ? (ly <= 14 + sitOff || (ly <= 19 + sitOff && lx <= 12))
            : (ly <= 16 + sitOff || (ly <= 19 + sitOff && lx >= 12 && lx <= 19 && (h >= 14 || v <= 0.50)))));
      if (!inLongEye && ((ly <= 19 + sitOff && h >= 14 && h <= 44 && s >= 0.55) || (inLongHairZone && (h >= 345 || h <= 44) && s >= 0.34))) {
        return ["hair", 0.68];
      }
      if (ly >= 14 + sitOff && ly <= 24 && (h >= 335 || h <= 11) && s >= 0.34) return ["top", 0.74];
      if (ly >= 21 && ly <= 29 && h >= 185 && h <= 258 && s >= 0.20) return ["pants", 0.54];
      return null;
    }
    if (baseKey === "npc_girl_ponytail") {
      if (ly >= 15 + sitOff && ly <= 23 && h >= 82 && h <= 178 && s >= 0.12) return ["top", 0.68];
      if (ly >= 21 && ly <= 29 && v >= 0.24 && v <= 0.52 && s <= 0.30) return ["pants", 0.34];
      if (ly <= 18 + sitOff && ((h >= 27.5 && h <= 55 && s >= 0.38) || (h >= 11 && h <= 28 && s >= 0.64 && v <= 0.64) || (ly <= 11 + sitOff && h <= 10 && s >= 0.45))) {
        return ["hair", 0.82];
      }
      return null;
    }
    if (baseKey === "npc_guy_hoodie") {
      const inGuyEye = (row === 0 && ly >= 11 + sitOff && ly <= 13 + sitOff && ((lx >= 12 && lx <= 13) || (lx >= 17 && lx <= 18)))
        || (row === 1 && ly >= 10 + sitOff && ly <= 12 + sitOff && lx >= 11 && lx <= 13)
        || (row === 2 && ly >= 10 + sitOff && ly <= 12 + sitOff && lx >= 18 && lx <= 20);
      if (ly >= 14 + sitOff && ly <= 23 && h >= 185 && h <= 228 && s >= 0.22) return ["top", 0.58];
      if (ly >= 22 && ly <= 29 && h >= 214 && h <= 258 && v <= 0.54) return ["pants", 0.38];
      if (!inGuyEye && ly <= 15 + sitOff && (h >= 9 && h <= 44 || h >= 344) && s >= 0.48 && v <= 0.78) return ["hair", 0.68];
      return null;
    }
    if (baseKey === "npc_guy_sport") {
      if (ly >= 14 + sitOff && ly <= 23 && (h >= 2 && h <= 28 || h >= 350) && s >= 0.52 && v >= 0.45) return ["top", 0.76];
      if (ly >= 21 && ly <= 29 && v >= 0.24 && v <= 0.50 && s <= 0.28) return ["pants", 0.34];
      if (ly <= 14 + sitOff && (h <= 38 || h >= 350) && v < 0.46) return ["hair", 0.34];
      return null;
    }
    if (baseKey === "npc_grandma") {
      const inGrandmaEye = (row === 0 && ly >= 10 + sitOff && ly <= 11 + sitOff && ((lx >= 12 && lx <= 13) || (lx >= 17 && lx <= 18)))
        || (row === 1 && ly >= 8 + sitOff && ly <= 9 + sitOff && lx >= 12 && lx <= 13)
        || (row === 2 && ly >= 8 + sitOff && ly <= 9 + sitOff && lx >= 18 && lx <= 19);
      const inGrandmaHair = row === 3
        ? (ly <= 13 + sitOff)
        : (ly <= 11 + sitOff || (ly <= 12 + sitOff && (lx <= 10 || lx >= 21)));
      if (ly >= 14 + sitOff && ly <= 23 && h >= 72 && h <= 165 && s >= 0.12) return ["top", 0.58];
      if (ly >= 21 && ly <= 29 && h >= 205 && h <= 258 && s >= 0.22) return ["pants", 0.42];
      if (!inGrandmaEye && inGrandmaHair && s <= 0.25 && v >= 0.32 && v <= 0.99) return ["hair", 0.66];
      return null;
    }
    if (baseKey === "npc_grandpa") {
      if (ly >= 14 + sitOff && ly <= 23 && h >= 22 && h <= 56 && s >= 0.35 && v <= 0.64) return ["top", 0.46];
      return null;
    }
    return null;
  }

  function buildNpcSheetCanvas(presetKey, mode) {
    const p = NPC_PRESETS[presetKey === 'denis' ? 'gym_guy' : presetKey] || NPC_PRESETS.alina;
    const baseKey = p.base || "npc_girl_long";
    const basePixels = getNpcBasePixels(baseKey);
    const isWin = mode === "winter";
    const isGym = mode === "gym";
    const isSchool = mode === "school";
    const isCool = isWin || mode === "autumn";

    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    const img = ctx.createImageData(128, 128);
    const d = img.data;
    d.set(basePixels);

    const keepNative = p.nativeSummer && (mode === "summer" || mode === "spring");
    const wantTopHex = isGym ? p.gymTop : (isSchool || isCool ? p.coat : p.top);
    const wantPantsHex = isGym ? p.gymPants : p.pants;
    const wantHairHex = p.hair;

    if (!keepNative) {
      const topHsv = parseHexHsv(wantTopHex);
      const pantsHsv = parseHexHsv(wantPantsHex);
      const hairHsv = (!p.nativeSummer && wantHairHex) ? parseHexHsv(wantHairHex) : null;

      for (let py = 0; py < 128; py++) {
        const row = py >> 5;
        const ly = py & 31;
        for (let px0 = 0; px0 < 128; px0++) {
          const idx = (py * 128 + px0) * 4;
          if (d[idx + 3] < 128) continue;
          const col = px0 >> 5;
          const lx = px0 & 31;
          const [h, s, v] = rgbToHsv01(d[idx], d[idx + 1], d[idx + 2]);
          const cls = classifyNpcBasePixel(baseKey, row, col, lx, ly, h, s, v);
          if (!cls) continue;
          const [part, refV] = cls;
          const target = part === "top" ? topHsv : (part === "pants" ? pantsHsv : hairHsv);
          if (!target) continue;
          const ratio = v / Math.max(0.18, refV);
          const nv = Math.max(0.15, Math.min(0.97, target[2] * (0.35 + 0.65 * ratio)));
          const ns = Math.max(0.04, Math.min(0.95, target[1] * (ratio > 1.12 ? 0.84 : 1.0)));
          const [nr, ng, nb] = hsv01ToRgb(target[0], ns, nv);
          d[idx] = nr;
          d[idx + 1] = ng;
          d[idx + 2] = nb;
        }
      }
    }
    // 1. Чистим случайный красный пиксель у ладони дедушки (col=2, row=1/2) -> тёмный контур
    if (baseKey === "npc_grandpa") {
      const fixPx = (row, col, lx, ly, r, g, b) => {
        const idx = ((row * 32 + ly) * 128 + (col * 32 + lx)) * 4;
        if (d[idx + 3] >= 128) { d[idx] = r; d[idx + 1] = g; d[idx + 2] = b; }
      };
      fixPx(2, 2, 22, 21, 0x2d, 0x23, 0x31);
      fixPx(1, 2, 9, 21, 0x2d, 0x23, 0x31);
    }

    // 2. Выравниваем подошвы шага: ни один кадр ходьбы (col=0..2) не проваливается в y=31 ниже тени y=30
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 3; col++) {
        let has31 = false;
        const x0 = col * 32;
        const y0 = row * 32;
        for (let lx = 0; lx < 32; lx++) {
          if (d[((y0 + 31) * 128 + (x0 + lx)) * 4 + 3] >= 128) { has31 = true; break; }
        }
        if (has31) {
          for (let ly = 0; ly < 31; ly++) {
            for (let lx = 0; lx < 32; lx++) {
              const dst = ((y0 + ly) * 128 + (x0 + lx)) * 4;
              const src = ((y0 + ly + 1) * 128 + (x0 + lx)) * 4;
              d[dst] = d[src]; d[dst + 1] = d[src + 1]; d[dst + 2] = d[src + 2]; d[dst + 3] = d[src + 3];
            }
          }
          for (let lx = 0; lx < 32; lx++) {
            const bot = ((y0 + 31) * 128 + (x0 + lx)) * 4;
            d[bot + 3] = 0;
          }
        }
      }
    }

    // The donor's independently sampled walk frames change face, hairline
    // and shirt texture. Keep one registered head per direction, retaining the
    // authored stride, arm swing, seated pose and each preset's palette.
    for(let row=0;row<4;row++)for(let col=1;col<=2;col++) {
      for(let y=0;y<22;y++)for(let x=0;x<32;x++){
        const src=((row*32+y)*128+x)*4,dst=src+col*128;
        if(y>=16){
          // Preserve outlines, skin and moving hands over the central fabric.
          if(x<14||x>17||!d[src+3]||!d[dst+3])continue;
          if(d[dst]>158 && d[dst+1]>91 && d[dst+2]<d[dst+1])continue;
        }
        d[dst]=d[src];d[dst+1]=d[src+1];d[dst+2]=d[src+2];d[dst+3]=d[src+3];
      }
    }
    ctx.putImageData(img, 0, 0);

    // 3. Чёткие 16x16-пиксельные аксессуары (кепки, шапки, береты, очки, наушники, рюкзаки, фартуки, банты, бороды)
    const acc = p.acc || {};
    const drawHat = (row, ox, oy, sitOff) => {
      const topY = oy + (baseKey === "npc_grandma" ? 2 : 3) + sitOff;
      if (acc.hat === "beanie") {
        const cM = acc.hatColor || "#3c5a7a";
        const cHi = shadeHex(cM, 1.22);
        const cSh = shadeHex(cM, 0.72);
        const cOut = "#231c2b";
        ctx.fillStyle = cOut; ctx.fillRect(ox + 10, topY, 12, 1);
        ctx.fillRect(ox + 9, topY + 1, 14, 5);
        ctx.fillStyle = cM; ctx.fillRect(ox + 11, topY + 1, 10, 4);
        ctx.fillStyle = cHi; ctx.fillRect(ox + 12, topY + 1, 6, 2);
        ctx.fillStyle = cSh; ctx.fillRect(ox + 10, topY + 4, 12, 2);
        ctx.fillStyle = cHi; ctx.fillRect(ox + 11, topY + 4, 10, 1);
        if (acc.pom) {
          ctx.fillStyle = cOut; ctx.fillRect(ox + 14, topY - 2, 4, 3);
          ctx.fillStyle = acc.pom; ctx.fillRect(ox + 15, topY - 1, 2, 2);
        }
      } else if (acc.hat === "beret") {
        const cM = acc.hatColor || "#a83856";
        const cHi = shadeHex(cM, 1.24);
        const cSh = shadeHex(cM, 0.74);
        const cOut = "#231c2b";
        const shift = row === 1 ? -1 : (row === 2 ? 1 : 0);
        ctx.fillStyle = cOut;
        ctx.fillRect(ox + 10 + shift, topY, 13, 4);
        ctx.fillRect(ox + 11, topY + 3, 10, 2);
        ctx.fillStyle = cM; ctx.fillRect(ox + 11 + shift, topY + 1, 11, 3);
        ctx.fillStyle = cHi; ctx.fillRect(ox + 12 + shift, topY + 1, 6, 1);
        ctx.fillStyle = cSh; ctx.fillRect(ox + 12, topY + 3, 8, 1);
        ctx.fillStyle = cOut; ctx.fillRect(ox + 15 + shift, topY - 1, 2, 1);
      } else if (acc.hat === "cap" || acc.cap) {
        const cM = acc.hatColor || acc.cap || "#2e4e82";
        const cHi = shadeHex(cM, 1.25);
        const cSh = shadeHex(cM, 0.72);
        const cOut = "#201b29";
        ctx.fillStyle = cOut; ctx.fillRect(ox + 10, topY, 12, 5);
        ctx.fillStyle = cM; ctx.fillRect(ox + 11, topY + 1, 10, 3);
        ctx.fillStyle = cHi; ctx.fillRect(ox + 12, topY + 1, 6, 1);
        if (row === 0) {
          ctx.fillStyle = cOut; ctx.fillRect(ox + 10, topY + 4, 12, 2);
          ctx.fillStyle = cSh; ctx.fillRect(ox + 11, topY + 4, 10, 1);
        } else if (row === 1) {
          ctx.fillStyle = cOut; ctx.fillRect(ox + 7, topY + 4, 12, 2);
          ctx.fillStyle = cSh; ctx.fillRect(ox + 8, topY + 4, 10, 1);
        } else if (row === 2) {
          ctx.fillStyle = cOut; ctx.fillRect(ox + 13, topY + 4, 12, 2);
          ctx.fillStyle = cSh; ctx.fillRect(ox + 14, topY + 4, 10, 1);
        } else {
          ctx.fillStyle = cSh; ctx.fillRect(ox + 11, topY + 4, 10, 1);
        }
      } else if (acc.hat === "sunhat") {
        const cM = acc.hatColor || "#ebd098";
        const cHi = shadeHex(cM, 1.15);
        const cSh = shadeHex(cM, 0.8);
        const cRib = acc.ribbon || "#e87898";
        const cOut = "#3d291a";
        ctx.fillStyle = cOut; ctx.fillRect(ox + 10, topY, 12, 4);
        ctx.fillRect(ox + 6, topY + 3, 20, 3);
        ctx.fillStyle = cM; ctx.fillRect(ox + 11, topY + 1, 10, 3);
        ctx.fillStyle = cHi; ctx.fillRect(ox + 12, topY + 1, 5, 1);
        ctx.fillStyle = cRib; ctx.fillRect(ox + 11, topY + 3, 10, 1);
        ctx.fillStyle = cM; ctx.fillRect(ox + 7, topY + 4, 18, 1);
        ctx.fillStyle = cSh; ctx.fillRect(ox + 8, topY + 5, 16, 1);
      } else if (acc.hat === "headband") {
        const cM = acc.hatColor || "#ff6b6b";
        const cHi = shadeHex(cM, 1.25);
        const hy = oy + 7 + sitOff;
        ctx.fillStyle = cM; ctx.fillRect(ox + 10, hy, 12, 2);
        ctx.fillStyle = cHi; ctx.fillRect(ox + 12, hy, 6, 1);
      } else if (acc.hat === "chef") {
        const cOut = "#38303b";
        ctx.fillStyle = cOut;
        ctx.fillRect(ox + 10, topY - 3, 12, 7);
        ctx.fillRect(ox + 9, topY - 2, 14, 4);
        ctx.fillStyle = "#faf6ed";
        ctx.fillRect(ox + 11, topY - 2, 10, 5);
        ctx.fillRect(ox + 10, topY - 1, 12, 3);
        ctx.fillStyle = "#ded5c4";
        ctx.fillRect(ox + 11, topY + 2, 10, 1);
      }
    };

    const hasAnyAcc = Boolean(acc.hat || acc.cap || acc.glasses || acc.headphones || acc.backpack || acc.apron || acc.bow || acc.beard);
    if (hasAnyAcc) {
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 4; col++) {
          const ox = col * 32;
          const oy = row * 32;
          const sitOff = col === 3 ? 2 : 0;

          // Рюкзак (за спиной на row=3, сбоку на row=1/2)
          if (acc.backpack) {
            const bpM = acc.backpack;
            const bpHi = shadeHex(bpM, 1.22);
            const bpSh = shadeHex(bpM, 0.72);
            const by = oy + 16 + sitOff;
            if (row === 3) {
              ctx.fillStyle = "#231c2b"; ctx.fillRect(ox + 11, by, 10, 8);
              ctx.fillStyle = bpM; ctx.fillRect(ox + 12, by + 1, 8, 6);
              ctx.fillStyle = bpHi; ctx.fillRect(ox + 12, by + 1, 6, 2);
              ctx.fillStyle = bpSh; ctx.fillRect(ox + 13, by + 5, 6, 2);
              ctx.fillStyle = "#e8c872"; ctx.fillRect(ox + 15, by + 3, 2, 1);
            } else if (row === 1) {
              ctx.fillStyle = "#231c2b"; ctx.fillRect(ox + 19, by, 4, 7);
              ctx.fillStyle = bpM; ctx.fillRect(ox + 20, by + 1, 2, 5);
              ctx.fillStyle = bpHi; ctx.fillRect(ox + 20, by + 1, 2, 2);
            } else if (row === 2) {
              ctx.fillStyle = "#231c2b"; ctx.fillRect(ox + 9, by, 4, 7);
              ctx.fillStyle = bpM; ctx.fillRect(ox + 10, by + 1, 2, 5);
              ctx.fillStyle = bpHi; ctx.fillRect(ox + 10, by + 1, 2, 2);
            }
          }

          // Фартук (на груди/поясе на row=0)
          if (acc.apron && row === 0) {
            const apM = acc.apron;
            const apSh = shadeHex(apM, 0.82);
            const ay = oy + 18 + sitOff;
            ctx.fillStyle = apSh; ctx.fillRect(ox + 12, ay, 8, 6);
            ctx.fillStyle = apM; ctx.fillRect(ox + 13, ay, 6, 5);
            ctx.fillStyle = apSh; ctx.fillRect(ox + 12, ay + 2, 8, 1);
          }

          // Борода / усы (только не закрашиваем глаза!)
          if (acc.beard && row === 0) {
            const bY = oy + 14 + sitOff;
            ctx.fillStyle = acc.beard; ctx.fillRect(ox + 13, bY, 6, 2);
            ctx.fillStyle = shadeHex(acc.beard, 0.82); ctx.fillRect(ox + 14, bY + 2, 4, 1);
          }

          // Очки (ровно по линии глаз, полупрозрачные стёкла)
          if (acc.glasses && row !== 3) {
            // Light wire rims sit around the authored pupils. In profile there
            // is only one lens; its temple goes back towards the ear.
            const high=baseKey==="npc_grandma" || baseKey==="npc_guy_sport";
            const gy=oy+(high?9:10)+sitOff;
            ctx.fillStyle="#61515a";
            if(row===0){
              ctx.fillRect(ox+11,gy,4,1);ctx.fillRect(ox+17,gy,4,1);
              ctx.fillRect(ox+11,gy+1,1,2);ctx.fillRect(ox+20,gy+1,1,2);
              ctx.fillRect(ox+15,gy+1,2,1);
            } else {
              const lx=ox+(row===1?11:17);
              ctx.fillRect(lx,gy,4,1);
              ctx.fillRect(row===1?lx:lx+3,gy+1,1,2);
              ctx.fillRect(row===1?lx+4:lx-3,gy+1,3,1);
            }
          }

          // Наушники
          if (acc.headphones) {
            const hp = acc.headphones;
            const pad = acc.headphonePad || "#ff9b42";
            const hy = oy + 4 + sitOff;
            ctx.fillStyle = hp; ctx.fillRect(ox + 11, hy, 10, 1);
            if (row === 0 || row === 3) {
              ctx.fillRect(ox + 9, hy + 1, 2, 8);
              ctx.fillRect(ox + 21, hy + 1, 2, 8);
              ctx.fillStyle = pad;
              ctx.fillRect(ox + 9, hy + 6, 2, 3);
              ctx.fillRect(ox + 21, hy + 6, 2, 3);
            } else {
              const ex = row === 1 ? ox + 17 : ox + 13;
              ctx.fillStyle = hp; ctx.fillRect(ex, hy + 1, 2, 8);
              ctx.fillStyle = pad; ctx.fillRect(ex - 1, hy + 6, 4, 3);
            }
          }

          // Головные уборы
          if (acc.hat || acc.cap) drawHat(row, ox, oy, sitOff);

          // Бантик / заколка на волосах
          if (acc.bow) {
            const bc = acc.bow;
            const bh = shadeHex(bc, 1.25);
            const bx = row === 1 ? ox + 17 : (row === 2 ? ox + 12 : ox + 18);
            const by = oy + (row === 3 ? 8 : 6) + sitOff;
            ctx.fillStyle = "#2b1b26"; ctx.fillRect(bx - 1, by - 1, 5, 4);
            ctx.fillStyle = bc; ctx.fillRect(bx, by, 3, 2);
            ctx.fillStyle = bh; ctx.fillRect(bx, by, 1, 1);
            ctx.fillRect(bx + 2, by, 1, 1);
          }
        }
      }
    }

    // 4. Лёгкий уютный 16-битный шарфик зимой (или круглый год при acc.alwaysScarf)
    if ((isWin || acc.alwaysScarf) && baseKey !== "npc_grandpa" && p.scarf) {
      const scMain = p.scarf;
      const scHi = shadeHex(scMain, 1.18);
      const scSh = shadeHex(scMain, 0.78);
      const scOut = "#231c2b";
      for (let row = 0; row < 4; row++) {
        if (row === 3 && baseKey === "npc_girl_long") continue; // не перекрываем длинные волосы со спины
        for (let col = 0; col < 4; col++) {
          const ox = col * 32;
          const oy = row * 32;
          // Шарфик строго на шее/воротнике (oy + 16), ниже подбородка — лицо полностью открыто!
          const sy = oy + 16 + (col === 3 ? 2 : 0);
          if (row === 0) {
            ctx.fillStyle = scOut; ctx.fillRect(ox + 12, sy + 2, 8, 1);
            ctx.fillStyle = scMain; ctx.fillRect(ox + 12, sy, 8, 2);
            ctx.fillStyle = scHi; ctx.fillRect(ox + 13, sy, 4, 1);
            ctx.fillStyle = scSh; ctx.fillRect(ox + 17, sy + 2, 2, 2);
          } else if (row === 1) {
            ctx.fillStyle = scOut; ctx.fillRect(ox + 13, sy + 2, 5, 1);
            ctx.fillStyle = scMain; ctx.fillRect(ox + 13, sy, 5, 2);
            ctx.fillStyle = scHi; ctx.fillRect(ox + 13, sy, 3, 1);
          } else if (row === 2) {
            ctx.fillStyle = scOut; ctx.fillRect(ox + 14, sy + 2, 5, 1);
            ctx.fillStyle = scMain; ctx.fillRect(ox + 14, sy, 5, 2);
            ctx.fillStyle = scHi; ctx.fillRect(ox + 16, sy, 3, 1);
          } else {
            ctx.fillStyle = scMain; ctx.fillRect(ox + 12, sy, 8, 2);
            ctx.fillStyle = scSh; ctx.fillRect(ox + 12, sy + 1, 8, 1);
          }
        }
      }
    }
    return c;
  }

  function getNpcSheetCanvas(presetKey, mode) {
    const k = `${presetKey || "alina"}_${mode || "summer"}`;
    if (npcSheetCache.has(k)) return npcSheetCache.get(k);
    const sheet = buildNpcSheetCanvas(presetKey, mode);
    npcSheetCache.set(k, sheet);
    return sheet;
  }

  function drawNpcCharacter(ctx, presetKey, x, y, scale, frame, seasonMode, dir, opts) {
    const o = opts || {};
    const sc = scale || 2;
    const unit = actorUnit(sc);
    const mode = seasonMode === "winter" || seasonMode === true
      ? "winter"
      : (seasonMode === "gym" || seasonMode === "school" ? seasonMode : (seasonMode || "summer"));
    const sheet = getNpcSheetCanvas(presetKey, mode);
    const d = dir || "down";
    const row = d === "down" ? 0 : d === "left" ? 1 : d === "right" ? 2 : 3;
    let col = 0;
    if (o.sit) col = 3;
    else if (frame) col = (frame % 2 === 1) ? 1 : 2;
    const cx = Math.round(x);
    const footY = Math.round(y);
    if (!o.noShadow) {
      drawUnifiedShadowWorld(ctx, cx, footY, unit, { kind: "oval", rx: 6, ry: 2, castY: 3, yBase: 0 });
    }
    const drawW = 32 * unit;
    const drawH = 32 * unit;
    const dx = Math.round((cx - 16 * unit) / unit) * unit;
    // Ступни всех 6 Nano Banana NPC выровнены на y=30..31 -> dy = footY - 31*unit даёт 0 px зазора до тени!
    const dy = Math.round((footY - 31 * unit) / unit) * unit;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sheet, col * 32, row * 32, 32, 32, dx, dy, drawW, drawH);
    ctx.restore();
  }


  const GYM_ACTOR_COLORS = {
    artem: ["#216852", "#2b8a6b", "#4cad8c", "#e7a784", "#ffc9a2"],
    vika: ["#26655b", "#38b89a", "#69cbaf", "#e7a583", "#ffcbab"],
    denis: ["#9a4820", "#e3641e", "#ff9950", "#e2a17d", "#ffc7a6"],
    katya: ["#624697", "#9b6be0", "#b992f4", "#d9937c", "#f7b990"],
  };
  let gymActorCanvas = null;

  // Raster joints on the same 2-world-pixel grid as the 32px portrait atlas.
  function drawGymNpcExercise(ctx, key, x, y, pose) {
    const pal = GYM_ACTOR_COLORS[key];
    if (!pal || !pose) return;
    if (!gymActorCanvas) {
      gymActorCanvas = document.createElement("canvas");
      gymActorCanvas.width = gymActorCanvas.height = 64;
    }
    const c = gymActorCanvas.getContext("2d");
    c.clearRect(0, 0, 64, 64);
    c.imageSmoothingEnabled = false;
    const floorX = 32, floorY = 44;
    const x0 = floorX - 16, y0 = floorY - 31;
    const grid = (v) => Math.round(v / 2);
    const point = (p, off) => [floorX + grid(p[off]), floorY + grid(p[off + 1])];
    const dot = (pt, color, size) => {
      c.fillStyle = color;
      c.fillRect(pt[0] - Math.floor(size / 2), pt[1] - Math.floor(size / 2), size, size);
    };
    const stroke = (a, b, color, size) => {
      const dx = b[0] - a[0], dy = b[1] - a[1];
      const n = Math.max(1, Math.abs(dx), Math.abs(dy));
      for (let i = 0; i <= n; i++) {
        dot([Math.round(a[0] + dx * i / n), Math.round(a[1] + dy * i / n)], color, size);
      }
    };
    const arm = (a, near) => {
      const shoulder = point(a, 0), elbow = point(a, 2), grip = point(a, 4);
      const cuff = [Math.round(shoulder[0] * 0.62 + elbow[0] * 0.38), Math.round(shoulder[1] * 0.62 + elbow[1] * 0.38)];
      stroke(shoulder, elbow, "#251d27", 4);
      stroke(elbow, grip, "#392528", 3);
      stroke(shoulder, cuff, near ? pal[1] : pal[0], 3);
      stroke(cuff, elbow, near ? pal[4] : pal[3], 2);
      stroke(elbow, grip, near ? pal[3] : "#bd795e", 2);
      dot(grip, near ? pal[4] : pal[3], 2);
    };
    const leg = (a, near) => {
      const hip = point(a, 0), knee = point(a, 2), foot = point(a, 4);
      stroke(hip, knee, "#1a1822", 5);
      stroke(knee, foot, "#1a1822", 4);
      stroke(hip, knee, near ? "#333340" : "#292934", 3);
      stroke(knee, foot, near ? "#333340" : "#292934", 2);
      const dir = pose.dir === "right" ? 1 : (foot[0] < floorX ? -1 : 1);
      const toe = [foot[0] + dir, foot[1]];
      stroke(foot, toe, "#201b26", 3);
      stroke(foot, toe, near ? "#e1cdd3" : "#a8a0b0", 1);
    };

    if (pose.legs) pose.legs.forEach((v, i) => leg(v, i > 0));
    if (pose.armsBehind) pose.arms.forEach((a, i) => arm(a, i > 0));
    const sheet = getNpcSheetCanvas(key, "gym");
    const row = pose.dir === "right" ? 2 : pose.dir === "up" ? 3 : 0;
    const sx = pose.sitting ? 3 * 32 : 0, sy = row * 32;
    const lean = pose.lean || 0;
    // Keep head/identity pixels intact. Only the shirt below the neck follows the lean.
    for (let r = 0; r < 25; r++) {
      let left = 0, right = 32;
      if (r >= 18) {
        left = key === "denis" ? 13 : 11;
        right = key === "vika" && r <= 20 ? 22 : 21;
      }
      if (r === 24 && key === "denis") left = 15;
      const shift = grid(lean * (r <= 16 ? 1 : Math.max(0, (25 - r) / 9)));
      c.drawImage(sheet, sx + left, sy + r, right - left, 1, x0 + left + shift, y0 + r, right - left, 1);
    }
    if (!pose.legs) {
      c.drawImage(sheet, sx, sy + 25, 32, 7, x0, y0 + 25, 32, 7);
    }

    if (!pose.armsBehind) {
      // The rower's further arm is occluded by the torso; his near arm rules the silhouette.
      const first = key === "denis" ? 1 : 0;
      for (let i = first; i < pose.arms.length; i++) arm(pose.arms[i], i > 0);
    }
    if (pose.bar) {
      const a = point(pose.arms[0], 4), b = point(pose.arms[1], 4);
      stroke([a[0] - 2, a[1]], [b[0] + 2, b[1]], "#263043", 3);
      stroke(a, b, "#c7d2e6", 1);
      dot(a, pal[4], 2);
      dot(b, pal[4], 2);
    }

    if (pose.shadow) drawUnifiedShadowWorld(ctx, x, y, 2, { kind: "oval", rx: 9, ry: 2, castY: 3, yBase: 0 });
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(gymActorCanvas, Math.round(x / 2) * 2 - floorX * 2, Math.round(y / 2) * 2 - floorY * 2, 128, 128);
    ctx.restore();
  }


  function drawNpcBubble(ctx, x, y, kind, t) {
    const bob = Math.round(Math.sin((t || 0) * 4.2) * 2);
    const bx = Math.round(x / 2) * 2;
    const by = Math.round((y + bob) / 2) * 2;
    const px = pxHelper(ctx, bx, by, 2);
    // Маленькое 16-битное облачко без эмодзи и шрифта
    px(-7, -9, 14, 9, "#262030");
    px(-6, -8, 12, 7, "#fffaf0");
    px(-5, -8, 10, 1, "#ffffff");
    px(-1, 0, 3, 2, "#262030");
    px(0, 0, 1, 1, "#fffaf0");
    if (kind === "heart") {
      px(-2, -6, 2, 2, "#ff4d6d");
      px(1, -6, 2, 2, "#ff4d6d");
      px(-2, -5, 5, 2, "#ff4d6d");
      px(-1, -3, 3, 1, "#ff4d6d");
      px(0, -2, 1, 1, "#ff4d6d");
    } else if (kind === "music") {
      px(-2, -7, 4, 1, "#3b75b8");
      px(-2, -6, 1, 3, "#3b75b8");
      px(1, -6, 1, 3, "#3b75b8");
      px(-3, -4, 2, 2, "#3b75b8");
      px(0, -4, 2, 2, "#3b75b8");
    } else if (kind === "sweat") {
      px(0, -7, 1, 2, "#4aa6eb");
      px(-1, -5, 3, 2, "#4aa6eb");
      px(0, -5, 1, 1, "#dff4ff");
    } else {
      // Три анимированные точки беседы
      const phase = Math.floor((t || 0) * 3.5) % 3;
      [-4, 0, 4].forEach((dx0, i) => {
        px(dx0 - 1, -5 - (i === phase ? 1 : 0), 2, 2, i === phase ? "#e06c38" : "#6c6478");
      });
    }
  }


  /* ==================== ЖИВОЙ 16×16 ПОРТРЕТ (с морганием, брекетами Дениса, кольцом Даши и ушками Твикс!) ==================== */
  const PORTRAIT_NPC_BLINK = {
    npc_girl_long:     { skin: "#f0cdab", lid: "#472c22", l: [13, 11, 2, 2], r: [17, 11, 2, 2], closeY: 12 },
    npc_girl_ponytail: { skin: "#fcc8a2", lid: "#472c22", l: [13, 11, 1, 2], r: [17, 11, 1, 2], closeY: 12 },
    npc_guy_hoodie:    { skin: "#fec496", lid: "#3c271d", l: [13, 11, 1, 3], r: [17, 11, 1, 3], closeY: 12 },
    npc_guy_sport:     { skin: "#fec295", lid: "#3a251c", l: [14, 10, 1, 2], r: [17, 10, 1, 2], closeY: 11 },
    npc_grandpa:       { skin: "#feba8c", lid: "#4d362c", l: [14, 11, 1, 2], r: [18, 11, 1, 2], closeY: 12 },
    npc_grandma:       { skin: "#fec295", lid: "#573f35", l: [13, 10, 1, 2], r: [17, 10, 1, 2], closeY: 11 },
  };
  let portraitScratch = null;

  function drawPortrait16(ctx, speakerInfo, arg3, arg4) {
    if (!ctx || !ctx.canvas) return;
    const cw = ctx.canvas.width || 48;
    const ch = ctx.canvas.height || 48;
    // Robustly support ALL call signatures:
    //   1) drawPortrait16(ctx, { who, season, npcPreset, smile, ringGlow, transparent }, t)
    //   2) drawPortrait16(ctx, "denis", "smile", t)
    //   3) drawPortrait16(ctx, "denis", { smile: true, season: "winter" }, t)
    let info = {};
    let t = 0;
    if (typeof speakerInfo === "string") {
      info.who = speakerInfo;
      if (arg3 && typeof arg3 === "object") {
        Object.assign(info, arg3);
        t = typeof arg4 === "number" ? arg4 : 0;
      } else if (typeof arg3 === "string") {
        info.mood = arg3;
        info.smile = arg3 !== "sad" && arg3 !== "serious";
        t = typeof arg4 === "number" ? arg4 : 0;
      } else if (typeof arg3 === "number") {
        t = arg3;
      }
    } else {
      info = speakerInfo || {};
      t = typeof arg3 === "number" ? arg3 : (typeof arg4 === "number" ? arg4 : 0);
    }
    const rawWho = String(info.who || "npc").toLowerCase();
    const who = (rawWho === "denis" || rawWho === "misha" || rawWho === "денис" || rawWho === "миша") ? "denis"
      : (rawWho === "dasha" || rawWho === "даша") ? "dasha"
        : (rawWho === "twix" || rawWho === "твикс" || rawWho === "cat") ? "twix"
          : (rawWho === "npc" && (info.npcPreset === "denis" || info.npcPreset === "misha") ? "denis"
            : (rawWho === "npc" && info.npcPreset === "dasha" ? "dasha"
              : (rawWho === "npc" && info.npcPreset === "twix" ? "twix" : rawWho)));
    const season = normSeason(info.season || "winter");
    const now = typeof t === "number" ? t : (typeof performance !== "undefined" ? performance.now() * 0.001 : 0);

    const phaseKey = who === "npc" ? (info.npcPreset || "npc") : who;
    let seed = 0;
    for (let i = 0; i < phaseKey.length; i++) seed = (seed * 31 + phaseKey.charCodeAt(i)) & 255;
    const blinkCycle = (now + (seed % 37) * 0.13) % 3.6;
    const isBlinking = blinkCycle > 3.44;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, cw, ch);

    if (!info.transparent) {
      const bgMap = {
        dasha: ["#4f3348", "#2d1f30"],
        denis: ["#2a3e54", "#1b2938"],
        twix:  ["#54412e", "#302418"],
        cashier: ["#4e2c32", "#2e1a21"],
        barista: ["#3a4a3c", "#222e25"],
        baker:   ["#54402c", "#32261b"],
        florist: ["#364d42", "#1f3028"],
      };
      const [bgTop, bgBot] = bgMap[who] || ["#383e54", "#232838"];
      ctx.fillStyle = bgBot;
      ctx.fillRect(0, 0, cw, ch);
      ctx.fillStyle = bgTop;
      ctx.fillRect(0, 0, cw, Math.round(ch * 0.62));
      ctx.fillStyle = "rgba(255, 240, 210, 0.08)";
      ctx.fillRect(0, 0, cw, Math.max(2, Math.round(ch / 16)));
    }

    if (!portraitScratch) {
      portraitScratch = document.createElement("canvas");
      portraitScratch.width = 20;
      portraitScratch.height = 20;
    }
    const pctx = portraitScratch.getContext("2d");
    pctx.imageSmoothingEnabled = false;
    pctx.clearRect(0, 0, 20, 20);
    const pRect = (x, y, w, h, col) => { pctx.fillStyle = col; pctx.fillRect(x, y, w, h); };

    const mainActor = who === "denis" || who === "dasha" || who === "twix";
    if (mainActor) {
      const cell = getProceduralCell(who, season, "down", 0, {
        ...info, ...(who === "twix" ? { pose: "sit" } : {}), blink: isBlinking, smile: info.smile !== false,
      });
      const sy = who === "twix" ? 10 : who === "dasha" ? 3 : 1;
      pctx.drawImage(cell, 8, sy, 16, 16, 2, 2, 16, 16);
      if (who === "dasha" && (info.ringGlow || season === "proposal")) {
        pRect(3, 15, 3, 3, "#f5cba9");
        pRect(4, 16, 1, 1, "#e4b768");
        pRect(5, 15, 1, 1, "#fff8cc");
      }
    } else {
      const roleMap = {
        cashier: "counter_cashier",
        barista: "counter_barista",
        baker: "counter_baker",
        florist: "counter_florist",
      };
      const presetKey = roleMap[who] || info.npcPreset || "alina";
      const preset = NPC_PRESETS[presetKey] || NPC_PRESETS.alina;
      const baseKey = preset.base || "npc_girl_long";
      const mode = season === "winter" || season === "amkar" ? "winter" : "summer";
      const sheet = getNpcSheetCanvas(presetKey, mode);
      pctx.drawImage(sheet, 6, 2, 20, 20, 0, 0, 20, 20);
      if (isBlinking) {
        const b = PORTRAIT_NPC_BLINK[baseKey] || PORTRAIT_NPC_BLINK.npc_girl_long;
        pRect(b.l[0] - 6, b.l[1] - 2, b.l[2], b.l[3], b.skin);
        pRect(b.r[0] - 6, b.r[1] - 2, b.r[2], b.r[3], b.skin);
        pRect(b.l[0] - 6, b.closeY - 2, b.l[2], 1, b.lid);
        pRect(b.r[0] - 6, b.closeY - 2, b.r[2], 1, b.lid);
      }
    }

    const crop = mainActor || Math.min(cw, ch) < 20 ? 16 : 20;
    const inset = (20 - crop) / 2;
    const scale = Math.max(1, Math.floor(Math.min(cw, ch) / crop));
    const dw = Math.min(cw, ch, crop * scale);
    ctx.drawImage(portraitScratch, inset, inset, crop, crop, Math.floor((cw - dw) / 2), ch - dw, dw, dw);
    ctx.restore();
  }

  window.PixelSprites = {
    nanoWorld,
    drawCharacter,
    drawElderCharacter,
    drawNpcCharacter,
    drawPortrait16,
    drawGymNpcExercise,
    drawNpcBubble,
    NPC_PRESET_KEYS,
    renderRotateCouple,
    getCharRes,
    setCharRes,
    getDashaAutumnPants,
    setDashaAutumnPants,
    getWardrobe,
    setWardrobe,
    resetWardrobe,
    WARDROBE_CATALOG,
    getDashaSlim,
    setDashaSlim,
    drawPixelHeart,
    drawPixelText,
    drawHappinessSign,
    drawTwix,
    drawPineTree,
    drawBirchTree,
    drawBrickNeighbor,
    drawBusStop,
    drawMarshrutka30,
    getMarshrutka30Geometry,
    drawCar,
    drawCar8,
    getAudiDoorLayout,
    drawCottage,
    drawStreetlamp,
    drawSnowman,
    drawKorolevaBoss,
    drawComicPixelPoop,
    drawSchoolVictoryTrophy,
    drawGopnik,
    drawPixelCat,
    drawLandmark,
    drawTownhouse2F,
    drawMidRise5F,
    drawKiosk,
    drawGazebo,
    drawBenchVariant,
    drawLampVariant,
    drawPlanterUrn,
    drawNoticeBoard,
    drawRoundTree,
    drawBush,
    drawRock,
    drawSnowMound,
    drawFlowers,
    drawBench,
    drawChest,
    drawHouseSmall,
    drawPhotoSign,
    drawMailbox,
    drawYearSign,
    drawFence,
    drawFlowerBed,
    drawStump,
    drawLog,
    drawPond,
    drawParkFountain,
    drawPergola, swingOffset,
    drawYasnayaTower,
    drawBoulevardBench,
    drawLLamp,
    drawTrailFlower,
    drawSodaCan,
    drawPlayground,
    drawHeartGate,
    drawSitLieCharacter,
    getSnowAngelOffsets,
    drawSnowAngelImprint,
    drawSnowAngelCharacter,
    getEmoteCharCanvas,
    getEmoteCoupleLayout,
    drawCoupleEmote,
    drawDiaryPickup,
    drawPicnicBlanket,
    drawHeldTreat,
    buildingDoor,
    drawBuildingOpenDoor,
    drawUnifiedShadow,
    drawUnifiedShadowWorld,
    UNIFIED_SHADOW_COL,
  };
})();
