import { db } from "@/db";
import { seedDemo } from "@/db/seed-demo";

// Called nightly by Vercel Cron (see vercel.json) to restore the demo shop for judges.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const result = await seedDemo(db);
  return Response.json({ ok: true, ...result });
}
