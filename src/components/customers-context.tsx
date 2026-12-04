"use client";

import { createContext, useContext, useEffect } from "react";

export interface CustomerName {
  id: string;
  name: string;
}

const Ctx = createContext<CustomerName[]>([]);
const KEY = "bk:customers";

/** Makes the shop's customer names available to voice entry, and caches them for offline use. */
export function CustomersProvider({ customers, children }: { customers: CustomerName[]; children: React.ReactNode }) {
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(customers));
    } catch {}
  }, [customers]);
  return <Ctx.Provider value={customers}>{children}</Ctx.Provider>;
}

export function useCustomers(): CustomerName[] {
  const list = useContext(Ctx);
  if (list.length || typeof window === "undefined") return list;
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
}
