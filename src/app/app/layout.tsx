import Link from "next/link";
import { requireShop } from "@/lib/dal";
import { Logo } from "@/components/ui";
import { BottomNav } from "@/components/bottom-nav";
import { CustomersProvider } from "@/components/customers-context";
import { SyncStatus } from "@/components/sync-status";
import { listCustomerNames } from "@/lib/queries";

export default async function AppLayout({ children }: LayoutProps<"/app">) {
  const shop = await requireShop();
  const customers = await listCustomerNames(shop.id);
  return (
    <CustomersProvider customers={customers}>
    <div className="min-h-screen pb-24">
      <header className="sticky top-0 z-20 border-b border-line bg-paper/95 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-2">
          <Link href="/app" aria-label="বলোখাতা হোম">
            <Logo className="text-brand" />
          </Link>
          <p className="truncate pl-3 text-right text-sm text-muted">
            <span className="block font-semibold text-ink">{shop.name}</span>
            {shop.isDemo && <span className="text-xs text-amber-700">ডেমো দোকান, প্রতি রাতে রিসেট হয়</span>}
          </p>
        </div>
        <SyncStatus />
      </header>
      <main id="main" className="mx-auto max-w-2xl px-4 py-4">
        {children}
      </main>
      <BottomNav />
    </div>
    </CustomersProvider>
  );
}
