import { it, expect } from "vitest";
import { initialProduct, operate, forecast, balance } from "@/studio/products";
import { createHub } from "@/studio/rooms";
import { restore } from "@/studio/save";
import { blankSave } from "@/studio/workshop";
it("requires the build price and one month of upkeep", () => {
  const s = operate(initialProduct(), { kind: "toggle", id: 6 }, 0);
  expect(() => operate(s, { kind: "launch" }, 96)).toThrow();
  expect(balance(operate(s, { kind: "launch" }, 97), 97)).toBe(47);
});
it("accounts for each month and restores the ledger", () => {
  const launch = operate(initialProduct(), { kind: "launch" }, 0);
  expect(balance(launch, 0)).toBe(180);
  const product = operate(launch, { kind: "month" }, 0);
  expect(balance(product, 0)).toBe(216);
  expect(restore(JSON.stringify({ ...blankSave(), product })).product).toEqual(
    product,
  );
  expect(
    restore(JSON.stringify({ ...blankSave(), product: undefined })).product,
  ).toEqual(initialProduct());
});
it("keeps purchased parts when the service scales down", () => {
  let s = initialProduct();
  for (const id of [4, 4, 4]) {
    s = operate(s, { kind: "toggle", id }, 0);
    s = operate(s, { kind: "launch" }, 0);
  }
  expect(s.spent).toBe(200);
  expect(forecast(s).capacity).toBe(20);
  expect(() => operate(s, { kind: "toggle", id: -1 }, 0)).toThrow();
});
it("shares drafts but restricts spending and rejects outdated edits", () => {
  const hub = createHub(),
    a = hub({ action: "create", chapter: 0 }),
    b = hub({ action: "join", code: a.code, role: "Developer" });
  const r = hub({
    action: "product",
    operation: { kind: "toggle", id: 4 },
    token: b.token,
    productRevision: 0,
  });
  expect(r.product.draft).toEqual([0, 4]);
  const command = {
    action: "product",
    operation: { kind: "launch" },
    token: a.token,
    productRevision: 1,
  } as const;
  expect(() => hub({ ...command, token: b.token })).toThrow();
  expect(hub(command).product.spent).toBe(200);
  expect(() => hub(command)).toThrow();
  expect(hub({ action: "read", token: b.token }).product.spent).toBe(200);
});
