import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/ui";
import { demoLogin } from "./actions/auth";
import { optionalShop } from "@/lib/dal";
import { getPrefs } from "@/lib/i18n-server";
import { PrefsMenu } from "@/components/prefs";

const FEATURES = [
  ["🎙️", "বাংলায় ভয়েস এন্ট্রি", "Bangla voice entry", "নাম, টাকা আর বাকি না জমা, নিজেই বুঝে নেয়। “দেড় হাজার”, “আড়াইশো”, এমনকি এক বাক্যে দুটো হিসাবও।", "Understands the name, amount and whether it is credit or payment. Even “দেড় হাজার” (1,500) and two entries in one sentence."],
  ["🛡️", "বাকি-ঝুঁকি স্কোর", "Credit risk score", "কে সময়মতো শোধ করেন, কার বাকি পুরনো হচ্ছে, কারণসহ দেখায়। কত পর্যন্ত বাকি দেওয়া নিরাপদ, তাও বলে দেয়।", "Shows who pays on time and whose dues are getting old, with reasons, plus a safe credit limit."],
  ["💬", "এক চাপে তাগাদা", "One-tap reminders", "ভদ্র বাংলা মেসেজ, বিকাশ নম্বর আর হিসাবের লিংকসহ WhatsApp বা SMS-এ পাঠান।", "A polite Bangla message with your bKash number and a statement link, on WhatsApp or SMS."],
  ["🗓️", "কিস্তি প্ল্যান", "Installment plans", "আটকে থাকা বাকি ছোট কিস্তিতে ভাগ করে তারিখসহ কাস্টমারকে পাঠান।", "Split a stuck due into small dated installments and send the plan to the customer."],
  ["🔊", "শুনে নিন হিসাব", "Hear your numbers", "আজকের আর মাসের হিসাব অ্যাপ নিজেই পড়ে শোনায়। পছন্দের কণ্ঠ বেছে নিন।", "The app reads today's and this month's summary aloud in a natural voice you choose."],
  ["📶", "নেট না থাকলেও চলে", "Works offline", "নেট চলে গেলেও এন্ট্রি ফোনে জমা থাকে, নেট ফিরলে নিজেই খাতায় ওঠে।", "Entries are kept on the phone without internet and sync by themselves when you are back online."],
] as const;

const COMPARE = [
  ["লিখতে সময়", "Time to record", "ভিড়ে লেখা হয় না, পরে ভুলে যান", "No time in a rush, forgotten later", "মুখে বললেই ৫ সেকেন্ডে লেখা", "Recorded in 5 seconds by voice"],
  ["হিসাব মেলানো", "Adding up", "যোগ-বিয়োগে ভুল", "Calculation mistakes", "স্বয়ংক্রিয়, প্রতিটা লেনদেনের পর ব্যালেন্স", "Automatic running balance"],
  ["খাতা হারালে", "If the book is lost", "সব হিসাব শেষ", "Everything is gone", "অনলাইনে নিরাপদ, যেকোনো ফোন থেকে দেখা যায়", "Safe online, open from any phone"],
  ["বাকি চাওয়া", "Asking for dues", "সংকোচ, সম্পর্ক নষ্টের ভয়", "Awkward, may hurt the relationship", "ভদ্র মেসেজ এক চাপে, প্রমাণসহ লিংক", "Polite message in one tap, with proof"],
  ["কাকে বাকি দেবেন", "Whom to trust", "আন্দাজে", "Guesswork", "ঝুঁকি স্কোর আর নিরাপদ সীমা দেখে", "Risk score and a safe limit"],
] as const;

