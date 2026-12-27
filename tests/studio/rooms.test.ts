import { it, expect } from "vitest";
import { createHub } from "@/studio/rooms";
import { starter } from "@/studio/workshop";
const plan = { ...starter(0), steps: ["atomic"] as const };
it("supports two companies with separate QA authority and versioned handoffs", () => {
  const hub = createHub();
  const lead = hub({ action: "create", chapter: 0 });
  const dev = hub({ action: "join", role: "Developer", code: lead.code });
  const qa = hub({ action: "join", role: "QA", code: lead.code });
  const rival = hub({ action: "join", role: "Lead", code: lead.rivalCode });
  expect(() =>
    hub({ action: "join", role: "Lead", code: lead.code }),
  ).toThrow();
  expect(() =>
    hub({ action: "ship", token: lead.token, revision: 0 }),
  ).toThrow();
  const p = hub({
    action: "publish",
    token: dev.token,
    revision: 0,
    plan: { ...plan, steps: [...plan.steps], fee: 500 },
  });
  expect(p.plan.fee).toEqual(starter(0).fee);
  expect(() =>
    hub({ action: "verify", token: lead.token, revision: 1 }),
  ).toThrow();
  hub({ action: "verify", token: qa.token, revision: 1 });
  const changed = hub({
    action: "publish",
    token: lead.token,
    revision: 1,
    plan: { ...p.plan, fee: 700 },
  });
  expect(changed.signed).toBe(false);
  expect(() =>
    hub({ action: "verify", token: qa.token, revision: 1 }),
  ).toThrow();
  hub({ action: "verify", token: qa.token, revision: 2 });
  const done = hub({ action: "ship", token: lead.token, revision: 2 });
  expect(done.delivered).toBe(true);
  expect(done.rivalScore).toBeUndefined();
  expect(hub({ action: "read", token: rival.token }).plan.steps).toEqual(
    starter(0).steps,
  );
  hub({ action: "publish", token: rival.token, revision: 0, plan: p.plan });
  hub({ action: "verify", token: rival.token, revision: 1 });
  expect(
    hub({ action: "ship", token: rival.token, revision: 1 }).rivalScore,
  ).toBeGreaterThan(0);
  expect(() =>
    hub({ action: "publish", token: rival.token, revision: 1, plan: p.plan }),
  ).toThrow();
});
