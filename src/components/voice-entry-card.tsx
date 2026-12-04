"use client";

import { useState } from "react";
import { VoiceEntry } from "./voice-entry";

/** Inline voice entry on the dashboard, collapsed to a big call-to-action. */
export function VoiceEntryCard() {
  const [open, setOpen] = useState(false);
  return (
    <section aria-labelledby="voice-card" className="card p-5">
      <h2 id="voice-card" className="text-xl font-bold">🎙️ মুখে বলে হিসাব লিখুন</h2>
      {!open ? (
        <>
          <p className="mt-1 text-muted">যেমন: &ldquo;করিম ভাই ৫০০ টাকা বাকি নিল&rdquo; বা &ldquo;রহিমা আপা দুই হাজার টাকা জমা দিল&rdquo;</p>
          <button type="button" onClick={() => setOpen(true)} className="btn-primary mt-4 w-full text-lg">
            বলা শুরু করুন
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
