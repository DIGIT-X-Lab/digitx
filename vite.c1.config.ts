import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "node:path";

// A separate noindex entry keeps offline exports independent of public routing.
export default defineConfig({
  root: path.resolve(__dirname, "c1"),
  publicDir: path.resolve(__dirname, "public"),
  plugins: [react()],
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  server: { host: "127.0.0.1", port: 5187, strictPort: true },
  build: {
    outDir: path.resolve(__dirname, "dist-c1"),
    emptyOutDir: true,
    target: "es2020",
    modulePreload: false,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});
