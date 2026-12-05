# কণ্ঠখাতা (KonthoKhata)

_by Team Barakah (বারাকাহ)_

[![CI](https://github.com/kazihalim00/bolokhata/actions/workflows/ci.yml/badge.svg)](https://github.com/kazihalim00/bolokhata/actions/workflows/ci.yml)

**মুখে বলুন, খাতায় লিখুন।** A voice-first digital *halkhata* (due ledger) for Bangladesh's small shops.

> TechArenaX Vibe Coding Challenge S01 · Theme 3: **Power Everyday Business**
> Categories: **Small Business & Entrepreneurship** + **Personal Finance & Smart Commerce**

| | |
|---|---|
| 🌐 Live app | **https://konthokhata.vercel.app** |
| 🔑 Demo login | `01700000000` / `demo1234`, or press **"ডেমো দেখুন"** on the home page (no typing needed) |
| 🎬 Demo video | _added at submission_ |

---

<p align="center">
  <img src="docs/screenshots/dashboard.png" width="200" alt="Home: big credit/payment buttons and totals">
  <img src="docs/screenshots/voice.png" width="200" alt="Voice entry: two entries from one Bangla sentence">
  <img src="docs/screenshots/risk.png" width="200" alt="Customer page: best day to ask and WhatsApp reminder">
  <img src="docs/screenshots/summary.png" width="200" alt="Monthly summary that reads aloud">
</p>
<p align="center">
  <img src="docs/screenshots/quick-entry-en.png" width="200" alt="Quick entry in English with the Ocean theme; 'karim' matches করিম মিয়া">
  <img src="docs/screenshots/installment.png" width="200" alt="Installment plan">
  <img src="docs/screenshots/help.png" width="200" alt="Help page that reads answers aloud">
  <img src="docs/screenshots/dark.png" width="200" alt="Night theme">
</p>

## The problem

Millions of grocery shops, pharmacies and tea stalls in Bangladesh run on *baki* (credit). The paper khata gets lost or wet, totals do not add up, and during rush hour there is no time to write. Asking a regular customer for money feels awkward, so cash stays stuck and the shop's working capital shrinks. Many shopkeepers are not comfortable typing, especially in English.

## The solution

KonthoKhata lets the shopkeeper **speak in Bangla** and turns it into a ledger entry:

> 🎙️ "করিম ভাই ৫০০ টাকা বাকি নিল" → **Karim Mia · Credit · ৳500**
> 🎙️ "রহিমা আপা দেড় হাজার টাকা জমা দিল" → **Rahima Begum · Payment · ৳1,500**

Then it helps the shop **get the money back**:

| Feature | What it does |
|---|---|
| 🎙️ Bangla voice entry | Understands names with honorifics (ভাই, আপা, চাচা), possessives (জামালের), Bangla digits, number **words** (পাঁচশো, দেড় হাজার, আড়াইশো), Banglish ("jamal 300 baki") and intent (বাকি / জমা / শোধ / বিকাশে দিল). Several entries in one sentence ("জামাল ৩০০ বাকি আর হাসান ১০০০ জমা দিল"). Fuzzy-matches existing customers. Always shows a confirmation card before saving. Works with typing too. |
| 🛡️ Explainable credit-risk score | For each customer: ভরসা স্কোর (0–100), the reasons in plain Bangla ("৯০ দিনের পুরনো বাকি এখনো শোধ হয়নি", "সাধারণত ৫ দিনের মধ্যে শোধ করেন") and a **suggested credit limit**. FIFO repayment analysis, no black box. |
| 💬 One-tap WhatsApp / SMS reminder | Polite (or firm, for long-overdue) Bangla message with the amount, the shop's bKash number and a statement link. Logged so you know when you last reminded. |
| 🔗 Customer statement link | Each customer gets a private link (`/k/…`) to see their own ledger on their phone. Fewer disputes, more trust. |
| 🔊 Monthly summary that reads aloud | "মাসের হিসাব" in Bangla: credit given, collected, collection rate, comparison with the same days of last month, top debtor, tips. The **শুনুন** button reads it out (text-to-speech), useful for low-literacy users. |
| 🗣️ Natural Bangla voice | Spoken confirmations, a daily "আজকের হিসাব শুনুন" briefing and the monthly summary use natural AI voices when configured: **Google Gemini TTS** (free API key) and/or **Azure Neural TTS** (Bangladeshi bn-BD Nabanita / Pradeep), otherwise the device's Bangla voices. Users pick a voice, preview it and set the speed. |
| 📅 Best day to ask | Learns each customer's payment rhythm from their own history (e.g. "usually pays between the 1st and 7th" or "usually pays on Saturday, haat day") and shows **who it is a good day to ask today** on the dashboard, plus the next good date on the customer page. Pure statistics, explained in plain Bangla. |
| 🤖 Auto reminders | Turn on per customer (every 3/7/15/30 days). A daily cron at 10 AM checks who is due, waits for their usual pay day (max one week extra), never messages more than once in 3 days, and switches to a firmer tone after 60 days without payment. Sends by **Telegram bot (free, customer opts in from their statement link)**, **SMS from the owner's own Android phone** (Traccar SMS Gateway from Google Play, or the open-source SMS Gateway for Android app; password stored AES-GCM encrypted; costs only the SIM's SMS pack), any Bangladeshi **bulk-SMS gateway**, or **WhatsApp Cloud API**, whichever keys are set. With none, the dashboard shows a one-tap WhatsApp list. Demo shop sends are simulated, never real. |
| 📷 Import a paper khata | Photograph a page of the old handwritten ledger. Gemini (vision) transcribes names, amounts and credit/payment, each row is matched to existing customers (also across scripts), and the owner checks and edits every line against the photo before one tap adds them all. A sample page is built in for trying it. The biggest barrier to going digital is moving the old khata; this removes it. |
| 🖨️ Print / PDF & backup | Customer statements and the monthly report print cleanly or save as PDF; the whole ledger downloads as a CSV that opens in Excel / Google Sheets (Bangla-safe UTF-8, formula-injection safe). |
| 🗓️ Installment plan | For stuck dues: split the balance into 2–6 installments (weekly, every 15 days or monthly), rounded to ৳10 and always summing exactly, then send the schedule on WhatsApp in one tap. |
| 📋 Dashboard | Total receivable, today's and this month's credit vs collection, a **14-day credit vs collection chart** (with a screen-reader table), and a "who to follow up today" list sorted by risk. |
| 📶 Works offline | Installable PWA. Voice entries made without internet are kept on the phone and **synced automatically** when the network returns (idempotent, so nothing is written twice). |

### Accessibility & UX choices
- **For first-time and low-literacy users:** big “বাকি দিলাম / জমা পেলাম” buttons (pick a name, tap an amount), one-tap **undo** after saving, a **Large text** switch, a Help page that reads answers aloud, and a 3-step guide for new shops.
- **Cross-script names:** “Karim” typed in English and “করিম” spoken in Bangla are matched as the same customer (consonant-skeleton matching, see `phoneticKey` in `src/lib/parser.ts`), and adding a near-duplicate customer shows a warning.
- **Ask by voice:** “করিমের কত বাকি?”, “আজ কত আদায় হলো?”, “সবচেয়ে বেশি বাকি কার?”, “মোট বাকি কত?” are answered out loud from the ledger (`src/lib/ask.ts`). A sentence with an amount is still recorded as an entry.
- **“টাকা দিয়েছি” from the customer:** on their statement link the customer reports a bKash/Nagad/Rocket payment with its TrxID (or cash). The owner sees it on Home, checks the TrxID in their own app and taps “পেয়েছি” to add it as a payment, or “পাইনি” to reject. Nothing changes in the ledger until the owner confirms; duplicate TrxIDs are refused.
- **Red or green logo:** pick the badge colour in Settings or the 🎨 menu.
- **Bangla / English switch** (cookie-based, server-rendered, no flash) and **5 themes**: Halkhata Red, Night, Ocean Blue, Green Field and High Contrast. All pages pass axe-core WCAG A/AA in every theme and both languages. Reminder messages to customers stay in Bangla.
- Bangla-first interface, Noto Sans Bengali + Anek Bangla fonts, 17px base size, 48px touch targets.
- Risk levels use **colour + shape + text** (● নিরাপদ, ▲ সতর্ক থাকুন, ■ ঝুঁকিপূর্ণ), so they work without colour vision.
- Semantic HTML, labelled form controls, `aria-live` status messages, skip link, visible focus ring, `prefers-reduced-motion` respected.
- No browser `confirm()` dialogs: destructive actions use an inline two-step button.
- Times are shown the Bangladeshi way ("সকাল ৯:০৫"), money with Bangla digits and lakh grouping (৳১২,৩৪,৫৬৭), all computed in Asia/Dhaka time even though the server runs in UTC.
- Responsive: bottom navigation on phones, sidebar and two-column layout on laptops. Keyboard shortcut **v** opens voice entry on desktop.
- A dismissible 1-minute guided tour on the demo shop.

## Tech stack

- **Next.js 16** (App Router, Server Components, Server Actions), React 19, TypeScript, Tailwind CSS 4
- **PostgreSQL** with **Drizzle ORM** (migrations in `drizzle/`)
- Auth: phone + password (bcrypt), signed HTTP-only session cookie (`jose`)
- Voice: browser **Web Speech API** (`bn-BD`) for speech-to-text; text-to-speech via `/api/tts` using Gemini TTS (`GEMINI_API_KEY`) or Azure Neural TTS (`AZURE_SPEECH_KEY` + `AZURE_SPEECH_REGION`), with automatic fallback to the device's Bangla voice; understanding the sentence is our own rule-based Bangla NLP on our server, so it needs **no paid AI API** and ledger data is never sent to an AI provider (the browser's built-in speech service turns audio into text)
- Tests: **97 Vitest** unit tests (voice questions, payment claims, secret encryption, khata photo parsing, auto-reminder scheduling, Bangla parser and number words, English↔Bangla name matching, risk score, pay-day patterns, summary, installments, phone, reminders) run on every push by **GitHub Actions** (lint + type check + tests), plus an automated axe-core accessibility audit (0 WCAG A/AA violations on all pages, every theme, both languages)
- Hosting: Vercel + managed Postgres; nightly Vercel Cron resets the demo shop

