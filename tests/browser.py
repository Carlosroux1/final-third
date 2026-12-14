"""Direct pitch selection, passage, review, and retry."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
URL=(Path(__file__).resolve().parents[1]/"index.html").as_uri()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for w,h in [(390,844),(1366,768)]:
        page=browser.new_page(viewport=dict(width=w,height=h),has_touch=True)
        errors=[]
        page.on("pageerror",lambda e:errors.append(e))
        page.set_default_timeout(8000)
        page.goto(URL)
        page.click("#practice")
        page.evaluate('window.fieldNode=document.querySelector("#pitch rect")')
        original=page.text_content("#match")
        page.tap("#start")
        num=page.evaluate("document.querySelector('#choices button:enabled').receiver")
        p=page.locator(f'circle[data-target="{num}"]').bounding_box()
        page.touchscreen.tap(p["x"]+p["width"]/2,p["y"]+p["height"]/2)
        assert "Pass to No." in page.text_content("#hint")
        if page.text_content("#passLabel")=="Tight lane":
            page.tap("#loft")
        else:
            page.tap("#pass")
        page.wait_for_function("document.querySelector('#chain').textContent.startsWith('1') || !document.querySelector('#feedback').classList.contains('hide')")
        if page.is_hidden("#feedback"):
            page.tap("#shot")
            page.tap("#driven")
        page.wait_for_selector("#feedback")
        assert page.locator("#gradeBars > div").count()==6
        assert "Mission" in page.text_content("#timing")
        page.tap("#replay")
        assert page.text_content("#match")==original
        assert page.text_content("#clock")=="35.0s"
        page.tap("#start")
        page.tap("#shot")
        page.tap("#driven")
        page.wait_for_selector("#feedback")
        assert page.is_disabled("#next"), "Free play requires the tactical objective before advancing"
        assert page.is_visible("#quickRetry")
        first=page.text_content("#attemptIQ")
        page.tap("#quickRetry")
        assert page.text_content("#round")=="Play 1 / 6"
        assert page.is_visible("#clock")
        assert "Players start moving" in page.text_content("#countdown")
        assert page.evaluate('window.fieldNode===document.querySelector("#pitch rect")')
        assert not errors,errors
        print(w,h,"direct play and review passed")
        page.close()
    browser.close()
