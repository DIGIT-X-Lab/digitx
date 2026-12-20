# DIGITX Lab C1

The website and the review export share the application in this directory. Use `npm run dev` for the public entry, which includes the four-language menu and the existing site's URL mappings. The review entry is marked noindex and supports a self-contained export.

## Review and export

From the repository root with Node 20.19+ or 22.12+ and the locked dependencies installed with `npm ci`, run `npm run dev:c1`. Open [Home](http://127.0.0.1:5187/), [Research](http://127.0.0.1:5187/#research), [Open Source](http://127.0.0.1:5187/#tools), [Funded projects](http://127.0.0.1:5187/#projects), [Publications](http://127.0.0.1:5187/#publications) or [People](http://127.0.0.1:5187/#people). Changes reload while the server is running.

- `npm run build:c1` writes the review app to `dist-c1/`.
- `npm run export:c1` builds the same app and embeds its assets and film into `Preview.html`. Pass `-- "/absolute/path/to/Preview.html"` to write the reviewer's copy directly. Re-export after changes. Keep the original studies and videos as snapshots.
- `npm run test:c1` runs the browser checks against the build. Pass a URL or the exported file to test those directly, for example `npm run test:c1 -- Preview.html`. The local file check blocks HTTP requests.
- Install the browser test dependencies in a Python environment using `python3 -m pip install playwright` and `python3 -m playwright install chromium webkit`.

## Languages

Open [the opt-in preview](http://127.0.0.1:5187/?lang=en) or [compare all four mobile views](http://127.0.0.1:5187/studies/Mobile.html). English, German, French and Tamil use the same components and chapter links. The default C1 entry remains in English without the selector. The separate multilingual export remembers the last selection when storage is available. An explicit `lang` query takes priority.

The approved English content remains the source. Translations live in `c1/i18n/{de,fr,ta}.json`. Keep their keys identical. Short controls use the original label, while longer passages use stable content identifiers. Keep published titles, authors, journal names and technical identifiers intact. The film uses translated captions over the original illustrative material. Changes to English content require review of its translations before publication.

Run `VITE_C1_LANGUAGES=1 npm run export:c1 -- /path/to/Multilingual.html`. Copy `c1/studies/Mobile.html` alongside that file to view the same page in four independent phone frames. Run `python3 scripts/check-c1-languages.py` against the dev server or pass the exported HTML path to exercise the file offline.

## Where to make changes

- `App.jsx` composes the chapters, filters, project panels, news and detail dialogs. Shared editorial text and photography come from the parent site's content, data and public directories.
- `home/` contains the original SVG characters and the reading room. The hero responds to scrolling. Its headline lives in `data/home.json`, independently of the Research introduction. `projectMotions.js` supplies the sequences for the cards, expanded project pages and the [motion study](http://127.0.0.1:5187/studies/ProjectMotion.html). New gestures should start and end at the same resting pose. The study lets you replay any one movement in isolation.
- `ChapterReader.jsx` provides the full-width pages for Research, Funded projects, Publications and People. The fragment identifies the selected item, for example [BREZN](http://127.0.0.1:5187/#projects/brezn). Back and Escape return to the original entry. Paper links use the PubMed ID when available, for example [autoPET3](http://127.0.0.1:5187/#publications/43077934). The arrows follow the filtered results, including papers beyond the visible rows.
- `people/MemberPortrait.jsx` and `people/portraits.css` share a 4:5 crop between the roster and profiles. Use the approved light images. Keep the introduction as one continuous paragraph with the same type size as the other chapter introductions.
- The project row has a shared Play or Pause control. `ProjectMascot.jsx` follows a separate clock for each project that persists across page transitions. Each portrait stops outside the viewport, when the document is hidden or when a detail panel is open. Reduced motion starts on the still illustrations.
- `research/discovery.svg` is the split infinity mark. `research/marks.js` feeds the same paths to the hover lens, expanded view and related links. The other contours follow the existing identity artwork.
- `resources/` contains the Open Source catalogue, dataset marks, stationary ID cards, hover contours and validation email links. Its stylesheet also aligns the chapter introductions.
  Raster tool marks use lossless WebP copies in `public/brand/identities/`. When replacing a PNG, run `cwebp -lossless -q 100 -m 6 -exact NAME.png -o NAME.webp` in that directory. The offline export embeds the same WebP files. Research uses the vector paths in `research/`.
- `Drawer.tsx` and `styles/menu.css` manage navigation. `assets.js` resolves hosted media or embedded assets. The story film uses its C1 layout only when requested.
- Keep changes shared between the public entry and review. Use the export script for file previews so both builds share the same implementation.

## Publishing

- News and publications use the maintained feeds in `src/data/`. Follow [publication updates](../docs/publication-updates.md) when adding editorial summaries.
- Preserve inbound URLs in `src/public-links.ts`. Check the production entry, mobile layout, language changes and existing bookmarks using the [browser checks](../README.md#verification).
- Follow the [editorial checklist](../editorial/09-PUBLISHING-CHECKLIST.md) for new material. Vercel deploys the root build on main. The offline review HTML is never the deployment source.
