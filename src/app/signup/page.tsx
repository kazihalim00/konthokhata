import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/ui";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = { title: "নতুন খাতা খুলুন" };

export default function SignupPage() {
  return (
    <main id="main" className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-10">
      <Link href="/" className="mb-6 self-center">
        <Logo />
      </Link>
      <div className="card p-6">
        <h1 className="text-2xl font-bold">নতুন খাতা খুলুন</h1>
        <p className="text-muted">১ মিনিটেই শুরু, কোনো টাকা লাগবে না।</p>
        <SignupForm />
      </div>
      <p className="mt-4 text-center">
        আগেই খাতা আছে? <Link href="/login" className="font-semibold text-brand underline">লগইন করুন</Link>
      </p>
    </main>
  );
}
