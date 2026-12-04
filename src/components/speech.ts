"use client";

// Minimal typings for the Web Speech API (not in TS DOM lib everywhere).
export interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
}

export function getRecognition(): SpeechRecognitionLike | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike };
  const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  if (!Ctor) return null;
  const r = new Ctor();
  r.lang = "bn-BD";
  r.interimResults = true;
  r.continuous = false;
  r.maxAlternatives = 1;
  return r;
}

// ---------------- text to speech ----------------
// Prefers natural neural voices from /api/tts (Azure, bn-BD); falls back to the device's Bangla voices.

export interface VoicePrefs {
  voice: string; // "auto" | neural voice id | "device:<voiceURI>"
  rate: number; // 0.7..1.3
}

const PREFS_KEY = "bk:voice";
const DEFAULT_PREFS: VoicePrefs = { voice: "auto", rate: 1 };

export function getVoicePrefs(): VoicePrefs {
  if (typeof window === "undefined") return DEFAULT_PREFS;
  try {
    return { ...DEFAULT_PREFS, ...JSON.parse(localStorage.getItem(PREFS_KEY) ?? "{}") };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function setVoicePrefs(p: VoicePrefs) {
  localStorage.setItem(PREFS_KEY, JSON.stringify(p));
}

let neuralInfo: Promise<{ neural: boolean; voices: { id: string; label: string }[] }> | null = null;
export function getNeuralVoices() {
  neuralInfo ??= fetch("/api/tts")
    .then((r) => (r.ok ? r.json() : { neural: false, voices: [] }))
    .catch(() => ({ neural: false, voices: [] }));
  return neuralInfo;
}

export function canSpeak() {
  return typeof window !== "undefined" && ("speechSynthesis" in window || "Audio" in window);
}

/** Bangla voices installed on this device/browser, best first. */
export function deviceBanglaVoices(): SpeechSynthesisVoice[] {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return [];
  const score = (v: SpeechSynthesisVoice) =>
    (/natural|online|neural/i.test(v.name) ? 4 : 0) + (/google/i.test(v.name) ? 2 : 0) + (v.lang.toLowerCase() === "bn-bd" ? 1 : 0);
  return window.speechSynthesis
    .getVoices()
    .filter((v) => v.lang.toLowerCase().startsWith("bn"))
    .sort((a, b) => score(b) - score(a));
}

let currentAudio: HTMLAudioElement | null = null;

export function stopSpeaking() {
  if (typeof window === "undefined") return;
  currentAudio?.pause();
  currentAudio = null;
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
}

function speakWithDevice(text: string, prefs: VoicePrefs, onEnd?: () => void): boolean {
  if (!("speechSynthesis" in window)) return false;
  const voices = deviceBanglaVoices();
  const wanted = prefs.voice.startsWith("device:") ? voices.find((v) => `device:${v.voiceURI}` === prefs.voice) : undefined;
  const voice = wanted ?? voices[0];
  const u = new SpeechSynthesisUtterance(text);
  u.lang = voice?.lang ?? "bn-BD";
  if (voice) u.voice = voice;
  u.rate = prefs.rate * 0.95;
  if (onEnd) {
    u.onend = onEnd;
    u.onerror = onEnd;
  }
  window.speechSynthesis.speak(u);
  return !!voice;
}

/**
 * Read Bangla text aloud with the user's chosen voice.
 * Resolves to "neural" | "device" | "none" (no Bangla voice available).
 */
export async function speak(text: string, onEnd?: () => void, override?: Partial<VoicePrefs>): Promise<"neural" | "device" | "none"> {
  if (typeof window === "undefined") return "none";
  stopSpeaking();
  const prefs = { ...getVoicePrefs(), ...override };
  const info = await getNeuralVoices();
  const neuralId = prefs.voice === "auto" ? (info.neural ? info.voices[0]?.id : undefined) : info.voices.find((v) => v.id === prefs.voice)?.id;
  if (neuralId) {
    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, voice: neuralId, rate: prefs.rate }),
      });
      if (res.ok) {
        const url = URL.createObjectURL(await res.blob());
        const audio = new Audio(url);
        currentAudio = audio;
        audio.onended = () => {
          URL.revokeObjectURL(url);
          onEnd?.();
        };
        await audio.play();
        return "neural";
      }
    } catch {
      // fall through to device voice
    }
  }
  return speakWithDevice(text, prefs, onEnd) ? "device" : "none";
}
