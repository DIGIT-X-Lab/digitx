import { navRedesign } from "./content/site";
import { research } from "./content/research";
import { projects } from "./content/projects";
import { researchers } from "./content/researchers";
import { tools } from "./content/tools";

// Older links used the item ID alone, with or without a section path.
// Use the actual directory IDs so adding a new researcher needs no route edit.
const chapterById = new Map<string, string>();
for (const area of research.areas) chapterById.set(area.id, "research");
for (const project of projects) chapterById.set(project.id, "projects");
for (const person of researchers) chapterById.set(person.id, "people");

function canonicalise() {
  const url = new URL(location.href);
  const [section, slug] = url.pathname.split("/").slice(1);
  const id = url.hash.slice(1) || slug;
  const chapter = chapterById.get(id);
  if (section === "careers") {
    // All previously advertised posts have closed.
    url.hash = "opportunities";
  } else if (section === "tools" && slug) {
    url.hash = tools.some(tool => tool.slug === slug) ? "tools/" + slug : "tools";
    if (url.searchParams.get("view") === "datasets") url.searchParams.delete("view");
  } else if (chapter) {
    url.hash = chapter + "/" + id;
  } else if (section === "news") {
    url.hash = "news";
  } else if (navRedesign.some(entry => entry.id === section)) {
    url.hash ||= section;
  } else if (section && section !== "redesign" && section !== "index.html") {
    return;
  }
  url.pathname = "/";
  if (url.href !== location.href) history.replaceState(history.state, "", url);
}

canonicalise();
window.addEventListener("hashchange", canonicalise);
