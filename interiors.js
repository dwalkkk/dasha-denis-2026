/* ==========================================================================
   interiors.js — Museum-Grade 16-bit Stardew Valley Interiors (Perm Edition)
   Transplanted directly from high-detail reference engine:
     1. tsum_ddx       (1360x680) — DDX athletic purple/orange neon gym + «ОТЕЛЬ УРАЛ» + 5 workouts
     2. magnit         (900x460)  — High-detail drink fridge, stocked shelves, checkout & ice cream freezer
     3. bakery_chudo   (880x450)  — Arched brick oven, flour sacks, baguette basket, oak bread shelves, croissants & café booth
     4. apartment      (960x560)  — Bright white lattice kitchen, floral throw sofa, floral bedroom, shower + Twix litter box
     5. zvezda_stadium (1080x600) — Stadion Zvezda, «АМКАР ПЕРМЬ» stands, yellow stairs, dugouts, penalty spot
     6. arena_pc       (1040x580) — ARENA 24/7 cyber-club, yellow/blue neon, DXRacer chairs, RGB CS2 setups
     7. dance_10studio (960x560)  — Honey oak parquet, framed live mirror w/ vanity bulbs, barre, Denis seated on couch
   ALL PixelKit.plankFloor calls use safe palette keys (ZERO black striped floors!).
   Zero emojis, zero fillText in baked canvases (all labels via CrispText).
   ========================================================================== */
