import { useTranslations } from "next-intl";

interface AutoWrapNoticeProps {
  wrappedSymbol: string;
  onUndo: () => void;
  onDismiss: () => void;
}

const AutoWrapNotice = ({ wrappedSymbol, onUndo, onDismiss }: AutoWrapNoticeProps) => {
  const t = useTranslations();

  return (
    <div className="sw-autowrap-notice" role="status">
      <svg
        className="sw-autowrap-notice__icon"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <circle cx="12" cy="12" r="10" />
        <path d="M12 16v-4M12 8h.01" />
      </svg>
      <span className="sw-autowrap-notice__text">
        {t("autoWrapNotice", { symbol: wrappedSymbol })}
      </span>
      <button type="button" className="sw-autowrap-notice__undo" onClick={onUndo}>
        {t("autoWrapUndo")}
      </button>
      <button
        type="button"
        className="sw-autowrap-notice__dismiss"
        onClick={onDismiss}
        aria-label={t("autoWrapDismiss")}
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 16 16"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden
        >
          <path
            d="M12 4L4 12M4 4L12 12"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      </button>
    </div>
  );
};

export default AutoWrapNotice;
