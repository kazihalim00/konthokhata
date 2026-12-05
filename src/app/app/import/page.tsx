import type { Metadata } from "next";
import { requireShop } from "@/lib/dal";
import { listCustomerNames } from "@/lib/queries";
import { getPrefs } from "@/lib/i18n-server";
import { KhataImport } from "@/components/khata-import";

export async function generateMetadata(): Promise<Metadata> {
  const { L } = await getPrefs();
  return { title: L("খাতার ছবি থেকে তুলুন", "Import from a khata photo") };
}

export default async function ImportPage() {
  const shop = await requireShop();
  const { L } = await getPrefs();
  const customers = await listCustomerNames(shop.id);
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold">{L("📷 পুরনো খাতার ছবি থেকে তুলুন", "📷 Import from your paper khata")}</h1>
        <p className="mt-1 text-muted">
          {L(
            "কাগজের খাতার একটা পাতার ছবি তুলুন। AI হাতের লেখা পড়ে নাম আর টাকা বের করবে। আপনি দেখে ঠিক করে নেবেন, তারপর এক চাপে সব খাতায় উঠে যাবে।",
            "Take a photo of a page of your paper ledger. AI reads the handwriting into names and amounts. You check and fix them, then add everything in one tap.",
          )}
        </p>
      </div>
      <KhataImport customers={customers} aiReady={!!process.env.GEMINI_API_KEY} />
    </div>
  );
}
