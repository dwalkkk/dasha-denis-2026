(() => {
  "use strict";
  // A foot-anchored city in world units. The atlas and terrain are painted at
  // half resolution; only the final blit scales to the engine's world grid.
  const width = 3840, height = 2560, U = 2, CH = 256, N = CH / U;
  const spawn = {x: 372, y: 642}, hash = PixelKit.hash;
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const rect = (x,y,w,h) => ({x,y,w,h});
  const inside = (a,x,y) => x >= a.x && x < a.x+a.w && y >= a.y && y < a.y+a.h;
  const intersect = (a,b) => a.x < b.x+b.w && b.x < a.x+a.w && a.y < b.y+b.h && b.y < a.y+a.h;
  const pad = (a,n) => rect(a.x-n,a.y-n,a.w+2*n,a.h+2*n);
  const props = [], blocks = [], plates = [], paths = [], lanes = [], crossings = [];
  let serial = 0;
  // x/y denote the drawn feet; site is the design centre, action is the door.
  // Rectangles mark the solid ground plan, not upper floors or overhanging snow.
  const plans = [
    ["yard","Дом и двор","home",460,440,460,578,460,620,358,58],
    ["pavilion","Магнит","market",480,1220,480,1328,480,1370,376,54],
    ["garden","Пекарня «Чудо»","bakery",1960,460,1960,578,1960,620,362,54],
    ["arcade","Арена 24/7","club",2120,1240,2120,1368,2120,1410,370,52],
    ["square","10studio","studio",620,2020,620,2138,620,2180,348,64],
    ["fitness","DDX Fitness","tsum",3220,1200,3220,1348,3220,1390,474,64],
    ["river","Стадион «Звезда»","gate",3080,2060,2740,2038,2740,2080,136,50]
  ];
  const landmarks = plans.map(([id,label,art,sx,sy,x,y,actionX,actionY,w,d]) => {
    const o={id,label,art,site:{x:sx,y:sy},kind:"landmark",x,y,actionX,actionY,w,d};
    props.push(o); const base = rect(x-w/2,y-d,w,d); blocks.push(base); return o;
  });
  const chestSites = [[354,630],[700,1024],[356,1400],[532,2204],[1390,2030],[1314,1480],
    [1850,640],[1990,1440],[2800,2140],[3100,1438],[3450,646],[3280,608]];
  const chests = chestSites.map(([x,y],i) => {
    const o={id:"chest-"+(i+1),chapter:i+1,kind:"chest",art:"chest",v:i,x,y,w:28,d:10,actionX:x,actionY:y+16};
    props.push(o); blocks.push(rect(x-14,y-10,28,10)); return o;
  });
  function prop(art,x,y,v=0,w=0,d=0) {
    const o={id:"perm-"+(++serial),kind:art,art,x,y,v,w,d};
    props.push(o);if(w&&d)blocks.push(rect(x-w/2,y-d,w,d));return o;
  }
  // Existing CrispText pass recognises landmark-shaped anchors. These facade
  // captions have no sprite, collider, action or entry in the landmark registry.
  function sign(label,x,y,w=4){props.push({id:"sign-"+(++serial),kind:"landmark",art:"sign",label,x,y,w});}
  function polyline(out,coords,r) {
    for(let i=1;i<coords.length;i++){const [x0,y0]=coords[i-1],[x1,y1]=coords[i];
      const dx=x1-x0,dy=y1-y0,len=Math.hypot(dx,dy);
      out.push({x0,y0,dx,dy,len,ux:dx/len,uy:dy/len,r,
        bounds:pad(rect(Math.min(x0,x1),Math.min(y0,y1),Math.abs(dx),Math.abs(dy)),r+80)});
    }
  }
  polyline(lanes,[[-150,812],[724,812],[1120,846],[2272,846],[2632,792],[3970,792]],55);
  polyline(lanes,[[-150,1578],[812,1578],[1184,1612],[2296,1612],[2640,1570],[3970,1570]],59);
  polyline(lanes,[[-150,2370],[770,2370],[1190,2326],[3970,2326]],49);
  polyline(lanes,[[908,-140],[908,740],[970,952],[970,1550],[914,1778],[914,2690]],47);
  polyline(lanes,[[2488,-150],[2488,750],[2550,938],[2550,1580],[2496,1730],[2496,2690]],50);
  polyline(lanes,[[3712,-150],[3712,900],[3652,1080],[3652,1570]],39);
  const walk=(coords,r=62)=>polyline(paths,coords,r);
  walk([[40,682],[460,656],[790,692],[908,732]]);
  walk([[490,590],[490,816]]);walk([[1850,658],[2260,658],[2488,724]]);
  walk([[1960,614],[1960,846]]);walk([[3100,480],[2760,480],[2488,580]]);
  walk([[3280,470],[3280,792]]);walk([[3490,510],[3712,570]]);
  walk([[40,1400],[466,1400],[750,1458],[970,1488]]);
  walk([[480,1354],[480,1578]]);walk([[700,820],[700,1030],[550,1160],[480,1370]],55);
  walk([[970,1310],[1190,1310],[1380,1380],[1590,1380],[1780,1438],[2050,1438],[2322,1478],[2550,1494]]);
  walk([[1320,1110],[1320,1470],[1350,1600]]);
  walk([[1410,836],[1400,999],[1320,1134]],53);
  walk([[2120,1380],[2120,1610]]);walk([[2860,1440],[3200,1430],[3470,1430],[3652,1510]]);
  walk([[3220,1390],[3220,1570]]);walk([[2920,782],[2920,1020],[2784,1220],[2790,1410],[2860,1440]],53);
  walk([[25,2188],[400,2192],[680,2210],[886,2252],[1020,2242]]);
  walk([[620,2150],[620,2370]]);walk([[1030,2240],[1200,2190],[1390,2030],[1650,1930],[1832,1810],[2090,1734],[2280,1608]],64);
  walk([[2540,2080],[2750,2080],[2800,2152],[3100,2200],[3500,2180],[3730,2030]],64);
  walk([[3180,2200],[3180,2326]]);
  function plate(shape,material,x,y,w,h,pattern="paver"){plates.push({shape,material,pattern,...rect(x,y,w,h)});}
  plate("rect","stone",162,554,606,164);plate("rect","stone",1644,548,644,154);
  plate("rect","stone",236,1296,518,164);plate("rect","stone",1876,1330,520,172);
  plate("rect","stone",378,2100,500,174);plate("rect","stone",2920,1300,622,202);
  plate("rect","stone",2644,2020,292,190);plate("ellipse","stone",1040,1170,560,374,"rosette");
  plate("ellipse","stone",3000,296,560,396,"star");plate("ellipse","ice",1660,1970,510,252,"ice");
  plate("rect","wood",1242,1988,294,100);plate("rect","wood",1724,2080,356,80);
  // Low snow beds break the stone expanses into distinct, walkable islands.
  for(const [x,y,w,h] of [[167,555,150,56],[660,535,115,55],[624,1328,116,54],
      [1688,574,110,43],[388,2108,103,54],[3410,1330,112,59],[1112,1200,168,77],
      [1264,1305,112,51],[1162,1350,108,52],[1384,1368,90,42],[1438,1435,112,54],
      [3040,418,126,69],[3408,412,112,68],[3228,367,104,48],[3330,603,136,54]])
    plate("ellipse","snow",x,y,w,h,"bed");
  const cross=(x,y,dir,r)=>crossings.push({x,y,dir,r});
  for(const [x,y] of [[490,812],[1320,846],[1960,846],[3280,792],[480,1578],[1320,1612],[2120,1612],[3220,1570],[620,2370],[3180,2326]])cross(x,y,"h",61);
  for(const [x,y] of [[908,660],[970,1360],[914,2180],[2488,520],[2550,1450],[2496,2080]])cross(x,y,"v",54);
  function nearLine(a,x,y){const t=clamp((x-a.x0)*a.ux+(y-a.y0)*a.uy,0,a.len);
    const dx=x-a.x0-t*a.ux,dy=y-a.y0-t*a.uy;return dx*dx+dy*dy;}
  function plateContains(p,x,y){if(!inside(p,x,y))return false;
    return p.shape!=="ellipse" || ((x-p.x)*2/p.w-1)**2+((y-p.y)*2/p.h-1)**2<1;}
  function local(list,a){return list.filter(s=>intersect(s.bounds||s,a));}
  function groundKind(x,y,ls=lanes,ps=plates,ts=paths){
    let kerb=false;for(const a of ls){const d=nearLine(a,x,y);if(d<a.r*a.r)return "road";if(d<(a.r+60)**2)kerb=true;}
    for(let i=ps.length-1;i>=0;i--)if(plateContains(ps[i],x,y))return ps[i].material;
    if(kerb)return "stone";for(const a of ts)if(nearLine(a,x,y)<a.r*a.r)return "stone";return "snow";
  }
  const surfaceAt=(x,y)=>{const k=groundKind(x,y);return k==="ice"?"snow":k;};
  // Colour ramps stay low-contrast on walking surfaces; high values are reserved for lit windows,
  // snow caps and interaction props. The same geometry drives both the painter and footstep lookup.
  const rgb = s => {const n=parseInt(s.slice(1),16);return (0xff000000|((n&255)<<16)|(n&0xff00)|(n>>>16))>>>0;};
  const colours = Object.fromEntries(Object.entries({
    snow:"#d7e5ef",soft:"#dfebf2",cool:"#cfdfee",lip:"#ebf1f1",trace:"#bad0df",deep:"#abc4d5",
    road:"#71859a",rut:"#788c9c",rutf:"#81949f",edge:"#9babb5",paint:"#ebd9b6",kerb:"#b4c7cf",kerbhi:"#edf0e9",
    stone:"#bfced4",stone2:"#c8d6d8",stone3:"#b8cbd3",joint:"#b6c8ce",seam:"#acbec6",seamhi:"#dde5e2",
    rose:"#c9b9b6",rosetw:"#e6d3b9",wood:"#a67f67",wood2:"#b99071",woodline:"#705f5c",
    woodlight:"#d0ab88",ice:"#b8d7e4",ice2:"#c9e2e8",frost:"#e4f0ef"
  }).map(([k,v])=>[k,rgb(v)]));
  const CC=colours, chunks=new Map(), flip=n=>n&1;
  function groundChunk(cx,cy){
    const key=cx+":"+cy;if(chunks.has(key)){const c=chunks.get(key);chunks.delete(key);chunks.set(key,c);return c;}
    const X=cx*CH,Y=cy*CH,region=rect(X,Y,CH,CH),ls=local(lanes,region),ps=local(plates,region),ts=local(paths,region);
    const cs=crossings.filter(c=>Math.abs(X+CH/2-c.x)<CH/2+84&&Math.abs(Y+CH/2-c.y)<CH/2+84);
    const [canvas,g]=PixelKit.canvas(N,N),image=g.createImageData(N,N),pix=new Uint32Array(image.data.buffer);
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){
      const ax=cx*N+i,ay=cy*N+j,x=ax*2+1,y=ay*2+1,noise=hash(ax,ay,77);
      let road=null,band=999,other=0,which=null,trail=false;for(const a of ls){const d=Math.sqrt(nearLine(a,x,y))-a.r;
        if(d<9)other++;if(d<band){road=a;band=d;}}
      let col;
      if(band<0){
        const dist=band+road.r,along=(x-road.x0)*road.ux+(y-road.y0)*road.uy;
        col=CC.road;if((dist>11&&dist<16)||(dist>34&&dist<40))col=CC.rut;
        if(band>-8&&noise>.25)col=CC.edge;else if(noise>.978)col=CC.rutf;
        if(other===1&&dist<1.6&&((Math.floor(along)+4096)%94)<39)col=CC.paint;
        for(const c of cs){const v=c.dir==="h"?x-c.x:y-c.y,z=c.dir==="h"?y-c.y:x-c.x;
          if(Math.abs(v)<32&&Math.abs(z)<c.r-4&&((Math.floor(v)+96)%14)<7)col=CC.kerbhi;}
      } else {
        for(let n=ps.length-1;n>=0;n--)if(plateContains(ps[n],x,y)){which=ps[n];break;}
        if(!which&&band>=60){for(const a of ts)if(nearLine(a,x,y)<a.r*a.r){trail=true;break;}}
        if(which?.material==="wood"){
          const row=Math.floor(ay/5),s=(ax+(row%3)*16)%51;
          col=(ay%5===0||s===0)?CC.woodline:ay%5===1?CC.woodlight:(row%3?CC.wood:CC.wood2);
          if(noise>.965&&ay%5===2)col=CC.woodlight;
        }else if(which?.material==="ice"){
          col=flip(Math.floor((ax+ay*2)/31))?CC.ice:CC.ice2;
          if((ax-2*ay+4096)%139<2&&flip(Math.floor(ay/9)))col=CC.frost;
        }else if(which?.material==="snow"){
          const dx=(x-which.x-which.w/2)/(which.w/2),dy=(y-which.y-which.h/2)/(which.h/2),rr=dx*dx+dy*dy;
          col=rr>.88?(dy>0?CC.deep:CC.lip):rr>.62&&dy>0?CC.cool:noise>.97?CC.lip:CC.soft;
        }else if(which||trail||band<60){
          const row=Math.floor(ay/6),ix=ax+flip(row)*7,slab=hash(Math.floor(ix/14),row,61);
          col=slab<.27?CC.stone2:slab>.78?CC.stone3:CC.stone;
          if(ay%6===0||ix%14===0)col=CC.joint;
          if(band<3)col=CC.kerb;else if(band<6)col=CC.kerbhi;
          if(which&&(which.pattern==="rosette"||which.pattern==="star")){
            const dx=(x-which.x-which.w/2)/(which.w/2),dy=(y-which.y-which.h/2)/(which.h/2),r=dx*dx+dy*dy;
            if((r>.88&&r<.94)||(r>.49&&r<.515))col=CC.rose;
            if((r>.94&&r<.975)||(r>.815&&r<.846))col=CC.seamhi;
            if(which.pattern==="star"&&r<.36&&(Math.abs(dx)<.013||Math.abs(dy)<.019||Math.abs(dx+dy)<.031||Math.abs(dx-dy)<.031))col=CC.rosetw;
          }
          if(!which&&band>55&&band<60&&!trail&&noise>.38)col=CC.cool;
        }else{
          const drift=Math.sin((ax+ay*.72)*.045)+.68*Math.sin(ay*.083+ax*.02)+.52*Math.sin((ax-ay*2)*.027);
          col=drift>1.17?CC.soft:drift<-1.12?CC.cool:CC.snow;
          if(drift>1.76&&(ay+Math.floor(ax/8))%7===0)col=CC.lip;
        }
      }
      pix[j*N+i]=col;
    }
    g.putImageData(image,0,0);
    // Wind-scoured snow ridges, small stubble and paired prints, on snow only.
    for(let bx=Math.floor((X-34)/40);bx<=Math.floor((X+CH)/40);bx++)for(let by=Math.floor((Y-22)/38);by<=Math.floor((Y+CH)/38);by++){
      const h=hash(bx,by,18),x=bx*40+2*Math.floor(h*12),y=by*38+2*Math.floor(hash(bx,by,19)*12);
      if(groundKind(x+8,y,ls,ps,ts)!=="snow")continue;
      const xx=(x-X)/2,yy=(y-Y)/2,n=3+Math.floor(h*7);
      g.fillStyle="#c4d7e5";g.fillRect(xx+2,yy+1,n-1,1);g.fillStyle="#ebf2f1";g.fillRect(xx,yy,n,1);
      if(h>.86){g.fillStyle="#a5bdc8";g.fillRect(xx+5,yy-2,1,2);g.fillRect(xx+7,yy-1,2,1);}
      if(h<.13){g.fillStyle="#aec7d5";g.fillRect(xx+2,yy+6,2,1);g.fillRect(xx+5,yy+4,2,1);}
    }
    if(chunks.size>=56)chunks.delete(chunks.keys().next().value);chunks.set(key,canvas);return canvas;
  }
  function drawGround(g,cam,w,h){
    g.imageSmoothingEnabled=false;
    for(let y=Math.floor(cam.y/CH);y<=Math.floor((cam.y+h-1)/CH);y++)for(let x=Math.floor(cam.x/CH);x<=Math.floor((cam.x+w-1)/CH);x++)
      g.drawImage(groundChunk(x,y),x*CH,y*CH,CH,CH);
  }

  // Rectangle/scanline rasterizer: no browser-dependent path antialiasing.
  const K={ink:"#34455b",dark:"#42576a",blue:"#61788f",dust:"#899bae",rim:"#b6c7d0",snow:"#e7eef0",light:"#fff3da",
    ice:"#c9dfeb",fir:"#30586a",pine:"#43777a",sage:"#76a4a0",wood:"#946d59",bark:"#644f50",gold:"#ecaf66",
    amber:"#ffd692",fire:"#ffecc0",brick:"#b28278",ruby:"#ac5160",night:"#3b4358",glass:"#698da4",
    violet:"#7f668d",deep:"#303d50",shade:"rgba(64,84,126,.23)",contact:"rgba(65,75,97,.34)"};
  function painter(g,ox,oy){
    function r(x,y,w,h,c){x=Math.round(x);y=Math.round(y);w=Math.round(w);h=Math.round(h);if(w<1||h<1)return;g.fillStyle=K[c]||c;g.fillRect(ox+x,oy+y,w,h);}
    function line(x,y,ex,ey,c,s=1){
      x=Math.round(x);y=Math.round(y);ex=Math.round(ex);ey=Math.round(ey);
      const dx=Math.abs(ex-x),dy=-Math.abs(ey-y),sx=x<ex?1:-1,sy=y<ey?1:-1;let err=dx+dy;
      for(;;){r(x,y,s,s,c);if(x===ex&&y===ey)break;const e=2*err;if(e>=dy){err+=dy;x+=sx;}if(e<=dx){err+=dx;y+=sy;}}
    }
    function poly(points,c){
      const ys=points.map(a=>a[1]);for(let y=Math.floor(Math.min(...ys));y<Math.ceil(Math.max(...ys));y++){
        const s=y+.5,hits=[];let a=points.at(-1);for(const b of points){
          if((a[1]>s)!==(b[1]>s))hits.push(a[0]+(s-a[1])*(b[0]-a[0])/(b[1]-a[1]));a=b;
        }hits.sort((u,v)=>u-v);for(let n=0;n<hits.length;n+=2){const l=Math.ceil(hits[n]-.5),rr=Math.ceil(hits[n+1]-.5);r(l,y,rr-l,1,c);}
      }
    }
    function oval(x,y,rx,ry,c){for(let j=-ry;j<=ry;j++){const h=Math.floor(rx*Math.sqrt(Math.max(0,1-j*j/(ry*ry+.32))));r(x-h,y+j,2*h+1,1,c);}}
    return {r,line,poly,oval};
  }
  function cast(p,l,rr,deep=8){
    p.poly([[l,0],[rr,0],[rr+deep*2,deep],[l+deep,deep]],"shade");
    p.r(l,0,rr-l,2,"contact");
  }
  function shadow(p,rx,ry){p.oval(Math.round(rx*.3),2,rx,ry,"shade");p.r(-Math.ceil(rx*.42),-1,Math.ceil(rx*.86),2,"contact");}
  function roof(p,l,rr,y,rise,wall="blue"){
    const {r,poly,line}=p;
    poly([[l-3,y],[l+6,y-rise],[rr-6,y-rise],[rr+3,y],[rr+3,y+3],[l-3,y+3]],"dark");
    poly([[l-2,y],[l+7,y-rise],[rr-7,y-rise],[rr+1,y],[rr,y+1],[l-2,y+1]],wall);
    poly([[l,y-2],[l+7,y-rise],[rr-7,y-rise],[rr-2,y-3],[rr-19,y-4],[rr-27,y-2],[rr-45,y-3],[l+18,y-2]],"ice");
    line(l+7,y-rise,rr-8,y-rise,"snow");r(l-2,y-1,rr-l+4,2,"snow");r(l+2,y+1,9,1,"rim");r(rr-19,y+1,10,1,"ice");
  }
  function mass(p,l,rr,top,face,side,depth=8){
    const {r,poly}=p;cast(p,l,rr);r(l,top,rr-l,-top,face);
    poly([[rr-depth,top],[rr,top-5],[rr,-5],[rr-depth,0]],side);
    r(l,-3,rr-l-depth,3,"dark");r(l,-4,rr-l-depth,1,"rim");
  }
  function pane(p,x,y,w,h,on=false,frame="ink"){
    const {r,line}=p;r(x-1,y-1,w+2,h+2,frame);r(x,y,w,h,on?"#d99861":"#577589");
    r(x+1,y+1,w-2,h-2,on?"amber":"#7f9baa");r(x+1,y+1,w-2,2,on?"#ebbd7a":"#a5bac6");
    if(w>7){line(x+2,y+h-4,x+w-5,y+2,on?"#efb875":"#91aebc");r(x+Math.floor(w/2),y,1,h,frame);}
    r(x-1,y+h,w+2,2,"ice");
  }
  function brickwork(p,l,rr,y,bot,step,c1,c2){
    for(let b=y;b<bot;b+=4)for(let a=l+(flip(Math.floor((b-y)/4))*4);a<rr-4;a+=step){
      const h=hash(a,b,13);if(h>.47)p.r(a,b,Math.min(rr-a,3+Math.floor(h*4)),1,h>.8?c2:c1);}
  }
  function stair(p,x,y,w){const {r}=p;for(let i=0;i<4;i++){r(x-i,y+2*i,w+2*i,2,i%2?"#98a9af":"#afbbc1");r(x-i,y+i*2,w+2*i,1,i%2?"#c3d0d4":"#e7e9e3");}}
  function door(p,x,y,w,h,warm=true){const {r}=p;
    r(x-2,y-2,w+4,h+2,"dark");r(x-1,y-1,w+2,h+1,"rim");r(x,y,w,h,"ink");r(x+2,y+2,w-4,h-6,warm?"#ae8b74":"#648392");
    r(x+3,y+3,w-6,Math.floor(h/2),warm?"#efc18d":"#8ca9b4");r(x+w-4,y+h-8,1,5,"light");r(x,y+h-1,w,1,"dust");
  }
  function icicles(p,l,rr,y,seed){for(let x=l;x<rr;x+=7){const h=hash(x,seed,134);if(h>.52)p.r(x,y,1,1+Math.floor(h*3),"ice");}}
  function home(p){
    const {r,line,poly}=p;mass(p,-90,89,-83,"#b8a99d","#8f898a",9);
    brickwork(p,-88,78,-82,-3,9,"#afa098","#cab6a1");
    for(const x of [-88,-25,45]){r(x,-83,2,78,"#a39590");r(x+1,-83,1,77,"#d1bcaa");}
    for(let j=0;j<4;j++)for(const [i,x] of [-78,-56,-35,-12,10,33,56].entries()){
      if(j===3&&x>=-12&&x<28)continue;const y=-77+j*19;
      pane(p,x,y,10,12,hash(i,j,7)>.49,"#6e777c");r(x-2,y+12,14,2,"snow");
      if((i===1||i===5)&&j<3){r(x-3,y-2,16,2,"snow");r(x-3,y+6,16,6,j%2?"#8e9ba1":"#a5b1ae");
        r(x-3,y+6,16,1,"dark");for(let k=0;k<6;k++)r(x-2+k*2,y+7,1,4,"#cad3ce");r(x-3,y+12,16,2,"blue");}
    }
    roof(p,-90,89,-85,8);r(-60,-102,6,9,"#9c887e");r(-61,-103,8,2,"snow");
    line(35,-107,35,-93,"ink");line(30,-105,41,-105,"blue");line(32,-103,38,-103,"blue");
    r(72,-82,2,77,"#819398");r(73,-82,1,76,"#d1d6c9");
    door(p,-5,-25,12,23,false);r(-3,-21,8,12,"#667f76");r(11,-22,4,5,"blue");r(12,-21,2,1,"light");
    r(-14,-29,36,3,"ink");poly([[-14,-29],[-8,-34],[22,-34],[24,-30]],"snow");r(-11,-26,1,23,"blue");
    stair(p,-11,-1,22);
    poly([[9,-1],[24,-1],[50,6],[50,9],[42,9],[10,2]],"#a0b0b3");
    line(10,-10,49,0,"ink");line(10,-11,49,-1,"snow");line(13,-6,50,3,"rim");
    for(const [x,y] of [[11,-11],[23,-8],[36,-4],[49,-1]]){r(x,y,1,8,"blue");}
    // A red geranium survives behind the glass; rolling shutters vary from flat to half-open.
    for(const [x,y] of [[-75,-74],[11,-55],[-33,-36],[57,-17]]){r(x,y+5,4,2,"pine");r(x+1,y+4,2,2,"ruby");}
    for(const [x,y] of [[-34,-77],[10,-39],[56,-58]]){r(x,y,9,2,"rim");r(x,y+1,9,1,"ice");}
    icicles(p,-82,69,-82,29);r(-23,-5,6,5,"bark");r(-24,-8,8,3,"sage");r(-23,-8,6,1,"snow");
  }
  function market(p){
    const {r,line,poly}=p;mass(p,-94,94,-64,"#c6c1b6","#96999a");
    for(const x of [-92,55]){for(let y=-59;y<-7;y+=10){r(x,y,32,2,"#8d9395");r(x,y+2,32,1,"#d7d4cb");}}
    r(-57,-64,108,58,"dark");for(let j=0;j<5;j++)for(let i=0;i<10;i++){
      const x=-55+i*10,y=-62+j*10;r(x,y,9,9,["#78929c","#879ca2","#658392","#a2b1ad"][(i+2*j+Math.floor(i/3))%4]);
      if((i+j)%3===0)line(x,y+8,x+8,y,"#8aa5ad");
    }
    roof(p,-94,94,-65,8,"#9ca8a7");r(-52,-68,100,2,"snow");r(-6,-76,16,4,"blue");r(-6,-77,17,2,"ice");
    for(const x of [-53,-33,22,42]){pane(p,x,-26,13,22,x<0);r(x+1,-12,11,1,"wood");
      for(let k=0;k<3;k++)r(x+2+k*3,-16+(k%2),2,3,["gold","#b5665e","sage"][k]);}
    door(p,-5,-22,12,21);stair(p,-10,0,20);
    r(-34,-36,68,6,"#953e4d");poly([[-35,-30],[35,-30],[40,-24],[-40,-24]],"#cb545a");
    r(-40,-24,80,3,"#a23c50");r(-39,-30,73,2,"#f1e4ce");r(-7,-38,17,11,"#ab404f");
    r(-6,-37,15,9,"#c74c55");line(-4,-30,-4,-35,"light",2);line(-3,-35,0,-32,"light",2);
    line(0,-32,4,-35,"light",2);line(4,-35,4,-30,"light",2);
    r(-13,6,29,3,"#6e6470");r(-12,6,27,1,"#997a73");icicles(p,-33,32,-21,8);
  }
  function bakery(p){
    const {r,line,poly,oval}=p;mass(p,-91,90,-57,"#d9cbb5","#aea598",9);
    for(let j=-55;j<-4;j+=7)r(-89,j,168,1,"#c7baa9");
    for(const x of [-78,-54,-30,-5,20,47,67]){pane(p,x,-48,11,13,hash(x,4,8)>.5,"#716a68");r(x-2,-49,15,2,"#a59a89");}
    roof(p,-92,90,-58,7,"#777c7d");
    poly([[17,-62],[48,-86],[74,-65],[74,-59],[17,-59]],"#6c6163");
    poly([[20,-63],[48,-82],[71,-64],[71,-60],[20,-60]],"#dacaaf");
    line(17,-64,48,-86,"snow",2);line(48,-86,74,-66,"ice",2);oval(48,-70,3,3,"wood");oval(48,-70,1,2,"dark");
    r(-88,-28,53,10,"#57746b");r(-87,-27,50,1,"#9eb399");
    r(-79,-27,4,8,"#8dc584");r(-81,-25,8,4,"#8dc584");r(-77,-25,2,2,"light");
    for(const x of [-84,-69,-53])pane(p,x,-16,11,12,false);
    r(-23,-29,65,10,"wood");r(-23,-29,65,2,"ice");r(-18,-23,54,1,"gold");
    oval(11,-24,8,3,"#f0c684");for(const x of [6,10,14])line(x,-25,x+1,-23,"#aa7359");
    for(const x of [-23,21,48]){pane(p,x,-16,15,12,true);r(x,-9,15,1,"bark");for(let i=0;i<3;i++){oval(x+3+i*5,-10,2,1,"#bc8050");r(x+3+i*5,-11,1,1,"fire");}}
    door(p,-5,-21,12,21);stair(p,-8,0,18);r(71,-29,2,26,"dark");line(68,-29,78,-29,"bark");
    oval(76,-24,5,5,"wood");oval(76,-24,4,4,"amber");line(74,-23,78,-26,"wood",2);
  }
  function club(p){
    const {r,line,poly}=p;mass(p,-93,92,-58,"#6f7f84","#546474",8);
    r(-91,-57,169,16,"#b7b7ad");brickwork(p,-90,77,-55,-43,10,"#a7a5a0","#cfcdc0");
    for(const x of [-84,-63,-41,-20,1,22,43,64])pane(p,x,-56,12,10,false,"#777f83");
    roof(p,-94,92,-59,6);r(-89,-40,170,36,"#38465a");r(-89,-39,168,1,"#647386");
    r(-83,-38,162,12,"#333949");r(-83,-27,160,1,"#48566b");
    for(const c of [-63,58]){
      poly([[c,-37],[c+7,-33],[c,-28],[c-7,-33]],"#813b50");
      line(c-5,-33,c,-36,"#ee6869");line(c,-36,c+5,-33,"#fc9e82");
      line(c-3,-32,c-1,-35,"#e96365",2);line(c,-35,c,-30,"#e96365");line(c+4,-34,c+1,-32,"#e96365");
    }
    // The white winged centre mark and red corbels match the broad reference fascia.
    for(const dx of [-17,-11,-5]){line(dx,-35,dx+5,-30,"#e2e4df",2);}
    for(const dx of [2,8,14]){line(dx,-30,dx+5,-35,"#c7d4da",2);}
    r(-3,-35,6,6,"ice");r(-1,-34,2,3,"ink");
    for(const x of [-77,-58,-39,17,36,55]){
      r(x,-24,16,21,"ice");r(x+1,-23,14,19,"#37445b");poly([[x+2,-22],[x+13,-22],[x+13,-16],[x+3,-8]],"#47586e");
      r(x+3,-15,8,5,"#684457");r(x+4,-14,6,3,"#ab5160");r(x+4,-10,8,1,"#62a6aa");
    }
    door(p,-6,-25,14,25,false);r(-4,-22,10,15,"#464958");r(-3,-20,8,2,"#df6b6c");r(-3,-17,6,1,"#cc5965");
    r(-15,-27,32,2,"#b55665");r(-14,-27,30,1,"#f09081");
    r(-84,-4,163,1,"#77a4ae");r(-81,-3,151,1,"#577585");stair(p,-9,0,20);
    r(78,-22,8,10,"#8e9ba2");for(let j=0;j<4;j++)r(80,-20+j*2,4,1,"dark");
  }
  function studio(p){
    const {r,line,poly,oval}=p;mass(p,-87,87,-49,"#b17867","#875f60",9);
    r(-82,-67,96,55,"#ae7569");brickwork(p,-80,10,-66,-16,8,"#b9816f","#ca9176");
    for(const x of [-73,-55,-37,-20]){pane(p,x,-57,9,11,false);pane(p,x,-38,9,10,hash(x,4,4)>.4);}
    roof(p,-86,14,-68,5);const curve=[[6,-74],[12,-80],[25,-84],[48,-84],[62,-82],[74,-77],[81,-70],[82,-12],[72,-7],[61,-4],[8,-4]];
    poly(curve,"#a26561");poly([[14,-70],[23,-74],[47,-76],[62,-74],[73,-70],[77,-65],[77,-17],[70,-13],[57,-11],[14,-12]],"#485d70");
    for(const [i,x] of [16,26,37,48,59,68].entries()){const top=[-68,-72,-73,-73,-71,-68][i];
      r(x,top,8,-14-top,i%2?"#7496a6":"#66879b");r(x+1,top+2,2,-18-top,"#8eaab3");
      for(const y of [-56,-41,-26])r(x,y,8,1,"dark");if(i%2===0)r(x+1,-24,5,7,"#b2978c");}
    line(8,-76,22,-83,"snow",2);r(22,-85,27,3,"snow");line(49,-84,67,-80,"ice",2);line(67,-80,80,-72,"ice",2);
    r(-42,-33,56,30,"#989394");r(-40,-32,51,2,"#c3aea3");
    poly([[-35,-30],[-25,-42],[-12,-46],[2,-43],[14,-34],[11,-31]],"#665f71");
    line(-33,-32,-23,-42,"ice",2);line(-23,-42,-12,-45,"snow",2);line(-12,-45,0,-42,"snow",2);line(0,-42,13,-34,"ice");
    door(p,-6,-25,14,24,false);r(-26,-25,12,13,"#8fa6ab");r(-24,-24,8,10,"#c6a69e");
    oval(-18,-35,2,2,"#f8cab2");line(-18,-32,-22,-28,"#f4caba");line(-19,-31,-13,-31,"#f4caba");stair(p,-9,0,20);
  }
  function tsum(p){
    const {r,line,poly}=p;mass(p,-119,118,-72,"#d0c8b3","#999891",9);
    r(-113,-69,216,49,"dark");for(let i=0;i<7;i++){
      const x=-108+i*30;for(let j=0;j<3;j++){const y=-66+j*14;
        for(let k=0;k<3;k++){r(x+k*7,y,6,12,["#566c91","#687da0","#6f8499","#7b8fa6"][(i+j+k)%4]);
          if((i+k+j)%2===0)line(x+k*7,y+8,x+5+k*7,y+3,"#8799b0");}}
      r(x-5,-72,5,52,"#adae9e");r(x-5,-71,2,51,"#ede2c7");r(x-6,-23,7,3,"#c8beaa");
    }
    roof(p,-119,118,-73,8,"#abaeaa");r(-114,-74,214,3,"#ddd5bf");
    // Open steel crest on little roof supports, in the green of the reference.
    r(-14,-90,1,9,"dark");r(13,-90,1,9,"dark");line(-18,-92,-11,-85,"#5a8775",2);
    line(-11,-85,-5,-92,"#77a08a",2);line(-3,-92,3,-85,"#5a8775",2);line(3,-85,9,-92,"#77a08a",2);
    line(11,-92,17,-86,"#5a8775",2);
    r(-116,-22,222,10,"#6c5551");r(-117,-23,224,2,"snow");r(-115,-13,220,1,"gold");
    r(-110,-21,65,7,"#485e51");for(const x of [-101,-95])line(x,-16,x+3,-20,"#e8a34e",2);
    p.oval(-89,-17,2,2,"#d77b46");r(-38,-21,62,7,"#775e80");
    for(const x of [-35,-28,-21])poly([[x,-20],[x+4,-20],[x+8,-15],[x+4,-15]],x===-28?"#f09757":"#bd90bf");
    r(33,-21,65,7,"#7d6558");r(39,-19,10,2,"#e6b776");r(52,-19,30,1,"#bb9680");
    for(const x of [-108,-87,-65,-43,20,42,64,86])pane(p,x,-11,16,9,true);
    door(p,-7,-13,17,13);stair(p,-12,0,28);
  }
  function gate(p){
    const {r,line,poly}=p;mass(p,-34,34,-26,"#bca877","#938879",5);
    r(-33,-23,14,20,"#d1b582");pane(p,-30,-19,8,7,true,"blue");
    r(-15,-27,34,25,"#596a72");r(-13,-24,30,22,"#8a9490");
    for(let x=-13;x<18;x+=3)r(x,-23,1,22,"#536573");r(-13,-14,31,1,"dark");r(1,-24,2,23,"ink");
    roof(p,-35,35,-28,8);r(-12,-34,29,6,"#6b4d52");r(-11,-33,27,1,"#e28276");r(23,-22,5,10,"#8a4653");
    r(-3,-25,7,2,"amber");stair(p,-9,0,20);
    line(-25,-27,-25,-51,"dark");poly([[-24,-51],[-10,-49],[-12,-45],[-24,-46]],"#b64f60");
    line(-23,-48,-12,-47,"ink");
  }
  function tower(p){
    const {r,line,poly}=p;mass(p,-22,22,-83,"#d2d7d2","#9ba8ac",6);
    r(-14,-100,27,99,"#d7dad4");r(-10,-110,16,24,"#c0cbcb");r(-6,-115,8,18,"#bed1d4");
    r(-3,-116,2,112,"#879caa");r(-2,-114,2,110,"#e5e9e2");r(-19,-87,9,83,"#bec8c8");
    for(let row=0;row<14;row++){const y=-102+row*7;
      for(const x of [-10,-6,4,8])r(x,y,2,4,row%5===1?"#caa98d":"#7d94a4");
      if(row>2){r(-20,y,6,3,"#8ba0ac");r(15,y,4,3,"#718b9b");}}
    for(let y=-96;y<-8;y+=13)r(-13,y,26,1,"snow");line(-8,-114,-8,-123,"blue");
    poly([[9,-92],[14,-87],[14,-9],[10,-5]],"#aab9bd");
  }
  function stadium(p){
    const {r,line,poly,oval}=p;cast(p,-146,141,11);
    const outer=[[-153,-76],[-142,-92],[-114,-105],[103,-105],[133,-97],[151,-82],[154,-32],[142,-16],[114,-3],[-110,-3],[-139,-13],[-151,-27]];
    poly(outer,"#526472");
    poly([[-149,-75],[-139,-90],[-112,-102],[104,-102],[133,-93],[147,-80],[149,-32],[135,-18],[109,-7],[-110,-7],[-135,-17],[-147,-30]],"#c6cfd0");
    // Concentric tiers, with hand-built seating bays, yellow stair aisles and a continuous rim.
    poly([[-137,-76],[-124,-89],[-106,-96],[104,-96],[129,-87],[138,-77],[139,-37],[126,-23],[108,-15],[-109,-15],[-130,-24],[-139,-37]],"#94505a");
    for(let j=0;j<4;j++)for(let i=0;i<38;i++){const x=-111+i*6,y=-96+j*3;
      r(x,y,5,2,(Math.floor(i/4)+j)%4===0?"#a64c55":j===2&&i%7<4?"#454b5c":"#e4e6df");}
    for(const x of [-90,-43,3,53,99]){r(x,-97,3,15,"#caab68");r(x,-97,1,15,"#eed4a0");}
    poly([[-131,-72],[-110,-84],[106,-84],[130,-73],[132,-38],[108,-24],[-109,-24],[-132,-38]],"#9ca397");
    r(-111,-80,220,53,"#4d756a");for(let j=0;j<9;j++)r(-109+j*24,-79,24,51,j%2?"#678b73":"#73937b");
    r(-107,-77,212,1,"#dce4d2");r(-107,-30,212,1,"#dce4d2");r(-107,-77,1,47,"#dce4d2");r(104,-77,1,48,"#dce4d2");
    r(-1,-77,1,47,"#dce4d2");oval(0,-53,13,7,"#dce4d2");oval(0,-53,11,6,"#75957e");r(-1,-60,1,14,"#dce4d2");r(0,-53,2,1,"snow");
    for(let j=0;j<7;j++)for(const [x,s] of [[-138,1],[136,-1]]){
      const offset=(j<2?2-j:j>4?j-4:0)*2,y=-72+j*5;
      for(let k=0;k<3;k++)r(x+s*(offset+k*3),y,2,4,(j+k)%4===0?"#c55d63":k===1?"#e1e2d9":"#545661");
    }
    for(const x of [-96,-47,15,68])line(x,-96,x+7,-89,"#9f4e59",2);
    for(const x of [-102,-67,-28,11,48,88]){r(x,-84,14,2,x%3?"ice":"#798ba3");}
    for(const [x,s] of [[-106,1],[104,-1]]){const end=x+19*s,left=Math.min(x,end);r(left,-65,20,1,"#dce4d2");r(left,-42,20,1,"#dce4d2");r(end,-65,1,24,"#dce4d2");
      r(x-s*3,-58,1,12,"snow");line(x-s*3,-58,x,-61,"ice");line(x-s*3,-46,x,-48,"ice");}
    for(let k=0;k<51;k++){const x=-106+Math.floor(hash(k,1,83)*208),y=-79+Math.floor(hash(k,2,83)*3);r(x,y,2+k%3,1,"#cbdacb");}
    for(let i=0;i<33;i++){const x=-98+i*6;r(x,-21,5,2,i%8<4?"#b14b56":"#414555");r(x,-18,5,2,i%8<4?"#484c59":"#cd5a5d");}
    for(const x of [-88,-46,-6,38,86]){r(x,-23,2,8,"#d1ad75");r(x+1,-23,1,8,"#e2c68d");}
    for(const x of [-80,59]){r(x,-23,23,4,"#5b626a");r(x+1,-25,21,3,"snow");r(x+2,-25,8,3,"#bc5860");}
    poly([[-142,-18],[-109,-7],[111,-7],[140,-19],[140,-12],[113,0],[-111,0],[-142,-12]],"#747f88");
    r(-110,-8,221,2,"snow");for(let x=-102;x<107;x+=17){r(x,-6,9,5,"#5d6772");r(x+1,-6,7,1,"#a3adb0");}
  }
  function flood(p){
    const {r,line}=p;shadow(p,9,2);r(-5,-2,11,3,"dark");
    line(-4,0,-1,-63,"blue");line(4,0,1,-63,"ink");
    for(let j=-54;j<-3;j+=6){line(-2,j,3,j+5,"dust");line(3,j,-2,j+5,"blue");}
    r(-10,-71,21,8,"dark");for(let j=0;j<2;j++)for(let i=0;i<5;i++){r(-8+i*4,-70+j*3,3,2,i%2?"amber":"fire");}
    r(-10,-72,21,2,"snow");
  }
  function fir(p,v=0,festive=false){
    const {r,line,poly,oval}=p,H=festive?67:[36,44,51,31][v%4],W=Math.round(H*.36);
    shadow(p,W-1,4);r(-2,-10,5,11,"bark");r(-1,-8,2,8,"wood");
    for(let tier=3;tier>=0;tier--){
      const top=-H+Math.round(tier*H*.15),base=-H+Math.round((.34+tier*.18)*H),w=Math.ceil(W*(.34+tier*.23));
      poly([[0,top],[-w+3,base-4],[-w,base],[1-w,base+2],[-Math.floor(w*.4),base+1],[0,base+4],[Math.floor(w*.55),base+1],[w,base],[w-4,base-7]],"fir");
      poly([[0,top],[-w+2,base-3],[-w+1,base],[-Math.round(w*.45),base-3],[-2,base-1],[2,base-5],[w-1,base-2],[Math.ceil(w*.52),top+6]],"pine");
      poly([[0,top-1],[-Math.floor(w*.61),base-7],[-w+3,base-4],[-w+2,base-2],[-Math.floor(w*.5),base-4],[-Math.floor(w*.23),base-3],[0,base-7],[Math.floor(w*.45),base-4],[w-5,base-5],[Math.floor(w*.38),top+5]],"ice");
      line(-w+3,base-4,-Math.max(1,Math.floor(w*.58)),base-6,"snow",2);r(-2,top+2,2,3,"snow");
    }
    if(festive){
      for(const [j,y] of [-49,-37,-25,-14].entries()){
        const w=5+j*4;line(-w,y-1,-1,y+2,"gold");line(-1,y+2,w,y-1,"gold");
        for(let x=-w;x<=w;x+=4)r(x,y+(Math.abs(x)<w*.5?3:1),2,2,["#f2ae74","#d77a78","#a1c9be","fire"][(x+w+j)%4]);
      }
      r(-1,-H-6,2,8,"gold");r(-4,-H-3,8,2,"gold");r(-2,-H-4,4,4,"fire");r(-1,-H-5,2,6,"fire");
      r(-6,-3,13,3,"wood");r(-10,-4,4,4,"ruby");r(6,-6,5,6,"gold");r(8,-6,1,6,"fire");
    }
  }
  function birch(p,v){
    const {r,line,oval}=p,H=37+v%3*7;shadow(p,11,3);
    const limbs=[[0,-9,-6,-25,-16,-31],[1,-18,8,-33,12,-43],[0,-25,-4,-37,-11,-42],[0,-24,2,-42,0,-H-6]];
    for(const [x,y,j,k,u,z] of limbs){line(x+1,y,j+1,k,"blue",2);line(j,k,u,z,"dark");line(j-1,k-1,u-1,z-1,"ice");
      if(v%3!==2){oval(u,z,5,2,"rim");oval(u-1,z-1,4,1,"snow");}line(j,k,j+(u>0?7:-6),k-1,"blue");}
    line(-1,0,0,-H,"blue",3);line(-1,-1,-1,-H,"snow",2);
    for(let j=-4;j>-H;j-=7){r(-1,j,2,1,"dark");r(1,j-3,1,1,"blue");}
  }
  function bush(p,v){shadow(p,9,2);for(let n=0;n<3;n++){const x=-6+6*n,y=n===1?-6:-4;p.oval(x,y,6,4,n%2?"pine":"fir");p.oval(x-1,y-2,5,2,"ice");p.r(x-3,y-3,4,1,"snow");}if(v%2)p.r(3,-4,2,2,"ruby");}
  function lamp(p,v){
    const {r,oval,line}=p;shadow(p,6,2);oval(2,0,14,3,"rgba(246,192,116,.15)");
    const y=v%3===2?-35:-29;for(const [a,b,c] of [[13,12,"rgba(246,181,103,.10)"],[9,8,"rgba(255,199,119,.15)"],[5,5,"rgba(255,213,137,.23)"]])oval(0,y,a,b,c);
    r(-4,-2,9,3,"dark");r(-2,-5,5,4,"ink");r(-1,y+3,3,-y-5,"ink");r(-1,y+5,1,-y-10,"dust");r(-4,y-4,9,2,"dark");
    r(-3,y-2,7,6,"ink");r(-2,y-2,5,4,"amber");r(-1,y-2,2,3,"fire");r(-3,y+3,7,2,"dark");r(-2,y-6,5,2,"snow");
    if(v%3===1){line(-1,-19,4,-21,"pine",2);r(3,-21,3,2,"ruby");}
  }
  function bench(p,v){const {r,line}=p;shadow(p,15,3);r(-11,-3,3,4,"ink");r(9,-3,3,4,"ink");
    for(const x of [-11,10])r(x,-13,2,10,"dark");
    r(-14,-12,28,5,"wood");r(-14,-13,28,2,"snow");r(-13,-10,26,1,"#bb916f");
    r(-15,-5,30,3,"bark");r(-14,-6,28,2,"#b48a69");r(-13,-6,7+(v%3)*3,1,"snow");
    for(const x of [-14,12])line(x,-7,x+2,-5,"dark");}
  function swing(p){const {r,line}=p;shadow(p,22,4);
    for(const x of [-18,18]){line(x-4,0,x,-31,"bark",2);line(x+4,0,x,-31,"wood",2);}
    r(-20,-32,41,4,"wood");r(-20,-33,41,2,"snow");
    for(const x of [-12,3]){line(x,-28,x,-8,"blue");line(x+9,-28,x+9,-8,"dark");r(x-1,-8,12,3,"wood");r(x-1,-8,12,1,"gold");}
  }
  function snowman(p,v){
    const {r,oval,line}=p;shadow(p,8,2);oval(0,-5,7,5,"rim");oval(-1,-6,6,5,"snow");oval(0,-13,5,4,"ice");oval(-1,-14,4,4,"snow");
    r(-3,-16,1,1,"ink");r(1,-16,1,1,"ink");r(1,-14,4,1,"#d39362");r(-4,-10,8,2,v?"ruby":"sage");r(2,-9,2,4,v?"ruby":"sage");
    r(-4,-19,8,2,"dark");r(-3,-22,5,4,"blue");line(-5,-8,-10,-12,"wood");line(5,-8,10,-11,"wood");r(0,-6,1,1,"dark");}
  function angel(p){const {oval,line}=p;for(const [x,s] of [[-2,-1],[2,1]]){
    oval(x+s*4,-5,5,3,"#b9cfdf");oval(x+s*7,-7,3,2,"#c0d5e0");line(x,-3,x+s*4,2,"#b8cddd",2);}
    oval(0,-10,3,2,"#b4cbdc");oval(0,-5,2,5,"#afc9d8");}
  function stand(p,v){
    const {r,line,oval}=p;shadow(p,10,2);r(-7,-12,2,12,"bark");r(5,-12,2,12,"wood");
    r(-10,-25,21,15,"bark");r(-9,-24,19,13,"wood");r(-8,-23,17,11,"#d4ba91");
    r(-6,-22,9,8,"snow");r(-5,-21,7,5,["#88a4ae","#c28c79","#a7afa0","#8e94ac"][v%4]);line(-5,-17,-3,-19,"pine");line(-3,-19,1,-17,"pine");
    r(4,-20,3,1,"#a47461");r(4,-17,2,1,"#9f786a");oval(-9,-25,2,1,"gold");r(-11,-26,23,2,"ice");r(-9,-27,18,1,"snow");}
  function car(p,v){
    const {r,poly,oval,line}=p;shadow(p,19,3);const shell=["#9c606c","#638292","#ac9f85","#6c7d91"][v%4];
    r(-15,-3,6,5,"ink");r(9,-3,6,5,"ink");poly([[-20,-7],[-16,-12],[-10,-13],[-5,-19],[7,-19],[13,-13],[18,-11],[20,-5],[18,-2],[-18,-2]],shell);
    poly([[-10,-13],[-5,-18],[6,-18],[10,-13]],"dark");r(-4,-17,4,4,"glass");r(1,-17,5,4,"#9db8c0");
    line(-7,-18,6,-18,"snow",2);r(-17,-12,8,2,"ice");r(10,-12,7,2,"snow");r(-18,-5,37,2,"dark");
    r(-18,-8,4,2,"fire");r(16,-8,3,2,"ruby");oval(-12,-2,2,2,"blue");oval(12,-2,2,2,"blue");}
  function arch(p){
    const {r,line,poly,oval}=p;cast(p,-42,-29,5);cast(p,29,43,5);
    for(const x of [-39,30]){r(x-3,-3,15,4,"blue");r(x-2,-5,13,2,"ice");r(x,-42,10,37,"#87685d");
      for(let j=0;j<4;j++){r(x+1,-38+j*8,8,1,"#c6946d");line(x+1,-36+j*8,x+6,-39+j*8,"pine",2);}
      r(x+2,-41,2,34,"#c89e78");}
    poly([[-42,-42],[-41,-47],[-23,-56],[-12,-59],[12,-59],[24,-55],[42,-46],[43,-41],[39,-38],[21,-48],[10,-51],[-10,-51],[-22,-48],[-38,-38]],"wood");
    line(-41,-46,-22,-55,"snow",2);line(-21,-55,-10,-58,"snow",2);r(-10,-59,22,2,"snow");line(12,-57,40,-45,"ice",2);
    line(-35,-43,-20,-37,"pine",2);line(-20,-37,0,-35,"pine",2);line(0,-35,20,-37,"pine",2);line(20,-37,36,-43,"pine",2);
    for(const [x,y] of [[-30,-39],[-17,-36],[-6,-35],[7,-35],[18,-36],[30,-39]]){r(x,y,1,3,"gold");oval(x,y+3,1,1,"fire");}
    // Four physical marquees on dark enamel: individual lit glass bulbs,
    // not a rasterized sign font. The actual place caption stays on CrispText.
    r(-17,-62,35,12,"#375b65");r(-17,-62,35,1,"gold");r(-17,-51,35,1,"gold");
    const bars=[[0,0,4,1],[3,1,1,2],[3,4,1,2],[0,6,4,1],[0,4,1,2],[0,1,1,2],[0,3,4,1]];
    for(const [i,lit] of [[0,1,6,4,3],[0,1,2,3,4,5],[0,1,6,4,3],[0,1,2]].entries()){
      const x=-13+i*7;for(const k of lit){const [dx,dy,w,h]=bars[k];r(x+dx,-60+dy,w,h,"amber");r(x+dx,-60+dy,1,1,"fire");}}
    r(-1,-68,3,6,"gold");r(-3,-66,7,2,"fire");}
  function ribbon(p,v){
    const {r,line}=p;const n=v?36:31;for(const x of [-n,n]){r(x,-30,2,31,"wood");r(x-1,-31,4,2,"snow");}
    for(let i=-n;i<n;i++){const y=-30+Math.round(7*(1-i*i/(n*n)));r(i,y,1,1,"dark");if((i+n)%7===3){r(i,y+1,1,2,"gold");r(i,y+2,2,2,(i+n)%3?"fire":"#ee9d82");}}}
  function monument(p){
    const {r,oval,line,poly}=p;shadow(p,13,4);oval(0,-1,12,3,"blue");oval(0,-3,12,2,"ice");
    poly([[-6,-4],[-4,-13],[4,-13],[6,-4]],"#94a3ab");r(-5,-13,11,2,"snow");
    for(const [x,y,rr,c] of [[-2,-18,5,"#b18366"],[3,-20,5,"gold"]]){oval(x,y,rr,rr,c);oval(x,y,rr-2,rr-2,"#bed1d7");}
    line(-5,-21,-3,-23,"fire");line(4,-24,6,-23,"fire");}
  function railing(p,v){const {r,line}=p;cast(p,-18,18,3);
    for(const x of [-18,0,17]){r(x,-11,2,12,"dark");r(x-1,-12,4,2,"ice");}
    for(let x=-15;x<16;x+=5){line(x,-7,x+2,-9,"blue");line(x+2,-9,x+4,-7,"blue");r(x+1,-8,1,7,"blue");}
    r(-18,-5,37,1,"dark");r(-18,-10,37,1,"dark");r(-16,-11,12,1,"snow");if(v)r(3,-11,9,1,"snow");}
  function kiosk(p){
    const {r,poly,oval,line}=p;mass(p,-18,19,-19,"wood","bark",3);
    r(-14,-18,27,11,"#705857");r(-12,-16,23,7,"#b48769");
    for(const x of [-13,-9,4,8]){r(x,-12,3,4,"light");r(x+1,-13,2,1,"ice");}
    oval(-3,-13,4,4,"gold");r(-5,-19,4,4,"#bf946d");r(-8,-9,20,2,"#d4aa7f");
    r(-16,-7,31,2,"fire");for(let x=-17;x<18;x+=5)r(x,-5,3,4,"#a37d64");
    roof(p,-20,20,-21,8,"pine");for(let x=-18;x<=14;x+=6){poly([[x,-21],[x+4,-21],[x+5,-18],[x,-18]],x%4?"pine":"#b77f70");}
    line(-16,-18,0,-15,"pine");line(0,-15,16,-18,"pine");for(const x of [-12,-6,0,6,12])r(x,-15-Math.floor(Math.abs(x)/6),1,2,"fire");}
  function chalet(p,v){
    const {r}=p;mass(p,-26,26,-25,["#a38c86","#8c9ca1","#b7a596"][v%3],"#78848b",5);
    pane(p,-20,-19,8,9,Boolean(v%2));pane(p,9,-18,7,9,true);door(p,-4,-15,7,15);roof(p,-27,26,-26,9);
    r(11,-41,4,8,"wood");r(10,-42,6,2,"snow");}
  function shelter(p,v){const {r,line,poly}=p;shadow(p,23,3);r(-21,-21,42,18,"#88a6ad");
    for(const x of [-20,-5,11]){r(x,-19,12,12,"#b6cdd0");line(x,-8,x+8,-16,"#cddbdd");r(x+13,-22,1,23,"dark");}
    r(-17,-7,24,2,"wood");r(-15,-5,2,5,"dark");r(3,-5,2,5,"dark");r(-23,-23,47,3,"dark");
    poly([[-24,-23],[-20,-26],[20,-26],[23,-23]],"snow");r(-21,-22,2,23,"blue");r(21,-22,2,23,"dark");
    r(13,-18,5,8,v?"gold":"ice");}
  function drift(p,v){const {oval,r}=p;oval(0,-1,13+v%3*3,3,"#c3d6e1");oval(-2,-3,11+v%3*3,3,"#e5edf1");r(-8,-6,8,1,"#eef4f3");}
  function chest(p,v,done){
    const {r,line,oval}=p;const trims=["#c58863","#69918a","#be7a70","#8298aa","#d1a96a","#b7879c",
      "#9ba76e","#b56d62","#73879f","#a98067","#81a9a4","#b69c65"];
    const trim=done?"#7f9d94":trims[v],body=done?"#968571":"#b18a67";
    shadow(p,9,2);r(-7,-7,15,8,"bark");r(-6,-6,13,5,body);r(-6,-3,13,1,"#8a6e5f");
    r(-8,-8,17,2,"bark");r(-7,-11,15,4,trim);r(-5,-12,11,2,done?"#d1d5bc":"#e6c499");r(-6,-11,4,1,"snow");
    r(-6,-9,2,9,trim);r(4,-9,2,9,trim);r(-1,-8,3,4,"gold");r(0,-7,1,2,"dark");
    // Each lid has its own inlaid symbol: horizontal, chevron, dot or crossing, in three frame positions.
    const m=-3+2*Math.floor(v/4);if(v%4===0)r(m,-10,3,1,"fire");else if(v%4===1){r(m,-10,1,2,"fire");r(m+1,-9,1,1,"fire");}
    else if(v%4===2){oval(m+1,-10,1,1,"fire");}else{line(m,-10,m+2,-8,"fire");line(m+2,-10,m,-8,"fire");}}
  const addTree=(art,x,y,v=0)=>{
    const o=prop(art,x,y,v,art==="holiday"?16:8,8);
    if(art==="fir"||art==="holiday"){o.kind="fir";o.variant=v;o.v=art==="holiday"?134:[72,88,102,62][v%4];}
    return o;
  };
  const b=(x,y,v=0)=>prop("bench",x,y,v,50,10), l=(x,y,v=0)=>prop("lamp",x,y,v,8,6);
  const carAt=(x,y,v)=>prop("car",x,y,v,70,23), standAt=(x,y,v)=>prop("stand",x,y,v,30,8);
  const plant=(x,y,v=0)=>prop("bush",x,y,v,18,6);
  // Courtyard, doorstep and a small turning court, with a clear eastbound start.
  carAt(210,576,1);carAt(712,579,0);b(220,670,1);l(280,620);l(680,626,1);
  addTree("fir",180,628,1);addTree("birch",650,550,1);addTree("fir",792,560,0);
  for(const [x,y,v] of [[186,544,0],[262,544,1],[710,532,0]])prop("railing",x,y,v,70,6);
  plant(290,566);plant(624,568,1);standAt(286,676,0);
  // Neighbourhood shopping and public transport. Parked vehicles sit in lay-bys, never on a lane.
  prop("shelter",715,954,0,84,12);l(777,975);standAt(708,1092,1);
  l(302,1366);l(648,1394,1);b(714,1360);carAt(198,1332,3);plant(664,1328,1);
  l(1800,624,1);l(2178,626);b(2198,678);standAt(1784,683,2);
  addTree("birch",1715,603,1);plant(2176,578,1);
  l(1926,1416,1);l(2310,1410);carAt(2360,1350,2);standAt(2240,1490,3);
  plant(1940,1362);plant(2306,1356);
  l(432,2184);l(800,2180,1);b(834,2120);standAt(448,2248,1);carAt(370,2130,2);
  for(const [x,y] of [[2928,1408],[3488,1418]])l(x,y,2);b(3520,1358);
  carAt(2880,1352,3);standAt(3368,1486,0);plant(3448,1342,1);
  sign("ЦУМ",3220,1177);sign("Вкусно — и точка",3065,1319);sign("Аптека",1830,544);

  // The stadium bowl sorts independently of the gate and the white residential tower:
  // their painter bounds, ground footprints and feet all describe different things.
  prop("tower",3090,1914,0,82,44);
  prop("stadium",3134,2140,0,600,192);
  prop("flood",2844,1972,0,14,10);prop("flood",3416,1944,0,14,10);
  prop("flood",3464,2118,0,14,10);
  carAt(2686,1936,1);carAt(2770,1936,0);carAt(2760,2224,3);
  l(2614,1980,2);l(2862,2160,2);standAt(2640,2228,3);
  sign("Амкар Пермь",3132,1938);

  const swingAt=(x,y)=>prop("swing",x,y,0,80,10);
  addTree("holiday",1320,1334);prop("kiosk",1196,1174,0,68,22);
  for(const [i,[x,y]] of [[1152,1254],[1440,1244],[1148,1460],[1484,1478]].entries())b(x,y,i);
  swingAt(1514,1368);prop("snowman",1222,1380,0,15,7);prop("snowman",1414,1390,1,15,7);
  prop("angel",1244,1454);prop("drift",1096,1400,1);prop("drift",1440,1200,0);
  for(const [x,y] of [[1154,1322],[1580,1192],[1218,1498],[1514,1430]])l(x,y,1);
  standAt(1384,1506,2);addTree("fir",1088,1240,2);addTree("birch",1610,1240,0);
  addTree("birch",1092,1480,1);plant(1548,1488,1);
  // A walk-through anniversary arch: only the two timber shoes are solid.
  prop("arch",3280,478);blocks.push(rect(3200,466,20,12),rect(3340,466,20,12));
  sign("Площадь 2027",3110,607);prop("monument",3280,394,0,36,8);
  for(const [x,y] of [[3160,458],[3402,458],[3140,578],[3414,578]])l(x,y,1);
  for(const x of [3118,3438]){prop("ribbon",x,503,0);blocks.push(rect(x-62,498,6,6),rect(x+62,498,6,6));}
  addTree("fir",3074,437,2);addTree("fir",3492,432,1);b(3088,553);b(3474,558,2);
  prop("snowman",3388,634,1,15,7);standAt(3110,652,3);plant(3150,386,1);plant(3410,390);
  // Smaller scenes along the route, rather than a uniform tree grid.
  for(const [i,[x,y]] of [[1114,2110],[1266,2150],[1518,1980],[1660,1858],[1832,1748],[1092,2270]].entries())l(x,y,i%3);
  b(1170,2140);b(1574,2000,1);standAt(1502,2114,2);
  for(const [x,y] of [[1068,2160],[1278,2240],[1488,1878],[1730,1788],[1900,1718]])addTree("birch",x,y,1);
  for(const [x,y] of [[1762,2028],[2026,2178]]){b(x,y);l(x+60,y,1);}
  for(const [x,y,v] of [[446,346,0],[1498,580,1],[2240,402,2],[538,1130,2],[2256,1130,0],[3400,1110,1],[304,1850,2],[796,1864,0],[2944,1890,1],[3380,1874,2]])prop("chalet",x,y,v,96,26);
  for(const [x,y,v] of [[1110,752,0],[2300,728,1],[2750,877,0],[736,1460,1],[2180,1710,0],[2840,1664,1],[1158,2422,1]]) {
    if(surfaceAt(x,y)!=="road")prop("shelter",x,y,v,82,12);
  }
  for(const [x,y] of [[1600,772],[2200,774],[2980,720],[580,890],[1660,912],[2300,938],[2948,864],[520,1502],[1800,1536],[2400,1524],[3370,1492],[3760,1650],[480,2280],[2150,2254],[2890,2248]])l(x,y,2);
  const placed=props.filter(o=>o.art!=="sign").slice();
  function excludes(x,y){
    return placed.some(o=>Math.abs(x-o.x)<Math.max((o.w||30)/2+44,70)&&Math.abs(y-o.y)<(o.kind==="landmark"||o.art==="stadium"?175:70))||
      landmarks.some(o=>Math.hypot(x-o.actionX,y-o.actionY)<98)||chests.some(o=>Math.hypot(x-o.x,y-o.y)<94);
  }
  for(let ix=0;ix<34;ix++)for(let iy=0;iy<24;iy++){
    const a=hash(ix,iy,257),x=40+ix*114+2*Math.floor(hash(ix,iy,312)*32),y=44+iy*108+2*Math.floor(hash(ix,iy,101)*32);
    if(x>width-36||y>height-28||a<.2||excludes(x,y)||surfaceAt(x,y)!=="snow"||
       [[-32,0],[32,0],[0,-32],[0,32]].some(([dx,dy])=>surfaceAt(x+dx,y+dy)!=="snow"))continue;
    const v=Math.floor(hash(ix,iy,301)*4);
    if(a>.72)addTree("fir",x,y,v);else if(a>.54)addTree("birch",x,y,v);
    else if(a>.35)plant(x,y,v);else prop("drift",x,y,v);
  }
  const arts={
    home:[-96,-111,208,126,home],market:[-99,-82,211,97,market],bakery:[-97,-90,206,105,bakery],
    club:[-99,-72,212,87,club],studio:[-92,-90,201,105,studio],tsum:[-126,-98,263,113,tsum],
    gate:[-39,-55,94,71,gate],tower:[-27,-127,67,140,tower],stadium:[-156,-109,328,124,stadium],
    flood:[-12,-74,28,83,flood],fir:[-23,-55,52,66,fir],holiday:[-29,-77,65,88,(p)=>fir(p,0,true)],
    birch:[-24,-62,49,74,birch],bush:[-14,-12,32,20,bush],lamp:[-14,-48,32,57,lamp],
    bench:[-16,-16,38,26,bench],swing:[-25,-35,58,45,swing],snowman:[-12,-24,27,34,snowman],
    angel:[-14,-14,29,20,angel],stand:[-12,-29,29,38,stand],car:[-23,-22,54,31,car],
    arch:[-44,-70,103,82,arch],ribbon:[-39,-33,80,42,ribbon],monument:[-15,-28,36,37,monument],
    railing:[-20,-14,48,23,railing],kiosk:[-23,-32,59,45,kiosk],
    chalet:[-30,-44,74,57,chalet],shelter:[-26,-28,59,38,shelter],drift:[-20,-8,42,15,drift],chest:[-10,-15,25,24,chest]
  };
  const sprites=new Map(), buckets=new Map(), B=256;
  function sprite(o,done){const v=o.variant??o.v??0,key=o.art+":"+v+":"+(done?1:0);
    if(sprites.has(key))return sprites.get(key);
    const [x,y,w,h,paint]=arts[o.art],[canvas,g]=PixelKit.canvas(w,h);g.imageSmoothingEnabled=false;
    paint(painter(g,-x,-y),v,done);sprites.set(key,canvas);return canvas;
  }
  for(const o of props){
    const a=arts[o.art];o.bounds=a?rect(o.x+2*a[0],o.y+2*a[1]-(o.art==="chest"?16:0),2*a[2],2*a[3]+(o.art==="chest"?16:0)):rect(o.x-4,o.y-8,8,12);
    for(let i=Math.floor(o.bounds.x/B);i<=Math.floor((o.bounds.x+o.bounds.w)/B);i++)for(let j=Math.floor(o.bounds.y/B);j<=Math.floor((o.bounds.y+o.bounds.h)/B);j++){
      const k=i+":"+j;if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(o);
    }
  }
  function visible(cam,w,h){const view=rect(cam.x,cam.y,w,h),result=new Set();
    for(let i=Math.floor(cam.x/B);i<=Math.floor((cam.x+w)/B);i++)for(let j=Math.floor(cam.y/B);j<=Math.floor((cam.y+h)/B);j++){
      for(const o of buckets.get(i+":"+j)||[])if(intersect(view,o.bounds))result.add(o);
    }return Array.from(result);}
  function drawObject(g,o,progress=0,t=0){
    if(o.art==="sign")return;const a=arts[o.art];if(!a)return;
    const c=sprite(o,o.art==="chest"&&o.chapter<=progress);g.imageSmoothingEnabled=false;
    g.drawImage(c,o.x+U*a[0],o.y+U*a[1],U*a[2],U*a[3]);
    const glint=(x,y)=>{g.fillStyle=K.gold;g.fillRect(x-2,y,6,2);g.fillRect(x,y-2,2,6);g.fillStyle=K.fire;g.fillRect(x,y,2,2);};
    if(o.art==="chest"&&o.chapter===progress+1)glint(o.x,o.y-38+(Math.sin(t*2.7)>0?2:0));
    if(o.art==="holiday"&&t){const k=Math.floor(t*1.6)%4;glint(o.x+[-12,14,-22,18][k],o.y+[-70,-46,-26,-28][k]);}
  }
  // v1's frozen recording table has no road key or registration method. Add only
  // the new map surface at the resolver seam; leave Foley, assets and the bank
  // intact. A future native road recording wins without any intervention.
  const recordings=window.SFX_DATA;
  if(recordings?.events.includes("step_stone")&&!recordings.events.includes("step_road")){
    window.SFX_DATA=Object.freeze({...recordings,events:[...recordings.events,"step_road"],
      take:key=>recordings.take(key==="step_road"?"step_stone":key)});
  }
  const interactives=chests.concat(landmarks);
  function nearest(x,y){let best=null,r=39*39;for(const o of interactives){
    const d=(x-o.actionX)**2+(y-o.actionY)**2;if(d<r){r=d;best=o;}}
    return best;}
  window.PermMap={width,height,spawn,landmarks,chests,blocks,visible,drawGround,drawObject,nearest,surfaceAt,seasonAt:()=>"winter"};
})();
