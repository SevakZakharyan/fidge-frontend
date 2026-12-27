"use client";
import { useCallback, useEffect, useState } from "react";
import { EmblaOptionsType } from "embla-carousel";
import useEmblaCarousel from "embla-carousel-react";

import "@/styles/components/carousel/embla/embla.css";
import Image from "next/image";

import AssetCurrentPrice from "@/components/cards/AssetCurrentPrice";
import AutoScroll from "embla-carousel-auto-scroll";
import useScreenWidth from "@/hooks/useScreenWidth";
import { MOBILE_MAX_WIDTH } from "@/shared/constants/layout";
import type { TopAsset } from "@/types/top-asset";

const OPTIONS: EmblaOptionsType = { dragFree: true, align: "start", loop: true };

const HomePriceChangesEmblaCarousel = ({ slides }: { slides: TopAsset[] }) => {
  const screenWidth = useScreenWidth();

  const [emblaRef, emblaApi] = useEmblaCarousel(
    OPTIONS,
    screenWidth <= MOBILE_MAX_WIDTH ? [AutoScroll({ playOnInit: true, speed: 0.3 })] : []
  );

  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);

  const updateButtons = useCallback(() => {
    if (!emblaApi) return;
    setCanScrollPrev(emblaApi.canScrollPrev());
    setCanScrollNext(emblaApi.canScrollNext());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    updateButtons();
    emblaApi.on("select", updateButtons);
    emblaApi.on("reInit", updateButtons);

    return () => {
      emblaApi.off("select", updateButtons);
      emblaApi.off("reInit", updateButtons);
    };
  }, [emblaApi, updateButtons]);

  useEffect(() => {
    const autoScroll = emblaApi?.plugins()?.autoScroll;
    if (autoScroll && !autoScroll.isPlaying()) autoScroll.play();
  }, [emblaApi]);

  return (
    <div className="embla embla-prices">
      <div className="embla__viewport" ref={emblaRef}>
        <div className="embla__container">
          {slides.map((asset) => (
            <div className="embla__slide" key={asset.symbol}>
              <AssetCurrentPrice assetData={asset} />
            </div>
          ))}
        </div>
      </div>
      {screenWidth > MOBILE_MAX_WIDTH && (
        <>
          <button
            className="embla__button embla__button--prev"
            onClick={() => emblaApi?.scrollPrev()}
            disabled={!canScrollPrev}
          >
            <Image src="/icons/stroke-l.svg" width={12} height={12} alt="Left arrow" />
          </button>
          <button
            className="embla__button embla__button--next"
            onClick={() => emblaApi?.scrollNext()}
            disabled={!canScrollNext}
          >
            <Image src="/icons/stroke-r.svg" width={12} height={12} alt="Right arrow" />
          </button>
        </>
      )}
    </div>
  );
};

export default HomePriceChangesEmblaCarousel;
