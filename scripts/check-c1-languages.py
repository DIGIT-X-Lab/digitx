"""Check an opt-in C1 language preview in Chromium and WebKit."""
import argparse
import json
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
CODES = ['en', 'de', 'fr', 'ta']
COPY = {code: json.loads((ROOT / 'c1/i18n' / (code + '.json')).read_text())
        for code in CODES[1:]}
COPY['en'] = {'hero': json.loads((ROOT / 'c1/data/home.json').read_text())['headline']}
assert COPY['de'].keys() == COPY['fr'].keys() == COPY['ta'].keys()


def check_chapter_spacing(page):
    # Compare the actual space after the last line or control. Margins on a
    # child (for example the first team heading) can collapse across blocks.
    gaps = page.evaluate("""() => {
        const ids = ['research', 'tools', 'projects', 'publications', 'people', 'opportunities'];
        return Object.fromEntries(ids.map(id => {
            const head = document.getElementById(id).querySelector('.lead, .rtop, .project-head');
            const bottom = Math.max(...[...head.querySelectorAll('h2, p, button')]
                .map(el => el.getBoundingClientRect().bottom));
            return [id, head.nextElementSibling.getBoundingClientRect().top - bottom];
        }));
    }""")
    width = page.viewport_size['width']
    expected = 24 if width <= 760 else min(78, max(36, width * .0355))
    assert all(abs(gap - expected) < 1 for gap in gaps.values()), (width, gaps)


def check(browser, url):
    page = browser.new_page(reduced_motion="reduce", viewport={"width": 390, "height": 844},
                            is_mobile=True, has_touch=True, device_scale_factor=2)
    page.set_default_timeout(5000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda e: errors.append(e.text) if "Missing translation" in e.text else None)
    if url.startswith('file:'):
        page.route('http**/*', lambda route: route.abort())
    page.goto(url + '?lang=en')
    query = page.locator

    def switch(code):
        query('.sm-toggle').click()
        expect(query('.language-picker button')).to_have_text(['English','Deutsch','Français','தமிழ்'])
        expect(query('.lab-welcome')).to_have_count(0)
        query(f'.language-picker [lang="{code}"]').click()
        expect(query('.sm-root')).to_have_count(0)
        expect(query('html')).to_have_attribute('lang', code)
        expect(query('h1')).to_have_text(COPY[code]['hero'])

    for language in ('de', 'fr', 'ta', 'en'):
        switch(language)
        for width, height in [(320,568), (375,667), (430,932), (390,844)]:
            page.set_viewport_size({'width':width, 'height':height})
            page.evaluate("document.fonts.ready")
            check_chapter_spacing(page)
            expect(query('.staff')).to_be_in_viewport(ratio=.97)
            assert page.evaluate('document.body.scrollWidth <= innerWidth+1')
            expect(query('.profile-card')).to_have_count(10)
        for width in (768, 1440):
            page.set_viewport_size({'width':width, 'height':900})
            check_chapter_spacing(page)
            expect(query('.catalog.stacked')).to_have_count(1)
            if language != 'en':
                tops = query('.project-caption p').evaluate_all(
                    'els => els.map(el=>el.getBoundingClientRect().top)')
                assert max(tops)-min(tops)<1, (language, width, tops)
                assert query('#publications-title').evaluate(
                    'el => el.offsetHeight < 1.1 * parseFloat(getComputedStyle(el).lineHeight)')
        page.set_viewport_size({'width':390, 'height':844})
        query('#catalogue button').last.click()
        expect(query('.profile-card')).to_have_count(3)
        query('#catalogue button').first.click()
        query('.watch').click()
        film = page.frame_locator('iframe')
        film.locator('[data-chapter="4"]').click()
        if language != 'en':
            expect(film.locator('#mobile-title')).to_have_text(COPY[language]['film.4.title'])
        query('.panel-bar button').click()
        query('#home .word').first.click()
        page.evaluate('window.scrollTo({top:0,behavior:"instant"})')
    query('#publications .paper').first.click()
    heading = query('#publications-detail-title')
    original = heading.inner_text()
    for language in ('de', 'fr', 'ta', 'en'):
        switch(language)
        expect(heading).to_have_text(original)
        expect(heading).to_be_in_viewport()
        for width in (320, 375, 390):
            page.set_viewport_size({"width":width, "height":844})
            assert query('#publications .rbar').evaluate(
                "bar => bar.offsetHeight < 75 && bar.scrollWidth <= bar.clientWidth + 1"
            ), (language, width)
            assert query('#publications dt').evaluate_all(
                "labels => labels.every(el => el.scrollWidth <= el.clientWidth + 1)"
            ), (language, width)
    query('#publications .rbar > button').click()
    expect(query('#publications .paper').first).to_be_focused()
    query('#people [data-entry="3"]').click()
    title = query('#people-detail-title')
    expect(title).to_be_in_viewport()
    for language in ('ta','fr','de'):
        switch(language)
        expect(title).to_be_in_viewport()
        expect(title).to_contain_text('Maissa')
    query('#people .rbar > button').click()
    expect(query('#people .overview')).to_be_visible()
    expect(query('html')).to_have_attribute('lang', 'de')
    page.reload()
    expect(query('h1')).to_have_text(COPY['de']['hero'])
    assert not errors, errors
    page.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('target', nargs='?', default='http://127.0.0.1:5187/')
    target = parser.parse_args().target
    url = target if target.startswith('http') else Path(target).resolve().as_uri()
    with sync_playwright() as pw:
        for engine in (pw.chromium, pw.webkit):
            browser = engine.launch()
            check(browser, url)
            print(engine.name, 'mobile, four languages passed', flush=True)
            browser.close()
