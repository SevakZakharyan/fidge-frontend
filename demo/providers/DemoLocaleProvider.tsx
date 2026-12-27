"use client";

import {
  NextIntlClientProvider,
  useLocale,
  useMessages,
  type AbstractIntlMessages,
} from "next-intl";
import { useEffect, useState, type ReactNode } from "react";

import { getStoredLocale, subscribeToLocale } from "@/demo/locale";

interface ActiveLocale {
  locale: string;
  messages: AbstractIntlMessages;
}

/** Applies the visitor's language in the browser, since a static build has no server to read a cookie. */
const DemoLocaleProvider = ({ children }: { children: ReactNode }) => {
  const [activeLocale, setActiveLocale] = useState<ActiveLocale>({
    locale: useLocale(),
    messages: useMessages(),
  });

  useEffect(() => {
    const applyStoredLocale = async () => {
      const locale = getStoredLocale();
      const { default: messages } = await import(`../../messages/${locale}.json`);

      if (locale !== getStoredLocale()) {
        return;
      }

      document.documentElement.lang = locale;
      setActiveLocale({ locale, messages });
    };

    void applyStoredLocale();

    return subscribeToLocale(applyStoredLocale);
  }, []);

  return (
    <NextIntlClientProvider locale={activeLocale.locale} messages={activeLocale.messages}>
      {children}
    </NextIntlClientProvider>
  );
};

export default DemoLocaleProvider;
