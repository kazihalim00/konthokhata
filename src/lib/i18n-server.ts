import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { isLang, isLogo, isSize, isTheme, LANG_COOKIE, LOGO_COOKIE, makeI18n, SIZE_COOKIE, THEME_COOKIE, type LogoColor, type ThemeId } from "./i18n";

/** Per-request language/theme from cookies. Default: Bangla, classic theme. */
export const getPrefs = cache(async () => {
  const jar = await cookies();
  const l = jar.get(LANG_COOKIE)?.value;
  const t = jar.get(THEME_COOKIE)?.value;
  const lang = isLang(l) ? l : "bn";
  const theme: ThemeId = isTheme(t) ? t : "classic";
  const s = jar.get(SIZE_COOKIE)?.value;
  const lg = jar.get(LOGO_COOKIE)?.value;
  // Logo colour: the owner's choice, else green for the green theme, red otherwise.
  const logo: LogoColor = isLogo(lg) ? lg : theme === "forest" ? "green" : "red";
  return { ...makeI18n(lang), theme, logo, size: isSize(s) ? s : ("normal" as const) };
});
