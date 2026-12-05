import "server-only";
// Delivery channels for automatic reminders. Each one switches on only when its
// keys are set in the environment, so the app works (manual one-tap links) with none.
//   Telegram  - free; customer opts in once from their statement page.
//   SMS       - any Bangladeshi bulk-SMS gateway with a GET URL ({number}, {message}).
//   WhatsApp  - Meta WhatsApp Cloud API with an approved utility template.
import { toWhatsAppNumber } from "./phone";

export type Channel = "telegram" | "whatsapp" | "sms";
export type SendResult = { ok: true } | { ok: false; error: string };

const env = (k: string) => process.env[k]?.trim() || undefined;

export function channelsConfigured() {
  return {
    telegram: !!env("TELEGRAM_BOT_TOKEN"),
    whatsapp: !!(env("WHATSAPP_TOKEN") && env("WHATSAPP_PHONE_NUMBER_ID")),
    sms: !!env("SMS_API_URL"),
  };
}

async function call(url: string, init?: RequestInit): Promise<SendResult> {
  try {
    const res = await fetch(url, { ...init, signal: AbortSignal.timeout(10_000), cache: "no-store" });
    if (res.ok) return { ok: true };
    return { ok: false, error: `HTTP ${res.status}: ${(await res.text()).slice(0, 200)}` };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "network error" };
  }
}

// ---------- Telegram ----------
const tgUrl = (method: string) => `https://api.telegram.org/bot${env("TELEGRAM_BOT_TOKEN")}/${method}`;

export function sendTelegram(chatId: string, text: string): Promise<SendResult> {
  return call(tgUrl("sendMessage"), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
  });
}

/** Bot username for t.me links; env override, else asked from Telegram once a day. */
export async function telegramBotUsername(): Promise<string | null> {
  if (!channelsConfigured().telegram) return null;
  const fixed = env("TELEGRAM_BOT_USERNAME");
  if (fixed) return fixed.replace(/^@/, "");
  try {
    const res = await fetch(tgUrl("getMe"), { next: { revalidate: 86_400 }, signal: AbortSignal.timeout(5000) });
    const data = (await res.json()) as { ok: boolean; result?: { username?: string } };
    return data.result?.username ?? null;
  } catch {
    return null;
  }
}

export function setTelegramWebhook(url: string): Promise<SendResult> {
  return call(tgUrl("setWebhook"), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ url, secret_token: webhookSecret(), allowed_updates: ["message"] }),
  });
}

/** Secret Telegram echoes back in a header, so only Telegram can call our webhook. */
export function webhookSecret(): string {
  const base = env("TELEGRAM_WEBHOOK_SECRET") ?? env("SESSION_SECRET") ?? env("CRON_SECRET") ?? "";
  // Telegram allows A-Z a-z 0-9 _ - only.
  return base.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 64) || "konthokhata";
}

// ---------- SMS (generic gateway) ----------
export function sendSms(phone: string, text: string): Promise<SendResult> {
  const tpl = env("SMS_API_URL")!;
  const url = tpl.replace("{number}", encodeURIComponent(toWhatsAppNumber(phone))).replace("{message}", encodeURIComponent(text));
  return call(url);
}

// ---------- SMS from the owner's own Android phone ----------
// "SMS Gateway for Android" (open source, sms-gate.app). The app shows a username
// and password; the server asks the phone to send, and the phone uses its own SIM.
// Two apps are supported:
//   "Traccar SMS Gateway" (on Google Play): one token, cloud URL www.traccar.org/sms
//   "SMS Gateway for Android" (sms-gate.app, APK): username + password
export interface PhoneGateway {
  user: string; // "traccar" for the Traccar app
  pass: string; // password, or the Traccar token
}

export const TRACCAR_USER = "traccar";

export function sendPhoneSms(gw: PhoneGateway, phone: string, text: string): Promise<SendResult> {
  if (gw.user === TRACCAR_USER) {
    return call(env("TRACCAR_SMS_URL") ?? "https://www.traccar.org/sms/", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: gw.pass },
      body: JSON.stringify({ to: `+${toWhatsAppNumber(phone)}`, message: text }),
    });
  }
  const url = env("ANDROID_SMS_URL") ?? "https://api.sms-gate.app/3rdparty/v1/messages";
  return call(url, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Basic ${Buffer.from(`${gw.user}:${gw.pass}`).toString("base64")}` },
    body: JSON.stringify({ textMessage: { text }, phoneNumbers: [`+${toWhatsAppNumber(phone)}`] }),
  });
}

// ---------- WhatsApp Cloud API ----------
export interface TemplateParams {
  customerName: string;
  shopName: string;
  amount: string;
  link: string;
}

export function sendWhatsApp(phone: string, p: TemplateParams): Promise<SendResult> {
  const version = env("WHATSAPP_API_VERSION") ?? "v23.0";
  const url = `https://graph.facebook.com/${version}/${env("WHATSAPP_PHONE_NUMBER_ID")}/messages`;
  return call(url, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${env("WHATSAPP_TOKEN")}` },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: toWhatsAppNumber(phone),
      type: "template",
      template: {
        name: env("WHATSAPP_TEMPLATE") ?? "due_reminder",
        language: { code: env("WHATSAPP_TEMPLATE_LANG") ?? "bn" },
        components: [
          {
            type: "body",
            parameters: [p.customerName, p.shopName, p.amount, p.link].map((text) => ({ type: "text", text })),
          },
        ],
      },
    }),
  });
}

/** Which automatic channel would reach this customer, best first. */
export function pickChannel(c: { telegramChatId: string | null; phone: string | null }, shop?: { hasPhoneGateway: boolean }): Channel | null {
  const on = channelsConfigured();
  if (on.telegram && c.telegramChatId) return "telegram";
  if (c.phone && shop?.hasPhoneGateway) return "sms"; // free-ish: owner's own SIM
  if (on.whatsapp && c.phone) return "whatsapp";
  if (on.sms && c.phone) return "sms";
  return null;
}
