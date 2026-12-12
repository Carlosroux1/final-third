"""Exercise daily results, versioned saves and practice in Chromium."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    daily = []
    for width,height in [(390,844),(1366,768)]:
        page = browser.new_page(viewport=dict(width=width,height=height),has_touch=width<600)
        errors = []
        page.on("pageerror",lambda e: errors.append(e))
        page.set_default_timeout(5000)
        page.goto((Path(__file__).resolve().parents[1]/"index.html").as_uri())
        page.click("#daily")
        hit = page.tap if width<600 else page.click
        for mode in ["daily","practice"]:
            names = []
            for i in range(1,7):
                assert page.text_content("#round") == f"Play {i} / 6"
                names.append(page.text_content("#match"))
                hit("#start")
                hit("#shot")
                hit("#driven")
                page.wait_for_selector("#feedback")
                assert page.text_content("#next")==("Results" if i==6 else "Next")
                hit("#next")
            assert len(set(names))==6
            assert page.locator("#results > div").count()==6
            assert page.text_content("#styleName")
            assert page.text_content("#styleDetail")
            if mode=="daily":
                daily.append(names)
                key="ft-guided3-daily-"+page.text_content("#day")
                rows=page.evaluate("key=>JSON.parse(localStorage.getItem(key))",key)
                assert len(rows)==6
                assert page.text_content("#total")==str((sum(r["points"] for r in rows)+3)//6)+"/100"
                page.reload()
                hit("#daily")
                page.wait_for_selector("#finish")
                page.evaluate("key=>localStorage.setItem(key,JSON.stringify(JSON.parse(localStorage.getItem(key)).slice(0,5)))",key)
                page.reload()
                hit("#daily")
                assert page.text_content("#round")=="Play 6 / 6"
                assert page.text_content("#match")==names[-1]
                hit("#home")
                hit("#practice")
            print(width,mode,"passed")
        assert not errors,errors
        page.close()
    assert daily[0]==daily[1]
    browser.close()
