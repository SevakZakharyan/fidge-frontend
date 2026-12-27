"use client";

import "@/styles/pages/home-s4.css";
import Hs4FeatureCard from "@/app/_home/Hs4FeatureCard";
import useThemePostfix from "@/hooks/useThemePostfix";
import { useTranslations } from "next-intl";

const HomeSection4 = () => {
  const themeBasedPostfix = useThemePostfix();
  const t = useTranslations("HomeSection4");

  return (
    <div className="hs4-container">
      <div className="text-center">
        <span className="font-inter text-2xl lg:text-5xl text-[#251354] dark:text-[#EFEAFB]">
          {t("heading")}
        </span>
      </div>

      <div className="flex gap-10 items-center justify-between pt-20 flex-col lg:flex-row">
        <Hs4FeatureCard
          icon={`/icons/home/hs4-low-fees${themeBasedPostfix}.svg`}
          title={t("features.lowFees.title")}
          description={t("features.lowFees.description")}
        />

        <Hs4FeatureCard
          icon={`/icons/home/hs4-vision${themeBasedPostfix}.svg`}
          title={t("features.vision.title")}
          description={t("features.vision.description")}
        />

        <Hs4FeatureCard
          icon={`/icons/home/hs4-pioneer-benefits${themeBasedPostfix}.svg`}
          title={t("features.pioneer.title")}
          description={t("features.pioneer.description")}
        />
      </div>
    </div>
  );
};

export default HomeSection4;
