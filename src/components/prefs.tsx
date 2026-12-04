"use client";

import { createContext, useContext, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { makeI18n, THEMES, type I18n, type Lang, type ThemeId } from "@/lib/i18n";
import { setLanguage, setTheme as saveTheme } from "@/app/actions/prefs";

type Prefs = I18n & { theme: ThemeId; changeTheme: (t: ThemeId) => void };
const Ctx = createContext<Prefs>({ ...makeI18n("bn"), theme: "classic", changeTheme: () => {} });

export function PrefsProvider({ lang, theme: initialTheme, children }: { lang: Lang; theme: ThemeId; children: React.ReactNode }) {
  const [theme, setThemeState] = useState(initialTheme);
  const value = useMemo<Prefs>(
    () => ({
      ...makeI18n(lang),
      theme,
      changeTheme: (t) => {
        setThemeState(t);
        document.documentElement.dataset.theme = t;
        void saveTheme(t);
      },
    }),
    [lang, theme],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useI18n = () => useContext(Ctx);

/** Compact "বাংলা | English" switch. */
export function LangToggle({ className = "" }: { className?: string }) {
  const { lang } = useI18n();
  const router = useRouter();
  const [pending, start] = useTransition();
  const next: Lang = lang === "bn" ? "en" : "bn";
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        start(async () => {
          await setLanguage(next);
          document.documentElement.lang = next;
          router.refresh();
        })
      }
      className={`inline-flex min-h-10 items-center gap-1 rounded-xl border border-line bg-surface px-3 text-sm font-semibold text-ink hover:bg-stone-100 disabled:opacity-60 ${className}`}
      aria-label={lang === "bn" ? "Switch to English" : "বাংলায় দেখুন"}
      lang={next}
    >
      <span aria-hidden>🌐</span>
      <span className="hidden sm:inline">{next === "en" ? "English" : "বাংলা"}</span>
      <span className="sm:hidden">{next === "en" ? "EN" : "বাং"}</span>
    </button>
  );
}

/** Theme swatches (radio group). `compact` = single column for menus. */
export function ThemePicker({ compact = false }: { compact?: boolean }) {
  const { theme, changeTheme, L } = useI18n();
  return (
    <fieldset>
      <legend className="label">{L("থিম বেছে নিন", "Choose a theme")}</legend>
      <div className={compact ? "mt-1 grid gap-2" : "mt-1 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5"}>
        {THEMES.map((t) => {
          const active = theme === t.id;
          return (
            <label
              key={t.id}
              title={L(t.bn, t.en)}
              className={`flex cursor-pointer items-center gap-2 rounded-xl border-2 bg-surface p-2 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-blue-600 ${active ? "border-brand" : "border-line"} min-h-11`}
            >
              <input type="radio" name={compact ? "theme-compact" : "theme"} value={t.id} checked={active} onChange={() => changeTheme(t.id)} className="sr-only" />
              <span aria-hidden className="flex shrink-0 overflow-hidden rounded-full ring-1 ring-black/10">
                {t.colors.map((c) => (
                  <span key={c} className="h-6 w-3" style={{ background: c }} />
                ))}
              </span>
              <span className="text-sm font-medium">{L(t.bn, t.en)}</span>
              {active && <span aria-hidden className="ml-auto text-brand">✓</span>}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Small dropdown for headers: language + theme. */
export function PrefsMenu() {
  const { L } = useI18n();
  return (
    <div className="flex items-center gap-2">
      <LangToggle />
      <details className="relative">
        <summary className="grid size-10 cursor-pointer list-none place-items-center rounded-xl border border-line bg-surface text-lg hover:bg-stone-100 [&::-webkit-details-marker]:hidden" aria-label={L("থিম বদলান", "Change theme")}>
          <span aria-hidden>🎨</span>
        </summary>
        <div className="absolute right-0 z-50 mt-2 w-64 rounded-2xl border border-line bg-surface p-3 shadow-xl">
          <ThemePicker compact />
        </div>
      </details>
    </div>
  );
}
