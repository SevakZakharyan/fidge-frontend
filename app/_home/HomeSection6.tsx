"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import Link from "next/link";

const HomeSection6 = () => {
  const t = useTranslations("HomeSection6");

  return (
    <div className="hs6-container">
      <div className="hs6-stay-c-txt">
        <span>{t("heading")}</span>
      </div>

      <div className="pt-4 pb-12">
        <span className="hs6-f-us-txt">{t("contact")}</span>
      </div>

      <div className="flex gap-10 flex-wrap justify-center">
        <Link href="https://discord.gg/7rp4yWkxaH" target="_blank" className="hs6-icon-container">
          <Image
            src="/icons/platforms/discord40.svg"
            alt="Discord Social Network"
            width={40}
            height={40}
          />
        </Link>

        <Link
          href="https://x.com/FidgeNetwork"
          target="_blank"
          className="hs6-icon-container hs6-icon-container-x"
        >
          <svg
            width="40"
            height="34"
            viewBox="0 0 40 34"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M31.0598 0.0769043H36.9574L24.0727 14.4138L39.2306 33.9231H27.3621L18.0663 22.0908L7.42979 33.9231H1.52854L15.31 18.5881L0.769043 0.0769043H12.9388L21.3414 10.8921L31.0598 0.0769043ZM28.9899 30.4864H32.2578L11.1631 3.33308H7.65621L28.9899 30.4864Z"
              fill="black"
            />
          </svg>
        </Link>

        <Link
          href="https://telegram.me/+IbeMfg44n_ZhZDdi"
          target="_blank"
          className="hs6-icon-container"
        >
          <Image
            src="/icons/platforms/telegram.svg"
            alt="Telegram Social Network"
            width={40}
            height={40}
          />
        </Link>
      </div>
    </div>
  );
};

export default HomeSection6;
