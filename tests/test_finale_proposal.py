"""Play the real chapter-12 entry, not an isolated mock. Run from any working directory."""
from contextlib import contextmanager
import json
from pathlib import Path
from urllib.parse import urlsplit

from PIL import Image
from playwright.sync_api import sync_playwright
from playtest_smoke import site

ROOT = Path(__file__).resolve().parents[1]
PROBE = r"""(() => {
  const active = {raf:new Set, timeout:new Set, interval:new Set};
  const calls = {raf:0, timeout:0, interval:0}, played=[];
  const own=()=>/proposal-epilogue\.js/.test(new Error().stack||'');
  for(const [name,stop,kind] of [['requestAnimationFrame','cancelAnimationFrame','raf'],
                                ['setTimeout','clearTimeout','timeout'],['setInterval','clearInterval','interval']]){
    const original=window[name].bind(window), cancel=window[stop].bind(window);
    window[name]=function(fn,...args){
      if(typeof fn!=='function'||!own())return original(fn,...args);
      let id;const wrapped=(...a)=>{if(kind!=='interval')active[kind].delete(id);return fn(...a);};
      id=original(wrapped,...args);active[kind].add(id);calls[kind]++;return id;
    };
    window[stop]=id=>{active[kind].delete(id);return cancel(id);};
  }
  window.finaleProbe={played,calls,pending:()=>Object.fromEntries(Object.entries(active).map(([k,v])=>[k,v.size]))};
  document.addEventListener('DOMContentLoaded',()=>{
    const orig=window.SFX_DATA;
    window.SFX_DATA={events:orig.events,take(k){const clip=orig.take(k);if(clip)played.push(k);return clip;}};
  },{once:true});
})();"""


def check(value, context):
    if not value:
        raise AssertionError(str(context))


def wait(p, expr, arg=None):
    p.wait_for_function(expr, arg=arg, timeout=16000)


def hit(loc, mobile):
    if mobile:
        loc.tap()
    else:
        loc.click()


@contextmanager
def phone_or_desktop(pw, engine, viewport, mobile, reduced):
    opts = dict(pw.devices["iPhone 13"]) if mobile else {}
    opts.pop("default_browser_type", None)
    size = {"width": viewport[0], "height": viewport[1]}
    opts.update(viewport=size, screen=size, device_scale_factor=3 if mobile else 1,
                has_touch=mobile, is_mobile=mobile, reduced_motion="reduce" if reduced else "no-preference")
    b = engine.launch()
    ctx = b.new_context(**opts)
    try:
        yield ctx
    finally:
        ctx.close()
        b.close()


def enter(p, base, mobile, seed):
    if seed:
        # Seed only the eleven earlier leaves; the final chest, the host heart,
        # the finale and the finished flag must all be reached through the actual UI.
        p.goto(base)
        p.evaluate("""()=>{const c=PermMap.chests[11];
          localStorage.setItem('dd2026_story_v1',JSON.stringify({started:true,progress:11,finished:false}));
          localStorage.setItem('dd2026_trail_v1',JSON.stringify({x:c.actionX,y:c.actionY}));}""")
        p.reload()
        hit(p.locator("#resume-game"), mobile)
    wait(p, "()=>Game.snapshot().mode==='world'&&Game.snapshot().near==='chest-12'")
    if mobile:
        hit(p.locator("#touch-action"), True)
    else:
        p.keyboard.press("e")
    wait(p, "()=>Game.snapshot().mode==='chapter'")
    hit(p.locator("#sheet-next"), mobile)
    wait(p, "()=>Game.snapshot().mode==='heart'")
    hit(p.locator("#sheet-next"), mobile)
    p.locator('.ddf-book[data-stage="proposal"]').wait_for()
    check(p.evaluate("Game.snapshot().mode")== "epilogue", "native epilogue mode")
    check("2 января 2027" in p.locator("#sheet-title").inner_text(), "dated native sheet")
    check(p.locator("#sheet-next").inner_text()=="Пропустить", "legacy fast-exit button")


