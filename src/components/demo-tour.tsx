"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { useI18n } from "./prefs";

const KEY = "bk:tour-hidden";
const noop = () => () => {};

/** A short guided checklist for first-time visitors of the demo shop (e.g. judges). */
export function DemoTour() {
  const hiddenStored = useSyncExternalStore(noop, () => localStorage.getItem(KEY) === "1", () => true);
  const [hidden, setHidden] = useState(false);
  const { L } = useI18n();
  if (hidden || hiddenStored) return null;
  const steps = [
    { text: L("লাল 🎙️ বোতাম চাপুন, তারপর বলুন বা উদাহরণে চাপুন: “করিম ভাই ৫০০ টাকা বাকি নিল”", "Tap the red 🎙️ button, then speak or tap an example: “করিম ভাই ৫০০ টাকা বাকি নিল” (Karim took ৳500 on credit)"), href: null },
    { text: L("এক বাক্যে দুটো হিসাব বলে দেখুন: “জামাল ৩০০ বাকি আর হাসান ১০০০ জমা দিল”", "Try two entries in one sentence: “জামাল ৩০০ বাকি আর হাসান ১০০০ জমা দিল”"), href: null },
    { text: L("সুমন আহমেদের পাতায় গিয়ে ঝুঁকি স্কোর, কিস্তি প্ল্যান আর WhatsApp তাগাদা দেখুন", "Open Sumon Ahmed to see the risk score, installment plan and WhatsApp reminder"), href: "/app/customers" },
    { text: L("মাসের হিসাব খুলে 🔊 শুনুন চাপুন", "Open the monthly report and tap 🔊 Listen"), href: "/app/summary" },
    { text: L("সেটিংস থেকে পছন্দের কণ্ঠ, ভাষা আর থিম বেছে নিন", "Pick a voice, language and theme in Settings"), href: "/app/settings" },
  ];
  return (
    <section aria-labelledby="tour" className="card border-sky-200 bg-sky-50/60 p-5">
      <div className="flex items-start justify-between gap-2">
        <h2 id="tour" className="text-lg font-bold">{L("👋 ১ মিনিটে ঘুরে দেখুন", "👋 1-minute tour")}</h2>
        <button
          type="button"
          onClick={() => {
            localStorage.setItem(KEY, "1");
            setHidden(true);
          }}
          className="rounded-lg px-2 py-1 text-sm text-muted hover:bg-surface"
        >
          {L("লুকান ✕", "Hide ✕")}
        </button>
      </div>
      <ol className="mt-2 list-decimal space-y-1.5 pl-5">
        {steps.map((s) => (
          <li key={s.text}>{s.href ? <Link href={s.href} className="underline decoration-sky-300 underline-offset-4 hover:text-sky-900">{s.text}</Link> : s.text}</li>
        ))}
      </ol>
    </section>
  );
}
