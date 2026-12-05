import type { Metadata, Viewport } from "next";
import { Anek_Bangla, Noto_Sans_Bengali } from "next/font/google";
import "./globals.css";
import { ServiceWorkerRegister } from "@/components/sw-register";
import { PrefsProvider } from "@/components/prefs";
import { getPrefs } from "@/lib/i18n-server";

// Body text: Noto Sans Bengali (clear conjuncts, easy to read at small sizes).
const bn = Noto_Sans_Bengali({ variable: "--font-bn", subsets: ["bengali", "latin"], display: "swap" });
// Headings & money: Anek Bangla (modern, distinct Bangla digits).
const display = Anek_Bangla({ variable: "--font-anek", subsets: ["bengali", "latin"], display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const { L } = await getPrefs();
  return {
  title: { default: L("কণ্ঠখাতা | মুখে বলুন, খাতায় লিখুন", "KonthoKhata | Speak it, it's in the ledger"), template: L("%s | কণ্ঠখাতা", "%s | KonthoKhata") },
  description: L("ছোট দোকানের জন্য ভয়েস-চালিত ডিজিটাল হালখাতা। বাংলায় বলুন, বাকি-জমা লিখে রাখুন, WhatsApp-এ রিমাইন্ডার পাঠান।", "Voice-first digital credit ledger for small shops in Bangladesh. Speak in Bangla, track dues and send WhatsApp reminders."),
  applicationName: "কণ্ঠখাতা",
  icons: { icon: "/icon.svg", apple: "/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "কণ্ঠখাতা", statusBarStyle: "default" },
  };
}

export const viewport: Viewport = {
  themeColor: "#9f1239",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { lang, theme, size, logo, L } = await getPrefs();
  return (
    <html lang={lang} data-theme={theme} data-size={size} data-logo={logo} className={`${bn.variable} ${display.variable} h-full antialiased`}>
      <body className="min-h-full">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-surface focus:p-2">
          {L("মূল অংশে যান", "Skip to main content")}
        </a>
        <PrefsProvider lang={lang} theme={theme} size={size} logo={logo}>{children}</PrefsProvider>
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
