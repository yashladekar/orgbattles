import fs from "node:fs";
import { createRequire } from "node:module";
// Reuse the bundler from the locked Vitest → Vite dependency chain.
const local = createRequire(import.meta.url);
const vite = createRequire(
  createRequire(local.resolve("vitest")).resolve("vite"),
);
const esbuild = vite("esbuild");
fs.mkdirSync("build", { recursive: true });
const out = esbuild.buildSync({
  stdin: {
    contents:
      'import {createRoot} from "react-dom/client";import Studio from "./src/studio/Studio";createRoot(document.getElementById("app")).render(<Studio offline/>)',
    resolveDir: process.cwd(),
    loader: "tsx",
  },
  outdir: "offline",
  bundle: true,
  write: false,
  jsx: "automatic",
  minify: true,
  define: { "process.env.NODE_ENV": '"production"' },
}).outputFiles;
const licenses = ["react", "react-dom"]
  .map((p) => fs.readFileSync("node_modules/" + p + "/LICENSE", "utf8"))
  .join("\n");
const get = (ext) => out.find((f) => f.path.endsWith(ext)).text;
fs.writeFileSync(
  "build/OrgBattle-Studio.html",
  '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>OrgBattle • Founder Studio</title><!--' +
    licenses +
    "--><style>body,h1,p{margin:0}body{background:#141428}" +
    get(".css") +
    '</style><div id="app"></div><script>' +
    get(".js").replace(/<\/script/gi, "<\\/script") +
    "</script></html>",
);
