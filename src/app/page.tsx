import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/ui";
import { demoLogin } from "./actions/auth";
import { optionalShop } from "@/lib/dal";

const FEATURES = [
  ["🎙️", "বাংলায় ভয়েস এন্ট্রি", "নাম, টাকা আর বাকি না জমা, নিজেই বুঝে নেয়। “দেড় হাজার”, “আড়াইশো”, এমনকি এক বাক্যে দুটো হিসাবও।"],
  ["🛡️", "বাকি-ঝুঁকি স্কোর", "কে সময়মতো শোধ করেন, কার বাকি পুরনো হচ্ছে, কারণসহ দেখায়। কত পর্যন্ত বাকি দেওয়া নিরাপদ, তাও বলে দেয়।"],
  ["💬", "এক চাপে তাগাদা", "ভদ্র বাংলা মেসেজ, বিকাশ নম্বর আর হিসাবের লিংকসহ WhatsApp বা SMS-এ পাঠান।"],
  ["🔗", "কাস্টমারের নিজের হিসাব", "কাস্টমার নিজের ফোনেই পুরো খাতা দেখতে পান। ঝগড়া কমে, বিশ্বাস বাড়ে।"],
  ["🔊", "শুনে নিন হিসাব", "আজকের আর মাসের হিসাব অ্যাপ নিজেই পড়ে শোনায়। পছন্দের কণ্ঠ বেছে নিন।"],
  ["📶", "নেট না থাকলেও চলে", "নেট চলে গেলেও এন্ট্রি ফোনে জমা থাকে, নেট ফিরলে নিজেই খাতায় ওঠে।"],
] as const;

const COMPARE = [
  ["লিখতে সময়", "ভিড়ে লেখা হয় না, পরে ভুলে যান", "মুখে বললেই ৫ সেকেন্ডে লেখা"],
  ["হিসাব মেলানো", "যোগ-বিয়োগে ভুল", "স্বয়ংক্রিয়, প্রতিটা লেনদেনের পর ব্যালেন্স"],
  ["খাতা হারালে", "সব হিসাব শেষ", "অনলাইনে নিরাপদ, যেকোনো ফোন থেকে দেখা যায়"],
  ["বাকি চাওয়া", "সংকোচ, সম্পর্ক নষ্টের ভয়", "ভদ্র মেসেজ এক চাপে, প্রমাণসহ লিংক"],
  ["কাকে বাকি দেবেন", "আন্দাজে", "ঝুঁকি স্কোর আর নিরাপদ সীমা দেখে"],
] as const;

