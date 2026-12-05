"use client";

import { useI18n } from "./prefs";

/** Opens the browser's print dialog; "Save as PDF" there gives a PDF. */
export function PrintButton({ className = "" }: { className?: string }) {
  const { L } = useI18n();
  return (
    <button type="button" onClick={() => window.print()} className={`btn-outline min-h-10 px-3 text-sm print:hidden ${className}`}>
      {L("🖨️ প্রিন্ট / PDF", "🖨️ Print / PDF")}
    </button>
  );
}
