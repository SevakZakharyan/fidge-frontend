import { useTranslations } from "next-intl";

export type WalletTab = "assets" | "history";

const TABS: { id: WalletTab; labelKey: string }[] = [
  { id: "assets", labelKey: "Assets" },
  { id: "history", labelKey: "History" },
];

interface WalletTabsProps {
  activeTab: WalletTab;
  onChange: (tab: WalletTab) => void;
  className: string;
}

const WalletTabs = ({ activeTab, onChange, className }: WalletTabsProps) => {
  const t = useTranslations();

  return (
    <div className={`flex gap-2 rounded-2xl border p-1.5 ${className}`}>
      {TABS.map(({ id, labelKey }) => (
        <button
          key={id}
          type="button"
          className={`flex-1 rounded-2xl px-4 py-3 font-inter text-sm font-semibold transition-all duration-200 ${
            id === activeTab
              ? "bg-gradient-to-r from-[#E8DCFF] via-[#EEE6FF] to-[#F7F2FF] text-[#4A26A9] shadow-[0_8px_24px_rgba(108,68,215,0.14)] dark:from-[rgba(149,120,226,0.34)] dark:via-[rgba(130,96,222,0.28)] dark:to-[rgba(108,68,215,0.22)] dark:text-[#F5F0FF]"
              : "text-[#5C2FD3] hover:bg-[#5C2FD312] dark:text-[#C6B2FA] dark:hover:bg-[rgba(149,120,226,0.12)]"
          }`}
          onClick={() => onChange(id)}
        >
          {t(labelKey)}
        </button>
      ))}
    </div>
  );
};

export default WalletTabs;
