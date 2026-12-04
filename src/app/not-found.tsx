import Link from "next/link";
import { getPrefs } from "@/lib/i18n-server";

export default async function NotFound() {
  const { L } = await getPrefs();
  return (
    <main id="main" className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
      <p className="text-6xl" aria-hidden>📒</p>
      <h1 className="text-2xl font-bold">{L("পাতাটি খুঁজে পাওয়া যায়নি", "Page not found")}</h1>
      <Link href="/" className="btn-primary">{L("হোমে ফিরুন", "Back to home")}</Link>
    </main>
  );
}
