// Make a portable copy of the compiled C1 app. All UI comes from dist-c1.
import { readFileSync, readdirSync, renameSync, writeFileSync } from "node:fs";
import { resolve, extname } from "node:path";
import { build } from "vite";
import { createScene } from "../public/previews/digitx-story-scene.mjs";

const dist = resolve("dist-c1");
const read = (file) => readFileSync(resolve(dist, file), "utf8");
const escapeScript = (text) => text.replace(/<\/script/gi, "<\\/script");
const types = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".woff2": "font/woff2",
  ".webp": "image/webp",
};
function inline(file) {
  const mime = types[extname(file)];
  if (!mime) throw new Error("Unrecognised media type " + file);
  return (
    "data:" +
    mime +
    ";base64," +
    readFileSync(resolve(dist, file)).toString("base64")
  );
}

const font = "fonts/inter-latin-wght-normal.woff2";
const css = (file) => read(file).replaceAll("/" + font, inline(font));
const assets = {};
function addFiles(directory, accept) {
  for (const name of readdirSync(resolve(dist, directory)).filter(accept)) {
    const file = directory + "/" + name;
    assets["/" + file] = inline(file);
  }
}
addFiles(
  "brand/identities",
  (name) =>
    name.endsWith(".png") && !["discovery.png", "galah.png"].includes(name),
);
addFiles("portraits", (name) => name.endsWith("-web-light.jpg"));

// Keep the film isolated inside the same iframe used by the hosted page.
// Source the list of illustrations from the scene, including computed names.
const artwork = {};
for (const [, file, name] of createScene().markup.matchAll(
  /href="\/(illustrations\/anatomy\/([\w-]+)\.webp)"/g,
)) {
  artwork[name] ??= inline(file);
}
if (!Object.keys(artwork).length) throw new Error("Film artwork is missing");
const [story] = await build({
  configFile: false,
  publicDir: false,
  logLevel: "error",
  build: {
    write: false,
    lib: { entry: resolve(dist, "previews/digitx-story.mjs"), formats: ["es"] },
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});
const filmCode = story.output.find(
  (chunk) => chunk.type === "chunk" && chunk.isEntry,
).code;
const film = read("previews/digitx-story.html")
  .replace(/<link [^>]+>/g, "")
  .replace(
    /<script type="module"[^<]+<\/script>/,
    () =>
      "<style>" +
      css("previews/digitx-story.css") +
      "</style>" +
      '<script type="module">window.digitxInlineArt=' +
      JSON.stringify(artwork) +
      ";\n" +
      escapeScript(filmCode) +
      "\n</script>",
  );

const licences = [
  "dist-c1/fonts/Inter-OFL.txt",
  "dist-c1/previews/vendor/thinking-orbs/LICENSE",
  "dist-c1/previews/vendor/thinking-orbs/NOTICE.txt",
  ...["react", "react-dom", "scheduler"].map(
    (name) => "node_modules/" + name + "/LICENSE",
  ),
  ...["framer-motion", "motion-dom", "motion-utils"].map(
    (name) => "node_modules/" + name + "/LICENSE.md",
  ),
]
  .map((file) => readFileSync(file, "utf8"))
  .join("\n");
const media = JSON.stringify({ assets, film }).replaceAll("<", "\\u003c");
const page = read("index.html")
  .replace(
    /<link rel="stylesheet"[^>]*href="\/([^"]+)"[^>]*>/g,
    (_, file) => "<style>" + css(file) + "</style>",
  )
  .replace(
    /<script type="module"[^>]*src="\/([^"]+)"[^>]*><\/script>/,
    (_, file) =>
      '<script type="application/json" id="review-media">' +
      media +
      "</script>" +
      '<script type="module">' +
      escapeScript(read(file)) +
      "\n</script>",
  )
  .replace(
    "</body>",
    () => "<!--\n" + licences.replaceAll("-->", "-- >") + "\n--></body>",
  );
if (
  !page.includes('id="review-media"') ||
  page.includes('="/assets/') ||
  !film.includes("digitxInlineArt")
) {
  throw new Error("The generated page has unresolved assets");
}
const destination = resolve(process.argv[2] ?? "Preview.html");
if (extname(destination) !== ".html")
  throw new Error("Expected an HTML output path");
writeFileSync(destination + ".tmp", page);
renameSync(destination + ".tmp", destination);
console.log("Exported " + destination);
