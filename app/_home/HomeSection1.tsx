"use client";

import Hs1VerticalLines from "@/app/_home/Hs1VerticalLines";
import LaunchAppBtn from "@/components/buttons/LaunchAppBtn";
import MobileOrbitAssets from "@/app/_home/MobileOrbitAssets";
import QuickSwapWidget from "@/components/quick-swap/QuickSwapWidget";
import { useTranslations } from "next-intl";

const HomeSection1 = () => {
  const t = useTranslations("HomeSection1");

  return (
    <>
      <Hs1VerticalLines />
      <div className="hs1-gradient lg:w-[462px] w-auto"></div>

      <div className="hs1-hero-wrap pt-8 lg:pt-20">
        <div className="hs1-centered">
          <h1 className="hs1-heading">
            <span className="lg:hidden block hs1-gradient-txt text-4xl pr-2.5 leading-[40px]">
              {t("hero.title.part1")} {t("hero.title.part2")}
            </span>
            <span className="lg:block hidden">
              <span className="hs1-gradient-txt text-[56px] leading-[64px]">
                {t("hero.title.part1")}
              </span>
              <span className="block" />
              <span className="hs1-gradient-txt text-[56px] leading-[64px]">
                {t("hero.title.part2")}
              </span>
            </span>
          </h1>

          <p className="hs1-description text-lg lg:text-2xl">
            {t("hero.description.part1")} {t("hero.description.part2")}
          </p>

          <div className="hs1-widget">
            <QuickSwapWidget />
          </div>

          <div className="hs1-secondary-cta">
            <LaunchAppBtn withIcon={true} />
          </div>
        </div>
      </div>

      <MobileOrbitAssets />
    </>
  );
};

export default HomeSection1;
