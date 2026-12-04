import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/ui";
import { SignupForm } from "./signup-form";
import { getPrefs } from "@/lib/i18n-server";
import { PrefsMenu } from "@/components/prefs";

export async function generateMetadata(): Promise<Metadata> {
  const { L } = await getPrefs();
  return { title: L("নতুন খাতা খুলুন", "Open a ledger") };
}

export default async function SignupPage() {
  const { L } = await getPrefs();
  return (
    <main id="main" className="relative mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-10">
      <div className="absolute right-4 top-4">
        <PrefsMenu />
      </div>
      <Link href="/" className="mb-6 self-center">
        <Logo />
      </Link>
      <div className="card p-6">
        <h1 className="text-2xl font-bold">{L("নতুন খাতা খুলুন", "Open a free ledger")}</h1>
        <p className="text-muted">{L("১ মিনিটেই শুরু, কোনো টাকা লাগবে না।", "Start in 1 minute, completely free.")}</p>
        <SignupForm />
      </div>
      <p className="mt-4 text-center">
        {L("আগেই খাতা আছে?", "Already have a ledger?")} <Link href="/login" className="font-semibold text-brand underline">{L("Login করুন", "Log in")}</Link>
      </p>
    </main>
  );
}