## Architecture

```
src/
  app/
    page.tsx                 landing + one-click demo
    login/, signup/          auth pages
    app/                     logged-in app (dashboard, customers, summary, settings)
    k/[token]/               public customer statement
    actions/                 server actions (auth, ledger) – every action re-checks the session
    api/cron/reset-demo/     nightly demo reset (Bearer CRON_SECRET)
  components/                UI (voice entry, reminder actions, lists, forms)
  db/                        Drizzle schema, client, demo seed
  lib/
    bangla.ts                Bangla digits, number words, taka formatting
    parser.ts                voice/text → {name, amount, type, note} + fuzzy customer match
    risk.ts                  explainable credit-risk score
    summary.ts               monthly Bangla summary
    reminder.ts, phone.ts    WhatsApp/SMS links, BD phone normalisation
    time.ts                  Asia/Dhaka calendar helpers
tests/                       Vitest unit tests
```

Data model: `shops` → `customers` → `transactions` (credit | payment, integer taka, source manual | voice), plus `reminders`. Every query is scoped by `shop_id`.

## Run locally

```bash
cp .env.example .env.local        # set DATABASE_URL and SESSION_SECRET
npm install
npm run db:migrate                # create tables
npm run db:seed                   # demo shop: 01700000000 / demo1234
npm run dev                       # http://localhost:3000
npm test                          # unit tests
```

