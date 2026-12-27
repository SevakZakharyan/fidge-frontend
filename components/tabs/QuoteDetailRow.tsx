import { motion } from "framer-motion";
import type { ReactNode } from "react";

import { rowVariants } from "@/shared/constants/motion-variants";

/** One line of a quote: what it is on the left, the value on the right. */
const QuoteDetailRow = ({ label, children }: { label: ReactNode; children: ReactNode }) => (
  <motion.div
    variants={rowVariants}
    className="flex justify-between items-center text-sm font-normal font-inter dark:text-[#EBEBEE] text-[#333755]"
  >
    <span className="flex items-center gap-1">{label}</span>
    <span className="flex items-center gap-1">{children}</span>
  </motion.div>
);

export default QuoteDetailRow;
