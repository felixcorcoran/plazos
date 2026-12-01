// Builds the calculator into web/dist: one script, one stylesheet with the
// font, and the page. The library is bundled from source, so the page always
// matches the code in this repository.
import { copyFile, mkdir, rm } from "node:fs/promises";
import { build } from "esbuild";

const out = new URL("./dist/", import.meta.url);
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
await build({
  entryPoints: { app: "web/src/main.ts" },
  bundle: true,
  minify: true,
  format: "esm",
  target: "es2022",
  outdir: "web/dist",
  sourcemap: true,
});
await build({
  entryPoints: { app: "web/src/styles.css" },
  bundle: true,
  minify: true,
  outdir: "web/dist",
  loader: { ".woff2": "file", ".woff": "file" },
  assetNames: "fonts/[name]-[hash]",
});
for (const file of ["index.html", "og.png"])
  await copyFile(new URL(file, import.meta.url), new URL(file, out));
console.log("web/dist ready");
