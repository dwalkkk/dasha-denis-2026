/* ==========================================================================
   trail.js — Открытый 2D-мир Зимней Перми 2026 («Даша и Денис»)
   3840×2560 (6×4 бесшовных чанка 640×640, масштаб 1:2 = 320×320 арт-px).
   Замёрзшая Кама и гранитная набережная со знаком «СЧАСТЬЕ НЕ ЗА ГОРАМИ»,
   Комсомольский проспект, ул. Ленина, Эспланада, ул. Сибирская,
   ул. Куйбышева, 7 знаковых зданий Перми, главная ёлка 2026,
   12 сундуков-месяцев, прогуливающаяся кошечка Твикс, 4 лавочки,
   2 полянки снежных ангелов, тёплые фонари, гирлянды и живые жители Перми.
   ========================================================================== */
(function () {
  "use strict";

  const W = 3840;
  const H = 2560;
  const CHUNK_SIZE = 640; // 6×4 = 24 чанка (320×320 арт-px, кратно 16 без единого шва)
  const CHUNKS_X = Math.ceil(W / CHUNK_SIZE);
  const CHUNKS_Y = Math.ceil(H / CHUNK_SIZE);

  // Совместимые константы контракта TrailWorld
  const INTRO = 320;
  const CH = 280;
  const HALF_X = W / 2; // 1920
  const HALF_Y = H / 2; // 1280
  const BLVD_X0 = 1840;
  const BLVD_X1 = 2000;

  // География Зимней Перми
  const KAMA_ICE_Y = 290;
  const EMBANK_Y0 = 290;
  const EMBANK_Y1 = 390;
  const HAPPINESS_POS = { x: 1920, y: 320 };

  // Сетка улиц Зимней Перми
  const ROAD_NAB_Y0 = 440, ROAD_NAB_Y1 = 530;       // Набережный проезд
  const ROAD_KOMS_Y0 = 1140, ROAD_KOMS_Y1 = 1260;   // Комсомольский проспект
  const ROAD_KUYB_Y0 = 1940, ROAD_KUYB_Y1 = 2040;   // ул. Куйбышева
  const ROAD_LEN_X0 = 880, ROAD_LEN_X1 = 980;       // ул. Ленина
  const ROAD_ESP_X0 = 1840, ROAD_ESP_X1 = 2000;     // Эспланада бульвар
  const ROAD_SIB_X0 = 2860, ROAD_SIB_X1 = 2960;     // ул. Сибирская

  const START_POS = { x: 640, y: 1200 };
  const CAR_START = { x: -9999, y: -9999 };
  const DIARY_POS = { x: 740, y: 1200 };

  const SNOW_ANGEL_LAWNS = [
    { x: 1120, y: 2160, r: 96, label: "Полянка для снежных ангелов" },
    { x: 2680, y: 2200, r: 96, label: "Полянка для снежных ангелов" },
  ];

  // Координаты 12 сундуков-месяцев (строго по #5 и #7)
  const CHEST_COORDS = [
    { x: 1140, y: 1020 }, // 0 Январь
    { x: 440,  y: 1180 }, // 1 Февраль
    { x: 1120, y: 420  }, // 2 Март
    { x: 920,  y: 1780 }, // 3 Апрель
    { x: 1920, y: 420  }, // 4 Май
    { x: 2580, y: 1060 }, // 5 Июнь
    { x: 3420, y: 1140 }, // 6 Июль
    { x: 3420, y: 1840 }, // 7 Август
    { x: 2520, y: 2120 }, // 8 Сентябрь
    { x: 1420, y: 2120 }, // 9 Октябрь
    { x: 1280, y: 1540 }, // 10 Ноябрь
    { x: 1920, y: 1820 }, // 11 Декабрь
  ];

  const BENCH_COORDS = [
    { x: 1640, y: 400,  variant: "classic",   withHeart: true  },
    { x: 1660, y: 1580, variant: "boulevard", withHeart: true  },
    { x: 2180, y: 1580, variant: "boulevard", withHeart: false },
    { x: 360,  y: 1340, variant: "classic",   withHeart: true  },
  ];

  // Главная площадка Эспланады вокруг ёлки
  const ESPLANADE_CENTER = { x: 1920, y: 1580 };

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hash2(x, y) {
    let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
    n = (n ^ (n >>> 13)) | 0;
    n = Math.imul(n, 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }

  function smoothNoise(x, y) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const u = fx * fx * (3 - 2 * fx);
    const v = fy * fy * (3 - 2 * fy);
    const a = hash2(ix, iy);
    const b = hash2(ix + 1, iy);
    const c = hash2(ix, iy + 1);
    const d = hash2(ix + 1, iy + 1);
    return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
  }

  /* -------------------- Сезон, районы, вода и дорожная сеть Перми -------------------- */
  function seasonAt() {
    return "winter";
  }

  // Winter stays on the map. Only the September–November memories
  // have local showers, with a soft transition back to snow.
  const autumnChests = CHEST_COORDS.slice(8, 11);
  function rainWeight(x, y, season, feather = 160) {
    let nearest = Infinity;
    for (const c of autumnChests) {
      nearest = Math.min(nearest, (x-c.x)**2 + (y-c.y)**2);
    }
    const u = clamp(.5 + (330 - Math.sqrt(nearest)) / (2 * feather), 0, 1);
    return u*u*(3-2*u);
  }

  function districtAt(wx, wy) {
    const x = typeof wx === "number" ? wx : START_POS.x;
    const y = typeof wy === "number" ? wy : START_POS.y;
    if (y < 480) {
      return { id: "embankment", name: "Набережная Камы", season: "winter" };
    }
    if (x >= 1620 && x <= 2220 && y >= 1340 && y <= 1940) {
      return { id: "esplanade", name: "Эспланада · Центр Перми", season: "winter" };
    }
    if (x < 940 && y < 1280) {
      return { id: "courtyard", name: "Наш двор · Пермь", season: "winter" };
    }
    if (x >= 940 && x < 2140 && y < 1200) {
      return { id: "zvezda", name: "Стадион «Звезда»", season: "winter" };
    }
    if (x >= 2140 && y < 1240) {
      return { id: "arena", name: "Квартал ARENA 24/7", season: "winter" };
    }
    if (x < 1540 && y >= 1280) {
      return { id: "dance", name: "Квартал 10studio", season: "winter" };
    }
    if (x >= 2460 && y >= 1240) {
      return { id: "tsum", name: "ЦУМ · DDX Fitness", season: "winter" };
    }
    return { id: "esplanade", name: "Эспланада · Центр Перми", season: "winter" };
  }

  function bridgeAt() {
    return false;
  }

  function isWaterAt(wx, wy, pad) {
    const p = pad || 0;
    return wy - p < KAMA_ICE_Y;
  }

  function distToSegment(px, py, ax, ay, bx, by) {
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy || 1;
    const t = clamp(((px - ax) * dx + (py - ay) * dy) / len2, 0, 1);
    return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
  }

  function distToPolyline(px, py, pts) {
    let best = Infinity;
    for (let i = 0; i < pts.length - 1; i++) {
      const d = distToSegment(px, py, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
      if (d < best) best = d;
    }
    return best;
  }

  // Тёплые расчищенные дорожки от всех подъездов, дверей, лавочек и сундуков к магистралям Перми
  const PARK_FOOTPATHS = [
    // Наш дом -> Комсомольский проспект (через уютный дворик Твикс)
    { hw: 34, pts: [[520, 924], [520, 1080], [520, 1180]] },
    { hw: 24, pts: [[440, 1080], [660, 1080]] },
    // Стадион «Звезда» -> Набережный проезд и Комсомольский проспект
    { hw: 44, pts: [[1360, 780], [1360, 970], [1360, 1180]] },
    { hw: 24, pts: [[1360, 960], [1160, 1020]] },
    // Полоса ритуала: Магнит -> Чудо -> ARENA 24/7
    { hw: 34, pts: [[2440, 860], [2440, 1020], [2440, 1180]] },
    { hw: 34, pts: [[2780, 860], [2780, 1020], [2780, 1180]] },
    { hw: 32, pts: [[2440, 1020], [2780, 1020]] },
    { hw: 38, pts: [[3260, 900], [3260, 1070], [3260, 1180]] },
    { hw: 22, pts: [[3260, 1070], [3420, 1140]] },
    // 10studio -> ул. Куйбышева и ул. Ленина
    { hw: 36, pts: [[680, 1700], [680, 1860], [680, 1980]] },
    { hw: 24, pts: [[680, 1810], [920, 1810]] },
    // ЦУМ · DDX Fitness -> ул. Куйбышева и ул. Сибирская
    { hw: 42, pts: [[3180, 1700], [3180, 1875], [3180, 1980]] },
    { hw: 24, pts: [[3180, 1840], [3420, 1840]] },
    // Прогулочный променад к набережной
    { hw: 24, pts: [[1120, 385], [1120, 450]] },
    { hw: 30, pts: [[1920, 380], [1920, 460]] },
    // Подходы к южным сундукам и полянкам
    { hw: 22, pts: [[1420, 2020], [1420, 2120]] },
    { hw: 22, pts: [[2520, 2020], [2520, 2120]] },
    { hw: 22, pts: [[1120, 2020], [1120, 2160]] },
    { hw: 22, pts: [[2680, 2020], [2680, 2200]] },
    { hw: 22, pts: [[1280, 1240], [1280, 1540]] },
    { hw: 22, pts: [[360, 1240], [360, 1340]] },
  ];

  // Возвращает: "embank" | "plaza" | "avenue" | "side" | "blvd_curb" | null
  function inRect(wx, wy, x0, y0, x1, y1) {
    return wx >= x0 && wx <= x1 && wy >= y0 && wy <= y1;
  }

  function roadTypeAt(wx, wy, skipCurbs) {
    if (wy < KAMA_ICE_Y) return null;

    // 1. Гранитный променад набережной Камы (y=290..390)
    if (wy >= EMBANK_Y0 + 18 && wy <= EMBANK_Y1 && wx >= 140 && wx <= W - 140) {
      return "embank";
    }
    if (!skipCurbs && wy > EMBANK_Y1 && wy <= EMBANK_Y1 + 8 && wx >= 140 && wx <= W - 140) {
      if (wx < ROAD_LEN_X0 || wx > ROAD_LEN_X1) {
        if (wx < ROAD_ESP_X0 || wx > ROAD_ESP_X1) {
          if (wx < ROAD_SIB_X0 || wx > ROAD_SIB_X1) return "blvd_curb";
        }
      }
    }

    // 2. Праздничная площадь Эспланады вокруг Новогодней ёлки
    const dxE = (wx - ESPLANADE_CENTER.x) / 290;
    const dyE = (wy - (ESPLANADE_CENTER.y + 42)) / 225;
    const dEsp = Math.hypot(dxE, dyE);
    if (dEsp <= 1.0) return "plaza";
    if (!skipCurbs && dEsp <= 1.055) {
      if (!inRect(wx, wy, ROAD_ESP_X0, 0, ROAD_ESP_X1, H)) return "blvd_curb";
    }

    // Небольшой круглый пятачок у «СЧАСТЬЕ НЕ ЗА ГОРАМИ»
    const dHap = Math.hypot(wx - HAPPINESS_POS.x, wy - (HAPPINESS_POS.y + 62));
    if (dHap <= 105) return "plaza";

    // 3. Главная сетка проспектов и улиц Перми
    const inEW =
      inRect(wx, wy, 200, ROAD_NAB_Y0, W - 200, ROAD_NAB_Y1) ||
      inRect(wx, wy, 190, ROAD_KOMS_Y0, W - 190, ROAD_KOMS_Y1) ||
      inRect(wx, wy, 210, ROAD_KUYB_Y0, W - 210, ROAD_KUYB_Y1);

    const inNS =
      inRect(wx, wy, ROAD_LEN_X0, EMBANK_Y1 - 6, ROAD_LEN_X1, 2240) ||
      inRect(wx, wy, ROAD_ESP_X0, EMBANK_Y1 - 6, ROAD_ESP_X1, 2280) ||
      inRect(wx, wy, ROAD_SIB_X0, EMBANK_Y1 - 6, ROAD_SIB_X1, 2240);

    if (inEW || inNS) return "avenue";

    // Каменный бордюр вдоль проспектов
    if (!skipCurbs) {
      const curbEW =
        inRect(wx, wy, 192, ROAD_NAB_Y0 - 8, W - 192, ROAD_NAB_Y1 + 8) ||
        inRect(wx, wy, 182, ROAD_KOMS_Y0 - 8, W - 182, ROAD_KOMS_Y1 + 8) ||
        inRect(wx, wy, 202, ROAD_KUYB_Y0 - 8, W - 202, ROAD_KUYB_Y1 + 8);
      const curbNS =
        inRect(wx, wy, ROAD_LEN_X0 - 8, EMBANK_Y1 - 6, ROAD_LEN_X1 + 8, 2248) ||
        inRect(wx, wy, ROAD_ESP_X0 - 8, EMBANK_Y1 - 6, ROAD_ESP_X1 + 8, 2288) ||
        inRect(wx, wy, ROAD_SIB_X0 - 8, EMBANK_Y1 - 6, ROAD_SIB_X1 + 8, 2248);
      if (curbEW || curbNS) return "blvd_curb";
    }

    // 4. Уютные дворовые и парковые тропинки
    for (let i = 0; i < PARK_FOOTPATHS.length; i++) {
      const fp = PARK_FOOTPATHS[i];
      if (distToPolyline(wx, wy, fp.pts) <= fp.hw) return "side";
    }

    return null;
  }

  function isRoadAt(wx, wy, pad) {
    const p = pad || 0;
    if (roadTypeAt(wx, wy)) return true;
    if (p <= 0) return false;
    return Boolean(
      roadTypeAt(wx + p, wy) ||
      roadTypeAt(wx - p, wy) ||
      roadTypeAt(wx, wy + p) ||
      roadTypeAt(wx, wy - p)
    );
  }

  /* -------------------- Запекание 1:2 тайлов и 2D-чанков 640×640 -------------------- */
  const chunkCache = new Array(CHUNKS_X * CHUNKS_Y).fill(null);
  let minimapBaseCanvas = null;
  let terrainAtlas = null;
  const TILE = 16;
  const VARIANTS = 16;

  function getTerrainAtlas() {
    if (terrainAtlas) return terrainAtlas;
    const PK = window.PixelKit;
    const snow = document.createElement("canvas");
    const path = document.createElement("canvas");
    snow.width = path.width = VARIANTS * TILE;
    snow.height = path.height = TILE;
    const g = snow.getContext("2d");
    const d = path.getContext("2d");
    for (let n = 0; n < VARIANTS; n++) {
      const ax = n * TILE;
      if (PK && PK.grassTile) {
        PK.grassTile(g, ax, 0, "winter", 73 + 19 * n, 1);
      } else {
        g.fillStyle = "#dce7f5";
        g.fillRect(ax, 0, TILE, TILE);
      }
      // Тёплая расчищенная зимняя дорожка с мягкими краями
      const rng = mulberry32((n + 17) * 1499);
      d.fillStyle = "#cbd5e4";
      d.fillRect(ax, 0, TILE, TILE);
      for (let i = 0; i < 4; i++) {
        const px = ax + Math.floor(rng() * 11);
        const py = 1 + Math.floor(rng() * 12);
        const w = 3 + Math.floor(rng() * 4);
        d.fillStyle = i % 2 === 0 ? "#dde5f0" : "#b8c4d6";
        d.fillRect(px, py, Math.min(w, ax + TILE - px), 2);
      }
      if (rng() > 0.25) {
        const px = ax + 2 + Math.floor(rng() * 10);
        const py = 2 + Math.floor(rng() * 10);
        d.fillStyle = "#eef4fc";
        d.fillRect(px, py, 2, 1);
        d.fillStyle = "#9fb0c8";
        d.fillRect(px, py + 1, 2, 1);
      }
    }
    terrainAtlas = { snow, path };
    return terrainAtlas;
  }

  // Тёплая зимняя каменная набережная и замёрзшая Кама (рисуется прямо в чанке y0 < 640!)
  function bakeKamaRiverAndEmbankment(ctx, x0, y0, aw, ah) {
    const iceTop = Math.max(0, Math.floor((0 - y0) / 2));
    const iceBot = Math.min(ah, Math.ceil((KAMA_ICE_Y + 26 - y0) / 2));
    if (iceBot <= 0 || iceTop >= ah) return;

    const wallY = Math.round((KAMA_ICE_Y - y0) / 2);

    // 1. Замёрзшая река Кама — многослойные зимние льды, сугробы и ледовые трещины
    for (let ay = iceTop; ay < Math.min(ah, wallY); ay++) {
      const wy = y0 + ay * 2;
      for (let ax = 0; ax < aw; ax += 2) {
        const wx = x0 + ax * 2;
        if (wy < 68) {
          // Дальний снежный берег Камы и уральские сосны-холмы на горизонте
          const ridge = 38 + Math.round(smoothNoise(wx / 260, 1.4) * 20 + Math.sin(wx / 190) * 6);
          if (wy < ridge - 10) {
            ctx.fillStyle = "#8da5c4";
          } else if (wy < ridge) {
            ctx.fillStyle = "#bfd0e5";
          } else {
            ctx.fillStyle = "#d9e6f6";
          }
          ctx.fillRect(ax, ay, 2, 1);
          continue;
        }
        const shoreDist = Math.min(wy - 68, KAMA_ICE_Y - wy);
        const n1 = smoothNoise(wx / 160, wy / 75);
        const n2 = smoothNoise(wx / 44 + 13, wy / 30 - 7);
        if (shoreDist < 22 + n2 * 18) {
          ctx.fillStyle = shoreDist < 10 ? "#eef5ff" : (n2 > 0.5 ? "#dbe8f7" : "#c7daf0");
        } else if (n1 > 0.68) {
          ctx.fillStyle = "#cbe0f5";
        } else if (n1 > 0.42) {
          ctx.fillStyle = "#a9cbe8";
        } else {
          ctx.fillStyle = "#8bb4da";
        }
        ctx.fillRect(ax, ay, 2, 1);

        // Тонкие кристаллические диагональные трещины и наметённые полоски снега на льду
        if (shoreDist > 26) {
          const crack = Math.abs(Math.sin((wx * 0.018 + wy * 0.045) + n1 * 2.2));
          if (crack > 0.996 && n2 > 0.35) {
            ctx.fillStyle = "#e8f4ff";
            ctx.fillRect(ax, ay, 2, 1);
          } else if (n2 > 0.80 && ((wx + wy) & 6) === 0) {
            ctx.fillStyle = "rgba(245, 251, 255, 0.55)";
            ctx.fillRect(ax, ay, 2, 1);
          }
        }
      }
    }

    // 2. Гранитная подпорная стенка набережной и кованое ограждение (y = 290..310)
    if (wallY >= -16 && wallY < ah + 16) {
      for (let ax = 0; ax < aw; ax += 2) {
        const wx = x0 + ax * 2;
        if (wx < 120 || wx > W - 120) continue;
        // Снежная кайма у кромки льда
        if (wallY - 2 >= 0 && wallY - 2 < ah) {
          ctx.fillStyle = "#edf5ff";
          ctx.fillRect(ax, wallY - 2, 2, 2);
        }
        // Тёмный цоколь гранита
        if (wallY >= 0 && wallY < ah) {
          ctx.fillStyle = "#3a4559";
          ctx.fillRect(ax, wallY, 2, 2);
        }
        // Светлая гранитная плита-парапет
        if (wallY + 2 >= 0 && wallY + 2 < ah) {
          const seam = ((wx / 24) | 0) & 1;
          ctx.fillStyle = (wx % 24) < 2 ? "#4d5a70" : (seam ? "#9aa7ba" : "#8e9cb0");
          ctx.fillRect(ax, wallY + 2, 2, 4);
        }
        // Чугунные перила и столбики со снежными шапками
        const isPost = Math.abs(wx % 64) < 6;
        if (wallY + 6 >= 0 && wallY + 6 < ah) {
          ctx.fillStyle = isPost ? "#262d3d" : "#3a4559";
          ctx.fillRect(ax, wallY + 6, 2, 2);
        }
        if (wallY + 1 >= 0 && wallY + 1 < ah && isPost) {
          ctx.fillStyle = "#262d3d";
          ctx.fillRect(ax, wallY - 4, 2, 10);
          ctx.fillStyle = "#eef6ff";
          ctx.fillRect(ax, wallY - 5, 2, 2);
        } else if (wallY - 2 >= 0 && wallY - 2 < ah) {
          ctx.fillStyle = "#2f384a";
          ctx.fillRect(ax, wallY - 2, 2, 1);
          ctx.fillStyle = "#dce9f8";
          ctx.fillRect(ax, wallY - 3, 2, 1);
        }
        // Тень на променаде (NW -> SE)
        if (wallY + 8 >= 0 && wallY + 8 < ah) {
          ctx.fillStyle = "rgba(18, 28, 48, 0.20)";
          ctx.fillRect(ax, wallY + 8, 2, 3);
        }
      }
    }
  }

  function bakeChunk(cx, cy) {
    const PK = window.PixelKit;
    const x0 = cx * CHUNK_SIZE;
    const y0 = cy * CHUNK_SIZE;
    const cw = Math.min(CHUNK_SIZE, W - x0);
    const ch = Math.min(CHUNK_SIZE, H - y0);
    const aw = Math.ceil(cw / 2); // 320 арт-px
    const ah = Math.ceil(ch / 2); // 320 арт-px

    const c = document.createElement("canvas");
    c.width = aw;
    c.height = ah;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    const T = TILE;
    const atlas = getTerrainAtlas();
    const originX = x0 / 2;
    const originY = y0 / 2;
    const tileVariant = (gx, gy) => Math.floor(hash2(gx + 317, gy - 149) * VARIANTS);

    // Запекаем бесшовную брусчатку в мировых арт-координатах
    const stoneLayer = document.createElement("canvas");
    stoneLayer.width = aw;
    stoneLayer.height = ah;
    const sCtx = stoneLayer.getContext("2d");
    sCtx.imageSmoothingEnabled = false;
    sCtx.translate(-originX, -originY);
    for (let ay = 0; ay < ah; ay += T) {
      for (let ax = 0; ax < aw; ax += T) {
        if (PK && PK.stonePathTile) {
          PK.stonePathTile(sCtx, originX + ax, originY + ay, "winter", 29, 1);
        } else {
          sCtx.fillStyle = "#c0cce0";
          sCtx.fillRect(originX + ax, originY + ay, T, T);
        }
      }
    }

    // 1. Зимний пушистый снежный покров 16×16
    for (let ay = 0; ay < ah; ay += T) {
      for (let ax = 0; ax < aw; ax += T) {
        const sx0 = tileVariant((originX + ax) / T, (originY + ay) / T) * T;
        ctx.drawImage(atlas.snow, sx0, 0, T, T, ax, ay, T, T);
      }
    }

    // 1б. Мягкие перемёты и светлые снежные полянки (делают Пермь живой, не плоской!)
    for (let ay = 0; ay < ah; ay += 4) {
      const wy = y0 + ay * 2 + 4;
      if (wy < KAMA_ICE_Y) continue;
      for (let ax = 0; ax < aw; ax += 4) {
        const wx = x0 + ax * 2 + 4;
        const patch = smoothNoise(wx / 140 + 5.1, wy / 140 - 3.7);
        const fine = smoothNoise(wx / 38 - 2.2, wy / 38 + 6.4);
        if (patch > 0.61 && fine > 0.43) {
          ctx.fillStyle = fine > 0.66 ? "rgba(250, 253, 255, 0.56)" : "rgba(182, 206, 236, 0.24)";
          ctx.fillRect(ax, ay, 4, 4);
        }
      }
    }

    // 2. Уличная сеть, гранитная набережная, площадь Эспланады и тёплые бордюры
    const curbTones = ["#6e7d96", "#7c8ca6", "#61708a", "#75859e"];
    for (let ay = 0; ay < ah; ay += 2) {
      const wy = y0 + ay * 2 + 2;
      if (wy < KAMA_ICE_Y) continue;
      for (let ax = 0; ax < aw; ax += 2) {
        const wx = x0 + ax * 2 + 2;
        const rt = roadTypeAt(wx, wy);
        if (!rt) continue;

        if (rt === "embank") {
          ctx.drawImage(stoneLayer, ax, ay, 2, 2, ax, ay, 2, 2);
          // Декоративный уральский бордюрный узор вдоль променада
          if (Math.abs(wy - 348) < 4 && (wx % 48) < 28) {
            ctx.fillStyle = "#b88a78";
            ctx.fillRect(ax, ay, 2, 2);
          }
        } else if (rt === "plaza") {
          ctx.drawImage(stoneLayer, ax, ay, 2, 2, ax, ay, 2, 2);
          // Праздничная красно-золотая розетка вокруг Главной ёлки Перми
          const dTree = Math.hypot(wx - ESPLANADE_CENTER.x, wy - (ESPLANADE_CENTER.y + 42));
          if (Math.abs(dTree - 118) < 6 || Math.abs(dTree - 66) < 4) {
            ctx.fillStyle = Math.abs(dTree - 118) < 6 ? "#b85c54" : "#d9a954";
            ctx.fillRect(ax, ay, 2, 2);
          } else if (dTree > 124 && ((wx + wy) % 32) < 4 && ((wx - wy + 4096) % 32) < 4) {
            ctx.fillStyle = "rgba(255, 232, 168, 0.22)";
            ctx.fillRect(ax, ay, 2, 2);
          }
        } else if (rt === "avenue") {
          // Уютные заснеженные городские проспекты с мягким укатанным центром
          const nearEWCenter =
            Math.abs(wy - (ROAD_NAB_Y0 + ROAD_NAB_Y1) * 0.5) < 22 ||
            Math.abs(wy - (ROAD_KOMS_Y0 + ROAD_KOMS_Y1) * 0.5) < 28 ||
            Math.abs(wy - (ROAD_KUYB_Y0 + ROAD_KUYB_Y1) * 0.5) < 24;
          const nearNSCenter =
            Math.abs(wx - (ROAD_LEN_X0 + ROAD_LEN_X1) * 0.5) < 22 ||
            Math.abs(wx - (ROAD_ESP_X0 + ROAD_ESP_X1) * 0.5) < 34 ||
            Math.abs(wx - (ROAD_SIB_X0 + ROAD_SIB_X1) * 0.5) < 22;

          ctx.drawImage(stoneLayer, ax, ay, 2, 2, ax, ay, 2, 2);
          // Лёгкий тон зимнего асфальта/укатанного гранита по центру полотна
          if (nearEWCenter || nearNSCenter) {
            ctx.fillStyle = "rgba(86, 102, 128, 0.24)";
            ctx.fillRect(ax, ay, 2, 2);
          }
          // Пунктирная разметка (еле видна под зимним инеем, но задаёт ритм проспекта!)
          const komsMid = Math.abs(wy - 1200) < 3 && (wx % 56) < 26 && (wx < 860 || (wx > 1000 && wx < 1820) || (wx > 2020 && wx < 2840) || wx > 2980);
          const kuybMid = Math.abs(wy - 1990) < 3 && (wx % 56) < 26 && (wx < 860 || (wx > 1000 && wx < 1820) || (wx > 2020 && wx < 2840) || wx > 2980);
          const espMid = Math.abs(wx - 1920) < 3 && (wy % 56) < 26 && wy > 560 && wy < 1120;
          if (komsMid || kuybMid || espMid) {
            ctx.fillStyle = "rgba(244, 240, 224, 0.42)";
            ctx.fillRect(ax, ay, 2, 2);
          }
        } else if (rt === "blvd_curb") {
          const blk = Math.abs(Math.floor((wx + wy) / 16));
          const seam = ((wx + wy + 8192) % 16) < 3;
          ctx.fillStyle = seam ? "#485468" : curbTones[blk % curbTones.length];
          ctx.fillRect(ax, ay, 2, 2);
          if (!seam && (((originY + ay) >> 1) & 1) === 0) {
            ctx.fillStyle = "#e8f2ff";
            ctx.fillRect(ax, ay, 2, 1);
          }
        } else if (rt === "side") {
          const gx = originX + ax;
          const gy = originY + ay;
          const srcX = tileVariant(Math.floor(gx / T), Math.floor(gy / T)) * T + (gx % T);
          const srcY = gy % T;
          ctx.drawImage(atlas.path, srcX, srcY, 2, 2, ax, ay, 2, 2);
          // Мягкая снежная бровка по краю дорожки
          const isEdge =
            !roadTypeAt(wx - 4, wy) || !roadTypeAt(wx + 4, wy) ||
            !roadTypeAt(wx, wy - 4) || !roadTypeAt(wx, wy + 4);
          if (isEdge && smoothNoise(wx / 16, wy / 16) > 0.50) {
            ctx.fillStyle = "#edf4ff";
            ctx.fillRect(ax, ay, 2, 2);
          }
        }
      }
    }

    // 3. Аккуратные пешеходные переходы на главных перекрёстках Перми
    const intersections = [
      { ix: 930,  iy: 485  },
      { ix: 1920, iy: 485  },
      { ix: 2910, iy: 485  },
      { ix: 930,  iy: 1200 },
      { ix: 1920, iy: 1200 },
      { ix: 2910, iy: 1200 },
      { ix: 930,  iy: 1990 },
      { ix: 1920, iy: 1990 },
      { ix: 2910, iy: 1990 },
    ];
    intersections.forEach(({ ix, iy }) => {
      if (ix + 120 < x0 || ix - 120 > x0 + cw || iy + 120 < y0 || iy - 120 > y0 + ch) return;
      const drawZebra = (zx, zy, horiz) => {
        if (roadTypeAt(zx, zy) !== "avenue") return;
        const ax = Math.round((zx - x0) / 2);
        const ay = Math.round((zy - y0) / 2);
        ctx.fillStyle = "rgba(246, 250, 255, 0.56)";
        for (let k = -18; k <= 14; k += 8) {
          if (horiz) {
            if (roadTypeAt(zx + k * 2, zy) === "avenue") ctx.fillRect(ax + k, ay - 5, 5, 10);
          } else {
            if (roadTypeAt(zx, zy + k * 2) === "avenue") ctx.fillRect(ax - 5, ay + k, 10, 5);
          }
        }
      };
      drawZebra(ix - 82, iy, false);
      drawZebra(ix + 82, iy, false);
      drawZebra(ix, iy - 76, true);
      drawZebra(ix, iy + 76, true);
    });

    // 4. Запекаем замёрзшую Каму и гранитную стенку поверх северной границы
    if (y0 < KAMA_ICE_Y + 64) {
      bakeKamaRiverAndEmbankment(ctx, x0, y0, aw, ah);
    }

    // 5. Мягкие синеватые пермские сумерки (персонажи и фонари остаются тёплыми и яркими!)
    ctx.save();
    ctx.fillStyle = "#263258";
    ctx.globalAlpha = 0.22;
    ctx.fillRect(0, 0, aw, ah);
    ctx.restore();

    // 6. Лёгкий контур 2-х уютных полянок для снежных ангелов (пушистый чистый снег)
    SNOW_ANGEL_LAWNS.forEach((ln) => {
      const lx = Math.round((ln.x - x0) / 2);
      const ly = Math.round((ln.y - y0) / 2);
      const r = Math.round(ln.r / 2);
      if (lx + r < 0 || lx - r > aw || ly + r < 0 || ly - r > ah) return;
      ctx.save();
      ctx.fillStyle = "rgba(248, 252, 255, 0.45)";
      for (let dy = -r; dy <= r; dy += 2) {
        const span = Math.floor(Math.sqrt(Math.max(0, r * r - dy * dy)) / 2) * 2;
        if (span > 0) ctx.fillRect(lx - span, ly + dy, span * 2, 2);
      }
      ctx.restore();
    });

    return c;
  }

  function getChunk(cx, cy) {
    if (cx < 0 || cx >= CHUNKS_X || cy < 0 || cy >= CHUNKS_Y) return null;
    const idx = cy * CHUNKS_X + cx;
    if (!chunkCache[idx]) chunkCache[idx] = bakeChunk(cx, cy);
    return chunkCache[idx];
  }

  /* -------------------- Отрисовка знака «СЧАСТЬЕ НЕ ЗА ГОРАМИ» -------------------- */
  function drawHappinessStandFallback(ctx, x, y, s, t) {
    const step = Math.max(1, Math.round(s || 2));
    const bx = Math.round(x / step) * step;
    const by = Math.round(y / step) * step;
    const px = (dx, dy, w, h, col) => {
      ctx.fillStyle = col;
      ctx.fillRect(bx + dx * step, by + dy * step, w * step, h * step);
    };
    const S = window.PixelSprites;
    if (S && S.drawUnifiedShadowWorld) {
      S.drawUnifiedShadowWorld(ctx, bx, by, step, {
        kind: "box", xLeft: -68, xRight: 68, yBase: 0, height: 26, scale: 0.28,
      });
    } else {
      ctx.fillStyle = "rgba(18, 24, 42, 0.26)";
      ctx.fillRect(bx - 64 * step, by - 2 * step, 136 * step, 12 * step);
    }

    // Длинный заснеженный гранитный подиум арт-объекта
    px(-70, -5, 140, 8, "#2b3242");
    px(-68, -4, 136, 5, "#6f7d94");
    px(-68, -4, 136, 2, "#9aa9c0");
    // Металлические опоры
    for (let ox = -60; ox <= 60; ox += 20) {
      px(ox - 1, -24, 3, 20, "#242b38");
      px(ox, -24, 1, 19, "#48536a");
    }
    // Яркий красный горизонтальный короб-балка под огромные буквы
    px(-68, -22, 136, 17, "#4d141c");
    px(-66, -20, 132, 13, "#c92434");
    px(-66, -20, 132, 2, "#e84a58");
    px(-66, -9, 132, 2, "#8f1926");
    // Снежок на верхнем ребре инсталляции
    for (let sx = -64; sx <= 54; sx += 14) {
      const sw = 8 + ((sx + 80) % 5);
      px(sx, -22, sw, 2, "#eef6ff");
      px(sx + 1, -23, Math.max(4, sw - 2), 1, "#ffffff");
    }
    // Мягкие тёплые прожекторы подсветки у подножия
    const pulse = 0.5 + 0.5 * Math.sin((t || 0) * 2.4);
    for (let lx = -54; lx <= 54; lx += 36) {
      px(lx - 2, -2, 5, 3, "#1f2430");
      px(lx - 1, -2, 3, 2, pulse > 0.45 ? "#fff0a8" : "#ffe07d");
    }
  }

  /* -------------------- Процедурные зимние деревья со сдвигом кроны и тенью NW->SE -------------------- */
  const forestSprites = new Map();
  const treeItems = new WeakMap();
  const buildingSilhouettes = new WeakMap();
  const solidDecorKinds = new Set(["gazebo", "house", "kiosk", "midrise5", "townhouse2"]);
  const isTree = (it) => it.kind === "pine" || it.kind === "birch" || it.kind === "round_tree";

  const BOUGHS = [
    [[0,0,-2,7,-1,13,3,18,4,26,2,31,4,36],[-1,12,-5,18,-11,20,-14,25,-14,29],[3,18,8,21,12,22,15,28],[4,25,-1,28,-6,32,-5,36],[2,31,7,33,10,37]],
    [[0,0,2,6,1,13,-2,18,-6,23,-7,30,-5,38],[1,11,6,16,8,23,12,27,12,33],[-5,22,-11,25,-15,25,-17,30],[-7,29,-11,32,-12,37],[8,23,5,28,5,33]],
    [[0,0,3,6,3,12,-1,17,-6,21,-10,28,-9,34],[-1,17,4,18,9,23,12,23,14,26],[-6,21,-11,22,-16,26,-18,31],[-9,27,-4,30,-3,36],[9,23,8,28,11,32]],
    [[0,0,-1,9,1,16,0,23,3,28,2,34,4,40],[1,15,-5,19,-9,25,-10,30],[0,22,5,23,10,29,9,34],[2,28,-3,31,-4,36],[2,34,7,36,8,39]],
    [[0,0,-3,5,-3,10,1,15,3,20,1,25,4,31],[-3,9,-7,14,-13,15,-16,19,-17,25],[1,15,8,16,13,20,16,25],[3,20,-4,23,-8,28,-7,32],[13,20,10,25,11,29]],
    [[0,0,2,6,0,12,0,17,-3,22,-3,28,-7,35],[0,12,-6,16,-10,17,-13,23,-12,28],[0,17,4,21,7,27,6,35],[-3,27,1,30,2,34],[4,21,10,22,14,26,15,32]],
  ];
  const NEEDLE_INKS = ["#304b51", "#385d58", "#46756a", "#698f7e", "#9db9a4"];
  const FIRS = [
    [37,7,14,1,[1,.86,.68,.49,.30],[.91,1,.62,.56,.27]],
    [40,12,11,-2,[.81,1,.85,.58,.28],[1,.77,.71,.47,.31]],
    [33,6,16,3,[1,.78,.62,.47],[.70,.96,.59,.35]],
    [36,13,14,-3,[.73,.98,.62,.37],[1,.64,.76,.32]],
    [32,6,12,0,[.90,1,.67,.40],[1,.78,.68,.34]],
    [39,9,13,2,[.82,1,.76,.60,.34],[1,.79,.84,.48,.25]],
  ];

  function bakeTree(kind, v, flip) {
    const canvas = document.createElement("canvas");
    const ox = 25, oy = 46;
    canvas.width = 60;
    canvas.height = 60;
    const g = canvas.getContext("2d", { willReadFrequently: true });
    g.imageSmoothingEnabled = false;
    const pine = kind === "pine", birch = kind === "birch";

    if (window.PixelSprites && window.PixelSprites.drawUnifiedShadowWorld) {
      window.PixelSprites.drawUnifiedShadowWorld(g, ox, oy, 1, {
        kind: "tree", rootR: 4, rx: pine ? 10 : 8, ry: 3, trunkH: pine ? 16 : 19,
      });
    } else {
      g.fillStyle = "rgba(18, 24, 42, 0.24)";
      g.fillRect(ox - 6, oy - 1, 20, 4);
    }

    const px = (x, h, w, d, col) => {
      g.fillStyle = col;
      g.fillRect(ox + Math.round(x), oy - Math.round(h), w, d);
    };
    const bark = birch
      ? ["#414553", "#737982", "#b5b4aa", "#e9dfc9", "#5b5860"]
      : ["#493f4a", "#725954", "#9b7562", "#c59a79", "#695660"];

    function stick(a, width, taper, snow) {
      const dots = [];
      for (let j = 2; j < a.length; j += 2) {
        const x0 = a[j - 2], h0 = a[j - 1], dx = a[j] - x0, dh = a[j + 1] - h0;
        const n = Math.max(Math.abs(dx), Math.abs(dh), 1);
        for (let i = 0; i < n || (i === n && j === a.length - 2); i++) {
          const u = i / n, life = (j / 2 - 1 + u) / (a.length / 2 - 1);
          dots.push([
            Math.round(x0 + dx * u),
            Math.round(h0 + dh * u),
            Math.max(1, Math.round(width + (taper - width) * life)),
            Math.abs(dx) > 0.7 * Math.abs(dh),
          ]);
        }
      }
      for (const [x, h, w] of dots) px(x - (w >> 1), h + (w >> 1), w, w, w === 1 ? bark[4] : bark[0]);
      for (let i = 0; i < dots.length; i++) {
        const [x, h, w, ledge] = dots[i], l = x - (w >> 1), top = h + (w >> 1);
        if (w >= 3) px(l + 1, top - 1, w - 2, w - 2, bark[birch ? 3 : 1]);
        if (w >= 4) px(l + 1, top - 1, 1, Math.max(1, w - 3), bark[2]);
        if (w >= 4 && i % 10 < 4) px(l + 1, h, 1, 1, bark[3]);
        if (birch && w >= 3 && i % 8 === 3) px(l + (i % 3 ? w - 2 : 0), h, 2, 1, bark[0]);
        if (snow && ledge && h > 10 && i % 12 > 2) {
          px(l, top + 1, Math.max(1, w - 1), 1, "#b6cadd");
          if (i % 12 > 4) px(l, top + 2, Math.max(1, w - 2), 1, "#f2eddb");
        }
      }
    }

    const rootWidth = birch ? 5 : 7;
    px(-8, 0, 15, 2, "#a4bacd");
    px(-6, 2, 11, 2, "#c6d9e3");
    px(-5, 3, 7, 2, "#edf0e7");
    stick([-rootWidth, 0, -3, 1, 0, 5], 2, 4, false);
    stick([rootWidth, 0, 3, 2, 0, 5], 2, 4, false);

    if (pine) {
      const [Ht, foot, span, lean, L, R] = FIRS[v];
      stick([0, 0, 0, 7, flip * lean, Math.round(Ht * 0.56), flip * lean, Ht - 1], 5, 1, false);
      for (let k = 0; k < L.length; k++) {
        const y = foot + Math.round(k * (Ht - foot - 6) / (L.length - 1));
        const cx = Math.round(lean * flip * (y / Ht));
        const left = Math.round(span * (flip < 0 ? R[k] : L[k]));
        const right = Math.round(span * (flip < 0 ? L[k] : R[k]));
        const rise = k === L.length - 1 ? Ht - y : Math.round((Ht - foot) / L.length) + 5;
        for (let x = -left; x <= right; x++) {
          const u = Math.abs(x) / (x < 0 ? left : right);
          const teeth = (Math.abs(x * 3 + k * 5) % 9 < 3) ? 1 : 0;
          const ridge = Math.round(rise * (1 - Math.pow(u, 0.74)));
          const hem = Math.round(2 * (1 - u)) + teeth - (u > 0.76 ? 2 : 0);
          const top = y + ridge, bot = y - 1 + hem;
          px(cx + x, top, 1, Math.max(1, top - bot + 1), NEEDLE_INKS[0]);
          if (top - bot > 1) px(cx + x, top - 1, 1, top - bot - 1, NEEDLE_INKS[1]);
          if (top - bot > 3) px(cx + x, top, 1, Math.max(1, Math.floor((top - bot) * 0.58)), NEEDLE_INKS[x < 0 ? 3 : 2]);
          if (x < 0 && (x + k * 2) % 6 === 0) px(cx + x, top, 2, 1, NEEDLE_INKS[4]);
          if (u < 0.9 && ((x + left + k * 3) % 11 > 1 || u < 0.2)) {
            px(cx + x, top + 1, 1, Math.min(3, top - bot + 1), "#afc7d4");
            if (x < 2 || u < 0.55) px(cx + x, top + 1, 1, 1, "#edf0e6");
          }
        }
      }
    } else {
      const limbs = BOUGHS[v].map((a) =>
        a.map((n, i) => Math.round(i % 2 ? n * (birch ? 1.03 : 1) : n * flip * (birch ? 0.76 : 1)))
      );
      for (let k = limbs.length - 1; k >= 0; k--) {
        const a = limbs[k], j = a.length - 4, x = a[j], h = a[j + 1];
        const out = Math.sign(a[j + 2] - x) || ((k % 2 ? 1 : -1) * flip);
        const q = k === 0 ? 4 : 3;
        stick([x, h, x - out * q, h + 2, x - out * (q + 1), h + 5 + (k + v) % 2], 2, 1, false);
        if (k % 2 === 0) stick([a[2], a[3], a[2] + out * 3, a[3] + 3, a[2] + out * 3, a[3] + 6], 1, 1, false);
        stick(a, k === 0 ? (birch ? 5 : 6) : 3, 1, true);
      }
      for (const a of limbs.slice(1)) {
        let best = 2, score = 0;
        for (let j = 2; j < a.length; j += 2) {
          const q = Math.abs(a[j] - a[j - 2]) / (1 + Math.abs(a[j + 1] - a[j - 1]));
          if (q > score) { best = j; score = q; }
        }
        if (score < 0.8) continue;
        const dx = a[best] - a[best - 2], dh = a[best + 1] - a[best - 1], len = Math.abs(dx);
        for (let i = 1; i < len; i++) {
          const x = a[best - 2] + Math.sign(dx) * i;
          const h = Math.round(a[best - 1] + dh * i / len) + 2;
          px(x, h, 1, 2, "#b7cbdc");
          px(x, h + 1, 1, 1, i % 5 === 0 ? "#dce4e8" : "#fbf2df");
        }
      }
    }

    px(-10, 0, 8, 2, "#b4cbd7");
    px(-9, 1, 6, 1, "#f5f2e7");
    px(-6, 2, 3, 1, "#e2e8e4");
    px(3, 0, 6, 2, "#c6d9df");
    px(4, 1, 4, 1, "#f5f2e7");
    px(9, 0, 2, 1, "#e7ebdf");

    const rgba = g.getImageData(0, 0, canvas.width, canvas.height).data;
    return { canvas, ox, oy, rgba };
  }

  function getTreeArt(item) {
    let art = treeItems.get(item);
    if (art) return art;
    const v = Math.floor(hash2(item.x, item.y) * 6);
    const flip = hash2(item.y + 53, item.x - 19) < 0.5 ? -1 : 1;
    const key = item.kind + ":" + v + ":" + flip;
    art = forestSprites.get(key);
    if (!art) {
      art = bakeTree(item.kind, v, flip);
      forestSprites.set(key, art);
    }
    treeItems.set(item, art);
    return art;
  }

  const forkHeight = 13;
  function treeLean(it, t, calm) {
    return calm ? 0 : ((window.WorldWind && window.WorldWind.getSway ? window.WorldWind.getSway(it.x, it.y, t) : Math.sin(t * 0.9 + it.x * 0.005)) || 0) * 0.036;
  }

  const crownCache = new Map();
  let artId = 0;
  function crownPose(art, q) {
    const key = (art.windId || (art.windId = ++artId)) * 128 + q;
    let c = crownCache.get(key);
    if (c) {
      crownCache.delete(key);
      crownCache.set(key, c);
      return c;
    }
    const w = art.canvas.width, h = art.oy - forkHeight, src = art.rgba;
    c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = false;
    const pixels = g.createImageData(w, h), dst = pixels.data;
    for (let y = 0; y < h; y++) {
      const drift = (h - y - 0.5) * q / 512;
      const shift = Math.floor(drift);
      const f = drift - shift;
      for (let x = 1; x < w - 1; x++) {
        const sx = x - shift;
        if (sx < 1 || sx >= w) continue;
        const k = (y * w + sx) * 4, d = (y * w + x) * 4;
        const a = src[k + 3] * (1 - f), b = src[k - 1] * f, coverage = a + b;
        if (!coverage) continue;
        dst[d + 3] = coverage;
        for (let j = 0; j < 3; j++) dst[d + j] = (src[k + j] * a + src[k - 4 + j] * b) / coverage;
      }
    }
    g.putImageData(pixels, 0, 0);
    if (crownCache.size >= 280) crownCache.delete(crownCache.keys().next().value);
    crownCache.set(key, c);
    return c;
  }

  function drawForestTree(ctx, item, t, calm) {
    const art = getTreeArt(item);
    if (!art) return;
    const sc = Math.max(1, Math.round(item.s || 3));
    const img = art.canvas, w = img.width, h = img.height;
    const x = Math.round(item.x / sc) * sc - art.ox * sc;
    const y = Math.round(item.y / sc) * sc - art.oy * sc;
    const lean = treeLean(item, t || 0, calm);
    const fork = art.oy - forkHeight;
    const q = Math.round(lean * 512);
    if (!q) ctx.drawImage(img, x, y, w * sc, h * sc);
    else {
      ctx.drawImage(img, 0, fork, w, h - fork, x, y + fork * sc, w * sc, (h - fork) * sc);
      ctx.drawImage(crownPose(art, q), x, y, w * sc, fork * sc);
    }
  }

  function coversPoint(art, x, y) {
    return x >= 0 && y >= 0 && x < art.canvas.width && y < art.canvas.height &&
      art.rgba[(y * art.canvas.width + x) * 4 + 3] >= 215;
  }

  function treeCovers(it, art, x, y, t, calm) {
    const sc = Math.max(1, Math.round(it.s || 3));
    const sy = Math.round(it.y / sc) * sc;
    const sx = Math.round(it.x / sc) * sc;
    const row = (y - sy) / sc;
    const dx = Math.max(0, -row - forkHeight) * treeLean(it, t, calm);
    return coversPoint(art, Math.floor((x - sx) / sc - dx) + art.ox, Math.floor(row) + art.oy);
  }

  let sceneWindTime = 0, sceneWindCalm = false;

  function structureArt(item, landmark) {
    if (!window.PixelSprites) return null;
    let art = buildingSilhouettes.get(item);
    if (!art) {
      const canvas = document.createElement("canvas");
      canvas.width = 560;
      canvas.height = 460;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      const ox = 276 + (item.x % 12);
      const oy = 432 + (item.y % 12);
      if (landmark && window.PixelSprites.drawLandmark) {
        window.PixelSprites.drawLandmark(ctx, landmark, ox, oy, 3, 0, "winter");
      } else {
        drawDecorItem(ctx, { ...item, x: ox, y: oy }, 0, null);
      }
      const rgba = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      const alpha = new Uint8Array(canvas.width * canvas.height);
      for (let i = 0; i < alpha.length; i++) alpha[i] = rgba[i * 4 + 3];
      art = { ox, oy, w: canvas.width, h: canvas.height, alpha };
      buildingSilhouettes.set(item, art);
    }
    return art;
  }

  function structureCovers(item, art, worldX, worldY) {
    const x = Math.round(worldX - item.x + art.ox);
    const y = Math.round(worldY - item.y + art.oy);
    return x >= 0 && y >= 0 && x < art.w && y < art.h && art.alpha[y * art.w + x] >= 215;
  }

  function opaqueStructureAt(item, worldX, labelY, actorDepthY, landmark) {
    if (item.y <= actorDepthY || Math.abs(item.x - worldX) > 260 ||
        labelY > item.y + 4 || labelY < item.y - 440) return false;
    const art = structureArt(item, landmark);
    if (!art) return false;
    return structureCovers(item, art, worldX, labelY) || structureCovers(item, art, worldX, labelY + 17);
  }

  function isNameOccluded(worldX, labelY, actorDepthY) {
    if (!window.PixelSprites || !Number.isFinite(actorDepthY)) return false;
    for (let i = 0; i < spots.length; i++) {
      const b = spots[i];
      if (b.kind === "building" && opaqueStructureAt(b, worldX, labelY, actorDepthY, b.landmark)) return true;
    }
    for (let i = 0; i < decorItems.length; i++) {
      const it = decorItems[i];
      if (solidDecorKinds.has(it.kind) && opaqueStructureAt(it, worldX, labelY, actorDepthY)) return true;
    }
    for (const list of [forestEdge, decorItems]) {
      for (let i = 0; i < list.length; i++) {
        const it = list[i];
        if (!isTree(it) || it.y + 1 <= actorDepthY || Math.abs(it.x - worldX) > 100 ||
            labelY < it.y - 186 || labelY > it.y + 2) continue;
        const art = getTreeArt(it);
        if (treeCovers(it, art, worldX, labelY, sceneWindTime, sceneWindCalm) ||
            treeCovers(it, art, worldX, labelY + 17, sceneWindTime, sceneWindCalm)) return true;
      }
    }
    return false;
  }

  /* -------------------- Прозрачность крон деревьев и фасадов, когда герои проходят за ними -------------------- */
  const occluderFades = new WeakMap();
  const BODY_PROBES = [[0, -40], [-5, -34], [4, -34], [0, -26], [-6, -21], [6, -21], [0, -14]];
  let occlusionScratch = null;
  let lastRevealT = null;

  function configureReveals(entries, reveal, t) {
    if (!reveal) {
      lastRevealT = null;
      return null;
    }
    const dt = lastRevealT === null ? 1 / 60 : clamp(t - lastRevealT, 0, 0.05);
    lastRevealT = t;
    const ease = 1 - Math.exp(-dt * 16);
    const counts = [0, 0];
    const anchors = reveal.anchors;
    let active = false;

    for (const entry of entries) {
      const item = entry.cover;
      if (!item || entry.y <= reveal.y) continue;
      const tree = entry.coverTree;
      const step = tree ? Math.max(1, Math.round(item.s || 3)) : 3;
      const cutoff = item.y - (tree ? step * 9 : 18);
      const spriteWidth = tree ? step * 25 : 270;
      const spriteHeight = tree ? step * 46 : 440;
      if (!anchors.some((p) => Math.abs(p.x - item.x) < spriteWidth + 18 &&
          p.y - 56 < cutoff && p.y >= item.y - spriteHeight)) continue;

      const art = tree ? getTreeArt(item) : structureArt(item, entry.landmark);
      if (!art) continue;
      let fade = occluderFades.get(item);
      if (!fade || t < fade.t || t - fade.t > 0.25) fade = { values: [0, 0], t };
      fade.t = t;
      const mixed = [0, 0];
      for (let i = 0; i < anchors.length; i++) {
        const p = anchors[i];
        let covers = 0;
        for (const [ox, oy] of BODY_PROBES) {
          const x = p.x + ox, y = p.y + oy;
          if (y >= cutoff) continue;
          if (tree ? treeCovers(item, art, x, y, t, sceneWindCalm) : structureCovers(item, art, x, y)) {
            covers++;
          }
        }
        const want = covers >= 2 ? Math.min(1, (covers + 1) / 5) : 0;
        fade.values[i] += (want - fade.values[i]) * ease;
        if (fade.values[i] > 0.026) {
          mixed[i] = fade.values[i];
          if (want > 0 || covers > 0) counts[i]++;
          active = true;
        }
      }
      occluderFades.set(item, fade);
      if (mixed[0] || mixed[1]) entry.depthMix = { cutoff, mixed };
    }
    return active ? { anchors, counts } : null;
  }

  function drawWithDepthReveal(ctx, entry, reveal, sx, sy, camX, camY) {
    const { cutoff, mixed } = entry.depthMix;
    const { anchors, counts } = reveal;
    const tx = -camX * sx;
    const ty = -camY * sy;
    const left = Math.max(0, Math.floor((Math.min(anchors[0].x, anchors[1].x) - 24) * sx + tx));
    const top = Math.max(0, Math.floor((Math.min(anchors[0].y, anchors[1].y) - 61) * sy + ty));
    const right = Math.min(ctx.canvas.width, Math.ceil((Math.max(anchors[0].x, anchors[1].x) + 24) * sx + tx));
    const bottom = Math.min(ctx.canvas.height, Math.floor(Math.min(cutoff, Math.max(anchors[0].y, anchors[1].y) + 5) * sy + ty));
    const w = right - left, h = bottom - top;
    if (w <= 1 || h <= 1) { entry.draw(ctx); return; }

    if (!occlusionScratch) occlusionScratch = document.createElement("canvas");
    if (occlusionScratch.width < w || occlusionScratch.height < h) {
      occlusionScratch.width = Math.max(occlusionScratch.width, Math.ceil(w / 32) * 32);
      occlusionScratch.height = Math.max(occlusionScratch.height, Math.ceil(h / 32) * 32);
    }
    const patch = occlusionScratch.getContext("2d");
    patch.save();
    patch.setTransform(1, 0, 0, 1, 0, 0);
    patch.clearRect(0, 0, w, h);
    patch.beginPath();
    patch.rect(0, 0, w, h);
    patch.clip();
    patch.imageSmoothingEnabled = false;
    patch.setTransform(sx, 0, 0, sy, tx - left, ty - top);
    patch.save();
    entry.draw(patch);
    patch.restore();
    patch.globalCompositeOperation = "destination-out";
    for (let i = 0; i < anchors.length; i++) {
      if (!mixed[i]) continue;
      const p = anchors[i];
      patch.save();
      patch.translate(p.x, p.y - 27);
      patch.scale(1, 1.48);
      patch.globalAlpha = mixed[i] * Math.pow(0.58, 1 / Math.max(1, counts[i]));
      const feather = patch.createRadialGradient(0, 0, 2, 0, 0, 22);
      feather.addColorStop(0, "#000");
      feather.addColorStop(0.57, "#000");
      feather.addColorStop(1, "transparent");
      patch.fillStyle = feather;
      patch.fillRect(-22, -22, 44, 44);
      patch.restore();
    }
    patch.restore();

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.beginPath();
    ctx.rect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.rect(left, top, w, h);
    ctx.clip("evenodd");
    ctx.setTransform(sx, 0, 0, sy, tx, ty);
    entry.draw(ctx);
    ctx.restore();

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(occlusionScratch, 0, 0, w, h, left, top, w, h);
    ctx.restore();
  }

  /* -------------------- Тёплые лужи света зимних фонарей и дверей -------------------- */
  let glowStamp = null;
  let litPairBuffer = null;

  function drawWarmSource(ctx, lamp, anchors) {
    if (!glowStamp) {
      glowStamp = document.createElement("canvas");
      glowStamp.width = glowStamp.height = 65;
      const g = glowStamp.getContext("2d");
      const glow = g.createRadialGradient(32.5, 32.5, 0, 32.5, 32.5, 32.5);
      glow.addColorStop(0, "rgba(255, 219, 140, 0.85)");
      glow.addColorStop(0.38, "rgba(255, 206, 128, 0.56)");
      glow.addColorStop(0.72, "rgba(242, 176, 107, 0.22)");
      glow.addColorStop(1, "rgba(232, 161, 91, 0)");
      g.fillStyle = glow;
      g.fillRect(0, 0, 65, 65);
    }
    const alpha = ctx.globalAlpha;
    ctx.globalAlpha = alpha * lamp.power;
    ctx.drawImage(glowStamp, Math.round(lamp.x - lamp.rx), Math.round(lamp.y - lamp.ry), 2 * lamp.rx, 2 * lamp.ry);
    ctx.globalAlpha = alpha;
    let warmth = 0;
    if (anchors) {
      for (const a of anchors) {
        const dx = (a.x - lamp.x) / lamp.rx;
        const dy = (a.y - lamp.y) / lamp.ry;
        warmth = Math.max(warmth, lamp.power * (1 - dx * dx - dy * dy));
      }
    }
    return warmth;
  }

  function drawLitPair(ctx, entry, warmth) {
    if (!litPairBuffer) {
      litPairBuffer = document.createElement("canvas");
      litPairBuffer.width = 224;
      litPairBuffer.height = 160;
    }
    const buf = litPairBuffer, g = buf.getContext("2d");
    const x = 2 * Math.floor(entry.x / 2) - 112;
    const y = 2 * Math.floor(entry.y / 2) - 126;
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, buf.width, buf.height);
    g.imageSmoothingEnabled = false;
    const dx = entry.pixelOffset?.x || 0, dy = entry.pixelOffset?.y || 0;
    g.translate(-x - dx, -y - dy);
    entry.draw(g);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = "source-atop";
    g.globalAlpha = Math.min(0.14, warmth * 0.17);
    g.fillStyle = "#ffd98a";
    g.fillRect(0, 0, buf.width, buf.height);
    g.restore();
    ctx.drawImage(buf, x + dx, y + dy);
  }

  function drawStreetLightAir(ctx, it, t, calm) {
    const step = 2;
    const x = Math.round(it.x / step) * step;
    const y = Math.round(it.y / step) * step;
    const short = it.variant === "bollard";
    const h = short ? 10 : 28;
    const count = short ? 3 : 6;
    const row = short ? 2 : 4;
    ctx.save();
    const baseAlpha = ctx.globalAlpha;
    ctx.fillStyle = "#ffcf74";
    for (let j = 0; j < count; j++) {
      const half = (it.variant === "double" ? 7 : short ? 2 : 3) + j;
      ctx.globalAlpha = baseAlpha * (0.095 - j * 0.011);
      ctx.fillRect(x - half * step, y + (row * j - h) * step, 2 * half * step, row * step);
    }
    if (!quietWeather?.matches && !calm && !short) {
      ctx.fillStyle = "#fff2ae";
      for (let j = 0; j < 3; j++) {
        const a = t * (0.38 + j * 0.04) + j * 2.4 + it.x;
        ctx.globalAlpha = baseAlpha * (0.30 + Math.sin(a * 2) * 0.24);
        ctx.fillRect(x + Math.round(5 * Math.sin(a)) * step, y - Math.round(12 + 6 * Math.cos(a)) * step, step, step);
      }
    }
    ctx.restore();
  }

  /* -------------------- Запасной спрайт Твикс (табби со стоячими ушками) -------------------- */
  function drawTwixFallback(ctx, x, y, s, t, moving) {
    const step = Math.max(1, Math.round(s || 2));
    const bx = Math.round(x / step) * step;
    const by = Math.round(y / step) * step;
    const bob = moving ? Math.round(Math.sin((t || 0) * 14)) : 0;
    const tailWag = Math.round(Math.sin((t || 0) * 4) * 1.4);
    const px = (dx, dy, w, h, col) => {
      ctx.fillStyle = col;
      ctx.fillRect(bx + dx * step, by + dy * step, w * step, h * step);
    };
    if (window.PixelSprites && window.PixelSprites.drawUnifiedShadowWorld) {
      window.PixelSprites.drawUnifiedShadowWorld(ctx, bx, by, step, { kind: "oval", rx: 6, ry: 2, castY: 2, yBase: 0 });
    } else {
      ctx.fillStyle = "rgba(18, 24, 42, 0.26)";
      ctx.fillRect(bx - 6 * step, by - 1 * step, 12 * step, 3 * step);
    }
    // Кольчатый хвостик
    px(5, -6 + bob, 2, 4, "#3b2618");
    px(6 + tailWag, -10 + bob, 2, 4, "#b88248");
    px(6 + tailWag, -9 + bob, 2, 1, "#5c3b24");
    // Тельце табби
    px(-5, -6 + bob, 11, 6, "#3b2618");
    px(-4, -5 + bob, 9, 4, "#c99558");
    px(-2, -5 + bob, 1, 3, "#5c3b24");
    px(1, -5 + bob, 1, 3, "#5c3b24");
    px(3, -5 + bob, 1, 3, "#5c3b24");
    // Лапки
    px(-4, -1, 2, 2, "#f0dfc4");
    px(2, -1, 2, 2, "#f0dfc4");
    // Голова и СТОЯЧИЕ острые ушки (Scottish Straight!)
    px(-7, -11 + bob, 7, 6, "#3b2618");
    px(-6, -10 + bob, 5, 4, "#cfa064");
    px(-7, -13 + bob, 2, 3, "#3b2618");
    px(-6, -12 + bob, 1, 2, "#dba6a6");
    px(-2, -13 + bob, 2, 3, "#3b2618");
    px(-1, -12 + bob, 1, 2, "#dba6a6");
    // Полоска "M", глазки и кремовый подбородок
    px(-4, -10 + bob, 1, 1, "#5c3b24");
    px(-5, -8 + bob, 1, 1, "#52a354");
    px(-2, -8 + bob, 1, 1, "#52a354");
    px(-5, -7 + bob, 4, 1, "#f5ead6");
  }

  /* -------------------- Пиксельные таблички, скамейки, клумбы, сугробы -------------------- */
  function drawTownSign(ctx, it) {
    const s = Math.max(1, Math.round(it.s || 2));
    const bx = Math.round(it.x / s) * s;
    const by = Math.round(it.y / s) * s;
    const px = (dx, dy, w, h, col) => {
      ctx.fillStyle = col;
      ctx.fillRect(bx + dx * s, by + dy * s, w * s, h * s);
    };
    const S = window.PixelSprites;
    if (S && S.drawUnifiedShadowWorld) {
      S.drawUnifiedShadowWorld(ctx, bx, by, s, { kind: "box", xLeft: -10, xRight: 10, yBase: 0, height: 24, scale: 0.28 });
    }
    px(-10, -22, 3, 23, "#392b2c");
    px(-9, -21, 1, 21, "#9c6b49");
    px(7, -22, 3, 23, "#392b2c");
    px(8, -21, 1, 21, "#9c6b49");
    px(-14, -25, 28, 16, "#392b2c");
    px(-13, -24, 26, 14, "#a06a49");
    px(-11, -22, 22, 10, "#684335");
    if (it.kind === "notice_board") {
      px(-9, -21, 6, 7, "#f2dfb6");
      px(-1, -20, 6, 6, "#d7e3dd");
      px(6, -18, 4, 5, "#ebceb4");
    }
    // Снежная крыша
    px(-16, -28, 32, 4, "#392b2c");
    px(-15, -27, 30, 2, "#8f5f42");
    px(-15, -29, 28, 2, "#dbe9f5");
    px(-12, -30, 20, 1, "#ffffff");
  }

  function drawGardenBed(ctx, it) {
    const S = window.PixelSprites;
    if (S && S.nanoWorld && S.nanoWorld.draw && S.nanoWorld.draw(ctx, "bed", it.x, it.y)) return;
    const s = Math.max(1, Math.round(it.s || 2));
    const bx = Math.round(it.x / s) * s;
    const by = Math.round(it.y / s) * s;
    const px = (dx, dy, w, h, col) => {
      ctx.fillStyle = col;
      ctx.fillRect(bx + dx * s, by + dy * s, w * s, h * s);
    };
    if (S && S.drawUnifiedShadowWorld) {
      S.drawUnifiedShadowWorld(ctx, bx, by, s, { kind: "box", xLeft: -13, xRight: 12, yBase: 3, height: 10, scale: 0.4 });
    }
    px(-13, -5, 26, 8, "#392b2c");
    px(-12, -4, 24, 6, "#8c5c3e");
    px(-11, -7, 22, 3, "#cfdee9");
    px(-9, -8, 14, 2, "#f5f9ff");
  }

  function drawSnowDrift(ctx, it) {
    const s = Math.max(1, Math.round(it.s || 2));
    const bx = Math.round(it.x / s) * s;
    const by = Math.round(it.y / s) * s;
    const px = (dx, dy, w, h, col) => {
      ctx.fillStyle = col;
      ctx.fillRect(bx + dx * s, by + dy * s, w * s, h * s);
    };
    px(-10, -2, 20, 4, "#9cb2cf");
    px(-9, -5, 18, 4, "#c8dcf0");
    px(-7, -7, 13, 3, "#e8f2fc");
    px(-5, -8, 8, 2, "#ffffff");
  }

  function drawBenchFallback(ctx, it) {
    const s = Math.max(1, Math.round(it.s || 2));
    const bx = Math.round(it.x / s) * s;
    const by = Math.round(it.y / s) * s;
    const px = (dx, dy, w, h, col) => {
      ctx.fillStyle = col;
      ctx.fillRect(bx + dx * s, by + dy * s, w * s, h * s);
    };
    if (window.PixelSprites && window.PixelSprites.drawUnifiedShadowWorld) {
      window.PixelSprites.drawUnifiedShadowWorld(ctx, bx, by, s, { kind: "box", xLeft: -13, xRight: 13, yBase: 1, height: 11, scale: 0.35 });
    }
    px(-12, -11, 24, 5, "#392b2c");
    px(-11, -10, 22, 3, "#a87046");
    px(-13, -5, 26, 4, "#392b2c");
    px(-12, -4, 24, 2, "#c28656");
    px(-11, -1, 3, 3, "#252b38");
    px(8, -1, 3, 3, "#252b38");
    px(-11, -12, 10, 2, "#e8f2fc");
    px(3, -12, 6, 1, "#ffffff");
  }

  function drawLampFallback(ctx, it, lit) {
    const s = Math.max(1, Math.round(it.s || 2));
    const bx = Math.round(it.x / s) * s;
    const by = Math.round(it.y / s) * s;
    const px = (dx, dy, w, h, col) => {
      ctx.fillStyle = col;
      ctx.fillRect(bx + dx * s, by + dy * s, w * s, h * s);
    };
    if (window.PixelSprites && window.PixelSprites.drawUnifiedShadowWorld) {
      window.PixelSprites.drawUnifiedShadowWorld(ctx, bx, by, s, { kind: "oval", rx: 4, ry: 2, castY: 5, yBase: 0 });
    }
    px(-2, -2, 5, 3, "#252b38");
    px(-1, -24, 3, 23, "#2e3647");
    px(0, -24, 1, 22, "#586882");
    if (it.variant === "double") {
      px(-7, -23, 15, 2, "#252b38");
      [-7, 5].forEach((gx) => {
        px(gx, -27, 3, 4, "#1e232e");
        px(gx + 1, -26, 1, 2, lit ? "#fff4a8" : "#7e8ea3");
      });
    } else {
      px(-2, -28, 5, 5, "#1e232e");
      px(-1, -27, 3, 3, lit ? "#fff4a8" : "#7e8ea3");
    }
  }

  function drawFestiveGarland(ctx, x1, y1, x2, y2, sag, t, phase) {
    const steps = Math.max(8, Math.round(Math.hypot(x2 - x1, y2 - y1) / 2));
    const cols = ["#ffe066", "#ff4d6d", "#72efdd", "#ffafcc", "#ffb703"];
    ctx.fillStyle = "rgba(22, 28, 46, 0.72)";
    for (let i = 0; i <= steps; i += 2) {
      const u = i / steps;
      const gx = Math.round((x1 + (x2 - x1) * u) / 2) * 2;
      const gy = Math.round((y1 + (y2 - y1) * u + Math.sin(u * Math.PI) * sag) / 2) * 2;
      ctx.fillRect(gx, gy, 2, 2);
    }
    const bulbs = Math.max(5, Math.floor(Math.hypot(x2 - x1, y2 - y1) / 28));
    for (let k = 1; k < bulbs; k++) {
      const u = k / bulbs;
      const bx = Math.round((x1 + (x2 - x1) * u) / 2) * 2;
      const by = Math.round((y1 + (y2 - y1) * u + Math.sin(u * Math.PI) * sag) / 2) * 2;
      const on = Math.sin((t || 0) * 3.4 + k * 0.9 + phase) > -0.35;
      if (on) {
        ctx.fillStyle = "rgba(255, 236, 166, 0.34)";
        ctx.fillRect(bx - 4, by, 10, 2);
        ctx.fillRect(bx, by - 4, 2, 10);
      }
      ctx.fillStyle = on ? cols[(k + phase) % cols.length] : "#3a4458";
      ctx.fillRect(bx - 2, by - 2, 4, 4);
      if (on) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(bx - 2, by - 2, 2, 2);
      }
    }
  }

  /* -------------------- Отрисовка элементов декора -------------------- */
  function drawDecorItem(pctx, it, t, calm) {
    const S = window.PixelSprites;
    if (!S) return;
    switch (it.kind) {
      case "pine":
      case "birch":
      case "round_tree":
        drawForestTree(pctx, it, t, calm);
        break;
      case "bush":
        if (S.drawBush) S.drawBush(pctx, it.x, it.y, it.s, "winter");
        break;
      case "rock":
        if (S.drawRock) S.drawRock(pctx, it.x, it.y, it.s, true);
        break;
      case "snow_mound":
        if (S.drawSnowMound) S.drawSnowMound(pctx, it.x, it.y, it.s);
        else drawSnowDrift(pctx, it);
        break;
      case "flower_bed":
        drawGardenBed(pctx, it);
        break;
      case "stump":
        if (S.drawStump) S.drawStump(pctx, it.x, it.y, it.s, true);
        break;
      case "log":
        if (S.drawLog) S.drawLog(pctx, it.x, it.y, it.s, true);
        break;
      case "snowman":
        if (S.drawSnowman) S.drawSnowman(pctx, it.x, it.y, it.s);
        break;
      case "bench":
        if (S.nanoWorld && S.nanoWorld.draw && S.nanoWorld.draw(pctx, "bench", it.x, it.y)) break;
        if (S.drawBenchVariant) S.drawBenchVariant(pctx, it.x, it.y, it.s, it.variant || "classic", it.withHeart, t);
        else if (S.drawBench) S.drawBench(pctx, it.x, it.y, it.s, it.withHeart, t);
        else drawBenchFallback(pctx, it);
        break;
      case "house":
        if (S.drawHouseSmall) S.drawHouseSmall(pctx, it.x, it.y, it.s, it.roof || "blue", true);
        break;
      case "townhouse2":
        if (S.drawTownhouse2F) S.drawTownhouse2F(pctx, it.x, it.y, it.s, it.style || "sage", true);
        break;
      case "midrise5":
        if (S.drawMidRise5F) S.drawMidRise5F(pctx, it.x, it.y, it.s, it.style || "panel", true);
        break;
      case "gazebo":
        if (S.drawGazebo) S.drawGazebo(pctx, it.x, it.y, it.s, true);
        break;
      case "planter":
        if (S.drawPlanterUrn) S.drawPlanterUrn(pctx, it.x, it.y, it.s, "winter");
        break;
      case "year_sign":
      case "notice_board":
        drawTownSign(pctx, it);
        break;
      case "lamp": {
        const fl = quietWeather?.matches ? 0.65 : Math.sin(t * 2.2 + it.x * 0.05) * 0.25 + 0.65;
        drawStreetLightAir(pctx, it, t, calm);
        if (S.nanoWorld && S.nanoWorld.lamp && S.nanoWorld.lamp(pctx, it.x, it.y, true)) break;
        if (S.drawLampVariant) S.drawLampVariant(pctx, it.x, it.y, it.s, it.variant || "vintage", fl);
        else if (S.drawStreetlamp) S.drawStreetlamp(pctx, it.x, it.y, it.s, fl);
        else drawLampFallback(pctx, it, true);
        break;
      }
      case "happiness_sign":
        if (S.drawHappinessSign) S.drawHappinessSign(pctx, it.x, it.y, it.s || 2, t);
        else drawHappinessStandFallback(pctx, it.x, it.y, it.s || 2, t);
        break;
      default:
        break;
    }
  }

  /* -------------------- Споты, здания, сундуки, лес, декор и коллайдеры -------------------- */
  let spots = [];
  let decorItems = [];
  let forestEdge = [];
  let obstacles = [];
  let garlands = [];
  let storyPoints = { flowers: [], octLamps: [], julyBench: null, sepHome: null, diary: DIARY_POS };
  let initialized = false;

  function buildForestEdge() {
    const trees = [];
    // Густая заснеженная уральская роща по западному, восточному и южному краям карты (на севере — река Кама!)
    for (let cy = 0; cy < CHUNKS_Y; cy++) {
      for (let cx = 0; cx < CHUNKS_X; cx++) {
        if (cx !== 0 && cx !== CHUNKS_X - 1 && cy !== CHUNKS_Y - 1) continue;
        const x0 = cx * CHUNK_SIZE;
        const y0 = cy * CHUNK_SIZE;
        const cw = Math.min(CHUNK_SIZE, W - x0);
        const ch = Math.min(CHUNK_SIZE, H - y0);
        const rng = mulberry32((cx * 811 + cy * 9931 + 109) >>> 0);

        const pushTree = (wx, wy) => {
          if (wy < KAMA_ICE_Y + 28) return;
          if (isRoadAt(wx, wy, 48)) return;
          const pick = rng();
          const kind = pick < 0.60 ? "pine" : (pick < 0.85 ? "birch" : "round_tree");
          trees.push({ x: Math.round(wx / 4) * 4, y: Math.round(wy / 4) * 4, s: 3, season: "winter", kind });
        };

        if (cy === CHUNKS_Y - 1) {
          for (let lx = 24; lx < cw; lx += 52) {
            const wx = x0 + lx;
            pushTree(wx + (rng() - 0.5) * 18, H - 36 - rng() * 28);
            pushTree(wx + (rng() - 0.5) * 20, H - 96 - rng() * 38);
            if (smoothNoise(wx / 180, 7.2) > 0.54) {
              pushTree(wx + (rng() - 0.5) * 18, H - 158 - rng() * 32);
            }
          }
        }
        if (cx === 0) {
          for (let ly = 24; ly < ch; ly += 54) {
            const wy = y0 + ly;
            pushTree(38 + rng() * 30, wy + (rng() - 0.5) * 18);
            pushTree(104 + rng() * 36, wy + (rng() - 0.5) * 20);
          }
        }
        if (cx === CHUNKS_X - 1) {
          for (let ly = 24; ly < ch; ly += 54) {
            const wy = y0 + ly;
            pushTree(W - 38 - rng() * 30, wy + (rng() - 0.5) * 18);
            pushTree(W - 104 - rng() * 36, wy + (rng() - 0.5) * 20);
          }
        }
      }
    }
    return trees;
  }

  function buildSpotsAndDecor(data) {
    spots = [];
    decorItems = [];
    garlands = [];
    forestEdge = buildForestEdge();
    obstacles = [];
    storyPoints = { flowers: [], octLamps: [], julyBench: null, sepHome: null, diary: { ...DIARY_POS } };

    const months = (data && data.months) || [];
    const reserved = [
      { x: START_POS.x, y: START_POS.y, r: 120 },
      { x: DIARY_POS.x, y: DIARY_POS.y, r: 120 },
      { x: 440, y: 1180, r: 105 },
      { x: 520, y: 1326, r: 96 },
      { x: 640, y: 1326, r: 96 },
      { x: 750, y: 1326, r: 96 },
      { x: HAPPINESS_POS.x, y: HAPPINESS_POS.y, r: 160 },
      { x: HAPPINESS_POS.x, y: HAPPINESS_POS.y + 84, r: 80 },
      { x: ESPLANADE_CENTER.x, y: ESPLANADE_CENTER.y + 42, r: 230 },
      { x: 580, y: 1090, r: 108 }, // Дворик кошечки Твикс
      { x: 3120, y: 1052, r: 72 },
      { x: 3340, y: 1052, r: 72 },
      { x: 1410, y: 965, r: 58 },
      { x: 1540, y: 416, r: 44 },
      { x: 1210, y: 970, r: 48 },
      { x: 1745, y: 1465, r: 44 },
      { x: 2095, y: 1465, r: 44 },
      { x: 2045, y: 1765, r: 44 },
    ];
    SNOW_ANGEL_LAWNS.forEach((ln) => reserved.push({ x: ln.x, y: ln.y, r: ln.r + 36 }));

    // 0. Дневник нашего 2026 прямо на Комсомольском проспекте рядом со стартом!
    spots.push({
      id: "story-diary",
      kind: "story",
      storyId: "diary",
      monthIdx: 0,
      label: "Дневник нашего 2026",
      place: "Даша оставила здесь дневник для тебя, Денис",
      x: DIARY_POS.x,
      y: DIARY_POS.y,
      doorX: DIARY_POS.x,
      doorY: DIARY_POS.y + 8,
      s: 0,
      actionText: "Поднять",
      radius: 56,
    });

    // 1. 12 сундуков-месяцев (точные координаты из #5 и #7)
    for (let i = 0; i < 12; i++) {
      const m = months[i] || { name: `МЕСЯЦ ${i + 1}`, subtitle: "" };
      const cc = CHEST_COORDS[i];
      spots.push({
        id: `chest-${i}`,
        kind: "chest",
        monthIdx: i,
        label: m.name ? (m.name.charAt(0).toUpperCase() + m.name.slice(1).toLowerCase()) : `Месяц ${i + 1}`,
        place: (m.subtitle || m.place || "").trim(),
        x: cc.x,
        y: cc.y,
        doorX: cc.x,
        doorY: cc.y + 26,
        s: i * 1000,
        actionText: "Открыть",
        radius: 58,
      });
      reserved.push({ x: cc.x, y: cc.y, r: 74 });
    }

    // 2. 7 главных зданий Перми (точные координаты из #5 и #9!)
    const buildings = [
      {
        id: "b-apartment",
        landmark: "apartment",
        monthIdx: 1,
        label: "Наш дом",
        place: "Пермь · уютная квартира с Твикс",
        actionText: "Войти",
        x: 520, y: 920,
        col: [-140, -84, 156, 0],
        labelOffY: 238,
      },
      {
        id: "b-zvezda",
        landmark: "zvezda_stadium",
        monthIdx: 3,
        label: "Стадион «Звезда»",
        place: "ФК «Амкар Пермь» · поле",
        actionText: "Войти",
        x: 1360, y: 780,
        col: [-188, -94, 206, 0],
        labelOffY: 244,
      },
      {
        id: "b-magnit",
        landmark: "magnit",
        monthIdx: 9,
        label: "Магнит",
        place: "Снеки, напитки и корм для Твикс",
        actionText: "Зайти",
        x: 2440, y: 860,
        col: [-126, -78, 136, 0],
        labelOffY: 222,
      },
      {
        id: "b-chudo",
        landmark: "bakery_chudo",
        monthIdx: 5,
        label: "Пекарня «Чудо»",
        place: "Свежие булочки и запеканка",
        actionText: "Зайти",
        x: 2780, y: 860,
        col: [-120, -78, 128, 0],
        labelOffY: 222,
      },
      {
        id: "b-arena",
        landmark: "arena_pc",
        monthIdx: 2,
        label: "АРЕНА 24/7",
        place: "5 часов PREMIUM · CS2",
        actionText: "Войти",
        x: 3260, y: 900,
        col: [-138, -82, 152, 0],
        labelOffY: 228,
      },
      {
        id: "b-dance",
        landmark: "dance_10studio",
        monthIdx: 4,
        label: "10studio",
        place: "Танцевальная студия Даши",
        actionText: "Войти",
        x: 680, y: 1700,
        col: [-140, -82, 156, 0],
        labelOffY: 228,
      },
      {
        id: "b-tsum",
        landmark: "tsum_ddx",
        monthIdx: 7,
        label: "ЦУМ · DDX Fitness",
        place: "Фитнес-зал и Вкусно — и точка",
        actionText: "Войти",
        x: 3180, y: 1700,
        col: [-166, -88, 184, 0],
        labelOffY: 262,
      },
    ];

    buildings.forEach((b) => {
      const door = window.PixelSprites.buildingDoor(b.landmark);
      const doorX = b.x + (door.dx + door.dw / 2) * 3;
      const doorY = b.y + 14; // foot clearance in front of the solid facade

      spots.push({
        id: b.id,
        kind: "building",
        landmark: b.landmark,
        monthIdx: b.monthIdx,
        label: b.label,
        place: b.place,
        x: b.x,
        y: b.y,
        doorX, doorY,
        s: b.monthIdx * 1000,
        actionText: b.actionText,
        radius: Math.max(38, door.dw * 1.5 + 12),
        labelOffY: b.labelOffY,
      });
      obstacles.push({
        x0: b.x + b.col[0],
        y0: b.y + b.col[1],
        x1: b.x + b.col[2],
        y1: b.y + b.col[3],
        kind: "building",
      });
      reserved.push({ x: b.x, y: b.y - 30, r: 195 });
      reserved.push({ x: doorX, y: doorY + 42, r: 115 });
    });

    // 3. Главная Новогодняя ёлка на Эспланаде (финальные ворота!)
    spots.push({
      id: "finale-gate",
      kind: "finale",
      landmark: "newyear_tree",
      monthIdx: 11,
      label: "Новогодняя ёлка",
      place: "Эспланада · финал 2026 и предложение",
      x: 1920,
      y: 1580,
      doorX: 1920,
      doorY: 1690,
      s: 12000,
      actionText: "Финал",
      radius: 90,
    });
    obstacles.push({ x0: 1920 - 44, y0: 1580 - 34, x1: 1920 + 44, y1: 1580 + 6, kind: "ny_tree" });

    // 4. Знаковая надпись на набережной Камы: «СЧАСТЬЕ НЕ ЗА ГОРАМИ»
    decorItems.push({ kind: "happiness_sign", x: HAPPINESS_POS.x, y: HAPPINESS_POS.y, s: 2 });
    obstacles.push({ x0: HAPPINESS_POS.x - 138, y0: HAPPINESS_POS.y - 24, x1: HAPPINESS_POS.x + 138, y1: HAPPINESS_POS.y + 4, kind: "happiness_sign" });
    spots.push({
      id: "wi-happiness",
      kind: "world_interact",
      interactKind: "happiness_sign",
      label: "Счастье не за горами",
      place: "Знаменитая набережная Камы в Перми",
      x: HAPPINESS_POS.x,
      y: HAPPINESS_POS.y,
      doorX: HAPPINESS_POS.x,
      doorY: HAPPINESS_POS.y + 38,
      seatX: HAPPINESS_POS.x,
      seatY: HAPPINESS_POS.y + 34,
      actionText: "Полюбоваться",
      radius: 92,
    });

    // 5. 4 заснеженные лавочки (точные координаты из #5 и #9)
    BENCH_COORDS.forEach((bn, bi) => {
      decorItems.push({ kind: "bench", variant: bn.variant, x: bn.x, y: bn.y, s: 2, withHeart: bn.withHeart });
      obstacles.push({ x0: bn.x - 24, y0: bn.y - 10, x1: bn.x + 24, y1: bn.y + 2, kind: "bench" });
      spots.push({
        id: `wi-bench-${bi}`,
        kind: "world_interact",
        interactKind: "bench",
        label: "Заснеженная лавочка",
        place: "Посидеть вдвоём в обнимку",
        x: bn.x,
        y: bn.y,
        doorX: bn.x,
        doorY: bn.y + 22,
        seatX: bn.x,
        seatY: bn.y - 2,
        sortY: bn.y + 6,
        actionText: "Присесть",
        radius: 60,
      });
      reserved.push({ x: bn.x, y: bn.y, r: 62 });
    });

    // 6. Тёплая фоновая застройка Перми (чтобы город ощущался настоящим и живым, а не пустырём!)
    const cityBackdrop = [
      // Северо-западный жилой квартал рядом с нашим двором
      { kind: "midrise5",   x: 280,  y: 760,  s: 3, style: "panel" },
      { kind: "townhouse2", x: 740,  y: 720,  s: 3, style: "sage" },
      // Улица Ленина и район «Звезды»
      { kind: "townhouse2", x: 1620, y: 740,  s: 3, style: "ochre" },
      { kind: "house",      x: 1120, y: 740,  s: 3, roof: "blue" },
      { kind: "midrise5",   x: 1645, y: 1020, s: 3, style: "slate" },
      // Восток у Арены
      { kind: "midrise5",   x: 3560, y: 760,  s: 3, style: "brick" },
      { kind: "townhouse2", x: 2180, y: 740,  s: 3, style: "sage" },
      // Юго-западный квартал 10studio
      { kind: "townhouse2", x: 350,  y: 1680, s: 3, style: "terracotta" },
      { kind: "house",      x: 1180, y: 1760, s: 3, roof: "red" },
      { kind: "midrise5",   x: 560,  y: 2240, s: 3, style: "panel" },
      // Юго-восток за ул. Куйбышева и у ЦУМа
      { kind: "townhouse2", x: 2260, y: 1720, s: 3, style: "ochre" },
      { kind: "midrise5",   x: 2600, y: 1700, s: 3, style: "slate" },
      { kind: "midrise5",   x: 3540, y: 1660, s: 3, style: "brick" },
      { kind: "house",      x: 3120, y: 2240, s: 3, roof: "blue" },
      // Беседки и снеговики-акценты
      { kind: "gazebo",     x: 1460, y: 1540, s: 2.5 },
      { kind: "gazebo",     x: 2420, y: 1520, s: 2.5 },
      { kind: "snowman",    x: 420,  y: 1050, s: 2.1 },
      { kind: "snowman",    x: 1740, y: 1680, s: 2.1 },
      { kind: "snowman",    x: 2100, y: 1680, s: 2.1 },
      { kind: "snowman",    x: 1010, y: 2190, s: 2.1 },
      { kind: "snowman",    x: 2800, y: 2220, s: 2.1 },
      { kind: "notice_board", x: 800,  y: 1068, s: 2.1 },
      { kind: "notice_board", x: 1610, y: 980,  s: 2.1 },
    ];
    cityBackdrop.forEach((cb) => {
      decorItems.push(cb);
      const sc = Math.max(1, Math.round(cb.s || 2));
      if (cb.kind === "midrise5") {
        obstacles.push({ x0: cb.x - 34 * sc, y0: cb.y - 26 * sc, x1: cb.x + 48 * sc, y1: cb.y, kind: "midrise5" });
        reserved.push({ x: cb.x, y: cb.y - 24, r: 168 });
      } else if (cb.kind === "townhouse2") {
        obstacles.push({ x0: cb.x - 25 * sc, y0: cb.y - 23 * sc, x1: cb.x + 36 * sc, y1: cb.y, kind: "townhouse2" });
        reserved.push({ x: cb.x, y: cb.y - 20, r: 136 });
      } else if (cb.kind === "house") {
        obstacles.push({ x0: cb.x - 22 * sc, y0: cb.y - 19 * sc, x1: cb.x + 32 * sc, y1: cb.y, kind: "house" });
        reserved.push({ x: cb.x, y: cb.y - 18, r: 112 });
      } else if (cb.kind === "gazebo") {
        obstacles.push({ x0: cb.x - 19 * sc, y0: cb.y - 14 * sc, x1: cb.x + 19 * sc, y1: cb.y, kind: "gazebo" });
        reserved.push({ x: cb.x, y: cb.y, r: 92 });
        spots.push({
          id: `wi-gazebo-${cb.x}`,
          kind: "world_interact",
          interactKind: "gazebo",
          label: "Зимняя беседка",
          place: "Обняться и согреться под фонариком",
          x: cb.x, y: cb.y,
          doorX: cb.x, doorY: cb.y + 26,
          seatX: cb.x, seatY: cb.y - 2,
          actionText: "В беседку",
          radius: 70,
        });
      } else if (cb.kind === "snowman") {
        obstacles.push({ x0: cb.x - 12, y0: cb.y - 8, x1: cb.x + 12, y1: cb.y + 2, kind: "snowman" });
        reserved.push({ x: cb.x, y: cb.y, r: 44 });
        spots.push({
          id: `wi-snowman-${cb.x}-${cb.y}`,
          kind: "world_interact",
          interactKind: "snowman",
          label: "Снеговик",
          place: "Поправить шарфик и поиграть в снежки",
          x: cb.x, y: cb.y,
          doorX: cb.x, doorY: cb.y + 22,
          seatX: cb.x, seatY: cb.y + 12,
          actionText: "Снежки",
          radius: 54,
        });
      } else if (cb.kind === "notice_board") {
        obstacles.push({ x0: cb.x - 18, y0: cb.y - 8, x1: cb.x + 18, y1: cb.y + 2, kind: "sign" });
        reserved.push({ x: cb.x, y: cb.y, r: 42 });
      }
    });

    // 7. Тёплые пермские фонари вдоль набережной, проспектов и вокруг Новогодней ёлки
    const lampList = [
      // Набережная Камы (y=368..378)
      [420, 382, "vintage"], [720, 382, "vintage"], [1040, 382, "vintage"], [1380, 382, "vintage"],
      [1720, 382, "double"], [2120, 382, "double"], [2460, 382, "vintage"], [2800, 382, "vintage"],
      [3140, 382, "vintage"], [3460, 382, "vintage"],
      // Набережный проезд (y=544)
      [620, 546, "vintage"], [1200, 546, "vintage"], [1620, 546, "double"], [2220, 546, "double"], [2660, 546, "vintage"], [3200, 546, "vintage"],
      // Комсомольский проспект (y=1122 / y=1278)
      [300, 1296, "vintage"], [815, 1296, "double"], [1100, 1278, "vintage"], [1480, 1278, "vintage"],
      [1780, 1278, "double"], [2060, 1278, "double"], [2380, 1278, "vintage"], [2720, 1278, "vintage"],
      [3140, 1278, "vintage"], [3480, 1278, "vintage"],
      // ул. Куйбышева (y=2058)
      [480, 2058, "vintage"], [760, 2058, "vintage"], [1240, 2058, "vintage"], [1680, 2058, "double"],
      [2160, 2058, "double"], [2580, 2058, "vintage"], [3080, 2058, "vintage"], [3440, 2058, "vintage"],
      // Эспланада бульвар и вокруг Главной ёлки
      [1790, 820, "double"], [2050, 820, "double"], [1790, 1020, "double"], [2050, 1020, "double"],
      [1700, 1460, "double"], [2140, 1460, "double"], [1700, 1740, "double"], [2140, 1740, "double"],
      // ул. Ленина и ул. Сибирская
      [856, 860, "vintage"], [856, 1520, "vintage"], [2984, 1440, "vintage"],
    ];
    lampList.forEach(([lx, ly, variant]) => {
      decorItems.push({ kind: "lamp", variant, x: lx, y: ly, s: 2 });
      obstacles.push({ x0: lx - 6, y0: ly - 6, x1: lx + 6, y1: ly + 2, kind: "lamp" });
      reserved.push({ x: lx, y: ly, r: 34 });
    });

    // Праздничные гирлянды над Эспланадой и у «СЧАСТЬЕ НЕ ЗА ГОРАМИ»
    garlands = [
      [1700, 1408, 2140, 1408, 20, 0],
      [1700, 1688, 2140, 1688, 22, 1],
      [1700, 1408, 1700, 1688, 14, 2],
      [2140, 1408, 2140, 1688, 14, 3],
      [1720, 330, 2120, 330, 14, 4],
    ];

    // Вазоны на входах на площадь Эспланады
    [[1695, 1510], [2145, 1510], [1695, 1630], [2145, 1630]].forEach(([px, py]) => {
      decorItems.push({ kind: "planter", x: px, y: py, s: 2 });
      obstacles.push({ x0: px - 10, y0: py - 8, x1: px + 10, y1: py + 2, kind: "planter" });
      reserved.push({ x: px, y: py, r: 34 });
    });

    // 8. Асимметричные зимние рощи (ели, берёзы, заснеженные деревья, сугробы, кустики)
    const rng = mulberry32(20261227);
    const placedNature = [];
    const canPlaceNature = (dx, dy, spacing) => {
      if (dx < 160 || dx > W - 160 || dy < KAMA_ICE_Y + 125 || dy > H - 160) return false;
      if (isRoadAt(dx, dy, 46)) return false;
      for (let k = 0; k < reserved.length; k++) {
        if (Math.hypot(reserved[k].x - dx, reserved[k].y - dy) < reserved[k].r) return false;
      }
      for (let k = 0; k < placedNature.length; k++) {
        if (Math.hypot(placedNature[k].x - dx, placedNature[k].y - dy) < spacing) return false;
      }
      return true;
    };

    const pickWinterItem = (dx, dy, isSub) => {
      const r = rng();
      if (!isSub && r < 0.44) return { kind: "pine", x: dx, y: dy, s: 3, season: "winter" };
      if (!isSub && r < 0.68) return { kind: "birch", x: dx, y: dy, s: 3, season: "winter" };
      if (!isSub && r < 0.78) return { kind: "round_tree", x: dx, y: dy, s: 3, season: "winter" };
      if (r < 0.87) return { kind: "snow_mound", x: dx, y: dy, s: 2 };
      if (r < 0.93) return { kind: "bush", x: dx, y: dy, s: 2, season: "winter" };
      if (r < 0.97) return { kind: "rock", x: dx, y: dy, s: 2, winter: true };
      return { kind: "stump", x: dx, y: dy, s: 2, winter: true };
    };

    let groves = 0, tries = 0;
    while (groves < 28 && tries < 600) {
      tries++;
      const gx = Math.round(200 + rng() * (W - 400));
      const gy = Math.round(KAMA_ICE_Y + 140 + rng() * (H - KAMA_ICE_Y - 320));
      if (!canPlaceNature(gx, gy, 88)) continue;
      const main = pickWinterItem(gx, gy, false);
      placedNature.push(main);
      decorItems.push(main);
      groves++;

      const comps = 2 + (rng() > 0.45 ? 1 : 0);
      for (let ci = 0; ci < comps; ci++) {
        const ang = rng() * Math.PI * 2;
        const dist = 46 + rng() * 48;
        const cx0 = Math.round(gx + Math.cos(ang) * dist);
        const cy0 = Math.round(gy + Math.sin(ang) * dist);
        if (!canPlaceNature(cx0, cy0, 48)) continue;
        const sub = pickWinterItem(cx0, cy0, ci > 0);
        placedNature.push(sub);
        decorItems.push(sub);
      }
    }

    let extraTries = 0;
    while (placedNature.length < 185 && extraTries < 900) {
      extraTries++;
      const dx = Math.round(180 + rng() * (W - 360));
      const dy = Math.round(KAMA_ICE_Y + 135 + rng() * (H - KAMA_ICE_Y - 310));
      if (!canPlaceNature(dx, dy, 66)) continue;
      const it = pickWinterItem(dx, dy, false);
      placedNature.push(it);
      decorItems.push(it);
    }

    // Коллайдеры только для стволов деревьев и твёрдого декора (за кроной можно свободно гулять!)
    placedNature.forEach((it) => {
      if (it.kind === "birch") {
        obstacles.push({ x0: it.x - 10, y0: it.y - 10, x1: it.x + 10, y1: it.y + 1, kind: "tree_trunk" });
      } else if (it.kind === "pine" || it.kind === "round_tree") {
        obstacles.push({ x0: it.x - 12, y0: it.y - 11, x1: it.x + 12, y1: it.y + 1, kind: "tree_trunk" });
      } else if (it.kind === "bush") {
        obstacles.push({ x0: it.x - 12, y0: it.y - 8, x1: it.x + 12, y1: it.y + 1, kind: "bush" });
      } else if (it.kind === "rock") {
        obstacles.push({ x0: it.x - 12, y0: it.y - 7, x1: it.x + 12, y1: it.y + 1, kind: "rock" });
      } else if (it.kind === "stump") {
        obstacles.push({ x0: it.x - 10, y0: it.y - 6, x1: it.x + 10, y1: it.y + 1, kind: "stump" });
      }
    });

    for (const tree of forestEdge) {
      const hw = tree.kind === "birch" ? 10 : 12;
      obstacles.push({
        x0: Math.max(80, tree.x - hw),
        y0: Math.max(KAMA_ICE_Y, tree.y - 11),
        x1: Math.min(W - 80, tree.x + hw),
        y1: Math.min(H - 80, tree.y + 2),
        kind: "tree_trunk",
      });
    }

    // Невидимый парапет вдоль набережной Камы (чтобы не выйти на лёд за перила!)
    obstacles.push({ x0: 0, y0: 0, x1: W, y1: KAMA_ICE_Y + 24, kind: "kama_river" });

    // Компактные коллайдеры сундуков-месяцев (свободный подход спереди и по бокам!)
    for (let i = 0; i < CHEST_COORDS.length; i++) {
      const cc = CHEST_COORDS[i];
      obstacles.push({ x0: cc.x - 22, y0: cc.y - 16, x1: cc.x + 22, y1: cc.y + 2, kind: "chest" });
    }

    initialized = true;
  }

  /* -------------------- Сундук и вспомогательные функции -------------------- */
  function drawChestSafe(ctx, sp, isOpen, isGlow, t) {
    const S = window.PixelSprites;
    if (S && S.nanoWorld && S.nanoWorld.chest && S.nanoWorld.chest(ctx, sp.x, sp.y, null, isOpen, isGlow, t, quietWeather?.matches)) {
      return;
    }
    if (S && S.drawChest) {
      S.drawChest(ctx, sp.x, sp.y, 3, { open: isOpen, glow: isGlow, locked: false, t });
      return;
    }
    const bx = Math.round(sp.x), by = Math.round(sp.y);
    ctx.fillStyle = "rgba(18, 24, 42, 0.28)";
    ctx.fillRect(bx - 18, by - 2, 42, 10);
    ctx.fillStyle = "#3a2216";
    ctx.fillRect(bx - 22, by - 22, 44, 24);
    ctx.fillStyle = isOpen ? "#7c5234" : "#b8743c";
    ctx.fillRect(bx - 19, by - 19, 38, 18);
    ctx.fillStyle = "#ffe066";
    ctx.fillRect(bx - 4, by - 13, 8, 6);
  }

  /* -------------------- Основной рендер мира -------------------- */
  const quietWeather = window.matchMedia?.("(prefers-reduced-motion: reduce)");

  function draw(pctx, camX, camY, vw, vh, t, opts) {
    if (!initialized) buildSpotsAndDecor(window.LOVE_DATA);
    const o = opts || {};
    const S = window.PixelSprites;
    const snapCamX = camX, snapCamY = camY;
    const sx = (typeof o.scaleX === "number" && o.scaleX > 0) ? o.scaleX : 0.5;
    const sy = (typeof o.scaleY === "number" && o.scaleY > 0) ? o.scaleY : sx;

    pctx.save();
    pctx.setTransform(sx, 0, 0, sy, 0, 0);
    pctx.imageSmoothingEnabled = false;
    pctx.fillStyle = "#9db5d1";
    pctx.fillRect(0, 0, vw + 4, vh + 4);
    pctx.translate(-snapCamX, -snapCamY);

    // 1. Видимые 2D-чанки 640×640
    const cx0 = Math.max(0, Math.floor((snapCamX - 32) / CHUNK_SIZE));
    const cx1 = Math.min(CHUNKS_X - 1, Math.floor((snapCamX + vw + 32) / CHUNK_SIZE));
    const cy0 = Math.max(0, Math.floor((snapCamY - 32) / CHUNK_SIZE));
    const cy1 = Math.min(CHUNKS_Y - 1, Math.floor((snapCamY + vh + 32) / CHUNK_SIZE));
    pctx.save();
    pctx.setTransform(1, 0, 0, 1, 0, 0);
    pctx.imageSmoothingEnabled = false;
    for (let cy = cy0; cy <= cy1; cy++) {
      const dy0 = Math.round((cy * CHUNK_SIZE - snapCamY) * sy);
      const dy1 = Math.round(((cy + 1) * CHUNK_SIZE - snapCamY) * sy);
      for (let cx = cx0; cx <= cx1; cx++) {
        const chCanvas = getChunk(cx, cy);
        if (!chCanvas) continue;
        const dx0 = Math.round((cx * CHUNK_SIZE - snapCamX) * sx);
        const dx1 = Math.round(((cx + 1) * CHUNK_SIZE - snapCamX) * sx);
        const dw = cx === CHUNKS_X - 1 ? Math.round(chCanvas.width * 2 * sx) : (dx1 - dx0);
        const dh = cy === CHUNKS_Y - 1 ? Math.round(chCanvas.height * 2 * sy) : (dy1 - dy0);
        pctx.drawImage(chCanvas, dx0, dy0, Math.max(1, dw), Math.max(1, dh));
      }
    }
    pctx.restore();

    const rainLevel = o.rainLevel || 0;
    window.WorldWind?.puddles(pctx, snapCamX, snapCamY, vw, vh, t, rainLevel,
      seasonAt, isWaterAt, quietWeather?.matches, rainWeight);

    // 1б. Живое мерцание кристаллов льда на замёрзшей Каме
    if (snapCamY < KAMA_ICE_Y && !quietWeather?.matches) {
      pctx.fillStyle = "rgba(255, 255, 255, 0.85)";
      const startX = Math.max(60, Math.floor(snapCamX / 110) * 110);
      const endX = Math.min(W - 60, snapCamX + vw + 110);
      for (let ix = startX; ix < endX; ix += 110) {
        const iy = 96 + Math.round(hash2(ix, 17) * 165);
        if (Math.sin(t * 2.4 + ix * 0.03) > 0.72) {
          pctx.fillRect(Math.round(ix / 2) * 2, Math.round(iy / 2) * 2, 4, 2);
          pctx.fillRect(Math.round(ix / 2) * 2 + 2, Math.round(iy / 2) * 2 - 2, 2, 6);
        }
      }
    }

    const padX = 280, padY = 440;
    const minX = snapCamX - padX, maxX = snapCamX + vw + padX;
    const minY = snapCamY - 160, maxY = snapCamY + vh + padY;
    const renderList = [];
    const story = o.story || null;
    const couple = Array.isArray(o.actors) ? o.actors.find((a) => a.revealAnchors) : null;
    sceneWindTime = t;
    sceneWindCalm = Boolean(quietWeather?.matches);
    let pairWarmth = 0;

    // 2. Лесная опушка (Y-сортировка + прозрачность крон)
    for (let i = 0; i < forestEdge.length; i++) {
      const tree = forestEdge[i];
      if (tree.x < snapCamX - 100 || tree.x > snapCamX + vw + 100 ||
          tree.y < snapCamY - 40 || tree.y > snapCamY + vh + 190) continue;
      renderList.push({
        x: tree.x, y: tree.y + 1, cover: tree, coverTree: true,
        draw: (c) => drawForestTree(c, tree, t, sceneWindCalm),
      });
    }

    // 3. Декор + тёплые лужи света фонарей
    for (let i = 0; i < decorItems.length; i++) {
      const it = decorItems[i];
      if (it.x < minX || it.x > maxX || it.y < minY || it.y > maxY) continue;
      if (it.kind === "lamp") {
        const wide = it.variant === "double";
        const lamp = { x: it.x, y: it.y + 7, rx: wide ? 84 : 66, ry: wide ? 36 : 30, power: wide ? 0.84 : 0.74 };
        pairWarmth = Math.max(pairWarmth, drawWarmSource(pctx, lamp, couple?.revealAnchors));
      } else if (it.kind === "happiness_sign") {
        const glow = { x: it.x, y: it.y + 16, rx: 145, ry: 48, power: 0.45 };
        pairWarmth = Math.max(pairWarmth, drawWarmSource(pctx, glow, couple?.revealAnchors));
      }
      const coverTree = isTree(it);
      renderList.push({
        x: it.x,
        y: coverTree ? it.y + 1 : it.y,
        cover: (coverTree || solidDecorKinds.has(it.kind)) ? it : null,
        coverTree,
        draw: (c) => drawDecorItem(c, it, t, sceneWindCalm),
      });
    }

    // 4. Споты: дневник, сундуки, 7 зданий Перми, главная ёлка Эспланады
    const opened = o.openedChests || new Set();
    for (let i = 0; i < spots.length; i++) {
      const sp = spots[i];
      if (sp.x < minX || sp.x > maxX || sp.y < minY || sp.y > maxY) continue;

      if (sp.kind === "chest") {
        const isOpen = opened.has(sp.monthIdx);
        const isGlow = o.nearSpotId === sp.id || !isOpen;
        renderList.push({
          x: sp.x, y: sp.y,
          draw: (c) => drawChestSafe(c, sp, isOpen, isGlow, t),
        });
      } else if (sp.kind === "building") {
        const doorGlow = { x: sp.doorX, y: sp.doorY, rx: 72, ry: 38, power: 0.78 };
        pairWarmth = Math.max(pairWarmth, drawWarmSource(pctx, doorGlow, couple?.revealAnchors));
        const doorAnim = (o.openDoor && o.openDoor.id === sp.id) ? o.openDoor.progress : 0;
        renderList.push({
          x: sp.x, y: sp.y,
          cover: sp, landmark: sp.landmark,
          draw: (c) => {
            if (S && S.drawLandmark) {
              S.drawLandmark(c, sp.landmark, sp.x, sp.y, 3, t, "winter");
              if (doorAnim > 0.02 && S.drawBuildingOpenDoor) {
                S.drawBuildingOpenDoor(c, sp.landmark, sp.x, sp.y, 3, doorAnim);
              }
            }
          },
        });
      } else if (sp.kind === "finale") {
        const treeGlow = { x: sp.x, y: sp.y + 12, rx: 148, ry: 72, power: 0.86 };
        pairWarmth = Math.max(pairWarmth, drawWarmSource(pctx, treeGlow, couple?.revealAnchors));
        renderList.push({
          x: sp.x, y: sp.y,
          draw: (c) => {
            if (S && S.drawLandmark) S.drawLandmark(c, "newyear_tree", sp.x, sp.y, 3, t, "winter");
          },
        });
      } else if (sp.kind === "story" && sp.storyId === "diary" && !(story && story.diaryFound)) {
        renderList.push({
          x: sp.x, y: sp.y,
          draw: (c) => {
            if (S && S.drawDiaryPickup) {
              S.drawDiaryPickup(c, sp.x, sp.y, 2.4, t);
            } else {
              const bob = Math.round(Math.sin(t * 5) * 3);
              c.fillStyle = "#3d1c24";
              c.fillRect(sp.x - 10, sp.y - 16 + bob, 20, 16);
              c.fillStyle = "#c94a63";
              c.fillRect(sp.x - 8, sp.y - 14 + bob, 16, 12);
              c.fillStyle = "#ffe066";
              c.fillRect(sp.x - 2, sp.y - 10 + bob, 4, 4);
            }
          },
        });
      }
    }

    // 5. Золотой маячок GPS-пути
    if (o.waypoint && typeof o.waypoint.x === "number" && typeof o.waypoint.y === "number") {
      const wp = o.waypoint;
      const pulse = 1 + Math.round(Math.sin(t * 6) * 2);
      pctx.fillStyle = "rgba(255, 224, 102, 0.35)";
      pctx.fillRect(Math.round(wp.x / 2) * 2 - 14 - pulse, Math.round(wp.y / 2) * 2 - 8, 28 + pulse * 2, 16);
      pctx.fillStyle = "#ffe066";
      pctx.fillRect(Math.round(wp.x / 2) * 2 - 8, Math.round(wp.y / 2) * 2 - 4, 16, 8);
    }

    // 6. Светящиеся предметы побочных заданий
    if (!o.hideSideQuestItems && sideQuestItems.length) {
      const colSet = o.collectedSideQuestItems || collectedSideQuestIds;
      for (let i = 0; i < sideQuestItems.length; i++) {
        const sqi = sideQuestItems[i];
        if (isSideQuestItemInSet(sqi.id, colSet)) continue;
        if (sqi.x < snapCamX - 48 || sqi.x > snapCamX + vw + 48 || sqi.y < snapCamY - 48 || sqi.y > snapCamY + vh + 64) continue;
        renderList.push({
          x: sqi.x, y: sqi.y,
          draw: (c) => drawSingleSideQuestItem(c, sqi, t),
        });
      }
    }

    // 7. Пара героев и доп. актёры
    let actorReveal = null;
    if (Array.isArray(o.actors)) {
      for (const act of o.actors) {
        renderList.push(act);
        if (act.revealAnchors) actorReveal = { anchors: act.revealAnchors, y: act.y };
      }
    }

    // 8. Жители Перми и гуляющая во дворике кошечка Твикс!
    if (!o.hideNpcs && worldNpcs.length) {
      const nMinX = snapCamX - 72, nMaxX = snapCamX + vw + 72;
      const nMinY = snapCamY - 72, nMaxY = snapCamY + vh + 96;
      for (let i = 0; i < worldNpcs.length; i++) {
        const n = worldNpcs[i];
        const nx = n.cx + n.dodgeX;
        const ny = n.cy + n.dodgeY;
        if (nx < nMinX || nx > nMaxX || ny < nMinY || ny > nMaxY) continue;
        const bx = 2 * Math.round(nx / 2);
        const by = 2 * Math.round(ny / 2);
        const isTwix = n.id === "twix-outdoor" || n.preset === "twix";
        renderList.push({
          x: nx,
          y: Math.round(ny),
          draw: (c) => {
            if (window.__mdReportActor) window.__mdReportActor(`npc:${n.id}`, bx, by, isTwix ? 34 : 58, true);
            if (isTwix) {
              if (S && S.drawPixelCat) {
                S.drawPixelCat(c, bx, by, 2.1, t, {
                  variant: "twix",
                  dir: n.dir,
                  frame: n.frame, sit: n.pause > 0, petted: n.petTime > 0,
                });
              } else {
                drawTwixFallback(c, bx, by, 2.1, t, n.frame !== 0);
              }
              if (!(n.petTime > 0) && Math.sin(t * 1.4) > 0.65 && S && S.drawPixelHeart) {
                S.drawPixelHeart(c, bx - 6, by - 54 + Math.round(Math.sin(t * 4) * 2), 2, "#ff7aa2", "#fff0f4");
              }
              return;
            }
            if (window.__mdIsSpeakerNpc && window.__mdIsSpeakerNpc(n.id) && window.__mdDrawSpeakerBackGlow) {
              window.__mdDrawSpeakerBackGlow(c, bx, by, "npc", t, 2);
            }
            if (S && S.drawNpcCharacter) {
              S.drawNpcCharacter(c, n.preset, bx, by, 2, n.frame, "winter", n.dir);
            }
            if (n.bubble && Math.sin(t * 1.05 + i * 1.7) > 0.38 && S && S.drawNpcBubble) {
              S.drawNpcBubble(c, bx, by - 54, n.bubble, t + i * 0.4);
            }
          },
        });
      }
    }

    renderList.sort((a, b) => a.y - b.y);
    const reveal = configureReveals(renderList, actorReveal, t);
    for (let i = 0; i < renderList.length; i++) {
      const entry = renderList[i];
      if (reveal && entry.depthMix) drawWithDepthReveal(pctx, entry, reveal, sx, sy, snapCamX, snapCamY);
      else if (entry === couple && pairWarmth > 0.02) drawLitPair(pctx, entry, pairWarmth);
      else entry.draw(pctx);
    }

    // 9. Тёплые новогодние гирлянды над Эспланадой и набережной
    for (let i = 0; i < garlands.length; i++) {
      const [gx1, gy1, gx2, gy2, sag, ph] = garlands[i];
      if (Math.max(gx1, gx2) < snapCamX - 40 || Math.min(gx1, gx2) > snapCamX + vw + 40) continue;
      if (Math.max(gy1, gy2) + sag < snapCamY - 40 || Math.min(gy1, gy2) > snapCamY + vh + 40) continue;
      drawFestiveGarland(pctx, gx1, gy1, gx2, gy2, sag, t, ph);
    }

    if (window.WorldWind && window.WorldWind.draw) {
      window.WorldWind.draw(pctx, snapCamX, snapCamY, vw, vh, t, seasonAt, sceneWindCalm || o.weatherStep === 4);
      window.WorldWind.drops(pctx, snapCamX, snapCamY, vw, vh, t, rainLevel,
        seasonAt, o.weatherStep || 1, sceneWindCalm, rainWeight);
    }

    pctx.restore();
  }

  /* -------------------- Подписи 1:1 (CrispText), компас 8-dir и зимний снегопад -------------------- */
  const WEATHER = Array.from({ length: 78 }, (_, i) => {
    const layer = i % 3;
    return {
      x: ((i * 173.3 + layer * 41.7) % 1000) / 1000,
      y: ((i * 97.7 + layer * 63.1) % 1000) / 1000,
      layer,
      speed: (0.028 + (i % 5) * 0.008) * (0.72 + layer * 0.34),
      drift: (i % 2 === 0 ? 1 : -1) * (0.010 + (i % 5) * 0.004) * (0.75 + layer * 0.3),
      phase: i * 1.17,
    };
  });

  const COMPASS_CARD_E = [
    "......OO.....", "......OGO....", "......OGGO...", ".OOOOOOGGGO..", ".OGGGGGGGGGO.",
    ".OGGGGGGGGGGO", ".OGGGGGGGGGO.", ".OOOOOOGGGO..", "......OGGO...", "......OGO....", "......OO.....",
  ];
  const COMPASS_DIAG_SE = [
    ".OOO........", "OOGO........", "OGGGO.......", "OOGGGO..OOOO", ".OOGGGOOGGGO", "..OOGGGOGGGO",
    "...OOGGGGGGO", "....OOGGGGGO", "...OGGGGGGGO", "...OGGGGGGGO", "...OGGGGGGGO", "...OOOOOOOOO",
  ];
  const TARGET_ARROW_DOWN = [
    "...OOOOOO...", "...OHHHGO...", "...OHGGGO...", ".OOOHGGGOOO.", "OHHHGGGGGHGO",
    ".OGGGGGGGGO.", "..OGGGGGGO..", "...OGGGGO...", "....OGGO....", ".....OO.....",
  ];
  const COMPASS_DIR8_VEC = [[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];

  function drawCompassArrow8(ctx, cx, cy, dir8) {
    const u = 2, d = ((dir8 % 8) + 8) % 8, isDiag = (d & 1) === 1;
    let gw = 0, gh = 0, sample = null;
    if (!isDiag) {
      const bh = COMPASS_CARD_E.length, bw = COMPASS_CARD_E[0].length;
      if (d === 0) { gw = bw; gh = bh; sample = (x, y) => COMPASS_CARD_E[y][x]; }
      else if (d === 4) { gw = bw; gh = bh; sample = (x, y) => COMPASS_CARD_E[y][bw - 1 - x]; }
      else if (d === 2) { gw = bh; gh = bw; sample = (x, y) => COMPASS_CARD_E[bh - 1 - x][y]; }
      else { gw = bh; gh = bw; sample = (x, y) => COMPASS_CARD_E[x][bw - 1 - y]; }
    } else {
      const bs = COMPASS_DIAG_SE.length;
      gw = bs; gh = bs;
      if (d === 1) sample = (x, y) => COMPASS_DIAG_SE[y][x];
      else if (d === 3) sample = (x, y) => COMPASS_DIAG_SE[y][bs - 1 - x];
      else if (d === 5) sample = (x, y) => COMPASS_DIAG_SE[bs - 1 - y][bs - 1 - x];
      else sample = (x, y) => COMPASS_DIAG_SE[bs - 1 - y][x];
    }
    const ox = Math.round((cx - gw * u * 0.5) / u) * u;
    const oy = Math.round((cy - gh * u * 0.5) / u) * u;
    for (let y = 0; y < gh; y++) {
      for (let x = 0; x < gw; x++) {
        const ch = sample(x, y);
        if (ch === ".") continue;
        if (ch === "O") ctx.fillStyle = "#261a14";
        else {
          const topCh = y > 0 ? sample(x, y - 1) : ".";
          const leftCh = x > 0 ? sample(x - 1, y) : ".";
          ctx.fillStyle = (topCh === "O" || leftCh === "O") ? "#fff7c2" : "#ffe066";
        }
        ctx.fillRect(ox + x * u, oy + y * u, u, u);
      }
    }
  }

  function drawTargetDownArrow(ctx, cx, bottomY) {
    const u = 2, gh = TARGET_ARROW_DOWN.length, gw = TARGET_ARROW_DOWN[0].length;
    const ox = Math.round((cx - gw * u * 0.5) / u) * u;
    const oy = Math.round((bottomY - gh * u) / u) * u;
    for (let y = 0; y < gh; y++) {
      for (let x = 0; x < gw; x++) {
        const ch = TARGET_ARROW_DOWN[y][x];
        if (ch === ".") continue;
        ctx.fillStyle = ch === "O" ? "#261a14" : (ch === "H" ? "#fff7c2" : "#ffe066");
        ctx.fillRect(ox + x * u, oy + y * u, u, u);
      }
    }
  }

  function drawOverlay(ctx, camX, camY, vw, vh, t, opts) {
    if (!initialized) buildSpotsAndDecor(window.LOVE_DATA);
    const o = opts || {};
    const CT = (!o.skipCrispText && window.CrispText) ? window.CrispText : null;
    const story = o.story || null;
    const snapCamX = camX, snapCamY = camY;
    const minX = snapCamX - 240, maxX = snapCamX + vw + 240;
    const minY = snapCamY - 140, maxY = snapCamY + vh + 420;

    const putLabel = (wx, wy, text, color, size, outline) => {
      if (CT) {
        CT.label(wx, wy, text, { color: color || "#ffffff", size: size || 12, outline: outline || "#261a14" });
      }
    };

    // Надпись на знаменитом красном арт-объекте «СЧАСТЬЕ НЕ ЗА ГОРАМИ» через CrispText 1:1
    if (CT && HAPPINESS_POS.x >= minX && HAPPINESS_POS.x <= maxX && HAPPINESS_POS.y >= minY && HAPPINESS_POS.y <= maxY) {
      if (!(window.PixelSprites && window.PixelSprites.drawHappinessSign)) {
        putLabel(HAPPINESS_POS.x, HAPPINESS_POS.y - 24, "СЧАСТЬЕ НЕ ЗА ГОРАМИ", "#fff5f5", 14, "#590e1a");
      } else {
        putLabel(HAPPINESS_POS.x, HAPPINESS_POS.y - 58, "Набережная Камы", "#fff5db", 12, "#261a14");
      }
    }

    // Спокойные подписи к полянкам снежных ангелов
    if (CT) {
      SNOW_ANGEL_LAWNS.forEach((ln) => {
        if (ln.x >= minX && ln.x <= maxX && ln.y >= minY && ln.y <= maxY) {
          putLabel(ln.x, ln.y + 4, "Снежные ангелы", "#e8f4ff", 12, "#2a3c58");
        }
      });
    }

    // Подписи зданий (высоко над крышами — 0 перекрытий с крыльцом и вывесками!), сундуков, дневника и ёлки
    for (let i = 0; i < spots.length; i++) {
      const sp = spots[i];
      if (sp.x < minX || sp.x > maxX || sp.y < minY || sp.y > maxY) continue;
      const isNear = o.nearSpotId === sp.id;
      if (isNear && (sp.kind === "chest" || sp.kind === "story" || sp.kind === "finale")) continue;

      if (sp.kind === "chest") {
        putLabel(sp.x, sp.y + 22, sp.label, isNear ? "#ffe066" : "#f5f4f0", 12);
      } else if (sp.kind === "building") {
        const by = Math.round(sp.y - (sp.labelOffY || 232));
        if (sp.x >= snapCamX + 48 && sp.x <= snapCamX + vw - 48 && by >= snapCamY + 24 && by <= snapCamY + vh - 32) {
          putLabel(sp.x, by, sp.label, isNear ? "#ffe066" : "#fff5db", 12);
        }
      } else if (sp.kind === "story" && sp.storyId === "diary" && !(story && story.diaryFound)) {
        putLabel(sp.x, sp.y - 34, sp.label, "#ffe066", 12);
      } else if (sp.kind === "finale") {
        putLabel(sp.x, sp.y + 46, sp.label, "#ffe066", 12);
      }
    }

    // Подпись над кошечкой Твикс
    if (CT) {
      const twix = worldNpcs.find((n) => n.id === "twix-outdoor");
      if (twix) {
        const tx = twix.cx + twix.dodgeX;
        const ty = twix.cy + twix.dodgeY;
        if (tx >= minX && tx <= maxX && ty >= minY && ty <= maxY && o.nearNpcId !== twix.id) {
          putLabel(tx, ty - 34, "Твикс", "#ffe08a", 12, "#2e1c14");
        }
      }
    }

    // Подписи находок побочных заданий
    if (!o.hideSideQuestItems && sideQuestItems.length && CT) {
      const colSet = o.collectedSideQuestItems || collectedSideQuestIds;
      for (let i = 0; i < sideQuestItems.length; i++) {
        const sqi = sideQuestItems[i];
        if (isSideQuestItemInSet(sqi.id, colSet)) continue;
        if (sqi.x < minX || sqi.x > maxX || sqi.y < minY || sqi.y > maxY) continue;
        if (o.nearSideQuestItemId !== sqi.id) putLabel(sqi.x, sqi.y - 26, sqi.label, "#fff5db", 12);
      }
    }

    // 8-направленный пиксельный компас за экраном + золотая стрелка над целью
    if (o.waypoint && typeof o.waypoint.x === "number" && typeof o.waypoint.y === "number") {
      const wx = o.waypoint.x, wy = o.waypoint.y;
      const sx = wx - snapCamX, sy = wy - snapCamY;
      if (sx < 36 || sx > vw - 36 || sy < 48 || sy > vh - 56) {
        const ang = Math.atan2(sy - vh / 2, sx - vw / 2);
        const rx = vw / 2 - 64, ry = vh / 2 - 86;
        const sc = Math.min(rx / Math.max(0.001, Math.abs(Math.cos(ang))), ry / Math.max(0.001, Math.abs(Math.sin(ang))));
        const ax = Math.round((vw / 2 + Math.cos(ang) * sc) / 2) * 2;
        const ay = Math.round((vh / 2 + Math.sin(ang) * sc) / 2) * 2;
        const dir8 = ((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8;
        const bob = Math.round(Math.sin(t * 6.2)) * 2;
        drawCompassArrow8(ctx, ax + COMPASS_DIR8_VEC[dir8][0] * bob, ay + COMPASS_DIR8_VEC[dir8][1] * bob, dir8);
        if (CT && o.waypoint.label) {
          const distM = Math.round(Math.hypot(wx - (snapCamX + vw / 2), wy - (snapCamY + vh / 2)) / 10);
          putLabel(snapCamX + ax, snapCamY + ay + 22, `${o.waypoint.label} (${distM}м)`, "#ffe066", 12);
        }
      } else {
        const tx = Math.round(sx / 2) * 2;
        const ty = Math.round((wy - 36 - snapCamY) / 2) * 2 + Math.round(Math.sin(t * 6.4) * 2) * 2;
        drawTargetDownArrow(ctx, tx, ty);
      }
    }

    // 3-слойный уютный зимний снегопад
    if (quietWeather?.matches) return;
    const camPar = 0.00024;
    const weatherStep = Math.max(1, (o && o.weatherStep) || 1);
    ctx.save();
    const snowAlpha = ctx.globalAlpha;
    WEATHER.forEach((p, wIdx) => {
      if (weatherStep > 1 && (wIdx % weatherStep !== 0)) return;
      const closeSnow = p.layer === 2;
      if (closeSnow && Math.floor(wIdx / 3) % 4 !== 0) return;
      const fall = closeSnow ? p.speed * 0.58 : p.speed;
      const parScale = 0.45 + p.layer * 0.35;
      const fx = ((((p.x - snapCamX * camPar * parScale + t * p.drift + Math.sin(t * (1.15 + p.layer * 0.25) + p.phase) * 0.015) % 1) + 1) % 1);
      const fy = ((((p.y - snapCamY * camPar * parScale + t * fall) % 1) + 1) % 1);
      const sx = Math.round((fx * vw) / 2) * 2;
      const sy = Math.round((fy * vh) / 2) * 2;
      if (o.rainLevel) ctx.globalAlpha = snowAlpha * (1 - o.rainLevel * rainWeight(snapCamX+sx, snapCamY+sy));
      if (p.layer === 0) {
        ctx.fillStyle = "rgba(216, 232, 252, 0.52)";
        ctx.fillRect(sx, sy, 2, 2);
      } else if (p.layer === 1) {
        ctx.fillStyle = "rgba(235, 245, 255, 0.80)";
        ctx.fillRect(sx, sy, 3, 2);
        ctx.fillStyle = "rgba(255, 255, 255, 0.94)";
        ctx.fillRect(sx, sy, 2, 2);
      } else {
        ctx.fillStyle = "rgba(206, 228, 255, 0.78)";
        ctx.fillRect(sx - 2, sy, 6, 2);
        ctx.fillRect(sx, sy - 2, 2, 6);
        ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
        ctx.fillRect(sx, sy, 2, 2);
      }
    });
    ctx.restore();
  }

  /* -------------------- Пиксельная мини-карта Зимней Перми -------------------- */
  function buildMinimapBase(mw, mh) {
    const c = document.createElement("canvas");
    c.width = mw;
    c.height = mh;
    const mctx = c.getContext("2d");
    mctx.imageSmoothingEnabled = false;
    const step = 2;
    for (let y = 0; y < mh; y += step) {
      const wy = ((y + 1) / mh) * H;
      for (let x = 0; x < mw; x += step) {
        const wx = ((x + 1) / mw) * W;
        if (wy < KAMA_ICE_Y) {
          mctx.fillStyle = wy < 68 ? "#9db2cc" : "#89b7df";
        } else {
          const rt = roadTypeAt(wx, wy);
          if (rt === "embank") mctx.fillStyle = "#b5c2d4";
          else if (rt === "plaza") mctx.fillStyle = "#e8c86c";
          else if (rt === "avenue") mctx.fillStyle = "#6d7d96";
          else if (rt === "blvd_curb") mctx.fillStyle = "#4d5a70";
          else if (rt === "side") mctx.fillStyle = "#c9d4e3";
          else mctx.fillStyle = "#dce7f5";
        }
        mctx.fillRect(x, y, step, step);
      }
    }
    return c;
  }

  function drawMinimap(ctx, mw, mh, info) {
    if (!initialized) buildSpotsAndDecor(window.LOVE_DATA);
    const sx = mw / W, sy = mh / H;
    ctx.imageSmoothingEnabled = false;
    if (!minimapBaseCanvas || minimapBaseCanvas.width !== mw || minimapBaseCanvas.height !== mh) {
      minimapBaseCanvas = buildMinimapBase(mw, mh);
    }
    ctx.drawImage(minimapBaseCanvas, 0, 0);

    const opened = (info && info.opened) || new Set();
    spots.forEach((sp) => {
      const mx = Math.round(sp.x * sx);
      const my = Math.round(sp.y * sy);
      if (sp.kind === "building") {
        ctx.fillStyle = "#261a14";
        ctx.fillRect(mx - 4, my - 4, 8, 8);
        ctx.fillStyle = sp.landmark === "magnit" ? "#e02a2a" : (sp.landmark === "tsum_ddx" ? "#9b5de5" : "#ff9b42");
        ctx.fillRect(mx - 3, my - 3, 6, 6);
      } else if (sp.kind === "finale") {
        ctx.fillStyle = "#1b4332";
        ctx.fillRect(mx - 4, my - 4, 8, 8);
        ctx.fillStyle = "#52b788";
        ctx.fillRect(mx - 3, my - 3, 6, 6);
      } else if (sp.kind === "chest") {
        ctx.fillStyle = opened.has(sp.monthIdx) ? "#63d471" : "#ffe066";
        ctx.fillRect(mx - 2, my - 2, 4, 4);
      } else if (sp.kind === "story" && sp.storyId === "diary" && info && info.diaryPending) {
        ctx.fillStyle = "#261a14";
        ctx.fillRect(mx - 4, my - 4, 8, 8);
        ctx.fillStyle = "#ffe066";
        ctx.fillRect(mx - 3, my - 3, 6, 6);
      }
    });

    if (info && info.waypoint) {
      const gx = Math.round(info.waypoint.x * sx);
      const gy = Math.round(info.waypoint.y * sy);
      ctx.fillStyle = "#261a14";
      ctx.fillRect(gx - 4, gy - 4, 8, 8);
      ctx.fillStyle = "#ffe066";
      ctx.fillRect(gx - 3, gy - 3, 6, 6);
    }

    if (info && typeof info.px === "number") {
      const px = Math.round(info.px * sx);
      const py = Math.round(info.py * sy);
      ctx.fillStyle = "#1a1420";
      ctx.fillRect(px - 4, py - 4, 8, 8);
      ctx.fillStyle = "#ff4d6d";
      ctx.fillRect(px - 3, py - 3, 6, 6);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(px - 1, py - 1, 2, 2);
    }
  }

  /* -------------------- 3 уютных побочных задания Зимней Перми -------------------- */
  const SIDE_QUESTS = [
    {
      id: "sq_scarf",
      npcId: "p_viktor",
      npcName: "Дедушка Виктор",
      title: "Тёплый шарфик",
      need: 1,
      itemIds: ["sq_scarf_item"],
      itemKind: "scarf",
      hint: "Шарфик лежит на набережной Камы чуть западнее «Счастья не за горами».",
      thanksLine: "Ох, спасибо, родные! С таким шарфом и уральский мороз не страшен!",
      rewardText: "Дедушка Виктор счастлив!",
    },
    {
      id: "sq_amkar_scarf",
      npcId: "p_egor",
      npcName: "Болельщик Егор",
      title: "Шарф «Амкара»",
      need: 1,
      itemIds: ["sq_amkar_item"],
      itemKind: "amkar_scarf",
      hint: "Красно-чёрный шарф болельщика упал на дорожке у стадиона «Звезда».",
      thanksLine: "Вот это находка! Вперёд, «Амкар»! Передавай привет Денису, наш №23 лучший!",
      rewardText: "Егор готов болеть за «Амкар»!",
    },
    {
      id: "sq_mandarins",
      npcId: "p_tamara",
      npcName: "Бабушка Тамара",
      title: "3 мандарина к празднику",
      need: 3,
      itemIds: ["sq_mand_1", "sq_mand_2", "sq_mand_3"],
      itemKind: "mandarin",
      hint: "Собери 3 ярких мандарина вокруг праздничной ёлки на Эспланаде.",
      thanksLine: "Аромат прямо новогодний! Пусть в вашем доме всегда будет тепло и радость!",
      rewardText: "Бабушка Тамара благодарит вас!",
    },
  ];

  const sideQuestItems = [
    { id: "sq_scarf_item", questId: "sq_scarf", kind: "scarf", label: "Тёплый шарфик", x: 1540, y: 416 },
    { id: "sq_amkar_item", questId: "sq_amkar_scarf", kind: "amkar_scarf", label: "Шарф «Амкара»", x: 1210, y: 970 },
    { id: "sq_mand_1", questId: "sq_mandarins", kind: "mandarin", label: "Мандарин", x: 1745, y: 1465 },
    { id: "sq_mand_2", questId: "sq_mandarins", kind: "mandarin", label: "Мандарин", x: 2095, y: 1465 },
    { id: "sq_mand_3", questId: "sq_mandarins", kind: "mandarin", label: "Мандарин", x: 2045, y: 1765 },
  ];

  const collectedSideQuestIds = new Set();

  function isSideQuestItemInSet(id, colSet) {
    if (!colSet) return false;
    if (typeof colSet.has === "function") return colSet.has(id);
    if (Array.isArray(colSet)) return colSet.includes(id);
    return Boolean(colSet[id]);
  }

  function getSideQuests() {
    return SIDE_QUESTS.map((q) => ({ ...q, itemIds: q.itemIds.slice() }));
  }

  function getSideQuestItems() {
    return sideQuestItems.map((it) => ({ ...it }));
  }

  function isSideQuestItemCollected(id) {
    return collectedSideQuestIds.has(id);
  }

  function setCollectedSideQuestItems(ids) {
    collectedSideQuestIds.clear();
    if (!ids) return;
    if (Array.isArray(ids) || ids instanceof Set) {
      for (const id of ids) collectedSideQuestIds.add(id);
    } else if (typeof ids === "object") {
      for (const k of Object.keys(ids)) if (ids[k]) collectedSideQuestIds.add(k);
    }
  }

  function resetSideQuestItems() {
    collectedSideQuestIds.clear();
  }

  function findNearSideQuestItem(wx, wy, colSet) {
    const set = colSet || collectedSideQuestIds;
    let best = null, bestD = 54;
    for (let i = 0; i < sideQuestItems.length; i++) {
      const it = sideQuestItems[i];
      if (isSideQuestItemInSet(it.id, set)) continue;
      const d = Math.hypot(wx - it.x, wy - it.y);
      if (d < bestD) { bestD = d; best = it; }
    }
    return best ? { ...best } : null;
  }

  function collectSideQuestItem(id) {
    const found = sideQuestItems.find((it) => it.id === id);
    if (!found) return null;
    collectedSideQuestIds.add(id);
    return { ...found };
  }

  function drawSingleSideQuestItem(ctx, it, t) {
    const bob = Math.round(Math.sin((t || 0) * 3.8 + it.x * 0.05) * 2) * 2;
    const cx = Math.round(it.x / 2) * 2;
    const footY = Math.round(it.y / 2) * 2;
    const u = 2;
    const S = window.PixelSprites;
    if (S && S.drawUnifiedShadowWorld) {
      S.drawUnifiedShadowWorld(ctx, cx, footY, u, { kind: "oval", rx: 6, ry: 2, castY: 2, yBase: 0 });
    }
    const pulse = (Math.sin((t || 0) * 5.2 + it.y * 0.03) + 1) * 0.5;
    ctx.fillStyle = `rgba(255, 226, 118, ${(0.22 + pulse * 0.22).toFixed(2)})`;
    ctx.fillRect(cx - 12, footY - 18 + bob, 24, 16);
    const px = (dx, dy, w, h, col) => {
      ctx.fillStyle = col;
      ctx.fillRect(cx + dx * u, footY + (-12 + dy) * u + bob, w * u, h * u);
    };

    if (it.kind === "scarf") {
      px(-5, 1, 10, 4, "#3b1720");
      px(-4, 2, 8, 2, "#d64255");
      px(-2, 2, 2, 2, "#ffe08a");
      px(2, 4, 3, 4, "#a82d3e");
      px(2, 7, 3, 1, "#ffe08a");
    } else if (it.kind === "amkar_scarf") {
      px(-6, 1, 12, 4, "#1c1c20");
      px(-5, 2, 3, 2, "#d62828");
      px(-1, 2, 2, 2, "#1c1c20");
      px(2, 2, 3, 2, "#d62828");
      px(3, 4, 3, 4, "#d62828");
      px(3, 6, 3, 1, "#1c1c20");
    } else {
      // Мандарин
      px(-3, 1, 6, 6, "#66280d");
      px(-2, 2, 4, 4, "#ff8c1a");
      px(-2, 2, 2, 2, "#ffc966");
      px(0, 0, 1, 2, "#3c6e2c");
      px(1, 0, 2, 1, "#62b546");
    }
  }

  function drawSideQuestItems(ctx, camX, camY, vw, vh, t, colSet) {
    const set = colSet || collectedSideQuestIds;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    for (let i = 0; i < sideQuestItems.length; i++) {
      const it = sideQuestItems[i];
      if (isSideQuestItemInSet(it.id, set)) continue;
      if (it.x < camX - 48 || it.x > camX + vw + 48 || it.y < camY - 48 || it.y > camY + vh + 64) continue;
      drawSingleSideQuestItem(ctx, it, t);
    }
    ctx.restore();
  }

  /* -------------------- Жители Перми и гуляющая кошечка Твикс -------------------- */
  let worldNpcs = [];

  function buildWorldNpcs() {
    const specs = [
      // Кошечка Твикс — гуляет во дворике у квартиры (580, 1090) ±80px!
      {
        id: "twix-outdoor",
        isCat: true,
        name: "Твикс",
        preset: "twix",
        pts: [[505, 1084], [655, 1094], [585, 1112], [535, 1068]],
        speed: 22,
        quotes: [
          "Мурр-мяу! (Перевод: я главная хозяйка этого пермского двора!)",
          "Мяу! А вы влажный корм из «Магнита» точно захватили?",
          "Мррр... Погладьте ещё за ушками — и так уж и быть, пойду домой греться!",
        ],
      },
      // Набережная Камы
      {
        id: "p_viktor",
        name: "Дедушка Виктор",
        preset: "ded_nikolay",
        pts: [[1720, 354], [1900, 354]],
        speed: 22,
        sideQuestId: "sq_scarf",
        sideQuestLines: {
          ask: "Эх, ребята, ветерок с Камы сегодня бодрый — выронил шарфик где-то западнее на набережной!",
          waiting: "Шарфик должен быть чуть западнее, рядом со скамейкой у набережной.",
          ready: "Вот мой тёплый шарфик! Спасибо вам, берегите друг друга в эти морозы!",
          done: "Какое красивое небо сегодня над Камой! С наступающим вас!",
        },
        quotes: [
          "Набережная Камы зимой особенно хороша — вон как лёд искрится!",
          "Уральский морозец щёки румянит — самое время держаться за руки!",
          "Говорят, счастье не за горами — так оно и есть, смотрите на вас!",
        ],
      },
      {
        id: "p_olga",
        name: "Ольга",
        preset: "olya",
        x: 2040, y: 360, dir: "left", bubble: "heart",
        quotes: [
          "Каждый раз фотографируемся у «Счастья не за горами»!",
          "Пермь зимой превращается в настоящую открытку.",
        ],
      },
      // Наш двор и Комсомольский проспект
      {
        id: "p_galina",
        name: "Бабушка Галина",
        preset: "babushka_galina",
        pts: [[420, 1326], [740, 1326]],
        speed: 24,
        quotes: [
          "Ваша полосатая Твикс опять всех соседей очаровала!",
          "Хорошей прогулки по Комсомольскому проспекту, родные!",
        ],
      },
      // Стадион «Звезда»
      {
        id: "p_egor",
        name: "Болельщик Егор",
        preset: "egor",
        pts: [[1180, 1085], [1460, 1085]],
        speed: 34,
        sideQuestId: "sq_amkar_scarf",
        sideQuestLines: {
          ask: "Привет! Потерял красно-чёрный шарф «Амкара» где-то на дорожке у «Звезды», не видели?",
          waiting: "Он должен лежать левее входа на стадион «Звезда».",
          ready: "Красавцы, нашли! Наш №23 Денис сегодня точно положит в девятку!",
          done: "Вперёд, «Амкар Пермь»! Встретимся на трибунах!",
        },
        quotes: [
          "Сегодня на «Звезде» будет жарко, несмотря на снег!",
          "Красно-чёрные всегда вместе — и на поле, и на трибуне!",
        ],
      },
      {
        id: "p_artem",
        name: "Фанатка Арина",
        preset: "sonya",
        x: 1410, y: 965, dir: "left", bubble: "chat",
        quotes: [
          "Любимый момент матча — когда трибуны скандируют «Амкар Пермь!»",
          "Заходите на поле — ворота уже открыты!",
        ],
      },
      // Ритуальный квартал: Магнит -> Чудо -> ARENA 24/7
      {
        id: "p_lera",
        name: "Пекарь Лера",
        preset: "lera_bakery",
        pts: [[2520, 995], [2740, 995]],
        speed: 28,
        quotes: [
          "Из пекарни «Чудо» на всю улицу пахнет свежими булочками!",
          "Знаю-знаю ваш маршрут: сначала «Магнит», потом мы, потом в «АРЕНУ»!",
        ],
      },
      {
        id: "p_kirill",
        name: "Кирилл",
        preset: "kirill_kb",
        pts: [[3120, 1052], [3340, 1052]],
        speed: 36,
        quotes: [
          "В «АРЕНЕ 24/7» места в PREMIUM разлетаются моментально!",
          "Удачных каток в CS2, ребята — держите плент!",
        ],
      },
      // Эспланада
      {
        id: "p_tamara",
        name: "Бабушка Тамара",
        preset: "babushka_nina",
        pts: [[1760, 1620], [1840, 1740]],
        speed: 22,
        sideQuestId: "sq_mandarins",
        sideQuestLines: {
          ask: "Милые мои, рассыпала три праздничных мандарина вокруг ёлки на Эспланаде — поможете собрать?",
          waiting: "Они такие яркие оранжевые, прямо рядом с Новогодней ёлкой!",
          ready: "Спасибо, золотые мои! Пусть ваш 2027 год будет таким же ярким и сладким!",
          done: "Какая красавица ёлка нынче в центре Перми!",
        },
        quotes: [
          "Огоньки на Эспланаде так душевно светятся вечером.",
          "С наступающим Новым 2027 годом, красивые мои!",
        ],
      },
      {
        id: "p_anya",
        name: "Аня",
        preset: "anya_plaza",
        x: 2070, y: 1585, dir: "left", bubble: "heart",
        quotes: [
          "У нашей пермской ёлки сбываются самые заветные желания!",
          "Обязательно сфотографируйтесь под гирляндами!",
        ],
      },
      // Квартал 10studio
      {
        id: "p_nastya",
        name: "Настя",
        preset: "nastya_spring",
        pts: [[560, 1845], [820, 1845]],
        speed: 34,
        quotes: [
          "В «10studio» сегодня такая зажигательная связка!",
          "Танцы — лучший способ согреться пермской зимой!",
        ],
      },
      // ЦУМ · DDX Fitness
      {
        id: "p_polina",
        name: "Полина",
        preset: "polina",
        pts: [[3020, 1870], [3320, 1870]],
        speed: 40,
        quotes: [
          "В DDX Fitness в ЦУМе лучший вид на вечерний город!",
          "Главное после тренировки — не забыть заглянуть во «Вкусно — и точка»!",
        ],
      },
      {
        id: "p_ilya",
        name: "Илья",
        preset: "ilya",
        x: 2980, y: 1850, dir: "right", bubble: "music",
        quotes: [
          "ЦУМ в предновогодних огнях смотрится потрясающе!",
          "Классная тренировка — отличное настроение на весь вечер!",
        ],
      },
    ];

    worldNpcs = specs.map((sp, i) => ({
      ...sp,
      homeSeason: "winter",
      mode: "winter",
      quote: sp.quote || (sp.quotes && sp.quotes[0]) || "",
      cx: sp.pts ? sp.pts[0][0] : sp.x,
      cy: sp.pts ? sp.pts[0][1] : sp.y,
      wp: 1,
      pause: (i % 4) * 0.6,
      dir: sp.dir || "down",
      frame: 0,
      walkDistance: (i * 11) % 44,
      dodgeX: 0,
      dodgeY: 0,
    }));
  }

  function updateNpcs(dt) {
    if (!initialized) buildSpotsAndDecor(window.LOVE_DATA);
    if (!worldNpcs.length) buildWorldNpcs();
    const stepDt = Math.min(0.1, Math.max(0, dt || 0));
    for (let i = 0; i < worldNpcs.length; i++) {
      const n = worldNpcs[i];
      if (n.petTime > 0) n.petTime = Math.max(0, n.petTime - stepDt);
      if (n.pts && n.pts.length >= 2) {
        if (n.pause > 0) {
          n.pause -= stepDt;
          n.frame = 0;
        } else {
          const target = n.pts[n.wp % n.pts.length];
          const dx = target[0] - n.cx;
          const dy = target[1] - n.cy;
          const d = Math.hypot(dx, dy);
          if (d < 4) {
            n.wp = (n.wp + 1) % n.pts.length;
            n.pause = n.id === "twix-outdoor" ? 1.1 : 1.8 + (i % 3) * 0.8;
            n.frame = 0;
          } else {
            const mv = Math.min(d, (n.speed || 30) * stepDt);
            n.cx += (dx / d) * mv;
            n.cy += (dy / d) * mv;
            n.dir = Math.abs(dy) > Math.abs(dx) ? (dy > 0 ? "down" : "up") : (dx > 0 ? "right" : "left");
            n.walkDistance = ((n.walkDistance || 0) + mv) % 44;
            const stride = Math.floor(n.walkDistance / 11);
            n.frame = n.isCat ? Math.floor(n.walkDistance / 5.5) % 4 : stride === 0 ? 1 : (stride === 2 ? 2 : 0);
          }
        }
      } else {
        n.frame = 0;
      }
      n.dodgeX *= Math.max(0, 1 - stepDt * 6);
      n.dodgeY *= Math.max(0, 1 - stepDt * 6);
    }
  }

  function getWorldNpcs() {
    if (!worldNpcs.length) buildWorldNpcs();
    return worldNpcs;
  }

  function findNearNpc(wx, wy) {
    if (!worldNpcs.length) return null;
    let best = null, bestD = 54;
    for (let i = 0; i < worldNpcs.length; i++) {
      const n = worldNpcs[i];
      const d = Math.hypot(wx - (n.cx + n.dodgeX), wy - (n.cy + n.dodgeY));
      if (d < bestD) { bestD = d; best = n; }
    }
    return best;
  }

  function getNpcCount() {
    if (!worldNpcs.length) buildWorldNpcs();
    return worldNpcs.length;
  }

  /* -------------------- Поиск спотов и совместимые заглушки -------------------- */
  function findSpotAt(wx, wy) {
    if (!initialized) buildSpotsAndDecor(window.LOVE_DATA);
    for (let i = 0; i < spots.length; i++) {
      const sp = spots[i];
      if (sp.kind === "building") {
        const hitBody = Math.abs(wx - sp.x) < 130 && wy < sp.y + 44 && wy > sp.y - 200;
        const hitDoor = Math.hypot(wx - sp.doorX, wy - sp.doorY) < 64;
        if (hitBody || hitDoor) return sp;
      } else if (sp.kind === "chest") {
        if (Math.hypot(wx - sp.x, wy - sp.y) < 56) return sp;
      } else if (sp.kind === "story") {
        if (Math.hypot(wx - sp.x, wy - sp.y) < 62) return sp;
      } else if (sp.kind === "finale") {
        if (Math.hypot(wx - sp.x, wy - (sp.y + 24)) < 110) return sp;
      } else if (sp.kind === "world_interact") {
        if (Math.hypot(wx - sp.x, wy - (sp.y - 8)) < 68 || Math.hypot(wx - sp.doorX, wy - sp.doorY) < 52) return sp;
      }
    }
    return null;
  }

  function getChestSpot(monthIdx) {
    if (!initialized) buildSpotsAndDecor(window.LOVE_DATA);
    return spots.find((sp) => sp.kind === "chest" && sp.monthIdx === monthIdx) || spots[0];
  }

  function monthAt(wx, wy) {
    const x = typeof wx === "number" ? wx : START_POS.x;
    const y = typeof wy === "number" ? wy : START_POS.y;
    let best = 0, bestD = Infinity;
    for (let i = 0; i < CHEST_COORDS.length; i++) {
      const d = Math.hypot(CHEST_COORDS[i].x - x, CHEST_COORDS[i].y - y);
      if (d < bestD) { bestD = d; best = i; }
    }
    return best;
  }

  // Совместимые заглушки прежних helper-функций
  function yAtX() { return 1200; }
  function blvdY() { return 1580; }
  function northRoadY() { return 485; }
  function midRoadY() { return 1200; }
  function southRoadY() { return 1990; }
  function westRoadX() { return 930; }
  function midRoadX() { return 1920; }
  function eastRoadX() { return 2910; }
  function brookX() { return -9999; }
  function pointAt() { return { x: START_POS.x, y: START_POS.y, angle: 0 }; }
  function sAtX(x) { return clamp(x || 0, 0, W); }
  function nearestS(wx) { return clamp(wx || 0, 0, W); }

  window.TrailWorld = {
    openWorld: true,
    INTRO,
    CH,
    W,
    H,
    BLVD_X0,
    BLVD_X1,
    START_POS,
    CAR_START,
    DIARY_POS,
    get length() { return W; },
    get spots() {
      if (!initialized) buildSpotsAndDecor(window.LOVE_DATA);
      return spots;
    },
    get storyPoints() {
      if (!initialized) buildSpotsAndDecor(window.LOVE_DATA);
      return storyPoints;
    },
    getObstacles() {
      if (!initialized) buildSpotsAndDecor(window.LOVE_DATA);
      return obstacles;
    },
    getDecorItems() {
      if (!initialized) buildSpotsAndDecor(window.LOVE_DATA);
      return decorItems;
    },
    init(data) {
      for (let i = 0; i < chunkCache.length; i++) chunkCache[i] = null;
      minimapBaseCanvas = null;
      buildSpotsAndDecor(data || window.LOVE_DATA);
      buildWorldNpcs();
    },
    yAtX,
    blvdY,
    northRoadY,
    midRoadY,
    southRoadY,
    westRoadX,
    midRoadX,
    eastRoadX,
    brookX,
    isWaterAt,
    bridgeAt,
    pointAt,
    sAtX,
    nearestS,
    monthAt,
    seasonAt, rainWeight,
    districtAt,
    roadTypeAt,
    isRoadAt,
    getChestSpot,
    findSpotAt,
    draw,
    drawOverlay,
    drawMinimap,
    isNameOccluded,
    updateNpcs,
    getWorldNpcs,
    findNearNpc,
    getNpcCount,
    getSideQuests,
    getSideQuestItems,
    findNearSideQuestItem,
    collectSideQuestItem,
    isSideQuestItemCollected,
    setCollectedSideQuestItems,
    resetSideQuestItems,
    drawSideQuestItems,
  };
})();
