"""Exercise the actual C1 build or a portable export in Chromium and WebKit."""
import argparse
from contextlib import contextmanager
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import unquote
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
MARK = (ROOT / "c1/research/discovery.svg").read_text()


class Files(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT / "dist-c1"), **kwargs)

    def log_message(self, *args):
        pass


@contextmanager
def serve(target):
    if target:
        yield target if target.startswith("http") else Path(target).resolve().as_uri()
        return
    if not (ROOT / "dist-c1/index.html").exists():
        raise SystemExit("Build C1 first with npm run build:c1")
    with ThreadingHTTPServer(("127.0.0.1", 0), Files) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            yield f"http://127.0.0.1:{server.server_port}/"
        finally:
            server.shutdown()


def check_hero_palette(page, mobile):
    page.evaluate("scrollTo({top:0, behavior:'instant'})")
    expect(page.locator("#home")).to_have_attribute("data-current", "home")
    buttons = page.locator(".staff button")
    expect(buttons).to_have_count(3)

    def settled(colour):
        expect(page.locator(".lab-hero")).to_have_css("background-color", colour)
        expect(page.locator("header")).to_have_css("background-color", colour)
        expect(page.locator(".pool")).to_have_count(0)

    yellow, coral, blue = "rgb(255, 202, 98)", "rgb(255, 164, 153)", "rgb(166, 196, 252)"
    settled(yellow)
    if mobile:
        buttons.first.tap()
        # Reduced motion must not create even a short-lived reveal.
        assert page.locator(".pool").count() == 0
    else:
        buttons.first.click()
    settled(coral)
    buttons.nth(1).press("Enter")
    settled(blue)
    buttons.last.click()
    settled(yellow)
    # Each press counts even when the previous reveal is still running.
    buttons.first.evaluate("button => { button.click(); button.click() }")
    settled(blue)
    page.locator("#research").evaluate("el => el.scrollIntoView({behavior:'instant'})")
    expect(page.locator("header")).to_have_css("background-color", "rgb(18, 18, 16)")


def check_research_scroll(page):
    # A stationary mouse receives pointerleave as each route scrolls past.
    # Observe the whole crossing because a one-frame flash is gone at rest.
    origin = page.evaluate("scrollY")
    for mark in page.locator(".route .emblem").all():
        bounds = mark.bounding_box()
        page.mouse.move(bounds["x"] + bounds["width"] / 2, 365)
        flashes = mark.evaluate("""async el => {
            const frame = () => new Promise(requestAnimationFrame)
            const start = scrollY
            const lens = el.querySelector('canvas')
            const base = el.querySelector('i')
            let flashes = 0
            const watch = new MutationObserver(() => {
                if (getComputedStyle(lens).visibility === 'visible' ||
                    getComputedStyle(base).opacity !== '1') flashes++
            })
            watch.observe(el, {subtree:true, attributeFilter:['style']})
            for (const delta of [150, 320, 500, 300, 160, 0]) {
                scrollTo({top:start + delta, behavior:'instant'})
                await frame()
                await frame()
            }
            await frame()
            watch.disconnect()
            return flashes
        }""")
        assert not flashes, "Scrolling under a stationary cursor activated the lens"
    assert page.evaluate("scrollY") == origin
    page.mouse.move(2, 2)


