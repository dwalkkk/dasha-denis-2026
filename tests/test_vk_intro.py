"""VK new-game regression via the shipped title, HTTP server and real Foley.

Run: python -B tests/test_vk_intro.py
Also run: python -B tests/test_vk_intro.py --world-smoke
The latter adds only a real click/tap on Skip to the old non-interactive smoke driver.
Its original game assertions are reused unchanged.
"""
import json
import sys
import playtest_smoke as smoke
from playwright.sync_api import sync_playwright

EXPECTED = [
    ("in", "Привет", "13:05"),
    ("out", "Привет", "13:07"),
    ("in", "Мне показалось или ты хочешь познакомиться?", "13:10"),
    ("out", "Это потому что я в инсте тебе лайки поставила?)", "13:12"),
    ("in", "Ну не только", "13:14"), ("in", "Значит показалось?", "13:15"),
    ("out", "У меня нет точного ответа на твоё предложение", "13:16"),
    ("in", "Ну ты как смотришь на то, если между нами будет общение?", "13:30"),
    ("out", "Хммм", "13:34"),
    ("in", "Ты разберись уже хм или скорее положительно))", "13:35"),
    ("in", "Неуверенные у тебя ответы какие то", "13:36"),
]
ENDING = "С этого «хммм» началась наша история — и уже 2 января 2027 нам 6 лет вместе."

# Observe public inputs/results, scene-owned timers and AbortSignals; never advance the scene here.
OBSERVE = """() => {
  const box = window.auditVK = {calls:[], played:[], done:0, signals:[], timers:new Set()};
  document.addEventListener('click',e=>{
    if(e.target.closest('.vk-final .vk-send')) box.exitAt=performance.now();
  },true);
  const original = VKIntro.start, later = window.setTimeout, cancel = window.clearTimeout;
  window.setTimeout = function(f,ms,...args) {
    if(typeof f !== 'function' || !(new Error().stack||'').includes('vk-intro.js')) return later(f,ms,...args);
    const id = later(function(...a){ box.timers.delete(id); return f.apply(this,a); },ms,...args);
    box.timers.add(id); return id;
  };
  window.clearTimeout = function(id){ box.timers.delete(id); return cancel(id); };
  const listen = EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener = function(type,fn,opts) {
    if(opts && opts.signal && (new Error().stack||'').includes('vk-intro.js')) box.signals.push(opts.signal);
    return listen.call(this,type,fn,opts);
  };
  VKIntro.start = opts => original({...opts,play: key => {
    box.calls.push(key); const result = opts.play(key);
    Promise.resolve(result).then(ok => {if(ok) box.played.push(key);}); return result;
  }}).then(() => {box.done++; if(box.exitAt!==undefined)box.fadeMs=performance.now()-box.exitAt;});
}"""

BOUNDS = """() => {
  const panel = document.querySelector('.vk-scene'), feed=panel.querySelector('.vk-feed');
  const get = e => {const {x,y,width:w,height:h,right:r,bottom:b}=e.getBoundingClientRect();return {x,y,w,h,r,b}};
  const inside = (a,b) => a.x>=b.x-1 && a.y>=b.y-1 && a.r<=b.r+1 && a.b<=b.b+1;
  const screen={x:0,y:0,r:innerWidth,b:innerHeight}, parent=get(panel);
  const clipped = [...panel.querySelectorAll('header,.vk-rooms,.vk-bedroom,.vk-bedroom canvas,.vk-avatar,.vk-name,.vk-contact p,figcaption,.vk-feed,footer,button,.vk-status,.vk-ending,.vk-send-text')].filter(e => {
    if(e.hidden || !e.getClientRects().length) return false;
    return !inside(get(e),parent) || !inside(get(e),screen) || e.scrollWidth > e.clientWidth+1;
  }).map(e=>e.className||e.tagName);
  const preview=panel.querySelector('.vk-send-text'), btn=panel.querySelector('.vk-send');
  const labels=[preview,panel.querySelector('.vk-contact'),panel.querySelector('.vk-ending')].filter(e=>!e.hidden);
  for (const e of labels) {
    const range=document.createRange();range.selectNodeContents(e);
    const bounds=e===preview?get(btn):get(e);
    for(const rect of range.getClientRects()){
      const a={x:rect.left,y:rect.top,r:rect.right,b:rect.bottom};
      if(!inside(a,bounds)) {clipped.push('text:'+e.className);break;}
    }
  }
  const buttons=[...panel.querySelectorAll('button')].map(e=>{
    const a=get(e); const hit=document.elementFromPoint(a.x+a.w/2,a.y+a.h/2);
    return [a.w,a.h,hit===e || e.contains(hit)];
  });
  const panels=[...panel.querySelectorAll('.vk-bedroom canvas')];
  return {clipped, buttons, viewport:[innerWidth,innerHeight,devicePixelRatio], feedH:get(feed).h,
    excess:panel.scrollHeight-panel.clientHeight, docExcess:document.documentElement.scrollWidth-innerWidth,
    sides:panels.map(get), smooth:panels.map(c=>c.getContext('2d').imageSmoothingEnabled),
    fonts:[...new Set([...panel.querySelectorAll('*')].map(e=>getComputedStyle(e).fontFamily))],
    scrolling:feed.scrollHeight-feed.clientHeight,atEnd:feed.scrollHeight-feed.clientHeight-feed.scrollTop};
}"""


