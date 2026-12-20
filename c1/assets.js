// The normal Vite build serves public files by URL. A local file export
// embeds only the assets it needs, so it can also work without a server.
const bundle = document.getElementById("review-media");
const media = bundle ? JSON.parse(bundle.textContent) : null;

export const publicAsset = (path) => media?.assets[path] ?? path;
export const identity = (slug) =>
  publicAsset("/brand/identities/" + slug + ".webp");
export const approachFilm = media
  ? { srcDoc: media.film }
  : { src: "/previews/digitx-story.html?layout=c1" };