def layout(p, stage):
    issues=p.evaluate("""() => {
      const book=document.querySelector('.ddf-book'), w=innerWidth,h=innerHeight;
      const d=book.querySelector('dialog[open]'), scope=d||book;
      const rect=e=>e.getBoundingClientRect();
      const bounds=[...scope.querySelectorAll('button,.ddf-title,.ddf-copy,.ddf-sub,.ddf-hint,.ddf-surface')].filter(e=>e.getClientRects().length);
      const bad=bounds.filter(e=>{const r=rect(e);
        return (e.tagName==='BUTTON'&&(r.width<43.95||r.height<43.95))||
        r.left<-.51||r.top<-.51||r.right>w+.51||r.bottom>h+.51;
      }).map(e=>[e.outerHTML.substring(0,125),rect(e).toJSON()]);
      const box=rect(book),r=rect(book.querySelector('.ddf-surface'));
      return {bad,viewport:[w,h,devicePixelRatio],scroll:[book.scrollWidth,book.scrollHeight],box:[box.width,box.height],
              art:[r.width,r.height],font:getComputedStyle(book).fontFamily,
              smooth:book.querySelector('canvas').getContext('2d').imageSmoothingEnabled};
    }""")
    check(not issues["bad"], (stage, issues))
    check(issues["scroll"][0]<=issues["box"][0]+1 and issues["scroll"][1]<=issues["box"][1]+1,
          (stage, "scroll overflow", issues))
    check(issues["art"][0]>260 and issues["art"][1]>130 and not issues["smooth"] and "MinecraftPixel" in issues["font"],
          (stage,"illustration or type", issues))
    return issues


def real_point(p, x, y):
    b = p.locator(".ddf-surface").bounding_box()
    return (b["x"]+b["width"]*x/320, b["y"]+b["height"]*y/176)


def touch_tap(p, pt, mobile):
    if mobile:
        p.touchscreen.tap(*pt)
    else:
        p.mouse.click(*pt)


def swipe(p, ctx, browser, mobile, start, end):
    points=[(start[0]+(end[0]-start[0])*i/8,start[1]+(end[1]-start[1])*i/8) for i in range(9)]
    if not mobile:
        p.mouse.move(*start)
        p.mouse.down()
        for pt in points[1:]:
            p.mouse.move(*pt)
        mark=p.locator(".ddf-surface").get_attribute("data-gesture")
        p.mouse.up()
    elif browser=="chromium":
        session=ctx.new_cdp_session(p)
        def dispatch(kind, pts):
            session.send("Input.dispatchTouchEvent",{"type":kind,"touchPoints":[
                {"x":x,"y":y,"radiusX":2,"radiusY":2,"force":1} for x,y in pts]})
        try:
            dispatch("touchStart",points[:1])
            for pt in points[1:]:
                dispatch("touchMove",[pt])
            mark=p.locator(".ddf-surface").get_attribute("data-gesture")
            dispatch("touchEnd",[])
        finally:
            session.detach()
    else:
        # Native taps on WebKit; its Playwright driver has no native swipe command.
        for kind,pt in [("pointerdown",start)]+[("pointermove",pnt) for pnt in points[1:]]+[("pointerup",end)]:
            if kind=="pointerup": mark=p.locator(".ddf-surface").get_attribute("data-gesture")
            p.locator(".ddf-surface").dispatch_event(kind,{"pointerId":9,"isPrimary":True,"pointerType":"touch",
                "bubbles":True,"button":0,"buttons":0 if kind=="pointerup" else 1,"clientX":pt[0],"clientY":pt[1]})
    return mark