def bounds(p):
    b = p.evaluate(BOUNDS)
    assert not b["clipped"] and b["excess"] <= 1 and b["docExcess"] <= 1, b
    assert b["feedH"] >= 60 and all(min(w, h) >= 44 and hit for w, h, hit in b["buttons"]), b
    left, right = b["sides"]
    assert abs(left["r"] - right["x"]) <= 1 and min(left["h"], right["h"]) > 40, b
    assert b["smooth"] == [False, False] and b["fonts"] == ["MinecraftPixel"], b
    return b


def click(locator, mobile):
    locator.tap() if mobile else locator.click()


def new_game(p, base, mobile):
    p.goto(base)
    smoke.title(p)
    p.evaluate(OBSERVE)
    click(p.get_by_role("button", name="Начать 2026 год", exact=True), mobile)
    p.get_by_role("dialog", name="Первое знакомство · ВКонтакте").wait_for()
    assert p.locator(".vk-name").inner_text().splitlines() == ["Денис Михайлов", "онлайн"]
    assert p.locator(".vk-line").all_text_contents() == ["Привет"]
    assert p.locator(".vk-status").inner_text() == "Даша печатает..."


def clean(p):
    smoke.wait_world(p)
    a = p.evaluate("""() => ({hidden:document.querySelector('#intro-layer').hidden,
      nodes:document.querySelector('#intro-layer').childNodes.length, active:document.querySelectorAll('.vk-scene').length,
      done:auditVK.done, signals:auditVK.signals.length, allAborted:auditVK.signals.every(s=>s.aborted),
      timers:auditVK.timers.size, failed:Foley.stats().failed})""")
    assert a["hidden"] and a["nodes"] == a["active"] == a["timers"] == a["failed"] == 0, a
    assert a["done"] == 1 and a["signals"] >= 5 and a["allAborted"], a


def capture(p, name, mark):
    p.screenshot(path=str(smoke.EVIDENCE / ("vk-" + name + "-" + mark + ".png")))


def profile(pw, engine_name, width, height, dpr, mobile, quiet):
    name = f"{engine_name}-{width}x{height}" + ("-still" if quiet else "")
    opts = dict(pw.devices["iPhone 13"]) if mobile else {}
    opts.pop("default_browser_type", None)
    opts.update(viewport={"width":width, "height":height}, screen={"width":width,"height":height},
                has_touch=mobile, is_mobile=mobile, device_scale_factor=dpr,
                reduced_motion="reduce" if quiet else "no-preference")
    return name, opts


