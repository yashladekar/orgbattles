# OrgBattles • Founder Studio

Open the isometric office at `/`. Open **Client** to follow the two requests for seat A12. Tap a station to inspect its events, scrub the replay, or drag a component onto a station or gap. On touch screens, tap a part and then a station or gap. Test traffic waves in **Servers** and schedule handoffs in **Team**. Use WASD or arrows to select a desk, E to open it and Escape to close. Guild HQ at `/hq` opens the full-screen rooftop base. Existing guild saves keep their coordinates, levels and balances. New guilds start with the three towers spaced apart.

## Guild HQ

First visit opens **Guide**. Each step can open the relevant activity. Reopen it from the camera controls or the Office header. The guide preference is local to each browser.

### Construction and incident practice

Workers walk between stations and visit active construction. The crane and progress badge use the stored upgrade clock. In a battle, tap a tower to pause and see what it handled. Scrub the timeline, jump to an event, or switch between 1×, 4× and 8×. Replaying a round costs nothing.

Open **Battle → Repair lab**, or **Practice repair** after a round. Three isolated exercises cover bypassed caches, slow search and queue placement. Keep both customer journeys working. Check repair tests the diagram against a fixed reference system under the same traffic. Three more incidents let you manage disk growth, reassign workers across queues and recover a failed rollout. Their charts forecast six simulated hours or minutes as you adjust the system. Use hints or reset freely. Solved tickets persist in this browser. The lab never changes your saved project or your guild funds.

Run `node scripts/foundry.mjs` to produce a standalone site in `build/preview`. Deploy only this folder for a static preview. Multiplayer requires the separate development host.

### Guild battle (development)

- **Battle → Find rival** cycles through three practice defenses. Choose one or two fictional events. The attack spends the displayed HQ cash once. Replays and **Defend** are free. A 60-second simulation plays back at accelerated speed. No live systems are contacted.
- **Build project** is a guided storefront challenge. Assemble Storefront → API → Search → Checkout → Database, attach library chips and fit one or two support tools. Trace the order and deploy. These are game pieces, no libraries are installed. A supported event contributes half its usual extra work. A deployment is local to this HQ and applies only to guild battles.
- **Challenge a friend** shares a snapshot code consisting of tower levels and locations, the protection choices, and any replay events. The receiver can load a defense, run an attack and send back the replay code. This is asynchronous, unranked and separate from hosted Guild match. No cash or rewards transfer between players.
- The attacker earns one star for 60% peak heat or trust at 90 or below at the end, two for 85% peak heat or final trust at 70 or below, three for a complete outage. Otherwise the defense concedes zero. Scores measure the simulated outcome of the round.

### Live wars and Free build

Open **Build project → Free build**. Drag in parts, fit matching libraries and tap two stations to toggle a directed link. Select a station and an empty tile to move it. Each connected path must start at Client, include API and end at Database. Trace branches individually. Cache before Database, Index before Search and Queue before Checkout each guard their workload only when every relevant path includes that part upstream. Deploy up to two. The 12-tile board allows one of each of eight components. The diagram stays in local storage. Only its resulting perk protections enter the battle snapshot.

Build with `node scripts/foundry.mjs` and run `node build/OrgBattle-Room.cjs --lan` on one trusted development machine. Append `#hq` to its printed LAN link. The Next app also supports a single Node host with `ORGBATTLES_LAN=1`. Open **Battle → Live wars**. Use different browser profiles for opposing guilds, or share the private team key for joint control. The first guild to queue locks its HQ layout. The host matches the next available guild, conceals unanswered orders and scores up to three unique event combinations per side. High total stars wins, ties draw. Orders close after 24 hours. Waiting entries expire after 30 seconds without polling.

Use a single process with writable storage. The host stores wars and confidential guild keys in `~/.orgbattle-dev/wars.json` or the directory set by `ORGBATTLE_WAR_DIR`. Restart on the same origin and reopen the new link to resume. The latest ten results appear in game. This is a trusted development pool. HQ funds and tower levels are client-managed. Do not expose this host directly to the public internet.

### Managing the roof

Drag to pan, use + or − to zoom and ◎ to recenter. Tap a tower or use the dock (keys 1–3). Drag a building or choose Move and select an empty tile. Use **Test last move** to compare the two layouts under identical traffic or **Undo move** to restore the previous position. The guild badge opens the record and reset controls.

Traffic travels from Cache through the Balancer to Server HQ. Count horizontal and vertical steps. Each link gets three free steps. Each extra step adds 4 ms of simulated delay and costs eight percentage points of capacity. Links over six steps block the shift. Tap the network meter to diagnose a broken route.

Server levels 2 and 3 each unlock four blue fan tiles. A server on a fan tile gains 20% heat tolerance. Each tower sharing a side with the server costs 15%. Any net cooling deficit also reduces capacity by that many percentage points. Rehearsals and shifts use the same placement rules.

