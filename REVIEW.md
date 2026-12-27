# REVIEW.md — Cycle 01 (handoff-mapped): Make infrastructure real

Owner review copy. English. Observed results, assumptions, and open decisions are kept separate.

## 1. Baseline discrepancy report (handoff §1)
- The handoff bundle (`Orgbattle-Sprint.html`, `art.txt`, `engine.js`, `client.js`, `server.cjs`, `build.cjs`, `test.cjs`, `reproduce.cjs`) is **not present in this repository**. `node reproduce.cjs` and `node test.cjs` cannot run here.
- This repo is a **newer repository** (Next.js 16 + React + TypeScript + Canvas 2D; deterministic 30 tps simulation; phases 0–5 with the Guild HQ meta). Per the handoff's rule ("If the owner supplied a newer repository, preserve it and report differences"), Cycle 01 was **mapped onto this codebase** after owner confirmation. Play modes, visual style, deadlines, and scores were preserved.
- Baseline evidence: `pnpm test` → **55/55 passing** (8 files). `pnpm typecheck`, `pnpm lint`, `pnpm build` green.

## 2. The defect, in this game's terms
The handoff's principle: reusable code must not magically provide hardware — a missing app or database must prevent deployment, handover, service, and positive points even when a fixture carries stale flags. Mapped here, the essential infrastructure is the **Server HQ building**, and the same defect class existed:

1. `src/meta/metaEngine.ts` — `buildShiftConfig()` never checked for a Server HQ; `buildingLevel()` silently defaulted to level 1.
2. `src/meta/metaEngine.ts` — `tickMeta()` paid idle income even with no server building.
3. `src/persistence/metaStore.ts` — `deserializeMeta()` accepted a save with `buildings: []`.
4. `src/simulation/engine.ts` — always creates the server node, so traffic is served regardless of the base.
5. `src/app/page.tsx` — RUN SHIFT had no gate.

Result: a guild with zero Server HQ (corrupted/tampered save) still ran full-capacity shifts, served users, and earned cash/users/trophies. Reachable only via save corruption today, exactly like the handoff's fixture-with-stale-flags scenario.

## 3. Fix implemented (smallest coherent slice)
- **`src/meta/metaEngine.ts`** — `buildShiftConfig(meta)` now returns `ShiftConfig | null` and returns `null` when no Server HQ building exists (no silent L1 default anywhere). Added `SHIFT_BLOCKED_REASON` ("Shift blocked: your guild has no Server HQ. Reload the page to repair the base, or start a new guild."). `tickMeta` accrues idle income only when a server building exists.
- **`src/persistence/metaStore.ts`** — `deserializeMeta` repairs server-less saves by re-adding a starter Server HQ (level 1, starter coords, correct id/nextBuildingId). Repair on load prevents soft-locks; the meta gate still protects every other code path (defense in depth).
- **`src/app/page.tsx` + `src/app/globals.css`** — RUN SHIFT is gated at the deployment boundary: on block, deny SFX plays, a red reason line shows in the HQ role-strip, **no meta is ticked/committed, no screen switch happens** (a blocked command charges nothing and occupies nothing). The resolved config is passed straight to `LocalLoop`.
- **Untouched:** `src/simulation/engine.ts`, scoring, balance registries, renderer style, play modes.

## 4. What actually ran, and results
**Before (baseline):**
```
pnpm test → Test Files 8 passed, Tests 55 passed
```

**After:**
```
pnpm test   → 60/60 passed (meta 16 tests, shiftConfig 5 tests, rest unchanged)
pnpm typecheck → clean
pnpm lint      → clean
pnpm build     → clean
```

**New regression tests (handoff §8 assignment 1, written to fail first against the old code):**
- `tests/meta/meta.test.ts`:
  - Server-less fixture (cache+LB at L5, no server) → `buildShiftConfig` returns `null`; meta untouched (nothing charged, nothing occupied).
  - Server-less `tickMeta` → zero idle income over 10s.
  - `deserializeMeta` repairs a server-less save and an empty-buildings save; repaired bases pass the gate.
- `tests/simulation/shiftConfig.test.ts`:
  - Fully-provisioned replay: starter-base config passes the gate and the engine runs to victory with > 0 users served.

**Browser evidence (agent-browser against `pnpm dev`):**
1. Tampered save: removed the server building from `localStorage["orgbattles.meta.v1"]`, reloaded → save repaired: buildings `[cache, loadBalancer, server]` with server re-added (id 4, nextBuildingId 5) — the sanitizer ran, not a full reset.
2. Positive replay: RUN SHIFT → `SYSTEM SURVIVED`, score 3172, 2758 users served, peak heat 17%, rank #2, rewards +2758 users / +$276 / +5 trophies. This run used the repaired base, proving legit reuse: Cache/Load Balancer were auto-deployed for free from the base (no re-purchase), matching the handoff's "customer must not pay for the booking flow again" principle in this game's terms.

**Rejected command evidence:** the blocked path is exercised by unit tests at the meta layer (gate returns null; no mutation). In the running app the block UI is a safety net, because repair-on-load prevents a server-less meta from ever reaching it in normal play — noted honestly, not hidden.

## 5. Assumptions
- Cycle 01's old-prototype specifics (booking flow, seat lock, 120s sprint, LAN rooms) do not exist in this repo; the mapped fix targets the same *class* of defect at this repo's deployment boundary (HQ → shift).
- A server-less base is treated as save corruption, not a gameplay state, because the UI offers no way to remove Server HQ.

## 6. Open decision for the owner
The handoff's §9 proposal (one seat, two buyers) belongs to the old prototype and does not exist here. The real product decision in this repo is the **direction**: commit to the CoC-style Guild HQ (play M1, then schedule M2 grid-wired defense / M3 raids) or adjust back toward the sprint-style competitive rounds. I did not touch that decision in this cycle.

## 7. Scoped next prompt (suggested)
> After Cycle 01, review the CoC-style M1 HQ slice. Play title → HQ → shift → HQ twice, including one defeat. Then implement only the smallest improvement to the HQ loop: either (a) a visible reason and cost summary on the RUN SHIFT button (what your base contributes), or (b) one new building with a distinct shift effect, as data in `src/registries/buildings.ts`. Keep the simulation deterministic, add unit tests, and report the playtest verdict for the CoC direction before any M2 work.
