"""Visual and gameplay regressions for the current Canvas engine.

Run with python -B tests/test_sprite_polish.py. Requires Playwright Chromium and WebKit.
"""
import sys
from http.server import ThreadingHTTPServer
from playwright.sync_api import sync_playwright
from playtest_smoke import site

# Allow parallel image/audio requests from the WebKit device profile.
ThreadingHTTPServer.request_queue_size = 128

ART_CHECKS = """() => {
  const S = PixelSprites;
  const assert = (condition, msg) => {if (!condition) throw Error(msg)};
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const g = canvas.getContext('2d', {willReadFrequently:true});
  const tile = (id, season, dir='down', frame=0, options={}) => {
    g.clearRect(0,0,32,32);
    if (id === 'twix') S.drawTwix(g,16,30,1,1,{dir,frame,noShadow:true,...options});
    else S.drawCharacter(g,id,8,7,1,frame,season,false,dir,{t:1,...options});
    const bytes = g.getImageData(0,0,32,32).data;
    let feet=0, count=0;
    for(let i=3;i<bytes.length;i+=4) {
      if (!bytes[i]) continue;
      assert(bytes[i] === 255, id+' translucent pixel');
      const x = (i>>2)%32, y = i>>7;
      assert(x>0 && x<31 && y<31, id+' edge bleed');
      if(y===30) feet++;
      count++;
    }
    assert(feet>=(id === 'twix' ? 2 : 3) && count>100, [id,season,dir,frame,feet,count].join(' '));
    if (id !== 'twix' && ['left','right'].includes(dir) && frame%2) {
      // The planted sole must lead in both strides, even when the far leg leads.
      const sole=[];
      for(let x=0;x<32;x++) if(bytes[(30*32+x)*4+3]) sole.push(x);
      assert(sole.length===6 && sole[5]-sole[0]===5, 'split sole '+id+' '+season);
      assert(dir==='left' ? sole[5]<16 : sole[0]>=16,'reversed step '+id+' '+dir);
    }
    return canvas.toDataURL();
  };
  let checked=0;
  const dirs=['down','down_left','left','up_left','up','up_right','right','down_right'];
  const seasons=['winter','spring','summer','autumn','amkar','proposal'];
  for(const id of ['dasha','denis']) {
    for(const season of seasons) {
      for(const dir of dirs) {
        const cells = [0,1,2,3].map(f=>tile(id,season,dir,f));
        assert(new Set(cells).size===4, 'walk '+id+' '+season+' '+dir);
        checked += cells.length;
      }
    }
    assert(new Set(seasons.slice(0,4).map(s=>tile(id,s))).size===4,id+' seasonal looks');
    assert(tile(id,'winter')!==tile(id,'winter','down',0,{blink:true}),id+' blink');
    for(const slot of ['top','bottom','acc']) {
      const items=S.WARDROBE_CATALOG[id][slot].filter(i=>i.id!=='auto');
      const looks=items.map(i=>tile(id,'winter','down',0,{wardrobeOverride:{[slot]:i.id}}));
      assert(new Set(looks).size===items.length, id+' '+slot+' options must all render');
    }
  }
  for(const dir of dirs) {
    const cells=[0,1,2,3].map(f=>tile('twix','winter',dir,f));
    assert(new Set(cells).size===(dir==='up'||dir==='down'?2:3), 'cat walk '+dir);
    checked+=cells.length;
  }
  const catPoses=['','sit','pet','loaf'].map(pose=>tile('twix','winter','down',0,{pose}));
  assert(new Set(catPoses).size===4,'cat poses');
  assert(tile('twix','winter','right')!==tile('twix','winter','left'),'cat direction');
  assert(tile('twix','winter')!==tile('twix','winter','down',0,{pose:'pet'}),'cat pet');
  const normal=tile('dasha','summer');
  S.setWardrobe('dasha',{bottom:'blue_jeans'});
  assert(normal!==tile('dasha','summer'),'saved trousers');
  S.resetWardrobe();
  assert(normal===tile('dasha','summer'),'reset');
  const calls=[];
  const old=S.drawCharacter, seated=S.drawSitLieCharacter;
  S.drawCharacter=S.drawSitLieCharacter=(_ctx,name)=>calls.push(name);
  try {
    for(const name of ['zvezda_stadium','dance_10studio']){
      const room=PixelInteriors.get(name);
      room.drawBackground(g,1,{x:540,y:480});
    }
  } finally { S.drawCharacter=old; S.drawSitLieCharacter=seated }
  assert(calls.length===0,'extra actor baked into room '+calls);
  const rain={open:0,level:0};
  for(let i=0;i<270;i++) WorldWind.stepRain(rain,true,true,1/60,false,1);
  assert(rain.open===1 && rain.level===1,'umbrella opening');
  for(let i=0;i<100;i++) WorldWind.stepRain(rain,true,true,1/60,false,.32);
  assert(rain.open===1,'umbrella flicker near border');
  for(let i=0;i<240;i++) WorldWind.stepRain(rain,false,true,1/60,false,0);
  assert(!rain.open && !rain.level,'rain in dry area');
  const A=StadiumArt;
  for(const sign of [-1,1]) {
    const pose=A.keeperPose(240+sign*67,148,.3,sign,1,93);
    const hand=pose.limbs.find(l=>l.sign===sign).hand;
    assert(A.keeperTouches(pose,...hand),'glove ignored');
    assert(A.keeperTouches(pose,...pose.head),'head ignored');
    assert(!A.keeperTouches(pose,240-sign*84,90),'empty corner blocked');
  }
  for(const [time, result] of [[0,'Мимо!'],[Math.PI/7.2,'ГОЛ!']]) {
    const d=A.startDrill(), player={x:220,y:380,frame:0};
    const noop=()=>{};
    A.updateDrill(d,player,0,noop);
    assert(d.gate===0,'skipped cones');
    assert(A.drillAction(d,player)===null,'cancel drill');
    for(const [x,y] of [[450,324],[340,450],[220,380]]) A.updateDrill(d,{x,y},0,noop);
    A.updateDrill(d,player,time,noop);
    A.drillAction(d,player);
    A.updateDrill(d,player,.45,noop);
    assert(d.shot.result===result,'shot timing');
    assert(!A.updateDrill(d,player,2,noop),'drill reset');
  }
  return checked;
}"""

