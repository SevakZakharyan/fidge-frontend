"use client";

import { usePathname } from "next/navigation";
import HeaderSettings from "@/app/_home/HeaderSettings";
import useScreenWidth from "@/hooks/useScreenWidth";
import { MOBILE_MAX_WIDTH } from "@/shared/constants/layout";
import MobileMenuBar from "@/app/_mobile-menu/MobileMenuBar";

const HeaderActions = () => {
  const pathName = usePathname();
  const screenWidth = useScreenWidth();

  if (pathName == "/privacy-policy" || pathName == "/terms-of-service") {
    return <></>;
  }
  if (screenWidth <= MOBILE_MAX_WIDTH) {
    return <MobileMenuBar />;
  }

  return (
    <div>
      <HeaderSettings />
    </div>
  );
};

export default HeaderActions;
