import { build } from "esbuild";
import { resolve } from "node:path";
import type { Plugin } from "vite";

// Evaluate the content modules once, outside the browser bundle. Use production
// visibility rules even when serving the Markdown on the development server.
async function renderPages(root: string) {
  const { outputFiles, metafile } = await build({
    absWorkingDir: root,
    entryPoints: ["src/agent-pages.ts"],
    bundle: true,
    platform: "node",
    format: "esm",
    define: { "import.meta.env.DEV": "false" },
    metafile: true,
    write: false,
  });
  const code = Buffer.from(outputFiles[0].contents).toString("base64");
  const { files, organization }: { files: Record<string, string>, organization: object } =
    await import("data:text/javascript;base64," + code);
  const inputs = new Set(Object.keys(metafile.inputs).map(file => resolve(root, file)));
  return { files, inputs, organization };
}

export function agentPages(): Plugin {
  let pages: Awaited<ReturnType<typeof renderPages>>;
  return {
    name: "digitx-agent-pages",
    async configResolved(config) {
      pages = await renderPages(config.root);
    },
    async handleHotUpdate({ file, server }) {
      if (pages.inputs.has(file)) pages = await renderPages(server.config.root);
    },
    transformIndexHtml() {
      return [{
        tag: "script",
        attrs: { type: "application/ld+json" },
        children: JSON.stringify(pages.organization).replace(/</g, "\\u003c"),
        injectTo: "head",
      }];
    },
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const name = request.url?.split("?")[0].slice(1);
        if (!name || !Object.hasOwn(pages.files, name)) return next();
        const type = name.endsWith(".md") ? "text/markdown" : name.endsWith(".xml") ? "application/xml" : "text/plain";
        response.setHeader("Content-Type", type + "; charset=utf-8");
        response.end(pages.files[name]);
      });
    },
    generateBundle() {
      for (const [fileName, source] of Object.entries(pages.files)) {
        this.emitFile({ type: "asset", fileName, source });
      }
    },
  };
}
