import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/ui";
import { LoginForm } from "./login-form";
import { demoLogin } from "../actions/auth";
import { getPrefs } from "@/lib/i18n-server";
import { PrefsMenu } from "@/components/prefs";

export async function generateMetadata(): Promise<Metadata> {
  const { L } = await getPrefs();
  return { title: L("Login", "Login") };
}

export default async function LoginPage() {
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
        <h1 className="text-2xl font-bold">{L("Login করুন", "Log in")}</h1>
        <LoginForm />
        <div className="my-5 flex items-center gap-3 text-sm text-muted">
          <span className="h-px flex-1 bg-line" /> {L("অথবা", "or")} <span className="h-px flex-1 bg-line" />
        </div>
        <form action={demoLogin}>
          <button className="btn-outline w-full">{L("▶ Demo দোকান দেখুন", "▶ Try the demo shop")}</button>
        </form>
      </div>
      <p className="mt-4 text-center">
        {L("নতুন?", "New here?")} <Link href="/signup" className="font-semibold text-brand underline">{L("বিনামূল্যে খাতা খুলুন", "Open a free ledger")}</Link>
      </p>
    </main>
  );
}
