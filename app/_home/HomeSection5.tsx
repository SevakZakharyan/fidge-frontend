"use client";

import "@/styles/pages/home-s5.css";
import Image from "next/image";
import { useTranslations } from "next-intl";

import Hs5FeatureCard from "@/app/_home/Hs5FeatureCard";
import useThemePostfix from "@/hooks/useThemePostfix";
import React from "react";

const HomeSection5 = () => {
  const t = useTranslations("HomeSection5");
  const themeBasedPostfix = useThemePostfix();

  return (
    <div className="hs5-container">
      <div className="font-inter font-normal text-5xl leading-[150%] dark:text-[#EFEAFB] text-[#251354]">
        <span>{t("heading.prefix")}</span>
        <span className="hs5-gradient-1">{t("heading.highlight1")}</span>
        <span>{t("heading.middle")}</span>
        <span className="hs5-gradient-2">{t("heading.highlight2")}</span>
      </div>

      <div className="lg:pt-16 pt-8 flex justify-between lg:flex-row flex-col w-full items-center gap-8">
        <Hs5FeatureCard
          title={t("features.design.title")}
          description={t("features.design.description")}
          imageUrl={`/images/hs5-feature-card${themeBasedPostfix}.svg`}
          bgImageUrl={`/images/hs5-feature-card-bg${themeBasedPostfix}.svg`}
          imgV="1"
        />

        <Hs5FeatureCard
          title={t("features.aesthetics.title")}
          description={t("features.aesthetics.description")}
          imageUrl={`/images/hs5-feature-card-2${themeBasedPostfix}.svg`}
          bgImageUrl={`/images/hs5-feature-card-2-bg${themeBasedPostfix}.svg`}
          imgV="2"
        />
      </div>

      <div className="pt-8">
        <div
          className="flex justify-between flex-col md:flex-row
                dark:bg-[#FFFFFF0D] bg-[#9D82E51A] dark:border-[#FFFFFF1A] border-[#8D6DE026] border min-h-[456px] h-auto w-full rounded-lg"
        >
          <div className="w-full py-6 px-10 lg:pt-20 lg:pb-0 lg:pl-[60px] lg:pr-0">
            <div className="pb-6">
              <span className="font-inter text-[28px] dark:text-[#EFEAFB] text-[#251354]">
                {t("intuitive.title")}
              </span>
            </div>

            <div>
              <span className="dark:text-[#999BAA] text-[#251354] text-lg leading-8">
                {t("intuitive.description")}
              </span>
            </div>
          </div>

          <div className="w-full pt-4 md:pt-0 md:flex md:justify-end">
            <div className="block dark:hidden">
              <Image
                src="/images/hs5-chains-light.svg"
                alt="Chains"
                width={440}
                height={244}
                className="md:w-auto h-full w-full"
                style={{ objectFit: "cover" }}
              />
            </div>
            <div className="hidden dark:block">
              <Image
                src="/images/hs5-chains-dark.svg"
                alt="Chains"
                width={440}
                height={244}
                className="md:w-auto h-full w-full"
                style={{ objectFit: "cover" }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HomeSection5;
