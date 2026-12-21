// Server-side only. Select the same public fields as the C1 chapters. The
// underlying records also contain drafts, review notes and planned licences.
import hero from "../c1/data/home.json";
import de from "../c1/i18n/de.json";
import fr from "../c1/i18n/fr.json";
import ta from "../c1/i18n/ta.json";
import { datasets } from "../c1/resources/datasets";
import { contactPage } from "./content/contact";
import { endingPreviewCopy } from "./content/ending-preview";
import { home } from "./content/home";
import { peoplePage } from "./content/people";
import { projects, projectsPage } from "./content/projects";
import { publicationsPage } from "./content/publications";
import { research, researchExperience } from "./content/research";
import { researchers } from "./content/researchers";
import { contactEmail, identity, legal, profiles } from "./content/site";
import { toolGuides } from "./content/tool-guides";
import { toolValidation, validationContactHref } from "./content/tool-validation";
import { tools, toolsPage } from "./content/tools";
import { affiliations } from "./data/affiliations";
import { jobs } from "./data/jobs";
import news from "./data/news.json";
import { publications } from "./data/publications";
import { cleanVenueName } from "./site/redesign/venue";

const origin = "https://thedigitxlab.com/";
const languages = { en: {}, de, fr, ta };
type Language = keyof typeof languages;
type Part = string | false | undefined;
const blocks = (...lines: Part[]) => lines.filter(Boolean).join("\n\n");
const row = (...items: Part[]) => items.filter(Boolean).join(" · ");

export const organization = {
  "@context": "https://schema.org",
  "@type": "ResearchOrganization",
  name: "DIGITX Lab",
  alternateName: "DIGITX",
  description: hero.headline,
  url: origin,
  email: contactEmail,
  sameAs: [profiles.github],
  parentOrganization: { "@type": "Organization", name: affiliations.radiology },
};

