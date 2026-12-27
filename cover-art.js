(() => {
  "use strict";
  // A printed-atlas winter evening, made from integer pixels; no personal images.
  function draw(canvas){
    const cw=canvas.clientWidth,ch=canvas.clientHeight;if(!cw||!ch)return;const s=Math.max(2,Math.round(cw/570));
    const W=canvas.width=Math.ceil(cw/s),H=canvas.height=Math.ceil(ch/s);const g=canvas.getContext("2d");g.imageSmoothingEnabled=false;const p=PixelKit.makePx(g,0,0),h=PixelKit.hash;
    const floor=Math.round(H*.76),sky=["#213953","#2d4863","#3c5673","#536b80","#6f858e","#92a29f","#b4b6a4"];
    for(let i=0;i<sky.length;i++){const y=Math.floor(i*floor/sky.length),b=Math.ceil((i+1)*floor/sky.length);p(0,y,W,b-y,sky[i]);for(let j=0;j<W/3;j++){const x=Math.floor(h(i,j,5)*W);p(x,b-1-Math.floor(h(i,j,7)*2),1,1,sky[Math.min(i+1,sky.length-1)]);}}
    for(let i=0;i<W/4;i++){const x=Math.floor(h(i,1,13)*W),y=Math.floor(h(i,2,13)*H*.41);p(x,y,1,1,i%4?"#a5bac1":"#eef1d9");if(i%29===0){p(x-1,y,3,1,"#d5e0d2");p(x,y-1,1,3,"#d5e0d2");}}
    const mx=W*.79,my=H*.21;for(let yy=-9;yy<=9;yy++){const a=Math.floor(Math.sqrt(84-yy*yy));p(mx-a,my+yy,a*2+1,1,"#ffe7b3");}p(mx+2,my-3,3,2,"#efd6a8");p(mx-3,my+4,2,1,"#ead1a2");
    for(let layer=0;layer<2;layer++){const pitch=layer?17:12;for(let i=-1;i<=W/pitch;i++){const x=i*pitch+Math.floor(h(i,layer,11)*5),w=pitch+6,a=7+Math.floor(h(i,layer,27)*(layer?23:33));const y=floor-a-(layer?0:8);p(x,y,w,a+10,layer?"#536a79":"#758892");p(x,y-1,w,1,layer?"#a3b2b1":"#a4b3b0");if(layer){for(let j=3;j<a-3;j+=6)for(let k=3;k<w-2;k+=5)if(h(i*15+k,j,3)>.46)p(x+k,y+j,2,2,h(i+k,j,7)>.45?"#ffd39a":"#a8bab8");}}}
    p(0,floor,W,H-floor,"#cadbdc");p(0,floor,W,2,"#e3e7d9");for(let i=0;i<W*1.6;i++){const x=Math.floor(h(i,4,33)*W),y=floor+Math.floor(h(i,6,33)*(H-floor));p(x,y,2+Math.floor(h(i,8,33)*7),1,i%3?"#b6cdd1":"#e2e8de");}
    for(let yy=floor+5;yy<H;yy++){const d=(yy-floor)/(H-floor),from=W*(.75-d*.15),to=W*(.77+d*.29);p(from,yy,to-from,1,"#b6cbd0");}
    const px=Math.round(W*.77),py=Math.round(H*.87);PixelKit.fir(g,Math.round(W*.58),floor+5,35);PixelKit.fir(g,W*.945,floor+7,51);
    for(const [x,y] of [[W*.67,floor+7],[W*.88,floor+7]])PixelKit.lamp(g,Math.round(x),Math.round(y));
    Sprites.draw(g,"denis",px+11,py,{season:"winter",direction:"left"});Sprites.draw(g,"dasha",px-3,py+4,{season:"winter",direction:"right"});Sprites.draw(g,"twix",px+26,py+8,{direction:"left"});
    for(let i=0;i<W/8;i++){const x=Math.floor(h(i,3,99)*W),y=Math.floor(h(i,5,99)*H);p(x,y,1,i%6?1:2,i%4?"#d1ddd9":"#f2eee0");}
  }
  window.CoverArt=Object.freeze({draw});
})();