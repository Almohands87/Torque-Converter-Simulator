"""Open index.html in a real browser and check that the page works. Optional.

    pip install playwright
    playwright install chromium
    python3 tests/browser_check.py

Set CHROME to use an installed browser instead of Playwright's own, and THREE_JS to a local
three.min.js (r128) to run without internet access.
"""
import asyncio
import os
import re
from pathlib import Path

from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parent.parent
PAGE = ROOT / "index.html"
CHROME, THREE_JS = os.environ.get("CHROME"), os.environ.get("THREE_JS")
FLAGS = ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]

# The page only draws when the test steps its clock, so the 3D view stays quick without a graphics card.
CLOCK = """(()=>{let q=[],t=0;window.requestAnimationFrame=f=>{q.push(f);return q.length;};performance.now=()=>t;
window.__run=(sec,fps=15)=>{for(let i=0;i<sec*fps;i++){t+=1000/fps;const r=q;q=[];for(const f of r)f(t);}};})();"""

# Turn, tilt and pull the model apart, and count the views in which the docked cooler covers part of the converter.
SWEEP = """()=>{const {V3,K,OFF}=__t,v=V3.view;let t=1e6,views=0,covered=0;performance.now=()=>t;window.__noDraw=true;
const discs=[['cover',-0.6,0.97],['cover',-0.36,1.07],['cover',0,1.07],['tur',0,1],['imp',0,1.08],['imp',0.14,1.02],['imp',0.3,0.8]];
for(const e of [0,0.4,1])for(const n of [4,14,28])for(const tilt of [-0.4,0.27,0.6])for(let a=0;a<360;a+=20){
  v.yaw=0.62+a*Math.PI/180;v.pit=tilt;v.e=e;K.n=n;for(let i=0;i<9;i++){t+=100;V3.render();}
  const b=V3.coolBox();views++;let hit=false;
  for(const [k,x,r] of discs)for(let i=0;i<48;i++){const p=V3.prj(x+OFF[k]*e,r,i*Math.PI/24);if(p[0]>b[0]&&p[0]<b[2]&&p[1]>b[1]&&p[1]<b[3])hit=true;}
  if(hit)covered++;}
return [views,covered];}"""

# Everything the cooler can be set to, as the page shows it.
COOLER = """()=>{const q=i=>document.getElementById(i),on=i=>q(i).getAttribute('aria-pressed')==='true';
return JSON.stringify([q('ck').value,q('cn').value,q('ca').value,on('fOn'),on('rOn'),!q('ckB').hidden]);}"""
SET = """([id,v])=>{const e=document.getElementById(id);e.value=v;for(const t of ['input','change'])e.dispatchEvent(new Event(t,{bubbles:true}));}"""
# A spot on a slider's track well away from its knob, and its value.
SPOT = """id=>{const e=document.getElementById(id);e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect(),q=(e.value-e.min)/(e.max-e.min);
return [r.left+r.width*(q<0.5?0.8:0.2),r.top+r.height/2,e.value];}"""
VALUE = "id=>document.getElementById(id).value"

failed = []


def check(name, ok, detail=""):
    print(("ok    " if ok else "FAIL  ") + name + (f"  ({detail})" if detail else ""))
    if not ok:
        failed.append(name)


async def open_page(p, width, height, phone=False, block_3d=False, inner=False):
    browser = await p.chromium.launch(executable_path=CHROME, args=FLAGS)
    context = await browser.new_context(viewport={"width": width, "height": height}, is_mobile=phone, has_touch=phone)

    async def three(route):
        if block_3d:
            await route.abort()
        elif THREE_JS:
            await route.fulfill(path=THREE_JS, content_type="application/javascript")
        else:
            await route.continue_()

    await context.route(re.compile(r"three\.min\.js"), three)
    if THREE_JS:  # offline run: do without the web fonts
        await context.route(re.compile(r"^https://fonts\."), lambda route: route.abort())
    if inner:  # give the sweep access to the model's own functions
        html = PAGE.read_text(encoding="utf-8").replace("R.render(scene,cam)", "(window.__noDraw||R.render(scene,cam))")
        end = html.rindex("}\n</script>")
        html = html[:end] + "window.__t={get V3(){return V3},K,OFF};\n" + html[end:]
        await context.route(re.compile(r"^file:.*index\.html"), lambda route: route.fulfill(body=html, content_type="text/html"))
    await context.add_init_script(CLOCK)
    page = await context.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    await page.goto(PAGE.as_uri())
    if not block_3d:
        await page.wait_for_function("window.THREE", timeout=20000)
    await page.wait_for_timeout(500)
    await page.evaluate("__run(.6)")
    return browser, page, errors


async def centre(page):
    box = await page.locator("#grip").bounding_box()
    return box["x"] + box["width"] / 2, box["y"] + box["height"] / 2


async def swipe(cdp, page, x, y, dx, dy):
    await cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x, "y": y}]})
    for i in range(1, 9):
        await cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x + dx * i / 8, "y": y + dy * i / 8}]})
        await page.wait_for_timeout(16)
    await cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    await page.wait_for_timeout(120)


