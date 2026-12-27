/* The atlas finale: all coordinates below are texels on a 320 x 176 illustrated plate. */
(() => {
  "use strict";
  const W = 320, H = 176, TAU = Math.PI * 2;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const noise = (i, j) => PixelKit.hash(i, j, 17);
  const PHOTO1 = "media/photos/proposal_1.jpg", PHOTO2 = "media/photos/proposal_2.jpg";
  const proposal = [
    {src: PHOTO1, caption: "Денис и Даша у окна с букетом пионов."},
    {src: PHOTO2, caption: "Поцелуй у окна. На руке у Даши кольцо."}
  ];
  const TITLES = ["Ты выйдешь за меня?", "С Новым 2027 годом!", "Крепкая семья"];
  const LETTER = [
    "Даша, помнишь наше «Хммм» в ВК? Я тогда ещё не знал, что буду вспоминать его через шесть лет. Теперь это мои любимые четыре буквы.",
    "У нас есть своя Пермь: «Амкар», дорога домой, Твикс, который встречает у двери. Вроде бы обычный день. А я бы ни на что его не променял.",
    "Когда я стоял перед тобой на одном колене, в коробочке лежало всего одно кольцо. А сказать хотелось гораздо больше: я хочу и дальше возвращаться домой к тебе.",
    "Сегодня, 2 января, нам ровно шесть лет. И завтра я снова выберу тебя."
  ];

  // Integer scanlines keep slopes, stitched edges and silhouettes sharp at any DPR.
  function pen(g) {
    const rect = (x,y,w,h,c) => {g.fillStyle=c; g.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));};
    function poly(points,c) {
      const lo=Math.ceil(Math.min(...points.map(p=>p[1]))), hi=Math.ceil(Math.max(...points.map(p=>p[1])));
      g.fillStyle=c;
      for(let y=lo;y<hi;y++){const xs=[],v=y+.5;
        for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[j],b=points[i];
          if((a[1]<=v&&v<b[1])||(b[1]<=v&&v<a[1]))xs.push(a[0]+(v-a[1])*(b[0]-a[0])/(b[1]-a[1]));}
        xs.sort((a,b)=>a-b);for(let i=0;i+1<xs.length;i+=2){const l=Math.ceil(xs[i]-.5);g.fillRect(l,y,Math.max(1,Math.ceil(xs[i+1]-.5)-l),1);}
      }
    }
    function line(x,y,xx,yy,c,n=1) {
      x=Math.round(x);y=Math.round(y);xx=Math.round(xx);yy=Math.round(yy);g.fillStyle=c;
      const dx=Math.abs(xx-x),dy=-Math.abs(yy-y),sx=x<xx?1:-1,sy=y<yy?1:-1;let err=dx+dy;
      for(;;){g.fillRect(x-(n>>1),y-(n>>1),n,n);if(x===xx&&y===yy)break;
        const e=2*err;if(e>=dy){err+=dy;x+=sx;}if(e<=dx){err+=dx;y+=sy;}}
    }
    function oval(x,y,rx,ry,c) {x=Math.round(x);y=Math.round(y);rx=Math.max(1,Math.round(rx));ry=Math.max(1,Math.round(ry));g.fillStyle=c;
      for(let i=-ry;i<=ry;i++){const s=Math.round(rx*Math.sqrt(Math.max(0,1-i*i/(ry*ry))));g.fillRect(x-s,y+i,2*s+1,1);}}
    return {r:rect,p:poly,l:line,o:oval};
  }
  function star(p,x,y,c="#ffdfa1",s=2) {p.r(x-s,y,2*s+1,1,c);p.r(x,y-s,1,2*s+1,c);p.r(x,y,1,1,"#fff4d0");}
  function heart(p,x,y,c,s=1) {
    ["0110110","1111111","1111111","0111110","0011100","0001000"].forEach((row,i)=>{
      for(let j=0;j<row.length;j++)if(row[j]==="1")p.r(x+(j-3)*s,y+i*s,s,s,c);
    });
  }
  function sky(p,bands) {for(let i=0;i<bands.length;i++)p.r(0,i*H/bands.length,W,Math.ceil(H/bands.length)+1,bands[i]);}
  function tower(p,x,floor) {
    const y=floor-76;p.r(x-11,y+20,23,56,"#542d40");p.r(x-9,y+20,17,56,"#a3564d");
    p.r(x+5,y+21,4,54,"#793c46");p.r(x-11,y+20,22,3,"#e3996d");
    p.r(x-13,y+17,26,3,"#743f49");p.r(x-11,y+16,23,2,"#f0aa76");
    p.p([[x-12,y+16],[x-8,y+12],[x-6,y+6],[x,y+1],[x+5,y+6],[x+8,y+12],[x+12,y+16]],"#734c55");
    p.l(x-10,y+15,x,y+2,"#eca875",2);p.r(x-1,y-2,2,6,"#d99d72");p.r(x,y-7,1,6,"#f8ce90");
    p.o(x,y+30,8,8,"#6a414b");p.o(x,y+30,7,7,"#ffcf84");p.o(x,y+30,5,5,"#f7dfa1");
    p.r(x,y+26,1,5,"#75474d");p.l(x,y+30,x+3,y+32,"#75474d");
    for(let i=0;i<3;i++){p.r(x-7+i*6,y+48,3,14,"#70434b");p.r(x-7+i*6,y+48,2,10,"#ffc681");}
    for(let i=0;i<13;i++)p.r(x-9+(i*11)%16,y+39+i*2,3,1,"#be7764");
    p.r(x-12,y+41,25,2,"#e3a276");p.r(x-12,y+66,25,2,"#efab77");
  }
  function city(p,y,seed,lit) {
    for(let x=-5,i=0;x<W;i++){const w=7+Math.floor(noise(i,seed)*18),h=5+Math.floor(noise(i,seed+1)*20);
      p.r(x,y-h,w,h+1,lit?"#403144":"#31324c");p.r(x,y-h,w,1,lit?"#9c6671":"#70607a");
      for(let j=0;j<Math.floor(w/4);j++)for(let k=0;k<Math.floor(h/5);k++)
        if(noise(i+j*3,k+seed)>.49)p.r(x+2+j*4,y-h+3+k*5,2,2,lit?"#efb578":"#dfaf85");
      x+=w+1;
    }
  }
  function room(p) {
    sky(p,["#3f2339","#542739","#672e48","#71324e","#743950","#593349"]);
    p.r(0,0,W,7,"#381e32");p.r(0,7,W,2,"#aa5365");p.r(0,10,W,2,"#683349");
    for(let k=0;k<5;k++){p.r(222+k*18,16,2,102,"#794052");p.r(225+k*18,16,1,102,"#985063");}
    p.r(32,16,191,109,"#432639");p.r(35,19,185,101,"#955869");
    p.r(39,23,176,92,"#312c46");p.r(39,23,176,40,"#3d3657");p.r(39,63,176,23,"#53415a");
    for(let i=0;i<36;i++)p.r(41+noise(i,3)*172,25+noise(i,4)*38,1,1,"#bd9da5");
    // All silhouettes outside the window are clipped to the opening.
    p.r(39,94,176,20,"#503645");
    for(let i=0;i<23;i++){const h=5+noise(i,9)*11; p.r(39+i*8,105-h,8,h+9,"#533b50");p.r(40+i*8,104-h,5,1,"#b78986");if(i%3)p.r(41+i*8,107-h,2,3,"#d9a77b");}
    tower(p,77,111);
    for(const x of [38,111,172,212]){p.r(x,22,5,94,"#432d43");p.r(x,22,2,94,"#cd8c8a");}
    p.r(38,51,178,4,"#5a3c4b");p.r(38,51,178,1,"#c69896");p.r(30,115,192,6,"#a96a76");p.r(28,114,196,2,"#e0a19a");
    p.r(0,123,W,5,"#5d3449");p.r(0,126,W,2,"#cc7a86");p.r(0,128,W,48,"#754052");
    for(let i=-2;i<12;i++){const x=i*31;p.p([[x,129],[x+17,129],[x-27,176],[x-54,176]],i%2?"#64374a":"#83495a");p.l(x+18,129,x-25,175,"#a9606a");}
    p.p([[69,145],[216,145],[251,165],[37,165]],"#6c3a4b");
    p.p([[72,145],[213,145],[239,160],[48,160]],"#a6576d");
    p.p([[75,147],[210,147],[229,157],[58,157]],"#8b485e");
    for(let i=0;i<28;i++)p.r(49+i*7,161,3,3,"#c67a7b");
    for(const [x,w] of [[0,33],[221,99]]){p.r(x,12,w,111,"#6a304b");
      for(let k=0;k<w;k+=12){p.r(x+k,13,5,109,"#803750");p.r(x+k+2,13,3,104,"#9c4360");p.r(x+k+6,13,2,109,"#552b43");}}
    p.r(287,118,33,8,"#512f43");p.r(290,126,4,17,"#472b3d");p.r(314,126,4,19,"#402a3e");
    p.r(279,114,41,6,"#976374");p.r(281,114,38,2,"#cd9296");
  }
  const balloons=[[22,42,7,10,0],[34,27,8,10,1],[19,22,8,9,0],[43,45,7,9,0],
    [28,56,8,10,1],[47,32,7,9,0],[243,32,8,10,0],[254,21,8,10,1],
    [265,34,8,10,0],[240,51,8,10,1],[254,47,7,10,0],[273,19,7,9,0]];
  function roomAir(p,t) {
    for(let i=0;i<31;i++){const x=41+(noise(i,32)*170+t*(1+i%3))%171,y=25+(noise(i,34)*84+t*(3+i%4))%85;
      if(![38,111,172,212].some(k=>x>=k&&x<=k+4)&&!(y>50&&y<55))p.r(x,y,1,1,i%4?"#ceabbc":"#f2d9d4");}
    balloons.forEach(([x,y,rx,ry,w],i)=>{const a=Math.round(1.4*Math.sin(t*.8+i)),b=Math.round(Math.sin(t*.73+i*.7));
      const xx=x+a,yy=y+b, end=x<100?34:251;p.l(xx,yy+ry,end,90+(i%3)*3,"#c994a0");
      p.o(xx+1,yy+1,rx,ry,w?"#ae7988":"#77273e");p.o(xx,yy,rx,ry,w?"#dbacb4":"#b93e58");
      p.o(xx-2,yy-2,rx-3,ry-3,w?"#eccdd0":"#d44e65");p.r(xx-rx+2,yy-4,2,4,w?"#fbe5da":"#f995a0");p.r(xx,yy+ry,2,2,w?"#cda2b0":"#bd4a61");});
  }
  function bouquet(p,x,y) {
    p.p([[x-13,y-4],[x+15,y-4],[x+1,y+17]],"#e1a5a5");p.p([[x-13,y-4],[x+2,y+7],[x+1,y+17]],"#b97c8e");
    p.l(x+1,y+7,x+3,y+15,"#759482",2);p.r(x-1,y+10,5,2,"#f9c48e");
    for(let i=0;i<17;i++){const a=i*2.4,r=Math.sqrt(i/17)*12,bx=x+Math.cos(a)*r,by=y+Math.sin(a)*r*.65;
      p.o(bx-1,by,3,3,"#678275");p.o(bx,by,3,3,i%3?"#d77d94":"#ecad91");p.o(bx-1,by-1,2,2,i%3?"#f6b9b6":"#ffe1b3");p.r(bx,by,2,1,i%3?"#cf7d95":"#e6a184");}
  }
  function limb(p,a,b,c,edge,fill,w) {p.l(...a,...b,edge,w+2);p.l(...b,...c,edge,w+2);p.l(...a,...b,fill,w);p.l(...b,...c,fill,w);}
  function head(p,x,y,den,kiss) {
    const dir=den?-1:1, flip=a=>[x+a[0]*dir,y+a[1]], poly=(pts,c)=>p.p(pts.map(flip),c);
    const skin=den?"#e9ad99":"#edb29e",rim=den?"#f7c7a8":"#f4c2b1";
    if(!den)poly([[-8,-7],[4,-9],[8,-3],[6,4],[4,10],[0,17],[-7,19],[-11,14],[-9,6]],"#57323b");
    poly([[-6,-7],[3,-8],[7,-4],[7,0],[9,2],[7,3],[6,7],[1,9],[-5,6],[-7,2]],skin);
    poly([[2,-6],[6,-4],[6,1],[8,2],[6,3],[5,6],[1,7]],rim);
    p.r(x+(dir===1?3:-5),y-1,3,1,"#543744");if(!kiss)p.r(x+dir*4,y,1,2,den?"#5c93ac":"#818e59");
    p.r(x+dir*5,y+5,2,1,"#ad6a72");
    const a=den?"#95644f":"#704348",b=den?"#c79668":"#975b53",h=den?"#edbd7c":"#b57960";
    poly([[-8,-6],[-5,-10],[2,-10],[6,-8],[7,-5],[4,-4],[1,-5],[-2,-1],[-4,-2],[-5,5],[-8,3]],a);
    poly([[-7,-6],[-4,-9],[2,-9],[6,-7],[4,-5],[0,-6],[-4,-2],[-7,0]],b);
    p.l(x-dir*5,y-7,x+dir,y-8,h,2);
    if(!den){poly([[-8,-2],[-5,0],[-5,7],[-2,13],[-5,19],[-8,15],[-9,10]],a);p.l(x-7,y+3,x-7,y+12,b,2);}
  }
  function proposalActors(p,t,yes) {
    const knee=smooth(.52,1.56,t)*(1-smooth(.94,1.83,yes)), close=smooth(1.00,2.1,yes);
    const open=smooth(1.40,1.96,t)*(1-smooth(.55,1.06,yes)), slip=smooth(.16,.88,yes);
    const dx=mix(180,153,close), dy=83+knee*27+close*3, ax=141+close*1.5, ay=91;
    const skin="#e9ad99",dark="#754958",pants="#d1b3b0",shirt="#f0d7d0";
    // The film is framed with Dasha on the left and Denis lowering his right knee on the right.
    p.o(146,151,15,3,"#754658");p.o(180,151,18,3,"#754658");
    const hip=[dx+2,dy+37-knee*11],kneeb=[dx+4+knee*12,134+knee*13],footb=[dx+7+knee*17,148];
    const kneef=[dx-3-knee*10,134-knee*4],footf=[dx-5-knee*12,148];
    limb(p,hip,kneeb,footb,"#8c6975","#b99ba2",6);limb(p,hip,kneef,footf,"#92717b",pants,7);
    for(const [fx,fy] of [footb,footf]){p.r(fx-6,fy-1,10,3,"#c8afaa");p.r(fx-7,fy+2,11,2,"#886b71");p.r(fx-6,fy,5,1,"#f2d6c6");}
    const shoulder=[dx-2,dy+15], ds=dy+11, db=dy+37-knee*11;
    p.p([[dx-6,ds],[dx+5,ds],[dx+10,ds+8],[dx+8,db+1],[dx-7,db],[dx-9,ds+9]],"#a57f8a");
    p.p([[dx-5,ds],[dx+4,ds],[dx+8,ds+7],[dx+6,db-1],[dx-7,db-1],[dx-7,ds+6]],shirt);
    p.l(dx+6,ds+7,dx+5,db-3,"#d6aeb2",2);p.r(dx-3,ds-4,6,6,skin);
    const darkcloth="#392d3e";p.p([[ax-5,ay+27],[ax+6,ay+27],[ax+7,130],[ax+5,149],[ax+1,149],[ax,133],[ax-2,150],[ax-7,150],[ax-6,132]],darkcloth);
    p.l(ax+3,130,ax+2,145,"#604352",2);p.r(ax-8,148,8,3,"#533b48");p.r(ax+1,148,8,3,"#533b48");
    p.r(ax-3,ay+6,6,8,"#d5988e");p.p([[ax-5,ay+11],[ax+4,ay+11],[ax+7,ay+20],[ax+5,ay+30],[ax-6,ay+30],[ax-8,ay+19]],"#332a38");
    p.l(ax-5,ay+12,ax-3,ay+18,"#b47f85");p.r(ax-5,ay+28,11,2,"#9b6b74");
    head(p,ax,ay,false,close>.75);head(p,dx,dy,true,close>.75);
    const give=smooth(.15,.80,t),gasp=smooth(1.15,1.85,t)*(1-smooth(.06,.68,yes));
    const hand=[mix(ax+5,ax+15,slip*(1-close)),mix(ay+27,ay+23,slip)-gasp*21-close*20];
    limb(p,[ax+4,ay+13],[ax+4+gasp*5,ay+24-gasp*7],hand,"#a56f78","#edb39e",3);
    const bqx=mix(dx-13,ax-11,give),bqy=mix(dy+18,ay+25,give);
    limb(p,[ax-5,ay+14],[ax-8,ay+28],[bqx+2,bqy+8],"#a77078","#ecb39f",3);
    const kh=[mix(dx-14,ax+14,slip),mix(dy+20,ay+23,slip)];
    if(close>.02){kh[0]=mix(kh[0],ax-4,close);kh[1]=mix(kh[1],ay+16,close);}
    limb(p,shoulder,[dx-4-knee*2,dy+24-close*8],kh,dark,skin,3);
    p.l(dx-3,dy+14,dx-3,dy+18,shirt,6);
    if(t<.68||give>.09)bouquet(p,bqx,bqy);
    if(open>.01){p.r(kh[0]-5,kh[1]-3,8,4,"#402a3a");p.r(kh[0]-4,kh[1]-3,6,1,"#be8495");p.r(kh[0]-4,kh[1]-2-4*open,6,Math.max(1,3*open),"#7e5266");
      p.r(kh[0]-2,kh[1]-4,2,1,"#ffe4a3");
      if(open>.85&&yes<0)star(p,kh[0]-2,kh[1]-5,"#f5cb91",Math.sin(t*1.9)>.15?2:1);}
    if(yes>=0&&close<.98){const q=smooth(.1,.85,yes),xx=mix(kh[0]-2,hand[0],q),yy=mix(kh[1]-4,hand[1]-1,q);
      p.r(xx,yy,2,2,"#ffd28b");star(p,xx,yy-1,"#fff0c1",yes<1.17?2:1);}
    if(gasp>.5||close>.62){heart(p,ax-9,ay-18-(t*3%6),close>.62?"#f6a0ad":"#eda0ae");if(close>.62)heart(p,ax+10,ay-24-(t*2%5),"#ffd3be");}
  }

  function night(p) {
    sky(p,["#1e213d","#292641","#322b49","#443449","#543b50","#4c3a50","#38314b","#262c46"]);
    for(let i=0;i<114;i++){const x=noise(i,14)*W,y=noise(i,15)*119;p.r(x,y,1,1,i%4?"#988298":"#e4beaa");if(i%21===0)star(p,x,y,"#bf9ba6",1);}
    p.o(274,28,8,8,"#edd9a6");p.o(278,25,7,7,"#2b2944");
    p.p([[0,117],[27,111],[47,117],[74,106],[100,110],[132,102],[164,114],[189,107],[217,111],[249,100],[277,109],[305,105],[320,109],[320,135],[0,135]],"#554455");
    city(p,133,7,false);
    p.r(0,134,W,42,"#34364c");p.r(0,133,W,2,"#a17a86");
    for(let i=0;i<105;i++){const y=139+noise(i,55)*37;p.r(noise(i,52)*W,y,2+noise(i,26)*13,1,i%5?"#4a455b":"#977285");}
    // The long bridge recedes along the Kama. Thin amber reflections break over the river.
    for(let i=0;i<5;i++){const x=188+i*29,y=133-i;p.r(x,y,3,7,"#655566");p.r(x-1,y+6,5,1,"#9d7984");}
    p.l(180,133,319,128,"#ac8890",2);p.l(180,135,319,130,"#524251");
    for(let i=0;i<10;i++){const x=182+i*15,y=132-i*.55;p.r(x,y-3,1,3,"#665362");p.r(x-1,y-4,2,1,"#f3c59b");p.r(x-1,140-i*.43,4,1,"#8d7783");}
    // An embankment cuts across the Kama; its lamps reflect in broken horizontal strokes.
    p.l(0,148,65,136,"#393342",2);p.l(0,146,65,134,"#d1a5a0");
    for(let i=0;i<7;i++){const x=5+i*9, y=145-i*1.6;p.r(x,y-6,1,6,"#393141");p.r(x-1,y-7,3,2,"#ffe3ad");p.r(x-1,y+5,4,1,"#ae8183");}
    p.p([[0,162],[37,151],[67,153],[92,150],[120,158],[160,151],[210,160],[255,153],[287,159],[320,150],[320,176],[0,176]],"#3a3547");
    p.l(0,161,37,151,"#907989",2);p.l(255,154,289,159,"#907989",2);
    for(const [x,y,h] of [[13,171,31],[29,171,20],[302,173,27],[315,174,42]])PixelKit.fir(p.g,x,y,h);
  }
  function home(p) {
    sky(p,["#555b78","#766a81","#927a87","#ad8990","#d19a91","#edb897","#edc3a8","#c2a8ad"]);
    p.o(234,49,20,20,"#e8b592");p.o(234,49,15,15,"#fbd298");
    p.p([[0,92],[34,68],[53,76],[94,54],[132,80],[165,67],[183,75],[208,65],[234,77],[276,57],[320,77],[320,106],[0,106]],"#9c8493");
    p.p([[0,99],[46,80],[79,89],[111,75],[148,89],[184,75],[212,94],[244,82],[277,90],[308,80],[320,89],[320,117],[0,117]],"#937d88");
    for(let i=0;i<28;i++){const x=i*13+noise(i,6)*4,h=11+noise(i,8)*14;p.p([[x-h*.37,114],[x,110-h],[x+h*.38,114]],i%2?"#79727e":"#807781");}
    p.p([[0,108],[48,104],[103,109],[153,102],[201,109],[240,102],[284,108],[320,103],[320,176],[0,176]],"#e6c6b7");
    p.p([[0,135],[47,121],[93,127],[143,119],[196,126],[244,116],[286,120],[320,115],[320,134],[266,134],[222,132],[171,138],[93,137],[38,147],[0,149]],"#d4b8af");
    p.p([[90,130],[114,128],[139,143],[184,156],[205,176],[148,176],[126,156],[97,146]],"#c99f93");
    p.l(90,133,129,161,"#edccad",2);
    for(let i=0;i<57;i++){const x=noise(i,56)*320,y=126+noise(i,57)*50;p.r(x,y,2+noise(i,58)*5,1,i%3?"#dcbfaf":"#f0d7bc");}
    // The veranda, lit casements and two waiting mugs belong to the dream, not the current map.
    p.r(50,76,108,57,"#815d67");p.r(53,76,69,55,"#ab746c");p.r(123,76,34,54,"#95676a");
    for(let y=83;y<132;y+=5){p.r(52,y,71,1,"#98686a");p.r(124,y,32,1,"#815d65");}
    p.r(132,49,10,26,"#875758");p.r(130,48,14,4,"#e7c9b2");p.r(134,53,4,12,"#ad7066");
    p.p([[43,78],[78,42],[123,46],[163,78],[158,82],[47,82]],"#675260");
    p.p([[46,75],[77,42],[123,45],[158,74],[149,75],[143,69],[113,67],[98,60],[76,52],[54,76]],"#eed5bb");
    p.p([[77,52],[102,75],[49,75]],"#b97e71");p.l(49,75,77,47,"#fff0cc",3);p.l(78,48,106,77,"#f0d5b9",3);
    for(let i=0;i<6;i++)p.r(61+i*4,68-Math.min(i,5-i)*3,3,2,"#c18a78");
    function windowBox(x,y,w,h){p.r(x-2,y-2,w+4,h+4,"#694e58");p.r(x,y,w,h,"#ffd28d");p.r(x+1,y+1,w-2,3,"#ffe3a2");
      p.r(x+1,y+4,2,h-4,"#dc9578");p.r(x+w-4,y+3,3,h-3,"#e6a079");p.r(x+(w>>1),y,2,h,"#9f6b66");
      p.r(x,y+(h>>1),w,2,"#ac7468");p.r(x-3,y+h+1,w+6,3,"#ecd5b7");}
    windowBox(65,91,16,19);windowBox(132,91,15,17);windowBox(73,61,7,7);
    p.r(92,92,18,37,"#70525c");p.r(95,94,12,34,"#ab7868");p.r(97,97,8,11,"#efb67f");p.r(105,115,2,2,"#f9d99d");
    p.r(82,88,42,4,"#7a5661");p.r(82,86,42,3,"#f1d5b9");p.r(84,91,3,37,"#e0ab89");p.r(119,91,3,37,"#d6a387");
    p.r(81,127,45,4,"#7d6067");p.r(80,131,48,3,"#bb9184");p.r(78,134,52,3,"#e8cbb1");
    p.r(82,112,11,2,"#a58279");p.r(113,112,10,2,"#a58279");p.r(114,119,8,2,"#876769");
    p.r(115,116,2,3,"#f4cb9d");p.r(119,116,2,3,"#dd9b89");p.r(88,97,3,5,"#ffd396");
    for(let i=0;i<10;i++){const x=84+i*4,y=89+Math.round(2*Math.sin(i/9*Math.PI));p.r(x,y,2,2,i%2?"#ffd891":"#e9a293");}
    for(const x of [18,34,153,167,278,291,304]){p.r(x,111,3,12,"#9c7d7e");p.r(x-1,110,5,2,"#f1d4b9");}
    for(const [x,w] of [[12,27],[153,21],[269,44]]){p.r(x,115,w,2,"#b08d86");p.r(x,120,w,2,"#b08d86");}
    for(const [x,y,h] of [[11,127,50],[30,122,32],[172,123,26],[300,125,43],[316,128,60]])PixelKit.fir(p.g,x,y,h);
    // A small garden swing, waiting for the family they dream of. Its seat is a moving layer.
    p.l(267,95,257,125,"#89757b",3);p.l(283,95,294,125,"#8f787c",3);
    p.l(267,95,272,124,"#ad8b85",2);p.l(283,95,278,124,"#ad8b85",2);
    p.r(263,93,23,3,"#946e70");p.r(262,92,25,2,"#f3d9ba");
    // Stems with rose hips: spring waiting beneath the snow.
    for(const [x,y] of [[45,136],[51,136],[156,134],[161,135],[283,138]]){p.l(x,y,x-4,y-8,"#8a6e70");p.l(x-2,y-4,x+2,y-8,"#977b72");p.r(x-4,y-9,2,2,"#cf8580");p.r(x+2,y-9,2,2,"#de9690");}
  }
  function family(p,t,petAge,still) {
    const sx=207,sy=145,trot=still?0:Math.sin(t*.58)*6,catX=253+trot;
    const sway=still?0:Math.round(Math.sin(t*.85)*2);
    p.l(270,96,270+sway,114,"#9c7d7a");p.l(280,96,280+sway,114,"#9c7d7a");
    p.r(268+sway,114,15,2,"#926b6d");p.r(268+sway,114,15,1,"#e3b496");
    const g=p.g;Sprites.draw(g,"denis",sx,sy,{season:"spring",direction:"down",scale:1.55,pose:"smile"});
    Sprites.draw(g,"dasha",sx+21,sy,{season:"spring",direction:"down",scale:1.48,pose:"smile"});
    p.l(sx+7,sy-19,sx+11,sy-16,"#a36e69",3);p.l(sx+11,sy-16,sx+15,sy-19,"#e2ab8e",3);p.r(sx+10,sy-17,3,2,"#ffcfad");
    Sprites.draw(g,"twix",catX,sy+3,{direction:trot>0?"left":"right",scale:1.12,pose:petAge<1.6?"pet":(still||Math.abs(trot)>4.4?"sit":undefined),
      frame:still?0:Math.floor(t*4)%4,moving:!still,timeMs:t*1000});
    for(let i=0;i<12;i++){const x=81+i*4+(i>8?1:0),y=88+Math.round(Math.sin(i*.32)*2);if((Math.floor(t*.65)+i)%4===0)star(p,x,y,"#f9ce94",1);}
    if(petAge>=0&&petAge<2.1)for(let i=0;i<3;i++){const a=still?.45:petAge;heart(p,catX+(i-1)*7,sy-20-(i%2)*5-a*8,i%2?"#d37f83":"#e39892");}
  }

  function buildPlate(stage) {
    const c=document.createElement("canvas");c.width=W;c.height=H;
    const g=c.getContext("2d",{alpha:false});g.imageSmoothingEnabled=false;
    const p=pen(g);p.g=g;[room,night,home][stage](p);return c;
  }
  function collectPhotos(data) {
    const entries=[],seen=new Set();
    function add(item,label) {
      if(!item||item.placeholder||item.isPlaceholder)return;
      const src=typeof item==="string"?item:item.src||item.fullSrc||item.path||item.url||item.file||item.full||item.thumbnail||item.thumb;
      if(typeof src!=="string"||!src.trim()||/placeholder|(?:^|\/)empty(?:[.-]|\/)/i.test(src))return;
      let u;try{u=new URL(src,document.baseURI);}catch{return;}
      if(u.origin!==location.origin||!/\.(?:jpe?g|png|webp|avif)$/i.test(u.pathname)||seen.has(u.href))return;
      seen.add(u.href);entries.push({src,caption:typeof item==="string"?label:item.caption||item.alt||item.title||label});
    }
    for(const m of data?.memories||[])for(const photo of Array.isArray(m?.photos)?m.photos:[])add(photo,m.title||"Из нашего атласа");
    for(const photo of proposal)add(photo,photo.caption);
    return entries;
  }
  function makeHeartPath() {
    // Equal arclength spacing, including around the notch and narrow bottom tip.
    const all=[],length=[0];for(let i=0;i<=480;i++){const a=i/480*TAU,s=Math.sin(a);
      const x=16*s*s*s,y=-(13*Math.cos(a)-5*Math.cos(a*2)-2*Math.cos(a*3)-Math.cos(a*4));
      all.push([x*4.25,y*3.48]);if(i)length.push(length[i-1]+Math.hypot((x*4.25)-all[i-1][0],(y*3.48)-all[i-1][1]));}
    return q=>{const target=((q%1+1)%1)*length[480];let a=0,b=480;
      while(b-a>1){const m=(a+b)>>1;if(length[m]<target)a=m;else b=m;}
      const f=(target-length[a])/(length[b]-length[a]);return [mix(all[a][0],all[b][0],f),mix(all[a][1],all[b][1],f)];};
  }
  const alongHeart=makeHeartPath();
  const colors=[["#ef9eae","#ffdbb0"],["#edac83","#ffdc97"],["#c091b7","#f7d0cf"]];
  function showBurst(p,b,age,still) {
    const pal=colors[b.hue],a=still?.60:age;
    if(a<.26&&!still){const f=a/.26,x=mix(b.x+7,b.x,f),y=mix(144,b.y,f);p.l(x+1,y+5,x,y,pal[0],1);p.r(x,y,2,2,pal[1]);return;}
    const v=clamp((a-.25)/1.20),rad=3+(1-Math.pow(1-v,2))*b.r;
    for(let n=0;n<16;n++){const h=n*TAU/16+b.angle,rr=rad*(n%2?.72:1),xx=b.x+Math.cos(h)*rr,yy=b.y+Math.sin(h)*rr+v*v*8;
      if(v>.72&&(n+Math.floor(v*18))%3===0)continue;
      p.l(b.x+Math.cos(h)*(rr-2),b.y+Math.sin(h)*(rr-2)+v*v*8,xx,yy,pal[n%2],1);if(n%4===0&&v<.78)p.r(xx,yy,2,1,pal[1]);}
  }
  function thumbnail(g,img,x,y,w,h) {
    const sc=Math.max(w/img.naturalWidth,h/img.naturalHeight),sw=w/sc,sh=h/sc;
    g.drawImage(img,Math.max(0,(img.naturalWidth-sw)*.5),Math.max(0,(img.naturalHeight-sh)*.32),sw,sh,x,y,w,h);
  }
  function printCard(p,card,entry,focus) {
    const g=p.g,scale=card.scale||1,w=Math.round(13*scale),h=Math.round(14*scale),left=Math.round(card.x-w/2),top=Math.round(card.y-h/2);
    if(focus){p.r(left-2,top-2,w+4,h+4,"#efb88d");}
    p.r(left+1,top+2,w,h,"#573f55");p.r(left,top,w,h,"#f7ddbe");p.r(left+1,top+1,w-2,h-4,"#af7989");
    if(entry?.img?.naturalWidth)thumbnail(g,entry.img,left+1,top+1,w-2,h-4);else heart(p,card.x,card.y-3,"#dfb5a7");
    p.r(left+2,top+h-2,Math.max(2,w/3),1,"#d7a99b");
  }
  function el(tag,cls,txt) {const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;}
  function btn(cls,txt){const n=el("button",cls,txt);n.type="button";return n;}

  function createBook(ctx, exit, finish) {
    const {layer,data,play}=ctx, ctl=new AbortController(), {signal}=ctl;
    const on=(n,k,fn,opt={})=>n.addEventListener(k,fn,{...opt,signal});
    const mq=matchMedia("(prefers-reduced-motion: reduce)");
    let still=Boolean(ctx.reducedMotion||mq.matches), stage=0, t=0, yesAt=Infinity, revealed=false, petAt=-Infinity;
    let frame=0,last=null,dead=false,modalKind="",viewIndex=0,focusBack=null,selected=0,keyFocus=false;
    let serial=0,nextAuto=2.5,lastLaunch=-Infinity,lastBoom=-Infinity,gesture=null,pendingSpring=null;
    let bursts=[],trails=[],slots=[],springs=new Map(),plates=[];
    const photos=collectPhotos(data), bank=new Map();
    const book=el("article","ddf-book");book.setAttribute("aria-label","Финал зимнего атласа");
    book.innerHTML='<header class="ddf-head"><div class="ddf-imprint"><i aria-hidden="true"></i><span>ЗИМНИЙ АТЛАС</span><em>/</em><span>ПОСЛЕСЛОВИЕ</span></div><div class="ddf-ruler" aria-label="Три части"><i></i><i></i><i></i></div><div class="ddf-exit-slot"></div></header>'+
      '<div class="ddf-spread"><figure class="ddf-plate"><div class="ddf-platehead"><span class="ddf-fig"></span><i></i><span>ПЕРМЬ</span></div><div class="ddf-well"><div class="ddf-surface" tabindex="0"><canvas width="320" height="176" aria-hidden="true"></canvas><div class="ddf-keepsakes" hidden></div><div class="ddf-seal" aria-hidden="true" hidden><b>06</b><span>ЛЕТ</span></div></div></div><figcaption class="ddf-hint"></figcaption></figure>'+
      '<section class="ddf-page" aria-label="История и действия"><div class="ddf-eyebrow"></div><h2 class="ddf-title" tabindex="-1"></h2><p class="ddf-sub" hidden></p><p class="ddf-copy" aria-live="polite"></p><div class="ddf-actions"></div></section></div>'+
      '<footer class="ddf-foot"><span>ДЕНИС &amp; ДАША</span><i></i><span class="ddf-folio"></span></footer>';
    layer.classList.add("ddf-layer");layer.append(book);
    const $=s=>book.querySelector(s), surface=$(".ddf-surface"),canvas=surface.querySelector("canvas");
    const g=canvas.getContext("2d",{alpha:false});g.imageSmoothingEnabled=false;const p=pen(g);p.g=g;
    const headExit=$(".ddf-exit-slot"),actions=$(".ddf-actions"),heading=$(".ddf-title"),copy=$(".ddf-copy"),sub=$(".ddf-sub");
    const gallery=$(".ddf-keepsakes"),seal=$(".ddf-seal"),ruler=$(".ddf-ruler");
    const main=btn("ddf-btn ddf-primary"),aux=btn("ddf-btn ddf-secondary"),cat=btn("ddf-cat");
    cat.setAttribute("aria-label","Погладить Твикса");cat.title="Погладить Твикса";cat.hidden=true;surface.append(cat);
    const dlg=el("dialog","ddf-dialog");dlg.setAttribute("aria-label","Страница атласа");
    const modalHead=el("div","ddf-dialoghead"),modalTitle=el("h3","ddf-modaltitle"),close=btn("ddf-btn ddf-secondary","Закрыть");
    const modalBody=el("div","ddf-modalbody"),modalNav=el("div","ddf-modalnav"),prev=btn("ddf-btn ddf-secondary","←"),next=btn("ddf-btn ddf-secondary","→"),counter=el("span","ddf-counter");
    prev.setAttribute("aria-label","Предыдущее фото");next.setAttribute("aria-label","Следующее фото");
    modalHead.append(modalTitle,close);modalNav.append(prev,counter,next);dlg.append(modalHead,modalBody,modalNav);book.append(dlg);
    function sound(...keys) {
      const known=window.SFX_DATA?.events;const k=known?keys.find(v=>known.includes(v)):keys[0];
      if(k&&!dead)play?.(k);
    }
    function fetchPrint(entry) {
      if(!entry)return null;let img=bank.get(entry.src);if(img)return img;
      img=new Image();bank.set(entry.src,img);
      img.onload=()=>{if(!dead&&still)draw();};
      img.onerror=()=>{img.onload=null;img.onerror=null;if(entry.src!==PHOTO1&&entry.src!==PHOTO2)img.src=PHOTO1;};
      img.src=entry.src;return img;
    }
    proposal.forEach((item,i)=>{
      const b=btn("ddf-polaroid ddf-print-"+(i+1));b.setAttribute("aria-label","Открыть фото: "+item.caption);
      const im=el("img");im.src=item.src;im.alt=item.caption;im.draggable=false;
      b.append(im,el("span","",i?"02 / КОЛЬЦО":"01 / БУКЕТ"));gallery.append(b);
      on(b,"click",()=>openPhoto(photos.findIndex(v=>new URL(v.src,document.baseURI).href===new URL(item.src,document.baseURI).href),b));
    });
    function updateViewer() {
      const entry=photos[viewIndex];if(!entry)return;
      const pic=el("img","ddf-fullprint");pic.src=entry.src;pic.alt=entry.caption;pic.draggable=false;
      const label=el("p","ddf-photocaption",entry.caption);modalBody.replaceChildren(pic,label);
      counter.textContent=String(viewIndex+1).padStart(2,"0")+" / "+String(photos.length).padStart(2,"0");
    }
    function openDialog(kind,launcher) {
      if(modalKind)return false;
      modalKind=kind;focusBack=launcher||surface;dlg.dataset.kind=kind;
      if(frame)cancelAnimationFrame(frame);frame=0;last=null;
      dlg.showModal();close.focus({preventScroll:true});return true;
    }
    function openPhoto(i,launcher,slot=null) {
      if(!photos.length||!openDialog("photo",launcher))return;viewIndex=clamp(i,0,photos.length-1);
      modalTitle.textContent="Фотография из атласа";modalNav.hidden=photos.length<2;pendingSpring=slot;updateViewer();
    }
    function openLetter() {
      if(!openDialog("letter",aux))return;modalTitle.textContent="Финальное письмо";modalNav.hidden=true;
      aux.setAttribute("aria-expanded","true");
      const source=data?.epilogue?.letter?.trim();
      const lines=source?source.split(/\n\s*\n/):LETTER;
      const body=lines.map(line=>el("p","",line));
      // The supplied draft already includes its own signature. Keep the original
      // keepsakes as a postscript, not a second or competing letter.
      if(!source)body.push(el("p","ddf-signature","Твой Денис"));
      else if(data.epilogue.letterDraft)body.push(el("p","","P. S. Наше «Хммм» в ВК, «Амкар», коробочка, в которой лежало кольцо… Как много уместилось в эти шесть лет."));
      modalBody.replaceChildren(el("small","ddf-letterdate","ПЕРМЬ / 02.01.2027"),...body);
      sound("paper","ui_page");
    }
    function shutDialog() {if(!dlg.open)return;dlg.close();afterDialog();}
    on(close,"click",shutDialog);on(dlg,"click",e=>{if(e.target===dlg){const r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)shutDialog();}});
    on(dlg,"cancel",e=>{e.preventDefault();shutDialog();});
    function afterDialog(){if(dead||dlg.open||!modalKind)return;const was=modalKind;modalKind="";aux.setAttribute("aria-expanded","false");
      if(was==="photo"&&pendingSpring!==null&&!still)springs.set(pendingSpring,{dx:0,dy:-9,vx:0,vy:0,scale:1.55,vs:0});
      pendingSpring=null;modalBody.replaceChildren();if(focusBack?.isConnected)focusBack.focus({preventScroll:true});
      focusBack=null;last=null;draw();wake();
    }
    on(dlg,"close",afterDialog);
    const cycle=d=>{viewIndex=(viewIndex+d+photos.length)%photos.length;updateViewer();};
    on(prev,"click",()=>cycle(-1));on(next,"click",()=>cycle(1));
    function releasePointer() {if(gesture&&book.hasPointerCapture?.(gesture.id))book.releasePointerCapture(gesture.id);gesture=null;}
    function setStage(which) {
      releasePointer();stage=which;t=0;last=null;yesAt=Infinity;revealed=false;petAt=-Infinity;selected=0;keyFocus=false;
      nextAuto=2.55;lastLaunch=lastBoom=-Infinity;bursts=[];trails=[];slots=[];springs.clear();pendingSpring=null;book.dataset.stage=["proposal","heart","family"][which];delete surface.dataset.gesture;
      gallery.hidden=true;seal.hidden=which!==1;cat.hidden=which!==2;main.disabled=false;aux.hidden=true;aux.removeAttribute("aria-expanded");
      heading.textContent=TITLES[which];$(".ddf-eyebrow").textContent=["01 / ВЕЧЕР У ОКНА","02 / ГОДОВЩИНА","03 / ЭПИЛОГ"][which];
      $(".ddf-fig").textContent=["ИЛЛЮСТРАЦИЯ 01","ИЛЛЮСТРАЦИЯ 02","ИЛЛЮСТРАЦИЯ 03"][which];
      $(".ddf-folio").textContent=["01 / 03","02 / 03","03 / 03"][which];
      Array.from(ruler.children).forEach((n,i)=>n.classList.toggle("ddf-mark",which===i));
      sub.hidden=which!==1;sub.textContent=which===1?"2 января — ровно 6 лет вместе":"";
      exit.textContent=which===2?"Вернуться в Пермь":"Пропустить";
      exit.classList.toggle("ddf-primary",which===2);exit.classList.toggle("ddf-skip",which!==2);
      actions.replaceChildren();if(which!==2)headExit.append(exit);
      surface.setAttribute("role",which===2?"group":"button");surface.tabIndex=which===2?-1:0;
      if(which===0){
        copy.textContent="За окном светятся часы. Денис опускается на одно колено и открывает маленькую коробочку. Даша протягивает ему руку.";
        main.textContent="Сказать «Да!»";actions.append(main);
        surface.setAttribute("aria-label","Сцена предложения. Сказать «Да!»");
        $(".ddf-hint").textContent="У окна / Пионы, шары и маленькая коробочка";
      }else if(which===1){
        copy.textContent="Над Камой зажигается салют. Коснись неба, чтобы добавить свой огонь, или открой фотографию в сердце.";
        main.textContent="Эпилог: Крепкая семья →";aux.textContent="Финальное письмо";aux.hidden=false;aux.setAttribute("aria-expanded","false");
        actions.append(aux,main);
        $(".ddf-hint").textContent="Коснись снимка, чтобы рассмотреть. Потяни и отпусти.";
        surface.setAttribute("aria-label","Сердце из фотографий. Стрелками выбери снимок, нажми Ввод, чтобы открыть.");
        const count=Math.max(24,Math.min(48,photos.length));
        slots=Array.from({length:count},(_,i)=>({x:0,y:0,scale:1,index:i%photos.length,slot:i}));
        burst(70,49,!still,false);burst(248,52,false,false);
      }else{
        copy.textContent="Две кружки на крыльце, маленькие качели в саду, Твикс у двери. Мы мечтаем однажды посмотреть на этот дом и сказать: «Это всё наше».";
        aux.textContent="Посмотреть финал снова";aux.hidden=false;actions.append(exit,aux);
        $(".ddf-hint").textContent="Твикс рядом с крыльцом. Его можно погладить.";
        surface.setAttribute("aria-label","Будущий дом, Денис и Даша держатся за руки у крыльца.");
      }
      book.dataset.motion=still?"reduced":"full";heading.focus({preventScroll:true});draw();wake();
    }
    function accept() {
      if(stage!==0||yesAt!==Infinity)return;
      yesAt=still?0:Math.max(t,1.77);main.disabled=true;main.textContent="Да!";
      copy.textContent="Даша говорит «да». Денис бережно надевает кольцо ей на палец.";
      sound("ui_achievement","ui_hearts","action_hearts");if(still)showKeepsakes();
      draw();wake();
    }
    function showKeepsakes() {
      if(revealed)return;revealed=true;gallery.hidden=false;main.disabled=false;main.textContent="Далее →";
      copy.textContent="Кольцо на пальце. Они прижимаются друг к другу, и всё, кроме этого мгновения, отступает. Вот каким его запомнила камера.";
      $(".ddf-hint").textContent="Два снимка с того вечера. Коснись рамки, чтобы открыть.";
      surface.setAttribute("role","group");surface.tabIndex=-1;
      surface.setAttribute("aria-label","Две фотографии вечера предложения");sound("ui_hearts","action_hearts");
    }
    on(main,"click",()=>{if(stage===0&&!revealed){accept();return;}if(stage<2){sound("ui_page");setStage(stage+1);}});
    on(aux,"click",()=>{if(stage===1)openLetter();else if(stage===2){sound("ui_page");setStage(0);}});
    on(cat,"click",()=>{petAt=t;sound("ui_hearts","action_hearts");$(".ddf-hint").textContent="Твикс потянулся к ладони. Кажется, он уже дома.";draw();wake();});
    on(surface,"click",e=>{if(stage===0&&!e.target.closest("button")){if(revealed){sound("ui_page");setStage(1);}else accept();}});
    function burst(x,y,audible,user) {
      const i=serial++,b={x:clamp(x,6,W-6),y:clamp(y,7,H-8),at:t,r:14+noise(i,77)*14,hue:i%3,angle:noise(i,72)*.75,audible,sounded:false};
      if(bursts.length>=(still?4:9))bursts.shift();bursts.push(b);
      if(audible&&t-lastLaunch>.42){sound("ui_firework_launch","firework_launch");lastLaunch=t;}
      if(still&&audible){sound("ui_firework","firework");b.sounded=true;}
      if(user)surface.setAttribute("data-gesture","firework");
    }
    function picturePoint(e) {
      const r=surface.getBoundingClientRect();
      // The paper outside the plate is also a launch surface. Map it across the sky.
      if(gesture?.paper||(!gesture&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))){
        const whole=book.getBoundingClientRect();return {x:clamp((e.clientX-whole.left)/whole.width)*W,y:clamp((e.clientY-whole.top)/whole.height)*H,inside:false};}
      return {x:clamp((e.clientX-r.left)/r.width)*W,y:clamp((e.clientY-r.top)/r.height)*H,inside:e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom};
    }
    function pick(pt) {if(!pt.inside)return null;const ratio=W/surface.getBoundingClientRect().width,hit=Math.max(8,22*ratio);
      let result=null,best=Infinity;for(const c of slots){const d=Math.hypot(pt.x-c.x,pt.y-c.y);if(d<=hit+1&&d<best){result=c;best=d;}}return result;}
    function addTrail(a,b) {const steps=Math.min(18,Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/3)));
      for(let i=1;i<=steps;i++)trails.push({x:mix(a.x,b.x,i/steps),y:mix(a.y,b.y,i/steps),at:t,i:serial+i});
      if(trails.length>112)trails.splice(0,trails.length-112);
    }
    on(book,"pointerdown",e=>{if(stage!==1||modalKind||gesture||e.isPrimary===false||e.button!==0||e.target.closest("button,dialog"))return;
      const q=picturePoint(e),c=pick(q);gesture={id:e.pointerId,x:e.clientX,y:e.clientY,last:q,point:q,paper:!q.inside,card:c,moved:false};
      if(c){selected=c.slot;springs.delete(c.slot);}keyFocus=false;
      if(book.setPointerCapture)try{book.setPointerCapture(e.pointerId);}catch{/* Synthetic pointer without an active device. */}
      if(e.cancelable)e.preventDefault();
    });
    on(book,"pointermove",e=>{if(!gesture||gesture.id!==e.pointerId)return;const a=gesture,q=picturePoint(e);
      if(Math.hypot(e.clientX-a.x,e.clientY-a.y)>5)a.moved=true;
      if(a.moved){addTrail(a.last,q);surface.dataset.gesture=a.card?"lifted":"trail";}a.last=q;a.point=q;draw();
    });
    function endGesture(e,cancelled=false){if(!gesture||gesture.id!==e.pointerId)return;const a=gesture,q=a.point;releasePointer();
      if(a.card){
        if(!cancelled&&!a.moved){openPhoto(a.card.index,surface,a.card.slot);}
        else if(a.moved&&!still)springs.set(a.card.slot,{dx:q.x-a.card.anchorX,dy:q.y-a.card.anchorY,vx:0,vy:0,scale:2.6,vs:0});
        if(a.moved)surface.dataset.gesture="released";
      }else if(!cancelled){burst(q.x,q.y,true,true);}
      draw();wake();}
    on(book,"pointerup",e=>endGesture(e));on(book,"pointercancel",e=>endGesture(e,true));
    on(book,"lostpointercapture",e=>{if(gesture?.id===e.pointerId)endGesture(e,true);});
    on(book,"keydown",e=>{
      if(modalKind){if(modalKind==="photo"&&["ArrowRight","ArrowLeft"].includes(e.key)){e.preventDefault();cycle(e.key==="ArrowRight"?1:-1);}return;}
      if(e.key==="Escape"){e.preventDefault();exit.click();return;}
      if(stage===1&&e.target===surface&&["ArrowRight","ArrowLeft","ArrowUp","ArrowDown"].includes(e.key)){
        e.preventDefault();selected=(selected+(e.key==="ArrowRight"||e.key==="ArrowDown"?1:-1)+slots.length)%slots.length;keyFocus=true;
        surface.setAttribute("aria-label","Фото: "+photos[slots[selected].index].caption+". Нажми Ввод, чтобы открыть.");draw();return;}
      if((e.key==="Enter"||e.key===" ")&&!e.repeat&&!e.target.closest("button")){
        if(stage===0){e.preventDefault();if(revealed){sound("ui_page");setStage(1);}else accept();}
        else if(stage===1&&e.target===surface){e.preventDefault();openPhoto(slots[selected].index,surface,selected);}
      }
    });
    function update(dt) {
      if(stage===0&&yesAt!==Infinity&&t-yesAt>=1.95)showKeepsakes();
      if(stage!==1)return;
      if(!still&&t>=nextAuto){const i=serial;burst(i%2?34+noise(i,1)*57:224+noise(i,2)*65,18+noise(i,5)*48,true,false);nextAuto=t+2.35+noise(i,10)*1.15;}
      for(const b of bursts)if(b.audible&&!b.sounded&&t-b.at>.26){b.sounded=true;if(t-lastBoom>.42){lastBoom=t;sound("ui_firework","firework");}}
      if(!still){bursts=bursts.filter(b=>t-b.at<1.46);trails=trails.filter(v=>t-v.at<.62);}
      for(const [i,s] of springs){
        // Substeps keep a released print stable even when Safari skips a frame.
        for(let left=dt;left>.00001;){const h=Math.min(left,1/90);left-=h;
          s.vx+=(-144*s.dx-20*s.vx)*h;s.vy+=(-144*s.dy-20*s.vy)*h;s.vs+=(-144*(s.scale-1)-20*s.vs)*h;
          s.dx+=s.vx*h;s.dy+=s.vy*h;s.scale+=s.vs*h;}
        if(Math.max(Math.abs(s.dx),Math.abs(s.dy),Math.abs(s.scale-1)*10,Math.abs(s.vx)*.1,Math.abs(s.vy)*.1)<.06)springs.delete(i);
      }
    }
    function paintHeart(){
      for(const b of bursts)showBurst(p,b,t-b.at,still);
      for(const v of trails){const age=still?.12:t-v.at;p.r(v.x,v.y+(still?0:age*4),age<.22?2:1,1,v.i%3?"#efb1a3":"#ffe1a0");}
      const breath=still?1:1+.018*Math.sin(t*1.35),orbit=still?0:t/65;
      // A fine thread connects the photographs, so the shape reads even from across a room.
      let before=null;for(let i=0;i<=104;i++){const xy=alongHeart(i/104),point=[160+xy[0]*breath,77+xy[1]*breath];
        if(before)p.l(...before,...point,"#bc8194");before=point;}
      const raised=[];
      for(const c of slots){const i=c.slot,xy=alongHeart(i/slots.length+orbit),s=springs.get(i);
        c.anchorX=160+xy[0]*breath;c.anchorY=77+xy[1]*breath;c.x=c.anchorX+(s?.dx||0);c.y=c.anchorY+(s?.dy||0);c.scale=s?.scale||1;
        if(gesture?.card===c&&gesture.moved){c.x=gesture.point.x;c.y=gesture.point.y;c.scale=2.6;raised.push(c);}
        else if(s)raised.push(c);
        // Very large libraries remain fully browsable in the viewer; each circuit brings in the next folios.
        c.index=(i+Math.floor(orbit)*slots.length)%photos.length;
        const entry=photos[c.index];entry.img=fetchPrint(entry);
        if(!s&&!(gesture?.card===c&&gesture.moved))printCard(p,c,entry,keyFocus&&selected===i);
      }
      for(const c of raised)printCard(p,c,photos[c.index],true);
    }
    function draw() {
      if(dead)return;const base=plates[stage]||(plates[stage]=buildPlate(stage));g.drawImage(base,0,0);
      if(stage===0){const yes=yesAt===Infinity?-9:still?2.16:t-yesAt;roomAir(p,still?0:t);proposalActors(p,still?2.16:t,yes);}
      else if(stage===1)paintHeart();
      else family(p,still?0:t,petAt===-Infinity?Infinity:still?.45:t-petAt,still);
    }
    function tick(now){frame=0;if(dead||document.hidden||modalKind||still)return;const dt=last===null?0:Math.min(.10,Math.max(0,(now-last)/1000));
      last=now;t+=dt;update(dt);draw();wake();}
    function wake(){if(!dead&&!frame&&!document.hidden&&!modalKind&&!still)frame=requestAnimationFrame(tick);}
    on(document,"visibilitychange",()=>{if(frame)cancelAnimationFrame(frame);frame=0;last=null;if(!document.hidden){draw();wake();}});
    on(mq,"change",e=>{still=e.matches;book.dataset.motion=still?"reduced":"full";if(frame)cancelAnimationFrame(frame);frame=0;last=null;
      if(still){springs.clear();releasePointer();if(stage===0&&yesAt!==Infinity)showKeepsakes();}draw();wake();});
    on(window,"pagehide",finish,{once:true});
    setStage(0);
    return ()=>{dead=true;if(frame)cancelAnimationFrame(frame);frame=0;releasePointer();ctl.abort();if(dlg.open)dlg.close();
      for(const img of bank.values())img.onload=img.onerror=null;bank.clear();plates.length=0;springs.clear();bursts.length=trails.length=slots.length=0;
      book.remove();layer.classList.remove("ddf-layer");};
  }

  window.ProposalEpilogue={async start(host){
    return host.runScene(async ctx=>{
      // The native page keeps the existing chapter-12 fast exit and host mode. Its real
      // button travels with the illustrated spread; no duplicate IDs, polling or fake clicks on entry.
      const sheet=document.getElementById("story-layer"),native=sheet?.querySelector("#sheet-next");
      const useSheet=Boolean(native&&host.showPage),exit=useSheet?native:btn("","Пропустить");
      const owner=exit.parentNode,after=exit.nextSibling,oldClass=exit.className,oldText=exit.textContent;
      let settle;const localEnd=new Promise(resolve=>{settle=resolve;});
      const completion=useSheet?host.showPage({kind:"epilogue",kicker:"ЗИМНИЙ АТЛАС / ПОСЛЕСЛОВИЕ",
        title:ctx.data?.epilogue?.title||"2 января 2027 — 6 лет вместе",body:"Предложение, годовщина и наш дом.",action:"Пропустить"}):localEnd;
      if(useSheet)sheet.hidden=true;else exit.addEventListener("click",settle,{once:true});
      exit.className="ddf-btn";const finish=()=>{if(useSheet)exit.click();else settle();};
      let dispose;try{
        if(ctx.signal?.aborted){finish();return;}
        ctx.signal?.addEventListener("abort",finish,{once:true});dispose=createBook(ctx,exit,finish);
        await completion;
      }finally{
        ctx.signal?.removeEventListener("abort",finish);
        if(useSheet){owner.insertBefore(exit,after?.parentNode===owner?after:null);exit.className=oldClass;exit.textContent=oldText;}
        else exit.removeEventListener("click",settle);
        dispose?.();
      }
    });
  }};
})();
