"use client";

import { useTranslations } from "next-intl";

/** Lets a server component show text that follows a language change made in the browser. */
const TranslatedText = ({ messageKey }: { messageKey: string }) => {
  const t = useTranslations();

  return <>{t(messageKey)}</>;
};

export default TranslatedText;
