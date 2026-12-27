import Image from "next/image";
import { useTranslations } from "next-intl";
import { useState } from "react";

import AssetsModal from "@/app/[transactionType]/partials/AssetsModal";
import ImageWithSkeleton from "@/components/images/ImageWithSkeleton";
import type Asset from "@/types/asset";
import { formatNumber } from "@/utils/number-format";

interface SendTokenFieldProps {
  asset: Asset | null;
  balance: string;
  onSelect: (asset: Asset) => void;
}

const SendTokenField = ({ asset, balance, onSelect }: SendTokenFieldProps) => {
  const t = useTranslations();
  const [isPickerOpen, setIsPickerOpen] = useState(false);

  const selectAsset = (selectedAsset: Asset) => {
    onSelect(selectedAsset);
    setIsPickerOpen(false);
  };

  return (
    <div className="w-full sel-token-btn-s">
      <button
        type="button"
        className={`flex w-full rounded-full px-2.5${asset ? "" : " dark:bg-[#F7F5FD0A] bg-[#DED5F6]"}`}
        onClick={() => setIsPickerOpen(!isPickerOpen)}
      >
        <div className="icon">
          {asset ? (
            <ImageWithSkeleton src={asset.logoSrc} alt={asset.symbol} width={40} height={40} />
          ) : (
            <Image src="/icons/common/select-token-dark.svg" width={40} height={40} alt="" />
          )}
        </div>

        <div className="flex items-center justify-between w-full">
          <div className="pl-2 text-left font-inter font-medium">
            <div className="text-[#333755] dark:text-[#f7f5fd] text-base">
              {asset ? asset.symbol.toUpperCase() : t("select.token")}
            </div>
            {asset && (
              <div className="text-xs dark:text-[#858799] text-[#707388]">
                {t("balance")}: {formatNumber(balance)}
              </div>
            )}
          </div>

          <svg aria-hidden width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path
              fillRule="evenodd"
              clipRule="evenodd"
              d="M8.95552 7.07411C9.3466 6.68415 9.97976 6.68505 10.3697 7.07613L15.0631 11.7828C15.4523 12.1731 15.4523 12.8047 15.0631 13.195L10.3697 17.9017C9.97976 18.2928 9.3466 18.2937 8.95552 17.9037C8.56444 17.5137 8.56354 16.8806 8.95351 16.4895L12.9427 12.4889L8.95351 8.48833C8.56354 8.09725 8.56444 7.46408 8.95552 7.07411Z"
              fill="#858799"
            />
          </svg>
        </div>
      </button>

      {isPickerOpen && (
        <div className="absolute z-10 left-[0] top-[-10px]">
          <AssetsModal selectAsset={selectAsset} closeModalEvent={() => setIsPickerOpen(false)} />
        </div>
      )}
    </div>
  );
};

export default SendTokenField;