export default async function Home() {
  const shop = await optionalShop();
  if (shop) redirect("/app");
  return (
    <div className="min-h-screen overflow-x-hidden">
      <header className="sticky top-0 z-30 border-b border-line/60 bg-paper/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Logo className="text-brand" />
          <nav className="flex items-center gap-1 sm:gap-4" aria-label="পাতার মেনু">
            <a href="#how" className="hidden rounded-lg px-3 py-2 text-muted hover:text-ink sm:inline">কীভাবে কাজ করে</a>
            <a href="#features" className="hidden rounded-lg px-3 py-2 text-muted hover:text-ink sm:inline">ফিচার</a>
            <Link href="/login" className="btn-outline min-h-10 px-4">লগইন</Link>
          </nav>
        </div>
      </header>

      <main id="main">
        {/* Hero */}
        <section className="relative">
          <div aria-hidden className="pointer-events-none absolute -right-40 -top-40 size-[34rem] rounded-full bg-rose-200/40 blur-3xl" />
          <div aria-hidden className="pointer-events-none absolute -left-40 top-40 size-[26rem] rounded-full bg-amber-200/40 blur-3xl" />
          <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-10 md:grid-cols-[1.1fr_1fr] md:py-20">
            <div>
              <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-sm font-medium text-rose-900 shadow-sm ring-1 ring-rose-100">
                <span className="size-2 rounded-full bg-emerald-500" aria-hidden /> ছোট দোকানের ডিজিটাল হালখাতা
              </p>
              <h1 className="text-4xl font-bold leading-tight sm:text-5xl md:text-6xl">
                মুখে বলুন,
                <br />
                <span className="bg-gradient-to-r from-brand to-rose-500 bg-clip-text text-transparent">খাতায় লেখা হয়ে যাবে।</span>
              </h1>
              <p className="mt-5 max-w-xl text-lg text-muted">
                &ldquo;করিম ভাই ৫০০ টাকা বাকি নিল&rdquo; বললেই হিসাব লেখা শেষ। কে কত বাকি, কাকে বাকি দেওয়া নিরাপদ, আর এক চাপে WhatsApp-এ ভদ্র তাগাদা। লেখাপড়া কম জানলেও চালানো যায়।
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <form action={demoLogin}>
                  <button className="btn-primary px-6 text-lg shadow-lg shadow-rose-900/20">▶ ডেমো দেখুন, লগইন লাগবে না</button>
                </form>
                <Link href="/signup" className="btn-outline px-6 text-lg">বিনামূল্যে খাতা খুলুন</Link>
              </div>
              <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
                <li>✓ সম্পূর্ণ বাংলায়</li>
                <li>✓ নেট না থাকলেও চলে</li>
                <li>✓ কোনো ফি নেই</li>
              </ul>
              <p className="mt-3 text-sm text-muted">ডেমো লগইন: ০১৭০০০০০০০০ / demo1234</p>
            </div>

            <div className="relative mx-auto h-[540px] w-full max-w-[420px]" aria-label="অ্যাপের ছবি">
              <PhoneFrame className="absolute left-0 top-6 w-[62%] -rotate-3">
                <Image src="/hero-dashboard.webp" alt="বাকিবন্ধুর হোম পেজ: মোট পাওনা আর তাগাদার তালিকা" width={585} height={1170} priority />
              </PhoneFrame>
              <PhoneFrame className="absolute right-0 top-0 w-[62%] rotate-3">
                <Image src="/hero-voice.webp" alt="ভয়েস এন্ট্রি: রহিমা আপা দেড় হাজার টাকা জমা দিল" width={585} height={1170} priority />
              </PhoneFrame>
              <div className="absolute -bottom-2 left-1/2 w-max -translate-x-1/2 rounded-2xl bg-white px-4 py-3 shadow-xl ring-1 ring-line">
                <p className="text-sm text-muted">🎙️ &ldquo;রহিমা আপা দেড় হাজার টাকা জমা দিল&rdquo;</p>
                <p className="font-semibold text-payment">✓ রহিমা বেগম · জমা · ৳১,৫০০</p>
              </div>
            </div>
          </div>
        </section>

        {/* Problem / comparison */}
        <section aria-labelledby="problem" className="bg-white py-16">
          <div className="mx-auto max-w-6xl px-4">
            <h2 id="problem" className="text-3xl font-bold">কাগজের খাতা বনাম বাকিবন্ধু</h2>
            <p className="mt-2 max-w-3xl text-lg text-muted">
              বাংলাদেশের অসংখ্য মুদি দোকান, ফার্মেসি আর চায়ের দোকান বাকিতে চলে। কাগজের খাতা হারায়, ভিজে যায়, হিসাব মেলে না। ফলে টাকা আটকে থাকে, দোকানের পুঁজি কমে।
            </p>
            <ul className="mt-6 space-y-3 sm:hidden">
              {COMPARE.map(([topic, paper, app]) => (
                <li key={topic} className="rounded-2xl bg-white p-4 ring-1 ring-line">
                  <p className="font-semibold">{topic}</p>
                  <p className="mt-2 text-muted"><span aria-hidden="true">✗ </span><span className="sr-only">কাগজের খাতা: </span>{paper}</p>
                  <p className="mt-1 font-medium text-payment"><span aria-hidden="true">✓ </span><span className="sr-only">বাকিবন্ধু: </span>{app}</p>
                </li>
              ))}
            </ul>
            <div className="mt-8 hidden overflow-hidden rounded-2xl ring-1 ring-line sm:block">
              <table className="w-full text-left">
                <thead className="bg-stone-50">
                  <tr>
                    <th scope="col" className="p-4 font-semibold">বিষয়</th>
                    <th scope="col" className="p-4 font-semibold text-muted">📒 কাগজের খাতা</th>
                    <th scope="col" className="p-4 font-semibold text-brand">🎙️ বাকিবন্ধু</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {COMPARE.map(([topic, paper, app]) => (
                    <tr key={topic}>
                      <th scope="row" className="p-4 font-medium">{topic}</th>
                      <td className="p-4 text-muted">✗ {paper}</td>
                      <td className="p-4 font-medium text-payment">✓ {app}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how" aria-labelledby="how-title" className="py-16">
          <div className="mx-auto max-w-6xl px-4">
            <h2 id="how-title" className="text-3xl font-bold">কীভাবে কাজ করে</h2>
            <ol className="mt-8 grid gap-5 md:grid-cols-3">
              {[
                ["১", "বলুন", "মাইক বোতাম চেপে স্বাভাবিকভাবে বলুন, যেমন দোকানে বলেন: “জামাল ৩০০ বাকি আর হাসান ১০০০ জমা দিল”।"],
                ["২", "মিলিয়ে নিন", "বাকিবন্ধু নাম, টাকা আর ধরন বুঝে দেখায়। ঠিক থাকলে এক চাপে খাতায় উঠে যায়, আর অ্যাপ মুখে জানিয়ে দেয়।"],
                ["৩", "টাকা তুলুন", "কার বাকি পুরনো হচ্ছে অ্যাপ মনে করিয়ে দেয়। এক চাপে ভদ্র তাগাদা, সাথে বিকাশ নম্বর আর হিসাবের লিংক।"],
              ].map(([n, title, body]) => (
                <li key={n} className="card relative p-6">
                  <span aria-hidden className="grid size-12 place-items-center rounded-2xl bg-brand text-xl font-bold text-white">{n}</span>
                  <h3 className="mt-4 text-xl font-semibold">{title}</h3>
                  <p className="mt-1 text-muted">{body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Features */}
        <section id="features" aria-labelledby="features-title" className="bg-white py-16">
          <div className="mx-auto max-w-6xl px-4">
            <h2 id="features-title" className="text-3xl font-bold">যা যা পাচ্ছেন</h2>
            <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map(([icon, title, body]) => (
                <li key={title} className="card p-6 transition hover:-translate-y-0.5 hover:shadow-md">
                  <p className="grid size-12 place-items-center rounded-2xl bg-rose-50 text-2xl" aria-hidden>{icon}</p>
                  <h3 className="mt-4 text-lg font-semibold">{title}</h3>
                  <p className="mt-1 text-muted">{body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* CTA */}
        <section className="py-16">
          <div className="mx-auto max-w-4xl px-4">
            <div className="rounded-3xl bg-gradient-to-br from-brand to-rose-700 p-8 text-center text-white shadow-xl md:p-12">
              <h2 className="text-3xl font-bold">আজই কাগজের খাতাকে বিদায় বলুন</h2>
              <p className="mt-2 text-rose-100">১ মিনিটে খাতা খুলুন, অথবা আগে ডেমো দোকান ঘুরে দেখুন।</p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <form action={demoLogin}>
                  <button className="btn bg-white text-brand hover:bg-rose-50">▶ ডেমো দেখুন</button>
                </form>
                <Link href="/signup" className="btn border border-white/60 text-white hover:bg-white/10">বিনামূল্যে শুরু করুন</Link>
              </div>
            </div>
          </div>
        </section>
      </main>
      <footer className="border-t border-line py-8 text-center text-sm text-muted">
        <Logo className="justify-center text-brand" />
        <p className="mt-2">বাকিবন্ধু: ছোট ব্যবসার বড় সহায়ক</p>
      </footer>
    </div>
  );
}

function PhoneFrame({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`overflow-hidden rounded-[2.2rem] border-[10px] border-stone-900 bg-stone-900 shadow-2xl ${className}`}>
      <div className="overflow-hidden rounded-[1.5rem] bg-paper">{children}</div>
    </div>
  );
}
