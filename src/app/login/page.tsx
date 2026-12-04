import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/ui";
import { LoginForm } from "./login-form";
import { demoLogin } from "../actions/auth";

export const metadata: Metadata = { title: "লগইন" };

export default function LoginPage() {
  return (
    <main id="main" className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-10">
      <Link href="/" className="mb-6 self-center">
        <Logo />
      </Link>
      <div className="card p-6">
        <h1 className="text-2xl font-bold">লগইন করুন</h1>
        <LoginForm />
        <div className="my-5 flex items-center gap-3 text-sm text-muted">
          <span className="h-px flex-1 bg-line" /> অথবা <span className="h-px flex-1 bg-line" />
        </div>
        <form action={demoLogin}>
          <button className="btn-outline w-full">▶ ডেমো দোকান দেখুন</button>
        </form>
      </div>
      <p className="mt-4 text-center">
        নতুন? <Link href="/signup" className="font-semibold text-brand underline">বিনামূল্যে খাতা খুলুন</Link>
      </p>
    </main>
  );
}
