"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { commitVoiceEntry, undoEntries } from "@/app/actions/ledger";
import { enqueue, newClientRef, removeQueued } from "@/lib/offline-queue";
import { matchCustomers } from "@/lib/parser";
import { useCustomers } from "./customers-context";
import { useI18n } from "./prefs";

type Kind = "credit" | "payment";
const CHIPS = [50, 100, 200, 500, 1000, 2000];

/** Big, simple buttons on the home screen for people who prefer tapping to speaking. */
export function QuickActions() {
  const { L } = useI18n();
  const [kind, setKind] = useState<Kind | null>(null);
  const [key, setKey] = useState(0);
  const open = (k: Kind) => {
    setKey((n) => n + 1);
    setKind(k);
  };
  return (
    <section aria-labelledby="quick-title">
      <h2 id="quick-title" className="mb-2 text-lg font-bold">{L("কী লিখবেন?", "What do you want to record?")}</h2>
      <div className="grid grid-cols-3 gap-2">
        <button type="button" onClick={() => open("credit")} className="card flex min-h-24 flex-col items-center justify-center gap-1 border-2 border-rose-200 p-3 text-center hover:bg-rose-50">
          <span aria-hidden className="grid size-10 place-items-center rounded-full bg-credit text-xl font-bold text-white">↑</span>
          <span className="font-semibold text-credit">{L("বাকি দিলাম", "Gave credit")}</span>
        </button>
        <button type="button" onClick={() => open("payment")} className="card flex min-h-24 flex-col items-center justify-center gap-1 border-2 border-emerald-200 p-3 text-center hover:bg-emerald-50">
          <span aria-hidden className="grid size-10 place-items-center rounded-full bg-payment text-xl font-bold text-white">↓</span>
          <span className="font-semibold text-payment">{L("জমা পেলাম", "Got payment")}</span>
        </button>
        <Link href="/app/customers/new" className="card flex min-h-24 flex-col items-center justify-center gap-1 border-2 border-line p-3 text-center hover:bg-stone-50">
          <span aria-hidden className="grid size-10 place-items-center rounded-full bg-stone-100 text-xl font-bold">+</span>
          <span className="font-semibold">{L("নতুন কাস্টমার", "New customer")}</span>
        </Link>
      </div>
      <p className="mt-2 text-sm text-muted">
        <span aria-hidden className="mr-1 inline-block size-2.5 rounded-full bg-credit" />
        {L("লাল = বাকি, আপনি টাকা পাবেন", "Red = credit, money you will get")}
        <span aria-hidden className="mx-2">·</span>
        <span aria-hidden className="mr-1 inline-block size-2.5 rounded-full bg-payment" />
        {L("সবুজ = জমা, টাকা পেয়েছেন", "Green = payment, money received")}
      </p>
      {kind && <QuickEntryDialog key={key} initialKind={kind} onClose={() => setKind(null)} />}
    </section>
  );
}

