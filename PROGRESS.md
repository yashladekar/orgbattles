# PROGRESS.md — Game Decision & Loop Log

## Guild HQ placement playtest

The development branch now applies route length and cooling to both live HQ shifts and rehearsals. Server upgrades expand the roof from 45 to 49 to 53 tiles. Move previews, an undo action and a repeatable before-and-after surge let players experiment without spending guild funds. Existing saves retain their positions and may need a tower moved if a link exceeds six steps.

## Guild HQ playtest

Replaced the title and fixed canvas dashboard at /hq with a pannable rooftop, contextual controls and a free shift rehearsal. Rehearsals use a separate engine instance. Shift starts and restarts check completed upgrades, and the reward calculation now settles accrued income first. The save format, simulation rules and room protocol are unchanged.

## Foundry career and shared office

Added four milestones per client, per-request checks, operating cost reviews, XP and visible expansion. The separate optional Node host supports shared designs and presence. Personal saves migrate previous releases. The production game, existing rooms and matchmaking protocol are unchanged.

## Isometric office · Foundry development build

The standalone sandbox reuses the Studio office with seven stations, walking, outage indicators and a trophy for each distinct delivered brief. The follow-up playtest added local browser saves for drafts, load settings and releases. A valid rejection now has an explicit pass label. A failed retry, late translation and unsafe delivery have separate explanations. Cached lookups bypass search capacity. Multiplayer and account state are unchanged.

## Locked Decisions
- Renderer / Stack: Next.js (App Router) + React + TypeScript + HTML5 Canvas 2D (PixiJS/Phaser as future upgrade path)
- First Milestone: "Heat & Rescue" — single server-room screen, survive a 60-second traffic spike
- Roles: Architect + PM + Growth (3 registry entries)
- Monetization Model: EntitlementService stub, no paywalls in core loop (pending design)
- Package Manager: pnpm
- Product Board loop: Build → Ship → Bugs (drag demand into build slot → timer → Ship → bug tickets to fix; tech debt raises bug rate)
- View architecture: 3-layer toggle tabs on one canvas (Server Room ↔ Product Board ↔ World Map), shared HUD
- World Map loop: rivals race on users · marketing waves ($400 → +45% traffic 12s) · timed B2B contract offers ($ + score %) · cash income $0.2/served user
- Balance targets (locked by tests): none crashes mid-surge · one node ~70-90 peak heat · both nodes <30 heat & trust ≥98
- Art direction: "Neon Ops Room" — procedural Canvas 2D (no asset files), Geist fonts, neon glows/particles
- Game feel: full juice — animations, particles, screen shake, procedural Web Audio SFX with mute toggle
- Entry: title screen → ENTER HQ (CoC pivot M1, exploratory — direction pending playtest)
- CoC pivot (EXPLORATORY): M1 Guild HQ evaluation slice built (persistent base, real-time upgrade timers, idle income, shift loadout from base, rewards/trophies). M2–M5 (grid-wired defense, playable raids, leagues, backend) NOT started until M1 is played and the direction is confirmed. M1 code is isolated in `src/meta/`, `src/persistence/`, `src/registries/buildings.ts`, HQ renderer — removable/revertable.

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

