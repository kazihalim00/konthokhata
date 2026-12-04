import type { Metadata } from "next";
import { CustomerForm } from "@/components/customer-form";

export const metadata: Metadata = { title: "নতুন কাস্টমার" };

export default function NewCustomerPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">নতুন কাস্টমার</h1>
      <div className="card p-5">
        <CustomerForm />
      </div>
    </div>
  );
}
