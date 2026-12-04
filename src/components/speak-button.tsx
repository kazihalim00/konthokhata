"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { canSpeak, speak, stopSpeaking } from "./speech";

const noopSubscribe = () => () => {};

export function SpeakButton({ text }: { text: string }) {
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
          const ok = speak(text, () => setSpeaking(false));
          setNoBangla(!ok);
        }}
        className="btn-outline min-h-10 px-3 text-sm"
        aria-pressed={speaking}
      >
        {speaking ? "⏹ থামান" : "🔊 শুনুন"}
      </button>
      {noBangla && <span className="mt-1 text-xs text-muted">এই ফোনে বাংলা ভয়েস নেই</span>}
    </div>
  );
}
