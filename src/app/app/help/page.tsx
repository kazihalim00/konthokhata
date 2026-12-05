import type { Metadata } from "next";
import Link from "next/link";
import { getPrefs } from "@/lib/i18n-server";
import { SpeakButton } from "@/components/speak-button";

export async function generateMetadata(): Promise<Metadata> {
  const { L } = await getPrefs();
  return { title: L("সাহায্য", "Help") };
}

export default async function HelpPage() {
  const { L } = await getPrefs();
  const items: { icon: string; q: string; a: string; href?: string; cta?: string }[] = [
    {
      icon: "📷",
      q: L("পুরনো কাগজের খাতার হিসাব কীভাবে তুলব?", "How do I bring in my old paper khata?"),
      a: L(
        "কাস্টমার পাতায় “📷 খাতা থেকে” চাপুন। খাতার একটা পাতার ছবি তুলুন। অ্যাপ নিজে নাম আর টাকা পড়ে তালিকা দেখাবে। ছবির সাথে মিলিয়ে ভুল ঠিক করুন, তারপর “সব খাতায় তুলুন” চাপুন।",
        "On Customers tap “📷 From khata”. Photograph one page. The app reads names and amounts into a list. Check it against the photo, fix mistakes, then tap “Add all to ledger”.",
      ),
      href: "/app/import",
      cta: L("খাতা থেকে তুলুন", "Import from khata"),
    },
    {
      icon: "↑",
      q: L("কাউকে বাকি দিলে কীভাবে লিখব?", "How do I record credit I gave?"),
      a: L(
        "হোমে লাল “বাকি দিলাম” চাপুন। নাম বেছে নিন বা লিখুন, টাকা লিখুন, তারপর নিচের বড় বোতাম চাপুন। অথবা 🎙️ চেপে শুধু বলুন: “করিম ৫০০ টাকা বাকি নিল”।",
        "On Home tap the red “Gave credit”. Pick or type the name, enter the amount and tap the big button. Or tap 🎙️ and simply say: “করিম ৫০০ টাকা বাকি নিল”.",
      ),
      href: "/app",
      cta: L("হোমে যান", "Go to Home"),
    },
    {
      icon: "↓",
      q: L("কেউ টাকা দিলে কীভাবে লিখব?", "How do I record a payment?"),
      a: L("হোমে সবুজ “জমা পেলাম” চাপুন, অথবা বলুন: “রহিমা আপা ১০০০ টাকা জমা দিল”। বাকি থেকে টাকাটা নিজে থেকেই কমে যাবে।", "Tap the green “Got payment” on Home, or say: “রহিমা আপা ১০০০ টাকা জমা দিল”. It is taken off their due automatically."),
    },
    {
      icon: "💸",
      q: L("কাস্টমার বিকাশে টাকা পাঠালে কীভাবে বুঝব?", "How do I know when a customer pays by bKash?"),
      a: L(
        "কাস্টমার তাঁর হিসাবের লিংকে “টাকা দিয়েছি” চেপে TrxID জানাতে পারেন। হোমে সবুজ ঘরে সেটা দেখাবে। নিজের বিকাশ অ্যাপে TrxID মিলিয়ে “পেয়েছি” চাপলে জমা হিসেবে খাতায় উঠবে, না পেলে “পাইনি” চাপুন।",
        "The customer taps “I paid” on their statement link and enters the TrxID. It shows on Home in a green box. Check the TrxID in your bKash app and tap “Received” to add it as a payment, or “Not received”.",
      ),
      href: "/app",
      cta: L("হোমে যান", "Go to Home"),
    },
    {
      icon: "❓",
      q: L("কার কত বাকি, মুখে জিজ্ঞেস করা যায়?", "Can I just ask who owes what?"),
      a: L(
        "হ্যাঁ। 🎙️ চেপে প্রশ্ন করুন: “করিমের কত বাকি?”, “আজ কত আদায় হলো?”, “সবচেয়ে বেশি বাকি কার?” বা “মোট বাকি কত?”। অ্যাপ খাতা দেখে মুখে উত্তর দেবে।",
        "Yes. Tap 🎙️ and ask: “How much does Karim owe?”, “How much did I collect today?”, “Who owes the most?” or “What is the total due?”. The app checks the ledger and answers out loud.",
      ),
    },
    {
      icon: "↩",
      q: L("ভুল লিখে ফেললে কী করব?", "I made a mistake. What now?"),
      a: L("লেখার সাথে সাথেই “ভুল হয়েছে? মুছে দিন” চাপুন। পরে খেয়াল হলে কাস্টমারের পাতায় গিয়ে ওই লেনদেনের পাশের ✕ চাপুন, তারপর “মুছুন”।", "Right after saving, tap “Mistake? Undo”. If you notice later, open the customer's page and tap ✕ next to that entry, then “Delete”."),
    },
    {
      icon: "🎙️",
      q: L("মুখে বললে কাজ করছে না?", "Voice is not working?"),
      a: L("Chrome ব্রাউজার ব্যবহার করুন আর মাইক্রোফোনের অনুমতি দিন। নাম, টাকা আর “বাকি” বা “জমা” শব্দটা পরিষ্কার বলুন। না হলে হাতে লিখুন, একই কাজ হবে।", "Use the Chrome browser and allow the microphone. Say the name, the amount and “বাকি” (credit) or “জমা” (payment) clearly. Or type instead, it does the same."),
    },
    {
      icon: "🔤",
      q: L("কেউ English-এ নাম লিখলে, আমি বাংলায় বললে মিলবে?", "If a name is in English and I speak in Bangla, will it match?"),
      a: L("হ্যাঁ। “Karim” আর “করিম” একই মানুষ হিসেবে ধরা হয়। নতুন কাস্টমার বানানোর সময় মিল পেলে অ্যাপ আগেই সাবধান করে দেয়।", "Yes. “Karim” and “করিম” are treated as the same person. When you add a new customer, the app warns you if a similar name exists."),
    },
    {
      icon: "💬",
      q: L("কাস্টমারের কাছে টাকা কীভাবে চাইব?", "How do I ask a customer for money?"),
      a: L("কাস্টমারের পাতায় “WhatsApp-এ পাঠান” চাপুন। ভদ্র একটা মেসেজ তৈরি থাকে, সাথে আপনার বিকাশ নম্বর আর হিসাবের লিংক। বাকি বেশি হলে “কিস্তি প্ল্যান” দিয়ে ছোট ছোট ভাগে চাইতে পারেন।", "On the customer's page tap “Send on WhatsApp”. A polite message is ready with your bKash number and a statement link. For big dues, use the “Installment plan” to ask in small parts."),
      href: "/app/customers",
      cta: L("কাস্টমার দেখুন", "See customers"),
    },
    {
      icon: "●",
      q: L("রং আর চিহ্নগুলোর মানে কী?", "What do the colours and signs mean?"),
      a: L("লাল = বাকি, আপনি টাকা পাবেন। সবুজ = জমা, টাকা পেয়েছেন। ● নিরাপদ: ঠিকমতো শোধ করেন। ▲ সতর্ক থাকুন: একটু দেরি করেন। ■ ঝুঁকিপূর্ণ: অনেক দিন শোধ করেননি, নতুন বাকি দেওয়ার আগে ভাবুন।", "Red = credit, money you will get. Green = payment, money received. ● Safe: pays on time. ▲ Watch: pays a bit late. ■ Risky: hasn't paid for a long time, think before giving more credit."),
    },
    {
      icon: "📶",
      q: L("নেট না থাকলে?", "No internet?"),
      a: L("মুখে বা হাতে লেখা হিসাব ফোনেই জমা থাকে। নেট ফিরলে নিজে থেকেই খাতায় উঠে যায়, আপনাকে কিছু করতে হবে না।", "Entries are kept on your phone and go into the ledger by themselves when the internet is back. You don't need to do anything."),
    },
    {
      icon: "🔍",
      q: L("লেখা ছোট লাগছে বা ইংরেজিতে চাই?", "Text too small, or want English?"),
      a: L("সেটিংসে গিয়ে “বড় লেখা” চালু করুন। উপরের 🌐 বোতাম দিয়ে বাংলা/English বদলান, আর 🎨 দিয়ে রং বদলান।", "Turn on “Large text” in Settings. Use 🌐 at the top for Bangla/English and 🎨 to change colours."),
      href: "/app/settings",
      cta: L("সেটিংসে যান", "Open Settings"),
    },
  ];
  const all = items.map((i) => `${i.q} ${i.a}`);

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{L("❓ সাহায্য", "❓ Help")}</h1>
          <p className="text-muted">{L("যেকোনো প্রশ্নে চাপুন, উত্তর খুলে যাবে।", "Tap any question to see the answer.")}</p>
        </div>
        <SpeakButton text={all.join(" ")} label={L("🔊 সব শুনুন", "🔊 Listen to all")} />
      </div>
      <ul className="space-y-3">
        {items.map((i, idx) => (
          <li key={i.q}>
            <details className="card group p-0" open={idx === 0}>
              <summary className="flex min-h-16 cursor-pointer list-none items-center gap-3 p-4 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-stone-100 text-lg">{i.icon}</span>
                <span className="flex-1">{i.q}</span>
                <span aria-hidden className="text-muted transition group-open:rotate-180">⌄</span>
              </summary>
              <div className="space-y-3 px-4 pb-4 text-lg leading-relaxed">
                <p>{i.a}</p>
                <div className="flex flex-wrap gap-2">
                  <SpeakButton text={`${i.q} ${i.a}`} />
                  {i.href && (
                    <Link href={i.href} className="btn-outline min-h-10 px-4 text-sm">
                      {i.cta} →
                    </Link>
                  )}
                </div>
              </div>
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}
