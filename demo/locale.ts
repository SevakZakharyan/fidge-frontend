import { defaultLocale, locales, type Locale } from "@/i18n/config";

const LOCALE_STORAGE_KEY = "APP_LOCALE";
const listeners = new Set<() => void>();

/** Demo replacement for the cookie-based server actions: static pages are always built in English. */
export async function getUserLocale(): Promise<Locale> {
  return defaultLocale;
}

export async function setUserLocale(locale: Locale): Promise<void> {
  localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  listeners.forEach((listener) => listener());
}

export const getStoredLocale = (): Locale => {
  const storedLocale = localStorage.getItem(LOCALE_STORAGE_KEY);

  return locales.find((locale) => locale === storedLocale) ?? defaultLocale;
};

export const subscribeToLocale = (listener: () => void): (() => void) => {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
};
