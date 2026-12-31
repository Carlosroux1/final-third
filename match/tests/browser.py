"""Browser tests for Matchday. Use CHROMIUM=/path/to/chromium python3 match/tests/browser.py.

Requires Python Playwright with Chromium. The server binds only to an ephemeral
loopback port, and all saves stay in a fresh temporary browser context.
"""
import json
import os
import re
from contextlib import contextmanager
from datetime import datetime, timezone
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PREFIX = "ft-matchday-1."
DATE = "2026-12-30"


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@contextmanager
def serve():
    handler = partial(QuietHandler, directory=str(ROOT))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        worker = Thread(target=server.serve_forever, daemon=True)
        worker.start()
        try:
            yield f"http://127.0.0.1:{server.server_port}/match/"
        finally:
            server.shutdown()
            worker.join()


def button(p, name, scope="body"):
    return p.locator(scope).get_by_role("button", name=re.compile("^" + re.escape(name)))


def click(p, name, scope="body"):
    button(p, name, scope).click()


def more_mode(p, name):
    click(p, "More modes", "#front")
    expect(p.locator("#dialog")).to_be_visible()
    click(p, name, "#dialogBody")


def option(p, name):
    # Confirm can repeat the label on the selected action.
    return button(p, name, "#action").and_(p.locator("button:not(#commit)"))


def choose(p, name):
    option(p, name).click()


def commit(p):
    expect(p.locator("#commit")).to_be_enabled()
    p.locator("#commit").click()


def swap_striker(p, name, unavailable=None):
    p.locator('.starter[data-slot="0"]').click()
    expect(p.locator("#dialogBody .choices button")).to_have_count(3)
    if unavailable:
        expect(button(p, unavailable, ".choices")).to_be_disabled()
    click(p, name, ".choices")
    expect(p.locator("#dialog")).not_to_be_visible()
    expect(p.locator('.starter[data-slot="0"]')).to_contain_text(name)


def saved(p, key="fixture"):
    raw = p.evaluate("k => localStorage.getItem(k)", PREFIX + key)
    return json.loads(raw) if raw is not None else None


def layout(p, width, height):
    p.set_viewport_size({"width": width, "height": height})
    expect(p.locator("#shell")).to_be_visible()
    assert p.evaluate("document.documentElement.scrollWidth <= innerWidth"), (width, height)
    assert p.evaluate("""() => {
        const rects = [...document.querySelectorAll('#markers button:not([hidden])')]
            .map(b=>b.getBoundingClientRect()).filter(r=>r.width);
        return rects.every((r,i)=>r.width>=43.9 && r.height>=43.9 &&
            rects.slice(i+1).every(d=>r.right<=d.left || r.left>=d.right ||
                                    r.bottom<=d.top || r.top>=d.bottom));
    }"""), f"Overlapping or undersized player buttons at {width}×{height}"


def shoot(p, style="Power", aim="Centre"):
    clock = p.locator("#clock").inner_text()
    for label in ("Shoot", style, aim):
        choose(p, label)
    expect(p.locator("#clock")).to_have_text(clock)
    commit(p)
    expect(button(p, "Replay", "#action")).to_be_visible()


