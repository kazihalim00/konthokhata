"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { commitVoiceEntry } from "@/app/actions/ledger";
import { flushQueue, queued, subscribeQueue } from "@/lib/offline-queue";
import { useI18n } from "./prefs";

const subscribeOnline = (cb: () => void) => {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
};

let lastSnapshot = "[]";
const queueSnapshot = () => {
  const s = JSON.stringify(queued());
  if (s !== lastSnapshot) lastSnapshot = s;
  return lastSnapshot;
};

/** Shows offline state and pending entries; syncs them automatically when back online. */
export function SyncStatus() {
  const online = useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true);
  const pending = JSON.parse(useSyncExternalStore(subscribeQueue, queueSnapshot, () => "[]")).length as number;
  const [justSynced, setJustSynced] = useState(0);
  const router = useRouter();
  const { L, n: toBanglaDigits } = useI18n();
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (!online || pending === 0) return;
    flushQueue((e) => commitVoiceEntry({ customerId: e.customerId, newCustomerName: e.newCustomerName, type: e.type, amount: e.amount, note: e.note, clientRef: e.clientRef, createdAt: e.createdAt, source: e.source })).then((n) => {
      if (mounted.current && n > 0) {
        setJustSynced(n);
        router.refresh();
        setTimeout(() => setJustSynced(0), 4000);
      }
    });
  }, [online, pending, router]);

  if (online && pending === 0 && justSynced === 0) return null;
  return (
    <div role="status" className={`px-4 py-2 text-center text-sm ${online ? "bg-emerald-50 text-emerald-900" : "bg-amber-100 text-amber-950"}`}>
      {!online && L("📶 ইন্টারনেট নেই। ভয়েস এন্ট্রি ফোনে জমা থাকবে, নেট ফিরলে নিজে থেকেই খাতায় উঠবে।", "📶 Offline. Voice entries are saved on this phone and sync automatically when you are back online.")}
      {pending > 0 && L(` (${toBanglaDigits(pending)}টি এন্ট্রি অপেক্ষায়)`, ` (${pending} pending)`)}
      {online && justSynced > 0 && L(`✓ ${toBanglaDigits(justSynced)}টি অফলাইন এন্ট্রি খাতায় উঠেছে`, `✓ ${justSynced} offline entries synced`)}
    </div>
  );
}
