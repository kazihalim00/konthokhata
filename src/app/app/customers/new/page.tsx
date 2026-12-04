import type { Metadata } from "next";
import { CustomerForm } from "@/components/customer-form";
import { getPrefs } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  const { L } = await getPrefs();
  return { title: L("নতুন কাস্টমার", "New customer") };
}

export default async function NewCustomerPage() {
  const { L } = await getPrefs();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{L("নতুন কাস্টমার", "New customer")}</h1>
      <div className="card p-5">
        <CustomerForm />
      </div>
    </div>
  );
}