### 2026-12-27 — Phase 2: Surge balance pass + Product Board layer (COMPLETE)
- **Goal:** Fix surge modeling artifacts, retune to target difficulty, and add the PM Product Board.
- **Decisions made (user):** Board loop = Build → Ship → Bugs; toggle views on one canvas; balance = both nodes comfortable, one tense, none crashes.
- **Files changed:**
  - Balance (2bc6a56): fractional cache accumulator (0.65/tick), integer `queueCapacity` 2 replacing dead fractional buffer, token-bank instant capacity (2-tick bank) to smooth burst clustering, overload heat counted per queued/failed packet, ramp phases (steady 0.9 → ramp 1.5 → surge 2.5 → ramp 1.5 → steady 0.9), `heatPerOverload` 0.18; `tests/simulation/balance.test.ts` locks the difficulty curve
  - Product board: `src/types/product.ts`, `src/registries/features.ts` (FEATURE_DEFS ×3, PRODUCT_SPEC schedule/slots/SLA/debt), `src/simulation/systems/product.ts` (demand schedule, build progress, deterministic bug accumulator, bug SLA/escape), engine commands `START_BUILD`/`FIX_BUG` + reworked `SHIP_FEATURE`, traffic boost + score multiplier from shipped features; `demand.ts` removed
  - UI: `ProductBoardRenderer.ts` + `boardInput.ts` (drag demand→slot, ship button, click bug to fix), `ViewTabs.tsx` with pending badge, HUD rework (shipped chips, live score × multiplier), `isActive` guards on inputs, effects reset off-screen
  - Tests: 29/29 (`product.test.ts` + rewritten scoring tests + balance regressions)
- **Verified:** typecheck, lint, build green. Browser playthrough: toggle views; drag demand → build progress → READY → Ship (chips, x1.20, tech debt 1, live score 2281→2737); bug filed after ~20s → click → fixed (badge 3→2); escape/trust covered by unit test; victory + score with features; layout clean during surge.
- **Tuning notes:** small trust bleed remains when one node is placed (by design — "tense"); shipping a feature during the surge adds +traffic and can push heat into the danger zone (intended risk). All numbers in `src/registries/`.
- **Recommended next loop focus:**
  1. `world-map` layer (rival clans / leaderboards) or multi-slot build queue + WIP limits.
  2. Balance pass on feature/def trading (trafficBoost vs bug rate) with playtesting.
  3. Juice pass (sound hooks, crash shake, bug pop animations).

### 2026-12-27 — Phase 3: "Neon Ops Room" visual + game-feel overhaul (COMPLETE)
- **Goal:** Make the game look and feel like a game — art direction, animation/juice, procedural SFX, title screen.
- **Decisions made (user):** Neon Ops Room art style; full juice incl. SFX; title screen with START SHIFT.
- **Files changed:**
  - New `src/renderer/palette.ts` — neon palette tokens, alpha/hex helpers, easing, `monoFont`/`sansFont` (Geist in canvas), shared backdrop + vignette
  - `CanvasRenderer.ts` rewrite (same LAYOUT/exports): glowing portal source with pulsing rings, chevron conduit with flow glow, orb packets with trails, server tower (LED row, vents, segmented heat meter, smoke/ember particle emission, animated flames, crashed state), users terminal with "+N" popups, node props with glyph icons + snap-in easeOutBack, blueprint tray cards, particle pool (smoke/ember/spark/ring/flash/popup), screen shake (fire/crash + rumble), trust-loss popups, red surge edge-pulse; placed node positions nudged (cache 0.33, LB 0.42) to clear the tower
  - `ProductBoardRenderer.ts` restyle: section labels w/ accent bars, feature cards w/ colored stat segments, glowing READY slot + gradient ship button, shipped pills, 6-segment debt meter, red glow bug alerts w/ urgent pulse
  - `Hud.tsx` restyle: glass panels w/ SVG icons (clock/flame/shield/star), 12-segment LED bars, big numbers, result panels (score + stats: users served, features shipped, peak heat) with pop-in animation
  - `ViewTabs.tsx` restyle (segmented pill, icons, glowing active, pulsing badge); mute button in top controls
  - New `src/audio/SoundEngine.ts` — procedural Web Audio synth (20 cue recipes, per-cue throttles, lazy unlock on START gesture, muted persisted to localStorage)
  - New `src/renderer/ui/TitleScreen.tsx` — neon wordmark, role cards, START SHIFT; `page.tsx` gates round start on `started`, wires EventBus→SFX, mute toggle, peak-heat tracking; `globals.css` full neon-themed overhaul
  - Zero simulation changes — 29/29 tests unchanged and green
