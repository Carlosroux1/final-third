"""Run against a local checkout using Playwright and Chromium."""
from playwright.sync_api import sync_playwright
import os
from pathlib import Path
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    for w,h in [(390,844),(1366,768)]:
        page=browser.new_page(viewport=dict(width=w,height=h),has_touch=w<600)
        errors=[]
        page.set_default_timeout(4000)
        page.on("pageerror",lambda error:errors.append(error))
        page.goto((Path(__file__).resolve().parents[1]/'index.html').as_uri())
        def hit(selector):
            item=page.locator(selector).first
            item.tap() if w<600 else item.click()
        page.evaluate('window.fieldNode=document.querySelector("#pitch rect")')
        hit('#start')
        hit('#skill')
        assert page.is_disabled('#skill')
        page.wait_for_function("document.querySelector('#skill').textContent==='Recovering'")
        hit('#choices button:enabled')
        assert page.is_visible('#through')
        tight=page.text_content('#throughLabel')=='Tight lane'
        hit('#through')
        if tight:
            page.wait_for_selector('#feedback')
            assert page.text_content('#verdict') in ['Intercepted','Offside','Pass misplaced']
        else:
            page.wait_for_function("document.querySelector('#chain').textContent.startsWith('1')",timeout=3500)
        print(w,page.locator('#pitch').bounding_box(),page.locator('#shot').bounding_box())
        if not tight: hit('#shot')
        page.wait_for_selector('#feedback',timeout=3000)
        assert "Best chance" in page.text_content("#timing")
        page.evaluate('''()=>{
          window.samples=[];
          const node=document.querySelector('#world').lastElementChild;
          window.finalXY=[node.cx.baseVal.value,node.cy.baseVal.value];
          function sample(t){
            samples.push([t,node.cx.baseVal.value,node.cy.baseVal.value]);
            if(document.querySelector('#next').disabled)requestAnimationFrame(sample)
          }
          document.querySelector('#replay').addEventListener('click',()=>requestAnimationFrame(sample))
        }''')
        hit('#replay')
        page.wait_for_selector('#next:enabled',timeout=7000)
        page.wait_for_function('samples.length>1 && samples[samples.length-1][1]===finalXY[0] && samples[samples.length-1][2]===finalXY[1]')
        samples=page.evaluate('samples')
        moved=sum(a[1:]!=b[1:] for a,b in zip(samples,samples[1:]))
        print('Replay movement',moved,'of',len(samples),'frames')
        assert moved>len(samples)*.75
        hit('#next')
        assert page.locator('#round').inner_text().lower()=='play 2 / 6'
        assert page.evaluate('document.body.scrollWidth<=innerWidth')
        hit('#start')
        assert page.evaluate('window.fieldNode===document.querySelector("#pitch rect")')
        x,y,num=page.evaluate("""()=>{
          const num=document.querySelector('#choices button').receiver;
          const circle=document.querySelector('circle[data-target="'+num+'"]');
          const rect=circle.getBoundingClientRect();
          return [rect.left+rect.width/2,rect.top+rect.height/2,num];
        }""")
        assert 0<x<w and 0<y<h
        if w<600:
            page.touchscreen.tap(x,y)
        else:
            page.mouse.click(x,y)
        assert str(num) in page.text_content('#hint')
        hit('#loft' if page.text_content('#passLabel')=='Tight lane' else '#pass')
        page.wait_for_function("document.querySelector('#chain').textContent.startsWith('1')")
        assert page.locator('#sequence').text_content().endswith(str(num))
        assert not errors,errors
        page.close()
    browser.close()
