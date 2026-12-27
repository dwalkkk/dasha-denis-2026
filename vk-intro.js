(() => {
  "use strict";

  // Text and clock times from photo_1. The single laughing face is written as )).
  const contact = "Денис Михайлов";
  const opening = { text: "Привет", time: "13:05" };
  const turns = [
    { text: "Привет", time: "13:07", replies: [
      { text: "Мне показалось или ты хочешь познакомиться?", time: "13:10" }
    ] },
    { text: "Это потому что я в инсте тебе лайки поставила?)", time: "13:12", replies: [
      { text: "Ну не только", time: "13:14" },
      { text: "Значит показалось?", time: "13:15" }
    ] },
    { text: "У меня нет точного ответа на твоё предложение", time: "13:16", quote: true, replies: [
      { text: "Ну ты как смотришь на то, если между нами будет общение?", time: "13:30" }
    ] },
    { text: "Хммм", time: "13:34", replies: [
      { text: "Ты разберись уже хм или скорее положительно))", time: "13:35" },
      { text: "Неуверенные у тебя ответы какие то", time: "13:36" }
    ] }
  ];
  const ending = "С этого «хммм» началась наша история — и уже 2 января 2027 нам 6 лет вместе.";
  const sessions = new WeakMap();
  const W = 180, H = 70;

  function surface(w = W, h = H) {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const g = canvas.getContext("2d");
    g.imageSmoothingEnabled = false;
    return canvas;
  }

  // Integer scanlines keep slopes, cloth and faces on the same square pixel grid.
  function box(g, x, y, w, h, color) {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  }
  function line(g, x, y, u, v, color) {
    const dx = Math.abs(u - x), sx = x < u ? 1 : -1;
    const dy = -Math.abs(v - y), sy = y < v ? 1 : -1;
    let err = dx + dy;
    g.fillStyle = color;
    for (;;) {
      g.fillRect(x, y, 1, 1);
      if (x === u && y === v) break;
      const twice = 2 * err;
      if (twice >= dy) { err += dy; x += sx; }
      if (twice <= dx) { err += dx; y += sy; }
    }
  }
  function poly(g, pts, color) {
    const ys = pts.map(p => p[1]);
    g.fillStyle = color;
    for (let y = Math.min(...ys); y < Math.max(...ys); y++) {
      const row = y + .5, xs = [];
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [ax, ay] = pts[j], [bx, by] = pts[i];
        if ((ay > row) !== (by > row)) xs.push(ax + (row - ay) * (bx - ax) / (by - ay));
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        const left = Math.ceil(xs[i] - .5), right = Math.ceil(xs[i + 1] - .5);
        g.fillRect(left, y, right - left, 1);
      }
    }
  }
  function oval(g, x, y, rx, ry, color) {
    g.fillStyle = color;
    for (let j = -ry; j <= ry; j++) {
      const dx = Math.floor(rx * Math.sqrt(1 - (j * j) / ((ry + .25) ** 2)));
      g.fillRect(x - dx, y + j, 2 * dx + 1, 1);
    }
  }

  function windowAtDusk(g) {
    const b = (x, y, w, h, c) => box(g, x, y, w, h, c);
    b(104, 3, 64, 34, "#283248"); b(102, 2, 64, 33, "#a18a77");
    b(104, 4, 60, 29, "#303958");
    b(104, 10, 60, 8, "#4c5274"); b(104, 18, 60, 8, "#737693");
    b(104, 26, 60, 7, "#b18d9b"); b(108, 6, 1, 1, "#e2d9c9");
    b(143, 13, 1, 1, "#d4d7da"); b(152, 6, 7, 1, "#bebccb");
    b(151, 7, 7, 2, "#f7e4c4"); b(151, 9, 6, 1, "#e3d2c2");
    b(113, 15, 13, 1, "#89849a"); b(128, 13, 12, 1, "#797b95");
    const roofs = [[104, 26, 8], [112, 22, 7], [119, 25, 11], [130, 19, 9], [139, 23, 8], [147, 20, 12], [159, 25, 5]];
    roofs.forEach(([x, y, w], i) => {
      b(x, y, w, 33 - y, "#485570"); b(x, y, w, 1, "#a8a0a9");
      for (let xx = x + 2; xx < x + w - 1; xx += 4) {
        for (let yy = y + 3; yy < 32; yy += 4) b(xx, yy, 2, 2, (xx + yy + i) % 3 ? "#eac399" : "#6b7790");
      }
    });
    b(131, 3, 2, 31, "#8c7c78"); b(104, 16, 60, 1, "#877b7b");
    b(100, 34, 68, 2, "#d1b798"); b(102, 36, 66, 2, "#52576b");
    poly(g, [[100,0],[111,0],[109,9],[106,17],[105,32],[99,32]], "#314d62");
    line(g, 106, 1, 102, 30, "#50697b");
  }

  function sportsShelf(g) {
    const b = (x, y, w, h, c) => box(g, x, y, w, h, c);
    b(57, 14, 29, 2, "#bd9a79"); b(59, 16, 28, 2, "#343c4e");
    b(61, 17, 2, 3, "#695b60"); b(81, 17, 2, 3, "#695b60");
    oval(g, 79, 9, 5, 5, "#4c4249"); oval(g, 79, 9, 4, 4, "#c77e53");
    line(g, 76, 8, 82, 11, "#8d5947"); line(g, 80, 5, 78, 13, "#8d5947");
    b(77, 6, 2, 1, "#ebaa6c");
    b(61, 6, 9, 1, "#b5b7ad"); line(g, 62, 7, 65, 11, "#90b7bd");
    line(g, 68, 7, 65, 11, "#c47d68"); b(64, 11, 3, 2, "#e6b96c");
    b(65, 12, 1, 2, "#ffe09b");
  }

  function dashaWall(g) {
    const b = (x, y, w, h, c) => box(g, x, y, w, h, c);
    // A little botanical print, a row of books and a trailing plant.
    b(117, 12, 24, 21, "#553846"); b(115, 10, 24, 21, "#d29e79");
    b(117, 12, 20, 17, "#e6c6a5"); b(119, 14, 16, 13, "#bb9c91");
    line(g, 126, 26, 127, 17, "#50685d"); line(g, 126, 23, 123, 20, "#627864");
    b(121, 18, 3, 3, "#80977d"); b(128, 15, 4, 3, "#eed2ac");
    b(129, 14, 2, 1, "#f0d7b4"); b(129, 17, 2, 1, "#cf996f");
    b(146, 26, 26, 2, "#e0ab86"); b(148, 28, 24, 2, "#593b48");
    b(148, 18, 3, 8, "#9dbaac"); b(151, 16, 3, 10, "#e3bb9d");
    b(154, 19, 3, 7, "#976778"); b(149, 23, 5, 1, "#7f7a79");
    b(161, 21, 7, 5, "#bc7d61"); b(160, 20, 9, 2, "#e1a47d");
    line(g, 164, 20, 162, 13, "#6a896d"); line(g, 164, 20, 169, 15, "#789578");
    b(159, 13, 4, 2, "#94a17c"); b(164, 11, 2, 5, "#99a982");
    b(168, 14, 4, 2, "#a4ad84"); line(g, 169, 17, 171, 29, "#70927b");
    b(171, 27, 3, 2, "#8f9c78");
    // Discrete bulbs on a sagging copper wire; no motion or flicker.
    let prev = [0, 2];
    for (let x = 1; x < W; x++) {
      const seg = x % 48, y = 2 + Math.round(5 * seg * (48 - seg) / 576);
      line(g, prev[0], prev[1], x, y, "#4d3445"); prev = [x, y];
      if (x % 14 === 6) {
        b(x, y + 1, 1, 2, "#a87868");
        oval(g, x, y + 3, 3, 3, "#e6a67426");
        b(x - 1, y + 3, 3, 2, "#f3bd82"); b(x, y + 3, 1, 1, "#fff1bd");
      }
    }
  }

  function bedAndLamp(g, girl) {
    const b = (x, y, w, h, c) => box(g, x, y, w, h, c);
    // A shaded lamp and bedside table sit behind the nearer bed rail.
    oval(g, 15, 34, 30, 25, "#ffbd6a0a"); oval(g, 15, 34, 21, 20, "#ffbd6a11");
    oval(g, 15, 33, 14, 14, "#ffca8020");
    b(0, 52, 23, 18, "#4a3945"); b(0, 51, 24, 2, "#c3997c");
    b(1, 54, 18, 7, "#785665"); b(6, 56, 6, 1, "#d1a283"); b(1, 66, 19, 4, "#533b48");
    b(13, 33, 2, 17, "#ad805f"); b(14, 35, 1, 13, "#f7cd8b");
    b(10, 49, 9, 2, "#edb780"); b(9, 50, 11, 1, "#b37b64");
    poly(g, [[9,24],[19,24],[25,35],[4,35]], girl ? "#db8e78" : "#e6a361");
    poly(g, [[10,25],[14,25],[13,34],[6,34]], "#ffcc88");
    b(4, 34, 21, 2, "#fce0a4"); b(7, 36, 15, 1, "#c58d6c");
    b(23, 32, 5, 38, "#3b3848"); b(24, 30, 4, 39, "#926b69");
    b(24, 29, 3, 2, "#e5ba96"); b(27, 33, 1, 35, "#604d58");
    b(28, 56, W - 28, 14, "#514958"); b(28, 57, W - 28, 4, "#e4c5b7");
    b(28, 61, W - 28, 3, "#ae9196"); b(28, 65, W - 28, 2, "#7b6169");
    poly(g, [[29,51],[30,40],[34,35],[42,36],[61,46],[67,54],[62,58],[32,57]], "#b298a3");
    poly(g, [[29,49],[31,39],[35,35],[43,37],[59,45],[63,51],[57,54],[32,54]], "#efd8c6");
    line(g, 32, 41, 34, 38, "#fff0da"); line(g, 35, 38, 40, 39, "#ffe5d4");
    line(g, 30, 53, 38, 53, "#ccacaa");
  }

  function paintRoom(g, girl) {
    box(g, 0, 0, W, H, girl ? "#825564" : "#45536a");
    const stripes = girl ? ["#805362","#795161","#744e5e"] : ["#43536b","#414f68","#3c4d64"];
    stripes.forEach((c, i) => box(g, 0, 17 + 13*i, W, 14, c));
    for (let x = 2; x < W; x += girl ? 12 : 16) {
      if (girl) {
        for (let y = 13 + (x % 24 ? 0 : 6); y < 48; y += 14) {
          line(g, x, y, x + 2, y + 2, "#925f6d"); line(g, x + 2, y + 2, x + 4, y, "#925f6d");
        }
      } else {
        box(g, x, 0, 1, 50, "#506078"); box(g, x + 1, 0, 1, 50, "#415169");
      }
    }
    box(g, 0, 48, W, 2, girl ? "#aa797b" : "#74818b");
    box(g, 0, 50, W, 20, girl ? "#684857" : "#3a485a");
    if (girl) dashaWall(g); else { windowAtDusk(g); sportsShelf(g); }
    bedAndLamp(g, girl);
  }

  // The head is a side view, not a rescaled square portrait. Both eyes look at their phone.
  function head(g, girl) {
    const ink = girl ? "#49343c" : "#4d4140";
    const hair = girl ? "#855343" : "#dcb47a";
    const light = girl ? "#b77754" : "#f2cd88";
    const dark = girl ? "#613e3c" : "#ae8259";
    const b = (x, y, w, h, c) => box(g, x, y, w, h, c);
    poly(g, [[2,6],[7,2],[13,1],[20,3],[24,7],[25,13],[25,15],[28,17],[25,19],[24,22],[21,25],[14,26],[8,23],[5,18],[1,15]], ink);
    poly(g, [[8,8],[18,6],[23,9],[24,14],[25,16],[27,17],[24,18],[24,21],[21,24],[15,25],[11,22],[9,17]], "#e8ac8b");
    poly(g, [[16,9],[22,9],[23,13],[24,15],[22,16],[21,19],[16,18],[14,15]], "#f5c29f");
    b(26, 16, 1, 1, "#ffdab2"); b(23, 18, 2, 1, "#d8967f"); b(19, 23, 3, 1, "#ffcfac");
    poly(g, [[1,6],[7,2],[15,0],[22,3],[25,6],[24,9],[21,9],[20,11],[17,10],[14,14],[12,14],[10,18],[7,19],[4,16],[1,15]], dark);
    poly(g, [[2,7],[7,2],[14,1],[20,3],[23,5],[24,7],[20,7],[18,9],[15,8],[12,12],[9,12],[7,15],[3,14]], hair);
    line(g, 4, 7, 9, 4, light); line(g, 9, 4, 15, 3, light); line(g, 15, 3, 20, 5, light);
    line(g, 10, 7, 15, 5, light); b(18, 6, 3, 1, light);
    if (girl) {
      poly(g, [[2,10],[8,12],[9,15],[6,18],[8,22],[11,26],[10,30],[7,32],[6,29],[3,29],[5,26],[2,22],[3,18],[0,16]], dark);
      line(g, 4, 13, 4, 17, hair); line(g, 5, 21, 8, 26, hair);
      b(7, 26, 4, 2, "#c8908a"); b(7, 28, 2, 2, hair);
      line(g, 8, 6, 11, 4, "#c58a63");
    } else {
      b(4, 3, 4, 2, light); b(1, 7, 3, 2, hair); b(2, 14, 3, 3, hair);
      b(12, 8, 4, 1, "#f7d99a");
    }
    b(8, 14, 4, 4, "#d59076"); b(9, 14, 3, 2, "#f1bc96");
    b(10, 16, 1, 1, "#bb7d6b"); b(18, 11, 5, 1, dark);
    b(19, 13, 5, 2, "#fff0cf"); b(21, 13, 2, 2, girl ? "#919b66" : "#77aed0");
    b(23, 13, 1, 2, "#424550"); b(21, 13, 1, 1, girl ? "#c3cb8b" : "#c3e6ee");
    b(16, 18, 3, 1, "#e7a08a"); b(22, 20, 3, 1, "#a87268");
    b(22, 21, 2, 1, "#f9c7a6");
  }

  function actor(g, girl, lift, pulse) {
    g.save();
    g.translate(0, -lift);
    const outline = girl ? "#594052" : "#444c5b";
    const cloth = girl ? "#d69494" : "#c4ccca";
    const lit = girl ? "#f1b3a5" : "#e9e2d4";
    poly(g, [[45,40],[53,38],[60,41],[77,42],[90,47],[103,54],[104,59],[41,59],[40,51]], outline);
    poly(g, [[43,48],[51,41],[59,42],[74,43],[85,47],[101,53],[97,58],[41,57]], cloth);
    poly(g, [[46,46],[52,42],[59,43],[65,43],[70,48],[65,52],[52,51],[46,53]], lit);
    line(g, 43, 53, 50, 51, girl ? "#bd7e84" : "#9caaaf");
    poly(g, [[48,36],[58,35],[59,41],[64,43],[59,46],[52,44],[48,42]], "#d49881");
    line(g, 49, 41, 57, 45, "#f6c6a3"); line(g, 57, 45, 63, 43, "#f9d1b2");
    g.save(); g.translate(35, 17); head(g, girl); g.restore();
    // A bent elbow meets the fingers on the lower corner of the phone.
    poly(g, [[56,47],[59,44],[65,45],[71,48],[77,44],[83,35],[87,36],[86,42],[78,51],[73,54],[67,53]], "#bb8277");
    poly(g, [[58,47],[62,45],[67,47],[72,50],[77,47],[84,36],[87,37],[85,41],[77,50],[73,52],[68,51]], "#f3be9b");
    line(g, 75, 49, 83, 39, "#ffcfaa");
    const screen = ["#abdbd7", "#bde6da", "#d1eedb"][pulse];
    oval(g, 84, 31, 12, 10, ["#c2fff208","#c2fff20c","#c2fff210"][pulse]);
    poly(g, [[79,24],[87,23],[91,35],[90,38],[84,39]], "#394453");
    poly(g, [[80,25],[86,24],[89,34],[84,35]], screen);
    line(g, 81, 26, 84, 34, "#e5fff1"); line(g, 83, 27, 86, 27, "#76a6aa");
    line(g, 84, 30, 87, 30, "#88babc"); box(g, 86, 36, 2, 1, "#a9b5b0");
    box(g, 88, 34, 3, 3, "#f3bc97"); box(g, 87, 37, 3, 2, "#dc9b85");
    g.restore();
  }

  function quilt(g, girl) {
    const top = [[52,64],[56,59],[60,58],[65,54],[76,54],[83,51],[93,50],[101,46],[113,45],[126,43],[141,42],[154,44],[163,44],[179,48]];
    const base = girl ? "#ab6c7d" : "#4b737e";
    const lit = girl ? "#edaaa3" : "#aac6bb";
    const seam = girl ? "#bf8290" : "#577f88";
    poly(g, [...top, [180,70], [52,70]], base);
    for (let i = 1; i < top.length; i++) {
      const [x0,y0] = top[i-1], [x1,y1] = top[i];
      for (let x = x0; x < x1 + (i === top.length - 1 ? 1 : 0); x++) {
        const y = Math.round(y0 + (y1-y0) * (x-x0) / (x1-x0));
        box(g, x, y, 1, 3, seam); box(g, x, y, 1, 1, lit);
        const fold = (x - 55) % 26;
        if (fold === 4 || fold === 5) box(g, x, y+3, 1, 65-y, seam);
        if (!girl && fold === 7) box(g, x, y+4, 1, 65-y, "#40646e");
      }
    }
    if (girl) {
      for (let x = 77; x < W - 2; x += 16) {
        const y = 59 + (x % 32 === 13 ? 1 : -2);
        line(g,x-2,y,x,y-2,"#d69a9d"); line(g,x,y-2,x+2,y,"#d69a9d");
        line(g,x+2,y,x,y+2,"#cb8995"); line(g,x,y+2,x-2,y,"#cb8995");
      }
    } else {
      box(g, 68, 60, 112, 2, "#739694"); box(g, 63, 63, 117, 1, "#87a8a3");
    }
    box(g, 54, 67, 126, 2, girl ? "#905a6d" : "#3b606d");
    box(g, 54, 69, 126, 1, girl ? "#775064" : "#385463");
  }

  function bedroom(canvas, girl) {
    const g = canvas.getContext("2d");
    g.imageSmoothingEnabled = false;
    const back = surface(), front = surface();
    paintRoom(back.getContext("2d"), girl);
    quilt(front.getContext("2d"), girl);
    if (girl) g.setTransform(-1, 0, 0, 1, W, 0);
    let last = -1;
    return (step, still) => {
      const phase = still ? 0 : (step + (girl ? 5 : 0)) % 16;
      const lift = !still && phase >= 6 && phase < 11 ? 1 : 0;
      const pulse = still ? 1 : [0,0,1,1,2,2,1,1][phase % 8];
      const key = lift * 3 + pulse;
      if (last === key) return;
      last = key;
      g.drawImage(back, 0, 0); actor(g, girl, lift, pulse); g.drawImage(front, 0, 0);
    };
  }

  function avatar(canvas) {
    const g = canvas.getContext("2d");
    g.imageSmoothingEnabled = false;
    box(g, 0, 0, 34, 34, "#728b97"); box(g, 0, 22, 34, 12, "#587080");
    poly(g, [[0,34],[2,29],[10,24],[18,24],[29,29],[32,34]], "#ece0c8");
    box(g, 12, 23, 8, 4, "#c9947a");
    g.save(); g.translate(2, 1); head(g, false); g.restore();
  }

  function element(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function start({layer, reducedMotion = false, play = () => {}}) {
    if (sessions.has(layer)) return sessions.get(layer);
    let resolve;
    const result = new Promise(done => { resolve = done; });
    sessions.set(layer, result);

    const root = element("article", "vk-scene");
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.setAttribute("aria-label", "Первое знакомство · ВКонтакте");
    root.tabIndex = -1;
    root.innerHTML = [
      '<header class="vk-header"><div class="vk-identity"><canvas class="vk-avatar" width="34" height="34" aria-hidden="true"></canvas>',
      '<div class="vk-contact"><div class="vk-name"><strong>Денис Михайлов</strong><span class="vk-online"><i></i>онлайн</span></div>',
      '<p>Первое знакомство · ВКонтакте</p></div></div><button type="button" class="vk-skip">Пропустить</button></header>',
      '<div class="vk-rooms"></div>',
      '<div class="vk-feed" role="log" aria-label="Переписка" aria-live="polite" aria-relevant="additions" tabindex="0"></div>',
      '<footer class="vk-composer"><div class="vk-status" role="status"></div><p class="vk-ending" hidden></p>',
      '<button class="vk-send" type="button"><span class="vk-send-text"></span><span class="vk-send-icon" aria-hidden="true"></span></button></footer>'
    ].join("");
    const get = cls => root.querySelector("." + cls);
    const feed = get("vk-feed"), status = get("vk-status"), caption = get("vk-ending");
    const send = get("vk-send"), label = get("vk-send-text"), skip = get("vk-skip");
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const quiet = () => reducedMotion || mq.matches;
    const rooms = ["Денис", "Даша"].map((name, i) => {
      const figure = element("figure", "vk-bedroom"), canvas = surface();
      canvas.setAttribute("role", "img");
      canvas.setAttribute("aria-label", i
        ? "Даша с каштановыми волосами смотрит в телефон. Над кроватью горит гирлянда."
        : "Светловолосый Денис смотрит в телефон. Рядом тёплая лампа, за окном вечер.");
      figure.append(canvas, element("figcaption", "", name)); get("vk-rooms").append(figure);
      return bedroom(canvas, i === 1);
    });
    avatar(get("vk-avatar"));
    const listeners = new AbortController();
    const on = (target, type, fn, capture = false) => target.addEventListener(type, fn, {capture, signal: listeners.signal});
    let step = 0, phase = "ready", disposed = false, timer = null, artTimer = null, tick = 0;
    function art() {
      clearTimeout(artTimer); artTimer = null;
      const still = quiet();
      root.classList.toggle("vk-still", still);
      if (disposed || document.hidden || phase === "closing") return;
      rooms.forEach(draw => draw(tick, still));
      if (!still) artTimer = setTimeout(() => { tick++; art(); }, 280);
    }

    // One sound per event; no synthesis, looping or per-character sound spam.
    // Request the public event first. In v1 its real three-take recording is named
    // "type_click". Only fall back if the host explicitly reports that nothing played.
    function sound(key) {
      const result = play(key);
      const events = window.SFX_DATA?.events;
      if (key === "ui_type" && events && !events.includes(key) && events.includes("type_click")) {
        Promise.resolve(result).then(played => {
          if (played === false && !disposed && window.Foley?.stats?.().enabled !== false) play("type_click");
        });
      }
    }
    function bubble(msg, mine = false) {
      const nearEnd = feed.scrollHeight - feed.clientHeight - feed.scrollTop < 24;
      const row = element("div", "vk-bubble " + (mine ? "vk-out" : "vk-in"));
      row.append(element("span", "vk-speaker", mine ? "Даша: " : "Денис: "));
      if (msg.quote) {
        const quote = element("div", "vk-quote");
        quote.setAttribute("aria-hidden", "true");
        quote.append(element("b", "", contact), element("span", "", "Мне показалось или ты хочешь по..."));
        row.append(quote);
      }
      const time = element("time", "vk-time", msg.time);
      time.dateTime = msg.time;
      if (mine) {
        const ticks = element("i", "vk-ticks");
        ticks.setAttribute("aria-hidden", "true"); time.append(ticks);
      }
      row.append(element("span", "vk-line", msg.text), time);
      feed.append(row);
      if (mine || nearEnd) feed.scrollTop = feed.scrollHeight;
    }
    function typing(name) {
      const dots = element("span", "vk-dots", "...");
      status.replaceChildren(document.createTextNode(name + " печатает"), dots);
    }
    function ready() {
      if (step === turns.length) {
        phase = "final";
        root.classList.add("vk-final");
        status.hidden = true; caption.textContent = ending; caption.hidden = false;
        label.textContent = "Начать 2026 год"; send.setAttribute("aria-label", label.textContent);
      } else {
        phase = "ready"; typing("Даша");
        label.textContent = turns[step].text; send.setAttribute("aria-label", "Отправить: " + label.textContent);
      }
      send.disabled = false;
    }

    function dispose() {
      if (disposed) return;
      disposed = true;
      clearTimeout(timer); clearTimeout(artTimer); listeners.abort();
      root.remove(); layer.hidden = true;
      sessions.delete(layer); resolve();
    }
    function skipNow() { if (!disposed) { sound("ui_confirm"); dispose(); } }
    function advance() {
      if (disposed || phase === "typing" || phase === "closing") return;
      if (phase === "final") {
        sound("ui_confirm");
        if (quiet()) { dispose(); return; }
        phase = "closing"; clearTimeout(artTimer); send.disabled = true;
        root.classList.add("vk-leaving"); timer = setTimeout(dispose, 200);
        return;
      }
      phase = "typing";
      const turn = turns[step++];
      bubble(turn, true); sound("ui_type");
      send.disabled = true; label.textContent = "Ждём ответ"; send.setAttribute("aria-label", label.textContent);
      typing("Денис");
      function respond(i) {
        const msg = turn.replies[i];
        timer = setTimeout(() => {
          bubble(msg); sound("ui_dialogue");
          if (i + 1 < turn.replies.length) respond(i + 1);
          else ready();
        }, quiet() ? 160 : (i ? 320 : 430) + Math.min(msg.text.length * 8, 400));
      }
      respond(0);
    }
    function keys(e) {
      if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); skipNow(); return; }
      if (e.key === "Tab") {
        const items = send.disabled ? [skip, feed] : [skip, feed, send];
        const from = document.activeElement;
        if ((e.shiftKey && from === items[0]) || (!e.shiftKey && from === items.at(-1)) || !root.contains(from)) {
          e.preventDefault(); (e.shiftKey ? items.at(-1) : items[0]).focus({preventScroll:true});
        }
        return;
      }
      const activate = e.key === "Enter" || e.key === " " || e.code === "Space";
      if (!activate && !(e.code === "KeyE" || ["e","E","у","У"].includes(e.key))) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (!e.repeat) (activate && e.target === skip ? skipNow : advance)();
    }
    on(send, "click", advance); on(skip, "click", skipNow); on(window, "keydown", keys, true);
    on(window, "pagehide", dispose); on(document, "visibilitychange", art); on(mq, "change", art);
    layer.append(root); layer.hidden = false;
    art(); bubble(opening); sound("ui_dialogue"); ready();
    send.focus({preventScroll:true});
    return result;
  }

  window.VKIntro = {start};
})();