(function () {
  "use strict";

  function hash2d(x, y) {
    let n = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) ^ 1274126177;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }

  // Пылинки в лучах потолочных LED-колец «DDX»
  const DUST_MOTES = Array.from({ length: 44 }, (_, i) => ({
    x: 80 + ((i * 197) % 1200),
    y: 120 + ((i * 113) % 490),
    r: i % 3 === 0 ? 2 : 1,
    speed: 6 + (i % 5) * 2.4,
    phase: i * 1.1,
  }));

  /* ==================== 16-BIT PIXEL ART GEOMETRY HELPERS ====================
     Только чёткие ступенчатые пиксельные сканы, тёплые тёмные контуры и Bayer-дизеринг.
     ========================================================================== */

  function px(ctx, x, y, w, h, col) {
    if (w <= 0 || h <= 0) return;
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  // Drawn into each room's static art once, beneath the furniture and actors.
  // Leave the window crossbar unlit: narrow bands make the source legible
  // even when a short landscape viewport shows only part of the room.
  function windowLightOnFloor(ctx, x, y, pane, rows, lean, reverse = false) {
    for (let r = 0; r < rows; r++) {
      if (r === Math.floor(rows * 0.48)) continue;
      const u = r / rows, shift = Math.round(r * lean / 2) * 2;
      const col = u < 0.34 ? "rgba(255,221,157,.25)"
        : u < 0.73 ? "rgba(255,224,170,.19)" : "rgba(255,226,179,.12)";
      const yy = y + (reverse ? -r : r) * 4;
      px(ctx, x+shift, yy, pane, 4, col);
      px(ctx, x+shift+pane+4, yy, pane, 4, col);
    }
  }

  // A pair of fabric side panels, gathered halfway up rather than hiding
  // the view. Each shop uses its own cloth and still reads from the street.
  function cafeCurtains(ctx, x, cloth, edge, check) {
    for (let side = 0; side < 2; side++) {
      const l = side ? x+72 : x+4;
      for (let i=0; i<6; i++) {
        const w = 15-i*2;
        px(ctx, l+(side?15-w:0), 39+i*5, w, 5, cloth);
      }
      px(ctx, side ? l+9 : l, 67, 6, 3, "#e1b478");
      px(ctx, side ? l+10 : l, 71, 5, 12, edge);
      px(ctx, side ? l+12 : l+1, 41, 2, 22, edge);
      if (check) {
        px(ctx, side ? l+6 : l, 46, 10, 2, check);
        px(ctx, side ? l+9 : l, 54, 7, 2, check);
      }
    }
    px(ctx, x+1, 36, 90, 2, "#8c603c");
    px(ctx, x-1, 35, 3, 4, "#d4a765");
    px(ctx, x+90, 35, 3, 4, "#d4a765");
  }

  const ROOM_TARGET_ARROW_DOWN = [
    "...OOOOOO...",
    "...OHHHGO...",
    "...OHGGGO...",
    ".OOOHGGGOOO.",
    "OHHHGGGGGHGO",
    ".OGGGGGGGGO.",
    "..OGGGGGGO..",
    "...OGGGGO...",
    "....OGGO....",
    ".....OO.....",
  ];

  function drawRoomTargetDownArrow(ctx, cx, bottomY) {
    const u = 2;
    const gh = ROOM_TARGET_ARROW_DOWN.length;
    const gw = ROOM_TARGET_ARROW_DOWN[0].length;
    const ox = Math.round((cx - (gw * u) * 0.5) / u) * u;
    const oy = Math.round((bottomY - gh * u) / u) * u;
    for (let y = 0; y < gh; y++) {
      const row = ROOM_TARGET_ARROW_DOWN[y];
      for (let x = 0; x < gw; x++) {
        const ch = row[x];
        if (ch === ".") continue;
        ctx.fillStyle = ch === "O" ? "#261a14" : (ch === "H" ? "#fff7c2" : "#ffe066");
        ctx.fillRect(ox + x * u, oy + y * u, u, u);
      }
    }
  }

  // Единая пиксельная SE-тень в интерьере через PixelSprites.drawUnifiedShadowWorld (0 px зазора!)
  function drawRoomShadow(ctx, cx, yBase, rx, ry, castY) {
    const S = window.PixelSprites;
    if (S && S.drawUnifiedShadowWorld) {
      S.drawUnifiedShadowWorld(ctx, Math.round(cx), Math.round(yBase), 2, {
        kind: "oval",
        rx: Math.max(2, Math.round((rx || 16) / 2)),
        ry: Math.max(1, Math.round((ry || 5) / 2)),
        castY: castY != null ? castY : 3,
        yBase: 0,
      });
    } else {
      pixelDisc(ctx, cx + 2, yBase + 1, rx || 16, ry || 5, "rgba(18, 24, 42, 0.26)", 2);
    }
  }

  // Ступенчатый пиксельный эллипс / диск без антиалиасинга
  function pixelDisc(ctx, cx, cy, rx, ry, col, step) {
    const st = step || 2;
    const ox = Math.round(cx);
    const oy = Math.round(cy);
    ctx.fillStyle = col;
    for (let dy = -ry; dy <= ry; dy += st) {
      const ny = dy / (ry + 0.35);
      const span = Math.round((rx * Math.sqrt(Math.max(0, 1 - ny * ny))) / st) * st;
      if (span > 0) {
        ctx.fillRect(ox - span, oy + dy, span * 2, st);
      }
    }
  }

  // Ступенчатое пиксельное кольцо (для потолочных LED-светильников, блинов, столиков)
  function pixelRing(ctx, cx, cy, rx, ry, tx, ty, col, step) {
    const st = step || 2;
    const ox = Math.round(cx);
    const oy = Math.round(cy);
    const irx = Math.max(0, rx - tx);
    const iry = Math.max(0, ry - ty);
    ctx.fillStyle = col;
    for (let dy = -ry; dy <= ry; dy += st) {
      const nyOut = dy / (ry + 0.35);
      const spanOut = Math.round((rx * Math.sqrt(Math.max(0, 1 - nyOut * nyOut))) / st) * st;
      if (spanOut <= 0) continue;
      if (Math.abs(dy) >= iry || irx <= 0 || iry <= 0) {
        ctx.fillRect(ox - spanOut, oy + dy, spanOut * 2, st);
      } else {
        const nyIn = dy / (iry + 0.35);
        const spanIn = Math.round((irx * Math.sqrt(Math.max(0, 1 - nyIn * nyIn))) / st) * st;
        const segW = Math.max(st, spanOut - spanIn);
        ctx.fillRect(ox - spanOut, oy + dy, segW, st);
        ctx.fillRect(ox + spanIn, oy + dy, segW, st);
      }
    }
  }

  // Мягкое ступенчатое пиксельное световое пятно с лёгким Bayer-краем (Stardew / Terraria glow)
  function pixelLightPool(ctx, cx, cy, rx, ry, rgb, peakAlpha) {
    const layers = [
      [1.0, 0.24],
      [0.74, 0.34],
      [0.48, 0.42],
    ];
    const ox = Math.round(cx / 2) * 2;
    const oy = Math.round(cy / 2) * 2;
    layers.forEach(([k, w]) => {
      const a = peakAlpha * w;
      if (a <= 0.004) return;
      pixelDisc(ctx, ox, oy, Math.round(rx * k), Math.round(ry * k), `rgba(${rgb}, ${a.toFixed(3)})`, 2);
    });
    // Пиксельный дизеринг по внешнему ободу света
    const drx = rx + 6;
    const dry = ry + 4;
    const da = peakAlpha * 0.16;
    if (da > 0.004) {
      ctx.fillStyle = `rgba(${rgb}, ${da.toFixed(3)})`;
      for (let dy = -dry; dy <= dry; dy += 4) {
        const ny = dy / (dry + 0.5);
        const span = Math.round((drx * Math.sqrt(Math.max(0, 1 - ny * ny))) / 4) * 4;
        if (span > 4) {
          ctx.fillRect(ox - span, oy + dy, 2, 2);
          ctx.fillRect(ox + span - 2, oy + dy, 2, 2);
        }
      }
    }
  }

  // Чёткий пиксельный отрезок без сглаживания
  function pixelSeg(ctx, x1, y1, x2, y2, size, col) {
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)) / 1.5));
    ctx.fillStyle = col;
    const hs = size / 2;
    const sz = Math.max(1, Math.round(size));
    for (let i = 0; i <= steps; i++) {
      const k = i / steps;
      ctx.fillRect(Math.round(x1 + (x2 - x1) * k - hs), Math.round(y1 + (y2 - y1) * k - hs), sz, sz);
    }
  }

  // Анатомический пиксельный сегмент конечности с плавным мышечным рельефом (сужение к колену и щиколотке!)
  function drawTonedLimb(ctx, x1, y1, x2, y2, rStart, rMid, rEnd, curveAmt, cols) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const nx = dy / len;
    const ny = -dx / len;
    const steps = Math.max(4, Math.ceil(len * 1.4));

    const sample = (k) => {
      const arch = Math.sin(k * Math.PI);
      const rad = k < 0.5
        ? rStart + (rMid - rStart) * (k * 2)
        : rMid + (rEnd - rMid) * ((k - 0.5) * 2);
      return {
        cx: x1 + dx * k + nx * curveAmt * arch,
        cy: y1 + dy * k + ny * curveAmt * arch,
        r: rad,
      };
    };

    // 1. Тёплый тёмный контур
    ctx.fillStyle = cols.out;
    for (let i = 0; i <= steps; i++) {
      const p = sample(i / steps);
      const d = Math.max(2, Math.round((p.r + 1.15) * 2));
      ctx.fillRect(Math.round(p.cx - d / 2), Math.round(p.cy - d / 2), d, d);
    }
    // 2. Базовый тон ткани / кожи + нижняя тень
    ctx.fillStyle = cols.dark || cols.base;
    for (let i = 0; i <= steps; i++) {
      const p = sample(i / steps);
      const d = Math.max(2, Math.round(p.r * 2));
      ctx.fillRect(Math.round(p.cx - d / 2), Math.round(p.cy - d / 2), d, d);
    }
    // 3. Основной объём
    ctx.fillStyle = cols.base;
    for (let i = 0; i <= steps; i++) {
      const p = sample(i / steps);
      const d = Math.max(1, Math.round(p.r * 1.65));
      ctx.fillRect(Math.round(p.cx - d / 2 + nx * 0.3), Math.round(p.cy - d / 2 + ny * 0.3), d, d);
    }
    // 4. Рельефный мышечный блик по верхней дуге квадрицепса / икры
    if (cols.hi) {
      ctx.fillStyle = cols.hi;
      for (let i = 2; i <= steps - 2; i++) {
        const k = i / steps;
        const p = sample(k);
        const hd = k > 0.2 && k < 0.72 ? 2 : 1;
        ctx.fillRect(
          Math.round(p.cx + nx * (p.r * 0.42) - hd / 2),
          Math.round(p.cy + ny * (p.r * 0.42) - hd / 2),
          hd,
          hd
        );
      }
    }
  }

  // Пышное тропическое растение / папоротник-монстера в терракотовом кашпо Stardew
  function drawPottedPlant(ctx, x, y, sway, lush) {
    const sw = Math.round(sway || 0);
    drawRoomShadow(ctx, x, y + 20, 12, 4);

    // Терракотовый горшок с ободком, орнаментом и землёй
    px(ctx, x - 9, y + 2, 18, 18, "#4a2216");
    px(ctx, x - 10, y + 2, 20, 5, "#4a2216");
    px(ctx, x - 9, y + 3, 18, 3, "#df825b");
    px(ctx, x - 8, y + 3, 8, 2, "#f5a47f");
    px(ctx, x - 7, y + 7, 14, 12, "#b85a37");
    px(ctx, x - 6, y + 7, 5, 11, "#d4714c");
    px(ctx, x + 3, y + 7, 4, 11, "#8c3f24");
    px(ctx, x - 7, y + 9, 14, 2, "#9c472b");
    px(ctx, x - 7, y + 2, 14, 2, "#3b251a");

    // Многослойная резная листва (папоротник / монстера)
    const leaves = lush
      ? [
          [-16, -10, 10, 7, "#1b4226"],
          [7, -11, 10, 7, "#1b4226"],
          [-13, -18, 12, 9, "#1b4226"],
          [2, -19, 12, 9, "#1b4226"],
          [-7, -23, 14, 10, "#1b4226"],
          [-14, -9, 8, 5, "#2d703d"],
          [7, -10, 8, 5, "#2d703d"],
          [-11, -16, 10, 7, "#327a42"],
          [2, -17, 10, 7, "#2d703d"],
          [-6, -21, 12, 8, "#388748"],
          [-9, -15, 6, 4, "#5cb559"],
          [3, -16, 5, 4, "#5cb559"],
          [-4, -20, 7, 4, "#68c462"],
          [-3, -19, 4, 2, "#a3e87d"],
          [-12, -8, 4, 2, "#68c462"],
          [8, -9, 4, 2, "#5cb559"],
        ]
      : [
          [-14, -12, 28, 15, "#1b4226"],
          [-10, -19, 20, 9, "#1b4226"],
          [-12, -11, 24, 12, "#2e703e"],
          [-8, -17, 16, 8, "#357d44"],
          [-10, -11, 15, 7, "#56ad53"],
          [-6, -16, 10, 5, "#68c25f"],
          [-5, -15, 5, 2, "#9ee37b"],
          [3, -9, 4, 3, "#88d468"],
        ];

    leaves.forEach(([dx, dy, lw, lh, col]) => {
      const k = dy < -14 ? sw : Math.round(sw * 0.5);
      px(ctx, x + dx + k, y + dy, lw, lh, col);
    });
    // Стебли к горшку
    px(ctx, x - 3, y - 2, 2, 5, "#265c33");
    px(ctx, x + 1, y - 3, 2, 6, "#347842");
  }

  // Детализированный блин для штанги/тренажёра анфас (с ободом и стальной втулкой)
  function drawWeightDiscFront(ctx, cx, cy, rOut, pal) {
    pixelDisc(ctx, cx, cy, rOut, rOut, pal.out, 2);
    pixelDisc(ctx, cx, cy, rOut - 2, rOut - 2, pal.dark, 2);
    pixelDisc(ctx, cx, cy, rOut - 3, rOut - 3, pal.base, 2);
    if (rOut >= 8) {
      pixelRing(ctx, cx, cy, rOut - 3, rOut - 3, 2, 2, pal.hi, 2);
    }
    px(ctx, cx - Math.max(2, Math.floor(rOut * 0.5)), cy - Math.max(2, Math.floor(rOut * 0.6)), 3, 2, pal.spec);
    // Центральное стальное кольцо-втулка
    pixelDisc(ctx, cx, cy, 3, 3, pal.out, 1);
    px(ctx, cx - 2, cy - 2, 4, 4, "#aebad1");
    px(ctx, cx - 1, cy - 1, 2, 2, "#eef5ff");
  }

  const PLATE_RED = { out: "#3b151c", dark: "#8f1922", base: "#cf2732", hi: "#eb4b56", spec: "#ff8c94" };
  const PLATE_BLUE = { out: "#17263d", dark: "#1d4b82", base: "#2c6ec2", hi: "#5296eb", spec: "#99cbff" };
  const PLATE_YELLOW = { out: "#423012", dark: "#ad7e17", base: "#e6b429", hi: "#ffd95e", spec: "#fff5b8" };

  function drawRubberFloor(ctx, x, y, w, h) {
    const PK = window.PixelKit;
    if (PK && PK.rubberFloor) {
      PK.rubberFloor(ctx, x, y, w, h, 2);
      return;
    }
    px(ctx, x, y, w, h, "#282c36");
    for (let rx = x; rx < x + w; rx += 32) {
      for (let ry = y; ry < y + h; ry += 32) {
        const bw = Math.min(32, x + w - rx);
        const bh = Math.min(32, y + h - ry);
        const v = hash2d(rx, ry);
        px(ctx, rx + 2, ry + 2, Math.max(0, bw - 2), Math.max(0, bh - 2), v > 0.6 ? "#2f3440" : "#242830");
        px(ctx, rx + 6 + Math.floor(v * 10), ry + 6, 2, 2, "#4b5263");
        px(ctx, rx + 18, ry + 18 + Math.floor(v * 8), 2, 2, "#635342");
      }
    }
  }

  // Тёплая кладка из тёсаного камня (Stardew / Terraria ashlar stone blocks)
  function drawAshlarStoneBlocks(ctx, x, y, w, h, opts) {
    const o = opts || {};
    const mortar = o.mortar || "#2c292b";
    const tones = o.tones || ["#4d4a4e", "#595559", "#454246", "#625d61"];
    const hi = o.hi || "#787276";
    const sh = o.sh || "#383538";
    const rowH = o.rowH || 12;
    const colW = o.colW || 26;

    px(ctx, x, y, w, h, mortar);
    for (let ry = 0, row = 0; ry < h; ry += rowH, row++) {
      const bh = Math.min(rowH - 2, h - ry - 1);
      if (bh <= 1) continue;
      const off = (row % 2) * Math.floor(colW / 2);
      for (let rx = -off; rx < w; rx += colW) {
        const sx = Math.max(1, rx + 1);
        const ex = Math.min(w - 1, rx + colW - 1);
        const bw = ex - sx;
        if (bw <= 2) continue;
        const v = hash2d(x + sx, y + ry);
        const base = tones[Math.floor(v * tones.length) % tones.length];
        px(ctx, x + sx, y + ry + 1, bw, bh, base);
        px(ctx, x + sx, y + ry + 1, bw, 2, hi);
        px(ctx, x + sx, y + ry + 1, 2, bh, hi);
        px(ctx, x + sx, y + ry + bh - 1, bw, 2, sh);
        if (bw > 10 && v > 0.52) {
          px(ctx, x + sx + 4, y + ry + 5, 4, 2, sh);
        }
      }
    }
  }

  /* ==================== ИНТЕРЬЕР 1: ФИТНЕС-КЛУБ «DDX» ==================== */
  let gymStaticCanvas = null;

  function buildGymStaticLayer(room) {
    const PK = window.PixelKit;
    const c = document.createElement("canvas");
    c.width = room.w;
    c.height = room.h;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    // 1. Зона 1–2 (Вестибюль, Фитнес-бар, Лаунж): благородная тёмно-сланцевая каменная плитка
    if (PK) {
      PK.tileFloor(ctx, 40, 136, 520, 504, {
        tileSize: 18,
        c1: "#524f4d",
        c2: "#494645",
        grout: "#363433",
        hi: "#63605d",
      }, 2);
    } else {
      px(ctx, 40, 136, 520, 504, "#4e4c4a");
    }
    for (let tx = 44; tx < 554; tx += 36) {
      for (let ty = 140; ty < 636; ty += 36) {
        const v = hash2d(tx, ty);
        if (v > 0.42) {
          px(ctx, tx + Math.floor(v * 12), ty + 8, 10, 2, "rgba(255, 248, 236, 0.06)");
          px(ctx, tx + 6, ty + 20 + Math.floor(v * 6), 8, 2, "rgba(32, 28, 26, 0.14)");
        }
      }
    }

    // 2. Зона 3 (Центральный зал): тёплая кремово-мраморная керамогранитная плитка
    if (PK) {
      PK.tileFloor(ctx, 560, 136, 360, 406, {
        tileSize: 18,
        c1: "#d4cec0",
        c2: "#cbc4b5",
        grout: "#a8a192",
        hi: "#e3ded0",
      }, 2);
    } else {
      px(ctx, 560, 136, 360, 406, "#cfc9bc");
    }
    for (let tx = 566; tx < 912; tx += 36) {
      for (let ty = 142; ty < 534; ty += 36) {
        const v = hash2d(tx + 19, ty + 7);
        if (v > 0.55) {
          px(ctx, tx + 6, ty + 10, 12, 2, "rgba(255, 252, 244, 0.22)");
          px(ctx, tx + 12, ty + 14, 8, 2, "rgba(155, 146, 130, 0.18)");
        }
      }
    }

    // Алюминиевый порожек с заклёпками между сланцем и кремовой плиткой
    px(ctx, 555, 136, 8, 504, "#363b47");
    px(ctx, 557, 136, 4, 504, "#9aa4b8");
    px(ctx, 558, 136, 2, 504, "#dce4f2");
    for (let ry = 148; ry < 634; ry += 28) {
      px(ctx, 558, ry, 2, 2, "#5c6478");
    }

    // Полоса крапчатого резинового покрытия под кардио-дорожками у южных окон
    drawRubberFloor(ctx, 556, 542, 364, 98);
    px(ctx, 556, 540, 364, 4, "#3b414f");
    px(ctx, 556, 541, 364, 2, "#7c869c");

    // 3. Зона 4 (Свободные веса - Восток/Юго-восток): амортизирующая крапчатая резина
    drawRubberFloor(ctx, 920, 326, 400, 314);
    px(ctx, 918, 326, 4, 314, "#3c4252");
    px(ctx, 919, 326, 2, 314, "#7c869c");

    // 4. Зона 5 (Зал групповых программ - Северо-восток): медовый дубовый паркет Stardew
    if (PK) {
      PK.plankFloor(ctx, 920, 136, 400, 186, PK.PAL.wood.oak, 2);
    } else {
      px(ctx, 920, 136, 400, 186, "#c99645");
    }

    windowLightOnFloor(ctx, 80, 148, 29, 22, .9);
    for (let wx = 572; wx <= 824; wx += 84) {
      windowLightOnFloor(ctx, wx+2, 636, 28, 12, -.6, true);
    }

    // ==================== СЕВЕРНАЯ СТЕНА И ЛОФТ-ПОТОЛОК ====================
    // Индустриальный потолок с двутавровыми стальными балками и оцинкованным воздуховодом
    px(ctx, 40, 0, 1280, 34, "#1b1f29");
    for (let bx = 72; bx < 1300; bx += 92) {
      px(ctx, bx, 0, 14, 34, "#252b38");
      px(ctx, bx + 2, 0, 3, 34, "#3c4559");
      px(ctx, bx + 10, 0, 2, 34, "#161922");
    }
    // Главный вентиляционный короб с хомутами и решётками
    px(ctx, 92, 5, 1196, 22, "#171b24");
    px(ctx, 94, 7, 1192, 18, "#394152");
    px(ctx, 94, 7, 1192, 4, "#5d6880");
    px(ctx, 94, 9, 1192, 2, "#7f8ca8");
    px(ctx, 94, 21, 1192, 4, "#272d3b");
    for (let cx = 118; cx < 1270; cx += 70) {
      px(ctx, cx, 6, 4, 20, "#242936");
      px(ctx, cx + 1, 7, 2, 18, "#6c7894");
    }
    for (let vx = 144; vx < 1250; vx += 140) {
      px(ctx, vx, 11, 32, 10, "#1d222e");
      px(ctx, vx + 2, 12, 28, 8, "#2a3142");
      for (let rx = vx + 4; rx < vx + 30; rx += 5) {
        px(ctx, rx, 13, 3, 6, "#58637a");
      }
    }

    // Левая северная стена (Вестибюль и Лаунж): фактурные архитектурные панели с карнизом и плинтусом
    px(ctx, 40, 34, 520, 102, "#949290");
    px(ctx, 40, 34, 520, 8, "#6e6d6c");
    px(ctx, 40, 42, 520, 3, "#aba8a4");
    px(ctx, 40, 45, 520, 48, "#9e9c99");
    px(ctx, 40, 93, 520, 3, "#7c7a78");
    px(ctx, 40, 96, 520, 28, "#878583");
    for (let wx = 80; wx < 560; wx += 48) {
      px(ctx, wx, 42, 2, 82, "#787674");
      px(ctx, wx + 2, 42, 2, 82, "#aba8a4");
    }
    // Высокий тёмно-сланцевый плинтус
    px(ctx, 40, 124, 520, 12, "#2f323b");
    px(ctx, 40, 124, 520, 2, "#545968");

    // Стеклянная входная группа (ВЫХОД) с видом на крыльцо и улицу
    px(ctx, 70, 40, 84, 96, "#282d38");
    px(ctx, 74, 44, 76, 92, "#aeb7c4");
    px(ctx, 76, 46, 72, 88, "#dce3ed");
    px(ctx, 80, 50, 29, 82, "#75b3db");
    px(ctx, 115, 50, 29, 82, "#75b3db");
    px(ctx, 80, 50, 29, 28, "#b8e3ff");
    px(ctx, 115, 50, 29, 28, "#b8e3ff");
    // Летняя зелень и ступеньки крыльца за стеклом
    px(ctx, 80, 76, 29, 12, "#5ca349");
    px(ctx, 115, 76, 29, 12, "#5ca349");
    for (let st = 0; st < 5; st++) {
      const sy = 90 + st * 8;
      px(ctx, 80, sy, 29, 6, st % 2 === 0 ? "#687080" : "#565d6b");
      px(ctx, 115, sy, 29, 6, st % 2 === 0 ? "#687080" : "#565d6b");
    }
    // Ступенчатые пиксельные блики на стёклах + ручки-скобы
    for (let gl = 0; gl < 5; gl++) {
      px(ctx, 83 + gl * 3, 54 + gl * 10, 5, 10, "rgba(255, 255, 255, 0.38)");
      px(ctx, 118 + gl * 3, 54 + gl * 10, 5, 10, "rgba(255, 255, 255, 0.34)");
    }
    px(ctx, 103, 84, 3, 20, "#eef4fc");
    px(ctx, 118, 84, 3, 20, "#eef4fc");
    // Придверный резиновый коврик у входа
    if (PK) {
      PK.carpet(ctx, 76, 138, 72, 22, { base: "#363a45", border: "#d95b22", out: "#22252e" }, 2);
    }
    // Световой короб «ВЫХОД» (текст рисует CrispText)
    px(ctx, 84, 27, 56, 17, "#163824");
    px(ctx, 86, 29, 52, 13, "#25ad5c");
    px(ctx, 88, 30, 48, 3, "#5ce08e");
    // Пожарный извещатель справа от двери
    px(ctx, 156, 88, 12, 14, "#3b1c20");
    px(ctx, 158, 90, 8, 10, "#d92b32");
    px(ctx, 160, 93, 4, 4, "#fff5f5");

    // 4 матовые стеклянные двери раздевалок с металлическими отбойниками и бейджами
    [212, 274, 412, 466].forEach((dx, idx) => {
      px(ctx, dx - 3, 44, 48, 92, "#323742");
      px(ctx, dx, 47, 42, 89, "#7d8594");
      px(ctx, dx + 2, 49, 38, 2, "#aeb7c7");
      px(ctx, dx + 5, 53, 32, 72, "#c6d6e3");
      px(ctx, dx + 7, 55, 11, 68, "#dfeef7");
      px(ctx, dx + 24, 55, 11, 68, "#aac0d1");
      // Матовые горизонтальные полосы стекла
      for (let my = 66; my <= 106; my += 10) {
        px(ctx, dx + 7, my, 28, 3, "#eef7fc");
      }
      // Табличка на двери
      px(ctx, dx + 16, 58, 10, 8, idx % 2 === 0 ? "#d95b22" : "#2c6ec2");
      px(ctx, dx + 19, 60, 4, 4, "#ffffff");
      // Нижний стальной отбойник + ручка
      px(ctx, dx + 4, 126, 34, 8, "#949ead");
      px(ctx, dx + 6, 127, 30, 2, "#cfd8e6");
      px(ctx, dx + 31, 86, 5, 16, "#2c313d");
      px(ctx, dx + 32, 88, 3, 12, "#eef4fc");
    });

    // Яркая абстрактная картина в деревянно-золотистой галерейной раме (ddx_in_1)
    px(ctx, 343, 42, 48, 80, "rgba(28, 22, 32, 0.34)");
    px(ctx, 338, 37, 50, 82, "#3b2316");
    px(ctx, 340, 39, 46, 78, "#b88746");
    px(ctx, 342, 41, 42, 74, "#2c221e");
    const artRows = [
      "bbbbbbbwwwwr",
      "bbbbbwwwrrrr",
      "bbbbwwrrrrgg",
      "bbbwwrrggggg",
      "bbwwrrggwwbb",
      "bwwrrggwbbbr",
      "wwrrggwbbwrr",
      "wrrggwbbwrrg",
      "rrggwbbwrrgg",
      "rggwwwrrrggg",
      "gggggrrrgggg",
      "rrrrrrrggggg",
      "rrrrggggggbb",
      "rrrrrrrrbbbb",
      "bbbrrrrrrbbb",
      "bbbbbrrrrrbb",
      "bbbbbbbrrrrr",
    ];
    const artPal = { b: "#215a9e", w: "#f2f7ff", r: "#d42635", g: "#f2be38" };
    for (let r = 0; r < artRows.length; r++) {
      for (let col = 0; col < artRows[r].length; col++) {
        px(ctx, 344 + col * 3, 43 + r * 4, 3, 4, artPal[artRows[r][col]]);
      }
    }

    // Парные постеры в рамах справа от дверей
    [515, 536].forEach((ax, idx) => {
      px(ctx, ax - 1, 55, 19, 33, "rgba(28, 22, 32, 0.28)");
      px(ctx, ax - 2, 53, 18, 32, "#382419");
      px(ctx, ax, 55, 14, 28, "#f2ede4");
      px(ctx, ax + 2, 57, 10, 24, "#1e4273");
      px(ctx, ax + 3, 60 + idx * 2, 8, 10, "#52aceb");
      px(ctx, ax + 4, 63 + idx * 2, 5, 4, "#f5ca52");
      px(ctx, ax + 5, 73, 5, 5, "#d62d3e");
    });

    // Центральная северная стена тренажёрного зала: лофтовая графитовая кирпичная кладка Stardew/Terraria!
    if (PK && PK.brickWall) {
      PK.brickWall(ctx, 560, 34, 354, 92, {
        out: "#1e222c",
        base: "#313745",
        shade: "#282d39",
        hi: "#3f4657",
        mortar: "#20242e",
      }, 2);
    } else {
      px(ctx, 560, 34, 354, 92, "#2e3340");
    }
    px(ctx, 560, 34, 354, 6, "#1f232e");
    px(ctx, 560, 124, 354, 12, "#1c202a");
    px(ctx, 560, 124, 354, 2, "#454d61");

    // Мотивационный постер в раме слева от зеркала
    px(ctx, 571, 49, 34, 44, "rgba(16, 18, 26, 0.42)");
    px(ctx, 569, 47, 34, 44, "#232836");
    px(ctx, 571, 49, 30, 40, "#4c566e");
    px(ctx, 573, 51, 26, 36, "#1d4678");
    px(ctx, 576, 55, 20, 14, "#59b8f5");
    px(ctx, 580, 59, 12, 6, "#eef7ff");
    px(ctx, 576, 73, 18, 10, "#d93b4b");
    px(ctx, 578, 75, 10, 3, "#ff9aa4");

    // Правая северная стена (Студия групповых программ): тёплые дубовые акустические рейки Stardew!
    px(ctx, 928, 34, 392, 92, "#735030");
    for (let wx = 930; wx < 1318; wx += 10) {
      px(ctx, wx, 34, 6, 92, "#b88954");
      px(ctx, wx, 34, 2, 92, "#d9ad77");
      px(ctx, wx + 5, 34, 1, 92, "#8f653b");
    }
    px(ctx, 928, 34, 392, 6, "#543920");
    px(ctx, 928, 124, 392, 12, "#4f351e");
    px(ctx, 928, 124, 392, 2, "#9c6f44");

    // Наружный периметр стен (3D срез стены в стиле Stardew с внутренним молдингом)
    px(ctx, 0, 0, 40, 680, "#1c202b");
    px(ctx, 1320, 0, 40, 680, "#1c202b");
    px(ctx, 0, 640, 1360, 40, "#1c202b");
    px(ctx, 6, 6, 28, 668, "#272c3b");
    px(ctx, 1326, 6, 28, 668, "#272c3b");
    px(ctx, 6, 646, 1348, 28, "#272c3b");
    px(ctx, 34, 0, 6, 644, "#3b4254");
    px(ctx, 38, 0, 2, 640, "#5c657d");
    px(ctx, 1320, 0, 6, 644, "#3b4254");
    px(ctx, 1320, 0, 2, 640, "#5c657d");
    px(ctx, 34, 640, 1292, 6, "#3b4254");
    px(ctx, 38, 640, 1284, 2, "#5c657d");

    // Западные высокие окна + ребристая чугунная батарея отопления
    [174, 284].forEach((wy) => {
      px(ctx, 20, wy - 3, 20, 78, "#252b38");
      px(ctx, 24, wy, 16, 72, "#dde5f0");
      px(ctx, 26, wy + 2, 12, 68, "#8cc4eb");
      px(ctx, 28, wy + 6, 4, 58, "#e3f5ff");
      px(ctx, 26, wy + 35, 12, 3, "#dde5f0");
    });
    px(ctx, 40, 292, 15, 62, "#6b7385");
    for (let ry = 295; ry <= 349; ry += 6) {
      px(ctx, 42, ry, 11, 4, "#e6ecf5");
      px(ctx, 43, ry, 9, 2, "#ffffff");
    }

    // Большие южные панорамные окна за кардио-зоной
    for (let wx = 572; wx <= 824; wx += 84) {
      px(ctx, wx - 3, 641, 72, 24, "#222734");
      px(ctx, wx, 643, 66, 20, "#d4dce8");
      px(ctx, wx + 2, 645, 30, 16, "#75b5e0");
      px(ctx, wx + 34, 645, 30, 16, "#75b5e0");
      px(ctx, wx + 5, 647, 14, 10, "#cbeaff");
      px(ctx, wx + 37, 647, 14, 10, "#cbeaff");
    }

    // Восточное ростовое зеркало в зоне свободных весов с креплениями
    px(ctx, 1306, 348, 14, 268, "#222736");
    px(ctx, 1308, 352, 12, 260, "#6c86a3");
    px(ctx, 1310, 356, 6, 252, "#97b7d6");
    px(ctx, 1312, 362, 3, 240, "#d2e9ff");
    for (let my = 380; my < 590; my += 64) {
      px(ctx, 1308, my, 12, 2, "#d8ebfa");
    }

    // Латунно-дубовый порог входа в студию на полу (сама дубовая перегородка рисуется в Y-сортировке!)
    px(ctx, 913, 210, 14, 86, "#cfa572");
    px(ctx, 916, 210, 8, 86, "#ebd0a7");
    px(ctx, 909, 210, 4, 86, "rgba(38, 24, 14, 0.24)");

    // Мягкая двухступенчатая тень от северной стены
    px(ctx, 40, 136, 1280, 6, "rgba(22, 24, 36, 0.28)");
    px(ctx, 40, 142, 1280, 6, "rgba(22, 24, 36, 0.13)");

    return c;
  }


  const exerciseCadence = {
    lat: [3.45, 0.18],
    pec: [3.85, 0.83],
    row: [3.55, 1.12],
  };

  function gymLoad(kind, t, active) {
    if (!active) return 0;
    const [period, offset] = exerciseCadence[kind];
    const cycle = (((t + offset) % period) + period) % period / period;
    const smooth = (a, b) => {
      const k = Math.max(0, Math.min(1, (cycle - a) / (b - a)));
      return k * k * (3 - 2 * k);
    };
    return smooth(0.13, 0.40) * (1 - smooth(0.57, 0.86));
  }

  // The machine and the athlete read the very same grip points. That keeps fingers
  // attached to the handle through the hold, pull and slow return at any frame rate.
  function gymGrip(kind, x, y, t, active) {
    const k = gymLoad(kind, t, active);
    if (kind === "lat") return {
      k, load: Math.round(k * 8), left: x + 7, right: x + 41,
      y: y + (active ? 10 + Math.round(22 * k) : 18),
    };
    if (kind === "pec") {
      const reach = active ? Math.round(2 - 11 * k) : 0;
      return { k, load: Math.round(k * 6), left: x + 9 - reach, right: x + 39 + reach, y: y + 26 };
    }
    return { k, load: Math.round(k * 7), x: x + (active ? 26 - Math.round(14 * k) : 15), y: y + 27 };
  }

  function gymStrengthPose(kind, x, y, t) {
    const ax = kind === "lat" ? 606 : kind === "pec" ? 668 : 762;
    const v = gymGrip(kind, ax, 306, t, true);
    const handY = v.y - y;
    if (kind === "lat") {
      const flex = Math.round(9 * v.k);
      return {
        dir: "down", sitting: true, armsBehind: true, bar: true,
        arms: [
          [-9, -27, -13 - Math.round(flex * 0.44), -35 + Math.round(flex * 1.95), v.left - x, handY],
          [9, -27, 13 + Math.round(flex * 0.44), -35 + Math.round(flex * 1.95), v.right - x, handY],
        ],
      };
    }
    if (kind === "pec") {
      const fold = Math.round(8 * v.k);
      return {
        dir: "down", sitting: true,
        arms: [
          [-8, -24, -16 + fold, -20 + Math.round(fold / 4), v.left - x, handY],
          [8, -24, 16 - fold, -20 + Math.round(fold / 4), v.right - x, handY],
        ],
      };
    }
    const lean = Math.round(3 - 8 * v.k);
    return {
      dir: "right", sitting: true, lean,
      legs: [[0, -13, 10, -17, 18, -9], [0, -13, 12, -14, 21, -5]],
      arms: [
        [4 + lean, -24, 10 - Math.round(8 * v.k), -27, v.x - x, handY],
        [lean, -24, 8 - Math.round(16 * v.k), -23 + Math.round(5 * v.k), v.x - x, handY],
      ],
    };
  }

  const STUDIO_ATHLETE_X = 1156;
  const STUDIO_ATHLETE_Y = 232;
  let studioPoseCanvas = null;
  const studioPortraits = new Map();

  function gymStretchPose(t, reflected) {
    // Lift an arm first, then transfer a little weight and hold the side bend.
    // Both arms return to neutral before the next side begins.
    const half = (((t + 0.26) % 8.8) + 8.8) % 8.8 / 4.4;
    const activeSide = half < 1 ? 1 : -1;
    const beat = half % 1;
    const smooth = (a, b) => {
      const k = Math.max(0, Math.min(1, (beat - a) / (b - a)));
      return k * k * (3 - 2 * k);
    };
    const reach = smooth(0.06, 0.38) * (1 - smooth(0.64, 0.93));
    const bend = smooth(0.22, 0.47) * (1 - smooth(0.59, 0.83));
    const lean = -activeSide * 2.4 * bend;
    const arm = (side) => {
      const raised = side === activeSide;
      const lift = raised ? reach : 0;
      const sx = side * 4.3 + lean;
      const sy = -13.1 + (raised ? -0.5 : 0.7) * bend;
      // Rotate both links through an arc instead of sliding an elbow toward its wrist.
      // The short projection with the arm at rest grows as the forearm meets the camera plane.
      const upper = (78 - 139 * lift) * Math.PI / 180;
      const lower = (98 - 201 * lift) * Math.PI / 180;
      const a = 4.8 + 2.6 * lift, b = 4.15 + 2.6 * lift;
      const ex = sx + side * Math.cos(upper) * a;
      const ey = sy + Math.sin(upper) * a;
      return [sx, sy, ex, ey, ex + side * Math.cos(lower) * b, ey + Math.sin(lower) * b];
    };
    return {
      dir: reflected ? "down" : "up", shadow: !reflected,
      lean, bend, reach, activeSide,
      arms: [arm(-1), arm(1)],
      legs: [[-1.6, -8.7, -3.2, -4.6, -4.1, -1], [1.6, -8.7, 3.2, -4.6, 4.1, -1]],
    };
  }

  function drawStudioStretch(ctx, x, y, t, reflected) {
    const S = window.PixelSprites;
    if (!S || !S.drawNpcCharacter) return null;
    const pose = gymStretchPose(t, reflected);
    if (!studioPoseCanvas) {
      studioPoseCanvas = document.createElement("canvas");
      studioPoseCanvas.width = 48;
      studioPoseCanvas.height = 43;
    }
    let base = studioPortraits.get(pose.dir);
    if (!base) {
      base = document.createElement("canvas");
      base.width = base.height = 32;
      S.drawNpcCharacter(base.getContext("2d"), "katya", 16, 31, 1, 0, "gym", pose.dir, { noShadow: true });
      studioPortraits.set(pose.dir, base);
    }
    const c = studioPoseCanvas.getContext("2d");
    c.clearRect(0, 0, 48, 43);
    c.imageSmoothingEnabled = false;
    const cx = 24, floor = 36;
    const colors = { skin: "#edac8f", skinShadow: "#9b604f", sleeve: "#9b6be0",
      sleeveShadow: "#644697", edge: "#281d32", denim: "#393444", sole: "#191724", toe: "#cdb7c7" };
    const point = (a, k) => [cx + Math.round(a[k]), floor + Math.round(a[k + 1])];
    const dot = (p, color) => px(c, p[0], p[1], 1, 1, color);
    const line = (a, b, color) => {
      const dx = b[0] - a[0], dy = b[1] - a[1];
      const n = Math.max(1, Math.abs(dx), Math.abs(dy));
      for (let i = 0; i <= n; i++) dot([Math.round(a[0] + dx * i / n), Math.round(a[1] + dy * i / n)], color);
    };

    // Preserve the silhouette of the pants and give each shoe one short grounded sole.
    pose.legs.forEach((v, i) => {
      const hip = point(v, 0), knee = point(v, 2), heel = point(v, 4);
      const side = i ? 1 : -1;
      const off = (p) => [p[0] + side, p[1]];
      line(off(hip), off(knee), colors.edge);
      line(off(knee), off(heel), colors.edge);
      line(hip, knee, colors.denim);
      line(knee, heel, colors.denim);
      line(heel, off(heel), colors.toe);
      line([heel[0], heel[1] + 1], [heel[0] + side, heel[1] + 1], colors.sole);
    });

    pose.arms.forEach((v, i) => {
      const shoulder = point(v, 0), elbow = point(v, 2), hand = point(v, 4);
      const side = i ? 1 : -1;
      const cuff = [Math.round(shoulder[0] * 0.73 + elbow[0] * 0.27),
        Math.round(shoulder[1] * 0.73 + elbow[1] * 0.27)];
      const off = (p) => [p[0] + side, p[1]];
      line(shoulder, cuff, colors.sleeve);
      line(off(shoulder), off(cuff), colors.sleeveShadow);
      line(cuff, elbow, colors.skin);
      line(elbow, hand, colors.skin);
      line(off(cuff), off(elbow), colors.skinShadow);
      line(off(elbow), off(hand), colors.skinShadow);
      dot(hand, colors.skin); // one art pixel for the palm, not a mitten
    });

    // Re-use the stock head/ponytail anatomy; only shift rows where the fabric flexes.
    for (let r = 0; r <= 24; r++) {
      const x0 = r < 19 ? 0 : 11;
      const w = r < 19 ? 32 : 10;
      const move = Math.round(pose.lean * (r < 16 ? 1 : (25 - r) / 9));
      const drop = r < 17 ? Math.round(pose.bend * 0.8) : 0;
      c.drawImage(base, x0, r, w, 1, cx - 16 + x0 + move, floor - 31 + r + drop, w, 1);
    }
    if (!reflected) drawRoomShadow(ctx, x, y, 11, 3, 1);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(studioPoseCanvas, Math.round(x / 2) * 2 - cx * 2, Math.round(y / 2) * 2 - floor * 2, 96, 86);
    ctx.restore();
    return pose;
  }

  const GYM_ROOM = {
    id: "tsum_ddx",
    title: "ЦУМ · DDX FITNESS",
    w: 1360,
    h: 680,
    spawnX: 112,
    spawnY: 172,
    floorColor: "#504e4c",
    bgColor: "#171b24",
    labels: [
      { x: 112, y: 39, text: "ВЫХОД", color: "#ffffff", size: 12, outline: "#113d22" },
      { x: 356, y: 34, text: "DDX athletic", color: "#ffe04a", size: 16, outline: "#3d1859" },
      { x: 724, y: 650, text: "ОТЕЛЬ УРАЛ", color: "#ffd84a", size: 12, outline: "#19122e" },
    ],

    colliders: [
      { x: 0, y: 0, w: 1360, h: 136 },
      { x: 0, y: 0, w: 40, h: 680 },
      { x: 1320, y: 0, w: 40, h: 680 },
      { x: 0, y: 640, w: 1360, h: 40 },
      { x: 40, y: 215, w: 30, h: 150 },
      // Две тумбы-разделители слева: покрывают и верхнюю деревянную раму, и алую банкетку!
      { x: 160, y: 198, w: 56, h: 56 },
      { x: 160, y: 316, w: 56, h: 54 },
      { x: 300, y: 224, w: 168, h: 86 },
      // Фитнес-бар сдвинут чуть севернее (y=446), чтобы перед каменным фасадом (y=546..640) был просторный подход!
      { x: 94, y: 432, w: 328, h: 114 },
      { x: 642, y: 142, w: 106, h: 52 },
      { x: 602, y: 304, w: 120, h: 66 },
      { x: 758, y: 304, w: 120, h: 66 },
      { x: 602, y: 416, w: 56, h: 58 },
      { x: 676, y: 432, w: 38, h: 38 },
      { x: 560, y: 556, w: 295, h: 68 },
      { x: 952, y: 402, w: 52, h: 72 },
      { x: 1020, y: 364, w: 34, h: 42 },
      // Силовая рама с учётом выступающих цветных блинов штанги (x=1135..1311)!
      { x: 1134, y: 374, w: 178, h: 82 },
      { x: 1132, y: 526, w: 158, h: 76 },
      { x: 912, y: 136, w: 16, h: 74 },
      { x: 912, y: 296, w: 16, h: 36 },
      { x: 912, y: 316, w: 408, h: 16 },
      { x: 1188, y: 140, w: 128, h: 52 },
      { x: 1292, y: 202, w: 28, h: 98 },
      // Портативная колонка и два фитбола в студии
      { x: 952, y: 142, w: 28, h: 34 },
      { x: 1202, y: 268, w: 66, h: 28 },
    ],

    interactables: [
      {
        id: "gym_exit",
        kind: "exit",
        x: 112,
        y: 152,
        radius: 52,
        badge: "ВЫХОД",
        title: "Выйти к ЦУМу",
        actionText: "ВЫЙТИ",
      },
      {
        id: "gym_reception",
        kind: "minigame",
        gameId: "bar",
        shortLabel: "БИТ-ШЕЙКЕР",
        x: 265,
        y: 572,
        radius: 70,
        badge: "ФИТНЕС-БАР · БИТ-ШЕЙКЕР",
        title: "Смешать вкусные коктейли вдвоём",
        actionText: "СМЕШАТЬ",
      },
      {
        id: "gym_lounge",
        kind: "room_pose",
        poseId: "ddx_lounge",
        shortLabel: "ДИВАНЫ",
        x: 384,
        y: 332,
        radius: 60,
        badge: "ЛАУНЖ-ЗОНА",
        title: "Присесть вдвоём на красные диваны со смузи",
        actionText: "ПРИСЕСТЬ",
      },
      {
        id: "gym_mirror_calendar",
        kind: "calendar",
        shortLabel: "АВГУСТ",
        monthIdx: 7,
        x: 842,
        y: 212,
        radius: 70,
        badge: "НАШЕ ЗЕРКАЛО",
        title: "Открыть воспоминания августа",
        actionText: "ОТКРЫТЬ",
      },
      {
        id: "gym_rack",
        kind: "minigame",
        gameId: "kettlebell",
        shortLabel: "ГИРЯ",
        x: 678,
        y: 224,
        radius: 58,
        badge: "ЗЕЛЁНАЯ ГИРЯ",
        title: "Помахать той самой гирей с фото",
        actionText: "МАХИ",
      },
      {
        id: "gym_true",
        kind: "minigame",
        gameId: "true_machine",
        shortLabel: "ЖИМ НОГАМИ",
        x: 622,
        y: 492,
        radius: 64,
        badge: "ЖИМ НОГАМИ 45°",
        title: "Сделать подход на жиме ногами",
        actionText: "ЖАТЬ",
      },
      {
        id: "gym_treadmill",
        kind: "minigame",
        gameId: "treadmill",
        shortLabel: "БЕГ",
        x: 726,
        y: 538,
        radius: 66,
        badge: "БЕГОВАЯ ДОРОЖКА",
        title: "Пробежать 100 м на кардио",
        actionText: "БЕЖАТЬ",
      },
      {
        id: "gym_freeweights",
        kind: "minigame",
        gameId: "bench",
        shortLabel: "ЖИМ",
        x: 1148,
        y: 514,
        radius: 74,
        badge: "ЖИМ ЛЁЖА",
        title: "Выжать штангу 5 раз под твоим присмотром",
        actionText: "ЖАТЬ",
      },
      {
        id: "gym_studio",
        kind: "room_pose",
        poseId: "ddx_studio",
        shortLabel: "СТУДИЯ",
        x: 1068,
        y: 238,
        radius: 66,
        badge: "ЗАЛ ГРУППОВЫХ ПРОГРАММ",
        title: "Потянуться и потанцевать вдвоём у зеркала",
        actionText: "РАСТЯЖКА",
      },
    ],

    drawBackground(ctx, t, player, drawMirrorScene) {
      if (!gymStaticCanvas) gymStaticCanvas = buildGymStaticLayer(this);

      px(ctx, -260, -260, this.w + 520, this.h + 520, this.bgColor);
      ctx.drawImage(gymStaticCanvas, 0, 0);

      // Мягкие световые пятна на полу СТРОГО в нижнем слое (под мебелью, тренажёрами и героями!)
      const floorPools = [
        { x: 268, y: 224, rx: 86, ry: 46 },
        { x: 468, y: 218, rx: 84, ry: 46 },
        { x: 760, y: 232, rx: 94, ry: 52 },
        { x: 1090, y: 468, rx: 98, ry: 54 },
        { x: 1036, y: 204, rx: 60, ry: 34 },
        { x: 1176, y: 204, rx: 60, ry: 34 },
      ];
      floorPools.forEach((fp, idx) => {
        const pulse = 0.9 + 0.1 * Math.sin(t * 2.2 + idx);
        pixelLightPool(ctx, fp.x, fp.y, fp.rx, fp.ry, "255, 246, 214", 0.11 * pulse);
      });

      // Разложенные мягкие коврики для йоги и растяжки на паркете студии (под ногами!)
      this.drawStudioMats(ctx);

      // Жёлтые петли TRX с анкерным креплением и рукоятками
      const trxSway = Math.round(Math.sin(t * 2.1) * 2);
      px(ctx, 613, 34, 14, 6, "#252b38");
      px(ctx, 617, 36, 6, 3, "#f2c94c");
      px(ctx, 614 + Math.round(trxSway * 0.5), 40, 4, 58, "#c79216");
      px(ctx, 622 - Math.round(trxSway * 0.5), 40, 4, 58, "#c79216");
      px(ctx, 614 + Math.round(trxSway * 0.5), 40, 2, 56, "#ffe46b");
      px(ctx, 622 - Math.round(trxSway * 0.5), 40, 2, 56, "#ffe46b");
      px(ctx, 611 + trxSway, 96, 9, 8, "#222736");
      px(ctx, 620 - trxSway, 96, 9, 8, "#222736");
      px(ctx, 613 + trxSway, 98, 5, 2, "#58637a");
      px(ctx, 622 - trxSway, 98, 5, 2, "#58637a");

      // Большие настенные зеркала с честным живым отражением Дениса, Даши (включая gymLive/студию!) и NPC
      this.drawMirrorPanel(ctx, 640, 36, 260, 98, t, player, drawMirrorScene, 0);
      this.drawMirrorPanel(ctx, 944, 38, 232, 94, t, player, drawMirrorScene, 1.5);

      // Тикающие пиксельные настенные часы над проходом в студию
      pixelDisc(ctx, 932, 64, 11, 11, "#262c3b", 1);
      pixelDisc(ctx, 932, 64, 9, 9, "#f5f1e6", 1);
      px(ctx, 931, 56, 2, 2, "#8c6239");
      px(ctx, 931, 70, 2, 2, "#8c6239");
      px(ctx, 924, 63, 2, 2, "#8c6239");
      px(ctx, 938, 63, 2, 2, "#8c6239");
      px(ctx, 931, 63, 2, 2, "#262c3b");
      px(ctx, 931 + Math.round(Math.cos(t * 2.4) * 5), 63 + Math.round(Math.sin(t * 2.4) * 5), 2, 2, "#d93b4b");
      px(ctx, 931 + Math.round(Math.cos(t * 0.4) * 4), 63 + Math.round(Math.sin(t * 0.4) * 4), 2, 2, "#262c3b");
    },

    getDepthObjects(t, player, opts) {
      const o = opts || {};
      const list = [];
      const self = this;

      // Зона 1: Вестибюль
      list.push({ y: 360, draw: (c) => self.drawCoatRack(c, 42, 218) });
      list.push({ y: 252, draw: (c) => self.drawMirrorBenchDivider(c, 162, 200, t) });
      list.push({ y: 368, draw: (c) => self.drawMirrorBenchDivider(c, 162, 318, t + 1) });

      // Зона 2: Лаунж с красными диванами и каменная стойка бара (фасад смотрит на юг y=544!)
      list.push({
        y: 300,
        draw: (c) => {
          const sitting = Boolean(o.worldPose && o.worldPose.kind === "gym_lounge_sit");
          self.drawLoungeSofas(c, 300, 224, t, sitting);
        },
      });
      list.push({ y: 544, draw: (c) => self.drawddxReception(c, 96, 446, t, player) });

      // Зона 3: Центральный зал — пустые тренажёры НЕ двигаются сами по себе, а оживают только под NPC!
      const hasNpcs = !o.hideNpcs;
      list.push({ y: 196, draw: (c) => self.drawKettlebellRack(c, 642, 134, t) });
      list.push({ y: 364, draw: (c) => self.drawLatPulldown(c, 606, 306, t, hasNpcs) });
      list.push({ y: 364, draw: (c) => self.drawPecDeck(c, 668, 306, t, hasNpcs) });
      list.push({ y: 364, draw: (c) => self.drawSeatedRow(c, 762, 306, t, hasNpcs) });
      list.push({ y: 364, draw: (c) => self.drawHackSquat(c, 824, 306, t + 2.4, false) });
      list.push({ y: 476, draw: (c) => self.drawLegPress(c, 606, 418, t + 0.4) });

      // Дубовая тумба с полотенцем и бутылкой воды
      list.push({
        y: 470,
        draw: (c) => {
          drawRoomShadow(c, 695, 469, 20, 5);
          px(c, 676, 432, 38, 38, "#3d2415");
          px(c, 678, 434, 34, 12, "#cc965e");
          px(c, 680, 435, 30, 3, "#ebbf8a");
          px(c, 678, 446, 34, 22, "#965e38");
          px(c, 680, 449, 30, 8, "#7d4c2a");
          px(c, 693, 452, 4, 2, "#f2c94c");
          px(c, 681, 437, 11, 6, "#dfe7f2");
          px(c, 682, 438, 9, 3, "#ffffff");
          px(c, 696, 434, 8, 12, "#1f3e6e");
          px(c, 697, 436, 6, 9, "#4696eb");
          px(c, 698, 437, 2, 7, "#bfe5ff");
          px(c, 697, 433, 6, 3, "#e3641e");
        },
      });

      // 5 беговых дорожек: бежит №1 (под NPC) и №3 (когда бежит Даша), остальные спокойно выключены!
      for (let i = 0; i < 5; i++) {
        const idx = i;
        const pair = (idx === 2 || idx === 3) && o.gymLive && o.gymLive.gameId === "treadmill" ? o.gymLive : null;
        const tmActive = pair ? pair.treadmillStarted && pair.lift > 0 : idx === 0 && hasNpcs;
        list.push({ y: 618, draw: (c) => self.drawTreadmill(c, 566 + idx * 56, 558, t + idx * 0.7, tmActive, pair ? pair.stridePhase : null) });
      }

      // Зона 4: Свободные веса
      list.push({ y: 472, draw: (c) => self.drawFixedBarbellRack(c, 954, 404) });
      list.push({
        y: 405,
        draw: (c) => {
          drawRoomShadow(c, 1039, 403, 24, 6);
          px(c, 1021, 361, 24, 44, "#1c202c");
          px(c, 1023, 363, 20, 40, "#2f3647");
          px(c, 1025, 363, 6, 40, "#49536b");
          px(c, 1026, 363, 2, 40, "#7582a1");
          for (let step = 0; step < 38; step += 3) {
            px(c, 1029 - step, 372 - step, 8, 6, "#1c202c");
            px(c, 1030 - step, 373 - step, 6, 4, "#3b4357");
            px(c, 1031 - step, 373 - step, 3, 2, "#6a7694");
          }
          px(c, 1042, 377, 16, 27, "#202533");
          px(c, 1044, 383, 12, 19, "#9aa6ba");
          px(c, 1045, 384, 5, 17, "#dce5f2");
          px(c, 1047, 384, 2, 17, "#ffffff");
          px(c, 1044, 379, 12, 4, "#353c4d");
          px(c, 1047, 380, 6, 2, "#1a1e28");
        },
      });
      list.push({ y: 456, draw: (c) => self.drawPowerRack(c, 1152, 374) });
      list.push({ y: 586, draw: (c) => self.drawBenchPress(c, 1138, 528) });

      // Зона 5: Обжитая деревянная студия (стойка дисков, колонка, шведская стенка, фитболы, дубовая перегородка — раздельные Y!)
      list.push({ y: 174, draw: (c) => self.drawStudioSpeaker(c, t) });
      list.push({ y: 186, draw: (c) => self.drawStudioRacks(c, 1190, 140) });
      list.push({ y: 294, draw: (c) => self.drawStudioFitballs(c) });
      list.push({ y: 300, draw: (c) => self.drawStudioWallBars(c, 1294, 200) });
      // Дубовые стены-перегородки студии в честной Y-сортировке!
      list.push({
        y: 210,
        draw: (c) => {
          px(c, 910, 136, 20, 76, "#472e1a");
          px(c, 912, 136, 16, 74, "#ad7e4e");
          px(c, 914, 136, 4, 72, "#d9ab76");
        },
      });
      list.push({
        y: 332,
        draw: (c) => {
          px(c, 910, 294, 20, 40, "#472e1a");
          px(c, 910, 314, 410, 20, "#472e1a");
          px(c, 912, 296, 16, 36, "#ad7e4e");
          px(c, 912, 316, 406, 16, "#ad7e4e");
          px(c, 914, 298, 4, 32, "#d9ab76");
          px(c, 914, 318, 402, 4, "#d9ab76");
          px(c, 914, 328, 402, 3, "#7d5630");
        },
      });

      // 5 живых NPC-спортсменов «DDX» (3 на свободных тренажёрах, 1 на беговой дорожке №1, 1 в студии!)
      if (!o.hideNpcs) {
        this.pushGymNpcObjects(list, t);
      }

      return list;
    },

    drawStudioMats(ctx) {
      // Три уютных коврика для йоги и парной растяжки на паркете студии
      const mats = [
        { x: 992, y: 214, w: 62, h: 34, out: "#5c2038", fill: "#db5a86", hi: "#ff99ba" },
        { x: 1068, y: 214, w: 62, h: 34, out: "#1a4a44", fill: "#38a898", hi: "#78e0cf" },
        { x: 1134, y: 212, w: 52, h: 32, out: "#33285c", fill: "#6f59bd", hi: "#a894f0" },
      ];
      mats.forEach((m) => {
        px(ctx, m.x - 1, m.y - 1, m.w + 2, m.h + 2, m.out);
        px(ctx, m.x, m.y, m.w, m.h, m.fill);
        px(ctx, m.x + 2, m.y + 2, m.w - 4, 3, m.hi);
        for (let rx = m.x + 8; rx < m.x + m.w - 6; rx += 10) {
          px(ctx, rx, m.y + 6, 2, m.h - 10, "rgba(255,255,255,0.16)");
        }
      });
    },

    drawStudioWallBars(ctx, x, y) {
      // Шведская стенка у восточной стены студии
      drawRoomShadow(ctx, x + 10, y + 98, 12, 4);
      px(ctx, x, y, 22, 98, "#452916");
      px(ctx, x + 2, y + 2, 5, 94, "#b8824f");
      px(ctx, x + 15, y + 2, 5, 94, "#b8824f");
      px(ctx, x + 3, y + 2, 2, 94, "#e0b07b");
      px(ctx, x + 16, y + 2, 2, 94, "#e0b07b");
      for (let ry = y + 8; ry <= y + 88; ry += 12) {
        px(ctx, x + 5, ry, 12, 4, "#3b2314");
        px(ctx, x + 6, ry + 1, 10, 2, "#d9a46c");
      }
    },

    drawStudioFitballs(ctx) {
      // Два ярких гимнастических мяча (фитболы) в углу студии (yBase = 294)
      drawRoomShadow(ctx, 1252, 294, 14, 5);
      pixelDisc(ctx, 1252, 280, 14, 13, "#6b1f3b", 2);
      pixelDisc(ctx, 1252, 280, 12, 11, "#e85486", 2);
      pixelDisc(ctx, 1248, 276, 6, 5, "#ff99bc", 2);
      px(ctx, 1245, 273, 4, 3, "#fff0f6");

      drawRoomShadow(ctx, 1216, 294, 12, 4);
      pixelDisc(ctx, 1216, 283, 11, 10, "#194a59", 2);
      pixelDisc(ctx, 1216, 283, 9, 8, "#38b2cc", 2);
      pixelDisc(ctx, 1213, 280, 4, 3, "#9ce8f7", 2);
    },

    drawStudioSpeaker(ctx, t) {
      // Портативная Bluetooth-колонка у северной стены студии (954, 144..174, отдельный yBase = 174!)
      drawRoomShadow(ctx, 966, 174, 14, 4);
      px(ctx, 954, 144, 24, 30, "#1d2230");
      px(ctx, 956, 146, 20, 26, "#31384a");
      px(ctx, 958, 148, 16, 10, "#1a1e29");
      const eq = Math.round((Math.sin(t * 7) * 0.5 + 0.5) * 4);
      px(ctx, 960, 154 - eq, 3, 3 + eq, "#38d9a9");
      px(ctx, 965, 152 - (4 - eq), 3, 5 + (4 - eq), "#ffe066");
      px(ctx, 970, 154 - Math.round(eq * 0.6), 3, 3 + Math.round(eq * 0.6), "#ff6b9d");
      pixelDisc(ctx, 966, 165, 5, 5, "#1a1e29", 1);
      pixelDisc(ctx, 966, 165, 3, 3, "#58637a", 1);
    },

    drawGymLoungeSit(ctx, t) {
      const S = window.PixelSprites;
      if (!S || !S.drawSitLieCharacter) return;
      // Даша и Денис уютно сидят на красном диване лаунжа за мраморным столиком с кофе!
      S.drawSitLieCharacter(ctx, "dasha", "sit", 320, 260, 2.1, "summer", t);
      S.drawSitLieCharacter(ctx, "denis", "sit", 348, 260, 2.1, "summer", t);
      if (S.drawPixelHeart) {
        S.drawPixelHeart(ctx, 328, 206 + Math.round(Math.sin(t * 4.2) * 2), 2, "#ff4d6d", "#ffd0d9");
      }
    },

    drawGymStudioStretch(ctx, t) {
      const S = window.PixelSprites;
      if (!S || !S.drawCharacter) return;
      const sway = Math.round(Math.sin(t * 3.1) * 3);
      const lift = Math.round(Math.abs(Math.sin(t * 3.1)) * 2);
      drawRoomShadow(ctx, 1036 + sway, 238, 12, 4);
      drawRoomShadow(ctx, 1094 - sway, 238, 12, 4);
      S.drawCharacter(ctx, "dasha", 1036 + sway - 18, 238 - 54 - lift, 2.4, 0, "summer", false, "right", { t });
      S.drawCharacter(ctx, "denis", 1094 - sway - 18, 238 - 54 - lift, 2.4, 0, "summer", false, "left", { t });
      if (window.__mdReportActor) {
        window.__mdReportActor("dasha", 1036 + sway, 238 - lift, 58, true);
        window.__mdReportActor("denis", 1094 - sway, 238 - lift, 58, true);
      }
      if (S.drawPixelHeart) {
        S.drawPixelHeart(ctx, 1059, 172 + Math.round(Math.sin(t * 4.5) * 2), 2, "#ff4d6d", "#ffe07d");
      }
    },

    pushGymNpcObjects(list, t) {
      const S = window.PixelSprites;
      if (!S || !S.drawGymNpcExercise) return;
      const strength = [
        ["artem", "lat", 630, 360],
        ["vika", "pec", 692, 358],
        ["gym_guy", "row", 774, 358],
      ];
      strength.forEach(([npc, kind, x, y]) => {
        list.push({
          y: 365,
          draw: (c) => {
            S.drawGymNpcExercise(c, npc, x, y, gymStrengthPose(kind, x, y, t));
            if (npc === "artem" && Math.sin(t * 0.8) > 0.72) S.drawNpcBubble(c, x - 10, 300, "sweat", t);
          },
        });
      });
      // Polina uses a smooth 4-beat stride [1, 0, 2, 0] on the treadmill.
      list.push({
        y: 620,
        draw: (c) => {
          const st = Math.floor(t * 10) % 4;
          const runF = st === 0 ? 1 : (st === 2 ? 2 : 0);
          const hop = st % 2 === 1 ? 0 : 1;
          S.drawNpcCharacter(c, "polina", 588, 594 - hop, 2, runF, "gym", "down", { noShadow: true });
        },
      });
      list.push({
        y: 232,
        draw: (c) => {
          this.drawStudioAthlete(c, t);
          if (Math.sin(t * 0.7 + 1.2) > 0.65) S.drawNpcBubble(c, 1184, 173, "music", t);
        },
      });
    },

    drawStudioAthlete(ctx, t, mirrorY = null) {
      const mirror = Number.isFinite(mirrorY);
      const y = mirror ? mirrorY : STUDIO_ATHLETE_Y;
      const pose = drawStudioStretch(ctx, STUDIO_ATHLETE_X, y, t, mirror);
      return { x: STUDIO_ATHLETE_X, y, pose };
    },

    drawOverlay(ctx, t) {
      // Потолочные LED-кольца подняты строго в верхнюю потолочную полосу (НИКОГДА не режут зеркала, двери, героев и шкалы!)
      const rings = [
        { x: 268, y: 22, rx: 40, ry: 8 },
        { x: 468, y: 22, rx: 40, ry: 8 },
        { x: 760, y: 22, rx: 46, ry: 9 },
      ];
      rings.forEach((r, idx) => {
        const pulse = 0.9 + 0.1 * Math.sin(t * 2.2 + idx);
        pixelRing(ctx, r.x, r.y, r.rx + 3, r.ry + 3, 10, 6, `rgba(255, 244, 206, ${(0.20 * pulse).toFixed(3)})`, 2);
        pixelRing(ctx, r.x, r.y - 2, r.rx, r.ry, 5, 3, "#3a4154", 2);
        pixelRing(ctx, r.x, r.y, r.rx, r.ry, 5, 3, idx === 1 ? "#d59eff" : "#ffc078", 2);
        pixelRing(ctx, r.x, r.y, r.rx - 2, r.ry - 1, 3, 2, "#fffef7", 2);
      });

      // Потолочные LED-плафоны студии (строго над зеркалом студии y=20, не перекрывают отражение!)
      [1036, 1176].forEach((dx, i) => {
        const p = 0.88 + 0.12 * Math.sin(t * 2 + i);
        pixelDisc(ctx, dx, 20, 22, 6, `rgba(255, 245, 210, ${(0.22 * p).toFixed(3)})`, 2);
        pixelDisc(ctx, dx, 19, 18, 5, "#3e4659", 2);
        pixelDisc(ctx, dx, 20, 16, 4, "#ffefb8", 2);
        pixelDisc(ctx, dx, 20, 12, 3, "#fffef7", 2);
      });

      // Тёплые золотистые пылинки в лучах ламп
      DUST_MOTES.forEach((m) => {
        const mx = Math.round((m.x + Math.sin(t * 0.7 + m.phase) * 14) / 2) * 2;
        const my = Math.round((((m.y - t * m.speed) % 480 + 480) % 480 + 120) / 2) * 2;
        const alpha = 0.14 + 0.14 * Math.sin(t * 2.5 + m.phase);
        px(ctx, mx, my, m.r * 2, m.r * 2, `rgba(255, 246, 214, ${alpha.toFixed(2)})`);
      });

      // Золотая прыгающая стрелка над выходом из «DDX», как только пройдены все 5 тренажёров!
      if (window.__gymAllDone && !window.__gymActive) {
        const bob = Math.round(Math.sin(t * 5.6) * 4);
        drawRoomTargetDownArrow(ctx, 112, 134 + bob);
      }
    },

    drawMirrorPanel(ctx, x, y, w, h, t, player, drawMirrorScene, sweepOff) {
      // Металлическая рама зеркала с угловыми кронштейнами и заклёпками
      px(ctx, x - 4, y - 4, w + 8, h + 8, "#1f2430");
      px(ctx, x - 2, y - 2, w + 4, h + 4, "#4b556b");
      px(ctx, x - 2, y - 2, w + 4, 2, "#7e8ba6");

      // Многослойная пиксельная глубина отражения зала
      px(ctx, x, y, w, h, "#5b7087");
      px(ctx, x, y + 10, w, h - 22, "#738ca6");
      px(ctx, x, y + 22, w, 28, "#8ba6c2");
      px(ctx, x, y + h - 12, w, 12, "#4c5d70");
      for (let lx = x + 28; lx < x + w - 36; lx += 74) {
        px(ctx, lx, y + 5, 28, 3, "#d9ecff");
        px(ctx, lx + 4, y + 6, 20, 2, "#ffffff");
      }

      const sweepX = Math.round((x + (((t + (sweepOff || 0)) * 40) % (w + 90)) - 45) / 2) * 2;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();
      for (let sy = 0; sy < h; sy += 4) {
        const bx = sweepX - Math.floor(sy * 0.35);
        px(ctx, bx, y + sy, 18, 4, "rgba(255, 255, 255, 0.16)");
        px(ctx, bx + 22, y + sy, 6, 4, "rgba(255, 255, 255, 0.10)");
      }

      // Честный заземлённый расчёт высоты отражения (ноги никогда не улетают в потолок и макушка не режется рамой!)
      const calcReflY = (worldY) => {
        const distNorm = Math.max(0, Math.min(1, (worldY - 155) / 185));
        return Math.round(y + h - 4 - distNorm * 12);
      };

      // 1. Отражаем NPC студии в зеркале студии — синхронно по реальному t и реальному dir (0 противофазы!)
      const S = window.PixelSprites;
      if (S && S.drawNpcCharacter && x > 900) {
        ctx.globalAlpha = 0.64;
        this.drawStudioAthlete(ctx, t, calcReflY(STUDIO_ATHLETE_Y));
      }

      // 2. Отражаем Мишу и Дашу (включая живую позу тренировки gymLive у гири с фиксированным якорем и растяжку в студии!)
      const isKbHere = window.__gymActive === "kettlebell" && x < 900;
      const inBounds = player && player.x > x - 18 && player.x < x + w + 18 && player.y < 330;
      if (drawMirrorScene && (isKbHere || inBounds)) {
        ctx.globalAlpha = 0.64;
        const rx0 = isKbHere ? 709 : player.x;
        const ry0 = isKbHere ? calcReflY(228) : calcReflY(player.y);
        drawMirrorScene(ctx, rx0, ry0, x, y, w, h, t);
      }
      ctx.restore();

      // Стыки зеркальных полотен и хромированные держатели
      const s1 = x + Math.floor(w / 3);
      const s2 = x + Math.floor((w * 2) / 3);
      px(ctx, s1, y, 2, h, "rgba(225, 240, 255, 0.36)");
      px(ctx, s2, y, 2, h, "rgba(225, 240, 255, 0.36)");
      [x + 6, s1 - 2, s2 - 2, x + w - 10].forEach((cx) => {
        px(ctx, cx, y, 4, 3, "#cfd8e6");
        px(ctx, cx, y + h - 3, 4, 3, "#aeb8c9");
      });
    },

    drawCoatRack(ctx, x, y) {
      drawRoomShadow(ctx, x + 14, y + 144, 15, 5);
      px(ctx, x + 2, y, 22, 144, "#3b2416");
      px(ctx, x + 4, y + 2, 18, 140, "#754a2b");
      px(ctx, x + 5, y + 2, 5, 140, "#9e6840");
      const coatCols = [
        ["#253b5e", "#3d5e91"],
        ["#7d2238", "#b33956"],
        ["#364054", "#54627d"],
        ["#2e5945", "#49876b"],
      ];
      for (let i = 0; i < 8; i++) {
        const hy = y + 10 + i * 16;
        px(ctx, x + 8, hy, 13, 2, "#cfd8e6");
        if (i % 2 === 0) {
          const [cBase, cHi] = coatCols[(i / 2) % coatCols.length];
          px(ctx, x + 9, hy + 2, 14, 12, "#1f2330");
          px(ctx, x + 10, hy + 3, 12, 10, cBase);
          px(ctx, x + 11, hy + 3, 4, 8, cHi);
        }
      }
    },

    drawMirrorBenchDivider(ctx, x, y, t) {
      drawRoomShadow(ctx, x + 26, y + 49, 26, 5);
      // Деревянно-зеркальная стойка-разделитель
      px(ctx, x - 2, y - 2, 56, 20, "#382419");
      px(ctx, x, y, 52, 16, "#8c623b");
      px(ctx, x + 2, y + 1, 48, 2, "#ba8857");
      px(ctx, x + 10, y + 3, 32, 10, "#6d8fb0");
      px(ctx, x + 12, y + 4, 28, 8, "#9ac2e6");
      px(ctx, x + 14 + Math.round((Math.sin(t) * 0.5 + 0.5) * 14), y + 4, 6, 8, "#e6f6ff");

      // Хромированные ножки банкетки
      px(ctx, x + 5, y + 40, 5, 11, "#2a303d");
      px(ctx, x + 42, y + 40, 5, 11, "#2a303d");
      px(ctx, x + 6, y + 41, 3, 9, "#cfd8e6");
      px(ctx, x + 43, y + 41, 3, 9, "#cfd8e6");

      // Пухлая стёганая кожаная банкетка цвета кармина (Stardew quilted leather!)
      px(ctx, x + 2, y + 16, 48, 28, "#45131c");
      px(ctx, x + 4, y + 18, 44, 24, "#9e1722");
      px(ctx, x + 5, y + 19, 42, 16, "#cf2331");
      px(ctx, x + 7, y + 19, 38, 5, "#f04856");
      px(ctx, x + 9, y + 20, 34, 2, "#ff8590");
      // Утяжки-пуговицы с объёмными бликами подушек
      [x + 15, x + 26, x + 37].forEach((bx) => {
        px(ctx, bx, y + 24, 2, 2, "#590e16");
        px(ctx, bx, y + 26, 2, 1, "#ff7a86");
        px(ctx, bx, y + 32, 2, 2, "#590e16");
        px(ctx, bx, y + 34, 2, 1, "#f04856");
      });
    },

    drawLoungeSofas(ctx, x, y, t, sitting) {
      // Единые пиксельные SE-тени под диванами и столиками
      drawRoomShadow(ctx, x + 33, y + 52, 34, 7);
      drawRoomShadow(ctx, x + 131, y + 52, 36, 7);

      [[x, 66], [x + 96, 70]].forEach(([sx, sw]) => {
        // Корпус дивана с тёплым бордово-сливовым контуром
        px(ctx, sx - 2, y + 6, sw + 4, 46, "#3b131b");
        px(ctx, sx - 4, y + 12, 6, 36, "#3b131b");
        px(ctx, sx + sw - 2, y + 12, 6, 36, "#3b131b");

        // Пухлая стёганая алая спинка и подлокотники с утяжками
        px(ctx, sx, y + 8, sw, 17, "#9e1622");
        px(ctx, sx + 2, y + 9, sw - 4, 12, "#d42230");
        px(ctx, sx + 4, y + 10, sw - 8, 4, "#f24957");
        px(ctx, sx + 6, y + 10, sw - 12, 2, "#ff8793");
        px(ctx, sx - 2, y + 14, 5, 32, "#b51926");
        px(ctx, sx - 1, y + 15, 3, 24, "#e33240");
        px(ctx, sx + sw - 3, y + 14, 5, 32, "#b51926");
        px(ctx, sx + sw - 2, y + 15, 3, 24, "#e33240");

        for (let tx = sx + 12; tx <= sx + sw - 14; tx += 14) {
          px(ctx, tx, y + 15, 2, 2, "#5c0d14");
          px(ctx, tx, y + 17, 2, 1, "#ff7582");
        }

        // Двухсекционное графитовое сиденье с валиком и строчкой
        const mid = sx + Math.floor(sw / 2);
        px(ctx, sx + 4, y + 25, sw - 8, 25, "#3a3f4d");
        px(ctx, sx + 5, y + 26, sw - 10, 17, "#52586b");
        px(ctx, sx + 7, y + 27, sw - 14, 5, "#6e768c");
        px(ctx, sx + 9, y + 28, sw - 18, 2, "#8992ab");
        px(ctx, mid - 1, y + 25, 2, 25, "#282c38");
        // Декоративная алая подушечка в углу дивана
        px(ctx, sx + 6, y + 23, 11, 9, "#45131c");
        px(ctx, sx + 7, y + 24, 9, 7, "#e02b3a");
        px(ctx, sx + 8, y + 25, 5, 2, "#ff8590");
      });

      // Если пара присела на диван — рисуем их ПОЗАДИ мраморного столика и монстеры!
      if (sitting) {
        this.drawGymLoungeSit(ctx, t);
      }

      // Белые мраморные круглые кофейные столики с чашечками кофе и смузи!
      [x + 28, x + 132].forEach((tx, idx) => {
        drawRoomShadow(ctx, tx, y + 72, 16, 5);
        pixelDisc(ctx, tx, y + 70, 10, 3, "#4a5263", 1);
        pixelDisc(ctx, tx, y + 70, 8, 2, "#aeb8c9", 1);
        px(ctx, tx - 3, y + 55, 6, 16, "#586175");
        px(ctx, tx - 1, y + 55, 2, 15, "#dce5f2");

        // Круглая столешница 3/4 с дубово-стальной кромкой
        pixelDisc(ctx, tx, y + 51, 16, 11, "#383e4d", 2);
        pixelDisc(ctx, tx, y + 49, 15, 10, "#cfd6e2", 2);
        pixelDisc(ctx, tx, y + 48, 13, 8, "#eef2f7", 2);
        px(ctx, tx - 8, y + 43, 10, 3, "#ffffff");

        if (idx === 0) {
          // Фарфоровая чашечка эспрессо на блюдце
          px(ctx, tx - 5, y + 46, 8, 4, "#aeb8c9");
          px(ctx, tx - 4, y + 43, 6, 5, "#ffffff");
          px(ctx, tx - 3, y + 44, 4, 2, "#6e3f24");
          px(ctx, tx + 3, y + 44, 3, 2, "#4a96eb"); // салфетка
        } else {
          // Ягодный протеиновый смузи со трубочкой
          px(ctx, tx - 3, y + 41, 6, 9, "#3b1724");
          px(ctx, tx - 2, y + 42, 4, 7, "#ff5c8a");
          px(ctx, tx - 1, y + 43, 2, 5, "#ffa6c1");
          px(ctx, tx + 1, y + 38, 2, 4, "#ffe066");
        }
      });

      // Зеркальная архитектурная колонна лаунжа
      px(ctx, x + 68, y - 2, 26, 78, "#1f2432");
      px(ctx, x + 70, y, 22, 74, "#32394a");
      px(ctx, x + 73, y + 3, 16, 68, "#6a88a8");
      px(ctx, x + 75, y + 5, 7, 64, "#97badc");
      px(ctx, x + 77, y + 9, 3, 56, "#dbf0ff");

      // Пышная тропическая монстера в терракотовом горшке
      drawPottedPlant(ctx, x + 65, y + 52, Math.sin(t * 2.2) * 1.5, true);
    },

    drawddxReception(ctx, x, y, t, player) {
      // 1. Тёплая пиксельная LED-подсветка под цоколем каменной стойки бара (с Bayer-дизерингом!)
      const ledA = 0.30 + 0.07 * Math.sin(t * 2.8);
      px(ctx, x - 6, y + 96, 336, 12, `rgba(255, 218, 138, ${(ledA * 0.65).toFixed(3)})`);
      px(ctx, x - 10, y + 102, 344, 10, `rgba(255, 210, 120, ${(ledA * 0.32).toFixed(3)})`);
      for (let dx = x - 8; dx < x + 332; dx += 4) {
        px(ctx, dx, y + 110, 2, 2, `rgba(255, 224, 150, ${(ledA * 0.28).toFixed(3)})`);
      }
      px(ctx, x - 4, y - 4, 332, 10, `rgba(255, 236, 184, ${(ledA * 0.20).toFixed(3)})`);

      // 2. Внутренняя барная зона за стойкой (тёмный дубовый пол + задняя полка бара)
      px(ctx, x - 2, y - 2, 328, 102, "#282321");
      px(ctx, x + 2, y + 14, 320, 36, "#382c26");
      px(ctx, x + 6, y + 18, 194, 8, "#593b26");
      px(ctx, x + 6, y + 18, 194, 2, "#875c3c");

      // 3. Администратор «DDX» за стойкой (16-bit Stardew NPC с причёской, глазами-бликами и поло!)
      const nearBar = player && Math.hypot(player.x - 265, player.y - 572) < 130;
      const bob = Math.sin(t * 3) > 0.35 ? 1 : 0;
      const waveY = nearBar ? Math.round(Math.sin(t * 10) * 3) : 0;
      const rx = x + 214;
      const ry = y + 13 - bob;
      // Тёмно-каштановая причёска с объёмом
      px(ctx, rx - 2, ry - 2, 22, 17, "#261814");
      px(ctx, rx, ry - 1, 18, 12, "#543524");
      px(ctx, rx + 2, ry, 14, 4, "#784e37");
      px(ctx, rx + 5, ry + 1, 6, 2, "#9c6a4e");
      // Лицо с румянцем, бровями и блеском в глазах
      px(ctx, rx + 1, ry + 5, 16, 12, "#f5cba8");
      px(ctx, rx + 3, ry + 5, 12, 2, "#ffe2c7");
      px(ctx, rx + 2, ry + 14, 14, 3, "#dfb08c");
      px(ctx, rx + 3, ry + 8, 3, 1, "#45291c");
      px(ctx, rx + 12, ry + 8, 3, 1, "#45291c");
      px(ctx, rx + 4, ry + 9, 2, 3, "#21181c");
      px(ctx, rx + 12, ry + 9, 2, 3, "#21181c");
      px(ctx, rx + 4, ry + 9, 1, 1, "#ffffff");
      px(ctx, rx + 12, ry + 9, 1, 1, "#ffffff");
      px(ctx, rx + 2, ry + 12, 2, 2, "#f299a6");
      px(ctx, rx + 14, ry + 12, 2, 2, "#f299a6");
      px(ctx, rx + 7, ry + 13, 4, 2, "#cc746e");
      // Фирменное оранжевое поло «DDX» с воротничком и бейджем
      px(ctx, rx - 5, ry + 17, 28, 19, "#2a1a14");
      px(ctx, rx - 3, ry + 18, 24, 17, "#e3641e");
      px(ctx, rx - 1, ry + 18, 20, 4, "#ff8c42");
      px(ctx, rx + 5, ry + 17, 8, 4, "#fce1c9");
      px(ctx, rx + 4, ry + 18, 3, 4, "#242834");
      px(ctx, rx + 11, ry + 18, 3, 4, "#242834");
      px(ctx, rx + 13, ry + 23, 5, 3, "#fff6e6"); // бейджик
      if (nearBar) {
        px(ctx, rx + 22, ry + 8 + waveY, 7, 11, "#2a1a14");
        px(ctx, rx + 23, ry + 9 + waveY, 5, 9, "#f5cba8");
        px(ctx, rx + 24, ry + 9 + waveY, 3, 3, "#ffe2c7");
      }

      // 4. Передний фасад стойки (y + 48 .. y + 98): тёсаная сланцевая кладка ashlar + дубовые пилястры!
      drawAshlarStoneBlocks(ctx, x, y + 48, 324, 48, {
        mortar: "#2b2829",
        tones: ["#4f4b4e", "#5c585b", "#464346", "#666164"],
        hi: "#7d777a",
        sh: "#363336",
        rowH: 12,
        colW: 24,
      });
      // Дубовые вертикальные пилястры между экранами
      [x + 2, x + 84, x + 160, x + 236, x + 314].forEach((pxX) => {
        px(ctx, pxX, y + 50, 8, 46, "#3b2314");
        px(ctx, pxX + 1, y + 50, 6, 46, "#8c5934");
        px(ctx, pxX + 2, y + 50, 2, 46, "#ba7e4e");
      });
      // Нижний утопленный цоколь со светодиодной LED-лентой
      px(ctx, x, y + 95, 324, 5, "#262220");
      px(ctx, x + 2, y + 97, 320, 3, "#b966ff");
      px(ctx, x + 6, y + 98, 312, 2, "#ffffff");

      // 5. П-образная мраморно-дубовая столешница в перспективе 3/4 (верх + бока + передний бар)
      // Верхняя мраморная планка (задняя рабочая зона)
      px(ctx, x - 2, y, 328, 15, "#36271c");
      px(ctx, x, y + 1, 324, 11, "#ebe5d8");
      px(ctx, x + 2, y + 2, 320, 3, "#fffdf7");
      px(ctx, x, y + 11, 324, 3, "#ad7645");
      // Боковые крылья стойки
      px(ctx, x - 2, y + 12, 18, 38, "#36271c");
      px(ctx, x, y + 12, 14, 36, "#dfd8ca");
      px(ctx, x + 308, y + 12, 18, 38, "#36271c");
      px(ctx, x + 310, y + 12, 14, 36, "#dfd8ca");
      // Главная передняя столешница фитнес-бара (куда подходят Денис и Даша!)
      px(ctx, x - 3, y + 40, 330, 14, "#362417");
      px(ctx, x - 1, y + 41, 326, 9, "#efe9dc");
      px(ctx, x + 2, y + 42, 320, 3, "#ffffff");
      // Мраморные прожилки на столешнице
      for (let vx = x + 18; vx < x + 306; vx += 46) {
        px(ctx, vx, y + 45, 14, 2, "#cfc7b6");
        px(ctx, vx + 8, y + 47, 10, 1, "#bfb6a4");
      }
      // Тёплая дубовая фаска столешницы + тень под свесом
      px(ctx, x - 1, y + 49, 326, 4, "#b07644");
      px(ctx, x + 1, y + 49, 322, 1, "#d99e68");
      px(ctx, x, y + 54, 324, 3, "rgba(22, 18, 24, 0.36)");

      // 6. Детализированные банки протеина, шейкеры, блендер, ваза с фруктами и букет роз!
      // Крупные банки Whey Protein слева на задней столешнице
      const jars = [
        { dx: 18, body: "#1f232e", label: "#e33b3b", cap: "#d95b22" },
        { dx: 36, body: "#202533", label: "#2c7be5", cap: "#f2c94c" },
        { dx: 54, body: "#f0ece1", label: "#2bb88a", cap: "#252936" },
      ];
      jars.forEach((jr) => {
        px(ctx, x + jr.dx - 1, y - 12, 15, 18, "#261d1a");
        px(ctx, x + jr.dx, y - 9, 13, 14, jr.body);
        px(ctx, x + jr.dx + 1, y - 6, 11, 7, jr.label);
        px(ctx, x + jr.dx + 2, y - 8, 3, 12, "rgba(255,255,255,0.28)");
        px(ctx, x + jr.dx + 1, y - 11, 11, 3, jr.cap);
      });
      // Яркие шейкеры
      [
        { dx: 76, col: "#ff5c8a", cap: "#282430" },
        { dx: 89, col: "#4599f0", cap: "#ffffff" },
      ].forEach((sh) => {
        px(ctx, x + sh.dx - 1, y - 8, 10, 14, "#261d1a");
        px(ctx, x + sh.dx, y - 5, 8, 10, sh.col);
        px(ctx, x + sh.dx + 1, y - 4, 2, 8, "rgba(255,255,255,0.45)");
        px(ctx, x + sh.dx, y - 7, 8, 3, sh.cap);
      });
      // Хромированный барный блендер для коктейлей
      px(ctx, x + 108, y - 13, 14, 19, "#242834");
      px(ctx, x + 110, y - 12, 10, 10, "#bfe3ff");
      px(ctx, x + 111, y - 8, 8, 6, "#ff99b8"); // клубничный смузи внутри
      px(ctx, x + 111, y - 11, 2, 8, "#ffffff");
      px(ctx, x + 109, y - 2, 12, 7, "#6c768c");
      px(ctx, x + 111, y - 1, 4, 5, "#dce5f2");

      // Деревянная ваза с фруктами (апельсины, зелёное яблоко, банан) на передней стойке
      px(ctx, x + 46, y + 33, 26, 10, "#3b2314");
      px(ctx, x + 49, y + 32, 7, 6, "#ff8826");
      px(ctx, x + 56, y + 31, 7, 6, "#6cc42b");
      px(ctx, x + 62, y + 33, 8, 5, "#ffd84d");
      px(ctx, x + 47, y + 37, 24, 5, "#a66d3f");
      px(ctx, x + 49, y + 38, 20, 2, "#d69c69");

      // Пышный букет алых роз в керамической вазе
      px(ctx, x + 144, y + 32, 16, 13, "#2a2230");
      px(ctx, x + 146, y + 34, 12, 10, "#dfe8f2");
      px(ctx, x + 148, y + 35, 4, 8, "#ffffff");
      px(ctx, x + 139, y + 23, 26, 12, "#1c4d29");
      px(ctx, x + 141, y + 24, 22, 10, "#2f7d44");
      [
        [141, 20, "#c91c28", "#ff7585"],
        [150, 18, "#d92330", "#ff94a1"],
        [158, 22, "#b81822", "#ff7585"],
        [146, 25, "#e02b38", "#ff94a1"],
      ].forEach(([rx0, ry0, c1, c2]) => {
        px(ctx, x + rx0, y + ry0, 8, 7, "#4d0e16");
        px(ctx, x + rx0 + 1, y + ry0 + 1, 6, 5, c1);
        px(ctx, x + rx0 + 2, y + ry0 + 2, 3, 2, c2);
      });

      // POS-терминал оплаты у администратора
      px(ctx, x + 258, y + 33, 18, 12, "#222634");
      px(ctx, x + 260, y + 35, 14, 7, "#52b4f5");
      px(ctx, x + 262, y + 36, 6, 3, "#d6f0ff");

      // 7. 4 цифровых меню-экрана на каменном фасаде стойки
      const screens = [
        { dx: 15, col: "#1d304d", accent: "#59b8f5", cup: "#ff6b8b" },
        { dx: 95, col: "#c95020", accent: "#ffe07d", cup: "#fff2c2" },
        { dx: 171, col: "#ad222b", accent: "#ffd0d9", cup: "#ffe066" },
        { dx: 247, col: "#1e3852", accent: "#7be088", cup: "#72efdd" },
      ];
      screens.forEach((sc, idx) => {
        px(ctx, x + sc.dx, y + 63, 64, 27, "#1e222e");
        px(ctx, x + sc.dx + 2, y + 65, 60, 23, "#3b4254");
        px(ctx, x + sc.dx + 3, y + 66, 58, 21, sc.col);
        // Пиксельная иконка шейкера/стакана на экране
        px(ctx, x + sc.dx + 7, y + 72, 8, 11, sc.cup);
        px(ctx, x + sc.dx + 8, y + 73, 3, 8, "#ffffff");
        px(ctx, x + sc.dx + 10, y + 69, 2, 3, sc.accent);
        // Анимированные строки меню
        const scan = Math.floor((t * 14 + idx * 11) % 20);
        px(ctx, x + sc.dx + 19, y + 70, 28, 3, sc.accent);
        px(ctx, x + sc.dx + 19, y + 76, 18 + (scan % 16), 2, "rgba(255,255,255,0.82)");
        px(ctx, x + sc.dx + 19, y + 81, 24, 2, "rgba(255,255,255,0.58)");
      });
    },

    drawLatPulldown(ctx, x, y, t, active) {
      // Вертикальная тяга верхнего блока (48×60): двигается только под спортсменом!
      const OUT = "#1d2230";
      const grip = gymGrip("lat", x, y, t, active);
      const shift = grip.load;

      drawRoomShadow(ctx, x + 24, y + 57, 24, 5);
      // Станина с резиновыми опорами
      px(ctx, x + 1, y + 52, 8, 7, OUT);
      px(ctx, x + 39, y + 52, 8, 7, OUT);
      px(ctx, x + 3, y + 48, 42, 9, OUT);
      px(ctx, x + 5, y + 50, 38, 5, "#363e52");
      px(ctx, x + 5, y + 50, 38, 2, "#6a7694");

      // Башня грузоблока с хромированными направляющими штангами
      px(ctx, x + 8, y, 32, 48, OUT);
      px(ctx, x + 10, y + 2, 28, 44, "#293040");
      px(ctx, x + 10, y + 2, 5, 44, "#465069");
      px(ctx, x + 11, y + 2, 2, 44, "#7583a3");
      px(ctx, x + 33, y + 2, 5, 44, "#465069");
      px(ctx, x + 15, y + 7, 18, 37, "#1a1e29");
      // Две хромированные направляющие внутри стека
      px(ctx, x + 19, y + 8, 2, 35, "#aebad1");
      px(ctx, x + 27, y + 8, 2, 35, "#aebad1");
      for (let i = 0; i < 6; i++) {
        const lift = i < 3 ? -shift : 0;
        const py = y + 13 + i * 4 + lift;
        px(ctx, x + 16, py, 16, 3, "#363f54");
        px(ctx, x + 17, py, 14, 1, "#687594");
      }
      px(ctx, x + 22, y + 21 - shift, 5, 2, "#ffd84d");

      // Верхняя стрела с роликом-шкивом и стальным тросом
      px(ctx, x + 6, y - 2, 36, 8, OUT);
      px(ctx, x + 8, y, 32, 4, "#465069");
      px(ctx, x + 9, y, 30, 2, "#7c8aa8");
      px(ctx, x + 20, y + 2, 8, 7, OUT);
      px(ctx, x + 21, y + 3, 6, 5, "#b9c4d9");
      px(ctx, x + 23, y + 4, 2, 2, "#ffffff");
      px(ctx, x + 23, y + 9, 2, grip.y - (y + 9), "#dce6f5");

      // The occupied bar is foreground art, drawn with the gripping fingers.
      if (!active) {
        const barY = grip.y;
        px(ctx, x + 4, barY - 1, 40, 5, OUT);
        px(ctx, x + 6, barY, 36, 3, "#b9c4d9");
        px(ctx, x + 8, barY, 32, 1, "#ffffff");
        px(ctx, x + 1, barY + 1, 8, 6, OUT);
        px(ctx, x + 39, barY + 1, 8, 6, OUT);
        px(ctx, x + 2, barY + 2, 6, 4, "#30374a");
        px(ctx, x + 40, barY + 2, 6, 4, "#30374a");
      }

      // Жёлтые упорные валики для бёдер («DDX» TRUE)
      px(ctx, x + 21, y + 35, 6, 12, OUT);
      px(ctx, x + 22, y + 36, 4, 10, "#5c6782");
      [x + 9, x + 27].forEach((rx0) => {
        px(ctx, rx0, y + 33, 12, 8, OUT);
        px(ctx, rx0 + 1, y + 34, 10, 6, "#e6b82e");
        px(ctx, rx0 + 2, y + 34, 8, 2, "#fff2a6");
      });

      // Прошитая подушка сиденья с оранжевым кантом
      px(ctx, x + 13, y + 42, 22, 12, OUT);
      px(ctx, x + 15, y + 43, 18, 9, "#2d3345");
      px(ctx, x + 16, y + 44, 16, 3, "#545f7a");
      px(ctx, x + 15, y + 50, 18, 2, "#e3641e");
    },

    drawPecDeck(ctx, x, y, t, active) {
      // «Бабочка» / Пек-дек (48×60): двигается только под спортсменом!
      const OUT = "#1d2230";
      const grip = gymGrip("pec", x, y, t, active);

      drawRoomShadow(ctx, x + 24, y + 57, 24, 5);
      px(ctx, x + 2, y + 48, 44, 9, OUT);
      px(ctx, x + 4, y + 50, 40, 5, "#363e52");
      px(ctx, x + 4, y + 50, 40, 2, "#6a7694");

      // Кожух грузоблока с хромированными штоками
      px(ctx, x + 10, y, 28, 39, OUT);
      px(ctx, x + 12, y + 2, 24, 35, "#293040");
      px(ctx, x + 13, y + 3, 22, 4, "#4b5670");
      px(ctx, x + 16, y + 9, 16, 25, "#1a1e29");
      px(ctx, x + 20, y + 10, 2, 23, "#aebad1");
      px(ctx, x + 26, y + 10, 2, 23, "#aebad1");
      for (let py = y + 12; py < y + 32; py += 4) {
        const wy = py - (py < y + 24 ? Math.round(grip.load * 0.5) : 0);
        px(ctx, x + 17, wy, 14, 3, "#363f54");
        px(ctx, x + 18, wy, 12, 1, "#64708f");
      }
      px(ctx, x + 22, y + 20 - Math.round(grip.load * 0.5), 4, 2, "#ffd84d");

      // Верхняя траверса с эксцентриками
      px(ctx, x + 4, y + 1, 40, 7, OUT);
      px(ctx, x + 6, y + 2, 36, 4, "#465069");
      px(ctx, x + 6, y + 2, 36, 2, "#7886a6");
      px(ctx, x + 8, y + 2, 5, 5, "#cfd8e8");
      px(ctx, x + 35, y + 2, 5, 5, "#cfd8e8");

      // Высокая анатомическая спинка и сиденье со строчкой
      px(ctx, x + 16, y + 16, 16, 26, OUT);
      px(ctx, x + 18, y + 18, 12, 22, "#2d3345");
      px(ctx, x + 19, y + 19, 10, 4, "#545f7a");
      px(ctx, x + 18, y + 18, 12, 2, "#e3641e");
      px(ctx, x + 14, y + 40, 20, 12, OUT);
      px(ctx, x + 16, y + 42, 16, 8, "#2d3345");
      px(ctx, x + 17, y + 42, 14, 3, "#545f7a");

      // Два качающихся рычага с алыми кожаными валиками под предплечья
      const lx = grip.left - 3;
      const rx = grip.right - 3;
      px(ctx, Math.min(lx + 2, x + 10), y + 6, Math.abs(x + 10 - (lx + 2)) + 4, 5, OUT);
      px(ctx, Math.min(lx + 3, x + 10), y + 7, Math.abs(x + 10 - (lx + 2)) + 2, 3, "#8996b3");
      px(ctx, Math.min(x + 36, rx + 2), y + 6, Math.abs(rx + 2 - (x + 36)) + 4, 5, OUT);
      px(ctx, Math.min(x + 36, rx + 3), y + 7, Math.abs(rx + 2 - (x + 36)) + 2, 3, "#8996b3");

      [lx, rx].forEach((ax) => {
        px(ctx, ax, y + 8, 6, 36, OUT);
        px(ctx, ax + 1, y + 9, 4, 34, "#687491");
        px(ctx, ax + 2, y + 9, 2, 32, "#e4ecf7");
        px(ctx, ax - 1, y + 19, 8, 18, "#45131c");
        px(ctx, ax, y + 20, 6, 16, "#bf1d2a");
        px(ctx, ax + 1, y + 21, 4, 13, "#e63b49");
        px(ctx, ax + 1, y + 21, 2, 9, "#ff7d88");
      });
    },

    drawSeatedRow(ctx, x, y, t, active) {
      // Горизонтальная тяга сидя (48×60): двигается только под спортсменом!
      const OUT = "#1d2230";
      const grip = gymGrip("row", x, y, t, active);
      const shift = grip.load;

      drawRoomShadow(ctx, x + 24, y + 57, 24, 5);
      px(ctx, x, y + 48, 48, 9, OUT);
      px(ctx, x + 2, y + 50, 44, 5, "#363e52");
      px(ctx, x + 2, y + 50, 44, 2, "#6a7694");

      // Длинная скамья слева с прошитой обивкой
      px(ctx, x + 7, y + 42, 6, 8, OUT);
      px(ctx, x + 8, y + 43, 4, 6, "#4d5770");
      px(ctx, x + 1, y + 34, 22, 12, OUT);
      px(ctx, x + 3, y + 36, 18, 8, "#2d3345");
      px(ctx, x + 4, y + 36, 16, 3, "#545f7a");
      px(ctx, x + 3, y + 36, 3, 8, "#e3641e");

      // Рифлёные стальные платформы для стоп
      for (let step = 0; step < 4; step++) {
        px(ctx, x + 22 + step * 2, y + 32 + step * 4, 8, 6, OUT);
        px(ctx, x + 23 + step * 2, y + 33 + step * 4, 6, 4, "#7c87a1");
        px(ctx, x + 24 + step * 2, y + 33 + step * 4, 2, 3, "#e4ecf7");
      }

      // Правая башня грузоблока с хромированным штоком
      px(ctx, x + 30, y + 2, 18, 52, OUT);
      px(ctx, x + 32, y + 4, 14, 48, "#293040");
      px(ctx, x + 32, y + 4, 4, 48, "#4b5670");
      px(ctx, x + 33, y + 4, 2, 48, "#7886a6");
      px(ctx, x + 35, y + 10, 9, 36, "#1a1e29");
      px(ctx, x + 39, y + 11, 2, 34, "#aebad1");
      for (let i = 0; i < 6; i++) {
        const lift = i < 3 ? -shift : 0;
        const py = y + 15 + i * 4 + lift;
        px(ctx, x + 36, py, 7, 3, "#363f54");
        px(ctx, x + 36, py, 7, 1, "#687594");
      }
      px(ctx, x + 38, y + 23 - shift, 4, 2, "#ffd84d");
      px(ctx, x + 27, y + 23, 6, 8, OUT);
      px(ctx, x + 28, y + 24, 4, 6, "#cfd8e8");

      // Трос и хромированная V-рукоять
      const gx = grip.x - 1;
      px(ctx, gx + 5, y + 26, Math.max(2, x + 28 - (gx + 5)), 4, OUT);
      px(ctx, gx + 5, y + 27, Math.max(2, x + 28 - (gx + 5)), 2, "#e4ecf7");
      px(ctx, gx - 2, y + 21, 9, 14, OUT);
      px(ctx, gx + 2, y + 26, 4, 4, "#ffffff");
      px(ctx, gx, y + 23, 5, 3, "#b9c4d9");
      px(ctx, gx, y + 30, 5, 3, "#b9c4d9");
      px(ctx, gx - 1, y + 22, 3, 4, "#2d3345");
      px(ctx, gx - 1, y + 30, 3, 4, "#2d3345");
    },

    drawHackSquat(ctx, x, y, t, active) {
      // Линейный гакк-присед (48×60): стоит неподвижно, пока пустой!
      const OUT = "#1d2230";
      const dy = active ? Math.round(Math.sin(t * 1.5) * 2) : 0;

      drawRoomShadow(ctx, x + 24, y + 57, 24, 5);
      // Рифлёная стальная платформа для ног
      px(ctx, x + 3, y + 43, 42, 15, OUT);
      px(ctx, x + 5, y + 45, 38, 11, "#4c566e");
      px(ctx, x + 6, y + 45, 36, 2, "#8996b3");
      for (let rx0 = x + 8; rx0 < x + 40; rx0 += 6) {
        px(ctx, rx0, y + 48, 3, 2, "#aebad1");
        px(ctx, rx0 + 2, y + 52, 3, 2, "#7582a1");
      }

      px(ctx, x + 8, y, 32, 7, OUT);
      px(ctx, x + 10, y + 2, 28, 3, "#363e52");
      px(ctx, x + 10, y + 2, 28, 1, "#7886a6");

      // Хромированные наклонные рельсы
      pixelSeg(ctx, x + 7, y + 44, x + 11, y + 5, 6, OUT);
      pixelSeg(ctx, x + 7, y + 44, x + 11, y + 5, 3, "#687491");
      pixelSeg(ctx, x + 6, y + 44, x + 10, y + 5, 1, "#eef5ff");
      pixelSeg(ctx, x + 41, y + 44, x + 37, y + 5, 6, OUT);
      pixelSeg(ctx, x + 41, y + 44, x + 37, y + 5, 3, "#687491");
      pixelSeg(ctx, x + 40, y + 44, x + 36, y + 5, 1, "#eef5ff");

      // Боковые блины на втулках каретки
      px(ctx, x, y + 20 + dy, 7, 14, PLATE_BLUE.out);
      px(ctx, x + 1, y + 21 + dy, 5, 12, PLATE_BLUE.base);
      px(ctx, x + 2, y + 22 + dy, 2, 9, PLATE_BLUE.spec);
      px(ctx, x + 41, y + 20 + dy, 7, 14, PLATE_RED.out);
      px(ctx, x + 42, y + 21 + dy, 5, 12, PLATE_RED.base);
      px(ctx, x + 43, y + 22 + dy, 2, 9, PLATE_RED.spec);

      // Каретка со спинкой и фирменной оранжевой полосой «DDX»
      px(ctx, x + 14, y + 16 + dy, 20, 26, OUT);
      px(ctx, x + 16, y + 18 + dy, 16, 22, "#2d3345");
      px(ctx, x + 17, y + 18 + dy, 14, 3, "#545f7a");
      px(ctx, x + 22, y + 18 + dy, 4, 22, "#e3641e");
      px(ctx, x + 23, y + 19 + dy, 2, 18, "#ff9859");

      // Анатомические плечевые подушки-валики
      [x + 10, x + 28].forEach((px0) => {
        px(ctx, px0, y + 8 + dy, 10, 13, OUT);
        px(ctx, px0 + 1, y + 9 + dy, 8, 11, "#262b3b");
        px(ctx, px0 + 2, y + 10 + dy, 3, 8, "#505a75");
      });

      // Жёлтые стопорные рукояти
      [x + 4, x + 37].forEach((hx) => {
        px(ctx, hx, y + 28, 7, 8, OUT);
        px(ctx, hx + 1, y + 29, 5, 6, "#e6b82e");
        px(ctx, hx + 2, y + 29, 3, 2, "#fff2a6");
      });
    },

    drawLegPress(ctx, x, y, t) {
      // Тренажёр «жим ногами» 45° (вид сбоку, 606, 418):
      // Точная синхронизация направляющих, каретки, платформы 45° и посадки Даши!
      const OUT = "#1d2230";
      const active = window.__gymActive === "true_machine";
      const L = Math.max(0, Math.min(1, window.__gymLift || 0));
      const s = active
        ? 0.18 + L * 0.72
        : 0.45;

      // Единая SE-тень и нижняя стальная рама
      drawRoomShadow(ctx, x + 25, y + 57, 28, 5);
      px(ctx, x - 3, y + 50, 55, 9, OUT);
      px(ctx, x - 1, y + 52, 51, 5, "#363e52");
      px(ctx, x - 1, y + 52, 51, 2, "#6c7896");
      px(ctx, x - 3, y + 56, 8, 4, "#252a38");
      px(ctx, x + 44, y + 56, 8, 4, "#252a38");

      // Задняя опорная колонна тренажёра + верхний жёлтый ограничитель
      px(ctx, x + 39, y + 4, 10, 48, OUT);
      px(ctx, x + 41, y + 6, 6, 45, "#2b3242");
      px(ctx, x + 41, y + 6, 2, 45, "#606c8a");
      const blink = Math.sin(t * 3) > 0.5;
      px(ctx, x + 40, y + 1, 10, 7, OUT);
      px(ctx, x + 42, y + 3, 6, 3, blink ? "#fff4ad" : "#f2c94c");

      // Двойные наклонные направляющие 45°: несущая балка + хромированный шток
      pixelSeg(ctx, x + 15, y + 45, x + 46, y + 14, 8, OUT);
      pixelSeg(ctx, x + 15, y + 45, x + 46, y + 14, 5, "#3a4257");
      pixelSeg(ctx, x + 14, y + 43, x + 45, y + 12, 2, "#b8c4db");
      pixelSeg(ctx, x + 13, y + 42, x + 44, y + 11, 1, "#f0f6ff");

      // Подвижная каретка и наклонная 45° платформа для стоп:
      // fpX, fpY - рабочая плоскость под кроссовки Даши (движется от 627,443 при L=0 до 635,435 при L=1)
      const fpX = Math.round(x + 19 + 11 * s);
      const fpY = Math.round(y + 27 - 11 * s);
      const sledX = fpX + 8;
      const sledY = fpY - 8;

      // Корпус каретки на хромированных втулках
      pixelSeg(ctx, sledX - 5, sledY + 5, sledX + 5, sledY - 5, 8, OUT);
      pixelSeg(ctx, sledX - 5, sledY + 5, sledX + 5, sledY - 5, 5, "#48526b");
      pixelSeg(ctx, sledX - 5, sledY + 4, sledX + 4, sledY - 5, 2, "#8996b3");

      // Рифлёная стальная платформа для стоп (перпендикулярна рельсам 45°)
      pixelSeg(ctx, fpX - 6, fpY - 6, fpX + 6, fpY + 6, 6, OUT);
      pixelSeg(ctx, fpX - 6, fpY - 6, fpX + 6, fpY + 6, 4, "#687491");
      pixelSeg(ctx, fpX - 7, fpY - 5, fpX + 5, fpY + 7, 2, "#cfd9eb");

      // Блины на рогах каретки (смещены выше-правее на каретке, чтобы ноги на платформе были 100% открыты!)
      drawWeightDiscFront(ctx, sledX + 4, sledY - 3, 10, PLATE_RED);
      drawWeightDiscFront(ctx, sledX + 4, sledY - 3, 6, PLATE_BLUE);

      // Опора кресла, анатомическое сиденье и наклонная спинка со строчкой
      px(ctx, x + 8, y + 42, 7, 10, OUT);
      px(ctx, x + 9, y + 43, 5, 8, "#3a4257");
      px(ctx, x + 1, y + 36, 21, 8, OUT);
      px(ctx, x + 3, y + 37, 17, 6, "#2d3345");
      px(ctx, x + 4, y + 37, 14, 2, "#586480");
      px(ctx, x + 17, y + 37, 3, 6, "#e3641e");

      // Наклонная мягкая спинка с оранжевым кантом «DDX»
      pixelSeg(ctx, x + 6, y + 37, x - 3, y + 16, 8, OUT);
      pixelSeg(ctx, x + 6, y + 37, x - 3, y + 16, 5, "#2d3345");
      pixelSeg(ctx, x + 7, y + 36, x - 2, y + 16, 2, "#586480");
      pixelSeg(ctx, x + 5, y + 37, x - 4, y + 17, 1, "#e3641e");

      // Боковые жёлтые страховочные рукояти у бедра
      if (!active) {
        px(ctx, x + 18, y + 32, 7, 6, OUT);
        px(ctx, x + 19, y + 33, 5, 4, blink ? "#fff4ad" : "#f2c94c");
      }
    },

    drawTreadmill(ctx, x, y, t, active, stridePhase = null) {
      const OUT = "#1c202d";
      drawRoomShadow(ctx, x + 21, y + 60, 22, 5);
      px(ctx, x - 2, y - 2, 46, 65, OUT);
      px(ctx, x, y, 42, 61, "#2a3040");
      // Боковые подножки с противоскользящими полосами
      px(ctx, x + 1, y + 4, 5, 42, "#465066");
      px(ctx, x + 36, y + 4, 5, 42, "#465066");
      px(ctx, x + 2, y + 6, 2, 38, "#75829e");
      px(ctx, x + 38, y + 6, 2, 38, "#75829e");
      // Беговое полотно (крутится только если на дорожке кто-то бежит!)
      px(ctx, x + 6, y + 5, 30, 41, "#32384a");
      px(ctx, x + 7, y + 5, 4, 41, "#3d4459");
      // The runners face the console at the bottom; the belts travel away from it.
      const travel = stridePhase == null ? t * 28 : stridePhase * 20;
      const off = active ? (12 - Math.floor(travel % 10)) % 10 : 2;
      for (let py = y + 6 + off; py < y + 45; py += 10) {
        px(ctx, x + 8, py, 26, 2, "rgba(230, 238, 252, 0.20)");
      }
      // Боковые стойки поручней с пульсометрами
      px(ctx, x + 2, y + 14, 4, 34, "#5c6780");
      px(ctx, x + 36, y + 14, 4, 34, "#5c6780");
      px(ctx, x + 3, y + 16, 2, 28, "#aebad1");
      px(ctx, x + 37, y + 16, 2, 28, "#aebad1");
      // Консоль управления с LED-экраном и кнопкой СТОП
      px(ctx, x + 1, y + 45, 40, 15, "#1e2230");
      px(ctx, x + 3, y + 47, 36, 11, "#32394d");
      px(ctx, x + 6, y + 49, 19, 7, "#132926");
      px(ctx, x + 7, y + 50, 17, 5, "#38d9a9");
      px(ctx, x + 9, y + 51, 8, 2, "#c4fff0");
      px(ctx, x + 28, y + 49, 8, 7, Math.sin(t * 5) > 0 ? "#e3641e" : "#ffd84d");
      px(ctx, x + 30, y + 50, 4, 2, "#fff7d6");
    },

    drawKettlebellRack(ctx, x, y, t) {
      const OUT = "#1d2230";
      drawRoomShadow(ctx, x + 51, y + 61, 52, 6);
      // Трёхъярусный стальной стеллаж с бликами на полках
      px(ctx, x - 2, y - 2, 106, 66, OUT);
      px(ctx, x + 1, y + 1, 100, 60, "#2b3142");
      px(ctx, x, y, 4, 62, "#4d5770");
      px(ctx, x + 98, y, 4, 62, "#4d5770");
      [y + 19, y + 39, y + 58].forEach((sy) => {
        px(ctx, x, sy, 102, 5, OUT);
        px(ctx, x + 2, sy + 1, 98, 2, "#5b6682");
      });

      // Верхняя полка: скрученные коврики для фитнеса + синяя полусфера BOSU
      [
        [x + 7, y + 7, "#4d566e", "#7c87a3"],
        [x + 7, y + 13, "#8f2436", "#cf465c"],
      ].forEach(([mx, my, c1, c2]) => {
        px(ctx, mx, my, 30, 6, OUT);
        px(ctx, mx + 1, my + 1, 28, 4, c1);
        px(ctx, mx + 2, my + 1, 24, 2, c2);
      });
      // Полусфера BOSU (пиксельный купол!)
      pixelDisc(ctx, x + 70, y + 15, 16, 7, "#1d4b82", 2);
      pixelDisc(ctx, x + 70, y + 14, 14, 6, "#3b92f5", 2);
      px(ctx, x + 64, y + 10, 9, 3, "#bfe4ff");
      px(ctx, x + 52, y + 16, 36, 4, OUT);
      px(ctx, x + 54, y + 17, 32, 2, "#58637a");

      // Средняя полка: чугунные гири с хромированными дужками + шейкер с фото пары
      [x + 11, x + 29, x + 47, x + 65].forEach((kx, idx) => {
        px(ctx, kx + 2, y + 23, 8, 5, OUT);
        px(ctx, kx + 3, y + 24, 6, 3, "#9aa6bd");
        pixelDisc(ctx, kx + 6, y + 33, 6, 6, OUT, 1);
        pixelDisc(ctx, kx + 6, y + 33, 5, 5, "#2d3345", 1);
        px(ctx, kx + 3, y + 30, 3, 2, "#687491");
        px(ctx, kx + 5, y + 33, 3, 2, idx % 2 === 0 ? "#e3641e" : "#5296eb");
      });
      // Шейкер с оранжевой крышкой (как на ddx-gym!)
      px(ctx, x + 83, y + 24, 10, 15, OUT);
      px(ctx, x + 84, y + 27, 8, 11, "#2c3242");
      px(ctx, x + 85, y + 28, 3, 9, "#56617a");
      px(ctx, x + 84, y + 24, 8, 4, "#e3641e");
      px(ctx, x + 85, y + 25, 4, 2, "#ff9c59");

      // Нижняя полка: ТА САМАЯ ЛАЙМОВО-ЗЕЛЁНАЯ ГИРЯ С ФОТО!
      if (window.__gymActive !== "kettlebell") {
        px(ctx, x + 15, y + 43, 12, 5, "#23470e");
        px(ctx, x + 17, y + 44, 8, 3, "#aebad1");
        pixelDisc(ctx, x + 21, y + 52, 9, 7, "#23470e", 1);
        pixelDisc(ctx, x + 21, y + 52, 7, 6, "#66b820", 1);
        pixelDisc(ctx, x + 19, y + 50, 4, 3, "#98eb49", 1);
        px(ctx, x + 17, y + 49, 3, 2, Math.sin(t * 4) > 0.3 ? "#f0ffd6" : "#c7ff85");
      }

      // Серебристая и графитовая тяжёлые гири справа
      [
        [x + 43, "#6d7687", "#aeb8c9", "#eef4fc"],
        [x + 67, "#282d3b", "#465066", "#7c89a6"],
      ].forEach(([gx, c1, c2, c3]) => {
        px(ctx, gx - 4, y + 44, 9, 4, OUT);
        px(ctx, gx - 3, y + 45, 7, 2, "#b8c4db");
        pixelDisc(ctx, gx, y + 53, 7, 6, OUT, 1);
        pixelDisc(ctx, gx, y + 53, 6, 5, c1, 1);
        px(ctx, gx - 3, y + 50, 4, 3, c2);
        px(ctx, gx - 2, y + 50, 2, 2, c3);
      });
    },

    drawFixedBarbellRack(ctx, x, y) {
      // Фирменная X-стойка с фиксированными хромированными штангами
      const OUT = "#1d2230";
      drawRoomShadow(ctx, x + 26, y + 67, 26, 6);
      px(ctx, x + 10, y - 2, 30, 72, OUT);
      px(ctx, x + 12, y, 26, 68, "#2a3040");
      for (let k = 0; k < 22; k += 3) {
        px(ctx, x + 14 + k, y + 4 + k * 2, 4, 6, "#4d5770");
        px(ctx, x + 32 - k, y + 4 + k * 2, 4, 6, "#4d5770");
      }
      for (let by = y + 8; by <= y + 58; by += 12) {
        px(ctx, x, by - 1, 50, 5, OUT);
        px(ctx, x + 1, by, 48, 3, "#cfd8e8");
        px(ctx, x + 4, by, 42, 1, "#ffffff");
        // Обрезиненные головки фиксированных штанг
        [x, x + 40].forEach((hx) => {
          px(ctx, hx, by - 4, 10, 11, OUT);
          px(ctx, hx + 1, by - 3, 8, 9, "#2d3345");
          px(ctx, hx + 2, by - 2, 3, 7, "#5b6682");
          px(ctx, hx + 6, by - 1, 2, 4, "#e3641e");
        });
      }
    },

    drawPowerRack(ctx, x, y) {
      const OUT = "#1d2230";
      drawRoomShadow(ctx, x + 70, y + 81, 80, 7);
      // 4 массивные стойки силовой рамы с перфорацией под J-крюки
      [x, x + 130].forEach((px0) => {
        px(ctx, px0, y, 12, 82, OUT);
        px(ctx, px0 + 2, y + 2, 8, 78, "#2c3345");
        px(ctx, px0 + 2, y + 2, 3, 78, "#545f7a");
        for (let hy = y + 16; hy < y + 70; hy += 8) {
          px(ctx, px0 + 6, hy, 2, 2, "#171a24");
        }
      });
      // Верхний турник и нижние стяжки рамы
      px(ctx, x, y, 142, 10, OUT);
      px(ctx, x + 2, y + 2, 138, 6, "#363e52");
      px(ctx, x + 2, y + 2, 138, 2, "#6c7896");
      px(ctx, x, y + 72, 142, 10, OUT);
      px(ctx, x + 2, y + 74, 138, 6, "#363e52");
      px(ctx, x + 2, y + 74, 138, 2, "#5c6782");

      // Жёлтые страховочные J-крюки
      px(ctx, x + 10, y + 35, 5, 7, "#ffd84d");
      px(ctx, x + 127, y + 35, 5, 7, "#ffd84d");

      // Олимпийский хромированный гриф с наборными красными, синими и жёлтыми блинами
      px(ctx, x - 14, y + 35, 170, 6, OUT);
      px(ctx, x - 13, y + 36, 168, 4, "#cfd9eb");
      px(ctx, x - 10, y + 36, 162, 2, "#ffffff");
      // Левый набор блинов
      px(ctx, x - 7, y + 23, 8, 30, PLATE_RED.out);
      px(ctx, x - 6, y + 24, 6, 28, PLATE_RED.base);
      px(ctx, x - 5, y + 25, 2, 24, PLATE_RED.spec);
      px(ctx, x - 13, y + 26, 7, 24, PLATE_BLUE.out);
      px(ctx, x - 12, y + 27, 5, 22, PLATE_BLUE.base);
      px(ctx, x - 11, y + 28, 2, 18, PLATE_BLUE.spec);
      px(ctx, x - 17, y + 29, 5, 18, PLATE_YELLOW.out);
      px(ctx, x - 16, y + 30, 3, 16, PLATE_YELLOW.base);
      // Правый набор блинов
      px(ctx, x + 141, y + 23, 8, 30, PLATE_RED.out);
      px(ctx, x + 142, y + 24, 6, 28, PLATE_RED.base);
      px(ctx, x + 143, y + 25, 2, 24, PLATE_RED.spec);
      px(ctx, x + 148, y + 26, 7, 24, PLATE_BLUE.out);
      px(ctx, x + 149, y + 27, 5, 22, PLATE_BLUE.base);
      px(ctx, x + 150, y + 28, 2, 18, PLATE_BLUE.spec);
      px(ctx, x + 154, y + 29, 5, 18, PLATE_YELLOW.out);
      px(ctx, x + 155, y + 30, 3, 16, PLATE_YELLOW.base);
    },

    drawBenchPress(ctx, x, y) {
      const OUT = "#1d2230";
      drawRoomShadow(ctx, x + 64, y + 61, 58, 7);
      // Опорная стальная рама скамьи
      px(ctx, x + 12, y + 48, 12, 10, OUT);
      px(ctx, x + 14, y + 49, 8, 7, "#465069");
      px(ctx, x + 10, y + 22, 106, 28, OUT);
      px(ctx, x + 12, y + 24, 102, 24, "#262c3b");

      // Прошитая кожаная подушка скамьи с фирменным оранжевым кантом «DDX»
      px(ctx, x + 15, y + 24, 70, 24, "#2d3345");
      px(ctx, x + 17, y + 25, 66, 6, "#505b75");
      px(ctx, x + 19, y + 26, 62, 2, "#6e7b99");
      px(ctx, x + 15, y + 24, 70, 3, "#e3641e");
      px(ctx, x + 17, y + 24, 66, 1, "#ff9b5e");

      // Вертикальные стойки под штангу с жёлтыми фиксаторами
      px(ctx, x + 87, y + 5, 12, 62, OUT);
      px(ctx, x + 89, y + 7, 8, 58, "#384054");
      px(ctx, x + 90, y + 7, 3, 58, "#6a7694");
      px(ctx, x + 85, y + 18, 4, 5, "#ffd84d");
      px(ctx, x + 85, y + 49, 4, 5, "#ffd84d");

      // Штанга на стойках (скрывается, когда Денис жмёт её в мини-игре)
      if (window.__gymActive !== "bench") {
        px(ctx, x + 90, y - 3, 6, 78, OUT);
        px(ctx, x + 91, y - 2, 4, 76, "#dce6f5");
        px(ctx, x + 92, y, 2, 72, "#ffffff");
        // Верхние и нижние блины
        [y, y + 61].forEach((py, idx) => {
          px(ctx, x + 84, py, 18, 11, PLATE_RED.out);
          px(ctx, x + 85, py + 1, 16, 9, PLATE_RED.base);
          px(ctx, x + 87, py + 2, 6, 3, PLATE_RED.spec);
          const by = idx === 0 ? py + 11 : py - 5;
          px(ctx, x + 86, by, 14, 5, PLATE_BLUE.out);
          px(ctx, x + 87, by + 1, 12, 3, PLATE_BLUE.base);
        });
      }
    },

    drawExercise(ctx, gameId, lift, t, live = null) {
      const S = window.PixelSprites;
      if (!S || !S.drawCharacter) return;
      const L = Math.max(0, Math.min(1, lift || 0));
      const sc = 2.4; // Строго штатный комнатный масштаб Дениса и Даши!
      const OUT_CHAR = "#1e1622"; // Тёплый сливово-умбровый контур Stardew

      // Аккуратная круглая ладошка 4×4 (или в серой перчатке для зала у Даши)
      const drawHand = (hx, hy, skin, gymGlove) => {
        const sx = Math.round(hx);
        const sy = Math.round(hy);
        px(ctx, sx - 1, sy, 6, 4, OUT_CHAR);
        px(ctx, sx, sy - 1, 4, 6, OUT_CHAR);
        if (gymGlove) {
          px(ctx, sx, sy, 4, 4, "#aeb7c7");
          px(ctx, sx, sy, 3, 2, "#dce3f0");
          px(ctx, sx + 2, sy + 2, 2, 2, skin || "#f8d6bf");
        } else {
          px(ctx, sx, sy, 4, 4, skin || "#f3c5a2");
          px(ctx, sx, sy, 2, 2, "#fff0e6");
        }
      };

      if (gameId === "true_machine") {
        /* =====================================================================
           1. ЖИМ НОГАМИ 45° НА (606, 418):
              Подтянутая, спортивная, женственная Даша в масштабе sc = 2.4!
              - Плотно откинулась на наклонную спинку кресла
              - Кроп-топ в горошек с рельефом груди, тонкая подтянутая талия с прессом,
                округлые накачанные ягодицы на сиденье и стройные рельефные ноги
                (квадрицепс + колено + икра + тонкая щиколотка) по точной 2-звенной IK!
              - Белые кроссовки стоят ровно на 45° платформе каретки (s = 0.18 + L * 0.72).
              ===================================================================== */
        const s = 0.18 + L * 0.72;
        const fpX = Math.round(606 + 19 + 11 * s);
        const fpY = Math.round(418 + 27 - 11 * s);

        // Решаем точную двухзвенную кинематику ноги (бедро L1=13.5, голень L2=12.0 - ровно под sc=2.4!)
        const solveKnee = (hx, hy, ax, ay, L1, L2) => {
          const dx = ax - hx;
          const dy = ay - hy;
          const d = Math.max(4, Math.min(L1 + L2 - 0.25, Math.hypot(dx, dy)));
          const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d);
          const h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
          const ux = dx / (Math.hypot(dx, dy) || 1);
          const uy = dy / (Math.hypot(dx, dy) || 1);
          // Колено сгибается вверх-влево к груди
          const nx = uy;
          const ny = -ux;
          return {
            kx: hx + ux * a + nx * h,
            ky: hy + uy * a + ny * h,
          };
        };

        const hipX = 615;
        const hipY = 453;

        // А) Дальняя (левая) нога Даши - чуть выше/дальше для чистого 3/4 объёма
        const ankBX = fpX - 5;
        const ankBY = fpY - 1;
        const kneeB = solveKnee(hipX - 1, hipY - 2, ankBX, ankBY, 13.2, 11.8);
        drawTonedLimb(ctx, hipX - 1, hipY - 2, kneeB.kx, kneeB.ky, 3.2, 3.4, 2.1, 0.7, {
          out: OUT_CHAR,
          dark: "#1a1c26",
          base: "#232633",
          hi: "#3c4257",
        });
        drawTonedLimb(ctx, kneeB.kx, kneeB.ky, ankBX, ankBY, 2.1, 2.5, 1.6, -0.45, {
          out: OUT_CHAR,
          dark: "#1a1c26",
          base: "#232633",
          hi: "#3c4257",
        });
        // Дальний белый кроссовок, стоящий всей подошвой на 45° платформе
        pixelSeg(ctx, ankBX, ankBY, fpX - 2, fpY - 3, 5, OUT_CHAR);
        pixelSeg(ctx, ankBX, ankBY, fpX - 3, fpY - 3, 3, "#cfd7e6");

        // Б) Голова и гладкие тёмные волосы Даши из каноничного спрайта ровно в sc = 2.4!
        const headX = 588;
        const headY = 413;
        ctx.save();
        ctx.beginPath();
        ctx.rect(headX - 2, headY - 2, 42, 27);
        ctx.clip();
        S.drawCharacter(ctx, "dasha", headX, headY, sc, 0, false, false, "right");
        ctx.restore();

        // Прядь длинных тёмных волос вдоль наклонной спинки
        pixelSeg(ctx, 603, 435, 606, 444, 4, OUT_CHAR);
        pixelSeg(ctx, 604, 435, 606, 443, 2, "#241c2e");

        // В) Наклонённый по спинке спортивный верх Даши (кроп-топ в горошек + тонкая подтянутая талия!)
        // Изящная шея и серебряный крестик
        px(ctx, 605, 436, 5, 4, OUT_CHAR);
        px(ctx, 606, 436, 3, 4, "#f8d6bf");
        px(ctx, 608, 438, 2, 2, "#fff0e6");

        // Приталенный чёрный кроп-топ в белый горошек (женственный спортивный силуэт груди -> узкая талия)
        px(ctx, 604, 439, 9, 8, OUT_CHAR);
        px(ctx, 606, 440, 8, 5, OUT_CHAR); // округлый рельеф груди спереди
        px(ctx, 605, 440, 7, 6, "#1b1e2b");
        px(ctx, 607, 441, 6, 4, "#292e42");
        px(ctx, 608, 439, 3, 2, "#f8d6bf"); // вырез декольте
        px(ctx, 610, 440, 2, 2, "#ffffff"); // серебряный крестик
        // Белый горошек и красный акцент на кроп-топе
        px(ctx, 606, 442, 1, 1, "#f7f5f0");
        px(ctx, 609, 442, 1, 1, "#f7f5f0");
        px(ctx, 611, 443, 1, 1, "#e34b5c");
        px(ctx, 608, 444, 1, 1, "#f7f5f0");

        // Узкая подтянутая открытая талия с рельефом спортивного животика!
        px(ctx, 607, 446, 7, 5, OUT_CHAR);
        px(ctx, 608, 446, 5, 4, "#f8d6bf");
        px(ctx, 609, 446, 2, 4, "#fff0e6"); // свет на подтянутом прессе
        px(ctx, 611, 447, 1, 3, "#dfb094"); // тонкая линия рельефа пресса

        // Г) Округлые подтянутые бёдра и ягодицы в готических вываренных джинсах на сиденье!
        pixelDisc(ctx, 613, 453, 6, 5, OUT_CHAR, 1);
        pixelDisc(ctx, 613, 453, 5, 4, "#2b2e3b", 1);
        // Узкий пояс джинсов с пряжкой на тонкой талии
        px(ctx, 608, 449, 7, 2, "#222533");
        px(ctx, 613, 449, 2, 2, "#aeb8cc");
        // Соблазнительный округлый контур и блик ягодиц + серебристая вышивка киберсигилизма на кармане
        px(ctx, 610, 452, 5, 3, "#4b5268");
        px(ctx, 611, 452, 3, 2, "#6c7591");
        px(ctx, 610, 453, 1, 1, "#dce3f2");
        px(ctx, 611, 454, 1, 1, "#dce3f2");

        // Д) Ближняя (правая) рельефная спортивная нога Даши:
        // Округлый квадрицепс и бицепс бедра -> изящное колено -> подтянутая икра -> тонкая щиколотка!
        const ankFX = fpX - 2;
        const ankFY = fpY + 3;
        const kneeF = solveKnee(hipX, hipY, ankFX, ankFY, 13.5, 12.0);
        drawTonedLimb(ctx, hipX, hipY, kneeF.kx, kneeF.ky, 3.7, 3.9, 2.2, 0.85, {
          out: OUT_CHAR,
          dark: "#1f222e",
          base: "#2e3242",
          hi: "#68728f",
        });
        // Мягкий вываренный градиент на квадрицепсе
        pixelSeg(
          ctx,
          hipX + (kneeF.kx - hipX) * 0.22,
          hipY + (kneeF.ky - hipY) * 0.22 - 1,
          hipX + (kneeF.kx - hipX) * 0.72,
          hipY + (kneeF.ky - hipY) * 0.72 - 1,
          2,
          "#505870"
        );
        // Чёткая коленная чашечка
        px(ctx, kneeF.kx - 1, kneeF.ky - 2, 3, 2, "#59627d");

        // Стройная накачанная голень/икра, сужающаяся к щиколотке
        drawTonedLimb(ctx, kneeF.kx, kneeF.ky, ankFX, ankFY, 2.2, 2.75, 1.6, -0.55, {
          out: OUT_CHAR,
          dark: "#1f222e",
          base: "#2e3242",
          hi: "#636d8a",
        });

        // Ближний белый кроссовок Даши - плотно прижат всей подошвой к 45° платформе каретки!
        pixelSeg(ctx, ankFX - 1, ankFY + 1, fpX + 2, fpY + 1, 6, OUT_CHAR);
        pixelSeg(ctx, ankFX, ankFY + 1, fpX + 1, fpY + 1, 4, "#f4f7fc");
        pixelSeg(ctx, fpX, fpY - 1, fpX + 3, fpY + 2, 2, "#bac5d6"); // подошва вдоль платформы
        px(ctx, ankFX, ankFY - 1, 2, 2, "#ff6b8b"); // розовый язычок кроссовка

        // Е) Боковая жёлтая рукоять тренажёра + изящная подтянутая рука Даши в серой фитнес-перчатке!
        px(ctx, 623, 450, 7, 6, "#1d2230");
        px(ctx, 624, 451, 5, 4, "#ffd84d");
        drawTonedLimb(ctx, 607, 442, 624, 451, 1.7, 1.6, 1.4, 0.2, {
          out: OUT_CHAR,
          dark: "#e4b296",
          base: "#f8d6bf",
          hi: "#fff0e6",
        });
        px(ctx, 620, 449, 2, 2, "#f2c864"); // золотой браслет на запястье
        drawHand(623, 449, "#f8d6bf", true);

        // Искорки мощности у каретки в верхней фазе жима
        if (L > 0.76) {
          px(ctx, fpX + 14, fpY - 18, 4, 2, "#ffe066");
          px(ctx, fpX + 15, fpY - 19, 2, 4, "#fff9d6");
          px(ctx, fpX + 19, fpY - 13, 2, 2, "#ff8597");
        }

        // Спортивный Денис стоит рядом (строго sc = 2.4!) и страхует/подбадривает Дашу
        drawRoomShadow(ctx, 672, 478, 12, 4);
        const mHop = L > 0.75 ? 2 : 0;
        S.drawCharacter(ctx, "denis", Math.round(672 - 8 * sc), Math.round(476 - 23 * sc) - mHop, sc, L > 0.5 ? 1 : 0, false, false, "left");
        if (L > 0.6 && S.drawPixelHeart) {
          S.drawPixelHeart(ctx, 666, 410 + Math.round(Math.sin(t * 8) * 3), 2, "#ff4d6d", "#ffd0d9");
        }
        return;
      }

      if (gameId === "bench") {
        // 2. Жим лёжа на (1138, 528): каноничный 16-bit Stardew Денис в летнем образе жмёт штангу, Даша страхует за изголовьем!
        // Rotate the actual wardrobe sprite by a quarter turn, at its normal room scale.
        const liftPx = Math.round(L * 7) * 2;
        const barX = 1192;
        const fistTopY = 548 - liftPx;
        const fistBotY = 572 - liftPx;
        const skinPal = {out:"#291c24",dark:"#d78970",base:"#ffc49c",hi:"#ffdebc"};
        ctx.save();
        ctx.translate(1198,562);
        ctx.transform(0,1,-1,0,0,0);
        S.drawCharacter(ctx,"denis",-16,-20,2,0,false,false,"down",{t,staticFrame:true,maskArms:"both"});
        ctx.restore();
        drawTonedLimb(ctx,1198,554,barX+2,fistTopY+2,2,2,2,0,skinPal);
        drawTonedLimb(ctx,1198,570,barX+2,fistBotY+2,2,2,2,0,skinPal);
        // Хромированный олимпийский гриф с объёмными красными и синими блинами
        const barTopY = 524 - liftPx;
        px(ctx, barX - 1, barTopY - 1, 6, 78, "#1d2230");
        px(ctx, barX, barTopY, 4, 76, "#dce6f5");
        px(ctx, barX + 1, barTopY + 2, 2, 72, "#ffffff");

        px(ctx, barX - 7, barTopY + 2, 18, 12, PLATE_RED.out);
        px(ctx, barX - 6, barTopY + 3, 16, 10, PLATE_RED.base);
        px(ctx, barX - 4, barTopY + 4, 6, 3, PLATE_RED.spec);
        px(ctx, barX - 5, barTopY + 14, 14, 4, PLATE_BLUE.out);
        px(ctx, barX - 4, barTopY + 15, 12, 2, PLATE_BLUE.base);

        px(ctx, barX - 7, barTopY + 62, 18, 12, PLATE_RED.out);
        px(ctx, barX - 6, barTopY + 63, 16, 10, PLATE_RED.base);
        px(ctx, barX - 4, barTopY + 64, 6, 3, PLATE_RED.spec);
        px(ctx, barX - 5, barTopY + 58, 14, 4, PLATE_BLUE.out);
        px(ctx, barX - 4, barTopY + 59, 12, 2, PLATE_BLUE.base);

        drawHand(barX, fistTopY, "#ffc49c", false);
        drawHand(barX, fistBotY, "#ffc49c", false);

        // Даша стоит за изголовьем скамьи (строго sc=2.4!) и страхует
        drawRoomShadow(ctx, 1246, 568, 12, 4);
        const dHop = L > 0.78 ? Math.round(Math.abs(Math.sin(t * 10)) * 4) : 0;
        S.drawCharacter(ctx, "dasha", Math.round(1246 - 8 * sc), Math.round(566 - 23 * sc) - dHop, sc, L > 0.65 ? 1 : 0, false, false, "left");
        if (L > 0.65 && S.drawPixelHeart) {
          S.drawPixelHeart(ctx, 1240, 502 + Math.round(Math.sin(t * 8) * 3), 2, "#ff4d6d", "#ffd0d9");
        }
        return;
      }

      if (gameId === "treadmill") {
        // Both occupied lanes face their own console. Reuse wardrobe sprites and their
        // four planted walk cells; the phase advances with accumulated strides, never t*pace.
        const running = Boolean(live && live.treadmillStarted && L > 0 && live.stumbleVisual <= 0);
        const phase = running ? live.stridePhase : 0;
        const drawRunner = (who, cx, offset) => {
          const stride = (phase + offset) % 1;
          const frame = running ? 1 + Math.floor(stride * 4) : 0;
          // Contact frames keep one sole at deck height. No permanently floating hop at high pace.
          const rise = running && (frame === 2 || frame === 4) ? 2 : 0;
          drawRoomShadow(ctx, cx, 593, 10, 3);
          S.drawCharacter(ctx, who, cx - 8 * sc, 592 - rise - 23 * sc,
            sc, frame, "summer", false, "down", { t });
        };
        drawRunner("dasha", 699, 0);
        drawRunner("denis", 755, 0.37);
        return;
      }

      if (gameId === "kettlebell") {
        // 4. Махи лаймово-зелёной гирей у зеркала (sc=2.4): строго 2 руки Дениса (maskArms: "both" скрывает опущенные по бокам руки!), Даша болеет рядом
        const dip = Math.round((1 - L) * 3);
        drawRoomShadow(ctx, 686, 230, 12, 4);
        S.drawCharacter(ctx, "denis", Math.round(686 - 8 * sc), Math.round(228 - 23 * sc) + dip, sc, 0, false, false, "down", { t, maskArms: "both" });

        const kbX = 686;
        const kbY = Math.round(214 - L * 22);
        // Короткие рукава чёрной футболки на плечах Дениса -> 2 пропорциональные руки к дужке гири
        px(ctx, 673, 198 + dip, 6, 5, "#161419");
        px(ctx, 674, 199 + dip, 4, 3, "#222125");
        px(ctx, 693, 198 + dip, 6, 5, "#161419");
        px(ctx, 694, 199 + dip, 4, 3, "#222125");
        drawTonedLimb(ctx, 676, 201 + dip, kbX - 4, kbY - 4, 2.2, 2.0, 1.6, 0.3, {
          out: OUT_CHAR,
          dark: "#dda37b",
          base: "#f3c5a2",
          hi: "#fce1c9",
        });
        drawTonedLimb(ctx, 696, 201 + dip, kbX + 4, kbY - 4, 2.2, 2.0, 1.6, -0.3, {
          out: OUT_CHAR,
          dark: "#dda37b",
          base: "#f3c5a2",
          hi: "#fce1c9",
        });

        // Дужка и округлый корпус лаймовой гири
        px(ctx, kbX - 7, kbY - 7, 14, 8, "#203d0c");
        px(ctx, kbX - 5, kbY - 6, 10, 6, "#aebad1");
        px(ctx, kbX - 3, kbY - 3, 6, 3, "#232836");
        pixelDisc(ctx, kbX, kbY + 6, 8, 8, "#23470e", 1);
        pixelDisc(ctx, kbX, kbY + 6, 7, 6, "#66b820", 1);
        pixelDisc(ctx, kbX - 2, kbY + 4, 4, 3, "#98eb49", 1);
        px(ctx, kbX - 4, kbY + 2, 3, 2, "#f0ffd6");

        drawHand(kbX - 6, kbY - 6, "#f3c5a2", false);
        drawHand(kbX + 2, kbY - 6, "#f3c5a2", false);

        if (L > 0.72) {
          px(ctx, kbX - 11, kbY - 12, 4, 2, "#ebffc9");
          px(ctx, kbX + 7, kbY - 12, 4, 2, "#ebffc9");
        }

        drawRoomShadow(ctx, 732, 230, 12, 4);
        const dHop = L > 0.7 ? Math.round(Math.abs(Math.sin(t * 10)) * 4) : 0;
        S.drawCharacter(ctx, "dasha", Math.round(732 - 8 * sc), Math.round(228 - 23 * sc) - dHop, sc, L > 0.5 ? 1 : 0, false, false, "left");
        if (L > 0.6 && S.drawPixelHeart) {
          S.drawPixelHeart(ctx, 748, 164 + Math.round(Math.sin(t * 8) * 3), 2, "#ff4d6d", "#ffd0d9");
        }
        return;
      }

      if (gameId === "bar") {
        // 5. Фитнес-бар «DDX» (265, 578, sc=2.4): Даша и Денис лицом к стойке и администратору взбивают шейкеры!
        const shakePx = Math.round(L * 10);
        const dBob = Math.round(L * 2);
        const mBob = Math.round((1 - L) * 2);

        drawRoomShadow(ctx, 246, 584, 12, 4);
        drawRoomShadow(ctx, 284, 584, 12, 4);
        S.drawCharacter(ctx, "dasha", Math.round(246 - 8 * sc), Math.round(582 - 23 * sc) - dBob, sc, 0, false, false, "up");
        S.drawCharacter(ctx, "denis", Math.round(284 - 8 * sc), Math.round(582 - 23 * sc) - mBob, sc, 0, false, false, "up");

        const dSx = 224;
        const dSy = 550 - shakePx;
        px(ctx, dSx - 1, dSy - 1, 12, 18, "#2b1924");
        px(ctx, dSx, dSy + 4, 10, 12, "#ff5c8a");
        px(ctx, dSx + 1, dSy + 5, 4, 10, "#ff99b8");
        px(ctx, dSx + 2, dSy + 6, 2, 6, "#ffffff");
        px(ctx, dSx, dSy, 10, 4, "#302a3b");
        px(ctx, dSx + 3, dSy - 2, 4, 2, "#ffe0eb");
        drawHand(dSx + 4, dSy + 7, "#f8d6bf", true);

        const mSx = 297;
        const mSy = 550 - shakePx;
        px(ctx, mSx - 1, mSy - 1, 12, 18, "#2b1d16");
        px(ctx, mSx, mSy + 4, 10, 12, "#e3641e");
        px(ctx, mSx + 1, mSy + 5, 4, 10, "#ff9c47");
        px(ctx, mSx + 2, mSy + 6, 2, 6, "#ffe6b8");
        px(ctx, mSx, mSy, 10, 4, "#232836");
        px(ctx, mSx + 3, mSy - 2, 4, 2, "#ffd84d");
        drawHand(mSx + 2, mSy + 7, "#f3c5a2", false);

        const spOff = Math.round(Math.sin(t * 14) * 3);
        px(ctx, dSx - 3, dSy - 6 + spOff, 4, 4, "#ffe07d");
        px(ctx, dSx + 8, dSy - 9 - spOff, 2, 4, "#ff99c8");
        px(ctx, mSx + 10, mSy - 6 - spOff, 4, 4, "#ffe07d");
        px(ctx, mSx - 2, mSy - 9 + spOff, 2, 4, "#fff5cc");
        if (L > 0.5 && S.drawPixelHeart) {
          S.drawPixelHeart(ctx, 259, 522 + Math.round(Math.sin(t * 8) * 2), 2, "#ff4d6d", "#ffd0d9");
        }
      }
    },

    drawStudioRacks(ctx, x, y) {
      drawRoomShadow(ctx, x + 60, y + 45, 58, 5);
      px(ctx, x - 2, y - 2, 124, 48, "#382417");
      px(ctx, x, y, 120, 44, "#363d4f");
      px(ctx, x, y, 120, 3, "#5d6882");
      const rows = [
        { dy: 9, pal: PLATE_RED },
        { dy: 21, pal: PLATE_BLUE },
        { dy: 33, pal: PLATE_YELLOW },
      ];
      rows.forEach((r) => {
        for (let cx = x + 11; cx <= x + 59; cx += 16) {
          pixelDisc(ctx, cx, y + r.dy, 6, 5, r.pal.out, 1);
          pixelDisc(ctx, cx, y + r.dy, 5, 4, r.pal.base, 1);
          px(ctx, cx - 2, y + r.dy - 2, 3, 2, r.pal.spec);
          px(ctx, cx - 1, y + r.dy - 1, 2, 2, "#dce5f2");
        }
      });
      // Стойка с бодибарами и степ-платформами
      for (let bx = x + 72; bx <= x + 96; bx += 6) {
        px(ctx, bx, y + 4, 3, 36, "#cfd8e8");
        px(ctx, bx, y + 4, 1, 36, "#ffffff");
        px(ctx, bx, y + 4, 3, 4, "#e3641e");
      }
      px(ctx, x + 102, y + 6, 15, 34, "#242936");
      for (let my = y + 8; my <= y + 36; my += 6) {
        px(ctx, x + 103, my, 13, 4, "#59b8f5");
        px(ctx, x + 104, my, 11, 2, "#aae0ff");
      }
    },
  };



  /* ==================== PERM ROOM HELPERS ==================== */
    // Safe local plank floor wrapper that ALWAYS supplies all 6 keys expected by PixelKit.plankFloor
  function drawPlanks(ctx, x, y, w, h, pal) {
    const safe = {
      out: pal.out || "#4a3829",
      dark: pal.dark || "#87725d",
      mid: pal.mid || "#bda991",
      light: pal.light || "#cfc0aa",
      hi: pal.hi || "#e0d4c2",
      nail: pal.nail || "#6e5a47",
    };
    const PK = window.PixelKit;
    if (PK && PK.plankFloor) {
      PK.plankFloor(ctx, x, y, w, h, safe, 2);
      return;
    }
    px(ctx, x, y, w, h, safe.mid);
    const rh = 12;
    for (let ry = 0; ry < h; ry += rh) {
      const row = Math.floor(ry / rh);
      px(ctx, x, y + ry, w, rh - 2, row % 3 === 1 ? safe.light : safe.mid);
      px(ctx, x, y + ry, w, 2, safe.hi);
      px(ctx, x, y + ry + rh - 2, w, 2, safe.dark);
    }
  }


  function drawAshlar(ctx, x, y, w, h, tones, hi, sh, mortar) {
    drawAshlarStoneBlocks(ctx, x, y, w, h, { tones, hi, sh, mortar, rowH: 12, colW: 24 });
  }

  function drawRoomShell(ctx, room, wallH, borderCol, trimCol, doorX, doorW) {
    px(ctx, 0, 0, 32, room.h, borderCol);
    px(ctx, room.w - 32, 0, 32, room.h, borderCol);
    const dw = doorW || 92;
    const dl = (doorX || room.w / 2) - dw / 2;
    const dr = dl + dw;
    px(ctx, 0, room.h - 32, dl, 32, borderCol);
    px(ctx, dr, room.h - 32, room.w - dr, 32, borderCol);
    px(ctx, 28, 0, 4, room.h - 32, trimCol);
    px(ctx, room.w - 32, 0, 4, room.h - 32, trimCol);
    px(ctx, dl, room.h - 28, dw, 22, "#452d1f");
    px(ctx, dl + 6, room.h - 26, dw - 12, 16, "#b88a58");
    px(ctx, dl + 8, room.h - 24, dw - 16, 4, "#d9ad78");
    px(ctx, 32, wallH, room.w - 64, 6, "rgba(24,16,20,0.22)");
    px(ctx, 32, wallH + 6, room.w - 64, 4, "rgba(24,16,20,0.10)");
  }

  function drawWindowLight(ctx, x, y, paneW, rows) {
    windowLightOnFloor(ctx, x, y, paneW, rows, 0.7, false);
  }


  let magnitStaticCanvas = null;

  function buildMagnitStaticLayer(room) {
    const PK = window.PixelKit;
    const c = document.createElement("canvas");
    c.width = room.w;
    c.height = room.h;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    // 1. Светлая глянцевая плитка пола магазина с мягкими бликами
    if (PK) {
      PK.tileFloor(ctx, 36, 124, room.w - 72, room.h - 160, {
        tileSize: 16,
        c1: "#ece7dc",
        c2: "#e2dcd0",
        grout: "#c2baa9",
        hi: "#f8f5ec",
      }, 2);
    } else {
      px(ctx, 36, 124, room.w - 72, room.h - 160, "#e6e1d6");
    }

    windowLightOnFloor(ctx, 398, room.h-40, 42, 17, -.85, true);
    // 2. Северная стена: тёплый кремовый тон + объёмный красно-сланцевый фриз «Магнит»!
    px(ctx, 36, 0, room.w - 72, 24, "#292124");
    px(ctx, 36, 24, room.w - 72, 100, "#f3efe6");
    for (let wx = 56; wx < room.w - 48; wx += 36) {
      px(ctx, wx, 62, 2, 56, "rgba(175, 165, 150, 0.16)");
    }
    // Фирменный фриз с объёмной подложкой под вывеску «Магнит» (по центру 900px!)
    px(ctx, 36, 24, room.w - 72, 10, "#242026");
    px(ctx, 36, 34, room.w - 72, 26, "#c91e28");
    px(ctx, 36, 34, room.w - 72, 4, "#eb4450");
    px(ctx, 36, 56, room.w - 72, 4, "#8a1219");
    px(ctx, 356, 36, 188, 22, "#a61620");
    px(ctx, 358, 37, 184, 2, "#ff7580");
    // Акционные плакаты на стене справа у кассы
    [618, 818].forEach((ax, idx) => {
      px(ctx, ax, 68, 26, 34, "#3b2316");
      px(ctx, ax + 2, 70, 22, 30, idx === 0 ? "#ffe375" : "#fff5eb");
      px(ctx, ax + 4, 73, 18, 8, "#d4222c");
      px(ctx, ax + 5, 85, 14, 3, "#3b2316");
      px(ctx, ax + 5, 91, 10, 3, "#d4222c");
    });
    px(ctx, 36, 118, room.w - 72, 6, "#423a3d");

    // 3. Трёхстворчатый стеклянный холодильник с холодной ГАЗЯВОЙ (x: 64..262, y: 62..150)
    px(ctx, 66, 145, 196, 10, "rgba(30, 22, 38, 0.25)");
    px(ctx, 63, 61, 198, 89, "#242936");
    px(ctx, 65, 63, 194, 8, "#3c4457");
    px(ctx, 68, 65, 36, 4, "#5ce08e");
    px(ctx, 67, 71, 190, 76, "#dce6f2");
    px(ctx, 72, 74, 180, 68, "#7ab6de");
    px(ctx, 72, 74, 180, 7, "#d6f2ff");
    px(ctx, 76, 76, 46, 64, "#abdbf7");

    const bottleStyles = [
      { body: "#3b181c", label: "#e62e3a", cap: "#e62e3a", hi: "#ff8c94", can: false },
      { body: "#1f6e2c", label: "#6bd42a", cap: "#ffe066", hi: "#c7ff8c", can: false },
      { body: "#d96b14", label: "#ff9f1c", cap: "#2566ab", hi: "#ffe09e", can: false },
      { body: "#1d4e9e", label: "#4da3ff", cap: "#dce6f5", hi: "#b8dcff", can: true },
      { body: "#6b2894", label: "#b366ff", cap: "#ffffff", hi: "#e6c7ff", can: false },
      { body: "#26857a", label: "#4ce0cf", cap: "#ffffff", hi: "#c4fff7", can: true },
    ];
    [82, 103, 124].forEach((py, row) => {
      px(ctx, 72, py + 15, 180, 3, "#495469");
      px(ctx, 72, py + 15, 180, 1, "#cfd9eb");
      for (let i = 0; i < 11; i++) {
        if (i === 3 || i === 7) continue;
        const bx = 78 + i * 16;
        const st = bottleStyles[(i + row * 2) % bottleStyles.length];
        if (st.can) {
          px(ctx, bx, py + 3, 9, 12, "#1f2430");
          px(ctx, bx + 1, py + 4, 7, 10, st.body);
          px(ctx, bx + 1, py + 7, 7, 4, st.label);
          px(ctx, bx + 1, py + 3, 7, 2, st.cap);
          px(ctx, bx + 2, py + 5, 2, 8, st.hi);
        } else {
          px(ctx, bx + 2, py - 1, 5, 4, "#1f2430");
          px(ctx, bx, py + 2, 9, 13, "#1f2430");
          px(ctx, bx + 1, py + 3, 7, 11, st.body);
          px(ctx, bx + 1, py + 6, 7, 5, st.label);
          px(ctx, bx + 3, py, 3, 2, st.cap);
          px(ctx, bx + 2, py + 3, 2, 9, st.hi);
        }
      }
    });
    [128, 188].forEach((mx) => {
      px(ctx, mx, 71, 6, 76, "#3c4354");
      px(ctx, mx + 2, 71, 2, 76, "#aebad1");
    });
    [121, 181, 243].forEach((hx) => {
      px(ctx, hx, 100, 3, 18, "#282e3d");
      px(ctx, hx + 1, 101, 2, 16, "#eef5ff");
    });

    // 4. Широкий задний дубово-ореховый стеллаж Stardew с товарами и ценниками (x: 294..596, y: 66..146)
    px(ctx, 294, 65, 302, 82, "#331e12");
    px(ctx, 297, 68, 296, 76, "#5e3a22");
    px(ctx, 297, 68, 296, 4, "#9c663f");
    [76, 98, 120].forEach((sy, r) => {
      px(ctx, 297, sy + 14, 296, 5, "#3d2314");
      px(ctx, 299, sy + 15, 292, 2, "#8f5b36");
      for (let px0 = 305; px0 < 582; px0 += 22) {
        px(ctx, px0 + 1, sy + 15, 12, 5, "#cc1e28");
        px(ctx, px0 + 2, sy + 16, 10, 3, "#ffe36e");
        const cArr = [
          ["#e69b1e", "#ffe082"],
          ["#cf2d2d", "#ff9999"],
          ["#3b8ce0", "#b8e2ff"],
          ["#59ad3e", "#c4f59d"],
          ["#e0527a", "#ffc2d4"],
        ];
        const [cBase, cHi] = cArr[(px0 + r) % cArr.length];
        px(ctx, px0 - 1, sy, 15, 15, "#2b1910");
        px(ctx, px0, sy + 1, 13, 13, cBase);
        px(ctx, px0 + 1, sy + 2, 11, 2, cHi);
        px(ctx, px0 + 2, sy + 5, 9, 5, "#fff8eb");
        px(ctx, px0 + 4, sy + 7, 5, 2, cBase);
      }
    });

    // 5. Центральный деревянный остров-гондола с ХРУМКАМИ, чипсами и сухариками (x: 358..568, y: 212..292)
    px(ctx, 361, 286, 208, 12, "rgba(32, 22, 34, 0.24)");
    px(ctx, 358, 212, 210, 80, "#331e12");
    px(ctx, 361, 215, 204, 74, "#6e4428");
    px(ctx, 361, 215, 204, 10, "#a86e43");
    px(ctx, 363, 216, 200, 3, "#d69c6b");
    px(ctx, 378, 220, 44, 2, "#87532d");
    px(ctx, 476, 220, 52, 2, "#87532d");
    px(ctx, 361, 250, 204, 4, "#452817");
    px(ctx, 363, 251, 200, 2, "#9c653d");

    const snackPals = [
      ["#f2a21d", "#ffd875"],
      ["#e04e1d", "#ff9d6e"],
      ["#d92b3a", "#ff8c99"],
      ["#349e1c", "#96eb6c"],
      ["#2f82e0", "#9ed0ff"],
      ["#e6b822", "#fff099"],
    ];
    [226, 256].forEach((ry, row) => {
      for (let i = 0; i < 10; i++) {
        const sx = 370 + i * 19;
        const [sBase, sHi] = snackPals[(i + row * 2) % snackPals.length];
        px(ctx, sx - 1, ry - 1, 16, 22, "#2b1910");
        px(ctx, sx + 1, ry, 12, 1, "#dce3ed");
        px(ctx, sx, ry + 1, 14, 18, sBase);
        px(ctx, sx + 1, ry + 2, 4, 16, sHi);
        px(ctx, sx + 2, ry + 6, 10, 6, "#fff7d6");
        px(ctx, sx + 4, ry + 8, 6, 2, "#cc1e28");
        px(ctx, sx + 1, ry + 19, 12, 1, "#b8c2d1");
        px(ctx, sx + 2, ry + 21, 10, 4, "#cc1e28");
        px(ctx, sx + 3, ry + 22, 8, 2, "#ffe680");
      }
    });

    // Левый деревянный стеллаж-декор (x: 76..250, y: 242..314) + паллет с акционными соками слева у входа!
    px(ctx, 79, 308, 172, 10, "rgba(32, 22, 34, 0.22)");
    px(ctx, 76, 242, 174, 72, "#331e12");
    px(ctx, 79, 245, 168, 66, "#6e4428");
    px(ctx, 79, 245, 168, 9, "#a86e43");
    px(ctx, 81, 246, 164, 3, "#d69c6b");
    px(ctx, 79, 277, 168, 4, "#452817");
    for (let i = 0; i < 8; i++) {
      const sx = 87 + i * 19;
      const c1 = i % 2 === 0 ? ["#3982db", "#9ecaff"] : ["#eb9b1c", "#ffd678"];
      const c2 = i % 2 === 1 ? ["#d92e3c", "#ff949e"] : ["#3da66e", "#9cf0be"];
      px(ctx, sx, 255, 14, 19, "#2b1910");
      px(ctx, sx + 1, 256, 12, 17, c1[0]);
      px(ctx, sx + 2, 257, 3, 15, c1[1]);
      px(ctx, sx + 3, 261, 8, 5, "#fff8eb");
      px(ctx, sx + 2, 275, 10, 4, "#cc1e28");
      px(ctx, sx + 3, 276, 8, 2, "#ffe680");

      px(ctx, sx, 284, 14, 19, "#2b1910");
      px(ctx, sx + 1, 285, 12, 17, c2[0]);
      px(ctx, sx + 2, 286, 3, 15, c2[1]);
      px(ctx, sx + 3, 290, 8, 5, "#fff8eb");
    }
    // Акционная стойка с корзинками у левого нижнего угла (x: 76..160, y: 344..394)
    px(ctx, 78, 390, 84, 8, "rgba(32, 22, 34, 0.22)");
    px(ctx, 76, 344, 84, 48, "#331e12");
    px(ctx, 79, 347, 78, 42, "#c91e28");
    px(ctx, 81, 349, 74, 16, "#ffe36e");
    [86, 104, 122, 140].forEach((bx, bi) => {
      px(ctx, bx, 351, 12, 12, bi % 2 === 0 ? "#e85925" : "#3a8ee6");
      px(ctx, bx + 2, 353, 8, 4, "#fff8eb");
    });
    px(ctx, 82, 369, 72, 16, "#a61620");

    // 6. Г-образная кассовая стойка «Магнит» справа (x: 684..846, y: 126..244)
    px(ctx, 684, 239, 164, 11, "rgba(32, 20, 30, 0.26)");
    px(ctx, 684, 126, 162, 118, "#2b171a");
    px(ctx, 687, 129, 156, 112, "#c91e28");
    // У Г-образной стойки внутри рабочий пол, а не красная столешница под ногами.
    if (PK) {
      PK.tileFloor(ctx, 726, 130, 116, 74, { c1: "#e0d8c9", c2: "#d0c6b6", grout: "#a89f91", hi: "#efe7d9" }, 2);
    } else {
      px(ctx, 726, 130, 116, 74, "#d0c6b6");
    }
    px(ctx, 687, 129, 38, 109, "#f5f1e8");
    px(ctx, 687, 204, 156, 34, "#f5f1e8");
    px(ctx, 689, 131, 34, 3, "#ffffff");
    px(ctx, 689, 206, 152, 3, "#ffffff");
    px(ctx, 687, 235, 156, 4, "#a66c42");
    px(ctx, 692, 136, 26, 36, "#2c313d");
    px(ctx, 694, 138, 22, 32, "#3d4454");
    px(ctx, 695, 152, 20, 3, "#ffd84d");
    px(ctx, 693, 176, 26, 22, "#222734");
    px(ctx, 696, 179, 20, 12, "#59b8f5");
    px(ctx, 698, 181, 8, 4, "#dbf2ff");
    px(ctx, 688, 192, 8, 9, "#2d3345");
    px(ctx, 689, 193, 6, 4, "#5ce08e");
    for (let bx = 696; bx <= 776; bx += 16) {
      px(ctx, bx, 222, 12, 9, "#331e12");
      px(ctx, bx + 1, 223, 10, 7, ((bx - 696) / 16) % 2 === 0 ? "#f2a21d" : "#5296eb");
    }
    px(ctx, 798, 211, 26, 18, "#2b171a");
    px(ctx, 799, 212, 24, 16, "#ffffff");
    px(ctx, 804, 216, 14, 7, "#cc1e28");
    px(ctx, 807, 218, 8, 3, "#ffffff");

    // Холодильный ларь с мороженым в правом нижнем углу (x: 716..846, y: 314..380)
    px(ctx, 718, 376, 128, 9, "rgba(32, 22, 34, 0.24)");
    px(ctx, 716, 314, 130, 66, "#262b38");
    px(ctx, 719, 317, 124, 34, "#b8e2f8");
    px(ctx, 721, 319, 120, 12, "#e0f5ff");
    [728, 756, 784, 812].forEach((ix, idx) => {
      px(ctx, ix, 326, 20, 18, "#262b38");
      px(ctx, ix + 2, 328, 16, 14, ["#ff94b2", "#fff5cc", "#94e8b4", "#a8d8ff"][idx]);
      px(ctx, ix + 4, 330, 6, 4, "#ffffff");
    });
    px(ctx, 719, 353, 124, 24, "#f2ede4");
    px(ctx, 719, 360, 124, 10, "#c91e28");

    // 7. Наружные стены в 3D-срезе Stardew и стеклянная дверь выхода строго по центру (390..510)
    px(ctx, 0, 0, 36, room.h, "#241d21");
    px(ctx, room.w - 36, 0, 36, room.h, "#241d21");
    px(ctx, 0, room.h - 36, 390, 36, "#241d21");
    px(ctx, 510, room.h - 36, room.w - 510, 36, "#241d21");
    px(ctx, 5, 5, 26, room.h - 10, "#33292f");
    px(ctx, room.w - 31, 5, 26, room.h - 10, "#33292f");
    px(ctx, 31, 0, 5, room.h - 36, "#54484f");
    px(ctx, room.w - 36, 0, 5, room.h - 36, "#54484f");
    px(ctx, 0, room.h - 36, 390, 4, "#54484f");
    px(ctx, 510, room.h - 36, room.w - 510, 4, "#54484f");

    px(ctx, 390, room.h - 36, 120, 36, "#241d21");
    px(ctx, 396, room.h - 32, 52, 26, "#e8edf5");
    px(ctx, 452, room.h - 32, 52, 26, "#e8edf5");
    px(ctx, 402, room.h - 28, 40, 18, "#88c6f0");
    px(ctx, 458, room.h - 28, 40, 18, "#88c6f0");
    px(ctx, 405, room.h - 26, 12, 14, "#c4e8ff");
    px(ctx, 461, room.h - 26, 12, 14, "#c4e8ff");
    if (PK) {
      PK.carpet(ctx, 404, room.h - 72, 92, 32, { base: "#a31d26", border: "#f5eee6", out: "#471015" }, 2);
    }

    px(ctx, 36, 124, room.w - 72, 6, "rgba(32, 20, 34, 0.22)");
    px(ctx, 36, 130, room.w - 72, 4, "rgba(32, 20, 34, 0.09)");

    return c;
  }



  const MAGNIT_ROOM = {
    id: "magnit",
    title: "МАГНИТ · ПЕРМЬ",
    w: 900,
    h: 460,
    spawnX: 450,
    spawnY: 368,
    floorColor: "#e6e1d6",
    bgColor: "#1e181b",
    labels: [
      { x: 450, y: 47, text: "МАГНИТ", color: "#fff8e8", size: 12, outline: "#630b11" },
      { x: 463, y: 204, text: "ЧИПСЫ И СНЕКИ", color: "#ffe36e", size: 12, outline: "#3b2316" },
      { x: 162, y: 58, text: "НАПИТКИ", color: "#d6f2ff", size: 12, outline: "#1a2840" },
      { x: 766, y: 244, text: "КАССА", color: "#fff5e0", size: 12, outline: "#630b11" },
      { x: 450, y: 416, text: "▼ ВЫХОД", color: "#fff5e0", size: 12, outline: "#591318" },
    ],
    colliders: [
      { x: 0, y: 0, w: 900, h: 124 },
      { x: 0, y: 0, w: 36, h: 460 },
      { x: 864, y: 0, w: 36, h: 460 },
      { x: 0, y: 424, w: 390, h: 36 },
      { x: 510, y: 424, w: 390, h: 36 },
      { x: 63, y: 61, w: 198, h: 89 },
      { x: 294, y: 65, w: 302, h: 82 },
      { x: 358, y: 212, w: 210, h: 80 },
      { x: 76, y: 242, w: 174, h: 72 },
      { x: 76, y: 344, w: 84, h: 48 },
      { x: 684, y: 126, w: 38, h: 118 },
      { x: 684, y: 204, w: 162, h: 40 },
      { x: 716, y: 314, w: 130, h: 66 },
    ],
    interactables: [
      { id: "mag_exit", kind: "exit", x: 450, y: 404, radius: 54, badge: "ВЫХОД", title: "Выйти из «Магнита»", actionText: "ВЫЙТИ" },
      { id: "mag_snacks", kind: "ritual_pickup", itemId: "magnit_snacks", shortLabel: "ВКУСНЯШКИ", x: 463, y: 308, radius: 74, badge: "МАГНИТ · ШАГ 1", title: "Взять чипсы и напитки для катки в «АРЕНЕ 24/7»", actionText: "ВЗЯТЬ" },
      { id: "mag_twix_food", kind: "flavor", shortLabel: "КОРМ ТВИКС", x: 162, y: 176, radius: 66, badge: "ПОЛКА ДЛЯ ТВИКС", title: "Взять влажный корм любимой кошке", text: "Денис: «Берём побольше влажного корма для нашей хозяйки Твикс!»", actionText: "ВЗЯТЬ" },
      { id: "mag_calendar", kind: "calendar", shortLabel: "ОКТЯБРЬ", x: 766, y: 274, monthIdx: 9, radius: 66, badge: "КАССА", title: "Открыть воспоминания октября", actionText: "ОТКРЫТЬ" },
    ],
    drawBackground(ctx, t, player) {
      if (!magnitStaticCanvas) magnitStaticCanvas = buildMagnitStaticLayer(this);
      px(ctx, -320, -320, this.w + 640, this.h + 640, this.bgColor);
      ctx.drawImage(magnitStaticCanvas, 0, 0);
      const gl = 76 + Math.round(((t * 34) % 162) / 2) * 2;
      for (let sy = 0; sy < 66; sy += 6) {
        const bx = gl - Math.floor(sy * 0.25);
        if (bx >= 72 && bx <= 242) px(ctx, bx, 75 + sy, 8, 6, "rgba(255,255,255,0.24)");
      }
      drawCounterNpc(ctx, "counter_cashier", 768, 220, 204, player);
    },
    drawOverlay(ctx, t) {
      const p = 0.92 + 0.08 * Math.sin(t * 2.1);
      pixelLightPool(ctx, 210, 198, 72, 38, "255,248,224", 0.09 * p);
      pixelLightPool(ctx, 463, 198, 86, 40, "255,248,224", 0.09 * p);
      pixelLightPool(ctx, 710, 278, 68, 36, "255,248,224", 0.08 * p);
    },
  };


  const stillAir = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  function steam(ctx, x, y, t) {
    if (stillAir?.matches) t = 1;
    ctx.save();
    for (let i = 0; i < 9; i++) {
      const u = (i / 9 + t * 0.53) % 1;
      ctx.globalAlpha = 0.62 * (1 - u);
      const drift = Math.sin(u * 7 - t * 2 + x) * (2 + 5 * u);
      px(ctx, x + Math.round(drift), y - Math.round(30 * u), 2 + Math.floor(u * 4), 4, "#fff5db");
    }
    ctx.restore();
  }

  // Small pools of light, with dust or petals moving through the beam.
  function pendant(ctx, x, y, t, petals = false) {
    if (stillAir?.matches) t = 0;
    px(ctx, x - 1, 0, 3, y, "#503035");
    for (let i = 0; i < 9; i++) {
      px(ctx, x - 9 - i, y + 2 * i, 18 + i * 2, 2, "#73392e");
      px(ctx, x - 7 - i, y + 2 * i, 12 + i * 2, 2, "#d16d42");
      px(ctx, x - 5 - i, y + 2 * i, 4, 2, "#ffb360");
    }
    px(ctx, x - 18, y + 16, 36, 4, "#633030");
    px(ctx, x - 15, y + 18, 30, 3, "#ffce67");
    px(ctx, x - 5, y + 21, 10, 4, "#fff6b8");
    pixelLightPool(ctx, x, y + 24, 50, 37, "255, 190, 83", 0.32);
    for (let i = 0; i < 14; i++) {
      px(ctx, x - 13 - i * 3, y + 25 + i * 8, 26 + i * 6, 8, "rgba(255,221,125,0.12)");
    }
    pixelLightPool(ctx, x, y + 136, 68, 21, "255, 209, 98", 0.23);
    ctx.save();
    for (let i = 0; i < 9; i++) {
      const u = (t * (0.13 + i * 0.009) + i * 0.618) % 1;
      const dx = Math.round(Math.sin(x + t + i * 9) * (12 + 30 * u));
      ctx.globalAlpha = Math.sin(Math.PI * u) * 0.84;
      px(ctx, x + dx, y + 26 + Math.round(u * 108), petals ? 5 : 2, 3, petals ? "#fa81a4" : "#fffbd0");
    }
    ctx.restore();
  }

  let chudoBakeryCanvas = null;

  function drawPavilionShell(ctx, room, opts) {
    const PK = window.PixelKit;
    const o = opts || {};
    if (PK) {
      if (o.floor === "tile") {
        PK.tileFloor(ctx, 32, 122, room.w - 64, room.h - 154, {
          c1: "#efe5d4", c2: "#dfc9ad", grout: "#bfa487", tileSize: 12, ...o.floorPal,
        }, 2);
      } else {
        PK.plankFloor(ctx, 32, 122, room.w - 64, room.h - 154, o.floorPal || PK.PAL.wood.oak, 2);
      }
      PK.brickWall(ctx, 32, 18, room.w - 64, 104, o.wallPal || PK.PAL.wall.terraBrick, 2);
    } else {
      px(ctx, 32, 122, room.w - 64, room.h - 154, o.floorFallback || "#b88454");
      px(ctx, 32, 18, room.w - 64, 104, o.wallFallback || "#8f4b34");
    }
    // Деревянный плинтус и потолочная балка
    px(ctx, 32, 116, room.w - 64, 8, "#3b2314");
    px(ctx, 32, 118, room.w - 64, 3, "#7a4c2e");
    px(ctx, 32, 18, room.w - 64, 8, "#2e1b11");
    px(ctx, 36, 124, room.w - 72, 6, "rgba(26, 16, 24, 0.22)");

    // Два больших солнечных окна на северной стене (симметрично для просторного павильона 880×450!)
    const midX = Math.round(room.w / 2);
    const doorL = midX - 54;
    const doorR = midX + 54;
    [86, room.w - 182].forEach((wx) => {
      px(ctx, wx, 34, 96, 62, "#2e1d14");
      px(ctx, wx + 4, 38, 88, 54, "#8fd0f5");
      px(ctx, wx + 4, 38, 88, 16, "#c7ecff");
      px(ctx, wx + 10, 44, 20, 12, "#ffffff");
      px(ctx, wx + 6, 72, 84, 18, o.windowGreen || "#569e44");
      px(ctx, wx + 14, 66, 26, 12, "#74bf58");
      px(ctx, wx + 46, 38, 4, 54, "#f2eadc");
      px(ctx, wx + 4, 64, 88, 4, "#f2eadc");
      px(ctx, wx - 4, 94, 104, 6, "#6e4427");
      px(ctx, wx - 2, 95, 100, 2, "#a86f46");
      cafeCurtains(ctx, wx, ...o.curtain);
      windowLightOnFloor(ctx, wx+4, 130, 39, 18, .8);
    });

    // Внешние стены в срезе Stardew + стеклянная дверь выхода строго по центру
    px(ctx, 0, 0, 32, room.h, "#221a1d");
    px(ctx, room.w - 32, 0, 32, room.h, "#221a1d");
    px(ctx, 0, room.h - 32, doorL, 32, "#221a1d");
    px(ctx, doorR, room.h - 32, room.w - doorR, 32, "#221a1d");
    px(ctx, 28, 0, 4, room.h - 32, "#4f4045");
    px(ctx, room.w - 32, 0, 4, room.h - 32, "#4f4045");
    px(ctx, doorL, room.h - 32, 108, 32, "#221a1d");
    px(ctx, doorL + 6, room.h - 28, 46, 22, "#e8edf5");
    px(ctx, doorL + 56, room.h - 28, 46, 22, "#e8edf5");
    px(ctx, doorL + 10, room.h - 25, 38, 15, "#88c6f0");
    px(ctx, doorL + 60, room.h - 25, 38, 15, "#88c6f0");
    if (PK) {
      PK.carpet(ctx, midX - 44, room.h - 66, 88, 30, o.matPal || { base: "#8c3b2b", border: "#f2e7d5", out: "#3b1812" }, 2);
    }
  }

  const COUNTER_UNIFORMS = {
    counter_barista: { garment: "#315643", edge: "#82a084" },
    counter_baker: { hat: true, garment: "#d9c6a9", edge: "#f4e3c2" },
    counter_florist: { garment: "#3d6557", edge: "#e1a1b4" },
    counter_cashier: { garment: "#8c3441", edge: "#ffe2aa" },
  };

  function drawCounterNpc(ctx, preset, x, footY, counterY, player) {
    const S = window.PixelSprites;
    if (!S?.drawNpcCharacter) return;
    const outfit = COUNTER_UNIFORMS[preset];
    const distance = player && Math.hypot(player.x - x, player.y - counterY);
    const dx = player ? player.x - x : 0;
    const dir = distance < 145 && player && Math.abs(dx) > 44 ? (dx < 0 ? "left" : "right") : "down";
    const anchorX = Math.round(x / 2) * 2;
    const anchorY = Math.round(footY / 2) * 2;
    if (window.__mdReportActor) {
      window.__mdReportActor("cashier", anchorX, anchorY, 64, false);
      window.__mdReportActor(preset, anchorX, anchorY, 64, false);
    }
    ctx.save();
    // NPC находится за передней полкой: только проекция выше физической кромки.
    ctx.beginPath();
    ctx.rect(anchorX - 36, anchorY - 76, 72, counterY - anchorY + 76);
    ctx.clip();
    S.drawNpcCharacter(ctx, preset, anchorX, anchorY, 2, 0, "summer", dir, { noShadow: true });
    if (dir === "down") {
      // Шов фартука / бейдж, общий масштаб с пикселями базового атласа.
      const bibY = anchorY - 28;
      px(ctx, anchorX - 6, bibY, 12, 4, outfit.garment);
      px(ctx, anchorX + 2, bibY, 4, 2, outfit.edge);
    }
    if (outfit.hat) {
      // Высота верхней линии волос спорт-атласа: (3 - 31)×2 = -56.
      // Кромка колпака заходит на неё намеренно, иначе колпак висит отдельно.
      const y = anchorY - 56;
      const hx = anchorX + (dir === "left" ? -2 : dir === "right" ? 2 : 0);
      px(ctx, hx - 10, y - 6, 20, 10, "#584745");
      px(ctx, hx - 8, y - 6, 16, 8, "#f9efdd");
      px(ctx, hx - 6, y - 10, 12, 5, "#fffaf2");
      px(ctx, hx - 8, y + 1, 16, 2, "#ddd5c9");
    }
    ctx.restore();
  }

  function buildBakeryShopStatic(room) {
    const c = document.createElement("canvas");
    c.width = room.w;
    c.height = room.h;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    drawPavilionShell(ctx, room, {
      floor: "tile",
      curtain: ["#b68251","#e3b872","#f6d69d"],
      floorPal: { c1: "#ead8bc", c2: "#e0cbaa", grout: "#bfa78a", hi: "#f0e2ce" },
    });

    // Настоящая кирпичная хлебная печь с арочным сводом и тёплыми углями (78..224, 62..196)
    px(ctx, 78, 190, 148, 10, "rgba(28, 16, 14, 0.25)");
    px(ctx, 78, 62, 146, 132, "#381c12");
    px(ctx, 82, 66, 138, 124, "#b55435");
    for (let by = 74; by < 186; by += 12) {
      px(ctx, 82, by, 138, 2, "#873820");
    }
    px(ctx, 110, 114, 82, 54, "#241a1a");
    px(ctx, 116, 120, 70, 42, "#6e2214");
    px(ctx, 122, 130, 58, 28, "#e86a1c");
    px(ctx, 130, 138, 42, 16, "#ffcf4d");
    px(ctx, 124, 150, 20, 9, "#c97422");
    px(ctx, 152, 150, 20, 9, "#c97422");

    // Мешки с мукой и плетёная корзина со свежими багетами слева внизу (68..160, 300..364)
    drawRoomShadow(ctx, 98, 362, 26, 6);
    drawRoomShadow(ctx, 140, 362, 20, 5);
    [76, 102].forEach((sx, si) => {
      px(ctx, sx, 320 + si * 4, 24, 38 - si * 4, "#4a3828");
      px(ctx, sx + 2, 324 + si * 4, 20, 32 - si * 4, "#f0e3c8");
      px(ctx, sx + 4, 326 + si * 4, 8, 24 - si * 4, "#fff8eb");
      px(ctx, sx + 6, 316 + si * 4, 12, 6, "#c2925b");
    });
    px(ctx, 130, 328, 28, 32, "#4a2c16");
    px(ctx, 132, 330, 24, 28, "#a66d3c");
    [135, 143, 150].forEach((bx) => {
      px(ctx, bx, 308, 6, 24, "#593012");
      px(ctx, bx + 1, 309, 4, 22, "#e09234");
      px(ctx, bx + 2, 311, 2, 12, "#ffcf70");
    });

    // Высокие дубовые стеллажи со свежим хлебом и багетами на северной стене (268..568, 34..122)
    px(ctx, 268, 34, 300, 88, "#382112");
    px(ctx, 272, 38, 292, 80, "#6b4226");
    [58, 82, 106].forEach((sy) => {
      px(ctx, 272, sy, 292, 4, "#3d2313");
      for (let lx = 280; lx < 548; lx += 26) {
        px(ctx, lx, sy - 11, 20, 11, "#4a2810");
        px(ctx, lx + 2, sy - 10, 16, 9, "#d98829");
        px(ctx, lx + 4, sy - 9, 10, 3, "#ffcf70");
      }
    });

    // Широкая стеклянная витрина с круассанами, синнабонами и ягодными пирогами (268..568, 148..214)
    px(ctx, 268, 208, 302, 10, "rgba(28, 18, 20, 0.24)");
    px(ctx, 268, 148, 300, 64, "#362012");
    px(ctx, 272, 152, 222, 34, "#fff2cf");
    px(ctx, 272, 168, 222, 3, "#9c6438");
    for (let cx0 = 280; cx0 < 484; cx0 += 22) {
      px(ctx, cx0, 158, 16, 8, "#d47a1e");
      px(ctx, cx0 + 3, 157, 10, 3, "#ffd97d");
      px(ctx, cx0, 173, 16, 9, "#b85d1e");
      px(ctx, cx0 + 2, 173, 12, 3, "#fff7eb");
    }
    px(ctx, 498, 152, 66, 34, "#d9a977");
    px(ctx, 272, 186, 292, 22, "#8c5630");
    px(ctx, 274, 188, 288, 4, "#c28251");

    drawPottedPlant(ctx, 816, 164, 0, true);
    return c;
  }


  const COFFEE_SEAT_COLLIDERS = [
    { x: 654, y: 226, w: 138, h: 26 },
    { x: 695, y: 260, w: 56, h: 34 },
    { x: 654, y: 296, w: 138, h: 24 },
  ];
  const BAKERY_SEAT_COLLIDERS = [
    { x: 662, y: 230, w: 136, h: 24 },
    { x: 684, y: 254, w: 92, h: 44 },
    { x: 662, y: 300, w: 136, h: 24 },
  ];
  const FLOWER_SEAT_COLLIDERS = [
    { x: 662, y: 284, w: 12, h: 16 },
    { x: 774, y: 284, w: 12, h: 16 },
    { x: 678, y: 244, w: 92, h: 42 },
  ];

  function drawCafeBooth(ctx, x, y, w, front, pal) {
    drawRoomShadow(ctx, x + w / 2, y + 23, w / 2 - 4, 4, 3);
    px(ctx, x + 7, y + 18, 7, 7, "#3b221a");
    px(ctx, x + w - 14, y + 18, 7, 7, "#3b221a");
    px(ctx, x, y, w, 22, pal.out);
    px(ctx, x + 4, y + 3, w - 8, 15, pal.base);
    px(ctx, x + 4, y + (front ? 13 : 3), w - 8, 4, pal.light);
    for (let dx = 13; dx < w - 8; dx += 19) {
      px(ctx, x + dx, y + 7, 2, 5, pal.out);
    }
    px(ctx, x + 4, y + 18, w - 8, 2, pal.dark);
    if (!front) {
      // Folded woven throw over the backrest, with a bound edge and fringe.
      const lx = x + w - 42;
      px(ctx,lx,y-2,28,5,pal.dark); px(ctx,lx+2,y,25,11,pal.throw);
      px(ctx,lx+4,y+2,21,2,pal.stitch); px(ctx,lx+5,y+7,19,2,pal.stitch);
      for (let i=0;i<5;i++) px(ctx,lx+3+i*5,y+11,2,3,pal.stitch);
    }
  }

  const COFFEE_BOOTH_PAL = { out: "#3b1f1a", base: "#963744", light: "#bc515d", dark: "#652c38", throw: "#74877d", stitch: "#ddc59f" };
  const BAKERY_BOOTH_PAL = { out: "#3b2214", base: "#a65d34", light: "#c38452", dark: "#744322", throw: "#a25856", stitch: "#f0d7b1" };

  function coffeeSeatDepth(t) {
    return [
      { y: 250, draw: (ctx) => drawCafeBooth(ctx, 654, 226, 138, false, COFFEE_BOOTH_PAL) },
      { y: 297, draw: (ctx) => {
        drawRoomShadow(ctx, 723, 294, 28, 5, 3);
        px(ctx, 719, 276, 8, 17, "#58341e");
        px(ctx, 713, 290, 20, 5, "#4b2b1b");
        pixelDisc(ctx, 723, 274, 34, 20, "#3b2213", 2);
        pixelDisc(ctx, 723, 272, 30, 17, "#b57948", 2);
        pixelDisc(ctx, 723, 270, 24, 13, "#d49862", 2);
        px(ctx, 720, 260, 6, 10, "#fff5e4");
        px(ctx, 722, 256, 2, 4, "#ffbe42");
        px(ctx, 721, 254 + (!stillAir?.matches && Math.sin(t * 4) > 0 ? -1 : 0), 4, 4, "#ffe875");
        // Mismatched ceramic cups for two, rather than a lone candle.
        for (let n=0;n<2;n++) {
          const cx = n ? 733 : 705, cy = n ? 268 : 270;
          px(ctx,cx-3,cy+4,15,3,"#f0d9ae");
          px(ctx,cx+7,cy,4,4,"#735954");
          px(ctx,cx,cy-2,8,7,n ? "#738e80" : "#b66e61");
          px(ctx,cx+1,cy-2,6,2,"#f3d9b4"); px(ctx,cx+2,cy-1,4,2,"#714c38");
        }
      } },
      { y: 320, draw: (ctx) => drawCafeBooth(ctx, 654, 296, 138, true, COFFEE_BOOTH_PAL) },
    ];
  }

  function bakerySeatDepth() {
    return [
      { y: 254, draw: (ctx) => drawCafeBooth(ctx, 662, 230, 136, false, BAKERY_BOOTH_PAL) },
      { y: 298, draw: (ctx) => {
        drawRoomShadow(ctx, 730, 297, 43, 4, 3);
        px(ctx, 691, 285, 6, 15, "#59341e");
        px(ctx, 763, 285, 6, 15, "#59341e");
        px(ctx, 684, 254, 92, 44, "#3b2014");
        px(ctx, 688, 258, 84, 36, "#fff5e8");
        for (let gx = 692; gx < 768; gx += 12) {
          px(ctx, gx, 258, 6, 36, "#f3c3ac");
        }
        px(ctx, 688, 277, 84, 4, "rgba(186, 98, 79, 0.19)");
        pixelDisc(ctx, 716, 272, 8, 7, "#b55342", 2);
        pixelDisc(ctx, 744, 274, 10, 6, "#ffffff", 2);
        px(ctx, 738, 271, 12, 6, "#ba6933"); px(ctx, 740, 269, 8, 6, "#e29c48");
        px(ctx, 742, 268, 3, 5, "#f5c678"); px(ctx, 747, 270, 2, 4, "#f4bc68");
        px(ctx, 737, 274, 3, 4, "#cb803f"); px(ctx, 749, 274, 3, 3, "#cb803f");
      } },
      { y: 324, draw: (ctx) => drawCafeBooth(ctx, 662, 300, 136, true, BAKERY_BOOTH_PAL) },
    ];
  }



  const CHUDO_ROOM = {
    id: "bakery_chudo",
    title: "ПЕКАРНЯ «ЧУДО»",
    w: 880,
    h: 450,
    spawnX: 440,
    spawnY: 362,
    floorColor: "#ebd8be",
    bgColor: "#1f1512",
    labels: [
      { x: 151, y: 56, text: "ПЕЧЬ «ЧУДА»", color: "#ffd980", size: 12, outline: "#3b170c" },
      { x: 418, y: 142, text: "БУЛОЧКИ И ЗАПЕКАНКА", color: "#fff2c2", size: 12, outline: "#3d2010" },
      { x: 440, y: 402, text: "▼ ВЫХОД", color: "#fff5e0", size: 12, outline: "#381814" },
    ],
    colliders: [
      { x: 0, y: 0, w: 880, h: 126 },
      { x: 0, y: 0, w: 32, h: 450 },
      { x: 848, y: 0, w: 32, h: 450 },
      { x: 0, y: 418, w: 386, h: 32 },
      { x: 494, y: 418, w: 386, h: 32 },
      { x: 78, y: 120, w: 146, h: 76 },
      { x: 68, y: 304, w: 92, h: 58 },
      { x: 268, y: 148, w: 300, h: 64 },
      ...BAKERY_SEAT_COLLIDERS,
      { x: 802, y: 152, w: 28, h: 32 },
    ],
    interactables: [
      { id: "ch_exit", kind: "exit", x: 440, y: 396, radius: 54, badge: "ВЫХОД", title: "Выйти из пекарни «Чудо»", actionText: "ВЫЙТИ" },
      { id: "ch_buns", kind: "ritual_pickup", itemId: "chudo_buns", shortLabel: "БУЛОЧКИ", x: 418, y: 238, radius: 70, badge: "ПЕКАРНЯ «ЧУДО» · ШАГ 2", title: "Взять булочки с варёной сгущёнкой и запеканку!", actionText: "КУПИТЬ" },
      { id: "ch_oven", kind: "flavor", shortLabel: "У ПЕЧИ", x: 152, y: 224, radius: 66, badge: "ХЛЕБНАЯ ПЕЧЬ", title: "Погреться у жаркой печи и вдохнуть аромат хлеба", text: "Аромат корицы и тёплого теста! После «Чуда» дорога прямо в «АРЕНУ 24/7».", actionText: "ПОГРЕТЬСЯ" },
    ],
    drawBackground(ctx, t, player) {
      if (!chudoBakeryCanvas) chudoBakeryCanvas = buildBakeryShopStatic(this);
      px(ctx, -320, -320, this.w + 640, this.h + 640, this.bgColor);
      ctx.drawImage(chudoBakeryCanvas, 0, 0);
      const fl = Math.sin(t * 11) > 0 ? 2 : 0;
      px(ctx, 134, 134 - fl, 34, 14 + fl, "#ffe066");
      drawCounterNpc(ctx, "counter_baker", 514, 170, 148, player);
      pendant(ctx, 690, 101, t);
      steam(ctx, 319, 147, t);
      steam(ctx, 411, 147, t);
    },
    getDepthObjects: bakerySeatDepth,
    drawOverlay(ctx, t) {
      const p = 0.88 + 0.12 * Math.sin(t * 4.2);
      pixelLightPool(ctx, 152, 184, 82, 48, "255,176,84", 0.16 * p);
      pixelLightPool(ctx, 440, 214, 112, 46, "255,236,186", 0.10);
    },
  };


  /* ==========================================================================
     ROOM 1: apartment (960x560) — Matches photo_3..8
     Warm bright Scandinavian-Perm apartment (ZERO black stripes!)
     ========================================================================== */
  let aptCanvas = null;

  function buildApartmentStatic(room) {
    const PK = window.PixelKit;
    const c = document.createElement("canvas");
    c.width = room.w;
    c.height = room.h;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    // 1. Living / Hallway / Bedroom warm light-oak laminate floor (FIXED palette!)
    drawPlanks(ctx, 32, 118, room.w - 64, room.h - 150, {
      out: "#6e5a46",
      dark: "#9e8970",
      mid: "#cbb89f",
      light: "#dacab4",
      hi: "#e8dccb",
      nail: "#8a755f",
    });

    // Subtle sunlit window patches on living/bedroom floor
    drawWindowLight(ctx, 198, 126, 36, 18);
    drawWindowLight(ctx, 744, 126, 36, 14);

    // 2. Left Kitchen Zone: glossy cream diamond-inset tiles (photo_3 & photo_8!)
    px(ctx, 32, 118, 298, 250, "#c8bfb2");
    for (let tx = 32; tx < 330; tx += 36) {
      for (let ty = 118; ty < 368; ty += 36) {
        px(ctx, tx, ty, 34, 34, (tx + ty) % 72 === 0 ? "#f0eae1" : "#e5ddd2");
        px(ctx, tx + 2, ty + 2, 30, 3, "rgba(255,255,255,0.45)");
        px(ctx, tx + 32, ty + 32, 4, 4, "#857a70"); // subtle muted diamond corner insert
      }
    }
    // Thin brushed aluminum threshold between kitchen tile and living laminate
    px(ctx, 328, 118, 4, 250, "#a89f94");
    px(ctx, 329, 118, 2, 250, "#e8e3dc");

    // 3. Bottom-Right Bathroom tile floor (photo_6!)
    px(ctx, 642, 330, 286, 198, "#bdb09d");
    for (let tx = 642; tx < 928; tx += 28) {
      for (let ty = 330; ty < 528; ty += 28) {
        px(ctx, tx, ty, 26, 26, (tx + ty) % 56 === 0 ? "#dfd6c7" : "#d3c9b7");
        px(ctx, tx + 1, ty + 1, 24, 2, "rgba(255,255,255,0.35)");
      }
    }
    // Cozy round cream bath mat outside shower cabin
    pixelDisc(ctx, 838, 456, 36, 16, "#b8a898", 2);
    pixelDisc(ctx, 838, 455, 32, 13, "#f0ebe1", 2);

    // 4. North Walls: warm beige-cream plaster + baseboard molding
    px(ctx, 32, 16, 608, 102, "#ede5d8");
    px(ctx, 32, 16, 608, 6, "#c4b29c"); // ceiling crown molding
    for (let wx = 64; wx < 630; wx += 48) px(ctx, wx, 24, 2, 82, "rgba(160,140,120,0.12)");
    px(ctx, 32, 106, 608, 12, "#baa68f");
    px(ctx, 32, 106, 608, 2, "#fff8ed");

    // Kitchen tile backsplash with diamond accents (photo_8!)
    px(ctx, 36, 66, 240, 44, "#dfd6c8");
    for (let bx = 42; bx < 270; bx += 24) {
      for (let by = 68; by < 104; by += 18) {
        px(ctx, bx, by, 22, 16, "#ece5da");
        px(ctx, bx + 20, by + 14, 4, 4, "#362f2e");
      }
    }

    // Warm cozy woven rug under living room sofa & TV!
    if (PK && PK.carpet) {
      PK.carpet(ctx, 344, 266, 184, 114, { base: "#8c6d5c", border: "#e0cbb4", out: "#4a382e" }, 2);
    } else {
      px(ctx, 344, 266, 184, 114, "#4a382e");
      px(ctx, 348, 270, 176, 106, "#8c6d5c");
      px(ctx, 354, 276, 164, 94, "#b0907c");
    }

    // Entryway doormat at front door
    if (PK && PK.carpet) {
      PK.carpet(ctx, 434, 488, 92, 34, { base: "#5e4a3d", border: "#d9b896", out: "#33261e" }, 2);
    }

    // Floral rose wallpaper in Bedroom top-right (photo_4!)
    px(ctx, 642, 16, 286, 102, "#c8bcb0");
    for (let fy = 28; fy < 106; fy += 24) {
      for (let fx = 656; fx < 918; fx += 28) {
        pixelDisc(ctx, fx, fy, 8, 6, "#8c5658", 2);
        pixelDisc(ctx, fx + 1, fy - 1, 5, 4, "#d48d8c", 2);
        px(ctx, fx + 2, fy - 2, 2, 2, "#f2cfcf");
        px(ctx, fx + 7, fy + 3, 6, 3, "#5e7552");
      }
    }
    px(ctx, 642, 108, 286, 10, "#8f7a68");

    // Burgundy bedroom curtains flanking window (photo_4!)
    px(ctx, 738, 22, 92, 68, "#523e36");
    px(ctx, 742, 26, 84, 60, "#f5f0e8");
    px(ctx, 746, 30, 76, 52, "#7ab2db");
    px(ctx, 746, 58, 76, 24, "#cfe3f7");
    px(ctx, 782, 30, 4, 52, "#f5f0e8");
    px(ctx, 746, 54, 76, 3, "#f5f0e8");
    // Gathered curtains with folds
    [716, 828].forEach((cx) => {
      px(ctx, cx, 16, 24, 98, "#47111b");
      px(ctx, cx + 2, 16, 20, 96, "#781d2c");
      px(ctx, cx + 6, 16, 4, 96, "#a62e42");
      px(ctx, cx + 14, 16, 4, 96, "#5c1420");
    });
    px(ctx, 710, 14, 148, 4, "#8c603c");

    // Kitchen window with sheer golden-beige curtains (photo_3!)
    px(ctx, 198, 22, 92, 66, "#59483b");
    px(ctx, 202, 26, 84, 58, "#f5f0e8");
    px(ctx, 206, 30, 76, 50, "#9ec8e8");
    px(ctx, 206, 56, 76, 24, "#dceaf7");
    px(ctx, 242, 30, 4, 50, "#f5f0e8");
    [186, 280].forEach((cx) => {
      px(ctx, cx, 16, 18, 94, "#b8a07c");
      px(ctx, cx + 4, 16, 6, 94, "#e6d4b3");
    });
    px(ctx, 182, 14, 120, 4, "#8c603c");

    // White Lattice Kitchen Cabinets & beige oven/hood (photo_8!)
    px(ctx, 38, 24, 148, 44, "#403733");
    px(ctx, 40, 26, 44, 40, "#f7f6f2");
    px(ctx, 88, 22, 48, 46, "#403733");
    px(ctx, 90, 24, 44, 42, "#dfd2b4"); // beige range hood
    px(ctx, 94, 56, 36, 4, "#b5a688");
    px(ctx, 140, 26, 44, 40, "#f7f6f2");
    pixelRing(ctx, 62, 46, 13, 12, 3, 3, "#a8a399", 2);
    pixelRing(ctx, 162, 46, 13, 12, 3, 3, "#a8a399", 2);

    // Lower white counters & beige stove + oven + microwave + kettle
    drawRoomShadow(ctx, 154, 168, 120, 7);
    px(ctx, 38, 118, 232, 48, "#3b2c22");
    px(ctx, 40, 120, 228, 16, "#cfab82"); // wood countertop
    px(ctx, 40, 120, 228, 4, "#ebcfad");
    px(ctx, 40, 136, 228, 28, "#f5f2ec");
    // Cabinet doors & gold handles
    [48, 148, 194, 234].forEach((dx) => {
      px(ctx, dx, 140, 32, 20, "#e8e3da");
      px(ctx, dx + 2, 142, 28, 16, "#faf8f4");
      px(ctx, dx + 12, 144, 8, 2, "#b8965c");
    });
    // Stove burners + pan + oven door + yellow dish towel
    px(ctx, 90, 122, 48, 40, "#ded1b2");
    px(ctx, 96, 124, 12, 8, "#29272b");
    px(ctx, 118, 124, 12, 8, "#29272b");
    pixelDisc(ctx, 102, 127, 6, 4, "#1d1c22", 1); // pan on burner
    px(ctx, 96, 138, 36, 20, "#382c26");
    px(ctx, 98, 140, 32, 16, "#54443c");
    px(ctx, 100, 138, 28, 5, "#e6c45c"); // yellow towel draped on oven handle
    px(ctx, 102, 143, 24, 8, "#f0d473");
    // Microwave + kettle on right counter
    px(ctx, 168, 108, 34, 24, "#403733");
    px(ctx, 170, 110, 30, 20, "#ece4d3");
    px(ctx, 173, 113, 18, 14, "#24252b");
    px(ctx, 193, 114, 4, 4, "#a89d8a");
    px(ctx, 212, 106, 14, 20, "#403733");
    px(ctx, 214, 108, 10, 16, "#f2eee6");
    // Twix food & water bowls near kitchen corner (photo_3!)
    pixelDisc(ctx, 68, 194, 11, 7, "#3b4740", 2);
    pixelDisc(ctx, 68, 193, 9, 5, "#94b5a0", 2);
    pixelDisc(ctx, 68, 192, 5, 3, "#6e4e34", 2);
    pixelDisc(ctx, 98, 194, 11, 7, "#4d524e", 2);
    pixelDisc(ctx, 98, 193, 9, 5, "#e2e6e0", 2);
    pixelDisc(ctx, 98, 192, 5, 3, "#7cc4ed", 2);

    // Wooden dining table & 2 chairs (photo_3)
    drawRoomShadow(ctx, 218, 274, 48, 10);
    // Chair back & front
    px(ctx, 152, 224, 20, 32, "#4a3324");
    px(ctx, 155, 227, 14, 26, "#cfba9e");
    px(ctx, 266, 224, 20, 32, "#4a3324");
    px(ctx, 269, 227, 14, 26, "#cfba9e");
    // Table legs & shaded tabletop
    px(ctx, 182, 258, 8, 16, "#4a3324");
    px(ctx, 248, 258, 8, 16, "#4a3324");
    px(ctx, 172, 216, 94, 44, "#3d2c20");
    px(ctx, 176, 220, 86, 36, "#d9c5a7");
    px(ctx, 180, 222, 78, 30, "#ede0cc");
    px(ctx, 194, 228, 14, 12, "#d93b56"); // bowl of strawberries
    px(ctx, 222, 232, 10, 8, "#fff8f0"); // mug
    px(ctx, 236, 226, 8, 14, "#6ea862"); // small vase stem

    // Entryway dresser + ornate carved mirror (photo_7!)
    drawRoomShadow(ctx, 392, 160, 50, 7);
    px(ctx, 344, 118, 96, 40, "#4a3e35");
    px(ctx, 348, 122, 88, 32, "#ebe3d5");
    px(ctx, 352, 126, 80, 8, "#f7f2ea");
    px(ctx, 352, 136, 80, 8, "#e3d9c8");
    px(ctx, 386, 132, 12, 8, "#bfa88a"); // carved floral inset
    // Wall mirror reflecting floral bedroom!
    px(ctx, 354, 60, 76, 52, "#4a3e35");
    px(ctx, 358, 64, 68, 44, "#d9cfbf");
    px(ctx, 364, 70, 56, 32, "#9bb8cf");
    px(ctx, 372, 74, 16, 24, "rgba(255,255,255,0.28)");
    px(ctx, 402, 72, 12, 26, "#8c2c3c"); // burgundy curtain reflection!

    // Cozy white sofa draped in richly shaded brown floral throw blanket (photo_3!)
    drawRoomShadow(ctx, 434, 272, 92, 11);
    px(ctx, 344, 194, 180, 76, "#2f221d");
    px(ctx, 348, 198, 172, 68, "#dfd9d0"); // cream fabric base
    // Sculpted armrests & backrest highlight
    px(ctx, 348, 198, 22, 64, "#ede8e0");
    px(ctx, 498, 198, 22, 64, "#ede8e0");
    px(ctx, 368, 200, 132, 20, "#f5f2ec");
    // Brown floral throw blanket draped organically across cushions
    px(ctx, 372, 204, 126, 54, "#4f3026");
    px(ctx, 376, 206, 118, 48, "#6e4335");
    px(ctx, 378, 208, 114, 14, "#855444");
    [[388, 214], [428, 224], [468, 216], [408, 240], [452, 240], [386, 238]].forEach(([bx, by]) => {
      px(ctx, bx, by, 14, 4, "#c9a08c");
      px(ctx, bx + 4, by - 3, 6, 10, "#b08875");
    });
    // Plush blue octopus toy on sofa (photo_3!)
    pixelDisc(ctx, 484, 224, 9, 7, "#1e4d6b", 2);
    pixelDisc(ctx, 484, 223, 7, 5, "#42a4db", 2);
    px(ctx, 481, 222, 2, 2, "#1c1c24");
    px(ctx, 486, 222, 2, 2, "#1c1c24");

    // Wooden coffee table on rug with tea & snack
    drawRoomShadow(ctx, 434, 336, 42, 7);
    px(ctx, 396, 302, 76, 32, "#3d271a");
    px(ctx, 400, 306, 68, 20, "#b88254");
    px(ctx, 404, 308, 60, 4, "#d9a975");
    px(ctx, 412, 310, 8, 8, "#fff8f0");
    px(ctx, 444, 312, 10, 7, "#ffc2d6");

    // TV stand + flatscreen TV opposite sofa
    drawRoomShadow(ctx, 434, 416, 64, 8);
    px(ctx, 374, 384, 120, 30, "#33221a");
    px(ctx, 378, 388, 112, 22, "#8c6548");
    px(ctx, 382, 390, 104, 6, "#b58560");
    px(ctx, 394, 368, 80, 22, "#171a24");
    px(ctx, 398, 372, 72, 14, "#2f4e73"); // movie glow screen

    // Bedroom mint-green duvet bed (photo_4!) with pillows & nightstand
    drawRoomShadow(ctx, 796, 244, 78, 11);
    px(ctx, 720, 134, 152, 106, "#3b261a");
    px(ctx, 724, 138, 144, 12, "#8c6346"); // headboard
    // Two plump pillows
    px(ctx, 730, 148, 56, 22, "#cfc2b4");
    px(ctx, 734, 150, 48, 16, "#f7f2ec");
    px(ctx, 796, 148, 56, 22, "#cfc2b4");
    px(ctx, 800, 150, 48, 16, "#f7f2ec");
    // Mint duvet with quilt folds
    px(ctx, 724, 170, 144, 64, "#5fa370");
    px(ctx, 728, 172, 136, 56, "#88cca0");
    px(ctx, 732, 174, 128, 16, "#a8e6bc");
    px(ctx, 736, 206, 120, 4, "#6db082");
    // Wooden cross-back bedroom chair
    px(ctx, 678, 198, 30, 34, "#4a2e1a");
    px(ctx, 682, 202, 22, 14, "#b88248");
    px(ctx, 682, 218, 22, 10, "#f0e3ca");

    // Peach mirrored wardrobe (photo_5)
    px(ctx, 880, 124, 48, 156, "#4a3630");
    px(ctx, 884, 128, 40, 148, "#e3bfa9");
    px(ctx, 888, 136, 16, 132, "#a3bed4");
    px(ctx, 892, 144, 6, 110, "rgba(255,255,255,0.28)");
    px(ctx, 912, 192, 4, 16, "#8c6958");

    // Partition walls separating bedroom & bathroom
    px(ctx, 634, 16, 12, 224, "#3b2c26");
    px(ctx, 636, 16, 8, 220, "#b8a68e");
    px(ctx, 634, 322, 294, 12, "#3b2c26");
    px(ctx, 636, 324, 290, 8, "#b8a68e");

    // Bathroom rounded glass shower cabin + mosaic floor + sink + toilet + Twix litter box (photo_6!)
    px(ctx, 780, 340, 122, 98, "#4d5e66");
    px(ctx, 786, 346, 110, 86, "#c2dde6");
    px(ctx, 790, 350, 44, 78, "#eaf8ff");
    px(ctx, 844, 346, 4, 86, "#8baab8");
    px(ctx, 804, 354, 16, 6, "#586870"); // showerhead
    // Vanity sink & glowing mirror
    px(ctx, 666, 342, 60, 38, "#3e3632");
    px(ctx, 670, 346, 52, 30, "#f5f5f5");
    px(ctx, 684, 352, 24, 16, "#a6cde0");
    px(ctx, 694, 346, 4, 12, "#8b98a6");
    // Toilet
    pixelDisc(ctx, 692, 452, 19, 23, "#423e3b", 2);
    pixelDisc(ctx, 692, 450, 15, 19, "#f5f5f5", 2);
    pixelDisc(ctx, 692, 452, 9, 12, "#dfe6ec", 2);
    // Twix's Litter Box + scoop + paw mat (photo_6!)
    px(ctx, 736, 442, 82, 50, "#4f5c52"); // litter mat
    px(ctx, 742, 446, 68, 42, "#202430");
    px(ctx, 746, 450, 60, 34, "#405c78");
    px(ctx, 750, 454, 52, 26, "#a8bf9f");
    px(ctx, 754, 456, 10, 6, "#d4e2ce");
    px(ctx, 778, 464, 12, 6, "#92a889");
    px(ctx, 804, 440, 8, 22, "#e0e6ee"); // scoop handle
    px(ctx, 802, 434, 12, 8, "#8da2b8");

    // Vkusno i Tochka delivery bag near front door!
    drawRoomShadow(ctx, 352, 488, 18, 6);
    px(ctx, 336, 454, 32, 34, "#3b2314");
    px(ctx, 340, 458, 24, 26, "#c9965d");
    px(ctx, 340, 458, 24, 4, "#e3b882");
    px(ctx, 347, 466, 10, 10, "#e64a2e");
    px(ctx, 349, 469, 6, 4, "#389c4c");

    drawRoomShell(ctx, room, 118, "#291e1a", "#524037", room.w / 2, 96);
    drawPottedPlant(ctx, 594, 146, 0);
    return c;
  }

  const APARTMENT_ROOM = {
    id: "apartment",
    title: "НАША КВАРТИРА · ПЕРМЬ",
    w: 960,
    h: 560,
    spawnX: 480,
    spawnY: 468,
    floorColor: "#cbb89f",
    bgColor: "#1d1412",
    labels: [
      { x: 158, y: 100, text: "КУХНЯ", color: "#fff2cc", size: 12, outline: "#3b2416" },
      { x: 790, y: 100, text: "СПАЛЬНЯ", color: "#ffd6e0", size: 12, outline: "#4d1a24" },
            { x: 480, y: 514, text: "▼ ВЫХОД", color: "#fff5e0", size: 12, outline: "#3b1c14" },
    ],
    colliders: [
      { x: 0, y: 0, w: 960, h: 118 },
      { x: 0, y: 0, w: 32, h: 560 },
      { x: 928, y: 0, w: 32, h: 560 },
      { x: 0, y: 528, w: 430, h: 32 },
      { x: 530, y: 528, w: 430, h: 32 },
      { x: 38, y: 118, w: 232, h: 48 },
      { x: 172, y: 216, w: 94, h: 46 },
      { x: 344, y: 194, w: 180, h: 76 },
      { x: 396, y: 302, w: 76, h: 32 },
      { x: 374, y: 380, w: 120, h: 34 },
      { x: 344, y: 118, w: 96, h: 42 },
      { x: 634, y: 0, w: 12, h: 240 },
      { x: 634, y: 322, w: 294, h: 12 },
      { x: 720, y: 134, w: 152, h: 106 },
      { x: 880, y: 124, w: 48, h: 156 },
      { x: 780, y: 340, w: 122, h: 98 },
      { x: 666, y: 342, w: 60, h: 38 },
      { x: 728, y: 438, w: 96, h: 58 },
    ],
    interactables: [
      { id: "apt_exit", kind: "exit", x: 480, y: 500, radius: 56, badge: "ВЫХОД", title: "Выйти во двор дома", actionText: "ВЫЙТИ" },
      { id: "apt_movie", kind: "room_pose", poseId: "apt_movie", shortLabel: "КИНОВЕЧЕР", x: 434, y: 286, radius: 74, badge: "ДИВАН И ФИЛЬМ", title: "Устроиться под пледом с фильмом и вкусняшками", actionText: "СМОТРЕТЬ" },
      { id: "apt_delivery", kind: "ritual_pickup", itemId: "vkusno_delivery", shortLabel: "ВКУСНО И ТОЧКА", x: 352, y: 468, radius: 62, badge: "ДОСТАВКА", title: "Забрать пакет из «Вкусно — и точка»", actionText: "ЗАБРАТЬ" },
      { id: "apt_rps_twix", kind: "perm_game", gameId: "rps_twix", shortLabel: "ЛОТОК ТВИКС", x: 776, y: 506, radius: 74, badge: "МИНИ-БОСС КНБ", title: "Сыграть в «Камень, ножницы, бумага»: кто убирает лоток?", actionText: "ИГРАТЬ" },
      { id: "apt_kitchen", kind: "flavor", shortLabel: "ЧАЙ И УЮТ", x: 158, y: 196, radius: 60, badge: "БЕЛАЯ КУХНЯ", title: "Заварить две кружки чая с лимоном", text: "На кухне всегда пахнет уютом, чаем с лимоном и любимыми завтраками вдвоём.", actionText: "ОСМОТРЕТЬ" },
      { id: "apt_calendar", kind: "calendar", shortLabel: "АЛЬБОМ", x: 796, y: 256, monthIdx: 1, radius: 64, badge: "ПЕРЕЕЗД В ПЕРМЬ", title: "Открыть воспоминания февраля", actionText: "ОТКРЫТЬ" },
    ],
    drawBackground(ctx, t) {
      if (!aptCanvas) aptCanvas = buildApartmentStatic(this);
      px(ctx, -320, -320, this.w + 640, this.h + 640, this.bgColor);
      ctx.drawImage(aptCanvas, 0, 0);
      const flick = Math.sin(t * 5.2) > 0 ? "#5a8ec9" : "#3a5c87";
      px(ctx, 400, 374, 68, 10, flick);
      px(ctx, 412, 376, 20, 6, "#8ec4ff");
      pixelLightPool(ctx, 434, 344, 66, 36, "160,208,255", 0.14);
    },
    drawOverlay(ctx, t) {
      const p = 0.9 + 0.1 * Math.sin(t * 2);
      pixelLightPool(ctx, 210, 190, 92, 54, "255,244,210", 0.11 * p);
      pixelLightPool(ctx, 434, 240, 108, 60, "255,232,196", 0.10 * p);
    },
  };

  /* ==========================================================================

  /* ==========================================================================
     ROOM 2: zvezda_stadium (1080x600) — Matches photo_10..13
     ========================================================================== */
  let zvezdaCanvas = null;

  function buildZvezdaStatic(room) {
    const c = document.createElement("canvas");
    c.width = room.w;
    c.height = room.h;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    // Sky gradient + textured Perm apartment buildings behind stands (photo_10!)
    px(ctx, 0, 0, room.w, 34, "#4f7eb8");
    px(ctx, 0, 34, room.w, 34, "#74a4d6");
    [[64, 12, 92, 56, "#b5a69b"], [468, 6, 148, 62, "#cfd4dc"], [840, 10, 134, 58, "#9e543e"]].forEach(([bx, by, bw, bh, bc]) => {
      px(ctx, bx, by, bw, bh, bc);
      for (let wy = by + 8; wy < by + bh - 8; wy += 12) {
        for (let wx = bx + 10; wx < bx + bw - 12; wx += 18) {
          px(ctx, wx, wy, 8, 7, "rgba(255,244,200,0.45)");
        }
      }
    });

    // Red-black-white «АМКАР ПЕРМЬ» stands (photo_10 & photo_12!)
    px(ctx, 0, 62, room.w, 108, "#e6e8ec");
    for (let sy = 68; sy < 164; sy += 10) px(ctx, 0, sy, room.w, 3, "#bec4ce");
    px(ctx, 110, 82, 340, 26, "#c8232c");
    px(ctx, 146, 112, 280, 16, "#1f1f26");
    px(ctx, 630, 82, 340, 26, "#c8232c");
    px(ctx, 650, 112, 290, 16, "#1f1f26");
    [220, 480, 600, 860].forEach((sx) => px(ctx, sx, 62, 16, 108, "#f0c832"));

    // Scoreboard clock upper-left (photo_11!)
    px(ctx, 40, 16, 76, 48, "#1c1f28");
    px(ctx, 44, 20, 68, 40, "#2f3645");
    pixelDisc(ctx, 78, 40, 14, 14, "#111", 2);
    pixelDisc(ctx, 78, 40, 11, 11, "#fff", 2);
    px(ctx, 77, 32, 2, 8, "#111");
    px(ctx, 78, 39, 7, 2, "#111");

    // Track perimeter + red-and-white team dugouts (photo_10!)
    px(ctx, 0, 170, room.w, 46, "#8c8f96");
    [110, 786].forEach((dx0) => {
      px(ctx, dx0 - 2, 174, 188, 38, "#29181a");
      px(ctx, dx0, 176, 184, 34, "#c8232c");
      for (let dx = dx0 + 30; dx < dx0 + 170; dx += 52) px(ctx, dx, 176, 26, 34, "#f5f5f5");
      px(ctx, dx0, 176, 184, 6, "rgba(255,255,255,0.22)");
    });

    // Lush Stadion Zvezda football pitch with mowed stripes
    for (let gx = 0; gx < room.w; gx += 64) {
      px(ctx, gx, 216, 64, room.h - 216, (gx / 64) % 2 === 0 ? "#42963a" : "#4ca343");
    }
    px(ctx, 48, 228, room.w - 96, 4, "#f5faf2");
    px(ctx, 48, 228, 4, room.h - 270, "#f5faf2");
    px(ctx, room.w - 52, 228, 4, room.h - 270, "#f5faf2");
    px(ctx, 48, room.h - 46, room.w - 96, 4, "#f5faf2");
    px(ctx, room.w / 2 - 2, 228, 4, room.h - 270, "#f5faf2");
    pixelRing(ctx, room.w / 2, 386, 66, 44, 4, 4, "#f5faf2", 2);
    px(ctx, 796, 294, 236, 4, "#f5faf2");
    px(ctx, 796, 294, 4, 184, "#f5faf2");
    px(ctx, 796, 474, 236, 4, "#f5faf2");
    pixelDisc(ctx, 886, 386, 6, 4, "#f5faf2", 2);

    // Goalposts right & left with crisp nets
    [[1026, 1028], [26, 26]].forEach(([postX, netX]) => {
      px(ctx, netX, 326, 26, 120, "rgba(255,255,255,0.22)");
      for (let ny = 334; ny < 444; ny += 12) px(ctx, netX, ny, 26, 1, "rgba(255,255,255,0.4)");
      px(ctx, postX, 322, 28, 6, "#ffffff");
      px(ctx, postX, 444, 28, 6, "#ffffff");
      px(ctx, postX === 26 ? 48 : 1026, 322, 6, 128, "#ffffff");
    });

    // Floodlight towers
    [16, room.w - 36].forEach((tx) => {
      px(ctx, tx, 20, 20, 190, "#38404d");
      px(ctx, tx + 4, 24, 12, 18, "#fff7c9");
    });

    return c;
  }

  const ZVEZDA_ROOM = {
    id: "zvezda_stadium",
    title: "СТАДИОН «ЗВЕЗДА» · АМКАР",
    w: 1080,
    h: 600,
    spawnX: 540,
    spawnY: 518,
    floorColor: "#42963a",
    bgColor: "#1a281d",
    labels: [
      { x: 540, y: 92, text: "АМКАР — ПЕРМЬ", color: "#fff8f0", size: 16, outline: "#1f1216" },
      { x: 886, y: 344, text: "ПЕНАЛЬТИ", color: "#ffe066", size: 12, outline: "#142616" },
      { x: 540, y: 556, text: "▼ ВЫХОД", color: "#fff5e0", size: 12, outline: "#142616" },
    ],
    colliders: [
      { x: 0, y: 0, w: 1080, h: 216 },
      { x: 0, y: 0, w: 48, h: 600 },
      { x: 1032, y: 0, w: 48, h: 600 },
      { x: 0, y: 564, w: 480, h: 36 },
      { x: 600, y: 564, w: 480, h: 36 },
    ],
    interactables: [
      { id: "zv_exit", kind: "exit", x: 540, y: 544, radius: 60, badge: "ВЫХОД", title: "Выйти со стадиона «Звезда»", actionText: "ВЫЙТИ" },
      { id: "zv_penalty", kind: "perm_game", gameId: "zvezda_shot", shortLabel: "В ДЕВЯТКУ!", x: 886, y: 386, radius: 78, badge: "ПОЛЕ «ЗВЕЗДЫ»", title: "Пробить в девятку в форме «Амкара» #23!", actionText: "БИТЬ" },
      { id: "zv_dugout", kind: "flavor", shortLabel: "СКАМЕЙКА", x: 204, y: 238, radius: 66, badge: "АМКАР ПЕРМЬ", title: "Посидеть у тренерской скамейки", text: "Красно-чёрная скамейка «Амкара». Отсюда слышно, как ревут трибуны на каждом голе!", actionText: "ОСМОТРЕТЬ" },
      { id: "zv_calendar", kind: "calendar", shortLabel: "СЕНТЯБРЬ", x: 540, y: 256, monthIdx: 8, radius: 64, badge: "ПОБЕДНАЯ СЕРИЯ", title: "Открыть воспоминания сентября", actionText: "ОТКРЫТЬ" },
    ],
    drawBackground(ctx, t) {
      if (!zvezdaCanvas) zvezdaCanvas = buildZvezdaStatic(this);
      px(ctx, -320, -320, this.w + 640, this.h + 640, this.bgColor);
      ctx.drawImage(zvezdaCanvas, 0, 0);
      const S = window.PixelSprites;
      for (let i = 0; i < 10; i++) {
        const fx = 160 + i * 82;
        const hop = Math.round(Math.abs(Math.sin(t * 4.5 + i * 0.9)) * 4);
        px(ctx, fx, 140 - hop, 10, 14, i % 2 === 0 ? "#c8232c" : "#1f1f26");
        px(ctx, fx + 1, 132 - hop, 8, 8, "#f5cbb0");
      }
      if (S && S.drawCharacter) {
        const dHop = Math.round(Math.abs(Math.sin(t * 6)) * 5);
        S.drawCharacter(ctx, "dasha", 522, 108 - dHop, 1.9, 1, "winter", false, "down", { t });
      }
      pixelDisc(ctx, 886, 386, 7, 7, "#1a1c22", 2);
      pixelDisc(ctx, 886, 386, 5, 5, "#ffffff", 2);
    },
    drawOverlay(ctx, t) {
      const p = 0.88 + 0.12 * Math.sin(t * 2.2);
      pixelLightPool(ctx, 540, 386, 220, 120, "255,248,214", 0.08 * p);
    },
  };

  /* ==========================================================================

  /* ==========================================================================
     ROOM 5: arena_pc (1040x580) — Matches photo_21..22 & photo_35
     ========================================================================== */
  let arenaCanvas = null;

  function buildArenaStatic(room) {
    const c = document.createElement("canvas");
    c.width = room.w;
    c.height = room.h;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    // Dark cyber-club tile floor with neon seam highlights
    px(ctx, 32, 118, room.w - 64, room.h - 150, "#1a1d26");
    for (let tx = 32; tx < room.w - 32; tx += 32) {
      for (let ty = 118; ty < room.h - 32; ty += 32) {
        px(ctx, tx, ty, 30, 30, (tx + ty) % 64 === 0 ? "#242938" : "#1f2330");
      }
    }

    // Yellow-gold neon ceiling/wall glow strip (photo_21!)
    px(ctx, 32, 16, room.w - 64, 102, "#12141c");
    px(ctx, 32, 16, room.w - 64, 8, "#f2d03b");
    px(ctx, 32, 108, room.w - 64, 10, "#242938");
    px(ctx, 84, 38, 180, 48, "#0f294d");
    px(ctx, 88, 42, 172, 40, "#1b4d8c");
    px(ctx, 776, 38, 180, 48, "#3d330e");
    px(ctx, 780, 42, 172, 40, "#b8961c");

    // Detailed side-by-side PREMIUM 5h PC setups (photo_22 & photo_35!)
    drawRoomShadow(ctx, 520, 272, 152, 14);
    px(ctx, 368, 184, 304, 80, "#0e1017");
    px(ctx, 372, 188, 296, 72, "#242938");
    px(ctx, 372, 188, 296, 4, "#3a4259");
    // Glowing red-black AK gaming desk mats
    px(ctx, 386, 200, 122, 48, "#6e131b");
    px(ctx, 390, 204, 114, 40, "#a81f29");
    px(ctx, 532, 200, 122, 48, "#6e131b");
    px(ctx, 536, 204, 114, 40, "#a81f29");
    // Tower PC cases w/ tempered glass RGB fans
    [376, 650].forEach((pcx) => {
      px(ctx, pcx, 156, 16, 42, "#11131a");
      px(ctx, pcx + 3, 162, 10, 10, "#ff5c8a");
      px(ctx, pcx + 3, 178, 10, 10, "#4ecdc4");
    });
    // Wide curved gaming monitors showing CS2 HUD
    [[408, "#2c786c", "#f2d03b"], [554, "#b86b28", "#72efdd"]].forEach(([mx, mc, acc]) => {
      px(ctx, mx - 4, 164, 80, 32, "#0b0d12");
      px(ctx, mx, 168, 72, 24, mc);
      px(ctx, mx + 4, 172, 24, 14, "rgba(255,255,255,0.22)");
      px(ctx, mx + 52, 172, 14, 4, acc);
      px(ctx, mx + 30, 196, 12, 6, "#2c3242"); // monitor stand
    });
    // RGB mechanical keyboards + glowing gaming mice + headsets
    [418, 564].forEach((kx, idx) => {
      px(ctx, kx, 224, 52, 14, "#11131a");
      for (let i = 0; i < 6; i++) {
        px(ctx, kx + 2 + i * 8, 227, 6, 8, (i + idx) % 3 === 0 ? "#ff5c8a" : ((i + idx) % 3 === 1 ? "#72efdd" : "#ffe066"));
      }
      px(ctx, kx + 60, 226, 10, 12, "#11131a");
      px(ctx, kx + 62, 228, 6, 4, idx === 0 ? "#72efdd" : "#ff5c8a"); // glowing mouse
    });
    // Detailed sculpted red-black DXRacer gaming chairs w/ backrest, bolster & armrests!
    [447, 593].forEach((cx) => {
      drawRoomShadow(ctx, cx, 316, 28, 8);
      // Wheels star base
      px(ctx, cx - 18, 308, 36, 5, "#191c26");
      // Armrests
      px(ctx, cx - 26, 274, 6, 22, "#14161f");
      px(ctx, cx + 20, 274, 6, 22, "#14161f");
      // Seat & high backrest
      px(ctx, cx - 22, 266, 44, 40, "#0e1017");
      px(ctx, cx - 18, 270, 36, 32, "#c4232e");
      px(ctx, cx - 12, 272, 24, 28, "#1b1e29");
      px(ctx, cx - 10, 276, 20, 6, "#d93640"); // headrest accent stripe
    });

    // Side cyber-club neon PC rows (echoing photo_21 corridor!)
    [[82, 232, 168, 72], [790, 232, 168, 72]].forEach(([bx, by, bw, bh]) => {
      drawRoomShadow(ctx, bx + bw / 2, by + bh + 6, bw / 2, 8);
      px(ctx, bx, by, bw, bh, "#10121a");
      px(ctx, bx + 4, by + 4, bw - 8, bh - 8, "#252b3b");
      px(ctx, bx + 16, by + 12, 56, 22, "#0d0f14");
      px(ctx, bx + 20, by + 16, 48, 14, "#3892d9");
      px(ctx, bx + 96, by + 12, 56, 22, "#0d0f14");
      px(ctx, bx + 100, by + 16, 48, 14, "#f2d03b");
      // Chairs tucked under side rows
      px(ctx, bx + 26, by + 44, 34, 18, "#b5212a");
      px(ctx, bx + 106, by + 44, 34, 18, "#b5212a");
    });

    // Stocked glowing energy drink fridge bottom-left
    drawRoomShadow(ctx, 132, 466, 38, 8);
    px(ctx, 92, 396, 80, 68, "#11131a");
    px(ctx, 98, 402, 68, 56, "#1f4d78");
    for (let r = 0; r < 3; r++) {
      for (let d = 0; d < 4; d++) {
        px(ctx, 106 + d * 14, 410 + r * 16, 9, 12, (r + d) % 2 === 0 ? "#69ff97" : "#f2d03b");
      }
    }
    // Admin counter bottom-right (admin stands BEHIND desk at y=390!)
    drawRoomShadow(ctx, 866, 470, 74, 8);
    px(ctx, 792, 408, 148, 60, "#12141c");
    px(ctx, 796, 412, 140, 16, "#f2d03b");
    px(ctx, 796, 428, 140, 36, "#242938");
    px(ctx, 822, 404, 34, 18, "#0e1017"); // admin monitor
    px(ctx, 826, 407, 26, 12, "#72efdd");

    drawRoomShell(ctx, room, 118, "#0e1017", "#f2d03b", room.w / 2, 96);
    return c;
  }

  const ARENA_ROOM = {
    id: "arena_pc",
    title: "АРЕНА 24/7 · PREMIUM 5Ч",
    w: 1040,
    h: 580,
    spawnX: 520,
    spawnY: 486,
    floorColor: "#1e222e",
    bgColor: "#0c0e14",
    labels: [
      { x: 520, y: 38, text: "ARENA 24/7 · PREMIUM 5Ч", color: "#f2d03b", size: 16, outline: "#0b0d14" },
      { x: 520, y: 162, text: "CS2 · 2 МЕСТА", color: "#72efdd", size: 12, outline: "#0b0d14" },
      { x: 520, y: 534, text: "▼ ВЫХОД", color: "#fff5e0", size: 12, outline: "#0b0d14" },
    ],
    colliders: [
      { x: 0, y: 0, w: 1040, h: 118 },
      { x: 0, y: 0, w: 32, h: 580 },
      { x: 1008, y: 0, w: 32, h: 580 },
      { x: 0, y: 548, w: 468, h: 32 },
      { x: 572, y: 548, w: 468, h: 32 },
      { x: 380, y: 188, w: 280, h: 72 },
      { x: 96, y: 240, w: 140, h: 64 },
      { x: 804, y: 240, w: 140, h: 64 },
      { x: 96, y: 404, w: 72, h: 56 },
      { x: 796, y: 404, w: 140, h: 56 },
    ],
    interactables: [
      { id: "ar_exit", kind: "exit", x: 520, y: 520, radius: 56, badge: "ВЫХОД", title: "Выйти из «АРЕНЫ 24/7»", actionText: "ВЫЙТИ" },
      { id: "ar_cs2", kind: "perm_game", gameId: "cs2_arena", shortLabel: "ИГРАТЬ В CS2", x: 520, y: 318, radius: 86, badge: "PREMIUM 5Ч", title: "Залететь вдвоём в CS2 клатч!", actionText: "В КАТКУ" },
      { id: "ar_fridge", kind: "flavor", shortLabel: "НАПИТКИ", x: 132, y: 382, radius: 64, badge: "ХОЛОДИЛЬНИК", title: "Взять энергетик или колу", text: "Холодные банки для пятичасовой ночной катки в «АРЕНЕ 24/7»!", actionText: "ОСМОТРЕТЬ" },
      { id: "ar_calendar", kind: "calendar", shortLabel: "НОЯБРЬ", x: 866, y: 378, monthIdx: 10, radius: 68, badge: "FACEIT 13:7", title: "Открыть воспоминания ноября", actionText: "ОТКРЫТЬ" },
    ],
    drawBackground(ctx, t) {
      if (!arenaCanvas) arenaCanvas = buildArenaStatic(this);
      px(ctx, -320, -320, this.w + 640, this.h + 640, this.bgColor);
      ctx.drawImage(arenaCanvas, 0, 0);
      px(ctx, 424, 182, 56, 12, Math.sin(t * 5) > 0 ? "#43a89a" : "#2c786c");
      px(ctx, 560, 182, 56, 12, Math.sin(t * 5 + 1) > 0 ? "#d98236" : "#b86b28");
    },
    drawOverlay(ctx, t) {
      const p = 0.9 + 0.1 * Math.sin(t * 2.5);
      pixelLightPool(ctx, 520, 260, 180, 96, "242,208,59", 0.10 * p);
      pixelLightPool(ctx, 180, 240, 110, 62, "74,168,255", 0.11 * p);
    },
  };

  /* ==========================================================================

  /* ==========================================================================
     ROOM 6: dance_10studio (960x560) — Warm honey oak parquet + full-wall mirror
     ========================================================================== */
  let danceCanvas = null;

  function buildDanceStatic(room) {
    const c = document.createElement("canvas");
    c.width = room.w;
    c.height = room.h;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    // Warm honey oak parquet (explicitly safe palette!)
    drawPlanks(ctx, 32, 124, room.w - 64, room.h - 156, {
      out: "#47301c", dark: "#87603a", mid: "#b88754", light: "#cfa16d", hi: "#e3bc88", nail: "#4f3620",
    });

    px(ctx, 32, 16, room.w - 64, 108, "#292233");
    px(ctx, 32, 16, room.w - 64, 6, "#ff7aa2");
    px(ctx, 58, 224, 10, 180, "#593b26");
    px(ctx, 60, 224, 6, 180, "#d9a975");

    px(ctx, 290, 200, 380, 210, "rgba(255,122,162,0.18)");
    px(ctx, 294, 204, 372, 202, "rgba(255,248,238,0.10)");

    drawRoomShadow(ctx, 816, 292, 62, 10);
    px(ctx, 756, 222, 120, 68, "#2c1e2e");
    px(ctx, 760, 226, 112, 60, "#7d324d");
    px(ctx, 764, 232, 104, 18, "#a84568");

    px(ctx, 108, 174, 48, 62, "#1c1f29");
    px(ctx, 114, 180, 36, 50, "#2f3545");

    drawRoomShell(ctx, room, 124, "#1d1626", "#ff7aa2", room.w / 2, 96);
    drawPottedPlant(ctx, 196, 152, 0);
    return c;
  }

  const DANCE_ROOM = {
    id: "dance_10studio",
    title: "10STUDIO · ТАНЦЫ",
    w: 960,
    h: 560,
    spawnX: 480,
    spawnY: 468,
    floorColor: "#b88754",
    bgColor: "#17111f",
    labels: [
      { x: 480, y: 28, text: "10STUDIO", color: "#ff9ebb", size: 16, outline: "#1a1124" },
      { x: 480, y: 300, text: "ТАНЦПОЛ", color: "#ffe066", size: 12, outline: "#261810" },
      { x: 816, y: 204, text: "ОТДЫХ ДЕНИСА", color: "#bfe4ff", size: 12, outline: "#1d1528" },
      { x: 480, y: 514, text: "▼ ВЫХОД", color: "#fff5e0", size: 12, outline: "#261624" },
    ],
    colliders: [
      { x: 0, y: 0, w: 960, h: 124 },
      { x: 0, y: 0, w: 32, h: 560 },
      { x: 928, y: 0, w: 32, h: 560 },
      { x: 0, y: 528, w: 430, h: 32 },
      { x: 530, y: 528, w: 430, h: 32 },
      { x: 756, y: 222, w: 120, h: 68 },
      { x: 108, y: 174, w: 48, h: 62 },
    ],
    interactables: [
      { id: "d10_exit", kind: "exit", x: 480, y: 500, radius: 56, badge: "ВЫХОД", title: "Выйти из «10studio»", actionText: "ВЫЙТИ" },
      { id: "d10_game", kind: "perm_game", gameId: "dance_10studio", shortLabel: "РЕПЕТИЦИЯ", x: 480, y: 300, radius: 90, badge: "10STUDIO · РЕПЕТИЦИЯ", title: "Порепетировать танец у зеркала (Денис смотрит с дивана)", actionText: "РЕПЕТИЦИЯ" },
      { id: "d10_bench", kind: "room_pose", poseId: "dance_bench", shortLabel: "ДИВАНЧИК", x: 816, y: 316, radius: 74, badge: "ПОСЛЕ ТРЕНИРОВКИ", title: "Посидеть рядом с Денисом", actionText: "ПРИСЕСТЬ" },
      { id: "d10_calendar", kind: "calendar", shortLabel: "МАЙ", x: 186, y: 266, monthIdx: 4, radius: 62, badge: "ВОСПОМИНАНИЯ", title: "Открыть воспоминания мая", actionText: "ОТКРЫТЬ" },
    ],
    drawBackground(ctx, t, player, drawMirrorScene) {
      if (!danceCanvas) danceCanvas = buildDanceStatic(this);
      px(ctx, -320, -320, this.w + 640, this.h + 640, this.bgColor);
      ctx.drawImage(danceCanvas, 0, 0);

      // Warm vanity mirror edge bulbs along full-wall mirror
      const mx = 140, my = 42, mw = 680, mh = 76;
      for (let bx = mx + 20; bx < mx + mw - 10; bx += 52) {
        px(ctx, bx, my - 8, 6, 6, Math.sin(t * 2 + bx * 0.05) > -0.4 ? "#fff6cc" : "#ffe08a");
      }
      px(ctx, mx - 4, my - 4, mw + 8, mh + 8, "#1b1624");
      px(ctx, mx, my, mw, mh, "#647f99");
      px(ctx, mx, my + 8, mw, mh - 16, "#7e9db8");
      const gl = mx + (((t * 50) % (mw + 80)) - 40);
      ctx.save();
      ctx.beginPath();
      ctx.rect(mx, my, mw, mh);
      ctx.clip();
      px(ctx, gl, my, 24, mh, "rgba(255,255,255,0.18)");
      if (drawMirrorScene && player && player.y < 360) {
        ctx.globalAlpha = 0.56;
        drawMirrorScene(ctx, player.x, my + mh - 6, mx, my, mw, mh, t);
      }
      ctx.restore();

      const eq = Math.round((Math.sin(t * 7.5) * 0.5 + 0.5) * 14);
      px(ctx, 120, 210 - eq, 6, 4 + eq, "#ff5c8a");
      px(ctx, 129, 206 - (14 - eq), 6, 8 + (14 - eq), "#ffe066");
      px(ctx, 138, 210 - Math.round(eq * 0.6), 6, 4 + Math.round(eq * 0.6), "#72efdd");

      // Denis resting cleanly IN FRONT of the velvet couch (seated, NOT standing on backrest!)
      if (window.PixelSprites && window.PixelSprites.drawSitLieCharacter) {
        window.PixelSprites.drawSitLieCharacter(ctx, "denis", "sit", 816, 270, 2.0, "spring", t);
      } else if (window.PixelSprites && window.PixelSprites.drawCharacter) {
        window.PixelSprites.drawCharacter(ctx, "denis", 790, 232, 2.0, 0, "spring", true, "left", { t });
      }
    },
    drawOverlay(ctx, t) {
      const p = 0.9 + 0.1 * Math.sin(t * 3);
      pixelLightPool(ctx, 480, 300, 175, 92, "255,158,187", 0.10 * p);
    },
  };

  /* ==========================================================================


  /* ==================== ЖИВЫЕ NPC ВНУТРИ ПОМЕЩЕНИЙ ==================== */
  const INTERIOR_NPC_SPECS = {
    tsum_ddx: [
      { id: "g_artem", name: "Артём", preset: "artem", mode: "gym", x: 630, y: 360, fixed: true, quotes: ["Вертикальная тяга — огонь! Хорошей тренировки вам двоим.", "Держите спину ровно — прогресс не заставит себя ждать!"] },
      { id: "g_vika", name: "Вика", preset: "vika", mode: "gym", x: 692, y: 358, fixed: true, quotes: ["В DDX сегодня отличная атмосфера, правда?", "Вы с Денисом такая классная команда!"] },
      { id: "g_guy", name: "Макс", preset: "gym_guy", mode: "gym", x: 776, y: 358, fixed: true, quotes: ["Ещё один подход — и за коктейлем на бар!", "Вид на «Отель Урал» с дорожек — топ!"] },
      { id: "g_polina", name: "Полина", preset: "polina", mode: "gym", x: 588, y: 594, fixed: true, quotes: ["Бежим к лету! Вы вдвоём такие заряженные."] },
      { id: "g_katya", name: "Катя", preset: "katya", mode: "gym", x: 1154, y: 232, fixed: true, quotes: ["Обожаю эту студию — тёплый паркет и огромное зеркало."] },
    ],
    apartment: [
      { id: "apt_twix", name: "Твикс", isCat: true, pts: [[246, 304], [430, 356], [568, 304], [326, 356]], speed: 36, quotes: ["Мяу! (Перевод: вы где были?! Погладьте меня и дайте влажный корм!)", "Мррр... мой диван с коричневым пледом самый уютный в Перми!", "Надеюсь, вы помните, что в КНБ лоток всегда достаётся Денису!"] },
    ],
    zvezda_stadium: [
      { id: "zv_fan", name: "Болельщик «Амкара»", preset: "artem", mode: "winter", x: 344, y: 268, dir: "down", quotes: ["Денис, №23! Болельщики «Амкара» на месте — сегодня ждём пушку в девятку!"] },
    ],
    magnit: [
      { id: "k_1", name: "Максим", preset: "max", mode: "summer", pts: [[304, 198], [304, 340]], speed: 30, quotes: ["Чипсы прямо на гондоле, напитки в холодильнике слева!"] },
    ],
    bakery_chudo: [
      { id: "b_1", name: "Тётя Вера", preset: "mama", mode: "summer", x: 596, y: 294, dir: "up", quotes: ["Свежие булочки только из печи! Опять на пять часов в компьютерный клуб?"] },
    ],
    arena_pc: [
      { id: "ar_admin", name: "Админ АРЕНЫ", preset: "max", mode: "summer", x: 866, y: 394, dir: "down", quotes: ["PREMIUM на 5 часов оформлен! Ваши места готовы, удачи на Faceit!"] },
    ],
  };

  const interiorNpcState = {};
  function getInteriorNpcList(roomId) {
    if (interiorNpcState[roomId]) return interiorNpcState[roomId];
    const specs = INTERIOR_NPC_SPECS[roomId] || [];
    const list = specs.map((sp, i) => ({
      ...sp,
      quote: sp.quote || (sp.quotes && sp.quotes[0]) || "",
      cx: sp.pts ? sp.pts[0][0] : sp.x,
      cy: sp.pts ? sp.pts[0][1] : sp.y,
      wp: 1, pause: (i % 3) * 0.9, dir: sp.dir || "down", frame: 0, walkDistance: 0,
    }));
    interiorNpcState[roomId] = list;
    return list;
  }

  function updateRoomNpcs(roomId, dt) {
    const list = getInteriorNpcList(roomId);
    for (let i = 0; i < list.length; i++) {
      const n = list[i];
      if (n.fixed || !n.pts || n.pts.length < 2) { n.frame = 0; continue; }
      if (n.pause > 0) { n.pause -= dt; n.frame = 0; continue; }
      const target = n.pts[n.wp % n.pts.length];
      const dx = target[0] - n.cx, dy = target[1] - n.cy;
      const d = Math.hypot(dx, dy);
      const step = Math.min(d, (n.speed || 30) * dt);
      if (d <= step) { n.cx = target[0]; n.cy = target[1]; n.wp = (n.wp + 1) % n.pts.length; n.pause = 1.6 + (i % 3) * 0.8; n.frame = 0; }
      else {
        n.cx += (dx / d) * step; n.cy += (dy / d) * step;
        n.dir = Math.abs(dy) > Math.abs(dx) ? (dy > 0 ? "down" : "up") : (dx > 0 ? "right" : "left");
        n.walkDistance = (n.walkDistance + step) % 40;
        const stride = Math.floor(n.walkDistance / 10);
        n.frame = stride === 0 ? 1 : (stride === 2 ? 2 : 0);
      }
    }
  }

  function getRoomNpcDepthObjects(roomId, t, hideNpcs) {
    if (hideNpcs || roomId === "tsum_ddx") return [];
    const S = window.PixelSprites;
    if (!S) return [];
    return getInteriorNpcList(roomId).map((n) => {
      const fx = Math.round(n.cx / 2) * 2, fy = Math.round(n.cy / 2) * 2;
      return {
        y: fy,
        draw: (c) => {
          if (n.isCat && S.drawPixelCat) S.drawPixelCat(c, fx, fy - 18, 2, t, { facingLeft: n.dir === "left" });
          else if (S.drawNpcCharacter) S.drawNpcCharacter(c, n.preset, fx, fy, 2, n.frame, n.mode, n.dir);
        },
      };
    });
  }

  function findNearRoomNpc(roomId, px0, py0, hideNpcs) {
    if (hideNpcs) return null;
    const list = getInteriorNpcList(roomId);
    let best = null, bestD = 56;
    for (let i = 0; i < list.length; i++) {
      const n = list[i];
      const d = Math.hypot(px0 - n.cx, py0 - n.cy);
      if (d < bestD) { bestD = d; best = n; }
    }
    return best;
  }

  const INTERIORS = {
    apartment: APARTMENT_ROOM,
    zvezda_stadium: ZVEZDA_ROOM,
    magnit: MAGNIT_ROOM,
    bakery_chudo: CHUDO_ROOM,
    arena_pc: ARENA_ROOM,
    dance_10studio: DANCE_ROOM,
    tsum_ddx: GYM_ROOM,
  };

  window.PixelInteriors = {
    has(landmark) { return Boolean(landmark && INTERIORS[landmark]); },
    get(landmark) { return INTERIORS[landmark] || null; },
    updateRoomNpcs,
    getRoomNpcDepthObjects,
    findNearRoomNpc,
    getRoomNpcCount(roomId) { return (INTERIOR_NPC_SPECS[roomId] || []).length; },
  };
})();