- **Verified:** typecheck, lint, build green; browser pass — title screen blocks start (no HUD/loop until START), START SHIFT → server room, node drags land, smoke at 79% heat visible, victory result panel (2419 / 0 features / 89% peak), board build→READY→ship→bug card, defeat result panel (981 / 100% peak), mute toggle flips state + aria, console clean (no AudioContext errors).
- **Note:** SFX audibility needs a human ear check (agent can only verify state/console).
- **Recommended next loop focus:**
  1. `world-map` layer (rivals / leaderboards) — the last of the 3-layer architecture.
  2. Multi-slot build queue + WIP limits on the Product Board.
  3. Playtest-driven balance tweaks (feature trading, surge feel).

### 2026-12-27 — Phase 4: World Map layer — rivals, campaigns, contracts (COMPLETE)
- **Goal:** Build the third layer of the 3-layer view architecture with the full CEO/Growth loop.
- **Decisions made (user):** Rivals + Campaigns + Contracts scope; new Growth role; rank + contract bonuses feed final score; no new fail conditions.
- **Files changed:**
  - Sim (f2cfd4c): `src/types/world.ts`, `src/registries/world.ts` (WORLD_SPEC, RIVAL_CLANS, CONTRACTS, PLAYER_CLAN — all tunables), `src/simulation/systems/world.ts`; commands LAUNCH_CAMPAIGN / ACCEPT_CONTRACT; growth role registry entry; tick order world-before-scoring; traffic campaign boost × feature boost; victory score = served × product × (1+contract) × rankBonus (#1 1.25 / #2 1.15 / #3 1.0); 9 world tests + scoring formula test updates → 39/39
  - UI: `src/renderer/WorldMapRenderer.ts` (holographic dot-matrix map, clan HQ markers with momentum/campaign pulse, treasury, marketing wave card, B2B contract slot, live guild ranking w/ bars + rank-bonus footnote), `src/renderer/worldInput.ts` (campaign + accept button hit-testing), ViewTabs third tab + offer badge, TitleScreen 3 role cards, HUD cash/rank sub-line + live score incl. world multipliers + RANK column in result panels, 5 new SFX cues (campaignStart/contractOffer/contractComplete/contractFail/rivalCampaign), page wiring + role-strip Growth hint
- **Verified:** typecheck/lint/build green. Browser pass: title 3 roles; world tab renders map/ranking/treasury/campaign card; campaign launch → $500→$176, LIVE progress bar, marker pulse; contract offer card + countdown → ACCEPT → completed → +$450 + 8% score; rank updated live #3→#2; final score 2899×1.15×1.08=3601 with RANK #2 column; console clean.
- **Tuning notes:** campaign during the peak surge with both nodes can overheat the server (by design — launch in steady/ramp windows); rival pace is data in `src/registries/world.ts` (Pixel Forge ≈2480, Cloud Titans ≈3030 at 60s; both-nodes baseline ≈2700 → #2, features/campaign needed for #1).
- **Recommended next loop focus:**
  1. Playtest balance pass across all 3 layers (rival pace vs player growth curve).
  2. Multi-slot build queue + WIP limits; more features/contracts content in registries.
  3. Meta layer: persistent guild progression / leaderboards between rounds.

### 2026-12-27 — Phase 5 (EXPLORATORY): CoC-style pivot — Milestone 1 "Persistent Guild HQ" (COMPLETE)
- **Goal:** Build a self-contained CoC-style evaluation slice (persistent base, real-time timers, idle income, shift loadout from base, rewards) to play and decide on the game direction.
- **Decisions made (user):** Try CoC-style progression as an experiment (not a locked direction); real-time upgrade timers; playable raids deferred to M3; M1 only.
- **Files changed:**
  - M1a (6f27bf8): `src/types/meta.ts`, `src/types/shift.ts` (ShiftConfig + default), `src/registries/buildings.ts` (Server HQ / Cache / LB L1–5 costs+timers+multipliers+income+caps; META_SPEC: starter base, rewards, trophies, league tiers), `src/meta/metaEngine.ts` (pure: create/tick/startUpgrade/reposition/buildShiftConfig/applyShiftResult/leagueFor), `src/persistence/metaStore.ts` (localStorage v1), sim plumbing (engine config: preplaced nodes + capacity/cache/heat multipliers — defaults unchanged), 12 meta + 4 shiftConfig tests → 55/55
  - M1b: `HqRenderer.ts` + `hqInput.ts` (treasury/users/trophies/league, 9×5 base grid w/ building props + L badges + upgrade progress, building card w/ stats + next-level + UPGRADE, drag-to-move, RUN SHIFT, NEW GUILD double-confirm reset), page flow (title → ENTER HQ → HQ → RUN SHIFT → shift w/ base loadout → result w/ reward chips → RETURN TO HQ / NEXT SHIFT), HUD reward row + RANK column, 3 new SFX cues (upgradeStart/upgradeComplete/deny), CSS
- **Verified:** typecheck/lint/build green; 55/55 tests. Browser pass: ENTER HQ renders base + live idle income; select Cache → UPGRADE $300 → timer 45s w/ progress, cash deducted; reload mid-upgrade → timer continued, offline income accrued; completed live → Cache L2 badge; RUN SHIFT → Cache L2 + LB pre-placed on pipe from base, victory 2790 served → +2790 users / +$279 / +5 trophies (score 2790×1.15=3208); meta persisted; RETURN TO HQ shows updated guild ($642 / 2790 / 5 / best 3208); server upgrade enabled at $688; NEW GUILD double-click resets to starter state; console clean.
- **Status:** M1 is an evaluation slice — plays from title → HQ → shift → HQ with persistence. NEXT: user plays it and decides whether the game commits to the CoC direction (M2 grid-wired defense, M3 playable raids) or adjusts/reverts. All M1 modules are isolated for easy removal/revert. Note: in-shift Cache/LB drag is replaced by base auto-deploy (still removable/re-placeable during a shift); the 60s shift is unchanged internally.

### 2026-12-27 — Cycle 01 (handoff-mapped): "Make infrastructure real" — Server HQ now required for shifts (COMPLETE)
- **Context:** Owner supplied a handoff brief (OrgBattle-Handoff, revision 1) whose prototype bundle (Orgbattle-Sprint: art.txt/engine.js/reproduce.cjs…) is not in this repo. Per handoff §1 ("preserve a newer repository and report differences"), Cycle 01 was mapped onto this codebase instead of the old bundle. Original play modes, visual style, and scores untouched.
- **Bug fixed (stale-flag class):** `buildShiftConfig` never required the Server HQ building (`buildingLevel` defaulted `?? 1`), `tickMeta` paid idle income without a server, `deserializeMeta` accepted `buildings: []`, and the engine unconditionally creates the server node — so a server-less guild (corrupted save) still ran full-capacity shifts and earned cash/users/trophies.
- **Files changed:**
  - `src/meta/metaEngine.ts` — `buildShiftConfig` returns `ShiftConfig | null` (null when no Server HQ); `SHIFT_BLOCKED_REASON` export; `tickMeta` accrues income only with a server building.
  - `src/persistence/metaStore.ts` — `deserializeMeta` repairs server-less saves by re-adding a starter Server HQ (defense in depth: gate still protects every other path).
  - `src/app/page.tsx` + `globals.css` — RUN SHIFT blocked at the deployment boundary: deny SFX, red reason line in the HQ role-strip, no meta mutation, no screen switch; resolved config passed to LocalLoop.
  - Tests: `tests/meta/meta.test.ts` (+4: stale-flag gate, no-income, save repair ×2), `tests/simulation/shiftConfig.test.ts` (+1 fully-provisioned replay).
- **Verified:** 60/60 tests (was 55); typecheck, lint, build green. Browser: tampered save (server removed) repaired on reload (server re-added id 4, nextId 5); RUN SHIFT → SYSTEM SURVIVED 3172, 2758 served, peak heat 17%, +$276/+5 trophies.
- **Notes:** sim engine, scoring, and balance registries untouched. The blocked-UI branch is a safety net — repair-on-load makes it unreachable in normal play; the gate itself is unit-tested.

## Founder Studio • playable office branch

- The office at / is the default. The existing 60-second arcade remains at /hq. Studio drafts, blueprint slots and career invoices use separate local storage. HQ upgrade income now splits elapsed time at the upgrade deadline.
- Three connected client jobs. Executable visual steps, concurrency and retry traces, workload simulation, hiring, bids, one-time delivery, sandbox practice, portable challenge designs and an optional single-process LAN match. See README.md for launch and docs/Founder-Studio-Research.md for references, playtests and outstanding work.
- Verified 70 tests in 11 suites, lint, type checking, Next production build, four HTTP clients across two simulated guilds, web and standalone browser smoke runs through the first delivery and reload. Automated coverage is not evidence of learning or human playtest outcomes.
- Remaining limits include single-host room lifetime, local career data, simplified fixtures, separate arcade finances and no public competitive service.

## Live workflows and org products

- Client, Build and Test lab use the booking simulation directly. Each frame records the buyer, outcome and active holds. The launch room shows traffic by wave. Staffing shows task overlap on the calendar.
- Added a local studio product and a separate product per LAN side. All teammates can design the product. The lead authorizes expenses. The host calculates costs, checks product revisions and keeps client work and product budgets separate from the other side.
- The career save accepts older saves without product data. One simulated month advances only on command. This prototype uses one live configuration at a time, predefined parts and deterministic seasonal demand. No background maintenance or durable LAN storage.

## Market street

- Added an interactive street scene, buyer group filters, capacity overflow, pricing decisions, shared demand and four-round seasons. Local career play uses a scripted competitor. LAN guild leads submit sealed prices and may withdraw until both sides commit.
- Market accounting uses the existing product ledger. Local saves without market state begin at round one. No public matchmaking or cross-room standings.
- Tested segment preferences, capacity limits, paired settlement, permission checks, withdrawal, stale revisions, saved results and season rollover.

## Online matchmaking engine

- Added a server-side queue under `src/studio/matchmaker.ts`. It pairs the oldest active lead on the same project with the next eligible lead. Each side receives a distinct team invitation. Private rooms remain in a separate pool.
- The caller supplies a private, unique session key for each lead. Repeated searches return the same assignment. Searches expire after 30 seconds without refresh. Matched sessions follow the room's two-minute seat timeout. Cancellation returns an existing assignment if another lead already matched it.
- Verified 28 Studio tests including seven matchmaking tests covering cancellation, resumption, teammate recruitment, client delivery, sealed pricing and repeated room reuse.
- This engine is in memory and requires one host. It is not exposed as an HTTP action or a player control yet.

## Local matchmaking preview

- A development-only HTML build exercises the queue, three local seats, the booking workflow, lead review, delivery and product market. All seats share one in-memory matchmaker in a single browser.
- The separate development entry point uses existing game components. It does not change the network protocol, enable a server or affect the production build.

## Foundry development sandbox

- Added a separate offline graph editor and deterministic event simulator in `scripts/foundry/`. The runtime game, online protocol and career save schema are unchanged.
- Twenty component types support four client fixtures, drag and tap wiring, status traces, injected outages, traffic spikes, retries, build and upkeep estimates, and reusable linear packages.
- Checked all four repair paths in Chromium and tested graph traversal, overload, inventory ranking, reusable components, queue handling and restoration. The engine recognizes a bounded set of simulated operations. It does not generate production software or charge real accounts.
