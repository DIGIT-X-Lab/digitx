import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { datasets } from "../c1/resources/datasets.js";

const origin = "https://thedigitxlab.com/";
const target = process.argv[2];
const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");
const json = async path => JSON.parse(await read(path));

// The SPA also returns 200 for missing paths. Check the MIME type and the
// actual content, both on disk and optionally at a preview or live URL.
async function page(path) {
  const built = await read("dist/" + (path || "index.html"));
  if (!target) return built;
  const response = await fetch(new URL(path, target), { signal: AbortSignal.timeout(15000) });
  assert.equal(response.status, 200, path);
  const type = response.headers.get("content-type")?.split(";")[0];
  const types = path.endsWith(".md") ? ["text/markdown"] : path.endsWith(".txt") ? ["text/plain"]
    : path.endsWith(".xml") ? ["text/xml", "application/xml"] : ["text/html"];
  assert(types.includes(type), `${path} returned ${type}`);
  const body = await response.text();
  if (path) assert(body === built, `Deployed ${path} differs from the local build`);
  return body;
}

const html = await page("");
const guide = await page("llms.txt");
assert.match(guide, /^# DIGITX Lab\n\n> /);
assert.match(html, /rel="describedby" href="\/llms.txt"/);
assert.match(html, /<noscript>[\s\S]*href="\/index.md"[\s\S]*<\/noscript>/);
const org = JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1]);
assert.equal(org.url, origin);
assert.equal(org["@type"], "ResearchOrganization");
assert((await page("robots.txt")).includes("Sitemap: " + origin + "sitemap.xml"));
const sitemap = await page("sitemap.xml");
assert(!sitemap.includes("#"));

const paths = [...guide.matchAll(/^- \[.+?\]\((.+?)\)$/gm)].map(([, href]) => {
  const url = new URL(href);
  assert.equal(url.origin + "/", origin);
  assert(!url.search && !url.hash);
  return url.pathname.slice(1);
});
const pages = {};
for (const path of [...paths, "index.md"]) {
  const text = await page(path);
  assert(text.startsWith("# "), path);
  assert.doesNotMatch(text, /<!doctype|<script|CONTENT REQUIRED|NOT PUBLIC|VERIFY:|storyDraft|plannedLicence|\bundefined\b|\[object Object\]/i);
  pages[path] = text;
}
assert.equal(pages["llms-full.txt"], pages["index.md"]);
for (const lang of ["en", "de", "fr", "ta"]) {
  const path = lang === "en" ? "index.md" : `index.${lang}.md`;
  const headline = lang === "en" ? (await json("c1/data/home.json")).headline : (await json(`c1/i18n/${lang}.json`)).hero;
  assert(html.includes(`href="/${path}" type="text/markdown" hreflang="${lang}"`));
  assert(pages[path].includes(headline), path);
  assert(sitemap.includes(`<loc>${origin}${lang === "en" ? "" : "?lang=" + lang}</loc>`));
  assert.equal(pages[path].match(/^## /gm).length, 9);
}
for (const id of ["research", "tools", "datasets", "projects", "publications", "people", "opportunities", "contact", "news"]) {
  const section = pages[id + ".md"];
  assert(section?.includes(origin), id);
  const body = section.split("\n\n").slice(2).join("\n\n").trim().replace(/^##/gm, "###");
  assert(body && pages["index.md"].includes(body), id);
}
assert(pages["contact.md"].includes("mailto:" + org.email));
for (const dataset of datasets) {
  assert(pages["datasets.md"].includes(dataset.href));
  if (dataset.terms) assert(pages["datasets.md"].includes(dataset.terms));
}
const tools = pages["tools.md"].split(/^## /m).slice(1);
assert(tools.length, "Empty software catalogue");
for (const tool of tools) {
  if (tool.includes("Not yet publicly available.")) {
    assert(tool.includes("mailto:" + org.email));
    assert.doesNotMatch(tool, /github\.com|Apache-|GPL-/);
  } else {
    assert.match(tool, /https:\/\/github\.com\//);
  }
}
const { exclude } = await json("src/data/publications-curation.json");
const papers = (await json("src/data/publications.json")).filter(p => !Object.hasOwn(exclude, p.paperId));
const records = pages["publications.md"].split(/^## /m).slice(1);
assert.equal(records.length, papers.length);
for (const [i, paper] of papers.entries()) {
  const record = records[i];
  assert(record.includes("#publications/" + (paper.pubmedId || encodeURIComponent(paper.paperId))));
  if (paper.pubmedId) assert(record.includes("https://pubmed.ncbi.nlm.nih.gov/" + paper.pubmedId + "/"));
  if (paper.doi) {
    // The curated DOI can override the imported value. Check the actual link
    // against the identifier displayed alongside this specific record.
    const doi = record.match(/\[DOI (10\.[^\]]+)\]\((https:\/\/doi\.org\/[^)]+)\)/);
    assert(doi && decodeURI(doi[2]) === "https://doi.org/" + doi[1], paper.paperId);
  }
}
console.log(`${target || "dist/"} passed. ${paths.length} guide links, four languages, ${tools.length} tools, ${datasets.length} datasets and ${papers.length} publications checked.`);