def training(p):
    layout(p, 390, 844)
    p.locator("#help").tap()
    expect(p.locator("#dialogName")).to_have_text("How to play")
    click(p, "Got it")
    p.locator("#menu").tap()
    expect(p.locator("#dialogName")).to_have_text("Settings")
    expect(p.locator("#speed")).to_have_text("Animations · 1×")
    p.locator("#speed").tap()
    expect(p.locator("#speed")).to_have_text("Animations · 2×")
    p.reload()
    p.locator("#menu").tap()
    expect(p.locator("#speed")).to_have_text("Animations · 2×")
    click(p,"Done","#dialogBody")
    more_mode(p, "Training")
    for w,h in [(320,568), (844,390), (1366,768), (390,844)]:
        layout(p,w,h)
        for action in ("Pass","Make a run","Dribble","Shoot"):
            expect(option(p,action)).to_be_visible()
    p.locator("#menu").tap()
    click(p,"Player profiles")
    expect(p.locator("#dialogBody .who")).to_have_count(4)
    p.locator("#dismiss").tap()
    p.locator('#markers button[aria-label*="Valença"]').tap()
    expect(option(p,"Pass to")).to_be_visible()
    option(p,"Run with").tap()
    choose(p,"Near post")
    expect(p.locator("#clock")).to_have_text("30s")
    commit(p)
    expect(p.locator("#clock")).to_have_text("27s")
    expect(p.locator("#response")).to_contain_text("Valença")
    expect(p.locator("#response")).to_contain_text("No. 4")
    expect(p.locator("#markers .back-number")).to_have_text("4")
    expect(p.locator("#markers button:visible")).to_have_count(4)
    expect(p.locator("#context")).to_contain_text(re.compile("cutback",re.I))
    choose(p,"Pass")
    expect(p.locator("#context")).to_contain_text("Choose a receiver")
    expect(p.locator('#lineup button[aria-label^="Select "]:enabled')).to_have_count(3)
    button(p,"Select Rahal","#lineup").tap()
    choose(p,"Cutback")
    expect(p.locator("#commit")).to_contain_text("Cut back to Rahal")
    expect(p.locator("#clock")).to_have_text("27s")
    commit(p)
    expect(p.locator("#clock")).to_have_text("25s")
    shoot(p,"Finesse","Far post")
    expect(p.locator("#action h2")).to_have_text("Objective complete")
    expect(p.locator("#score")).to_have_text("1 0")
    click(p,"IQ ")
    expect(p.locator("#dialogName")).to_have_text("Decision review")
    expect(p.locator("#dialogBody")).to_contain_text("Mastery")
    p.keyboard.press("Escape")
    click(p,"Replay")
    click(p,"Close replay")
    expect(p.locator("#score")).to_have_text("1 0")
    click(p,"Retry")
    expect(p.locator("#clock")).to_have_text("30s")
    expect(p.locator("#score")).to_have_text("0 0")
    p.locator("#menu").tap()
    expect(p.locator("#dialogName")).to_have_text("Match menu")
    click(p,"Back to home")
    more_mode(p,"Free play")
    expect(p.locator("#front .fixture")).to_have_count(6)
    click(p,"Blind-side run")
    click(p,"Mirror play")
    # A mirrored opening moves the ball from the right wing to the left.
    expect(p.locator("#markers button.has")).to_contain_text("7")
    shoot(p,"Chip","Near post")
    click(p,"Attacks")
    click(p,"Back")
    assert saved(p) is None
    print("PASS training, profiles, review, replay, mirrored free play and mobile layout")


def quick_controls(p):
    expect(p.locator("#lineup button")).to_have_count(0)
    expect(p.locator("#commit")).not_to_be_visible()
    expect(p.locator('#markers button[aria-label^="Pass to"]:visible').first).to_be_enabled()
    for name in ("Shoot", "Dribble"):
        expect(option(p,name)).to_be_enabled()
    for name in ("Make a run","To feet","Through ball","Cross","Cutback","Lofted pass",
                 "Driven pass","Power","Finesse","Chip","Near post","Far post","Centre"):
        expect(option(p,name)).to_have_count(0)


