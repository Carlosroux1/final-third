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
        # Inject a passed mission result for session persistence tests only.
        # Real tactical route viability is covered separately, not by this fixture.
        def passed_fixture(mixed=False):
            page.evaluate("""mixed => {
              const E=FTPossession,G=FTGrading, kick=E.kick, obj=G.objective, breakdown=E.breakdown;
              let attempt=0;
              E.kick=(s,id,...rest)=>{const r=kick(s,id,...rest);if(id==='goal')r.state.terminal=mixed&&++attempt===2?'Saved':'Goal!';return r};
              G.objective=s=>s.terminal==='Goal!'?{done:true,patternDone:true,goal:true,setup:true,points:40,label:'Mission achieved'}:obj(s);
              E.breakdown=s=>{const b=breakdown(s);if(s.terminal==='Goal!'){b.total+=40-b.execution;b.execution=40}return b};
            }""",mixed)
        assert page.text_content("#dailyLabel")=="Daily challenge"
        assert page.text_content("#dailySubtitle")=="Six attacks · One attempt each"
        passed_fixture(mixed=True)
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
                if mode=="daily":
                    assert page.is_hidden("#replay") and page.is_hidden("#quickRetry")
                hit("#next")
            assert len(set(names))==6
            assert page.locator("#results > div").count()==6
            assert page.is_visible("#iqBars")
            assert page.locator("#iqBars .grade-row").count()==4
            assert page.locator("#masteryBars .grade-row").count()==6
            assert not page.locator("#resultsDetail").evaluate("(e)=>e.open")
            iq_rows=page.locator("#iqBars strong").all_text_contents()
            assert sum(int(x.split("/")[0]) for x in iq_rows)==int(page.text_content("#total").split("/")[0])
            assert sum(int(x.split("/")[1]) for x in iq_rows)==100
            hit("#resultsDetail summary")
            assert page.is_visible("#masteryBars")
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
            mastery_rows=page.locator("#masteryBars strong").all_text_contents()
            assert sum(int(x.split("/")[1]) for x in mastery_rows)==100
            assert sum(int(x.split("/")[0]) for x in mastery_rows)==int(page.text_content("#masteryTotal").split("/")[0])
            hit("#resultsDetail summary")
            assert page.text_content("#styleName")
            assert page.text_content("#styleDetail")
            if mode=="daily":
                daily.append(names)
                key="ft-single-attempt-daily-"+page.text_content("#day")
                rows=page.evaluate("key=>JSON.parse(localStorage.getItem(key))",key)
                assert len(rows)==6
                baseline=[row["assessment"] for row in rows]
                assert len(baseline)==6 and all(r["status"]=="complete" for r in baseline)
                assert page.text_content("#total")==str((sum(r["score"] for r in baseline)+3)//6)+"/100"
                assert "5/6 missions passed" in page.text_content("#masteryTotal")
                assert rows[1]["outcome"]=="Saved" and not rows[1]["passed"]
                assert rows[1]["assessment"]["status"]=="complete"
                final_iq=page.text_content("#total")
                page.reload()
                assert page.text_content("#dailyLabel")=="Daily results"
                assert page.text_content("#dailySubtitle")==f"Football IQ: {final_iq} · 6 completed"
                hit("#daily")
                page.wait_for_selector("#finish")
                page.evaluate("key=>localStorage.setItem(key,JSON.stringify(JSON.parse(localStorage.getItem(key)).slice(0,5)))",key)
                page.reload()
                assert page.text_content("#dailyLabel")=="Resume daily challenge"
                assert page.text_content("#dailySubtitle")=="5 of 6 attacks completed"
                hit("#daily")
                assert page.text_content("#round")=="Play 6 / 6"
                assert page.text_content("#match")==names[-1]
                assert page.is_hidden("#restartPlay")
                hit("#start")
                page.reload()
                assert page.text_content("#dailyLabel")=="Daily results"
                hit("#daily")
                assert "4/6 missions passed" in page.text_content("#masteryTotal")
                locked=page.evaluate("key=>JSON.parse(localStorage.getItem(key))",key)
                assert locked[-1]["outcome"]=="Abandoned" and locked[-1]["assessment"]["score"]==0
                assert page.text_content("#again")=="Free play"
                hit("#home")
                assert page.text_content("#dailyLabel")=="Daily results"
                passed_fixture()
                hit("#practice")
            print(width,mode,"passed")
        assert not errors,errors
        page.close()
    assert daily[0]==daily[1]
    browser.close()
