(() => {
  "use strict";
  const seasons=["winter","spring","summer","autumn"];
  const outfits={denis:{winter:["#46698a","#7699b7","#d38e69"],spring:["#47807f","#8db7a4","#b97e63"],summer:["#6885a6","#b7cfda","#d6ae77"],autumn:["#9d7052","#c89967","#60756d"]},dasha:{winter:["#946575","#c18b96","#e8b795"],spring:["#827898","#b7a3b8","#dbc9a6"],summer:["#577f79","#9bbcb3","#c09a7d"],autumn:["#99614d","#d29569","#aea37e"]}};
  const traits={denis:{name:"Денис",hair:"#dfbb77",light:"#f7dda1",eye:"#76abd3"},dasha:{name:"Даша",hair:"#704b40",light:"#a47554",eye:"#93a36a"},twix:{name:"Твикс"}};
  const cache=new Map();
  function hero(g,id,season,dir,frame){const p=PixelKit.makePx(g,0,0),t=traits[id],cols=outfits[id][season];const tall=id==="denis",dy=tall?0:3,step=frame===1?-1:frame===3?1:0;const face=dir!=="up",sx=dir==="left"?-1:dir==="right"?1:0;const r=(x,y,w,h,c)=>p(x,y+dy,w,h,c);const black="#354352",skin="#e9b38e",lit="#f3c9a3";
    r(12,21,4,tall?9:6,black);r(17,21,4,tall?9:6,black);r(12,23,2,tall?5:3,"#627682");r(18,23,2,tall?5:3,"#627682");
    r(11,28-dy+step,5,3,"#374754");r(17,28-dy-step,5,3,"#374754");r(11,28-dy+step,4,1,"#9f9791");r(17,28-dy-step,4,1,"#9f9791");
    r(11,14,10,9,black);r(10,15,12,7,cols[0]);r(11,14,10,4,cols[1]);r(11,20,10,3,cols[0]);r(10,22,12,2,black);
    r(8-sx,16+step,3,6,cols[0]);r(8-sx,21+step,3,2,skin);r(21-sx,16-step,3,6,cols[1]);r(21-sx,21-step,3,2,lit);
    r(11,6,10,9,black);r(10,7,12,6,t.hair);r(11,4,9,2,t.hair);r(11,6,10,4,t.hair);r(12,5,6,1,t.light);
    if(face){r(12+sx,8,8,6,skin);r(13+sx,8,6,4,lit);r(12+sx,8,3,1,t.light);r(14+sx,10,1,2,t.eye);r(18+sx,10,1,2,t.eye);r(15+sx,13,3,1,"#ce8e7c");}else{r(11,8,10,5,t.hair);r(12,9,3,1,t.light);}
    if(!tall){r(10-sx,7,2,10,t.hair);r(20-sx,7,2,9,t.hair);r(10-sx,8,1,6,t.light);r(22-sx,21-step,1,1,"#ffdb7f");}
    if(season==="winter"||season==="autumn"){r(11,14,10,2,cols[2]);r(17,15,2,4,cols[2]);}
    if(tall&&season==="winter"){r(10,4,12,2,cols[0]);r(12,2,8,2,cols[1]);r(10,6,12,1,cols[1]);}
  }
  function cat(g,dir,f){const p=PixelKit.makePx(g,0,0),s=f%2;const d=dir==="left"?-1:1;const a=(x,y,w,h,c)=>p(d<0?32-x-w:x,y,w,h,c);const ink="#594d48",fur="#b58a65";a(5,20-s,3,8,ink);a(4,17-s,3,5,fur);a(7,25,12,5,ink);a(8,24,11,5,fur);a(10,24,2,3,"#795f51");a(14,24,2,3,"#795f51");a(9,29-s,3,2,ink);a(17,28+s,3,3,ink);a(16,18,8,9,ink);a(16,20,9,5,fur);a(16,16,2,4,fur);a(22,16,2,4,fur);a(19,20,2,2,"#866652");a(17,23,1,1,"#cfcc8f");a(22,23,1,1,"#cfcc8f");a(21,25,1,1,"#e8c3a6");}
  function tile(id,season="winter",dir="down",frame=0){if(!traits[id])throw Error("Unknown sprite: "+id);if(!seasons.includes(season))season="winter";frame=frame&3;const key=[id,season,dir,frame].join("/");if(!cache.has(key)){const [c,g]=PixelKit.canvas(32,32);if(id==="twix")cat(g,dir,frame);else hero(g,id,season,dir,frame);cache.set(key,c);}return cache.get(key);}
  function draw(g,id,x,y,opts={}){const s=opts.scale||1;PixelKit.shadow(g,x,y,id==="twix"?5:7,id==="twix"?2:3);g.drawImage(tile(id,opts.season,opts.direction,opts.frame),Math.round(x-16*s),Math.round(y-31*s),32*s,32*s);}
  function portrait(id,season="winter"){const [c,g]=PixelKit.canvas(32,32);if(id==="twix"){g.drawImage(tile(id),12,16,14,15,0,0,32,32);return c;}const t=traits[id],p=PixelKit.makePx(g,0,0);p(0,0,32,32,"#264457");p(4,24,24,8,outfits[id][season][0]);p(7,2,18,20,t.hair);p(8,3,15,5,t.light);p(9,8,14,16,"#edbd99");p(10,12,4,2,t.eye);p(18,12,4,2,t.eye);p(12,12,1,2,"#3d4948");p(19,12,1,2,"#3d4948");p(13,19,7,2,"#ac7372");if(id==="denis"){p(14,19,5,1,"#e7e3d8");p(15,19,1,1,"#8297a2");p(17,19,1,1,"#8297a2");}else{p(6,7,3,18,t.hair);p(23,9,3,17,t.hair);p(22,26,4,5,"#edbd99");p(22,28,2,1,"#ffda80");}return c;}
  window.Sprites={seasons:Object.freeze(seasons),traits,tile,draw,portrait};
})();