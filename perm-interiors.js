(() => {
  "use strict";
  // A room is one foot-anchored 416 x 176 stage. Signs and controls are DOM;
  // the furniture, actors and their shadows share one unsmoothed pixel plane.
  const W=416,H=176,ink="#303341",cream="#fce8bc",round=Math.round;
  const clamp=(n,l,h)=>Math.max(l,Math.min(h,n));
  const gymIds=new Set(["treadmill","bench","true_machine","kettlebell","bar"]);
  const ritual={drinks:false,buns:false,premium:false};
  const prop=(type,x,y,w,d)=>({type,x,y,w,d});
  const spot=(id,x,y,label)=>({id,x,y,label});
  const rooms={
    yard:{n:"01",title:"Квартира",sub:"Дом и двор",accent:"#e7b389",floor:"wood",wall:"#e1dac6",floorCol:"#ccb9a0",seam:"#b5a48e",
      props:[prop("sofa",145,87,68,16),prop("phone",222,113,26,10),prop("bed",293,84,48,15),prop("tray",353,116,29,8)],
      signs:[],spots:[spot("twix",65,131,"Погладить Твикса"),spot("movie",145,103,"Кино под пледом"),spot("delivery",222,129,"Заказать доставку"),spot("rps",353,132,"Чей сегодня лоток?")]},
    river:{n:"02",title:"Стадион «Звезда»",sub:"Амкар Пермь",accent:"#ed9a88",floor:"grass",wall:"#afcdd3",floorCol:"#65946b",seam:"#64876a",
      props:[],signs:[[207,38,"АМКАР ПЕРМЬ"]],spots:[spot("penalty",208,137,"Попади в девятку")]},
    pavilion:{n:"03",title:"Магнит",sub:"Ритуал перед Ареной · магазин",accent:"#f1948a",floor:"stone",wall:"#e2dbcc",floorCol:"#d3c3a9",seam:"#bcaf9c",
      props:[prop("aisle",85,101,64,14),prop("aisle",171,113,54,14),prop("till",310,104,75,18)],
      signs:[[309,35,"КАССА"]],spots:[spot("snacks",310,122,"Взять чипсы и напитки")]},
    garden:{n:"04",title:"Пекарня «Чудо»",sub:"Ритуал перед Ареной · пекарня",accent:"#edbe80",floor:"wood",wall:"#e7c499",floorCol:"#c89b73",seam:"#ae835f",
      props:[prop("case",191,102,107,18),prop("baketable",67,135,32,14),prop("plant",352,106,16,6)],
      signs:[[190,28,"СЕГОДНЯ ИЗ ПЕЧИ"]],spots:[spot("buns",191,120,"Купить тёплые булочки")]},
    arcade:{n:"05",title:"Арена 24/7",sub:"Компьютерный клуб · PREMIUM",accent:"#ee8799",floor:"carpet",wall:"#382a37",floorCol:"#45333f",seam:"#3a2e3a",
      props:[prop("pc",155,91,58,14),prop("pc",234,91,58,14),prop("clubtable",342,123,33,12)],
      signs:[[326,37,"PREMIUM · 5 часов"]],spots:[spot("clutch",192,111,"Сесть за два ПК")]},
    square:{n:"06",title:"10studio",sub:"Танцевальная студия",accent:"#e5ba91",floor:"wood",wall:"#e7d9c6",floorCol:"#d2aa84",seam:"#b58f70",
      props:[prop("benchseat",359,99,66,8)],signs:[[365,32,"10studio"]],spots:[spot("dance",139,119,"Танцевать у зеркала")]},
    fitness:{n:"07",title:"DDX Fitness",sub:"ЦУМ · спортивный этаж",accent:"#ee9a63",floor:"stone",wall:"#55445f",floorCol:"#514952",seam:"#453e4a",
      props:[prop("treadmill",92,88,58,21),prop("bench",188,94,59,15),prop("true_machine",294,88,51,18),
        prop("kettlebell",77,142,38,10),prop("bar",226,141,49,12),prop("burger",352,137,53,13)],
      signs:[[88,31,"ОТЕЛЬ УРАЛ"],[281,27,"DDX athletic"],[350,109,"Вкусно — и точка"]],
      spots:[spot("treadmill",92,104,"Бег 100 м"),spot("bench",188,110,"Жим лёжа"),spot("true_machine",294,105,"Жим ногами"),
        spot("kettlebell",77,157,"Гиря"),spot("bar",226,157,"Протеиновый шейкер"),spot("burger",352,154,"Бургер после зала")]}
  };
  function rect(g,x,y,w,h,c){g.fillStyle=c;g.fillRect(round(x),round(y),round(w),round(h));}
  function line(g,x,y,X,Y,c,n=1){const a=Math.max(1,Math.ceil(Math.abs(X-x)),Math.ceil(Math.abs(Y-y)));
    for(let i=0;i<=a;i++)rect(g,x+(X-x)*i/a,y+(Y-y)*i/a,n,n,c);}
  function oval(g,x,y,a,b,c){for(let j=-b;j<=b;j++){const v=Math.floor(a*Math.sqrt(Math.max(0,1-j*j/(b*b+.01))));rect(g,x-v,y+j,2*v+1,1,c);}}
  function edge(g,x,y,w,h,c){rect(g,x,y,w,1,c);rect(g,x,y+h-1,w,1,c);rect(g,x,y,1,h,c);rect(g,x+w-1,y,1,h,c);}
  function cube(g,x,y,w,h,top,face,side){rect(g,x+3,y+3,w,h,"#382f3929");rect(g,x,y,w,h,face);rect(g,x,y,w,3,top);rect(g,x+w-3,y+2,3,h-2,side);rect(g,x,y+h-2,w,2,side);}
  function mat(g,x,y,w,h,a,b){rect(g,x+2,y+2,w,h,"#392f3929");rect(g,x,y,w,h,a);edge(g,x+2,y+2,w-4,h-4,b);}
  function pane(g,x,y,w,h,winter=false){cube(g,x,y,w,h,"#eee1c6","#837c74","#756e6c");rect(g,x+3,y+3,w-6,h-6,"#a4bcc2");
    for(let j=0;j<4;j++)rect(g,x+3,y+3+j*(h-6)/5,w-6,2,["#bdcdd0","#b1c6c8","#abbfc6","#a4b9bf"][j]);
    for(let i=0;i<5;i++){const a=x+4+i*(w-8)/5,b=y+h-7-(i*7%14);rect(g,a,b,(w-8)/6,y+h-6-b,i%2?"#a1999b":"#8e98a3");rect(g,a,b,(w-8)/6,2,winter?"#f1e7d4":"#c8d3cd");}
    if(w>32)rect(g,x+w/2,y+2,2,h-4,"#ede3ca");rect(g,x-1,y+h,w+2,2,"#eee5d3");}
  function jar(g,x,y,c){rect(g,x+1,y-6,4,6,c);rect(g,x+2,y-8,2,2,"#e8dbc4");rect(g,x+1,y-4,4,2,"#e5d7ba");}
  function foliage(g,x,y){cube(g,x-5,y-8,11,8,"#b5876a","#a36e56","#805647");
    for(const [a,b] of [[-8,-10],[-5,-15],[0,-19],[5,-16],[8,-11]]){line(g,x,y-7,x+a,y+b,"#52745e",2);oval(g,x+a,y+b,3,2,b%2?"#86a274":"#607e69");}}
  function roll(g,x,y,k=0){oval(g,x+1,y+1,6,3,"#aa7253");oval(g,x,y,6,3,k%2?"#d4965a":"#deb175");line(g,x-3,y,x-1,y-2,"#f8d59b");rect(g,x+2,y-2,2,1,"#fff0c1");}
  function fries(g,x,y){for(let j=0;j<5;j++)rect(g,x-4+j*2,y-11+j%3,1,7,"#ffce69");rect(g,x-5,y-5,11,6,"#ab5546");rect(g,x-3,y-3,7,2,"#e57c58");}
  function bag(g,x,y){cube(g,x-8,y-15,16,15,"#efd49f","#c69765","#a47352");line(g,x-4,y-15,x-3,y-20,"#9c7356");line(g,x-3,y-20,x+3,y-20,"#c79c71");line(g,x+3,y-20,x+4,y-15,"#987052");rect(g,x-2,y-8,4,3,"#b5684e");}
  function food(g,x,y){roll(g,x-6,y-5);rect(g,x-12,y-4,13,2,"#648c5c");rect(g,x-11,y-2,12,2,"#70483d");rect(g,x-11,y,12,2,"#dfac6a");fries(g,x+10,y+1);}
  function shelf(g,x,y,w,rows,colors){rect(g,x,y,w,rows*13+2,"#776f68");
    for(let n=0;n<rows;n++){rect(g,x+2,y+n*13+1,w-4,10,"#a19886");
      for(let j=0;j<Math.floor((w-3)/7);j++){const h=4+(j*13+n*7)%6,a=x+3+j*7,b=y+11+n*13-h,c=colors[(j*3+n)%colors.length];
        rect(g,a,b,4+j%2,h,c);rect(g,a+1,b+1,2,1,"#f4d8ac");if(j%3===0)rect(g,a,b+h-3,4,1,"#e8d1b3");}
      rect(g,x,y+11+n*13,w,2,"#ded2ba");}}
  function floor(g,d){
    rect(g,0,0,W,H,d.wall);rect(g,0,73,W,103,d.floorCol);
    if(d.floor==="wood"){for(let j=0;j<10;j++){const y=74+j*12;rect(g,0,y,W,1,d.seam);
      for(let x=-60+(j%3)*26;x<W;x+=75){rect(g,x,y,1,12,d.seam);rect(g,x+7,y+6,10+(j*3)%12,1,d.seam+"80");rect(g,x+37,y+3,7,1,d.seam+"75");}}}
    else if(d.floor==="stone"){for(let j=0;j<7;j++){const y=73+j*17;rect(g,0,y,W,1,d.seam);for(let x=(j%2)*18;x<W;x+=36)rect(g,x,y,1,17,d.seam);}}
    else if(d.floor==="carpet"){for(let j=0;j<14;j++)for(let i=0;i<37;i++)rect(g,i*12+j%2*4,74+j*8,3,1,d.seam);}
    rect(g,0,68,W,5,d.seam);rect(g,0,68,W,1,cream);rect(g,0,73,W,2,"#45364430");
  }
  function backdrop(g,id,d){floor(g,d);const r=(...a)=>rect(g,...a);
    if(id==="yard"){
      r(0,3,259,3,"#f4ecd8");for(let i=0;i<12;i++){const x=8+i*8;r(x,36,1,18,"#c7c1af");r(x,44,8,1,"#d1c9b8");}
      for(let j=0;j<4;j++){const x=7+j*21;cube(g,x,13,20,20,"#f8f6df","#e9e9d8","#babdb1");edge(g,x+2,15,15,15,"#cecec1");r(x+15,24,1,5,"#7d8382");}
      cube(g,5,50,87,22,"#c6b8a4","#eeeadd","#bfbcb1");r(5,49,87,3,"#b8a78d");
      for(let x=14;x<89;x+=18){r(x,55,1,15,"#c6c4b8");r(x+4,55,6,1,"#787e7a");}
      r(48,52,15,17,"#9b9f9b");r(50,56,11,9,"#60686b");r(19,47,14,2,"#818d8d");line(g,25,47,25,42,"#817f78",2);r(26,42,4,2,"#817f78");jar(g,81,48,"#aaa483");
      pane(g,102,12,61,44);for(const x of [100,153]){r(x,10,12,47,"#d7c6a9");for(let j=0;j<3;j++)r(x+2+j*4,11,1,44,"#c4b294");}
      cube(g,173,54,62,18,"#c6ac8b","#ac9378","#816e61");r(181,21,48,29,ink);r(184,24,42,23,"#526672");r(201,50,5,4,ink);r(195,53,17,2,ink);
      r(241,45,2,25,"#7e7569");r(234,69,16,2,"#807567");for(let j=0;j<8;j++)r(237-j/2,36+j,11+j,1,"#e4bb82");
      r(255,1,103,67,"#d7beaf");for(let i=0;i<11;i++)for(let j=0;j<6;j++){const x=257+i*10+(j%2)*4,y=6+j*10;
        r(x,y,3,2,"#aa8483");r(x+2,y-1,2,2,"#ca9692");r(x,y+2,1,2,"#9c9982");}
      pane(g,267,12,42,38);for(const x of [262,303]){r(x,9,10,42,"#824857");r(x+2,10,2,39,"#9b5b67");r(x+6,10,1,39,"#673e4f");}
      cube(g,329,15,27,54,"#c6ad94","#b19b83","#8b776a");r(342,16,1,50,"#8a776a");r(339,39,1,5,cream);r(345,39,1,5,cream);
      for(let j=0;j<6;j++)for(let i=0;i<5;i++){r(363+i*11,7+j*10,10,9,"#dad9cc");}
      pane(g,370,19,37,48);r(373,22,14,42,"#bcc8c5");r(390,22,12,42,"#b0c1bd");line(g,373,47,383,26,"#d6e0d8");r(386,22,2,42,"#8c9795");r(383,38,2,7,"#686f71");
      mat(g,101,89,85,32,"#b49a7e","#d6b79c");mat(g,263,87,64,16,"#a28b81","#d1ada1");
    }else if(id==="river"){stadium(g);}
    else if(id==="pavilion"){r(0,8,W,12,"#bc5352");r(0,20,W,2,"#f7e6cb");for(const x of [8,42,76]){pane(g,x,26,31,42);shelf(g,x+3,36,25,2,["#88a99a","#c98c76","#f4dac0"]);}
      shelf(g,124,27,114,3,["#bc7064","#97a670","#83a9bb","#dca45d","#8c7c97"]);cube(g,271,22,78,26,"#cf6c62","#ad4f4e","#96494c");
      for(const x of [13,122,230,352]){r(x,3,45,3,"#fff4d8");r(x+2,6,41,1,"#dcb998");}shelf(g,359,30,51,3,["#7d957c","#d1ae77","#c78577"]);}
    else if(id==="garden"){for(let j=0;j<7;j++)for(let i=0;i<24;i++)r(i*19-j%2*8,8+j*9,17,7,j%2?"#dbb794":"#dfbd9e");
      for(const x of [17,65]){cube(g,x,19,42,44,"#ac9380","#9e8572","#765f57");r(x+4,25,33,24,"#685450");r(x+6,29,29,15,"#b47854");for(let k=0;k<3;k++)roll(g,x+11+k*8,40,k);r(x+9,52,23,2,cream);}
      cube(g,141,17,100,21,"#a37b5e","#775c51","#71544d");pane(g,286,13,63,43);
      for(const x of [128,191,252]){r(x,0,1,11,"#79645b");for(let j=0;j<6;j++)r(x-2-j,12+j,5+j*2,1,"#8e6e5c");r(x-6,18,14,2,"#f9d79c");}
      foliage(g,387,69);mat(g,150,108,81,14,"#997257","#c39672");}
    else if(id==="arcade"){for(const x of [4,86,174,263,401]){r(x,3,4,65,"#5a3443");r(x+1,6,1,58,"#c65f72");}line(g,7,16,110,5,"#eab16d",2);line(g,112,5,207,16,"#f6cf84",2);
      line(g,208,16,293,5,"#c37282",2);r(278,25,99,25,"#1d1b27");edge(g,279,26,97,23,"#944c61");
      for(let j=0;j<4;j++)for(let i=0;i<7;i++)r(12+i*11+(j%2)*4,34+j*7,8,2,"#523542");mat(g,97,78,162,28,"#352438","#813b50");}
    else if(id==="square"){mirror(g);pane(g,7,19,28,40);r(4,17,4,44,"#cba394");r(34,17,4,44,"#cba394");cube(g,340,20,53,22,"#caa796","#b68f7e","#a58073");
      for(let x=70;x<324;x+=79){r(x,5,45,3,"#fff4d9");r(x+4,9,37,1,"#d4c0aa");}
      for(const x of [87,134,182,226]){r(x-5,123,10,1,"#bb9276");r(x,120,1,7,"#bb9276");}foliage(g,403,75);}
    else if(id==="fitness"){r(0,4,W,3,"#3d3347");for(let x=0;x<W;x+=52){line(g,x,14,x+17,4,"#a27bad",2);r(x+17,4,23,2,"#f2a15b");}
      pane(g,13,17,149,47,true);r(37,34,107,25,"#b1aaab");r(37,34,107,2,"#e6e7d9");
      for(let j=0;j<3;j++)for(let i=0;i<14;i++)r(40+i*7,39+j*6,4,3,(i*3+j)%5?"#737f8b":"#dcc398");
      r(15,59,145,3,"#e5e5d9");for(const x of [17,59,102,143])r(x,19,3,44,"#786779");r(13,64,149,2,"#a97bb0");
      for(let x=175;x<397;x+=28){r(x,16,2,48,"#806781");}r(232,18,98,19,"#402e47");r(235,19,92,2,"#e89854");
      for(let i=0;i<12;i++){const x=182+i*17;r(x,53,12,2,"#a3a0a9");r(x,49,3,10,"#292b37");r(x+9,49,4,10,"#292b37");r(x+1,49,1,4,"#858290");}r(177,60,208,3,"#252834");r(183,64,4,8,"#33333e");r(375,64,4,8,"#33333e");
      mat(g,36,118,86,31,"#413a47","#735d68");mat(g,148,72,81,30,"#423b48","#796573");}
    if(id!=="river"){mat(g,185,158,43,11,id==="arcade"?"#654153":"#a68a73",id==="arcade"?"#aa6577":"#d6bd91");for(let k=0;k<6;k++)r(189+k*6,161,2,5,id==="arcade"?"#7f4e63":"#b9a183");}
  }
  function details(g,id){
    const r=(...a)=>rect(g,...a);
    // Floor reflections have a stepped silhouette instead of a soft blur.
    function pool(x,y,w,h,tint){for(let j=0;j<h;j++){const skew=Math.floor(j*.65);r(x-skew,y+j,w+skew,1,tint);}}
    if(id==="yard"){pool(112,75,31,32,"#fff4c328");pool(272,84,19,24,"#ffdfb526");
      for(let j=0;j<4;j++)for(let i=0;i<8;i++){const x=108+i*10+(j%2)*2,y=95+j*6;
        r(x-1,y,3,1,"#b6a08b");r(x,y-1,1,3,"#b6a08b");}
      // A printed throw, folded tea towel, two mugs, a radiator and wall clock.
      for(let i=0;i<9;i++){r(109+i*5,61,3,7,"#d4cbb8");r(109+i*5,61,1,6,"#eee2cb");}
      for(const x of [70,76]){r(x,46,4,3,"#e8dcc5");r(x+4,46,1,2,"#bca489");}
      r(27,52,10,7,"#a4aaa2");r(29,52,1,6,"#c0c3b9");r(33,52,1,6,"#c0c3b9");
      oval(g,246,18,6,6,"#9f8c79");oval(g,246,18,5,5,"#f1e4c9");line(g,246,18,246,15,"#826c61");line(g,246,18,249,19,"#826c61");}
    if(id==="river"){r(158,32,100,11,"#773d4b");r(158,32,100,1,"#efe0c4");r(163,42,90,1,"#9f5a60");
      for(const x of [47,88,296,344]){r(x,67,13,4,"#454b51");r(x+2,68,8,1,"#b8c2bc");}
      for(const x of [5,399]){line(g,x,85,x,96,"#e2ddbf");r(x,84,6,3,"#ae5361");}
      for(let i=0;i<13;i++){const x=19+i*31;r(x,75,20,2,i%3?"#d2d7c6":"#a95c61");}}
    if(id==="pavilion"){for(let j=0;j<3;j++){const x=240+j*7;cube(g,x,58,8,11,"#edd3ab","#ac8870","#8c6f5e");r(x+3,60,1,7,"#d2b292");}
      for(const x of [10,38]){r(x,69,21,2,"#947e6a");for(let j=0;j<5;j++)r(x+2+j*4,68,2,2,"#b2a08c");}
      r(271,47,78,2,"#dc9c7d");r(18,107,9,2,"#cbb99f");r(22,109,4,5,"#cbb99f");}
    if(id==="garden"){for(const x of [112,119,126]){line(g,x,62,x+4,44,"#aa8155");for(let j=0;j<4;j++){r(x+1+j%2,46+j*3,3,2,"#d4a65d");}}
      cube(g,108,58,20,12,"#be976c","#a98262","#8e705a");for(const a of [109,113,117,121])r(a,60,1,8,"#d0a778");
      pool(287,74,31,46,"#ffe6b32c");for(let i=0;i<5;i++){r(25+i*9,155,4,1,"#c29872");r(136+i*13,88,2,1,"#d7ad81");}}
    if(id==="arcade"){for(const x of [7,388]){r(x,34,16,36,"#211e2c");edge(g,x+1,36,14,30,"#5b384a");
        for(const y of [42,56]){oval(g,x+8,y,5,5,"#713b57");oval(g,x+8,y,3,3,"#352b3e");r(x+6,y-3,3,1,"#ba6581");}r(x+3,68,4,1,"#bd897f");}
      for(let i=0;i<9;i++){r(40+i*5,63,3,2,"#724d5c");}for(let j=0;j<3;j++)r(100,109+j*2,167,1,j===1?"#523647":"#4a3342");
      pool(153,93,26,23,"#9e486722");pool(225,93,25,24,"#c3627524");}
    if(id==="square"){pool(48,73,53,44,"#ffdfae32");pool(190,73,42,23,"#ffe2b221");
      for(const x of [340,350]){r(x,63,6,6,"#96889b");r(x+1,61,4,2,"#a89bac");}
      // Shoe cubbies and two pairs, rather than a second interaction.
      cube(g,373,53,24,16,"#c9ad8b","#ac9278","#907866");r(375,57,20,8,"#8d796f");
      for(const x of [376,382,389]){r(x,62,5,2,"#ded2bc");r(x,61,2,2,"#9da4a0");}}
    if(id==="fitness"){pool(20,73,33,37,"#c6afbf20");for(let j=0;j<4;j++)r(6,123+j*4,13-j*2,1,"#936b83");
      for(const x of [191,208,225,242,259,276,293,310,327,344,361]){r(x-3,47,2,8,"#706b78");r(x+4,47,2,8,"#736b7a");r(x-2,49,6,1,"#a4a1a1");}
      r(381,73,19,5,"#3e3644");r(383,71,16,2,"#a27d80");r(387,69,8,2,"#b1a2a3");}
  }
  function vendor(g,x,y,baker){const r=(a,b,w,h,c)=>rect(g,x+a,y+b,w,h,c);
    r(-4,-21,8,9,"#8c6858");r(-3,-19,7,6,"#d8a580");r(1,-17,1,1,"#55474b");
    r(-5,-13,11,12,baker?"#e6d9bb":"#bb6460");r(-2,-12,6,10,baker?"#a58065":"#e7d6bf");r(-1,-8,4,2,baker?"#c7a687":"#c3ab93");
    r(-6,-9,3,5,"#e2b18a");r(4,-9,3,5,"#d19c7e");if(baker){r(-5,-22,11,3,"#f0e2c4");r(-4,-25,8,4,"#f8ead0");}
  }
  function mirror(g){cube(g,44,14,282,50,"#ddc9ae","#879a9d","#af9c8a");rect(g,47,18,276,43,"#b7cac8");
    for(let i=0;i<5;i++){const x=49+i*55;rect(g,x+3,20,45,17,"#d4ddd0");rect(g,x+3,38,45,14,"#d0bfa5");line(g,x+9,52,x+27,20,"#dce4d9",2);rect(g,x+52,18,2,43,"#889c9b");}
    rect(g,41,60,287,3,"#bd9676");for(const x of [51,151,248,316])rect(g,x,63,2,5,"#927c69");}
  function stadium(g){const r=(...a)=>rect(g,...a);r(0,0,W,47,"#aecbd7");
    for(const [x,y,w] of [[5,15,37],[128,9,47],[263,16,30],[350,8,47]]){r(x,y,w,2,"#d8e5e3");r(x+8,y-2,w/2,2,"#deebe7");}
    for(const [x,h,w,c] of [[24,23,29,"#bcaaa6"],[66,26,47,"#c0aa9f"],[117,22,22,"#acaca9"],[297,31,34,"#c79177"],[339,34,32,"#b7846e"],[376,23,32,"#b8a59b"]]){
      r(x,46-h,w,h,c);for(let j=0;j<h-6;j+=6)for(let k=3;k<w-2;k+=6)r(x+k,48-h+j,3,3,"#87929b");}
    r(229,5,21,35,"#d5d4cb");r(249,7,5,32,"#9ba6ab");r(232,3,12,2,"#b5bdbe");for(let j=0;j<7;j++)for(let i=0;i<3;i++)r(232+i*5,7+j*4,2,2,"#89959b");
    for(let j=0;j<4;j++){const y=44+j*6;r(0,y,W,5,["#bd736d","#e5d7c6","#a25756","#e4d7c4"][j]);for(let i=0;i<75;i++){
      const x=i*6+(j%2)*2;r(x,y+1,4,3,["#b54a50","#eff0db","#39434a","#cc6d67"][(Math.floor(i/6)+j)%4]);if((i*3+j)%5===0)r(x+1,y,2,2,"#755c5a");}}
    for(const x of [18,99,283,373])line(g,x,43,x-9,69,"#e4be84",2);
    r(0,69,W,4,"#778c90");r(0,73,W,6,"#b7b7a4");r(0,79,W,97,"#719b6f");
    for(let j=0;j<5;j++)r(0,81+j*20,W,10,"#78a373");for(let i=0;i<85;i++)r((i*73+11)%W,82+(i*29+6)%92,2,1,"#86aa7a");
    line(g,100,81,75,120,"#dbe1bf",2);line(g,75,120,340,120,"#dbe1bf",2);line(g,340,120,314,81,"#dbe1bf",2);
    for(let j=0;j<49;j++){const x=183+j,y=120+Math.sqrt(Math.max(0,1-((x-207)/25)**2))*8;r(x,y,1,1,"#e6e5c4");}r(205,145,5,2,"#ebeace");
    for(const x of [10,396]){r(x,18,2,43,"#78828c");line(g,x+1,25,x+6,21,"#77818b");r(x-5,14,17,5,"#72818d");for(let j=0;j<4;j++)r(x-3+j*4,15,2,2,"#f7eccd");}
  }
  function actor(g,id,x,y,dir="down",fr=0,opts={}){Sprites.draw(g,id,x,y,{season:"summer",direction:dir,frame:fr,...opts});}
  function seated(g,id,x,y,dir="down",headset=false){
    const c=Sprites.tile(id,"summer",dir,0);g.drawImage(c,0,0,32,25,round(x)-16,round(y)-25,32,25);
    if(headset){rect(g,x-5,y-8,11,7,"#2e2c34");rect(g,x-5,y-8,2,6,"#49444c");rect(g,x-5,y-20,10,2,"#f1ebdc");rect(g,x-6,y-19,2,6,"#eee7d9");rect(g,x+4,y-19,3,6,"#fdf8e8");rect(g,x+3,y-12,3,1,"#b6b5b4");}}
  function stadiumLife(g,s){const a=s.game?.state,f=a?.flight,cheer=a?.cheer||0;
    for(const [x,y,c] of [[61,54,"#a8434c"],[107,59,"#f4e3d4"],[315,53,"#ac4853"]]){const wob=round(Math.sin(s.artTime*3+x)*(cheer?3:1));line(g,x,y,x-1,y-9,"#6b5f60");rect(g,x-1,y-9,9,3,c);rect(g,x+7,y-8+wob,3,2,c);}
    const jump=cheer?Math.abs(Math.sin(cheer*12))*5:0;g.save();g.translate(76,60-jump);g.scale(.67,.67);actor(g,"dasha",0,0,"down",0);
    rect(g,-12,-15,23,3,"#b14953");for(const x of [-11,10])rect(g,x,-14,2,5,cream);g.restore();
    // Displace the rear mesh only; the fixed white posts stay planted.
    const warp=f?.landed&&f.goal?Math.sin((f.u-.49)*18)*Math.max(0,1-(f.u-.49)*2)*3:0;
    for(let x=145;x<=271;x+=7)line(g,x,58,x+3+warp,94,"#dce1ce");
    for(let y=59;y<95;y+=6)line(g,147,y,269,y+warp,"#dadfc9");rect(g,144,56,128,3,"#faf5d8");
    rect(g,144,56,3,41,"#f3eed4");rect(g,269,56,3,41,"#f3eed4");
    const x=round(a?.keeper??(207+Math.sin(s.artTime*1.6)*26)),y=93;oval(g,x+1,y,6,2,"#4f795d");rect(g,x-3,y-19,6,6,"#c49773");
    rect(g,x-4,y-13,8,9,"#d6a649");line(g,x-4,y-12,x-8,y-15,"#e5bf66",2);line(g,x+3,y-12,x+8,y-16,"#e5bf66",2);
    rect(g,x-9,y-16,3,3,cream);rect(g,x+8,y-17,3,3,cream);rect(g,x-4,y-5,3,6,"#354751");rect(g,x+2,y-5,3,6,"#354751");}
  function fixture(g,o,s){const {type:k,x,y,w}=o,r=(a,b,c,d,e)=>rect(g,x+a,y+b,c,d,e);
    const live=s.game?.state.gameId===k?s.game.state:null,L=live?.lift||0;
    PixelKit.shadow(g,x,y,Math.round(w*.45),3);
    if(k==="sofa"){cube(g,x-32,y-23,64,21,"#c3b9a2","#a89c87","#817765");cube(g,x-28,y-16,56,12,"#d0c0a3","#bcab91","#8d7e6c");
      for(const a of [-34,27])cube(g,x+a,y-16,8,16,"#ccbaa2","#b09c85","#8a796a");r(-29,-2,4,3,"#6b5f55");r(25,-2,4,3,"#6b5f55");
      r(-11,-20,31,19,"#805c4d");for(let j=0;j<6;j++){r(-10,-19+j*3,26,1,j%2?"#96715d":"#a17a65");r(-6+j*4,-19,1,17,"#9c7a64");}}
    else if(k==="bed"){cube(g,x-23,y-21,47,21,"#d3bf9c","#b69c81","#927a68");r(-21,-18,42,13,"#95aa94");for(let j=0;j<4;j++)r(-19+j*10,-17,1,13,"#b5c3a9");r(-20,-20,13,6,"#e2dac6");}
    else if(k==="phone"||k==="baketable"||k==="clubtable"){cube(g,x-w/2,y-16,w,11,"#c2a184",k==="clubtable"?"#69535a":"#ae8b70","#81675e");for(const a of [-w/2+2,w/2-5])r(a,-5,3,6,"#79645b");
      if(k==="phone"){r(-5,-16,10,5,"#41454c");r(-4,-15,7,3,"#9fc9c4");}
      else if(k==="baketable"){roll(g,x-6,y-15);jar(g,x+5,y-15,"#bb8979");}else{jar(g,x-4,y-15,"#9886ad");if(ritual.drinks)bag(g,x+5,y-15);}}
    else if(k==="tray"){cube(g,x-14,y-6,29,7,"#a7ac9f","#8d9f9b","#718682");r(-10,-5,20,3,"#c7b499");
      for(let j=0;j<8;j++)r(-8+j*2,-5+j%2,1,1,"#a7947e");line(g,x+17,y-13,x+11,y-3,"#a97562",2);r(9,-4,5,4,"#bd9279");}
    else if(k==="aisle"){shelf(g,x-w/2,y-22,w,2,["#c78469","#aab480","#87adae","#e8ba74","#907e97"]);r(-w/2,-24,w,3,"#d4c2a3");}
    else if(k==="till"){cube(g,x-38,y-17,76,18,"#cfccba","#bc5851","#914447");r(-35,-15,32,6,"#5d6366");r(-4,-22,14,8,"#474e53");r(-2,-21,10,5,"#b3c5a8");r(18,-23,14,12,"#e9ad67");r(20,-19,10,3,"#c56e52");jar(g,x+12,y-17,"#77a197");}
    else if(k==="case"){cube(g,x-53,y-26,106,27,"#bc926a","#89664e","#694f43");r(-51,-24,102,18,"#cab594");
      for(let j=0;j<2;j++)for(let i=0;i<6;i++)roll(g,x-42+i*16,y-20+j*8,i+j);r(-50,-25,99,2,"#ffe2a0");r(-50,-12,99,2,"#dbc891");
      for(const a of [-51,-2,48])r(a,-25,2,20,"#93897c");line(g,x-44,y-9,x-36,y-24,"#f2dfb6");line(g,x+18,y-8,x+26,y-23,"#ead9b2");}
    else if(k==="plant"){foliage(g,x,y);}
    else if(k==="pc"){cube(g,x-28,y-20,57,14,"#aa5c69","#62414c","#3e303e");r(-23,-6,3,7,"#292631");r(19,-6,3,7,"#292631");
      r(-20,-43,37,22,"#1b2029");r(-18,-41,33,17,"#526b77");r(-17,-40,31,6,"#71929a");r(-15,-32,7,5,"#b1aa8d");line(g,x-7,y-26,x+3,y-35,"#afb4a1");r(-7,-22,13,2,"#33333e");
      r(-19,-16,28,4,"#282334");for(let j=0;j<8;j++)r(-18+j*3,-15,2,1,"#b66d99");r(13,-16,4,3,"#bab5bc");
      if(x>200)seated(g,"dasha",x+1,y-4,"up",true);r(-8,-11,19,14,"#302a36");r(-6,-10,3,10,"#aa515f");r(6,-10,3,10,"#aa515f");r(-4,3,10,2,"#1f202c");
      for(const a of [-12,10]){r(a,-7,3,7,"#211e2a");r(a,-8,4,2,"#ab626e");}
      if(x<200){r(-7,-20,15,12,"#362532");r(-8,-18,3,9,"#ac5967");r(6,-18,3,9,"#923e53");r(-4,-18,8,4,"#513643");r(-3,-17,2,2,"#211d2a");r(1,-17,2,2,"#211d2a");}
      line(g,x-6,y-8,x-2,y-2,"#a05264");line(g,x+6,y-8,x+2,y-2,"#985364");r(0,4,2,4,"#77717e");
      line(g,x,y+7,x-8,y+9,"#272432");line(g,x+1,y+7,x+8,y+9,"#272432");r(-8,9,3,2,"#201e2b");r(7,9,3,2,"#201e2b");}
    else if(k==="benchseat"){cube(g,x-32,y-8,64,7,"#ae8f73","#95745c","#785f53");for(const a of [-27,25])r(a,-2,3,5,"#705950");
      seated(g,"denis",x,y-6,"down");if(s.finishedDance)for(const d of [-1,1])line(g,x+d*4,y-18,x+d*(7+round(Math.sin(s.artTime*10)*2)),y-20,"#e8b289",2);}
    else if(k==="treadmill"){for(const a of [-17,16]){r(a-12,-19,24,21,"#272632");r(a-9,-17,18,17,"#434452");
      for(let j=0;j<4;j++)r(a-7,-15+(j*4+round((live?.stridePhase||0)*8))%16,14,1,"#706976");
      r(a-12,-31,2,25,"#897a89");r(a+9,-31,2,25,"#655d70");r(a-11,-34,22,9,"#332b40");r(a-8,-32,13,4,"#8cb9b3");r(a+6,-32,2,2,"#eb986a");}
      if(live){const f=Math.floor(live.stridePhase*4)%4;actor(g,"denis",x-17,y-3,"up",f);actor(g,"dasha",x+16,y-3,"up",f);}}
    else if(k==="bench"){r(-26,-6,4,7,"#958c98");r(20,-6,3,7,"#958c98");cube(g,x-24,y-12,49,7,"#a78279","#765460","#4d414e");
      for(const a of [-21,16])r(a,-23,3,18,"#817582");if(live){g.save();g.translate(x-8,y-9);g.rotate(-Math.PI/2);g.drawImage(Sprites.tile("denis","summer","down",0),-15,-22,27,26);g.restore();}
      const q=live?round(L*7):0;r(-24,-20-q,46,2,"#b5b6b4");for(const a of [-23,-19,15,19])r(a,-23-q,3,8,"#42414c");if(live){for(const a of [-8,5])line(g,x+a,y-11,x+a+2,y-19-q,"#eab48e",2);}}
    else if(k==="true_machine"){line(g,x-24,y-1,x+20,y-25,"#948794",3);line(g,x-20,y-1,x+22,y-1,"#6e6979",2);
      line(g,x-17,y-8,x-22,y-21,"#bd8c79",5);r(-18,-7,15,4,"#916e76");const sh=round(L*7);line(g,x+1+sh,y-9-sh,x+8+sh,y-18-sh,"#413c4b",4);
      if(live){seated(g,"denis",x-14,y-8,"right");line(g,x-12,y-8,x-4+sh,y-13,"#6d7788",3);line(g,x-4+sh,y-13,x+4+sh,y-13-sh,"#626b7e",3);}}
    else if(k==="kettlebell"){for(const a of [-13,-3,10]){if(live&&a===10)continue;edge(g,x+a-3,y-10,7,6,"#888a83");oval(g,x+a,y-3,5,5,a===10?"#8bad72":"#6c737b");}
      if(live){actor(g,"denis",x+10,y-2,"left");const q=round(L*12);line(g,x+6,y-13,x-2,y-9-q,"#deb08d",2);edge(g,x-5,y-10-q,5,4,"#b6d38e");oval(g,x-3,y-5-q,4,4,"#8dab65");}}
    else if(k==="bar"||k==="burger"){cube(g,x-w/2,y-21,w,21,k==="bar"?"#bb91aa":"#c89e70",k==="bar"?"#806579":"#86725d",k==="bar"?"#645266":"#665e54");
      r(-w/2+3,-6,w-6,2,k==="bar"?"#b4769b":"#d6a45e");if(k==="bar"){for(let j=0;j<3;j++)jar(g,x-12+j*10,y-22,["#c57a8b","#d8b15c","#d1c5b7"][j]);}
      else{food(g,x+3,y-22);r(-25,-36,51,4,"#728d71");r(-25,-32,3,11,"#8b7b66");}}
  }
  const skin=`
.pi-room{--sun:#dfb987;--fog:#b1bfbe;display:flex;flex-direction:column;background:#19262d;color:#f8edd4;font:16px MinecraftPixel,monospace;text-shadow:1px 2px #1c2630;touch-action:none;overflow:hidden}
.pi-room *{box-sizing:border-box}.pi-room button{font:inherit;color:inherit;cursor:pointer;text-shadow:inherit}
.pi-top,.pi-dock{flex:none;display:flex;align-items:center;gap:14px;padding:8px max(16px,env(safe-area-inset-right)) 8px max(16px,env(safe-area-inset-left));position:relative;z-index:2;background:#203036}
.pi-top{border-bottom:2px solid var(--sun);min-height:60px;padding-top:max(8px,env(safe-area-inset-top))}.pi-no{color:var(--sun);border:1px solid #71807a;padding:6px;letter-spacing:.08em;font-size:12px}
.pi-place{min-width:0;flex:1}.pi-place strong,.pi-place small{display:block;font-weight:normal}.pi-place strong{font-size:clamp(17px,2.1vw,30px)}.pi-place small{color:#c1cebf;font-size:clamp(10px,1vw,14px);margin-top:3px}
.pi-btn,.pi-leave,.pi-pad{min-width:44px;min-height:44px;border:2px solid #9fa99b;background:#384b4d;padding:5px 13px;border-radius:2px;box-shadow:0 2px #15242a;line-height:1.15}
.pi-btn:hover,.pi-pad:hover,.pi-leave:hover{background:#465b59}.pi-btn:focus-visible,.pi-pad:focus-visible,.pi-leave:focus-visible,.pi-pin:focus-visible,.pi-hit:focus-visible{outline:2px solid #fff3ac;outline-offset:1px}
.pi-leave{color:#dddcca!important;font-size:14px!important}.pi-vp{flex:1;min-height:0;display:grid;place-items:center;overflow:hidden;background:repeating-linear-gradient(45deg,#16252b 0 7px,#19282d 7px 8px)}
.pi-board{position:relative;isolation:isolate;outline:1px solid #71847b;overflow:hidden;background:#32313a}.pi-art,.pi-layer{position:absolute;inset:0;width:100%;height:100%}.pi-art{display:block;image-rendering:pixelated}.pi-layer{pointer-events:none}
.pi-sign{position:absolute;transform:translate(-50%,-50%);white-space:nowrap;color:#fff0d3;text-shadow:1px 1px #34313b,-1px -1px #34313b;font-size:clamp(9px,1.15vw,19px);letter-spacing:.05em}
.pi-pin,.pi-hit{width:44px;height:44px;position:absolute;transform:translate(-50%,-50%);border:0;background:transparent;pointer-events:auto;padding:0;display:grid;place-items:center;touch-action:manipulation}
.pi-pin b{display:block;width:11px;height:11px;background:var(--sun);border:2px solid #334249;transform:rotate(45deg);box-shadow:1px 1px #f4dfb9}
.pi-pin span{display:none;position:absolute;bottom:32px;background:#23333a;color:#fff1cf;border:1px solid #b5af96;padding:4px 7px;line-height:1.1;white-space:nowrap;font-size:12px}
.pi-pin[data-near="1"] b{background:#fff1b7;border-color:#514729}.pi-pin:hover span,.pi-pin:focus-visible span{display:block}
.pi-vp [hidden],.pi-dock [hidden]{display:none!important}.pi-dock{min-height:82px;padding-bottom:max(8px,env(safe-area-inset-bottom));border-top:1px solid #8a9382}
.pi-copy{min-width:0;flex:1}.pi-badge{display:block;color:var(--sun);font-size:clamp(11px,1vw,15px);letter-spacing:.07em;margin-bottom:4px}.pi-msg{font-size:clamp(13px,1.4vw,20px);line-height:1.18}
.pi-actions{display:flex;gap:5px;flex-shrink:0;align-items:center}.pi-btn{border-color:var(--sun);background:#485451}.pi-btn:disabled{opacity:.52}.pi-room[data-mode="game"] .pi-btn{min-width:126px}
.pi-joy{display:none;position:relative;flex:0 0 60px;width:60px;height:60px;border:2px solid #aeb8a6;background:#314348;border-radius:50%;touch-action:none}
.pi-joy i{position:absolute;width:24px;height:24px;left:calc(50% - 12px);top:calc(50% - 12px);background:#a7b2a1;border:2px solid #d6dac3;border-radius:50%;pointer-events:none}
.pi-pad{min-width:49px;color:#faeccb!important}.pi-pad[data-cue="1"]{background:#54776a;border-color:#f8d68e;box-shadow:inset 0 -3px #d4b674}
.pi-meter{width:72px;height:5px;display:inline-block;background:#536169;vertical-align:middle;margin-left:9px;position:relative}.pi-meter i{position:absolute;left:0;top:0;height:100%;background:var(--sun)}
@media(pointer:coarse){.pi-joy{display:block}.pi-pin span{display:none!important}}
@media(max-height:500px){.pi-top,.pi-dock{gap:9px;padding-top:3px;padding-bottom:3px}.pi-top{min-height:49px}.pi-top .pi-place small{display:none}.pi-top .pi-place strong{font-size:18px}.pi-dock{min-height:62px;padding-bottom:max(3px,env(safe-area-inset-bottom))}.pi-joy{flex-basis:54px;width:54px;height:54px}.pi-msg{font-size:13px}.pi-badge{font-size:10px;margin-bottom:2px}.pi-btn,.pi-leave,.pi-pad{font-size:13px!important}.pi-sign{font-size:10px}}
@media(max-width:600px){.pi-top,.pi-dock{gap:5px;padding-left:7px;padding-right:7px}.pi-dock{flex-wrap:wrap}.pi-actions{max-width:100%}.pi-btn,.pi-pad{padding:4px 6px}.pi-copy{min-width:140px}}
`;
  function el(tag,cl,txt=""){const n=document.createElement(tag);n.className=cl;n.textContent=txt;return n;}
  function replaceText(node,str){if(node.textContent!==str)node.textContent=str;}
  function at(node,x,y){node.style.left=(x*100/W).toFixed(3)+"%";node.style.top=(y*100/H).toFixed(3)+"%";}
  function allowed(d,x,y){return x>=10&&x<=W-10&&y>=(d===rooms.river?86:77)&&y<=H-7&&
    !d.props.some(o=>x+3>o.x-o.w/2&&x-3<o.x+o.w/2&&y+1>o.y-o.d&&y-2<o.y);}
  // Click/tap paths use the same foot collision as the analogue stick. Cut
  // neither through counters nor diagonally across their corners.
  function pathTo(d,from,to){
    const step=4,nx=W/step,idx=(x,y)=>Math.round(y/step)*nx+Math.round(x/step),xy=k=>({x:(k%nx)*step,y:Math.floor(k/nx)*step});
    let start=idx(from.x,from.y);
    if(!allowed(d,xy(start).x,xy(start).y)){const alternatives=[-nx,nx,-1,1,-nx+1,nx-1].map(n=>start+n);const valid=alternatives.find(k=>{const p=xy(k);return allowed(d,p.x,p.y);});if(valid!==undefined)start=valid;}
    const queue=[start],came=new Map([[start,-1]]);let best=start,bestDist=Infinity;
    for(let i=0;i<queue.length;i++){const k=queue[i],p=xy(k),dist=Math.hypot(p.x-to.x,p.y-to.y);
      if(dist<bestDist){best=k;bestDist=dist;}if(dist<3.2)break;
      for(const [dx,dy] of [[0,-1],[1,0],[0,1],[-1,0],[-1,-1],[1,-1],[-1,1],[1,1]]){const X=p.x+dx*step,Y=p.y+dy*step,N=idx(X,Y);
        if(came.has(N)||!allowed(d,X,Y)||!allowed(d,X,p.y)||!allowed(d,p.x,Y))continue;came.set(N,k);queue.push(N);}}
    const result=[];for(let k=best;k!==start&&k!==-1;k=came.get(k))result.push(xy(k));result.reverse();
    if(bestDist<6&&allowed(d,to.x,to.y))result.push({x:to.x,y:to.y});return result;
  }
  function dancePose(g,x,y,lane,t,reflect=false){const dirs=["left","down","up","right"],dx=[-5,-2,2,5][lane]||0,dy=lane<0?0:Math.round(Math.sin(t*7)*2);
    g.save();g.translate(round(x),round(y+dy));if(reflect)g.scale(-1,1);
    actor(g,"dasha",dx,0,lane<0?"down":dirs[lane],lane<0?0:(lane%3+1));
    if(lane>=0){const sign=lane<2?-1:1;line(g,dx+sign*3,-12,dx+sign*8,-15,"#e3ac87",2);
      line(g,dx+sign*8,-15,dx+sign*(lane%2?7:11),lane%2?-21:-13,"#edbd93",2);}
    g.restore();}
  function heart(g,x,y,c){rect(g,x-3,y-2,2,2,c);rect(g,x+1,y-2,2,2,c);rect(g,x-3,y,6,2,c);rect(g,x-2,y+2,4,1,c);rect(g,x-1,y+3,2,1,c);}
  function drawRoom(s){const {g,d,id}=s;g.setTransform(1,0,0,1,0,0);g.imageSmoothingEnabled=false;
    const z=s.zoom,focus=s.focus||{x:W/2,y:H/2};
    const tx=clamp(round(W/2-focus.x*z),W-W*z,0),ty=clamp(round(H*.50-focus.y*z),H-H*z,0);
    g.setTransform(z,0,0,z,tx,ty);s.camera={z,tx,ty};
    g.drawImage(s.bg,0,0);
    const game=s.game?.state,k=game?.gameId,fr=s.moving?Math.floor(s.steps/5)%4:0;
    if(id==="river")stadiumLife(g,s);
    if(id==="square"){g.save();g.beginPath();g.rect(48,18,273,40);g.clip();g.globalAlpha=.72;
      dancePose(g,k==="dance"?136:s.x,56,game?.poseTime>0?game.pose:-1,s.artTime,true);g.restore();rect(g,42,60,285,3,"#bd9676");}
    if(id==="yard"){const glow=s.mode==="movie",c=Math.floor(s.artTime*2)%4;
      rect(g,184,24,42,23,["#899fa8","#829da8","#99afa9","#92aaa9"][c]);rect(g,184,36,42,11,"#798c94");
      for(let j=0;j<4;j++)rect(g,186+(j*13+c*3)%35,35-j%2*4,5,4,["#d7c1a0","#a8bfd0","#779984","#b3a5a1"][j]);
      if(glow){rect(g,0,0,W,H,"#273c552e");oval(g,242,44,22,17,"#ffca7e22");oval(g,200,40,41,20,"#c0deec1c");}}
    const actors=[],add=(y,paint)=>actors.push({y,paint});
    const studio=id==="square",hideLead=Boolean(k)||s.mode==="movie";
    for(const o of d.props)add(o.y,()=>fixture(g,o,s));
    if(id==="pavilion"){add(94,()=>vendor(g,317,94,false));add(112,()=>actor(g,"dasha",114,112,"left"));}
    if(id==="garden"){add(90,()=>vendor(g,202,90,true));add(111,()=>actor(g,"dasha",251,111,"left"));
      for(let n=0;n<3;n++){const q=(s.artTime*.6+n*.32)%1;rect(g,171+n*17+round(Math.sin(q*5)*2),76-q*8,1,2,"#e2c7a9");}}

    if(!hideLead){const player=studio?"dasha":"denis";add(s.y,()=>actor(g,player,s.x,s.y,s.dir,fr));}
    if(id==="yard"){if(k!=="rps"&&s.mode!=="movie")add(s.cat.y,()=>actor(g,"twix",s.cat.x,s.cat.y,s.cat.dir,s.petsLeft>0?"pet":s.cat.still?"sit":Math.floor(s.time*3)%4));
      if(s.mode==="movie"){add(88,()=>{seated(g,"denis",135,80);seated(g,"dasha",154,80);rect(g,122,73,46,12,"#8a6758");
        for(let i=0;i<6;i++)rect(g,124+i*7,74,2,10,"#aa826b");for(let j=0;j<3;j++)rect(g,123,75+j*3,45,1,"#b08a71");if(s.phase>0)actor(g,"twix",147,85,"down","sit",{scale:.66});});}
      else if(k!=="rps")add(94,()=>actor(g,"dasha",164,94,"left",0));
      if(s.mode==="delivery"&&s.phase>=1){add(159,()=>{const x=192,y=159;
        rect(g,x-4,y-22,8,7,"#d4aa88");rect(g,x-5,y-23,10,3,"#72917b");rect(g,x-6,y-15,12,10,"#71977c");
        rect(g,x-5,y-5,4,5,"#54616b");rect(g,x+2,y-5,4,5,"#54616b");bag(g,x+13,y-1);if(s.phase===2)food(g,x+33,y-1);});}
    }
    if(id==="square"&&k==="dance")add(119,()=>dancePose(g,137,119,game.poseTime>0?game.pose:-1,s.artTime));
    if(id==="fitness"&&k==="bar")add(144,()=>{actor(g,"dasha",210,145,"right",0);actor(g,"denis",244,145,"left",0);
      const q=round(game.lift*5);rect(g,223,131-q,5,9,"#dcb8c0");rect(g,222,130-q,7,2,"#f3d9bb");});
    if(id==="fitness"&&s.mode==="note"&&s.activity==="burger")add(150,()=>food(g,353,146));
    if(k==="penalty")add(147,()=>actor(g,"denis",202,146,"up",game.flight?.u<.36?2:0));
    actors.sort((a,b)=>a.y-b.y);for(const a of actors)a.paint();
    if(s.petsLeft>0){for(let j=0;j<3;j++){const f=(1-s.petsLeft/1.35+j*.21)%1;heart(g,s.cat.x-7+j*7,s.cat.y-13-15*f,j%2?"#f6cbb0":"#cf7e83");}}
    if(s.game&&!(k==="rps"&&s.mode==="result"))s.game.draw(g,s.artTime);
    if(k==="rps"&&s.mode==="result"){actor(g,"twix",319,133,"right","sit");actor(g,"denis",368,126,"left",0);
      const q=round(Math.sin(s.artTime*5)*2);line(g,363,112,355+q,118,"#d5a180",2);line(g,358+q,112,348+q,120,"#95735f",2);
      rect(g,346+q,119,6,3,"#c0ab89");for(let j=0;j<2;j++)rect(g,347+q+j*2,120,1,2,"#8e826e");
      heart(g,320,115,"#d68a89");}
    if(s.mode==="delivery"&&s.phase===2){bag(g,210,97);food(g,225,101);}
    g.setTransform(1,0,0,1,0,0);
  }
  function makeUI(layer,d){
    const style=el("style","",skin);const top=el("header","pi-top"),num=el("span","pi-no",d.n+" / 07"),name=el("div","pi-place");
    name.append(el("strong","",d.title),el("small","",d.sub));const leave=el("button","pi-leave","На улицу");leave.type="button";top.append(num,name,leave);
    const vp=el("div","pi-vp"),board=el("div","pi-board"),canvas=el("canvas","pi-art");canvas.width=W;canvas.height=H;
    canvas.setAttribute("aria-label","Пиксельный интерьер: "+d.title);
    const signage=el("div","pi-layer"),pins=el("div","pi-layer");for(const [x,y,text] of d.signs){const n=el("span","pi-sign",text);at(n,x,y);signage.append(n);}
    const aim=el("button","pi-hit");aim.type="button";aim.setAttribute("aria-label","Светлая цель");aim.hidden=true;
    board.append(canvas,signage,pins,aim);vp.append(board);
    const dock=el("footer","pi-dock"),joy=el("div","pi-joy"),knob=el("i","");joy.setAttribute("role","group");joy.setAttribute("aria-label","Джойстик помещения");joy.append(knob);
    const copy=el("div","pi-copy"),badge=el("span","pi-badge"),msg=el("span","pi-msg");msg.setAttribute("role","status");copy.append(badge,msg);
    const meter=el("span","pi-meter"),fill=el("i","");meter.hidden=true;meter.setAttribute("role","meter");meter.setAttribute("aria-label","Шкала действия");
    meter.setAttribute("aria-valuemin","0");meter.setAttribute("aria-valuemax","100");meter.append(fill);copy.append(meter);
    const actions=el("div","pi-actions");dock.append(joy,copy,actions);layer.classList.add("pi-room");layer.style.setProperty("--sun",d.accent);layer.setAttribute("aria-label",d.title);
    layer.append(style,top,vp,dock);
    function size(){const scale=Math.min(vp.clientWidth/W,vp.clientHeight/H);board.style.width=round(W*scale)+"px";board.style.height=round(H*scale)+"px";}
    const observer=new ResizeObserver(size);observer.observe(vp);size();return {canvas,pins,signage,aim,joy,knob,badge,msg,meter,fill,actions,leave,board,size,observer};
  }
  const verbs={twix:"Погладить",movie:"Сесть рядом",delivery:"Позвонить",rps:"Сыграть",penalty:"К мячу",snacks:"Взять",buns:"Купить",clutch:"Сесть за ПК",dance:"Начать танец",burger:"Заказать",treadmill:"Бежать",bench:"На скамью",true_machine:"К тренажёру",kettlebell:"Взять гирю",bar:"Смешать"};
  const laneNames=["Влево","Вниз","Вверх","Вправо"],laneArrows=["←","↓","↑","→"];
  const homeMovie=["Даша: «Любименький, подвинься. Плед на двоих!»","Денис: «Любимая, я и так на самом краешке». Твикс укладывается посередине.","За окном темнеет. На кухне горит одна лампа, а пледа всё-таки хватает на троих."];
  function mount(id,host,{layer,signal,play:nativePlay,reducedMotion}){
    const play=host.minigames.roomPlayer(nativePlay);
    const d=rooms[id],ui=makeUI(layer,d),[bg,bgc]=PixelKit.canvas(W,H);backdrop(bgc,id,d);details(bgc,id);
    const s={id,d,bg,g:ui.canvas.getContext("2d",{alpha:false}),mode:"walk",activity:"",x:207,y:151,dir:"up",time:0,artTime:0,phase:0,phaseTime:0,steps:0,moving:false,zoom:1,game:null,focus:null,cat:{x:65,y:130,dir:"right",still:true},petsLeft:0,pets:0,toast:"",toastUntil:0,route:[],dest:null};
    const touch=matchMedia("(pointer:coarse)").matches,held=new Set(),pins=new Map();
    const ac=new AbortController(),on=(n,type,fn,opts={})=>n.addEventListener(type,fn,{...opts,signal:ac.signal});
    let raf=0,ended=false,resolveRoom,stickId=null,vx=0,vy=0,prev=0,lastFoot=-1,actSignature=null,curActions=[],catTime=0;
    const finished=new Promise(v=>resolveRoom=v);
    function centerStick(){stickId=null;vx=0;vy=0;ui.knob.style.transform="translate(0,0)";}
    function clear(){held.clear();centerStick();s.route=[];s.dest=null;s.moving=false;}
    function setMode(mode){clear();s.mode=mode;s.phaseTime=0;s.phase=0;layer.dataset.mode=mode;layer.focus({preventScroll:true});actSignature=null;}
    function leave(){if(ended)return;ended=true;cancelAnimationFrame(raf);ac.abort();ui.observer.disconnect();clear();play("room_door_close");resolveRoom();}
    function back(){if(s.mode==="walk"){leave();return;}stopGame();play("ui_back");}
    function stopGame(){s.game=null;s.activity="";s.toast="";setMode("walk");layer.dataset.activity="";layer.dataset.phase="";sync();}
    function noteMsg(str,seconds=2.8){s.toast=str;s.toastUntil=s.time+seconds;}
    function loc(q){return q.id==="twix"?{x:s.cat.x,y:s.cat.y+6}:q;}
    function near(){let selected=null,dist=20;for(const q of d.spots){const n=loc(q),dd=Math.hypot(s.x-n.x,s.y-n.y);if(dd<dist){dist=dd;selected=q;}}return selected;}
    function walkTo(q){if(s.mode!=="walk")return;const p=loc(q);
      if(Math.hypot(s.x-p.x,s.y-p.y)<14){interact(q);return;}s.dest=q;s.route=pathTo(d,s,p);
      if(!s.route.length){s.dest=null;noteMsg("Подойди к метке с другой стороны.");}layer.focus({preventScroll:true});}
    for(const q of d.spots){const pin=el("button","pi-pin");pin.type="button";pin.dataset.spot=q.id;pin.setAttribute("aria-label",q.label);pin.title=q.label;
      pin.append(el("b",""),el("span","",q.label));at(pin,loc(q).x,loc(q).y);ui.pins.append(pin);pins.set(q.id,pin);on(pin,"click",()=>walkTo(q));}
    function startGame(k){
      let anchor={x:208,y:139};if(gymIds.has(k)){const o=d.props.find(p=>p.type===k);anchor={x:o.x,y:o.y};}
      s.game=host.minigames.start(k,{...anchor,widget:{wx:anchor.x,wy:anchor.y+28,tagDy:-68},play});
      if(!s.game){s.notice="Занятие сейчас недоступно.";setMode("note");return;}
      s.activity=k;layer.dataset.activity=k;s.focus=gymIds.has(k)?{x:anchor.x,y:anchor.y-24}:null;
      setMode("game");s.toast="";play(k==="penalty"?"whistle":gymIds.has(k)?"gym_bell":"ui_confirm");sync();
    }
    function interact(q){if(!q||s.mode!=="walk")return;clear();s.activity=q.id;layer.dataset.activity=q.id;
      if(q.id==="twix"){s.pets++;s.petsLeft=1.35;s.cat.still=true;play("purr");noteMsg(s.pets%2?"Твикс подставляет лоб: «Мур-р-р».":"Твикс переворачивается на бок. Ещё за ушком!");}
      else if(q.id==="movie"){setMode("movie");play("action_fabric");}
      else if(q.id==="delivery"){setMode("delivery");play("type_click");}
      else if(q.id==="snacks"||q.id==="buns"||q.id==="burger"){setMode("note");play(q.id==="snacks"?"action_bag":q.id==="buns"?"action_coins":"paper");
        if(q.id==="snacks"){ritual.drinks=true;s.notice=ritual.buns?"И булочки, и напитки с чипсами на месте. Теперь в Арену!":"Ритуал 1/3. Напитки и чипсы в пакете. По дороге в клуб заглянем за булочками?";}
        else if(q.id==="buns"){ritual.buns=true;s.notice=ritual.drinks?"Ритуал 2/3. Булочки ещё тёплые. Денис бережно кладёт их поверх чипсов.":"Бумажный пакет греет ладони. Перед клубом осталось забрать напитки и чипсы в Магните.";}
        else s.notice="Вкусно — и точка. Картошка шуршит в пакете. Даша делит её поровну, последний ломтик — Денису.";}
      else if(q.id==="clutch"){setMode("club");play("ui_browse");
        ritual.premium=ritual.drinks&&ritual.buns;s.notice=ritual.premium?"Ритуал 3/3. Чипсы из Магнита, булочки из Чуда и PREMIUM на 5 часов — идеальный вечер!":"PREMIUM на 5 часов. Садись за соседний ПК! За чипсами и булочками можно зайти после катки.";}
      else startGame(q.id);sync();
    }
    function deliveryKnock(){s.phase=1;s.phaseTime=0;play("action_latch");}
    function next(){if(s.mode==="walk"){interact(near());return;}
      if(s.mode==="movie"){if(++s.phase>=homeMovie.length)stopGame();else play("action_fabric");}
      else if(s.mode==="delivery"){if(!s.phase)deliveryKnock();else if(s.phase===1){s.phase=2;s.phaseTime=0;play("room_door_open");play("action_bag");}else stopGame();}
      else if(s.mode==="club")startGame("clutch");else if(s.mode==="note"||s.mode==="result")stopGame();else if(s.mode==="game")hit();sync();
    }
    function hit(value){if(s.mode!=="game"||!s.game)return;const k=s.game.state.gameId,hit=s.game.hit(value);
      if(gymIds.has(k)&&hit){play(hit.ok?(k==="bar"?"shake":k==="treadmill"?"step_carpet":"clink"):"ui_back");}
      finishIfReady();sync();}
    function finishIfReady(){if(s.mode!=="game")return;const a=s.game.state,k=a.gameId;
      if(gymIds.has(k)&&a.reps>=a.goal){a.summary=k==="treadmill"?"100 метров! Денис и Даша сходят с соседних дорожек.":k==="bar"?"Шейкер готов. Клубника, банан и протеин — ровно на двоих!":a.title+": подход завершён. Хорошая работа!";a.done=true;play("gym_bell");}
      if(a.done){if(k==="dance")s.finishedDance=true;setMode("result");}}
    function act(key){if(key==="next")next();else if(key==="hit")hit();else if(key.startsWith("n"))hit(+key.slice(1));}
    // Timing follows the finger landing, not Safari's later synthetic click.
    // Leave keyboard and assistive-technology activation on the native click.
    let lastPointer=-1000;
    on(ui.actions,"pointerdown",e=>{lastPointer=-1000;const b=e.target.closest("button");if(s.mode!=="game"||e.button!==0||!b||b.disabled)return;
      e.preventDefault();lastPointer=performance.now();act(b.dataset.action);});
    on(ui.actions,"click",e=>{if(e.detail!==0&&performance.now()-lastPointer<650)return;
      const b=e.target.closest("button");if(b&&!b.disabled){act(b.dataset.action);if(!ended)layer.focus({preventScroll:true});}});
    function controlList(list){const sign=list.map(b=>b[0]).join(",");
      if(sign!==actSignature){actSignature=sign;ui.actions.replaceChildren();curActions=[];
        for(const [key] of list){const b=el("button",key.startsWith("n")?"pi-pad":"pi-btn");b.type="button";b.dataset.action=key;ui.actions.append(b);curActions.push(b);}}
      list.forEach(([key,label,disabled=false,accessible],i)=>{const b=curActions[i];replaceText(b,label);if(b.disabled!==disabled)b.disabled=disabled;
        if(accessible)b.setAttribute("aria-label",accessible);});}
    function sync(){
      const m=s.mode,isWalk=m==="walk",k=s.activity,a=s.game?.state;ui.joy.hidden=!(isWalk||(m==="game"&&gymIds.has(k)));ui.pins.hidden=!isWalk;ui.signage.hidden=!!a&&(gymIds.has(k)||k==="clutch"||k==="rps");
      replaceText(ui.leave,isWalk?"На улицу":"Назад");let badge=d.sub,text="",buttons=[],meter=null;
      ui.aim.hidden=true;
      if(isWalk){
        const q=near();for(const p of d.spots){const node=pins.get(p.id);const v=q===p?"1":"0";if(node.dataset.near!==v)node.dataset.near=v;
          if(p.id==="twix")at(node,round(s.cat.x/2)*2,round(s.cat.y/2)*2+6);}
        if(s.dest){badge="Идём · "+s.dest.label;text="До места осталось несколько шагов.";}
        else{badge=q?q.label:"Свободная прогулка";text=s.toast&&s.toastUntil>s.time?s.toast:q?"Можно взаимодействовать.":touch?"Двигай джойстик или коснись ромба у предмета.":"WASD или стрелки — шаг. Можно нажать на ромб у предмета.";}
        buttons=[["next",q?(touch?"":"[E] ")+verbs[q.id]:"Подойти",!q]];
      }else if(m==="movie"){badge="КИНО ВДВОЁМ · "+(s.phase+1)+"/3";text=homeMovie[s.phase];buttons=[["next",s.phase===2?"Встать с дивана":"Дальше"]];}
      else if(m==="delivery"){badge="ВКУСНО — И ТОЧКА · ДОСТАВКА";text=["Денис выбирает два бургера и картошку. Телефон коротко вибрирует.","Тук-тук! За дверью курьер с тёплым крафтовым пакетом.","Даша: «Картошку попробуем прямо сейчас, любименький?»"][s.phase];
        buttons=[["next",["Ждём курьера","Открыть дверь","К столу"][s.phase]]];}
      else if(m==="note"||m==="club"){badge=m==="club"?"АРЕНА · PREMIUM · 5 ЧАСОВ":d.title;text=s.notice;buttons=[["next",m==="club"?"Начать катку":"Готово"]];}
      else if(m==="result"){badge="Готово · "+(gymIds.has(k)?a.title:({dance:"Танец",rps:"Твикс доволен",penalty:"Финальный свисток",clutch:"Арена"}[k]||"Итог"));text=a.summary;buttons=[["next","Вернуться"]];}
      else if(m==="game"&&a){const p=s.game.prompt(touch);badge=p.badge;text=p.title;
        if(k==="rps"){buttons=["Камень","Ножницы","Бумага"].map((n,i)=>["n"+i,(touch?"":(i+1)+" · ")+n,!!a.lock]);}
        else if(k==="dance"){buttons=laneArrows.map((n,i)=>["n"+i,n,false,laneNames[i]]);}
        else if(k==="clutch"&&a.part==="aim"){ui.aim.hidden=false;at(ui.aim,a.node[0],a.node[1]);buttons=touch?[]:[["hit","Отметить"]];}
        else{buttons=[["hit",p.actionText,!!(k==="penalty"&&a.flight)]];if(a.lastFeedback)text=a.lastFeedback;}
        if(k==="clutch"&&a.part==="sync")meter=a.phase;else if(gymIds.has(k))meter=k==="treadmill"?a.pace:k==="bar"?a.beatPhase:a.cursor;else if(k==="penalty")meter=a.power;
      }
      const phase=k==="clutch"&&m==="game"?a.part:m==="delivery"||m==="movie"?String(s.phase):"";if(layer.dataset.phase!==phase)layer.dataset.phase=phase;
      controlList(buttons);if(k==="dance"&&m==="game")curActions.forEach((b,i)=>{const v=a.notes.some(n=>!n.mark&&n.lane===i&&Math.abs(n.at-a.time)<.17)?"1":"0";if(b.dataset.cue!==v)b.dataset.cue=v;});
      replaceText(ui.badge,badge);replaceText(ui.msg,text);ui.meter.hidden=meter===null;
      if(meter!==null){const v=String(round(meter*100));if(ui.meter.getAttribute("aria-valuenow")!==v){ui.meter.setAttribute("aria-valuenow",v);ui.fill.style.width=v+"%";}}
    }
    function slide(e){if(stickId!==e.pointerId)return;const b=ui.joy.getBoundingClientRect(),nx=(e.clientX-b.x-b.width/2)/(b.width*.32),ny=(e.clientY-b.y-b.height/2)/(b.height*.32),mag=Math.hypot(nx,ny);
      if(s.mode==="game"&&gymIds.has(s.activity)&&mag>.24){const pointer=stickId;stopGame();stickId=pointer;}
      vx=mag<.12?0:nx/Math.max(1,mag);vy=mag<.12?0:ny/Math.max(1,mag);ui.knob.style.transform="translate("+round(vx*14)+"px,"+round(vy*14)+"px)";}
    on(ui.joy,"pointerdown",e=>{if((s.mode!=="walk"&&!(s.mode==="game"&&gymIds.has(s.activity)))||stickId!==null)return;e.preventDefault();s.dest=null;s.route=[];stickId=e.pointerId;try{ui.joy.setPointerCapture(stickId);}catch{}slide(e);});
    on(ui.joy,"pointermove",slide);for(const t of ["pointerup","pointercancel","lostpointercapture"])on(ui.joy,t,e=>{if(e.pointerId===stickId)centerStick();});
    on(ui.leave,"click",back);on(ui.aim,"click",()=>{const a=s.game?.state;if(a?.gameId==="clutch"&&a.part==="aim")hit({x:a.node[0],y:a.node[1]});});
    on(ui.canvas,"click",e=>{if(s.mode!=="game")return;const k=s.activity;
      const b=ui.board.getBoundingClientRect(),p={x:((e.clientX-b.left)*W/b.width-s.camera.tx)/s.camera.z,y:((e.clientY-b.top)*H/b.height-s.camera.ty)/s.camera.z};
      if(k==="penalty"){if(p.y>=49&&p.y<=102&&p.x>=135&&p.x<=281)hit(p);else hit();}
      else if(k==="clutch")hit(p);else if(gymIds.has(k))hit();});
    const dirs={ArrowLeft:0,KeyA:0,ArrowDown:1,KeyS:1,ArrowUp:2,KeyW:2,ArrowRight:3,KeyD:3},strDirs=["left","down","up","right"];
    on(window,"keydown",e=>{
      const c=e.code,n=dirs[c];if(c==="Escape"){e.preventDefault();e.stopPropagation();if(!e.repeat)back();return;}
      if(n!==undefined){e.preventDefault();e.stopPropagation();if(s.mode==="walk"){held.add(c);s.dest=null;s.route=[];}
        else if(s.mode==="game"){if(gymIds.has(s.activity)){stopGame();held.add(c);}else if(s.activity==="dance"&&!e.repeat)hit(n);else if(s.activity==="penalty"||s.activity==="clutch")hit(strDirs[n]);}return;}
      if(e.repeat)return;if(s.mode==="game"&&/^Digit[1-6]$/.test(c)){e.preventDefault();hit(+c.slice(-1)-1);return;}
      if(c==="Space"||c==="KeyE"||c==="Enter"){if(c!=="KeyE"&&e.target.closest?.("button"))return;e.preventDefault();e.stopPropagation();next();}
    },{capture:true});
    on(window,"keyup",e=>held.delete(e.code),{capture:true});on(window,"blur",()=>{clear();prev=0;});on(document,"visibilitychange",()=>{clear();prev=0;});
    function move(dx,dy,dt){const x0=s.x,y0=s.y,n=Math.max(1,Math.hypot(dx,dy)),v=80;
      const X=s.x+dx/n*v*dt,Y=s.y+dy/n*v*dt;if(allowed(d,X,s.y))s.x=X;if(allowed(d,s.x,Y))s.y=Y;
      const x=s.x-x0,y=s.y-y0,dist=Math.hypot(x,y);s.moving=dist>.02;
      if(s.moving){s.dir=Math.abs(x)>Math.abs(y)?x>0?"right":"left":y>0?"down":"up";s.steps+=dist;
        if(s.time-lastFoot>.34){lastFoot=s.time;play("step_"+d.floor);}}}
    const has=(a,b)=>held.has(a)||held.has(b)?1:0;
    function tick(now){if(ended)return;const dt=prev&&!document.hidden?Math.min(.065,(now-prev)/1000):0;prev=now;s.time+=dt;s.phaseTime+=dt;s.artTime=reducedMotion?0:s.time;s.petsLeft=Math.max(0,s.petsLeft-dt);
      if(s.mode==="walk"){const dx=vx+has("ArrowRight","KeyD")-has("ArrowLeft","KeyA"),dy=vy+has("ArrowDown","KeyS")-has("ArrowUp","KeyW");
        if(dx||dy)move(dx,dy,dt);else if(s.route.length){let budget=80*dt,startX=s.x,startY=s.y;
          while(budget>.001&&s.route.length){const p=s.route[0],ax=p.x-s.x,ay=p.y-s.y,len=Math.hypot(ax,ay),amt=Math.min(budget,len);
            if(len<.01){s.route.shift();continue;}move(ax/len,ay/len,amt/80);budget-=amt;
            if(len<=amt+.01)s.route.shift();else break;}
          s.moving=Math.hypot(s.x-startX,s.y-startY)>.01;if(!s.route.length&&s.dest){const q=s.dest;s.dest=null;if(Math.hypot(s.x-loc(q).x,s.y-loc(q).y)<18)interact(q);}}
        else s.moving=false;}
      if(id==="yard"&&s.mode==="walk"&&s.dest?.id!=="twix"&&s.petsLeft===0){catTime+=dt;const old=s.cat.x;
        const travel=catTime%15;s.cat.still=travel>11;if(!s.cat.still){s.cat.x=70-12*Math.cos(travel*Math.PI*2/11);s.cat.y=131+6*Math.sin(travel*Math.PI*2/11);s.cat.dir=s.cat.x>=old?"right":"left";}}
      if(s.mode==="delivery"&&s.phase===0&&s.phaseTime>1.45)deliveryKnock();
      if(s.mode==="game"){s.game.update(dt);finishIfReady();}
      const z=s.game&&gymIds.has(s.activity)?1.5:1;s.zoom=reducedMotion?z:s.zoom+(z-s.zoom)*(1-Math.exp(-dt*9));if(Math.abs(s.zoom-z)<.001)s.zoom=z;
      if(!s.game&&s.zoom===1)s.focus=null;drawRoom(s);sync();raf=requestAnimationFrame(tick);
    }
    layer.dataset.room=id;layer.dataset.mode="walk";signal.addEventListener("abort",leave,{once:true});sync();drawRoom(s);raf=requestAnimationFrame(tick);return finished;
  }
  async function gymDoor(host){let cancelled=false;const ac=new AbortController();
    const key=e=>{if(!["Escape","KeyE","Space"].includes(e.code)||e.repeat)return;e.preventDefault();e.stopPropagation();cancelled=e.code==="Escape";document.getElementById("sheet-next")?.click();};
    window.addEventListener("keydown",key,{capture:true,signal:ac.signal});try{
      await host.showPage({kind:"landmark",kicker:"ЦУМ / СПОРТИВНЫЙ ЭТАЖ",title:"DDX Fitness",body:"За окнами дорожек — отель «Урал». Пять тренажёров, а после подходов — картошка на двоих.",action:"Войти в зал"});
    }finally{ac.abort();}return !cancelled;}
  const api={register:Interiors.register,async enter(spot,host){if(await Interiors.enter(spot.id,host))return;
    await host.showPage({kind:"landmark",kicker:"ПЕРМЬ / АТЛАС",title:spot.label,body:"Возвращаемся на прогулку.",action:"На улицу"});}};
  window.PermInteriors=api;
  for(const id of Object.keys(rooms))api.register(id,{async enter(host){if(id==="fitness"&&!await gymDoor(host))return;
    await host.runScene(scene=>mount(id,host,scene));}});
})();
