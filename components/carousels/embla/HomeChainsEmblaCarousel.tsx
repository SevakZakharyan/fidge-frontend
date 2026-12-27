"use client";
import React, { useCallback, useEffect, useState } from "react";
import { EmblaOptionsType } from "embla-carousel";
import useEmblaCarousel from "embla-carousel-react";
import AutoScroll from "embla-carousel-auto-scroll";
import "@/styles/components/carousel/embla/embla.css";
import "@/styles/components/carousel/embla/home-chains-embla.css";
import Image from "next/image";

type SlideType = {
  src: string;
  name: string;
};

type PropType = {
  slides: SlideType[];
  options?: EmblaOptionsType;
};

const HomeChainsEmblaCarousel: React.FC<PropType> = ({ slides, options }) => {
  const [emblaRef, emblaApi] = useEmblaCarousel(options, [
    AutoScroll({ playOnInit: true, speed: 0.4 }),
  ]);

  const [slideOpacities, setSlideOpacities] = useState<{ [key: number]: number }>({});

  const startAutoplay = useCallback(() => {
    const autoScroll = emblaApi?.plugins()?.autoScroll;
    if (autoScroll && !autoScroll.isPlaying()) autoScroll.play();
  }, [emblaApi]);

  // Calculate slide opacities based on their position
  const calculateOpacities = useCallback(() => {
    if (!emblaApi) return;

    const viewport = emblaApi.rootNode();
    const viewportWidth = viewport.getBoundingClientRect().width;
    const viewportLeft = viewport.getBoundingClientRect().left;
    const viewportRight = viewportLeft + viewportWidth;

    // Adjusted edge boundaries - 25% from each side for visibility
    // The additional 5% buffer ensures items disappear before reaching the border
    const leftEdgeX = viewportLeft + viewportWidth * 0.25; // Smaller value to start fading earlier
    const rightEdgeX = viewportRight - viewportWidth * 0.25; // Smaller value to start fading earlier

    // Define border boundaries (where opacity should be 0)
    const leftBorderX = viewportLeft + viewportWidth * 0.05; // 5% from left border
    const rightBorderX = viewportRight - viewportWidth * 0.05; // 5% from right border

    const newOpacities: { [key: number]: number } = {};

    emblaApi.slideNodes().forEach((slide, index) => {
      const slideRect = slide.getBoundingClientRect();
      const slideLeft = slideRect.left;
      const slideRight = slideRect.right;
      const slideCenter = slideLeft + slideRect.width / 2;

      let opacity = 1;

      // Left side fade - items approaching left border
      if (slideCenter < leftEdgeX) {
        if (slideRight < leftBorderX) {
          // Slide is completely in the "hidden zone"
          opacity = 0;
        } else {
          // Calculate opacity based on distance from left border
          const fadeZoneWidth = leftEdgeX - leftBorderX;
          const distanceFromBorder = slideCenter - leftBorderX;
          opacity = Math.max(0, Math.min(1, distanceFromBorder / fadeZoneWidth));
        }
      }
      // Right side fade - items approaching right border
      else if (slideCenter > rightEdgeX) {
        if (slideLeft > rightBorderX) {
          // Slide is completely in the "hidden zone"
          opacity = 0;
        } else {
          // Calculate opacity based on distance from right border
          const fadeZoneWidth = rightBorderX - rightEdgeX;
          const distanceFromBorder = rightBorderX - slideCenter;
          opacity = Math.max(0, Math.min(1, distanceFromBorder / fadeZoneWidth));
        }
      }

      newOpacities[index] = opacity;
    });

    setSlideOpacities(newOpacities);
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;

    emblaApi.on("scroll", calculateOpacities);
    emblaApi.on("reInit", calculateOpacities);
    emblaApi.on("resize", calculateOpacities);

    calculateOpacities();
    startAutoplay();

    return () => {
      emblaApi.off("scroll", calculateOpacities);
      emblaApi.off("reInit", calculateOpacities);
      emblaApi.off("resize", calculateOpacities);
    };
  }, [emblaApi, startAutoplay, calculateOpacities]);

  return (
    <div className="embla embla-chains">
      <div className="embla__viewport" ref={emblaRef}>
        <div className="embla__container">
          {slides.map((slide, index) => (
            <div
              className="embla__slide embla__slide_home"
              key={index}
              style={{
                opacity: slideOpacities[index] !== undefined ? slideOpacities[index] : 1,
              }}
            >
              <Image
                src={slide.src}
                alt={slide.name}
                width={85}
                height={85}
                className="w-[64px] h-[64px] sm:w-[85px] sm:h-[85px]"
              />
              <span className="chain-name">{slide.name}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default HomeChainsEmblaCarousel;
