"""Validate focused layout and direct pitch controls at five viewports."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
URL=(Path(__file__).resolve().parents[1]/"index.html").as_uri()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for w,h in [(320,568),(390,844),(430,932),(844,390),(1366,768)]:
        page=browser.new_page(viewport=dict(width=w,height=h),has_touch=True)
        errors=[]
        page.on("pageerror",lambda e:errors.append(e))
        page.set_default_timeout(8000)
        page.goto(URL)
        assert page.is_visible(".quick-controls")
        assert page.is_visible(".hero-pitch")
        assert page.locator("#welcomeTitle").inner_text().replace("\n"," ") == "Read the game."
        assert "required tactic" in page.text_content(".welcome-lead")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
        for mode in ["#daily", "#practice", "#training"]:
            box=page.locator(mode).bounding_box()
            assert box and box["height"]>=44 and box["x"]>=0 and box["x"]+box["width"]<=w+1,(mode,box)
        if h>=568:
            assert page.locator("#training").bounding_box()["y"]+page.locator("#training").bounding_box()["height"]<=h, "Home play modes must fit without scrolling on portrait screens"
        assert page.locator(".help-sections > details").count()==1
        for section in page.locator(".help-sections > details").all():
            assert not section.evaluate("(e)=>e.open")
            section.locator("summary").click()
            assert section.evaluate("(e)=>e.open")
            assert section.locator("summary").bounding_box()["height"]>=44
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
            section.locator("summary").click()
        assert page.locator(".guide-reference dt").all_text_contents()==["Soft pass","Strong pass","Through ball","Lob through","Loft","Cross","Dribble","Driven","Finesse","Chip"]
        assert sum(map(int,page.locator(".score-reference dd").all_text_contents()))==100
        page.click("#practice")
        assert page.is_visible(".preplay-controls")
        assert "Tap a teammate" in page.text_content(".preplay-controls")
        page.tap("#start")
        assert page.is_hidden(".preplay-controls")
        assert page.is_hidden("#choices")
        assert "Players start moving in 3s" in page.text_content("#countdown")
        clock=page.text_content("#clock")
        def bounds(sel):
            r=page.locator(sel).bounding_box()
            assert r and r["width"]>0 and r["height"]>0,sel
            assert r["x"]>=-1 and r["x"]+r["width"]<=w+1,(sel,r)
            assert r["y"]>=-1 and r["y"]+r["height"]<=h+1,(sel,r)
            return r
        bounds("#pitch")
        assert page.locator("#actions > button").count()==3
        for sel in ["#dribble","#passAction","#shot"]:
            assert bounds(sel)["height"]>=44
        deck=bounds(".action-deck")
        page.wait_for_timeout(350)
        assert page.text_content("#clock")==clock
        page.tap("#passAction")
        assert page.is_hidden("#actions") and page.is_hidden("#passTypes")
        assert page.is_visible("#back")
        num=page.evaluate("document.querySelector('#choices button:enabled').receiver")
        p=bounds(f'circle[data-target="{num}"]')
        page.touchscreen.tap(p["x"]+p["width"]/2,p["y"]+p["height"]/2)
        assert "Pass to No." in page.text_content("#hint")
        for sel in ["#pass","#strong","#through","#lob","#loft","#back"]:
            assert bounds(sel)["height"]>=44
            assert page.locator(sel).evaluate("(e)=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}")
        assert bounds(".action-deck")==deck
        page.wait_for_timeout(700)
        assert page.text_content("#clock")==clock
        page.tap("#back")
        page.tap("#players")
        assert page.is_visible("#playerPanel")
        page.wait_for_timeout(500)
        assert page.text_content("#clock")==clock
        page.tap("#closePlayers")
        page.tap("#shot")
        assert page.is_hidden("#actions") and page.is_hidden("#aerial")
        assert page.is_visible("#shotTypes")
        shot_clock=page.text_content("#clock")
        page.wait_for_timeout(600)
        assert page.text_content("#clock")==shot_clock
        for sel in ["#driven","#finesse","#chip","#shotBack"]:
            assert bounds(sel)["height"]>=44
            assert page.locator(sel).evaluate("(e)=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}")
        assert bounds(".action-deck")==deck
        page.tap("#shotBack")
        assert page.is_hidden("#shotTypes") and page.is_visible("#shot")
        page.tap("#restartPlay")
        assert page.is_visible("#start")
        assert page.text_content("#clock")=="35.0s"
        assert not errors,errors
        print(w,h,"focused controls passed")
        page.close()
    browser.close()
