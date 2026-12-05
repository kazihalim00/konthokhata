import "server-only";
import { buildSsml, geminiPrompt, pcmToWav } from "./voices";

export interface Audio {
  bytes: Uint8Array;
  type: string;
}

export async function azureTts(text: string, voice: string, rate: number): Promise<Audio> {
  const key = process.env.AZURE_SPEECH_KEY!;
  const region = process.env.AZURE_SPEECH_REGION!;
  const res = await fetch(`https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
    method: "POST",
    headers: {
      "Ocp-Apim-Subscription-Key": key,
      "Content-Type": "application/ssml+xml",
      "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3",
      "User-Agent": "konthokhata",
    },
    body: buildSsml(text, voice, rate),
  });
  if (!res.ok) throw new Error(`azure ${res.status}`);
  return { bytes: new Uint8Array(await res.arrayBuffer()), type: "audio/mpeg" };
}

const GEMINI_MODELS = (process.env.GEMINI_TTS_MODEL ?? "gemini-3.8-flash-tts,gemini-3.1-flash-tts-preview,gemini-2.5-flash-preview-tts").split(",");

function sampleRateFrom(mime: string | undefined) {
  const m = mime?.match(/rate=(\d+)/);
  return m ? Number(m[1]) : 24000;
}

/** Google Gemini TTS via generateContent. Tries the configured models in order. */
export async function geminiTts(text: string, voice: string, rate: number): Promise<Audio> {
  const key = process.env.GEMINI_API_KEY!;
  let lastError = "";
  for (const model of GEMINI_MODELS) {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model.trim()}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        contents: [{ parts: [{ text: geminiPrompt(text, rate) }] }],
        generationConfig: {
          responseModalities: ["AUDIO"],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } },
        },
      }),
    });
    if (!res.ok) {
      lastError = `${model} ${res.status}`;
      continue;
    }
    const json = (await res.json()) as { candidates?: { content?: { parts?: { inlineData?: { mimeType?: string; data?: string } }[] } }[] };
    const part = json.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)?.inlineData;
    if (!part?.data) {
      lastError = `${model} no audio`;
      continue;
    }
    const raw = Uint8Array.from(Buffer.from(part.data, "base64"));
    if (part.mimeType?.includes("wav")) return { bytes: raw, type: "audio/wav" };
    return { bytes: pcmToWav(raw, sampleRateFrom(part.mimeType)), type: "audio/wav" };
  }
  throw new Error(`gemini failed: ${lastError}`);
}
