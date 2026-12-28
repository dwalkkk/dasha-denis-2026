/* ==========================================================================
   epilogue.js — «Предложение & Крепкая семья» (Procedural 448x252 Pixel Art)
   Zero external PNG dependencies (100% procedural Perm pixel art).
   - Scene 0: Предложение руки и сердца (matching photo_37, photo_38 & video_1)
              + real media viewer buttons for proposal_1.jpg, proposal_2.jpg, proposal.mp4
   - Scene 1: Новый 2027 год · Набережная Камы («СЧАСТЬЕ НЕ ЗА ГОРАМИ» + салют)
   - Scene 2: 2 января 2027 · 6 лет вместе · Наш уютный дом с Твикс
   - Scene 3: Крепкая семья · Вместе навсегда (golden walk with Twix)
   API: window.Epilogue = { start(onExit, opts), stop(), isOpen() }
        window.Epilogue2035 (alias)
   Dedicated bottom dock band (0 overlap on desktop 1280x720 AND iPhone 844x390!).
   ========================================================================== */
(function () {
  "use strict";

  const WW = 448;
  const WH = 252;

  const SCENES = [
    {
      id: "proposal",
      title: "Предложение руки и сердца",
      sub: "«Ты сделала этот год самым счастливым. Выходи за меня?»",
      dur: 12.0,
    },
    {
      id: "ny_kama",
      title: "Новый 2027 год · Набережная Камы",
      sub: "«Счастье не за горами» · Праздничный салют над Пермью",
      dur: 10.2,
    },
    {
      id: "cozy_home",
      title: "2 января 2027 · 6 лет вместе",
      sub: "Наш уютный дом, тёплый чай и любимая Твикс",
      dur: 10.2,
    },
    {
      id: "strong_family",
      title: "Крепкая семья · Вместе навсегда",
      sub: "Даша, Денис и Твикс · Начало новой главы",
      dur: 11.0,
    },
  ];

  let S = null;

  function px(ctx, x, y, w, h, col) {
    if (w <= 0 || h <= 0) return;
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function disc(ctx, cx, cy, rx, ry, col, st) {
    const step = st || 1;
    const ox = Math.round(cx);
    const oy = Math.round(cy);
    ctx.fillStyle = col;
    for (let dy = -ry; dy <= ry; dy += step) {
      const ny = dy / (ry + 0.35);
      const span = Math.round((rx * Math.sqrt(Math.max(0, 1 - ny * ny))) / step) * step;
      if (span > 0) ctx.fillRect(ox - span, oy + dy, span * 2, step);
    }
  }

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smoothstep(a, b, x) {
    const t = clamp((x - a) / Math.max(1e-6, b - a), 0, 1);
    return t * t * (3 - 2 * t);
  }
  function snap8(v) { return Math.max(8, Math.round(v / 8) * 8); }

  function fontFamily() {
    try {
      const f = getComputedStyle(document.documentElement).getPropertyValue("--font-pixel").trim();
      if (f) return f;
    } catch (_) {}
    return '"MinecraftPixel", monospace';
  }

  function playFoley(name, vol) {
    try {
      if (typeof window.__playFoley === "function") window.__playFoley(name, vol);
    } catch (_) {}
  }

  const HEART_BMP = [".XX.XX.", "XHXXXXX", "XXXXXXX", ".XXXXX.", "..XXX..", "...X..."];
  function drawHeart(g, x, y, u, fill, hi, sh) {
    for (let r = 0; r < HEART_BMP.length; r++) {
      for (let c = 0; c < 7; c++) {
        const ch = HEART_BMP[r][c];
        if (ch === ".") continue;
        let col = fill;
        if (ch === "H" && hi) col = hi;
        else if (sh && ((r >= 3 && c >= 4) || (r === 2 && c === 6))) col = sh;
        px(g, x + c * u, y + r * u, u, u, col);
      }
    }
  }

  // Grounded Stardew-consistent Twix wrapper (uses PixelSprites.drawTwix when available!)
  function drawTwixGrounded(g, cx, footY, t, opts) {
    const o = opts || {};
    const S = window.PixelSprites;
    if (S && typeof S.drawTwix === "function") {
      // At s=2, drawTwix draws ~16x16*2 = 32px tall with paws near y+24
      disc(g, cx, footY, 10, 3, "rgba(18,12,20,0.32)", 1);
      S.drawTwix(g, Math.round(cx - 16), Math.round(footY - 26), 1.6, t, o);
      return;
    }
    const x = Math.round(cx);
    const y = Math.round(footY - 4);
    const wag = Math.round(Math.sin(t * 4.5) * 2);
    disc(g, x, footY, 10, 3, "rgba(18,12,20,0.34)", 1);
    px(g, x - 11, y - 4 + wag, 7, 3, "#a8845c");
    px(g, x - 12, y - 6 + wag, 3, 4, "#59412b");
    px(g, x - 6, y - 6, 13, 8, "#302116");
    px(g, x - 5, y - 5, 11, 6, "#a8845c");
    px(g, x - 3, y - 5, 2, 5, "#59412b");
    px(g, x + 1, y - 5, 2, 5, "#59412b");
    const hx = x + 5, hy = y - 10;
    px(g, hx - 1, hy - 1, 10, 9, "#302116");
    px(g, hx, hy, 8, 7, "#a8845c");
    px(g, hx, hy - 3, 3, 4, "#a8845c");
    px(g, hx + 5, hy - 3, 3, 4, "#a8845c");
    px(g, hx + 2, hy + 4, 4, 2, "#e8dcc8");
    px(g, hx + 1, hy + 2, 2, 2, "#7b8c3b");
    px(g, hx + 5, hy + 2, 2, 2, "#7b8c3b");
    px(g, hx + 3, hy + 4, 2, 1, "#c97b63");
  }

  /* ------------------------------------------------------------------ *
   * Mini pixel font for «СЧАСТЬЕ НЕ ЗА ГОРАМИ» on Kama embankment
   * ------------------------------------------------------------------ */
  const LETTERS = {
    "С": ["0111", "1000", "1000", "1000", "0111"],
    "Ч": ["1001", "1001", "0111", "0001", "0001"],
    "А": ["0110", "1001", "1111", "1001", "1001"],
    "Т": ["1111", "0110", "0110", "0110", "0110"],
    "Ь": ["1000", "1000", "1110", "1001", "1110"],
    "Е": ["1111", "1000", "1110", "1000", "1111"],
    "Н": ["1001", "1001", "1111", "1001", "1001"],
    "З": ["1110", "0001", "0110", "0001", "1110"],
    "Г": ["1111", "1000", "1000", "1000", "1000"],
    "О": ["0110", "1001", "1001", "1001", "0110"],
    "Р": ["1110", "1001", "1110", "1000", "1000"],
    "М": ["1001", "1111", "1001", "1001", "1001"],
    "И": ["1001", "1011", "1101", "1001", "1001"],
    " ": ["00", "00", "00", "00", "00"],
  };

  function drawHappinessBanner(g, str, cx, y, scale, col, glow) {
    const s = scale || 2;
    let totalW = 0;
    for (let i = 0; i < str.length; i++) totalW += (LETTERS[str[i]] ? LETTERS[str[i]][0].length : 2) * s + s;
    let x = Math.round(cx - totalW / 2);
    for (let i = 0; i < str.length; i++) {
      const gl = LETTERS[str[i]];
      if (!gl) { x += 3 * s; continue; }
      for (let r = 0; r < gl.length; r++) {
        for (let c = 0; c < gl[r].length; c++) {
          if (gl[r][c] === "1") {
            if (glow) px(g, x + c * s - 1, y + r * s - 1, s + 2, s + 2, glow);
            px(g, x + c * s, y + r * s, s, s, col);
          }
        }
      }
      x += (gl[0].length + 1) * s;
    }
  }

  /* ------------------------------------------------------------------ *
   * Lush pink-peach rose bouquet + glossy balloons + ornate clock tower
   * ------------------------------------------------------------------ */
  function drawRoseBouquet(g, cx, cy) {
    const x = Math.round(cx);
    const y = Math.round(cy);
    // Kraft-pink wrap cone
    px(g, x - 7, y + 4, 14, 10, "#994e68");
    px(g, x - 5, y + 6, 10, 10, "#d98ca6");
    px(g, x - 9, y - 4, 20, 12, "#f8bbd0");
    // Ribbon bow
    px(g, x - 3, y + 12, 6, 2, "#ff7aa2");
    px(g, x - 1, y + 14, 2, 4, "#e85d88");
    // Multi-layered rose blooms
    disc(g, x + 1, y - 2, 10, 8, "#8a2946", 1);
    disc(g, x - 3, y - 3, 5, 5, "#f48fb1", 1);
    disc(g, x + 5, y - 2, 5, 5, "#ffab91", 1);
    disc(g, x + 1, y - 6, 5, 4, "#fff3e0", 1);
    disc(g, x + 1, y + 1, 5, 4, "#f06292", 1);
    px(g, x - 4, y - 5, 2, 2, "#ffe6f0");
    px(g, x + 4, y - 4, 2, 2, "#fff5e6");
    px(g, x, y - 7, 2, 2, "#ffffff");
    // Little greenery leaves
    px(g, x - 9, y - 3, 4, 3, "#498755");
    px(g, x + 9, y - 4, 4, 3, "#498755");
  }

  function drawBalloon(g, x, y, col, hi, sh, strLen) {
    const ox = Math.round(x);
    const oy = Math.round(y);
    // Curved ribbon string
    for (let i = 0; i < (strLen || 36); i += 4) {
      const sway = Math.round(Math.sin(i * 0.14) * 1.5);
      px(g, ox + sway, oy + 12 + i, 1, 4, "rgba(255,235,245,0.48)");
    }
    disc(g, ox, oy, 10, 12, "#241122", 1);
    disc(g, ox, oy, 9, 11, sh, 1);
    disc(g, ox - 1, oy - 1, 8, 9, col, 1);
    // Glossy crescent highlight
    px(g, ox - 5, oy - 7, 3, 5, hi);
    px(g, ox - 3, oy - 9, 2, 2, "#ffffff");
    px(g, ox - 2, oy + 11, 4, 2, sh);
  }

  function drawHeroSprite(g, who, cx, footY, scale, frame, season, flipX, dir, t) {
    const S = window.PixelSprites;
    if (S && typeof S.drawCharacter === "function") {
      // Foot baseline sits nicely at y + 29*scale
      const sx = Math.round(cx - 16 * scale);
      const sy = Math.round(footY - 29 * scale);
      disc(g, cx, footY, Math.round(9 * scale / 2), 3, "rgba(18,10,24,0.34)", 1);
      S.drawCharacter(g, who, sx, sy, scale, frame || 0, season || "proposal", Boolean(flipX), dir || "down", { t });
      return true;
    }
    return false;
  }

  /* ------------------------------------------------------------------ *
   * Rich Stardew pine New Year tree (layered boughs, lights, ornaments)
   * ------------------------------------------------------------------ */
  function drawLushNewYearTree(g, cx, baseY, t) {
    const x = Math.round(cx);
    // Soft tree floor shadow + tree skirt rug
    disc(g, x, baseY + 2, 34, 8, "rgba(32,20,24,0.28)", 2);
    disc(g, x, baseY, 26, 6, "#8c2334", 1);
    disc(g, x, baseY - 1, 22, 4, "#c9384e", 1);
    // Trunk
    px(g, x - 6, baseY - 16, 12, 16, "#3b2214");
    px(g, x - 4, baseY - 15, 8, 14, "#633b22");

    // 5 lush stepped bough tiers with highlights & snow-softened shadow edges
    const tiers = [
      { y: baseY - 36, hw: 34, h: 24 },
      { y: baseY - 58, hw: 28, h: 24 },
      { y: baseY - 80, hw: 22, h: 24 },
      { y: baseY - 102, hw: 16, h: 24 },
      { y: baseY - 122, hw: 10, h: 22 },
    ];
    tiers.forEach((tr, idx) => {
      for (let r = 0; r < tr.h; r += 2) {
        const w = Math.round(tr.hw * (0.42 + 0.65 * (r / tr.h)));
        const col = r < 4 ? "#4aa361" : (r > tr.h - 5 ? "#173d24" : "#246138");
        px(g, x - w, tr.y + r, w * 2, 2, col);
      }
      // Subtle warm golden garland draping across tier
      const gy = tr.y + Math.round(tr.h * 0.58);
      for (let gx = -tr.hw + 8; gx <= tr.hw - 8; gx += 6) {
        const dip = Math.round(Math.cos((gx / Math.max(1, tr.hw)) * 1.4) * 3);
        const lit = Math.sin(t * 4.5 + idx * 1.3 + gx * 0.25) > -0.15;
        px(g, x + gx, gy + dip, 3, 2, lit ? "#ffe875" : "#a87a28");
      }
    });

    // Colorful baubles
    const orn = [
      [x - 18, baseY - 22, "#ff5c8a"], [x + 12, baseY - 20, "#ffd866"], [x - 4, baseY - 26, "#72efdd"],
      [x + 16, baseY - 42, "#ff5c8a"], [x - 14, baseY - 44, "#ffe066"], [x + 4, baseY - 48, "#ffffff"],
      [x - 10, baseY - 68, "#72efdd"], [x + 10, baseY - 64, "#ff5c8a"], [x, baseY - 90, "#ffe066"],
      [x - 7, baseY - 88, "#ff5c8a"], [x + 6, baseY - 108, "#72efdd"],
    ];
    orn.forEach(([ox, oy, col], i) => {
      px(g, ox - 1, oy - 1, 5, 5, "#1a2820");
      px(g, ox, oy, 3, 3, Math.sin(t * 3.8 + i * 1.7) > -0.35 ? col : "#384d40");
      px(g, ox, oy, 1, 1, "#ffffff");
    });

    // Glowing golden star topper connected cleanly to the tip!
    const sy = baseY - 130;
    disc(g, x, sy + 2, 10, 10, "rgba(255,228,115,0.28)", 2);
    px(g, x - 2, sy - 4, 4, 14, "#ffd43b");
    px(g, x - 7, sy + 1, 14, 4, "#ffd43b");
    px(g, x - 4, sy - 1, 8, 8, "#ffe875");
    px(g, x - 2, sy + 1, 4, 4, "#fffdf0");

    // Wrapped gifts nestled under the tree
    px(g, x - 24, baseY - 10, 14, 12, "#4a1b26");
    px(g, x - 22, baseY - 8, 10, 8, "#e63956");
    px(g, x - 18, baseY - 8, 2, 8, "#ffe066");
    px(g, x + 10, baseY - 12, 16, 14, "#1e3a59");
    px(g, x + 12, baseY - 10, 12, 10, "#4ea8de");
    px(g, x + 17, baseY - 10, 2, 10, "#ffffff");
  }

  /* ------------------------------------------------------------------ *
   * SCENE 0: Proposal Cutscene (photo_37 / photo_38 / video_1)
   * ------------------------------------------------------------------ */
  function renderProposal(g, t) {
    // Rich warm magenta-plum ambient evening room
    const wallGrad = g.createLinearGradient(0, 0, WW, WH);
    wallGrad.addColorStop(0, "#35163a");
    wallGrad.addColorStop(0.5, "#6b2048");
    wallGrad.addColorStop(1, "#2a132c");
    g.fillStyle = wallGrad;
    g.fillRect(0, 0, WW, WH);

    // Subtle textured brick wall glow left & right (echoing photo_38 white brick!)
    for (let by = 20; by < 176; by += 10) {
      px(g, 0, by, 122, 1, "rgba(255,220,235,0.06)");
      px(g, 326, by, 122, 1, "rgba(255,220,235,0.06)");
    }

    // Ornate tall white-framed evening window (photo_37!)
    px(g, 130, 18, 188, 148, "#261424");
    px(g, 136, 24, 176, 136, "#f4edf2");
    px(g, 142, 30, 78, 124, "#16203d");
    px(g, 228, 30, 78, 124, "#16203d");

    // Starlit Perm skyline left pane
    [[156, 46], [182, 38], [202, 58], [168, 72], [194, 86]].forEach(([sx, sy], i) => {
      px(g, sx, sy, 2, 2, Math.sin(t * 2.5 + i) > 0 ? "#fffdf0" : "#b8d0f2");
    });
    px(g, 148, 114, 68, 40, "#242840");
    px(g, 156, 124, 7, 9, "#ffd980");
    px(g, 172, 130, 7, 9, "#ff99b8");
    px(g, 192, 122, 7, 9, "#ffe8a3");

    // Illuminated historic clock tower right pane (textured brick, arches, green dome, crisp clock!)
    px(g, 240, 62, 54, 92, "#9c5240");
    for (let cy = 66; cy < 152; cy += 8) px(g, 240, cy, 54, 1, "#7d3e30");
    // Decorative white quoins / pilasters
    px(g, 240, 62, 4, 92, "#e8d5cc");
    px(g, 290, 62, 4, 92, "#e8d5cc");
    // Ornate green tiled roof & spire
    px(g, 238, 56, 58, 6, "#2d4f40");
    px(g, 244, 44, 46, 12, "#3f6e59");
    px(g, 252, 35, 30, 9, "#508a70");
    px(g, 265, 30, 4, 6, "#ffd866"); // gold finial!
    // Lit amber clock tower window arch & glowing dial
    px(g, 248, 70, 38, 34, "#ffcf6e");
    px(g, 250, 72, 34, 30, "#ffe49e");
    disc(g, 267, 87, 12, 12, "#241d1c", 1);
    disc(g, 267, 87, 10, 10, "#fff8dc", 1);
    px(g, 266, 78, 2, 2, "#1c1824");
    px(g, 266, 94, 2, 2, "#1c1824");
    px(g, 258, 86, 2, 2, "#1c1824");
    px(g, 274, 86, 2, 2, "#1c1824");
    px(g, 267, 80, 1, 8, "#1c1824");
    px(g, 267, 87, 6, 1, "#1c1824");
    // Arched lower tower windows
    [250, 272].forEach((wx) => {
      px(g, wx, 118, 12, 18, "#291c1e");
      px(g, wx + 2, 120, 8, 14, "#ffd278");
    });

    // Crisp window crossbars & glass sheen
    px(g, 140, 90, 168, 5, "#f4edf2");
    px(g, 221, 28, 6, 128, "#f4edf2");
    px(g, 152, 36, 4, 48, "rgba(255,255,255,0.08)");
    px(g, 234, 36, 4, 48, "rgba(255,255,255,0.08)");

    // Warm wooden plank floor
    px(g, 0, 174, WW, WH - 174, "#4a2a36");
    for (let fy = 174; fy < WH; fy += 14) {
      px(g, 0, fy, WW, 12, fy % 28 === 0 ? "#6e3e4d" : "#613644");
      px(g, 0, fy + 12, WW, 2, "#381f29");
    }
    // Warm magenta romantic floor spotlight
    g.fillStyle = "rgba(255, 86, 148, 0.16)";
    g.fillRect(92, 174, 264, 78);

    // Glossy red & white balloons flanking both sides
    const s1 = Math.sin(t * 1.4) * 3;
    const s2 = Math.cos(t * 1.2) * 3;
    drawBalloon(g, 70 + s1, 56, "#d92b45", "#ff8fa3", "#8c1528", 48);
    drawBalloon(g, 96 + s2, 78, "#f7f0f7", "#ffffff", "#c7b8c9", 44);
    drawBalloon(g, 114 + s1, 46, "#c8233c", "#ff758a", "#821223", 46);
    drawBalloon(g, 54 + s2, 98, "#d92b45", "#ff8fa3", "#8c1528", 48);

    drawBalloon(g, 334 + s2, 50, "#c8233c", "#ff758a", "#821223", 48);
    drawBalloon(g, 362 + s1, 74, "#f7f0f7", "#ffffff", "#c7b8c9", 44);
    drawBalloon(g, 382 + s2, 46, "#d92b45", "#ff8fa3", "#8c1528", 46);
    drawBalloon(g, 348 + s1, 104, "#c8233c", "#ff758a", "#821223", 48);

    // Grounded crisp Stardew couple choreography (well above bottom dock band!)
    const footY = 224;
    if (t < 4.5) {
      // Denis kneels slightly lower with velvet ring box sparkling toward Dasha!
      drawHeroSprite(g, "denis", 184, footY + 6, 2.0, 0, "proposal", false, "right", t);
      // Velvet ring box floating between them at hand height
      const bx = 207, by = footY - 28;
      px(g, bx - 4, by - 4, 9, 9, "#1c1020");
      px(g, bx - 3, by - 3, 7, 7, "#9e1c42");
      px(g, bx - 1, by - 7, 3, 3, "#fff4b8");
      if (Math.sin(t * 9) > 0) {
        px(g, bx - 4, by - 6, 9, 1, "#ffffff");
        px(g, bx, by - 10, 1, 9, "#ffffff");
      }
      drawHeroSprite(g, "dasha", 252, footY, 2.0, 0, "proposal", true, "left", t);
      drawRoseBouquet(g, 268, footY - 24);
      if (t > 1.0) drawHeart(g, 215, 148 + Math.round(Math.sin(t * 3.5) * 3), 2, "#ff5c93", "#ffd4e6", "#b81e54");
    } else if (t < 6.8) {
      const p = smoothstep(4.5, 6.2, t);
      drawHeroSprite(g, "denis", lerp(192, 210, p), footY, 2.0, 0, "proposal", false, "right", t);
      drawHeroSprite(g, "dasha", lerp(252, 236, p), footY, 2.0, 0, "proposal", true, "left", t);
      drawRoseBouquet(g, lerp(268, 254, p), footY - 24);
    } else {
      drawHeroSprite(g, "denis", 214, footY, 2.0, 0, "proposal", false, "right", t);
      drawHeroSprite(g, "dasha", 234, footY, 2.0, 0, "proposal", true, "left", t);
      drawRoseBouquet(g, 252, footY - 24);
      // Sparkling engagement ring glint
      if (Math.sin(t * 10) > -0.2) {
        px(g, 226, footY - 24, 3, 3, "#fff4b8");
        px(g, 224, footY - 23, 7, 1, "#ffffff");
      }
      for (let i = 0; i < 6; i++) {
        const hy = 156 - (((t * 18) + i * 24) % 96);
        const hx = 224 + Math.sin(t * 2.4 + i * 1.3) * 28;
        drawHeart(g, hx, hy, i % 2 === 0 ? 2 : 1, i % 3 === 0 ? "#ffd866" : "#ff5c93", "#fff0f6", "#a81d4c");
      }
    }
  }

  /* ------------------------------------------------------------------ *
   * SCENE 1: New Year 2027 · Kama Embankment + Fireworks
   * ------------------------------------------------------------------ */
  function renderNyKama(g, t) {
    px(g, 0, 0, WW, 128, "#101830");
    px(g, 0, 48, WW, 80, "#192647");
    px(g, 0, 96, WW, 32, "#24355c");
    for (let i = 0; i < 36; i++) {
      const sx = (i * 73 + 19) % WW;
      const sy = (i * 41 + 7) % 100;
      px(g, sx, sy, 1, 1, Math.sin(t * 2.6 + i) > 0.2 ? "#ffffff" : "#8fb3e8");
    }

    const bursts = [
      { cx: 112, cy: 52, col: "#ff5c8a", hi: "#ffd4e6", ph: 0 },
      { cx: 228, cy: 40, col: "#ffd866", hi: "#fff7c2", ph: 1.4 },
      { cx: 336, cy: 56, col: "#72efdd", hi: "#d8fff8", ph: 2.7 },
    ];
    bursts.forEach((b) => {
      const p = ((t * 0.65 + b.ph) % 1.4) / 1.4;
      if (p > 0.85) return;
      const rad = p * 38;
      g.globalAlpha = clamp(1 - p * 0.9, 0, 1);
      for (let k = 0; k < 12; k++) {
        const ang = (k / 12) * Math.PI * 2;
        px(g, Math.round(b.cx + Math.cos(ang) * rad), Math.round(b.cy + Math.sin(ang) * rad + p * p * 12), 3, 3, k % 2 === 0 ? b.col : b.hi);
      }
      g.globalAlpha = 1;
    });

    px(g, 0, 128, WW, 48, "#293e5e");
    px(g, 0, 134, WW, 42, "#395278");
    px(g, 96, 140, 32, 4, "rgba(255,92,138,0.28)");
    px(g, 206, 138, 44, 4, "rgba(255,216,102,0.32)");
    px(g, 318, 142, 34, 4, "rgba(114,239,221,0.26)");

    px(g, 0, 174, WW, 78, "#d4e0f0");
    px(g, 0, 172, WW, 6, "#eef5fc");
    px(g, 0, 166, WW, 2, "#3d4659");
    for (let rx = 12; rx < WW; rx += 26) px(g, rx, 166, 3, 12, "#2e3545");

    drawHappinessBanner(g, "СЧАСТЬЕ НЕ ЗА ГОРАМИ", WW / 2, 138, 2, "#e02b3a", "rgba(255,60,80,0.35)");

    [62, 386].forEach((lx) => {
      px(g, lx, 114, 4, 68, "#242936");
      disc(g, lx + 2, 114, 8, 8, "rgba(255,220,130,0.35)", 2);
      px(g, lx - 2, 110, 8, 8, "#fff5bd");
    });

    drawHeroSprite(g, "denis", 206, 224, 2.0, 0, "winter", false, "right", t);
    drawHeroSprite(g, "dasha", 236, 224, 2.0, 0, "winter", true, "left", t);
    drawTwixGrounded(g, 276, 224, t, { facingLeft: true });
    drawHeart(g, 215, 152 + Math.round(Math.sin(t * 3.8) * 3), 2, "#ff4d6d", "#ffd6e6", "#b81d48");

    for (let i = 0; i < 28; i++) {
      px(g, (i * 53 + t * (12 + (i % 5) * 3)) % WW, (i * 37 + t * (18 + (i % 4) * 5)) % WH, 2, 2, "rgba(255,255,255,0.75)");
    }
  }

  /* ------------------------------------------------------------------ *
   * SCENE 2: 2 Jan 2027 · 6 Years Together · Cozy Home with Twix
   * ------------------------------------------------------------------ */
  function renderCozyHome(g, t) {
    // Warm cream apartment wall + molding
    px(g, 0, 0, WW, 168, "#eadec9");
    px(g, 0, 152, WW, 16, "#c2aa8e");
    px(g, 0, 162, WW, 6, "#8c6e54");

    // Warm oak laminate floor
    px(g, 0, 168, WW, WH - 168, "#755a44");
    for (let fy = 168; fy < WH; fy += 16) {
      px(g, 0, fy, WW, 14, fy % 32 === 0 ? "#a38368" : "#96785e");
      px(g, 0, fy + 14, WW, 2, "#614a37");
    }

    // Window showing snowy Perm night + warm window frame
    px(g, 152, 28, 156, 98, "#3b2318");
    px(g, 158, 34, 144, 86, "#1d2d52");
    px(g, 158, 100, 144, 20, "#cbd9eb");
    px(g, 228, 34, 4, 86, "#f5f0e8");
    px(g, 158, 76, 144, 3, "#f5f0e8");
    for (let i = 0; i < 16; i++) {
      px(g, 162 + ((i * 29 + t * 8) % 136), 38 + ((i * 19 + t * 14) % 72), 2, 2, "#fff");
    }
    // Burgundy curtains (photo_4 inspired!)
    px(g, 132, 20, 26, 136, "#6e1c2b");
    px(g, 150, 20, 8, 136, "#9e2e40");
    px(g, 302, 20, 26, 136, "#6e1c2b");
    px(g, 302, 20, 8, 136, "#9e2e40");
    px(g, 128, 18, 204, 4, "#8c5c3c"); // curtain rod

    // Cozy oval rug in front of sofa
    disc(g, 232, 220, 96, 22, "#7d2d3e", 2);
    disc(g, 232, 219, 88, 18, "#a84458", 2);
    disc(g, 232, 218, 76, 14, "#d9b89c", 2);

    // Rich lush Stardew New Year tree left!
    drawLushNewYearTree(g, 72, 206, t);

    // Cozy white sofa with brown floral throw blanket (photo_3!)
    px(g, 156, 146, 152, 54, "#2d211d");
    px(g, 160, 150, 144, 46, "#ece5da");
    px(g, 178, 152, 108, 34, "#5c3b30");
    [[188, 158], [224, 164], [258, 158], [208, 174], [244, 172]].forEach(([bx, by]) => {
      px(g, bx, by, 12, 3, "#b8907d");
      px(g, bx + 4, by - 2, 4, 7, "#a17a68");
    });

    // Crisp Stardew Denis & Dasha relaxing together right in front of the sofa!
    drawHeroSprite(g, "denis", 206, 216, 1.9, 0, "winter", false, "down", t);
    drawHeroSprite(g, "dasha", 236, 216, 1.9, 0, "winter", true, "down", t);

    // Grounded Twix curled comfortably on the cozy rug RIGHT next to the couple (NEVER floating in window!)
    drawTwixGrounded(g, 294, 222, t, { facingLeft: true });

    // Wooden coffee table + 2 steaming mugs of lemon tea (cleanly above dock band!)
    px(g, 188, 222, 76, 20, "#3b2316");
    px(g, 192, 224, 68, 12, "#b88254");
    px(g, 204, 215, 9, 10, "#fff8f0");
    px(g, 206, 217, 5, 3, "#d9a23b");
    px(g, 236, 215, 9, 10, "#ffc2d6");
    px(g, 238, 217, 5, 3, "#d9a23b");
    // Tiny steam wisps
    const stY = Math.round(Math.sin(t * 4) * 2);
    px(g, 207, 210 + stY, 2, 3, "rgba(255,255,255,0.6)");
    px(g, 239, 209 - stY, 2, 3, "rgba(255,255,255,0.6)");

    drawHeart(g, 216, 134 + Math.round(Math.sin(t * 3.2) * 3), 2, "#ff5c8a", "#ffd6e6", "#b81d48");
    g.fillStyle = "rgba(255,214,132,0.10)";
    g.fillRect(0, 0, WW, WH);
  }

  /* ------------------------------------------------------------------ *
   * SCENE 3: Strong Family · Golden Park Stroll Together
   * ------------------------------------------------------------------ */
  function renderStrongFamily(g, t) {
    const sky = g.createLinearGradient(0, 0, 0, 140);
    sky.addColorStop(0, "#4e3978");
    sky.addColorStop(0.5, "#f08c6e");
    sky.addColorStop(1, "#ffd28a");
    g.fillStyle = sky;
    g.fillRect(0, 0, WW, 140);
    disc(g, 224, 108, 34, 34, "#fff2bd", 2);
    disc(g, 224, 108, 24, 24, "#fffdf0", 2);

    // Park trees + silhouettes
    for (let tx = 18; tx < WW; tx += 52) {
      px(g, tx + 14, 128, 8, 32, "#4a3328");
      disc(g, tx + 18, 124, 22, 18, "#3e5c3b", 2);
      disc(g, tx + 15, 118, 14, 11, "#628f50", 2);
    }

    // Golden park lawn & warm paved avenue
    px(g, 0, 154, WW, 98, "#4c7a42");
    px(g, 0, 182, WW, 54, "#d9c2a3");
    px(g, 0, 180, WW, 4, "#efe0c9");
    px(g, 0, 236, WW, 16, "#3c6334");

    // Warm streetlamps along park walk
    [88, 244, 384].forEach((lx) => {
      px(g, lx, 126, 4, 54, "#2d2833");
      disc(g, lx + 2, 124, 9, 9, "rgba(255,228,140,0.32)", 2);
      px(g, lx - 2, 120, 8, 7, "#fff4b8");
    });

    const pxPos = 100 + ((t * 28) % 240);
    const walkFrame = (Math.floor(t * 6) % 4) + 1;
    drawHeroSprite(g, "denis", pxPos, 218, 2.0, walkFrame, "spring", false, "right", t);
    drawHeroSprite(g, "dasha", pxPos + 32, 218, 2.0, walkFrame, "spring", false, "right", t);
    drawTwixGrounded(g, pxPos + 72, 220, t, { facingLeft: false });

    for (let i = 0; i < 6; i++) {
      const hy = 152 - (((t * 16) + i * 26) % 108);
      const hx = pxPos + 16 + Math.sin(t * 2.1 + i * 1.5) * 34;
      drawHeart(g, hx, hy, i % 2 === 0 ? 2 : 1, i % 3 === 0 ? "#ffe066" : "#ff5c93", "#fff5fa", "#a81d4c");
    }
  }

  function renderScene(g, idx, t) {
    if (idx === 0) renderProposal(g, t);
    else if (idx === 1) renderNyKama(g, t);
    else if (idx === 2) renderCozyHome(g, t);
    else renderStrongFamily(g, t);
  }

  /* ------------------------------------------------------------------ *
   * Real Proposal Media Modal (proposal_1.jpg / proposal_2.jpg / proposal.mp4)
   * ------------------------------------------------------------------ */
  function openProposalMedia(kind) {
    if (!S) return;
    closeProposalMedia();
    const wrap = document.createElement("div");
    wrap.className = "epilogue-media-modal";
    wrap.style.cssText =
      "position:absolute;inset:0;z-index:20;background:rgba(12,8,20,0.92);" +
      "display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:14px;box-sizing:border-box;";
    const font = fontFamily();

    if (kind === "video") {
      const v = document.createElement("video");
      v.src = "media/videos/proposal.mp4";
      v.poster = "media/thumbs/proposal.jpg";
      v.controls = true;
      v.playsInline = true;
      v.autoplay = true;
      v.style.cssText = "max-width:92%;max-height:74vh;border:3px solid #ffd070;background:#000;";
      wrap.appendChild(v);
    } else {
      const row = document.createElement("div");
      row.style.cssText = "display:flex;gap:12px;align-items:center;justify-content:center;flex-wrap:wrap;max-height:74vh;";
      ["media/photos/proposal_1.jpg", "media/photos/proposal_2.jpg"].forEach((src) => {
        const im = document.createElement("img");
        im.src = src;
        im.alt = "Предложение руки и сердца";
        im.style.cssText = "max-height:66vh;max-width:44vw;object-fit:contain;border:3px solid #fff8ee;box-shadow:0 0 0 3px #ff5c93;";
        row.appendChild(im);
      });
      wrap.appendChild(row);
    }

    const back = makeBtn("ВЕРНУТЬСЯ К СЦЕНЕ", `font-family:${font};border-color:#ff5c93;min-height:44px;`);
    back.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      closeProposalMedia();
    });
    wrap.appendChild(back);
    S.root.appendChild(wrap);
    S.mediaModal = wrap;
  }

  function closeProposalMedia() {
    if (!S || !S.mediaModal) return;
    if (S.mediaModal.parentNode) S.mediaModal.parentNode.removeChild(S.mediaModal);
    S.mediaModal = null;
  }

  function makeBtn(label, extra) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    const font = fontFamily();
    b.style.cssText =
      "display:inline-flex;align-items:center;justify-content:center;gap:6px;" +
      "min-height:44px;min-width:44px;padding:0 12px;margin:0;box-sizing:border-box;" +
      `font-family:${font};font-size:16px;font-weight:400;line-height:16px;` +
      "color:#fff8ee;background:rgba(22,16,38,0.92);border:2px solid #ffd070;border-radius:0;" +
      "box-shadow:0 0 0 2px #120d1c, 2px 2px 0 #120d1c;cursor:pointer;" +
      "text-shadow:2px 2px 0 #120d1c;-webkit-tap-highlight-color:transparent;" +
      "touch-action:manipulation;user-select:none;" +
      (extra || "");
    return b;
  }

  function drawHud() {
    const ctx = S.ctx;
    const W = S.W;
    const dpr = S.dpr;
    const sc = SCENES[S.scene];
    const compact = S.cssH <= 420;
    const topY = Math.round((compact ? 8 : 14) * dpr);
    const tSize = snap8((compact ? 16 : clamp(S.cssH * 0.032, 16, 24)) * dpr);
    const sSize = snap8((compact ? 8 : clamp(S.cssH * 0.02, 8, 16)) * dpr);
    const font = S.font;
    const drawText = (str, y, sz, col, sh) => {
      ctx.save();
      ctx.font = `400 ${sz}px ${font}`;
      ctx.textBaseline = "top";
      ctx.textAlign = "center";
      let fsz = sz;
      const maxW = compact ? W * 0.66 : W * 0.78;
      while (ctx.measureText(str).width > maxW && fsz > 8) {
        fsz -= 8;
        ctx.font = `400 ${fsz}px ${font}`;
      }
      const u = Math.max(1, Math.round(fsz / 12));
      ctx.fillStyle = "#140e20";
      [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]].forEach(([dx, dy]) => {
        ctx.fillText(str, W / 2 + dx * u, y + dy * u);
      });
      if (sh) {
        ctx.fillStyle = sh;
        ctx.fillText(str, W / 2 + u, y + u);
      }
      ctx.fillStyle = col;
      ctx.fillText(str, W / 2, y);
      ctx.restore();
      return fsz;
    };

    const used = drawText(sc.title, topY, tSize, "#fff8ee", "#ff5c93");
    drawText(sc.sub, topY + used + Math.round((compact ? 4 : 6) * dpr), sSize, "#ffd866", "#3d1e42");
  }

  function updateControls() {
    if (!S || !S.dots) return;
    S.dots.forEach((d, i) => {
      const act = i === S.scene;
      d.style.borderColor = act ? "#ffd866" : "rgba(255,244,230,0.45)";
      d.style.background = act ? "rgba(86,32,68,0.95)" : "rgba(22,16,38,0.88)";
    });
    if (S.mediaBar) {
      S.mediaBar.style.display = S.scene === 0 ? "inline-flex" : "none";
    }
    if (S.nextBtn) {
      S.nextBtn.textContent = S.scene === SCENES.length - 1 ? "Готово" : ">";
    }
  }

  function goScene(idx, playSound) {
    if (!S) return;
    if (idx >= SCENES.length) {
      exit(false);
      return;
    }
    S.scene = ((idx % SCENES.length) + SCENES.length) % SCENES.length;
    S.sceneT = 0;
    closeProposalMedia();
    updateControls();
    if (playSound) playFoley("click", 0.14);
  }

  function resize() {
    if (!S) return;
    const cssW = S.root.clientWidth || window.innerWidth || 1;
    const cssH = S.root.clientHeight || window.innerHeight || 1;
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    S.cssW = cssW;
    S.cssH = cssH;
    S.dpr = dpr;
    S.W = Math.max(1, Math.round(cssW * dpr));
    S.H = Math.max(1, Math.round(cssH * dpr));
    S.canvas.width = S.W;
    S.canvas.height = S.H;
    S.ctx.imageSmoothingEnabled = false;
  }

  function frame(now) {
    if (!S) return;
    S.raf = requestAnimationFrame(frame);
    const dt = S.last ? Math.min(0.05, Math.max(0.001, (now - S.last) / 1000)) : 0.016;
    S.last = now;
    if (!S.mediaModal) {
      S.sceneT += dt;
      S.totalT += dt;
    }
    renderScene(S.bufCtx, S.scene, S.sceneT);

    // Reserve a crisp dedicated bottom band for the single-row control dock (ZERO overlap on characters/mugs!)
    const dockBandPx = Math.round(60 * S.dpr);
    const artH = Math.max(1, S.H - dockBandPx);
    const scale = Math.max(S.W / WW, artH / WH);
    const dw = Math.ceil(WW * scale);
    const dh = Math.ceil(WH * scale);
    const dx = Math.round((S.W - dw) / 2);
    // Bias framing toward lower floor/actors so feet & table always stay above the dock seam!
    const dy = Math.round(artH - dh);

    S.ctx.imageSmoothingEnabled = false;
    S.ctx.fillStyle = "#161124";
    S.ctx.fillRect(0, 0, S.W, S.H);
    S.ctx.save();
    S.ctx.beginPath();
    S.ctx.rect(0, 0, S.W, artH);
    S.ctx.clip();
    S.ctx.drawImage(S.buf, dx, Math.min(0, dy), dw, dh);
    S.ctx.restore();

    // Crisp pixel seam line separating artwork from control dock
    px(S.ctx, 0, artH, S.W, Math.max(2, Math.round(2 * S.dpr)), "#aa6b79");

    drawHud();
  }

  function exit(silent) {
    if (!S) return;
    const cb = S.onExit;
    stop();
    if (!silent && typeof cb === "function") {
      try { cb(false); } catch (e) { if (window.console) console.error(e); }
    }
  }

  function stop() {
    if (!S) return;
    const st = S;
    S = null;
    window.__mdEpilogueOpen = false;
    try { cancelAnimationFrame(st.raf); } catch (_) {}
    window.removeEventListener("keydown", st.onKeyDown, true);
    window.removeEventListener("resize", st.onResize);
    if (st.root && st.root.parentNode) st.root.parentNode.removeChild(st.root);
  }

  function start(onExit, opts) {
    window.__mdEpilogueOpen = true;
    try { if (typeof window.__mdStopFinale === "function") window.__mdStopFinale(); } catch (_) {}
    if (S) {
      if (typeof onExit === "function") S.onExit = onExit;
      if (opts && typeof opts.scene === "number") goScene(opts.scene, false);
      return;
    }

    const o = opts || {};
    const root = document.createElement("div");
    root.className = "epilogue-overlay";
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.setAttribute("aria-label", "Предложение и Крепкая семья");
    root.style.cssText = "position:fixed;inset:0;z-index:85;background:#161124;overflow:hidden;touch-action:none;";

    const canvas = document.createElement("canvas");
    canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;image-rendering:pixelated;image-rendering:crisp-edges;";
    root.appendChild(canvas);

    const closeBtn = makeBtn("Закрыть", "position:absolute;top:max(8px,env(safe-area-inset-top));right:max(8px,env(safe-area-inset-right));z-index:6;border-color:#ff5c93;");
    closeBtn.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); exit(false); });
    root.appendChild(closeBtn);

    // Single unified bottom control dock row inside the dedicated bottom band (ZERO overlap!)
    const dock = document.createElement("div");
    dock.style.cssText =
      "position:absolute;left:50%;transform:translateX(-50%);bottom:max(8px,env(safe-area-inset-bottom));" +
      "z-index:6;display:inline-flex;align-items:center;gap:6px;flex-wrap:nowrap;white-space:nowrap;";

    const mediaBar = document.createElement("div");
    mediaBar.style.cssText = "display:inline-flex;align-items:center;gap:6px;margin-right:6px;";
    const photoBtn = makeBtn("Фото", "border-color:#ff7aa2;background:rgba(48,18,38,0.95);padding:0 10px;");
    photoBtn.addEventListener("click", (e) => { e.stopPropagation(); openProposalMedia("photos"); });
    const videoBtn = makeBtn("Видео", "border-color:#ffe066;background:rgba(48,32,16,0.95);padding:0 10px;");
    videoBtn.addEventListener("click", (e) => { e.stopPropagation(); openProposalMedia("video"); });
    mediaBar.appendChild(photoBtn);
    mediaBar.appendChild(videoBtn);
    dock.appendChild(mediaBar);

    const prevBtn = makeBtn("<", "padding:0 10px;");
    prevBtn.addEventListener("click", (e) => { e.stopPropagation(); goScene(S.scene - 1, true); });
    dock.appendChild(prevBtn);

    const dots = SCENES.map((sc, i) => {
      const b = makeBtn(String(i + 1), "padding:0;width:44px;min-width:44px;");
      b.title = sc.title;
      b.addEventListener("click", (e) => { e.stopPropagation(); goScene(i, true); });
      dock.appendChild(b);
      return b;
    });

    const nextBtn = makeBtn(">", "padding:0 12px;border-color:#7be088;");
    nextBtn.addEventListener("click", (e) => { e.stopPropagation(); goScene(S.scene + 1, true); });
    dock.appendChild(nextBtn);
    root.appendChild(dock);

    const buf = document.createElement("canvas");
    buf.width = WW;
    buf.height = WH;
    const bufCtx = buf.getContext("2d");
    bufCtx.imageSmoothingEnabled = false;

    const onKeyDown = (e) => {
      if (!S) return;
      if (e.key === "Escape") {
        if (S.mediaModal) closeProposalMedia();
        else exit(false);
        e.preventDefault();
        e.stopPropagation();
      } else if (!S.mediaModal && (e.key === "ArrowRight" || e.key === " ")) {
        goScene(S.scene + 1, true);
        e.preventDefault();
      } else if (!S.mediaModal && e.key === "ArrowLeft") {
        goScene(S.scene - 1, true);
        e.preventDefault();
      }
    };

    (document.body || document.documentElement).appendChild(root);

    S = {
      root,
      canvas,
      ctx: canvas.getContext("2d"),
      buf,
      bufCtx,
      font: fontFamily(),
      dots,
      nextBtn,
      mediaBar,
      mediaModal: null,
      scene: typeof o.scene === "number" ? clamp(o.scene | 0, 0, SCENES.length - 1) : 0,
      sceneT: 0,
      totalT: 0,
      last: 0,
      raf: 0,
      onExit: typeof onExit === "function" ? onExit : null,
      onKeyDown,
      onResize: resize,
    };

    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("resize", resize);
    resize();
    updateControls();
    S.raf = requestAnimationFrame(frame);
  }

  const API = {
    start,
    stop,
    isOpen: () => Boolean(S),
  };

  window.Epilogue = API;
  window.Epilogue2035 = API;
})();