Test load runs a fixed-seed rehearsal with no shift rewards or cost. Compare previews the selected tower’s next level. Cut cache or Cut balancer simulates a missing module. Drag the time slider to inspect the surge. Run shift starts the real 60-second defense with server, product and growth controls.

In Server Room, select a station or use the arrows to follow the live route. The shift clock keeps running. Purple packets represent new requests, gold packets represent repeats and mint packets represent replies from the server. The Cache counter shows cumulative hits. Use Bypass to disconnect a module and Reconnect or drag it back onto the map to restore it. Heat is displayed as a percentage of the current thermal limit.

The standalone Foundry build starts at Guild HQ. Choose Office to resume a developer project, or open the file with `#office`. Guild and project saves are separate. In a hosted room, Personal HQ opens in a separate tab and does not share HQ funds or upgrades.

## Product workshop

Open **Products** to build a booking app, wiki or storefront. Try Discovery on a booking app. Thirteen venues are interested, but ten fit on the first server. Compare the monthly margin before adding capacity. Every org starts with $300 in simulated funds. Delivered client profit and monthly product sales grow that balance. No charges accrue while away.

- Each studio has one live product, a working draft and a collection of reusable parts. Switching products retains purchased parts. Deploying requires the build price plus a month of upkeep. Only the build price is taken immediately. Run a month to collect receipts and pay for active parts.
- In **Guild match**, expand **Guild product workshop**. All members can change the shared draft. Only the lead can deploy or run a month. A separate product revision prevents spending twice on a stale draft. Each side owns its own funds and earns client profit on delivery. Room products expire with the room and are separate from your saved studio and the match score.
- Demand follows a repeating four-month cycle with growth capped at eight additional clients. Forecasts are deterministic. Prices are prototype balancing values.

## Market street

Open **Products**, launch a product and choose **Visit market**. Standalone and local studio seasons face Orbit Labs, a scripted competitor. Try a $4 booking app in the first round. Follow the Budget group, look for overflow and decide whether to invest in the extra server before the reliability round. Select a group to follow its buyers and use **Replay crowd** to watch the allocation again for free.

Each round represents a shared software budget across product categories. Buyers weigh the price relative to their category, visibility, capacity, features and support. Segment preferences rotate through budget, reliability, innovation and support. A buyer who finds a full service tries the other one. The results show each group's split, unserved customers and share of all buyers. The season winner is the organization with more client subscriptions across four rounds. Operating profit breaks ties. The next season resets the score and retains cash and installed components.

For local network play, open **Guild match** and join opposing guilds as leads. Each guild launches a product through **Guild product workshop**. Open **Guild marketplace** and lock a price. Opponents see only readiness until both offers arrive. A locked offer freezes product edits and can be withdrawn before settlement. The server settles both sides in one action, pays sales into each guild's own cash balance, charges one month of upkeep and advances each product's clock. No timer or background charges apply. Regular workshop months earn money without adding market points. Seasonal market results are separate from the client delivery comparison.

## Foundry · local development sandbox

Run `node scripts/foundry.mjs` after installing project dependencies. Open `build/OrgBattle-Foundry.html` locally. This standalone build uses no network, account or career funds.

- The **Isometric Office** is the starting screen. Walk by tapping the floor, select a workstation directly, or use WASD / arrows and E. Escape returns to the floor. Gold marks a suggested destination.
- **Clients** switches briefs. **Build** opens the wiring board. **Library** opens reusable modules. **Test lab** replays the active wave and lets you jump to a customer's trace. **Servers** switches load and toggles outages. At **Delivery**, ship a passing wave with all parts online. **Portfolio** holds one snapshot per brief. Releasing the same project replaces its snapshot. Traffic dots on the floor indicate system status. Inspect individual events on the board.
- Start with **Festival tickets** at Build. Use Hint to highlight a relevant part and insertion point. The strip above the board opens Test lab on failure, Servers during an outage or Delivery after a passing wave. Follow Dev’s A12 request in Customer trace, inspect the duplicate write, then drag **Seat lock** onto the + between Identity and Database. A valid rejection counts as a pass. The wave result and detected capabilities describe the whole test. The trace and ledger show the selected tick.
- Select a component to inspect, fail, repair or remove it. Change Normal to Rush to send eight requests. In the festival rush, Asha retries after a lost reply. Put Receipt after Identity and before Seat lock. Queue spreads arrivals across ticks. A Worker accepts queued jobs in the background so the customer can leave without cancelling the work.
- Choose **Blank**, select a part and place it on the grid. Connect a round output to the destination by dragging or tapping each end. Balancer supports two outgoing paths. Other connections replace their previous destination. Select a + without a picked part to disconnect. Loops are rejected. The board supports up to 20 installed parts and 30 undo steps.
- To reuse a chain, select its first part, choose **Package**, then select its last part and name it. Gateway, Balancer and Response are boundaries. Open Library and insert the package like a part. Each copy expands into editable modules with its own costs. The last 12 packages use browser storage when available. Drafts, the selected project, load per project and portfolio also save in browser storage. Keep the same file path and browser profile. If storage is blocked or the existing save is invalid, the game warns you and keeps changes in memory. Undo history survives changing clients in the current tab only.
- Team messages, Shop search and File delivery have different acceptance tests. Detection recognizes modeled capabilities when their operations run. This is a deterministic teaching model. Customer patience, retries, capacity, authorization, payments and encryption are simulated. Build and upkeep figures are estimates, independent of guild accounts.

