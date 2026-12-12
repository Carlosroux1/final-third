"""Run against a local checkout using Playwright and Chromium."""
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    for w,h in [(390,844),(1366,768)]:
        page=browser.new_page(viewport=dict(width=w,height=h),has_touch=w<600)
        errors=[]
        page.set_default_timeout(4000)
        page.on("pageerror",lambda error:errors.append(error))
        from pathlib import Path
        page.goto((Path(__file__).resolve().parents[1]/'index.html').as_uri())
        def hit(selector):
            item=page.locator(selector).first
            item.tap() if w<600 else item.click()
        hit('#start')
        hit('#through')
        assert page.locator('#through').get_attribute('aria-pressed')=='true'
        hit('#choices button')
        page.wait_for_function("document.querySelector('#chain').textContent.startsWith('1')",timeout=3500)
        print(w,page.locator('#pitch').bounding_box(),page.locator('#shot').bounding_box())
        hit('#shot')
        page.wait_for_selector('#feedback',timeout=3000)
        hit('#replay')
        page.wait_for_selector('#next:enabled',timeout=7000)
        hit('#next')
        assert page.locator('#round').inner_text().lower()=='play 2 / 5'
        assert page.evaluate('document.body.scrollWidth<=innerWidth')
        assert not errors,errors
        page.close()
    browser.close()
