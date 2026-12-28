import { handleWar } from "../../src/studio/wars";
import { createServer } from "node:http";
import { randomBytes } from "node:crypto";
import { networkInterfaces } from "node:os";
import { valid } from "./progress";
import { inspect } from "./career";
import { type Graph } from "./engine";
declare const OFFICE_HTML: string;
const path = "/" + randomBytes(18).toString("hex");
const lan = process.argv.includes("--lan");
const port = Number(process.env.PORT || 4173);
const peers = new Map<
  string,
  { id: string; desk: number; job: number; seen: number }
>();
const boards = new Map<
  number,
  {
    revision: number;
    graph: Graph;
    rush: boolean;
    by: string;
    stage: number;
    shipped: boolean;
  }
>();
const credits: { people: string[]; skills: string[] }[] = [];
const wins = [0, 0, 0, 0];
const server = createServer(async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Referrer-Policy", "same-origin");
  const war = req.url === path + "/wars";
  if (req.url !== path && !war) {
    res.writeHead(404).end();
    return;
  }
  if (req.method === "GET" && !war) {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.end(OFFICE_HTML);
    return;
  }
  if (
    req.method !== "POST" ||
    req.headers.origin !== "http://" + req.headers.host ||
    req.headers["content-type"] !== "application/json"
  ) {
    res.writeHead(403).end();
    return;
  }
  try {
    let raw = "";
    for await (const buf of req) {
      raw += buf;
      if (raw.length > 12000) throw Error();
    }
    if (war) {
      const result = handleWar(JSON.parse(raw));
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify(result));
      return;
    }
    const { id, desk, job, graph, rush, revision, stage, shipped } =
      JSON.parse(raw);
    if (
      typeof id !== "string" ||
      !/^[a-f0-9]{12}$/.test(id) ||
      !Number.isInteger(desk) ||
      desk < -1 ||
      desk > 6 ||
      !Number.isInteger(job) ||
      job < 0 ||
      job > 3
    )
      throw Error();
    const now = Date.now();
    for (const [key, v] of peers) if (now - v.seen > 9000) peers.delete(key);
    if (peers.size >= 8 && !peers.has(id)) {
      res.writeHead(429).end();
      return;
    }
    peers.set(id, { id, desk, job, seen: now });
    const current = boards.get(job);
    if (graph) {
      if (
        !valid(graph) ||
        typeof rush !== "boolean" ||
        typeof shipped !== "boolean" ||
        !Number.isInteger(stage) ||
        stage < 0 ||
        stage > 3
      )
        throw Error();
      if (revision !== (current?.revision ?? 0)) res.statusCode = 409;
      else {
        if (shipped) {
          const review = inspect(graph, job, stage, rush);
          if (stage !== wins[job] || !review.ok) throw Error();
          const people = [id];
          if (
            current &&
            !current.shipped &&
            JSON.stringify(current.graph) === JSON.stringify(graph)
          )
            people.push(current.by);
          credits.push({ people, skills: review.skills });
          wins[job]++;
        }
        boards.set(job, {
          revision: revision + 1,
          graph,
          rush,
          stage,
          by: id,
          shipped,
        });
      }
    }
    const earned = credits.filter((c) => c.people.includes(id));
    res.setHeader("Content-Type", "application/json");
    res.end(
      JSON.stringify({
        peers: [...peers.values()].filter((p) => p.id !== id),
        board: boards.get(job),
        earned: earned.length,
        skills: [...new Set(earned.flatMap((c) => c.skills))],
        wins,
      }),
    );
  } catch {
    res.writeHead(400).end();
  }
});
server.listen(port, lan ? "0.0.0.0" : "127.0.0.1", () => {
  console.log(
    "Private development office · stop with Ctrl+C. Share this link only with trusted players.",
  );
  console.log("http://127.0.0.1:" + port + path);
  if (lan)
    try {
      for (const addresses of Object.values(networkInterfaces()))
        for (const a of addresses ?? [])
          if (!a.internal && a.family === "IPv4")
            console.log("http://" + a.address + ":" + port + path);
    } catch {
      console.log(
        "Replace 127.0.0.1 with the host’s LAN address for other devices.",
      );
    }
});
