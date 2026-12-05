import { readSession } from "@/lib/session";
import { buildScanPrompt, normalizeScan, SCAN_SCHEMA } from "@/lib/khata-scan";
import { listCustomerNames } from "@/lib/queries";

// POST an image of a paper khata page; returns rows for the owner to review.
const MODELS = (process.env.GEMINI_VISION_MODEL ?? "gemini-flash-latest,gemini-3.6-flash,gemini-3-flash-preview,gemini-2.5-flash").split(",").map((m) => m.trim());
const MAX_BYTES = 6 * 1024 * 1024;
const recent = new Map<string, number[]>(); // per-shop rate limit (per server instance)

export async function POST(request: Request) {
  const session = await readSession();
  if (!session) return new Response("Unauthorized", { status: 401 });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return Response.json({ ok: false, error: "not-configured" }, { status: 501 });

  const now = Date.now();
  const hits = (recent.get(session.shopId) ?? []).filter((t) => now - t < 60 * 60_000);
  if (hits.length >= 30) return Response.json({ ok: false, error: "rate-limited" }, { status: 429 });
  recent.set(session.shopId, [...hits, now]);

  const form = await request.formData().catch(() => null);
  const file = form?.get("image");
  if (!(file instanceof File)) return Response.json({ ok: false, error: "no-image" }, { status: 400 });
  if (file.size > MAX_BYTES) return Response.json({ ok: false, error: "too-large" }, { status: 413 });
  if (!/^image\/(jpeg|png|webp|heic|heif)$/.test(file.type)) return Response.json({ ok: false, error: "bad-type" }, { status: 415 });
  const data = Buffer.from(await file.arrayBuffer()).toString("base64");
  const prompt = buildScanPrompt((await listCustomerNames(session.shopId)).map((c) => c.name));

  let lastError = "";
  for (const model of MODELS) {
    try {
      const res = await fetch(`${process.env.GEMINI_API_BASE ?? "https://generativelanguage.googleapis.com"}/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": key },
        signal: AbortSignal.timeout(45_000),
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ inline_data: { mime_type: file.type, data } }, { text: prompt }] }],
          generationConfig: { responseMimeType: "application/json", responseSchema: SCAN_SCHEMA, temperature: 0 },
        }),
      });
      if (res.status === 404 || res.status === 400) {
        lastError = `${model}: ${res.status}`;
        continue; // model not available on this key; try the next one
      }
      if (!res.ok) {
        lastError = `${model}: ${res.status}`;
        continue;
      }
      const json = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
      const text = json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
      let parsed: unknown = null;
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = null;
      }
      return Response.json({ ok: true, rows: normalizeScan(parsed), model });
    } catch (e) {
      lastError = `${model}: ${e instanceof Error ? e.message : "error"}`;
    }
  }
  console.error("khata scan failed", lastError);
  return Response.json({ ok: false, error: "scan-failed" }, { status: 502 });
}
