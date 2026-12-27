"""Real album, native media, gestures and outdoor Twix on the shipped game shell.

Run: python -B tests/test_album_voices.py
Images and voice notes come from the worktree. Only the optional video-slot
fixture is synthetic: a silent color swatch served from memory on loopback.
"""
import io
import json
import re
import subprocess
import threading
import tempfile
from pathlib import Path
from contextlib import contextmanager
from functools import partial
from http.server import ThreadingHTTPServer
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright
from playtest_smoke import EVIDENCE, Handler, PREFIX, ROOT, wait_world, restart_at
from test_story_data import ffmpeg


def wait(p, expr, arg=None):
    p.wait_for_function(expr, arg=arg, timeout=16000)


def hit(loc, touch):
    loc.tap() if touch else loc.click()


def point(p, x, y, touch):
    p.touchscreen.tap(x, y) if touch else p.mouse.click(x, y)


def in_view(loc):
    assert loc.evaluate("""e=>{const r=e.getBoundingClientRect();
      return r.width>=43.95 && r.height>=43.95 && r.x>=-.5 && r.y>=-.5 &&
             r.right<=innerWidth+.5 && r.bottom<=innerHeight+.5 &&
             e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}"""), loc


def layout(p, selector):
    dims=p.locator(selector).evaluate("""e=>{const r=e.getBoundingClientRect();
      return [e.scrollWidth-e.clientWidth,document.documentElement.scrollWidth-innerWidth,
              r.x,r.y,innerWidth-r.right,innerHeight-r.bottom];}""")
    assert max(dims[:2])<=1 and min(dims[2:])>=-.6,(selector,dims)


def swipe_left(p, ctx, engine, touch):
    # Native Chromium touch stream; WebKit's driver exposes taps but not swipes.
    box=p.locator('#memory-photo').bounding_box()
    x=box['x']+box['width']*.75; y=box['y']+box['height']*.52
    points=[(x-j*10,y) for j in range(8)]
    if not touch:
        p.mouse.move(x,y);p.mouse.down()
        for pt in points[1:]: p.mouse.move(*pt)
        p.mouse.up()
    elif engine=='chromium':
        s=ctx.new_cdp_session(p)
        try:
            for j,(xx,yy) in enumerate(points):
                s.send('Input.dispatchTouchEvent',{'type':'touchMove' if j else 'touchStart',
                       'touchPoints':[{'x':xx,'y':yy,'radiusX':2,'radiusY':2,'force':1}]})
            s.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        finally:s.detach()
    else:
        for i,k in enumerate(['pointerdown']+['pointermove']*6+['pointerup']):
            xx,yy=points[i]
            p.locator('#memory-photo').dispatch_event(k,dict(pointerId=7,pointerType='touch',
               button=0,buttons=int(k!='pointerup'),isPrimary=True,clientX=xx,clientY=yy,bubbles=True))
    wait(p,"()=>document.querySelector('#memory-count').textContent.startsWith('2 /')&&!document.querySelector('#memory-zoom').open")


def play_note(p,touch):
    btn=p.locator('.voice-toggle');btn.scroll_into_view_if_needed();in_view(btn)
    hit(btn,touch)
    wait(p,"""()=>{let a=document.querySelector('#memory-media audio');
      return a&&!a.paused&&a.duration>0&&a.currentTime>.1&&document.querySelector('.voice-progress').value>0
        &&document.querySelector('.voice-toggle').ariaPressed==='true'&&!Foley.stats().enabled}""")
    assert '–' not in p.locator('.voice-clock').inner_text()


def local_video():
    with tempfile.TemporaryDirectory(dir=EVIDENCE) as tmp:
        path=Path(tmp)/'swatch.mp4'
        subprocess.run([ffmpeg(),'-hide_banner','-loglevel','error','-nostdin',
            '-f','lavfi','-i','color=c=teal:s=128x72:r=15:d=3','-an','-c:v','libx264',
            '-profile:v','baseline','-pix_fmt','yuv420p','-movflags','+faststart',str(path)],check=True)
        return path.read_bytes()


