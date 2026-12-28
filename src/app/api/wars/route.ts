import { handleWar } from "@/studio/wars";
export async function POST(req: Request) {
  if (process.env.ORGBATTLES_LAN !== "1")
    return Response.json(
      { error: "Start a multiplayer host to find guilds." },
      { status: 403 },
    );
  if (
    req.headers.get("content-type") !== "application/json" ||
    req.headers.get("origin") !== new URL(req.url).origin
  )
    return new Response(null, { status: 403 });
  try {
    const raw = await req.text();
    if (raw.length > 1024) throw Error();
    return Response.json(handleWar(JSON.parse(raw)));
  } catch {
    return Response.json(
      { error: "Order unavailable. Refresh your war." },
      { status: 400 },
    );
  }
}
