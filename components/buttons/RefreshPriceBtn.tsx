import { useTranslations } from "next-intl";

const RefreshPriceBtn = ({ onClick }: { onClick: () => void }) => {
  const t = useTranslations();

  return (
    <button className="sw-refresh-price-btn" onClick={onClick}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
        <path d="M21 3v5h-5" />
      </svg>
      {t("refreshPrice")}
    </button>
  );
};

export default RefreshPriceBtn;
