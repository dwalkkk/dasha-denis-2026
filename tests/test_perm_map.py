"""Perm map contract, route clearance, overlaps and optional renderer evidence.

  python -B tests/test_perm_map.py [--screenshots]
Smokes use the real game and controls. The optional clean atlas views use the
same map renderer and CrispText at fixed cameras so a whole building fits.
"""
import json
import math
import subprocess
import sys
from collections import deque
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
STEP = 8
EXPECTED = {
    'yard': (460, 620), 'pavilion': (480, 1370), 'garden': (1960, 620),
    'arcade': (2120, 1410), 'square': (620, 2180), 'fitness': (3220, 1390),
    'river': (2740, 2080),
}
DUMP = """
global.window=global;require('./pixelkit.js');require('./trail.js');require('./perm-map.js');
const m=PermMap, props=m.visible({x:0,y:0},m.width,m.height), sites=m.landmarks.concat(m.chests);
const facades=props.filter(o=>['home','market','bakery','club','studio','tsum','gate','stadium','tower','chalet','kiosk','shelter','car'].includes(o.art));
const ground=o=>({x:o.x-o.w/2,y:o.y-o.d,w:o.w,h:o.d,id:o.id});
const footprints=facades.concat(m.chests).map(ground),overlaps=[],roadHits=[];
for(let i=0;i<footprints.length;i++){
 const a=footprints[i];for(let j=i+1;j<footprints.length;j++){
  const b=footprints[j];if(a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y)overlaps.push([a.id,b.id]);
 }
 let hit=false;for(let y=a.y;y<a.y+a.h&&!hit;y+=2)for(let x=a.x;x<a.x+a.w;x+=2)if(m.surfaceAt(x+1,y+1)==='road'){hit=true;break;}
 if(hit)roadHits.push(a.id);
}
const fixtures=props.filter(o=>['bench','swing'].includes(o.art)&&Math.abs(o.x-1320)<260&&Math.abs(o.y-1360)<145);
const surfaces=[[40,30],[980,1080],[1320,1290],[1380,2030]].map(([x,y])=>m.surfaceAt(x,y));
console.log(JSON.stringify({w:m.width,h:m.height,spawn:m.spawn,blocks:m.blocks,sites,fixtures,surfaces,
 spawnNear:m.nearest(m.spawn.x,m.spawn.y)?.id,overlaps,roadHits,props:props.length,footprints:footprints.length,
 anchors:sites.every(o=>Trail.pass(m,o.actionX,o.actionY)&&m.nearest(o.actionX,o.actionY)===o),
 solid:facades.every(o=>!Trail.pass(m,o.x,o.y-8)), winter:m.seasonAt(0,0)}));
"""


def free_at(x, y, d, rad=0):
    if min(x, y, d['w']-x, d['h']-y) < 9+rad:
        return False
    return not any(x+5+rad>b['x'] and x-5-rad<b['x']+b['w'] and
                   y+2+rad>b['y'] and y-4-rad<b['y']+b['h'] for b in d['blocks'])


def grid(d, rad):
    """Mark the engine's feet AABB expanded by the requested shoulder clearance."""
    nx, ny = d['w']//STEP+1, d['h']//STEP+1
    free = bytearray(nx*ny)
    b = 9+rad
    xs, xe = math.ceil(b/STEP), (d['w']-b)//STEP
    ys, ye = math.ceil(b/STEP), (d['h']-b)//STEP
    for iy in range(ys, ye+1):
        free[iy*nx+xs:iy*nx+xe+1] = b'\1'*(xe-xs+1)
    for o in d['blocks']:
        # Strict inequalities from Trail.pass. Open, edge-adjacent cells are valid.
        l = max(0, math.floor((o['x']-5-rad)/STEP)+1)
        r = min(nx-1, math.ceil((o['x']+o['w']+5+rad)/STEP)-1)
        t = max(0, math.floor((o['y']-2-rad)/STEP)+1)
        v = min(ny-1, math.ceil((o['y']+o['h']+4+rad)/STEP)-1)
        for iy in range(t, v+1):
            free[iy*nx+l:iy*nx+r+1] = bytes(r-l+1)
    return free, nx


def short_walk(d, x, y, ex, ey):
    n = max(1, math.ceil(math.hypot(ex-x, ey-y)/2))
    return all(free_at(x+(ex-x)*j/n, y+(ey-y)*j/n, d) for j in range(n+1))


def stage(free, nx, d, x, y):
    # The final step can approach an object: the 80-wu corridor applies up to
    # its short doorstep, not to an imaginary disc centred on the object.
    candidates = []
    for jy in range(-9, 10):
        for jx in range(-9, 10):
            ix, iy = round(x/STEP)+jx, round(y/STEP)+jy
            k = iy*nx+ix; dx, dy = ix*STEP-x, iy*STEP-y
            if 0<=k<len(free) and free[k] and dx*dx+dy*dy<=72**2:
                candidates.append((dx*dx+dy*dy, k, ix*STEP, iy*STEP))
    for _, k, ex, ey in sorted(candidates):
        if short_walk(d, x, y, ex, ey):
            return k
    raise AssertionError(('no open approach', x, y))


