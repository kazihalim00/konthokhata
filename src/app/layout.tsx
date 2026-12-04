import type { Metadata, Viewport } from "next";
import { Anek_Bangla, Noto_Sans_Bengali } from "next/font/google";
import "./globals.css";
import { ServiceWorkerRegister } from "@/components/sw-register";

// Body text: Noto Sans Bengali (clear conjuncts, easy to read at small sizes).
const bn = Noto_Sans_Bengali({ variable: "--font-bn", subsets: ["bengali", "latin"], display: "swap" });
// Headings & money: Anek Bangla (modern, distinct Bangla digits).
const display = Anek_Bangla({ variable: "--font-anek", subsets: ["bengali", "latin"], display: "swap" });

export const metadata: Metadata = {
  title: { default: "বাকিবন্ধু | মুখে বলুন, খাতায় লিখুন", template: "%s | বাকিবন্ধু" },
  description: "ছোট দোকানের জন্য ভয়েস-চালিত ডিজিটাল হালখাতা। বাংলায় বলুন, বাকি-জমা লিখে রাখুন, WhatsApp-এ রিমাইন্ডার পাঠান।",
  applicationName: "বাকিবন্ধু",
  icons: { icon: "/icon.svg", apple: "/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "বাকিবন্ধু", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#9f1239",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="bn" className={`${bn.variable} ${display.variable} h-full antialiased`}>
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
