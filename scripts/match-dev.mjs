// Local-only browser harness. No server, API calls or production route.
import fs from "node:fs";
import { createRequire } from "node:module";
const local = createRequire(import.meta.url);
const vite = createRequire(
  createRequire(local.resolve("vitest")).resolve("vite"),
);
const { outputFiles } = await vite("esbuild").build({
  entryPoints: ["scripts/match-dev.tsx"],
  outdir: "match-dev",
  bundle: true,
  write: false,
  jsx: "automatic",
  minify: true,
  define: { "process.env.NODE_ENV": '"production"' },
  plugins: [
    {
      name: "browser-uuid",
      setup(b) {
        b.onResolve({ filter: /^node:crypto$/ }, () => ({
          path: "uuid",
          namespace: "local",
        }));
        b.onLoad({ filter: /.*/, namespace: "local" }, () => ({
          contents:
            "export const randomUUID=()=>globalThis.crypto.randomUUID()",
        }));
      },
    },
  ],
});
const asset = (ext) => outputFiles.find((f) => f.path.endsWith(ext)).text;
const licenses = ["react", "react-dom"]
  .map((pkg) => fs.readFileSync("node_modules/" + pkg + "/LICENSE", "utf8"))
  .join("\n");
fs.mkdirSync("build", { recursive: true });
fs.writeFileSync(
  "build/OrgBattle-Match-Dev.html",
  `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'none'"><title>OrgBattle • Local matchmaking</title><!--${licenses}--><style>${asset(".css")}</style><div id="app"></div><script>${asset(".js").replace(/<\/script/gi, "<\\/script")}</script></html>`,
);