def check_projects(page, mobile):
    if not mobile:
        edges = [page.locator("#tools " + query).first.bounding_box()["x"]
                 for query in (".lead p", ".filters button", ".tool-group h3",
                               ".tools-list .tool span", ".tools-list .tool small")]
        assert max(edges) - min(edges) < 1, edges

    controls = page.locator("#projects .transport")
    portraits = page.locator(".project-portrait svg")
    expect(portraits).to_have_count(3)
    page.locator("#project-cards").evaluate("el => el.scrollIntoView({behavior: 'instant'})")
    expect(controls).to_be_in_viewport(ratio=1)
    assert controls.bounding_box()["y"] >= page.locator("header").first.bounding_box()["height"]
    expect(page.locator("header .word path")).to_have_css("fill", "rgb(18, 18, 16)")
    # Mobile starts with the OS reduced motion preference enabled.
    expect(controls).to_have_text("Play" if mobile else "Pause")
    def frames():
        return portraits.evaluate_all("svgs => svgs.map(s => s.innerHTML)")

    def check_paused():
        before = frames()
        page.wait_for_timeout(270)
        assert before == frames(), "Motion continued while paused"

    def check_moving():
        page.wait_for_function("""([before, count]) =>
            [...document.querySelectorAll('.project-portrait svg')].slice(0, count)
            .every((s, i) => s.innerHTML !== before[i])""",
            arg=[frames(), 1 if mobile else 3])

    if mobile:
        check_paused()
        controls.tap()
    check_moving()
    if not mobile:
        # Wait for the next performance on all three cards, including Galah's longer opener.
        page.wait_for_function("""first =>
            [...document.querySelectorAll('.project-portrait svg')].every((svg, i) =>
                svg.dataset.motion && svg.dataset.motion !== first[i] && svg.dataset.motion !== "Complete")""",
            arg=portraits.evaluate_all("svgs => svgs.map(s => s.dataset.motion)"), timeout=12000)
    controls.click()
    expect(controls).to_have_text("Play")
    check_paused()
    # While paused, both layouts must paint exactly the same frame.
    before = frames()
    page.locator("button.project").first.click()
    expect(portraits).to_have_count(1)
    assert frames() == before[:1]
    page.get_by_role("button", name="All projects").click()
    expect(portraits).to_have_count(3)
    assert frames() == before
    controls.click()
    check_moving()


def check_project_pages(page):
    section = page.locator("#projects")
    cards = section.locator("button.project")
    reader = section.locator(".reading-area")
    title = reader.locator("h2")
    back = reader.get_by_role("button", name="All projects")
    # Account for the optical inset on the two different letter sizes.
    lefts = section.evaluate("""section =>
      ['.lead h2', '.project-name', '.project-caption'].map(selector => {
        const el = section.querySelector(selector);
        return el.getBoundingClientRect().left - parseFloat(getComputedStyle(el).marginLeft)
      })""")
    assert max(lefts) - min(lefts) < 1, lefts
    expect(cards.nth(1).locator("small")).to_contain_text("Starts January 2027")
    expect(cards.nth(1).locator("clipPath, line")).to_have_count(0)
    for i, name in enumerate(("Kepler", "BREZN", "ARCHE")):
        card = cards.nth(i)
        card.evaluate("el => el.scrollIntoView({block:'center', behavior:'instant'})")
        y = page.evaluate("scrollY")
        card.click()
        expect(title).to_have_text(name)
        expect(back).to_be_focused()
        expect(page.locator("dialog")).to_have_count(0)
        expect(section.locator(".overview")).to_have_count(0)
        assert abs(reader.bounding_box()['width'] - page.viewport_size['width']) < 1
        if name == 'BREZN':
            expect(reader.locator("dl")).to_contain_text("January 2027")
            expect(reader.locator("dl")).to_contain_text("Funded, upcoming")
            expect(reader.locator("dl")).to_contain_text("Galah")
            reader.get_by_role("button", name="Next project").click()
            expect(title).to_have_text("ARCHE")
            page.keyboard.press("ArrowRight")
            expect(title).to_have_text("Kepler")
            reader.get_by_role("button", name="Previous project").click()
            expect(title).to_have_text("ARCHE")
            page.keyboard.press("Escape")
        elif name == 'ARCHE':
            page.go_back()
        else:
            back.click()
        expect(reader).to_have_count(0)
        expect(card).to_be_focused()
        assert abs(page.evaluate("scrollY") - y) < 2, (name, y, page.evaluate("scrollY"))

    # Related links travel between the same two readers, with no side panel.
    cards.first.click()
    reader.locator(".rel").filter(has_text="autonomous discovery").click()
    area = page.locator("#research .reading-area")
    expect(area.locator("h2")).to_have_text("Systems for autonomous discovery")
    assert MARK in unquote(area.locator(".em2 i").evaluate("el => getComputedStyle(el).maskImage"))
    area.locator(".rel").filter(has_text="Kepler").click()
    expect(title).to_have_text("Kepler")
    expect(page.locator("dialog")).to_have_count(0)
    back.click()
    expect(reader).to_have_count(0)


