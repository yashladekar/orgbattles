import { expect, it } from "vitest";
import { layout } from "../../scripts/foundry/engine";
import { readProgress } from "../../scripts/foundry/progress";

it("starts fresh and restores independent releases, drafts and traffic", () => {
  expect(readProgress(null).job).toBe(0);
  const shipped = layout(["api", "cache", "search", "rank", "reply"]);
  const draft = layout(["api", "reply"]);
  draft.nodes[0].off = true;
  const result = readProgress(
    JSON.stringify({
      job: 2,
      drafts: { 2: draft },
      shipped: { 2: shipped },
      rush: { 2: true },
    }),
  );
  expect(result.drafts[2]).toEqual(draft);
  expect(result.shipped[2]).toEqual(shipped);
  expect(result.rush[2]).toBe(true);
  expect(result.job).toBe(2);
});
it("rejects invalid stored projects, parts, loops and missing endpoints", () => {
  const g = layout(["api", "auth", "gate", "reply"]);
  for (const graph of [
    {
      ...g,
      edges: [
        [2, 3],
        [3, 2],
      ],
    },
    { ...g, edges: [[1, 99]] },
    { ...g, nodes: [{ ...g.nodes[0], k: "unknown" }] },
  ]) {
    expect(() =>
      readProgress(
        JSON.stringify({ job: 0, drafts: { 0: graph }, shipped: {} }),
      ),
    ).toThrow();
  }
  expect(() => readProgress('{"job":-1}')).toThrow();
});
