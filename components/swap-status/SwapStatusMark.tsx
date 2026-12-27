import Image from "next/image";

import SwapLoader from "@/components/swap-status/SwapLoader";
import type { SwapVisual } from "@/utils/swap-tracker-view";

const FINISHED_ICONS = {
  success: "/icons/common/succeeded-mark.svg",
  error: "/icons/common/error-mark.svg",
};

interface SwapStatusMarkProps {
  visual: SwapVisual;
  loaderSize: number;
}

const SwapStatusMark = ({ visual, loaderSize }: SwapStatusMarkProps) =>
  visual === "pending" ? (
    <SwapLoader size={loaderSize} />
  ) : (
    <Image src={FINISHED_ICONS[visual]} alt="" width={22} height={22} className="ssi-icon__mark" />
  );

export default SwapStatusMark;