def check_people(page, mobile):
    people = page.locator("#people")
    roster = people.locator(".person")
    reader = people.locator(".reading-area")
    expect(roster).to_have_count(6)
    sizes = page.evaluate("""() => ['#people', '#projects', '#publications', '#tools']
        .map(id => getComputedStyle(document.querySelector(id + ' .lead p')).fontSize)""")
    assert len(set(sizes)) == 1, sizes
    intro = people.locator(".lead p")
    expect(intro).to_have_count(1)
    expect(intro).to_have_css("display", "block")
    expect(intro.locator("br, span")).to_have_count(0)
    if not mobile:
        last = roster.nth(2).bounding_box()
        box = intro.bounding_box()
        assert abs(box["x"] + box["width"] - last["x"] - last["width"]) < 1
        assert abs(people.locator(".lead p").bounding_box()["x"] - roster.nth(1).bounding_box()["x"]) < 1

    def crop(img):
        img.evaluate("img => img.decode()")
        return img.evaluate("""img => {
          const photo = img.getBoundingClientRect();
          const frame = img.parentNode.getBoundingClientRect();
          return [photo.width/frame.width, photo.height/frame.height,
                  (photo.left-frame.left)/frame.width, (photo.top-frame.top)/frame.height,
                  frame.width/frame.height].map(n=>Math.round(n*100));
        }""")

    for index in (0, 3):
        card = roster.nth(index)
        card.evaluate("el => el.scrollIntoView({block:'center', behavior:'instant'})")
        y = page.evaluate("scrollY")
        name = card.locator(".who span").text_content()
        image = card.locator("img")
        source, frame = image.get_attribute("src"), crop(image)
        assert frame[-1] == 80
        if index == 0:
            assert frame[0] == 100
        card.click()
        expect(people.locator(".overview")).to_have_count(0)
        expect(reader.locator(".member-intro h3")).to_have_text(name)
        expect(reader.locator("h2")).to_contain_text("Hi, I’m")
        expect(page.locator("dialog")).to_have_count(0)
        expect(reader.locator(".area-text > div:not(.member-intro) h3")).to_have_count(4)
        expect(reader.locator(".rbar .textlink")).to_be_focused()
        page.wait_for_timeout(500 if not mobile else 50)
        photo = reader.locator("img")
        assert photo.get_attribute("src") == source
        assert crop(photo) == frame
        reader.get_by_role("button", name="Next person").click()
        expect(reader.locator(".member-intro h3")).not_to_have_text(name)
        page.keyboard.press("ArrowLeft")
        expect(reader.locator(".member-intro h3")).to_have_text(name)
        reader.get_by_role("button", name="All people").click()
        expect(reader).to_have_count(0)
        expect(card).to_be_focused()
        assert abs(page.evaluate("scrollY") - y) < 2


