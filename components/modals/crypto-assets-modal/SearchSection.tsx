"use client";
import React, { useEffect, useRef, useState } from "react";
import useDebounce from "@/hooks/useDebounce";
import { useTranslations } from "next-intl";

interface SearchSectionProps {
  searchAssets: (value: string) => void;
  initialValue?: string;
  /** Focus search on mount when true (e.g. desktop token modal). */
  autoFocusDesktop?: boolean;
}

const SearchSection = ({
  searchAssets,
  initialValue = "",
  autoFocusDesktop = false,
}: SearchSectionProps) => {
  const [searchValue, setSearchValue] = useState(initialValue);
  const searchInpRef = useRef<HTMLInputElement>(null);
  const debouncedSearchTerm = useDebounce(searchValue, 300);
  const t = useTranslations();

  useEffect(() => {
    searchAssets(debouncedSearchTerm);
  }, [debouncedSearchTerm, searchAssets]);

  useEffect(() => {
    if (!autoFocusDesktop || typeof window === "undefined") {
      return;
    }

    const id = window.requestAnimationFrame(() => {
      searchInpRef.current?.focus();
    });

    return () => window.cancelAnimationFrame(id);
  }, [autoFocusDesktop]);

  const focusOnSearchInputEvent = () => {
    if (searchInpRef.current) {
      searchInpRef.current.focus();
    }
  };

  return (
    <div className="cm-search-s">
      <div className="cm-main-s" onClick={focusOnSearchInputEvent}>
        <div className="">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            className="text-[#858799] dark:text-[#ECF1F0] stroke-[#858799] dark:stroke-[#ECF1F0]"
            fill="none"
          >
            <path
              fillRule="evenodd"
              clipRule="evenodd"
              d="M5.95821 15.6215C5.02009 14.6636 4.38379 13.4514 4.12826 12.1352C3.87062 10.8153 4.00292 9.44896 4.50901 8.20302C5.01077 6.96407 5.86741 5.90101 6.97136 5.14731C9.21119 3.61756 12.1598 3.61756 14.3996 5.14731C15.5036 5.90101 16.3603 6.96407 16.8619 8.20302C17.3681 9.44896 17.5004 10.8153 17.2427 12.1352C16.9872 13.4514 16.3509 14.6636 15.4127 15.6215C14.1704 16.8964 12.4657 17.6155 10.6855 17.6155C8.90529 17.6155 7.20062 16.8964 5.95821 15.6215Z"
              stroke="currentColor"
              strokeWidth="1.62709"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M10.693 6.39023C10.2462 6.43757 9.92238 6.83816 9.96967 7.28497C10.0171 7.73179 10.4177 8.05561 10.8645 8.00828L10.693 6.39023ZM12.7013 9.09037C12.8764 9.50416 13.3538 9.69757 13.7677 9.52238C14.1814 9.34722 14.3748 8.86981 14.1996 8.45605L12.7013 9.09037ZM16.0862 14.9423C15.7682 14.6249 15.2531 14.6253 14.9357 14.9434C14.6182 15.2613 14.6188 15.7764 14.9367 16.0938L16.0862 14.9423ZM18.6118 19.7624C18.9298 20.0799 19.4449 20.0795 19.7624 19.7614C20.0797 19.4434 20.0793 18.9284 19.7613 18.6109L18.6118 19.7624ZM10.8645 8.00828C11.6482 7.92523 12.3941 8.3646 12.7013 9.09037L14.1996 8.45605C13.6131 7.0705 12.1893 6.23168 10.693 6.39023L10.8645 8.00828ZM14.9367 16.0938L18.6118 19.7624L19.7613 18.6109L16.0862 14.9423L14.9367 16.0938Z"
              fill="currentColor"
            />
          </svg>
        </div>

        <div className="w-full">
          <input
            type="text"
            id="token-search"
            name="token-search"
            ref={searchInpRef}
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            className="cm-search focus:outline-none placeholder-[#858799] dark:placeholder-[#999BAA] text-[#333755] dark:text-[#EBEBEE]"
            placeholder={t("token.search")}
          />
        </div>

        {searchValue && (
          <button
            onClick={() => setSearchValue("")}
            className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800"
            aria-label="Clear search"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              fill="currentColor"
              viewBox="0 0 16 16"
              className="text-gray-500 dark:text-gray-400"
            >
              <path d="M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14zm0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16z" />
              <path d="M4.646 4.646a.5.5 0 0 1 .708 0L8 7.293l2.646-2.647a.5.5 0 0 1 .708.708L8.707 8l2.647 2.646a.5.5 0 0 1-.708.708L8 8.707l-2.646 2.647a.5.5 0 0 1-.708-.708L7.293 8 4.646 5.354a.5.5 0 0 1 0-.708z" />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
};

export default SearchSection;
