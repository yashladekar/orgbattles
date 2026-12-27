# PROGRESS.md — Game Decision & Loop Log

## Locked Decisions
- Renderer / Stack: Next.js (App Router) + React + TypeScript + HTML5 Canvas 2D (PixiJS/Phaser as future upgrade path)
- First Milestone: "Heat & Rescue" — single server-room screen, survive a 60-second traffic spike
- Starter Roles: Architect + PM
- Monetization Model: EntitlementService stub, no paywalls in core loop (pending design)
- Package Manager: pnpm

## Session Log

### 2026-12-27 — Phase 0: Scaffold + "Heat & Rescue" vertical slice (COMPLETE)
- **Goal:** Stand up the full Phase 1 playable slice end-to-end.
- **Decisions made (user):** Next.js over Vite; Canvas 2D renderer; Heat & Rescue milestone; Architect + PM roles.
- **Files changed:**
  - Foundation: `AGENTS.md`, `PROGRESS.md`, `.gitignore`, `git init`
  - Scaffold: Next.js 16.5.3 (App Router, `src/` dir), Vitest, `pnpm-workspace.yaml` (esbuild build approved)
  - `src/types/` — domain types (nodes, simulation, events, commands, roles)
  - `src/registries/` — data-driven `nodes.ts` (all balance tunables), `roles.ts`, `events.ts` (spike spec)
  - `src/simulation/` — deterministic engine (30 tps, seeded RNG), systems: traffic/throughput/heat/scoring/demand, typed event bus
  - `src/network/LocalLoop.ts` — fixed-timestep adapter (rAF accumulator)
  - `src/renderer/` — CanvasRenderer (board, packets, fire/smoke, tray, effects), pointer drag input, React HUD
  - `src/entitlements/EntitlementService.ts` — stub + feature keys
  - `src/app/` — game page, layout metadata, dark theme CSS
- **Tests:** 17/17 passing (heat, throughput, scoring — deterministic, seeded).
- **Verified:** typecheck, lint, build green. Browser playthrough: no-mitigation → fire → crash → SYSTEM DOWN; Cache+LB drag → survive 60s → SYSTEM SURVIVED (score 2548); RETRY/PLAY AGAIN restart works; PM demand card opens at 30s.
- **Known tuning notes:** LB/Cache help but bursts still cause small trust bleed; balance constants all live in `src/registries/`.
- **Recommended next loop focus:**
  1. Juice pass (screen shake on crash, packet trails, sound hooks) — optional.
  2. Second layer: `product-board` view or deeper Architect wiring (multiple servers/pipes).
  3. Balance pass on surge intensity with user playtesting.