// Paper and news titles can come from automated feeds. Preserve isotope
// notation such as [18F] while keeping imported text out of link syntax.
function plain(value: string) {
  return value.replace(/\s+/g, " ").replace(/[\\<>`*]/g, "\\$&").replace(/\](?=\()/g, "\\]");
}

function link(label: string, href?: string) {
  if (!href || !/^(https:\/\/|mailto:)/.test(href)) return "";
  const url = new URL(href).href.replace(/\(/g, "%28").replace(/\)/g, "%29");
  return `[${label}](${url})`;
}

function renderSite(lang: Language) {
  const messages: Record<string, string> = languages[lang];
  const t = (text: string, key = text) =>
    Object.prototype.hasOwnProperty.call(messages, key) ? messages[key] : text;
  const site = origin + (lang === "en" ? "" : "?lang=" + lang);
  const title = (label: string, id: string) => "### " + link(label, site + "#" + id);
  const affiliation = (name: string) => name.split(", ").map(part => t(part)).join(", ");
  const openings = peoplePage.opportunities;
  const mail = link(contactEmail, "mailto:" + contactEmail);

  const intro = blocks(
    "# " + link(organization.name, site),
    row(organization.alternateName, affiliation(affiliations.radiology)),
    t(hero.headline, "hero"),
  );
  const chapters = {
    research: [
      t(research.title),
      t(home.opening.title, "research.question"),
      ...research.areas.map(area => blocks(
        title(t(area.title), "research/" + area.id),
        ...area.intro.map((paragraph, i) => t(paragraph, `area.${area.id}.${i}`)),
        area.id === "physiology" && link("ENHANCE.PET", researchExperience.physiology.enhance.href),
      )),
    ],
    tools: [
      t("Software"),
      t(toolsPage.intro, "tools.intro"),
      lang === "en" ? toolsPage.localNote : "",
      ...tools.filter(tool => tool.status === "released" || tool.status === "validation").map(tool => {
        const guide = toolGuides[tool.slug];
        const released = tool.status === "released";
        return blocks(
          title(tool.name, "tools/" + tool.slug),
          t(tool.summary || tool.function, "tool." + tool.slug),
          row(t(tool.interface), released ? tool.licence : t(toolValidation.availability)),
          released && lang === "en" && guide?.scope,
          released ? row(
            link("GitHub", tool.repo), link(t("Docs"), guide?.docs),
            link(t(guide?.citation?.kind === "Paper" ? "Paper" : "Record"), guide?.citation?.href),
          ) : link(t("Help us validate {tool}").replace("{tool}", tool.name), validationContactHref(tool.name)),
        );
      }),
    ],
    datasets: [
      t("Datasets"),
      ...datasets.map(item => blocks(
        "### " + item.name,
        t(item.summary, "tool." + item.slug),
        row(t("{count} studies").replace("{count}", String(item.studies)), item.format),
        row(link(item.access, item.href), link(t("Paper"), item.paper), link(t("Terms"), item.terms)),
      )),
    ],
    projects: [
      t(projectsPage.title),
      t(projectsPage.intro, "projects.intro"),
      ...projects.map(project => blocks(
        title(project.name, "projects/" + project.id),
        t(project.descriptor, "project." + project.id),
        t(project.body, "detail." + project.id),
        project.fields.filter(field => field.value)
          .map(({ label, value }) => `- **${t(label)}** · ${t(value)}`).join("\n"),
      )),
    ],
    publications: [
      t(publicationsPage.title),
      t(publicationsPage.intro, "publications.intro"),
      ...publications.map(paper => {
        const { note, pubmedId } = paper;
        const doi = note?.doi || paper.doi;
        const id = pubmedId || encodeURIComponent(paper.paperId);
        return blocks(
          "### " + plain(paper.title),
          row(cleanVenueName(plain(paper.venue)), paper.year && t("Issue year") + " " + paper.year),
          (note?.authors || paper.authors).map(plain).join(", "),
          note?.summary && t(note.summary, paper.paperId),
          note?.affiliationNote,
          row(
            doi && link("DOI " + doi, "https://doi.org/" + doi),
            pubmedId && link("PubMed " + pubmedId, "https://pubmed.ncbi.nlm.nih.gov/" + pubmedId + "/"),
            link("DIGITX", site + "#publications/" + id),
          ),
        );
      }),
    ],
    people: [
      t(peoplePage.title),
      t(peoplePage.intro, "people.intro"),
      ...researchers.filter(person => person.portrait?.status === "approved").map(person => blocks(
        title(person.name, "people/" + person.id),
        row(t(peoplePage.roster[person.membership ?? "core"]),
          person.roleLabel !== person.role && t(person.roleLabel),
          t(person.role, person.id === "maissa-monsour" ? "doctoral.f" : person.role),
          affiliation(person.affiliation)),
        row(...person.profiles.map(profile => link(profile.label, profile.href))),
        ...person.responses.filter(answer => answer.status === "approved").map(answer =>
          blocks("#### " + t(answer.question), t(answer.answer, person.id + "." + answer.id))),
      )),
    ],
    opportunities: [
      t(openings.title),
      t(endingPreviewCopy.cultureStatement, "culture"),
      ...jobs.map(job => blocks(
        "### " + row(job.title, t(openings.open)), job.shortDescription, ...job.fullDescription,
        job.requirements.length > 0 && "#### " + t("Requirements"), ...job.requirements,
        job.niceToHave?.length > 0 && "#### " + t("Nice to have"), ...(job.niceToHave ?? []),
        "#### " + t("How to apply"), job.applicationInstructions, mail,
      )),
      ...openings.categories.filter(category => !jobs.some(job => job.category === category.id))
        .map(category => row(t(category.title), t(openings.closed))),
    ],
    contact: [
      t("Contact"),
      t(contactPage.title),
      t(contactPage.body, "contact.body"),
      row(mail, link("GitHub", profiles.github)),
      row(...legal.map(item => link(t(item.label), item.href))),
    ],
    news: [
      t("News"),
      ...news.map(item => {
        const curated = item.type === "team" || item.type === "grant";
        const action = item.type === "publication" ? "Read paper" : item.type === "release" ? "GitHub" : "Visit the funder";
        return blocks(
          "### " + row(item.date, plain(curated ? t(item.title, "news." + item.date) : item.title)),
          plain(curated ? t(item.description, "story." + item.date) : item.description),
          link(t(action), item.link),
        );
      }),
    ],
  };
  return { site, intro, chapters };
}

export const files: Record<string, string> = {};
const urls: string[] = [];
for (const lang of Object.keys(languages) as Language[]) {
  const { site, intro, chapters } = renderSite(lang);
  const sections = [];
  for (const [id, [label, ...body]] of Object.entries(chapters)) {
    const url = new URL(site);
    if (id === "datasets") url.searchParams.set("view", "datasets");
    url.hash = id === "datasets" ? "tools" : id;
    const heading = link(label, url.href);
    sections.push(blocks("## " + heading, ...body));
    if (lang === "en") {
      files[id + ".md"] = blocks("# DIGITX Lab · " + heading, identity, ...body).replace(/^###/gm, "##") + "\n";
    }
  }
  files[lang === "en" ? "index.md" : `index.${lang}.md`] = blocks(intro, ...sections) + "\n";
  urls.push(`  <url><loc>${site}</loc></url>`);
}
files["llms-full.txt"] = files["index.md"];
files["sitemap.xml"] = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...urls, "</urlset>", "",
].join("\n");
