import { motion } from "framer-motion";
import type { ReactNode } from "react";

interface WalletListEmptyProps {
  title: string;
  description: string;
  /** Contents of a 24 × 24 icon. */
  icon: ReactNode;
}

const WalletListEmpty = ({ title, description, icon }: WalletListEmptyProps) => (
  <div className="flex h-full min-h-[220px] items-center justify-center p-2">
    <motion.div
      className="w-full rounded-2xl border border-[#DED5F6] bg-gradient-to-b from-[#FCF9FF] to-[#F4ECFF] px-5 py-6 text-center dark:border-[#333755] dark:from-[#1A1D2E] dark:to-[#151829]"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
    >
      <div className="mb-3 flex justify-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E7E0F8] dark:bg-[#24273B]">
          <svg
            width="28"
            height="28"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            className="text-[#A58DE7] dark:text-[#5C5F77]"
            aria-hidden
          >
            {icon}
          </svg>
        </div>
      </div>

      <p className="text-sm font-inter font-semibold text-[#333755] dark:text-[#ECF1F0]">{title}</p>
      <p className="mt-1 text-xs font-inter text-[#707388] dark:text-[#8E90A8]">{description}</p>
    </motion.div>
  </div>
);

export default WalletListEmpty;
