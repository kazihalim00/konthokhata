// Entries spoken while offline are kept in localStorage and synced when the network returns.
export interface QueuedEntry {
  clientRef: string;
  customerId?: string;
  newCustomerName?: string;
  customerName: string;
  type: "credit" | "payment";
  amount: number;
  note: string | null;
  createdAt: string;
  source?: "voice" | "manual";
}

const KEY = "bk:queue";
const EVENT = "bk:queue-changed";

function read(): QueuedEntry[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
}

function write(list: QueuedEntry[]) {
  localStorage.setItem(KEY, JSON.stringify(list));
  window.dispatchEvent(new Event(EVENT));
}

export function enqueue(entry: QueuedEntry) {
  write([...read(), entry]);
}

export function removeQueued(clientRefs: string[]) {
  write(read().filter((e) => !clientRefs.includes(e.clientRef)));
}

export function queued(): QueuedEntry[] {
  return typeof window === "undefined" ? [] : read();
}

export function subscribeQueue(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

let flushing = false;

/** Sends queued entries one by one; keeps the ones that fail. Returns how many synced. */
export async function flushQueue(send: (e: QueuedEntry) => Promise<{ ok: boolean }>): Promise<number> {
  if (flushing) return 0;
  flushing = true;
  let synced = 0;
  try {
    for (const entry of read()) {
      try {
        const res = await send(entry);
        if (res.ok) {
          write(read().filter((e) => e.clientRef !== entry.clientRef));
          synced++;
        }
      } catch {
        break; // still offline
      }
    }
  } finally {
    flushing = false;
  }
  return synced;
}

export function newClientRef() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
