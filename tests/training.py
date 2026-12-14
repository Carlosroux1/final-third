"""Play the optional training exercise without touching the saved daily session."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
URL=(Path(__file__).resolve().parents[1]/"index.html").as_uri()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    page=browser.new_page(viewport={"width":390,"height":844},has_touch=True)
    errors=[]
    page.on("pageerror",lambda e:errors.append(e))
    page.goto(URL)
    page.tap("#daily")
    page.tap("#start")
    page.tap("#shot")
    page.tap("#driven")
    page.wait_for_selector("#feedback")
    before=page.evaluate("JSON.stringify(localStorage)")
    page.tap("#home")
    page.tap("#training")
    page.tap("#start")
    assert page.text_content("#clock")=="Untimed"
    assert page.is_disabled("#shot")
    page.wait_for_timeout(900)
    geometry="()=>Array.from(document.querySelectorAll('circle[data-target]'),p=>[p.getAttribute('cx'),p.getAttribute('cy')])"
    positions=page.evaluate(geometry)
    page.wait_for_timeout(1500)
    assert page.evaluate(geometry)==positions
    num=page.evaluate("document.querySelector('#choices button:enabled').receiver")
    suggested=page.evaluate("document.querySelector('#choices button:enabled small').textContent")
    p=page.locator(f'circle[data-target="{num}"]').bounding_box()
    page.touchscreen.tap(p['x']+p['width']/2,p['y']+p['height']/2)
    if page.text_content("#passLabel")=="Tight lane":
        page.tap("#loft")
    else:
        page.tap("#pass")
    page.wait_for_function("!document.querySelector('#shot').disabled")
    page.tap("#shot")
    page.tap("#finesse")
    page.wait_for_selector("#feedback")
    assert page.text_content("#verdict") in {"Goal scored","Saved","Shot wide","Intercepted","Tackled","Keeper claimed","Time expired","Offside","Pass misplaced","Out of play","Shot blocked"}
    assert page.is_hidden(".review-score")
    assert page.is_hidden("#attemptIQ")
    assert page.text_content("#missionProgress")=="Unscored practice"
    assert page.evaluate("JSON.stringify(localStorage)")==before
    page.tap("#next")
    assert page.text_content("#round")=="Play 2 / 6"
    assert page.evaluate("JSON.stringify(localStorage)")==before
    assert not errors,errors
    browser.close()
