(() => {
  "use strict";
  // Deterministic tile hash and integer painter, retained from the source renderer.
  function hash(x,y,seed=0){let n=Math.imul((x|0)+(seed|0)*101,374761393)+Math.imul((y|0)-(seed|0)*37,668265263);n=(n^(n>>>13))|0;n=Math.imul(n,1274126177);return ((n^(n>>>16))>>>0)/4294967296;}
  function makePx(ctx,ox,oy,s=1){const bx=Math.round(ox),by=Math.round(oy);return (dx,dy,w,h,col)=>{ctx.fillStyle=col;ctx.fillRect(Math.round(bx+dx*s),Math.round(by+dy*s),Math.max(1,Math.round(w*s)),Math.max(1,Math.round(h*s)));};}
  function shadow(ctx,x,y,rx,ry){const a=Math.max(1,Math.ceil(ry));ctx.fillStyle="rgba(39,70,94,.22)";for(let dy=-a;dy<=a;dy++){const span=Math.floor(rx*Math.sqrt(Math.max(0,1-dy*dy/(a*a+.35))));const skew=Math.round((dy+a)*.55);ctx.fillRect(Math.round(x+2+skew-span),Math.round(y+3+dy),2*span+1,1);}}
  function canvas(w,h){const c=document.createElement("canvas");c.width=w;c.height=h;const g=c.getContext("2d");g.imageSmoothingEnabled=false;return [c,g];}
  function fir(g,x,y,h=42){const w=Math.round(h*.38);const r=makePx(g,x,y);r(-2,-7,4,9,"#574d50");r(0,-6,2,7,"#947264");for(let j=0;j<3;j++){const top=-h+Math.floor(h*j*.19),height=Math.ceil(h*(.5-j*.025)),base=Math.floor(w*(.58+j*.21));for(let k=0;k<height;k+=2){const s=Math.max(1,Math.floor(base*k/height));r(-s,top+k,2*s+1,2,"#355568");r(-s,top+k,s+1,1,k<height*.72?"#72909a":"#557984");if(k<height*.44)r(-s,top+k,s+1,2,"#e0ece9");}r(-base+1,top+height-2,base,1,"#86a9ad");}}
  function lamp(g,x,y,on=true){const p=makePx(g,x,y);p(-4,0,9,2,"#50717b");p(-2,-2,5,3,"#385361");p(0,-27,2,26,"#344b59");p(-1,-27,1,25,"#66838a");p(-4,-33,9,2,"#3d5260");p(-3,-31,7,5,on?"#ffc581":"#adbbb8");p(-4,-31,1,6,"#53606c");p(3,-31,1,6,"#53606c");p(-3,-26,7,2,"#4c5860");p(-2,-35,5,2,"#e1ece9");if(on){p(-1,-30,3,3,"#ffebba");}}
  // Only this overlay can paint glyphs; ground, props and room buffers never do.
  let plane=null,ctx=null,frame=null;
  function begin(stage,camera,worldCanvas){
    if(!plane){plane=document.createElement("canvas");plane.className="crisp-plane";plane.setAttribute("aria-hidden","true");worldCanvas.after(plane);ctx=plane.getContext("2d");}
    const dpr=Math.min(devicePixelRatio||1,3),cw=worldCanvas.clientWidth,ch=worldCanvas.clientHeight;
    const w=Math.max(1,Math.round(cw*dpr)),h=Math.max(1,Math.round(ch*dpr));
    if(plane.width!==w||plane.height!==h){plane.width=w;plane.height=h;ctx.imageSmoothingEnabled=false;}
    ctx.clearRect(0,0,w,h);frame={camera,sx:w/worldCanvas.width,sy:h/worldCanvas.height,dpr};
  }
  function label(x,y,text){if(!frame||!text)return;const {camera,sx,sy,dpr}=frame;const px=Math.round(Math.round(x-camera.x)*sx),py=Math.round(Math.round(y-camera.y)*sy);const size=Math.max(8,Math.round(11*dpr/8)*8);ctx.font=size+"px MinecraftPixel, monospace";ctx.textAlign="center";ctx.textBaseline="bottom";ctx.fillStyle="#233d4b";ctx.fillText(text,px,py+dpr);ctx.fillStyle="#fff1cd";ctx.fillText(text,px,py);}
  window.PixelKit=Object.freeze({hash,makePx,shadow,canvas,fir,lamp});window.CrispText=Object.freeze({begin,label});
})();