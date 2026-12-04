"use client";

import { useState } from "react";
import { VoiceEntry } from "./voice-entry";
import { useI18n } from "./prefs";

/** Inline voice entry on the dashboard, collapsed to a big call-to-action. */
export function VoiceEntryCard() {
  const [open, setOpen] = useState(false);
  const { L } = useI18n();
  return (
    <section aria-labelledby="voice-card" className="card p-5">
      <h2 id="voice-card" className="text-xl font-bold">{L("🎙️ মুখে বলে হিসাব লিখুন", "🎙️ Record by voice")}</h2>
      {!open ? (
        <>
          <p className="mt-1 text-muted">{L("যেমন:", "Speak in Bangla, e.g.")} &ldquo;করিম ভাই ৫০০ টাকা বাকি নিল&rdquo; {L("বা", "or")} &ldquo;রহিমা আপা দুই হাজার টাকা জমা দিল&rdquo;</p>
          <button type="button" onClick={() => setOpen(true)} className="btn-primary mt-4 w-full text-lg">
            {L("বলা শুরু করুন", "Start speaking")}
          </button>
        </>
      ) : (
        <div className="mt-3">
          <VoiceEntry autoStart />
        </div>
      )}
    </section>
  );
}
