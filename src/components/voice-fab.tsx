"use client";

import { useEffect, useRef, useState } from "react";
import { VoiceEntry } from "./voice-entry";
import { useI18n } from "./prefs";

export function VoiceFab({ variant = "fab" }: { variant?: "fab" | "wide" }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [key, setKey] = useState(0);
  const { L } = useI18n();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  useEffect(() => {
    // keyboard shortcut (desktop sidebar only): press "v" to open voice entry
    if (variant !== "wide") return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key === "v" && !e.metaKey && !e.ctrlKey && !["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName)) {
        setKey((k) => k + 1);
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [variant]);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setKey((k) => k + 1);
          setOpen(true);
        }}
        className={
          variant === "fab"
            ? "-mt-8 grid size-16 place-items-center rounded-full border-4 border-paper bg-brand text-white shadow-lg"
            : "btn-primary w-full justify-start shadow-sm"
        }
        aria-label={variant === "fab" ? L("ভয়েসে বাকি বা জমা লিখুন", "Record credit or payment by voice") : undefined}
        title={L("ভয়েসে লিখুন (v)", "Voice entry (v)")}
      >
        <svg viewBox="0 0 24 24" className={variant === "fab" ? "size-8" : "size-6"} fill="currentColor" aria-hidden>
          <path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-2.08A7 7 0 0 0 19 12h-2Z" />
        </svg>
        {variant === "wide" && (
          <span className="flex flex-1 items-center justify-between">
            {L("ভয়েসে লিখুন", "Voice entry")} <kbd className="rounded bg-white/20 px-1.5 text-xs font-normal">v</kbd>
          </span>
        )}
      </button>
      <dialog
        ref={ref}
        onClose={() => setOpen(false)}
        onClick={(e) => e.target === ref.current && setOpen(false)}
        className="m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-3xl bg-paper p-0 backdrop:bg-black/50 sm:m-auto sm:max-w-lg sm:rounded-3xl"
        aria-labelledby="voice-title"
      >
        <div className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="voice-title" className="text-xl font-bold">{L("মুখে বলে লিখুন", "Record by voice")}</h2>
            <button type="button" onClick={() => setOpen(false)} className="grid size-11 place-items-center rounded-full hover:bg-stone-200" aria-label={L("বন্ধ করুন", "Close")}>
              ✕
            </button>
          </div>
          {open && <VoiceEntry key={key} onClose={() => setOpen(false)} />}
        </div>
      </dialog>
    </>
  );
}