export default async function Home() {
  const shop = await optionalShop();
  if (shop) redirect("/app");
  const { L } = await getPrefs();
  return (
    <div className="min-h-screen overflow-x-hidden">
      <header className="sticky top-0 z-30 border-b border-line/60 bg-paper/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Logo className="text-brand" />
          <nav className="flex items-center gap-1 sm:gap-4" aria-label={L("পাতার মেনু", "Page menu")}>
            <a href="#how" className="hidden rounded-lg px-3 py-2 text-muted hover:text-ink md:inline">{L("কীভাবে কাজ করে", "How it works")}</a>
            <a href="#features" className="hidden rounded-lg px-3 py-2 text-muted hover:text-ink md:inline">{L("ফিচার", "Features")}</a>
            <PrefsMenu />
            <Link href="/login" className="btn-outline min-h-10 px-4">Login</Link>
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
              <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-surface px-3 py-1 text-sm font-medium text-rose-900 shadow-sm ring-1 ring-rose-100">
                <span className="size-2 rounded-full bg-emerald-500" aria-hidden /> {L("ছোট দোকানের ডিজিটাল হালখাতা", "Digital credit ledger for small shops")}
              </p>
              <h1 className="text-4xl font-bold leading-tight sm:text-5xl md:text-6xl">
                {L("মুখে বলুন,", "Just say it,")}
                <br />
                <span className="hero-accent bg-clip-text text-transparent">{L("খাতায় লেখা হয়ে যাবে।", "it's in the ledger.")}</span>
              </h1>
              <p className="mt-5 max-w-xl text-lg text-muted">
                {L("“করিম ভাই ৫০০ টাকা বাকি নিল” বললেই হিসাব লেখা শেষ। কে কত বাকি, কাকে বাকি দেওয়া নিরাপদ, আর এক চাপে WhatsApp-এ ভদ্র তাগাদা। লেখাপড়া কম জানলেও চালানো যায়।", "Say “করিম ভাই ৫০০ টাকা বাকি নিল” in Bangla and the entry is done. See who owes what, whom it is safe to give credit, and send a polite WhatsApp reminder in one tap. Easy even for people who read little.")}
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <form action={demoLogin}>
                  <button className="btn-primary px-6 text-lg shadow-lg shadow-rose-900/20">{L("▶ Demo দেখুন, Login লাগবে না", "▶ Try the demo, no login")}</button>
                </form>
                <Link href="/signup" className="btn-outline px-6 text-lg">{L("বিনামূল্যে খাতা খুলুন", "Open a free ledger")}</Link>
              </div>
              <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
                <li>{L("✓ বাংলা ও English", "✓ Bangla and English")}</li>
                <li>{L("✓ নেট না থাকলেও চলে", "✓ Works offline")}</li>
                <li>{L("✓ কোনো ফি নেই", "✓ Free")}</li>
              </ul>
              <p className="mt-3 text-sm text-muted">{L("Demo login: ০১৭০০০০০০০০ / demo1234", "Demo login: 01700000000 / demo1234")}</p>
            </div>

            <div className="relative mx-auto h-[540px] w-full max-w-[420px]" aria-label={L("অ্যাপের ছবি", "App screenshots")}>
              <PhoneFrame className="absolute left-0 top-6 w-[62%] -rotate-3">
                <Image src="/hero-dashboard.webp" alt={L("কণ্ঠখাতার হোম পেজ: মোট পাওনা আর তাগাদার তালিকা", "KonthoKhata home: total receivable and follow-up list")} width={585} height={1170} priority />
              </PhoneFrame>
              <PhoneFrame className="absolute right-0 top-0 w-[62%] rotate-3">
                <Image src="/hero-voice.webp" alt={L("ভয়েস এন্ট্রি: রহিমা আপা দেড় হাজার টাকা জমা দিল", "Voice entry: Rahima paid 1,500 taka")} width={585} height={1170} priority />
              </PhoneFrame>
              <div className="absolute -bottom-2 left-1/2 w-max -translate-x-1/2 rounded-2xl bg-surface px-4 py-3 shadow-xl ring-1 ring-line">
                <p className="text-sm text-muted">🎙️ &ldquo;রহিমা আপা দেড় হাজার টাকা জমা দিল&rdquo;</p>
                <p className="font-semibold text-payment">{L("✓ রহিমা বেগম · জমা · ৳১,৫০০", "✓ Rahima Begum · Payment · ৳1,500")}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Problem / comparison */}
        <section aria-labelledby="problem" className="bg-surface py-16">
          <div className="mx-auto max-w-6xl px-4">
            <h2 id="problem" className="text-3xl font-bold">{L("কাগজের খাতা বনাম কণ্ঠখাতা", "Paper khata vs KonthoKhata")}</h2>
            <p className="mt-2 max-w-3xl text-lg text-muted">
              {L("বাংলাদেশের অসংখ্য মুদি দোকান, ফার্মেসি আর চায়ের দোকান বাকিতে চলে। কাগজের খাতা হারায়, ভিজে যায়, হিসাব মেলে না। ফলে টাকা আটকে থাকে, দোকানের পুঁজি কমে।", "Millions of grocery shops, pharmacies and tea stalls in Bangladesh run on credit (baki). Paper ledgers get lost or wet and the sums don't add up, so money stays stuck and the shop's capital shrinks.")}
            </p>
            <ul className="mt-6 space-y-3 sm:hidden">
              {COMPARE.map(([tbn, ten, pbn, pen, abn, aen]) => (
                <li key={tbn} className="rounded-2xl bg-surface p-4 ring-1 ring-line">
                  <p className="font-semibold">{L(tbn, ten)}</p>
                  <p className="mt-2 text-muted"><span aria-hidden="true">✗ </span><span className="sr-only">{L("কাগজের খাতা: ", "Paper: ")}</span>{L(pbn, pen)}</p>
                  <p className="mt-1 font-medium text-payment"><span aria-hidden="true">✓ </span><span className="sr-only">{L("কণ্ঠখাতা: ", "KonthoKhata: ")}</span>{L(abn, aen)}</p>
                </li>
              ))}
            </ul>
            <div className="mt-8 hidden overflow-hidden rounded-2xl ring-1 ring-line sm:block">
              <table className="w-full text-left">
                <thead className="bg-stone-50">
                  <tr>
                    <th scope="col" className="p-4 font-semibold">{L("বিষয়", "Topic")}</th>
                    <th scope="col" className="p-4 font-semibold text-muted">{L("📒 কাগজের খাতা", "📒 Paper khata")}</th>
                    <th scope="col" className="p-4 font-semibold text-brand">{L("🎙️ কণ্ঠখাতা", "🎙️ KonthoKhata")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {COMPARE.map(([tbn, ten, pbn, pen, abn, aen]) => (
                    <tr key={tbn}>
                      <th scope="row" className="p-4 font-medium">{L(tbn, ten)}</th>
                      <td className="p-4 text-muted">✗ {L(pbn, pen)}</td>
                      <td className="p-4 font-medium text-payment">✓ {L(abn, aen)}</td>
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
            <h2 id="how-title" className="text-3xl font-bold">{L("কীভাবে কাজ করে", "How it works")}</h2>
            <ol className="mt-8 grid gap-5 md:grid-cols-3">
              {[
                [L("১", "1"), L("বলুন", "Speak"), L("মাইক বোতাম চেপে স্বাভাবিকভাবে বলুন, যেমন দোকানে বলেন: “জামাল ৩০০ বাকি আর হাসান ১০০০ জমা দিল”।", "Tap the mic and speak naturally in Bangla, the way you talk in the shop: “জামাল ৩০০ বাকি আর হাসান ১০০০ জমা দিল”.")],
                [L("২", "2"), L("মিলিয়ে নিন", "Check"), L("কণ্ঠখাতা নাম, টাকা আর ধরন বুঝে দেখায়। ঠিক থাকলে এক চাপে খাতায় উঠে যায়, আর অ্যাপ মুখে জানিয়ে দেয়।", "KonthoKhata shows the name, amount and type it understood. One tap saves it, and the app confirms out loud.")],
                [L("৩", "3"), L("টাকা তুলুন", "Collect"), L("কার বাকি পুরনো হচ্ছে অ্যাপ মনে করিয়ে দেয়। এক চাপে ভদ্র তাগাদা, সাথে বিকাশ নম্বর আর হিসাবের লিংক।", "The app reminds you whose dues are getting old. Send a polite reminder with your bKash number and a statement link in one tap.")],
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
        <section id="features" aria-labelledby="features-title" className="bg-surface py-16">
          <div className="mx-auto max-w-6xl px-4">
            <h2 id="features-title" className="text-3xl font-bold">{L("যা যা পাচ্ছেন", "What you get")}</h2>
            <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map(([icon, tbn, ten, bbn, ben]) => (
                <li key={tbn} className="card p-6 transition hover:-translate-y-0.5 hover:shadow-md">
                  <p className="grid size-12 place-items-center rounded-2xl bg-rose-50 text-2xl" aria-hidden>{icon}</p>
                  <h3 className="mt-4 text-lg font-semibold">{L(tbn, ten)}</h3>
                  <p className="mt-1 text-muted">{L(bbn, ben)}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* CTA */}
        <section className="py-16">
          <div className="mx-auto max-w-4xl px-4">
            <div className="rounded-3xl bg-gradient-to-br from-brand to-rose-700 p-8 text-center text-white shadow-xl md:p-12">
              <h2 className="text-3xl font-bold">{L("আজই কাগজের খাতাকে বিদায় বলুন", "Say goodbye to the paper khata today")}</h2>
              <p className="mt-2 text-white/85">{L("১ মিনিটে খাতা খুলুন, অথবা আগে Demo দোকান ঘুরে দেখুন।", "Open a ledger in 1 minute, or look around the demo shop first.")}</p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <form action={demoLogin}>
                  <button className="btn bg-white text-[#9f1239] hover:bg-rose-50">{L("▶ Demo দেখুন", "▶ Try the demo")}</button>
                </form>
                <Link href="/signup" className="btn border border-white/60 text-white hover:bg-white/10">{L("বিনামূল্যে শুরু করুন", "Start free")}</Link>
              </div>
            </div>
          </div>
        </section>
      </main>
      <footer className="border-t border-line py-8 text-center text-sm text-muted">
        <Image src="/logo-full.webp" alt={L("কণ্ঠখাতা লোগো", "KonthoKhata logo")} width={180} height={180} className="logo-red mx-auto" />
        <Image src="/logo-full-green.webp" alt={L("কণ্ঠখাতা লোগো", "KonthoKhata logo")} width={180} height={180} className="logo-green mx-auto" />
        <p className="mt-2">{L("কণ্ঠখাতা: ছোট ব্যবসার বড় সহায়ক", "KonthoKhata: a big helper for small businesses")}</p>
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