def check_catalogue(page, mobile):
    section = page.locator("#tools")
    cards = section.locator(".profile-card")
    rows = section.locator("a.tool")
    expect(section.locator("h2")).to_have_text("Open Source")
    expect(section.locator("#collaborate > h3")).to_have_text("Collaborate with us")
    expect(section.get_by_text("Ready for validation", exact=True)).to_have_count(0)
    section.locator("#catalogue").evaluate("el=>el.scrollIntoView({behavior:'instant'})")

    def check_card(card):
        title = card.locator("h3").inner_text()
        link = card.locator("a").first
        if title in ("TAIPAN", "Lumos", "Galah"):
            expect(link).to_have_text("Want to validate it with us?")
            assert unquote(link.get_attribute("href")) == (
                "mailto:RAD-Digitx@med.uni-muenchen.de?subject=Validating " + title + " together"
            )
            expect(card).to_contain_text("Not yet publicly available.")
        else:
            assert link.get_attribute("href").startswith("https://")
        if title == "ENHANCE.PET 1.6k":
            # Asset URLs vary between the development server and the offline export.
            svg = card.locator("img").evaluate("async img=> (await fetch(img.src)).text()")
            assert "Coronal scan with organ masks" in svg
        if mobile:
            expect(card.locator("canvas")).to_have_css("opacity", "0")
            return
        # A hover over the description activates the whole contour, with no lens or motion.
        box = card.locator(".engraving").bounding_box()
        card.locator(".card-copy p").hover()
        canvas = card.locator("canvas")
        expect(canvas).to_have_css("opacity", "1")
        expect(canvas).to_have_css("clip-path", "none")
        assert canvas.evaluate("c=>c.width===1024 && c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(v=>v>0)")
        assert card.locator(".engraving").bounding_box() == box
        page.mouse.move(2, 2)

    for data in (False, True):
        if data:
            section.locator(".resource-options button").last.click()
        expect(cards if mobile else rows).to_have_count(3 if data else 10)
        if mobile:
            for card in cards.all():
                check_card(card)
        else:
            for row in rows.all():
                row.evaluate("el=>el.focus({preventScroll:true})")
                expect(cards).to_have_attribute("data-kind", row.get_attribute("data-item"))
                expect(cards.locator("a").first).to_have_attribute("href",row.get_attribute("href"))
                check_card(cards)
            expect(cards.locator("canvas")).to_have_css("opacity","0")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        if not data:
            section.locator(".filters button").last.click()
            expect(cards if mobile else rows).to_have_count(4)
            section.locator(".filters button").first.click()
    if not mobile:
        page.emulate_media(reduced_motion="reduce")
        cards.locator(".card-copy p").hover()
        expect(cards.locator("canvas")).to_have_css("opacity", "0")