def quick_rotation(p):
    """Rotate one live possession. The camera can change, the game cannot."""
    before = saved(p)
    pitch = p.locator("#pitch")
    targets = p.locator('#markers button[aria-label^="Pass to"]:visible')
    names = sorted(targets.all_text_contents())
    assert len(names) == 3
    for w,h in [(390,844),(844,390),(320,568),(568,320),(375,667),(667,375),(390,844)]:
        portrait = h > w
        p.set_viewport_size({"width": w, "height": h})
        goal = "at the top" if portrait else "on the right"
        expect(pitch).to_have_attribute("aria-label",re.compile(goal+"$"))
        # ResizeObserver positions tap targets after the camera changes.
        p.evaluate("() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))")
        layout(p,w,h)
        assert saved(p) == before, f"Rotation changed the match at {w}×{h}"
        assert sorted(targets.all_text_contents()) == names
        expect(p.locator("#clock")).to_have_text(str(before["frames"][-1]["clock"])+"s")
        expect(p.locator("#count")).to_have_text("Attack 1/6")
        assert pitch.evaluate("""(canvas, portrait) => {
            const field = canvas.getBoundingClientRect();
            const onScreen = r => r.left >= -1 && r.top >= -1 &&
                r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1;
            const inside = r => r.left >= field.left - 1 && r.right <= field.right + 1 &&
                r.top >= field.top - 1 && r.bottom <= field.bottom + 1;
            const labels = [...document.querySelectorAll('#markers button:not([hidden]) span')];
            const rects = labels.map(el=>el.getBoundingClientRect());
            const buttons = [...document.querySelectorAll('#action button')];
            return onScreen(field) && field.width >= 298 && field.height >= 180 &&
                (field.height > field.width) === portrait &&
                Math.abs(field.width/field.height - canvas.width/canvas.height) < .02 &&
                labels.every(el => parseFloat(getComputedStyle(el).fontSize) >= 12) &&
                rects.every((r,i) => inside(r) && r.width >= 44 && r.height >= 18 &&
                    rects.slice(i+1).every(d => r.right <= d.left || r.left >= d.right ||
                        r.bottom <= d.top || r.top >= d.bottom)) &&
                buttons.length === 2 && buttons.every(el => {
                    const r = el.getBoundingClientRect();
                    return onScreen(r) && r.height >= 44 && !el.disabled;
                });
        }""", portrait), f"Pitch or controls clipped, distorted or overlapping at {w}×{h}"
    print("PASS live portrait and landscape rotations, camera, readable pass labels and controls")


def quick_match(p):
    layout(p,390,844)
    expect(p.locator("#front .clubtabs button")).to_have_count(3)
    kick = p.locator("#kick")
    expect(kick).to_contain_text("Play as Rovers")
    for club in ("Athletic","City"):
        click(p,club,"#front .clubtabs")
        expect(kick).to_contain_text("Play as "+club)
    kick.tap()
    quick_controls(p)
    opening = saved(p)
    assert opening["mode"] == "cpu" and opening["clubs"][0] == 1
    assert len(opening["frames"]) == 1
    p.reload()
    click(p,"Resume match","#front")
    quick_controls(p)
    assert saved(p) == opening
    quick_rotation(p)

    # Exercise each immediate action from a fresh possession, even if a pass
    # is intercepted or the dribbler is tackled on the first touch.
    for index, action in enumerate(("pass","carry","shot")):
        expect(p.locator("#count")).to_have_text(f"Attack {2*index+1}/6")
        quick_controls(p)
        if action == "pass":
            p.locator('#markers button[aria-label^="Pass to"]:visible').first.tap()
        else:
            option(p,"Dribble" if action == "carry" else "Shoot").tap()
        p.wait_for_function("""key => {
            const game = JSON.parse(localStorage.getItem(key));
            return game && game.frames.length === 2;
        }""", arg=PREFIX+"fixture")
        frame = saved(p)["frames"][-1]
        assert frame["fx"]["action"]["type"] == action
        assert frame["turn"] == 1 and frame["clock"] < 30
        if not frame["done"]:
            quick_controls(p)
            option(p,"Shoot").tap()

        # The computer must play to completion without a defensive selection.
        click(p,"Next attack","#action")
        expect(p.locator("#count")).to_have_text(f"Attack {2*index+2}/6")
        expect(p.locator("#lineup button")).to_have_count(0)
        expect(p.locator("#markers button:visible")).to_have_count(0)
        for choice in ("Hold shape","Track runner","Press ball","Rush keeper"):
            expect(option(p,choice)).to_have_count(0)
        advance = "Full time" if index == 2 else "Next attack"
        expect(button(p,advance,"#action")).to_be_visible(timeout=20000)
        if index < 2:
            snap = saved(p)
            assert len(snap["results"]) == (index+1)*2
            assert snap["frames"][-1]["away"] and snap["frames"][-1]["done"]
        click(p,advance,"#action")
    expect(p.locator("#front .fixture")).to_have_count(6)
    assert saved(p) is None
    click(p,"Home")
    print("PASS quick kickoff, club selection, resume, one-touch controls and three automatic AI attacks")


