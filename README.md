# OrgBattles • Founder Studio

Open the isometric office at `/`. Click **Client** and **Reproduce the complaint**. Use WASD or arrows to select a desk, E to open it and Escape to close. The second route, `/hq`, keeps the legacy arcade and its saved base.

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