async def main():
    async with async_playwright() as p:
        browser, page, errors = await open_page(p, 1280, 900)
        check("stock converter stalls at 2,263 rpm", "2,263" in await page.inner_text("#rSt"), await page.inner_text("#rSt"))
        await page.evaluate("document.querySelector('#uU').click()")
        await page.evaluate("__run(.2)")
        check("US units", "148" in await page.inner_text("#rK"), "K-factor " + await page.inner_text("#rK"))
        await page.evaluate("document.querySelector('#uM').click()")
        await page.evaluate("document.querySelector('#stage').scrollIntoView()")
        await page.evaluate("__run(.4)")
        x, y = await centre(page)
        await page.mouse.move(x, y)
        await page.mouse.down()
        await page.mouse.move(x - 160, y + 60, steps=6)
        await page.evaluate("__run(.2)")
        x2, y2 = await centre(page)
        check("the cooler follows the pointer", abs(x2 - x + 160) < 6 and abs(y2 - y - 60) < 6, f"asked -160, 60, moved {x2 - x:.0f}, {y2 - y:.0f}")
        await page.mouse.up()
        await page.evaluate("__run(1)")
        left = await centre(page)
        await page.wait_for_timeout(700)
        await page.reload()
        await page.wait_for_timeout(900)
        await page.evaluate("document.querySelector('#stage').scrollIntoView()")
        await page.evaluate("__run(.6)")
        for setting in (["ck", 27], ["ca", 31]):
            await page.evaluate(SET, setting)
        for button in ("#fOff", "#rOff"):
            await page.evaluate("s=>document.querySelector(s).click()", button)
        await page.evaluate("__run(.3)")
        before, lost = await page.evaluate(COOLER), []
        for change in (["D", 240], ["at", -55], ["Tpk", 500], ["eng", "v8"], ["vm", 1900], ["pull", 85]):
            await page.evaluate(SET, change)
            if await page.evaluate(COOLER) != before:
                lost.append(change[0])
        for button in ("[data-p=race]", "[data-p=stock]", "[data-s=stall]", "[data-s=cruise]", "#uU", "#uM", "#vcut", "#v3d", "#bView"):
            await page.evaluate("s=>document.querySelector(s).click()", button)
            await page.evaluate("__run(.2)")
            if button != "#vcut" and await page.evaluate(COOLER) != before:
                lost.append(button)
        check("the cooler keeps its settings when anything else changes", not lost, ", ".join(lost) or before)
        await page.evaluate("__run(1.5)")
        await page.evaluate(SET, ["ck", 14])
        await page.evaluate("__run(.6)")
        x3, y3 = await centre(page)
        check("it stays there after a reload", abs(x3 - left[0]) < 4 and abs(y3 - left[1]) < 4, f"left at {left[0]:.0f}, {left[1]:.0f}, found at {x3:.0f}, {y3:.0f}")
        await page.mouse.dblclick(x3, y3)
        await page.evaluate("__run(1.5)")
        x4, y4 = await centre(page)
        check("a double-click puts it back", abs(x4 - x) < 8 and abs(y4 - y) < 8, f"{x4 - x:.0f}, {y4 - y:.0f} px from the start")
        check("no errors on a desktop screen", not errors, "; ".join(errors[:2]))
        await browser.close()

        browser, page, errors = await open_page(p, 390, 844, phone=True)
        check("no sideways scroll on a phone screen", not await page.evaluate("document.documentElement.scrollWidth>innerWidth"))
        cdp = await page.context.new_cdp_session(page)
        sliders = await page.evaluate("[...document.querySelectorAll('input[type=range]')].filter(e=>e.offsetParent).map(e=>e.id)")
        changed, stuck = [], []
        for name in sliders:
            x, y, before = await page.evaluate(SPOT, name)
            await swipe(cdp, page, x, y, 4, -140)
            if await page.evaluate(VALUE, name) != before:
                changed.append(name)
            x, y, before = await page.evaluate(SPOT, name)
            await swipe(cdp, page, x, y, 60, 3)
            if await page.evaluate(VALUE, name) == before:
                stuck.append(name)
        check("scrolling over a slider does not change it", not changed, ", ".join(changed) or f"{len(sliders)} sliders")
        check("dragging along a slider does", not stuck, ", ".join(stuck) or f"{len(sliders)} sliders")
        check("no errors on a phone screen", not errors, "; ".join(errors[:2]))
        await browser.close()

        browser, page, errors = await open_page(p, 1280, 900, block_3d=True)
        check("without the 3D library it shows the section drawing", await page.locator("#grip").is_hidden() and "2,263" in await page.inner_text("#rSt"))
        check("no errors without the 3D library", not errors, "; ".join(errors[:2]))
        await browser.close()

        browser, page, errors = await open_page(p, 1280, 900, inner=True)
        views, covered = await page.evaluate(SWEEP)
        check("the docked cooler never covers the converter", covered == 0 and not errors, f"{views - covered} of {views} views clear")
        await browser.close()
    print("\nAll checks passed." if not failed else f"\n{len(failed)} failed: " + "; ".join(failed))
    raise SystemExit(1 if failed else 0)


asyncio.run(main())
