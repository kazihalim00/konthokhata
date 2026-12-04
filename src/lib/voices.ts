// Natural (neural) Bangla voices served through /api/tts when AZURE_SPEECH_KEY is configured.
export const NEURAL_VOICES = [
  { id: "bn-BD-NabanitaNeural", label: "নাবনিতা (বাংলাদেশ, নারী কণ্ঠ)" },
  { id: "bn-BD-PradeepNeural", label: "প্রদীপ (বাংলাদেশ, পুরুষ কণ্ঠ)" },
  { id: "bn-IN-TanishaaNeural", label: "তানিশা (কলকাতা, নারী কণ্ঠ)" },
  { id: "bn-IN-BashkarNeural", label: "ভাস্কর (কলকাতা, পুরুষ কণ্ঠ)" },
] as const;

export type NeuralVoiceId = (typeof NEURAL_VOICES)[number]["id"];

export function isNeuralVoice(id: string): id is NeuralVoiceId {
  return NEURAL_VOICES.some((v) => v.id === id);
}

function escapeXml(s: string) {
  return s.replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c]!);
}

/** rate: 0.7..1.3 (1 = normal) */
export function buildSsml(text: string, voice: NeuralVoiceId, rate = 1) {
  const pct = Math.round((Math.min(1.3, Math.max(0.7, rate)) - 1) * 100);
  const lang = voice.slice(0, 5);
  // Short pause after each Bangla sentence (দাঁড়ি) makes it sound less rushed.
  const body = escapeXml(text).replace(/।\s*/g, '।<break time="250ms"/>');
  return `<speak version="1.0" xml:lang="${lang}"><voice name="${voice}"><prosody rate="${pct >= 0 ? "+" : ""}${pct}%">${body}</prosody></voice></speak>`;
}
