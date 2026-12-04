import type { Metadata } from "next";
import Link from "next/link";
import { requireShop } from "@/lib/dal";
import { getCustomerRows } from "@/lib/queries";
import { CustomerList } from "@/components/customer-list";

export const metadata: Metadata = { title: "কাস্টমার" };

export default async function CustomersPage() {
  const shop = await requireShop();
  const rows = await getCustomerRows(shop.id);
  const data = rows.map((r) => ({
    id: r.id,
    name: r.name,
    phone: r.phone,
    balance: r.balance,
    level: r.risk.level,
    lastActivity: r.lastActivity?.toISOString() ?? null,
  }));
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">কাস্টমার</h1>
        <Link href="/app/customers/new" className="btn-primary min-h-11 px-4">+ নতুন</Link>
      </div>
      <CustomerList customers={data} />
    </div>
  );
}
