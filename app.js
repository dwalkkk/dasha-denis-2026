(() => {
  "use strict";
  const CURRENT_VER = "7";
  const $=id=>document.getElementById(id);
  const title=$("title-screen"),stage=$("world-screen"),canvas=$("world"),g=canvas.getContext("2d",{alpha:false});
  const prompt=$("object-prompt"),actionBtn=$("touch-action"),storyLayer=$("story-layer");
  const reduce=matchMedia("(prefers-reduced-motion: reduce)"),coarse=matchMedia("(pointer:coarse)");
  const keys={story:"dd2026_story_v1",trail:"dd2026_trail_v1",settings:"dd2026_settings_v1"};
  const read=k=>{try{return JSON.parse(localStorage.getItem(keys[k]))||{};}catch{return {};}};
  function write(k,val){try{localStorage.setItem(keys[k],JSON.stringify(val));}catch{/* A private tab can still play. */}}
  const saved=read("settings");const settings={season:Sprites.seasons.includes(saved.season)?saved.season:"winter",sound:saved.sound!==false};
  let mode="title",trail=null,near=null,seen=[],pageDone=null,timePrev=0,nextSave=0,noticeTimer=null,raf=0,gameToken=0;
  let story={progress:0,started:false,finished:false};
  function loadStory(){const s=read("story");return {progress:Number.isInteger(s.progress)?Math.max(0,Math.min(12,s.progress)):0,started:s.started===true,finished:s.finished===true};}
  function syncSetting(){Foley.setEnabled(settings.sound);const b=$("sfx-toggle");b.ariaPressed=String(settings.sound);b.setAttribute("aria-label",settings.sound?"Выключить звуки":"Включить звуки");b.firstElementChild.src=settings.sound?"media/sprites/ui/sound_on.png?v=7":"media/sprites/ui/sound_off.png?v=7";
    $("wardrobe").setAttribute("aria-label","Сменить одежду: "+({winter:"зима",spring:"весна",summer:"лето",autumn:"осень"})[settings.season]);}
  function saveTrail(){if(trail){const p=trail.actors[0];write("trail",{x:Math.round(p.x),y:Math.round(p.y)});}}
  function notify(s){clearTimeout(noticeTimer);$("notice").textContent=s;noticeTimer=setTimeout(()=>$("notice").textContent="",1750);}
  function resize(){if(mode==="title"){CoverArt.draw($("cover-art"));return;}if(stage.hidden)return;const w=canvas.clientWidth,h=canvas.clientHeight,zoom=h>560?Math.max(2,Math.round(h/360)):2;const a=Math.max(1,Math.round(w/zoom)),b=Math.max(1,Math.round(h/zoom));if(a!==canvas.width||b!==canvas.height){canvas.width=a;canvas.height=b;g.imageSmoothingEnabled=false;}}
  window.addEventListener("resize",resize);window.addEventListener("pagehide",saveTrail);
  const input=Trail.inputs($("joystick"),$("stick"),()=>interact(),()=>mode==="world");
  function showPage({kind="leaf",kicker="",title:heading,body="",action="Продолжить"}){input.clear();mode=kind;storyLayer.dataset.kind=kind;$("sheet-kicker").textContent=kicker;$("sheet-title").textContent=heading;$("sheet-copy").textContent=body;$("sheet-next").textContent=action;storyLayer.hidden=false;stage.inert=true;storyLayer.querySelector("article").focus({preventScroll:true});return new Promise(resolve=>{pageDone=()=>{pageDone=null;storyLayer.hidden=true;stage.inert=false;mode="world";document.activeElement?.blur();resolve();};});}
  $("sheet-next").addEventListener("click",()=>{Foley.unlock();Foley.play("ui_page");pageDone?.();});
  // A feature may own a full screen and its inputs without patching the shell.
  async function runScene(mount){const before=mode;input.clear();mode="scene";stage.inert=true;const layer=document.createElement("section");layer.className="screen feature-scene";layer.tabIndex=-1;layer.setAttribute("aria-label","Игровая сцена");$("stage").append(layer);layer.focus({preventScroll:true});const interaction=new AbortController();
    try{return await mount({layer,signal:interaction.signal,play:host.play,data:GAME_DATA,reducedMotion:reduce.matches});}
    finally{interaction.abort();layer.remove();stage.inert=false;input.clear();mode=before;timePrev=0;}}
  const host={showPage,runScene,notify,play:key=>Foley.play(key),data:GAME_DATA,get minigames(){return PermMinigames;}};
  async function finish(){await showPage({kind:"heart",kicker:"12 / 12 · СЕРДЦЕ",title:"Год собран",body:"Все двенадцать листов зимнего атласа открыты.",action:"Открыть послесловие"});await ProposalEpilogue.start(host);story.finished=true;write("story",story);}
  async function interact(){if(mode!=="world"||!trail)return;Foley.unlock();const p=trail.actors[0],o=PermMap.nearest(p.x,p.y);if(!o)return;
    if(o.kind==="landmark"){input.clear();mode="interior";Foley.play("room_door_open");try{await PermInteriors.enter(o,host);}finally{input.clear();mode="world";}return;}
    if(o.chapter>story.progress+1){notify("Сначала откройте лист: "+CHAPTERS[story.progress].title);Foley.play("ui_back");return;}
    const ch=CHAPTERS[o.chapter-1],mem=MEMORIES.find(m=>m.id===ch.memoryIds[0]);const fresh=o.chapter===story.progress+1;
    if(fresh){story.progress=o.chapter;write("story",story);Foley.play("ui_pickup");}else Foley.play("ui_page");
    await showPage({kind:"chapter",kicker:"ЗИМНИЙ АТЛАС / ЛИСТ "+String(ch.id).padStart(2,"0"),title:ch.title,body:mem?.body||"Лист открыт. Здесь появятся воспоминания этого месяца.",action:ch.id===12?"К сердцу":"На карту"});if(ch.id===12)await finish();}
  actionBtn.addEventListener("click",()=>{interact();actionBtn.blur();});
  $("wardrobe").addEventListener("click",e=>{settings.season=Sprites.seasons[(Sprites.seasons.indexOf(settings.season)+1)%Sprites.seasons.length];write("settings",settings);syncSetting();Foley.unlock();Foley.play("action_fabric");notify("Гардероб: "+({winter:"зима",spring:"весна",summer:"лето",autumn:"осень"})[settings.season]);e.currentTarget.blur();});
  $("sfx-toggle").addEventListener("click",e=>{settings.sound=!settings.sound;write("settings",settings);syncSetting();if(settings.sound){Foley.unlock();Foley.play("ui_confirm");}e.currentTarget.blur();});
  async function start(resume){if(mode!=="title")return;const token=++gameToken;mode="intro";title.hidden=true;Foley.unlock();Foley.play("ui_confirm");
    story=resume?loadStory():{started:true,progress:0,finished:false};
    if(!resume){await VKIntro.start({layer:$("intro-layer"),reducedMotion:reduce.matches,data:GAME_DATA,play:host.play});}
    if(token!==gameToken)return;story.started=true;write("story",story);trail=Trail.create(PermMap,resume?read("trail"):PermMap.spawn);stage.hidden=false;stage.inert=false;mode="world";resize();timePrev=0;nextSave=0;saveTrail();document.activeElement?.blur();cancelAnimationFrame(raf);raf=requestAnimationFrame(loop);
  }
  $("start-game").addEventListener("click",()=>{if(loadStory().started&&!window.confirm("Начать прогулку заново? Открытые листы будут сброшены."))return;start(false);});$("resume-game").addEventListener("click",()=>start(true));
  function promptFor(o){if(o.kind==="landmark")return o.label;return (o.chapter<=story.progress?"Лист: ":o.chapter===story.progress+1?"Открыть: ":"Закрыто: ")+CHAPTERS[o.chapter-1].title;}
  function render(){const p=trail.actors[0],w=canvas.width,h=canvas.height,cam=trail.camera(w,h),t=trail.time;near=PermMap.nearest(p.x,p.y);
    g.setTransform(1,0,0,1,-cam.x,-cam.y);g.imageSmoothingEnabled=false;PermMap.drawGround(g,cam,w,h);
    const props=PermMap.visible(cam,w,h);const sorted=props.concat(trail.actors.map(a=>({...a,kind:"actor"}))).sort((a,b)=>a.y-b.y||(a.kind==="actor"?1:0)-(b.kind==="actor"?1:0));seen=[];
    for(const o of sorted){if(o.kind==="actor"){if(o.x+16<cam.x||o.x-16>cam.x+w||o.y<cam.y||o.y-32>cam.y+h)continue;Sprites.draw(g,o.id,o.x,o.y,{season:settings.season,direction:o.dir,frame:o.walk?Math.floor(o.phase)%4:0});seen.push(o.id);}
      else{const covers=(o.kind==="fir"||o.kind==="landmark")&&trail.actors.some(a=>Math.abs(a.x-o.x)<(o.kind==="fir"?12:o.w/2+5)&&a.y<o.y&&a.y>o.y-(o.kind==="fir"?o.v:60));if(covers)g.globalAlpha=.53;PermMap.drawObject(g,o,story.progress,reduce.matches?0:t);g.globalAlpha=1;}}
    WorldWind.draw(g,cam.x,cam.y,w,h,t,PermMap.seasonAt,reduce.matches);g.setTransform(1,0,0,1,0,0);
    CrispText.begin(stage,cam,canvas);for(const o of props)if(o.kind==="landmark"&&o!==near&&Math.abs(o.x-p.x)<w*.5&&o.y>cam.y+32){CrispText.label(o.x,o.y-9,o.label);}
    const next=PermMap.chests[story.progress],current=CHAPTERS[Math.min(story.progress,11)];
    const m=$("hud-month"),month=story.progress===12?"Атлас собран":String(current.id).padStart(2,"0")+" / "+current.title;if(m.textContent!==month)m.textContent=month;
    const nextDistance=next?Math.hypot(next.x-p.x,next.y-p.y):0;$("route-guide").hidden=!next||Boolean(near);if(next&&!near){const d=nextDistance;$("route-arrow").style.transform="rotate("+(Math.atan2(next.y-p.y,next.x-p.x)*180/Math.PI+90)+"deg)";const route=String(story.progress)+"/12 · "+(d<39?"ВЫ РЯДОМ":Math.max(1,Math.round(d/8))+" М");if($("route-text").textContent!==route)$("route-text").textContent=route;}
    prompt.hidden=!near||mode!=="world";actionBtn.disabled=!near||mode!=="world";if(near){const label=promptFor(near),s=(coarse.matches?"":"[E] ")+label;if(prompt.textContent!==s)prompt.textContent=s;actionBtn.setAttribute("aria-label",label);const sx=canvas.clientWidth/w,sy=canvas.clientHeight/h;const anchor=(near.kind==="landmark"?near.y-69:near.y-21);
      prompt.style.left=Math.max(66,Math.min(canvas.clientWidth-66,(near.x-cam.x)*sx))+"px";prompt.style.top=Math.max(32,(anchor-cam.y)*sy)+"px";}
  }
  function loop(now){if(!trail)return;const dt=timePrev?Math.min(.1,(now-timePrev)/1000):0;timePrev=now;if(mode==="world"){trail.advance(dt,input.read(),surface=>Foley.play("step_"+surface));if(now>=nextSave){saveTrail();nextSave=now+800;}}render();raf=requestAnimationFrame(loop);}
  document.addEventListener("visibilitychange",()=>{timePrev=0;input.clear();if(document.hidden)saveTrail();});
  window.Game=Object.freeze({version:CURRENT_VER,snapshot:()=>({mode,progress:story.progress,season:settings.season,sound:settings.sound,player:trail?{x:trail.actors[0].x,y:trail.actors[0].y}:null,actors:trail?.actors.map(a=>({id:a.id,x:a.x,y:a.y}))||[],visibleActors:[...seen],distance:trail?.distance||0,near:near?.id||null,simulationTime:trail?.time||0})});
  const requested=new URLSearchParams(location.search).get("v");if(requested!==null&&requested!==CURRENT_VER){mode="version";title.hidden=true;$("version-gate").hidden=false;return;}
  story=loadStory();$("resume-game").hidden=!story.started;syncSetting();resize();document.fonts.ready.then(resize);
})();