// Natural (neural) Bangla voices served through /api/tts.
// Two providers, either or both can be configured with env vars:
//  - Google Gemini TTS  (GEMINI_API_KEY, free tier from Google AI Studio, no card needed)
//  - Azure Neural TTS   (AZURE_SPEECH_KEY + AZURE_SPEECH_REGION, Bangladeshi bn-BD voices)

export interface NeuralVoice {
  id: string; // "<provider>:<voice>"
  label: string;
  labelEn?: string;
}

export const GEMINI_VOICES: NeuralVoice[] = [
  { id: "gemini:Kore", label: "কোরে (নারী কণ্ঠ, স্পষ্ট)", labelEn: "Kore (female, clear)" },
  { id: "gemini:Aoede", label: "আওয়েদে (নারী কণ্ঠ, কোমল)", labelEn: "Aoede (female, soft)" },
  { id: "gemini:Leda", label: "লেডা (তরুণী কণ্ঠ)", labelEn: "Leda (young female)" },
  { id: "gemini:Charon", label: "শ্যারন (পুরুষ কণ্ঠ, শান্ত)", labelEn: "Charon (male, calm)" },
  { id: "gemini:Puck", label: "পাক (পুরুষ কণ্ঠ, প্রাণবন্ত)", labelEn: "Puck (male, lively)" },
  { id: "gemini:Fenrir", label: "ফেনরির (পুরুষ কণ্ঠ, ভারী)", labelEn: "Fenrir (male, deep)" },
];

export const AZURE_VOICES: NeuralVoice[] = [
  { id: "azure:bn-BD-NabanitaNeural", label: "নাবনিতা (বাংলাদেশ, নারী কণ্ঠ)", labelEn: "Nabanita (Bangladesh, female)" },
  { id: "azure:bn-BD-PradeepNeural", label: "প্রদীপ (বাংলাদেশ, পুরুষ কণ্ঠ)", labelEn: "Pradeep (Bangladesh, male)" },
  { id: "azure:bn-IN-TanishaaNeural", label: "তানিশা (কলকাতা, নারী কণ্ঠ)", labelEn: "Tanishaa (Kolkata, female)" },
  { id: "azure:bn-IN-BashkarNeural", label: "ভাস্কর (কলকাতা, পুরুষ কণ্ঠ)", labelEn: "Bashkar (Kolkata, male)" },
];

export function availableVoices(env: { gemini: boolean; azure: boolean }): NeuralVoice[] {
  return [...(env.azure ? AZURE_VOICES : []), ...(env.gemini ? GEMINI_VOICES : [])];
}

export function parseVoiceId(id: string): { provider: "azure" | "gemini"; name: string } | null {
  const [provider, name] = id.includes(":") ? id.split(":", 2) : ["azure", id];
  if (provider === "azure" && AZURE_VOICES.some((v) => v.id === `azure:${name}`)) return { provider, name };
  if (provider === "gemini" && GEMINI_VOICES.some((v) => v.id === `gemini:${name}`)) return { provider, name };
  return null;
}

function escapeXml(s: string) {
  return s.replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c]!);
}

/** Azure SSML. rate: 0.7..1.3 (1 = normal) */
export function buildSsml(text: string, voice: string, rate = 1) {
  const pct = Math.round((Math.min(1.3, Math.max(0.7, rate)) - 1) * 100);
  const lang = voice.slice(0, 5);
  // Short pause after each Bangla sentence (দাঁড়ি) makes it sound less rushed.
  const body = escapeXml(text).replace(/।\s*/g, '।<break time="250ms"/>');
  return `<speak version="1.0" xml:lang="${lang}"><voice name="${voice}"><prosody rate="${pct >= 0 ? "+" : ""}${pct}%">${body}</prosody></voice></speak>`;
}

/** Style prompt for Gemini TTS: natural Bangladeshi Bangla, pace from rate. */
export function geminiPrompt(text: string, rate = 1) {
  const pace = rate <= 0.85 ? "slowly and clearly" : rate >= 1.15 ? "a little quickly" : "at a natural pace";
  const language = /[\u0980-\u09FF]/.test(text) ? "natural Bangladeshi Bangla" : "clear, friendly English with a light South Asian accent";
  return `Read the following in ${language}, in a warm, friendly shopkeeper's-assistant tone, ${pace}:\n${text}`;
}

/** Wrap raw 16-bit mono PCM in a WAV header so browsers can play it. */
export function pcmToWav(pcm: Uint8Array, sampleRate = 24000): Uint8Array {
  const header = new ArrayBuffer(44);
  const v = new DataView(header);
  const w = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, "RIFF");
  v.setUint32(4, 36 + pcm.length, true);
  w(8, "WAVE");
  w(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); // PCM
  v.setUint16(22, 1, true); // mono
  v.setUint32(24, sampleRate, true);
  v.setUint32(28, sampleRate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  w(36, "data");
  v.setUint32(40, pcm.length, true);
  const out = new Uint8Array(44 + pcm.length);
  out.set(new Uint8Array(header), 0);
  out.set(pcm, 44);
  return out;
}
