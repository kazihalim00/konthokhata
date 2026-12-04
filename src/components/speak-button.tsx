"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { canSpeak, speak, stopSpeaking } from "./speech";
import { useI18n } from "./prefs";

const noopSubscribe = () => () => {};

export function SpeakButton({ text, label }: { text: string; label?: string }) {
  const { L } = useI18n();
  const [speaking, setSpeaking] = useState(false);
  const available = useSyncExternalStore(noopSubscribe, canSpeak, () => false);
  const [noBangla, setNoBangla] = useState(false);
  useEffect(() => () => stopSpeaking(), []);
  if (!available) return null;
  return (
    <div className="flex flex-col items-end">
      <button
        type="button"
        onClick={() => {
          if (speaking) {
            stopSpeaking();
            setSpeaking(false);
            return;
          }
          setSpeaking(true);
          speak(text, () => setSpeaking(false)).then((how) => {
            setNoBangla(how === "none");
            if (how === "none") setSpeaking(false);
          });
        }}
        className="btn-outline min-h-10 px-3 text-sm"
        aria-pressed={speaking}
      >
        {speaking ? L("⏹ থামান", "⏹ Stop") : (label ?? L("🔊 শুনুন", "🔊 Listen"))}
      </button>
      {noBangla && <span className="mt-1 text-xs text-muted">{L("এই ডিভাইসে বাংলা ভয়েস নেই, সেটিংস দেখুন", "No voice available on this device, see Settings")}</span>}
    </div>
  );
}
