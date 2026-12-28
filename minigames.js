/* ==========================================================================
   minigames.js — DDX Fitness canvas workouts + 4 tactile Perm mini-games
   1. window.GymCanvasGames (1-to-1 DDX 3-pass Stardew arc workouts)
      - bar (Фитнес-бар · Бит-шейкер)
      - kettlebell (Зелёная гиря)
      - true_machine (Жим ногами 45°)
      - treadmill (Бег 100м)
      - bench (Жим лёжа)
   2. window.PermGames = { open(gameId, opts), close(), isOpen() }
      - rps_twix (Мини-босс КНБ: «Кто убирает за Твикс?», ~75% в пользу Даши)
      - zvezda_shot (Стадион «Звезда»: «Попади в девятку!»)
      - cs2_arena (АРЕНА 24/7 · PREMIUM 5ч · CS2 клатч)
      - dance_10studio (10studio: 4-lane ритм-танец Даши)
   Zero emojis, crisp nearest-neighbor pixel rendering, MinecraftPixel font,
   desktop keyboard + iPhone 844x390 (>=44px) touch friendly.
   ========================================================================== */
(function () {
  "use strict";

  const BAR_INGREDIENTS = [
    { name: "Клубника", col: "#ff4d6d", hi: "#ffb3c6", leaf: "#4ec95b" },
    { name: "Банан", col: "#ffd43b", hi: "#fff3b0", leaf: "#9c6f21" },
    { name: "Протеин", col: "#f7efe4", hi: "#ffffff", leaf: "#c9b39c" },
  ];

  function px(ctx, x, y, w, h, col) {
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  }

  function pixelDisc(ctx, cx, cy, rx, ry, col, step) {
    const st = step || 2;
    const ox = Math.round(cx);
    const oy = Math.round(cy);
    ctx.fillStyle = col;
    for (let dy = -ry; dy <= ry; dy += st) {
      const ny = dy / (ry + 0.35);
      const span = Math.round((rx * Math.sqrt(Math.max(0, 1 - ny * ny))) / st) * st;
      if (span > 0) ctx.fillRect(ox - span, oy + dy, span * 2, st);
    }
  }

  function pixelRectOutline(ctx, x, y, w, h, fill, border, out) {
    if (out) px(ctx, x - 2, y - 2, w + 4, h + 4, out);
    px(ctx, x, y, w, h, border);
    px(ctx, x + 2, y + 2, w - 4, h - 4, fill);
  }

  function getFontFamily() {
    try {
      const f = getComputedStyle(document.documentElement).getPropertyValue("--font-pixel").trim();
      if (f) return f;
    } catch (_) {}
    return '"MinecraftPixel", monospace';
  }

  function snap8(sz) {
    return Math.max(8, Math.round(sz / 8) * 8);
  }

  function drawCrispText(ctx, text, x, y, size, opts) {
    const o = opts || {};
    let sz = snap8(size || 16);
    const font = getFontFamily();
    ctx.save();
    ctx.font = `400 ${sz}px ${font}`;
    let w = Math.ceil(ctx.measureText(text).width);
    if (o.maxW) {
      while (w > o.maxW && sz > 8) {
        sz -= 8;
        ctx.font = `400 ${sz}px ${font}`;
        w = Math.ceil(ctx.measureText(text).width);
      }
      // Fine-step fallback if 8px grid is still slightly wider than maxW
      if (w > o.maxW && sz >= 8) {
        let fine = sz - 1;
        while (w > o.maxW && fine >= 6) {
          ctx.font = `400 ${fine}px ${font}`;
          w = Math.ceil(ctx.measureText(text).width);
          if (w <= o.maxW) { sz = fine; break; }
          fine -= 1;
        }
      }
    }
    const u = Math.max(1, Math.round(sz / 12));
    ctx.textBaseline = "top";
    ctx.textAlign = "left";
    const x0 = Math.round(o.align === "left" ? x : (o.align === "right" ? x - w : x - w / 2));
    const y0 = Math.round(y);
    ctx.globalAlpha = o.alpha == null ? 1 : o.alpha;
    const out = o.out || "#161124";
    if (o.shadow) {
      ctx.fillStyle = out;
      ctx.fillText(text, x0 + u * 2, y0 + u * 2);
      ctx.fillStyle = o.shadow;
      ctx.fillText(text, x0 + u, y0 + u * 2);
    }
    ctx.fillStyle = out;
    const dirs = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];
    for (let i = 0; i < dirs.length; i++) {
      ctx.fillText(text, x0 + dirs[i][0] * u, y0 + dirs[i][1] * u);
    }
    ctx.fillStyle = o.col || "#fff8ee";
    ctx.fillText(text, x0, y0);
    ctx.restore();
    return w;
  }

  /* ==========================================================================
     PART 1: window.GymCanvasGames (5 DDX Fitness TSUM canvas workouts)
     Exact 1-to-1 API compatibility with reference engine.
     ========================================================================== */
  const WIDGET_ANCHORS = {
    bar:          { wx: 265,  wy: 576, tagDy: -110 },
    true_machine: { wx: 636,  wy: 468, tagDy: -110 },
    treadmill:    { wx: 724,  wy: 590, tagDy: -110 },
    bench:        { wx: 1196, wy: 556, tagDy: -110 },
    kettlebell:   { wx: 708,  wy: 234, tagDy: -110 },
  };

  function create(spot) {
    const id = (spot && spot.gameId) || "bench";
    const anch = WIDGET_ANCHORS[id] || null;
    const base = {
      gameId: id,
      x: spot ? spot.x : 0,
      y: spot ? spot.y : 0,
      wx: anch ? anch.wx : (spot ? spot.x : 0),
      wy: anch ? anch.wy : (spot ? spot.y : 0),
      tagDy: anch ? anch.tagDy : -110,
      title: (spot && spot.shortLabel) || "ПОДХОД",
      reps: 0,
      goal: id === "bar" ? 6 : (id === "treadmill" ? 100 : 5),
      cursor: 0.25,
      dir: 1,
      speed: id === "kettlebell" ? 1.18 : 1.24,
      lift: 0,
      flash: 0,
      pace: id === "treadmill" ? 0.28 : 0,
      treadmillStarted: false,
      stridePhase: 0,
      stumbleCd: 0,
      stumbleVisual: 0,
      beatPhase: 0.2,
      beatDir: 1,
      lastFeedback: "",
      feedbackTimer: 0,
      flyers: [],
      t: 0,
    };
    if (id === "bar") base.title = "БИТ-ШЕЙКЕР";
    else if (id === "treadmill") base.title = "БЕГ 100М";
    else if (id === "true_machine") base.title = "ЖИМ НОГАМИ";
    else if (id === "kettlebell") base.title = "ЗЕЛЁНАЯ ГИРЯ";
    else if (id === "bench") base.title = "ЖИМ ЛЁЖА";
    return base;
  }

  function triggerTreadmillStumble(g) {
    g.reps = Math.max(0, g.reps - 8);
    g.stumbleCd = 0.68;
    g.stumbleVisual = 0.36;
    g.pace = 0.54;
    g.lift = 0.20;
    g.flash = -1;
    g.lastFeedback = "СБИЛА ШАГ! -8М · НЕ СПЕШИ!";
    g.feedbackTimer = 1.15;
  }

  function update(g, dt) {
    if (!g) return;
    g.t += dt;
    g.flash = g.flash > 0 ? Math.max(0, g.flash - dt * 3.2) : Math.min(0, g.flash + dt * 3.2);
    if (g.feedbackTimer > 0) {
      g.feedbackTimer = Math.max(0, g.feedbackTimer - dt);
      if (g.feedbackTimer <= 0) g.lastFeedback = "";
    }

    if (g.gameId === "bar") {
      g.beatPhase += (g.beatDir || 1) * dt * 1.48;
      if (g.beatPhase >= 1) { g.beatPhase = 1; g.beatDir = -1; }
      if (g.beatPhase <= 0) { g.beatPhase = 0; g.beatDir = 1; }
      g.lift = Math.max(0, g.lift - dt * 2.8);
      for (let i = g.flyers.length - 1; i >= 0; i--) {
        const fl = g.flyers[i];
        fl.p += dt * 3.2;
        if (fl.p >= 1) g.flyers.splice(i, 1);
      }
    } else if (g.gameId === "treadmill") {
      if (g.stumbleCd > 0) g.stumbleCd = Math.max(0, g.stumbleCd - dt);
      if (g.stumbleVisual > 0) g.stumbleVisual = Math.max(0, g.stumbleVisual - dt);
      if (!g.treadmillStarted) { g.lift = 0; return; }
      g.pace = Math.max(0, g.pace - dt * (0.28 + 0.24 * g.pace));
      if (g.pace > 0.85 && g.stumbleCd <= 0) {
        triggerTreadmillStumble(g);
      }
      let speedMps = 0;
      if (!g.treadmillStarted || g.stumbleVisual > 0) speedMps = 0;
      else if (g.pace >= 0.53 && g.pace <= 0.62) speedMps = 32;
      else if (g.pace >= 0.39 && g.pace <= 0.76) speedMps = 16;
      else if (g.pace > 0.76 && g.pace <= 0.85) speedMps = 13.5;
      else if (g.pace >= 0.10) speedMps = g.pace * 4.5;
      g.reps = Math.min(g.goal, g.reps + speedMps * dt);
      if (speedMps > 0) g.stridePhase = (g.stridePhase + dt * (0.78 + 1.6 * g.pace)) % 1;
      g.lift = speedMps > 0 ? Math.min(1, g.pace * 1.18) : 0;
    } else {
      g.cursor += g.dir * g.speed * dt;
      if (g.cursor >= 1) { g.cursor = 1; g.dir = -1; }
      if (g.cursor <= 0) { g.cursor = 0; g.dir = 1; }
      g.lift = Math.max(0, g.lift - dt * 2.3);
    }
  }

  function hit(g) {
    if (!g) return { ok: false, done: false };
    if (g.gameId === "bar") {
      const inBeat = g.beatPhase >= 0.32 && g.beatPhase <= 0.68;
      const isCore = g.beatPhase >= 0.46 && g.beatPhase <= 0.54;
      if (!inBeat) {
        g.flash = -1;
        g.lastFeedback = "МИМО!";
        g.feedbackTimer = 0.45;
        return { ok: false, done: false };
      }
      if (g.reps < 3) {
        const ing = BAR_INGREDIENTS[g.reps];
        g.flyers.push({ idx: g.reps, col: ing.col, hi: ing.hi, leaf: ing.leaf, p: 0 });
        g.reps += 1;
        if (isCore) g.mixBonus = Math.min(2, (g.mixBonus || 0) + 1);
        if (g.reps === 3) g.reps += g.mixBonus || 0;
        g.lift = 0.85;
        g.flash = 1;
        g.lastFeedback = isCore ? `+ ${ing.name.toUpperCase()} · БОНУС!` : `+ ${ing.name}!`;
        g.feedbackTimer = 0.75;
        return {
          ok: true,
          perfect: isCore,
          done: false,
          tone: 460 + g.reps * 70,
          colors: [ing.col, "#ffe07d", "#ffffff"],
        };
      }
      const gain = Math.min(g.goal - g.reps, isCore ? 2 : 1);
      g.reps += gain;
      g.lift = 1;
      g.flash = 1;
      g.lastFeedback = isCore ? `ШЕЙК +${gain}!` : "В РИТМ!";
      g.feedbackTimer = 0.68;
      return {
        ok: true,
        perfect: isCore,
        done: g.reps >= g.goal,
        tone: 520 + (g.reps - 3) * 65,
        colors: ["#ff6b9d", "#ff9f43", "#ffe07d"],
      };
    }

    if (g.gameId === "treadmill") {
      if (g.stumbleVisual > 0) {
        g.feedbackTimer = Math.max(g.feedbackTimer, 0.85);
        return { ok: false, stumble: false, perfect: false, done: false, tone: 170, colors: ["#ff4d4d"] };
      }
      g.treadmillStarted = true;
      g.pace = Math.min(1, g.pace + (g.pace < 0.34 ? 0.125 : 0.098));
      if (g.pace > 0.85) {
        if (g.stumbleCd <= 0) triggerTreadmillStumble(g);
        return { ok: false, stumble: true, perfect: false, done: false, tone: 170, colors: ["#ff4d4d", "#ffa8a8"] };
      }
      const inGold = g.pace >= 0.53 && g.pace <= 0.62;
      const inGreen = g.pace >= 0.39 && g.pace <= 0.76;
      g.lift = Math.max(0.45, Math.min(1, g.pace * 1.2));
      g.flash = inGreen ? 1 : 0;
      if (inGold) { g.lastFeedback = "ИДЕАЛЬНО x2!"; g.feedbackTimer = 0.55; }
      else if (inGreen) { g.lastFeedback = g.reps >= 78 ? "ФИНИШНЫЙ РЫВОК!" : "ОТЛИЧНЫЙ ТЕМП!"; g.feedbackTimer = 0.55; }
      else if (g.pace > 0.76) { g.lastFeedback = "ОСТОРОЖНО, НЕ СПЕШИ!"; g.feedbackTimer = 0.50; }
      else { g.lastFeedback = "УСКОРЬСЯ!"; g.feedbackTimer = 0.45; }
      return {
        ok: true,
        perfect: inGold,
        done: g.reps >= g.goal,
        tone: (inGold ? 510 : 430) + Math.round(g.reps * 1.8),
        colors: inGold ? ["#ffe066", "#38d9a9", "#ffffff"] : ["#38d9a9", "#74c0fc", "#ffe07d"],
      };
    }

    const inZone = g.cursor >= 0.32 && g.cursor <= 0.68;
    const isPerfect = g.cursor >= 0.46 && g.cursor <= 0.54;
    if (inZone) {
      const points = Math.min(g.goal - g.reps, isPerfect ? 2 : 1);
      g.reps += points;
      g.lift = 1;
      g.flash = 1;
      g.speed = (g.gameId === "kettlebell" ? 1.18 : 1.24) + g.reps * 0.11;
      g.lastFeedback = isPerfect ? `ИДЕАЛЬНО +${points}!` : "ОТЛИЧНО +1!";
      g.feedbackTimer = 0.7;
      return {
        ok: true,
        perfect: isPerfect,
        done: g.reps >= g.goal,
        tone: (isPerfect ? 520 : 440) + g.reps * 52,
        colors: g.gameId === "kettlebell"
          ? ["#98eb49", "#ffe07d", "#ffffff"]
          : (g.gameId === "true_machine" ? ["#38d9a9", "#ffe07d", "#74f2ce"] : ["#ff922b", "#ffe07d", "#ffffff"]),
      };
    }
    g.lift = 0.3;
    g.flash = -1;
    g.lastFeedback = "ЛОВИ ЦЕНТР ДУГИ";
    g.feedbackTimer = 0.65;
    return { ok: false, perfect: false, done: false, tone: 185, colors: ["#ff6b6b"] };
  }

  function drawPipRow(ctx, cx, y, doneCount, total, activeCol) {
    const gap = 10;
    const totalW = (total - 1) * gap + 6;
    const x0 = Math.round(cx - totalW / 2);
    for (let i = 0; i < total; i++) {
      const px0 = x0 + i * gap;
      px(ctx, px0 - 1, y - 1, 8, 8, "#12151e");
      px(ctx, px0, y, 6, 6, i < doneCount ? activeCol : "#2b3245");
      if (i < doneCount) px(ctx, px0 + 1, y + 1, 2, 2, "#ffffff");
    }
  }

  function drawStardewArc(ctx, opts) {
    const cx = opts.cx;
    const ay = opts.ay;
    const rx = opts.rx || 40;
    const ry = opts.ry || 14;
    const outCol = "#161926";
    px(ctx, cx - rx - 2, ay - 2, 1, 5, outCol);
    px(ctx, cx - rx - 1, ay - 3, 1, 7, outCol);
    px(ctx, cx + rx + 1, ay - 3, 1, 7, outCol);
    px(ctx, cx + rx + 2, ay - 2, 1, 5, outCol);
    for (let dx = -rx; dx <= rx; dx++) {
      const nx = dx / rx;
      const dy = -Math.round(Math.sqrt(Math.max(0, 1 - nx * nx)) * ry);
      px(ctx, cx + dx, ay + dy - 4, 1, 9, outCol);
    }
    const zoneFn = opts.zoneColor;
    for (let dx = -rx; dx <= rx; dx++) {
      const nx = dx / rx;
      const dy = -Math.round(Math.sqrt(Math.max(0, 1 - nx * nx)) * ry);
      const py = ay + dy;
      const u = Math.acos(Math.max(-1, Math.min(1, -nx))) / Math.PI;
      const pal = zoneFn(u);
      px(ctx, cx + dx, py - 2, 1, 1, pal[0]);
      px(ctx, cx + dx, py - 1, 1, 3, pal[1]);
      px(ctx, cx + dx, py + 2, 1, 1, pal[2]);
    }
    const ticks = opts.ticks || [];
    for (let ti = 0; ti < ticks.length; ti++) {
      const tk = ticks[ti];
      const tNx = -Math.cos(tk.u * Math.PI);
      const tx = cx + Math.round(tNx * rx);
      const ty = ay - Math.round(Math.sqrt(Math.max(0, 1 - tNx * tNx)) * ry);
      px(ctx, tx, ty - 2, 1, 5, "#1b2030");
      px(ctx, tx, ty - 3, 1, 1, tk.col || "#ffe875");
    }
    const cur = Math.max(0, Math.min(1, opts.cursor || 0));
    const cNx = -Math.cos(cur * Math.PI);
    const mx = cx + Math.round(cNx * rx);
    const my = ay - Math.round(Math.sqrt(Math.max(0, 1 - cNx * cNx)) * ry);
    const cs = opts.cursorStyle || { fill: "#ffd43b", inner: "#fff3a1", spark: "#fff7b8" };
    px(ctx, mx - 3, my - 4, 7, 9, outCol);
    px(ctx, mx - 2, my - 5, 5, 11, outCol);
    px(ctx, mx - 2, my - 3, 5, 7, cs.fill);
    px(ctx, mx - 1, my - 4, 3, 9, cs.inner);
    px(ctx, mx - 1, my - 2, 2, 3, "#ffffff");
    if (cs.spark) {
      const spY = my - 7 - (Math.floor((opts.t || 0) * 10) % 2);
      px(ctx, mx - 1, spY, 2, 2, cs.spark);
    }
  }

  const ARC_THEMES = {
    kettlebell:   { hi: "#9ef26d", body: "#4ec23a", sh: "#2c8a24", tick: "#7be058", curFill: "#7be838", curIn: "#b8ff66", spark: "#c8ff85", pip: "#8be640" },
    true_machine: { hi: "#8cf7dc", body: "#25b896", sh: "#177a63", tick: "#63e6be", curFill: "#28d1a8", curIn: "#96f7df", spark: "#b2ffe9", pip: "#38d9a9" },
    bench:        { hi: "#ffc078", body: "#e86a1c", sh: "#9e3f0c", tick: "#ffa94d", curFill: "#ff8533", curIn: "#ffd099", spark: "#ffe3bf", pip: "#ff922b" },
    bar:          { hi: "#ffb3c6", body: "#eb4678", sh: "#9e2249", tick: "#ff85a8", curFill: "#ff5c8a", curIn: "#ffc2d4", spark: "#ffd9e4", pip: "#ff6b9d" },
  };

  function drawStandardZoneArc(ctx, cx, ay, cursorVal, flashVal, theme, t) {
    const missFlash = flashVal < -0.15;
    const inZone = cursorVal >= 0.32 && cursorVal <= 0.68;
    const isCore = cursorVal >= 0.46 && cursorVal <= 0.54;
    drawStardewArc(ctx, {
      cx, ay, cursor: cursorVal, t,
      ticks: [
        { u: 0.32, col: theme.tick },
        { u: 0.46, col: "#ffe875" },
        { u: 0.54, col: "#ffe875" },
        { u: 0.68, col: theme.tick },
      ],
      zoneColor(u) {
        if (u >= 0.46 && u <= 0.54) return ["#fff8bd", "#f5c236", "#c48818"];
        if (u >= 0.32 && u <= 0.68) return [theme.hi, theme.body, theme.sh];
        if (missFlash) return ["#b84b5a", "#7a2837", "#4d1722"];
        return ["#48536e", "#31394d", "#222838"];
      },
      cursorStyle: isCore
        ? { fill: "#ffd43b", inner: "#fff3a1", spark: "#fff7b8" }
        : (inZone
          ? { fill: theme.curFill, inner: theme.curIn, spark: theme.spark }
          : { fill: "#c7d2eb", inner: "#eef3ff", spark: null }),
    });
  }

  function drawWidget(ctx, g, t) {
    if (!g) return;
    const cx = Math.round(g.wx != null ? g.wx : g.x);
    const cy = Math.round(g.wy != null ? g.wy : g.y);
    const topY = Math.round(cy - 78);
    const ay = topY + 2;

    if (g.gameId === "bar") {
      for (let i = 0; i < g.flyers.length; i++) {
        const fl = g.flyers[i];
        const p = Math.min(1, fl.p);
        const fx = Math.round(cx + (fl.idx - 1) * 18 * (1 - p));
        const fy = Math.round(cy - 16 - Math.sin(p * Math.PI) * 34 - p * 8);
        px(ctx, fx - 4, fy - 4, 8, 8, "#1b1420");
        px(ctx, fx - 3, fy - 3, 6, 6, fl.col);
        px(ctx, fx - 2, fy - 2, 2, 2, fl.hi);
        px(ctx, fx - 1, fy - 5, 3, 2, fl.leaf);
      }
      drawStandardZoneArc(ctx, cx, ay, g.beatPhase, g.flash, ARC_THEMES.bar, t);
      const shakesDone = Math.max(0, g.reps - 3);
      const slotGap = 12;
      const sx0 = cx - slotGap - 4;
      const sy0 = ay + 4;
      for (let i = 0; i < 3; i++) {
        const ix = sx0 + i * slotGap;
        const filled = g.reps > i;
        const shaken = shakesDone > i;
        px(ctx, ix - 1, sy0 - 1, 11, 11, shaken ? "#ffe066" : "#12151e");
        px(ctx, ix, sy0, 9, 9, shaken ? "#4d2338" : (filled ? "#2f2742" : "#1b1e2c"));
        if (filled) {
          const ing = BAR_INGREDIENTS[i];
          px(ctx, ix + 2, sy0 + 2, 5, 5, ing.col);
          px(ctx, ix + 2, sy0 + 2, 2, 2, ing.hi);
          px(ctx, ix + 3, sy0 + 1, 3, 1, ing.leaf);
        }
      }
      return;
    }

    if (g.gameId === "treadmill") {
      const dispPace = g.stumbleVisual > 0 ? 0.92 : g.pace;
      const isDanger = dispPace > 0.85 || g.stumbleVisual > 0;
      const isWarn = !isDanger && dispPace > 0.76;
      const isGold = !isDanger && dispPace >= 0.53 && dispPace <= 0.62;
      const isGreen = !isDanger && dispPace >= 0.39 && dispPace <= 0.76;
      const missFlash = g.flash < -0.15;
      drawStardewArc(ctx, {
        cx, ay, cursor: dispPace, t,
        ticks: [
          { u: 0.39, col: "#69db7c" },
          { u: 0.53, col: "#ffe875" },
          { u: 0.62, col: "#ffe875" },
          { u: 0.85, col: "#ff6b6b" },
        ],
        zoneColor(u) {
          if (u > 0.85) return missFlash ? ["#ffc9c9", "#fa5252", "#a61e1e"] : ["#ff9aa2", "#e03131", "#961b1b"];
          if (u > 0.76) return ["#ffd891", "#e88a25", "#9e5410"];
          if (u >= 0.53 && u <= 0.62) return ["#fff8bd", "#f5c236", "#c48818"];
          if (u >= 0.39) return ["#8cf7b4", "#32c26b", "#1e8546"];
          return ["#6882a8", "#415370", "#2b384d"];
        },
        cursorStyle: isDanger
          ? { fill: "#ff4d4d", inner: "#ffc9c9", spark: "#ff8787" }
          : (isGold
            ? { fill: "#ffd43b", inner: "#fff3a1", spark: "#fff7b8" }
            : (isGreen
              ? { fill: "#38d989", inner: "#b2f2bb", spark: "#d3f9d8" }
              : (isWarn
                ? { fill: "#ff922b", inner: "#ffd8a8", spark: "#ffe8cc" }
                : { fill: "#a5b8d4", inner: "#e7f0ff", spark: null }))),
      });
      const bw = 52;
      const bh = 5;
      const bx = Math.round(cx - bw / 2);
      const by = ay + 5;
      px(ctx, bx - 1, by - 1, bw + 2, bh + 2, "#12151e");
      px(ctx, bx, by, bw, bh, missFlash ? "#4d1a24" : "#1c2436");
      const fw = Math.round(Math.min(1, g.reps / g.goal) * bw);
      if (fw > 0) {
        px(ctx, bx, by, fw, bh, missFlash ? "#ff6b6b" : "#28c794");
        px(ctx, bx, by, fw, 1, missFlash ? "#ffc9c9" : "#8cf7d2");
      }
      px(ctx, bx + bw - 2, by, 2, bh, "#ffe066");
      return;
    }

    const theme = ARC_THEMES[g.gameId] || ARC_THEMES.bench;
    drawStandardZoneArc(ctx, cx, ay, g.cursor, g.flash, theme, t);
    drawPipRow(ctx, cx, ay + 5, g.reps, g.goal, theme.pip);
  }

  function getTagText(g) {
    if (!g) return "";
    if (g.feedbackTimer > 0.15 && g.lastFeedback) return `${g.title} · ${g.lastFeedback}`;
    if (g.gameId === "bar") {
      if (g.reps < 3) {
        const nextIng = BAR_INGREDIENTS[g.reps].name;
        return `БИТ-ШЕЙКЕР · ДОБАВЬ: ${nextIng.toUpperCase()} (${g.reps}/3)`;
      }
      return `БИТ-ШЕЙКЕР · ВЗБОЛТАЙ В РИТМ ${g.reps - 3}/3`;
    }
    if (g.gameId === "treadmill") {
      const m = Math.min(g.goal, Math.floor(g.reps));
      const hint = g.pace < 0.39 ? "УСКОРЬСЯ!" : (g.pace <= 0.76 ? "ДЕРЖИ РИТМ!" : "НЕ ПЕРЕЖМИ!");
      return `БЕГ · ${m}/${g.goal} М (${hint})`;
    }
    return `${g.title} · ${g.reps}/${g.goal}`;
  }

  function getTagPos(g) {
    if (!g) return { x: 0, y: 0 };
    const cx = Math.round(g.wx != null ? g.wx : g.x);
    const cy = Math.round(g.wy != null ? g.wy : g.y);
    return { x: cx, y: cy + (g.tagDy || -110) };
  }

  function getPromptInfo(g, isTouch) {
    if (!g) return null;
    if (g.gameId === "bar") {
      const shaking = g.reps >= 3;
      return {
        badge: shaking ? `БИТ-ШЕЙКЕР · ВЗБИВАЕМ ${g.reps - 3}/3` : `БИТ-ШЕЙКЕР · ИНГРЕДИЕНТЫ ${g.reps}/3`,
        title: isTouch
          ? (shaking ? "Жми кнопку в золотой дуге — взбиваем!" : "Жми кнопку, чтобы добавить ингредиент")
          : (shaking ? "Жми Пробел в золотой дуге — взбиваем!" : "Жми Пробел, чтобы добавить ингредиент"),
        actionText: shaking ? `ТРЯСТИ ${g.reps - 3}/3` : `ДОБАВИТЬ ${g.reps}/3`,
      };
    }
    if (g.gameId === "treadmill") {
      const m = Math.min(g.goal, Math.floor(g.reps));
      return {
        badge: `БЕГ 100М · ${m}/${g.goal} М`,
        title: isTouch
          ? "Тапай около 4 раз в секунду и держись зелёной зоны. Красная: -8 м."
          : "Пробел около 4 раз в секунду. Зелёная зона — темп, красная: -8 м.",
        actionText: `ТЕМП ${m}М`,
      };
    }
    if (g.gameId === "kettlebell") {
      return {
        badge: `ЗЕЛЁНАЯ ГИРЯ · ${g.reps}/${g.goal}`,
        title: isTouch
          ? "Лови гирю в золотой дуге. Чтобы отойти, сделай шаг"
          : "Лови гирю в золотой дуге. Чтобы отойти — стрелки",
        actionText: `МАХИ ${g.reps}/${g.goal}`,
      };
    }
    return {
      badge: `${g.title} · ${g.reps}/${g.goal}`,
      title: "Лови золотой центр дуги. Чтобы закончить, просто отойди",
      actionText: `ЖАТЬ ${g.reps}/${g.goal}`,
    };
  }

  window.GymCanvasGames = {
    create,
    update,
    hit,
    drawWidget,
    getTagPos,
    getTagText,
    getPromptInfo,
  };

  window.GymMiniGames = {
    open() {},
    close() {},
    isOpen() { return false; },
  };

  /* ==========================================================================
     PART 2: window.PermGames — 4 crisp 16-bit full-viewport Perm mini-games
     API: { open(gameId, { onComplete(result), onClose(), playSfx }), close(), isOpen() }
     ========================================================================== */
  let PG = null;
  const VW = 480;
  const VH = 270;

  function pgSfx(name, vol) {
    try {
      if (PG && typeof PG.playSfx === "function") PG.playSfx(name, vol);
      else if (typeof window.__playFoley === "function") window.__playFoley(name, vol);
    } catch (_) {}
  }

  function makeBtn(label, styleExtra) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    const font = getFontFamily();
    b.style.cssText =
      "display:inline-flex;align-items:center;justify-content:center;gap:6px;" +
      "min-height:44px;min-width:44px;padding:0 14px;box-sizing:border-box;" +
      `font-family:${font};font-size:16px;font-weight:400;line-height:16px;` +
      "color:#fff8ee;background:#241b35;border:2px solid #ffd070;border-radius:0;" +
      "box-shadow:0 0 0 2px #120d1c, 2px 2px 0 #120d1c;cursor:pointer;" +
      "text-shadow:2px 2px 0 #120d1c;-webkit-tap-highlight-color:transparent;" +
      "touch-action:manipulation;user-select:none;-webkit-user-select:none;" +
      (styleExtra || "");
    return b;
  }

  function clearControls() {
    if (!PG || !PG.controls) return;
    PG.controls.innerHTML = "";
  }

  function finishPermGame(result) {
    if (!PG || PG.finishing) return;
    PG.finishing = true;
    PG.result = result || { won: true };
    const cb = PG.onComplete;
    if (cb) {
      try { cb(PG.result); } catch (err) { if (window.console) console.error(err); }
    }
    closePermGame(true);
  }

  function closePermGame(silent) {
    if (!PG) return;
    const st = PG;
    PG = null;
    try { cancelAnimationFrame(st.raf); } catch (_) {}
    window.removeEventListener("keydown", st.onKeyDown, true);
    window.removeEventListener("resize", st.onResize);
    if (st.root && st.root.parentNode) st.root.parentNode.removeChild(st.root);
    if (!silent && typeof st.onClose === "function") {
      try { st.onClose(); } catch (_) {}
    }
  }

  function drawActorPortraitBox(ctx, who, x, y, sz, borderCol, t) {
    pixelRectOutline(ctx, x, y, sz, sz, "#1e162e", borderCol || "#ffd070", "#0f0a17");
    const S = window.PixelSprites;
    if (S && typeof S.drawPortrait16 === "function") {
      const pCanvas = document.createElement("canvas");
      pCanvas.width = 16;
      pCanvas.height = 16;
      const pctx = pCanvas.getContext("2d");
      pctx.imageSmoothingEnabled = false;
      S.drawPortrait16(pctx, { who, expr: "happy" }, t || 0);
      ctx.drawImage(pCanvas, x + 2, y + 2, sz - 4, sz - 4);
      return;
    }
    // Crisp fallback portrait
    if (who === "dasha") {
      px(ctx, x + 8, y + 6, sz - 16, sz - 12, "#5b3a29");
      px(ctx, x + 10, y + 10, sz - 20, sz - 22, "#f7d0ba");
      px(ctx, x + 14, y + 16, 4, 4, "#6b8250");
      px(ctx, x + sz - 18, y + 16, 4, 4, "#6b8250");
    } else if (who === "twix") {
      px(ctx, x + 10, y + 12, sz - 20, sz - 18, "#a8845c");
      px(ctx, x + 10, y + 6, 8, 8, "#a8845c");
      px(ctx, x + sz - 18, y + 6, 8, 8, "#a8845c");
      px(ctx, x + 14, y + 18, 4, 4, "#7b8c3b");
      px(ctx, x + sz - 18, y + 18, 4, 4, "#7b8c3b");
    } else {
      px(ctx, x + 10, y + 6, sz - 20, 10, "#d8b97c");
      px(ctx, x + 10, y + 12, sz - 20, sz - 22, "#f5cbb0");
      px(ctx, x + 14, y + 18, 4, 4, "#4a90d9");
      px(ctx, x + sz - 18, y + 18, 4, 4, "#4a90d9");
    }
  }

  /* ---------- Mini-game 1: rps_twix (Кто убирает за Твикс?) ---------- */
  const RPS_NAMES = { rock: "КАМЕНЬ", paper: "БУМАГА", scissors: "НОЖНИЦЫ" };
  const RPS_COUNTER = { rock: "paper", paper: "scissors", scissors: "rock" };
  const RPS_LOSER = { rock: "scissors", paper: "rock", scissors: "paper" };

  function drawPixelHand(ctx, choice, cx, cy, flip, scale, shakeY) {
    const s = scale || 2;
    const ox = Math.round(cx);
    const oy = Math.round(cy + (shakeY || 0));
    const dir = flip ? -1 : 1;
    const skin = "#f5cbb0";
    const sh = "#d69c7e";
    const out = "#21151d";
    const sleeve = flip ? "#4d3328" : "#8b95a3";
    const sleeveHi = flip ? "#6f4b3c" : "#b8c1cd";

    // Wrist sleeve
    const sx = flip ? ox + 10 * s : ox - 20 * s;
    px(ctx, sx, oy - 5 * s, 10 * s, 10 * s, out);
    px(ctx, sx + s, oy - 4 * s, 8 * s, 8 * s, sleeve);
    px(ctx, sx + s, oy - 4 * s, 8 * s, 2 * s, sleeveHi);

    if (choice === "rock") {
      px(ctx, ox - 8 * s, oy - 7 * s, 16 * s, 14 * s, out);
      px(ctx, ox - 7 * s, oy - 6 * s, 14 * s, 12 * s, skin);
      px(ctx, ox - 7 * s, oy + 2 * s, 14 * s, 4 * s, sh);
      // Knuckle creases
      for (let i = -4; i <= 4; i += 4) {
        px(ctx, ox + i * s, oy - 4 * s, s, 6 * s, sh);
      }
      px(ctx, ox - 4 * s, oy - 5 * s, 8 * s, 2 * s, "#ffeadb");
    } else if (choice === "paper") {
      px(ctx, ox - 10 * s, oy - 9 * s, 20 * s, 18 * s, out);
      px(ctx, ox - 9 * s, oy - 8 * s, 18 * s, 16 * s, skin);
      px(ctx, ox - 9 * s, oy + 4 * s, 18 * s, 4 * s, sh);
      // Extended fingers
      for (let f = -6; f <= 4; f += 4) {
        const fx = ox + (f + dir * 2) * s;
        px(ctx, fx, oy - 8 * s, s, 10 * s, out);
      }
      px(ctx, ox - 6 * s, oy - 7 * s, 10 * s, 2 * s, "#ffeadb");
    } else {
      // Scissors (two crisp extended V fingers)
      px(ctx, ox - 8 * s, oy - 6 * s, 14 * s, 12 * s, out);
      px(ctx, ox - 7 * s, oy - 5 * s, 12 * s, 10 * s, skin);
      px(ctx, ox - 7 * s, oy + 2 * s, 12 * s, 3 * s, sh);
      // Upper blade finger
      px(ctx, ox + (dir > 0 ? 4 : -14) * s, oy - 8 * s, 10 * s, 5 * s, out);
      px(ctx, ox + (dir > 0 ? 5 : -13) * s, oy - 7 * s, 8 * s, 3 * s, skin);
      // Lower blade finger
      px(ctx, ox + (dir > 0 ? 4 : -14) * s, oy - 1 * s, 10 * s, 5 * s, out);
      px(ctx, ox + (dir > 0 ? 5 : -13) * s, oy, 8 * s, 3 * s, skin);
    }
  }

  function setupRpsTwix() {
    const st = {
      phase: "choose", // choose | shake | reveal | march | done
      denisWins: 0,
      dashaWins: 0,
      goal: 2,
      round: 1,
      dPick: "rock",
      gPick: "paper",
      timer: 0,
      banner: "КНБ: КТО УБИРАЕТ ЛОТОК?",
      sub: "До 2 побед · Твикс следит",
      denisWonMatch: false,
      scoopX: 180,
    };
    PG.state = st;

    const rebuildButtons = () => {
      clearControls();
      if (st.phase === "choose") {
        [["rock", "КАМЕНЬ"], ["scissors", "НОЖНИЦЫ"], ["paper", "БУМАГА"]].forEach(([id, lbl]) => {
          const b = makeBtn(lbl, "border-color:#ff7aa2;min-width:110px;");
          b.addEventListener("click", () => pickMove(id));
          PG.controls.appendChild(b);
        });
      } else if (st.phase === "done") {
        const b = makeBtn(
          st.denisWonMatch ? "НУ ЛАДНО, ПОМОГУ ТВИКС" : "ИДУ УБИРАТЬ ЛОТОК",
          "border-color:#7be088;background:#1e3826;min-width:220px;"
        );
        b.addEventListener("click", () => {
          finishPermGame({
            won: true,
            denisWon: st.denisWonMatch,
            dashaWins: st.dashaWins,
            denisWins: st.denisWins,
          });
        });
        PG.controls.appendChild(b);
      }
    };

    const pickMove = (choice) => {
      if (st.phase !== "choose") return;
      pgSfx("click", 0.16);
      st.dPick = choice;
      // ~75% rigged in Dasha's favor so Denis hilariously cleans Twix's litter box!
      const roll = Math.random();
      if (roll < 0.72) st.gPick = RPS_COUNTER[choice];
      else if (roll < 0.88) st.gPick = choice;
      else st.gPick = RPS_LOSER[choice];
      st.phase = "shake";
      st.timer = 0.72;
      st.banner = "РАЗ... ДВА... ТРИ...";
      st.sub = "Твикс затаила дыхание у лотка!";
      rebuildButtons();
    };

    PG.onKey = (code) => {
      if (st.phase === "choose") {
        if (code === "Digit1" || code === "KeyA" || code === "ArrowLeft") pickMove("rock");
        else if (code === "Digit2" || code === "KeyS" || code === "ArrowDown") pickMove("scissors");
        else if (code === "Digit3" || code === "KeyD" || code === "ArrowRight") pickMove("paper");
      } else if (st.phase === "done" && (code === "Enter" || code === "Space")) {
        finishPermGame({
          won: true,
          denisWon: st.denisWonMatch,
          dashaWins: st.dashaWins,
          denisWins: st.denisWins,
        });
      }
    };

    PG.update = (dt) => {
      if (st.phase === "shake") {
        st.timer -= dt;
        if (st.timer <= 0) {
          st.phase = "reveal";
          st.timer = 1.45;
          if (st.dPick === st.gPick) {
            st.banner = "НИЧЬЯ! ПЕРЕИГРЫВАЕМ!";
            st.sub = `Оба выбрали: ${RPS_NAMES[st.dPick]}`;
            pgSfx("browse", 0.14);
          } else if (RPS_COUNTER[st.dPick] === st.gPick) {
            st.dashaWins += 1;
            pgSfx("action_miss", 0.18);
            st.banner = st.dashaWins >= st.goal
              ? "ДАША ПОБЕДИЛА! ДЕНИС ИДЁТ К ЛОТКУ!"
              : "ДАША ЗАБИРАЕТ РАУНД!";
            st.sub = `${RPS_NAMES[st.gPick]} бьёт ${RPS_NAMES[st.dPick]}!`;
          } else {
            st.denisWins += 1;
            pgSfx("ach", 0.16);
            st.banner = st.denisWins >= st.goal
              ? "НЕВЕРОЯТНАЯ ПОБЕДА ДЕНИСА!"
              : "ДЕНИС ВЫРВАЛ РАУНД!";
            st.sub = `${RPS_NAMES[st.dPick]} бьёт ${RPS_NAMES[st.gPick]}!`;
          }
        }
      } else if (st.phase === "reveal") {
        st.timer -= dt;
        if (st.timer <= 0) {
          if (st.dashaWins >= st.goal || st.denisWins >= st.goal) {
            st.denisWonMatch = st.denisWins >= st.goal;
            st.phase = "march";
            st.timer = st.denisWonMatch ? 0.6 : 1.5;
            st.scoopX = 116;
            st.banner = st.denisWonMatch
              ? "ЧУДО! ДЕНИС ПОБЕДИЛ!"
              : "ДЕНИС БЕРЁТ СОВОЧЕК И ИДЁТ УБИРАТЬ...";
            st.sub = st.denisWonMatch
              ? "Даша: «Но ты же любименький — поможешь?»"
              : "«Ну КАК ты опять угадала?! Ладно, Твикс, иду!»";
          } else {
            st.round += 1;
            st.phase = "choose";
            st.banner = `РАУНД ${st.round} — ВЫБИРАЙ!`;
            st.sub = "Лоток Твикс ждёт своего героя";
            rebuildButtons();
          }
        }
      } else if (st.phase === "march") {
        st.timer -= dt;
        if (!st.denisWonMatch) st.scoopX = Math.min(340, st.scoopX + dt * 150);
        if (st.timer <= 0) {
          st.phase = "done";
          rebuildButtons();
        }
      }
    };

    PG.render = (ctx, t) => {
      // Cozy warm apartment bathroom/hallway tile backdrop
      px(ctx, 0, 0, VW, VH, "#2a1e2e");
      for (let ty = 0; ty < 176; ty += 24) {
        for (let tx = 0; tx < VW; tx += 24) {
          px(ctx, tx, ty, 22, 22, ((tx + ty) / 24) % 2 === 0 ? "#473545" : "#3f2e3e");
        }
      }
      // Floor wood laminate
      px(ctx, 0, 176, VW, VH - 176, "#5c4738");
      for (let fy = 176; fy < VH; fy += 18) {
        px(ctx, 0, fy, VW, 16, fy % 36 === 0 ? "#856a54" : "#775e4a");
        px(ctx, 0, fy + 16, VW, 2, "#4a382b");
      }
      // Burgundy curtain strip left & floral accent right
      px(ctx, 0, 0, 26, 176, "#6e1c2b");
      px(ctx, 20, 0, 6, 176, "#9c2f42");
      px(ctx, VW - 26, 0, 26, 176, "#6e1c2b");

      // Header strip (ample horizontal padding for crisp fit)
      pixelRectOutline(ctx, 28, 14, VW - 56, 34, "#1e162b", "#ff7aa2", "#0d0914");
      drawCrispText(ctx, st.banner, VW / 2, 23, 16, { col: "#fff6dc", maxW: VW - 84 });

      // HP / Score Hearts
      drawActorPortraitBox(ctx, "denis", 46, 62, 48, "#74c0fc", t);
      drawActorPortraitBox(ctx, "dasha", VW - 94, 62, 48, "#ff7aa2", t);
      drawCrispText(ctx, "ДЕНИС", 70, 114, 8, { col: "#bfe4ff" });
      drawCrispText(ctx, "ДАША", VW - 70, 114, 8, { col: "#ffc2d6" });
      // Win pips
      for (let i = 0; i < st.goal; i++) {
        px(ctx, 104 + i * 16, 78, 12, 12, "#140e1f");
        px(ctx, 106 + i * 16, 80, 8, 8, i < st.denisWins ? "#4a90d9" : "#2f2a42");
        px(ctx, VW - 116 - i * 16, 78, 12, 12, "#140e1f");
        px(ctx, VW - 114 - i * 16, 80, 8, 8, i < st.dashaWins ? "#ff5c8a" : "#2f2a42");
      }

      // Arena Center Hands OR March to Twix's litter box!
      if (st.phase === "march" || st.phase === "done") {
        // Twix litter box on right (photo_6 inspired!)
        px(ctx, 356, 198, 66, 26, "#1f2432");
        px(ctx, 360, 202, 58, 18, "#3e5c76");
        px(ctx, 364, 204, 50, 10, "#9ab09e"); // clean litter
        px(ctx, 368, 206, 8, 4, "#c9d6cb");
        drawCrispText(ctx, "ЛОТОК ТВИКС", 389, 182, 8, { col: "#d2f5d8" });
        // Twix watching smugly
        if (window.PixelSprites && window.PixelSprites.drawPixelCat) {
          window.PixelSprites.drawPixelCat(ctx, 326, 188, 2, t, { facingLeft: true });
        } else {
          drawActorPortraitBox(ctx, "twix", 296, 152, 42, "#ffd070", t);
        }
        // Denis walking with litter scoop
        const bob = st.phase === "march" && !st.denisWonMatch ? Math.round(Math.abs(Math.sin(t * 14)) * 4) : 0;
        const sx = Math.round(st.scoopX);
        if (window.PixelSprites && window.PixelSprites.drawCharacter) {
          window.PixelSprites.drawCharacter(ctx, "denis", sx - 16, 168 - bob, 2, st.phase === "march" ? (Math.floor(t * 8) % 4) + 1 : 0, "winter", false, "right", { t });
        }
        if (!st.denisWonMatch) {
          // Pixel scoop
          px(ctx, sx + 18, 190 - bob, 16, 4, "#d0d7e3");
          px(ctx, sx + 30, 184 - bob, 10, 14, "#5c708a");
          px(ctx, sx + 32, 186 - bob, 6, 10, "#8fa8c7");
        }
      } else {
        const shake = st.phase === "shake" ? Math.round(Math.sin(t * 28) * 10) : 0;
        const showLeft = st.phase === "shake" ? "rock" : st.dPick;
        const showRight = st.phase === "shake" ? "rock" : st.gPick;
        drawPixelHand(ctx, showLeft, 174, 140, false, 2, shake);
        drawPixelHand(ctx, showRight, VW - 174, 140, true, 2, shake);
        drawCrispText(ctx, "VS", VW / 2, 128, 16, { col: "#ffe066", shadow: "#b82952" });
        // Twix referee below center
        drawActorPortraitBox(ctx, "twix", VW / 2 - 20, 176, 40, "#ffd070", t);
      }

      // Subtitle bar (ample padding so text never overflows)
      pixelRectOutline(ctx, 24, VH - 40, VW - 48, 28, "#181124", "#ffd070", "#0d0914");
      drawCrispText(ctx, st.sub, VW / 2, VH - 31, 8, { col: "#ffe8a3", maxW: VW - 72 });
    };

    rebuildButtons();
  }

  /* ---------- Mini-game 2: zvezda_shot (Стадион «Звезда»: «Попади в девятку!») ---------- */
  function setupZvezdaShot() {
    const st = {
      phase: "aimX", // aimX | aimY | fly | result | done
      aimX: 0.5,
      aimXDir: 1,
      aimY: 0.5,
      aimYDir: 1,
      shots: 0,
      maxShots: 5,
      goals: 0,
      topBins: 0,
      ballX: VW / 2,
      ballY: 222,
      ballScale: 1,
      flyT: 0,
      targetX: VW / 2,
      targetY: 90,
      keeperX: VW / 2,
      keeperDir: 1,
      keeperDive: 0,
      banner: "ПОПАДИ В ДЕВЯТКУ!",
      sub: "Шаг 1: зафиксируй направление (ТАП / ПРОБЕЛ)",
      outcomeText: "",
      resultTimer: 0,
    };
    PG.state = st;

    const goalL = 136;
    const goalR = 344;
    const goalT = 76;
    const goalB = 148;

    const doKickAction = () => {
      if (st.phase === "aimX") {
        pgSfx("click", 0.16);
        st.phase = "aimY";
        st.sub = "Шаг 2: высота удара — целься в угол!";
        updateBtn();
      } else if (st.phase === "aimY") {
        pgSfx("whoosh", 0.2);
        st.targetX = goalL + st.aimX * (goalR - goalL);
        st.targetY = goalT + (1 - st.aimY) * (goalB - goalT);
        st.flyT = 0;
        st.phase = "fly";
        // Keeper dives toward middle-ish or random corner so top bins beat him!
        st.keeperDive = st.targetX > VW / 2 + 26 ? (Math.random() < 0.6 ? 1 : -1) : (st.targetX < VW / 2 - 26 ? (Math.random() < 0.6 ? -1 : 1) : 0);
        updateBtn();
      } else if (st.phase === "done") {
        finishPermGame({ won: st.goals >= 2, goals: st.goals, topBins: st.topBins, shots: st.maxShots });
      }
    };

    const updateBtn = () => {
      clearControls();
      if (st.phase === "aimX" || st.phase === "aimY") {
        const b = makeBtn(
          st.phase === "aimX" ? "НАПРАВЛЕНИЕ" : "УДАР!",
          `border-color:${st.phase === "aimX" ? "#ffe066" : "#ff5c5c"};min-width:190px;`
        );
        b.addEventListener("click", doKickAction);
        PG.controls.appendChild(b);
      } else if (st.phase === "done") {
        const b = makeBtn("ЗАВЕРШИТЬ МАТЧ", "border-color:#7be088;background:#1e3826;min-width:190px;");
        b.addEventListener("click", doKickAction);
        PG.controls.appendChild(b);
      }
    };

    PG.onKey = (code) => {
      if (code === "Space" || code === "Enter") doKickAction();
    };

    PG.update = (dt) => {
      if (st.phase === "aimX") {
        st.aimX += st.aimXDir * dt * 1.15;
        if (st.aimX >= 1) { st.aimX = 1; st.aimXDir = -1; }
        if (st.aimX <= 0) { st.aimX = 0; st.aimXDir = 1; }
        st.keeperX = VW / 2 + Math.sin(PG.t * 2.2) * 34;
      } else if (st.phase === "aimY") {
        st.aimY += st.aimYDir * dt * 1.35;
        if (st.aimY >= 1) { st.aimY = 1; st.aimYDir = -1; }
        if (st.aimY <= 0) { st.aimY = 0; st.aimYDir = 1; }
        st.keeperX = VW / 2 + Math.sin(PG.t * 2.5) * 40;
      } else if (st.phase === "fly") {
        st.flyT += dt * 1.9;
        const p = Math.min(1, st.flyT);
        const arc = Math.sin(p * Math.PI) * 36;
        st.ballX = VW / 2 + (st.targetX - VW / 2) * p;
        st.ballY = 222 + (st.targetY - 222) * p - arc;
        st.ballScale = 1 - p * 0.45;
        st.keeperX += st.keeperDive * dt * 88;
        st.keeperX = Math.max(goalL + 22, Math.min(goalR - 22, st.keeperX));
        if (p >= 1) {
          st.shots += 1;
          const isTopLeft = st.targetX < goalL + 48 && st.targetY < goalT + 28;
          const isTopRight = st.targetX > goalR - 48 && st.targetY < goalT + 28;
          const isTopBin = isTopLeft || isTopRight;
          const saved = !isTopBin && Math.abs(st.targetX - st.keeperX) < 26 && st.targetY > goalT + 14;
          const post = st.targetX < goalL + 6 || st.targetX > goalR - 6 || st.targetY < goalT + 4;
          if (post) {
            pgSfx("action_miss", 0.2);
            st.outcomeText = "ШТАНГА! ПОЧТИ!";
          } else if (saved) {
            pgSfx("action_miss", 0.18);
            st.outcomeText = "ВРАТАРЬ ПОТАЩИЛ!";
          } else if (isTopBin) {
            st.goals += 1;
            st.topBins += 1;
            pgSfx("ach", 0.24);
            st.outcomeText = "ГОООЛ! ПРЯМО В ДЕВЯТКУ!";
          } else {
            st.goals += 1;
            pgSfx("clink", 0.2);
            st.outcomeText = "ГОООЛ! ОТЛИЧНЫЙ УДАР!";
          }
          st.banner = st.outcomeText;
          st.sub = `Счёт: ${st.goals} / ${st.shots} (девяток: ${st.topBins})`;
          st.phase = "result";
          st.resultTimer = 1.2;
          updateBtn();
        }
      } else if (st.phase === "result") {
        st.resultTimer -= dt;
        if (st.resultTimer <= 0) {
          st.ballX = VW / 2;
          st.ballY = 222;
          st.ballScale = 1;
          st.keeperDive = 0;
          if (st.shots >= st.maxShots) {
            st.phase = "done";
            st.banner = st.goals >= 3 ? "ДЕНИС #23 — ГЕРОЙ «ЗВЕЗДЫ»!" : "ОТЛИЧНАЯ РАЗМИНКА!";
            st.sub = `Итог: ${st.goals} голов из ${st.maxShots} · девяток: ${st.topBins}`;
          } else {
            st.phase = "aimX";
            st.banner = `УДАР ${st.shots + 1} ИЗ ${st.maxShots}`;
            st.sub = "Фиксируй направление (ТАП / ПРОБЕЛ)";
          }
          updateBtn();
        }
      }
    };

    const drawPixelKeeper = (ctx, kx, ky, dive, t) => {
      const tilt = dive * 8;
      // Boots & legs
      px(ctx, kx - 6, ky + 14, 5, 10, "#1d2028");
      px(ctx, kx + 1, ky + 14, 5, 10, "#1d2028");
      px(ctx, kx - 7, ky + 22, 6, 4, "#2c313d");
      px(ctx, kx + 1, ky + 22, 6, 4, "#2c313d");
      // Shorts
      px(ctx, kx - 8, ky + 6, 16, 10, "#1a1c22");
      // Yellow-green keeper jersey
      px(ctx, kx - 9, ky - 10, 18, 18, "#182b1d");
      px(ctx, kx - 8, ky - 9, 16, 16, "#38b86a");
      px(ctx, kx - 6, ky - 8, 12, 4, "#74f0a0");
      // Head + hair + eyes
      px(ctx, kx - 6, ky - 21, 12, 12, "#241914");
      px(ctx, kx - 5, ky - 19, 10, 9, "#f5cbb0");
      px(ctx, kx - 5, ky - 21, 10, 4, "#593e2e");
      px(ctx, kx - 3, ky - 15, 2, 2, "#1c1c24");
      px(ctx, kx + 1, ky - 15, 2, 2, "#1c1c24");
      // Outstretched gloves
      const armBob = Math.round(Math.sin(t * 7) * 2);
      px(ctx, kx - 18 + Math.min(0, tilt), ky - 8 + armBob, 10, 5, "#38b86a");
      px(ctx, kx - 22 + Math.min(0, tilt), ky - 10 + armBob, 6, 8, "#fff2e6");
      px(ctx, kx + 8 + Math.max(0, tilt), ky - 8 - armBob, 10, 5, "#38b86a");
      px(ctx, kx + 16 + Math.max(0, tilt), ky - 10 - armBob, 6, 8, "#fff2e6");
    };

    PG.render = (ctx, t) => {
      // Crisp sky + textured Perm apartments behind stands (photo_10 inspired)
      px(ctx, 0, 0, VW, 52, "#5282bd");
      px(ctx, 0, 24, VW, 28, "#7eaddc");
      [[30, 14, 48, 38, "#9e8e85"], [212, 8, 56, 44, "#cfd4dc"], [378, 12, 62, 40, "#a15842"]].forEach(([bx, by, bw, bh, bc]) => {
        px(ctx, bx, by, bw, bh, bc);
        for (let wy = by + 6; wy < by + bh - 6; wy += 9) {
          for (let wx = bx + 6; wx < bx + bw - 8; wx += 10) {
            px(ctx, wx, wy, 5, 5, "rgba(255,244,200,0.45)");
          }
        }
      });
      // Stadium floodlight towers left & right
      [14, VW - 26].forEach((tx) => {
        px(ctx, tx, 8, 12, 44, "#2c3442");
        px(ctx, tx - 4, 4, 20, 10, "#1c212c");
        px(ctx, tx - 2, 6, 16, 6, Math.sin(t * 2.4) > -0.5 ? "#fff7c9" : "#ffe082");
        pixelDisc(ctx, tx + 6, 9, 14, 10, "rgba(255,244,180,0.18)", 2);
      });

      // Red-black-white «АМКАР ПЕРМЬ» stands + crowd dots!
      px(ctx, 0, 46, VW, 42, "#dfe3e8");
      for (let sy = 50; sy < 86; sy += 6) px(ctx, 0, sy, VW, 2, "#b5bdc7");
      px(ctx, 38, 56, 152, 8, "#c8232c");
      px(ctx, 56, 66, 130, 6, "#1f1f26");
      px(ctx, 290, 56, 152, 8, "#c8232c");
      px(ctx, 296, 66, 130, 6, "#1f1f26");
      // Animated cheering crowd pixels along stands
      for (let ci = 0; ci < 26; ci++) {
        const cx0 = 16 + ci * 18;
        const hop = Math.round(Math.abs(Math.sin(t * 5 + ci * 0.7)) * 2);
        const scarf = ci % 3 === 0 ? "#c8232c" : (ci % 3 === 1 ? "#1f1f26" : "#fff5e6");
        px(ctx, cx0, 74 - hop, 5, 5, scarf);
        px(ctx, cx0 + 1, 70 - hop, 3, 4, "#f0c8a8");
      }
      drawCrispText(ctx, "АМКАР   ПЕРМЬ", VW / 2, 54, 8, { col: "#fff6ee", out: "#1e1624" });

      // Lush green Stadion Zvezda pitch with white markings
      px(ctx, 0, 88, VW, VH - 88, "#3e8e38");
      for (let gy = 88; gy < VH; gy += 16) px(ctx, 0, gy, VW, 8, "#479c40");
      px(ctx, 84, 146, VW - 168, 3, "#f2f7f0");
      px(ctx, 84, 146, 3, 98, "#f2f7f0");
      px(ctx, VW - 87, 146, 3, 98, "#f2f7f0");

      // Goal net + white posts
      px(ctx, goalL, goalT, goalR - goalL, goalB - goalT, "rgba(25,35,40,0.32)");
      for (let nx = goalL; nx <= goalR; nx += 12) px(ctx, nx, goalT, 1, goalB - goalT, "rgba(245,250,255,0.42)");
      for (let ny = goalT; ny <= goalB; ny += 10) px(ctx, goalL, ny, goalR - goalL, 1, "rgba(245,250,255,0.42)");

      // Crisp open glowing target rings («девятка»!) — NOT solid yellow boxes
      const gPulse = Math.sin(t * 7) > 0 ? "#fff8c2" : "#ffd040";
      [[goalL + 22, goalT + 17], [goalR - 22, goalT + 17]].forEach(([rx0, ry0]) => {
        pixelDisc(ctx, rx0, ry0, 14, 12, "rgba(255,212,64,0.18)", 2);
        // Outer ring
        for (let a = 0; a < 16; a++) {
          const ang = (a / 16) * Math.PI * 2;
          px(ctx, Math.round(rx0 + Math.cos(ang) * 12) - 1, Math.round(ry0 + Math.sin(ang) * 10) - 1, 3, 3, gPulse);
        }
        // Inner ring + bullseye glint
        for (let a = 0; a < 8; a++) {
          const ang = (a / 8) * Math.PI * 2;
          px(ctx, Math.round(rx0 + Math.cos(ang) * 6), Math.round(ry0 + Math.sin(ang) * 5), 2, 2, "#ff6b6b");
        }
        px(ctx, rx0 - 1, ry0 - 1, 3, 3, "#ffffff");
      });
      // Posts
      px(ctx, goalL - 4, goalT - 4, goalR - goalL + 8, 6, "#1f2530");
      px(ctx, goalL - 2, goalT - 2, goalR - goalL + 4, 4, "#ffffff");
      px(ctx, goalL - 4, goalT - 4, 6, goalB - goalT + 6, "#1f2530");
      px(ctx, goalL - 2, goalT - 2, 4, goalB - goalT + 4, "#ffffff");
      px(ctx, goalR - 2, goalT - 4, 6, goalB - goalT + 6, "#1f2530");
      px(ctx, goalR, goalT - 2, 4, goalB - goalT + 4, "#ffffff");

      // Animated pixel goalkeeper!
      drawPixelKeeper(ctx, Math.round(st.keeperX), goalB - 24, st.keeperDive, t);

      // Aim reticle
      if (st.phase === "aimX" || st.phase === "aimY") {
        const ax = Math.round(goalL + st.aimX * (goalR - goalL));
        const ay = Math.round(st.phase === "aimX" ? (goalT + goalB) / 2 : goalT + (1 - st.aimY) * (goalB - goalT));
        px(ctx, ax - 10, ay - 2, 20, 4, "#14101c");
        px(ctx, ax - 2, ay - 10, 4, 20, "#14101c");
        px(ctx, ax - 8, ay - 1, 16, 2, "#ffe066");
        px(ctx, ax - 1, ay - 8, 2, 16, "#ffe066");
      }

      // Football ball with shadow
      const br = Math.max(4, Math.round(10 * st.ballScale));
      pixelDisc(ctx, st.ballX, st.ballY + br + 4, br, Math.max(2, Math.round(br * 0.35)), "rgba(12,24,14,0.4)", 2);
      pixelDisc(ctx, st.ballX, st.ballY, br, br, "#1a1c22", 2);
      pixelDisc(ctx, st.ballX, st.ballY, Math.max(2, br - 2), Math.max(2, br - 2), "#f5f7fa", 2);
      px(ctx, Math.round(st.ballX - 2), Math.round(st.ballY - 2), 4, 4, "#1a1c22");

      // Header & scoreboard
      pixelRectOutline(ctx, 48, 8, VW - 96, 28, "#1b1426", "#c8232c", "#0c0812");
      drawCrispText(ctx, st.banner, VW / 2, 14, 16, { col: "#fff6dc", maxW: VW - 110 });
      drawCrispText(ctx, `ГОЛЫ: ${st.goals}/${st.maxShots}`, 76, 240, 8, { col: "#ffe066" });
      drawCrispText(ctx, st.sub, VW / 2, 246, 8, { col: "#e6fff0", maxW: VW - 160 });
    };

    updateBtn();
  }

  /* ---------- Mini-game 3: cs2_arena (ARENA 24/7 Premium 5h CS2) ---------- */
  function setupCs2Arena() {
    const st = {
      phase: "play", // play | done
      score: 0,
      targetScore: 8,
      timeLeft: 20,
      roundScore: "7:11",
      callout: "ДАША: НА Б! ПРИКРЫВАЙ, ЛЮБИМЕНЬКИЙ!",
      targets: [],
      spawnCd: 0.25,
      hitFlash: 0,
      shots: 0,
      won: false,
    };
    PG.state = st;

    const sites = [
      { x: 108, y: 104, name: "МИД" },
      { x: 240, y: 92, name: "ШОРТ" },
      { x: 368, y: 108, name: "ЛОНГ" },
      { x: 152, y: 170, name: "АНДЕР" },
      { x: 288, y: 172, name: "КТ" },
      { x: 382, y: 162, name: "ПЛЕНТ Б" },
    ];
    const callouts = [
      "ДЕНИС: КРАСАВА! -1!",
      "ДАША: НУЖНА ПОБЕДА РАДИ КУРИЦЫ!",
      "ДЕНИС: ЧИСТЫЙ ХЕДШОТ!",
      "ДАША: ЕЩЁ ОДИН И 13:7!",
      "ДЕНИС: PREMIUM 5Ч В ДЕЛЕ!",
    ];

    const spawnTarget = () => {
      if (st.targets.length >= 2) return;
      const spot = sites[Math.floor(Math.random() * sites.length)];
      st.targets.push({
        x: spot.x + Math.round((Math.random() - 0.5) * 32),
        y: spot.y + Math.round((Math.random() - 0.5) * 18),
        name: spot.name,
        life: 2.3,
        maxLife: 2.3,
        r: 18,
      });
    };

    const hitAt = (vx, vy) => {
      if (st.phase !== "play") return;
      st.shots += 1;
      for (let i = st.targets.length - 1; i >= 0; i--) {
        const tg = st.targets[i];
        if (Math.hypot(vx - tg.x, vy - tg.y) <= tg.r + 14) {
          st.targets.splice(i, 1);
          st.score += 1;
          st.hitFlash = 0.25;
          pgSfx("clink", 0.2);
          st.callout = callouts[st.score % callouts.length];
          st.roundScore = `${Math.min(13, 7 + Math.round(st.score * 0.75))}:7`;
          if (st.score >= st.targetScore) {
            st.won = true;
            st.phase = "done";
            st.roundScore = "13:7";
            st.callout = "КЛАТЧ ВЗЯТ! 13:7 — ПОБЕДА В «АРЕНЕ 24/7»!";
            pgSfx("ach", 0.24);
            rebuildButtons();
          }
          return;
        }
      }
      pgSfx("action_miss", 0.14);
    };

    const rebuildButtons = () => {
      clearControls();
      if (st.phase === "play") {
        const hint = makeBtn("ЖМИ ПО ЦЕЛЯМ НА ЭКРАНЕ!", "border-color:#ffdb3b;background:#2b2314;min-width:250px;opacity:0.9;");
        hint.addEventListener("click", () => {
          if (st.targets[0]) hitAt(st.targets[0].x, st.targets[0].y);
        });
        PG.controls.appendChild(hint);
      } else {
        const b = makeBtn("ЗАБРАТЬ ПОБЕДУ 13:7", "border-color:#7be088;background:#1e3826;min-width:220px;");
        b.addEventListener("click", () => {
          finishPermGame({ won: true, score: st.score, shots: st.shots });
        });
        PG.controls.appendChild(b);
      }
    };

    PG.onCanvasTap = (vx, vy) => hitAt(vx, vy);
    PG.onKey = (code) => {
      if (st.phase === "play" && (code === "Space" || code === "Enter") && st.targets[0]) {
        hitAt(st.targets[0].x, st.targets[0].y);
      } else if (st.phase === "done" && (code === "Space" || code === "Enter")) {
        finishPermGame({ won: true, score: st.score, shots: st.shots });
      }
    };

    PG.update = (dt) => {
      if (st.hitFlash > 0) st.hitFlash = Math.max(0, st.hitFlash - dt);
      if (st.phase !== "play") return;
      st.timeLeft -= dt;
      st.spawnCd -= dt;
      if (st.spawnCd <= 0) {
        spawnTarget();
        st.spawnCd = 0.72;
      }
      for (let i = st.targets.length - 1; i >= 0; i--) {
        st.targets[i].life -= dt;
        if (st.targets[i].life <= 0) st.targets.splice(i, 1);
      }
      if (st.timeLeft <= 0) {
        st.timeLeft = 0;
        st.won = st.score >= 5;
        st.phase = "done";
        st.callout = st.won
          ? "КЛАТЧ ВЗЯТ! ОТЛИЧНАЯ КАТКА!"
          : "НА РАЗМИНКЕ БЫЛО! ЕЩЁ ЧАСИК PREMIUM?";
        pgSfx(st.won ? "ach" : "browse", 0.2);
        rebuildButtons();
      }
    };

    PG.render = (ctx, t) => {
      // Cyber-club ARENA 24/7 yellow/blue frame (photo_21 inspired)
      px(ctx, 0, 0, VW, VH, "#11131a");
      px(ctx, 0, 0, VW, 4, "#f2d03b");
      px(ctx, 0, VH - 4, VW, 4, "#f2d03b");

      // Mirage-inspired desert arena sky + sunlit sandstone walls & arches!
      px(ctx, 24, 42, VW - 48, VH - 82, "#d1b389");
      px(ctx, 24, 42, VW - 48, 30, "#4a78a3");
      px(ctx, 24, 62, VW - 48, 10, "#75a3cc");
      // Distant dome & palace rooftops
      px(ctx, 180, 56, 76, 30, "#bfa078");
      pixelDisc(ctx, 218, 56, 18, 10, "#a8875e", 2);
      px(ctx, 320, 60, 88, 26, "#b8966e");

      // Sandstone back wall & arched colonnade (Mid/Apps vibes!)
      px(ctx, 24, 72, VW - 48, 74, "#c29e70");
      for (let by = 78; by < 144; by += 12) px(ctx, 24, by, VW - 48, 1, "rgba(110,80,50,0.22)");
      [66, 152, 238, 324, 392].forEach((ax) => {
        px(ctx, ax, 88, 42, 58, "#8c6d4a");
        pixelDisc(ctx, ax + 21, 90, 21, 14, "#59432d", 2);
        px(ctx, ax + 2, 92, 38, 54, "#3b2c20");
      });
      // Sunlit ground courtyard + diagonal warm shadow
      px(ctx, 24, 146, VW - 48, VH - 186, "#d9be95");
      px(ctx, 24, 146, VW - 48, 6, "rgba(80,56,34,0.28)");
      // Subtle floor stone paving seams
      for (let fy = 164; fy < VH - 40; fy += 18) px(ctx, 24, fy, VW - 48, 1, "rgba(110,84,56,0.18)");
      // Painted red A/B bombsite markings
      px(ctx, 350, 182, 46, 26, "rgba(217,43,50,0.28)");
      drawCrispText(ctx, "B", 373, 187, 16, { col: "#ff5c66", out: "#2e1214" });
      drawCrispText(ctx, "A", 92, 187, 16, { col: "#ffe066", out: "#2e2412" });

      // Detailed wooden slatted CS2 bombsite crates with diagonal braces!
      const drawCrate = (cx, cy, cw, ch) => {
        px(ctx, cx + 3, cy + 4, cw, ch, "rgba(40,28,16,0.32)"); // shadow
        px(ctx, cx, cy, cw, ch, "#4a331d");
        px(ctx, cx + 2, cy + 2, cw - 4, ch - 4, "#9e7343");
        px(ctx, cx + 2, cy + 2, cw - 4, 6, "#c49660");
        for (let sx = cx + 8; sx < cx + cw - 4; sx += 10) px(ctx, sx, cy + 2, 2, ch - 4, "#6e4d2c");
        px(ctx, cx + 2, cy + ch / 2 - 1, cw - 4, 3, "#5e4124");
      };
      drawCrate(58, 144, 48, 36);
      drawCrate(106, 154, 34, 26);
      drawCrate(204, 134, 52, 34);
      drawCrate(324, 144, 54, 36);

      // Corner Mini Tactical Radar HUD (top-left inside viewport)
      pixelRectOutline(ctx, 32, 48, 52, 44, "rgba(18,24,34,0.88)", "#72efdd", "#090b10");
      px(ctx, 36, 54, 44, 32, "rgba(60,92,88,0.45)");
      px(ctx, 42, 58, 12, 10, "#91ab99");
      px(ctx, 60, 62, 14, 12, "#91ab99");
      // Denis & Dasha friendly cyan dots + enemy pulsing red pings
      px(ctx, 56, 78, 3, 3, "#72efdd");
      px(ctx, 60, 76, 3, 3, "#ff5c8a");
      st.targets.forEach((tg) => {
        const rx = Math.round(36 + (tg.x / VW) * 44);
        const ry = Math.round(54 + (tg.y / VH) * 32);
        px(ctx, rx, ry, 3, 3, Math.sin(t * 9) > 0 ? "#ff4d4d" : "#ffd040");
      });

      // Hit flash border
      if (st.hitFlash > 0) {
        px(ctx, 24, 42, VW - 48, 4, "#69ff97");
        px(ctx, 24, VH - 44, VW - 48, 4, "#69ff97");
      }

      // Targets (retro pixel enemy silhouettes with green crosshair highlight!)
      for (let i = 0; i < st.targets.length; i++) {
        const tg = st.targets[i];
        const ratio = Math.max(0.2, tg.life / tg.maxLife);
        pixelDisc(ctx, tg.x, tg.y, 16, 16, "#14101c", 2);
        pixelDisc(ctx, tg.x, tg.y, 13, 13, "#d92b32", 2);
        pixelDisc(ctx, tg.x, tg.y, 8, 8, "#fff5e6", 2);
        pixelDisc(ctx, tg.x, tg.y, 4, 4, "#d92b32", 2);
        // Shrinking timer ring bar
        px(ctx, tg.x - 14, tg.y + 18, 28, 4, "#111");
        px(ctx, tg.x - 14, tg.y + 18, Math.round(28 * ratio), 4, "#f2d03b");
        drawCrispText(ctx, tg.name, tg.x, tg.y - 28, 8, { col: "#fff6dc" });
      }

      // Top CS2 scoreboard bar
      pixelRectOutline(ctx, 24, 8, VW - 48, 28, "#171a24", "#f2d03b", "#090a10");
      drawCrispText(ctx, `ARENA 24/7  ·  ${st.roundScore}`, 110, 14, 12, { col: "#f2d03b", align: "left" });
      drawCrispText(ctx, `ФРАГИ: ${st.score}/${st.targetScore}   ${Math.ceil(st.timeLeft)}С`, VW - 36, 14, 12, { col: "#72efdd", align: "right" });

      // Side-by-side Denis & Dasha callout banner
      pixelRectOutline(ctx, 24, VH - 34, VW - 48, 26, "#191c28", "#ff5c8a", "#090a10");
      drawCrispText(ctx, st.callout, VW / 2, VH - 28, 8, { col: "#fff6dc", maxW: VW - 64 });
    };

    rebuildButtons();
  }

  /* ---------- Mini-game 4: dance_10studio (10studio Rhythm Dance) ---------- */
  function setupDance10Studio() {
    const laneCols = ["#ff5c8a", "#ffe066", "#59d9a6", "#74b8ff"];
    const laneLabels = ["L", "D", "U", "R"];
    const laneArrows = ["<", "v", "^", ">"];
    const st = {
      phase: "play", // play | done
      notes: [],
      nextSpawn: 0.3,
      score: 0,
      hits: 0,
      goal: 12,
      misses: 0,
      combo: 0,
      feedback: "ТАНЦУЙ В РИТМ!",
      fbTimer: 0,
      dashaBounce: 0,
      laneFlash: [0, 0, 0, 0],
    };
    PG.state = st;

    const hitY = 202;
    const laneX = (i) => 162 + i * 52;

    const pressLane = (lane) => {
      if (st.phase === "done") {
        finishPermGame({ won: true, score: st.score, hits: st.hits });
        return;
      }
      st.laneFlash[lane] = 0.25;
      let bestIdx = -1;
      let bestDist = 34;
      for (let i = 0; i < st.notes.length; i++) {
        const n = st.notes[i];
        if (n.lane !== lane || n.hit) continue;
        const d = Math.abs(n.y - hitY);
        if (d < bestDist) { bestDist = d; bestIdx = i; }
      }
      if (bestIdx >= 0) {
        const n = st.notes[bestIdx];
        n.hit = true;
        st.hits += 1;
        st.combo += 1;
        const perfect = bestDist < 14;
        st.score += perfect ? 150 : 100;
        st.feedback = perfect ? "ИДЕАЛЬНО!" : "В РИТМ!";
        st.fbTimer = 0.55;
        st.dashaBounce = 1;
        pgSfx("clink", 0.16);
        if (st.hits >= st.goal) {
          st.phase = "done";
          st.feedback = "СВЯЗКА НА 100%! КРАСОТА!";
          pgSfx("ach", 0.22);
          rebuildButtons();
        }
      } else {
        st.combo = 0;
        st.feedback = "МИМО!";
        st.fbTimer = 0.4;
        pgSfx("action_miss", 0.12);
      }
    };

    const rebuildButtons = () => {
      clearControls();
      if (st.phase === "play") {
        laneArrows.forEach((lbl, idx) => {
          const b = makeBtn(lbl, `border-color:${laneCols[idx]};min-width:68px;min-height:48px;font-size:20px;`);
          b.addEventListener("pointerdown", (e) => { e.preventDefault(); pressLane(idx); });
          PG.controls.appendChild(b);
        });
      } else {
        const b = makeBtn("ЗАВЕРШИТЬ ТАНЕЦ", "border-color:#7be088;background:#1e3826;min-width:210px;");
        b.addEventListener("click", () => finishPermGame({ won: true, score: st.score, hits: st.hits }));
        PG.controls.appendChild(b);
      }
    };

    PG.onKey = (code) => {
      if (st.phase === "done" && (code === "Space" || code === "Enter")) {
        finishPermGame({ won: true, score: st.score, hits: st.hits });
        return;
      }
      if (code === "ArrowLeft" || code === "KeyA") pressLane(0);
      else if (code === "ArrowDown" || code === "KeyS") pressLane(1);
      else if (code === "ArrowUp" || code === "KeyW") pressLane(2);
      else if (code === "ArrowRight" || code === "KeyD") pressLane(3);
    };

    PG.update = (dt) => {
      for (let i = 0; i < 4; i++) st.laneFlash[i] = Math.max(0, st.laneFlash[i] - dt);
      if (st.fbTimer > 0) st.fbTimer = Math.max(0, st.fbTimer - dt);
      st.dashaBounce = Math.max(0, st.dashaBounce - dt * 3.5);
      if (st.phase !== "play") return;
      st.nextSpawn -= dt;
      if (st.nextSpawn <= 0 && st.hits + st.notes.length < st.goal + 6) {
        const lane = Math.floor(Math.random() * 4);
        st.notes.push({ lane, y: 52, hit: false });
        st.nextSpawn = 0.62;
      }
      for (let i = st.notes.length - 1; i >= 0; i--) {
        const n = st.notes[i];
        n.y += dt * 96;
        if (n.hit) st.notes.splice(i, 1);
        else if (n.y > hitY + 38) {
          st.misses += 1;
          st.combo = 0;
          st.notes.splice(i, 1);
        }
      }
    };

    PG.render = (ctx, t) => {
      // Stylish 10studio warm parquet + full-wall mirror
      px(ctx, 0, 0, VW, 168, "#292336");
      px(ctx, 20, 26, VW - 40, 118, "#6a829e");
      px(ctx, 22, 28, VW - 44, 18, "#9ab6d4");
      // Mirror diagonal gleam
      const gx = 40 + Math.round(((t * 60) % (VW - 120)));
      px(ctx, gx, 28, 18, 114, "rgba(255,255,255,0.16)");
      // Wood studio floor
      px(ctx, 0, 168, VW, VH - 168, "#9e7045");
      for (let fy = 168; fy < VH; fy += 16) {
        px(ctx, 0, fy, VW, 14, fy % 32 === 0 ? "#ba8754" : "#ad7a49");
        px(ctx, 0, fy + 14, VW, 2, "#754f2b");
      }

      // Left: Dasha dancing live! Right: Denis cheering from bench!
      const dHop = Math.round(st.dashaBounce * 10 + Math.abs(Math.sin(t * 5.2)) * 3);
      if (window.PixelSprites && window.PixelSprites.drawCharacter) {
        window.PixelSprites.drawCharacter(ctx, "dasha", 56, 134 - dHop, 2.2, (Math.floor(t * 6) % 4) + 1, "spring", false, "down", { t });
        window.PixelSprites.drawCharacter(ctx, "denis", VW - 96, 138, 2.1, 0, "spring", true, "left", { t });
      }
      if (st.combo >= 2 && window.PixelSprites && window.PixelSprites.drawPixelHeart) {
        window.PixelSprites.drawPixelHeart(ctx, VW - 88, 108 + Math.round(Math.sin(t * 7) * 4), 2, "#ff4d6d", "#ffd0d9");
      }
      drawCrispText(ctx, "ДАША", 72, 224, 8, { col: "#ffc2d6" });
      drawCrispText(ctx, "ДЕНИС", VW - 78, 224, 8, { col: "#bfe4ff" });

      // 4-lane rhythm highway
      pixelRectOutline(ctx, 132, 46, 216, 186, "rgba(18,14,28,0.88)", "#ff7aa2", "#090612");
      for (let i = 0; i < 4; i++) {
        const lx = laneX(i);
        px(ctx, lx - 18, 48, 36, 182, st.laneFlash[i] > 0 ? "rgba(255,255,255,0.2)" : "rgba(255,255,255,0.04)");
        // Hit zone pad
        pixelRectOutline(ctx, lx - 16, hitY - 12, 32, 24, st.laneFlash[i] > 0 ? laneCols[i] : "#1d1830", laneCols[i], "#0e0a18");
        drawCrispText(ctx, laneArrows[i], lx, hitY - 8, 16, { col: "#fff8ee" });
      }

      // Falling notes
      for (let i = 0; i < st.notes.length; i++) {
        const n = st.notes[i];
        const lx = laneX(n.lane);
        pixelRectOutline(ctx, lx - 14, Math.round(n.y) - 10, 28, 20, laneCols[n.lane], "#ffffff", "#120d1c");
        drawCrispText(ctx, laneArrows[n.lane], lx, Math.round(n.y) - 7, 12, { col: "#1a1426", out: "#ffffff" });
      }

      // Header
      pixelRectOutline(ctx, 42, 8, VW - 84, 28, "#1b1426", "#ffd070", "#090612");
      drawCrispText(ctx, `10STUDIO  ·  ${st.hits}/${st.goal}  ·  ${st.score}`, 140, 14, 12, { col: "#ffe066" });
      drawCrispText(ctx, st.feedback, VW - 128, 14, 12, { col: "#ff9ebb", maxW: 168 });
      void laneLabels;
    };

    rebuildButtons();
  }

  function open(gameId, opts) {
    closePermGame(true);
    const o = opts || {};
    const font = getFontFamily();
    const root = document.createElement("div");
    root.className = "perm-game-overlay";
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.style.cssText =
      "position:fixed;inset:0;z-index:90;background:#120d1c;display:flex;flex-direction:column;" +
      "align-items:center;justify-content:center;overflow:hidden;touch-action:none;" +
      "user-select:none;-webkit-user-select:none;";

    const canvas = document.createElement("canvas");
    canvas.width = VW;
    canvas.height = VH;
    canvas.style.cssText =
      "display:block;image-rendering:pixelated;image-rendering:crisp-edges;background:#120d1c;";
    root.appendChild(canvas);

    const closeBtn = makeBtn("ЗАКРЫТЬ", "position:absolute;top:max(8px,env(safe-area-inset-top));right:max(8px,env(safe-area-inset-right));z-index:5;border-color:#ff7aa2;padding:0 12px;");
    closeBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      closePermGame(false);
    });
    root.appendChild(closeBtn);

    const controls = document.createElement("div");
    controls.style.cssText =
      "position:absolute;left:50%;transform:translateX(-50%);" +
      "bottom:max(8px,env(safe-area-inset-bottom));z-index:5;" +
      "display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:nowrap;" +
      `font-family:${font};`;
    root.appendChild(controls);

    const onResize = () => {
      const cw = window.innerWidth || 844;
      const ch = window.innerHeight || 390;
      const reserveBottom = 64;
      const availH = Math.max(120, ch - reserveBottom);
      const scale = Math.min(cw / VW, availH / VH);
      canvas.style.width = `${Math.round(VW * scale)}px`;
      canvas.style.height = `${Math.round(VH * scale)}px`;
      canvas.style.marginBottom = `${reserveBottom}px`;
    };

    const onKeyDown = (e) => {
      if (!PG) return;
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        closePermGame(false);
        return;
      }
      if (typeof PG.onKey === "function") {
        e.preventDefault();
        e.stopPropagation();
        PG.onKey(e.code || e.key);
      }
    };

    canvas.addEventListener("pointerdown", (e) => {
      if (!PG || typeof PG.onCanvasTap !== "function") return;
      const rect = canvas.getBoundingClientRect();
      const vx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * VW;
      const vy = ((e.clientY - rect.top) / Math.max(1, rect.height)) * VH;
      PG.onCanvasTap(vx, vy);
    });

    (document.body || document.documentElement).appendChild(root);

    PG = {
      gameId,
      root,
      canvas,
      ctx: canvas.getContext("2d"),
      controls,
      onComplete: o.onComplete,
      onClose: o.onClose,
      playSfx: o.playSfx,
      onResize,
      onKeyDown,
      onKey: null,
      onCanvasTap: null,
      update: null,
      render: null,
      state: null,
      t: 0,
      last: 0,
      raf: 0,
      finishing: false,
    };
    PG.ctx.imageSmoothingEnabled = false;

    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("resize", onResize);
    onResize();

    if (gameId === "rps_twix") setupRpsTwix();
    else if (gameId === "zvezda_shot") setupZvezdaShot();
    else if (gameId === "cs2_arena") setupCs2Arena();
    else if (gameId === "dance_10studio") setupDance10Studio();
    else setupRpsTwix();

    const loop = (now) => {
      if (!PG) return;
      PG.raf = requestAnimationFrame(loop);
      const dt = PG.last ? Math.min(0.05, Math.max(0.001, (now - PG.last) / 1000)) : 0.016;
      PG.last = now;
      PG.t += dt;
      if (typeof PG.update === "function") PG.update(dt);
      PG.ctx.imageSmoothingEnabled = false;
      PG.ctx.clearRect(0, 0, VW, VH);
      if (typeof PG.render === "function") PG.render(PG.ctx, PG.t);
    };
    PG.raf = requestAnimationFrame(loop);
  }

  window.PermGames = {
    open,
    close: () => closePermGame(false),
    isOpen: () => Boolean(PG),
  };
})();
