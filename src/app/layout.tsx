import type { Metadata, Viewport } from "next";
import { Hind_Siliguri } from "next/font/google";
import "./globals.css";
import { ServiceWorkerRegister } from "@/components/sw-register";

const bn = Hind_Siliguri({
  variable: "--font-bn",
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "বলোখাতা | মুখে বলুন, খাতায় লিখুন", template: "%s | বলোখাতা" },
  description: "ছোট দোকানের জন্য ভয়েস-চালিত ডিজিটাল হালখাতা। বাংলায় বলুন, বাকি-জমা লিখে রাখুন, WhatsApp-এ রিমাইন্ডার পাঠান।",
  applicationName: "বলোখাতা",
  icons: { icon: "/icon.svg", apple: "/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "বলোখাতা", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#9f1239",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="bn" className={`${bn.variable} h-full antialiased`}>
      <body className="min-h-full">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:p-2">
          মূল অংশে যান
        </a>
        {children}
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
