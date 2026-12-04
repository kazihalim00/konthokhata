import Link from "next/link";
import { requireShop } from "@/lib/dal";
import { Logo } from "@/components/ui";
import { BottomNav, SideNav } from "@/components/bottom-nav";
import { logout } from "@/app/actions/auth";
import { CustomersProvider } from "@/components/customers-context";
import { SyncStatus } from "@/components/sync-status";
import { listCustomerNames } from "@/lib/queries";

export default async function AppLayout({ children }: LayoutProps<"/app">) {
  const shop = await requireShop();
  const customers = await listCustomerNames(shop.id);
  return (
    <CustomersProvider customers={customers}>
    <div className="min-h-screen pb-24 lg:pb-8 lg:pl-64">
      <SideNav
        shopName={shop.name}
        ownerName={shop.ownerName}
        isDemo={shop.isDemo}
        logoutSlot={
          <form action={logout}>
            <button className="text-sm text-muted underline hover:text-ink">লগআউট</button>
          </form>
        }
      />
      <header className="sticky top-0 z-20 border-b border-line bg-paper/95 backdrop-blur lg:border-b-0">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-2 lg:hidden">
          <Link href="/app" aria-label="বাকিবন্ধু হোম">
            <Logo className="text-brand" />
          </Link>
          <p className="truncate pl-3 text-right text-sm text-muted">
            <span className="block font-semibold text-ink">{shop.name}</span>
            {shop.isDemo && <span className="text-xs text-amber-700">ডেমো দোকান, প্রতি রাতে রিসেট হয়</span>}
          </p>
        </div>
        <SyncStatus />
      </header>
      <main id="main" className="mx-auto max-w-2xl px-4 py-4 lg:max-w-6xl lg:px-8 lg:py-8">
        {children}
      </main>
      <BottomNav />
    </div>
    </CustomersProvider>
  );
}
