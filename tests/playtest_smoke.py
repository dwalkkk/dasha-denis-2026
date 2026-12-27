import re
"""Real loopback-browser smoke: Chromium desktop, mobile WebKit, native touch in Chromium."""
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import json,sys,threading,math
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
EVIDENCE=ROOT/'docs'/'evidence'
PREFIX='/dasha-denis-2026/'
class Handler(SimpleHTTPRequestHandler):
    def translate_path(self,path):
        q=urlsplit(path).path
        if q.startswith(PREFIX):q='/'+q[len(PREFIX):]
        return super().translate_path(q)
    def copyfile(self,source,outputfile):
        # A navigation may cancel an already-successful audio response body.
        try: super().copyfile(source,outputfile)
        except (BrokenPipeError,ConnectionResetError,ConnectionAbortedError): pass
    def log_message(self,*args):pass
@contextmanager
def site():
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(ROOT)));server.daemon_threads=True
    thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
    try:yield f'http://127.0.0.1:{server.server_port}'+PREFIX
    finally:server.shutdown();server.server_close();thread.join()
def req(ok, details):
    if not ok: raise AssertionError(str(details))
def state(p):return p.evaluate('Game.snapshot()')
def wait(p,code,arg=None):p.wait_for_function(code,arg=arg,timeout=12000)
def click(p,id,touch=False):
    a=p.locator('#'+id);a.tap() if touch else a.click()
def tracking(p):
    issues={'console':[],'page':[],'http':[],'failed':[],'outside':[]}
    p.on('console',lambda msg:issues['console'].append((msg.type,msg.text)))
    p.on('pageerror',lambda e:issues['page'].append(str(e)))
    p.on('response',lambda r:issues['http'].append((r.status,r.url)) if r.status>=400 else None)
    p.on('requestfailed',lambda r:issues['failed'].append((r.url,r.failure)) if r.failure!='net::ERR_ABORTED' else None)
    p.on('request',lambda r:issues['outside'].append(r.url) if not r.url.startswith(('http://127.0.0.1:','data:','blob:')) else None)
    return issues
def inputs(p,mobile):
    flags=p.evaluate("""() => {const a=document.querySelector('#touch-action'),j=document.querySelector('#joystick'),r=e=>[e.x,e.y,e.width,e.height],box=e=>r(e.getBoundingClientRect());return {pointer:matchMedia('(pointer:coarse)').matches,a:box(a),j:box(j),viewport:[innerWidth,innerHeight,devicePixelRatio],prompt:document.querySelector('#object-prompt').textContent,display:!a.closest('#touch-controls').hidden&&a.getBoundingClientRect().width>0};}""")
    req(flags['pointer']==mobile and flags['display']==mobile,flags)
    if mobile:
        req(flags['viewport']==[844,390,3],flags);a,j=flags['a'],flags['j']
        req(min(a[2:]+j[2:])>=44 and j[0]+j[2]<=a[0],flags)
        req('[E]' not in flags['prompt'] and '[E]' not in p.locator('body').inner_text(),flags)
    else:req(flags['viewport'][:2]==[1920,1080] and '[E]' in flags['prompt'],flags)
    return flags
def wait_world(p):
    wait(p,"() => !!window.Game && Game.snapshot().mode==='world' && Game.snapshot().visibleActors.length===3")
def title(p):
    p.locator('#book-title').wait_for()
    fonts=p.evaluate("""async()=>{const f=await document.fonts.load('16px MinecraftPixel','Даша и Денис');return [f.length,document.fonts.check('16px MinecraftPixel'),getComputedStyle(document.getElementById('book-title')).fontFamily, document.getElementById('cover-art').width,document.title]}""")
    req(fonts[0]>0 and fonts[1] and 'MinecraftPixel' in fonts[2] and fonts[3]>200 and fonts[4]=='Даша и Денис · 2026',fonts)
