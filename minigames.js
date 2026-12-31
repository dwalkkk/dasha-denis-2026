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
    text = window.MDContent?.line(text) ?? text;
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
    b.textContent = window.MDContent?.line(label) ?? label;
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

  let gamePortrait;
  function drawActorPortraitBox(ctx, who, x, y, sz, borderCol, t) {
    pixelRectOutline(ctx, x, y, sz, sz, "#1e162e", borderCol || "#ffd070", "#0f0a17");
    const S = window.PixelSprites;
    if (S && typeof S.drawPortrait16 === "function") {
      if (!gamePortrait) {
        gamePortrait = document.createElement("canvas");
        gamePortrait.width = gamePortrait.height = 16;
      }
      const pctx = gamePortrait.getContext("2d");
      pctx.imageSmoothingEnabled = false;
      S.drawPortrait16(pctx, { who, expr: "happy" }, t || 0);
      const inset = (sz - 32) / 2;
      ctx.drawImage(gamePortrait, x + inset, y + inset, 32, 32);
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

  function rpsReason(winChoice, loseChoice) {
    if (winChoice === "rock" && loseChoice === "scissors") return "Камень тупит ножницы!";
    if (winChoice === "scissors" && loseChoice === "paper") return "Ножницы режут бумагу!";
    if (winChoice === "paper" && loseChoice === "rock") return "Бумага накрывает камень!";
    return "";
  }

  // Unmistakable high-contrast 16-bit pixel icons (Rock boulder, Steel Scissors, Folded Paper)
  function drawRpsIcon(ctx, choice, cx, cy, scale, shakeY) {
    const s = scale || 2;
    const ox = Math.round(cx);
    const oy = Math.round(cy + (shakeY || 0));
    const out = "#140e1c";

    if (choice === "unknown") {
      // Shaking mystery question mark cube before reveal
      px(ctx, ox - 10 * s, oy - 10 * s, 20 * s, 20 * s, out);
      px(ctx, ox - 9 * s, oy - 9 * s, 18 * s, 18 * s, "#342a4a");
      px(ctx, ox - 9 * s, oy - 9 * s, 18 * s, 3 * s, "#524473");
      drawCrispText(ctx, "?", ox, oy - 8 * s, 16, { col: "#ffe066", out: "#140e1c" });
      return;
    }

    if (choice === "rock") {
      // Sculpted faceted slate-grey boulder / stone
      px(ctx, ox - 8 * s, oy - 10 * s, 16 * s, 20 * s, out);
      px(ctx, ox - 11 * s, oy - 6 * s, 22 * s, 13 * s, out);
      px(ctx, ox - 10 * s, oy - 8 * s, 20 * s, 16 * s, out);
      // Dark underside
      px(ctx, ox - 9 * s, oy - 5 * s, 18 * s, 12 * s, "#4f5666");
      px(ctx, ox - 7 * s, oy - 8 * s, 14 * s, 16 * s, "#5d6678");
      // Mid facet
      px(ctx, ox - 9 * s, oy - 6 * s, 15 * s, 9 * s, "#828c9e");
      px(ctx, ox - 7 * s, oy - 8 * s, 12 * s, 10 * s, "#9aa4b8");
      // Bright bevel highlight top-left
      px(ctx, ox - 6 * s, oy - 7 * s, 9 * s, 4 * s, "#cfd6e6");
      px(ctx, ox - 8 * s, oy - 4 * s, 4 * s, 3 * s, "#e4ebf5");
      // Facet crack
      px(ctx, ox + 1 * s, oy - 1 * s, 3 * s, s, "#3b414f");
      px(ctx, ox + 3 * s, oy, 2 * s, 3 * s, "#3b414f");
      return;
    }

    if (choice === "paper") {
      // Crisp ivory sheet of paper with folded dog-ear corner & neat ruled lines
      px(ctx, ox - 9 * s, oy - 11 * s, 18 * s, 22 * s, out);
      px(ctx, ox - 8 * s, oy - 10 * s, 16 * s, 20 * s, "#f7f3e8");
      px(ctx, ox - 8 * s, oy + 7 * s, 16 * s, 3 * s, "#d9d1c0");
      // Dog-ear fold top-right
      px(ctx, ox + 3 * s, oy - 11 * s, 6 * s, 6 * s, "#2d2438");
      px(ctx, ox + 3 * s, oy - 10 * s, 5 * s, 5 * s, "#d4cbb8");
      px(ctx, ox + 4 * s, oy - 9 * s, 3 * s, 3 * s, "#fffdf5");
      // Neat horizontal ruled writing lines
      for (let ly = -5; ly <= 5; ly += 4) {
        px(ctx, ox - 6 * s, oy + ly * s, 10 * s, s, "#7c8ca6");
      }
      px(ctx, ox - 6 * s, oy - 8 * s, 6 * s, s, "#e05a7a");
      return;
    }

    // Scissors: crossed silver blades + bright crimson/pink handle loops + brass screw!
    // Left crimson handle loop
    px(ctx, ox - 10 * s, oy + 2 * s, 8 * s, 8 * s, out);
    px(ctx, ox - 9 * s, oy + 3 * s, 6 * s, 6 * s, "#e03a5a");
    px(ctx, ox - 7 * s, oy + 5 * s, 2 * s, 2 * s, "#221a30");
    // Right crimson handle loop
    px(ctx, ox + 2 * s, oy + 2 * s, 8 * s, 8 * s, out);
    px(ctx, ox + 3 * s, oy + 3 * s, 6 * s, 6 * s, "#e03a5a");
    px(ctx, ox + 5 * s, oy + 5 * s, 2 * s, 2 * s, "#221a30");
    // Crossed silver blades pointing unmistakably upward-outward in a bold V!
    for (let i = 0; i < 12; i++) {
      // Blade left-bottom -> top-right
      const x1 = ox - 4 * s + i * s;
      const y1 = oy + 2 * s - i * s;
      px(ctx, x1 - s, y1 - s, 4 * s, 3 * s, out);
      px(ctx, x1, y1, 2 * s, 2 * s, i > 7 ? "#ffffff" : "#cfd8e6");
      // Blade right-bottom -> top-left
      const x2 = ox + 3 * s - i * s;
      const y2 = oy + 2 * s - i * s;
      px(ctx, x2 - s, y2 - s, 4 * s, 3 * s, out);
      px(ctx, x2, y2, 2 * s, 2 * s, i > 7 ? "#ffffff" : "#aebad1");
    }
    // Center brass pivot screw
    px(ctx, ox - 2 * s, oy - 2 * s, 4 * s, 4 * s, out);
    px(ctx, ox - s, oy - s, 2 * s, 2 * s, "#ffd84d");
  }

  function setupRpsTwix() {
    const st = {
      phase: "choose", // choose | shake | reveal | march | done
      denisWins: 0,
      dashaWins: 0,
      goal: 2,
      round: 1,
      dPick: null,
      gPick: null,
      roundWinner: null, // "denis" | "dasha" | "draw" | null
      timer: 0,
      banner: "КНБ: КТО УБИРАЕТ ЛОТОК?",
      bannerCol: "#fff6dc",
      bannerBorder: "#ff7aa2",
      sub: "До 2 побед · Выбери знак ниже!",
      denisWonMatch: false,
      scoopX: 116,
    };
    PG.state = st;

    const resetMatch = () => {
      st.phase = "choose";
      st.denisWins = 0;
      st.dashaWins = 0;
      st.round = 1;
      st.dPick = null;
      st.gPick = null;
      st.roundWinner = null;
      st.banner = "КНБ: КТО УБИРАЕТ ЛОТОК?";
      st.bannerCol = "#fff6dc";
      st.bannerBorder = "#ff7aa2";
      st.sub = "До 2 побед · Выбери знак ниже!";
      st.scoopX = 116;
      rebuildButtons();
    };

    const rebuildButtons = () => {
      clearControls();
      if (st.phase === "choose") {
        [
          ["rock", "[1] КАМЕНЬ", "#9aa4b8", "#242938"],
          ["scissors", "[2] НОЖНИЦЫ", "#ff5c7c", "#331b26"],
          ["paper", "[3] БУМАГА", "#ffe066", "#2e2818"],
        ].forEach(([id, lbl, border, bg]) => {
          const b = makeBtn(
            lbl,
            `border-color:${border};background:${bg};min-width:140px;min-height:50px;padding:0 16px;font-size:16px;`
          );
          b.addEventListener("click", () => pickMove(id));
          PG.controls.appendChild(b);
        });
      } else if (st.phase === "done") {
        const cont = makeBtn(
          "ПРОДОЛЖИТЬ",
          "border-color:#7be088;background:#1e3d28;min-width:170px;min-height:50px;padding:0 18px;"
        );
        cont.addEventListener("click", () => {
          finishPermGame({
            won: true,
            denisWon: st.denisWonMatch,
            winner: st.denisWonMatch ? "denis" : "dasha",
            dashaWins: st.dashaWins,
            denisWins: st.denisWins,
          });
        });
        const retry = makeBtn(
          "СЫГРАТЬ ЕЩЁ",
          "border-color:#ffd070;background:#2e2418;min-width:150px;min-height:50px;padding:0 14px;"
        );
        retry.addEventListener("click", () => resetMatch());
        PG.controls.appendChild(cont);
        PG.controls.appendChild(retry);
      }
    };

    const pickMove = (choice) => {
      if (st.phase !== "choose") return;
      pgSfx("click", 0.16);
      st.dPick = choice;
      st.roundWinner = null;
      // ~72% rigged in Dasha's favor so Denis hilariously cleans Twix's litter box!
      const roll = Math.random();
      if (roll < 0.72) st.gPick = RPS_COUNTER[choice];
      else if (roll < 0.88) st.gPick = choice;
      else st.gPick = RPS_LOSER[choice];
      st.phase = "shake";
      st.timer = 0.5;
      st.banner = "РАЗ... ДВА... ТРИ!";
      st.bannerCol = "#ffe066";
      st.bannerBorder = "#ffe066";
      st.sub = "Твикс внимательно следит у лотка...";
      rebuildButtons();
    };

    PG.onKey = (code) => {
      if (st.phase === "choose") {
        if (code === "Digit1" || code === "KeyA" || code === "ArrowLeft") pickMove("rock");
        else if (code === "Digit2" || code === "KeyS" || code === "ArrowDown") pickMove("scissors");
        else if (code === "Digit3" || code === "KeyD" || code === "ArrowRight") pickMove("paper");
      } else if (st.phase === "reveal") {
        st.timer = Math.min(st.timer, 0.05);
      } else if (st.phase === "done" && (code === "Enter" || code === "Space")) {
        finishPermGame({
          won: true,
          denisWon: st.denisWonMatch,
          winner: st.denisWonMatch ? "denis" : "dasha",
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
          st.timer = 1.15;
          if (st.dPick === st.gPick) {
            st.roundWinner = "draw";
            st.banner = "НИЧЬЯ — ПЕРЕИГРОВКА!";
            st.bannerCol = "#ffe8a3";
            st.bannerBorder = "#ffe066";
            st.sub = `Оба выбрали: ${RPS_NAMES[st.dPick]}`;
            pgSfx("browse", 0.14);
          } else if (RPS_COUNTER[st.dPick] === st.gPick) {
            st.roundWinner = "dasha";
            st.dashaWins += 1;
            pgSfx("action_miss", 0.18);
            st.banner = "ДАША ВЫИГРАЛА РАУНД!";
            st.bannerCol = "#ffc2d6";
            st.bannerBorder = "#ff5c8a";
            st.sub = rpsReason(st.gPick, st.dPick);
          } else {
            st.roundWinner = "denis";
            st.denisWins += 1;
            pgSfx("ach", 0.16);
            st.banner = "ДЕНИС ВЫИГРАЛ РАУНД!";
            st.bannerCol = "#bfe4ff";
            st.bannerBorder = "#4ea8de";
            st.sub = rpsReason(st.dPick, st.gPick);
          }
        }
      } else if (st.phase === "reveal") {
        st.timer -= dt;
        if (st.timer <= 0) {
          if (st.dashaWins >= st.goal || st.denisWins >= st.goal) {
            st.denisWonMatch = st.denisWins >= st.goal;
            st.phase = "march";
            st.timer = st.denisWonMatch ? 0.55 : 1.15;
            st.scoopX = 116;
            st.banner = st.denisWonMatch
              ? `ИТОГ: ДЕНИС ПОБЕДИЛ ${st.denisWins}:${st.dashaWins}!`
              : `ИТОГ: ДАША ПОБЕДИЛА ${st.dashaWins}:${st.denisWins}!`;
            st.bannerCol = st.denisWonMatch ? "#b8ffcb" : "#ffc2d6";
            st.bannerBorder = st.denisWonMatch ? "#7be088" : "#ff5c8a";
            st.sub = st.denisWonMatch
              ? "Даша: «Но ты же любименький — поможешь?»"
              : "Денис берёт совочек и идёт убирать лоток Твикс!";
          } else {
            st.round += 1;
            st.phase = "choose";
            st.dPick = null;
            st.gPick = null;
            st.roundWinner = null;
            st.banner = `РАУНД ${st.round} — ВЫБИРАЙ ЗНАК!`;
            st.bannerCol = "#fff6dc";
            st.bannerBorder = "#ff7aa2";
            st.sub = "До 2 побед · [1] Камень  [2] Ножницы  [3] Бумага";
            rebuildButtons();
          }
        }
      } else if (st.phase === "march") {
        st.timer -= dt;
        if (!st.denisWonMatch) st.scoopX = Math.min(324, st.scoopX + dt * 165);
        if (st.timer <= 0) {
          st.phase = "done";
          rebuildButtons();
        }
      }
    };

    PG.render = (ctx, t) => {
      // Cozy warm apartment hallway backdrop
      px(ctx, 0, 0, VW, VH, "#2a1e2e");
      for (let ty = 0; ty < 176; ty += 24) {
        for (let tx = 0; tx < VW; tx += 24) {
          px(ctx, tx, ty, 22, 22, ((tx + ty) / 24) % 2 === 0 ? "#473545" : "#3f2e3e");
        }
      }
      px(ctx, 0, 176, VW, VH - 176, "#5c4738");
      for (let fy = 176; fy < VH; fy += 18) {
        px(ctx, 0, fy, VW, 16, fy % 36 === 0 ? "#8a6e58" : "#7a604b");
        px(ctx, 0, fy + 16, VW, 2, "#4a382b");
      }
      px(ctx, 0, 0, 22, 176, "#6e1c2b");
      px(ctx, 16, 0, 6, 176, "#9c2f42");
      px(ctx, VW - 22, 0, 22, 176, "#6e1c2b");

      // Header Banner
      pixelRectOutline(ctx, 28, 10, VW - 56, 32, "#1c1429", st.bannerBorder, "#0d0914");
      drawCrispText(ctx, st.banner, VW / 2, 18, 12, { col: st.bannerCol, maxW: VW - 84 });

      // Portraits & Score Header
      drawActorPortraitBox(ctx, "denis", 38, 52, 44, "#4ea8de", t);
      drawActorPortraitBox(ctx, "dasha", VW - 82, 52, 44, "#ff5c8a", t);
      drawCrispText(ctx, "ДЕНИС", 60, 100, 8, { col: "#bfe4ff" });
      drawCrispText(ctx, "ДАША", VW - 60, 100, 8, { col: "#ffc2d6" });

      // Big unmistakable Scoreboard centered between portraits!
      pixelRectOutline(ctx, VW / 2 - 48, 54, 96, 34, "#151020", "#ffd070", "#0b0812");
      drawCrispText(ctx, `${st.denisWins} : ${st.dashaWins}`, VW / 2, 62, 16, { col: "#ffe066" });
      // Win pips
      for (let i = 0; i < st.goal; i++) {
        px(ctx, VW / 2 - 40 + i * 14, 93, 10, 10, "#120c1c");
        px(ctx, VW / 2 - 38 + i * 14, 95, 6, 6, i < st.denisWins ? "#4ea8de" : "#302840");
        px(ctx, VW / 2 + 30 - i * 14, 93, 10, 10, "#120c1c");
        px(ctx, VW / 2 + 32 - i * 14, 95, 6, 6, i < st.dashaWins ? "#ff5c8a" : "#302840");
      }

      if (st.phase === "march" || st.phase === "done") {
        // Litter box & Twix watching smugly (unobstructed floor composition!)
        px(ctx, 344, 192, 74, 28, "#1f2432");
        px(ctx, 348, 196, 66, 20, "#3e5c76");
        px(ctx, 352, 198, 58, 12, "#9ab09e");
        px(ctx, 356, 200, 8, 4, "#d2e0ce");
        drawCrispText(ctx, "ЛОТОК ТВИКС", 381, 174, 8, { col: "#d2f5d8" });
        if (window.PixelSprites && window.PixelSprites.drawTwix) {
          window.PixelSprites.drawTwix(ctx, 294, 186, 2, t, { facingLeft: true });
        }
        const bob = st.phase === "march" && !st.denisWonMatch ? Math.round(Math.abs(Math.sin(t * 14)) * 4) : 0;
        const sx = Math.min(244, Math.round(st.scoopX));
        if (window.PixelSprites && window.PixelSprites.drawCharacter) {
          window.PixelSprites.drawCharacter(ctx, "denis", sx - 16, 160 - bob, 2, st.phase === "march" ? (Math.floor(t * 8) % 4) + 1 : 0, "winter", false, "right", { t });
        }
        if (!st.denisWonMatch) {
          px(ctx, sx + 18, 184 - bob, 16, 4, "#d0d7e3");
          px(ctx, sx + 30, 178 - bob, 10, 14, "#5c708a");
          px(ctx, sx + 32, 180 - bob, 6, 10, "#8fa8c7");
        }
        // Final clear match outcome badge
        pixelRectOutline(ctx, 104, 112, VW - 208, 34, "#191229", st.denisWonMatch ? "#7be088" : "#ff5c8a", "#0b0712");
        drawCrispText(
          ctx,
          st.denisWonMatch ? "ДЕНИС ЧУДОМ ПОБЕДИЛ!" : "ДЕНИС ИДЁТ К ЛОТКУ ТВИКС!",
          VW / 2,
          123,
          12,
          { col: st.denisWonMatch ? "#a8ffc0" : "#ffbfd4", maxW: VW - 228 }
        );
      } else {
        // Big unmistakable VS Choice Cards with crisp Rock / Paper / Scissors icons!
        const shake = st.phase === "shake" ? Math.round(Math.sin(t * 30) * 6) : 0;
        const leftIcon = st.phase === "choose" ? "unknown" : (st.phase === "shake" ? "rock" : st.dPick);
        const rightIcon = st.phase === "choose" ? "unknown" : (st.phase === "shake" ? "rock" : st.gPick);
        const dGlow = st.roundWinner === "denis" ? "#7be088" : "#4ea8de";
        const gGlow = st.roundWinner === "dasha" ? "#ff7aa2" : "#ff5c8a";

        // Left Card (Denis)
        pixelRectOutline(ctx, 98, 110, 106, 86, st.roundWinner === "denis" ? "#1e3b2a" : "#1c1830", dGlow, "#0d0914");
        drawRpsIcon(ctx, leftIcon, 151, 148, 2, shake);
        drawCrispText(
          ctx,
          st.dPick && st.phase === "reveal" ? `ДЕНИС: ${RPS_NAMES[st.dPick]}` : "ДЕНИС: ?",
          151,
          182,
          8,
          { col: "#bfe4ff", maxW: 98 }
        );

        // Center Twix referee portrait
        drawActorPortraitBox(ctx, "twix", VW / 2 - 20, 134, 40, "#ffd070", t);
        drawCrispText(ctx, "VS", VW / 2, 116, 12, { col: "#ffe066", shadow: "#b82952" });

        // Right Card (Dasha)
        pixelRectOutline(ctx, VW - 204, 110, 106, 86, st.roundWinner === "dasha" ? "#421c30" : "#1c1830", gGlow, "#0d0914");
        drawRpsIcon(ctx, rightIcon, VW - 151, 148, 2, shake);
        drawCrispText(
          ctx,
          st.gPick && st.phase === "reveal" ? `ДАША: ${RPS_NAMES[st.gPick]}` : "ДАША: ?",
          VW - 151,
          182,
          8,
          { col: "#ffc2d6", maxW: 98 }
        );
      }

      // Bottom high-contrast subtitle strip
      pixelRectOutline(ctx, 24, VH - 36, VW - 48, 26, "#181124", "#ffd070", "#0d0914");
      drawCrispText(ctx, st.sub, VW / 2, VH - 28, 8, { col: "#ffe8a3", maxW: VW - 68 });
    };

    rebuildButtons();
  }

  /* ---------- Mini-game 2: zvezda_shot (Стадион «Звезда»: «Попади в девятку!») ---------- */
  function setupZvezdaShot() {
    const st = {
      phase: "aimX", // aimX | aimY | run | fly | result | done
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
      runT: 0,
      results: [],
      scored: false,
      keeperDive: 0,
      banner: "ПОПАДИ В ДЕВЯТКУ!",
      sub: "",
      outcomeText: "",
      resultTimer: 0,
    };
    PG.state = st;

    const goalL = 136;
    const goalR = 344;
    const goalT = 76;
    const goalB = 148;
    const art = window.StadiumArt;
    const poseAt = t => {
      const landing = st.phase === "result" ? Math.max(0, 1 - st.resultTimer / 1.2) : 0;
      const stretch = st.flyT * Math.max(0, 1 - landing * 2);
      return art.keeperPose(st.keeperX, goalB, t, st.keeperDive, stretch, st.targetY);
    };
    const aimHint = window.matchMedia("(pointer: coarse)").matches
      ? "Выбери направление касанием" : "Выбери направление — пробел";
    st.sub = aimHint;

    const doKickAction = () => {
      if (st.phase === "aimX") {
        pgSfx("click", 0.16);
        st.phase = "aimY";
        st.sub = "Выбери высоту и бей в угол!";
        updateBtn();
      } else if (st.phase === "aimY") {
        st.targetX = goalL + st.aimX * (goalR - goalL);
        st.targetY = goalT + (1 - st.aimY) * (goalB - goalT);
        st.flyT = 0;
        st.runT = 0;
        st.phase = "run";
        st.sub = "Денис бьёт по воротам!";
        const offset = st.targetX - VW / 2;
        st.keeperDive = Math.abs(offset) <= 26 ? 0 : Math.sign(offset) * (Math.random() < .6 ? 1 : -1);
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

    PG.onCanvasTap = doKickAction;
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
        st.keeperX = VW / 2 + Math.sin(PG.t * 2.2) * 34;
      } else if (st.phase === "run") {
        st.runT = Math.min(1, st.runT + dt * 3);
        if (st.runT === 1) {
          st.phase = "fly";
          pgSfx("whoosh", 0.2);
        }
      } else if (st.phase === "fly") {
        const prev = st.flyT;
        st.flyT = Math.min(1, st.flyT + dt * 1.9);
        const p = Math.min(1, st.flyT);
        const arc = Math.sin(p * Math.PI) * 36;
        st.ballX = VW / 2 + (st.targetX - VW / 2) * p;
        st.ballY = 222 + (st.targetY - 222) * p - arc;
        st.ballScale = 1 - p * 0.45;
        st.keeperX += st.keeperDive * (st.flyT - prev) * 45;
        st.keeperX = Math.max(goalL + 22, Math.min(goalR - 22, st.keeperX));
        if (p >= 1) {
          st.shots += 1;
          const isTopLeft = st.targetX < goalL + 48 && st.targetY < goalT + 28;
          const isTopRight = st.targetX > goalR - 48 && st.targetY < goalT + 28;
          const isTopBin = isTopLeft || isTopRight;
          const saved = art.keeperTouches(poseAt(PG.t), st.ballX, st.ballY, Math.round(10 * st.ballScale));
          const post = st.targetX < goalL + 6 || st.targetX > goalR - 6 || st.targetY < goalT + 4;
          st.scored = !post && !saved;
          st.results.push(st.scored);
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
        // The ball drops inside the net or rebounds out onto the pitch.
        const u = Math.min(1, (1.2 - st.resultTimer) / .66);
        const toY = st.scored ? goalB - 7 : goalB + 36;
        st.ballY = st.targetY + (toY - st.targetY) * u * u - (st.scored ? 0 : 14 * Math.sin(u * Math.PI));
        st.ballX = st.targetX + (st.scored ? 4 : 30) * Math.sign(VW / 2 - st.targetX) * u;
        st.ballScale = .55 + (st.scored ? 0 : .18 * u);
        if (st.resultTimer < .6) {
          const center = VW / 2 + Math.sin(PG.t * 2.2) * 34;
          st.keeperX += (center - st.keeperX) * Math.min(1, dt * 10);
        }
        if (st.resultTimer <= 0) {
          st.ballX = VW / 2;
          st.ballY = 222;
          st.ballScale = 1;
          st.keeperDive = 0;
          st.flyT = 0;
          st.keeperX = VW / 2;
          if (st.shots >= st.maxShots) {
            st.phase = "done";
            st.banner = st.goals >= 2 ? "ДЕНИС #23 — ГЕРОЙ «ЗВЕЗДЫ»!" : "ОТЛИЧНАЯ РАЗМИНКА!";
            st.sub = `Забито ${st.goals} из ${st.maxShots} · В девятку — ${st.topBins}`;
          } else {
            st.phase = "aimX";
            st.banner = `УДАР ${st.shots + 1} ИЗ ${st.maxShots}`;
            st.sub = aimHint;
          }
          updateBtn();
        }
      }
    };

    const field = art.makeScene(VW, VH, true);
    const g = field.getContext("2d");
    const chalk = "#e5efd7";
    // The lines open towards the player. Goal depth is behind the posts.
    px(g, 0, goalB - 2, VW, 3, chalk);
    for (const sign of [-1, 1]) {
      const x = VW / 2 + sign * 145;
      art.line(g, x, goalB, x + sign * 55, 206, chalk, 3);
      art.line(g, VW / 2 + sign * 77, 149, VW / 2 + sign * 91, 166, chalk, 2);
    }
    px(g, 149, 166, 184, 2, chalk);
    px(g, 40, 206, 403, 3, chalk);
    pixelDisc(g, 240, 233, 9, 3, chalk, 1);

    const w = goalR - goalL;
    px(g, goalL, goalT, w, goalB - goalT, "#142d3e61");
    px(g, goalL + 10, goalT + 6, w - 20, goalB - goalT - 16, "#142d3e44");
    for (let x = goalL + 11; x < goalR - 8; x += 8) {
      const lean = Math.round((x - VW / 2) * .1);
      art.line(g, x, goalT + 6, x + lean, goalT, "#cadde5ae");
      px(g, x, goalT + 6, 1, goalB - goalT - 16, "#e1eee582");
    }
    for (let y = goalT + 6; y <= goalB - 10; y += 7) {
      px(g, goalL + 10, y, w - 20, 1, "#e6f4f373");
      const slope = Math.round((y - goalT - 26) * .3);
      art.line(g, goalL + 10, y, goalL, y + slope, "#dce6e99f");
      art.line(g, goalR - 10, y, goalR, y + slope, "#dce6e99f");
    }
    for (const x of [goalL, goalR]) {
      const innerX = x === goalL ? x + 10 : x - 10;
      px(g, innerX, goalT + 6, 2, goalB - goalT - 16, "#91b5bd");
      art.line(g, innerX, goalB - 10, x, goalB - 1, "#abc6cc", 2);
      px(g, x - 3, goalT - 3, 7, goalB - goalT + 6, "#25354a");
      px(g, x - 2, goalT, 5, goalB - goalT + 2, "#c2d6dc");
      px(g, x - 2, goalT, 3, goalB - goalT + 2, "#fffdf1");
    }
    px(g, goalL - 3, goalT - 4, w + 7, 7, "#25354a");
    px(g, goalL - 2, goalT - 3, w + 5, 5, "#bbd0d5");
    px(g, goalL - 2, goalT - 3, w + 5, 3, "#fffdf1");

    function drawTargets(ctx, t) {
      const pulse = Math.sin(t * 5) > 0;
      for (const x of [goalL + 22, goalR - 22]) {
        const y = goalT + 17;
        pixelDisc(ctx, x, y, 14, 14, "#ffbd312e", 1);
        for (let a = 0; a < 56; a++) {
          const angle = a * Math.PI / 28;
          const u = x + Math.round(11 * Math.cos(angle));
          const v = y + Math.round(11 * Math.sin(angle));
          px(ctx, u - 1, v - 1, 2, 2, (Math.floor(a / 7) + pulse) % 2 ? "#fff3ad" : "#ffbc32");
        }
        px(ctx, x - 3, y - 1, 6, 2, "#ff7952");
        px(ctx, x - 1, y - 3, 2, 6, "#ff7952");
        px(ctx, x - 1, y - 1, 2, 2, "#fff9e8");
      }
    }

    function drawStriker(ctx, t) {
      const running = st.phase === "run";
      const shot = st.phase === "fly" || st.phase === "result";
      const approach = running ? st.runT : shot ? 1 : 0;
      const x = Math.round(176 + 43 * approach);
      const y = Math.round(236 - 5 * approach);
      const frame = running ? Math.floor(approach * 6) % 4 : 0;
      const kick = shot && st.flyT < .44;
      pixelDisc(ctx, x + 2, y + 1, 18, 4, "#183a386e", 1);
      window.PixelSprites.drawCharacter(ctx, "denis", x - 16, y - 46, 2, frame, "amkar", false, "up", {
        t, outfit: "amkar", pose: kick ? "kick" : st.phase === "result" && st.scored ? "cheer" : "",
      });
    }

    PG.render = (ctx, t) => {
      ctx.drawImage(field, 0, 0);
      art.flags(ctx, VW, t);
      drawCrispText(ctx, "АМКАР  ПЕРМЬ", VW / 2, 45, 8, { col: "#fff3d4", maxW: 86 });
      const aiming = st.phase === "aimX" || st.phase === "aimY";
      if (aiming) drawTargets(ctx, t);
      // Once the ball has crossed the line it drops behind the keeper.
      const inNet = st.phase === "result" && st.scored;
      if (!inNet) art.drawKeeper(ctx, poseAt(t), goalB);
      if (aiming) {
        const ax = Math.round(goalL + st.aimX * w);
        const ay = Math.round(st.phase === "aimX" ? (goalT + goalB) / 2 : goalT + (1 - st.aimY) * (goalB - goalT));
        for (const side of [-1, 1]) {
          const s = side < 0 ? -10 : 3;
          px(ctx, ax + s, ay - 2, 8, 5, "#17122a");
          px(ctx, ax - 2, ay + s, 5, 8, "#17122a");
          px(ctx, ax + s + 1, ay - 1, 6, 3, "#ffdf43");
          px(ctx, ax - 1, ay + s + 1, 3, 6, "#ffdf43");
        }
        px(ctx, ax, ay, 1, 1, "#fffbd5");
      }

      drawStriker(ctx, t);
      const radius = Math.max(5, Math.round(10 * st.ballScale));
      const flight = st.phase === "fly" || st.phase === "result" ? Math.min(1, st.flyT) : 0;
      const rebound = st.phase === "result" && !st.scored ? Math.min(1, (1.2 - st.resultTimer) / .66) : 0;
      pixelDisc(ctx, st.ballX, 233 - flight * 85 + rebound * 42, radius + 1, 2, "#18393077", 1);
      art.football(ctx, Math.round(st.ballX), Math.round(st.ballY), radius, Math.floor(flight * 8));

      if (inNet) art.drawKeeper(ctx, poseAt(t), goalB);

      // Keep the five attempts and score on a single baseline, apart from the instructions.
      pixelRectOutline(ctx, 71, 5, VW - 142, 25, "#21192e", "#c82942", "#141127");
      drawCrispText(ctx, st.banner, VW / 2, 10, 16, { col: "#fff6dc", maxW: VW - 158 });
      px(ctx, 0, 243, VW, 27, "#19162b");
      px(ctx, 0, 243, VW, 2, "#a42a43");
      const shotNo = Math.min(st.maxShots, st.shots + (st.phase === "result" || st.phase === "done" ? 0 : 1));
      drawCrispText(ctx, `УДАР ${shotNo}/${st.maxShots}`, 14, 253, 8, { col: "#fff6dc", align: "left" });
      for (let i = 0; i < st.maxShots; i++) {
        const x = 70 + 11 * i;
        px(ctx, x, 254, 7, 7, i < st.shots ? (st.results[i] ? "#6de3a1" : "#f65667") : "#5c5872");
        if (i >= st.shots) px(ctx, x + 1, 255, 5, 5, "#211e35");
      }
      drawCrispText(ctx, st.sub, 260, 253, 8, { col: "#f1f2eb", maxW: 246 });
      drawCrispText(ctx, `ГОЛЫ  ${st.goals}`, VW - 14, 253, 8, { col: "#ffe066", align: "right" });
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

      // Crisp pixel enemy bot silhouettes (helmet, tactical vest, pulsing red outline!)
      for (let i = 0; i < st.targets.length; i++) {
        const tg = st.targets[i];
        const ratio = Math.max(0.2, tg.life / tg.maxLife);
        const tx = Math.round(tg.x);
        const ty = Math.round(tg.y);
        // Shadow
        pixelDisc(ctx, tx, ty + 18, 12, 4, "rgba(20,16,12,0.38)", 2);
        // Glowing red enemy aura
        pixelDisc(ctx, tx, ty + 2, 16, 18, "rgba(255,58,68,0.28)", 2);
        // Torso / tactical vest
        px(ctx, tx - 9, ty - 2, 18, 18, "#17141f");
        px(ctx, tx - 7, ty, 14, 14, "#4a4e5c");
        px(ctx, tx - 5, ty + 2, 10, 8, "#d9363e"); // bright target chest plate
        // Head + helmet + visor
        px(ctx, tx - 6, ty - 14, 12, 12, "#17141f");
        px(ctx, tx - 5, ty - 13, 10, 9, "#3d4f3d"); // helmet
        px(ctx, tx - 4, ty - 8, 8, 4, "#f0c8a8");
        px(ctx, tx - 4, ty - 10, 8, 2, "#ff5c66"); // glowing visor line
        // Shrinking timer bar
        px(ctx, tx - 14, ty + 20, 28, 4, "#111");
        px(ctx, tx - 14, ty + 20, Math.round(28 * ratio), 4, "#f2d03b");
        drawCrispText(ctx, tg.name, tx, ty - 26, 8, { col: "#fff6dc" });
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

  /* ---------- Mini-game 4: dance_10studio (10STUDIO · ТАНЕЦ ДАШИ, 4-lane falling arrows) ---------- */
  function setupDance10Studio() {
    const laneCols = ["#ff5c8a", "#ffe066", "#59d9a6", "#74b8ff"];
    const laneArrows = ["<", "v", "^", ">"];
    const st = {
      phase: "play", // play | done
      notes: [],
      nextSpawn: 0.25,
      score: 0,
      hits: 0,
      goal: 12,
      misses: 0,
      combo: 0,
      bestCombo: 0,
      feedback: "ЛОВИ СТРЕЛКИ В РИТМ!",
      fbColor: "#ff9ebb",
      fbTimer: 0,
      dashaBounce: 0,
      laneFlash: [0, 0, 0, 0],
      hitRings: [0, 0, 0, 0],
      hearts: [],
    };
    PG.state = st;

    const hitY = 196;
    const laneX = (i) => 162 + i * 52;

    const resetGame = () => {
      st.phase = "play";
      st.notes = [];
      st.nextSpawn = 0.25;
      st.score = 0;
      st.hits = 0;
      st.misses = 0;
      st.combo = 0;
      st.bestCombo = 0;
      st.feedback = "ЛОВИ СТРЕЛКИ В РИТМ!";
      st.fbColor = "#ff9ebb";
      st.fbTimer = 0;
      st.dashaBounce = 0;
      st.hearts = [];
      rebuildButtons();
    };

    const spawnHeart = (x, y) => {
      st.hearts.push({
        x, y,
        vx: (Math.random() - 0.5) * 16,
        vy: -24 - Math.random() * 14,
        life: 1.3,
      });
    };

    const pressLane = (lane) => {
      if (st.phase === "done") {
        finishPermGame({ won: true, score: st.score, hits: st.hits, bestCombo: st.bestCombo });
        return;
      }
      st.laneFlash[lane] = 0.22;
      let bestIdx = -1;
      let bestDist = 36;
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
        st.bestCombo = Math.max(st.bestCombo, st.combo);
        const perfect = bestDist < 14;
        const mult = st.combo >= 6 ? 2 : 1;
        st.score += (perfect ? 150 : 100) * mult;
        st.feedback = perfect ? "ИДЕАЛЬНО!" : "В РИТМ!";
        st.fbColor = perfect ? "#ffe066" : "#7be088";
        st.fbTimer = 0.55;
        st.dashaBounce = 1;
        st.hitRings[lane] = 0.35;
        spawnHeart(VW - 68, 128);
        pgSfx("clink", 0.16);
        if (st.hits >= st.goal) {
          st.phase = "done";
          st.feedback = "СВЯЗКА НА 100%!";
          st.fbColor = "#a8ffc0";
          pgSfx("ach", 0.22);
          rebuildButtons();
        }
      } else {
        st.combo = 0;
        st.feedback = "МИМО!";
        st.fbColor = "#ff8fa3";
        st.fbTimer = 0.4;
        pgSfx("action_miss", 0.12);
      }
    };

    const rebuildButtons = () => {
      clearControls();
      if (st.phase === "play") {
        laneArrows.forEach((lbl, idx) => {
          const b = makeBtn(
            lbl,
            `border-color:${laneCols[idx]};background:#1e1830;min-width:72px;min-height:50px;font-size:20px;`
          );
          b.addEventListener("pointerdown", (e) => { e.preventDefault(); pressLane(idx); });
          PG.controls.appendChild(b);
        });
      } else {
        const cont = makeBtn("ПРОДОЛЖИТЬ", "border-color:#7be088;background:#1e3d28;min-width:168px;min-height:50px;padding:0 16px;");
        cont.addEventListener("click", () => finishPermGame({ won: true, score: st.score, hits: st.hits, bestCombo: st.bestCombo }));
        const retry = makeBtn("ЕЩЁ РАЗ", "border-color:#ffd070;background:#2e2418;min-width:136px;min-height:50px;padding:0 14px;");
        retry.addEventListener("click", () => resetGame());
        PG.controls.appendChild(cont);
        PG.controls.appendChild(retry);
      }
    };

    PG.onKey = (code) => {
      if (st.phase === "done" && (code === "Space" || code === "Enter")) {
        finishPermGame({ won: true, score: st.score, hits: st.hits, bestCombo: st.bestCombo });
        return;
      }
      if (code === "ArrowLeft" || code === "KeyA") pressLane(0);
      else if (code === "ArrowDown" || code === "KeyS") pressLane(1);
      else if (code === "ArrowUp" || code === "KeyW") pressLane(2);
      else if (code === "ArrowRight" || code === "KeyD") pressLane(3);
    };

    PG.update = (dt) => {
      for (let i = 0; i < 4; i++) {
        st.laneFlash[i] = Math.max(0, st.laneFlash[i] - dt);
        st.hitRings[i] = Math.max(0, st.hitRings[i] - dt);
      }
      if (st.fbTimer > 0) st.fbTimer = Math.max(0, st.fbTimer - dt);
      st.dashaBounce = Math.max(0, st.dashaBounce - dt * 3.5);
      for (let i = st.hearts.length - 1; i >= 0; i--) {
        const h = st.hearts[i];
        h.x += h.vx * dt;
        h.y += h.vy * dt;
        h.life -= dt;
        if (h.life <= 0) st.hearts.splice(i, 1);
      }
      if (st.phase !== "play") return;
      st.nextSpawn -= dt;
      if (st.nextSpawn <= 0 && st.hits + st.notes.length < st.goal + 6) {
        const lane = Math.floor(Math.random() * 4);
        st.notes.push({ lane, y: 48, hit: false });
        st.nextSpawn = 0.62;
      }
      for (let i = st.notes.length - 1; i >= 0; i--) {
        const n = st.notes[i];
        n.y += dt * 92;
        if (n.hit) st.notes.splice(i, 1);
        else if (n.y > hitY + 38) {
          st.misses += 1;
          st.combo = 0;
          st.notes.splice(i, 1);
        }
      }
    };

    PG.render = (ctx, t) => {
      // Warm 10studio interior wall + framed full-wall mirror with vanity bulbs
      px(ctx, 0, 0, VW, 166, "#2c2233");
      px(ctx, 0, 0, VW, 5, "#ff7aa2");
      px(ctx, 20, 38, VW - 40, 108, "#1b1424");
      px(ctx, 24, 42, VW - 48, 100, "#64809c");
      px(ctx, 24, 42, VW - 48, 22, "#85a4c4");
      const gx = 36 + Math.round(((t * 46) % (VW - 120)));
      px(ctx, gx, 42, 20, 100, "rgba(255,255,255,0.14)");
      for (let bx = 38; bx < VW - 32; bx += 42) {
        px(ctx, bx, 34, 6, 6, Math.sin(t * 2.5 + bx * 0.04) > -0.4 ? "#fff6cc" : "#ffe08a");
      }

      // Warm honey oak studio floor
      px(ctx, 0, 166, VW, VH - 166, "#9e7045");
      for (let fy = 166; fy < VH; fy += 16) {
        px(ctx, 0, fy, VW, 14, fy % 32 === 0 ? "#c2905a" : "#b3814e");
        px(ctx, 0, fy + 14, VW, 2, "#78512c");
      }

      // Left speaker EQ bars + Right velvet bench
      px(ctx, 18, 134, 24, 54, "#1a1d26");
      const eq = Math.round((Math.sin(t * 6.5) * 0.5 + 0.5) * 14);
      px(ctx, 21, 174 - eq, 5, 4 + eq, "#ff5c8a");
      px(ctx, 28, 172 - (14 - eq), 5, 6 + (14 - eq), "#ffe066");
      px(ctx, 35, 174 - Math.round(eq * 0.6), 4, 4 + Math.round(eq * 0.6), "#72efdd");
      px(ctx, 366, 164, 96, 40, "#291a2b");
      px(ctx, 370, 168, 88, 32, "#7d324d");
      px(ctx, 374, 172, 80, 12, "#a84568");

      // Dasha dancing live (left) + Denis seated cozily cheering (right)
      const dHop = Math.round(st.dashaBounce * 10 + Math.abs(Math.sin(t * 5.2)) * 3);
      if (window.PixelSprites && window.PixelSprites.drawCharacter) {
        window.PixelSprites.drawCharacter(ctx, "dasha", 50, 134 - dHop, 2.2, (Math.floor(t * 6) % 4) + 1, "spring", false, "down", { t });
        if (window.PixelSprites.drawSitLieCharacter) {
          window.PixelSprites.drawSitLieCharacter(ctx, "denis", "sit", 412, 194, 2.0, "spring", t);
        } else {
          window.PixelSprites.drawCharacter(ctx, "denis", 384, 136, 2.0, 0, "spring", true, "left", { t });
        }
      }
      st.hearts.forEach((h) => {
        if (window.PixelSprites && window.PixelSprites.drawPixelHeart) {
          ctx.globalAlpha = Math.max(0, Math.min(1, h.life));
          window.PixelSprites.drawPixelHeart(ctx, Math.round(h.x), Math.round(h.y), 2, "#ff5c8a", "#ffd6e6");
          ctx.globalAlpha = 1;
        }
      });
      drawCrispText(ctx, "ДАША", 84, 224, 8, { col: "#ffc2d6" });
      drawCrispText(ctx, "ДЕНИС", 412, 224, 8, { col: "#bfe4ff" });

      // Crisp 4-lane falling-arrows highway
      pixelRectOutline(ctx, 132, 42, 216, 186, "rgba(18,14,28,0.88)", "#ff7aa2", "#090612");
      for (let i = 0; i < 4; i++) {
        const lx = laneX(i);
        px(ctx, lx - 18, 44, 36, 182, st.laneFlash[i] > 0 ? "rgba(255,255,255,0.22)" : "rgba(255,255,255,0.04)");
        // Expanding beat-hit glow ring!
        if (st.hitRings[i] > 0) {
          const ringR = Math.round(16 + (0.35 - st.hitRings[i]) * 26);
          ctx.globalAlpha = Math.max(0, st.hitRings[i] / 0.35);
          pixelDisc(ctx, lx, hitY, ringR, Math.round(ringR * 0.72), laneCols[i], 2);
          ctx.globalAlpha = 1;
        }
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

      // Final clear win overlay card inside highway when done
      if (st.phase === "done") {
        pixelRectOutline(ctx, 138, 92, 204, 72, "#191229", "#7be088", "#090612");
        drawCrispText(ctx, "СВЯЗКА НА 100%!", VW / 2, 102, 12, { col: "#a8ffc0", maxW: 190 });
        drawCrispText(ctx, `ОЧКИ: ${st.score}`, VW / 2, 124, 12, { col: "#ffe066", maxW: 190 });
        drawCrispText(ctx, `ЛУЧШЕЕ КОМБО: x${st.bestCombo}`, VW / 2, 144, 8, { col: "#ffc2d6", maxW: 190 });
      }

      // Header & bottom status
      pixelRectOutline(ctx, 24, 8, VW - 48, 26, "#1b1426", "#ff7aa2", "#090612");
      drawCrispText(ctx, `10STUDIO · ${st.hits}/${st.goal} · ${st.score}`, 36, 16, 8, { col: "#ffe066", align: "left" });
      drawCrispText(
        ctx,
        st.combo >= 2 && st.phase === "play" ? `КОМБО x${st.combo}!` : st.feedback,
        VW - 36,
        16,
        8,
        { col: st.fbColor, align: "right", maxW: 190 }
      );
      pixelRectOutline(ctx, 24, VH - 36, VW - 48, 26, "#181124", "#ffd070", "#0d0914");
      drawCrispText(
        ctx,
        st.phase === "done" ? "Денис аплодирует стоя: «Самая красивая танцовщица Перми!»" : "Жми стрелки / WASD или кнопки снизу, когда нота в рамке!",
        VW / 2,
        VH - 28,
        8,
        { col: "#ffe8a3", maxW: VW - 68 }
      );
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
        if (!e.repeat || PG.gameId !== "zvezda_shot") PG.onKey(e.code || e.key);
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