def check():
    d = json.loads(subprocess.check_output(['node', '-e', DUMP], cwd=ROOT, encoding='utf-8'))
    assert [d['w'], d['h']] == [3840, 2560] and d['winter']=='winter'
    spots = d['sites'][:7]; chests = d['sites'][7:]
    assert {o['id']:(o['actionX'],o['actionY']) for o in spots} == EXPECTED
    assert [o['chapter'] for o in chests]==list(range(1,13)) and d['spawnNear']=='chest-1'
    assert d['anchors'] and d['solid'] and not d['roadHits'] and not d['overlaps'], (d['anchors'],d['solid'],d['roadHits'],d['overlaps'])
    assert set(d['surfaces'])=={'snow','road','stone','wood'}, d['surfaces']
    furniture=d['fixtures']; assert sorted(o['art'] for o in furniture)==['bench']*4+['swing']
    destinations=[(o['id'],o['actionX'],o['actionY']) for o in d['sites']]
    destinations += [(o['id'],o['x'],o['y']+16) for o in furniture]
    destinations += [('arch',3280,478),('rings',3280,418)]
    for rad in (0,40):
        free,nx=grid(d,rad); start=stage(free,nx,d,d['spawn']['x'],d['spawn']['y'])
        seen=bytearray(len(free));seen[start]=1;q=deque([start])
        while q:
            i=q.popleft()
            for k in (i+1,i-1,i+nx,i-nx):
                if free[k] and not seen[k]:seen[k]=1;q.append(k)
        if rad == 0:
            assert sum(seen)==sum(free), 'isolated walker-sized pocket in the map'
        for key,x,y in destinations:
            assert free_at(x,y,d) and seen[stage(free,nx,d,x,y)], (rad,key)
        print(f'PASS BFS step={STEP}, margin={rad}: 7 doors, 12 chests, 4 benches, swing, arch & rings; {sum(seen)} reachable grid cells.')
    print(f"PASS: {d['props']} visible-map records; {d['footprints']} tested building/parked-car/chest bases; zero pair or lane overlaps; 4 surfaces.")


VIEWS = [
    ('01-courtyard',460,520,720,380),('02-magnit',480,1260,640,360),
    ('03-bakery',1960,508,640,360),('04-arena',2120,1312,640,360),
    ('05-10studio',620,2060,640,360),('06-tsum',3220,1270,680,360),
    ('07-zvezda',3050,1950,970,596),('08-winter-square',1320,1334,680,412),
    ('09-anniversary',3280,475,680,412),
]
RENDER = """
([cx,cy,w,h])=>{
 let wrap=document.querySelector('#atlas-proof');
 if(!wrap){wrap=document.createElement('div');wrap.id='atlas-proof';
   wrap.style='position:fixed;inset:0;z-index:100;background:#d7e5ef;image-rendering:pixelated';document.body.append(wrap);
   const cv=document.createElement('canvas');cv.style='width:100%;height:100%;display:block;image-rendering:pixelated';wrap.append(cv);}
 const cv=wrap.firstElementChild;cv.width=w;cv.height=h;const g=cv.getContext('2d'),cam={x:cx-w/2,y:cy-h/2};
 g.setTransform(1,0,0,1,-cam.x,-cam.y);g.imageSmoothingEnabled=false;PermMap.drawGround(g,cam,w,h);
 const list=PermMap.visible(cam,w,h).sort((a,b)=>a.y-b.y);
 for(const o of list)PermMap.drawObject(g,o,0,1.3);
 CrispText.begin(wrap,cam,cv);
 for(const o of list)if(o.kind==='landmark')CrispText.label(o.x,o.y-9,o.label);
 return list.length;
}"""


def evidence():
    from playwright.sync_api import sync_playwright
    from playtest_smoke import EVIDENCE, site, title, click, wait_world, state, tracking, restart_at, touch_walk, wait
    EVIDENCE.mkdir(exist_ok=True,parents=True)
    with site() as base,sync_playwright() as pw:
        browser=pw.chromium.launch()
        try:
            p=browser.new_page(viewport={'width':1280,'height':720})
            p.goto(base+'?v=1');title(p)
            for name,cx,cy,w,h in VIEWS:
                p.set_viewport_size({'width':w*2,'height':h*2});assert p.evaluate(RENDER,[cx,cy,w,h])>0
                p.screenshot(path=str(EVIDENCE/('perm-'+name+'.png')))
        finally:
            browser.close()
        browser=pw.webkit.launch()
        try:
            opt=dict(pw.devices['iPhone 13']);opt.pop('default_browser_type',None)
            opt.update(viewport={'width':844,'height':390},screen={'width':844,'height':390},device_scale_factor=3)
            ctx=browser.new_context(**opt);p=ctx.new_page();issues=tracking(p)
            p.goto(base+'?v=1');title(p);click(p,'start-game',True);wait_world(p)
            assert state(p)['near']=='chest-1'
            p.screenshot(path=str(EVIDENCE/'perm-10-phone-844x390.png'))
            # A real step on the broad eastbound avenue, not a call to the mixer.
            restart_at(p,base,1500,846,True)
            # Native taps also unlock Windows WebKit's HTML audio fallback after reload.
            click(p,'sfx-toggle',True);click(p,'sfx-toggle',True)
            touch_walk(p,ctx,'webkit-phone')
            wait(p,"()=>Foley.stats().last==='step_road'")
            assert p.evaluate("Foley.stats().failed===0")
            assert not any(issues.values()),issues
        finally:
            browser.close()
    print('PASS: 9 complete renderer views and 1 actual mobile game entry; all evidence stays local.')


if __name__=='__main__':
    check()
    if '--screenshots' in sys.argv:
        evidence()
