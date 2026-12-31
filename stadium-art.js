/* Shared art for the walkable stadium and the view from the penalty spot.
   One art pixel is two world units in the room and one texel in the match. */
(function () {
  "use strict";

  function pixel(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  }

  function line(ctx, x, y, x1, y1, color, size = 1) {
    const n = Math.max(1, Math.abs(x1 - x), Math.abs(y1 - y));
    for (let i = 0; i <= n; i++) {
      pixel(ctx, x + (x1 - x) * i / n, y + (y1 - y) * i / n, size, size, color);
    }
  }

  // Seeded per surface, including all wear and blade clusters. No noise
  // is sampled in the animation loop or from the gameplay RNG.
  function randomStream(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function turf(ctx, w, h, top, perspective) {
    const rand = randomStream(1987);
    const p = (x, y, a, b, c) => pixel(ctx, x, y, a, b, c);
    const base = ["#326333", "#397334", "#428332", "#4b8f35", "#55993c", "#62a344"];
    for (let y = top; y < h; y++) {
      const t = (y - top) / (h - top);
      const stripe = perspective ? Math.round(32 + t * 48) : 41;
      const light = perspective ? Math.min(3, Math.floor(5 * t)) : 2;
      for (let k = -10; k < 10; k++) {
        const x = w / 2 + k * stripe;
        const shade = Math.abs(k % 2) + light;
        p(x, y, stripe, 1, base[shade]);
      }
    }
    // Small groups of leaves and irregular patches use the same scale as
    // the park tiles. Leave open space around the white pitch markings.
    for (let j = 0; j < 5; j++) p(0, top, w, 2 + j * 2, "#102e4210");
    for (let y = top + 3; y < h; y += 9) {
      for (let x = 0; x < w; x += 11) {
        const a = x + Math.floor(rand() * 10), b = y + Math.floor(rand() * 8);
        const far = perspective && y < 145;
        const shade = rand() < .6 ? "#1c482231" : "#c2ee6e24";
        const len = 4 + Math.floor(rand() * 6);
        if (rand() > .35) {
          p(a, b, len, 2, shade);
          p(a + 2, b - 1, len - 3, 1, shade);
          if (!far) p(a + 1, b + 2, len - 3, 1, shade);
        }
        if (rand() < .33) continue;
        const gx = a + 3, gy = b + 4;
        const depth = far ? "#18462556" : "#1d521d8a";
        p(gx, gy, far ? 2 : 3, 1, depth);
        p(gx - 1, gy - 1, 1, 1, "#24652599");
        p(gx, gy - 1, 1, 1, "#87bf48bf");
        if (!far) {
          p(gx + 2, gy - 1, 1, 1, "#245f2599");
          p(gx + 3, gy - 2, 1, 1, "#91ca5299");
          if (rand() < .35) p(gx + 5, gy + 1, 2, 1, "#224a233d");
        }
      }
    }
  }

  function skyline(ctx, w) {
    const p = (x, y, a, b, c) => pixel(ctx, x, y, a, b, c);
    const rand = randomStream(105);
    ["#345581","#4c719c","#688eae","#90abbd","#deb4a3","#ffc794"].forEach((col, i) => p(0, i * 6, w, 7, col));
    for (let i = 0; i < 19; i++) {
      const x = Math.floor(rand() * w), y = Math.floor(rand() * 19);
      p(x, y, 18, 1, "#ffdbba68");
      p(x + 6, y - 1, 8, 1, "#ffdbba4a");
    }
    for (let x = -6; x < w;) {
      const y = 11 + Math.floor(rand() * 16), a = 14 + Math.floor(rand() * 28);
      p(x, y, a, 34 - y, "#485373");
      p(x, y + 1, a - 6, 32 - y, rand() > .5 ? "#81788b" : "#6e748e");
      p(x + 4, y - 2, 5, 2, "#525672");
      p(x + 7, y - 5, 1, 4, "#485373");
      for (let i = 3; i < a - 6; i += 5) {
        for (let j = y + 3; j < 31; j += 5) p(x + i, j, 2, 3, rand() < .34 ? "#ffdda0" : "#46506a");
      }
      x += a + 3;
    }
    for (const x of [23, w - 24]) {
      p(x - 3, 12, 2, 24, "#273451");
      p(x + 3, 12, 2, 24, "#273451");
      for (let j = 14; j < 30; j += 6) {
        line(ctx, x - 2, j, x + 3, j + 5, "#273451");
        line(ctx, x + 3, j, x - 2, j + 5, "#273451");
      }
      p(x - 15, 2, 30, 15, "#1c2943");
      for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) {
        p(x - 14 + i * 5, 3 + j * 5, 3, 3, "#ffdf85");
        p(x - 14 + i * 5, 3 + j * 5, 3, 2, "#fffeec");
      }
      p(x - 18, 0, 36, 20, "#fff8d219");
      p(x - 20, 2, 40, 16, "#fff8d214");
    }
  }

  function stands(ctx, w) {
    const p = (x, y, a, b, c) => pixel(ctx, x, y, a, b, c);
    const rand = randomStream(1994);
    const dark = "#202037", red = "#b92542", ivory = "#fff2cc";
    const coats = ["#9a2c43","#2e3247","#df3f4a","#eee4ce","#524862","#a32a39","#3e5271"];
    const faces = ["#edb380","#f6c797","#b77b55","#ffd6a8"];
    const hair = ["#382436","#895240","#c18152","#3d3949"];
    p(0, 29, w, 59, dark);
    p(0, 29, w, 2, "#a3acbe");
    p(0, 32, w, 1, "#58657e");
    for (let x = 0; x < w; x += 16) p(x, 26, 2, 5, "#48516a");
    p(0, 26, w, 1, "#c6c6d0");
    for (let row = 0; row < 3; row++) {
      const y = 38 + row * 13;
      p(0, y + 4, w, 6, "#505069");
      p(0, y + 5, w, 1, "#7b7784");
      for (let x = row % 2 ? 2 : -4; x < w; x += 10) {
        const coat = coats[Math.floor(rand() * coats.length)];
        const face = faces[Math.floor(rand() * faces.length)];
        const cap = hair[Math.floor(rand() * hair.length)];
        const yy = y - Math.floor(rand() * 3);
        p(x, y + 2, 9, 6, "#842e49");
        p(x + 1, y + 2, 7, 1, "#d73a51");
        if (rand() < .12) continue;
        p(x + 1, yy + 3, 8, 6, dark);
        p(x + 2, yy + 4, 6, 4, coat);
        p(x + 3, yy - 1, 4, 5, cap);
        p(x + 2, yy, 6, 2, cap);
        p(x + 3, yy + 1, 4, 3, face);
        p(x + 3, yy + 2, 1, 1, "#513339");
        p(x + 6, yy + 2, 1, 1, "#513339");
        if (rand() > .5) {
          p(x + 2, yy - 1, 6, 2, coat);
          p(x + 3, yy - 2, 4, 1, coat);
        }
        if (rand() > .45) {
          p(x + 2, yy + 4, 6, 1, ivory);
          p(x + 6, yy + 5, 1, 3, red);
        }
        if (rand() > .86) {
          p(x, yy, 1, 6, coat);
          p(x + 9, yy, 1, 6, coat);
          p(x, yy - 3, 10, 2, red);
          for (let j = 1; j < 9; j += 3) p(x + j, yy - 3, 1, 2, ivory);
        }
      }
    }
    for (const x of [w/2 - 184, w/2 - 72, w/2 + 72, w/2 + 184]) {
      for (let j = 0; j < 11; j++) {
        const a = 4 + Math.floor(j/3);
        p(x - a, 32 + j * 4, 2 * a, 4, "#654444");
        p(x - a + 1, 32 + j * 4, 2 * a - 2, 2, "#ebaa50");
        p(x - a + 1, 32 + j * 4, 2 * a - 2, 1, "#ffda79");
      }
    }
    // Scarf-shaped stand fascia. Room lettering is drawn by CrispText.
    p(0, 73, w, 13, "#222136");
    p(0, 73, w, 1, "#9d9aab");
    p(0, 75, w, 2, red);
    p(0, 82, w, 1, red);
    for (let x = 4; x < w; x += 26) {
      for (let j = 0; j < 4; j++) {
        p(x + j, 77 + j, 4, 1, "#d83449");
        p(x + 6 + j, 77 + j, 2, 1, "#f1dfc7");
      }
    }
    const cx = w/2;
    p(cx - 60, 39, 120, 21, dark);
    p(cx - 58, 40, 116, 18, "#c92941");
    p(cx - 56, 42, 112, 14, "#831f39");
    p(cx - 53, 43, 106, 12, "#202039");
    for (const x of [cx - 51, cx + 46]) {
      for (let j = 0; j < 3; j++) {
        p(x + j, 47 - j, 1, 4 + 2 * j, "#f1b85e");
        p(x + 4 - j, 47 - j, 1, 4 + 2 * j, "#f1b85e");
      }
    }
  }

  function flags(ctx, w, t) {
    for (const x of [w/2 - 145, w/2 - 92, w/2 + 102, w/2 + 156]) {
      const y = 23 + Math.round(Math.sin(x) * 5);
      pixel(ctx, x, y, 1, 54 - y, "#d8c29e");
      for (let i = 0; i < 17; i++) {
        const v = y + Math.round(Math.sin(i * .36 - t * 4 + x) * i * .1);
        pixel(ctx, x + 1 + i, v, 1, 5, i % 10 < 4 ? "#b12042" : "#eb3949");
        pixel(ctx, x + 1 + i, v + 5, 1, 4, "#222034");
        if (i === 6 || i === 7) pixel(ctx, x + 1 + i, v, 1, 9, "#ffe8cd");
      }
    }
  }

  const ball = [
    ".......oooooo.......",".....oowwwwwwoo.....","....obbbwwwwwsbo....","...obbbbwwwwssbbo...",
    "..owbbbwwwwwssbbbo..",".owwwbbwssssswsbboo.",".owwwwsswwwwwwwssso.","owwwwswwwwwwwwwswsso",
    "owwwswwwbbbbwsswwwso","obswwwsbbbbbbwwwwsbo","obbswwsbbbbbbwwssbbo","obbbswwbbbbbswsbbbbo",
    "obbbswwwbbbswwwbbbbo","osbsswwwwswwwwwsbbso",".ossswwwswwwwwssbso.",".osssswwswwwsssssso.",
    "..oasssbbbbbbsssao..","...oaasbbbbbssaao...","....ooaaaaaaaaoo....","......oooooooo......",
  ];
  const panels = {o:"#191c32", b:"#27273a", a:"#72829a", s:"#c1d2de", w:"#fffdf1"};

  function football(ctx, x, y, radius, turn = 0) {
    const size = radius * 2;
    for (let j = 0; j < size; j++) {
      for (let i = 0; i < size; i++) {
        const u = Math.floor((i + .5) * 20 / size), v = Math.floor((j + .5) * 20 / size);
        const tile = turn % 2 ? ball[v][19 - u] : ball[v][u];
        if (panels[tile]) pixel(ctx, x + i - radius, y + j - radius, 1, 1, panels[tile]);
      }
    }
  }

  function makeScene(w, h, perspective) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = false;
    skyline(g, w);
    stands(g, w);
    turf(g, w, h, perspective ? 86 : 108, perspective);
    return c;
  }

  const KEEPER_HEAD = [
    "......oooooo....",
    "...ooohhmmmdoo..",
    "..ohhhmmhhmmddo.",
    ".omhmmmmmmdmmdo.",
    ".omddmdddmddmdo.",
    ".oddnnnnnnnnndo.",
    ".odnffllllffndo.",
    ".odffflfffffndo.",
    "onfhddffffddhfno",
    "onffwoffffowffno",
    "onffwiffffiwffno",
    ".onffffnnffffno.",
    "..onffffffffno..",
    "...onffddffno...",
    "....onnnnnno....",
    ".....oooooo.....",
  ];
  const KEEPER_COLORS = {
    o: "#19172a", d: "#392532", m: "#5c3532", h: "#8c5040",
    f: "#efad77", n: "#c67957", l: "#ffcb91", w: "#fff2d6", i: "#5b4135",
  };

  // The same joints drive contact checks and the drawn save. Lean the torso,
  // kick out the trailing boot and extend the leading glove towards the shot.
  function keeperPose(x, ground, t, dive, progress, targetY) {
    const k = Math.min(1, progress * 1.4);
    const reach = dive * k;
    const rise = Math.round(k * Math.max(0, Math.min(13, ground - targetY - 30)));
    const crouch = Math.round(Math.sin(t * 7) + k * 2);
    const hipY = ground - 19 + crouch - rise;
    const chest = [x + 7 * reach, hipY - 13 + 3 * Math.abs(reach)];
    const head = [x + 11 * reach, chest[1] - 11];
    const limbs = [-1, 1].map(sign => {
      const leading = dive === sign;
      const spread = leading ? 1 : -1;
      const elbowY = chest[1] + 4 - k * (leading ? 9 : 2);
      const handY = chest[1] + 10 + k * (leading ? -19 : -3);
      return {
        knee: [x + sign * 10 - reach * 6, hipY + 8 + k * spread * 3],
        boot: [x + sign * 13 - reach * 12, ground - 3 - k * (leading ? 1 : 9) - rise * .7],
        elbow: [chest[0] + sign * 14, elbowY],
        hand: [chest[0] + sign * (19 + k * 4), handY],
        sign,
      };
    });
    return { hip: [x, hipY], chest, head, limbs };
  }

  // At the goal plane, compare the actual opaque pixels of the two sprites.
  // Only the ball-sized patch is read, once per shot. The cast shadow cannot save.
  let contactMask;
  function keeperTouches(pose, x, y, radius = 6) {
    if (!contactMask) {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 20;
      contactMask = canvas.getContext("2d", { willReadFrequently: true });
      contactMask.imageSmoothingEnabled = false;
    }
    const g = contactMask, size = 2 * radius;
    g.clearRect(0, 0, size, size);
    g.save();
    g.translate(radius - Math.round(x), radius - Math.round(y));
    drawKeeper(g, pose, null);
    g.restore();
    const pixels = g.getImageData(0, 0, size, size).data;
    for (let j = 0; j < size; j++) {
      for (let i = 0; i < size; i++) {
        const u = Math.floor((i + .5) * 20 / size), v = Math.floor((j + .5) * 20 / size);
        if (pixels[4 * (j * size + i) + 3] && panels[ball[v][u]]) return true;
      }
    }
    return false;
  }

  function drawKeeper(ctx, pose, ground) {
    const { hip, chest, head, limbs } = pose;
    const p = (x, y, w, h, color) => pixel(ctx, x, y, w, h, color);
    const ink = "#13172b", deep = "#20283c", light = "#3e4c66";
    const jade = "#128581", aqua = "#46dfc2", white = "#fff3cf";
    const segment = ([x, y], [xx, yy], w, color) => {
      const offset = Math.floor(w / 2);
      line(ctx, Math.round(x) - offset, Math.round(y) - offset, Math.round(xx) - offset, Math.round(yy) - offset, color, w);
    };
    if (ground != null) for (let i = -3; i <= 3; i++) p(hip[0] - 22 + i * i, ground + i, 44 - i * i * 2, 1, "#123a3d70");
    for (const { knee, boot, sign } of limbs) {
      const upper = [hip[0] + sign * 4, hip[1] - 1];
      segment(knee, boot, 7, ink);
      segment(knee, boot, 4, deep);
      segment(upper, knee, 9, ink);
      segment(upper, knee, 6, deep);
      segment([upper[0] - 2, upper[1]], [knee[0] - 2, knee[1]], 2, light);
      p(knee[0] - 3, knee[1] + 2, 6, 2, ink);
      p(boot[0] - 3, boot[1] - 3, 6, 2, jade);
      const x = boot[0] + (sign < 0 ? -6 : -3);
      p(x, boot[1], 10, 4, ink);
      p(x + 1, boot[1], 8, 2, "#f19a37");
      p(x + 2, boot[1], 3, 1, white);
    }
    for (const { elbow, hand, sign } of limbs) {
      const shoulder = [chest[0] + sign * 6, chest[1] - 2];
      segment(shoulder, elbow, 8, ink);
      segment(shoulder, elbow, 6, jade);
      segment([shoulder[0], shoulder[1] - 2], [elbow[0], elbow[1] - 2], 2, aqua);
      segment(elbow, hand, 7, ink);
      segment(elbow, hand, 4, deep);
      p(elbow[0] - 2, elbow[1] - 2, 4, 1, light);
      const x = hand[0] - 4, y = hand[1] - 4;
      p(x, y + 1, 9, 7, ink);
      p(x + 1, y, 7, 9, ink);
      p(x + 1, y + 2, 7, 5, "#e29037");
      p(x + 1, y + 1, 6, 4, "#ffe672");
      p(x + 2, y + 1, 4, 2, white);
      p(x + 2, y + 5, 5, 1, "#ae6034");
      p(x + (sign > 0 ? 1 : 6), y + 3, 2, 3, white);
    }
    // Shaded raglan shirt and gloves remain crisp through the dive.
    for (let y = -5; y <= 13; y++) {
      const cx = chest[0] + (hip[0] - chest[0]) * Math.max(0, y) / 13;
      const w = y < -3 ? 8 : y < 4 ? 10 : y < 10 ? 9 : 8;
      p(cx - w, chest[1] + y, w * 2, 1, ink);
      p(cx - w + 1, chest[1] + y, w * 2 - 3, 1, y < 0 ? jade : deep);
      p(cx - w + 1, chest[1] + y, 2, 1, y < 4 ? aqua : light);
      p(cx + w - 3, chest[1] + y, 1, 1, y < 4 ? jade : light);
    }
    p(chest[0] - 6, chest[1] - 1, 12, 1, aqua);
    p(chest[0] - 5, chest[1] + 2, 3, 1, white);
    p(chest[0] + 4, chest[1] + 2, 2, 3, "#ffb84c");
    p(chest[0] - 1, chest[1] + 4, 2, 5, white);
    p(chest[0] - 2, chest[1] + 5, 1, 1, white);
    p(hip[0] - 6, hip[1] - 2, 12, 1, jade);
    KEEPER_HEAD.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const color = KEEPER_COLORS[row[i]];
        if (color) p(head[0] + i - 8, head[1] + j - 8, 1, 1, color);
      }
    });
  }

  const gates = [[432, 330], [322, 456], [202, 386]];
  // Keep the ball just ahead of Denis’s left boot.
  function ballAt(player) {
    return { x: player.x - 18 - (player.frame & 1) * 4, y: player.y + 6 };
  }

  // The posts are 31 pixels from the middle. Compress misses to keep the
  // aim marker on the grass even at either end of the timing bar.
  const goalWindow = 7 / 24;
  function shotOffset(aim) {
    const magnitude = Math.abs(aim);
    return Math.sign(aim) * (magnitude <= goalWindow
      ? 31 * magnitude / goalWindow : 36 + (magnitude - goalWindow) * 28);
  }

  function startDrill() {
    return { gate: 0, time: 0, aim: 0, shot: null };
  }

  function drillAction(d, player) {
    if (!d.shot) {
      if (d.gate < gates.length) return null;
      d.shot = { ...ballAt(player), aim: d.aim, elapsed: 0 };
    }
    return d;
  }

  function updateDrill(d, player, dt, sound) {
    d.time += dt;
    if (d.shot) {
      const shot = d.shot;
      shot.elapsed += dt;
      if (shot.elapsed >= .42 && !shot.result) {
        const hit = Math.abs(shot.aim) <= goalWindow;
        shot.result = hit ? "ГОЛ!" : "Мимо!";
        sound(hit ? "ach" : "blip");
      }
      return shot.elapsed < 2;
    }
    if (player.y < 232 || player.y > 538 || player.x > 660) return false;
    const gate = gates[d.gate];
    if (gate) {
      const ball = ballAt(player);
      if (Math.abs(ball.x - gate[0]) <= 28 && Math.abs(ball.y - gate[1]) <= 30) {
        d.gate++;
        d.time = 0;
        sound("click");
      }
    } else {
      d.aim = Math.cos(d.time * 3.6);
      if (Math.hypot(player.x - 220, player.y - 386) > 96) return false;
    }
    return true;
  }

  function drillPrompt(d, player) {
    const running = d.gate < gates.length;
    const shortLabel = d.shot ? (d.shot.result || "Удар!") :
      running ? "Стоп · Веди мяч " + d.gate + "/" + gates.length : "Бей на золотом!";
    return { kind: "drill", id: d.shot ? "zv_flight" : running ? "zv_gate_" + d.gate : "zv_shoot",
      x: player.x, y: player.y, shortLabel, actionText: d.shot ? "УДАР" : running ? "СТОП" : "БИТЬ" };
  }

  function drawDrill(ctx, d, player) {
    ctx.save();
    ctx.scale(2, 2);
    const p = (x,y,w,h,c) => pixel(ctx, Math.round(x), Math.round(y), w,h,c);
    const gold = "#ffda50", ink = "#33233b", white = "#fff8df";
    let x = 270, y = 196, turn = 0, lift = 0;
    if (d) {
      const ball = ballAt(player);
      x = Math.round(ball.x / 2);
      y = Math.round(ball.y / 2);
      turn = player.frame & 1;
      for (let i = d.gate; i < gates.length; i++) {
        const gx = gates[i][0]/2, gy = gates[i][1]/2;
        const active = i === d.gate;
        for (const cy of [gy-20, gy+20]) {
          p(gx-5,cy,12,2,"#15423588");
          p(gx-5,cy-2,10,2,ink);
          for (let j = 0; j < 4; j++) {
            p(gx-4+j, cy-4-j*2, 8-j*2, 2, j===2 ? white : active ? "#ff612b" : "#b44a37");
          }
          p(gx-4,cy-2,8,1,active ? gold : "#eb9060");
        }
        if (active) {
          for (let j=-15;j<=15;j+=5) p(gx-1,gy+j,2,3,gold);
          const ax = gx + 7 + Math.round(2*Math.sin(d.time*6));
          for (let j=-4;j<=4;j++) p(ax+Math.abs(j),gy+j,3,1,white);
        }
      }
      if (d.shot) {
        const k = Math.min(1,d.shot.elapsed/.42);
        x = Math.round((1-k)*d.shot.x/2 + k*15);
        y = Math.round((1-k)*d.shot.y/2 + k*(193 + shotOffset(d.shot.aim)));
        lift = Math.round(13*Math.sin(Math.PI*k));
        turn = Math.floor(k*8);
      } else if (d.gate === gates.length) {
        const mx = Math.round(player.x/2), my = y+11;
        p(mx-26,my-1,53,7,ink);
        p(mx-24,my+1,49,3,"#bc4853");
        p(mx-7,my+1,15,3,gold);
        p(mx+Math.round(d.aim*24)-1,my-2,3,9,white);
        p(19,192+shotOffset(d.aim),9,2,white);
      }
    }
    p(x-5,y+3,11,2,"#13383e88");
    football(ctx,x,y-lift-2,6,turn);
    ctx.restore();
  }

  window.StadiumArt = Object.freeze({ startDrill, drillAction, updateDrill, drillPrompt, drawDrill, makeScene, flags, line, football, keeperPose, keeperTouches, drawKeeper });
})();
