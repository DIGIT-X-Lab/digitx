"""Check the production entry, old bookmarks and public feed in a real browser."""
import argparse
import json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
PAPERS = json.loads((ROOT / "src/data/publications.json").read_text())
EXCLUDED = json.loads((ROOT / "src/data/publications-curation.json").read_text())["exclude"]


def check(browser, base, mobile):
    page = browser.new_page(viewport={"width": 390, "height": 844} if mobile else
                            {"width": 1440, "height": 900}, has_touch=mobile,
                            is_mobile=mobile, reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append((r.status, r.url)) if r.status >= 400 else None)
    find = page.locator

    def visit(path, fragment=""):
        response = page.goto(base + path)
        if response is not None:  # Same-document fragment changes have no HTTP response.
            assert response.ok, (response.status, path)
        page.wait_for_function("id => location.hash.slice(1) === id", arg=fragment, timeout=6000)
        expect(find("html[data-site][data-multilingual]")).to_have_count(1)
        assert urlsplit(page.url).path == "/", page.url
        assert urlsplit(page.url).fragment == fragment, page.url
        assert "C1 Preview" not in page.title()
        expect(find('meta[name="robots"]')).to_have_attribute("content", "index, follow")
        page.evaluate("document.fonts.ready")
        assert page.evaluate('document.fonts.check("500 18px Inter")')
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
        for marker in ["CONTENT REQUIRED", "VERIFY:", "NOT PUBLIC"]:
            expect(find("body")).not_to_contain_text(marker)

    visit("/")
    assert not urlsplit(page.url).query
    expect(find(".lab-hero h1")).to_have_text(json.loads((ROOT / "c1/data/home.json").read_text())["headline"])
    find(".sm-toggle").click()
    expect(find(".language-picker button")).to_have_text(["English", "Deutsch", "Français", "தமிழ்"])
    page.keyboard.press("Escape")
    for path, target in [
        ("/research#systems", "research/systems"),
        ("/#brezn", "projects/brezn"),
        ("/people?lang=fr#maissa-monsour", "people/maissa-monsour"),
    ]:
        visit(path, target)
        chapter = target.split("/")[0]
        expect(find(f"#{chapter}-detail-title")).to_be_in_viewport()
    expect(find("html")).to_have_attribute("lang", "fr")
    expect(find("#people-detail-title")).to_contain_text("Maissa")
    for slug in ("moose", "lion", "galah"):
        visit("/tools/" + slug, "tools/" + slug)
        expect(find(f'.profile-card[data-kind="{slug}"]')).to_be_in_viewport()
        if not mobile:
            expect(find(".tool.chosen")).to_have_attribute("data-item", slug)
    visit("/careers/master-thesis", "opportunities")
    expect(find("#opportunities-title")).to_be_in_viewport()
    expect(find(".openings .job")).to_have_count(0)
    visit("/tools?lang=ta&view=datasets", "tools")
    expect(find("html")).to_have_attribute("lang", "ta")
    expect(find(".resource-options button").last).to_have_attribute("aria-pressed", "true")
    visit("/publications", "publications")
    archive = find("#publications")
    reader = archive.locator(".reading-area")
    search = archive.locator("input")
    papers = [p for p in PAPERS if p["paperId"] not in EXCLUDED and p.get("pubmedId")]
    for paper in papers:
        search.fill(paper["title"][:45])
        row = archive.locator(".paper").first
        expect(row).to_be_visible()
        row.click()
        pmid = paper["pubmedId"]
        expect(reader.locator("#publications-detail-title")).to_be_in_viewport()
        assert urlsplit(page.url).fragment == "publications/" + pmid
        expect(find("dialog[open]")).to_have_count(0)
        expect(reader.locator(f'a[href="https://pubmed.ncbi.nlm.nih.gov/{pmid}/"]')).to_have_count(1)
        if paper.get("doi"):
            expect(reader.locator('a[href="https://doi.org/' + paper["doi"] + '" i]')).to_have_count(1)
        expect(reader.locator(".rbar > div")).to_have_count(0)
        reader.locator(".rbar > button").click()
        expect(search).to_have_value(paper["title"][:45])
        expect(row).to_be_focused()

    # Paging through matching papers leaves the expanded archive intact.
    search.fill("")
    years = [str(p["year"]) for p in papers]
    year = max(set(years), key=years.count)
    archive.locator(".filters button").filter(has_text=year).click()
    archive.locator(".archive-end button").click()
    rows = archive.locator(".paper")
    count = rows.count()
    assert count > 5
    origin = rows.nth(5)
    origin.evaluate("el => el.scrollIntoView({block:'center', behavior:'instant'})")
    y = page.evaluate("scrollY")
    origin.click()
    expect(reader.locator(".rbar > div span")).to_contain_text("06")
    page.keyboard.press("ArrowRight")
    expect(reader.locator(".rbar > div span")).to_contain_text("07")
    expect(reader.locator("dd").nth(1)).to_have_text(year)
    page.keyboard.press("Escape")
    expect(origin).to_be_focused()
    expect(rows).to_have_count(count)
    assert abs(page.evaluate("scrollY") - y) <= 2
    expect(archive.locator(".filters [aria-pressed=true]")).to_have_text(year)

    pmid = papers[0]["pubmedId"]
    visit("/?lang=en#publications/" + pmid, "publications/" + pmid)
    expect(reader.locator("#publications-detail-title")).to_be_in_viewport()
    reader.locator(".rbar > button").click()
    expect(find("#publications-title")).to_be_in_viewport()
    visit("/contact", "contact")
    expect(find("footer")).to_be_in_viewport()
    assert not errors, errors
    page.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("url")
    args = parser.parse_args()
    with sync_playwright() as pw:
        for engine, mobile in ((pw.chromium, False), (pw.webkit, True)):
            browser = engine.launch()
            check(browser, args.url.rstrip("/"), mobile)
            print(engine.name, "mobile" if mobile else "desktop", "production links and papers passed", flush=True)
            browser.close()
