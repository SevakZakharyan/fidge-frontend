import { useTranslations } from "next-intl";

import PowerIcon from "@/components/icons/PowerIcon";

const DisconnectButton = ({ onClick }: { onClick: () => void }) => {
  const t = useTranslations();

  return (
    <button
      type="button"
      className="flex w-full items-center justify-between rounded-xl border border-[#DED5F6] bg-[#F7F5FD] px-3 py-2 text-left transition-colors hover:bg-[#EEE6FC] dark:border-[#333755] dark:bg-[#17192A] dark:hover:bg-[#1E2134]"
      onClick={onClick}
    >
      <span className="font-inter text-sm text-[#333755] dark:text-[#ECF1F0]">
        {t("Disconnect")}
      </span>
      <PowerIcon className="text-[#858799] dark:text-[#5C5F77]" />
    </button>
  );
};

export default DisconnectButton;
