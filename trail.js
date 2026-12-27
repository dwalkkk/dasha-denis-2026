(() => {
  "use strict";
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));const FULL=224,STEP=1/120;
  // Same feet-AABB / axis sliding and walk-to-sprint ratio; use 32px actor scale.
  function pass(map,nx,ny){if(nx<9||ny<9||nx>map.width-9||ny>map.height-9)return false;const pw=5,phTop=4,phBot=2;return !map.blocks.some(c=>nx+pw>c.x&&nx-pw<c.x+c.w&&ny+phBot>c.y&&ny-phTop<c.y+c.h);}
  function move(map,a,dx,dy){const steps=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/3));for(let i=0;i<steps;i++){const nx=a.x+dx/steps,ny=a.y+dy/steps;if(pass(map,nx,a.y))a.x=nx;if(pass(map,a.x,ny))a.y=ny;}}
  function facing(dx,dy,prior){return Math.max(Math.abs(dx),Math.abs(dy))<.01?prior:Math.abs(dx)>Math.abs(dy)?(dx>0?"right":"left"):(dy>0?"down":"up");}
  const actor=(id,x,y)=>({id,x,y,dir:"down",phase:0,walk:false});
  function create(map,position){
    const valid=position&&Number.isFinite(position.x)&&Number.isFinite(position.y)&&pass(map,position.x,position.y);
    const origin=valid?position:map.spawn;
    const actors=[actor("dasha",origin.x,origin.y),actor("denis",origin.x-20,origin.y+5),actor("twix",origin.x-38,origin.y+9)];
    for(const a of actors)if(!pass(map,a.x,a.y)){a.x=origin.x;a.y=origin.y;}
    let path=[],distance=0,clock=0,remainder=0,lastBeat=0,moved=0;
    for(const a of [...actors].reverse()){const prev=path.at(-1);if(prev)distance+=Math.hypot(a.x-prev.x,a.y-prev.y);path.push({x:a.x,y:a.y,d:distance});}
    function behind(gap){const dest=distance-gap;for(let i=path.length-1;i>0;i--){const a=path[i-1],b=path[i];if(dest>=a.d){const u=clamp((dest-a.d)/Math.max(.01,b.d-a.d),0,1);return {x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u};}}return path[0];}
    function sim(dt,input,onStep){
      clock+=dt;const first=actors[0],x0=first.x,y0=first.y,norm=Math.max(1,Math.hypot(input.x,input.y)),v=FULL*(input.sprint?1:.68);
      move(map,first,input.x/norm*v*dt,input.y/norm*v*dt);const dx=first.x-x0,dy=first.y-y0,ds=Math.hypot(dx,dy);
      first.dir=facing(dx,dy,first.dir);first.walk=ds>.01;if(first.walk){moved+=ds;distance+=ds;const l=path.at(-1);if(distance-l.d>=2){path.push({x:first.x,y:first.y,d:distance});while(path.length>2&&path[1].d<distance-100)path.shift();}
        first.phase+=ds/7;if(clock-lastBeat>=(input.sprint?.228:.326)){lastBeat=clock;onStep?.(map.surfaceAt(first.x,first.y));}}
      for(let i=1;i<actors.length;i++){const a=actors[i],b=behind(i===1?20:39),x=a.x,y=a.y,ax=b.x-x,ay=b.y-y,dist=Math.hypot(ax,ay);if(dist>.32){const f=Math.min(1,dt*(FULL+65)/dist);move(map,a,ax*f,ay*f);}const d=Math.hypot(a.x-x,a.y-y);a.walk=d>.01;a.dir=facing(a.x-x,a.y-y,a.dir);if(a.walk)a.phase+=d/(i===2?5:7);}
    }
    function advance(dt,input,onStep){remainder+=clamp(dt,0,.10);while(remainder+1e-10>=STEP){sim(STEP,input,onStep);remainder-=STEP;}}
    const camera=(vw,vh)=>({x:Math.round(clamp(actors[0].x-vw/2,0,Math.max(0,map.width-vw))),y:Math.round(clamp(actors[0].y-vh*.53,0,Math.max(0,map.height-vh)))});
    return {actors,advance,camera,get time(){return clock;},get distance(){return moved;}};
  }
  function inputs(node,stick,action,active){
    const held=new Set();let drag=null,vx=0,vy=0;
    function movementCode(e){return /^(Arrow(Up|Down|Left|Right)|Key[WASD])$/.test(e.code)?e.code:({w:"KeyW",a:"KeyA",s:"KeyS",d:"KeyD","ц":"KeyW","ф":"KeyA","ы":"KeyS","в":"KeyD"})[e.key?.toLowerCase()];}
    function clear(){held.clear();drag=null;vx=0;vy=0;stick.style.transform="translate(0,0)";}
    function key(e,down){if(!active())return;const code=movementCode(e)||e.code;if(["KeyW","KeyA","KeyS","KeyD","ArrowUp","ArrowLeft","ArrowDown","ArrowRight","ShiftLeft","ShiftRight"].includes(code)){e.preventDefault();if(down)held.add(code);else held.delete(code);}else if(down&&!e.repeat&&(code==="KeyE"||code==="Space")&&!e.target.closest("button,a,input")){e.preventDefault();action();}}
    window.addEventListener("keydown",e=>key(e,true));window.addEventListener("keyup",e=>key(e,false));window.addEventListener("blur",clear);document.addEventListener("visibilitychange",()=>{if(document.hidden)clear();});
    function slide(e){if(!active()||drag!==e.pointerId)return;const r=node.getBoundingClientRect(),rx=(e.clientX-r.left-r.width/2)/(r.width*.34),ry=(e.clientY-r.top-r.height/2)/(r.height*.34);const mag=Math.hypot(rx,ry),d=Math.max(1,mag);
      vx=mag<.12?0:rx/d;vy=mag<.12?0:ry/d;stick.style.transform="translate("+Math.round(vx*r.width*.26)+"px,"+Math.round(vy*r.height*.26)+"px)";}
    node.addEventListener("pointerdown",e=>{if(!active()||drag!==null)return;e.preventDefault();drag=e.pointerId;try{node.setPointerCapture(e.pointerId);}catch{}slide(e);});
    node.addEventListener("pointermove",slide);
    for(const name of ["pointercancel","lostpointercapture","pointerup"])node.addEventListener(name,e=>{if(drag===e.pointerId){drag=null;vx=0;vy=0;stick.style.transform="translate(0,0)";}});
    const has=(a,b)=>held.has(a)||held.has(b)?1:0;
    return {clear,read:()=>({x:vx+has("KeyD","ArrowRight")-has("KeyA","ArrowLeft"),y:vy+has("KeyS","ArrowDown")-has("KeyW","ArrowUp"),sprint:held.has("ShiftLeft")||held.has("ShiftRight")})};
  }
  window.Trail=Object.freeze({create,inputs,pass,move});
})();