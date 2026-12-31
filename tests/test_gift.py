"""Exercise the actual gift flow from the title through chat, diary and letter."""
from http.server import ThreadingHTTPServer

from playwright.sync_api import sync_playwright, expect
from playtest_smoke import site


def run(pw, url, mobile):
    opts = dict(pw.devices["iPhone 13"]) if mobile else {}
    opts.pop("default_browser_type", None)
    if mobile:
        opts.update(viewport={"width": 844, "height": 390}, screen={"width": 844, "height": 390})
    with (pw.webkit if mobile else pw.chromium).launch() as browser:
        p = browser.new_page(reduced_motion="reduce", **opts)
        p.set_default_timeout(9000)
        if mobile:
            p.add_init_script('Object.defineProperty(navigator, "standalone", {value:true})')
        errors = []
        p.on("pageerror", lambda e: errors.append(str(e)))
        p.goto(url, wait_until="domcontentloaded")
        p.wait_for_function("window.__mdBootReady")
        expect(p.locator("#title-subtitle")).to_contain_text("Денису от Даши")
        p.click("#btn-start")
        expect(p.locator(".vk-name-text")).to_have_text("Даша")
        transcript = p.evaluate("""() => {
          const vk = LOVE_DATA.vkIntro;
          return [...vk.initialMessages, ...vk.turns.flatMap(t => [
            {from:"dasha",text:t.send,time:t.sendTime},
            ...t.replies.map(r=>({...r,from:"denis"}))])].map(m=>[m.text,m.time,m.from==="denis"]);
        }""")
        for text, _, outgoing in transcript[2:]:
            if outgoing:
                expect(p.locator(".vk-send-text")).to_have_text(text)
                p.click(".vk-send")
        expect(p.locator(".vk-final")).to_be_visible()
        assert p.locator(".vk-bubble").evaluate_all("""rows=>rows.map(r=>[
            r.querySelector('.vk-line').textContent,r.querySelector('time').dateTime,
            r.classList.contains('vk-out')])""") == transcript
        expect(p.locator(".vk-quote b")).to_have_text("Денис")
        p.click(".vk-send")
        p.wait_for_function("__mdState().dialogueOpen()")
        def line():
            return p.evaluate("[__mdState().dialogueSpeaker().toLowerCase(),__mdState().dialogueText()]")
        def advance():
            old = line()
            for _ in range(2):
                p.click("#rpg-dialogue")
                if line() != old:
                    return
            raise AssertionError(old)
        assert line()[0] == "даша" and "Денис" in line()[1], line()
        advance()
        assert line()[0] == "денис", line()
        advance()
        assert line()[0] == "даша" and "подарок" in line()[1], line()
        advance()
        advance()
        p.evaluate("()=>{const {x,y}=TrailWorld.DIARY_POS; __mdState().teleport(x,y)}")
        p.wait_for_function("__mdState().near==='story-diary'")
        p.wait_for_timeout(600)  # Dialogue key release guard.
        if mobile:
            p.tap("#btn-map-action")
        else:
            p.keyboard.press("e")
        p.wait_for_function("__mdState().diaryFound")
        p.wait_for_function("__mdState().dialogueOpen()")
        assert line()[0] == "денис" and "Даш" in line()[1], line()
        advance()
        advance()
        assert line()[0] == "даша" and "моё письмо" in line()[1], line()
        p.goto(url + "?screen=finale", wait_until="domcontentloaded")
        p.wait_for_function("window.__mdBootReady")
        expect(p.locator("#btn-open-letter")).to_contain_text("Письмо от Даши")
        p.click("#btn-open-letter")
        body = p.locator("#letter-body")
        expect(body).to_be_visible()
        assert body.inner_text().startswith("Денис,") and body.inner_text().endswith("Твоя Даша")
        assert not errors, errors
        print("PASS gift", "WebKit" if mobile else "Chromium", flush=True)


if __name__ == "__main__":
    ThreadingHTTPServer.request_queue_size = 128
    with site() as url, sync_playwright() as pw:
        for mobile in (False, True):
            run(pw, url, mobile)
