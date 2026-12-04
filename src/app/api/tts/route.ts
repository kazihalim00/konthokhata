import { readSession } from "@/lib/session";
import { availableVoices, parseVoiceId } from "@/lib/voices";
import { azureTts, geminiTts, type Audio } from "@/lib/tts-providers";

function configured() {
  return {
    azure: !!(process.env.AZURE_SPEECH_KEY && process.env.AZURE_SPEECH_REGION),
    gemini: !!process.env.GEMINI_API_KEY,
  };
}

// GET: which natural voices are available. POST: synthesise speech.
export async function GET() {
  const env = configured();
  const voices = availableVoices(env);
  return Response.json({ neural: voices.length > 0, voices });
}

const memo = new Map<string, Audio>(); // small in-memory cache per server instance

export async function POST(request: Request) {
  const env = configured();
  const voices = availableVoices(env);
  if (!voices.length) return new Response("TTS not configured", { status: 501 });
  if (!(await readSession())) return new Response("Unauthorized", { status: 401 });

  const body = (await request.json().catch(() => null)) as { text?: string; voice?: string; rate?: number } | null;
  const text = (body?.text ?? "").trim().slice(0, 1200);
  if (!text) return new Response("No text", { status: 400 });
  const rate = typeof body?.rate === "number" ? Math.min(1.3, Math.max(0.7, body.rate)) : 1;
  const chosen = (body?.voice && voices.some((v) => v.id === body.voice) ? body.voice : voices[0].id)!;
  const voice = parseVoiceId(chosen)!;

  const cacheKey = `${chosen}|${rate}|${text}`;
  let audio = memo.get(cacheKey);
  if (!audio) {
    try {
      audio = voice.provider === "azure" ? await azureTts(text, voice.name, rate) : await geminiTts(text, voice.name, rate);
    } catch (e) {
      console.error("tts failed", e);
      return new Response("TTS failed", { status: 502 });
    }
    if (memo.size > 200) memo.clear();
    memo.set(cacheKey, audio);
  }
  return new Response(audio.bytes as BodyInit, { headers: { "Content-Type": audio.type, "Cache-Control": "private, max-age=86400" } });
}
