"""Browser checks for editor drafts, game previews and publishing."""
import json
from http.server import ThreadingHTTPServer

from playwright.sync_api import sync_playwright, expect
from playtest_smoke import site


def check(pw, url, mobile):
    browser = (pw.webkit if mobile else pw.chromium).launch()
    ctx = browser.new_context(**(pw.devices["iPhone 13"] if mobile else {}))
    errors = []
    ctx.on("page", lambda page: page.on("pageerror", lambda e: errors.append(str(e))))
    p = ctx.new_page()
    p.on("dialog", lambda dialog: dialog.accept())
    p.goto(url + "admin/")
    expect(p.locator("#manage")).to_be_enabled()
    assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")

    def edit(group, text):
        p.locator(f'[data-group="{group}"]').click()
        if mobile:
            p.locator("#results button").first.tap()
        p.fill("#text", text)
        expect(p.locator("#state")).to_have_text("Сохранено в браузере")
        assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")

    def preview(selector, text):
        with p.expect_popup() as popup:
            p.click("#preview")
        g = popup.value
        g.wait_for_function("window.__mdBootReady")
        expect(g.locator(selector)).to_contain_text(text)
        assert not g.evaluate("document.body.classList.contains('ios-install-required')")
        g.close()
        if mobile:
            p.tap("#back")

    edit("letter", "Письмо\nВторая строка")
    preview("#letter-body", "Вторая строка")
    if mobile:
        p.set_viewport_size({"width": 844, "height": 390})
        edit("dialog", "Тест на телефоне")
        preview("#rpg-dialogue", "Тест на телефоне")
        assert not errors, errors
        browser.close()
        print("PASS WebKit phone, portrait and landscape", flush=True)
        return
    for group, selector in [("dialog", "#rpg-dialogue"), ("memory", "#mem-caption"), ("vk", ".vk-name-text")]:
        edit(group, "Проверка " + group)
        preview(selector, "Проверка " + group)
    edit("menu", "Поехали")
    p.reload()
    p.fill("#search", "поехали")
    expect(p.locator("#text")).to_have_value("Поехали")
    p.fill("#text", "")
    expect(p.locator("#preview")).to_be_disabled()
    p.fill("#text", "Поехали")
    game = ctx.new_page()
    game.goto(url)
    game.wait_for_function("window.__mdBootReady")
    expect(game.locator("#btn-start-label")).to_have_text("Начать")
    p.check("#local")
    game.reload()
    game.wait_for_function("window.__mdBootReady")
    expect(game.locator("#btn-start-label")).to_have_text("Поехали")
    p.uncheck("#local")
    p.click("#manage")
    with p.expect_download() as download:
        p.click("#download")
    file = download.value.path()
    doc = json.loads(file.read_text(encoding="utf-8"))
    assert len(doc["values"]) == 5 and doc["values"]["copy.Начать"] == "Поехали"
    p.click("#discard")
    expect(p.locator("#count-changed")).to_have_text("0")
    p.click("#manage")
    p.set_input_files("#file", {"name":"bad.json","mimeType":"application/json",
                               "buffer":b'{"version":1,"values":{"bad":1}}'})
    expect(p.locator("#notice")).to_contain_text("Импорт отменён")
    p.set_input_files("#file", file)
    expect(p.locator("#count-changed")).to_have_text("5")
    p.click("#reset")
    expect(p.locator("#count-changed")).to_have_text("4")
    game.route("**/content-overrides.json", lambda route: route.fulfill(json=doc))
    game.reload()
    game.wait_for_function("window.__mdBootReady")
    expect(game.locator("#btn-start-label")).to_have_text("Поехали")
    assert game.evaluate("LOVE_DATA.meta.finaleLetter") == "Письмо\nВторая строка"
    assert not errors, errors
    browser.close()
    print("PASS Chromium previews, draft isolation, import/export, published game", flush=True)


if __name__ == "__main__":
    ThreadingHTTPServer.request_queue_size = 128
    with site() as url, sync_playwright() as pw:
        for mobile in (False, True):
            check(pw, url, mobile)
