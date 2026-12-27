import { AppThemes } from "@/enums/AppThemes";

const THEME_STORAGE_KEY = "theme";

const isDarkTheme = (theme: string): boolean =>
  theme === AppThemes.DARK ||
  (theme === AppThemes.SYSTEM && window.matchMedia("(prefers-color-scheme: dark)").matches);

export const getAppTheme = (): string => localStorage.getItem(THEME_STORAGE_KEY) ?? AppThemes.DARK;

export const getAppThemeHtmlClassName = (): AppThemes.DARK | "" =>
  isDarkTheme(getAppTheme()) ? AppThemes.DARK : "";

export const setAppTheme = (theme: AppThemes): void => {
  localStorage.setItem(THEME_STORAGE_KEY, theme);
  window.dispatchEvent(new CustomEvent("themeChange"));
  document.documentElement.classList.toggle("dark", isDarkTheme(theme));
};