def check_profile(pw, base, config):
    engine_name, width, height, dpr, mobile, quiet = config
    name, opts = profile(pw, *config)
    browser = getattr(pw, engine_name).launch()
    ctx = browser.new_context(**opts)
    try:
        p = ctx.new_page()
        p.on("dialog", lambda dialog: dialog.accept())
        issues = smoke.tracking(p)
        new_game(p, base, mobile)
        first = bounds(p)
        assert first["viewport"] == [width, height, dpr], first
        art = "() => [...document.querySelectorAll('.vk-bedroom canvas')].map(c=>c.toDataURL()).join('|')"
        pixels = p.evaluate(art)
        if quiet:
            p.wait_for_timeout(1250)
            assert p.evaluate(art) == pixels
            assert p.locator(".vk-dots").evaluate("e=>getComputedStyle(e).animationName") == "none"
        else:
            p.wait_for_function("old => (" + art + ")()!==old", arg=pixels)
        capture(p, name, "open")
        feed = p.locator(".vk-feed")
        for idx, (start, end) in enumerate([(1,3),(3,6),(6,8),(8,11)]):
            btn = p.get_by_role("button", name="Отправить: "+EXPECTED[start][1], exact=True)
            assert btn.inner_text() == EXPECTED[start][1]
            bounds(p)
            if mobile or idx == 0:
                click(btn, mobile)
            else:
                p.keyboard.press(["", "Enter", "Space", "e"][idx])
            assert p.locator(".vk-status").inner_text() == "Денис печатает..."
            # Repeats while a reply is in flight must not consume the next turn.
            p.keyboard.press("e")
            p.wait_for_function("n=>document.querySelectorAll('.vk-line').length===n", arg=end)
            assert p.locator(".vk-line").all_text_contents() == [v[1] for v in EXPECTED[:end]]
            if idx == 1:
                capture(p, name, "conversation")
        actual = feed.locator(".vk-bubble").evaluate_all("""rows=>rows.map(e=>[
          e.classList.contains('vk-out')?'out':'in', e.querySelector('.vk-line').textContent,e.querySelector('time').dateTime])""")
        assert actual == [list(v) for v in EXPECTED], actual
        assert p.locator(".vk-ending").inner_text() == ENDING
        final = bounds(p)
        assert final["scrolling"] > 0, final
        # Both ends of the private transcript remain reachable; only the log scrolls.
        assert feed.evaluate("e=>{e.scrollTop=0; return e.scrollTop}") == 0
        assert feed.locator(".vk-line").first.evaluate(
            "e=>e.getBoundingClientRect().top>=e.closest('.vk-feed').getBoundingClientRect().top")
        feed.evaluate("e=>{e.scrollTop=e.scrollHeight}")
        capture(p, name, "end")
        p.wait_for_function("()=>auditVK.played.length===11")
        sound = p.evaluate("()=>[...new Set(auditVK.played)].sort()")
        assert "ui_dialogue" in sound and ("ui_type" in sound or "type_click" in sound), sound
        go = p.get_by_role("button", name="Начать 2026 год", exact=True)
        click(go, mobile)
        clean(p)
        p.wait_for_function("()=>auditVK.played.includes('ui_confirm')")
        assert p.evaluate("auditVK.played.length") == 12  # 7 incoming, 4 sends, 1 exit.
        assert p.evaluate("auditVK.calls.filter(k=>k==='ui_type').length") == 4
        fade = p.evaluate("auditVK.fadeMs")
        assert (fade < 300 if quiet else fade >= 175), fade
        assert p.evaluate("Game.snapshot().near") == "chest-1"
        p.reload()
        click(p.get_by_role("button", name="Продолжить прогулку"), mobile)
        smoke.wait_world(p)
        assert p.locator(".vk-scene").count() == 0
        # A visible Skip on open and Escape during pending replies both resolve exactly once.
        for via_keyboard in [False, True]:
            new_game(p, base, mobile)
            if via_keyboard:
                click(p.get_by_role("button", name="Отправить: Привет", exact=True), mobile)
                p.keyboard.press("Escape")
            else:
                click(p.get_by_role("button", name="Пропустить", exact=True), mobile)
            clean(p)
            original = p.evaluate("auditVK.calls.length")
            p.wait_for_timeout(950 if via_keyboard else 100)
            assert p.evaluate("auditVK.calls.length") == original
        # An intro key listener must not steal E from the real map after returning.
        p.keyboard.press("e")
        smoke.wait(p, "()=>Game.snapshot().mode==='chapter'")
        assert not any(issues.values()), issues
        return {"case":name, "messages":len(EXPECTED), "feed_px":round(final["feedH"]),
                "buttons_px":[round(v[1]) for v in final["buttons"]], "fade_ms":round(fade), "sound":sound,
                "skip_and_escape":True, "clean":True, "errors":issues}
    finally:
        ctx.close()
        browser.close()


def world_smoke():
    original = smoke.click
    def click_with_intro(p, id, touch=False):
        original(p, id, touch)
        if id == "start-game":
            click(p.get_by_role("button", name="Пропустить", exact=True), touch)
    smoke.click = click_with_intro
    try:
        smoke.main()
    finally:
        smoke.click = original


def main():
    if "--world-smoke" in sys.argv:
        return world_smoke()
    smoke.EVIDENCE.mkdir(parents=True, exist_ok=True)
    results = []
    with smoke.site() as base, sync_playwright() as pw:
        for case in [("chromium",1920,1080,1,False,False), ("webkit",844,390,3,True,False),
                     ("chromium",844,390,3,True,False), ("webkit",667,375,2,True,True),
                     ("chromium",667,375,2,True,True)]:
            result = check_profile(pw, base, case)
            print("PASS: "+json.dumps(result,ensure_ascii=True), flush=True)
            results.append(result)
    (smoke.EVIDENCE / "vk-intro-results.json").write_text(json.dumps(results,indent=2),encoding="utf-8")


if __name__ == "__main__":
    main()
