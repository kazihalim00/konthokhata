"use client";

import Link from "next/link";
import { useMemo, useRef, useState, useTransition } from "react";
import { importKhataRows } from "@/app/actions/ledger";
import { matchCustomers } from "@/lib/parser";
import { useI18n } from "./prefs";

interface Row {
  key: string;
  name: string;
  amount: string;
  type: "credit" | "payment";
  note: string;
}

let seq = 0;
const newKey = () => `r${++seq}`;

/** Shrinks a phone photo before upload: faster on slow networks, enough for reading handwriting. */
async function downscale(file: Blob, max = 2200): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    return await new Promise((res) => canvas.toBlob((b) => res(b ?? file), "image/jpeg", 0.9));
  } catch {
    return file;
  }
}

export function KhataImport({ customers, aiReady }: { customers: { id: string; name: string }[]; aiReady: boolean }) {
  const { L, n, taka } = useI18n();
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, startSave] = useTransition();
  const [done, setDone] = useState<{ count: number; created: number } | null>(null);

  async function scan(blob: Blob) {
    setError(null);
    setDone(null);
    setRows(null);
    setPreview(URL.createObjectURL(blob));
    setBusy(true);
    try {
      const small = await downscale(blob);
      const fd = new FormData();
      fd.append("image", small, "khata.jpg");
      const res = await fetch("/api/import", { method: "POST", body: fd });
      const data = (await res.json().catch(() => null)) as { ok: boolean; rows?: Omit<Row, "key" | "amount" | "note">[] & { amount: number; note: string | null }[]; error?: string } | null;
      if (!data?.ok) {
        setError(
          data?.error === "rate-limited"
            ? L("এক ঘণ্টায় অনেক ছবি হয়ে গেছে। একটু পরে আবার চেষ্টা করুন।", "Too many photos this hour. Try again a bit later.")
            : L("ছবিটা পড়া গেল না। আলোতে, সোজা করে আবার ছবি তুলুন।", "Could not read the photo. Retake it straight and in good light."),
        );
        return;
      }
      const list = (data.rows ?? []) as { name: string; amount: number; type: "credit" | "payment"; note: string | null }[];
      if (!list.length) setError(L("এই ছবিতে কোনো নাম-টাকা পাওয়া যায়নি।", "No names and amounts found in this photo."));
      setRows(list.map((r) => ({ key: newKey(), name: r.name, amount: String(r.amount), type: r.type, note: r.note ?? "" })));
    } catch {
      setError(L("নেট সংযোগে সমস্যা। আবার চেষ্টা করুন।", "Network problem. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  async function trySample() {
    const res = await fetch("/samples/khata-page.jpg");
    await scan(await res.blob());
  }

  const update = (key: string, patch: Partial<Row>) => setRows((rs) => rs!.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const valid = useMemo(() => (rows ?? []).filter((r) => r.name.trim() && Number(r.amount) > 0), [rows]);
  const totals = useMemo(
    () => valid.reduce((s, r) => ({ ...s, [r.type]: s[r.type] + Math.round(Number(r.amount)) }), { credit: 0, payment: 0 }),
    [valid],
  );

  function save() {
    startSave(async () => {
      const res = await importKhataRows(
        valid.map((r) => {
          const best = matchCustomers(r.name, customers, 1)[0];
          return {
            customerId: best && best.score >= 0.88 ? best.customer.id : undefined,
            name: r.name.trim(),
            type: r.type,
            amount: Math.round(Number(r.amount)),
            note: r.note.trim() || null,
          };
        }),
      );
      if (res.ok) {
        setDone({ count: res.count ?? 0, created: res.created ?? 0 });
        setRows(null);
        setPreview(null);
      } else setError(res.error ?? L("সংরক্ষণ করা যায়নি", "Could not save"));
    });
  }

  if (!aiReady)
    return <p className="card p-5 text-amber-900">{L("এই ফিচারের জন্য সার্ভারে GEMINI_API_KEY দরকার।", "This feature needs GEMINI_API_KEY on the server.")}</p>;

  return (
    <div className="space-y-4">
      {done && (
        <div role="status" className="card border-2 border-emerald-300 p-5">
          <p className="text-lg font-bold text-emerald-900">
            ✓ {L(`${n(done.count)}টি হিসাব খাতায় উঠেছে`, `${done.count} entries added`)}
            {done.created > 0 && L(` · নতুন কাস্টমার ${n(done.created)} জন`, ` · ${done.created} new customers`)}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href="/app/customers" className="btn-primary">{L("কাস্টমার তালিকা দেখুন", "See customers")}</Link>
            <button type="button" onClick={() => fileRef.current?.click()} className="btn-outline">{L("আরেকটা পাতা", "Another page")}</button>
          </div>
        </div>
      )}

      <div className="card space-y-3 p-5">
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          id="khata-photo"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) scan(f);
            e.target.value = "";
          }}
        />
        <input
          type="file"
          accept="image/*"
          className="sr-only"
          id="khata-gallery"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) scan(f);
            e.target.value = "";
          }}
        />
        <div className="grid gap-2 sm:grid-cols-2">
          <label htmlFor="khata-photo" className="btn-primary w-full cursor-pointer py-4 text-lg">
            📷 {L("ছবি তুলুন", "Take a photo")}
          </label>
          <label htmlFor="khata-gallery" className="btn-outline w-full cursor-pointer py-4 text-lg">
            🖼️ {L("গ্যালারি থেকে নিন", "Choose from gallery")}
          </label>
        </div>
        <button type="button" onClick={trySample} disabled={busy} className="btn-outline w-full">
          {L("নমুনা পাতা দিয়ে দেখুন", "Try with a sample page")}
        </button>
        <p className="text-sm text-muted">{L("টিপস: পাতাটা সোজা রাখুন, ভালো আলোতে ছবি তুলুন। একবারে একটা পাতা।", "Tip: keep the page flat and well lit. One page at a time.")}</p>
      </div>

      {preview && (
        <div className="card overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt={L("খাতার পাতার ছবি", "Photo of the ledger page")} className="max-h-72 w-full object-contain bg-stone-100" />
        </div>
      )}

      {busy && (
        <p role="status" className="card animate-pulse p-5 text-center font-semibold">
          {L("🤖 হাতের লেখা পড়া হচ্ছে… (১০-২০ সেকেন্ড)", "🤖 Reading the handwriting… (10-20 seconds)")}
        </p>
      )}
      {error && <p role="alert" className="rounded-lg bg-amber-50 p-3 text-amber-900">{error}</p>}

      {rows && rows.length > 0 && (
        <section className="card p-5" aria-labelledby="scan-rows">
          <h2 id="scan-rows" className="text-lg font-bold">{L("মিলিয়ে দেখুন, ভুল থাকলে ঠিক করুন", "Check and fix anything wrong")}</h2>
          <p className="mt-1 text-sm text-muted">{L("AI ভুল পড়তে পারে। সংরক্ষণের আগে প্রতিটা লাইন ছবির সাথে মিলিয়ে নিন।", "AI can misread. Compare each line with the photo before saving.")}</p>
          <ul className="mt-3 space-y-3">
            {rows.map((r, i) => {
              const best = r.name.trim() ? matchCustomers(r.name, customers, 1)[0] : undefined;
              const matched = best && best.score >= 0.88 ? best.customer : null;
              const maybe = !matched && best && best.score >= 0.6 ? best.customer : null;
              return (
                <li key={r.key} className="rounded-xl border border-line p-3">
                  <div className="flex gap-2">
                    <label className="sr-only" htmlFor={`n-${r.key}`}>{L(`লাইন ${n(i + 1)}: নাম`, `Line ${i + 1}: name`)}</label>
                    <input id={`n-${r.key}`} value={r.name} onChange={(e) => update(r.key, { name: e.target.value })} className="min-w-0 flex-1 rounded-lg border border-stone-300 bg-surface px-3 py-2" />
                    <label className="sr-only" htmlFor={`a-${r.key}`}>{L("টাকা", "Amount")}</label>
                    <input id={`a-${r.key}`} inputMode="numeric" value={r.amount} onChange={(e) => update(r.key, { amount: e.target.value.replace(/[^\d০-৯]/g, "").replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))) })} className="w-28 rounded-lg border border-stone-300 bg-surface px-3 py-2 text-right tabular-nums" />
                    <button type="button" aria-label={L("লাইন বাদ দিন", "Remove line")} onClick={() => setRows((rs) => rs!.filter((x) => x.key !== r.key))} className="rounded-lg px-2 text-muted hover:bg-stone-100">✕</button>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                    <div role="group" aria-label={L("ধরন", "Type")} className="flex overflow-hidden rounded-lg border border-line">
                      <button type="button" aria-pressed={r.type === "credit"} onClick={() => update(r.key, { type: "credit" })} className="px-3 py-1 aria-pressed:bg-credit aria-pressed:text-white">{L("বাকি", "Credit")}</button>
                      <button type="button" aria-pressed={r.type === "payment"} onClick={() => update(r.key, { type: "payment" })} className="px-3 py-1 aria-pressed:bg-payment aria-pressed:text-white">{L("জমা", "Payment")}</button>
                    </div>
                    <span className={`rounded-full px-2 py-0.5 ${matched ? "bg-emerald-100 text-emerald-900" : "bg-sky-100 text-sky-900"}`}>
                      {matched ? L(`মিলেছে: ${matched.name}`, `Matches: ${matched.name}`) : L("নতুন কাস্টমার", "New customer")}
                    </span>
                    {maybe && (
                      <button type="button" onClick={() => update(r.key, { name: maybe.name })} className="rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-amber-900">
                        {L(`ইনি কি ${maybe.name}? চাপুন`, `Is this ${maybe.name}? Tap`)}
                      </button>
                    )}
                    {r.note && <span className="text-muted">· {r.note}</span>}
                  </div>
                </li>
              );
            })}
          </ul>
          <button type="button" onClick={() => setRows((rs) => [...rs!, { key: newKey(), name: "", amount: "", type: "credit", note: "" }])} className="btn-outline mt-3 w-full text-sm">
            + {L("লাইন যোগ করুন", "Add a line")}
          </button>
          <div className="mt-4 rounded-lg bg-stone-100 p-3 text-sm">
            {L("মোট বাকি", "Total credit")} <strong className="text-credit">{taka(totals.credit)}</strong> · {L("মোট জমা", "Total paid")} <strong className="text-payment">{taka(totals.payment)}</strong>
          </div>
          <button type="button" disabled={saving || !valid.length} onClick={save} className="btn-primary mt-3 w-full py-4 text-lg">
            {saving ? L("তোলা হচ্ছে…", "Saving…") : L(`✓ সব খাতায় তুলুন (${n(valid.length)}টি)`, `✓ Add all to ledger (${valid.length})`)}
          </button>
        </section>
      )}
    </div>
  );
}
