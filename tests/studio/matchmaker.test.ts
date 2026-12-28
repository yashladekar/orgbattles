import { it, expect } from "vitest";
import { createMatchmaker } from "@/studio/matchmaker";
import { starter } from "@/studio/workshop";
it("pairs distinct leads for one project and keeps invitation codes separate", () => {
  const q = createMatchmaker();
  expect(q.find("one", 0, 0)).toBeNull();
  expect(q.find("one", 0, 1)).toBeNull();
  expect(q.find("two", 1, 2)).toBeNull();
  const b = q.find("three", 0, 3)!;
  const a = q.find("one", 0, 4)!;
  expect(a.side).toBe(0);
  expect(b.side).toBe(1);
  expect(a.code).not.toBe(b.code);
  expect(a.rivalCode).toBeUndefined();
  expect(
    q.play({ action: "read", token: b.token }, 5).rivalCode,
  ).toBeUndefined();
  expect(q.find("two", 1, 6)).toBeNull();
  expect(q.find("three", 0, 7)?.token).toBe(b.token);
  expect(() => q.find("three", 2, 8)).toThrow();
});
it("cleans up idle and cancelled searches without assigning a ghost opponent", () => {
  const q = createMatchmaker();
  q.find("one", 0, 0);
  expect(q.find("two", 0, 30000)).toBeNull();
  expect(q.cancel("two", 30001)).toBeNull();
  expect(q.find("three", 0, 30002)).toBeNull();
  expect(q.find("three", 0, 50000)).toBeNull();
  expect(q.find("four", 0, 70000)?.side).toBe(1);
  expect(q.cancel("three", 70001)?.side).toBe(0);
});
it("lets a matched guild recruit a teammate and finish the real delivery flow", () => {
  const q = createMatchmaker();
  q.find("a", 0);
  const b = q.find("b", 0)!;
  const a = q.find("a", 0)!;
  const dev = q.play({ action: "join", code: a.code, role: "Developer" });
  expect(dev.side).toBe(a.side);
  for (const [builder, lead] of [
    [dev, a],
    [b, b],
  ]) {
    q.play({
      action: "publish",
      token: builder.token,
      revision: 0,
      plan: { ...starter(0), steps: ["atomic"] },
    });
    q.play({ action: "verify", token: lead.token, revision: 1 });
    q.play({ action: "ship", token: lead.token, revision: 1 });
  }
  expect(q.play({ action: "read", token: a.token }).rivalScore).toBeGreaterThan(
    0,
  );
  q.play({ action: "leave", token: a.token });
  expect(q.find("a", 0)).toBeNull();
});
it("isolates private room creation and refuses invalid projects", () => {
  const q = createMatchmaker();
  expect(() => q.find("a", -1)).toThrow();
  expect(() => q.play({ action: "create", chapter: 0 })).toThrow();
});
it("reuses empty rooms even after more than 64 matches", () => {
  const q = createMatchmaker();
  for (let i = 0; i < 70; i++) {
    expect(q.find("a", 0, 100 * i)).toBeNull();
    const b = q.find("b", 0, 100 * i + 1)!;
    const a = q.find("a", 0, 100 * i + 2)!;
    q.play({ action: "leave", token: a.token }, 100 * i + 3);
    q.play({ action: "leave", token: b.token }, 100 * i + 4);
  }
});
it("stops resuming a match after the two-minute seat timeout", () => {
  const q = createMatchmaker();
  q.find("a", 0, 0);
  const b = q.find("b", 0, 10)!;
  expect(q.find("b", 0, 120010)).toBeNull();
  expect(() => q.play({ action: "read", token: b.token }, 120011)).toThrow();
});
it("settles the same sealed market round for both matched leads", () => {
  const q = createMatchmaker();
  q.find("a", 0);
  const b = q.find("b", 0)!;
  const a = q.find("a", 0)!;
  for (const lead of [a, b])
    q.play({
      action: "product",
      token: lead.token,
      productRevision: 0,
      operation: { kind: "launch" },
    });
  const locked = q.play({
    action: "product",
    token: a.token,
    productRevision: 1,
    operation: { kind: "bid", tier: 0 },
  });
  expect(locked.product.month).toBe(0);
  const pending = q.play({ action: "read", token: b.token });
  expect(pending.rivalReady).toBe(true);
  expect(pending.bid).toBeUndefined();
  const after = q.play({
    action: "product",
    token: b.token,
    productRevision: 1,
    operation: { kind: "bid", tier: 2 },
  });
  const mine = q.play({ action: "read", token: a.token });
  expect(after.product.market.round).toBe(1);
  expect(after.product.market.won).toBe(mine.product.market.lost);
  expect(mine.product.market.last?.other.price).toBe(8);
});