@contextmanager
def media_site(clip):
    # Windows WebKit's native AAC/MP4 backend does not report its requests
    # to Playwright. Record real HTTP responses at the server, not a mock.
    ledger=[]
    class MediaHandler(Handler):
        def log_request(self,code='-',size='-'):
            if isinstance(code,int):
                ledger.append((urlsplit(self.path).path,code))
        def send_head(self):
            path=urlsplit(self.path).path
            if path not in (PREFIX+'media/videos/test-card.mp4',PREFIX+'media/videos/test-chapter.mp4'):
                return super().send_head()
            n=len(clip);start=0;end=n-1;status=200
            m=re.fullmatch(r'bytes=(\d+)-(\d*)',self.headers.get('Range',''))
            if m:
                start=int(m[1]);end=min(int(m[2]),n-1) if m[2] else end
                if end<start:self.send_error(416);return None
                status=206
            self.send_response(status);self.send_header('Content-type','video/mp4')
            if status==206:self.send_header('Content-Range',f'bytes {start}-{end}/{n}')
            self.send_header('Accept-Ranges','bytes');self.send_header('Content-Length',str(end-start+1))
            self.end_headers();return io.BytesIO(clip[start:end+1])
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(MediaHandler,directory=str(ROOT)))
    server.daemon_threads=True;thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
    try:yield f'http://127.0.0.1:{server.server_port}'+PREFIX,ledger
    finally:server.shutdown();server.server_close();thread.join()


def twix_checks(p,base,touch):
    restart_at(p,base,1500,846,touch)
    p.evaluate("""()=>{const fn=Sprites.draw;window.petFrames=0;
      Sprites.draw=(ctx,id,x,y,opts)=>{if(id==='twix'&&opts.petted)window.petFrames++;return fn(ctx,id,x,y,opts);};
      window.catPixels=()=>{const c=document.querySelector('#world'),s=Game.snapshot(),a=s.actors.find(x=>x.id==='twix');
        const cx=Math.round(Math.max(0,Math.min(PermMap.width-c.width,s.player.x-c.width/2))),
              cy=Math.round(Math.max(0,Math.min(PermMap.height-c.height,s.player.y-c.height*.53)));
        const r=c.getBoundingClientRect();return [r.x+(a.x-cx)*r.width/c.width,r.y+(a.y-7-cy)*r.height/c.height,a.x-cx,a.y-cy];};
    }""")
    # Tap the sprite, not a surrogate button or a call to a test hook.
    x,y,*_=p.evaluate('catPixels()');point(p,x,y,touch)
    wait(p,"()=>petFrames>0&&Foley.stats().last==='action_hearts'&&document.querySelector('#notice').textContent.includes('мурчит')")
    hearts=p.evaluate("""()=>{const [,,x,y]=catPixels(),g=document.querySelector('#world').getContext('2d'),
      a=g.getImageData(Math.round(x)-15,Math.round(y)-39,30,30).data;let n=0;
      for(let j=0;j<a.length;j+=4)if(a[j]===255&&a[j+1]===153&&a[j+2]===159)n++;return n;}""")
    assert hearts>=5,('missing rendered heart pixels',hearts)
    before=p.evaluate('Game.snapshot().simulationTime');wait(p,'t=>Game.snapshot().simulationTime>t+1.6',before)
    count=p.evaluate('petFrames')
    p.keyboard.down('a')
    try: wait(p,"()=>Game.snapshot().near==='twix'")
    finally:p.keyboard.up('a')
    label=p.locator('#touch-action').get_attribute('aria-label')
    assert label=='Погладить Твикса' and not p.locator('#route-guide').is_visible()
    assert p.locator('#object-prompt').inner_text()==('' if touch else '[E] ')+label
    if touch:in_view(p.locator('#touch-action'));hit(p.locator('#touch-action'),True)
    else:p.keyboard.press('e')
    wait(p,'n=>petFrames>n&&Foley.stats().last==="action_hearts"',count)
    return hearts