def cpu_match(p):
    layout(p,1366,768)
    click(p,"Match settings")
    expect(p.locator(".starter[data-slot]")).to_have_count(4)
    expect(p.locator(".clubtabs button")).to_have_count(3)
    click(p,"Athletic",".clubtabs")
    expect(p.locator('.starter[data-slot="0"]')).to_contain_text("Zorić")
    click(p,"Rovers",".clubtabs")
    click(p,"Switch AI opponent")
    expect(button(p,"Switch AI opponent")).to_have_attribute("aria-label",re.compile("Athletic"))
    swap_striker(p,"Koffi")
    click(p,"Reset lineup")
    expect(p.locator('.starter[data-slot="0"]')).to_contain_text("Valença")
    swap_striker(p,"Koffi")
    click(p,"Expert")
    click(p,"Kick off")
    quick_controls(p)
    p.locator("#menu").click()
    click(p,"Full controls","#dialogBody")
    expect(p.locator("#dialog")).not_to_be_visible()
    expect(option(p,"Make a run")).to_be_visible()
    save = saved(p)
    assert save["difficulty"] == 2 and save["decks"][0][0] == 1
    assert save["clubs"] == [0,2]
    choose(p,"Make a run")
    expect(button(p,"Select Koffi","#lineup")).to_be_enabled()
    choose(p,"Near post")
    assert saved(p) == save, "Preview spent a turn"
    commit(p)
    save = saved(p)
    assert len(save["frames"]) == 2
    p.reload()
    more_mode(p,"Two players")
    click(p,"Keep match")
    assert saved(p) == save
    click(p,"Resume match")
    expect(p.locator("#clock")).to_have_text(str(save["frames"][-1]["clock"])+"s")
    calls = ("Hold shape","Track runner","Press ball","Rush keeper")
    defended = 0
    for index in range(6):
        expect(p.locator("#count")).to_have_text(f"Attack {index+1}/6")
        if index % 2 == 0:
            if not button(p,"Replay","#action").count():
                shoot(p)
        else:
            expect(p.locator("#match")).to_contain_text(re.compile("defen",re.I))
            expect(p.locator("#markers button")).to_have_count(0)
            for _ in range(30):
                if button(p,"Replay","#action").count():
                    break
                before = saved(p)
                choose(p,calls[defended % len(calls)])
                assert saved(p) == before, "A defensive preview advanced the CPU"
                commit(p)
                defended += 1
        expect(button(p,"Replay","#action")).to_be_visible()
        if index != 5:
            snap = saved(p)
            assert len(snap["results"]) == index+1
            assert snap["frames"][-1]["done"]
            if index == 1:
                p.reload()
                click(p,"Resume match")
                expect(p.locator("#count")).to_have_text("Attack 2/6")
                assert saved(p) == snap
            click(p,"Next attack")
    assert defended >= 3 and saved(p) is None
    click(p,"Full time")
    expect(p.locator("#front .fixture")).to_have_count(6)
    score = p.locator(".tally").inner_text()
    p.locator("#front .fixture").first.click()
    expect(p.locator(".tally")).to_have_text(score,timeout=16000)
    click(p,"Home")
    expect(button(p,"Resume match")).to_have_count(0)
    print(f"PASS full CPU fixture, {defended} defensive turns, saved match and result reload, summary replay")


