export type Locale = (typeof locales)[number];

export const locales = ["en", "es", "fr", "de", "ru", "uk", "ar", "zh"] as const;
export const defaultLocale: Locale = "en";
