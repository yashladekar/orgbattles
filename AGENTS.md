# AGENTS.md — 2D Organization Survival & Guild Simulation

## 1. Project Identity & Core Vision
- **Goal:** A 2D real-time simulation game where players grow an organization (guild/clan) from zero to a global giant by keeping production applications alive, implementing visual system design, executing product/business strategies, and competing against other clans.
- **Accessibility Rule:** Zero coding required to play. Every technical concept (Load Balancers, Caching, Databases, Tech Debt, DDoS, Auto-scaling) must be represented visually via nodes, pipes, color states, gauges, and draggable cards.
- **3-Layer View Architecture (future):**
  1. `server-room` (Architect/SRE view: wiring nodes, routing traffic packets, extinguishing fires).
  2. `product-board` (PM/Design view: feature blocks, customer feedback, bug tickets, SLA timers).
  3. `world-map` (CEO/Growth/Guild Leader view: rival clans, marketing waves, B2B contracts, cashflow/runway).

## 2. Human-in-the-Loop Governance (STRICT)
You (the agent) are an **implementation engineer**, NOT the game designer or product owner.
- **NEVER** invent new game mechanics, roles, win/loss conditions, pricing tiers, or UI layouts on your own.
- **ALWAYS** propose a brief plan (bulleted trade-offs, affected files, and data schema changes) and wait for explicit user approval BEFORE:
  - Creating a new module/system under `src/simulation/`, `src/registries/`, or `src/entitlements/`.
  - Changing the core simulation tick, state schema, or network protocol.
  - Adding third-party dependencies.
- When ambiguity exists, present **2–3 concrete options** with concise pros/cons and stop for the user's decision.
- After implementing an approved change, provide a short summary of what changed, what was tested, and ask what to tackle next.

## 3. Architectural Principles (Built for Expansion)
Design every feature so new roles, nodes, crises, and monetization hooks can be added as **data/plugins**, not hardcoded `if/else` chains:
- **Strict Separation of Concerns:**
  - `src/simulation/` — Headless deterministic game loop (fixed timestep tick, zero DOM/Canvas imports). Must be runnable in Node for automated tests and future authoritative multiplayer servers.
  - `src/registries/` — Data-driven definitions for:
    - `nodes/` (e.g., LoadBalancer, Cache, DB, Firewall, PaymentGateway)
    - `roles/` (e.g., Architect, SRE, PM, Growth, Security, CEO)
    - `events/` (e.g., ViralSurge, DDoSWave, BadDeploy, MarketCrash)
    - `features/` (Product cards & market demands)
  - `src/renderer/` — Pure 2D rendering layer (Canvas 2D for now, PixiJS/Phaser as future upgrade path) that only reads snapshots from `src/simulation/` and emits typed user commands. React components live under `src/renderer/ui/`.
  - `src/network/` — Command/event adapter (local in-memory loop for MVP, swappable to WebSocket/multiplayer later without touching simulation logic).
  - `src/entitlements/` — Decoupled monetization & feature-flag layer.
- **Systemic Interactions Over Hardcoded Pairs:** Use shared properties/tags (e.g., `latency`, `throughput`, `heat`, `reliability`, `techDebt`, `cashCost`) so adding a new node or crisis automatically interacts with the whole pipeline.
- **Event-Bus Driven:** Systems communicate via typed domain events (e.g., `TRAFFIC_SPIKE`, `NODE_OVERHEATED`, `CONTRACT_BREACHED`, `GUILD_ACQUIRED`), never tight circular imports.

## 4. Monetization & Revenue Readiness
Never block the core simulation loop with paywalls, but keep clean extension points ready:
- Gate premium/expandable capabilities behind an `EntitlementService` interface (`hasFeature(userId, featureKey)`), never scattered boolean checks.
- Support future revenue streams natively in the data model:
  - **Cosmetics & Themes:** Custom node skins, pipe styles, office/server-room themes, guild banners.
  - **Guild/Clan Tiers:** Free tier (solo/small guild, sandbox) vs. Pro/Org tier (larger clan size, private leagues, custom war-room scenarios, historical replay analytics).
  - **B2B / Educational Packs:** Exportable scenario packs (e.g., "Black Friday Outage Pack", "Startup Hiring & Runway Pack") defined strictly as JSON/TS config files under `src/scenarios/`.
  - **No Pay-to-Win in Ranked:** Competitive clan leaderboards must keep gameplay stats separate from cosmetic/entitlement IDs.

## 5. Execution Protocol
Keep context lean, deterministic, and verifiable:
- **Small, Atomic Commits/Edits:** Modify 1–3 related files per step. Never rewrite unrelated files.
- **Types First:** Define TypeScript interfaces in `src/types/` before writing implementation code.
- **Test-First for Simulation:** Any change to `src/simulation/` must include a deterministic unit test (fixed seed/tick) verifying throughput, failure states, or resource math.
- **No Speculative Abstraction:** Do not build full multiplayer backends, payment gateways, or auth UI until the user explicitly schedules that milestone. Use clean stub interfaces instead.
- **Self-Check Before Finishing:** Run the project's typecheck, lint, and test commands and fix any errors before reporting back.

## 6. Commands
- Install: `pnpm install`
- Dev: `pnpm dev`
- Typecheck: `pnpm typecheck`
- Test: `pnpm test`
- Lint: `pnpm lint`
- Build: `pnpm build`

## 7. Current Phase
- **Phase 1 (Heat & Rescue):** Building the first playable vertical slice — a single server-room canvas where traffic waves spawn, a Server heats up, and the player drags a Cache or LoadBalancer onto the pipe to survive a 60-second spike. Starter roles: Architect + PM.
- **Locked decisions:** Next.js (App Router) + React + TypeScript + Canvas 2D; Vitest; pnpm. See PROGRESS.md for the decision log.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
