import { AppThemes } from "@/enums/AppThemes";
import { useTranslations } from "next-intl";

interface ThemeSettingProps {
  /** `null` until the saved theme has been read. */
  theme: string | null;
  onChange: (newTheme: AppThemes) => void;
}

const getSunColor = (theme: string | null) => {
  if (theme === AppThemes.LIGHT) return "#F7F5FD";

  return theme === null ? "#6C44D7" : "#999BAA";
};

const ThemeSetting = ({ theme, onChange }: ThemeSettingProps) => {
  const t = useTranslations("settings");
  const getButtonClassName = (buttonTheme: AppThemes) =>
    theme === buttonTheme ? "theme-settings-item selected-theme-settings" : "theme-settings-item";

  return (
    <div className="w-full flex justify-between items-center">
      <div>
        <span className="setting-modal-txt">{t("theme.title")}</span>
      </div>

      <div className=" gap-2 h-10 p-1 bg-[#EFEAFB] dark:bg-[#1F2133] rounded-[20px] border dark:border-[#333755] border-[#DED5F6] justify-start  inline-flex items-center ">
        <button
          className={getButtonClassName(AppThemes.LIGHT)}
          onClick={() => onChange(AppThemes.LIGHT)}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 20 20"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M10 2.5V1M10 19V17.5M19 10H17.5M2.5 10H1M15.303 4.697L16.364 3.636M3.636 16.364L4.696 15.304M16.364 16.364L15.304 15.304M4.696 4.696L3.636 3.636M14 10C14 11.0609 13.5786 12.0783 12.8284 12.8284C12.0783 13.5786 11.0609 14 10 14C8.93913 14 7.92172 13.5786 7.17157 12.8284C6.42143 12.0783 6 11.0609 6 10C6 8.93913 6.42143 7.92172 7.17157 7.17157C7.92172 6.42143 8.93913 6 10 6C11.0609 6 12.0783 6.42143 12.8284 7.17157C13.5786 7.92172 14 8.93913 14 10Z"
              stroke={getSunColor(theme)}
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </button>

        <button
          className={getButtonClassName(AppThemes.SYSTEM)}
          onClick={() => onChange(AppThemes.SYSTEM)}
        >
          <span className="system-txt">{t("system")}</span>
        </button>

        <button
          className={getButtonClassName(AppThemes.DARK)}
          onClick={() => onChange(AppThemes.DARK)}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            className={`dark:fill-[#999BAA] fill-[#5C2FD3] ${theme === AppThemes.DARK ? "stroke-[#F7F5FD]" : ""}`}
            fill="none"
          >
            <path
              fillRule="evenodd"
              clipRule="evenodd"
              d="M10.5075 3.29289C10.7683 3.55374 10.8644 3.93701 10.7574 4.29005C10.5578 4.9486 10.4501 5.64811 10.4501 6.37468C10.4501 10.3375 13.6625 13.5499 17.6252 13.5499C18.3521 13.5499 19.0516 13.4425 19.7099 13.2429C20.063 13.1359 20.4462 13.232 20.7071 13.4928C20.968 13.7537 21.064 14.1369 20.957 14.49C19.8153 18.2568 16.3169 21 12.1751 21C7.10787 21 3 16.8923 3 11.8249C3 7.6831 5.74361 4.18466 9.51029 3.04299C9.86333 2.93598 10.2466 3.03204 10.5075 3.29289ZM8.47642 5.67497C6.39273 6.93098 5 9.21617 5 11.8249C5 15.7877 8.2124 19 12.1751 19C14.784 19 17.0692 17.6074 18.3252 15.5236C18.094 15.5411 17.8606 15.5499 17.6252 15.5499C12.5579 15.5499 8.45009 11.4421 8.45009 6.37468C8.45009 6.13937 8.45897 5.90602 8.47642 5.67497Z"
            />
          </svg>
        </button>
      </div>
    </div>
  );
};

export default ThemeSetting;
