"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Avatar, Money, RiskBadge } from "./ui";
import { normalizeName, phoneticScore } from "@/lib/parser";
import { relativeDaysBn } from "@/lib/bangla";
import { useI18n } from "./prefs";
import type { RiskLevel } from "@/lib/risk";
import { daysSince } from "@/lib/time";

interface Row {
  id: string;
  name: string;
  phone: string | null;
  balance: number;
  level: RiskLevel;
  lastActivity: string | null;
}

type Filter = "due" | "all" | "risky";
type Sort = "balance" | "name" | "recent";

export function CustomerList({ customers }: { customers: Row[] }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("due");
  const [sort, setSort] = useState<Sort>("balance");
  const { L, n: toBanglaDigits, lang } = useI18n();

  const shown = useMemo(() => {
    const nq = normalizeName(q);
    let list = customers.filter(
      (c) => !nq || normalizeName(c.name).includes(nq) || (c.phone ?? "").includes(q.trim()) || (nq.length >= 3 && phoneticScore(q, c.name) >= 0.75),
    );
    if (filter === "due") list = list.filter((c) => c.balance > 0);
    if (filter === "risky") list = list.filter((c) => c.level === "risky" || c.level === "watch");
    return [...list].sort((a, b) =>
      sort === "balance" ? b.balance - a.balance : sort === "name" ? a.name.localeCompare(b.name, lang) : (b.lastActivity ?? "").localeCompare(a.lastActivity ?? ""),
    );
  }, [customers, q, filter, sort, lang]);

  const total = shown.reduce((s, c) => s + Math.max(0, c.balance), 0);

  return (
    <div className="space-y-3">
      <div>
        <label htmlFor="search" className="sr-only">{L("কাস্টমার খুঁজুন", "Search customers")}</label>
        <input id="search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={L("🔍 নাম বা মোবাইল দিয়ে খুঁজুন", "🔍 Search by name or phone")} className="input" />
      </div>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label={L("ফিল্টার", "Filter")}>
        {(
          [
            ["due", L("বাকি আছে", "With dues")],
            ["risky", L("ঝুঁকিপূর্ণ", "Risky")],
            ["all", L("সবাই", "All")],
          ] as [Filter, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-pressed={filter === key}
            onClick={() => setFilter(key)}
            className="min-h-10 rounded-full border border-line bg-surface px-4 text-sm aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-white"
          >
            {label}
          </button>
        ))}
        <label htmlFor="sort" className="sr-only">{L("সাজান", "Sort")}</label>
        <select id="sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="ml-auto min-h-10 rounded-full border border-line bg-surface px-3 text-sm">
          <option value="balance">{L("বেশি বাকি আগে", "Highest due first")}</option>
          <option value="recent">{L("সাম্প্রতিক আগে", "Most recent first")}</option>
          <option value="name">{L("নাম অনুযায়ী", "By name")}</option>
        </select>
      </div>
      <p className="text-sm text-muted" aria-live="polite">
        {L(`${toBanglaDigits(shown.length)} জন · মোট বাকি`, `${shown.length} customers · total due`)} <Money amount={total} />
      </p>
      {shown.length === 0 ? (
        <p className="card p-6 text-center text-muted">{L("কাউকে পাওয়া যায়নি।", "No one found.")}</p>
      ) : (
        <ul className="card divide-y divide-line">
          {shown.map((c) => (
            <li key={c.id}>
              <Link href={`/app/customers/${c.id}`} className="flex items-center gap-3 p-4 hover:bg-stone-50">
                <Avatar name={c.name} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{c.name}</p>
                  <p className="truncate text-sm text-muted">
                    {c.lastActivity ? L(`শেষ লেনদেন ${relativeDaysBn(daysSince(c.lastActivity))}`, `Last activity ${relativeDaysBn(daysSince(c.lastActivity), "en")}`) : L("কোনো লেনদেন নেই", "No transactions")}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  {c.balance > 0 ? <Money amount={c.balance} tone="credit" /> : c.balance < 0 ? <span className="text-sm text-payment">{L("অগ্রিম", "Advance")} <Money amount={-c.balance} /></span> : <span className="text-sm text-payment">{L("✓ শোধ", "✓ Paid")}</span>}
                  {c.balance > 0 && <RiskBadge level={c.level} />}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
