"use client";

import React, { useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import useThemePostfix from "@/hooks/useThemePostfix";
import { shortenAddress } from "@/utils/shorten-address";
import { toastSuccess } from "@/utils/toast";

interface CopyableAddressProps {
  contractAddress: string;
  /** Mobile token list: copy, toast, then run (e.g. select token). */
  onMobileCopy?: () => void;
}

const CopyableAddress: React.FC<CopyableAddressProps> = ({ contractAddress, onMobileCopy }) => {
  const [copied, setCopied] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const themeBasedPostfix = useThemePostfix();
  const t = useTranslations();

  const handleCopy = (event: React.MouseEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    navigator.clipboard.writeText(contractAddress);

    if (onMobileCopy) {
      toastSuccess(t("assetsModal.addressCopied"));
      onMobileCopy();

      return;
    }

    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  if (contractAddress === "native") return null;

  return (
    <div
      className="flex items-center gap-1 cursor-pointer hover:text-white transition"
      onClick={handleCopy}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <span className="text-[#8587996b]">{shortenAddress(contractAddress)}</span>
      <span>
        {copied ? (
          <Image
            src={`/icons/common/copied${themeBasedPostfix}.svg`}
            alt="Copied"
            width={14}
            height={14}
          />
        ) : (
          isHovered && (
            <Image
              src={`/icons/common/copy${themeBasedPostfix}.svg`}
              alt="Copy"
              width={14}
              height={14}
            />
          )
        )}
      </span>
    </div>
  );
};

export default CopyableAddress;