def advance_clock(p,seconds):
    start=state(p)['simulationTime'];wait(p,"t=>Game.snapshot().simulationTime>=t",start+seconds)
def keyboard_walk(p):
    # Measure distance per simulated second rather than depending on CI scheduling.
    def run(key,sprint=False):
        if sprint:p.keyboard.down('Shift')
        a=state(p);p.keyboard.down(key);advance_clock(p,.42);p.keyboard.up(key);b=state(p)
        if sprint:p.keyboard.up('Shift')
        return (b['distance']-a['distance'])/(b['simulationTime']-a['simulationTime']),b['player']['x']-a['player']['x'],b['player']['y']-a['player']['y']
    walk,dx,dy=run('d');fast,dx2,dy2=run('d',True)
    req(walk>75 and fast>walk*1.15 and dx>30 and dx2>40 and abs(dy)+abs(dy2)<2,(walk,fast,dx,dx2))
    for k,i,sign in [('a',1,-1),('s',2,1),('w',2,-1)]:
        got=run(k);req(got[i]*sign>14,(k,got))
    return {'walk':round(walk,1),'sprint':round(fast,1)}
def touch_walk(p,browser,name):
    a=state(p)['player'];box=p.locator('#joystick').bounding_box();cx=box['x']+box['width']/2;cy=box['y']+box['height']/2;dx=box['width']*.33
    if name=='chromium-touch':
        session=browser.new_cdp_session(p)
        def point(x):return [{'x':x,'y':cy,'radiusX':3,'radiusY':3,'force':1}]
        session.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':point(cx)})
        for f in [.3,.7,1]:session.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':point(cx+f*dx)})
        advance_clock(p,.38);session.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});session.detach()
    else:
        # Playwright WebKit exposes native taps, but not a native swipe API.
        def ev(kind,x,buttons):
            p.locator('#joystick').dispatch_event(kind,{'bubbles':True,'pointerId':11,'pointerType':'touch','isPrimary':True,'button':0,'buttons':buttons,'clientX':x,'clientY':cy})
        ev('pointerdown',cx,1)
        for f in [.3,.7,1]:ev('pointermove',cx+f*dx,1)
        advance_clock(p,.38);ev('pointerup',cx+dx,0)
    b=state(p)['player'];advance_clock(p,.2);c=state(p)['player']
    req(b['x']-a['x']>30 and abs(b['y']-a['y'])<2 and math.hypot(b['x']-c['x'],b['y']-c['y'])<2,(name,a,b,c))
    return {'joystick_dx':round(b['x']-a['x'],1),'after_release_drift':round(abs(c['x']-b['x']),2)}
def restart_at(p,base,x,y,mobile):
    # Let the old page flush first. Set position only; never edit chapter progress.
    p.goto(base+'?v=999');p.locator('#version-gate').wait_for()
    p.evaluate("([x,y])=>localStorage.setItem('dd2026_trail_v1',JSON.stringify({x,y}))",[x,y])
    cur_ver=re.search(r'CURRENT_VER\s*=\s*["\'](\d+)["\']',(ROOT/'app.js').read_text(encoding='utf-8')).group(1)
    p.goto(base+'?v='+cur_ver);click(p,'resume-game',mobile);wait_world(p)
def check_chest(p,mobile,n):
    if mobile:click(p,'touch-action',True)
    else:p.keyboard.press('e')
    wait(p,"()=>Game.snapshot().mode==='chapter'")
    req(state(p)['progress']==n and p.locator('#sheet-title').inner_text()==p.evaluate('n=>CHAPTERS[n-1].title',n),('chapter',n,state(p)))
    click(p,'sheet-next',mobile)
    if n==12:
        wait(p,"()=>Game.snapshot().mode==='heart'");click(p,'sheet-next',mobile)
        wait(p,"()=>Game.snapshot().mode==='epilogue'");req('2 января 2027' in p.locator('#sheet-title').inner_text(),'epilogue date');click(p,'sheet-next',mobile)
    wait_world(p)