### Career and office expansion

Each of the four clients has a launch, change request, peak test and cost review. Ship at Delivery, then take the next contract in Portfolio or pick the client again. A passing wave can still miss the client requirement. The cost panel explains monthly support estimates. Unused components add $5 each, peak failures add $3 each and timeouts add another $2 each. The final review uses upkeep plus support. These are simulation estimates and never debit a real account.

A first delivery grants 100 XP and each newly demonstrated skill adds 20 XP. Every 250 XP earns a level. At 1, 3 and 6 completed contracts the studio gains monitoring hardware, a review terrace and a second expansion. The personal profile saves locally. Existing portfolio entries count as launches. Keep the file location and browser profile stable.

### Private development rooms

Build with `node scripts/foundry.mjs`. Run `node build/OrgBattle-Room.cjs` for a local room. To invite other devices on the same trusted network use `node build/OrgBattle-Room.cjs --lan` and share the printed LAN link privately. The host needs Node.js 22 or newer. Guests need a browser. A second browser profile works for local testing.

- Up to eight developers can join. Each sees teammates and their current desks. Select the same client at Clients. The dark strip tracks that client's shared contract. The personal brief and portfolio remain separate.
- Build or revise the workflow and choose Share design. A teammate can Load team design, run tests, make changes and hand it back or Ship for team. Undo restores the previous local draft. A stale revision cannot overwrite the latest share.
- The host checks the active contract. The person shipping and the last teammate to share the same unchanged graph earn room credit. Shared deliveries expand the room office. Room credit belongs to the current page session. Personal Delivery and XP remain browser-local.
- Each room is an in-memory development session over HTTP. There are no accounts or public matchmaking. Keep the invitation private and use only on a trusted LAN. Stop with Ctrl+C. Restarting discards the shared boards and creates a new invitation.


## Local matchmaking preview

After installing the project dependencies, run `node scripts/match-dev.mjs` and open `build/OrgBattle-Match-Dev.html` in a browser. The preview uses a single local queue and three switchable seats. It makes no network requests. Reloading or resetting clears the session.

1. Select Campus festival. Click **Find rival** on either side. Cancel once to check queue removal, then start both sides.
2. The first side has a Developer. Replace **Look up seat** with **Reserve**, then publish the workflow. Switch to that guild’s lead, sign off and deliver.
3. Switch to the other lead and publish a working solution. That lead covers empty roles. Sign off and deliver to compare scores.
4. Launch a product for each lead and lock both prices in Market to test a shared round. Switch between leads to compare the results.

## Running the game

- Install with `pnpm install --frozen-lockfile`. Run `pnpm dev`, or `pnpm build` then `pnpm start`.
- Run `pnpm typecheck`, `pnpm lint` and `pnpm test`. The offline edition is built with `node scripts/standalone.mjs` after installing development dependencies. Open `build/OrgBattle-Studio.html` locally. The script reuses the bundler from the pinned test toolchain.
- The standalone edition includes all three client projects, practice, saved drafts, blueprints and challenge codes. It omits the Next.js HQ and network rooms. Browser-local storage is per origin and may be unavailable for local files. Keep the same file location. Share a code from Delivery to keep a portable plan. Codes contain the plan and bid, not career progress.
- For live play run `ORGBATTLES_LAN=1 pnpm start` after building on a trusted LAN. Use a single Node process and open the same host in each browser. Rooms are disabled by default. No accounts, encrypted transport, durable storage, public matchmaking or anti-cheat. Keep invitation codes private and do not expose this experimental host to the internet.
- In **Guild match**, a lead creates a match for the current venue. Give teammates your team code and the other lead the rival code. Others choose a vacant seat. Pull a draft, edit in the office, return to Guild match and publish. A lead covers vacant seats. The QA reviewer pulls the latest design before sign-off. Revisions invalidate review. Only the lead ships. Both teams must deliver before comparing scores. Per-player drafts stay local. Save a blueprint before replacing a draft. Leave seats explicitly or allow two minutes after disconnection. A room expires after one hour without activity.
- A **Delivery** challenge can be played asynchronously with a link or offline code. Compare or fork a design without a clock. Only one career invoice is paid per signed client. Scores are for friendly competition.

See [research, decisions and playtest guide](docs/Founder-Studio-Research.md) for the evidence, limitations and remaining features.

---

This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
