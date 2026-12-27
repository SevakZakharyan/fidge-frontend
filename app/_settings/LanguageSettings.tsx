import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import { LANGUAGES } from "@/app/_settings/languages";

const LanguageSettings = ({ onSelectLanguage }: { onSelectLanguage: () => void }) => {
  const locale = useLocale();
  const t = useTranslations("settings");
  const currentLanguage = LANGUAGES.find((language) => language.code === locale) ?? LANGUAGES[0];

  return (
    <div className="w-full flex justify-between items-center">
      <div>
        <span className="setting-modal-txt">{t("language.title")}</span>
      </div>

      <div>
        <button className="select-language-settings" onClick={() => onSelectLanguage()}>
          <div className="flex items-center">
            <Image
              className="mr-1"
              src={currentLanguage.icon}
              alt={`language ${currentLanguage.name}`}
              width={24}
              height={24}
            />
            <span>{currentLanguage.name}</span>
            <span>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="stroke-[#333755] dark:stroke-[#ECF1F0]"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
              >
                <path
                  d="M10.5 8L14.2929 11.7929C14.6834 12.1834 14.6834 12.8166 14.2929 13.2071L10.5 17"
                  stroke="currentColor"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </div>
        </button>
      </div>
    </div>
  );
};

export default LanguageSettings;
