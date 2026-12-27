"use client";

import { Chain } from "@/shared";
import Image from "next/image";
import { useCallback, useMemo, useRef, useState } from "react";

import useOutsideClick from "@/hooks/useOutsideClick";
import { useAppSelector } from "@/redux/hooks";
import { useTranslations } from "next-intl";

interface AssetsModalChainSwitcherProps {
  /** Currently-selected network filter (LOCAL to this picker instance, not the global tradeChain). */
  selectedChainLocalId: string;
  /** Called when the user picks a network — updates the picker's own local filter. */

  onSelectChain: (chainLocalId: string) => void;
  /** Chains to keep VISIBLE but greyed & unclickable (e.g. Solana/TON as a destination when src is EVM). */

  isChainDisabled?: (chainId?: number | null) => boolean;
}

/**
 * Compact network switcher for the token modal. Its filter is LOCAL per picker instance (passed in +
 * lifted via onSelectChain), so the source and destination pickers never clobber each other's network.
 */
const AssetsModalChainSwitcher = ({
  selectedChainLocalId,
  onSelectChain,
  isChainDisabled,
}: AssetsModalChainSwitcherProps) => {
  const t = useTranslations("");
  const chainsRecord = useAppSelector((state) => state.chains.chains);

  const chains = useMemo(
    () => Object.values(chainsRecord).sort((a: Chain, b: Chain) => a.order - b.order),
    [chainsRecord]
  );

  const selected = chains.find((c) => c.chainLocalId === selectedChainLocalId);
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useOutsideClick([buttonRef, menuRef], () => setOpen(false), open);

  const selectChain = useCallback(
    (id: string) => {
      onSelectChain(id);
      setOpen(false);
    },
    [onSelectChain]
  );

  if (chains.length === 0) {
    return null;
  }

  const label = selected
    ? selected.chainId === -1
      ? t("networks.all")
      : selected.name
    : t("network.select");

  return (
    <div className="relative w-full min-w-0">
      <div className="mb-1">
        <span className="cm-selected-label">{t("select.network")}</span>
      </div>
      <button
        type="button"
        ref={buttonRef}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-[#DED5F6] bg-[#F7F5FD] px-3 py-2 text-left outline-none transition-colors hover:bg-[#EFEAFB] dark:border-[#333755] dark:bg-[#24273b] dark:hover:bg-[#1F2133]"
        aria-expanded={open}
        aria-haspopup="listbox"
      >
        <span className="flex min-w-0 items-center gap-2">
          {selected?.logoUrl ? (
            <Image
              src={selected.logoUrl}
              alt={label}
              width={24}
              height={24}
              className="shrink-0 rounded-full"
              sizes="24px"
            />
          ) : null}
          <span className="truncate text-sm font-medium text-[#333755] dark:text-[#ECF1F0]">
            {label}
          </span>
        </span>
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="currentColor"
          className="shrink-0 text-[#A58DE7] dark:text-white"
          aria-hidden
        >
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M16.0672 10.0778C16.3597 10.3712 16.359 10.846 16.0657 11.1385L12.5357 14.6585C12.243 14.9504 11.7692 14.9504 11.4765 14.6585L7.94652 11.1385C7.65322 10.846 7.65254 10.3712 7.94502 10.0778C8.2375 9.78454 8.71237 9.78386 9.00568 10.0763L12.0061 13.0683L15.0066 10.0763C15.2999 9.78386 15.7747 9.78454 16.0672 10.0778Z"
          />
        </svg>
      </button>

      {open && (
        <div
          ref={menuRef}
          className="absolute left-0 right-0 top-full z-[60] mt-1 max-h-[min(280px,45vh)] overflow-y-auto rounded-lg border border-[#DED5F6] bg-[#F7F5FD] py-1 shadow-lg dark:border-[#333755] dark:bg-[#1a1c2b]"
          role="listbox"
        >
          <ul className="flex flex-col gap-0.5 p-1">
            {chains.map((chain) => {
              // "All Networks" (chainId -1) is always selectable; other chains grey out when the caller
              // flags them unsupported for the current source (they stay visible, just unclickable).
              const disabled = chain.chainId !== -1 && !!isChainDisabled?.(chain.chainId);

              return (
                <li key={chain.chainLocalId}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={chain.chainLocalId === selectedChainLocalId}
                    aria-disabled={disabled || undefined}
                    disabled={disabled}
                    title={disabled ? t("crossChainPairUnavailableShort") : undefined}
                    onClick={() => {
                      if (!disabled) selectChain(chain.chainLocalId);
                    }}
                    className={`flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm text-[#333755] dark:text-[#ECF1F0] ${
                      disabled
                        ? "opacity-40 cursor-not-allowed"
                        : "hover:bg-[#EFEAFB] dark:hover:bg-[#24273b]"
                    }`}
                  >
                    {chain.logoUrl ? (
                      <Image
                        src={chain.logoUrl}
                        alt={chain.chainId === -1 ? t("networks.all") : chain.name}
                        width={24}
                        height={24}
                        className="shrink-0 rounded-full"
                        sizes="24px"
                      />
                    ) : (
                      <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#E7E0F8] dark:bg-[#333755]">
                        <span className="text-[10px] font-semibold text-[#5C2FD3] dark:text-[#9578E2]">
                          {chain.name?.charAt(0) ?? "?"}
                        </span>
                      </div>
                    )}
                    <span className="min-w-0 truncate">
                      {chain.chainId === -1 ? t("networks.all") : chain.name}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
};

export default AssetsModalChainSwitcher;
