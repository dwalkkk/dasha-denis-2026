"""Walk to each facade using normal keyboard input, enter and return through its exit."""
from playwright.sync_api import sync_playwright
from playtest_smoke import site


def visit_buildings(page, base):
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.set_default_timeout(7000)
    page.goto(base + "?screen=map", wait_until="domcontentloaded")
    page.wait_for_function("window.__mdBootReady")

    def dismiss():
        for _ in range(10):
            if not page.evaluate("__mdState().dialogueActive()"):
                return
            page.keyboard.press("Space")
            page.wait_for_timeout(200)
        raise AssertionError(page.evaluate("__mdState().dialogueText()"))

    page.wait_for_timeout(950)
    dismiss()
    buildings = page.evaluate("TrailWorld.spots.filter(s=>s.kind==='building')")
    assert len(buildings) == 7
    for b in buildings:
        x, y = b["doorX"], b["doorY"]
        assert abs(b["x"] - x) <= 12 and 8 <= y - b["y"] <= 16
        # Only skip the cross-city journey. Approach the door from the old trigger area.
        page.evaluate("([x,y])=>__mdState().teleport(x,y)", [x, y + 88])
        page.wait_for_timeout(200)
        assert page.evaluate("__mdState().near") != b["id"]
        page.keyboard.down("ArrowUp")
        try:
            page.wait_for_function("id=>__mdState().near===id", arg=b["id"])
            page.wait_for_function("y=>__mdState().py<=y+4", arg=y)
        finally:
            page.keyboard.up("ArrowUp")
        assert page.evaluate("__mdState().near") == b["id"]
        page.keyboard.press("e")
        for _ in range(40):
            page.wait_for_timeout(160)
            if page.evaluate("__mdState().interior"):
                break
            if page.evaluate("__mdState().dialogueActive()"):
                page.keyboard.press("Space")
        assert page.evaluate("__mdState().interior") == b["landmark"]
        page.wait_for_timeout(600)
        dismiss()
        page.wait_for_timeout(500)
        arrow = "ArrowUp" if b["landmark"] == "tsum_ddx" else "ArrowDown"
        page.keyboard.down(arrow)
        page.wait_for_timeout(330)
        page.keyboard.up(arrow)
        page.wait_for_function("__mdState().near?.endsWith('_exit')")
        page.keyboard.press("e")
        page.wait_for_function("!__mdState().interior")
        page.wait_for_timeout(1100)
        assert page.evaluate("([x,y])=>Math.hypot(__mdState().px-x,__mdState().py-y)<32", [x,y])
        assert page.locator("#btn-emote").is_visible()
        assert not errors, errors
        print("PASS", b["landmark"], flush=True)


if __name__ == "__main__":
    with site() as url, sync_playwright() as pw:
        browser = pw.chromium.launch()
        visit_buildings(browser.new_page(viewport={"width":1060,"height":620}), url)
        browser.close()
