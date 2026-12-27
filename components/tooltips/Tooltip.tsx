import React from "react";
import * as RadixTooltip from "@radix-ui/react-tooltip";
import Image from "next/image";

const Tooltip = ({
  children,
  trigger,
}: {
  children: React.ReactNode;
  trigger?: React.ReactNode;
}) => {
  return (
    <RadixTooltip.Provider delayDuration={350}>
      <RadixTooltip.Root>
        <RadixTooltip.Trigger asChild>
          {trigger ?? (
            <Image src="/icons/common/tooltip-dark.svg" alt="Tooltip icon" height={24} width={24} />
          )}
        </RadixTooltip.Trigger>
        <RadixTooltip.Portal>
          <RadixTooltip.Content
            className="z-[1000] will-change-[transform,opacity] data-[state=delayed-open]:data-[side=bottom]:animate-slideUpAndFade data-[state=delayed-open]:data-[side=left]:animate-slideRightAndFade data-[state=delayed-open]:data-[side=right]:animate-slideLeftAndFade data-[state=delayed-open]:data-[side=top]:animate-slideDownAndFade"
            sideOffset={5}
          >
            {children}
            <RadixTooltip.Arrow className="dark:fill-[#1a1c2b] fill-[#f7f5fd]" />
          </RadixTooltip.Content>
        </RadixTooltip.Portal>
      </RadixTooltip.Root>
    </RadixTooltip.Provider>
  );
};

export default Tooltip;
