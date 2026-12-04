import { readSession } from "@/lib/session";
import { buildSsml, isNeuralVoice, NEURAL_VOICES } from "@/lib/voices";

// GET: which natural voices are available. POST: synthesise speech (mp3).
export async function GET() {
  const enabled = !!(process.env.AZURE_SPEECH_KEY && process.env.AZURE_SPEECH_REGION);
  return Response.json({ neural: enabled, voices: enabled ? NEURAL_VOICES : [] });
}

const memo = new Map<string, ArrayBuffer>(); // small in-memory cache per server instance

export async function POST(request: Request) {
  const key = process.env.AZURE_SPEECH_KEY;
  const region = process.env.AZURE_SPEECH_REGION;
  if (!key || !region) return new Response("TTS not configured", { status: 501 });
  if (!(await readSession())) return new Response("Unauthorized", { status: 401 });

  const body = (await request.json().catch(() => null)) as { text?: string; voice?: string; rate?: number } | null;
  const text = (body?.text ?? "").trim().slice(0, 1200);
  const voice = body?.voice && isNeuralVoice(body.voice) ? body.voice : "bn-BD-NabanitaNeural";
  const rate = typeof body?.rate === "number" ? body.rate : 1;
  if (!text) return new Response("No text", { status: 400 });

  const cacheKey = `${voice}|${rate}|${text}`;
  let audio = memo.get(cacheKey);
  if (!audio) {
    const res = await fetch(`https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
      method: "POST",
      headers: {
        "Ocp-Apim-Subscription-Key": key,
        "Content-Type": "application/ssml+xml",
        "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3",
        "User-Agent": "bakibondhu",
      },
      body: buildSsml(text, voice, rate),
    });
    if (!res.ok) return new Response(`TTS failed (${res.status})`, { status: 502 });
    audio = await res.arrayBuffer();
    if (memo.size > 200) memo.clear();
    memo.set(cacheKey, audio);
  }
  return new Response(audio, { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "private, max-age=86400" } });
}
