/* ==========================================================================
   interiors.js — 7 Full-Viewport Walkable 16-bit Perm Interiors
   Zero dark letterbox/pillarbox bars on desktop (1280x720) AND iPhone (844x390)!
   Zero emojis, zero fillText in baked canvases (all labels via CrispText).
   Rooms:
     1. apartment      (960x560)  — white kitchen, brown-throw sofa, floral bedroom, shower + Twix litter box
     2. zvezda_stadium (1080x600) — Stadion Zvezda, «АМКАР ПЕРМЬ» stands, penalty spot, cheering Dasha
     3. magnit         (960x560)  — Perm Magnit aisles, snacks/drinks pickup, Twix wet food shelf
     4. bakery_chudo   (960x560)  — warm golden bakery «Чудо», brick oven, buns & casserole pickup
     5. arena_pc       (1040x580) — ARENA 24/7 cyber-club, yellow/blue neon, DXRacer chairs, Premium 5h CS2
     6. dance_10studio (960x560)  — warm oak parquet, full-wall live mirror, Denis rest bench, dance floor
     7. tsum_ddx       (1360x680) — TSUM «DDX athletic» purple/orange neon gym + «Отель Урал» view + 5 workouts
   ========================================================================== */
(function () {
  "use strict";

  function hash2d(x, y) {
    let n = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) ^ 1274126177;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }

  function px(ctx, x, y, w, h, col) {
    if (w <= 0 || h <= 0) return;
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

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
      pixelDisc(ctx, cx + 2, yBase + 1, rx || 16, ry || 5, "rgba(18,24,42,0.28)", 2);
    }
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

  function pixelLightPool(ctx, cx, cy, rx, ry, rgb, peakAlpha) {
    const ox = Math.round(cx / 2) * 2;
    const oy = Math.round(cy / 2) * 2;
    [[1.0, 0.24], [0.74, 0.34], [0.48, 0.42]].forEach(([k, w]) => {
      const a = peakAlpha * w;
      if (a > 0.004) pixelDisc(ctx, ox, oy, Math.round(rx * k), Math.round(ry * k), `rgba(${rgb},${a.toFixed(3)})`, 2);
    });
  }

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

  function drawPottedPlant(ctx, x, y, sway) {
    const sw = Math.round(sway || 0);
    drawRoomShadow(ctx, x, y + 20, 12, 4);
    px(ctx, x - 9, y + 2, 18, 18, "#4a2216");
    px(ctx, x - 10, y + 2, 20, 5, "#4a2216");
    px(ctx, x - 9, y + 3, 18, 3, "#df825b");
    px(ctx, x - 7, y + 7, 14, 12, "#b85a37");
    px(ctx, x - 6, y + 7, 5, 11, "#d4714c");
    [[-14, -10, 12, 8, "#1b4226"], [3, -11, 12, 8, "#1b4226"], [-9, -18, 18, 11, "#2d703d"], [-6, -16, 12, 6, "#5cb559"], [-3, -18, 6, 3, "#9ee37b"]].forEach(([dx, dy, lw, lh, col]) => {
      px(ctx, x + dx + (dy < -12 ? sw : 0), y + dy, lw, lh, col);
    });
  }

  function drawAshlar(ctx, x, y, w, h, tones, hi, sh, mortar) {
    px(ctx, x, y, w, h, mortar || "#222026");
    const rowH = 12, colW = 24;
    for (let ry = 0, row = 0; ry < h; ry += rowH, row++) {
      const bh = Math.min(rowH - 2, h - ry - 1);
      if (bh <= 1) continue;
      const off = (row % 2) * 12;
      for (let rx = -off; rx < w; rx += colW) {
        const sx = Math.max(1, rx + 1);
        const ex = Math.min(w - 1, rx + colW - 1);
        const bw = ex - sx;
        if (bw <= 2) continue;
        const v = hash2d(x + sx, y + ry);
        px(ctx, x + sx, y + ry + 1, bw, bh, tones[Math.floor(v * tones.length) % tones.length]);
        px(ctx, x + sx, y + ry + 1, bw, 2, hi);
        px(ctx, x + sx, y + ry + bh - 1, bw, 2, sh);
      }
    }
  }

  function drawRoomShell(ctx, room, wallH, borderCol, trimCol, doorX, doorW) {
    px(ctx, 0, 0, 32, room.h, borderCol);
    px(ctx, room.w - 32, 0, 32, room.h, borderCol);
    const dl = (doorX || room.w / 2) - (doorW || 88) / 2;
    const dr = dl + (doorW || 88);
    px(ctx, 0, room.h - 32, dl, 32, borderCol);
    px(ctx, dr, room.h - 32, room.w - dr, 32, borderCol);
    px(ctx, 28, 0, 4, room.h - 32, trimCol);
    px(ctx, room.w - 32, 0, 4, room.h - 32, trimCol);
    px(ctx, dl, room.h - 28, doorW || 88, 22, "#593b28");
    px(ctx, dl + 6, room.h - 26, (doorW || 88) - 12, 16, "#b88a58");
    px(ctx, 32, wallH, room.w - 64, 6, "rgba(18,16,26,0.25)");
  }

  /* ==========================================================================
     ROOM 1: apartment (960x560) — Matches photo_3..8
     ========================================================================== */
  let aptCanvas = null;

  function buildApartmentStatic(room) {
    const PK = window.PixelKit;
    const c = document.createElement("canvas");
    c.width = room.w;
    c.height = room.h;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    // 1. Living / Entryway light oak laminate floor
    if (PK && PK.plankFloor) {
      PK.plankFloor(ctx, 32, 118, room.w - 64, room.h - 150, {
        out: "#756556", base: "#c9baa6", shade: "#b8a792", hi: "#dbd0bf", knot: "#9c8b78",
      }, 2);
    } else {
      px(ctx, 32, 118, room.w - 64, room.h - 150, "#c9baa6");
    }

    // 2. Left Kitchen Zone: cream diamond-inset tiles (photo_3 & photo_8!)
    px(ctx, 32, 118, 298, 250, "#d8d1c5");
    for (let tx = 32; tx < 330; tx += 36) {
      for (let ty = 118; ty < 368; ty += 36) {
        px(ctx, tx, ty, 34, 34, (tx + ty) % 72 === 0 ? "#ebe5db" : "#e2dbd0");
        px(ctx, tx + 32, ty + 32, 6, 6, "#2c282b"); // dark diamond corner insert
      }
    }

    // 3. Bottom-Right Bathroom tile floor (photo_6!)
    px(ctx, 646, 332, 282, 196, "#cfc4b2");
    for (let tx = 646; tx < 928; tx += 28) {
      for (let ty = 332; ty < 528; ty += 28) {
        px(ctx, tx, ty, 26, 26, (tx + ty) % 56 === 0 ? "#e0d7c7" : "#d4cab8");
      }
    }

    // 4. North Walls: left cream kitchen wall + right floral rose bedroom wallpaper (photo_4!)
    px(ctx, 32, 16, 610, 102, "#e8dfd2");
    px(ctx, 32, 108, 610, 10, "#b8a68e");
    // Kitchen backsplash tile
    px(ctx, 36, 66, 240, 44, "#dfd5c8");
    for (let bx = 42; bx < 270; bx += 22) {
      px(ctx, bx, 80, 4, 4, "#362e2e");
    }

    // Floral rose wallpaper in Bedroom top-right (photo_4!)
    px(ctx, 642, 16, 286, 102, "#c2b5a8");
    for (let fy = 26; fy < 108; fy += 24) {
      for (let fx = 656; fx < 918; fx += 28) {
        pixelDisc(ctx, fx, fy, 7, 6, "#9e6b6b", 2);
        pixelDisc(ctx, fx + 1, fy - 1, 4, 4, "#d9a09e", 2);
        px(ctx, fx + 7, fy + 3, 5, 3, "#6b7d5c");
      }
    }
    // Burgundy bedroom curtains flanking window (photo_4!)
    px(ctx, 738, 22, 92, 68, "#f0ebe4");
    px(ctx, 744, 28, 80, 56, "#88b8de");
    px(ctx, 744, 62, 80, 22, "#c8dcf0");
    px(ctx, 782, 28, 4, 56, "#f0ebe4");
    px(ctx, 718, 16, 24, 96, "#6e1c2b");
    px(ctx, 736, 16, 6, 96, "#9e2e40");
    px(ctx, 826, 16, 24, 96, "#6e1c2b");
    px(ctx, 826, 16, 6, 96, "#9e2e40");

    // Kitchen window with sheer beige curtains (photo_3!)
    px(ctx, 198, 22, 88, 66, "#eef2f6");
    px(ctx, 204, 28, 76, 54, "#a8cfe8");
    px(ctx, 186, 16, 20, 96, "#d9c6a3");
    px(ctx, 278, 16, 20, 96, "#d9c6a3");

    // White Lattice Kitchen Cabinets & beige oven/hood (photo_8!)
    px(ctx, 38, 24, 152, 42, "#38302d");
    px(ctx, 40, 26, 46, 38, "#f5f4f0");
    px(ctx, 90, 24, 48, 42, "#dfd4b8"); // beige range hood
    px(ctx, 142, 26, 46, 38, "#f5f4f0");
    // Oval lattice accents on cabinets
    pixelRing(ctx, 63, 45, 14, 12, 3, 3, "#a8a49c", 2);
    pixelRing(ctx, 165, 45, 14, 12, 3, 3, "#a8a49c", 2);
    // Lower white counters & beige stove
    px(ctx, 38, 118, 232, 46, "#3b2c22");
    px(ctx, 40, 120, 228, 16, "#cfab82"); // wood countertop
    px(ctx, 40, 136, 228, 26, "#f2efe9");
    px(ctx, 90, 122, 48, 38, "#dfd2b4"); // oven
    px(ctx, 96, 136, 36, 18, "#3a2e28");
    px(ctx, 102, 138, 24, 4, "#e6c465"); // yellow towel on oven handle
    // Microwave + kettle on right counter
    px(ctx, 166, 108, 34, 22, "#e8e0cf");
    px(ctx, 170, 112, 20, 14, "#2d2c32");
    px(ctx, 210, 106, 12, 18, "#e6e2d8");

    // Wooden dining table & chairs (photo_3)
    drawRoomShadow(ctx, 218, 264, 44, 10);
    px(ctx, 174, 212, 88, 46, "#3d2c20");
    px(ctx, 178, 216, 80, 38, "#e0d0b4");
    px(ctx, 182, 220, 72, 30, "#ede3d0");
    px(ctx, 198, 228, 12, 12, "#ff6b8b"); // strawberries/bowl
    // Twix food & water bowls near kitchen corner (photo_3!)
    pixelDisc(ctx, 74, 184, 10, 6, "#8fa898", 2);
    pixelDisc(ctx, 74, 183, 6, 4, "#6e4e34", 2);
    pixelDisc(ctx, 102, 184, 10, 6, "#d8ded8", 2);
    pixelDisc(ctx, 102, 183, 6, 4, "#7cc4ed", 2);

    // Cozy white sofa draped in brown floral throw blanket (photo_3!)
    drawRoomShadow(ctx, 434, 270, 88, 10);
    px(ctx, 348, 198, 172, 70, "#2f221d");
    px(ctx, 352, 202, 164, 62, "#ede8e0");
    // Brown floral throw blanket
    px(ctx, 376, 204, 122, 48, "#613d30");
    [[388, 214], [428, 224], [468, 216], [408, 238], [452, 238]].forEach(([bx, by]) => {
      px(ctx, bx, by, 14, 4, "#b8907d");
      px(ctx, bx + 4, by - 2, 6, 8, "#a17a68");
    });
    // Plush blue octopus toy on sofa (photo_3!)
    pixelDisc(ctx, 484, 222, 8, 6, "#3892c7", 2);
    px(ctx, 481, 221, 2, 2, "#1c1c24");
    px(ctx, 486, 221, 2, 2, "#1c1c24");

    // TV stand opposite sofa (center-south living)
    drawRoomShadow(ctx, 434, 412, 62, 7);
    px(ctx, 376, 386, 116, 26, "#33221a");
    px(ctx, 380, 390, 108, 18, "#8c6548");
    px(ctx, 398, 372, 72, 20, "#191c24");
    px(ctx, 402, 376, 64, 12, "#2f4e73"); // movie glow screen

    // Entryway dresser + mirror (photo_7!)
    px(ctx, 344, 120, 96, 38, "#3d332c");
    px(ctx, 348, 124, 88, 30, "#ebe4d8");
    px(ctx, 356, 70, 72, 46, "#bfb4a3");
    px(ctx, 362, 76, 60, 34, "#8eaec7");

    // Bedroom mint-green duvet bed (photo_4!)
    drawRoomShadow(ctx, 796, 236, 74, 10);
    px(ctx, 724, 138, 148, 96, "#4a3324");
    px(ctx, 728, 142, 140, 26, "#d9c4b0"); // pillows
    px(ctx, 728, 168, 140, 62, "#87c998"); // mint duvet
    px(ctx, 734, 174, 128, 16, "#a6e0b4");
    // Bedroom wooden chair
    px(ctx, 682, 198, 28, 32, "#4a2e1a");
    px(ctx, 686, 202, 20, 14, "#b88248");
    px(ctx, 686, 218, 20, 10, "#e6d8be");

    // Peach wardrobe (photo_5)
    px(ctx, 880, 126, 46, 152, "#4a3630");
    px(ctx, 884, 130, 38, 144, "#e0bca8");
    px(ctx, 888, 138, 14, 126, "#9fb8cc"); // mirror door

    // Partition walls separating bedroom & bathroom
    px(ctx, 636, 16, 10, 224, "#3b2c26");
    px(ctx, 636, 322, 292, 10, "#3b2c26");

    // Bathroom rounded glass shower cabin + sink + toilet + Twix litter box (photo_6!)
    px(ctx, 780, 340, 120, 96, "#586870");
    px(ctx, 786, 346, 108, 84, "#c9e2eb");
    px(ctx, 790, 350, 44, 76, "#e8f7ff");
    px(ctx, 842, 346, 4, 84, "#9cb8c4");
    // Sink vanity
    px(ctx, 668, 344, 58, 36, "#423a35");
    px(ctx, 672, 348, 50, 28, "#f5f5f5");
    px(ctx, 686, 354, 22, 14, "#b8d6e6");
    // Toilet
    pixelDisc(ctx, 692, 448, 18, 22, "#423e3b", 2);
    pixelDisc(ctx, 692, 446, 14, 18, "#f5f5f5", 2);
    // Twix's Litter Box + scoop (photo_6!)
    px(ctx, 742, 446, 68, 42, "#202430");
    px(ctx, 746, 450, 60, 34, "#405c78");
    px(ctx, 750, 454, 52, 26, "#a4ba9e");
    px(ctx, 754, 456, 10, 6, "#d4e0ce");
    px(ctx, 804, 442, 8, 20, "#d8dee6"); // litter scoop

    // Vkusno i Tochka delivery bag near front door!
    drawRoomShadow(ctx, 352, 488, 18, 6);
    px(ctx, 338, 456, 28, 32, "#3b2314");
    px(ctx, 341, 459, 22, 26, "#c4945e");
    px(ctx, 347, 466, 10, 10, "#e64a2e");
    px(ctx, 349, 469, 6, 4, "#389c4c");

    drawRoomShell(ctx, room, 118, "#291e1a", "#524037", room.w / 2, 92);
    drawPottedPlant(ctx, 594, 146, 0);
    return c;
  }

  const APARTMENT_ROOM = {
    id: "apartment",
    title: "НАША КВАРТИРА · ПЕРМЬ",
    w: 960,
    h: 560,
    spawnX: 480,
    spawnY: 470,
    floorColor: "#c9baa6",
    bgColor: "#1d1412",
    labels: [
      { x: 158, y: 102, text: "КУХНЯ", color: "#fff2cc", size: 12, outline: "#3b2416" },
      { x: 790, y: 102, text: "СПАЛЬНЯ", color: "#ffd6e0", size: 12, outline: "#4d1a24" },
      { x: 776, y: 422, text: "ЛОТОК ТВИКС", color: "#d2f5d8", size: 12, outline: "#1a2822" },
      { x: 480, y: 514, text: "▼ ВЫХОД", color: "#fff5e0", size: 12, outline: "#3b1c14" },
    ],
    colliders: [
      { x: 0, y: 0, w: 960, h: 118 },
      { x: 0, y: 0, w: 32, h: 560 },
      { x: 928, y: 0, w: 32, h: 560 },
      { x: 0, y: 528, w: 430, h: 32 },
      { x: 530, y: 528, w: 430, h: 32 },
      { x: 38, y: 118, w: 232, h: 48 },
      { x: 174, y: 212, w: 88, h: 48 },
      { x: 348, y: 198, w: 172, h: 70 },
      { x: 376, y: 380, w: 116, h: 34 },
      { x: 344, y: 118, w: 96, h: 42 },
      { x: 636, y: 0, w: 12, h: 240 },
      { x: 636, y: 322, w: 292, h: 12 },
      { x: 724, y: 138, w: 148, h: 96 },
      { x: 880, y: 126, w: 48, h: 152 },
      { x: 780, y: 340, w: 120, h: 96 },
      { x: 668, y: 344, w: 58, h: 36 },
      { x: 742, y: 446, w: 68, h: 42 },
    ],
    interactables: [
      {
        id: "apt_exit",
        kind: "exit",
        x: 480,
        y: 500,
        radius: 56,
        badge: "ВЫХОД",
        title: "Выйти во двор дома",
        actionText: "ВЫЙТИ",
      },
      {
        id: "apt_movie",
        kind: "room_pose",
        poseId: "apt_movie",
        shortLabel: "КИНОВЕЧЕР",
        x: 434,
        y: 312,
        radius: 74,
        badge: "ДИВАН И ФИЛЬМ",
        title: "Устроиться под пледом с фильмом и вкусняшками",
        actionText: "СМОТРЕТЬ",
      },
      {
        id: "apt_delivery",
        kind: "ritual_pickup",
        itemId: "vkusno_delivery",
        shortLabel: "ВКУСНО И ТОЧКА",
        x: 352,
        y: 468,
        radius: 62,
        badge: "ДОСТАВКА",
        title: "Забрать пакет из «Вкусно — и точка»",
        actionText: "ЗАБРАТЬ",
      },
      {
        id: "apt_rps_twix",
        kind: "perm_game",
        gameId: "rps_twix",
        shortLabel: "ЛОТОК ТВИКС",
        x: 776,
        y: 488,
        radius: 76,
        badge: "МИНИ-БОСС КНБ",
        title: "Сыграть в «Камень, ножницы, бумага»: кто убирает лоток?",
        actionText: "ИГРАТЬ",
      },
      {
        id: "apt_kitchen",
        kind: "flavor",
        shortLabel: "ЧАЙ И УЮТ",
        x: 158,
        y: 196,
        radius: 60,
        badge: "БЕЛАЯ КУХНЯ",
        title: "Заварить две кружки чая с лимоном",
        text: "На кухне всегда пахнет уютом, чаем с лимоном и любимыми завтраками вдвоём.",
        actionText: "ОСМОТРЕТЬ",
      },
      {
        id: "apt_calendar",
        kind: "calendar",
        shortLabel: "АЛЬБОМ",
        x: 796,
        y: 256,
        monthIdx: 1,
        radius: 64,
        badge: "ПЕРЕЕЗД В ПЕРМЬ",
        title: "Открыть воспоминания февраля",
        actionText: "ОТКРЫТЬ",
      },
    ],
    drawBackground(ctx, t) {
      if (!aptCanvas) aptCanvas = buildApartmentStatic(this);
      px(ctx, -320, -320, this.w + 640, this.h + 640, this.bgColor);
      ctx.drawImage(aptCanvas, 0, 0);
      // Animated cozy movie screen flicker
      const flick = Math.sin(t * 6) > 0 ? "#4f7ab0" : "#3a5c87";
      px(ctx, 404, 378, 60, 8, flick);
      pixelLightPool(ctx, 434, 344, 62, 34, "160,208,255", 0.14);
    },
    drawOverlay(ctx, t) {
      const p = 0.9 + 0.1 * Math.sin(t * 2);
      pixelLightPool(ctx, 210, 190, 92, 54, "255,244,210", 0.11 * p);
      pixelLightPool(ctx, 434, 240, 108, 60, "255,232,196", 0.10 * p);
    },
  };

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

    // 1. Sky + Perm residential buildings behind stands (photo_10!)
    px(ctx, 0, 0, room.w, 68, "#6a96c7");
    px(ctx, 64, 12, 92, 56, "#b5a69b");
    px(ctx, 468, 6, 148, 62, "#cfd4dc");
    px(ctx, 840, 10, 134, 58, "#9e543e");

    // 2. Red-black-white «АМКАР ПЕРМЬ» stadium stands (photo_10 & photo_12!)
    px(ctx, 0, 62, room.w, 108, "#e6e8ec");
    for (let sy = 68; sy < 164; sy += 10) px(ctx, 0, sy, room.w, 3, "#c0c5ce");
    // Bold red & black seat bands
    px(ctx, 110, 82, 340, 26, "#c8232c");
    px(ctx, 146, 112, 280, 16, "#1f1f26");
    px(ctx, 630, 82, 340, 26, "#c8232c");
    px(ctx, 650, 112, 290, 16, "#1f1f26");
    // Yellow stadium stairs (photo_10!)
    [220, 480, 600, 860].forEach((sx) => px(ctx, sx, 62, 16, 108, "#f0c832"));

    // Scoreboard clock upper-left (photo_11!)
    px(ctx, 40, 16, 76, 48, "#1c1f28");
    px(ctx, 44, 20, 68, 40, "#2f3645");
    pixelDisc(ctx, 78, 40, 14, 14, "#111", 2);
    pixelDisc(ctx, 78, 40, 11, 11, "#fff", 2);

    // Track perimeter + red-and-white team dugouts (photo_10!)
    px(ctx, 0, 170, room.w, 46, "#8c8f96");
    px(ctx, 110, 176, 184, 34, "#c8232c");
    for (let dx = 140; dx < 280; dx += 52) px(ctx, dx, 176, 26, 34, "#f5f5f5");
    px(ctx, 786, 176, 184, 34, "#c8232c");
    for (let dx = 816; dx < 960; dx += 52) px(ctx, dx, 176, 26, 34, "#f5f5f5");

    // 3. Lush Stadion Zvezda football pitch with mowed stripes
    for (let gx = 0; gx < room.w; gx += 64) {
      px(ctx, gx, 216, 64, room.h - 216, (gx / 64) % 2 === 0 ? "#42963a" : "#4ca343");
    }
    // Pitch markings
    px(ctx, 48, 228, room.w - 96, 4, "#f5faf2");
    px(ctx, 48, 228, 4, room.h - 270, "#f5faf2");
    px(ctx, room.w - 52, 228, 4, room.h - 270, "#f5faf2");
    px(ctx, 48, room.h - 46, room.w - 96, 4, "#f5faf2");
    // Center line & circle
    px(ctx, room.w / 2 - 2, 228, 4, room.h - 270, "#f5faf2");
    pixelRing(ctx, room.w / 2, 386, 66, 44, 4, 4, "#f5faf2", 2);
    // Right Penalty box & white Goalposts
    px(ctx, 796, 294, 236, 4, "#f5faf2");
    px(ctx, 796, 294, 4, 184, "#f5faf2");
    px(ctx, 796, 474, 236, 4, "#f5faf2");
    pixelDisc(ctx, 886, 386, 6, 4, "#f5faf2", 2); // penalty spot
    // Goalposts right end
    px(ctx, 1028, 326, 26, 120, "rgba(255,255,255,0.22)");
    px(ctx, 1026, 322, 28, 6, "#ffffff");
    px(ctx, 1026, 444, 28, 6, "#ffffff");
    px(ctx, 1026, 322, 6, 128, "#ffffff");

    // Left Goalposts
    px(ctx, 26, 326, 26, 120, "rgba(255,255,255,0.22)");
    px(ctx, 26, 322, 28, 6, "#ffffff");
    px(ctx, 26, 444, 28, 6, "#ffffff");
    px(ctx, 48, 322, 6, 128, "#ffffff");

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
      {
        id: "zv_exit",
        kind: "exit",
        x: 540,
        y: 544,
        radius: 60,
        badge: "ВЫХОД",
        title: "Выйти со стадиона «Звезда»",
        actionText: "ВЫЙТИ",
      },
      {
        id: "zv_penalty",
        kind: "perm_game",
        gameId: "zvezda_shot",
        shortLabel: "В ДЕВЯТКУ!",
        x: 886,
        y: 386,
        radius: 78,
        badge: "ПОЛЕ «ЗВЕЗДЫ»",
        title: "Пробить в девятку в форме «Амкара» #23!",
        actionText: "БИТЬ",
      },
      {
        id: "zv_dugout",
        kind: "flavor",
        shortLabel: "СКАМЕЙКА",
        x: 204,
        y: 238,
        radius: 66,
        badge: "АМКАР ПЕРМЬ",
        title: "Посидеть у тренерской скамейки",
        text: "Красно-чёрная скамейка «Амкара». Отсюда слышно, как ревут трибуны на каждом голе!",
        actionText: "ОСМОТРЕТЬ",
      },
      {
        id: "zv_calendar",
        kind: "calendar",
        shortLabel: "СЕНТЯБРЬ",
        x: 540,
        y: 256,
        monthIdx: 8,
        radius: 64,
        badge: "ПОБЕДНАЯ СЕРИЯ",
        title: "Открыть воспоминания сентября",
        actionText: "ОТКРЫТЬ",
      },
    ],
    drawBackground(ctx, t) {
      if (!zvezdaCanvas) zvezdaCanvas = buildZvezdaStatic(this);
      px(ctx, -320, -320, this.w + 640, this.h + 640, this.bgColor);
      ctx.drawImage(zvezdaCanvas, 0, 0);
      // Animated cheering fans in stands + Dasha waving!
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
      // Ball resting on penalty spot
      pixelDisc(ctx, 886, 386, 7, 7, "#1a1c22", 2);
      pixelDisc(ctx, 886, 386, 5, 5, "#ffffff", 2);
    },
    drawOverlay(ctx, t) {
      const p = 0.88 + 0.12 * Math.sin(t * 2.2);
      pixelLightPool(ctx, 540, 386, 220, 120, "255,248,214", 0.08 * p);
    },
  };

  /* ==========================================================================
     ROOM 3: magnit (960x560) — Bright Perm Magnit grocery store
     ========================================================================== */
  let magnitCanvas = null;

  function buildMagnitStatic(room) {
    const PK = window.PixelKit;
    const c = document.createElement("canvas");
    c.width = room.w;
    c.height = room.h;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    if (PK && PK.tileFloor) {
      PK.tileFloor(ctx, 32, 118, room.w - 64, room.h - 150, {
        tileSize: 18, c1: "#eef1f4", c2: "#e1e6ec", grout: "#bcc4cf", hi: "#ffffff",
      }, 2);
    } else {
      px(ctx, 32, 118, room.w - 64, room.h - 150, "#e6ebf0");
    }

    // Iconic red-and-white Magnit top fascia wall
    px(ctx, 32, 16, room.w - 64, 102, "#f2f4f7");
    px(ctx, 32, 16, room.w - 64, 34, "#d9252e");
    px(ctx, 32, 50, room.w - 64, 6, "#ffffff");

    // Drink refrigerators left wall
    px(ctx, 64, 48, 220, 74, "#242d3b");
    px(ctx, 70, 54, 208, 62, "#9be0fa");
    for (let dx = 82; dx < 268; dx += 26) {
      px(ctx, dx, 62, 14, 20, "#ff595e");
      px(ctx, dx, 86, 14, 20, "#ffca3a");
    }

    // Snack & chips aisles center
    [[340, 210, 236, 48], [340, 316, 236, 48]].forEach(([ax, ay, aw, ah]) => {
      drawRoomShadow(ctx, ax + aw / 2, ay + ah + 2, aw / 2, 6);
      px(ctx, ax, ay, aw, ah, "#2a303d");
      px(ctx, ax + 4, ay + 4, aw - 8, ah - 8, "#d9252e");
      for (let sx = ax + 14; sx < ax + aw - 18; sx += 24) {
        px(ctx, sx, ay + 8, 16, 14, "#ffe066");
        px(ctx, sx, ay + 26, 16, 14, "#72efdd");
      }
    });

    // Twix wet food shelf right
    px(ctx, 668, 178, 198, 52, "#382b24");
    px(ctx, 672, 182, 190, 44, "#9e7c54");
    for (let sx = 684; sx < 848; sx += 24) {
      px(ctx, sx, 188, 16, 16, "#5d3fd3"); // purple cat food pouches
      px(ctx, sx, 206, 16, 14, "#3ba375");
    }

    // Checkout counter right-front
    px(ctx, 690, 356, 192, 54, "#2b2f3a");
    px(ctx, 694, 360, 184, 18, "#d9252e");
    px(ctx, 694, 378, 184, 28, "#f0f2f5");
    px(ctx, 736, 344, 32, 20, "#242936");

    drawRoomShell(ctx, room, 118, "#29181c", "#d9252e", room.w / 2, 96);
    return c;
  }

  const MAGNIT_ROOM = {
    id: "magnit",
    title: "МАГНИТ · ПЕРМЬ",
    w: 960,
    h: 560,
    spawnX: 480,
    spawnY: 468,
    floorColor: "#e6ebf0",
    bgColor: "#241317",
    labels: [
      { x: 480, y: 32, text: "МАГНИТ — ВКУСНЯШКИ ПЕРЕД КЛУБОМ", color: "#fff8f0", size: 12, outline: "#7d1118" },
      { x: 458, y: 196, text: "ЧИПСЫ И НАПИТКИ", color: "#ffe066", size: 12, outline: "#261a14" },
      { x: 766, y: 162, text: "КОРМ ДЛЯ ТВИКС", color: "#ffd6f0", size: 12, outline: "#2a1b3d" },
      { x: 480, y: 514, text: "▼ ВЫХОД", color: "#fff5e0", size: 12, outline: "#591318" },
    ],
    colliders: [
      { x: 0, y: 0, w: 960, h: 118 },
      { x: 0, y: 0, w: 32, h: 560 },
      { x: 928, y: 0, w: 32, h: 560 },
      { x: 0, y: 528, w: 430, h: 32 },
      { x: 530, y: 528, w: 430, h: 32 },
      { x: 340, y: 210, w: 236, h: 48 },
      { x: 340, y: 316, w: 236, h: 48 },
      { x: 668, y: 178, w: 198, h: 52 },
      { x: 690, y: 356, w: 192, h: 54 },
    ],
    interactables: [
      { id: "mag_exit", kind: "exit", x: 480, y: 500, radius: 56, badge: "ВЫХОД", title: "Выйти из «Магнита»", actionText: "ВЫЙТИ" },
      {
        id: "mag_snacks",
        kind: "ritual_pickup",
        itemId: "magnit_snacks",
        shortLabel: "ВКУСНЯШКИ",
        x: 458,
        y: 286,
        radius: 76,
        badge: "МАГНИТ · ШАГ 1",
        title: "Взять чипсы и попить для катки в «АРЕНЕ 24/7»",
        actionText: "ВЗЯТЬ",
      },
      {
        id: "mag_twix_food",
        kind: "flavor",
        shortLabel: "КОРМ ТВИКС",
        x: 766,
        y: 256,
        radius: 72,
        badge: "ПОЛКА ДЛЯ ТВИКС",
        title: "Взять влажный корм любимой кошке",
        text: "Денис: «Берём побольше влажного корма для нашей хозяйки Твикс!»",
        actionText: "ВЗЯТЬ",
      },
      {
        id: "mag_calendar",
        kind: "calendar",
        shortLabel: "ОКТЯБРЬ",
        x: 176,
        y: 162,
        monthIdx: 9,
        radius: 68,
        badge: "ЗАБОТА",
        title: "Открыть воспоминания октября",
        actionText: "ОТКРЫТЬ",
      },
    ],
    drawBackground(ctx) {
      if (!magnitCanvas) magnitCanvas = buildMagnitStatic(this);
      px(ctx, -320, -320, this.w + 640, this.h + 640, this.bgColor);
      ctx.drawImage(magnitCanvas, 0, 0);
    },
    drawOverlay(ctx, t) {
      const p = 0.92 + 0.08 * Math.sin(t * 2.2);
      pixelLightPool(ctx, 458, 286, 130, 62, "255,250,235", 0.09 * p);
    },
  };

  /* ==========================================================================
     ROOM 4: bakery_chudo (960x560) — Warm golden Perm bakery «Чудо»
     ========================================================================== */
  let chudoCanvas = null;

  function buildChudoStatic(room) {
    const PK = window.PixelKit;
    const c = document.createElement("canvas");
    c.width = room.w;
    c.height = room.h;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    if (PK && PK.tileFloor) {
      PK.tileFloor(ctx, 32, 118, room.w - 64, room.h - 150, {
        tileSize: 18, c1: "#f0dfc4", c2: "#e6d2b3", grout: "#bfa684", hi: "#fff4df",
      }, 2);
    } else {
      px(ctx, 32, 118, room.w - 64, room.h - 150, "#ebd8bc");
    }

    // Warm cream brick wall
    if (PK && PK.brickWall) {
      PK.brickWall(ctx, 32, 16, room.w - 64, 102, {
        out: "#3b2416", base: "#c9966b", shade: "#a8764f", hi: "#e0b38b", mortar: "#7a5338",
      }, 2);
    } else {
      px(ctx, 32, 16, room.w - 64, 102, "#c9966b");
    }

    // Brick Oven left
    px(ctx, 82, 74, 168, 128, "#381c12");
    px(ctx, 86, 78, 160, 120, "#b85535");
    px(ctx, 118, 124, 96, 56, "#241a1a");
    px(ctx, 126, 132, 80, 40, "#e86a1c");
    px(ctx, 136, 142, 60, 22, "#ffcf4d");

    // Oak shelves stacked with golden buns
    px(ctx, 310, 38, 360, 82, "#3d2212");
    px(ctx, 316, 44, 348, 70, "#6e4226");
    [64, 88, 110].forEach((sy) => {
      px(ctx, 316, sy, 348, 4, "#3b2010");
      for (let lx = 328; lx < 644; lx += 30) {
        px(ctx, lx, sy - 12, 22, 12, "#4a2810");
        px(ctx, lx + 2, sy - 10, 18, 9, "#e08e2d");
        px(ctx, lx + 4, sy - 9, 10, 3, "#ffd97d");
      }
    });

    // Long glass display counter with buns & casseroles
    drawRoomShadow(ctx, 490, 274, 188, 10);
    px(ctx, 304, 198, 372, 74, "#362012");
    px(ctx, 310, 204, 290, 38, "#fff2cf");
    for (let bx = 322; bx < 584; bx += 28) {
      px(ctx, bx, 212, 20, 12, "#d47a1e");
      px(ctx, bx + 4, 210, 12, 4, "#ffe07d");
      px(ctx, bx, 228, 20, 10, "#e8b856"); // casserole
    }
    px(ctx, 310, 244, 360, 24, "#8c5630");
    px(ctx, 314, 246, 352, 4, "#c98b5a");

    // Tea table right
    pixelDisc(ctx, 796, 296, 46, 28, "#3b2213", 2);
    pixelDisc(ctx, 796, 294, 42, 24, "#d49a64", 2);
    px(ctx, 778, 286, 12, 10, "#fff8f0");
    px(ctx, 804, 288, 12, 10, "#fff8f0");

    drawRoomShell(ctx, room, 118, "#291812", "#8c5630", room.w / 2, 96);
    drawPottedPlant(ctx, 856, 152, 0);
    return c;
  }

  const CHUDO_ROOM = {
    id: "bakery_chudo",
    title: "ПЕКАРНЯ «ЧУДО»",
    w: 960,
    h: 560,
    spawnX: 480,
    spawnY: 468,
    floorColor: "#ebd8bc",
    bgColor: "#241612",
    labels: [
      { x: 166, y: 58, text: "ПЕЧЬ «ЧУДА»", color: "#ffd980", size: 12, outline: "#3b170c" },
      { x: 490, y: 186, text: "БУЛОЧКИ И ЗАПЕКАНКА", color: "#fff2c2", size: 12, outline: "#3d2010" },
      { x: 480, y: 514, text: "▼ ВЫХОД", color: "#fff5e0", size: 12, outline: "#3b1c14" },
    ],
    colliders: [
      { x: 0, y: 0, w: 960, h: 118 },
      { x: 0, y: 0, w: 32, h: 560 },
      { x: 928, y: 0, w: 32, h: 560 },
      { x: 0, y: 528, w: 430, h: 32 },
      { x: 530, y: 528, w: 430, h: 32 },
      { x: 82, y: 118, w: 168, h: 84 },
      { x: 304, y: 198, w: 372, h: 74 },
      { x: 750, y: 268, w: 92, h: 56 },
    ],
    interactables: [
      { id: "ch_exit", kind: "exit", x: 480, y: 500, radius: 56, badge: "ВЫХОД", title: "Выйти из пекарни «Чудо»", actionText: "ВЫЙТИ" },
      {
        id: "ch_buns",
        kind: "ritual_pickup",
        itemId: "chudo_buns",
        shortLabel: "БУЛОЧКИ",
        x: 490,
        y: 304,
        radius: 80,
        badge: "ПЕКАРНЯ «ЧУДО» · ШАГ 2",
        title: "Взять булочки с варёной сгущёнкой и запеканку!",
        actionText: "КУПИТЬ",
      },
      {
        id: "ch_oven",
        kind: "flavor",
        shortLabel: "ТЕПЛО ПЕЧИ",
        x: 166,
        y: 234,
        radius: 70,
        badge: "СВЕЖАЯ ВЫПЕЧКА",
        title: "Погреться у жаркой печи",
        text: "Аромат корицы и тёплого теста! После «Чуда» дорога прямо в «АРЕНУ 24/7».",
        actionText: "ПОГРЕТЬСЯ",
      },
    ],
    drawBackground(ctx, t) {
      if (!chudoCanvas) chudoCanvas = buildChudoStatic(this);
      px(ctx, -320, -320, this.w + 640, this.h + 640, this.bgColor);
      ctx.drawImage(chudoCanvas, 0, 0);
      const fl = Math.sin(t * 10) > 0 ? 4 : 0;
      px(ctx, 144, 140 - fl, 44, 16 + fl, "#ffe066");
    },
    drawOverlay(ctx, t) {
      const p = 0.88 + 0.12 * Math.sin(t * 3.5);
      pixelLightPool(ctx, 166, 200, 108, 62, "255,176,84", 0.16 * p);
      pixelLightPool(ctx, 490, 260, 132, 54, "255,232,175", 0.10);
    },
  };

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

    // Dark cyber-club tile floor
    px(ctx, 32, 118, room.w - 64, room.h - 150, "#1a1d26");
    for (let tx = 32; tx < room.w - 32; tx += 32) {
      for (let ty = 118; ty < room.h - 32; ty += 32) {
        px(ctx, tx, ty, 30, 30, (tx + ty) % 64 === 0 ? "#222633" : "#1e222e");
      }
    }

    // Yellow-gold neon ceiling/wall glow strip (photo_21!)
    px(ctx, 32, 16, room.w - 64, 102, "#12141c");
    px(ctx, 32, 16, room.w - 64, 8, "#f2d03b");
    px(ctx, 32, 108, room.w - 64, 10, "#242938");
    // Electric blue neon wall panels
    px(ctx, 84, 38, 180, 48, "#0f294d");
    px(ctx, 88, 42, 172, 40, "#1b4d8c");
    px(ctx, 776, 38, 180, 48, "#3d330e");
    px(ctx, 780, 42, 172, 40, "#b8961c");

    // 2 side-by-side PREMIUM 5h PCs center-north (photo_22 & photo_35!)
    drawRoomShadow(ctx, 520, 268, 140, 12);
    px(ctx, 380, 188, 280, 72, "#12141a");
    px(ctx, 384, 192, 272, 64, "#242936");
    // Red/black AK desk mats
    px(ctx, 398, 200, 108, 44, "#9e1c24");
    px(ctx, 534, 200, 108, 44, "#9e1c24");
    // Monitors
    px(ctx, 418, 176, 68, 24, "#0d0f14");
    px(ctx, 422, 180, 60, 16, "#2c786c"); // CS2 map glow
    px(ctx, 554, 176, 68, 24, "#0d0f14");
    px(ctx, 558, 180, 60, 16, "#b86b28");
    // RGB keyboards
    px(ctx, 426, 224, 52, 12, "#111");
    px(ctx, 562, 224, 52, 12, "#111");
    for (let kx = 428; kx < 476; kx += 8) {
      px(ctx, kx, 226, 6, 8, kx % 16 === 0 ? "#ff5c8a" : "#72efdd");
      px(ctx, kx + 136, 226, 6, 8, kx % 16 === 0 ? "#ffe066" : "#74b8ff");
    }
    // Red-black DXRacer gaming chairs behind desks (photo_21!)
    [452, 588].forEach((cx) => {
      px(ctx, cx - 22, 268, 44, 34, "#12141a");
      px(ctx, cx - 18, 272, 36, 26, "#b5212a");
      px(ctx, cx - 12, 274, 24, 22, "#1c1f29");
    });

    // Side booth desks (photo_21 neon corridor vibe)
    [[96, 240, 140, 64], [804, 240, 140, 64]].forEach(([bx, by, bw, bh]) => {
      px(ctx, bx, by, bw, bh, "#14161f");
      px(ctx, bx + 4, by + 4, bw - 8, bh - 8, "#282e3d");
      px(ctx, bx + 20, by + 16, 44, 18, "#3892d9");
      px(ctx, bx + 78, by + 16, 44, 18, "#f2d03b");
    });

    // Energy drink fridge bottom-left + Admin counter bottom-right
    px(ctx, 96, 404, 72, 56, "#161a24");
    px(ctx, 102, 410, 60, 44, "#286ea8");
    px(ctx, 796, 404, 140, 56, "#181a24");
    px(ctx, 800, 408, 132, 16, "#f2d03b");
    px(ctx, 800, 424, 132, 32, "#242938");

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
      {
        id: "ar_cs2",
        kind: "perm_game",
        gameId: "cs2_arena",
        shortLabel: "ИГРАТЬ В CS2",
        x: 520,
        y: 318,
        radius: 86,
        badge: "PREMIUM 5Ч",
        title: "Залететь вдвоём в CS2 клатч!",
        actionText: "В КАТКУ",
      },
      {
        id: "ar_fridge",
        kind: "flavor",
        shortLabel: "НАПИТКИ",
        x: 132,
        y: 382,
        radius: 64,
        badge: "ХОЛОДИЛЬНИК",
        title: "Взять энергетик или колу",
        text: "Холодные банки для пятичасовой ночной катки в «АРЕНЕ 24/7»!",
        actionText: "ОСМОТРЕТЬ",
      },
      {
        id: "ar_calendar",
        kind: "calendar",
        shortLabel: "НОЯБРЬ",
        x: 866,
        y: 378,
        monthIdx: 10,
        radius: 68,
        badge: "FACEIT 13:7",
        title: "Открыть воспоминания ноября",
        actionText: "ОТКРЫТЬ",
      },
    ],
    drawBackground(ctx, t) {
      if (!arenaCanvas) arenaCanvas = buildArenaStatic(this);
      px(ctx, -320, -320, this.w + 640, this.h + 640, this.bgColor);
      ctx.drawImage(arenaCanvas, 0, 0);
      // Monitor subtle pulse
      const glow = Math.sin(t * 5) > 0 ? "#43a89a" : "#2c786c";
      px(ctx, 424, 182, 56, 12, glow);
      px(ctx, 560, 182, 56, 12, Math.sin(t * 5 + 1) > 0 ? "#d98236" : "#b86b28");
    },
    drawOverlay(ctx, t) {
      const p = 0.9 + 0.1 * Math.sin(t * 2.5);
      pixelLightPool(ctx, 520, 260, 180, 96, "242,208,59", 0.10 * p);
      pixelLightPool(ctx, 180, 240, 110, 62, "74,168,255", 0.11 * p);
    },
  };

  /* ==========================================================================
     ROOM 6: dance_10studio (960x560) — Full-wall live mirror + Denis rest bench
     ========================================================================== */
  let danceCanvas = null;

  function buildDanceStatic(room) {
    const PK = window.PixelKit;
    const c = document.createElement("canvas");
    c.width = room.w;
    c.height = room.h;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    if (PK && PK.plankFloor) {
      PK.plankFloor(ctx, 32, 124, room.w - 64, room.h - 156, PK.PAL.wood.oak, 2);
    } else {
      px(ctx, 32, 124, room.w - 64, room.h - 156, "#c28f4a");
    }

    // Stylish studio dark plum-charcoal wall
    px(ctx, 32, 16, room.w - 64, 108, "#292233");
    px(ctx, 32, 16, room.w - 64, 6, "#ff7aa2");

    // Ballet barre along lower side walls
    px(ctx, 58, 224, 10, 180, "#593b26");
    px(ctx, 60, 224, 6, 180, "#d9a975");

    // Center highlighted dance floor mat
    px(ctx, 290, 200, 380, 210, "rgba(255,122,162,0.18)");
    px(ctx, 294, 204, 372, 202, "rgba(255,248,238,0.08)");

    // Lounge couch right where Denis rests after football training
    drawRoomShadow(ctx, 816, 292, 62, 10);
    px(ctx, 756, 222, 120, 68, "#2c1e2e");
    px(ctx, 760, 226, 112, 60, "#7d324d");
    px(ctx, 764, 232, 104, 18, "#a84568");

    // Big studio Bluetooth speaker left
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
    floorColor: "#c28f4a",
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
      {
        id: "d10_game",
        kind: "perm_game",
        gameId: "dance_10studio",
        shortLabel: "ТАНЦЕВАТЬ",
        x: 480,
        y: 300,
        radius: 90,
        badge: "10STUDIO · РИТМ",
        title: "Станцевать связку вместе с Дашей!",
        actionText: "ТАНЦЕВАТЬ",
      },
      {
        id: "d10_bench",
        kind: "room_pose",
        poseId: "dance_bench",
        shortLabel: "ДИВАНЧИК",
        x: 816,
        y: 316,
        radius: 74,
        badge: "ПОСЛЕ ТРЕНИРОВКИ",
        title: "Посидеть рядом с Денисом",
        actionText: "ПРИСЕСТЬ",
      },
      {
        id: "d10_calendar",
        kind: "calendar",
        shortLabel: "МАЙ",
        x: 186,
        y: 266,
        monthIdx: 4,
        radius: 62,
        badge: "ВОСПОМИНАНИЯ",
        title: "Открыть воспоминания мая",
        actionText: "ОТКРЫТЬ",
      },
    ],
    drawBackground(ctx, t, player, drawMirrorScene) {
      if (!danceCanvas) danceCanvas = buildDanceStatic(this);
      px(ctx, -320, -320, this.w + 640, this.h + 640, this.bgColor);
      ctx.drawImage(danceCanvas, 0, 0);

      // Full-wall live mirror reflecting actors!
      const mx = 140, my = 42, mw = 680, mh = 76;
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

      // Animated equalizer bars on speaker
      const eq = Math.round((Math.sin(t * 7.5) * 0.5 + 0.5) * 14);
      px(ctx, 120, 210 - eq, 6, 4 + eq, "#ff5c8a");
      px(ctx, 129, 206 - (14 - eq), 6, 8 + (14 - eq), "#ffe066");
      px(ctx, 138, 210 - Math.round(eq * 0.6), 6, 4 + Math.round(eq * 0.6), "#72efdd");

      // Denis resting on couch cheering!
      if (window.PixelSprites && window.PixelSprites.drawCharacter) {
        window.PixelSprites.drawCharacter(ctx, "denis", 800, 200, 2.0, 0, "spring", true, "left", { t });
      }
    },
    drawOverlay(ctx, t) {
      const p = 0.9 + 0.1 * Math.sin(t * 3);
      pixelLightPool(ctx, 480, 300, 175, 92, "255,158,187", 0.10 * p);
    },
  };

  /* ==========================================================================
     ROOM 7: tsum_ddx (1360x680) — Matches photo_29..32
     Purple & Orange neon «DDX athletic» + panoramic «ОТЕЛЬ УРАЛ» window
     + Vkusno i Tochka zone + ALL 5 GymCanvasGames workout stations!
     ========================================================================== */
  let ddxStaticCanvas = null;

  function buildDdxStatic(room) {
    const PK = window.PixelKit;
    const c = document.createElement("canvas");
    c.width = room.w;
    c.height = room.h;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    // 1. West wing (Lobby / Vkusno i Tochka / Bar): sleek charcoal slate tile
    if (PK && PK.tileFloor) {
      PK.tileFloor(ctx, 40, 136, 520, 504, {
        tileSize: 18, c1: "#36333d", c2: "#2e2b36", grout: "#201e26", hi: "#474252",
      }, 2);
    } else {
      px(ctx, 40, 136, 520, 504, "#33303a");
    }

    // Iconic DDX orange accent runway strip across center-west floor (photo_31!)
    px(ctx, 512, 136, 48, 504, "#d95b1e");
    px(ctx, 516, 136, 40, 504, "#f0782e");
    px(ctx, 520, 136, 8, 504, "#ffa85c");

    // 2. Central & East gym floor: dark rubberized speckle gym flooring (photo_29 & 31)
    if (PK && PK.rubberFloor) {
      PK.rubberFloor(ctx, 560, 136, 760, 504, 2);
    } else {
      px(ctx, 560, 136, 760, 504, "#242630");
    }

    // Studio warm dark oak floor NE
    if (PK && PK.plankFloor) {
      PK.plankFloor(ctx, 920, 136, 400, 186, {
        out: "#3b2c22", base: "#6e4e34", shade: "#593e28", hi: "#8a6342", knot: "#4a3320",
      }, 2);
    } else {
      px(ctx, 920, 136, 400, 186, "#6e4e34");
    }

    // Industrial dark ceiling with orange linear LED strip (photo_31!)
    px(ctx, 40, 0, 1280, 34, "#15141c");
    px(ctx, 180, 10, 420, 8, "#ff7828");
    px(ctx, 184, 12, 412, 4, "#ffd494");
    px(ctx, 720, 10, 420, 8, "#8c2be6");
    px(ctx, 724, 12, 412, 4, "#e0b3ff");

    // North wall: DDX purple-and-charcoal slatted dividers (photo_29!)
    px(ctx, 40, 34, 520, 102, "#24222c");
    for (let sx = 460; sx < 556; sx += 10) {
      px(ctx, sx, 34, 6, 102, "#191820");
      px(ctx, sx + 2, 34, 2, 102, "#383445");
    }
    px(ctx, 560, 34, 360, 102, "#1e1a28");
    px(ctx, 920, 34, 400, 102, "#2b2030");

    // Glass entrance door left
    px(ctx, 70, 40, 84, 96, "#1f222e");
    px(ctx, 76, 46, 72, 88, "#582c8c");
    px(ctx, 82, 52, 28, 76, "#2c466e");
    px(ctx, 114, 52, 28, 76, "#2c466e");
    // Green EXIT sign
    px(ctx, 84, 26, 56, 16, "#143822");
    px(ctx, 86, 28, 52, 12, "#26ad5c");

    // Panoramic south windows overlooking night Perm & «ОТЕЛЬ УРАЛ» (photo_30!)
    px(ctx, 560, 640, 340, 40, "#121520");
    px(ctx, 568, 642, 324, 34, "#1e2038");
    px(ctx, 568, 642, 324, 6, "#8a2be2"); // purple LED window neon reflection!
    px(ctx, 640, 650, 168, 12, "#f0c832"); // warm glowing «ОТЕЛЬ УРАЛ» silhouette bar

    // Perimeter dark walls
    px(ctx, 0, 0, 40, 680, "#14131c");
    px(ctx, 1320, 0, 40, 680, "#14131c");
    px(ctx, 0, 640, 560, 40, "#14131c");
    px(ctx, 900, 640, 460, 40, "#14131c");

    // Studio dividers
    px(ctx, 910, 136, 18, 76, "#1a1824");
    px(ctx, 910, 296, 18, 36, "#1a1824");
    px(ctx, 910, 316, 410, 18, "#1a1824");

    // Glowing purple neon concrete pillars (photo_29 & 30!)
    [320, 880].forEach((cx) => {
      px(ctx, cx, 136, 20, 24, "#1f1d29");
      px(ctx, cx, 152, 20, 5, "#9c3dff");
    });

    return c;
  }

  const PLATE_RED = { out: "#3b151c", base: "#cf2732", spec: "#ff8c94" };
  const PLATE_BLUE = { out: "#17263d", base: "#2c6ec2", spec: "#99cbff" };

  const DDX_ROOM = {
    id: "tsum_ddx",
    title: "ЦУМ · DDX FITNESS",
    w: 1360,
    h: 680,
    spawnX: 112,
    spawnY: 172,
    floorColor: "#242630",
    bgColor: "#110f17",
    labels: [
      { x: 112, y: 38, text: "ВЫХОД", color: "#ffffff", size: 12, outline: "#113d22" },
      { x: 356, y: 42, text: "DDX ATHLETIC", color: "#ffe04a", size: 16, outline: "#3d1859" },
      { x: 724, y: 650, text: "ОТЕЛЬ УРАЛ", color: "#ffd84a", size: 12, outline: "#19122e" },
      { x: 265, y: 430, text: "БАР · ВКУСНО И ТОЧКА", color: "#ffab5c", size: 12, outline: "#26140c" },
    ],
    colliders: [
      { x: 0, y: 0, w: 1360, h: 136 },
      { x: 0, y: 0, w: 40, h: 680 },
      { x: 1320, y: 0, w: 40, h: 680 },
      { x: 0, y: 640, w: 1360, h: 40 },
      { x: 94, y: 432, w: 328, h: 114 },
      { x: 300, y: 224, w: 168, h: 86 },
      { x: 642, y: 142, w: 106, h: 52 },
      { x: 602, y: 304, w: 120, h: 66 },
      { x: 758, y: 304, w: 120, h: 66 },
      { x: 602, y: 416, w: 56, h: 58 },
      { x: 560, y: 556, w: 295, h: 68 },
      { x: 1134, y: 374, w: 178, h: 82 },
      { x: 1132, y: 526, w: 158, h: 76 },
      { x: 912, y: 136, w: 16, h: 74 },
      { x: 912, y: 296, w: 16, h: 36 },
      { x: 912, y: 316, w: 408, h: 16 },
    ],
    interactables: [
      { id: "ddx_exit", kind: "exit", x: 112, y: 152, radius: 52, badge: "ВЫХОД", title: "Выйти из ЦУМа", actionText: "ВЫЙТИ" },
      { id: "gym_reception", kind: "minigame", gameId: "bar", shortLabel: "БИТ-ШЕЙКЕР", x: 265, y: 572, radius: 70, badge: "ФИТНЕС-БАР", title: "Смешать коктейли вдвоём", actionText: "СМЕШАТЬ" },
      { id: "gym_lounge", kind: "room_pose", poseId: "ddx_lounge", shortLabel: "ДИВАНЫ", x: 384, y: 332, radius: 60, badge: "ЛАУНЖ", title: "Присесть отдохнуть вдвоём", actionText: "ПРИСЕСТЬ" },
      { id: "gym_mirror_calendar", kind: "calendar", shortLabel: "АВГУСТ", x: 785, y: 212, monthIdx: 7, radius: 70, badge: "НАШЕ ЗЕРКАЛО", title: "Открыть воспоминания августа", actionText: "ОТКРЫТЬ" },
      { id: "gym_rack", kind: "minigame", gameId: "kettlebell", shortLabel: "ГИРЯ", x: 695, y: 218, radius: 58, badge: "ЗЕЛЁНАЯ ГИРЯ", title: "Махи гирей у зеркала", actionText: "МАХИ" },
      { id: "gym_true", kind: "minigame", gameId: "true_machine", shortLabel: "ЖИМ НОГАМИ", x: 622, y: 492, radius: 64, badge: "ЖИМ НОГАМИ 45°", title: "Сделать подход на жиме ногами", actionText: "ЖАТЬ" },
      { id: "gym_treadmill", kind: "minigame", gameId: "treadmill", shortLabel: "БЕГ", x: 726, y: 538, radius: 66, badge: "БЕГОВАЯ ДОРОЖКА", title: "Пробежать 100 м с видом на «Отель Урал»", actionText: "БЕЖАТЬ" },
      { id: "gym_freeweights", kind: "minigame", gameId: "bench", shortLabel: "ЖИМ", x: 1148, y: 514, radius: 74, badge: "ЖИМ ЛЁЖА", title: "Выжать штангу 5 раз", actionText: "ЖАТЬ" },
      { id: "gym_studio", kind: "room_pose", poseId: "ddx_studio", shortLabel: "СТУДИЯ", x: 1068, y: 238, radius: 66, badge: "СТУДИЯ", title: "Потянуться вдвоём у зеркала", actionText: "РАСТЯЖКА" },
    ],

    drawBackground(ctx, t, player, drawMirrorScene) {
      if (!ddxStaticCanvas) ddxStaticCanvas = buildDdxStatic(this);
      px(ctx, -320, -320, this.w + 640, this.h + 640, this.bgColor);
      ctx.drawImage(ddxStaticCanvas, 0, 0);

      // Subtle purple & orange DDX ambient pools
      pixelLightPool(ctx, 268, 224, 96, 52, "255,130,45", 0.14);
      pixelLightPool(ctx, 760, 232, 120, 60, "156,66,255", 0.14);
      pixelLightPool(ctx, 1090, 468, 120, 60, "255,120,40", 0.12);

      // Live DDX wall mirrors
      [640, 944].forEach((mx) => {
        const mw = mx === 640 ? 260 : 232;
        px(ctx, mx - 4, 34, mw + 8, 98, "#1c1826");
        px(ctx, mx, 38, mw, 90, "#4c5f78");
        px(ctx, mx, 48, mw, 36, "#6982a3");
        if (drawMirrorScene && player && player.x > mx - 20 && player.x < mx + mw + 20 && player.y < 330) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(mx, 38, mw, 90);
          ctx.clip();
          ctx.globalAlpha = 0.56;
          drawMirrorScene(ctx, player.x, 120, mx, 38, mw, 90, t);
          ctx.restore();
        }
      });
    },

    getDepthObjects(t) {
      const list = [];
      // Counter bar (DDX athletic + Vkusno i Tochka vibe)
      list.push({
        y: 544,
        draw: (c) => {
          drawAshlar(c, 96, 488, 324, 52, ["#3d3448", "#30283a", "#4a3f57"], "#6d5f80", "#221c29", "#1d1824");
          px(c, 94, 444, 328, 46, "#1f1c26");
          px(c, 96, 446, 324, 16, "#ff7828");
          px(ctx, 96, 462, 324, 24, "#2d2838");
          px(c, 108, 434, 22, 18, "#c4945e"); // Vkusno i Tochka bag on counter!
          px(c, 114, 440, 10, 8, "#e64a2e");
          px(c, 160, 436, 12, 14, "#ff5c8a"); // shaker
          px(c, 180, 436, 12, 14, "#ffe066");
          px(c, 210, 428, 22, 22, "#2a3040"); // blender
          px(c, 96, 538, 324, 4, "#9c3dff"); // purple neon plinth
        },
      });
      // Lounge sofas
      list.push({
        y: 300,
        draw: (c) => {
          [[300, 72], [396, 72]].forEach(([sx, sw]) => {
            drawRoomShadow(c, sx + sw / 2, 286, sw / 2, 7);
            px(c, sx, 232, sw, 52, "#1f1928");
            px(c, sx + 4, 236, sw - 8, 44, "#6f2bd9");
            px(c, sx + 6, 238, sw - 12, 16, "#9c62ff");
          });
        },
      });
      // Kettlebell rack with lime-green kettlebell
      list.push({
        y: 196,
        draw: (c) => {
          drawRoomShadow(c, 695, 194, 52, 6);
          px(c, 642, 136, 106, 58, "#1b1d26");
          px(c, 646, 140, 98, 50, "#2f3445");
          pixelDisc(c, 666, 178, 9, 8, "#66b820", 2); // green kettlebell!
          pixelDisc(c, 694, 178, 8, 7, "#3a4052", 2);
          pixelDisc(c, 720, 178, 8, 7, "#282d3b", 2);
        },
      });
      // Strength machines
      [606, 668, 762, 824].forEach((mx) => {
        list.push({
          y: 364,
          draw: (c) => {
            drawRoomShadow(c, mx + 24, 362, 24, 5);
            px(c, mx, 306, 48, 56, "#1b1d26");
            px(c, mx + 6, 310, 36, 44, "#2c3142");
            px(c, mx + 14, 336, 20, 14, "#ff7828");
          },
        });
      });
      // Leg press 45°
      list.push({
        y: 476,
        draw: (c) => {
          drawRoomShadow(c, 630, 474, 28, 5);
          px(c, 602, 422, 54, 52, "#1c1f29");
          pixelSeg(c, 616, 464, 650, 432, 7, "#48526b");
          pixelDisc(c, 642, 438, 10, 10, PLATE_RED.base, 2);
          pixelDisc(c, 642, 438, 6, 6, PLATE_BLUE.base, 2);
        },
      });
      // 5 Technogym treadmills overlooking «ОТЕЛЬ УРАЛ» (photo_30!)
      for (let i = 0; i < 5; i++) {
        const tx = 566 + i * 56;
        list.push({
          y: 618,
          draw: (c) => {
            drawRoomShadow(c, tx + 21, 618, 22, 5);
            px(c, tx, 558, 42, 60, "#1a1d26");
            px(c, tx + 6, 562, 30, 40, "#2f3545");
            const off = Math.floor((t * 24) % 10);
            for (let py = 564 + off; py < 600; py += 10) px(c, tx + 8, py, 26, 2, "rgba(255,255,255,0.18)");
            px(c, tx + 4, 604, 34, 12, "#242938");
            px(c, tx + 8, 606, 22, 8, "#4ecdc4");
          },
        });
      }
      // Power rack + Bench press
      list.push({
        y: 456,
        draw: (c) => {
          drawRoomShadow(c, 1220, 452, 78, 7);
          px(c, 1152, 374, 140, 80, "#1a1c26");
          px(c, 1156, 378, 10, 72, "#2e3445");
          px(c, 1278, 378, 10, 72, "#2e3445");
          px(c, 1138, 410, 170, 5, "#dce6f5");
          px(c, 1144, 398, 8, 28, PLATE_RED.base);
          px(c, 1292, 398, 8, 28, PLATE_RED.base);
        },
      });
      list.push({
        y: 586,
        draw: (c) => {
          drawRoomShadow(c, 1200, 586, 58, 7);
          px(c, 1148, 548, 76, 26, "#2c3142");
          px(c, 1150, 548, 72, 4, "#ff7828");
          px(c, 1224, 524, 12, 62, "#1c1f29");
          if (window.__gymActive !== "bench") {
            px(c, 1228, 518, 4, 72, "#dce6f5");
            px(c, 1222, 522, 16, 10, PLATE_RED.base);
            px(c, 1222, 576, 16, 10, PLATE_RED.base);
          }
        },
      });
      return list;
    },

    drawExercise(ctx, gameId, lift, t) {
      const S = window.PixelSprites;
      if (!S || !S.drawCharacter) return;
      const L = Math.max(0, Math.min(1, lift || 0));
      const sc = 2.3;
      if (gameId === "bench") {
        const liftPx = Math.round(L * 12);
        S.drawCharacter(ctx, "denis", 1170, 524, sc, 0, "summer", false, "down", { t });
        px(ctx, 1188, 518 - liftPx, 5, 72, "#dce6f5");
        px(ctx, 1182, 520 - liftPx, 17, 11, PLATE_RED.base);
        px(ctx, 1182, 576 - liftPx, 17, 11, PLATE_RED.base);
        S.drawCharacter(ctx, "dasha", 1228, 518, sc, L > 0.6 ? 1 : 0, "summer", true, "left", { t });
      } else if (gameId === "kettlebell") {
        const dip = Math.round((1 - L) * 3);
        S.drawCharacter(ctx, "denis", 668, 176 + dip, sc, 0, "summer", false, "down", { t });
        pixelDisc(ctx, 686, 210 - L * 22, 9, 8, "#66b820", 2);
        S.drawCharacter(ctx, "dasha", 714, 178, sc, L > 0.6 ? 1 : 0, "summer", true, "left", { t });
      } else if (gameId === "treadmill") {
        const runF = (Math.floor(t * 9) % 4) + 1;
        S.drawCharacter(ctx, "dasha", 682, 540, sc, runF, "summer", false, "down", { t });
        S.drawCharacter(ctx, "denis", 738, 536, sc, runF, "summer", false, "down", { t });
      } else if (gameId === "true_machine") {
        S.drawCharacter(ctx, "dasha", 588, 412, sc, L > 0.5 ? 1 : 0, "summer", false, "right", { t });
        S.drawCharacter(ctx, "denis", 654, 424, sc, 0, "summer", true, "left", { t });
      } else if (gameId === "bar") {
        S.drawCharacter(ctx, "dasha", 228, 530 - Math.round(L * 3), sc, 0, "summer", false, "up", { t });
        S.drawCharacter(ctx, "denis", 268, 526 - Math.round((1 - L) * 3), sc, 0, "summer", false, "up", { t });
      }
    },

    drawGymLoungeSit(ctx, t) {
      const S = window.PixelSprites;
      if (!S || !S.drawCharacter) return;
      S.drawCharacter(ctx, "dasha", 316, 224, 2.0, 0, "summer", false, "down", { t });
      S.drawCharacter(ctx, "denis", 352, 220, 2.0, 0, "summer", false, "down", { t });
    },

    drawGymStudioStretch(ctx, t) {
      const S = window.PixelSprites;
      if (!S || !S.drawCharacter) return;
      const sway = Math.round(Math.sin(t * 3) * 3);
      S.drawCharacter(ctx, "dasha", 1020 + sway, 188, 2.2, 0, "summer", false, "right", { t });
      S.drawCharacter(ctx, "denis", 1076 - sway, 184, 2.2, 0, "summer", true, "left", { t });
    },

    drawOverlay(ctx, t) {
      const p = 0.9 + 0.1 * Math.sin(t * 2.2);
      pixelRing(ctx, 268, 22, 42, 8, 4, 3, `rgba(255,140,60,${(0.45 * p).toFixed(3)})`, 2);
      pixelRing(ctx, 760, 22, 46, 9, 4, 3, `rgba(170,80,255,${(0.45 * p).toFixed(3)})`, 2);
    },
  };

  /* ==========================================================================
     LIVE INTERIOR NPCs (including roaming Twix inside apartment!)
     ========================================================================== */
  const INTERIOR_NPC_SPECS = {
    apartment: [
      {
        id: "apt_twix",
        name: "Твикс",
        isCat: true,
        pts: [[246, 304], [430, 326], [568, 304], [326, 356]],
        speed: 36,
        quotes: [
          "Мяу! (Перевод: вы где были?! Погладьте меня и дайте влажный корм!)",
          "Мррр... мой диван с коричневым пледом самый уютный в Перми!",
          "Надеюсь, вы помните, что в КНБ лоток всегда достаётся Денису!",
        ],
      },
    ],
    zvezda_stadium: [
      {
        id: "zv_fan",
        name: "Болельщик «Амкара»",
        preset: "artem",
        mode: "winter",
        x: 344,
        y: 268,
        dir: "down",
        quotes: [
          "Денис, №23! Болельщики «Амкара» на месте — сегодня ждём пушку в девятку!",
          "Красно-чёрная форма сидит идеально!",
        ],
      },
    ],
    bakery_chudo: [
      {
        id: "ch_baker",
        name: "Пекарь",
        preset: "counter_baker",
        mode: "summer",
        x: 618,
        y: 294,
        dir: "left",
        quotes: [
          "Свежие булочки только из печи! Опять на пять часов в компьютерный клуб? Удачных каток!",
          "Запеканка сегодня особенно нежная!",
        ],
      },
    ],
    arena_pc: [
      {
        id: "ar_admin",
        name: "Админ АРЕНЫ",
        preset: "max",
        mode: "summer",
        x: 866,
        y: 472,
        dir: "left",
        quotes: [
          "PREMIUM на 5 часов оформлен! Ваши места готовы, удачи на Faceit!",
          "Если нужен второй заход — загляните в «Магнит» и «Чудо»!",
        ],
      },
    ],
    tsum_ddx: [
      {
        id: "ddx_trainer",
        name: "Тренер DDX",
        preset: "vika",
        mode: "gym",
        x: 590,
        y: 256,
        dir: "down",
        quotes: [
          "Добро пожаловать в DDX athletic! Беговая, штанга, гиря, тренажёр и жим ждут вас!",
          "Потрясающий вид на «Отель Урал» с кардио-линии, правда?",
        ],
      },
    ],
  };

  const npcStates = {};

  function getNpcList(roomId) {
    if (npcStates[roomId]) return npcStates[roomId];
    const specs = INTERIOR_NPC_SPECS[roomId] || [];
    const list = specs.map((sp, i) => ({
      ...sp,
      quote: sp.quotes[0] || "",
      cx: sp.pts ? sp.pts[0][0] : sp.x,
      cy: sp.pts ? sp.pts[0][1] : sp.y,
      wp: 1,
      pause: i * 0.7,
      dir: sp.dir || "down",
      frame: 0,
      walkDist: 0,
    }));
    npcStates[roomId] = list;
    return list;
  }

  function updateRoomNpcs(roomId, dt) {
    const list = getNpcList(roomId);
    for (let i = 0; i < list.length; i++) {
      const n = list[i];
      if (!n.pts || n.pts.length < 2) { n.frame = 0; continue; }
      if (n.pause > 0) { n.pause -= dt; n.frame = 0; continue; }
      const tg = n.pts[n.wp % n.pts.length];
      const dx = tg[0] - n.cx;
      const dy = tg[1] - n.cy;
      const d = Math.hypot(dx, dy);
      const step = Math.min(d, (n.speed || 30) * dt);
      if (d <= step) {
        n.cx = tg[0];
        n.cy = tg[1];
        n.wp = (n.wp + 1) % n.pts.length;
        n.pause = 1.8;
        n.frame = 0;
      } else {
        n.cx += (dx / d) * step;
        n.cy += (dy / d) * step;
        n.dir = Math.abs(dy) > Math.abs(dx) ? (dy > 0 ? "down" : "up") : (dx > 0 ? "right" : "left");
        n.walkDist = (n.walkDist + step) % 40;
        const st = Math.floor(n.walkDist / 10);
        n.frame = st === 0 ? 1 : (st === 2 ? 2 : 0);
      }
    }
  }

  function getRoomNpcDepthObjects(roomId, t, hideNpcs) {
    if (hideNpcs) return [];
    const S = window.PixelSprites;
    if (!S) return [];
    const list = getNpcList(roomId);
    return list.map((n) => {
      const fx = Math.round(n.cx / 2) * 2;
      const fy = Math.round(n.cy / 2) * 2;
      return {
        y: fy,
        draw: (ctx) => {
          if (n.isCat && S.drawPixelCat) {
            S.drawPixelCat(ctx, fx, fy - 18, 2, t, { facingLeft: n.dir === "left" });
          } else if (S.drawNpcCharacter) {
            S.drawNpcCharacter(ctx, n.preset, fx, fy, 2, n.frame, n.mode, n.dir);
          }
        },
      };
    });
  }

  function findNearRoomNpc(roomId, x, y, hideNpcs) {
    if (hideNpcs) return null;
    const list = getNpcList(roomId);
    let best = null;
    let bestD = 58;
    for (let i = 0; i < list.length; i++) {
      const n = list[i];
      const d = Math.hypot(x - n.cx, y - n.cy);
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
    tsum_ddx: DDX_ROOM,
  };

  window.PixelInteriors = {
    has(landmark) {
      return Boolean(landmark && INTERIORS[landmark]);
    },
    get(landmark) {
      return INTERIORS[landmark] || null;
    },
    updateRoomNpcs,
    getRoomNpcDepthObjects,
    findNearRoomNpc,
    getRoomNpcCount(roomId) {
      return (INTERIOR_NPC_SPECS[roomId] || []).length;
    },
  };
})();
