import Image from "next/image";
import { startTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { LANGUAGES } from "@/app/_settings/languages";
import type { Locale } from "@/i18n/config";
import { setUserLocale } from "@/services/locale/locale";

const LanguagesList = ({ onGoBack }: { onGoBack: () => void }) => {
  const locale = useLocale();
  const t = useTranslations("settings");

  const selectLanguage = (code: Locale) => {
    startTransition(() => setUserLocale(code));

    setTimeout(() => {
      onGoBack();
    }, 300);
  };

  return (
    <div className="flex flex-col w-full">
      <div className="pb-6">
        <div className="flex gap-2">
          <button onClick={onGoBack}>
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="text-[#333755] dark:text-[#F7F5FD]"
            >
              <path
                d="M15 6L9.6261 11.8217C9.27251 12.2048 9.27251 12.7952 9.6261 13.1783L15 19"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </button>

          <div>
            <span className="font-semibold text-lg font-inter text-[#333755] dark:text-[#ECF1F0] ">
              {t("language.change")}
            </span>
          </div>
        </div>
      </div>

      <div className="flex gap-5 flex-wrap">
        {LANGUAGES.map((language) => (
          <button
            className={`flex gap-2 w-36 border rounded-lg h-10 items-center pl-2 ${
              locale === language.code
                ? "dark:bg-[#1F2133] bg-[#EFEAFB] border-[#DED5F6] dark:border-[#333755]"
                : "dark:hover:bg-[#333755] hover:bg-[#EFEAFB] border-none"
            }`}
            key={`language-${language.code}`}
            onClick={() => selectLanguage(language.code)}
          >
            <div>
              <Image
                src={language.icon}
                alt={"language " + language.name}
                width={24}
                height={24}
                sizes="24px"
              />
            </div>

            <div>
              <span className="font-inter text-[#333755] dark:text-[#F7F5FD]">{language.name}</span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

export default LanguagesList;
