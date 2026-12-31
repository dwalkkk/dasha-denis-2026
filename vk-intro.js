/* ==========================================================================
   vk-intro.js - Сцена-пролог «Первое знакомство · ВКонтакте»
   Сплит-скрин двух уютных вечерних комнат (Денис слева, Даша справа),
   точная переписка по photo_1 (0 эмодзи), анимация печати и кнопка Пропустить.
   API: window.VKIntro = { show(onDone), isOpen(), close() }
   ========================================================================== */
(function () {
  "use strict";

  const W = 180;
  const H = 64;

  const DEFAULT_DATA = {
    headerName: "Даша",
    headerStatus: "была недавно",
    date: "Начало истории · ВКонтакте",
    leftLabel: "Денис",
    rightLabel: "Даша",
    initialMessages: [
      { from: "denis", text: "Привет", time: "13:05" },
      { from: "dasha", text: "Привет", time: "13:07" },
      { from: "denis", text: "Мне показалось или ты хочешь познакомиться?", time: "13:10" }
    ],
    turns: [
      {
        send: "Это потому что я в инсте тебе лайки поставила?)",
        sendTime: "13:12",
        replies: [
          { text: "Ну не только", time: "13:14" },
          { text: "Значит показалось?", time: "13:15" }
        ]
      },
      {
        send: "У меня нет точного ответа на твоё предложение",
        sendTime: "13:16",
        quote: "Мне показалось или ты хочешь по...",
        replies: [
          { text: "Ну ты как смотришь на то , если между нами будет общение?", time: "13:30" }
        ]
      },
      {
        send: "Хммм",
        sendTime: "13:34",
        replies: [
          { text: "Ты разберись уже хм или скорее положительно )", time: "13:35" },
          { text: "Неуверенные у тебя ответы какие то", time: "13:36" }
        ]
      }
    ],
    finishButton: "В наш 2026 год",
    outroNote: "Денис, если ты ещё сомневаешься, то моё «Хммм» точно значило «да»."
  };

  function makeCanvas(w, h) {
    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    const g = cv.getContext("2d");
    g.imageSmoothingEnabled = false;
    return cv;
  }

  function px(g, x, y, w, h, color) {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  }

  function line(g, x, y, u, v, color) {
    const dx = Math.abs(u - x);
    const sx = x < u ? 1 : -1;
    const dy = -Math.abs(v - y);
    const sy = y < v ? 1 : -1;
    let err = dx + dy;
    g.fillStyle = color;
    for (;;) {
      g.fillRect(x, y, 1, 1);
      if (x === u && y === v) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x += sx; }
      if (e2 <= dx) { err += dx; y += sy; }
    }
  }

  function poly(g, pts, color) {
    const ys = pts.map((p) => p[1]);
    g.fillStyle = color;
    for (let y = Math.min(...ys); y < Math.max(...ys); y++) {
      const row = y + 0.5;
      const xs = [];
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [ax, ay] = pts[j];
        const [bx, by] = pts[i];
        if ((ay > row) !== (by > row)) {
          xs.push(ax + (row - ay) * (bx - ax) / (by - ay));
        }
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        const l = Math.ceil(xs[i] - 0.5);
        const r = Math.ceil(xs[i + 1] - 0.5);
        g.fillRect(l, y, r - l, 1);
      }
    }
  }

  function oval(g, cx, cy, rx, ry, color) {
    g.fillStyle = color;
    for (let j = -ry; j <= ry; j++) {
      const dx = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (j * j) / ((ry + 0.25) ** 2))));
      g.fillRect(cx - dx, cy + j, 2 * dx + 1, 1);
    }
  }

  function paintRoomBackdrop(g, isGirl) {
    // Wall palette: Denis (cool evening blues), Dasha (warm cozy plum-rose)
    px(g, 0, 0, W, H, isGirl ? "#6e4658" : "#2e415e");
    const bands = isGirl ? ["#6a4354", "#633e50", "#5b3749"] : ["#2b3d59", "#273752", "#22314b"];
    bands.forEach((c, idx) => px(g, 0, 14 + idx * 12, W, 13, c));

    for (let x = 2; x < W; x += isGirl ? 12 : 16) {
      if (isGirl) {
        for (let y = 10 + (x % 24 ? 0 : 6); y < 44; y += 14) {
          line(g, x, y, x + 2, y + 2, "#815264");
          line(g, x + 2, y + 2, x + 4, y, "#815264");
        }
      } else {
        px(g, x, 0, 1, 46, "#374b68");
        px(g, x + 1, 0, 1, 46, "#25344c");
      }
    }

    // Baseboard
    px(g, 0, 44, W, 2, isGirl ? "#9d6e75" : "#617282");
    px(g, 0, 46, W, 18, isGirl ? "#4f3644" : "#202e42");

    if (!isGirl) {
      // Denis window with evening Perm skyline & stars
      px(g, 102, 2, 64, 32, "#1c283d");
      px(g, 100, 1, 64, 31, "#907f76");
      px(g, 102, 3, 60, 27, "#1a2644");
      px(g, 102, 10, 60, 8, "#333f62");
      px(g, 102, 18, 60, 6, "#575b7c");
      px(g, 102, 24, 60, 6, "#9a7788");
      [[108, 6], [122, 5], [140, 8], [154, 6], [115, 11], [148, 12]].forEach(([sx, sy]) => px(g, sx, sy, 1, 1, "#f4eedc"));
      px(g, 150, 6, 5, 5, "#f7e6c4");
      px(g, 152, 6, 4, 4, "#243051");
      const roofs = [[102, 22, 9], [111, 19, 7], [118, 22, 11], [129, 16, 9], [138, 20, 8], [146, 17, 11], [157, 22, 5]];
      roofs.forEach(([rx, ry, rw], i) => {
        px(g, rx, ry, rw, 30 - ry, "#35415e");
        px(g, rx, ry, rw, 1, "#a29fae");
        for (let wx = rx + 2; wx < rx + rw - 1; wx += 4) {
          for (let wy = ry + 3; wy < 29; wy += 4) {
            px(g, wx, wy, 2, 2, (wx + wy + i) % 3 ? "#f0c98d" : "#5a6885");
          }
        }
      });
      px(g, 131, 2, 2, 29, "#7d7270");
      px(g, 102, 15, 60, 1, "#797173");
      px(g, 99, 32, 66, 2, "#c6b095");
      // Football shelf with mini ball & Amkar scarf stripe
      px(g, 56, 13, 29, 2, "#b59173");
      px(g, 58, 15, 27, 2, "#242e40");
      oval(g, 77, 8, 4, 4, "#3d333a");
      oval(g, 77, 8, 3, 3, "#e8e8ec");
      px(g, 76, 7, 2, 2, "#282830");
      px(g, 59, 6, 10, 2, "#c8232c");
      px(g, 59, 8, 10, 2, "#202026");
      px(g, 61, 10, 6, 2, "#f0d47e");
    } else {
      // Dasha cozy wall print, books, hanging garland
      px(g, 117, 10, 24, 20, "#432c39");
      px(g, 115, 8, 24, 20, "#cf9b77");
      px(g, 117, 10, 20, 16, "#e8caa8");
      px(g, 119, 12, 16, 12, "#bc9790");
      line(g, 126, 23, 127, 15, "#50685d");
      px(g, 122, 16, 3, 3, "#849c7e");
      px(g, 128, 13, 4, 3, "#f0d5b0");
      px(g, 146, 23, 26, 2, "#dfa882");
      px(g, 148, 25, 24, 2, "#4a303e");
      px(g, 148, 15, 3, 8, "#9dbaac");
      px(g, 151, 13, 3, 10, "#e3bb9d");
      px(g, 154, 16, 3, 7, "#976778");
      px(g, 161, 18, 7, 5, "#bc7d61");
      px(g, 160, 17, 9, 2, "#e1a47d");
      line(g, 164, 17, 162, 10, "#6a896d");
      line(g, 164, 17, 169, 12, "#789578");
      px(g, 164, 9, 2, 5, "#99a982");
    }

    // Fairy lights garland across ceiling
    let prev = [0, 2];
    for (let x = 1; x < W; x++) {
      const seg = x % 46;
      const y = 2 + Math.round(4 * seg * (46 - seg) / 529);
      line(g, prev[0], prev[1], x, y, isGirl ? "#422a39" : "#222e42");
      prev = [x, y];
      if (x % 14 === 6) {
        px(g, x, y + 1, 1, 2, "#a87868");
        oval(g, x, y + 3, 3, 3, isGirl ? "#ffa68a24" : "#ffd68222");
        px(g, x - 1, y + 3, 3, 2, isGirl ? "#ffb899" : "#f7d084");
        px(g, x, y + 3, 1, 1, "#fff6c8");
      }
    }

    // Bedside table, glowing lamp, headboard, mattress, pillow
    oval(g, 15, 30, 28, 22, "#ffbd6a0b");
    oval(g, 15, 30, 19, 17, "#ffbd6a14");
    oval(g, 15, 29, 12, 12, "#ffca8022");
    px(g, 0, 48, 23, 16, "#45333f");
    px(g, 0, 47, 24, 2, "#c3997c");
    px(g, 1, 50, 18, 6, "#704e5d");
    px(g, 6, 52, 6, 1, "#d1a283");
    px(g, 13, 29, 2, 17, "#ad805f");
    px(g, 14, 31, 1, 13, "#f7cd8b");
    px(g, 10, 45, 9, 2, "#edb780");
    poly(g, [[9, 20], [19, 20], [25, 31], [4, 31]], isGirl ? "#db8e78" : "#e6a361");
    poly(g, [[10, 21], [14, 21], [13, 30], [6, 30]], "#ffcc88");
    px(g, 4, 30, 21, 2, "#fce0a4");
    px(g, 23, 28, 5, 36, "#363042");
    px(g, 24, 26, 4, 36, "#8c6564");
    px(g, 24, 25, 3, 2, "#e5ba96");
    px(g, 28, 51, W - 28, 13, "#494150");
    px(g, 28, 52, W - 28, 4, "#e2c4b7");
    px(g, 28, 56, W - 28, 3, "#a88b92");
    poly(g, [[29, 46], [30, 35], [34, 31], [42, 32], [61, 42], [67, 49], [62, 53], [32, 52]], "#ad929e");
    poly(g, [[29, 44], [31, 34], [35, 31], [43, 33], [59, 41], [63, 46], [57, 49], [32, 49]], "#eed7c5");
    line(g, 32, 36, 34, 33, "#fff0da");
    line(g, 35, 33, 40, 34, "#ffe5d4");
  }

  function paintHead(g, isGirl) {
    // Denis: short blond #d8b97c + bright blue eyes #4a90d9
    // Dasha: straight chestnut-brown hair #5b3a29 + green-hazel eyes #6b8250
    const ink = isGirl ? "#331e14" : "#443628";
    const hair = isGirl ? "#5b3a29" : "#d8b97c";
    const light = isGirl ? "#7d543d" : "#eed69c";
    const dark = isGirl ? "#3d251a" : "#a5834d";
    const eye = isGirl ? "#6b8250" : "#4a90d9";
    const eyeHi = isGirl ? "#b7c98e" : "#a8d4f7";

    poly(g, [[2,6],[7,2],[13,1],[20,3],[24,7],[25,13],[25,15],[28,17],[25,19],[24,22],[21,25],[14,26],[8,23],[5,18],[1,15]], ink);
    poly(g, [[8,8],[18,6],[23,9],[24,14],[25,16],[27,17],[24,18],[24,21],[21,24],[15,25],[11,22],[9,17]], "#e9af8f");
    poly(g, [[16,9],[22,9],[23,13],[24,15],[22,16],[21,19],[16,18],[14,15]], isGirl ? "#f7d0ba" : "#f5cbb0");
    px(g, 26, 16, 1, 1, "#ffe0bd");
    px(g, 23, 18, 2, 1, "#d99a82");
    px(g, 19, 23, 3, 1, "#ffd4b6");
    poly(g, [[1,6],[7,2],[15,0],[22,3],[25,6],[24,9],[21,9],[20,11],[17,10],[14,14],[12,14],[10,18],[7,19],[4,16],[1,15]], dark);
    poly(g, [[2,7],[7,2],[14,1],[20,3],[23,5],[24,7],[20,7],[18,9],[15,8],[12,12],[9,12],[7,15],[3,14]], hair);
    line(g, 4, 7, 9, 4, light);
    line(g, 9, 4, 15, 3, light);
    line(g, 15, 3, 20, 5, light);
    if (isGirl) {
      poly(g, [[2,10],[8,12],[9,15],[6,18],[8,22],[11,26],[10,30],[7,32],[6,29],[3,29],[5,26],[2,22],[3,18],[0,16]], dark);
      line(g, 4, 13, 4, 17, hair);
      line(g, 5, 21, 8, 26, hair);
      px(g, 7, 26, 4, 2, "#8f6142");
    } else {
      px(g, 4, 3, 4, 2, light);
      px(g, 1, 7, 3, 2, hair);
      px(g, 12, 8, 4, 1, "#f4e0ac");
    }
    px(g, 8, 14, 4, 4, "#d59076");
    px(g, 9, 14, 3, 2, "#f1bc96");
    px(g, 18, 11, 5, 1, dark);
    px(g, 19, 13, 5, 2, "#fff5e4");
    px(g, 21, 13, 2, 2, eye);
    px(g, 23, 13, 1, 2, "#2a2e38");
    px(g, 21, 13, 1, 1, eyeHi);
    px(g, 16, 18, 3, 1, isGirl ? "#eb9d98" : "#e5a08b");
    px(g, 22, 20, 3, 1, "#b0746b");
    // Subtle smile glint (braces glint for Denis!)
    px(g, 22, 20, 1, 1, isGirl ? "#f8d4bc" : "#d8e8f8");
  }

  function paintActor(g, isGirl, lift, pulse) {
    g.save();
    g.translate(0, -lift);
    const outline = isGirl ? "#4f3648" : "#3a4556";
    const cloth = isGirl ? "#c9858d" : "#bcc6cc";
    const lit = isGirl ? "#e9aba2" : "#e8e3d9";
    poly(g, [[45,36],[53,34],[60,37],[77,38],[90,43],[103,50],[104,55],[41,55],[40,47]], outline);
    poly(g, [[43,44],[51,37],[59,38],[74,39],[85,43],[101,49],[97,54],[41,53]], cloth);
    poly(g, [[46,42],[52,38],[59,39],[65,39],[70,44],[65,48],[52,47],[46,49]], lit);
    poly(g, [[48,32],[58,31],[59,37],[64,39],[59,42],[52,40],[48,38]], "#d49881");
    g.save();
    g.translate(35, 13);
    paintHead(g, isGirl);
    g.restore();

    // Arm holding smartphone
    poly(g, [[56,43],[59,40],[65,41],[71,44],[77,40],[83,31],[87,32],[86,38],[78,47],[73,50],[67,49]], "#bb8277");
    poly(g, [[58,43],[62,41],[67,43],[72,46],[77,43],[84,32],[87,33],[85,37],[77,46],[73,48],[68,47]], isGirl ? "#f7d0ba" : "#f5cbb0");
    const screen = ["#b0e0de", "#c5ebe2", "#d8f2e4"][pulse];
    oval(g, 84, 27, 12, 10, ["#c2fff20a", "#c2fff210", "#c2fff214"][pulse]);
    poly(g, [[79,20],[87,19],[91,31],[90,34],[84,35]], "#354050");
    poly(g, [[80,21],[86,20],[89,30],[84,31]], screen);
    line(g, 81, 22, 84, 30, "#effff7");
    line(g, 83, 23, 86, 23, "#6d9da4");
    line(g, 84, 26, 87, 26, "#84b8bc");
    px(g, 88, 30, 3, 3, isGirl ? "#f7d0ba" : "#f5cbb0");
    px(g, 87, 33, 3, 2, "#dc9b85");
    g.restore();
  }

  function paintQuilt(g, isGirl) {
    const top = [[52,58],[56,53],[60,52],[65,48],[76,48],[83,45],[93,44],[101,40],[113,39],[126,37],[141,36],[154,38],[163,38],[179,42]];
    const base = isGirl ? "#9f6072" : "#3f6573";
    const lit = isGirl ? "#e9a5a0" : "#9dc0b6";
    const seam = isGirl ? "#b47484" : "#4b7480";
    poly(g, [...top, [180, 64], [52, 64]], base);
    for (let i = 1; i < top.length; i++) {
      const [x0, y0] = top[i - 1];
      const [x1, y1] = top[i];
      for (let x = x0; x < x1 + (i === top.length - 1 ? 1 : 0); x++) {
        const y = Math.round(y0 + (y1 - y0) * (x - x0) / (x1 - x0));
        px(g, x, y, 1, 3, seam);
        px(g, x, y, 1, 1, lit);
        const fold = (x - 55) % 26;
        if (fold === 4 || fold === 5) px(g, x, y + 3, 1, 59 - y, seam);
      }
    }
    if (isGirl) {
      for (let x = 77; x < W - 2; x += 16) {
        const y = 54 + (x % 32 === 13 ? 1 : -2);
        line(g, x - 2, y, x, y - 2, "#d29298");
        line(g, x, y - 2, x + 2, y, "#d29298");
        line(g, x + 2, y, x, y + 2, "#c68190");
        line(g, x, y + 2, x - 2, y, "#c68190");
      }
    } else {
      px(g, 68, 55, 112, 2, "#6c8f8e");
      px(g, 63, 58, 117, 1, "#80a39f");
    }
    px(g, 54, 61, 126, 2, isGirl ? "#845064" : "#305260");
    px(g, 54, 63, 126, 1, isGirl ? "#6d4558" : "#294654");
  }

  function createBedroomRenderer(canvas, isGirl) {
    const g = canvas.getContext("2d");
    g.imageSmoothingEnabled = false;
    const back = makeCanvas(W, H);
    const front = makeCanvas(W, H);
    paintRoomBackdrop(back.getContext("2d"), isGirl);
    paintQuilt(front.getContext("2d"), isGirl);
    if (isGirl) g.setTransform(-1, 0, 0, 1, W, 0);
    let lastKey = -1;
    return function draw(tick, still) {
      const phase = still ? 0 : (tick + (isGirl ? 5 : 0)) % 16;
      const lift = !still && phase >= 6 && phase < 11 ? 1 : 0;
      const pulse = still ? 1 : [0, 0, 1, 1, 2, 2, 1, 1][phase % 8];
      const key = lift * 3 + pulse;
      if (key === lastKey) return;
      lastKey = key;
      g.drawImage(back, 0, 0);
      paintActor(g, isGirl, lift, pulse);
      g.drawImage(front, 0, 0);
    };
  }

  function drawDashaAvatar(canvas) {
    const g = canvas.getContext("2d");
    g.imageSmoothingEnabled = false;
    if (window.PixelSprites && typeof window.PixelSprites.drawPortrait16 === "function") {
      try {
        window.PixelSprites.drawPortrait16(g, { who: "dasha", season: "winter" }, 0);
        return;
      } catch (_) {}
    }
    px(g, 0, 0, 34, 34, "#5f7a8a");
    px(g, 0, 22, 34, 12, "#465e70");
    poly(g, [[0, 34], [2, 29], [10, 24], [18, 24], [29, 29], [32, 34]], "#e8eaee");
    px(g, 12, 23, 8, 4, "#c9947a");
    g.save();
    g.translate(2, 1);
    paintHead(g, true);
    g.restore();
  }

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  let activeDialog = null;
  let activeCleanup = null;

  function close() {
    if (activeCleanup) {
      const fn = activeCleanup;
      activeCleanup = null;
      fn(true);
    }
  }

  function isOpen() {
    return Boolean(activeDialog && activeDialog.open);
  }

  function show(onDone, opts) {
    if (isOpen()) return;
    const cfg = (window.LOVE_DATA && window.LOVE_DATA.vkIntro) || DEFAULT_DATA;
    const headerName = cfg.headerName || DEFAULT_DATA.headerName;
    const headerStatus = cfg.headerStatus || DEFAULT_DATA.headerStatus;
    const dateLabel = cfg.date || DEFAULT_DATA.date;
    const leftLabel = cfg.leftLabel || DEFAULT_DATA.leftLabel;
    const rightLabel = cfg.rightLabel || DEFAULT_DATA.rightLabel;
    const initialMessages = Array.isArray(cfg.initialMessages) ? cfg.initialMessages : DEFAULT_DATA.initialMessages;
    // Preserve the original transcript and editor field IDs. In the gift,
    // Denis sends his own lines and receives Dasha's side of the conversation.
    const transcript = Array.isArray(cfg.turns) ? cfg.turns : DEFAULT_DATA.turns;
    const history = initialMessages.slice(0, 2);
    const turns = [];
    function queueMessage(msg) {
      if (msg.from === "denis") {
        turns.push({ send: msg.text, sendTime: msg.time, replies: [] });
      } else if (turns.length) {
        turns[turns.length - 1].replies.push(msg);
      } else {
        history.push(msg);
      }
    }
    initialMessages.slice(history.length).forEach(queueMessage);
    for (const turn of transcript) {
      queueMessage({ from: "dasha", text: turn.send, time: turn.sendTime, quote: turn.quote });
      for (const reply of turn.replies) queueMessage({ ...reply, from: "denis" });
    }
    const finishButton = cfg.finishButton || DEFAULT_DATA.finishButton;
    const outroNote = cfg.outroNote || DEFAULT_DATA.outroNote;
    const playCue = (opts && typeof opts.playSfx === "function")
      ? opts.playSfx
      : (k) => { try { if (typeof window.__playUiCue === "function") window.__playUiCue(k); } catch (_) {} };

    const dialog = el("dialog", "vk-intro-scene");
    dialog.setAttribute("aria-label", "Первое знакомство · ВКонтакте");
    dialog.innerHTML = [
      '<article class="vk-card">',
      '  <header class="vk-header">',
      '    <div class="vk-identity">',
      '      <canvas class="vk-avatar" width="34" height="34" aria-hidden="true"></canvas>',
      '      <div class="vk-contact">',
      '        <div class="vk-name"><strong class="vk-name-text"></strong><span class="vk-online"><i></i><span class="vk-status-text"></span></span></div>',
      '        <p class="vk-date-text"></p>',
      '      </div>',
      '    </div>',
      '    <button type="button" class="vk-skip">Пропустить</button>',
      '  </header>',
      '  <div class="vk-rooms"></div>',
      '  <div class="vk-feed" role="log" aria-label="Переписка ВКонтакте" aria-live="polite" tabindex="0"></div>',
      '  <footer class="vk-composer">',
      '    <div class="vk-typing" role="status"></div>',
      '    <p class="vk-ending" hidden></p>',
      '    <button type="button" class="vk-send"><span class="vk-send-text"></span><span class="vk-send-icon" aria-hidden="true"></span></button>',
      '  </footer>',
      '</article>'
    ].join("");

    const q = (sel) => dialog.querySelector(sel);
    q(".vk-name-text").textContent = headerName;
    q(".vk-status-text").textContent = headerStatus;
    q(".vk-date-text").textContent = dateLabel;

    const avatar = q(".vk-avatar");
    drawDashaAvatar(avatar);

    const roomsWrap = q(".vk-rooms");
    const roomPainters = [
      { label: leftLabel, girl: false },
      { label: rightLabel, girl: true }
    ].map(({ label, girl }) => {
      const fig = el("figure", "vk-bedroom");
      const cv = makeCanvas(W, H);
      cv.setAttribute("role", "img");
      cv.setAttribute("aria-label", girl
        ? "Даша в уютной комнате смотрит в телефон под гирляндой."
        : "Денис в вечерней комнате смотрит в телефон у лампы.");
      fig.append(cv, el("figcaption", "", label));
      roomsWrap.append(fig);
      return createBedroomRenderer(cv, girl);
    });

    const feed = q(".vk-feed");
    const typingEl = q(".vk-typing");
    const endingEl = q(".vk-ending");
    const sendBtn = q(".vk-send");
    const sendText = q(".vk-send-text");
    const skipBtn = q(".vk-skip");

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    let step = 0;
    let phase = "ready";
    let timer = null;
    let artTimer = null;
    let tick = 0;
    let disposed = false;

    function animateRooms() {
      clearTimeout(artTimer);
      artTimer = null;
      const still = mq.matches;
      dialog.classList.toggle("vk-still", still);
      if (disposed || document.hidden || phase === "closing") return;
      roomPainters.forEach((paint) => paint(tick, still));
      if (!still) {
        artTimer = setTimeout(() => { tick += 1; animateRooms(); }, 300);
      }
    }

    function appendBubble(msg, isMine) {
      const row = el("div", "vk-bubble " + (isMine ? "vk-out" : "vk-in"));
      if (msg.quote) {
        const quote = el("div", "vk-quote");
        quote.append(el("b", "", leftLabel), el("span", "", msg.quote));
        row.append(quote);
      }
      const lineSpan = el("span", "vk-line", msg.text);
      row.append(lineSpan);
      if (msg.time) {
        const tEl = el("time", "vk-time", msg.time);
        tEl.dateTime = msg.time;
        if (isMine) {
          const ticks = el("i", "vk-ticks");
          ticks.setAttribute("aria-hidden", "true");
          tEl.append(ticks);
        }
        row.append(tEl);
      }
      feed.append(row);
      feed.scrollTop = feed.scrollHeight;
    }

    function setTyping(text) {
      typingEl.textContent = text;
    }

    function refreshComposer() {
      if (step >= turns.length) {
        phase = "final";
        dialog.classList.add("vk-final");
        typingEl.hidden = true;
        endingEl.textContent = outroNote;
        endingEl.hidden = false;
        sendText.textContent = finishButton;
        sendBtn.setAttribute("aria-label", finishButton);
      } else {
        phase = "ready";
        setTyping(leftLabel + " · твоё сообщение");
        sendText.textContent = turns[step].send;
        sendBtn.setAttribute("aria-label", "Отправить: " + turns[step].send);
      }
      sendBtn.disabled = false;
    }

    function finish(silent) {
      if (disposed) return;
      disposed = true;
      activeCleanup = null;
      clearTimeout(timer);
      clearTimeout(artTimer);
      window.removeEventListener("keydown", onKey, true);
      document.removeEventListener("visibilitychange", animateRooms);
      if (mq.removeEventListener) mq.removeEventListener("change", animateRooms);
      if (dialog.open) {
        try { dialog.close(); } catch (_) {}
      }
      dialog.remove();
      if (activeDialog === dialog) activeDialog = null;
      if (!silent && typeof onDone === "function") onDone();
    }

    function skipNow() {
      if (disposed) return;
      playCue("confirm");
      finish(false);
    }

    function advance() {
      if (disposed || phase === "typing" || phase === "closing") return;
      if (phase === "final") {
        playCue("confirm");
        if (mq.matches) {
          finish(false);
          return;
        }
        phase = "closing";
        sendBtn.disabled = true;
        dialog.classList.add("vk-leaving");
        timer = setTimeout(() => finish(false), 180);
        return;
      }
      const turn = turns[step++];
      phase = "typing";
      appendBubble({ text: turn.send, time: turn.sendTime, quote: turn.quote || "" }, true);
      playCue("click");
      sendBtn.disabled = true;
      sendText.textContent = "Ждём ответ...";
      setTyping(headerName + " печатает...");

      const replies = Array.isArray(turn.replies) ? turn.replies : [];
      if (!replies.length) {
        refreshComposer();
        return;
      }
      function sendReply(idx) {
        const rep = replies[idx];
        const delay = mq.matches ? 160 : (idx === 0 ? 480 : 380);
        timer = setTimeout(() => {
          if (disposed) return;
          appendBubble(rep, false);
          playCue("blip");
          if (idx + 1 < replies.length) sendReply(idx + 1);
          else refreshComposer();
        }, delay);
      }
      sendReply(0);
    }

    function onKey(e) {
      if (!isOpen() || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        skipNow();
        return;
      }
      if (e.key === "Enter" || e.key === " " || e.code === "Space" || e.code === "KeyE") {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) {
          if (document.activeElement === skipBtn && (e.key === "Enter" || e.key === " ")) skipNow();
          else advance();
        }
      }
    }

    sendBtn.addEventListener("click", advance);
    skipBtn.addEventListener("click", skipNow);
    dialog.addEventListener("cancel", (e) => { e.preventDefault(); skipNow(); });
    window.addEventListener("keydown", onKey, true);
    document.addEventListener("visibilitychange", animateRooms);
    if (mq.addEventListener) mq.addEventListener("change", animateRooms);

    activeDialog = dialog;
    activeCleanup = finish;
    document.body.append(dialog);
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");

    history.forEach((m) => appendBubble(m, m.from === "denis"));
    refreshComposer();
    animateRooms();
    sendBtn.focus({ preventScroll: true });
  }

  window.VKIntro = { show, isOpen, close };
})();
