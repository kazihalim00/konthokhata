import Link from "next/link";

export default function NotFound() {
  return (
    <main id="main" className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
      <p className="text-6xl" aria-hidden>📒</p>
      <h1 className="text-2xl font-bold">পাতাটি খুঁজে পাওয়া যায়নি</h1>
      <Link href="/" className="btn-primary">হোমে ফিরুন</Link>
    </main>
  );
}
