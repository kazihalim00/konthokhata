"use client";

import { useEffect, useState } from "react";
import { deviceBanglaVoices, getNeuralVoices, getVoicePrefs, setVoicePrefs, speak, stopSpeaking, type VoicePrefs } from "./speech";
import { useI18n } from "./prefs";

const SAMPLE_BN = "আসসালামু আলাইকুম। করিম মিয়ার নামে পাঁচশো টাকা বাকি লেখা হলো। এই মাসে আপনি মোট বারো হাজার টাকা আদায় করেছেন।";
const SAMPLE_EN = "Hello! Five hundred taka credit recorded for Karim Mia. This month you have collected twelve thousand taka.";

interface Option {
  id: string;
  label: string;
  labelEn?: string;
  kind: "neural" | "device";
}

export function VoiceSettings() {
  const [prefs, setPrefs] = useState<VoicePrefs>({ voice: "auto", rate: 1 });
  const [options, setOptions] = useState<Option[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [playing, setPlaying] = useState<string | null>(null);
  const { L, n: toBanglaDigits } = useI18n();

  useEffect(() => {
    let alive = true;
    const load = async () => {
      const info = await getNeuralVoices();
      const device = deviceBanglaVoices().map((v) => ({ id: `device:${v.voiceURI}`, label: `${v.name} (এই ডিভাইসের ভয়েস)`, labelEn: `${v.name} (this device)`, kind: "device" as const }));
      if (!alive) return;
      setOptions([...info.voices.map((v) => ({ ...v, kind: "neural" as const })), ...device]);
      setPrefs(getVoicePrefs());
      setLoaded(true);
    };
    load();
    // Device voices load asynchronously in Chrome
    window.speechSynthesis?.addEventListener?.("voiceschanged", load);
    return () => {
      alive = false;
      window.speechSynthesis?.removeEventListener?.("voiceschanged", load);
      stopSpeaking();
    };
  }, []);

  function update(next: VoicePrefs) {
    setPrefs(next);
    setVoicePrefs(next);
  }

  async function preview(voice: string) {
    if (playing === voice) {
      stopSpeaking();
      setPlaying(null);
      return;
    }
    setPlaying(voice);
    const how = await speak(L(SAMPLE_BN, SAMPLE_EN), () => setPlaying(null), { voice });
    if (how === "none") setPlaying(null);
  }

  const hasNeural = options.some((o) => o.kind === "neural");

  return (
    <section className="card space-y-4 p-5" aria-labelledby="voice-settings">
      <div>
        <h2 id="voice-settings" className="text-lg font-bold">{L("🔊 অ্যাপের কণ্ঠ", "🔊 App voice")}</h2>
        <p className="text-sm text-muted">{L("হিসাব লেখা হলে আর মাসের সারাংশ কোন কণ্ঠে শুনবেন, বেছে নিন।", "Choose the voice for confirmations and the monthly summary.")}</p>
      </div>

      {loaded && !hasNeural && (
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-950">
          {L("মানুষের মতো AI কণ্ঠ এখনো চালু হয়নি, তাই এই ডিভাইসের ভয়েস ব্যবহার হচ্ছে। Microsoft Edge ব্রাউজারে বাংলাদেশি নাবনিতা আর প্রদীপের কণ্ঠ বিনামূল্যে পাওয়া যায়।", "Natural AI voices are not enabled, so this device's voice is used. Microsoft Edge offers free Bangladeshi voices (Nabanita, Pradeep).")}
        </p>
      )}

      <fieldset className="space-y-2">
        <legend className="sr-only">{L("কণ্ঠ বেছে নিন", "Choose a voice")}</legend>
        {[{ id: "auto", label: hasNeural ? `${L("স্বয়ংক্রিয়", "Automatic")} (${L(options[0].label, options[0].labelEn ?? options[0].label).split(" (")[0]})` : L("স্বয়ংক্রিয় (সেরা ভয়েস)", "Automatic (best voice)"), labelEn: undefined as string | undefined, kind: "neural" as const }, ...options].map((o) => (
          <div key={o.id} className={`flex min-h-12 items-center gap-3 rounded-xl border px-4 py-2 ${prefs.voice === o.id ? "border-brand bg-rose-50" : "border-line bg-surface"}`}>
            <input
              type="radio"
              id={`v-${o.id}`}
              name="voice"
              checked={prefs.voice === o.id}
              onChange={() => update({ ...prefs, voice: o.id })}
              className="size-5 accent-brand"
            />
            <label htmlFor={`v-${o.id}`} className="flex-1 cursor-pointer">
              {o.labelEn ? L(o.label, o.labelEn) : o.label}
              {o.kind === "neural" && o.id !== "auto" && <span className="ml-2 rounded-full bg-emerald-50 px-2 text-xs text-emerald-800 ring-1 ring-emerald-200">{L("স্বাভাবিক কণ্ঠ", "Natural voice")}</span>}
            </label>
            <button type="button" onClick={() => preview(o.id)} className="rounded-lg border border-line bg-surface px-3 py-1.5 text-sm" aria-label={`${o.labelEn ? L(o.label, o.labelEn) : o.label} ${L("শুনুন", "preview")}`}>
              {playing === o.id ? "⏹" : L("▶ শুনুন", "▶ Play")}
            </button>
          </div>
        ))}
        {loaded && options.length === 0 && <p className="text-sm text-muted">{L("এই ব্রাউজারে কোনো বাংলা ভয়েস পাওয়া যায়নি।", "No Bangla voice found in this browser.")}</p>}
      </fieldset>

      <div>
        <label htmlFor="rate" className="label">
          {L("কথার গতি", "Speed")}: {toBanglaDigits(prefs.rate.toFixed(1))}x
        </label>
        <input
          id="rate"
          type="range"
          min={0.7}
          max={1.3}
          step={0.1}
          value={prefs.rate}
          onChange={(e) => update({ ...prefs, rate: Number(e.target.value) })}
          className="w-full accent-brand"
        />
        <div className="flex justify-between text-xs text-muted">
          <span>{L("ধীরে", "Slow")}</span>
          <span>{L("স্বাভাবিক", "Normal")}</span>
          <span>{L("দ্রুত", "Fast")}</span>
        </div>
      </div>
    </section>
  );
}