# Advance only the match RAF. The browser handles keyboard, button and touch events.
# Keep the world loop, game state, shot resolution and save callback unmodified.
MATCH_CLOCK = """() => {
  const start = PermGames.open;
  const raf = window.requestAnimationFrame;
  let time=100, tick;
  const capture = fn => { tick=fn; return -1 };
  const isolated = fn => {
    window.requestAnimationFrame=capture;
    try { fn() } finally { window.requestAnimationFrame=raf }
  };
  PermGames.open=(...args)=>isolated(()=>start(...args));
  window.advanceMatch = count=>isolated(()=>{
    for(let i=0;i<count;i++)tick(time+=20);
  });
}"""


def run(pw, base, mode):
    mobile = mode != 'desktop'
    opts = dict(viewport=dict(width=1440, height=860))
    if mobile:
        opts = dict(pw.devices['iPhone 13'])
        opts.pop('default_browser_type', None)
        opts.update(viewport=dict(width=844, height=390), screen=dict(width=844, height=390),
                    is_mobile=True, has_touch=True, device_scale_factor=3)
    engine = pw.webkit if mode == 'webkit' else pw.chromium
    with engine.launch() as browser:
        p = browser.new_page(**opts)
        p.set_default_timeout(8000)
        if mobile:
            p.add_init_script('Object.defineProperty(navigator,"standalone",{value:true})')
        errors = []
        p.on("pageerror", lambda e: errors.append(str(e)))
        p.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
        p.on("console", lambda m: errors.append(m.text) if "Interior draw" in m.text else None)
        p.goto(base+'?interior=zvezda_stadium&ix=850&iy=400',wait_until='domcontentloaded')
        p.wait_for_function('window.__mdBootReady && __mdState().px===850')
        checked = p.evaluate(ART_CHECKS)
        assert p.locator('.ssp-slider').evaluate_all("els=>els.map(e=>Number(e.value))") == [85,14,75,75]
        for _ in range(3):
            if p.evaluate('__mdState().dialogueActive()'):
                p.keyboard.press('Space')
                p.wait_for_timeout(160)
        p.wait_for_function('__mdState().near==="zv_penalty"')
        p.wait_for_timeout(600)  # Dialogue key release guard.
        def act():
            if mobile:
                p.locator('#btn-map-action').tap()
            else:
                p.keyboard.press('e')

        def move_to(x,y,spot):
            p.evaluate(f'__mdState().teleportInterior({x},{y})')
            p.wait_for_function('id=>__mdState().near===id',arg=spot)

        assert not p.locator('#btn-emote').is_visible()
        p.evaluate("""() => {
          const old=PixelSprites.drawCharacter;
          window.stadiumActors=new Set();
          PixelSprites.drawCharacter=function(g,who,...args) {
            stadiumActors.add(who);
            return old.call(this,g,who,...args);
          };
        }""")
        move_to(540,392,'zv_drill')
        act()
        p.wait_for_function('__mdState().near==="zv_gate_0"')
        move_to(450,330,'zv_gate_1')
        move_to(340,456,'zv_gate_2')
        move_to(220,386,'zv_shoot')
        act()
        p.wait_for_function('__mdState().near==="zv_flight"')
        p.wait_for_function('__mdState().near!=="zv_flight"')
        move_to(850,400,'zv_penalty')
        p.evaluate(MATCH_CLOCK)
        if mobile:
            assert '[E]' not in p.locator('body').inner_text()
            p.locator('#btn-map-action').tap()
        else:
            p.keyboard.press('e')
        overlay = p.locator('.perm-game-overlay')
        overlay.wait_for()
        canvas = overlay.locator('canvas')
        assert not canvas.evaluate("c=>c.getContext('2d').imageSmoothingEnabled")
        for i in range(5):
            if mobile:
                assert overlay.locator('button').evaluate_all(
                    "bs=>bs.every(b=>b.offsetHeight>=44 && b.offsetWidth>=44)")
            p.evaluate('advanceMatch(' + str([18,1,1,8,1][i]) + ')')
            if mobile:
                canvas.tap()
            else:
                p.keyboard.press('Space')
            p.evaluate('advanceMatch(10)' if not i else 'advanceMatch(1)')
            hit = overlay.get_by_role('button',name='УДАР!')
            # First dive reaches the top corner. The next four go the wrong way.
            p.evaluate("roll=>{window.originalRandom=Math.random;Math.random=()=>roll}", 0 if i==0 else .99)
            if mobile:
                hit.tap()
            else:
                hit.click()
            p.evaluate('Math.random=originalRandom')
            p.evaluate('advanceMatch(104)')
            rgb = canvas.evaluate("(c,i)=>Array.from(c.getContext('2d').getImageData(73+i*11,257,1,1).data)",i)
            assert rgb[:3] == ([246,86,103] if not i else [109,227,161]), (i,rgb)
        finish = overlay.get_by_role('button',name='ЗАВЕРШИТЬ МАТЧ')
        finish.tap() if mobile else finish.click()
        overlay.wait_for(state='detached')
        assert p.evaluate("stadiumActors.has('denis') && !stadiumActors.has('dasha')")
        saved = p.evaluate("JSON.parse(localStorage.getItem('dd2026_story_v1'))")
        assert saved['zvezdaScored'] and 'zvezda_shot' in saved['completed'], saved
        for room in ['magnit','apartment','bakery_chudo','arena_pc','dance_10studio','tsum_ddx']:
            pos = {'magnit':'&ix=162&iy=176','apartment':'&ix=304&iy=340'}.get(room,'')
            p.goto(base+'?interior='+room+pos,wait_until='domcontentloaded')
            p.wait_for_function("room=>window.__mdBootReady && __mdState().interior===room",arg=room)
            p.evaluate("()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))")
            if room in ('magnit','apartment'):
                for _ in range(4):
                    if p.evaluate('__mdState().dialogueActive()'):
                        p.keyboard.press('Space')
                        p.wait_for_timeout(160)
                p.wait_for_timeout(600)
                if room == 'apartment':
                    # Track the patrolling cat, whose position depends on the device frame rate.
                    p.evaluate('''() => {
                      for(let x=240;x<=585;x+=36) {
                        const n=PixelInteriors.findNearRoomNpc('apartment',x,330,false);
                        if(n?.isCat) { __mdState().teleportInterior(n.cx-34,n.cy-10); return }
                      }
                      throw Error('missing apartment cat')
                    }''')
                target='npc_apt_twix' if room=='apartment' else 'mag_twix_food'
                p.wait_for_function('t=>__mdState().near===t',arg=target)
                if mobile:
                    p.locator('#btn-map-action').tap()
                else:
                    p.keyboard.press('e')
                p.wait_for_function('__mdState().dialogueActive()')
                pet = p.evaluate("JSON.parse(localStorage.dd2026_story_v1).twixPetted")
                assert pet == (room=='apartment'), (target,pet)
                if pet:
                    assert 'ТВИКС' in p.locator('body').inner_text().upper()
                    assert p.evaluate("PixelInteriors.findNearRoomNpc('apartment',__mdState().px,__mdState().py,false).petTime>0")
        assert not errors, errors
        print(f"PASS {mode}: {checked} frames, outfits, 7 rooms, dribble, 5 shots, saved win, cat interaction", flush=True)


if __name__ == '__main__':
    with site() as url, sync_playwright() as playwright:
        for profile in sys.argv[1:] or ('desktop','touch','webkit'):
            run(playwright,url,profile)