Voice input needs Chrome/Edge (desktop or Android). Other browsers fall back to typing, and the example buttons work everywhere.

## Deploy (Vercel)

1. Import the repo in Vercel.
2. Add a Postgres database (Vercel Marketplace → Neon) so `DATABASE_URL` is set.
3. Add env vars `SESSION_SECRET` (random 32+ chars) and `CRON_SECRET`.
4. Vercel runs `npm run vercel-build` automatically: migrations, then a fresh demo shop, then the Next.js build.

## Honest status: what is not finished

- **Voice recognition depends on the browser.** It uses Google's speech service inside Chrome/Edge; Firefox and some iPhone browsers have no Bangla speech input, so users type instead. Accuracy drops in very noisy shops.
- **The parser is rule-based.** It handles common shop phrases (tested), but unusual sentences may need correction on the confirmation card. Several entries in one sentence work when each part has its own amount.
- **Reminders open WhatsApp/SMS on the shopkeeper's phone**; they are not sent automatically by a server (no paid SMS gateway yet).
- **bKash is shown as a "Send Money" number**, not an integrated payment link (the bKash merchant API needs a business account). Customers can report a payment with its TrxID, but the owner checks the TrxID by hand in their own bKash app.
- **Offline:** voice entries are queued and synced, and pages you opened before load from cache. The manual entry form and adding/editing customers still need internet.
- No password reset flow yet, and one login per shop (no staff accounts).
