import { createHub } from "@/studio/rooms";
const run = createHub();
export async function POST(request: Request) {
  if (process.env.ORGBATTLES_LAN !== "1")
    return Response.json(
      { error: "Room host disabled. Start a trusted LAN host first." },
      { status: 403 },
    );
  if (request.headers.get("content-type") !== "application/json")
    return new Response(null, { status: 415 });
  const raw = await request.text();
  if (raw.length > 4096) return new Response(null, { status: 413 });
  try {
    return Response.json(run(JSON.parse(raw)));
  } catch (e) {
    return Response.json(
      { error: e instanceof Error ? e.message : "Invalid request." },
      { status: 400 },
    );
  }
}
