"""Exercise the seven real landmark entry points, inputs and results on loopback.

For travel *between* landmarks the fixture places the party on each real
PermMap doorway, without reloading the document (the snack ritual is session
only). Inside every room we use player inputs, no state writes or time skips.
Run: python -B tests/test_interiors_minigames.py [desktop|webkit|touch]
"""
import json
import re
import sys
import time
from pathlib import Path
from playwright.sync_api import sync_playwright
from playtest_smoke import site, tracking, wait_world

ROOT = Path(__file__).resolve().parents[1]
ROOM = ".pi-room"
PROFILES = ("desktop", "webkit", "touch")


class Session:
    def __init__(self, p, context, profile):
        self.p, self.ctx, self.profile = p, context, profile
        self.touch = profile != "desktop"
        self.results = {}
        self.visited = set()
        self.shots = set()

    def press(self, locator):
        if self.touch:
            locator.tap(timeout=6500)
        else:
            locator.click(timeout=6500)

    def mode(self):
        return self.p.locator(ROOM).get_attribute("data-mode")

    def waitmode(self, mode):
        self.p.locator(f'{ROOM}[data-mode="{mode}"]').wait_for(timeout=15000)
        if self.touch:
            self.sizes()

    def sizes(self):
        info = self.p.locator(ROOM).evaluate("""room=>{
          const nodes=[...room.querySelectorAll('button,.pi-joy')].filter(n=>n.getClientRects().length);
          return {small:nodes.filter(n=>{const r=n.getBoundingClientRect();return Math.min(r.width,r.height)<43.9}).map(n=>n.outerHTML),
            clipped:nodes.filter(n=>{const b=n.getBoundingClientRect();return b.x<-.5||b.right>innerWidth+.5||b.y<-.5||b.bottom>innerHeight+.5}).map(n=>n.className),
            keys:room.innerText.includes('[E]'),smooth:room.querySelector('canvas').getContext('2d').imageSmoothingEnabled};
        }""")
        assert not any(info.values()), info

    def msg(self):
        return self.p.locator(".pi-msg").inner_text()

    def action(self, key="next"):
        target=self.p.locator(f'.pi-actions [data-action="{key}"]')
        if self.touch and key=="hit":
            b=target.bounding_box()
            assert b, key
            self.p.touchscreen.tap(b["x"]+b["width"]/2,b["y"]+b["height"]/2)
        else:self.press(target)

    def start(self, base):
        p = self.p
        p.goto(base)
        # Observe the actual controller created on starting the walk, not a
        # replacement host. Moving the fixture party never enters a room itself.
        p.evaluate("""() => {
          const f=Foley;window.playedCues=new Set();window.Foley=Object.freeze({...f,async play(key){
            const ok=await f.play(key);if(ok)playedCues.add(key);return ok;}});
          const native=window.Trail;window.Trail={...native,create(...args){const c=native.create(...args);window.party=c;return c;}};
          const paint=Sprites.draw;window.positions={};Sprites.draw=function(g,id,x,y,options){
            if (g.canvas.classList?.contains('pi-art')) (window.positions[id]||=[]).push([x,y]);
            if ((window.positions[id]?.length||0)>90) window.positions[id].shift();
            return paint.call(this,g,id,x,y,options);
          };
        }""")
        self.press(p.locator("#start-game"))
        skip = p.get_by_role("button", name="Пропустить")
        try:
            skip.wait_for(timeout=1800)
            self.press(skip)
        except Exception:
            pass
        wait_world(p)
        assert p.evaluate("Interiors.ids().sort().join()===PermMap.landmarks.map(q=>q.id).sort().join()")
        assert p.evaluate("PermMinigames.ids().length===5 && PermMinigames.arcadeIds().length===4")
        assert p.evaluate("""()=>{const original=SFX_DATA,resolve=PermMinigames.roomPlayer(k=>SFX_DATA.take(k));
          const prefix=(window.AudioContext||window.webkitAudioContext)?'data:audio/mpeg;base64,':'media/sfx/cozy/';
          return ['purr','whistle','cheer'].every(k=>resolve(k).startsWith(prefix)&&!SFX_DATA.take(k))&&SFX_DATA===original;}""")

    def enter(self, room):
        p = self.p
        p.evaluate("""id=>{window.positions={};const q=PermMap.landmarks.find(q=>q.id===id);
          if(!q||!Trail.pass(PermMap,q.actionX,q.actionY))throw Error('Bad door '+id);
          party.actors.forEach((v,i)=>{v.x=q.actionX-i*5;v.y=q.actionY;});}""", room)
        p.wait_for_function("id=>Game.snapshot().near===id", arg=room)
        if self.touch:
            self.press(p.locator("#touch-action"))
        else:
            p.keyboard.press("e")
        if room == "fitness":
            p.get_by_role("heading",name="DDX Fitness").wait_for()
            self.press(p.locator("#sheet-next"))
        self.waitmode("walk")
        assert p.locator(ROOM).get_attribute("data-room") == room
        assert p.evaluate("Game.snapshot().mode==='scene' && document.querySelector('#world-screen').inert")
        self.visited.add(room)
        # Clear path east from the shared entrance. Check that release stops
        # movement, using the coordinates the room actually painted.
        who = "dasha" if room == "square" else "denis"
        self.walk(who)
        if self.profile == "touch" and room not in self.shots:
            folder = ROOT / "docs" / "evidence"
            folder.mkdir(parents=True, exist_ok=True)
            p.screenshot(path=str(folder / f"interior-{room}.png"))
            self.shots.add(room)

    def walk(self, who):
        p = self.p
        observe = "id=>positions[id].filter(v=>v[1]===151).at(-1)?.[0]"
        before = p.evaluate(observe,who)
        assert before is not None, (who, self.profile)
        if not self.touch:
            p.keyboard.down("ArrowRight")
            p.wait_for_function("([id,x])=>positions[id].some(v=>v[1]===151&&v[0]>x+6)",arg=[who,before])
            p.keyboard.up("ArrowRight")
        else:
            j = p.locator(".pi-joy")
            b = j.bounding_box()
            cx,cy=b["x"]+b["width"]/2,b["y"]+b["height"]/2
            cdp = self.ctx.new_cdp_session(p) if self.profile=="touch" else None
            if cdp:
                cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[{"x":cx,"y":cy}]})
                cdp.send("Input.dispatchTouchEvent",{"type":"touchMove","touchPoints":[{"x":cx+17,"y":cy}]})
            else:
                for kind,x in [("pointerdown",cx),("pointermove",cx+17)]:
                    j.dispatch_event(kind,{"pointerId":14,"pointerType":"touch","buttons":1,"clientX":x,"clientY":cy})
            try:
                p.wait_for_function("([id,x])=>positions[id].some(v=>v[1]===151&&v[0]>x+6)",arg=[who,before],timeout=8000)
            finally:
                if cdp:
                    cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]});cdp.detach()
                else:
                    j.dispatch_event("pointerup",{"pointerId":14,"pointerType":"touch","buttons":0,"clientX":cx+17,"clientY":cy})
        p.wait_for_timeout(120)
        end = p.evaluate(observe,who)
        p.wait_for_timeout(150)
        assert abs(end-p.evaluate(observe,who)) < .5, (before,end,who,"drift")

    def exit(self):
        p=self.p
        assert self.mode()=="walk"
        if self.touch:
            self.press(p.locator(".pi-leave"))
        else:
            p.keyboard.press("Escape")
        p.wait_for_function("()=>Game.snapshot().mode==='world' && !document.querySelector('.pi-room') && !document.querySelector('#world-screen').inert")
        xy=p.evaluate("Game.snapshot().player")
        p.wait_for_timeout(160)
        assert xy==p.evaluate("Game.snapshot().player"), "world controls stuck"

    def choose(self, spot, mode):
        self.press(self.p.locator(f'.pi-pin[data-spot="{spot}"]'))
        self.waitmode(mode)
        assert self.p.locator(ROOM).get_attribute("data-activity")==spot

    def result(self, name):
        self.waitmode("result")
        self.results[name]=self.msg()
        self.action();self.waitmode("walk")

    def home(self):
        self.enter("yard")
        pin=self.p.locator('.pi-pin[data-spot="twix"]')
        for part in ["Мур", "ушком"]:
            b=pin.bounding_box();x=b["x"]+b["width"]/2;y=b["y"]+b["height"]/2
            if self.touch:self.p.touchscreen.tap(x,y)
            else:self.p.mouse.click(x,y)
            self.p.wait_for_function("s=>document.querySelector('.pi-msg')?.textContent.includes(s)",arg=part,timeout=8500)
        self.choose("movie","movie")
        assert "Любименький" in self.msg()
        self.action();assert "Любимая" in self.msg()
        self.action();self.action();self.waitmode("walk")
        self.choose("delivery","delivery")
        self.p.locator(f'{ROOM}[data-phase="1"]').wait_for()
        assert "курьер" in self.msg()
        self.action();assert "Картошку" in self.msg();self.action()
        self.choose("rps","game")
        for i in range(10):
            if self.mode()=="result":
                break
            self.p.wait_for_function("""()=>document.querySelector('.pi-room').dataset.mode==='result'||
              !!document.querySelector('.pi-actions [data-action="n0"]:not(:disabled)')""")
            if self.mode()=="result":
                break
            if self.touch:self.action("n"+str(i%3))
            else:self.p.keyboard.press(str(i%3+1))
        self.result("rps");assert "лоток" in self.results["rps"].lower()
        self.exit()

    def football(self):
        self.enter("river");self.choose("penalty","game")
        b=self.p.locator(".pi-board").bounding_box()
        for i in range(5):
            self.p.wait_for_function("i=>document.querySelector('.pi-badge').textContent.includes('УДАРЫ '+i+'/5') && !document.querySelector('[data-action=hit]').disabled",arg=i)
            x=b["x"]+(154 if i%2==0 else 262)/416*b["width"];y=b["y"]+63/176*b["height"]
            if self.touch:self.p.touchscreen.tap(x,y)
            else:self.p.mouse.click(x,y)
        self.result("penalty");assert "в девятку — 5" in self.results["penalty"],self.results["penalty"]
        self.exit()

    def ritual(self):
        p=self.p
        self.enter("arcade");self.choose("clutch","club");assert "после катки" in self.msg()
        self.press(p.locator(".pi-leave"));self.waitmode("walk");self.exit()
        for room,station,cue in [("pavilion","snacks","1/3"),("garden","buns","2/3")]:
            self.enter(room);self.choose(station,"note");assert cue in self.msg();self.action();self.waitmode("walk");self.exit()
        self.enter("arcade");self.choose("clutch","club");assert "3/3" in self.msg() and "идеальный вечер" in self.msg()
        self.action();self.waitmode("game")
        for _ in range(8):
            if p.locator(ROOM).get_attribute("data-phase")!="aim":break
            self.press(p.locator(".pi-hit"))
        p.locator(f'{ROOM}[data-phase="sync"]').wait_for(timeout=18000)
        for _ in range(10):
            if self.mode()=="result":break
            self.meter(34,58);self.action("hit");p.wait_for_timeout(290)
        self.result("clutch");assert re.search(r"Попаданий: [1-8]",self.results["clutch"])
        self.exit()

    def dance(self):
        self.enter("square");self.choose("dance","game")
        p=self.p
        # A real finger lands on a physical pad; don't wait for Playwright's
        # element-stability/scroll heuristic during a 230 ms rhythm window.
        coords=p.locator(".pi-pad").evaluate_all("""pads=>pads.map(b=>{
          const r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})""")
        assert len(coords)==4
        for _ in range(12):
            seen=p.wait_for_function("""()=>document.querySelector('.pi-room').dataset.mode==='result'?'end':
              document.querySelector('.pi-pad[data-cue="1"]')?.dataset.action""",timeout=12000)
            lane=seen.json_value();seen.dispose()
            if lane=="end":break
            n=int(lane[1:])
            if self.touch:p.touchscreen.tap(*coords[n])
            else:p.keyboard.press(["ArrowLeft","ArrowDown","ArrowUp","ArrowRight"][n])
        self.result("dance");score=re.search(r"ритм: (\d+)/12",self.results["dance"]);assert score and int(score[1])>=7,self.results["dance"]
        self.exit()

    def meter(self,lo,hi):
        self.p.wait_for_function("""([lo,hi])=>{if(document.querySelector('.pi-room').dataset.mode==='result')return true;
          const n=+document.querySelector('.pi-meter').getAttribute('aria-valuenow');return n>=lo&&n<=hi;}""",arg=[lo,hi],timeout=7500)

    def fitness(self):
        self.enter("fitness")
        for k in ["treadmill","bench","true_machine","kettlebell","bar"]:
            self.choose(k,"game")
            deadline=time.monotonic()+42
            while self.mode()=="game" and time.monotonic()<deadline:
                self.meter(0,51) if k=="treadmill" else self.meter(33,53)
                if self.mode()!="game":break
                if self.touch:self.action("hit")
                else:self.p.keyboard.press("Space")
                self.p.wait_for_timeout(75 if k=="treadmill" else 210)
            assert self.mode()=="result",(self.profile,k,self.msg(),self.p.locator(".pi-badge").inner_text())
            self.result(k)
        self.choose("bench","game")
        if self.touch:
            j=self.p.locator(".pi-joy");b=j.bounding_box();assert b
            cx=b["x"]+b["width"]/2;cy=b["y"]+b["height"]/2
            # WebKit has no Playwright swipe API; native tap on the edge is
            # enough to leave the apparatus on both mobile engines.
            self.p.touchscreen.tap(cx+17,cy)
        else:self.p.keyboard.press("ArrowLeft")
        self.waitmode("walk")
        self.choose("burger","note");assert "Картошка" in self.msg();self.action();self.waitmode("walk");self.exit()


