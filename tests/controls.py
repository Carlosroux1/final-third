"""Exercise the touch controls and simulate a changing pass ranking."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for w,h in [(320,568),(390,844),(430,932),(844,390),(1366,768)]:
        page=browser.new_page(viewport=dict(width=w,height=h),has_touch=True)
        errors=[]
        page.on("pageerror",lambda err: errors.append(err))
        page.set_default_timeout(4500)
        # Force repeated rank reversals, then close one target for several checks.
        page.add_init_script("""Object.defineProperty(window,'FTPossession',{
          set(engine){
            const options=engine.options;
            let checks=0;
            engine.options=(s,mode)=>{
              const all=options(s,mode,Infinity);
              if(!window.ids) window.ids=all.slice(0,3).map(o=>o.id);
              const fixed=ids.map(id=>({id,type:mode,room:22}));
              if(++checks%2===0)fixed.reverse();
              if(window.closeOne)fixed.splice(fixed.findIndex(o=>o.id===ids[0]),1);
              const spare=all.find(o=>!ids.includes(o.id));
              if(spare)fixed.push(spare);
              return fixed
            };
            window.engine=engine;
          },get(){return window.engine}
        })""")
        page.goto((Path(__file__).resolve().parents[1]/"index.html").as_uri())
        page.tap("#start")
        def layout():
            return page.evaluate("""()=>Array.from(document.querySelectorAll(
              '#choices button,#skill,#shot')).map(b=>{
                const r=b.getBoundingClientRect();
                return [r.x,r.y,r.width,r.height]
              })""")
        def ids():
            return page.evaluate("()=>Array.from(document.querySelectorAll('#choices button'), b=>b.receiver)")
        initial=layout()
        pitch=page.locator("#pitch").bounding_box()
        assert abs(pitch['width']/pitch['height']-380/326)<.01
        print(w,h,'pitch',pitch,'first/last',initial[0],initial[-1])
        assert len(initial)==5 and all(x>=0 and y>=0 and x+width<=w+1 and y+height<=h+1 and height>=52 for x,y,width,height in initial)
        assert pitch['y']>=-1 and pitch['y']+pitch['height']<=h+1
        if h>w:
            assert pitch['y']+pitch['height']<=page.locator('.control-side').bounding_box()['y']
            assert initial[-1][1]+initial[-1][3]>=h-36
        original=ids()
        page.wait_for_timeout(540)
        assert ids()==original
        page.tap('#choices button:first-child')
        clock=page.text_content('#clock')
        page.wait_for_timeout(600)
        assert page.text_content('#clock')==clock
        for selector in ['#pass','#through','#back','#lob','#loft']:
            rect=page.locator(selector).bounding_box()
            assert rect['height']>=52 and rect['y']+rect['height']<=h
        page.tap('#back')
        assert ids()==original and layout()==initial
        page.evaluate('window.closeOne=true')
        page.wait_for_selector('#choices button:first-child:disabled')
        page.wait_for_timeout(650)
        assert ids()==original and layout()==initial
        page.evaluate('window.closeOne=false')
        page.wait_for_selector('#choices button:first-child:enabled')
        assert ids()==original and layout()==initial
        assert not errors,errors
        page.close()
    browser.close()
