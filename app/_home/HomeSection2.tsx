"use client";

import Chains from "@/components/carousels/Chains";
import { useTranslations } from "next-intl";

const HomeSection2 = () => {
  const t = useTranslations("HomeSection2");

  return (
    <>
      <div className="horizontal-dashes z-50 lg:z-0"></div>
      <div className="hs2-gradient"></div>
      <div className="grid grid-cols-12 lg:gap-4 items-center justify-start">
        <div className="col-span-12 lg:col-span-4  z-10 lg:z-0 pt-4">
          <div className="lg:text-left text-center">
            <span className="font-inter font-normal text-[32px] leading-[44px] dark:text-[#EFEAFB] text-[#251354]">
              {t("optimization.prefix")}{" "}
              <span className="l-gradient-txt">{t("optimization.highlight")}</span>{" "}
              {t("optimization.middle")} <span className="dexes-txt">{t("optimization.dex")}</span>
              {t("optimization.suffix")}
            </span>
          </div>
        </div>

        <div className="col-span-12 lg:col-span-8">
          <div className="h-[270px]">
            <Chains />
          </div>
        </div>
      </div>
      <div className="horizontal-dashes"></div>
    </>
  );
};

export default HomeSection2;
