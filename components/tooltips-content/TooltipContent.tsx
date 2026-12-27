import TooltipContentPropsInterface from "@/interfaces/TooltipContentPropsInterface";
import React from "react";
import { useTranslations } from "next-intl";

const TooltipContent: React.FC<TooltipContentPropsInterface> = ({
  message = null,
  status = null,
  statusExtraDetails = null,
  extraLabel = null,
}) => {
  const t = useTranslations();

  const getSvgIcons = (status: TooltipContentPropsInterface["status"]) => {
    switch (status) {
      case "success":
        return (
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
          >
            <path
              d="M9 11.8557L11 13.9986L15 9.71289"
              stroke="#37A757"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="12" cy="12" r="7.5" stroke="#37A757" strokeWidth="1.5" />
          </svg>
        );
      case "warning":
        return (
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
          >
            <path
              d="M12 15.5067H12.0089M12 12.8867V10.2668M5.77632 19H18.2236C19.5925 19 20.4455 17.5377 19.7557 16.3733L13.5321 5.86656C12.8476 4.71115 11.1524 4.71115 10.4679 5.86656L4.24428 16.3733C3.55454 17.5377 4.40743 19 5.77632 19Z"
              stroke="#F0B42D"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        );
      case "error":
        return (
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
          >
            <path d="M12 8.5L12 12.5" stroke="#EE4D3F" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M12 15.0112V15" stroke="#EE4D3F" strokeWidth="1.5" strokeLinecap="round" />
            <path
              d="M5 12C5 6.2355 6.2355 5 12 5C17.7645 5 19 6.2355 19 12C19 17.7645 17.7645 19 12 19C6.2355 19 5 17.7645 5 12Z"
              stroke="#EE4D3F"
              strokeWidth="1.5"
            />
          </svg>
        );
    }
  };

  const getStatusNode = (status: TooltipContentPropsInterface["status"]) => {
    switch (status) {
      case "success":
        return (
          <div className="dark:text[#37a757] text-[#287b3e] text-sm font-normal font-['Inter'] leading-none">
            {t("Success")}
          </div>
        );
      case "warning":
        return (
          <div className="dark:text[#f0b42d] text-[#ca8e02] text-sm font-normal font-['Inter'] leading-none">
            {t("Warning")}
          </div>
        );
      case "error":
        return (
          <div className="dark:text[#ee4d3f] text-[#b12616] text-sm font-medium font-['Inter'] leading-none">
            {t("Error")}
          </div>
        );
    }
  };

  const getBgColorsByStatus = (status: TooltipContentPropsInterface["status"]) => {
    switch (status) {
      case "success":
        return "dark:bg-[#37A757]/10 bg-[#287b3e]/10";
      case "warning":
        return "dark:bg-[#f0b42d]/10 bg-[#ca8e02]/10";
      case "error":
        return "dark:bg-[#ee4d3f]/10 bg-[#b22716]/10";
    }
  };

  return (
    <div className="w-[360px] px-4 py-3 dark:bg-[#1a1c2b] bg-[#f7f5fd] rounded-xl shadow backdrop-blur-[120px] flex-col justify-center items-start gap-2.5 inline-flex">
      {message && (
        <div className="self-stretch dark:text-[#d6d7dd] text-[#333755] text-base font-normal font-['Inter']">
          {message}
        </div>
      )}

      {status && (
        <>
          {!statusExtraDetails ? (
            <div className="rounded-[41px] justify-center items-center gap-1 inline-flex">
              <div className="w-6 h-6 relative">{getSvgIcons(status)}</div>
              {getStatusNode(status)}
            </div>
          ) : (
            <div
              className={`self-stretch h-[67px] p-2 ${getBgColorsByStatus(status)} rounded-lg flex-col justify-start items-start gap-2 flex`}
            >
              <div className="rounded-[41px] justify-center items-center gap-1 inline-flex">
                <div className="w-6 h-6 relative">{getSvgIcons(status)}</div>
                {getStatusNode(status)}
              </div>

              <div className="self-stretch dark:text-[#d6d7dd] text-[#333755] text-base font-normal font-['Inter']">
                {statusExtraDetails}
              </div>
            </div>
          )}
        </>
      )}

      {extraLabel && (
        <div className="self-stretch h-9 px-3 py-2 bg-[#24273b] rounded-lg border border-[#333755] justify-start items-center gap-2 inline-flex">
          <div className="grow shrink basis-0 self-stretch justify-between items-center flex">
            <div className="dark:text-[#d6d7dd] text-[#333755] text-sm font-normal font-['Inter'] leading-none">
              {extraLabel.key}
            </div>
            <div className="dark:text-[#d6d7dd] text-[#333755] text-sm font-normal font-['Inter'] leading-none">
              {extraLabel.value}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TooltipContent;
