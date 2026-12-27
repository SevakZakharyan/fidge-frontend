"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useAppSelector } from "@/redux/hooks";
import { useTranslations } from "next-intl";

const CrossChainBadge = () => {
  const swapFrom = useAppSelector((state) => state.tradeAssets.swapFrom);
  const swapTo = useAppSelector((state) => state.tradeAssets.swapTo);
  const t = useTranslations();

  const isCrossChain = Boolean(
    swapFrom.chainId && swapTo.chainId && swapFrom.chainId !== swapTo.chainId
  );

  return (
    <AnimatePresence>
      {isCrossChain && (
        <motion.div
          initial={{ opacity: 0, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -8 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className="cc-badge-root relative flex items-center ml-1.5 shrink-0 cursor-pointer"
        >
          <span className="cc-rainbow-text font-inter text-sm font-semibold leading-none whitespace-nowrap select-none">
            {t("crossChainLabel")}
          </span>

          <div className="cc-tooltip">{t("crossChainTooltip")}</div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default CrossChainBadge;
