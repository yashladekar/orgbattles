// Local-only browser harness. No server, API calls or production route.
import fs from "node:fs";
import { createRequire } from "node:module";
const local = createRequire(import.meta.url);
const vite = createRequire(
  createRequire(local.resolve("vitest")).resolve("vite"),
);
const { outputFiles } = await vite("esbuild").build({
  entryPoints: ["scripts/foundry/app.tsx"],
  outdir: "foundry",
  bundle: true,
  write: false,
  jsx: "automatic",
  minify: true,
  define: {
    "process.env.NODE_ENV": '"production"',
    __GUILD_STYLE__: JSON.stringify(
      fs.readFileSync("src/app/globals.css", "utf8") +
        "\n" +
        fs.readFileSync("src/app/hq/guild.css", "utf8"),
    ),
  },
});
const asset = (ext) => outputFiles.find((f) => f.path.endsWith(ext)).text;
const licenses = ["react", "react-dom"]
  .map((pkg) => fs.readFileSync("node_modules/" + pkg + "/LICENSE", "utf8"))
  .join("\n");
fs.mkdirSync("build", { recursive: true });
fs.writeFileSync(
  "build/OrgBattle-Foundry.html",
  `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'none'"><title>OrgBattle • Foundry</title><!--${licenses}--><style>${asset(".css")}</style><div id="app"></div><script>${asset(".js").replace(/<\/script/gi, "<\\/script")}</script></html>`,
);

// Self-contained static preview, with the network lobby disabled.
fs.mkdirSync("build/preview", { recursive: true });
fs.writeFileSync(
  "build/preview/index.html",
  fs
    .readFileSync("build/OrgBattle-Foundry.html", "utf8")
    .replace('<html lang="en">', '<html lang="en" data-preview="offline">'),
);

// The optional room host embeds the same client. The offline file stays network-free.
const html = fs
  .readFileSync("build/OrgBattle-Foundry.html", "utf8")
  .replace("connect-src 'none'", "connect-src 'self'")
  .replace('<html lang="en">', '<html lang="en" data-room="yes">');
await vite("esbuild").build({
  entryPoints: ["scripts/foundry/host.ts"],
  outfile: "build/OrgBattle-Room.cjs",
  platform: "node",
  bundle: true,
  define: { OFFICE_HTML: JSON.stringify(html) },
});
