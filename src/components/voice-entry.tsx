"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { commitVoiceEntry } from "@/app/actions/ledger";
import { matchCustomers, parseEntries, type ParsedEntry } from "@/lib/parser";
import { enqueue, newClientRef } from "@/lib/offline-queue";
import { useCustomers } from "./customers-context";

interface Draft {
  parsed: ParsedEntry;
  matches: { id: string; name: string; score: number }[];
  customerChoice: string; // customer id or "new"
  newName: string;
  type: "credit" | "payment";
  amount: string;
  note: string;
}
import { formatTaka, toBanglaDigits } from "@/lib/bangla";
import { getRecognition, speak, type SpeechRecognitionLike } from "./speech";

type Phase = "idle" | "listening" | "confirm" | "saved";

const noopSubscribe = () => () => {};

const EXAMPLES = ["করিম ভাই ৫০০ টাকা বাকি নিল", "জামাল ৩০০ বাকি আর হাসান ১০০০ জমা দিল", "রহিমা আপা দেড় হাজার টাকা জমা দিল", "সুমন ২ কেজি চাল ১৪০ টাকা বাকি", "হাসান বিকাশে ১২০০ টাকা দিয়েছে"];

export function VoiceEntry({ onClose, autoStart = false }: { onClose?: () => void; autoStart?: boolean }) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [transcript, setTranscript] = useState("");
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const browserSupports = useSyncExternalStore(noopSubscribe, () => !!getRecognition(), () => null);
  const [blocked, setBlocked] = useState(false);
  const supported = blocked ? false : browserSupports;
  const [saved, setSaved] = useState<{ customerId: string | null; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const customers = useCustomers();

  useEffect(() => () => recRef.current?.abort(), []);

  useEffect(() => {
    if (autoStart && supported) startListening();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStart, supported]);

  function startListening() {
    const rec = getRecognition();
    if (!rec) {
      setBlocked(true);
      return;
    }
    recRef.current = rec;
    setError(null);
    setTranscript("");
    setPhase("listening");
    let finalText = "";
    rec.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finalText += r[0].transcript;
        else interim += r[0].transcript;
      }
      setTranscript(finalText || interim);
    };
    rec.onerror = (e) => {
      setPhase("idle");
      setError(e.error === "not-allowed" ? "মাইক্রোফোনের অনুমতি দিন, অথবা নিচে লিখুন।" : e.error === "no-speech" ? "কিছু শোনা যায়নি, আবার বলুন।" : "শুনতে সমস্যা হচ্ছে, নিচে লিখে দিন।");
    };
    rec.onend = () => {
      if (finalText.trim()) analyse(finalText);
      else setPhase((p) => (p === "listening" ? "idle" : p));
    };
    rec.start();
  }

  function stopListening() {
    recRef.current?.stop();
  }

  function analyse(text: string) {
    setError(null);
    setTranscript(text);
    // Parsing runs in the browser: instant, and works offline.
    const next = parseEntries(text.slice(0, 400)).map((parsed): Draft => {
      const matches = parsed.name ? matchCustomers(parsed.name, customers, 4).map((m) => ({ id: m.customer.id, name: m.customer.name, score: m.score })) : [];
      const best = matches[0];
      return {
        parsed,
        matches,
        customerChoice: best && best.score >= 0.75 ? best.id : parsed.name ? "new" : best?.id ?? "",
        newName: parsed.name ?? "",
        type: parsed.type ?? "credit",
        amount: parsed.amount ? String(parsed.amount) : "",
        note: parsed.note ?? "",
      };
    });
    setDrafts(next);
    setPhase("confirm");
  }

  function updateDraft(i: number, patch: Partial<Draft>) {
    setDrafts((ds) => ds.map((d, j) => (j === i ? { ...d, ...patch } : d)));
  }

  function save() {
    for (const [i, d] of drafts.entries()) {
      const label = drafts.length > 1 ? `${toBanglaDigits(i + 1)} নম্বর এন্ট্রিতে ` : "";
      if (!Number(d.amount)) return setError(`${label}টাকার পরিমাণ দিন`);
      if (!d.customerChoice) return setError(`${label}কাস্টমার বেছে নিন`);
      if (d.customerChoice === "new" && !d.newName.trim()) return setError(`${label}নতুন কাস্টমারের নাম দিন`);
    }
    setError(null);
    const entries = drafts.map((d) => ({
      name: d.customerChoice === "new" ? d.newName.trim() : d.matches.find((m) => m.id === d.customerChoice)?.name ?? "",
      payload: {
        customerId: d.customerChoice === "new" ? undefined : d.customerChoice,
        newCustomerName: d.customerChoice === "new" ? d.newName.trim() : undefined,
        type: d.type,
        amount: Math.round(Number(d.amount)),
        note: d.note.trim() || null,
        clientRef: newClientRef(),
        createdAt: new Date().toISOString(),
      },
    }));
    const sentence = (e: (typeof entries)[number]) => `${e.name}-এর নামে ${formatTaka(e.payload.amount)} ${e.payload.type === "credit" ? "বাকি" : "জমা"}`;
    const done = (customerId: string | null, offline: boolean) => {
      const text = `${entries.map(sentence).join(", ")} ${offline ? "ফোনে জমা রাখা হলো, নেট এলে খাতায় উঠবে।" : "লেখা হলো।"}`;
      setSaved({ customerId: entries.length === 1 ? customerId : null, text });
      setPhase("saved");
      void speak(text.replace(/৳([০-৯,]+)/g, "$1 টাকা"));
    };
    const queueAll = () => entries.forEach((e) => enqueue({ ...e.payload, customerName: e.name }));
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      queueAll();
      return done(null, true);
    }
    startTransition(async () => {
      let lastId: string | null = null;
      for (const [i, e] of entries.entries()) {
        try {
          const res = await commitVoiceEntry(e.payload);
          if (!res.ok) return setError(res.error);
          lastId = res.id ?? null;
        } catch {
          // network dropped mid-request: keep the rest safely on the phone
          entries.slice(i).forEach((r) => enqueue({ ...r.payload, customerName: r.name }));
          return done(null, true);
        }
      }
      done(lastId, false);
    });
  }

  function reset() {
    setPhase("idle");
    setTranscript("");
    setTyped("");
    setDrafts([]);
    setSaved(null);
    setError(null);
  }

  return (
    <div className="space-y-4">
      {(phase === "idle" || phase === "listening") && (
        <>
          <div className="flex flex-col items-center gap-3 py-2">
            <button
              type="button"
              onClick={phase === "listening" ? stopListening : startListening}
              disabled={supported === false}
              className={`grid size-28 place-items-center rounded-full bg-brand text-white shadow-lg transition disabled:bg-stone-300 ${phase === "listening" ? "listening" : ""}`}
              aria-label={phase === "listening" ? "শোনা বন্ধ করুন" : "বলা শুরু করুন"}
            >
              <svg viewBox="0 0 24 24" className="size-12" fill="currentColor" aria-hidden>
                {phase === "listening" ? <rect x="6" y="6" width="12" height="12" rx="2" /> : <path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-2.08A7 7 0 0 0 19 12h-2Z" />}
              </svg>
            </button>
            <p className="text-center text-lg font-medium" aria-live="polite">
              {phase === "listening" ? "শুনছি... বলা শেষ হলে বোতাম চাপুন" : supported === false ? "এই ব্রাউজারে ভয়েস নেই, নিচে লিখুন" : "বোতাম চেপে বাংলায় বলুন"}
            </p>
            {transcript && <p className="rounded-xl bg-stone-100 px-4 py-2 text-lg">&ldquo;{transcript}&rdquo;</p>}
          </div>

          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (typed.trim()) analyse(typed.trim());
            }}
          >
            <label htmlFor="typed-entry" className="sr-only">লিখে এন্ট্রি দিন</label>
            <input id="typed-entry" value={typed} onChange={(e) => setTyped(e.target.value)} className="input" placeholder="অথবা লিখুন: করিম ৫০০ বাকি" />
            <button className="btn-primary shrink-0" disabled={!typed.trim()}>বুঝে নাও</button>
          </form>

          <div>
            <p className="mb-2 text-sm text-muted">উদাহরণ (চাপলেই চেষ্টা করা যাবে):</p>
            <div className="flex flex-wrap gap-2">
              {EXAMPLES.map((ex) => (
                <button key={ex} type="button" onClick={() => analyse(ex)} className="rounded-full border border-line bg-white px-3 py-1.5 text-sm hover:bg-stone-50">
                  {ex}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {phase === "confirm" && drafts.length > 0 && (
        <div className="space-y-4">
          <p className="rounded-xl bg-stone-100 px-4 py-2">
            <span className="text-sm text-muted">আপনি বলেছেন: </span>&ldquo;{transcript}&rdquo;
          </p>
          {drafts.length > 1 && (
            <p className="rounded-lg bg-sky-50 p-3 text-sky-900" role="status">
              এক বাক্যে {toBanglaDigits(drafts.length)}টি হিসাব পাওয়া গেছে। মিলিয়ে নিয়ে একসাথে লিখুন।
            </p>
          )}
          {drafts.map((d, i) => (
            <DraftEditor key={i} index={i} total={drafts.length} draft={d} onChange={(patch) => updateDraft(i, patch)} />
          ))}
          {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-credit">{error}</p>}
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={reset} className="btn-outline">আবার বলুন</button>
            <button type="button" onClick={save} disabled={pending} className="btn-primary">
              {pending ? "লেখা হচ্ছে..." : drafts.length > 1 ? `✓ ${toBanglaDigits(drafts.length)}টি লিখুন` : "✓ খাতায় লিখুন"}
            </button>
          </div>
        </div>
      )}

      {phase === "saved" && saved && (
        <div className="space-y-4 py-4 text-center" role="status">
          <p className="text-5xl" aria-hidden>✅</p>
          <p className="text-xl font-semibold">{saved.text}</p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={reset} className="btn-primary">🎙️ আরেকটা বলুন</button>
            {saved.customerId ? (
              <Link href={`/app/customers/${saved.customerId}`} onClick={onClose} className="btn-outline">হিসাব দেখুন</Link>
            ) : (
              <button type="button" onClick={onClose ?? reset} className="btn-outline">ঠিক আছে</button>
            )}
          </div>
        </div>
      )}

      {error && phase !== "confirm" && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-center text-credit">{error}</p>}
    </div>
  );
}

function DraftEditor({ draft, index, total, onChange }: { draft: Draft; index: number; total: number; onChange: (patch: Partial<Draft>) => void }) {
  const id = `d${index}`;
  return (
    <div className={total > 1 ? "space-y-3 rounded-2xl border border-line bg-white p-4" : "space-y-4"}>
      {total > 1 && <p className="text-sm font-semibold text-muted">এন্ট্রি {toBanglaDigits(index + 1)}</p>}
      {draft.parsed.confidence < 1 && (
        <p className="rounded-lg bg-amber-50 p-3 text-amber-900" role="status">
          কিছু অংশ নিশ্চিত হতে পারিনি, নিচে মিলিয়ে নিন।
        </p>
      )}
      <fieldset>
        <legend className="label">কাস্টমার</legend>
        <div className="space-y-2">
          {draft.matches.map((m) => (
            <label key={m.id} className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-4 ${draft.customerChoice === m.id ? "border-brand bg-rose-50" : "border-line bg-white"}`}>
              <input type="radio" name={`${id}-cust`} value={m.id} checked={draft.customerChoice === m.id} onChange={() => onChange({ customerChoice: m.id })} className="size-5 accent-brand" />
              <span className="font-medium">{m.name}</span>
              {m.score >= 0.9 && <span className="ml-auto text-xs text-emerald-700">মিলেছে</span>}
            </label>
          ))}
          <label className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-4 ${draft.customerChoice === "new" ? "border-brand bg-rose-50" : "border-line bg-white"}`}>
            <input type="radio" name={`${id}-cust`} value="new" checked={draft.customerChoice === "new"} onChange={() => onChange({ customerChoice: "new" })} className="size-5 accent-brand" />
            <span>নতুন কাস্টমার:</span>
            <input
              aria-label="নতুন কাস্টমারের নাম"
              value={draft.newName}
              onFocus={() => onChange({ customerChoice: "new" })}
              onChange={(e) => onChange({ newName: e.target.value })}
              className="min-w-0 flex-1 border-b border-stone-300 bg-transparent py-1 outline-none"
              placeholder="নাম"
            />
          </label>
        </div>
      </fieldset>
      <fieldset>
        <legend className="label">ধরন</legend>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" aria-pressed={draft.type === "credit"} onClick={() => onChange({ type: "credit" })} className={`btn border ${draft.type === "credit" ? "border-credit bg-credit text-white" : "border-line bg-white"}`}>
            বাকি দিলাম
          </button>
          <button type="button" aria-pressed={draft.type === "payment"} onClick={() => onChange({ type: "payment" })} className={`btn border ${draft.type === "payment" ? "border-payment bg-payment text-white" : "border-line bg-white"}`}>
            জমা পেলাম
          </button>
        </div>
      </fieldset>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor={`${id}-amount`} className="label">টাকা</label>
          <input id={`${id}-amount`} inputMode="numeric" value={draft.amount} onChange={(e) => onChange({ amount: e.target.value.replace(/[^\d]/g, "") })} className="input text-xl font-semibold" />
          {draft.amount && <p className="mt-1 text-sm text-muted">{formatTaka(Number(draft.amount))}</p>}
        </div>
        <div>
          <label htmlFor={`${id}-note`} className="label">নোট</label>
          <input id={`${id}-note`} value={draft.note} onChange={(e) => onChange({ note: e.target.value })} className="input" placeholder="ঐচ্ছিক" />
        </div>
      </div>
    </div>
  );
}
