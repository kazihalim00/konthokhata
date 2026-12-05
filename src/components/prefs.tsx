"use client";

import { createContext, useContext, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { makeI18n, THEMES, type I18n, type Lang, type LogoColor, type TextSize, type ThemeId } from "@/lib/i18n";
import { setLanguage, setLogoColor, setTextSize, setTheme as saveTheme } from "@/app/actions/prefs";

type Prefs = I18n & { theme: ThemeId; changeTheme: (t: ThemeId) => void; size: TextSize; changeSize: (s: TextSize) => void; logo: LogoColor; changeLogo: (c: LogoColor) => void };
const Ctx = createContext<Prefs>({ ...makeI18n("bn"), theme: "classic", changeTheme: () => {}, size: "normal", changeSize: () => {}, logo: "red", changeLogo: () => {} });

export function PrefsProvider({ lang, theme: initialTheme, size: initialSize, logo: initialLogo = "red", children }: { lang: Lang; theme: ThemeId; size: TextSize; logo?: LogoColor; children: React.ReactNode }) {
  const [theme, setThemeState] = useState(initialTheme);
  const [logo, setLogoState] = useState(initialLogo);
  const [size, setSizeState] = useState(initialSize);
  const value = useMemo<Prefs>(
    () => ({
      ...makeI18n(lang),
      theme,
      changeTheme: (t) => {
        setThemeState(t);
        document.documentElement.dataset.theme = t;
        void saveTheme(t);
      },
      size,
      changeSize: (s) => {
        setSizeState(s);
        document.documentElement.dataset.size = s;
        void setTextSize(s);
      },
      logo,
      changeLogo: (c) => {
        setLogoState(c);
        document.documentElement.dataset.logo = c;
        void setLogoColor(c);
      },
    }),
    [lang, theme, size, logo],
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

/** Red or green KonthoKhata badge. */
export function LogoPicker() {
  const { logo, changeLogo, L } = useI18n();
  const options: { id: LogoColor; bn: string; en: string; src: string }[] = [
    { id: "red", bn: "লাল লোগো", en: "Red logo", src: "/logo-badge.svg" },
    { id: "green", bn: "সবুজ লোগো", en: "Green logo", src: "/logo-badge-green.svg" },
  ];
  return (
    <fieldset className="mt-3">
      <legend className="label">{L("লোগোর রং", "Logo colour")}</legend>
      <div className="mt-1 grid grid-cols-2 gap-2">
        {options.map((o) => (
          <label key={o.id} className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border-2 bg-surface p-2 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-blue-600 ${logo === o.id ? "border-brand" : "border-line"}`}>
            <input type="radio" name="logo-color" value={o.id} checked={logo === o.id} onChange={() => changeLogo(o.id)} className="sr-only" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={o.src} alt="" width={28} height={28} className="size-7" />
            <span className="text-sm font-medium">{L(o.bn, o.en)}</span>
            {logo === o.id && <span aria-hidden className="ml-auto text-brand">✓</span>}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** "বড় লেখা" switch for people who find the text small. */
export function TextSizeToggle() {
  const { size, changeSize, L } = useI18n();
  const large = size === "large";
  return (
    <button
      type="button"
      role="switch"
      aria-checked={large}
      onClick={() => changeSize(large ? "normal" : "large")}
      className="flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border border-line bg-surface px-4 text-left"
    >
      <span>
        <span className="block font-medium">{L("🔍 বড় লেখা", "🔍 Large text")}</span>
        <span className="block text-sm text-muted">{L("চোখে কম দেখলে চালু করুন", "Turn on if the text is hard to read")}</span>
      </span>
      <span aria-hidden className={`relative h-7 w-12 shrink-0 rounded-full transition ${large ? "bg-brand" : "bg-stone-300"}`}>
        <span className={`absolute top-1 size-5 rounded-full bg-white shadow transition-all ${large ? "left-6" : "left-1"}`} />
      </span>
    </button>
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
          <LogoPicker />
        </div>
      </details>
    </div>
  );
}