def run(pw,base,profile):
    mobile=profile!="desktop"
    opts=dict(viewport={"width":1920,"height":1080})
    if mobile:
        opts=dict(pw.devices["iPhone 13"]);opts.pop("default_browser_type",None)
        opts.update(viewport={"width":844,"height":390},screen={"width":844,"height":390},device_scale_factor=3,is_mobile=True,has_touch=True)
    engine=pw.webkit if profile=="webkit" else pw.chromium
    browser=engine.launch();ctx=browser.new_context(**opts)
    try:
        p=ctx.new_page();issues=tracking(p);s=Session(p,ctx,profile);s.start(base)
        for test in [s.home,s.football,s.ritual,s.dance,s.fitness]:
            test();print("PASS",profile,test.__name__,flush=True)
        assert len(s.visited)==7
        audio=p.evaluate("""()=>{const keys=(window.AudioContext||window.webkitAudioContext)?['purr','whistle','cheer']:['action_hearts','gym_bell','action_success'];
          return {stats:Foley.stats(),missing:keys.filter(k=>!playedCues.has(k))};}""")
        assert audio['stats']['failed']==0 and audio['stats']['played']>10 and not audio['missing'],audio
        bad={k:v for k,v in issues.items() if v}
        assert not bad,bad
        print(json.dumps({"profile":profile,"landmarks":len(s.visited),"results":s.results,
                          "errors":bad,"sound":p.evaluate("Foley.stats()")},ensure_ascii=True),flush=True)
    finally:
        ctx.close();browser.close()


if __name__=="__main__":
    selected=sys.argv[1:] or list(PROFILES)
    assert all(v in PROFILES for v in selected),selected
    with site() as base,sync_playwright() as pw:
        for profile in selected:run(pw,base,profile)
