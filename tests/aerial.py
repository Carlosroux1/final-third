"""Check both aerial passes on the rotated pitch, plus aim and empty space."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    for width,height in [(390,844),(1366,768)]:
        page=browser.new_page(viewport=dict(width=width,height=height),has_touch=True)
        page.set_default_timeout(5000)
        errors=[]
        page.on('pageerror',lambda error:errors.append(error))
        page.add_init_script("""Object.defineProperty(window,'FTPossession',{
          set(e){
            const kick=e.kick;
            e.kick=(...args)=>{
              const r=kick(...args);
              window.executed=[args[1],args[2],args[4],r.outcome];
              return r;
            };
            window.engine=e;
          },get(){return window.engine}
        })""")
        page.goto((Path(__file__).resolve().parents[1]/'index.html').as_uri())
        page.click("#daily")
        for selector,kind in [('lob','lobThrough'),('loft','loft'),('goal','driven')]:
            page.tap('#start')
            box=page.locator('#pitch').bounding_box()
            x,y,w,h=[box[k] for k in ('x','y','width','height')]
            page.touchscreen.tap(x+7,y+8)
            assert not page.is_visible('#aerial')
            if selector=='goal':
                page.touchscreen.tap(x+w*.48,y+h*.047)
                page.tap('#driven')
                page.wait_for_selector('#feedback')
                target,_,aim,_=page.evaluate('executed')
                assert target=='goal' and abs(aim-177.4)<2
            else:
                r=page.locator('circle[data-target="9"]').bounding_box()
                page.touchscreen.tap(r['x']+r['width']/2,r['y']+r['height']/2)
                assert 'No. 9' in page.text_content('#hint')
                page.tap('#'+selector)
                page.wait_for_function("document.querySelector('#chain').textContent.startsWith('1') || !document.querySelector('#feedback').classList.contains('hide')")
                assert page.evaluate('executed')[:2]==[9,kind]
                if page.is_visible('#shot') and page.is_enabled('#shot'):
                    page.tap('#shot')
                    page.tap('#driven')
                page.wait_for_selector('#feedback')
            if page.is_enabled('#next'):
                page.tap('#next')
            else:
                page.tap('#replay')
        assert not errors,errors
        print(width,'lob through, loft, empty space and top goal passed')
        page.close()
    browser.close()
