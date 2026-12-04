import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { isLang, isTheme, LANG_COOKIE, makeI18n, THEME_COOKIE, type ThemeId } from "./i18n";

/** Per-request language/theme from cookies. Default: Bangla, classic theme. */
export const getPrefs = cache(async () => {
  const jar = await cookies();
  const l = jar.get(LANG_COOKIE)?.value;
  const t = jar.get(THEME_COOKIE)?.value;
  const lang = isLang(l) ? l : "bn";
  const theme: ThemeId = isTheme(t) ? t : "classic";
  return { ...makeI18n(lang), theme };
});
