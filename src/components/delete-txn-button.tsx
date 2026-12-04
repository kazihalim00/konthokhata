"use client";

import { useState, useTransition } from "react";
import { deleteTransaction } from "@/app/actions/ledger";

/** Two-step delete (no browser confirm dialog) so mistakes are easy to avoid. */
export function DeleteTxnButton({ id }: { id: string }) {
  const [armed, setArmed] = useState(false);
  const [pending, start] = useTransition();
  if (!armed)
    return (
      <button type="button" onClick={() => setArmed(true)} className="grid size-10 place-items-center rounded-full text-stone-400 hover:bg-stone-100 hover:text-credit" aria-label="লেনদেন মুছুন">
        ✕
      </button>
    );
  return (
    <span className="flex gap-1">
      <button type="button" onClick={() => start(() => deleteTransaction(id))} disabled={pending} className="rounded-lg bg-credit px-2 py-1 text-sm text-white">
        মুছুন
      </button>
      <button type="button" onClick={() => setArmed(false)} className="rounded-lg border border-line px-2 py-1 text-sm">
        না
      </button>
    </span>
  );
}
