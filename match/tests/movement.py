"""Live quick-play checks. CHROMIUM=/path/to/chromium python3 -B tests/movement.py."""
import os
import re

from playwright.sync_api import expect, sync_playwright

from browser import PREFIX, click, option, saved, serve


RUNNING = '#match[data-running="true"]'
TARGET = '#markers button.pass-target:not([hidden])'


def kickoff(p, url):
    p.goto(url)
    p.evaluate("document.fonts.ready")
    assert not p.evaluate('matchMedia("(prefers-reduced-motion: reduce)").matches')
    p.locator("#kick").tap()
    p.locator(RUNNING).wait_for(timeout=1500)
    expect(p.locator("#clock")).to_have_text("30s")
    return saved(p)


def untouched(p, opening):
    game = saved(p)
    assert len(game["frames"]) == 1 and not game["results"]
    assert game["fixtures"] == opening["fixtures"] and game["round"] == 0
    frame = game["frames"][0]
    assert frame["turn"] == 0 and frame["clock"] == 30 and frame["fx"] is None
    expect(p.locator("#clock")).to_have_text("30s")
    expect(p.locator("#count")).to_have_text("Attack 1/6")


def moving_target(p):
    # Compare the same receiver across animation frames, independent of DOM replacement.
    # Returning the current hit point avoids Playwright waiting for a moving tag to settle.
    return p.evaluate("""({running, target}) => new Promise((resolve, reject) => {
        const start = performance.now(), seen = new Map();
        function sample() {
            if (performance.now() - start > 1500)
                return reject(Error("No pass target moved during the first 1.5 seconds"));
            if (document.querySelector(running)) {
                for (const btn of document.querySelectorAll(target)) {
                    const i = Number(btn.dataset.index), rect = btn.getBoundingClientRect();
                    const x = rect.left + rect.width/2, y = rect.top + rect.height/2;
                    const prev = seen.get(i);
                    if (!prev) seen.set(i,{x,y});
                    if (!prev || Math.hypot(x-prev.x,y-prev.y) < 3) continue;
                    if (document.elementFromPoint(x,y)?.closest("button") !== btn) continue;
                    return resolve({i,x,y,name:btn.getAttribute("aria-label")});
                }
            }
            requestAnimationFrame(sample);
        }
        sample();
    })""", {"running": RUNNING, "target": TARGET})


def live_pass(p, url):
    opening = kickoff(p,url)
    untouched(p,opening)
    move = moving_target(p)
    assert move["name"].startswith("Pass to ")
    # A real touch on the pitch must keep the target that was under the finger.
    p.touchscreen.tap(move["x"],move["y"])
    p.wait_for_function("""k => JSON.parse(localStorage.getItem(k)).frames.length > 1""",
                        arg=PREFIX+"fixture")
    game = saved(p)
    assert len(game["frames"]) == 2
    frame = game["frames"][-1]
    action = frame["fx"]["action"]
    assert action["type"] == "pass" and action["i"] == move["i"], (action, move)
    release = frame["fx"]["runIn"]
    assert 0 < release["t"] < 1, "Pass was not released during the live run"
    runner = release["runner"]
    start = opening["frames"][0]["p"][runner]
    end = release["release"][runner]
    assert (start["x"], start["y"]) != (end["x"], end["y"]), "Saved release used the original shape"
    assert frame["turn"] == 1 and frame["clock"] < 30
    assert frame["done"] or frame["owner"] == move["i"]
    expect(p.locator("#clock")).to_have_text(str(frame["clock"])+"s")
    p.reload()
    click(p,"Resume match","#front")
    restored = saved(p)
    assert restored["frames"][-1]["fx"]["action"] == action and len(restored["frames"]) == 2
    expect(p.locator("#clock")).to_have_text(str(frame["clock"])+"s")
    print("PASS live run, real touch on",move["name"],"and saved pass on resume")


def pause_and_rotate(p,url):
    opening = kickoff(p,url)
    moving_target(p)
    p.locator("#menu").tap()
    expect(p.locator("#dialogName")).to_have_text("Match menu")
    # Allow an in-flight paint to finish, then sample the frozen pitch behind the menu.
    p.evaluate("() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))")
    markers = p.locator(TARGET)
    def positions():
        return markers.evaluate_all("""tags => tags.map(t=>{
            const r=t.getBoundingClientRect();return [t.dataset.index,r.x,r.y]
        })""")
    frozen = positions()
    assert frozen
    p.wait_for_timeout(400)
    assert positions() == frozen, "The menu did not pause the runners"
    untouched(p,opening)
    click(p,"Resume","#dialogBody")
    moving_target(p)
    untouched(p,opening)
    for width,height,goal in [(844,390,"on the right"),(390,844,"at the top")]:
        p.set_viewport_size({"width":width,"height":height})
        expect(p.locator("#pitch")).to_have_attribute("aria-label",re.compile(goal+"$"))
        expect(markers.first).to_be_visible()
        untouched(p,opening)

    p.locator("#menu").tap()
    click(p,"Full controls","#dialogBody")
    expect(option(p,"Make a run")).to_be_visible()
    expect(p.locator(RUNNING)).to_have_count(0)
    expect(markers).to_have_count(0)
    untouched(p,opening)
    p.locator("#menu").tap()
    click(p,"One-touch controls","#dialogBody")
    expect(markers.first).to_be_visible()
    expect(option(p,"Dribble")).to_be_enabled()
    expect(option(p,"Shoot")).to_be_enabled()
    untouched(p,opening)

    p.locator("#brand").tap()
    expect(p.locator("#front")).to_be_visible()
    expect(p.locator(RUNNING)).to_have_count(0)
    click(p,"Resume match","#front")
    expect(markers.first).to_be_visible()
    untouched(p,opening)
    expect(p.locator(RUNNING)).to_have_count(0,timeout=6500)
    settled = positions()
    p.wait_for_timeout(450)
    assert positions() == settled, "Runs repeated without a new decision"
    untouched(p,opening)
    print("PASS menu pause and resume, rotation, mode toggle, home and one run per decision")


def main():
    with serve() as url, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM") or None,
                                     args=["--disable-dev-shm-usage"])
        try:
            for test in (live_pass,pause_and_rotate):
                p = browser.new_page(viewport={"width":390,"height":844},has_touch=True,
                                     reduced_motion="no-preference")
                p.set_default_timeout(6000)
                errors = []
                p.on("pageerror",lambda e: errors.append(str(e)))
                try:
                    test(p,url)
                    assert not errors,errors
                finally:
                    p.close()
        finally:
            browser.close()


if __name__ == "__main__":
    main()
