"use client";
import React from "react";
import { EmblaOptionsType } from "embla-carousel";
import HomeChainsEmblaCarousel from "@/components/carousels/embla/HomeChainsEmblaCarousel";

import etherIcon from "@/public/icons/chains/ether.svg";
import polygonIcon from "@/public/icons/chains/polygon.svg";
import bnbIcon from "@/public/icons/chains/bnb.svg";
import arbitrumIcon from "@/public/icons/chains/arbitrum.svg";
import avalancheIcon from "@/public/icons/chains/avalanche.svg";
import baseIcon from "@/public/icons/chains/base.svg";
import gnosisIcon from "@/public/icons/chains/gnosis.svg";
import optimismIcon from "@/public/icons/chains/optimism.svg";

const Chains = () => {
  const OPTIONS: EmblaOptionsType = {
    loop: true,
    dragFree: false,
    containScroll: false,
    watchDrag: false,
    align: "start",
  };
  const SLIDES = [
    {
      name: "Ethereum",
      src: etherIcon,
    },
    {
      name: "Polygon",
      src: polygonIcon,
    },
    {
      name: "BNB",
      src: bnbIcon,
    },
    {
      name: "Arbitrum",
      src: arbitrumIcon,
    },
    {
      name: "Avalanche",
      src: avalancheIcon,
    },
    {
      name: "Base",
      src: baseIcon,
    },
    {
      name: "Gnosis",
      src: gnosisIcon,
    },
    {
      name: "Optimism",
      src: optimismIcon,
    },
  ];

  return (
    <div className="h-full w-full flex relative sm:mt-0 mt-2">
      <div className="w-full h-full left-0 absolute carousel-bg-gradient lg:opacity-25 lg:z-[-99]" />
      <HomeChainsEmblaCarousel slides={SLIDES} options={OPTIONS} />
    </div>
  );
};

export default Chains;
