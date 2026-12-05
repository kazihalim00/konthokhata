"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { isLang, isSize, isTheme, LANG_COOKIE, SIZE_COOKIE, THEME_COOKIE } from "@/lib/i18n";

const OPTS = { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" as const, httpOnly: false };

export async function setLanguage(lang: string) {
  if (!isLang(lang)) return;
  (await cookies()).set(LANG_COOKIE, lang, OPTS);
  revalidatePath("/", "layout");
}

export async function setTextSize(size: string) {
  if (!isSize(size)) return;
  (await cookies()).set(SIZE_COOKIE, size, OPTS);
}

export async function setTheme(theme: string) {
  if (!isTheme(theme)) return;
  (await cookies()).set(THEME_COOKIE, theme, OPTS);
}
