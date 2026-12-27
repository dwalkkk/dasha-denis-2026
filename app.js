(() => {
  "use strict";
  const CURRENT_VER = "8";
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
  function syncSetting(){Foley.setEnabled(settings.sound);const b=$("sfx-toggle");b.ariaPressed=String(settings.sound);b.setAttribute("aria-label",settings.sound?"Выключить звуки":"Включить звуки");b.firstElementChild.src=settings.sound?"media/sprites/ui/sound_on.png?v=8":"media/sprites/ui/sound_off.png?v=8";
    $("wardrobe").setAttribute("aria-label","Сменить одежду: "+({winter:"зима",spring:"весна",summer:"лето",autumn:"осень"})[settings.season]);}
  function saveTrail(){if(trail){const p=trail.actors[0];write("trail",{x:Math.round(p.x),y:Math.round(p.y)});}}
  function notify(s){clearTimeout(noticeTimer);$("notice").textContent=s;noticeTimer=setTimeout(()=>$("notice").textContent="",1750);}
  function resize(){if(mode==="title"){CoverArt.draw($("cover-art"));return;}if(stage.hidden)return;const w=canvas.clientWidth,h=canvas.clientHeight,zoom=h>560?Math.max(2,Math.round(h/360)):2;const a=Math.max(1,Math.round(w/zoom)),b=Math.max(1,Math.round(h/zoom));if(a!==canvas.width||b!==canvas.height){canvas.width=a;canvas.height=b;g.imageSmoothingEnabled=false;}}
  window.addEventListener("resize",resize);window.addEventListener("pagehide",saveTrail);
  const input=Trail.inputs($("joystick"),$("stick"),()=>interact(),()=>mode==="world");
  // A chapter owns just one card and its native media at a time.
  const pad=n=>String(n).padStart(2,"0");
  const monthNames=["Январь","Февраль","Март","Апрель","Май","Июнь","Июль","Август","Сентябрь","Октябрь","Ноябрь","Декабрь"];
  const album=$("album-dialog"),zoom=$("memory-zoom"),photo=$("memory-photo"),mediaBox=$("memory-media");
  let chapterView=null,cardEvents=null,heldFoley=false,swipe=null,suppressPhotoClick=0;
  const make=(tag,cls,label)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(label!=null)n.textContent=label;return n;};
  const mediaEls=()=>Array.from(mediaBox.querySelectorAll("audio,video"));
  const fileOf=slot=>typeof slot==="string"?slot:slot&&!slot.placeholder&&typeof slot.src==="string"?slot.src:"";
  function balanceFoley(){
    const playing=mediaEls().some(el=>!el.paused&&!el.ended&&!el.error);
    if(playing!==heldFoley){heldFoley=playing;Foley.setEnabled(settings.sound&&!playing);}
  }
  function ownMedia(el){
    const signal=cardEvents.signal;
    el.addEventListener("play",()=>{for(const other of mediaEls())if(other!==el)other.pause();balanceFoley();},{signal});
    for(const ev of ["pause","ended","error"])el.addEventListener(ev,balanceFoley,{signal});
  }
  function releaseCard(){
    cardEvents?.abort();cardEvents=null;swipe=null;
    for(const el of mediaEls()){el.pause();el.removeAttribute("src");el.load();}
    mediaBox.replaceChildren();balanceFoley();
    photo.querySelector("img")?.remove();photo.hidden=true;
    if(zoom.open)zoom.close();
    $("zoom-frame").replaceChildren();
  }
  function voiceNote(mem){
    const wrap=make("div","voice-note"),toggle=make("button","voice-toggle"),icon=make("span","voice-icon");
    const words=make("span","voice-words"),label=make("span","voice-label","Голосовое: "+(mem.audioLabel||mem.title));
    const line=make("span","voice-line"),bar=make("progress","voice-progress"),clock=make("span","voice-clock","0:00 / –:––");
    const el=make("audio");el.preload="metadata";el.src=mem.audio;el.hidden=true;toggle.type="button";
    icon.setAttribute("aria-hidden","true");bar.max=1;bar.value=0;bar.setAttribute("aria-hidden","true");clock.setAttribute("aria-hidden","true");
    line.append(bar,clock);words.append(label,line);toggle.append(icon,words);wrap.append(toggle,el);mediaBox.append(wrap);ownMedia(el);
    const signal=cardEvents.signal,format=x=>Math.floor(x/60)+":"+pad(Math.floor(x%60));
    function paint(){
      const playing=!el.paused&&!el.ended,known=Number.isFinite(el.duration)&&el.duration>0;
      toggle.dataset.playing=String(playing);toggle.setAttribute("aria-pressed",String(playing));
      toggle.setAttribute("aria-label",(playing?"Приостановить":"Воспроизвести")+" голосовое: "+(mem.audioLabel||mem.title));
      bar.value=known?Math.min(1,el.currentTime/el.duration):0;
      clock.textContent=format(el.currentTime||0)+" / "+(known?format(el.duration):"–:––");
    }
    for(const ev of ["loadedmetadata","durationchange","play","pause","timeupdate","ended","error"])el.addEventListener(ev,paint,{signal});
    toggle.addEventListener("click",()=>{
      if(!el.paused){el.pause();return;}
      if(el.ended)el.currentTime=0;
      el.play().catch(e=>{if(!signal.aborted&&e.name!=="AbortError"){notify("Не удалось воспроизвести запись. Попробуйте ещё раз.");paint();}});
    },{signal});paint();
  }
  function videoSlots(ch,mem){
    const seen=new Set();
    for(const slot of [...(mem.videoSlots||[]),...(ch.videoSlots||[])]){
      const src=fileOf(slot);if(!src||seen.has(src))continue;seen.add(src);
      const vid=make("video"),fig=make("figure","memory-clip"),caption=slot.title||"Видео из альбома";
      vid.controls=true;vid.playsInline=true;vid.preload="metadata";vid.src=src;vid.setAttribute("aria-label",caption);
      fig.append(vid,make("figcaption",null,caption));mediaBox.append(fig);ownMedia(vid);
    }
  }
  function renderCard(){
    releaseCard();cardEvents=new AbortController();
    const {ch,cards,index}=chapterView,mem=cards[index];if(!mem)return;
    const date=mem.dateLabel||mem.date||(monthNames[ch.month-1]+" "+ch.year);
    $("memory-heading").hidden=false;$("memory-date").textContent=date;$("memory-title").textContent=mem.title;
    $("sheet-copy").textContent=mem.body;$("sheet-details").scrollTop=0;$("sheet-spread").scrollTop=0;
    const slot=(mem.photos||[]).find(x=>fileOf(x)),src=fileOf(slot);
    if(src){const img=make("img");img.alt=slot.caption||mem.title;img.draggable=false;img.src=src;photo.prepend(img);
      photo.setAttribute("aria-label","Увеличить фотографию: "+img.alt);photo.hidden=false;}
    $("memory-pager").hidden=cards.length<2;$("memory-count").textContent=(index+1)+" / "+cards.length;
    $("memory-prev").disabled=index===0;$("memory-next").disabled=index===cards.length-1;
    if(mem.audio)voiceNote(mem);videoSlots(ch,mem);
  }
  function turnCard(by){
    if(mode!=="chapter"||!chapterView||zoom.open)return;
    const i=chapterView.index+by;if(i<0||i>=chapterView.cards.length)return;
    chapterView.index=i;renderCard();if(document.activeElement===document.body)storyLayer.querySelector("article").focus({preventScroll:true});Foley.play("ui_page");
  }
  $("memory-prev").addEventListener("click",()=>turnCard(-1));$("memory-next").addEventListener("click",()=>turnCard(1));
  function closeZoom(){if(zoom.open)zoom.close();$("zoom-frame").replaceChildren();if(chapterView)photo.focus({preventScroll:true});}
  photo.addEventListener("click",e=>{
    if(!chapterView||zoom.open||(e.detail&&performance.now()<suppressPhotoClick))return;
    const img=photo.querySelector("img");if(!img)return;
    $("zoom-title").textContent=img.alt;$("zoom-frame").replaceChildren(img.cloneNode());zoom.showModal();$("zoom-close").focus();
  });
  $("zoom-close").addEventListener("click",closeZoom);
  zoom.addEventListener("cancel",e=>{e.preventDefault();closeZoom();});
  zoom.addEventListener("click",e=>{if(e.target===$("zoom-frame"))closeZoom();});
  const spread=$("sheet-spread");
  spread.addEventListener("pointerdown",e=>{
    if(mode!=="chapter"||!e.isPrimary||e.button!==0||e.target.closest("#memory-media"))return;
    suppressPhotoClick=0;swipe={id:e.pointerId,x:e.clientX,y:e.clientY};
  });
  spread.addEventListener("pointercancel",()=>{swipe=null;});
  spread.addEventListener("pointerup",e=>{
    if(!swipe||swipe.id!==e.pointerId)return;const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;swipe=null;
    if(Math.abs(dx)>=36&&Math.abs(dx)>Math.abs(dy)*1.45){suppressPhotoClick=performance.now()+360;turnCard(dx<0?1:-1);}
  });
  document.addEventListener("keydown",e=>{
    if(mode!=="chapter"||zoom.open||e.altKey||e.ctrlKey||e.metaKey||e.target.closest?.("video,input"))return;
    if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();turnCard(e.key==="ArrowLeft"?-1:1);}
    if(e.key==="Escape"&&chapterView?.fromAlbum){e.preventDefault();$("sheet-next").click();}
  });
  function pauseSheetMedia(){for(const el of mediaEls())el.pause();balanceFoley();}
  document.addEventListener("visibilitychange",()=>{if(document.hidden)pauseSheetMedia();});window.addEventListener("pagehide",pauseSheetMedia);

  function showPage({kind="leaf",kicker="",title:heading,body="",action="Продолжить",chapter=null,fromAlbum=false}){
    input.clear();mode=kind;storyLayer.dataset.kind=kind;$("sheet-kicker").textContent=kicker;$("sheet-title").textContent=heading;
    $("sheet-copy").textContent=body;$("sheet-next").textContent=action;
    if(chapter){
      const cards=chapter.memoryIds.map(id=>MEMORIES.find(m=>m.id===id)).filter(Boolean);
      chapterView={ch:chapter,cards,index:0,fromAlbum};renderCard();
    }
    storyLayer.hidden=false;stage.inert=true;storyLayer.querySelector("article").focus({preventScroll:true});
    return new Promise(resolve=>{pageDone=()=>{
      pageDone=null;if(chapterView){releaseCard();chapterView=null;$("memory-heading").hidden=true;$("memory-pager").hidden=true;}
      storyLayer.hidden=true;stage.inert=false;mode="world";document.activeElement?.blur();resolve();
    };});
  }
  $("sheet-next").addEventListener("click",()=>{pageDone?.();Foley.unlock();Foley.play("ui_page");});
  function showChapter(ch,fromAlbum=false){
    return showPage({kind:"chapter",kicker:"ЗИМНИЙ АТЛАС / ЛИСТ "+pad(ch.id),title:ch.title,
      body:"Здесь появятся воспоминания этого месяца.",chapter:ch,fromAlbum,action:fromAlbum?"К альбому":ch.id===12?"К сердцу":"На карту"});
  }
  // A feature may own a full screen and its inputs without patching the shell.
  async function runScene(mount){const before=mode;input.clear();mode="scene";stage.inert=true;const layer=document.createElement("section");layer.className="screen feature-scene";layer.tabIndex=-1;layer.setAttribute("aria-label","Игровая сцена");$("stage").append(layer);layer.focus({preventScroll:true});const interaction=new AbortController();
    try{return await mount({layer,signal:interaction.signal,play:host.play,data:GAME_DATA,reducedMotion:reduce.matches});}
    finally{interaction.abort();layer.remove();stage.inert=false;input.clear();mode=before;timePrev=0;}}
  const host={showPage,runScene,notify,play:key=>Foley.play(key),data:GAME_DATA,get minigames(){return PermMinigames;}};
  function closeAlbum(restore=true){
    if(mode!=="album")return;album.close();stage.inert=false;mode="world";input.clear();timePrev=0;
    if(restore)$("open-album").focus({preventScroll:true});
  }
  function openAlbum(focusMonth=0){
    if(mode!=="world")return;
    input.clear();mode="album";stage.inert=true;const grid=$("album-months");grid.replaceChildren();
    for(const ch of CHAPTERS){
      const unlocked=ch.id<=story.progress,name=monthNames[ch.month-1],b=make("button","album-month");
      b.type="button";b.dataset.month=ch.id;b.setAttribute("aria-label",name+" "+ch.year+" · "+(unlocked?"Открыто":"Закрыто"));
      b.setAttribute("aria-disabled",String(!unlocked));b.append(make("span","month-number",pad(ch.id)),make("strong",null,name),
        make("small",null,unlocked?"Открыто":"Закрыто"));
      grid.append(b);
    }
    $("album-status").textContent="Листов открыто: "+story.progress+" из "+CHAPTERS.length;
    $("album-finale").hidden=story.progress<12;album.showModal();
    const target=focusMonth?grid.querySelector('[data-month="'+focusMonth+'"]'):$("album-close");target?.focus({preventScroll:true});
  }
  // A modal returns keyboard focus to its HUD button. E still means world
  // interaction there; Space/Enter keep their native button behavior.
  stage.querySelector("nav").addEventListener("keydown",e=>{
    if(mode==="world"&&e.code==="KeyE"&&!e.repeat){e.preventDefault();e.stopPropagation();interact();}
  });
  $("open-album").addEventListener("click",()=>{Foley.unlock();Foley.play("ui_page");openAlbum();});
  $("album-close").addEventListener("click",()=>closeAlbum());
  album.addEventListener("cancel",e=>{e.preventDefault();closeAlbum();});
  $("album-months").addEventListener("click",async e=>{
    const b=e.target.closest("[data-month]");if(!b||mode!=="album")return;
    const ch=CHAPTERS.find(c=>c.id===Number(b.dataset.month));if(!ch)return;
    if(ch.id>story.progress){
      $("album-status").replaceChildren(document.createTextNode(monthNames[ch.month-1]+": лист закрыт. Следующий сундук на карте: "+monthNames[story.progress]+"."));
      Foley.play("ui_back");return;
    }
    closeAlbum(false);Foley.play("ui_page");await showChapter(ch,true);openAlbum(ch.id);
  });
  async function playFinale(){await ProposalEpilogue.start(host);story.finished=true;write("story",story);}
  $("album-finale").addEventListener("click",async()=>{
    if(mode!=="album"||story.progress<12)return;closeAlbum(false);Foley.play("ui_page");await playFinale();$("open-album").focus({preventScroll:true});
  });
  async function finish(){await showPage({kind:"heart",kicker:"12 / 12 · СЕРДЦЕ",title:"Год собран",body:"Все двенадцать листов зимнего атласа открыты.",action:"Открыть послесловие"});await playFinale();}

  let petAt=-Infinity;
  const cat=()=>trail?.actors.find(a=>a.id==="twix");
  function targetNear(p){
    const map=PermMap.nearest(p.x,p.y),a=cat();if(!a)return map;
    const d=Math.hypot(p.x-a.x,p.y-a.y);
    // Keep an actual doorstep usable, but let a player who turns to the cat pet her.
    if(d<=25&&(!map||d+5<Math.hypot(p.x-map.actionX,p.y-map.actionY)))return a;
    return map;
  }
  function petTwix(){
    if(mode!=="world"||!trail)return;
    petAt=trail.time;Foley.unlock();Foley.play("action_hearts");notify("Твикс щурится и мурчит под ладонью.");
  }
  function petHearts(a,t){
    const age=t-petAt;if(!a||age<0||age>=1.55)return;
    g.save();g.globalAlpha=Math.min(1,(1.55-age)*3);
    for(let i=0;i<3;i++){
      const v=reduce.matches ? .35 : Math.max(0,age-i*.12),x=Math.round(a.x+(i-1)*7+(reduce.matches?0:Math.sin(v*3+i)*1.8));
      const y=Math.round(a.y-18-Math.min(1.38,v)*10-(i===1?4:0));
      g.fillStyle="#ff999f";g.fillRect(x-2,y,2,1);g.fillRect(x+1,y,2,1);g.fillRect(x-2,y+1,5,1);g.fillRect(x-1,y+2,3,1);g.fillRect(x,y+3,1,1);
      g.fillStyle="#ffe8c9";g.fillRect(x-2,y,1,1);
    }
    g.restore();
  }
  canvas.addEventListener("click",e=>{
    if(mode!=="world")return;
    const a=cat();if(!a)return;const r=canvas.getBoundingClientRect(),cam=trail.camera(canvas.width,canvas.height);
    const sx=r.width/canvas.width,sy=r.height/canvas.height,dx=e.clientX-r.left-(a.x-cam.x)*sx,dy=e.clientY-r.top-(a.y-7-cam.y)*sy;
    if(Math.abs(dx)<=Math.max(22,9*sx)&&Math.abs(dy)<=Math.max(22,8*sy))petTwix();
  });
  async function interact(){if(mode!=="world"||!trail)return;Foley.unlock();const o=targetNear(trail.actors[0]);if(!o)return;if(o.id==="twix"){petTwix();return;}
    if(o.kind==="landmark"){input.clear();mode="interior";Foley.play("room_door_open");try{await PermInteriors.enter(o,host);}finally{input.clear();mode="world";}return;}
    if(o.chapter>story.progress+1){notify("Сначала откройте лист: "+CHAPTERS[story.progress].title);Foley.play("ui_back");return;}
    const ch=CHAPTERS[o.chapter-1];const fresh=o.chapter===story.progress+1;
    if(fresh){story.progress=o.chapter;write("story",story);Foley.play("ui_pickup");}else Foley.play("ui_page");
    await showChapter(ch);if(ch.id===12)await finish();}
  actionBtn.addEventListener("click",()=>{interact();actionBtn.blur();});
  $("wardrobe").addEventListener("click",e=>{settings.season=Sprites.seasons[(Sprites.seasons.indexOf(settings.season)+1)%Sprites.seasons.length];write("settings",settings);syncSetting();Foley.unlock();Foley.play("action_fabric");notify("Гардероб: "+({winter:"зима",spring:"весна",summer:"лето",autumn:"осень"})[settings.season]);e.currentTarget.blur();});
  $("sfx-toggle").addEventListener("click",e=>{settings.sound=!settings.sound;write("settings",settings);syncSetting();if(settings.sound){Foley.unlock();Foley.play("ui_confirm");}e.currentTarget.blur();});
  async function start(resume){if(mode!=="title")return;const token=++gameToken;mode="intro";title.hidden=true;Foley.unlock();Foley.play("ui_confirm");
    story=resume?loadStory():{started:true,progress:0,finished:false};
    if(!resume){await VKIntro.start({layer:$("intro-layer"),reducedMotion:reduce.matches,data:GAME_DATA,play:host.play});}
    if(token!==gameToken)return;story.started=true;write("story",story);trail=Trail.create(PermMap,resume?read("trail"):PermMap.spawn);stage.hidden=false;stage.inert=false;mode="world";resize();timePrev=0;nextSave=0;saveTrail();document.activeElement?.blur();cancelAnimationFrame(raf);raf=requestAnimationFrame(loop);
  }
  $("start-game").addEventListener("click",()=>{if(loadStory().started&&!window.confirm("Начать прогулку заново? Открытые листы будут сброшены."))return;start(false);});$("resume-game").addEventListener("click",()=>start(true));
  function promptFor(o){if(o.id==="twix")return "Погладить Твикса";if(o.kind==="landmark")return o.label;return (o.chapter<=story.progress?"Лист: ":o.chapter===story.progress+1?"Открыть: ":"Закрыто: ")+CHAPTERS[o.chapter-1].title;}
  function render(){const p=trail.actors[0],w=canvas.width,h=canvas.height,cam=trail.camera(w,h),t=trail.time;near=targetNear(p);
    g.setTransform(1,0,0,1,-cam.x,-cam.y);g.imageSmoothingEnabled=false;PermMap.drawGround(g,cam,w,h);
    const props=PermMap.visible(cam,w,h);const sorted=props.concat(trail.actors.map(a=>({...a,kind:"actor"}))).sort((a,b)=>a.y-b.y||(a.kind==="actor"?1:0)-(b.kind==="actor"?1:0));seen=[];
    for(const o of sorted){if(o.kind==="actor"){if(o.x+16<cam.x||o.x-16>cam.x+w||o.y<cam.y||o.y-32>cam.y+h)continue;Sprites.draw(g,o.id,o.x,o.y,{season:settings.season,direction:o.dir,frame:o.walk?Math.floor(o.phase)%4:0,petted:o.id==="twix"&&t-petAt<1.55});seen.push(o.id);}
      else{const covers=(o.kind==="fir"||o.kind==="landmark")&&trail.actors.some(a=>Math.abs(a.x-o.x)<(o.kind==="fir"?12:o.w/2+5)&&a.y<o.y&&a.y>o.y-(o.kind==="fir"?o.v:60));if(covers)g.globalAlpha=.53;PermMap.drawObject(g,o,story.progress,reduce.matches?0:t);g.globalAlpha=1;}}
    petHearts(cat(),t);
    WorldWind.draw(g,cam.x,cam.y,w,h,t,PermMap.seasonAt,reduce.matches);g.setTransform(1,0,0,1,0,0);
    CrispText.begin(stage,cam,canvas);for(const o of props)if(o.kind==="landmark"&&o!==near&&Math.abs(o.x-p.x)<w*.5&&o.y>cam.y+32){CrispText.label(o.x,o.y-9,o.label);}
    const next=PermMap.chests[story.progress],current=CHAPTERS[Math.min(story.progress,11)];
    const m=$("hud-month"),month=story.progress===12?"Атлас собран":String(current.id).padStart(2,"0")+" / "+current.title;if(m.textContent!==month)m.textContent=month;
    const nextDistance=next?Math.hypot(next.x-p.x,next.y-p.y):0;$("route-guide").hidden=!next||Boolean(near);if(next&&!near){const d=nextDistance;$("route-arrow").style.transform="rotate("+(Math.atan2(next.y-p.y,next.x-p.x)*180/Math.PI+90)+"deg)";const route=String(story.progress)+"/12 · "+(d<39?"ВЫ РЯДОМ":Math.max(1,Math.round(d/8))+" М");if($("route-text").textContent!==route)$("route-text").textContent=route;}
    prompt.hidden=!near||mode!=="world";actionBtn.disabled=!near||mode!=="world";if(near){const label=promptFor(near),s=(coarse.matches?"":"[E] ")+label;if(prompt.textContent!==s)prompt.textContent=s;actionBtn.setAttribute("aria-label",label);const sx=canvas.clientWidth/w,sy=canvas.clientHeight/h;const anchor=near.y-(near.kind==="landmark"?69:near.id==="twix"?38:21);
      const half=prompt.offsetWidth/2+6;
      prompt.style.left=Math.max(half,Math.min(canvas.clientWidth-half,(near.x-cam.x)*sx))+"px";
      prompt.style.top=Math.max(prompt.offsetHeight+6,(anchor-cam.y)*sy)+"px";
    }else if(actionBtn.getAttribute("aria-label")!=="Нет действия рядом"){actionBtn.setAttribute("aria-label","Нет действия рядом");}
  }
  function loop(now){if(!trail)return;const dt=timePrev?Math.min(.1,(now-timePrev)/1000):0;timePrev=now;if(mode==="world"){trail.advance(dt,input.read(),surface=>Foley.play("step_"+surface));if(now>=nextSave){saveTrail();nextSave=now+800;}}render();raf=requestAnimationFrame(loop);}
  document.addEventListener("visibilitychange",()=>{timePrev=0;input.clear();if(document.hidden)saveTrail();});
  window.Game=Object.freeze({version:CURRENT_VER,snapshot:()=>({mode,progress:story.progress,season:settings.season,sound:settings.sound,player:trail?{x:trail.actors[0].x,y:trail.actors[0].y}:null,actors:trail?.actors.map(a=>({id:a.id,x:a.x,y:a.y}))||[],visibleActors:[...seen],distance:trail?.distance||0,near:near?.id||null,simulationTime:trail?.time||0})});
  const requested=new URLSearchParams(location.search).get("v");if(requested!==null&&requested!==CURRENT_VER){mode="version";title.hidden=true;$("version-gate").hidden=false;return;}
  story=loadStory();$("resume-game").hidden=!story.started;syncSetting();resize();document.fonts.ready.then(resize);
})();