def run(pw,base,engine,w,h,ledger):
    touch=w<1000; device=dict(pw.devices['iPhone 13']) if touch else {}
    device.pop('default_browser_type',None)
    size=dict(width=w,height=h);device.update(viewport=size,screen=size,device_scale_factor=3 if touch else 1,is_mobile=touch,has_touch=touch)
    browser=getattr(pw,engine).launch(); ctx=browser.new_context(**device)
    p=ctx.new_page(); p.set_default_timeout(10000);errors=[];photos={};outside=[]
    p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('request',lambda r:outside.append(r.url) if not r.url.startswith((base.split('/dasha-denis')[0]+'/','data:','blob:')) else None)
    def response(r):
        path=urlsplit(r.url).path;name=path.rsplit('/',1)[-1]
        if r.status>=400:errors.append((path,r.status))
        if '/media/photos/m' in path:photos[name]=r.status
    p.on('response',response)
    loc=p.locator
    def press(q):hit(loc(q),touch)
    def open_album():press('#open-album');loc('#album-dialog[open]').wait_for()
    def grab(s):p.screenshot(path=str(EVIDENCE/f'album-{engine}-{w}-{s}.png'))
    try:
        p.goto(base);press('#start-game');hit(p.get_by_role('button',name='Пропустить',exact=True),touch);wait_world(p)
        in_view(loc('#open-album'));open_album();layout(p,'#album-dialog')
        assert loc('.album-month').count()==12 and loc('.album-month[aria-disabled=true]').count()==12 and loc('#album-finale').is_hidden()
        for b in loc('.album-month').all():in_view(b)
        locked=loc('[data-month="6"]');r=locked.bounding_box();point(p,r['x']+r['width']/2,r['y']+r['height']/2,touch)
        wait(p,"()=>document.querySelector('#album-status').textContent.includes('Июнь: лист закрыт')")
        assert p.evaluate("Game.snapshot().progress")==0
        grab('locked-calendar');press('#album-close')
        if touch:press('#touch-action')
        else:p.keyboard.press('e')
        wait(p,"()=>Game.snapshot().mode==='chapter'")
        data=p.evaluate("()=>CHAPTERS.map(c=>({...c,mem:c.memoryIds.map(id=>MEMORIES.find(m=>m.id===id))}))")
        assert loc('#sheet-title').inner_text()==data[0]['title']
        wait(p,"()=>document.querySelector('#memory-photo img').naturalWidth>0")
        for q in ('#sheet-next','#memory-prev','#memory-next','#memory-photo'):in_view(loc(q))
        layout(p,'[data-kind=chapter] .sheet');grab('open-leaf')
        press('#memory-photo');loc('#memory-zoom[open]').wait_for();layout(p,'#memory-zoom');in_view(loc('#zoom-close'))
        assert loc('#zoom-frame img').evaluate("e=>e.naturalWidth>0&&getComputedStyle(e).objectFit==='contain'")
        press('#zoom-close');wait(p,"()=>!document.querySelector('#memory-zoom').open")
        # A horizontal gesture on a photo changes the card without opening zoom.
        swipe_left(p,ctx,engine,touch);p.keyboard.press('ArrowLeft')
        wait(p,"()=>document.querySelector('#memory-count').textContent==='1 / 4'")
        play_note(p,touch);press('.voice-toggle')
        wait(p,"()=>document.querySelector('audio').paused&&Foley.stats().enabled")
        play_note(p,touch);p.evaluate("window.oldVoice=document.querySelector('#memory-media audio')")
        press('#memory-next');wait(p,"()=>oldVoice.paused&&!oldVoice.isConnected&&oldVoice.currentTime===0&&Foley.stats().enabled")
        press('#memory-prev');play_note(p,touch);p.evaluate("window.oldVoice=document.querySelector('#memory-media audio')")
        press('#sheet-next');wait_world(p)
        wait(p,"()=>oldVoice.paused&&!oldVoice.isConnected&&oldVoice.currentTime===0&&Foley.stats().enabled")
        open_album();assert loc('.album-month[aria-disabled=false]').count()==1
        press('[data-month="1"]');assert loc('#sheet-next').inner_text()=='К альбому'
        press('#sheet-next');loc('#album-dialog[open]').wait_for();press('#album-close')
        # Rereading must not turn sound effects back on if the player muted them.
        press('#sfx-toggle');open_album();press('[data-month="1"]');play_note(p,touch);press('#sheet-next')
        press('#album-close');assert p.evaluate('!Game.snapshot().sound&&!Foley.stats().enabled')
        press('#sfx-toggle')
        hearts=twix_checks(p,base,touch)
        # Existing smoke earns all 12 chests; seed a complete shelf to exercise
        # the distinct return-to-calendar path for every photo and every voice.
        p.evaluate("""()=>{let s=JSON.parse(localStorage.dd2026_story_v1);s.progress=12;s.finished=false;
          localStorage.setItem('dd2026_story_v1',JSON.stringify(s));}""")
        p.reload();press('#resume-game');wait_world(p);open_album()
        assert loc('.album-month[aria-disabled=false]').count()==12 and loc('#album-finale').is_visible()
        grab('full-calendar')
        for ch in data:
            press('[data-month="%d"]'%ch['id'])
            for idx,m in enumerate(ch['mem'],1):
                assert loc('#memory-count').inner_text()==f"{idx} / {len(ch['mem'])}"
                assert loc('#sheet-title').inner_text()==ch['title'] and loc('#memory-title').inner_text()==m['title']
                assert loc('#sheet-copy').inner_text()==m['body'] and str(ch['year']) in loc('#memory-date').inner_text()
                wait(p,"""src=>{const i=document.querySelector('#memory-photo img');return i?.getAttribute('src')===src&&i.complete&&
                       i.naturalWidth>0&&i.naturalHeight>0&&getComputedStyle(i).objectFit==='contain'}""",m['photos'][0])
                assert loc('#sheet-details').evaluate("e=>e.scrollWidth<=e.clientWidth+1"),m['id']
                layout(p,'[data-kind=chapter] .sheet');in_view(loc('#sheet-next'))
                assert loc('#memory-media video').count()==0
                if m.get('audio'):
                    assert loc('#memory-media audio').get_attribute('src')==m['audio']
                    assert m['audioLabel'] in loc('.voice-label').inner_text();play_note(p,touch)
                else: assert loc('#memory-media audio').count()==0
                if idx<len(ch['mem']):press('#memory-next')
            assert loc('#memory-next').is_disabled();press('#sheet-next');loc('#album-dialog[open]').wait_for()
            assert p.evaluate('Foley.stats().enabled&&Game.snapshot().progress===12')
        assert len(photos)==50 and set(photos.values())=={200},photos
        voices={path.rsplit('/',1)[1]:code for path,code in ledger if '/media/audio/voice_' in path}
        assert len(voices)==12 and all(status in (200,206) for status in voices.values()),voices
        press('#album-finale');p.get_by_role('heading',name='Ты выйдешь за меня?').wait_for()
        hit(p.get_by_role('button',name='Сказать «Да!»',exact=True),touch)
        hit(p.get_by_role('button',name='Далее →',exact=True),touch)
        hit(p.get_by_role('button',name='Финальное письмо',exact=True),touch)
        assert p.evaluate("document.querySelector('.ddf-book dialog[open]').textContent.includes(GAME_DATA.epilogue.letter)")
        hit(p.get_by_role('button',name='Закрыть',exact=True),touch)
        hit(p.get_by_role('button',name='Эпилог: Крепкая семья →',exact=True),touch)
        press('#sheet-next');wait_world(p)
        # No sample video ships in the game. Exercise the authored API with an
        # actual MP4 and local responses; no files are added to the user's album.
        p.evaluate("""()=>{MEMORIES[0].videoSlots=[{src:'media/videos/test-card.mp4',title:'Карточка'}];
          CHAPTERS[0].videoSlots=[{src:'media/videos/test-chapter.mp4',title:'Глава'}];}""")
        open_album();press('[data-month="1"]')
        assert loc('video[controls][playsinline]').count()==2
        play_note(p,touch);v=loc('video').first;v.scroll_into_view_if_needed()
        # Real tap on the surfaced native play control. Wide Chromium shows a
        # transport at the bottom; compact WebKit first presents a central play button.
        for where in ('centre','transport'):
            r=v.bounding_box()
            x=r['x']+(r['width']/2 if where=='centre' else 25)
            y=r['y']+(r['height']/2 if where=='centre' else r['height']-48)
            point(p,x,y,touch);p.wait_for_timeout(450)
            if v.evaluate('v=>v.currentTime>0&&document.querySelector("audio").paused'):break
        wait(p,"()=>document.querySelector('video').currentTime>0&&document.querySelector('audio').paused")
        p.evaluate("window.oldVideo=document.querySelector('video')")
        press('#memory-next');wait(p,"()=>oldVideo.paused&&!oldVideo.isConnected&&Foley.stats().enabled")
        assert loc('video').count()==1 and loc('video').get_attribute('aria-label')=='Глава'
        press('#sheet-next');press('#album-close');wait_world(p)
        assert p.evaluate("Object.keys(localStorage).sort()")==['dd2026_settings_v1','dd2026_story_v1','dd2026_trail_v1']
        errors.extend((path,code) for path,code in ledger if code>=400)
        assert not errors and not outside and p.evaluate('Foley.stats().failed')==0,(errors,outside,p.evaluate('Foley.stats()'))
        return dict(engine=engine,viewport=[w,h],dpr=3 if touch else 1,jpegs=len(photos),voices=len(voices),
                    rendered_heart_pixels=hearts,video_slots=2,errors=errors)
    finally:ctx.close();browser.close()


def main():
    EVIDENCE.mkdir(parents=True,exist_ok=True);clip=local_video()
    with sync_playwright() as pw:
        for profile in [('chromium',1920,1080),('webkit',844,390),('chromium',844,390),
                        ('webkit',667,375),('chromium',667,375)]:
            with media_site(clip) as (base,ledger):
                print('PASS '+json.dumps(run(pw,base,*profile,ledger),ensure_ascii=True),flush=True)


if __name__=='__main__':main()
