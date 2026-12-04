import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/ui";
import { demoLogin } from "./actions/auth";
import { optionalShop } from "@/lib/dal";

export default async function Home() {
  const shop = await optionalShop();
  if (shop) redirect("/app");
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
        <Logo />
        <nav className="flex items-center gap-2" aria-label="অ্যাকাউন্ট">
          <Link href="/login" className="btn-outline min-h-10 px-4">
            লগইন
          </Link>
        </nav>
      </header>

      <main id="main" className="mx-auto max-w-5xl px-4 pb-16">
        <section className="grid items-center gap-10 py-8 md:grid-cols-2 md:py-16">
          <div>
            <p className="mb-3 inline-block rounded-full bg-rose-100 px-3 py-1 text-sm font-medium text-rose-900">ছোট দোকানের ডিজিটাল হালখাতা</p>
            <h1 className="text-4xl font-bold leading-tight md:text-5xl">
              মুখে বলুন,
              <br />
              <span className="text-brand">খাতায় লেখা হয়ে যাবে।</span>
            </h1>
            <p className="mt-4 text-lg text-muted">
              &ldquo;করিম ভাই ৫০০ টাকা বাকি নিল&rdquo; বললেই হিসাব লেখা শেষ। কে কত বাকি, কাকে বাকি দেওয়া নিরাপদ, আর এক ক্লিকে WhatsApp-এ ভদ্র রিমাইন্ডার। লেখাপড়া কম জানলেও চালানো যায়।
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <form action={demoLogin}>
                <button className="btn-primary text-lg">▶ ডেমো দেখুন (লগইন লাগবে না)</button>
              </form>
              <Link href="/signup" className="btn-outline text-lg">
                বিনামূল্যে খাতা খুলুন
              </Link>
            </div>
            <p className="mt-3 text-sm text-muted">ডেমো লগইন: ০১৭০০০০০০০০ / demo1234</p>
          </div>
          <div className="card relative overflow-hidden p-5" aria-label="অ্যাপের উদাহরণ">
            <div className="rounded-xl bg-stone-50 p-4">
              <p className="text-sm text-muted">🎙️ আপনি বললেন</p>
              <p className="mt-1 text-xl font-semibold">&ldquo;রহিমা আপা দুই হাজার টাকা জমা দিল&rdquo;</p>
            </div>
            <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <p className="text-sm text-emerald-900">✓ বাকিবন্ধু বুঝল</p>
              <dl className="mt-2 grid grid-cols-3 gap-2 text-center">
                <div>
                  <dt className="text-xs text-muted">কাস্টমার</dt>
                  <dd className="font-semibold">রহিমা বেগম</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">ধরন</dt>
                  <dd className="font-semibold text-payment">জমা</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">টাকা</dt>
                  <dd className="font-semibold">৳২,০০০</dd>
                </div>
              </dl>
            </div>
            <div className="mt-3 flex items-center justify-between rounded-xl border border-line p-4">
              <span>বাকি দেওয়া কি নিরাপদ?</span>
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-medium text-emerald-800 ring-1 ring-emerald-200">● নিরাপদ</span>
            </div>
          </div>
        </section>

        <section aria-labelledby="problem" className="py-8">
          <h2 id="problem" className="text-2xl font-bold">সমস্যাটা কী?</h2>
          <p className="mt-2 max-w-3xl text-lg text-muted">
            বাংলাদেশের লাখো মুদি দোকান, ফার্মেসি আর চায়ের দোকান বাকিতে চলে। কাগজের খাতা হারায়, ভিজে যায়, হিসাব মেলে না। ভিড়ের সময় লেখার সময় থাকে না, আর বাকি চাইতে গেলে সম্পর্ক নষ্ট হওয়ার ভয়। ফলে টাকা আটকে থাকে, দোকানের পুঁজি কমে যায়।
          </p>
        </section>

        <section aria-labelledby="features" className="py-8">
          <h2 id="features" className="text-2xl font-bold">বাকিবন্ধু যা করে</h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              ["🎙️", "বাংলায় ভয়েস এন্ট্রি", "নাম, টাকা আর বাকি/জমা নিজে বুঝে নেয়। শব্দে বলা সংখ্যাও (দেড় হাজার, আড়াইশো) বোঝে।"],
              ["🛡️", "বাকি-ঝুঁকি স্কোর", "কে সময়মতো শোধ করেন, কার বাকি পুরনো হচ্ছে, কারণসহ দেখায় এবং কত পর্যন্ত বাকি দেওয়া নিরাপদ বলে দেয়।"],
              ["💬", "WhatsApp রিমাইন্ডার", "ভদ্র বাংলা মেসেজ, বিকাশ নম্বর আর হিসাবের লিংকসহ এক ক্লিকে পাঠান।"],
              ["🔗", "কাস্টমারের হিসাব লিংক", "কাস্টমার নিজের ফোনেই পুরো হিসাব দেখতে পান, তাই ঝগড়া কমে, বিশ্বাস বাড়ে।"],
              ["🔊", "মাসের হিসাব শুনুন", "মাস শেষে বাংলায় সারাংশ, আর বোতাম চাপলে অ্যাপ নিজেই পড়ে শোনায়।"],
              ["📶", "নেট না থাকলেও খোলে", "মোবাইলে অ্যাপের মতো ইনস্টল করা যায়, দুর্বল নেটেও দ্রুত চলে।"],
            ].map(([icon, title, body]) => (
              <li key={title} className="card p-5">
                <p className="text-3xl" aria-hidden>
                  {icon}
                </p>
                <h3 className="mt-2 text-lg font-semibold">{title}</h3>
                <p className="mt-1 text-muted">{body}</p>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <footer className="border-t border-line py-6 text-center text-sm text-muted">বাকিবন্ধু: ছোট ব্যবসার বড় সহায়ক</footer>
    </div>
  );
}