def card_point(p):
    # Read a real print border off the rendered canvas, instead of duplicating its animated orbit.
    coord=p.locator(".ddf-surface canvas").evaluate("""c=>{
      const g=c.getContext('2d'),a=g.getImageData(0,0,c.width,c.height).data;
      const is=(x,y)=>{const j=4*(y*c.width+x);return a[j]===247&&a[j+1]===221&&a[j+2]===190;};
      let best=null,delta=1e5;
      for(let y=14;y<134;y++)for(let x=85;x<235;x++){
        if(is(x,y)&&!is(x-1,y)&&is(x+1,y)&&is(x+6,y)&&is(x+10,y)&&is(x,y+5)){
          const d=Math.hypot(x-210,y-46);if(d<delta){delta=d;best=[x+5,y+5];}
        }
      }
      return best;}""")
    check(coord, "no rendered memory print")
    return real_point(p,*coord)


def play_case(pw, base, browser, viewport, mobile=False, reduced=False, replay=False, capture=None):
    with phone_or_desktop(pw, getattr(pw,browser),viewport,mobile,reduced) as ctx:
        p=ctx.new_page()
        p.add_init_script(PROBE)
        errors=[]; codes={}; outside=[]
        p.on("pageerror",lambda e: errors.append(str(e)))
        p.on("console",lambda m: errors.append(m.text) if m.type=="error" else None)
        def response(r):
            path=urlsplit(r.url).path
            if r.status>=400: errors.append((r.status,path))
            if "/media/photos/proposal_" in path: codes[Path(path).name]=r.status
        p.on("response",response)
        p.on("request",lambda r:outside.append(r.url) if not r.url.startswith(("http://127.0.0.1:","data:","blob:")) else None)
        enter(p,base,mobile,True)
        layout(p,"proposal");expected="reduced" if reduced else "full"
        check(p.locator(".ddf-book").get_attribute("data-motion")==expected, "motion setting")
        if capture:
            p.wait_for_timeout(2000 if not reduced else 80)
            capture(p,"01 Proposal")
        say=p.get_by_role("button",name="Сказать «Да!»",exact=True)
        if not mobile:
            p.locator(".ddf-title").focus();p.keyboard.press("Enter")
        else:
            hit(say,True)
        gallery=p.locator(".ddf-keepsakes")
        gallery.wait_for()
        wait(p,"()=>[...document.querySelectorAll('.ddf-keepsakes img')].every(i=>i.complete&&i.naturalWidth>0)")
        check(codes=={"proposal_1.jpg":200,"proposal_2.jpg":200},codes)
        layout(p,"accepted")
        if capture: capture(p,"02 Accepted")
        hit(gallery.get_by_role("button").nth(1),mobile)
        photo=p.locator('dialog[open][data-kind=photo]')
        photo.wait_for()
        check("Кольцо" in photo.inner_text() or "кольцо" in photo.inner_text(),photo.inner_text())
        layout(p,"proposal print viewer")
        if not mobile:p.keyboard.press("Escape")
        else:hit(photo.get_by_role("button",name="Закрыть"),mobile)
        photo.wait_for(state="hidden")
        hit(p.get_by_role("button",name="Далее →",exact=True),mobile)
        p.locator('.ddf-book[data-stage="heart"]').wait_for()
        check(p.get_by_role("heading",name="С Новым 2027 годом!").is_visible(),"New Year banner")
        check("2 января — ровно 6 лет вместе" in p.locator(".ddf-sub").inner_text(),"anniversary")
        layout(p,"heart");surface=p.locator(".ddf-surface");canvas=surface.locator("canvas")
        if capture:
            p.wait_for_timeout(560)
            capture(p,"03 Anniversary")
        if reduced:
            p.wait_for_timeout(140)
            quiet=canvas.evaluate("c=>c.toDataURL()")
            p.wait_for_timeout(320)
            check(quiet==canvas.evaluate("c=>c.toDataURL()"),"reduced heart must stay still")
            check(p.evaluate("finaleProbe.calls.raf")==0,"automatic finale RAF under Reduce Motion")
        else:
            before=canvas.evaluate("c=>c.toDataURL()")
            p.wait_for_timeout(400)
            check(before!=canvas.evaluate("c=>c.toDataURL()"),"heart and sky must animate")
        touch_tap(p,real_point(p,33,37),mobile)
        wait(p,"()=>document.querySelector('.ddf-surface').dataset.gesture==='firework'")
        check(swipe(p,ctx,browser,mobile,real_point(p,31,61),real_point(p,77,29))=="trail","actual swipe trail")
        check(surface.get_attribute("data-gesture")=="firework","swipe firework")
        wait(p,"()=>finaleProbe.played.some(k=>k==='firework'||k==='ui_firework')")
        wait(p,"()=>finaleProbe.played.some(k=>k==='firework_launch'||k==='ui_firework_launch')")
        check(swipe(p,ctx,browser,mobile,card_point(p),real_point(p,246,83))=="lifted","print lifted by drag")
        check(surface.get_attribute("data-gesture")=="released","drag a real print and release")
        p.wait_for_timeout(800 if not reduced else 20)
        touch_tap(p,card_point(p),mobile);photo.wait_for()
        check(photo.locator("img").is_visible(),"photo enlarged from heart")
        hit(photo.get_by_role("button",name="Следующее фото"),mobile)
        src=photo.locator("img").get_attribute("src") or ""
        check(src.startswith("media/photos/") and src.endswith(".jpg"),f"real full frame: {src}")
        hit(photo.get_by_role("button",name="Закрыть"),mobile);photo.wait_for(state="hidden")
        if not mobile:
            surface.focus();p.keyboard.press("ArrowRight");p.keyboard.press("Space");photo.wait_for()
            p.keyboard.press("Escape");photo.wait_for(state="hidden")
        letter=p.get_by_role("button",name="Финальное письмо",exact=True);hit(letter,mobile)
        dialog=p.locator('dialog[open][data-kind=letter]');dialog.wait_for();body=dialog.inner_text()
        check(all(s in body for s in ("Хммм","Амкар","Пермь","Твикс","кольцо","шесть лет","Денис")),body)
        check(letter.get_attribute("aria-expanded")=="true","expanded letter")
        layout(p,"letter")
        if capture:capture(p,"04 Letter")
        hit(dialog.get_by_role("button",name="Закрыть"),mobile);dialog.wait_for(state="hidden")
        check(letter.get_attribute("aria-expanded")=="false","collapsed letter")
        hit(p.get_by_role("button",name="Эпилог: Крепкая семья →"),mobile)
        p.get_by_role("heading",name="Крепкая семья").wait_for()
        layout(p,"family")
        if capture:capture(p,"05 Family")
        hit(p.get_by_role("button",name="Погладить Твикса"),mobile)
        check("потянулся" in p.locator(".ddf-hint").inner_text(),"Twix reacted")
        if replay:
            hit(p.get_by_role("button",name="Посмотреть финал снова"),mobile)
            p.get_by_role("heading",name="Ты выйдешь за меня?").wait_for()
            check(not gallery.is_visible(),"replay reset")
            if mobile:
                touch_tap(p,real_point(p,148,118),True)
            else:
                p.locator(".ddf-title").focus();p.keyboard.press("Space")
            hit(p.get_by_role("button",name="Далее →",exact=True),mobile)
            hit(p.get_by_role("button",name="Эпилог: Крепкая семья →"),mobile)
        check(p.locator("#sheet-next").inner_text()=="Вернуться в Пермь","real exit moved to final action")
        hit(p.get_by_role("button",name="Вернуться в Пермь"),mobile)
        wait(p,"()=>Game.snapshot().mode==='world'&&JSON.parse(localStorage.dd2026_story_v1).finished")
        check(p.locator(".ddf-book,.ddf-dialog,.feature-scene").count()==0,"scene DOM left in world")
        check(p.locator("#story-layer #sheet-next").count()==1 and p.locator("#story-layer").is_hidden(),"host sheet restored")
        check(not p.locator("#world-screen").evaluate("e=>e.inert"),"map still inert")
        schedule=p.evaluate("()=>[finaleProbe.pending(),{...finaleProbe.calls}]")
        p.wait_for_timeout(450)
        check(schedule[0]=={"raf":0,"timeout":0,"interval":0},schedule)
        check(p.evaluate("finaleProbe.calls")==schedule[1],"scene scheduled work after return")
        old_season=p.evaluate("Game.snapshot().season");hit(p.locator("#wardrobe"),mobile)
        check(p.evaluate("Game.snapshot().season")!=old_season,"returned controls not working")
        enter(p,base,mobile,False)
        hit(p.locator("#sheet-next"),mobile)
        wait(p,"()=>Game.snapshot().mode==='world'")
        check(not p.locator(".ddf-book").count() and not any(p.evaluate("finaleProbe.pending()").values()),"quick skip cleanup")
        audio=p.evaluate("Foley.stats()")
        check(audio["failed"]==0 and audio["played"]>0,audio)
        check(not errors and not outside,(errors,outside))
        return {"engine":browser,"viewport":viewport,"dpr":3 if mobile else 1,"reduced":reduced,
                "photo_http":codes,"finale_pending":schedule[0],"console_page_http_errors":len(errors),
                "foley_failed":audio["failed"],"replay":replay}


