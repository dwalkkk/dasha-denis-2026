(() => {
  "use strict";
  const width=3840,height=2560,spawn={x:1024,y:1246};
  // Coordinates use feet, not sprite centres. Roads and landmark IDs stay data-driven.
  const landmarks=[
    ["yard","Снежный двор",900,1183,138,38,"ochre"],["garden","Зимний сквер",1425,730,66,23,"garden"],
    ["fitness","DDX Fitness",2010,1048,158,43,"blue"],["arcade","Дом с аркой",2670,750,142,36,"rose"],
    ["river","Набережная",3190,1325,98,27,"garden"],["square","Зимняя площадь",2140,1785,90,25,"square"],
    ["pavilion","Павильон",1170,1980,105,30,"blue"]
  ].map(([id,label,x,y,w,d,style])=>({id,label,x,y,w,d,style,kind:"landmark",actionX:x,actionY:y+21}));
  const points=[[1050,1239],[1400,763],[1770,745],[1975,1110],[2550,760],[2760,1070],[3160,1365],[2790,1710],[2390,1880],[2100,1820],[1460,1870],[1130,2015]];
  const chests=points.map(([x,y],i)=>({id:"chest-"+(i+1),chapter:i+1,x,y,w:20,d:9,kind:"chest",actionX:x,actionY:y+3}));
  const roadsX=[1050,1880,2780], roadsY=[750,1240,1880];
  const plazas=[{x:1020,y:1210,w:360,h:195},{x:2070,y:1815,w:390,h:212},{x:1440,y:750,w:205,h:120}];
  const decorations=[];let uid=0;
  function deco(kind,x,y,v){decorations.push({id:"d"+(++uid),kind,x,y,v,w:kind==="fir"?32:18,d:4});}
  const joinRect=(a,x,y)=>Math.abs(x-a.x)<=a.w/2&&Math.abs(y-a.y)<=a.h/2;
  function byRoad(x,y,margin=0){return roadsX.some(v=>Math.abs(x-v)<33+margin)||roadsY.some(v=>Math.abs(y-v)<31+margin);}
  const hash=PixelKit.hash;
  for(let ix=1;ix<38;ix++)for(let iy=1;iy<25;iy++){const a=hash(ix,iy,7);if(a<.40)continue;const x=ix*99+Math.floor(hash(ix,iy,8)*47),y=iy*101+Math.floor(hash(ix,iy,9)*35);if(byRoad(x,y,35)||plazas.some(p=>joinRect(p,x,y))||landmarks.some(o=>Math.abs(x-o.x)<o.w/2+45&&Math.abs(y-o.y)<100)||chests.some(o=>Math.hypot(x-o.x,y-o.y)<65))continue;deco("fir",x,y,29+Math.floor(24*a));}
  for(const x of [853,984,1122,1210])deco("lamp",x,1193);deco("bench",949,1207);deco("fir",852,1136,41);deco("fir",1199,1189,47);deco("fir",862,1324,37);deco("bench",1174,1193);
  for(const x of [1990,2130,2230])deco("lamp",x,1835);
  for(const x of [1350,1490])deco("bench",x,774);
  const props=[...landmarks,...decorations,...chests];
  const blocks=landmarks.map(o=>({x:o.x-o.w/2,y:o.y-o.d,w:o.w,h:o.d})).concat(decorations.map(o=>({x:o.x-(o.kind==="bench"?12:3),y:o.y-2,w:o.kind==="bench"?24:6,h:4})));
  const chunks=new Map(),C=256;
  function chunk(ix,iy){
    const key=ix+":"+iy;if(chunks.has(key)){const hit=chunks.get(key);chunks.delete(key);chunks.set(key,hit);return hit;}
    const [c,g]=PixelKit.canvas(C,C);const ox=ix*C,oy=iy*C;g.fillStyle="#c8dce2";g.fillRect(0,0,C,C);
    g.translate(-ox,-oy);const p=PixelKit.makePx(g,0,0);
    for(let tx=Math.floor(ox/24)-1;tx<=Math.floor((ox+C)/24);tx++)for(let ty=Math.floor(oy/22)-1;ty<=Math.floor((oy+C)/22);ty++){const q=hash(tx,ty,21),x=tx*24+Math.floor(q*13),y=ty*22+Math.floor(hash(tx,ty,33)*15);p(x,y,2+Math.floor(q*11),1,q>.65?"#e6f0ee":"#b9d1da");if(q>.75){p(x+4,y-1,12,1,"#dbe9e8");}if(q<.09){p(x+5,y+2,1,1,"#93b7c5");p(x+7,y+1,2,1,"#acc6cd");}}
    for(const a of plazas){p(a.x-a.w/2,a.y-a.h/2,a.w,a.h,"#b5cad2");p(a.x-a.w/2+3,a.y-a.h/2+3,a.w-6,a.h-6,"#c0d2d7");for(let y=a.y-a.h/2+8;y<a.y+a.h/2-3;y+=12){p(a.x-a.w/2+4,y,a.w-8,1,"#b9cdd2");for(let x=a.x-a.w/2+8+(Math.floor(y/12)%2)*10;x<a.x+a.w/2-6;x+=24)p(x,y,1,11,"#bccfd4");}}
    for(const x of roadsX){p(x-34,oy,68,C,"#aec6cf");p(x-32,oy,64,C,"#d8e6e6");p(x-27,oy,54,C,"#ccdcdf");}
    for(const y of roadsY){p(ox,y-32,C,64,"#b2c9d1");p(ox,y-30,C,60,"#dbe7e6");p(ox,y-26,C,52,"#cfdee0");}
    for(const x of roadsX)for(const y of roadsY){p(x-31,y-32,62,64,"#cfdee0");}
    for(let tx=Math.floor(ox/19)-1;tx<=Math.floor((ox+C)/19);tx++)for(let ty=Math.floor(oy/20)-1;ty<=Math.floor((oy+C)/20);ty++){const a=hash(tx,ty,61),x=tx*19+Math.round(a*13),y=ty*20+Math.floor(hash(tx,ty,88)*12);if(byRoad(x,y,-4)){p(x,y,2+Math.floor(a*7),1,a>.45?"#c3d6da":"#e6edeb");}}
    g.setTransform(1,0,0,1,0,0);if(chunks.size>=48)chunks.delete(chunks.keys().next().value);chunks.set(key,c);return c;
  }
  function drawGround(g,cam,vw,vh){for(let y=Math.floor(cam.y/C);y<=Math.floor((cam.y+vh)/C);y++)for(let x=Math.floor(cam.x/C);x<=Math.floor((cam.x+vw)/C);x++)g.drawImage(chunk(x,y),x*C,y*C);}
  function building(g,o){const p=PixelKit.makePx(g,o.x,o.y);const half=Math.round(o.w/2);
    if(o.style==="square"){PixelKit.shadow(g,o.x,o.y,half,6);p(-half,-7,o.w,7,"#7f959e");p(-half+2,-9,o.w-4,4,"#e5ece6");p(-12,-19,24,12,"#8c9fa6");p(-9,-35,18,18,"#688894");p(-15,-39,30,6,"#e6ece2");PixelKit.fir(g,o.x,o.y-36,53);return;}
    if(o.style==="garden"){PixelKit.shadow(g,o.x,o.y,half,5);p(-half,-4,o.w,4,"#7f9096");p(-half,-6,o.w,3,"#dfe8df");for(const x of [-half+5,-1,half-8]){p(x,-31,4,26,"#79645b");p(x+1,-30,1,24,"#b18d73");}p(-half,-34,o.w,5,"#5e7281");p(-half+4,-37,o.w-8,4,"#d8e7e5");p(-half+11,-39,o.w-22,3,"#eef1e6");p(-half+7,-14,o.w-14,2,"#957a69");return;}
    const palette=o.style==="blue"?["#648397","#526d80","#49677a"]:o.style==="rose"?["#b7877b","#986f69","#8d6970"]:["#c69c7d","#ab806c","#9c7772"];const h=o.style==="blue"?51:63;
    PixelKit.shadow(g,o.x,o.y,half,7);p(-half,-h,o.w,h,palette[1]);p(-half+2,-h+3,o.w-15,h-5,palette[0]);p(half-12,-h+5,12,h-5,palette[2]);p(-half,-6,o.w,6,"#79868a");p(-half+1,-6,o.w-13,1,"#b7bcb3");
    for(let row=0;row<2;row++)for(let x=-half+9;x<half-17;x+=21){if(row===1&&Math.abs(x)<18)continue;const y=-h+13+row*20;p(x-2,y-2,14,14,palette[1]);p(x,y,10,10,"#566977");p(x+1,y+1,8,7,(Math.floor(x/21)+row)%3?"#f1c891":"#b9d2d0");p(x+4,y,1,9,"#73838a");p(x,y+5,10,1,"#8a8c85");p(x-2,y+9,14,2,"#dee5d9");}
    p(-9,-22,16,21,"#576678");p(-7,-20,12,19,"#71695e");p(-5,-19,8,8,"#ecc18a");p(3,-9,2,1,"#e9c88d");p(-12,-25,23,3,"#6e777c");p(-13,-26,24,2,"#eaf0e5");p(-13,-2,25,3,"#a8b8ba");
    p(-half-3,-h-4,o.w+6,7,"#536b7d");p(-half,-h-10,o.w,8,"#879faa");p(-half+4,-h-12,o.w-9,6,"#e3ece6");p(-half-2,-h-5,o.w+4,3,"#f1f1e6");p(half-25,-h-21,8,10,"#a88779");p(half-27,-h-22,12,3,"#e3ebe5");
  }
  function drawChest(g,o,progress,t){const p=PixelKit.makePx(g,o.x,o.y);const done=o.chapter<=progress,active=o.chapter===progress+1;PixelKit.shadow(g,o.x,o.y,11,3);p(-10,-9,20,10,"#545b5e");p(-9,-12,18,5,done?"#7c978d":"#a57859");p(-8,-11,16,2,"#ede2c2");p(-9,-7,18,6,done?"#82a099":"#b18460");p(-7,-6,2,5,"#766258");p(5,-6,2,5,"#766258");p(-1,-8,3,4,active?"#ffd386":"#d4c290");if(active){const y=-18+(Math.sin(t*2.7)>0?1:0);p(0,y-2,1,5,"#bd7f53");p(-2,y,5,1,"#bd7f53");p(0,y,1,1,"#fff4c0");}}
  function drawObject(g,o,progress,t){if(o.kind==="landmark")return building(g,o);if(o.kind==="chest")return drawChest(g,o,progress,t);if(o.kind==="fir"){PixelKit.shadow(g,o.x,o.y,10,3);return PixelKit.fir(g,o.x,o.y,o.v);}if(o.kind==="lamp"){PixelKit.shadow(g,o.x,o.y,5,2);return PixelKit.lamp(g,o.x,o.y);}const p=PixelKit.makePx(g,o.x,o.y);PixelKit.shadow(g,o.x,o.y,13,3);p(-12,-3,3,4,"#526472");p(9,-3,3,4,"#526472");p(-14,-6,28,4,"#886b58");p(-13,-7,26,2,"#d9e3dc");p(-12,-14,2,9,"#69747b");p(10,-14,2,9,"#69747b");p(-13,-13,26,5,"#ad8b70");p(-13,-14,26,2,"#e6ece2");}
  function visible(cam,w,h){return props.filter(o=>o.x+(o.w||40)>cam.x-8&&o.x-(o.w||40)<cam.x+w+8&&o.y>=cam.y-16&&o.y-100<cam.y+h);}
  function nearest(x,y){let best=null,dist=39;for(const o of [...chests,...landmarks]){const n=Math.hypot(x-o.actionX,y-o.actionY);if(n<dist){dist=n;best=o;}}return best;}
  function surfaceAt(x,y){return plazas.some(p=>joinRect(p,x,y))&&!byRoad(x,y)?"stone":"snow";}
  window.PermMap={width,height,spawn,landmarks,chests,blocks,drawGround,drawObject,visible,nearest,surfaceAt,seasonAt:()=>"winter"};
})();