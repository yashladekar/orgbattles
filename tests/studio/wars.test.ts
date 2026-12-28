import { it, expect, afterEach } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { createPool } from "../../src/studio/wars";
import {
  example,
  inspect,
  restoreDiagram,
} from "../../src/app/hq/architecture";
const dirs: string[] = [];
function temp() {
  const dir = mkdtempSync(join(tmpdir(), "orgwar-"));
  dirs.push(dir);
  return dir;
}
afterEach(() => {
  for (const dir of dirs.splice(0))
    rmSync(dir, { recursive: true, force: true });
});
const a = "a".repeat(32),
  b = "b".repeat(32);
const queue = (key: string) => ({
  action: "queue" as const,
  key,
  defense: "OB1-162112120-0-1",
});
it("keeps orders private, settles once and resumes from disk", () => {
  const dir = temp();
  let run = createPool(dir);
  expect(run(queue(a), 0).queued).toBe(true);
  expect(run(queue(a), 1).war).toBeNull();
  const match = run(queue(b), 2).war!;
  expect(JSON.stringify(match)).not.toContain(a);
  let response;
  for (let i = 0; i < 3; i++) {
    const cmd = {
      action: "attack" as const,
      id: match.id,
      mask: 1 << i,
      round: i,
      key: a,
    };
    run(cmd, 3);
    expect(() => run(cmd, 4)).toThrow();
    run = createPool(dir);
    const waiting = run({ key: b, action: "read" }, 5).war!;
    expect(waiting.ready).toBe(true);
    expect(waiting.theirs).toHaveLength(i);
    if (i === 1) expect(() => run({ ...cmd, key: b, mask: 1 }, 5)).toThrow();
    response = run({ ...cmd, key: b }, 6);
  }
  expect(response!.history[0].result).toBe("Draw");
  expect(
    createPool(dir)({ action: "read", key: a }, 7).history[0].own,
  ).toHaveLength(3);
});
it("expires stale searches and wars and rejects invalid deployments", () => {
  const run = createPool(temp());
  expect(() => run({ ...queue(a), defense: "garbage" }, 0)).toThrow();
  run(queue(a), 0);
  expect(run(queue(b), 31000).queued).toBe(true);
  run({ action: "leave", key: b }, 31001);
  expect(run(queue(a), 31002).queued).toBe(true);
  const w = run(queue(b), 31003).war!;
  expect(run({ action: "read", key: a }, w.until).history[0].result).toBe(
    "Draw",
  );
});
it("traces branches and catches bypasses, cycles, dead ends and missing libraries", () => {
  const g = example();
  expect(inspect(g).paths).toHaveLength(2);
  expect(inspect(g).tools).toBe(1);
  expect(inspect({ ...g, links: [...g.links, [2, 4]] }).tools).toBe(0);
  expect(inspect({ ...g, links: [...g.links, [3, 1]] }).error).toContain(
    "Loop",
  );
  expect(inspect({ ...g, links: g.links.slice(0, -1) }).error).toContain(
    "outgoing",
  );
  expect(inspect({ ...g, installed: [] }).error).toContain("React");
  expect(restoreDiagram(JSON.stringify(g))).toEqual(g);
});