function QuickEntryDialog({ initialKind, onClose }: { initialKind: Kind; onClose: () => void }) {
  const { L, m, taka } = useI18n();
  const ref = useRef<HTMLDialogElement>(null);
  const customers = useCustomers();
  const [kind, setKind] = useState<Kind>(initialKind);
  const [q, setQ] = useState("");
  const [choice, setChoice] = useState<string>(""); // customer id or "new"
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ text: string; ref: string; offline: boolean; customerId: string | null } | null>(null);
  const [undone, setUndone] = useState(false);
  const [pending, start] = useTransition();

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

  const list = useMemo(() => {
    if (!q.trim()) return customers.slice(0, 6).map((c) => ({ customer: c, score: 0 }));
    return matchCustomers(q, customers, 6);
  }, [q, customers]);
  const exact = list.some((r) => r.score >= 0.95);
  const chosenName = choice === "new" ? q.trim() : customers.find((c) => c.id === choice)?.name ?? "";

  function save() {
    const value = Math.round(Number(amount));
    if (!choice || (choice === "new" && !q.trim())) return setError(L("কাকে, সেটা বেছে নিন", "Choose who it is for"));
    if (!value || value <= 0) return setError(L("টাকার পরিমাণ লিখুন", "Enter the amount"));
    setError(null);
    const clientRef = newClientRef();
    const payload = {
      customerId: choice === "new" ? undefined : choice,
      newCustomerName: choice === "new" ? q.trim() : undefined,
      type: kind,
      amount: value,
      note: note.trim() || null,
      clientRef,
      createdAt: new Date().toISOString(),
      source: "manual" as const,
    };
    const text = kind === "credit" ? L(`${chosenName}-এর নামে ${taka(value)} বাকি লেখা হলো`, `${taka(value)} credit recorded for ${chosenName}`) : L(`${chosenName}-এর কাছ থেকে ${taka(value)} জমা লেখা হলো`, `${taka(value)} payment recorded from ${chosenName}`);
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      enqueue({ ...payload, customerName: chosenName });
      return setDone({ text: text + L(" (ফোনে জমা আছে, নেট এলে খাতায় উঠবে)", " (saved on phone, will sync when online)"), ref: clientRef, offline: true, customerId: null });
    }
    start(async () => {
      try {
        const res = await commitVoiceEntry(payload);
        if (!res.ok) return setError(m(res.error));
        setDone({ text, ref: clientRef, offline: false, customerId: res.id ?? null });
      } catch {
        enqueue({ ...payload, customerName: chosenName });
        setDone({ text: text + L(" (ফোনে জমা আছে, নেট এলে খাতায় উঠবে)", " (saved on phone, will sync when online)"), ref: clientRef, offline: true, customerId: null });
      }
    });
  }

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="qe-title"
      className="m-auto max-h-[92dvh] w-[min(34rem,calc(100%-1.5rem))] overflow-y-auto rounded-3xl border border-line bg-surface p-0 text-ink shadow-2xl backdrop:bg-black/50"
    >
      <div className="space-y-5 p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 id="qe-title" className={`text-xl font-bold ${kind === "credit" ? "text-credit" : "text-payment"}`}>{kind === "credit" ? L("↑ বাকি দিলাম", "↑ Gave credit") : L("↓ জমা পেলাম", "↓ Got payment")}</h2>
          <button type="button" onClick={() => ref.current?.close()} className="grid size-11 place-items-center rounded-full hover:bg-stone-100" aria-label={L("বন্ধ করুন", "Close")}>✕</button>
        </div>

        {done ? (
          <div className="space-y-4 py-2 text-center" role="status">
            <p className="text-5xl" aria-hidden>{undone ? "↩" : "✅"}</p>
            <p className="text-xl font-semibold">{undone ? L("ঠিক আছে, এন্ট্রিটা মুছে ফেলা হয়েছে।", "OK, the entry was removed.") : done.text}</p>
            {!undone && (
              <button
                type="button"
                disabled={pending}
                onClick={() =>
                  start(async () => {
                    if (done.offline) removeQueued([done.ref]);
                    else {
                      const res = await undoEntries([done.ref]);
                      if (!res.ok) return setError(m(res.error));
                    }
                    setUndone(true);
                  })
                }
                className="rounded-lg px-3 py-2 text-credit underline underline-offset-4"
              >
                {L("↩ ভুল হয়েছে? মুছে দিন", "↩ Mistake? Undo")}
              </button>
            )}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  setDone(null);
                  setUndone(false);
                  setChoice("");
                  setQ("");
                  setAmount("");
                  setNote("");
                }}
              >
                {L("+ আরেকটা লিখুন", "+ Add another")}
              </button>
              {done.customerId && !undone ? (
                <Link href={`/app/customers/${done.customerId}`} className="btn-outline">{L("হিসাব দেখুন", "View ledger")}</Link>
              ) : (
                <button type="button" className="btn-outline" onClick={() => ref.current?.close()}>{L("ঠিক আছে", "Done")}</button>
              )}
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2" role="group" aria-label={L("ধরন", "Type")}>
              <button type="button" aria-pressed={kind === "credit"} onClick={() => setKind("credit")} className={`btn border ${kind === "credit" ? "border-credit bg-credit text-white" : "border-line bg-surface"}`}>
                {L("↑ বাকি দিলাম", "↑ Gave credit")}
              </button>
              <button type="button" aria-pressed={kind === "payment"} onClick={() => setKind("payment")} className={`btn border ${kind === "payment" ? "border-payment bg-payment text-white" : "border-line bg-surface"}`}>
                {L("↓ জমা পেলাম", "↓ Got payment")}
              </button>
            </div>

            <fieldset>
              <legend className="label">{L("১. কাকে?", "1. Who?")}</legend>
              <label htmlFor="qe-search" className="sr-only">{L("নাম লিখে খুঁজুন", "Type a name to search")}</label>
              <input
                id="qe-search"
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setChoice("");
                }}
                className="input"
                placeholder={L("নাম লিখুন (বাংলা বা English)", "Type a name (Bangla or English)")}
                autoComplete="off"
              />
              <div className="mt-2 space-y-2">
                {list.map(({ customer }) => (
                  <label key={customer.id} className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-4 ${choice === customer.id ? "border-brand bg-rose-50" : "border-line bg-surface"}`}>
                    <input type="radio" name="qe-cust" checked={choice === customer.id} onChange={() => setChoice(customer.id)} className="size-5 accent-brand" />
                    <span className="font-medium">{customer.name}</span>
                  </label>
                ))}
                {q.trim() && !exact && (
                  <label className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-dashed px-4 ${choice === "new" ? "border-brand bg-rose-50" : "border-stone-300 bg-surface"}`}>
                    <input type="radio" name="qe-cust" checked={choice === "new"} onChange={() => setChoice("new")} className="size-5 accent-brand" />
                    <span>
                      {L("নতুন কাস্টমার:", "New customer:")} <strong>{q.trim()}</strong>
                    </span>
                  </label>
                )}
                {!q.trim() && customers.length === 0 && <p className="text-sm text-muted">{L("উপরে নাম লিখুন, নতুন কাস্টমার তৈরি হবে।", "Type a name above to add a new customer.")}</p>}
              </div>
            </fieldset>

            <div>
              <label htmlFor="qe-amount" className="label">{L("২. কত টাকা?", "2. How much?")}</label>
              <div className="relative">
                <span aria-hidden className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl text-muted">৳</span>
                <input
                  id="qe-amount"
                  inputMode="numeric"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).replace(/[^\d]/g, ""))}
                  className="input pl-10 text-2xl font-bold tabular-nums"
                  placeholder="0"
                />
              </div>
              <div className="mt-2 flex flex-wrap gap-2" aria-label={L("তাড়াতাড়ি বাছাই", "Quick amounts")} role="group">
                {CHIPS.map((c) => (
                  <button key={c} type="button" aria-pressed={amount === String(c)} onClick={() => setAmount(String(c))} className="min-h-11 rounded-full border border-line bg-surface px-4 font-semibold hover:bg-stone-50 aria-pressed:border-brand aria-pressed:bg-rose-50 aria-pressed:text-brand">
                    {taka(c)}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="qe-note" className="label">{L("৩. কী জিনিস? (না দিলেও চলবে)", "3. What for? (optional)")}</label>
              <input id="qe-note" value={note} onChange={(e) => setNote(e.target.value)} className="input" placeholder={L("যেমন: চাল, ডাল", "e.g. rice, lentils")} />
            </div>

            {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-credit">{error}</p>}

            <button type="button" onClick={save} disabled={pending} className={`btn w-full text-lg text-white ${kind === "credit" ? "bg-credit" : "bg-payment"}`}>
              {pending
                ? L("লেখা হচ্ছে...", "Saving...")
                : `✓ ${amount ? taka(Number(amount)) + " " : ""}${kind === "credit" ? L("বাকি লিখুন", "save credit") : L("জমা লিখুন", "save payment")}${chosenName ? ` (${chosenName})` : ""}`}
            </button>
            <p className="text-center text-sm text-muted">{L("টিপস: হাতে না লিখে 🎙️ বোতাম চেপে মুখেও বলতে পারেন।", "Tip: you can also tap 🎙️ and just say it.")}</p>
          </>
        )}
      </div>
    </dialog>
  );
}