def memory_card_case(pw,base):
    # The worktree intentionally ships only the two proposal photos. Exercise a populated
    # memory with a real same-origin JPEG under a distinct URL; no missing-request stubs.
    with phone_or_desktop(pw,pw.chromium,(844,390),True,True) as ctx:
        p=ctx.new_page();seen=[]
        p.on("request",lambda req:seen.append(req.url))
        enter(p,base,True,True);hit(p.locator("#sheet-next"),True)
        wait(p,"()=>Game.snapshot().mode==='world'")
        p.evaluate("""()=>{GAME_DATA.memories[0].photos=['', {placeholder:true,src:'empty-placeholder.jpg'},
          {src:'media/photos/proposal_1.jpg?memory=fixture', caption:'Снимок из главы'}];}""")
        enter(p,base,True,False);hit(p.get_by_role("button",name="Сказать «Да!»",exact=True),True)
        hit(p.get_by_role("button",name="Далее →",exact=True),True)
        surface=p.locator(".ddf-surface");surface.focus();p.keyboard.press("Enter")
        dialog=p.locator('dialog[open][data-kind=photo]');dialog.wait_for()
        check("Снимок из главы" in dialog.inner_text() and "01 / " in dialog.inner_text(),dialog.inner_text())
        check(dialog.locator("img").get_attribute("src").endswith("?memory=fixture"),"wrong memory photo")
        wait(p,"()=>document.querySelector('.ddf-fullprint').naturalWidth===675")
        check(any("?memory=fixture" in url for url in seen) and not any("empty-placeholder" in url for url in seen),seen)
        hit(dialog.get_by_role("button",name="Закрыть"),True);hit(p.locator("#sheet-next"),True)
        wait(p,"()=>Game.snapshot().mode==='world'")
        print("PASS populated-memory: real JPEG used, placeholders omitted, two proposal photos available",flush=True)


def main():
    for name in ("proposal_1.jpg","proposal_2.jpg"):
        with Image.open(ROOT/"media"/"photos"/name) as image:
            check(max(image.size)==1200 and not image.getexif(),(name,image.size,"metadata"))
    cases=[("chromium",(1920,1080),False,False,True),
           ("webkit",(844,390),True,False,False),("chromium",(844,390),True,False,False),
           ("webkit",(667,375),True,False,False),("chromium",(667,375),True,False,False),
           ("webkit",(667,375),True,True,True),("chromium",(844,390),True,True,False)]
    with site() as base,sync_playwright() as pw:
        for case in cases:
            print("PASS "+json.dumps(play_case(pw,base,*case),ensure_ascii=True),flush=True)
        memory_card_case(pw,base)


if __name__=="__main__":
    main()
