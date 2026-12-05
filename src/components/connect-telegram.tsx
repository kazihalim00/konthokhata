"use client";

import { useState, useTransition } from "react";
import { connectTelegramBot } from "@/app/actions/auto";
import { useI18n } from "./prefs";

export function ConnectTelegramButton() {
  const { L } = useI18n();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <div>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await connectTelegramBot();
            setMsg(r.ok ? L("✓ Telegram বট এই সাইটের সাথে যুক্ত হয়েছে", "✓ Telegram bot connected to this site") : L(`যুক্ত করা যায়নি: ${r.error}`, `Could not connect: ${r.error}`));
          })
        }
        className="btn-outline w-full"
      >
        {pending ? L("যুক্ত হচ্ছে…", "Connecting…") : L("Telegram বট যুক্ত করুন (একবার)", "Connect Telegram bot (once)")}
      </button>
      {msg && <p role="status" className="mt-2 text-sm">{msg}</p>}
    </div>
  );
}
