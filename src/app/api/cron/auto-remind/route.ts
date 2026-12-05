import { runAutoReminders } from "@/lib/auto-run";

// Daily at 10:00 Bangladesh time (see vercel.json). Sends due reminders automatically.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const results = await runAutoReminders({ origin: new URL(request.url).origin });
  const count = (s: string) => results.filter((r) => r.status === s).length;
  return Response.json({
    ok: true,
    checked: results.length,
    sent: count("sent"),
    simulated: count("simulated"),
    failed: count("failed"),
    needsManual: count("needsManual"),
  });
}
