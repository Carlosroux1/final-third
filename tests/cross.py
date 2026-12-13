"""Start from a real wide reception and play a cross via the phone controls."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width,height in [(320,568),(390,844),(844,390)]:
        page=browser.new_page(viewport=dict(width=width,height=height),has_touch=True)
        page.set_default_timeout(4000)
        errors=[]
        page.on("pageerror",lambda e: errors.append(e))
        page.add_init_script("""Object.defineProperty(window,'FTPossession',{
          set(e){
            const init=e.init;
            e.init=()=>{
              const s=init(3,false);
              return e.kick(s,11,e.passChoice(s,11).type).state;
            };
            const kick=e.kick;
            e.kick=(...args)=>{
              const r=kick(...args);
              if(args[2]==='cross') window.delivery=[args[1],r.outcome];
              return r;
            };
            window.engine=e;
          },get(){return window.engine}
        })""")
        page.goto((Path(__file__).resolve().parents[1]/'index.html').as_uri())
        page.click("#daily")
        page.tap('#start')
        def target(num):
            box=page.locator(f'circle[data-target="{num}"]').bounding_box()
            page.touchscreen.tap(box['x']+box['width']/2,box['y']+box['height']/2)
        target(9)
        assert page.is_visible('#cross')
        target(4)
        assert not page.is_visible('#cross')
        target(9)
        for selector in ['#pass','#through','#cross','#morePasses','#back']:
            b=page.locator(selector).bounding_box()
            assert b['width']>=70 and b['height']>=44 and b['y']+b['height']<=height
        page.tap('#cross')
        page.wait_for_function("window.delivery && (document.querySelector('#chain').textContent.startsWith('2') || !document.querySelector('#feedback').classList.contains('hide'))")
        result=page.evaluate("window.delivery")
        print(width,result)
        assert result[0]==9 and not errors,errors
        page.close()
    browser.close()