def daily(p):
    key = "daily."+DATE
    more_mode(p,"Daily six")
    expect(p.locator("#front h1")).to_have_text("Attack 1 of 6")
    click(p,"Start attack")
    click(p,"Final Third home")
    click(p,"Keep playing")
    expect(p.locator("#count")).to_have_text("Daily 1/6")
    click(p,"Final Third home")
    click(p,"Leave attack")
    assert saved(p,key)[0]["missed"]
    more_mode(p,"Daily six")
    click(p,"Start attack")
    p.reload()
    more_mode(p,"Daily six")
    expect(p.locator("#front h1")).to_have_text("Attack 3 of 6")
    assert [r["missed"] for r in saved(p,key)] == [True,True]
    for index in range(2,6):
        click(p,"Start attack")
        expect(p.locator("#count")).to_have_text(f"Daily {index+1}/6")
        shoot(p,"Power","Far post")
        expect(button(p,"Retry","#action")).to_have_count(0)
        rows = saved(p,key)
        assert len(rows) == index+1 and not rows[-1].get("missed")
        assert not rows[-1]["mission"]
        click(p,"Next daily attack" if index < 5 else "See results")
    assert any(not r["score"] for r in rows[2:])
    p.reload()
    more_mode(p,"Daily six")
    expect(p.locator("#front h1")).to_have_text("Daily results")
    expect(p.locator("#front .stat")).to_have_count(6)
    expect(button(p,"Start attack")).to_have_count(0)
    assert saved(p,key) == rows
    click(p,"Back")
    print("PASS daily misses, leave confirmation, refresh penalty and all six lockouts")


def local_match(p):
    layout(p,390,844)
    more_mode(p,"Two players")
    swap_striker(p,"Koffi")
    click(p,"Next · Player 2")
    expect(button(p,"Rovers",".clubtabs")).to_be_disabled()
    swap_striker(p,"Valença",unavailable="Koffi")
    click(p,"Kick off")
    snap = saved(p)
    assert snap["mode"] == "local" and [d[0] for d in snap["decks"]] == [1,0]
    for index in range(6):
        club = "City" if index%2 else "Rovers"
        defender = "Rovers" if index%2 else "City"
        expect(p.locator("#match")).to_contain_text(re.compile(defender+"|Player "+str(1 if index%2 else 2)))
        expect(p.locator("#match")).to_contain_text(re.compile("defen",re.I))
        choose(p,"Track runner")
        commit(p)
        expect(p.locator("#action")).to_contain_text(re.compile(club+"|Player "+str(2 if index%2 else 1)))
        expect(p.locator("#match")).not_to_contain_text("Track runner")
        expect(p.locator("#markers button")).to_have_count(0)
        expect(p.locator("#lineup button:enabled")).to_have_count(0)
        click(p,"Ready")
        expect(p.locator("#match")).not_to_contain_text("Track runner")
        shoot(p,"Finesse","Far post")
        if index != 5:
            assert saved(p)["frames"][-1]["fx"]["call"] == "track"
            click(p,"Next attack")
    click(p,"Full time")
    expect(p.locator("#front .fixture")).to_have_count(6)
    assert saved(p) is None
    print("PASS two local drafts, six hidden defensive calls, player handoffs and full time")


def main():
    with serve() as url, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM") or None,
                                     args=["--disable-dev-shm-usage"])
        try:
            page = browser.new_page(has_touch=True,reduced_motion="reduce")
            page.set_default_timeout(4500)
            errors = []
            page.on("pageerror",lambda e: errors.append(str(e)))
            page.clock.set_fixed_time(datetime.fromisoformat(DATE).replace(hour=12,tzinfo=timezone.utc))
            page.goto(url)
            for test in [training,cpu_match,quick_match,daily,local_match]:
                test(page)
                assert not errors, errors
        finally:
            browser.close()


if __name__ == "__main__":
    main()
