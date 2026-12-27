/* Original, grid-authored character artwork. One world pixel = one texel.
 * Sheet rows: down, left, right, up; columns 0..3: passing / contact / passing / contact.
 * Heroes: 4 blink, 5 smile. Cat: 4 blink, 5 sit, 6 tail sweep, 7 happy after petting.
 * portraits_32: columns winter..autumn, rows Denis / Dasha / Twix.
 * The stamps below are the lossless synchronous master for both drawing and PNG export.
 */
(() => {
  "use strict";
  const seasons = Object.freeze(["winter", "spring", "summer", "autumn"]);
  const directions = ["down", "left", "right", "up"];
  const ids = ["denis", "dasha", "twix"];
  const traits = {
    denis: {name:"Денис", hair:"#c49658", light:"#f4d293", eye:"#63b2e2"},
    dasha: {name:"Даша", hair:"#754a37", light:"#b47954", eye:"#97a265"},
    twix:  {name:"Твикс", eye:"#a9a258"}
  };
  const shared = {
    k:"#241c1a", d:"#b77a60", s:"#e9ac88", l:"#f7caaa", r:"#d78c75",
    m:"#9e655a", v:"#c48271", w:"#faf2d8", n:"#4b3430",
    Z:"#c0c3bc", z:"#798998", c:"#d5dfe0", gold:"#e4b768", glint:"#fff0bc"
  };
  const complexions = {
    denis:{q:"#725038",h:"#a97b46",t:"#d8ac68",u:"#f4d293",b:"#40566b",o:"#63b2e2",e:"#c3e4ee"},
    dasha:{q:"#46312c",h:"#754a37",t:"#986247",u:"#b47954",b:"#48503a",o:"#97a265",e:"#d1c997",
           d:"#bd806b",s:"#edb69a",l:"#f8ceb1",r:"#dc9889",m:"#a05e63",v:"#c57b79"}
  };
  // Each four-stop ramp goes from shaded fold to rim light. Separate cloth, lining,
  // trousers and shoes so a change of season doesn't recolor skin or hair.
  const ramps = {
    pewter:["#48494e","#696c70","#8d9090","#b1b1aa"],
    brown:["#4c352e","#694a3c","#896751","#ac8465"],
    asphalt:["#302d32","#454347","#5d5a5b","#797577"],
    pitch:["#302b2d","#3e3639","#544a49","#74645d"],
    leather:["#322d30","#463d3e","#635353","#897069"],
    chalk:["#a8a6a4","#d0ccc7","#efede3","#fff9e9"],
    red:["#86393d","#ad4449","#d35c5c","#ed8b72"],
    oat:["#896e58","#ad9274","#cfb593","#e2ccb0"],
    jog:["#625e62","#858184","#a9a3a2","#c7bfba"],
    wine:["#58353f","#794552","#9a5964","#b8787b"],
    boot:["#332d30","#464043","#615956","#79716a"],
    suede:["#694536","#906447","#b38865","#d8b894"],
    lace:["#786f6a","#a29a90","#c4bcb0","#e8e0cb"]
  };
  const wardrobe = {
    denis:{
      winter:["pewter","asphalt","pewter","boot"], spring:["asphalt","jog","pitch","boot"],
      summer:["chalk","chalk","pitch","lace"], autumn:["pitch","asphalt","pitch","boot"]
    },
    dasha:{
      winter:["brown","oat","wine","suede"], spring:["leather","jog","jog","red"],
      summer:["red","red","brown","red"], autumn:["oat","jog","jog","red"]
    }
  };
  function palette(id, season) {
    const keys = wardrobe[id][season], p = Object.assign({}, shared, complexions[id]);
    ["ABJH","IUVW","PLTF","NORS"].forEach((letters,i) =>
      [...letters].forEach((letter,j) => { p[letter] = ramps[keys[i]][j]; }));
    return p;
  }
  const catPalette = {
    k:"#241c1a",j:"#413832",a:"#635349",f:"#8c7764",g:"#ab957b",
    t:"#c2b097",u:"#d9c9ae",w:"#e9d8bb",p:"#cc978b",n:"#a86f67",
    b:"#50492b",o:"#a8a255",e:"#d8bd72",l:"#f6e8cd"
  };
  const runs = new Map();
  function pattern(src) {
    let rr = runs.get(src);
    if (!rr) {
      rr = [];
      src.trim().split(/\s+/).forEach((line,y) => {
        for (let x=0;x<line.length;) {
          const key=line[x]; let end=x+1;
          while (line[end]===key) ++end;
          if (key!==".") rr.push([x,y,end-x,key]);
          x=end;
        }
      });
      runs.set(src,rr);
    }
    return rr;
  }
  function pencil(g,p,flip=false) {
    function rect(x,y,w,h,key) {
      g.fillStyle=p[key];
      g.fillRect(flip?32-x-w:x,y,w,h);
    }
    const dot=(x,y,key)=>rect(x,y,1,1,key);
    function stamp(x,y,src) {
      for (const [dx,dy,w,col] of pattern(src)) rect(x+dx,y+dy,w,1,col);
    }
    return {rect,dot,stamp};
  }
  // Facing art is drawn independently: the profile has a projecting nose, a single eye,
  // a visible ear and a tapered nape; the back never borrows a face from the front.
  const heads = {
    denis:{
      down:
        "....kkkkkk... ..kkhttutukk. .khttuutttthk .khtuthhttthk kqthhtthhhdhk kqhhdhhdsllsk "+
        "kdsdssllllldk .kdsslllsllsk .kdsslllsllsk ..kdsssdslsdk ..kdrssssrdk. ...kdssssdkk. ....kdddkk... .....kkk.....",
      right:
        "...kkkkkk.... .kkhtuttukk.. kqhttuuttttk. kqhtthhtthttk kqhthhhdssldk kqhhqdssllssk "+
        "kqqqdldssllsk .kqdsdssllssk .kqkdsssssllk ..kkdsssslllk ...kddsrrssk. ....kdsssdk.. .....kddkk... ......kk.....",
      up:
        "....kkkkkk... ..kkhttutukk. .khttuutttthk .khthttthtthk kqhhtutththhk kqhthtthhthhk "+
        "kqhhthhhqhhqk .kqhhhhhhqqk. .kdqhqqqhhdk. ..kdqqhqqdk.. ...kqddqdk... ....kdddk.... .....kkk....."
    },
    dasha:{
      down:
        "....kkkkk.... ..kkhttthkk.. .khttuhhhhtk. .khtthhhtthhk kqhtthhdssqhk kqhhhdssllshk "+
        "kqhdslllllshk kqhdslslsldhk kqhdslslsldhk kqhdslsdslshk kqhqdssrssqhk .qhhkdssdkhhk .qhqkkddkqhtk .khq..kk.qhqk",
      right:
        "....kkkkk.... ..kkhttthkk.. .khttuhhhhtk. kqhtthhhhthhk kqhtthhtthssk kqhhttqhhdllk "+
        "kqhthqsdllssk kqhqhdssllssk kqhqhdslslllk kqhhqdssssllk kqhhhqdssrsk. .kqhthkdssk.. .kqhthqkdk... ..kqhqk.k....",
      up:
        "....kkkkk.... ..kkhttthkk.. .khttuhhhhtk. .khtutthhtthk kqhtththhttqk kqhthhthhhthk "+
        "kqhtthhthhthk kqhtthqhttthk kqhthhqhhtthk kqhhththhhthk kqhtthhhqthhk .qhthtqhthhqk .khthhhhtthqk .kqhhttqhhhk."
    }
  };
  const locks = {
    down:"kqh.........hqk kqt.........htk kqh.........hqk .qh.........thk .kq........kqk. ..k........kk..",
    up:"kqhthhqhthhhqk kqhtthhhhtthqk kqhhtthhqhthqk .qhhhqhtthhqk. .kqhthhhttqk.. ..kqhhqhhqk... ...kkk.kkk....",
    right:"kqhtthq.. kqhthhq.. kqhthq... kqhthq... .qhthk... .kqhq.... ..kk....."
  };
  const headbands = {
    down:".AAABBBBJJJJ. ABBBBJJJJJHHA ABJBJBBBBBAA. .A.........A.",
    up:".AAABBBBJJJ.. ABBBJBJJJJHHA ABJBJBBBBBAAA .A.........A.",
    right:".AAABBJJJJJ.. ABBBBBJJJJJHA ABBJBBBAAAA.. .AA.........."
  };
  function head(p,id,season,facing,shift,bob,pose) {
    const den=id==="denis", x=9+shift, y=(den?2:6)+bob;
    p.stamp(x,y,heads[id][facing]);
    if (facing==="down") {
      const ey=y+7;
      if (pose==="blink") {
        p.rect(x+3,ey+1,2,1,"m"); p.rect(x+8,ey+1,2,1,"m");
      } else {
        p.rect(x+3,ey,2,1,"n"); p.rect(x+8,ey,2,1,"n");
        p.dot(x+3,ey+1,"o"); p.dot(x+4,ey+1,"b");
        p.dot(x+8,ey+1,"o"); p.dot(x+9,ey+1,"b");
      }
      p.dot(x+6,y+9,"d");
      if (pose==="smile" && den) {
        p.rect(x+4,y+10,5,1,"m"); p.rect(x+5,y+10,3,1,"c"); p.dot(x+6,y+10,"z");
      } else {p.rect(x+5,y+10,2,1,pose==="smile"?"v":"m");p.dot(x+7,y+10,"r");}
    } else if (facing==="right") {
      if (pose==="blink") p.rect(x+9,y+8,2,1,"m");
      else { p.rect(x+9,y+7,2,1,"n"); p.dot(x+9,y+8,"o"); p.dot(x+10,y+8,"b"); }
      p.dot(x+11,y+9,"d");
      p.rect(x+9,y+10,2,1,pose==="smile"&&den?"c":"m");
    }
    if (!den && season==="winter") p.stamp(x,y+3,headbands[facing]);
  }
  function legs(p,id,season,facing,frame) {
    const den=id==="denis", side=facing==="right", rear=facing==="up", shorts=season==="summer";
    const top=den?20:22, hip=den?3:2;
    const dxSide=[[-1,0],[-3,3],[1,-1],[3,-3]][frame];
    const dy=[ [0,0],[0,-2],[-1,0],[-2,0] ][frame];
    function one(i) {
      const far=side&&i===0, hipX=side?(i===0?15:16):(i===0?15-hip:15+hip);
      const targetX=side?hipX+dxSide[i]:hipX+(frame===1&&i===1?1:frame===3&&i===0?-1:0);
      const sole=30+(side?(far&&frame%2===0?-1:0):dy[i]), shin=sole-2;
      for (let y=top; y<=shin; y++) {
        const f=(y-top)/(shin-top);
        const bend=side ? (f>.3&&f<.7&&frame%2?1:0) :
          (y<=top+2?(i===0?1:-1):f>.48&&f<.7&&frame%2?(i===0?-1:1):0);
        const cx=Math.round(hipX+(targetX-hipX)*f+bend);
        const bare=shorts && y>=top+(den?6:5);
        const wide=y<=top+3?(den?6:5):y>=shin-1?3:4;
        const x=cx-Math.floor(wide/2);
        p.rect(x,y,wide,1,bare?"d":"k"); p.rect(x+1,y,wide-2,1,bare?(far?"s":"l"):(far?"P":"L"));
        if (!bare&&!far&&y<=top+2) p.dot(x+1,y,"F");
        if (!bare&&!far&&y>top+2&&y!==shin-3&&y!==shin) p.dot(x+1,y,"T");
        if (!bare&&!far&&y===shin-3) p.dot(x+2,y,"T");
        if (bare&&!far) p.dot(x+1,y,"s");
        if (shorts&&y===top+(den?5:4)) p.rect(x,y,wide,1,"P");
      }
      const bx=targetX-2, ugg=!den&&season==="winter", sneaker=season!=="winter";
      p.rect(bx,sole-2,4,2,"k"); p.rect(bx+1,sole-2,2,1,ugg?"S":far?"O":"R");
      const toe=bx+(side?1:i===0?-1:0), width=5;
      p.rect(toe,sole-1,width,1,"N"); p.rect(toe,sole,width,1,"k");
      p.rect(toe+1,sole-1,width-2,1,far?"O":ugg?"R":"O");
      if (!far&&!rear&&sneaker) {
        p.dot(toe+(side?3:2),sole-1,(!den||season==="summer")?"w":"R");
        p.rect(toe+1,sole,3,1,(!den||season==="summer")?"S":"N");
      } else if (!far) p.rect(toe+1,sole,2,1,"N");
    }
    one(0); one(1);
  }
  const bodies = {
    broad:"..kkkkkkkk.. .kHJUUUUJBk. kHJJHUUJJBJk kHJJJHJJJJBk kHJJJJJJJJBk kBJJJJJJJJBk .BJJJJJJJBk. .kBJJJJJJBk. .kBBBBBBBAk. ..kkkkkkkk..",
    small:"..kkkkkk.. .kHJUUVJk. kHJJUVJJBk kHJJJJJJBk .HJJJJJBk. .kJJJJJBk. .kBJJJJBk. .kBBBBBAk. ..kkkkkk..",
    profile:"..kkkkk.. .kHJUJJk. kHJJJJJBk kHJJJJBJk kBJJJJBJk kBJJJBJBk .BJJJBJBk .kBJJJJBk .kBBBBAAk ..kkkkkk."
  };
  function coat(p,id,season,facing,bob) {
    const den=id==="denis", side=facing==="right", rear=facing==="up";
    const x=side?11:den?10:11, y=(den?13:15)+bob, width=side?9:den?12:10;
    p.stamp(x,y,bodies[side?"profile":den?"broad":"small"]);
    const r=(dx,dy,w,h,c)=>p.rect(x+dx,y+dy,w,h,c), dot=(dx,dy,c)=>p.dot(x+dx,y+dy,c);
    const mid=side?width-2:Math.floor(width/2);
    if (rear) {
      r(3,1,width-6,1,"A"); r(2,2,width-4,2,"J"); r(2,4,width-4,1,"J");
      if (season!=="summer") r(2,2,width-4,1,"B");
    } else {
      r(mid-2,0,3,2,"d"); r(mid-1,0,2,2,"l"); dot(mid,2,"d");
    }
    if (season==="winter" || (!den&&season==="autumn")) {
      // Broken and offset highlights suggest down baffles, without a striped-shirt outline.
      for (const row of [4,7]) {
        r(1,row,Math.max(2,mid-2),1,"B");
        if (!side) r(mid+1,row,width-mid-3,1,"B");
        r(2,row-1,2,1,"H");
      }
      if (!rear) {
        r(mid,3,1,5,"A"); dot(mid,3,"W"); dot(mid-1,2,"U"); dot(mid+1,2,"V");
        if (!den&&season==="autumn") {
          r(mid-1,2,2,2,"V"); dot(mid+1,2,"W"); dot(mid+1,4,"U");
          if (!side) { r(0,3,1,3,"A"); r(width-1,3,1,3,"A"); }
        }
      }
    } else if (season==="spring" && den) {
      if (!rear) { r(mid,3,1,5,"A"); dot(mid,3,"z"); dot(mid-1,2,"I"); }
      r(2,7,width-4,1,"A"); r(2,8,width-4,1,"B"); dot(2,6,"H");
    } else if (season==="autumn" || (season==="spring"&&!den)) {
      if (!rear) {
        r(mid-1,2,2,3,"U"); dot(mid-2,2,"H"); dot(mid-2,3,"B"); dot(mid+1,3,"H");
        dot(mid+1,4,"H"); r(mid,5,1,3,"A"); dot(mid,5,!den?"z":"B");
      } else { r(2,3,width-4,1,"B"); dot(1,4,"H"); }
      dot(2,6,"A"); dot(3,5,"H");
    } else {
      if (!rear) {
        r(mid-2,1,3,1,"s"); dot(mid-2,2,"B"); r(mid-1,3,2,1,"B"); dot(mid+1,2,"B");
      }
      if (!den && !side) { dot(1,2,"s");dot(width-2,2,"s"); }
      r(2,7,width-4,1,"B"); dot(2,5,"H");
    }
  }
  function arm(p,id,season,facing,frame,which,bob) {
    const den=id==="denis", side=facing==="right", far=side&&which===0, rear=facing==="up";
    const swing=(which===0?1:-1)*[0,1,0,-1][frame], passing=frame===2;
    const x=side?(far?15:13):(which===0?(den?8:10):(den?21:20)), y=(den?15:17)+bob;
    const endX=x+(side?swing*2:(swing<0&& !passing?(which===0?1:-1):0));
    const len=(den?8:7)+(side?0:-swing)-(passing&&which===1?1:0);
    const bare=season==="summer", hoodie=!den&&season==="autumn", sleeve=bare?(den?3:0):len-2;
    if(den&&!side) {
      // A sloping deltoid joins sleeve and chest. Down-jacket sleeves bulk out at the elbow.
      p.stamp(x-1,y-1,which===0?"..kHH .BHHJ BJJJB BJJJB .BBB.":"HHk.. JHHB. BJJJB BJJJB .BBB.");
      if(season==="winter")p.dot(x+(which===0?-1:3),y+2,"B");
    }
    for (let j=0;j<len;j++) {
      const a=Math.round(x+(endX-x)*j/(len-1)), cloth=j<sleeve, cuff=!bare&&j===sleeve-1;
      p.rect(a,y+j,3,1,cloth?"A":"d");
      p.dot(a+1,y+j,cloth?(cuff?"A":hoodie?(far?"U":j<2?"W":"V"):(far?"B":j<2?"H":"J")):far?"s":"l");
      if (j>0&&j<len-1) p.dot(a+(which===0?0:2),y+j,cloth?(hoodie?"I":"B"):"s");
      if(cloth&&season==="winter"&&j===3){p.dot(a+1,y+j,"B");if(!far)p.dot(a,y+j-1,"H");}
    }
    p.rect(endX,y+len-1,3,1,far?"d":"s"); p.dot(endX+2,y+len-1,"d");
    // Right hand: screen-left when facing the viewer and screen-right from behind.
    if (!den && (side?!far:(rear?which===1:which===0))) p.dot(endX+1,y+len-1,"gold");
    return [endX+1,y+len-1];
  }
  function human(g,id,season,dir,frame,pose) {
    const side=dir==="right"||dir==="left", face=side?"right":dir, den=id==="denis";
    const p=pencil(g,palette(id,season),dir==="left"), bob=frame===2?-1:0;
    const shift=side&&frame===3?-1:0;
    legs(p,id,season,face,frame);
    if (!den && face!=="up") p.stamp(9+shift,(face==="right"?13:14)+bob,locks[face]);
    if (side) arm(p,id,season,face,frame,0,bob);
    else { arm(p,id,season,face,frame,0,bob); arm(p,id,season,face,frame,1,bob); }
    coat(p,id,season,face,bob);
    if (side) arm(p,id,season,face,frame,1,bob);
    if (!den && face==="up") p.stamp(9+shift,14+bob,locks.up);
    head(p,id,season,face,shift,bob,pose);
  }
  const catHeads = {
    down:"k.........k kfk.....kfk kagk...kgak kfpgkkkgpfk .kfgfjfgfk. kefjfgfjfek kggtgagtggk .kfgtntgfk. ..kgwwwgk.. ...kjwjk...",
    right:".k....k.... .kfk..kfk.. .kpgkkpgk.. kffgfgfgfk. kfgjfgfgfk. kfgfgffgfkk .kajfgttggk .kfffgtttnk ..kaftwwwk. ...kjjjkk..",
    up:"k.........k kfk.....kfk kafk...kfgk kjggkkkggak .kfgfgggfk. kfgjffjfgfk kaffjgffgak .kjffgfgjk. ..kjfjjjk.. ...kkjkk..."
  };
  const catBodies = {
    side:"....kkkkkkkk... ..kkfggjggfgkk. .kggfajgagjfgfk kfgfggjggjgffak kfagjgjfgjgjfak .kafgafaggfgak. ..kajjagttgak.. ...kkjkkkkkk...",
    down:"...kkkkk... ..kffgfjk.. .kfjgggjfk. kffjgtgfgak kfgfgtgfgak .kajgtgajk. ..kaftfak.. ...kkkkk...",
    up:"...kkkkk... ..kagjgak.. .kffjgjfgk. kfagfgfgjak kfffjfjffak .kaajfjajk. ..kjfjjfk.. ...kkkkk...",
    sit:"....kkkk... ..kkfgffk.. .kfggtgfgk. kfaggtggfak kjfgtttggak kafjgtgfjak .kaajgjafk. ..kkjjjkk.."
  };
  function tail(p,points) {
    // The taper, interrupted stripes and dark tip are integral to the silhouette.
    for (let i=0;i<points.length;i++) {
      const [x,y]=points[i], thick=i>points.length-3?2:3;
      p.rect(x,y,thick,2,"k");
    }
    for(let i=0;i<points.length;i++){
      const [x,y]=points[i], tip=i>=points.length-2;
      p.dot(x+(tip?0:1),y+1,tip?"a":i%3===0?"j":i%3===1?"g":"f");
    }
  }
  function paw(p,x,from,sole,reach,far) {
    for(let y=from;y<sole;y++) {
      const dx=Math.round(reach*(y-from)/Math.max(1,sole-1-from));
      p.rect(x+dx,y,3,1,"j"); p.dot(x+dx+1,y,far?"a":"g");
    }
    p.rect(x+reach,sole,4,1,"k"); p.rect(x+reach+1,sole,2,1,far?"a":"t");
  }
  function cat(g,dir,frame,pose) {
    const side=dir==="right"||dir==="left",facing=side?"right":dir,back=dir==="up";
    const sit=pose==="sit"||pose==="tail"||pose==="pet", happy=pose==="pet";
    const p=pencil(g,catPalette,dir==="left"), bob=frame===2&&!sit?-1:0;
    if (side && !sit) {
      const tails=[
        [[9,25],[8,24],[7,23],[6,22],[5,21],[4,20],[4,19],[4,18],[5,17]],
        [[9,25],[8,24],[7,23],[6,22],[5,21],[4,20],[3,19],[3,18],[4,17]],
        [[9,24],[8,23],[7,22],[6,21],[5,20],[4,19],[3,18],[3,17],[4,16]],
        [[9,25],[8,24],[7,23],[6,22],[5,21],[5,20],[4,19],[5,18],[6,17]]
      ];
      tail(p,tails[frame]);
      const near=[0,2,0,-2][frame], rear=[0,-2,1,2][frame];
      paw(p,9,25,frame===1?28:29,-rear,true); paw(p,17,25,frame===3?28:29,-near,true);
      p.stamp(6,21+bob,catBodies.side);
      paw(p,9,26+bob,frame===3?29:30,rear,false); paw(p,18,25+bob,frame===1?29:30,near,false);
    } else {
      const sw=pose==="tail"||happy||(!sit&&frame>1)?1:0;
      const t=side?(sw?[[11,27],[10,27],[9,26],[8,25],[7,24],[6,23],[6,22],[6,21],[7,20]]:
                         [[11,27],[10,28],[9,28],[8,28],[7,27],[6,27],[5,26],[4,25],[4,24]]):
             (sw?[[17,27],[18,26],[19,25],[20,24],[20,23],[21,22],[21,21],[20,20],[20,19]]:
                  [[17,27],[18,27],[19,26],[20,25],[21,24],[22,23],[22,22],[22,21],[21,20]]);
      tail(p,t);
      p.stamp(side?9:10,sit?22:21+bob,sit?catBodies.sit:catBodies[facing]);
      if(sit) {
        p.stamp(9,26,"..kft.....tfk.. .kfgt.....tgfk. kfgkt.....tkgfk kfggk.....kggfk .kjtk.....ktjk.");
        p.stamp(side?10:11,27,".ktk..ktk. ktgk..kgtk kjtkkkkttk");
        p.stamp(side?10:11,30,"kjtk..ktjk");
      } else {
        const f=[0,1,0,-1][frame];
        paw(p,11,26+bob,f<0?29:30,frame===2?1:0,false);
        paw(p,17,26+bob,f>0?28:frame===2?29:30,0,false);
      }
    }
    const hx=side?(sit?13:16):10,hy=16+bob+(sit&&!happy?1:0)-(happy?1:0);
    p.stamp(hx,hy,catHeads[facing]);
    if(back)return;
    const ex=side?[8]:[2,7];
    for (const x of ex) {
      if (happy||pose==="blink") {
        p.rect(hx+x,hy+5,2,1,"j");p.rect(hx+x,hy+6,2,1,"g");
      } else {
        p.rect(hx+x,hy+5,2,1,"j");p.dot(hx+x,hy+6,"o");p.dot(hx+x+1,hy+6,"b");
      }
    }
    p.dot(hx+(side?9:5),hy+7,"p");
    if(!side) {p.dot(hx+4,hy+8,"w");p.dot(hx+6,hy+8,"w");}
    if(happy) p.dot(hx+(side?7:3),hy+7,"t");
  }

  // Hand-drawn portrait masters, not enlarged overworld heads. A soft key light
  // on the brow, a warm reflected cheek and one stepped shadow plane sculpt the faces.
  function skinPlane(p,spans) {
    for (let row=0; row<spans.length; row++) {
      const [y,left,right]=spans[row], w=right-left+1;
      p.rect(left,y,w,1,"k"); p.rect(left+1,y,w-2,1,"d");
      if(w>5)p.rect(left+2,y,w-5,1,"s");
      if(w>8)p.rect(left+3,y,Math.max(2,Math.floor(w*.38)),1,"l");
    }
  }
  function bust(p,id,season) {
    const den=id==="denis", left=den?[10,8,6,4,3,1,1,0,0]:[11,9,7,5,4,3,2,2,1];
    const right=den?[22,23,25,27,28,30,30,31,31]:[21,22,24,26,27,28,29,30,30];
    for(let i=0;i<9;i++){
      const lo=left[i],hi=right[i],y=23+i;
      p.rect(lo,y,hi-lo+1,1,"k");p.rect(lo+1,y,hi-lo-1,1,"B");
      p.rect(lo+2,y,Math.max(1,hi-lo-6),1,"J");p.rect(lo+2,y,Math.max(1,6-Math.ceil(i/2)),1,"H");
    }
    p.stamp(11,21,".kddddddk. .kdsslsdk. kddsslsddk kdssllssdk .kdssssdkk ..kdddkk..");
    if (season==="winter" || (!den&&season==="autumn")) {
      p.stamp(8,24,"..ABH........HBA.. .BHJH........JJJBA BHJJBH......HJJJBA .BJJJBH....HJJJBA. ..BJJJBH..HJJBA... ...ABJBBHHJBAA.... .....AA.ZzA....... .......AZzA.......");
      p.stamp(1,28,"..HHHBB.. .BBBJJJB. JJHH.....");
      p.stamp(22,28,".BJJJHB. JHBBBBB. ...HHJJ.");
      if (!den) {p.stamp(13,25,"UWWU. VVVWU .VVVU ..VUU ..IUI");p.rect(16,30,1,2,"z");}
    } else if (season==="summer") {
      p.stamp(9,24,".BB........BB. JBJ........JJB .HBJ......JBH. ..HBJJ..JJBH.. ...HHBBBBHH... ......HH......");
      if (!den) {p.stamp(3,27,"..dssl. .dllsk. dsslsk. ssslsk. ssldsk.");p.stamp(24,27,".dssd. .lsssd .lsssd .ssssd .dsssd");}
    } else if (season==="spring"&&den) {
      p.stamp(9,24,"AAB........BAA ABJH......HJBA .AJJH....HJJBA ..ABJHHHHJBAA. ....BAABBA.... ......Az...... ......Az...... ......Az......");
    } else {
      p.stamp(8,24,"..AHB........BHA.. .AHJB........BJHA. BHJJBH......HBJJAB .BJJBJH....HJJBBA. ..ABJBJH..HBJBA... ....ABBJHHBJA..... ......ABzBA....... .......AzA........");
      if (!den) p.stamp(13,25,"VWWV.. VVWVU. .VVWVU .VVVVI ..WIVI ...I.I");
    }
  }
  const portraitHair = {
    denis:
      "........kkkkkkk...... ......kkhttutttkk.... ....kkhttuuuttuhtkk.. ...khttthuuttuthhttk. "+
      "..khttuutttuthhhttttk .khttutthhhhtthhthhtk .khtuthhhtthhthhhthhk kqhtthhttthhthhhqhthk "+
      "kqhthhthttqhqhhdsqhhk kqhqhhthhqd.qd...dhqk kqqhdqhhqd........dqk .kqh..qq...........qk "+
      ".kqd...............qk ..k................k.",
    dasha:
      ".........kkkkkk...... .......kkhttthhkk.... .....kkhttuuthhhhk... ....khtuutthhhttthk.. "+
      "...khttutthhqhhhtthk. ..khttuthhhqhhhhtthhk .khttutthhqqhttthhthk .khtutthhqddqhhttthhk "+
      "kqhttthhqd...dqhhtthk kqhtthhqd......dqhthk kqhthhqd........qhthk kqhtthd.........dqhhk "+
      "kqhthd...........dhqk kqhhqd............qqk kqthq.............qhk"
  };
  function portraitEyes(p,den) {
    if (den) {
      p.stamp(8,11,"..hhh. .hhht. .slll. .nbbn. .eobw. ..dd..");
      p.stamp(17,11,".hhh.. .thhh. .ssls. .nbbn. .eobw. ..dd..");
    } else {
      p.stamp(8,11,"..hhq. .qhh.. .slll. nnbbn. .eobw. ..rdd.");
      p.stamp(17,11,".qhh.. ..hhq. .ssls. .nbbnn .eobw. ..ddr.");
    }
  }
  function humanPortrait(g,id,season) {
    const den=id==="denis",p=pencil(g,palette(id,season));
    if(!den) {
      p.stamp(3,9,"...kqqhh.........hhhhkk. ..kqhhq.........qhhhthk. .kqhhhq.........qhhthhqk .kqhthq.........qhhhthqk kqhtthq.........qhhtthqk kqhtthq.........qhhtthqk "+
        "kqhhthq.........qhhhtthq kqhhtth.........qhhhtthq kqhhthq.........qhhtthqk kqhthhq.........qhhthhqk .qhtthq.........qhhtthqk .qhhtth.........qhhthhqk "+
        ".kqhthq.........qhhtthqk .kqhtth.........qhhhthqk ..kqhth.........qhtthqk. ..kqhhq.........qhhthqk. ..kqhqk.........qhthhqk. .kqhqk..........qhhqhk.. .kqhk...........qhqqk...");
    }
    bust(p,id,season);
    skinPlane(p,den?
      [[5,10,22],[6,8,24],[7,8,24],[8,7,25],[9,7,25],[10,7,25],[11,7,25],[12,7,25],[13,7,25],[14,7,25],[15,7,25],[16,8,25],[17,8,24],[18,8,24],[19,9,23],[20,10,23],[21,11,22],[22,12,21],[23,14,20]]:
      [[5,10,22],[6,8,24],[7,8,24],[8,7,25],[9,7,25],[10,7,25],[11,7,25],[12,7,25],[13,7,25],[14,7,25],[15,7,25],[16,8,25],[17,8,24],[18,9,24],[19,9,23],[20,10,22],[21,11,21],[22,13,20],[23,15,18]]);
    if(den) {
      p.stamp(5,13,"kd.. ksl. kdld .kd. ..k.");
      p.stamp(24,13,".dk .sk ddk dk. k..");
    }
    p.stamp(5,0,portraitHair[id]);
    if(!den&&season==="winter") {
      p.stamp(5,5,".....AABBBBBBBBBA... ...ABJJJHJHJHJJJBBA. ..ABJJHJJBJBJJJBBBA. .ABJBJJBBBAABBBBBBAA .AABBBBAAA.....AAAAA .AAA...............A");
    }
    portraitEyes(p,den);
    p.stamp(14,15,".sl. .sld .ssd .ddm");
    p.rect(9,17,3,1,"r");p.rect(20,17,2,1,"r");p.dot(13,16,"l");
    if(den) {
      // The steel arch and three alternating brackets stay readable at native size.
      p.dot(11,19,"m");p.dot(19,19,"m");
      p.rect(12,20,7,1,"v");p.rect(13,20,5,1,"c");
      p.dot(14,20,"z");p.dot(16,20,"z");p.dot(17,20,"w");
      p.rect(14,21,3,1,"v");p.rect(15,22,3,1,"s");
    } else {
      p.stamp(12,19,".m..m.. .vmmvm. ..vvv.. ...s...");
      p.stamp(4,17,".qhtq.. .qhtq.. .qhthq. .qhhtq. .qhtthq ..qhttq ..qhhth ..kqhth ...qhth ...kqhq ....qhk ....kk.");
      p.stamp(23,16,"qthq. qthq. qhhqk qthqk qhthk qthhq qtthq .qhtq .qhtq .qhhq .qhtq .kqhq ..qhk ..kk.");
      // Raised right hand over the collar. The diamond is attached to the gold band.
      p.stamp(4,23,"...dk... ..dlsd.. .dlsld.. .dsslsd. ..sslss. ..dsssd. ...dssd. ..BJdsk. .BJJJAk.");
      p.dot(7,26,"gold");p.dot(8,26,"gold");p.dot(7,25,"glint");
    }
  }
  function tabbyPortrait(g) {
    const p=pencil(g,catPalette);
    // Furred ears tilt slightly outwards; the dark M, cheek bars and pale muzzle
    // are the same markings as on the small cat, not a rescaled map tile.
    p.stamp(3,0,"kk....... kjk...... kjgk..... kppfk.... kpnpgk... kfnpfgk.. .fpgftfk. .kffgtgfk .kaggtgfk ..kffafk.");
    p.stamp(20,0,".......kk ......kjk .....kgjk ....kfppk ...kgpnpk ..kgffpfk .ktgfpgf. ktgggffk. .kgfgfak. ..kjfgk..");
    const rows=[[6,9,22],[7,7,24],[8,5,26],[9,4,27],[10,4,27],[11,3,28],[12,3,28],[13,3,28],
      [14,2,29],[15,2,29],[16,2,29],[17,3,28],[18,3,28],[19,3,28],[20,4,27],[21,4,27],
      [22,5,26],[23,6,25],[24,7,24],[25,8,23],[26,7,24],[27,6,25],[28,6,25],[29,5,26],[30,4,27],[31,4,27]];
    for (const [y,x,z] of rows) {
      const w=z-x+1;p.rect(x,y,w,1,"k");p.rect(x+1,y,w-2,1,"a");
      p.rect(x+2,y,w-5,1,"f");p.rect(x+3,y,Math.max(2,Math.floor(w*.49)),1,"g");
    }
    p.stamp(6,7,".affj....j....jffa. ..ajag..ajj..gaja.. ...jafg.aff.gfkf... ...aajgafgfgjaja... .gggafjfgfagjafgg.. ..tggajfgfjafggt... ...tuagfgfggut.....");
    p.stamp(5,13,"..jjjj.. .jfgggj. jtelboj. .aobogj. ..jaja.. ...gg...");
    p.stamp(19,13,"..jjjj.. .jgggfj. .jobletj .jgoboa. ..ajaj.. ..gg....");
    p.stamp(13,14,".ggf.. .ggfa. ..ggg. .tggtf .uttga");
    p.stamp(3,17,"jja..... .jjaf... a..jafg. .jjaag.. ..ajjt.. ...gg...");
    p.stamp(21,17,".....ajj ...fajj. .gfaj..a ..gaajj. ..tjja.. ...gg...");
    p.stamp(8,19,"..ttt.....ttt.. .tuuut...tuuut. tuwuuut.tuuwuut .tuwuuujtuuuwt. ..tuuujnjuuut.. ...gttwwuttg... ....atwwwga....");
    p.stamp(13,19,".jjjj. jnppnj .nppn. ..nj.. ..j...");
    p.stamp(10,26,".agttuutga.. ..gttwwtgg.. ..agtuwtg... ...gtttga... ...aagtg.... ....aag.....");
    p.rect(3,20,5,1,"u");p.rect(2,22,5,1,"t");p.rect(25,20,4,1,"u");p.rect(25,22,5,1,"t");
    p.dot(11,22,"a");p.dot(13,23,"f");p.dot(20,22,"a");p.dot(18,23,"f");
  }
  // Literal paths are also audited by the repository's case-sensitive Pages checker.
  const assets={
    denis:{
      winter:"media/sprites/characters/denis_winter_32.png", spring:"media/sprites/characters/denis_spring_32.png",
      summer:"media/sprites/characters/denis_summer_32.png", autumn:"media/sprites/characters/denis_autumn_32.png"
    },
    dasha:{
      winter:"media/sprites/characters/dasha_winter_32.png", spring:"media/sprites/characters/dasha_spring_32.png",
      summer:"media/sprites/characters/dasha_summer_32.png", autumn:"media/sprites/characters/dasha_autumn_32.png"
    },
    twix:"media/sprites/characters/twix_32.png", portraits:"media/sprites/characters/portraits_32.png"
  };
  const sourceURL=document.currentScript?.src || document.baseURI;
  const sheets=new Map(),cells=new Map();
  function sheet(file,columns,rows) {
    if(sheets.has(file))return sheets.get(file);
    const item={image:null,waiting:[]}; sheets.set(file,item);
    const img=new Image();
    const ready=()=>{
      if(item.image || img.naturalWidth!==32*columns || img.naturalHeight!==32*rows)return;
      item.image=img;
      for(const [g,col,row] of item.waiting) blit(g,img,col,row);
      item.waiting.length=0;
    };
    img.onload=()=>{
      if(typeof img.decode==="function") img.decode().then(ready,ready);
      else ready();
    };
    // A missing file leaves the original synchronous master intact (also on file://).
    img.onerror=()=>{item.waiting.length=0;item.failed=true;};
    img.src=new URL(file,sourceURL).href;
    return item;
  }
  function blit(g,img,col,row) {
    g.clearRect(0,0,32,32);
    g.drawImage(img,col*32,row*32,32,32,0,0,32,32);
  }
  function cell(file,cols,rows,col,row,paint) {
    const key=file+"/"+row+"/"+col;
    let c=cells.get(key);
    if(c)return c;
    let g; [c,g]=PixelKit.canvas(32,32); cells.set(key,c);
    const atlas=sheet(file,cols,rows);
    if(atlas.image) blit(g,atlas.image,col,row);
    else {paint(g);if(!atlas.failed)atlas.waiting.push([g,col,row]);}
    return c;
  }
  const humanPoses=["blink","smile"], catPoses=["blink","sit","tail","pet"];
  function tile(id,season="winter",dir="down",frame=0) {
    if(!ids.includes(id))throw Error("Unknown sprite: "+id);
    if(!seasons.includes(season))season="winter";
    if(!directions.includes(dir))dir="down";
    const kitty=id==="twix", poses=kitty?catPoses:humanPoses;
    const special=typeof frame==="string"?poses.indexOf(frame):-1;
    const base=special>=0?0:frame&3, col=special>=0?4+special:base;
    const file=kitty?assets.twix:assets[id][season];
    return cell(file,4+poses.length,4,col,directions.indexOf(dir),g=>{
      if(kitty)cat(g,dir,base,special>=0?poses[special]:"");
      else human(g,id,season,dir,base,special>=0?poses[special]:"");
    });
  }
  function portrait(id,season="winter") {
    if(!ids.includes(id))throw Error("Unknown sprite: "+id);
    if(!seasons.includes(season))season="winter";
    return cell(assets.portraits,4,3,seasons.indexOf(season),ids.indexOf(id),g=>{
      if(id==="twix")tabbyPortrait(g); else humanPortrait(g,id,season);
    });
  }
  const catRest=new WeakMap();
  const quiet=typeof matchMedia==="function" ? matchMedia("(prefers-reduced-motion: reduce)") : null;
  function showFrame(g,id,x,y,opts) {
    if(opts.pose)return opts.pose;
    if(id==="twix"&&opts.petted)return "pet";
    if(opts.blink)return "blink";
    const f=opts.frame??0;
    if(typeof f==="string")return f;
    if(quiet?.matches)return f;
    const t=Number.isFinite(opts.timeMs)?opts.timeMs:performance.now();
    if(id==="twix") {
      let rest=catRest.get(g);
      if(!rest) {rest={x,y,at:t};catRest.set(g,rest);}
      if(t<rest.at||opts.moving||f||Math.abs(x-rest.x)+Math.abs(y-rest.y)>.15)rest.at=t;
      rest.x=x;rest.y=y;
      // Trail supplies integer gait frames but not a moving flag at rest.
      if(t-rest.at>1700)return (t-rest.at)%2080<580?"tail":"sit";
    }
    const offset=id==="denis"?1160:id==="dasha"?2470:630;
    return !f&&(t+offset)%4310<105?"blink":f;
  }
  function draw(g,id,x,y,opts={}) {
    const s=opts.scale||1, dir=opts.direction||"down", pose=showFrame(g,id,x,y,opts);
    const art=tile(id,opts.season,dir,pose);
    g.save();
    g.translate(Math.round(x),Math.round(y));g.scale(s,s);
    g.imageSmoothingEnabled=false;
    PixelKit.shadow(g,0,0,id==="twix"?5:id==="denis"?7:6,id==="twix"?2:3);
    g.drawImage(art,-16,-31);
    if(id==="dasha"&&opts.ringGlow) {
      // Only brighten the ring itself: no unattached stars or flashing world pixels.
      const f=typeof pose==="number"?pose&3:0, profile=dir==="right"||dir==="left";
      const i=profile||dir==="up"?1:0, swing=(i===0?1:-1)*[0,1,0,-1][f];
      const px=(profile?13:i===0?10:20)+(profile?swing*2:swing<0?(i===0?1:-1):0)+1;
      const py=17+(f===2?-1:0)+7+(profile?0:-swing)-(f===2&&i===1?1:0)-1;
      g.fillStyle=shared.glint; g.fillRect((dir==="left"?31-px:px)-16,py-31,1,1);
    }
    g.restore();
  }
  window.Sprites={seasons,traits,tile,draw,portrait};
})();
