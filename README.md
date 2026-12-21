# DIGITX Lab

Website of DIGITX, Department of Radiology, LMU University Hospital.

Live website: [thedigitxlab.com](https://thedigitxlab.com).

React, TypeScript and Vite, with shared typography and CSS in `src/site/` and Framer Motion for interactions. This is a static website; its scientific demonstrations use precomputed assets.

## Website

The public entry in `src/main.tsx` maps existing bookmarks and loads the multilingual [C1 application](c1/README.md). Edit the public experience in `c1/` and the shared records in `src/content/` and `src/data/`. The former homepage in `src/App.tsx` is retired. The optional offline export shares the same components.

## Development

Requires Node.js 20 or later.

```sh
npm ci
npm run dev
```

Approved editorial copy lives in `editorial/` and `src/content/`. Team, job and publication records live in `src/data/`. Read `AGENTS.md` and `DESIGN.md` before changing the site.

## Build and deployment

```sh
npm run build
npm run preview
```

The build checks typography and prepares the vendored animation assets before creating `dist/`. Vercel deploys the `main` branch to the existing live domain; feature branches receive preview deployments.

The public site serves English, German, French and Tamil from the same build. Use `?lang=de`, `?lang=en`, `?lang=fr` or `?lang=ta` to share a language-specific URL. Only approved web portraits belong in the repository.

## Reading the site without JavaScript

The [agent guide](https://thedigitxlab.com/llms.txt) links to nine English topics and the full site in each language. The public Vite build generates these files from the same approved content as the interactive site. The English `/index.md` and `/llms-full.txt` have identical content. The homepage advertises the guide and Markdown alternatives, and contains the lab’s structured data.

Edit `public/llms.txt` when adding topics. Keep public field selection in `src/agent-pages.ts` aligned with the C1 chapters. The Vite plugin in `scripts/agent-pages-plugin.ts` also serves the files during development. Publication and news refreshes take effect on the next build.

`npm run build` checks the generated files before deployment. Run `node scripts/check-agent-pages.mjs http://localhost:4173/` to compare response types and file contents with the build. The same check works with the production URL.

## Verification

```sh
npm run lint
npx tsc --noEmit -p tsconfig.app.json
npx tsc --noEmit -p tsconfig.node.json
node --test scripts/test-publication-import.mjs scripts/test-publication-archive.mjs scripts/test-story-playback.mjs scripts/test-story-evidence.mjs
```

With the production build served by `npm run preview`, run the browser checks from a second terminal.

```sh
npm run test:c1 -- http://localhost:4173/
python3 scripts/check-c1-languages.py http://localhost:4173/
python3 scripts/check-public-site.py http://localhost:4173/
```

Publication refresh and source rules are documented in `docs/publication-updates.md`.

## License

MIT
