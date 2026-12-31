"""Regression for the user-supplied Twix atlas. Checks actual running game renderer."""
import base64
import io
from pathlib import Path
from http.server import ThreadingHTTPServer
import sys

from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright
from playtest_smoke import site

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'docs' / 'evidence' / 'twix-atlas'
PREVIEW = ROOT / 'docs' / 'previews' / 'twix'
IRIS = {(156,177,106)}
ThreadingHTTPServer.request_queue_size = 128
WALK = {'down':[1,3,1,3], 'left':[4,5,4,7], 'right':[8,9,8,11], 'up':[13,15,13,15],
        'down_left':[4,5,4,7], 'up_left':[4,5,4,7], 'down_right':[8,9,8,11], 'up_right':[8,9,8,11]}
SIT = {'down':0, 'left':6, 'right':10, 'up':12}
IDLE = {'down':0,'left':4,'right':8,'up':12}

def decode(url):
    return Image.open(io.BytesIO(base64.b64decode(url.split(',',1)[1]))).convert('RGBA')

def check_renderer(page, save):
    data = page.evaluate("""() => {
      const tiles = {};
      const dirs=['down','left','right','up','down_left','up_left','down_right','up_right'];
      function draw(dir,opts) {
        const c = document.createElement('canvas'); c.width=c.height=32;
        PixelSprites.drawTwix(c.getContext('2d'),16,30,1,1,{dir,noShadow:true,...opts});
        return c.toDataURL();
      }
      for(const dir of dirs){
        for(let i=0;i<4;i++) tiles[dir+i]=draw(dir,{frame:i,staticFrame:true});
      }
      for(const dir of dirs.slice(0,4)) {
        tiles['idle_'+dir]=draw(dir,{});
        tiles['sit_'+dir]=draw(dir,{pose:'sit'});
      }
      tiles.pet=draw('down',{pose:'pet'});
      tiles.loaf=draw('down',{pose:'loaf'});
      for(const dir of ['down','left','right'])
        tiles['blink_'+dir]=draw(dir,{frame:1,blink:true});
      const c=document.createElement('canvas'); c.width=c.height=144;
      PixelSprites.drawPortrait16(c.getContext('2d'),{who:'twix'},1);
      tiles.portrait=c.toDataURL();
      const seed=[...'twix'].reduce((v,ch)=>(v*31+ch.charCodeAt(0))&255,0);
      PixelSprites.drawPortrait16(c.getContext('2d'),{who:'twix'},(3.50-(seed%37)*0.13+3.6)%3.6);
      tiles.portrait_shut=c.toDataURL();
      for(const dir of dirs) for(let i=0;i<4;i++) {
        tiles['closed_'+dir+i]=draw(dir,{frame:i,blink:true});
      }
      for(const dir of dirs.slice(0,4))
        tiles['closed_sit_'+dir]=draw(dir,{pose:'sit',blink:true});
      return tiles;
    }""")
    atlas=Image.open(OUT/'twix-atlas-32.png').convert('RGBA')
    def cel(i):
        x,y=(i%4)*32,(i//4)*32
        return atlas.crop((x,y,x+32,y+32))
    def exact(k,i):
        im=decode(data[k])
        assert im.tobytes()==cel(i).tobytes(), (k,i,'mismatched atlas pose')
        assert im.getbbox()[3]==31 and set(im.getchannel('A').getdata())=={0,255}
    for d,cs in WALK.items():
        for i,k in enumerate(cs): exact(d+str(i),k)
        assert not set(cs) & {0,2,6,10,12,14}
    for d,i in SIT.items(): exact('sit_'+d,i)
    for d,i in IDLE.items(): exact('idle_'+d,i)
    exact('loaf',10)
    # Pet with a heart changes the surrounding tile, but the body below the
    # heart must be the same as the closed-eye source pose.
    assert decode(data['pet']).crop((0,8,32,32)).tobytes()==cel(2).crop((0,8,32,32)).tobytes()
    for d in ('down','left','right'):
        opened=decode(data[d+'1']); blink=decode(data['blink_'+d])
        assert opened.tobytes()!=blink.tobytes()
        assert opened.getchannel('A').tobytes()==blink.getchannel('A').tobytes()
        assert not any(v[:3] in IRIS for v in blink.getdata() if v[3])
    assert sum(v[3]>0 and v[:3] in IRIS for v in decode(data['portrait']).getdata())>0
    assert not any(v[:3] in IRIS for v in decode(data['portrait_shut']).getdata() if v[3])
    for key in [k for k in data if k.startswith('closed_')]:
        opened=decode(data[key[7:]])
        closed=decode(data[key])
        assert opened.getchannel('A').tobytes()==closed.getchannel('A').tobytes(), key
        assert not any(v[:3] in IRIS for v in closed.getdata() if v[3]), key
        change=ImageChops.difference(opened.convert('RGB'),closed.convert('RGB')).getbbox()
        rear=key.endswith('_up') or key[7:] in ('up0','up1','up2','up3')
        if rear: assert change is None,key
        else: assert change and change[3]-change[1]==1 and change[2]-change[0]<=6,(key,change)
    if save:
        (PREVIEW/'twix-portrait.png').write_bytes(base64.b64decode(data['portrait'].split(',',1)[1]))
        # 4 directions in one transparent contact GIF, plus the single-right
        # strip expected by existing reference documentation.
        frames=[]
        for i in range(4):
            row=Image.new('RGBA',(128,32))
            for j,d in enumerate(('down','left','right','up')):
                row.paste(decode(data[d+str(i)]),(32*j,0))
            frames.append(row.resize((768,192),Image.Resampling.NEAREST))
        frames[0].save(PREVIEW/'twix-preview.gif',save_all=True,append_images=frames[1:],
                       duration=140,loop=0,disposal=2,transparency=0)
        right=Image.new('RGBA',(128,32))
        for i in range(4): right.paste(decode(data['right'+str(i)]),(i*32,0))
        right.save(PREVIEW/'twix-walk-right.png')
        atlas.save(PREVIEW/'twix-atlas-32.png')

def check_game(page,mobile,save):
    # This is the real walking NPC, not a mock or screenshot overlay.
    page.wait_for_function('window.__mdBootReady && __mdState().interior==="apartment"')
    for _ in range(4):
        if page.evaluate('__mdState().dialogueActive()'):
            page.keyboard.press('Space'); page.wait_for_timeout(160)
    page.wait_for_timeout(800)
    n=page.evaluate("""() => {
        for(let x=240;x<=585;x+=36){
          const n=PixelInteriors.findNearRoomNpc('apartment',x,330,false);
          if(n?.isCat){__mdState().teleportInterior(n.cx-34,n.cy-10);return [n.cx,n.cy]}
        }
        throw Error('missing apartment cat')
    }""")
    if save: page.screenshot(path=str(OUT/('twix-apartment-mobile.png' if mobile else 'twix-apartment-pc.png')))
    page.wait_for_function('__mdState().near==="npc_apt_twix"')
    if mobile: page.locator('#btn-map-action').tap()
    else: page.keyboard.press('e')
    page.wait_for_function('__mdState().dialogueActive()')
    assert page.evaluate('JSON.parse(localStorage.dd2026_story_v1).twixPetted')
    if save: page.screenshot(path=str(OUT/('twix-pet-mobile.png' if mobile else 'twix-pet-pc.png')))

if __name__ == '__main__':
    with site() as url, sync_playwright() as pw:
        for engine, mobile in [(pw.chromium,False),(pw.chromium,True),(pw.webkit,True)]:
            with engine.launch() as browser:
                opts={'viewport':{'width':1366,'height':768}}
                if mobile:
                    opts=dict(pw.devices['iPhone 13'])
                    opts.pop('default_browser_type',None)
                    opts.update(viewport=dict(width=844,height=390),screen=dict(width=844,height=390))
                page=browser.new_page(**opts)
                if mobile: page.add_init_script('Object.defineProperty(navigator,"standalone",{value:true})')
                errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
                page.goto(url+'?interior=apartment&ix=374&iy=326',wait_until='domcontentloaded')
                page.wait_for_function('window.__mdBootReady && __mdState().interior==="apartment"')
                check_renderer(page, '--export-portrait' in sys.argv and not mobile)
                check_game(page,mobile,'--export-portrait' in sys.argv and engine==pw.chromium)
                assert not errors,errors
                print('PASS',engine.name,'844x390' if mobile else '1366x768',
                      '32 walk frames, 4 idle, 4 sit, petted, relax, blink, portrait, real pet interaction',flush=True)