def common(pw,base,engine,name,mobile,full):
    opts=dict(viewport={'width':1920,'height':1080},device_scale_factor=1)
    if mobile:
        opts=dict(pw.devices['iPhone 13']);opts.pop('default_browser_type',None)
        opts.update(viewport={'width':844,'height':390},screen={'width':844,'height':390},is_mobile=True,has_touch=True,device_scale_factor=3)
    browser=engine.launch();ctx=browser.new_context(**opts)
    try:
        p=ctx.new_page();issues=tracking(p);p.goto(base);title(p)
        p.screenshot(path=str(EVIDENCE/(name+'-title.png')))
        p.goto(base+'?v=999');p.get_by_role('heading',name='Нет такой версии').wait_for();req(not p.locator('#title-screen').is_visible(),'version gate')
        cur_ver=re.search(r'CURRENT_VER\s*=\s*["\'](\d+)["\']',(ROOT/'app.js').read_text(encoding='utf-8')).group(1)
        p.goto(base+'?v='+cur_ver);title(p);p.evaluate("()=>{window.__introSeen=0; const f=VKIntro.start; VKIntro.start=(o)=>{__introSeen++;return f(o)};}")
        click(p,'start-game',mobile)
        skip_btn=p.get_by_role('button',name='Пропустить')
        try:
            skip_btn.wait_for(state='visible',timeout=3000)
            skip_btn.tap() if mobile else skip_btn.click()
        except Exception:
            pass
        wait_world(p);req(p.evaluate('__introSeen')==1,'new-game intro hook')
        snap=state(p);req(set(snap['visibleActors'])=={'dasha','denis','twix'} and snap['near']=='chest-1' and snap['season']=='winter',snap)
        flags=inputs(p,mobile);req(not p.locator('#route-guide').is_visible(),'no duplicate bottom prompt near a chest')
        native=p.evaluate("""() => ({map:[PermMap.width,PermMap.height,PermMap.landmarks.length,PermMap.chests.length],blocked:!Trail.pass(PermMap,PermMap.landmarks[0].x,PermMap.landmarks[0].y-8),
        accessible:PermMap.chests.every(c=>Trail.pass(PermMap,c.actionX,c.actionY)),slots:[...CHAPTERS,...MEMORIES].every(m=>Array.isArray(m.videoSlots)),smooth:document.querySelector('#world').getContext('2d').imageSmoothingEnabled,
        art:Sprites.seasons.map(s=>Sprites.tile('dasha',s).toDataURL()).filter((v,i,a)=>a.indexOf(v)===i).length,party:['dasha','denis','twix'].map(id=>[Sprites.tile(id).width,Sprites.tile(id).height,Sprites.portrait(id).width]),
        range:PermMinigames.ids().length})""")
        req(native['map']==[3840,2560,7,12] and native['blocked'] and native['accessible'] and native['slots'] and not native['smooth'] and native['art']==4 and native['range']==5 and native['party']==[[32,32,32]]*3,native)
        p.screenshot(path=str(EVIDENCE/(name+'-map.png')))
        check_chest(p,mobile,1)
        for season in ['spring','summer','autumn','winter']:
            click(p,'wardrobe',mobile);req(state(p)['season']==season,season)
        wait(p,"()=>Foley.stats().played>0");req(p.evaluate('Foley.stats().failed')==0,p.evaluate('Foley.stats()'))
        movement=touch_walk(p,ctx,name) if mobile else keyboard_walk(p)
        wait(p,"()=>Foley.stats().last?.startsWith('step_')");req(p.evaluate('Foley.stats().failed')==0,p.evaluate('Foley.stats()'))
        click(p,'sfx-toggle',mobile);req(not state(p)['sound'],'sound off')
        # Toggle stays off across a genuine reload; save retains position and the opened leaf.
        final=state(p)['player'];p.reload();click(p,'resume-game',mobile);wait_world(p);got=state(p)
        req(not got['sound'] and got['progress']==1 and math.hypot(got['player']['x']-final['x'],got['player']['y']-final['y'])<3,('resume',got,final))
        click(p,'sfx-toggle',mobile)
        if full:
            profiles=p.evaluate("""()=>{const r=[];for(const hz of [60,120]){const e=Trail.create(PermMap,PermMap.spawn);for(let n=0;n<hz;n++)e.advance(1/hz,{x:1,y:0,sprint:false});r.push(e.distance);}const mini=PermMinigames.start('treadmill',{x:10,y:15});for(let i=0;i<180;i++)mini.update(1/60);
            const idle=mini.state.reps;for(let i=0;i<2400&&mini.state.reps<100;i++){if(i%15===0)mini.hit();mini.update(1/60);}return {dist:r,idle,reps:mini.state.reps};}""")
            req(abs(profiles['dist'][0]-profiles['dist'][1])<.1 and profiles['dist'][0]>125 and profiles['idle']==0 and profiles['reps']==100,profiles)
            physics=p.evaluate("""()=>{const spec={...PermMap,width:200,height:200,blocks:[{x:70,y:20,w:10,h:140}]},a={x:45,y:50};Trail.move(spec,a,100,35);const side={...a};Trail.move(spec,a,-400,0);return {side,edge:a.x};}""")
            req(physics['side']['x']<70 and physics['side']['y']>75 and physics['edge']>=9,physics)
            entries=p.evaluate("PermMap.chests.map(c=>[c.actionX,c.actionY])")
            x,y=entries[3];restart_at(p,base,x,y,mobile);p.keyboard.press('e');wait(p,"()=>document.querySelector('#notice').textContent.includes('Сначала')");req(state(p)['progress']==1,'locked chapter')
            for n,(x,y) in enumerate(entries[1:],start=2):
                restart_at(p,base,x,y,mobile);check_chest(p,mobile,n)
            wait(p,"()=>JSON.parse(localStorage.dd2026_story_v1).finished===true")
            landmark=p.evaluate("PermMap.landmarks.find(x=>x.id==='fitness')")
            restart_at(p,base,landmark['actionX'],landmark['actionY'],mobile);p.keyboard.press('e');wait(p,"()=>Game.snapshot().mode==='landmark'");req(p.locator('#sheet-title').inner_text()=='DDX Fitness','landmark seam');click(p,'sheet-next',mobile)
        # Intentional local request audit; every recorded clip and loaded UI image resolves.
        audit=p.evaluate("""async()=>{const urls=[...new Set(Object.values(SFX_COZY_CATALOG).flat())];const r=await Promise.all(urls.map(async path=>[path,(await fetch(path,{method:'HEAD'})).status]));return {count:urls.length,bad:r.filter(x=>x[1]!==200),failedImages:[...document.images].filter(x=>x.complete&&!x.naturalWidth).length};}""")
        req(audit['count']>0 and not audit['bad'] and not audit['failedImages'],audit)
        req(not any(issues.values()),issues)
        return {'browser':name,'viewport':flags['viewport'],'sound_files':audit['count'],'movement':movement,'chapters_checked':12 if full else 1,'errors':issues}
    finally:ctx.close();browser.close()
def main():
    EVIDENCE.mkdir(parents=True,exist_ok=True)
    results=[]
    with site() as base,sync_playwright() as pw:
        for engine,name,mobile,full in [(pw.chromium,'desktop',False,True),(pw.webkit,'webkit-phone',True,False),(pw.chromium,'chromium-touch',True,False)]:
            row=common(pw,base,engine,name,mobile,full);results.append(row);print('PASS: '+json.dumps(row,ensure_ascii=True),flush=True)
    (EVIDENCE/'smoke-results.json').write_text(json.dumps(results,indent=2,ensure_ascii=False),encoding='utf-8')
if __name__=='__main__':main()
