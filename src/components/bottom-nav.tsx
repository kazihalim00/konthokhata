"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { VoiceFab } from "./voice-fab";
import { Logo } from "./ui";
import { useI18n } from "./prefs";

export const NAV_ITEMS = [
  { href: "/app", label: "হোম", en: "Home", icon: "M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-8.5Z" },
  { href: "/app/customers", label: "কাস্টমার", en: "Customers", icon: "M16 11a4 4 0 1 0-4-4 4 4 0 0 0 4 4ZM8 12a3 3 0 1 0-3-3 3 3 0 0 0 3 3Zm8 1c-2.7 0-8 1.3-8 4v3h16v-3c0-2.7-5.3-4-8-4ZM8 14c-.3 0-.7 0-1.1.1A4.7 4.7 0 0 1 9 17v3H1v-3c0-2 4.1-3 7-3Z" },
  null,
  { href: "/app/summary", label: "মাসের হিসাব", en: "Monthly report", icon: "M4 20h16v1H4zM6 10h3v8H6zm5-5h3v13h-3zm5 8h3v5h-3z" },
  { href: "/app/settings", label: "সেটিংস", en: "Settings", icon: "M12 15.5A3.5 3.5 0 1 0 12 8.5a3.5 3.5 0 0 0 0 7Zm7.4-2.5.1-1-.1-1 2.1-1.6-2-3.5-2.5 1a7.6 7.6 0 0 0-1.7-1L15 3h-4l-.4 2.6a7.6 7.6 0 0 0-1.7 1l-2.5-1-2 3.5L6.6 11l-.1 1 .1 1-2.1 1.6 2 3.5 2.5-1a7.6 7.6 0 0 0 1.7 1L11 21h4l.4-2.6a7.6 7.6 0 0 0 1.7-1l2.5 1 2-3.5Z" },
];

export function SideNav({ shopName, ownerName, isDemo, logoutSlot }: { shopName: string; ownerName: string; isDemo: boolean; logoutSlot: React.ReactNode }) {
  const path = usePathname();
  const { L } = useI18n();
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line bg-surface px-4 py-5 lg:flex" aria-label={L("সাইড মেনু", "Side menu")}>
      <Link href="/app" className="px-2" aria-label={L("বাকিবন্ধু হোম", "BakiBondhu home")}>
        <Logo className="text-brand" />
      </Link>
      <div className="mt-6">
        <VoiceFab variant="wide" />
      </div>
      <nav aria-label={L("প্রধান মেনু", "Main menu")} className="mt-6">
        <ul className="space-y-1">
          {NAV_ITEMS.filter((i) => i !== null).map((item) => (
            <li key={item!.href}>
              <Link
                href={item!.href}
                aria-current={(item!.href === "/app" ? path === "/app" : path.startsWith(item!.href)) ? "page" : undefined}
                className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-muted hover:bg-stone-100 aria-[current=page]:bg-rose-50 aria-[current=page]:font-semibold aria-[current=page]:text-brand"
              >
                <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden>
                  <path d={item!.icon} />
                </svg>
                {L(item!.label, item!.en)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="mt-auto rounded-xl bg-stone-50 p-3 text-sm">
        <p className="font-semibold">{shopName}</p>
        <p className="text-muted">{ownerName}</p>
        {isDemo && <p className="mt-1 text-xs text-amber-700">{L("ডেমো দোকান, প্রতি রাতে রিসেট হয়", "Demo shop, resets every night")}</p>}
        <div className="mt-2">{logoutSlot}</div>
      </div>
    </aside>
  );
}

export function BottomNav() {
  const path = usePathname();
  const { L } = useI18n();
  return (
    <nav aria-label={L("প্রধান মেনু", "Main menu")} className="fixed inset-x-0 bottom-0 z-30 lg:hidden border-t border-line bg-surface/95 backdrop-blur pb-[env(safe-area-inset-bottom)]">
      <ul className="mx-auto grid max-w-2xl grid-cols-5 items-end">
        {NAV_ITEMS.map((item) =>
          item === null ? (
            <li key="fab" className="flex justify-center">
              <VoiceFab />
            </li>
          ) : (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={(item.href === "/app" ? path === "/app" : path.startsWith(item.href)) ? "page" : undefined}
                className="flex min-h-16 flex-col items-center justify-center gap-0.5 text-xs text-muted aria-[current=page]:font-semibold aria-[current=page]:text-brand"
              >
                <svg viewBox="0 0 24 24" className="size-6" fill="currentColor" aria-hidden>
                  <path d={item.icon} />
                </svg>
                {L(item.label, item.en)}
              </Link>
            </li>
          ),
        )}
      </ul>
    </nav>
  );
}