def check(browser, url, mobile):
    width, height = (390, 844) if mobile else (1440, 900)
    page = browser.new_page(viewport={"width": width, "height": height},
                            has_touch=mobile, is_mobile=mobile,
                            reduced_motion="reduce" if mobile else "no-preference")
    page.set_default_timeout(6500)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url[:120]) if r.status >= 400 else None)
    if url.startswith("file:"):
        # WebKit also blocks file: navigation in its offline emulation.
        # Fail on network requests while allowing the document and inline media.
        def block_http(route):
            errors.append(route.request.url[:120])
            route.abort()
        page.route("http://**/*", block_http)
        page.route("https://**/*", block_http)
    page.goto(url + "#research")
    page.wait_for_selector(".route .em2")
    page.evaluate("document.fonts.ready")
    page.wait_for_function("document.querySelector('#home').dataset.current === 'research'")
    assert page.evaluate("document.body.scrollWidth <= innerWidth")
    hero = page.locator(".lab-hero h1")
    expect(hero).to_have_text("We build intelligent systems to understand how the human body works in health and disease.")
    assert hero.evaluate("el => el.scrollWidth <= el.clientWidth + 1")
    if not mobile:
        # Measure the text itself so a short second line cannot hide inside a full-width h1.
        lines = hero.evaluate("""el => {
            const range = document.createRange()
            range.selectNodeContents(el)
            return Array.from(range.getClientRects(), rect => rect.width / el.clientWidth)
        }""")
        assert len(lines) == 2 and min(lines) > 0.9, lines
    for mark in ("header .word", "footer .word"):
        expect(page.locator(mark + " svg path")).to_have_css("fill", "rgb(255, 255, 255)")
        expect(page.locator(mark + " svg path")).to_have_css("stroke", "none")
        expect(page.locator(mark)).to_have_css("color", "rgb(255, 255, 255)")
    # The footer keeps the affiliation on two lines even when the header
    # only has room for the wordmark. WebKit used to wrap the first line.
    for part in (".word",) if mobile else (".word", ".institution"):
        top = page.locator("header " + part).bounding_box()
        bottom = page.locator("footer " + part).bounding_box()
        for key in ("x", "width", "height"):
            assert abs(top[key] - bottom[key]) < 1, (part, key, top, bottom)
    line_count = page.locator("footer .institution").evaluate(
        "el => el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight)"
    )
    assert abs(line_count - 2) < 0.1, line_count
    assert page.locator(".route").count() == 3
    assert page.locator(".staff svg path").count() > 0
    mark = page.locator(".route .em2 i")
    image = mark.evaluate("el => getComputedStyle(el).maskImage")
    assert MARK in unquote(image)
    route = page.locator(".route").filter(has_text="autonomous discovery")
    canvas = route.locator(".lens-art")
    if mobile:
        route.tap()
    else:
        check_research_scroll(page)
        rect = mark.bounding_box()
        page.mouse.move(rect["x"] + rect["width"]/2, rect["y"] + rect["height"]/2)
        expect(canvas).to_be_visible()
        expect(mark).to_have_css("opacity", "1")
        page.mouse.wheel(0, 40)
        expect(canvas).to_be_hidden()
        route.click()
    expect(page.locator(".article-art h2")).to_have_text("Systems for autonomous discovery")
    detail = page.locator(".article-art .em2 i")
    assert detail.evaluate("el => getComputedStyle(el).maskImage") == image
    expect(page.locator("#research .overview")).to_have_count(0)
    page.mouse.move(2, 2)
    page.keyboard.press("Escape")
    expect(route).to_be_focused()
    expect(page.locator(".reading-area")).to_have_count(0)
    expect(canvas).to_be_hidden()
    page.locator(".watch").click()
    iframe = page.locator("dialog iframe").element_handle().content_frame()
    iframe.wait_for_function("window.digitxStory?.state().ready")
    if not mobile:
        iframe.wait_for_function("window.digitxStory.state().time > 0.1")
    assert iframe.locator("#scene").get_by_text("Kepler", exact=True).count()
    page.keyboard.press("Escape")
    expect(page.locator("dialog")).to_have_count(0)
    expect(page.locator(".watch")).to_have_css("outline-style", "none")
    page.locator(".sm-toggle").click()
    page.wait_for_function("document.querySelector('.sm-panel')?.getBoundingClientRect().right <= innerWidth + 0.1")
    if mobile:
        expect(page.locator(".sm-prelayer")).to_be_hidden()
    else:
        panel = page.locator(".sm-panel").bounding_box()
        assert abs(page.locator(".sm-prelayer").bounding_box()["x"] - panel["x"]) < 0.5
    page.locator(".sm-close").click()
    expect(page.locator(".sm-root")).to_have_count(0)
    expect(page.locator(".sm-toggle")).to_be_focused()
    check_projects(page, mobile)
    check_project_pages(page)
    check_people(page, mobile)
    thesis = page.locator("#opportunities .closed").filter(has_text="Master’s thesis")
    expect(thesis).to_contain_text("No current openings")
    expect(page.locator("#opportunities .job").filter(has_text="Master’s thesis")).to_have_count(0)
    page.locator(".press-open").click()
    expect(page.locator("#bulletin")).to_have_attribute("aria-hidden", "false")
    page.keyboard.press("Escape")
    check_catalogue(page, mobile)
    page.emulate_media(reduced_motion="reduce" if mobile else "no-preference")
    expect(page.locator("#contact")).not_to_contain_text("map animation")
    world = page.locator("#contact .cm-viewport")
    expect(world.locator(".cm-pulses")).to_have_count(0 if mobile else 1)
    world.evaluate("el => el.focus({preventScroll:true})")
    world.press("Enter")
    expect(world).to_have_attribute("aria-pressed", "true")
    world.press("Enter")
    expect(world).to_have_attribute("aria-pressed", "false")
    check_hero_palette(page, mobile)
    assert not errors, errors
    page.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("target", nargs="?", help="Local preview file or URL. Defaults to dist-c1.")
    with serve(parser.parse_args().target) as address, sync_playwright() as pw:
        for engine in (pw.chromium, pw.webkit):
            instance = engine.launch()
            for touch in (False, True):
                check(instance, address, touch)
                print(engine.name, "mobile" if touch else "desktop", "passed", flush=True)
            instance.close()
