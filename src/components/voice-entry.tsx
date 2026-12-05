"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { commitVoiceEntry, undoEntries } from "@/app/actions/ledger";
import { askLedger } from "@/app/actions/ask";
import { ASK_EXAMPLES_BN, ASK_EXAMPLES_EN, detectQuestion } from "@/lib/ask";
import { removeQueued } from "@/lib/offline-queue";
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
import { useI18n } from "./prefs";
import { getRecognition, speak, type SpeechRecognitionLike } from "./speech";

type Phase = "idle" | "listening" | "confirm" | "saved" | "answer";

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
  const [saved, setSaved] = useState<{ customerId: string | null; text: string; refs: string[]; offline: boolean } | null>(null);
  const [undone, setUndone] = useState(false);
  const [answer, setAnswer] = useState<{ text: string; customerId?: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const customers = useCustomers();
  const { L, m, n: toBanglaDigits, taka: formatTaka, lang } = useI18n();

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
      setError(e.error === "not-allowed" ? L("মাইক্রোফোনের অনুমতি দিন, অথবা নিচে লিখুন।", "Allow the microphone, or type below.") : e.error === "no-speech" ? L("কিছু শোনা যায়নি, আবার বলুন।", "Didn't hear anything, please try again.") : L("শুনতে সমস্যা হচ্ছে, নিচে লিখে দিন।", "Trouble hearing you, please type below."));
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
    // A question ("করিমের কত বাকি?") is answered aloud instead of becoming an entry.
    if (detectQuestion(text)) return ask(text);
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

  function ask(text: string) {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setPhase("idle");
      return setError(L("প্রশ্নের উত্তর পেতে ইন্টারনেট লাগবে।", "You need internet to get an answer."));
    }
    setAnswer(null);
    setPhase("answer");
    startTransition(async () => {
      try {
        const res = await askLedger(text);
        if (!res.ok) {
          setPhase("idle");
          return setError(res.error);
        }
        setAnswer({ text: res.text, customerId: res.customerId });
        void speak(res.text);
      } catch {
        setPhase("idle");
        setError(L("উত্তর আনতে সমস্যা হলো, আবার চেষ্টা করুন।", "Couldn't get the answer, please try again."));
      }
    });
  }

  function updateDraft(i: number, patch: Partial<Draft>) {
    setDrafts((ds) => ds.map((d, j) => (j === i ? { ...d, ...patch } : d)));
  }

  function save() {
    for (const [i, d] of drafts.entries()) {
      const label = drafts.length > 1 ? L(`${toBanglaDigits(i + 1)} নম্বর এন্ট্রিতে `, `Entry ${i + 1}: `) : "";
      if (!Number(d.amount)) return setError(label + L("টাকার পরিমাণ দিন", "enter the amount"));
      if (!d.customerChoice) return setError(label + L("কাস্টমার বেছে নিন", "choose a customer"));
      if (d.customerChoice === "new" && !d.newName.trim()) return setError(label + L("নতুন কাস্টমারের নাম দিন", "enter the new customer's name"));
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
    const sentence = (e: (typeof entries)[number]) =>
      L(`${e.name}-এর নামে ${formatTaka(e.payload.amount)} ${e.payload.type === "credit" ? "বাকি" : "জমা"}`, `${formatTaka(e.payload.amount)} ${e.payload.type === "credit" ? "credit" : "payment"} for ${e.name}`);
    const done = (customerId: string | null, offline: boolean) => {
      const text = `${entries.map(sentence).join(", ")} ${offline ? L("ফোনে জমা রাখা হলো, নেট এলে খাতায় উঠবে।", "saved on this phone, will sync when online.") : L("লেখা হলো।", "recorded.")}`;
      setSaved({ customerId: entries.length === 1 ? customerId : null, text, refs: entries.map((e) => e.payload.clientRef), offline });
      setUndone(false);
      setPhase("saved");
      void speak(text.replace(/৳([০-৯,]+)/g, "$1 টাকা").replace(/৳([0-9,]+)/g, "$1 taka"));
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
          if (!res.ok) return setError(m(res.error));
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
    setAnswer(null);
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
              aria-label={phase === "listening" ? L("শোনা বন্ধ করুন", "Stop listening") : L("বলা শুরু করুন", "Start speaking")}
            >
              <svg viewBox="0 0 24 24" className="size-12" fill="currentColor" aria-hidden>
                {phase === "listening" ? <rect x="6" y="6" width="12" height="12" rx="2" /> : <path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-2.08A7 7 0 0 0 19 12h-2Z" />}
              </svg>
            </button>
            <p className="text-center text-lg font-medium" aria-live="polite">
              {phase === "listening" ? L("শুনছি... বলা শেষ হলে বোতাম চাপুন", "Listening... tap the button when done") : supported === false ? L("এই ব্রাউজারে ভয়েস নেই, নিচে লিখুন", "Voice isn't supported in this browser, type below") : L("বোতাম চেপে বাংলায় বলুন", "Tap the button and speak in Bangla")}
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
            <label htmlFor="typed-entry" className="sr-only">{L("লিখে এন্ট্রি দিন", "Type an entry")}</label>
            <input id="typed-entry" value={typed} onChange={(e) => setTyped(e.target.value)} className="input" placeholder={L("অথবা লিখুন: করিম ৫০০ বাকি", "Or type: karim 500 baki")} />
            <button className="btn-primary shrink-0" disabled={!typed.trim()}>{L("বুঝে নাও", "Understand")}</button>
          </form>

          <div>
            <p className="mb-2 text-sm text-muted">{L("উদাহরণ (চাপলেই চেষ্টা করা যাবে):", "Examples (tap to try):")}</p>
            <div className="flex flex-wrap gap-2">
              {EXAMPLES.map((ex) => (
                <button key={ex} type="button" onClick={() => analyse(ex)} className="rounded-full border border-line bg-surface px-3 py-1.5 text-sm hover:bg-stone-50">
                  {ex}
                </button>
              ))}
            </div>
            <p className="mb-2 mt-4 text-sm text-muted">{L("প্রশ্নও করতে পারেন:", "You can also ask:")}</p>
            <div className="flex flex-wrap gap-2">
              {(lang === "bn" ? ASK_EXAMPLES_BN : ASK_EXAMPLES_EN).map((ex) => (
                <button key={ex} type="button" onClick={() => analyse(ex)} className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1.5 text-sm text-sky-900 hover:bg-sky-100">
                  ❓ {ex}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {phase === "answer" && (
        <div className="space-y-4 py-2" role="status" aria-live="polite">
          <p className="rounded-xl bg-stone-100 px-4 py-2">
            <span className="text-sm text-muted">{L("আপনার প্রশ্ন: ", "You asked: ")}</span>&ldquo;{transcript}&rdquo;
          </p>
          {answer ? (
            <div className="rounded-2xl border border-sky-200 bg-sky-50 p-5 text-sky-950">
              <p className="text-sm font-semibold text-sky-800">💬 {L("উত্তর", "Answer")}</p>
              <p className="mt-1 text-xl font-semibold leading-relaxed">{answer.text}</p>
              <button type="button" onClick={() => void speak(answer.text)} className="mt-3 rounded-lg px-2 py-1 text-sky-800 underline underline-offset-4">
                🔊 {L("আবার শুনুন", "Hear again")}
              </button>
            </div>
          ) : (
            <p className="py-6 text-center text-lg">{L("খাতা দেখে বলছি...", "Checking the ledger...")}</p>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={reset} className="btn-primary">{L("🎙️ আরেকটা বলুন", "🎙️ Say another")}</button>
            {answer?.customerId ? (
              <Link href={`/app/customers/${answer.customerId}`} onClick={onClose} className="btn-outline">{L("হিসাব দেখুন", "View ledger")}</Link>
            ) : (
              <button type="button" onClick={onClose ?? reset} className="btn-outline">{L("ঠিক আছে", "Done")}</button>
            )}
          </div>
        </div>
      )}

      {phase === "confirm" && drafts.length > 0 && (
        <div className="space-y-4">
          <p className="rounded-xl bg-stone-100 px-4 py-2">
            <span className="text-sm text-muted">{L("আপনি বলেছেন: ", "You said: ")}</span>&ldquo;{transcript}&rdquo;
          </p>
          {drafts.length > 1 && (
            <p className="rounded-lg bg-sky-50 p-3 text-sky-900" role="status">
              {L(`এক বাক্যে ${toBanglaDigits(drafts.length)}টি হিসাব পাওয়া গেছে। মিলিয়ে নিয়ে একসাথে লিখুন।`, `Found ${drafts.length} entries in one sentence. Check them and save together.`)}
            </p>
          )}
          {drafts.map((d, i) => (
            <DraftEditor key={i} index={i} total={drafts.length} draft={d} onChange={(patch) => updateDraft(i, patch)} />
          ))}
          {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-credit">{error}</p>}
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={reset} className="btn-outline">{L("আবার বলুন", "Say again")}</button>
            <button type="button" onClick={save} disabled={pending} className="btn-primary">
              {pending ? L("লেখা হচ্ছে...", "Saving...") : drafts.length > 1 ? L(`✓ ${toBanglaDigits(drafts.length)}টি লিখুন`, `✓ Save ${drafts.length}`) : L("✓ খাতায় লিখুন", "✓ Save to ledger")}
            </button>
          </div>
        </div>
      )}

      {phase === "saved" && saved && (
        <div className="space-y-4 py-4 text-center" role="status">
          <p className="text-5xl" aria-hidden>✅</p>
          <p className="text-xl font-semibold">{undone ? L("ঠিক আছে, এন্ট্রিটা মুছে ফেলা হয়েছে।", "OK, the entry was removed.") : saved.text}</p>
          {!undone && (
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  if (saved.offline) removeQueued(saved.refs);
                  else {
                    const res = await undoEntries(saved.refs);
                    if (!res.ok) return setError(m(res.error));
                  }
                  setUndone(true);
                })
              }
              className="mx-auto block rounded-lg px-3 py-2 text-credit underline underline-offset-4"
            >
              {L("↩ ভুল হয়েছে? মুছে দিন", "↩ Mistake? Undo")}
            </button>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={reset} className="btn-primary">{L("🎙️ আরেকটা বলুন", "🎙️ Say another")}</button>
            {saved.customerId ? (
              <Link href={`/app/customers/${saved.customerId}`} onClick={onClose} className="btn-outline">{L("হিসাব দেখুন", "View ledger")}</Link>
            ) : (
              <button type="button" onClick={onClose ?? reset} className="btn-outline">{L("ঠিক আছে", "Done")}</button>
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
  const { L, n: toBanglaDigits, taka: formatTaka } = useI18n();
  return (
    <div className={total > 1 ? "space-y-3 rounded-2xl border border-line bg-surface p-4" : "space-y-4"}>
      {total > 1 && <p className="text-sm font-semibold text-muted">{L("এন্ট্রি", "Entry")} {toBanglaDigits(index + 1)}</p>}
      {draft.parsed.confidence < 1 && (
        <p className="rounded-lg bg-amber-50 p-3 text-amber-900" role="status">
          {L("কিছু অংশ নিশ্চিত হতে পারিনি, নিচে মিলিয়ে নিন।", "Not sure about some parts, please check below.")}
        </p>
      )}
      <fieldset>
        <legend className="label">{L("কাস্টমার", "Customer")}</legend>
        <div className="space-y-2">
          {draft.matches.map((m) => (
            <label key={m.id} className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-4 ${draft.customerChoice === m.id ? "border-brand bg-rose-50" : "border-line bg-surface"}`}>
              <input type="radio" name={`${id}-cust`} value={m.id} checked={draft.customerChoice === m.id} onChange={() => onChange({ customerChoice: m.id })} className="size-5 accent-brand" />
              <span className="font-medium">{m.name}</span>
              {m.score >= 0.75 && <span className="ml-auto text-xs text-emerald-700">{L("মিলেছে", "Match")}</span>}
            </label>
          ))}
          <label className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-4 ${draft.customerChoice === "new" ? "border-brand bg-rose-50" : "border-line bg-surface"}`}>
            <input type="radio" name={`${id}-cust`} value="new" checked={draft.customerChoice === "new"} onChange={() => onChange({ customerChoice: "new" })} className="size-5 accent-brand" />
            <span>{L("নতুন কাস্টমার:", "New customer:")}</span>
            <input
              aria-label={L("নতুন কাস্টমারের নাম", "New customer name")}
              value={draft.newName}
              onFocus={() => onChange({ customerChoice: "new" })}
              onChange={(e) => onChange({ newName: e.target.value })}
              className="min-w-0 flex-1 border-b border-stone-300 bg-transparent py-1 outline-none"
              placeholder={L("নাম", "Name")}
            />
          </label>
        </div>
      </fieldset>
      <fieldset>
        <legend className="label">{L("ধরন", "Type")}</legend>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" aria-pressed={draft.type === "credit"} onClick={() => onChange({ type: "credit" })} className={`btn border ${draft.type === "credit" ? "border-credit bg-credit text-white" : "border-line bg-surface"}`}>
            {L("বাকি দিলাম", "Gave credit")}
          </button>
          <button type="button" aria-pressed={draft.type === "payment"} onClick={() => onChange({ type: "payment" })} className={`btn border ${draft.type === "payment" ? "border-payment bg-payment text-white" : "border-line bg-surface"}`}>
            {L("জমা পেলাম", "Got payment")}
          </button>
        </div>
      </fieldset>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor={`${id}-amount`} className="label">{L("টাকা", "Amount")}</label>
          <input id={`${id}-amount`} inputMode="numeric" value={draft.amount} onChange={(e) => onChange({ amount: e.target.value.replace(/[^\d]/g, "") })} className="input text-xl font-semibold" />
          {draft.amount && <p className="mt-1 text-sm text-muted">{formatTaka(Number(draft.amount))}</p>}
        </div>
        <div>
          <label htmlFor={`${id}-note`} className="label">{L("নোট", "Note")}</label>
          <input id={`${id}-note`} value={draft.note} onChange={(e) => onChange({ note: e.target.value })} className="input" placeholder={L("ঐচ্ছিক", "Optional")} />
        </div>
      </div>
    </div>
  );
}
