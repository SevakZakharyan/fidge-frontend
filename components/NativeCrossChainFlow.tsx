"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useMemo } from "react";
import { useTranslations } from "next-intl";

import ImageWithSkeleton from "@/components/images/ImageWithSkeleton";
import { useAppSelector } from "@/redux/hooks";
import { buildNativeCrossChainFlow, CrossChainFlowNode } from "@/utils/native-crosschain-flow";

/** A single token node: logo (with optional chain badge) + symbol, with a staggered pulse. */
const FlowNode = ({ node, index }: { node: CrossChainFlowNode; index: number }) => (
  <motion.div
    className="ncf-node"
    initial={{ opacity: 0, scale: 0.8, y: 6 }}
    animate={{ opacity: 1, scale: 1, y: 0 }}
    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1], delay: index * 0.12 }}
  >
    <div className="ncf-node__logo-wrap" style={{ animationDelay: `${index * 0.4}s` }}>
      <ImageWithSkeleton
        src={node.logoUrl}
        alt={node.symbol}
        width={36}
        height={36}
        className="rounded-full"
      />
      {node.chainLogoUrl && (
        <span className="ncf-node__chain">
          <ImageWithSkeleton
            src={node.chainLogoUrl}
            alt=""
            width={15}
            height={15}
            className="rounded-full"
          />
        </span>
      )}
    </div>
    <span className="ncf-node__symbol">{node.symbol.toUpperCase()}</span>
  </motion.div>
);

/** Animated connector: a gradient rail with a shimmer + a travelling dot. */
const FlowArrow = ({ index }: { index: number }) => (
  <motion.div
    className="ncf-arrow"
    initial={{ opacity: 0, scaleX: 0.4 }}
    animate={{ opacity: 1, scaleX: 1 }}
    transition={{ duration: 0.4, ease: "easeOut", delay: 0.14 + index * 0.12 }}
  >
    <span className="ncf-arrow__rail" />
    <span className="ncf-arrow__dot" style={{ animationDelay: `${index * 0.6}s` }} />
    <span className="ncf-arrow__head" />
  </motion.div>
);

/** Shows the steps of selling a native token across chains, and nothing for any other swap. */
const NativeCrossChainFlow = () => {
  const swapFrom = useAppSelector((state) => state.tradeAssets.swapFrom);
  const swapTo = useAppSelector((state) => state.tradeAssets.swapTo);
  const chains = useAppSelector((state) => state.chains.chains);
  const t = useTranslations();

  const flow = useMemo(() => {
    const chainByChainId = (chainId: number | null | undefined) =>
      chainId == null ? undefined : Object.values(chains).find((c) => c.chainId === chainId);

    return buildNativeCrossChainFlow({
      swapFrom,
      swapTo,
      chainLogoByChainId: (id) => chainByChainId(id)?.logoUrl ?? null,
      chainNameByChainId: (id) => chainByChainId(id)?.name ?? null,
    });
  }, [swapFrom, swapTo, chains]);

  return (
    <AnimatePresence>
      {flow && (
        <motion.div
          className="ncf-root"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 6 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
          role="img"
          aria-label={`${flow.source.symbol} → ${flow.wrapped.symbol} → ${flow.destination.symbol}`}
        >
          <span className="ncf-caption cc-rainbow-text font-inter text-sm font-semibold leading-none whitespace-nowrap select-none">
            {t("nativeFlow.caption")}
          </span>

          <div className="ncf-flow">
            <FlowNode node={flow.source} index={0} />
            <FlowArrow index={0} />
            <FlowNode node={flow.wrapped} index={1} />
            <FlowArrow index={1} />
            <FlowNode node={flow.destination} index={2} />
          </div>

          <span className="ncf-summary">
            {flow.destinationChainName
              ? t("nativeFlow.route", {
                  from: flow.source.symbol.toUpperCase(),
                  wrapped: flow.wrapped.symbol.toUpperCase(),
                  to: flow.destination.symbol.toUpperCase(),
                  chain: flow.destinationChainName,
                })
              : `${flow.source.symbol.toUpperCase()} → ${flow.wrapped.symbol.toUpperCase()} → ${flow.destination.symbol.toUpperCase()}`}
          </span>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default NativeCrossChainFlow;
