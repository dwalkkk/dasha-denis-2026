(() => {
  "use strict";
  // All times are seconds. The five fitness engines remain the source of truth
  // for their timing windows, scores, cadence and original gauge artwork.
  const gym = new Map(["bar","bench","treadmill","true_machine","kettlebell"].map(k=>[k,window.GymCanvasGames]));
  // Isolated field recordings, shortened and faded; all three are CC0 1.0.
  // Purr: Mafon2, https://freesound.org/people/Mafon2/sounds/436542/
  // Crowd after a football win: FoolBoyMedia, https://freesound.org/people/FoolBoyMedia/sounds/397434/
  // Referee whistle: SpliceSound, https://freesound.org/people/SpliceSound/sounds/218318/
  // Small embedded takes keep this branch offline and within the two module
  // boundaries. Play them on the existing Foley world bus, never as ambience.
  const takes=Object.freeze({"purr":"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","cheer":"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","whistle":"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"});
  const backups={purr:"action_hearts",cheer:"action_success",whistle:"gym_bell"};
  function roomPlayer(play){return key=>{
    if(!Object.hasOwn(takes,key))return play(key);
    // The Windows WebKit media-element backend accepts local HTTP recordings
    // but rejects both data and blob media URLs (even for valid PCM WAV).
    // No browser sniffing, remote fetches, extra files or changes to Foley.
    if(location.protocol==="file:"||!(window.AudioContext||window.webkitAudioContext))return play(backups[key]);
    // The host resolves its event synchronously, then loads/decodes that
    // resolved URI asynchronously. Keep the world's resolver and catalog
    // unchanged before and after each individual room event.
    const bank=window.SFX_DATA;
    try{window.SFX_DATA={...bank,take:k=>k===key?"data:audio/mpeg;base64,"+takes[key]:bank.take(k)};return play(key);}
    finally{window.SFX_DATA=bank;}
  };}
  const games = new Map(), W=416, H=176;
  const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
  const box=(g,x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
  function line(g,x,y,X,Y,c,n=1){
    const steps=Math.max(1,Math.ceil(Math.abs(X-x)),Math.ceil(Math.abs(Y-y)));
    for(let i=0;i<=steps;i++)box(g,x+(X-x)*i/steps,y+(Y-y)*i/steps,n,n,c);
  }
  function frame(g,x,y,w,h,c,th=1){
    box(g,x,y,w,th,c);box(g,x,y+h-th,w,th,c);box(g,x,y,th,h,c);box(g,x+w-th,y,th,h,c);
  }
  function target(g,x,y,r,c){
    for(const [sx,sy] of [[-1,-1],[1,-1],[-1,1],[1,1]]){
      box(g,x+sx*r-(sx>0?3:0),y+sy*r,4,2,c);
      box(g,x+sx*r,y+sy*r-(sy>0?3:0),2,4,c);
    }
  }
  function pips(g,x,y,score,n,color){for(let i=0;i<n;i++)box(g,x+i*7,y,5,3,i<score?color:"#526277");}
  function say(s,msg,sfx){s.feedback=msg;if(sfx)s.play(sfx);}
  function finish(s,message){s.done=true;s.summary=message;s.play("ui_achievement");}
  function base(id,spot){return {gameId:id,time:0,done:false,feedback:"",summary:"",play:spot.play||(()=>{})};}
  const choice=["Камень","Ножницы","Бумага"];
  function hand(g,x,y,move,mirror){
    g.save();g.translate(x,y);g.scale(mirror?-1:1,1);
    const r=(a,b,w,h,c)=>box(g,a,b,w,h,c);
    r(-17,4,14,9,mirror?"#8b4e56":"#416170");r(-9,2,7,10,"#f0a77e");
    r(-5,-4,14,15,"#774d49");r(-5,-4,13,12,"#e8a580");r(-4,-5,9,3,"#ffe1af");
    if(move===2){for(let i=0;i<4;i++){r(5,-6+i*4,11-i,3,"#ad6c59");r(5,-6+i*4,9-i,2,"#f5c69b");}}
    else if(move===1){r(4,-8,13,3,"#ffcfa0");r(12,-10,8,2,"#f9c498");r(7,1,13,3,"#da9278");r(13,3,7,2,"#edb08b");}
    else for(let j=0;j<3;j++){r(3,-4+j*4,7,4,"#be7e68");r(4,-4+j*4,5,2,"#ffd3a3");}
    r(-6,4,11,4,"#efb58c");r(-5,5,6,1,"#ffddb1");g.restore();
  }
  games.set("rps",{
    create:s=>Object.assign(s,{us:0,them:0,rounds:0,pick:-1,reply:-1,lock:0}),
    update(s,dt){s.lock=Math.max(0,s.lock-dt);if(s.decided&&s.lock===0&&!s.done)finish(s,s.us>s.them?
      "Денис выиграл! Твикс смотрит на совок. Денис: «Ладно, понял». Лоток чист.":"Даша победила. Твикс проследил, чтобы Денис взял совок. Лоток чист!");},
    hit(s,n){if(!Number.isInteger(n)||n<0||n>2||s.lock||s.decided)return;
      s.pick=n;
      // Dasha often reads Denis's hand, but he can take a point or the match.
      // No infinite ties: a tie is followed by a decisive round.
      const k=Math.random(),tie=!s.wasTie&&k<.13,denis=k>.76;
      s.reply=tie?n:(n+(denis?1:2))%3;s.wasTie=tie;s.rounds++;s.lock=.75;
      if(!tie){if(denis)s.us++;else s.them++;}
      say(s,choice[n]+" / "+choice[s.reply]+". "+(tie?"Ничья. Твикс требует переигровку.":denis?"Очко Денису!":"Очко Даше!"),tie?"clink":"action_fabric");
      s.decided=s.us===2||s.them===2;
    },
    draw(g,s){box(g,78,87,260,70,"#44383a");box(g,80,89,256,66,"#b18065");box(g,83,92,250,59,"#ba8d70");
      for(let j=0;j<4;j++)box(g,84,93+j*15,248,1,"#a57b65");
      const bob=s.lock?Math.round(Math.sin(s.lock*14)*3):Math.round(Math.sin(s.time*4)*2);
      hand(g,149,120+bob,s.pick,false);hand(g,266,120-bob,s.reply,true);
      Sprites.draw(g,"twix",207,127,{pose:s.wasTie?"blink":"sit",direction:"down"});pips(g,116,142,s.us,2,"#8ed5d2");pips(g,288,142,s.them,2,"#ffd09b");
      if(s.decided){line(g,211,137,229,125,"#675550",2);box(g,205,136,9,5,"#d4ad8c");}},
    prompt:s=>({badge:"ДЕНИС "+s.us+" : "+s.them+" ДАША",title:s.feedback||"Твикс судит. Играем до двух побед.",actionText:"Выберите жест"})
  });
  const G={l:145,r:271,t:57,b:96,spotX:208,spotY:145};
  function aim(s){const phase=s.time*2.6,a=Math.sin(phase);
    s.ax=clamp(208+65*a+s.dx,140,276);s.ay=clamp(87-24*Math.abs(a)+5*Math.sin(phase*1.6)+s.dy,52,101);
    s.power=.57+.39*Math.sin(s.time*3.4+.3);s.keeper=208+43*Math.sin(s.time*2.05+.6);}
  games.set("penalty",{
    create(s){Object.assign(s,{goals:0,corners:0,shots:0,flight:null,dx:0,dy:0,cheer:0});aim(s);return s;},
    update(s,dt){aim(s);s.cheer=Math.max(0,s.cheer-dt);
      if(!s.flight)return;const f=s.flight;f.u+=dt;
      if(f.u>=.49&&!f.landed){f.landed=true;s.shots++;if(f.goal)s.goals++;if(f.corner)s.corners++;
        s.cheer=f.goal?.9:0;
        say(s,f.corner?"В девятку! Даша вскакивает с шарфом.":f.goal?"Гол! Мяч в сетке.":f.saved?"Вратарь достал!":"Рядом со штангой!",f.goal?"cheer":"action_miss");}
      if(f.u>=1.02){s.flight=null;if(s.shots===5)finish(s,"Пять ударов: "+s.goals+" в воротах, из них в девятку — "+s.corners+". Даша машет с трибуны!");}},
    hit(s,input){if(s.flight)return;
      if(typeof input==="string"&&["left","right","up","down"].includes(input)){if(input==="left")s.dx-=3;if(input==="right")s.dx+=3;if(input==="up")s.dy-=2;if(input==="down")s.dy+=2;
        s.dx=clamp(s.dx,-20,20);s.dy=clamp(s.dy,-12,12);return;}
      const manual=input&&Number.isFinite(input.x)&&Number.isFinite(input.y);
      const x=manual?input.x:s.ax,y=(manual?input.y:s.ay)+(s.power<.29?6:0);
      const inside=x>G.l+1&&x<G.r-1&&y>G.t+1&&y<G.b-1;
      const corner=inside&&y<=G.t+13&&(x<=G.l+17||x>=G.r-17);
      const saved=inside&&!corner&&Math.abs(x-s.keeper)<10&&y>G.t+12;
      s.flight={x,y,u:0,landed:false,corner,saved,goal:inside&&!saved};s.play("whoosh");
    },
    draw(g,s){const f=s.flight;
      for(const x of [154,262])target(g,x,65,6,Math.floor(s.time*3)%2?"#ffe99c":"#ffc372");
      if(!f){target(g,s.ax,s.ay,4,"#263747");box(g,s.ax-3,s.ay,7,1,"#ffffff");box(g,s.ax,s.ay-3,1,7,"#ffffff");}
      const u=f?Math.min(1,f.u/.49):0,x=f?G.spotX+(f.x-G.spotX)*u:G.spotX,y=f?G.spotY+(f.y-G.spotY)*u-Math.sin(u*Math.PI)*17:G.spotY;
      box(g,x-2,y-2,5,5,"#203345");box(g,x-1,y-3,3,6,"#fff8df");box(g,x-3,y-1,6,3,"#fff8df");box(g,x-1,y-1,2,2,"#35475a");
      box(g,161,157,94,6,"#172e38");box(g,163,159,Math.round(89*s.power),2,s.power>.82?"#f3ad7d":"#a1e2b4");pips(g,193,167,s.shots,5,"#ffe7a4");},
    prompt:s=>({badge:"УДАРЫ "+s.shots+"/5 · ГОЛЫ "+s.goals,title:s.feedback||"Лови верхний угол и силу. Можно нажать прямо на ворота.",actionText:"Удар"})
  });
  // Two virtual arcade monitors; pads are abstract beacons, never people.
  const nodes=[[55,74],[108,103],[160,71],[258,102],[310,70],[361,99]],sequence=[1,4,0,3,2,5,3,1,5,0,4,2,0,5];
  function cyberGrid(g,x,y,w,h,t){
    box(g,x,y,w,h,"#242b3d");for(let j=0;j<h;j+=11)box(g,x,y+j,w,1,j%2?"#333247":"#343c50");
    for(let i=0;i<w;i+=14)box(g,x+i,y,1,h,"#30384c");
    for(let i=0;i<5;i++){const a=x+6+(i*29+23)%Math.max(1,w-39),b=y+6+(i*19+3)%(h-22);
      box(g,a,b,16,6,"#39384d");box(g,a,b,12,1,"#495168");}
    box(g,x+3,y+3,4,2,Math.floor(t*2)%2?"#72cbbd":"#dfaf85");
  }
  games.set("clutch",{
    create:s=>Object.assign(s,{part:"aim",left:10,index:0,node:nodes[sequence[0]],ttl:1.55,hits:0,misses:0,sel:0,beats:0,phase:0,lock:0}),
    next(s){s.index++;s.node=nodes[sequence[s.index%sequence.length]];s.ttl=Math.max(.82,1.55-.07*s.hits);},
    update(s,dt){
      if(s.part==="aim"){s.left=Math.max(0,s.left-dt);s.ttl-=dt;
        if(s.left<=0||s.hits>=8){s.part="sync";s.phase=.06;s.lock=.2;say(s,"Обезвредь игровой заряд: три нажатия в светлой полосе.","ui_confirm");}
        else if(s.ttl<=0){s.misses++;this.next(s);}}
      else{s.phase=(s.phase+dt*.88)%1;s.lock=Math.max(0,s.lock-dt);}},
    hit(s,input){
      if(s.part==="aim"){
        if(input==="left"||input==="right"||input==="up"||input==="down"){s.sel=(s.sel+(input==="left"||input==="up"?5:1))%6;return;}
        const n=Number.isInteger(input)?input:s.sel;
        const ok=input&&Number.isFinite(input.x)?Math.hypot(input.x-s.node[0],input.y-s.node[1])<=15:n===sequence[s.index%sequence.length];
        if(ok){s.hits++;say(s,"Есть контакт!","type_click");this.next(s);}
        else{s.misses++;say(s,"Мимо. Ищи светлую цель.","ui_back");}}
      else if(s.lock<=0){s.lock=.23;if(s.phase>=.27&&s.phase<=.74){s.beats++;say(s,"Контакт "+s.beats+"/3","clink");
          if(s.beats===3)finish(s,"Учебный таймер остановлен! Попаданий: "+s.hits+". Даша снимает наушники: «Ещё катку?»");}
        else say(s,"Рано или поздно. Поймай светлую полосу.","ui_back");}},
    draw(g,s){box(g,0,0,W,H,"#291c2b");for(let i=0;i<10;i++)box(g,7+i*47,8,2,118,"#673244");
      // Wide monitor bezels, paired desks, cooling fans and keyboard islands.
      for(const x of [18,221]){box(g,x+8,137,162,5,"#5a3440");box(g,x+83,120,14,16,"#1b1b2b");box(g,x+65,134,48,4,"#151725");
        box(g,x,34,178,90,"#131621");box(g,x+2,35,174,2,"#91687a");cyberGrid(g,x+5,40,168,77,s.time);
        box(g,x+76,119,26,1,"#92858e");box(g,x+29,147,98,13,"#17171f");for(let j=0;j<3;j++)for(let i=0;i<16;i++)box(g,x+32+i*5,149+j*3,4,2,(i+j)%4?"#80527b":"#c26c91");
        box(g,x+142,151,7,9,"#d4c4c4");}
      if(s.part==="aim"){for(const [i,[x,y]] of nodes.entries()){target(g,x,y,8,i===s.sel?"#b8c5cc":"#596876");}
        const [x,y]=s.node;target(g,x,y,12,"#fbd687");frame(g,x-6,y-6,13,13,"#f6ba75",2);box(g,x-2,y-2,5,5,"#ffeab4");
        box(g,22,17,370,7,"#543348");box(g,24,19,Math.round(366*s.left/10),3,"#d58b98");}
      else{box(g,181,45,54,18,"#424451");frame(g,181,45,54,18,"#b17f8c",2);box(g,194,49,26,10,"#273c40");
        for(let i=0;i<3;i++){box(g,197+i*7,52,4,4,i<s.beats?"#9ad6b0":"#efbd87");}box(g,204,62,7,5,"#5c5962");
        box(g,91,67,234,37,"#1e2b39");frame(g,91,67,234,37,"#c58b9b",2);
        box(g,100,81,216,5,"#53637a");box(g,158,78,101,11,"#598f85");box(g,190,79,36,9,"#d8bf80");
        box(g,100+s.phase*215,75,3,17,"#fff4d1");pips(g,197,95,s.beats,3,"#ffca91");}},
    prompt:s=>({badge:s.part==="aim"?"CS2 · CLUTCH · "+Math.ceil(s.left)+" С · "+s.hits+" ПОПАДАНИЙ":"ИГРОВОЙ ЗАРЯД · "+s.beats+"/3",
      title:s.feedback||(s.part==="aim"?"Касайся светящихся целей. Номера слева направо: 1–6.":"Три нажатия в светлой полосе."),actionText:s.part==="aim"?"Попадание":"Синхронно"})
  });
  const steps=[0,1,3,2,0,3,1,2,3,1,0,2],hues=["#e8a391","#80cabb","#e6bd77","#b79bd6"];
  function arrow(g,x,y,n,color){
    const paths=[[3,-4,-2,0,3,4],[-4,-3,0,2,4,-3],[-4,3,0,-2,4,3],[-3,-4,2,0,-3,4]];
    const [a,b,c,d,e,f]=paths[n];line(g,x+a,y+b,x+c,y+d,color,2);line(g,x+c,y+d,x+e,y+f,color,2);
  }
  games.set("dance",{
    create:s=>Object.assign(s,{notes:steps.map((lane,i)=>({lane,at:1.54+i*.61,mark:0,cued:false})),combo:0,best:0,hits:0,pose:-1,poseTime:0}),
    update(s,dt){s.poseTime=Math.max(0,s.poseTime-dt);
      for(const n of s.notes){if(!n.cued&&s.time>=n.at-.10){n.cued=true;s.play("type_click");}
        if(!n.mark&&s.time>n.at+.24){n.mark=-1;s.combo=0;s.feedback="Следующий шаг.";}}
      if(s.time>s.notes.at(-1).at+.72)finish(s,"Денис хлопает с лавки! Шагов в ритм: "+s.hits+"/12. Лучшая серия: "+s.best+".");},
    hit(s,lane){if(!Number.isInteger(lane)||lane<0||lane>3)return;
      s.pose=lane;s.poseTime=.34;
      const n=s.notes.find(n=>!n.mark&&n.lane===lane&&Math.abs(n.at-s.time)<=.23);
      if(!n){s.combo=0;say(s,"Шаг между долями.","action_fabric");return;}
      n.mark=1;s.hits++;s.combo++;s.best=Math.max(s.best,s.combo);
      say(s,Math.abs(n.at-s.time)<.09?"Точно в долю!":"В такт!",s.combo%4===0?"action_bell":"clink");},
    draw(g,s){box(g,238,29,151,127,"rgba(35,42,55,.94)");box(g,238,28,151,2,"#efcc9a");
      for(let j=0;j<4;j++){const x=242+36*j;box(g,x,35,32,115,j%2?"#3e434e":"#353d4b");box(g,x+1,138,30,2,hues[j]);arrow(g,x+15,145,j,hues[j]);}
      for(const n of s.notes){const y=139-(n.at-s.time)*72;if(n.mark||y<38||y>153)continue;
        const x=244+36*n.lane;box(g,x,y-5,28,10,hues[n.lane]);arrow(g,x+13,y,n.lane,"#323746");}
    },
    prompt:s=>({badge:"10STUDIO · "+s.hits+"/12 · СЕРИЯ "+s.combo,title:s.feedback||"Попади в линию шага. Слева направо: влево, вниз, вверх, вправо.",actionText:"Танец"})
  });
  function register(id,api){if(!api||!["create","hit","update"].every(k=>typeof api[k]==="function"))throw Error("Invalid activity");gym.set(id,api);}
  function start(id,spot={}){
    const ext=games.get(id);if(ext){const s=ext.create(base(id,spot));return {state:s,
      update(dt){if(!s.done){s.time+=dt;ext.update(s,dt);}},hit(v){if(!s.done)return ext.hit(s,v);},
      draw:(g,t)=>ext.draw(g,s,t),prompt:touch=>ext.prompt(s,touch)};}
    const api=gym.get(id);if(!api)return null;const state=api.create({...spot,gameId:id});
    return {state,update:dt=>api.update(state,dt),hit:()=>api.hit(state),draw:(g,t)=>api.drawWidget?.(g,state,t),prompt:touch=>api.getPromptInfo?.(state,touch)};
  }
  // ids() is the published fitness catalog used by v4. Arcade modes have
  // their own catalog, but enter through exactly the same start() contract.
  window.PermMinigames=Object.freeze({register,start,roomPlayer,ids:()=>Array.from(gym.keys()),arcadeIds:()=>Array.from(games.keys())});
})();
