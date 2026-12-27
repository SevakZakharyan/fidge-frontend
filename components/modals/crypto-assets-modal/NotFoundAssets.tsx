import Image from "next/image";
import React from "react";
import { useTranslations } from "next-intl";

const NotFoundAssets = () => {
  const t = useTranslations("NotFoundAssets");

  return (
    <div className="flex flex-col items-center pb-10">
      <Image
        src="/icons/assets/not-found-assets.svg"
        alt="Not found assets"
        height={160}
        width={160}
      />
      <div className="text-center text-[#333755] dark:text-[#ebebee] text-lg font-medium font-inter pb-2">
        <span>{t("title")}</span>
      </div>
      <div className="text-center text-[#5c5f77] dark:text-[#adafbb] text-base font-normal font-inter">
        <span>{t("details")}</span>
      </div>
    </div>
  );
};

export default NotFoundAssets;
