import Image from "next/image";
import { Suspense } from "react";

import LanguageSettings from "@/app/_settings/LanguageSettings";
import ThemeSetting from "@/app/_settings/ThemeSetting";
import { useAppTheme } from "@/hooks/useAppTheme";
import FooterLinks from "@/components/links/FooterLinks";
import whiteLogo from "@/public/logo-white.svg";
import blackLogo from "@/public/logo-black.svg";

const MobileMenuBarContent = ({ onSelectLanguage }: { onSelectLanguage: () => void }) => {
  const { theme, changeTheme } = useAppTheme();

  return (
    <div className="w-full h-full flex flex-col">
      <div className="pb-8">
        <ThemeSetting theme={theme} onChange={changeTheme} />
      </div>

      <div>
        <LanguageSettings onSelectLanguage={onSelectLanguage} />
      </div>

      <div className="mt-auto pt-6 pb-8">
        <div className="border-t rounded-sm dark:border-[#292C44] light:border-[#E7E0F8] pt-6">
          <Suspense fallback={null}>
            {/* Light theme logo (visible only in light mode) */}
            <div className="block dark:hidden w-[136px] h-[30px]">
              <div className="flex items-center">
                <Image
                  src={blackLogo}
                  priority={true}
                  alt="Fidge Logo"
                  className="mr-2"
                  width={35}
                  height={35}
                />
                <span className="text-2xl font-bold text-[#292C44] font-inter">Fi</span>
                <span className="text-2xl font-bold text-[#5C2FD3] font-inter">DGE</span>
              </div>
            </div>

            {/* Dark theme logo (visible only in dark mode) */}
            <div className="hidden dark:block w-[136px] h-[30px]">
              <div className="flex items-center">
                <Image
                  src={whiteLogo}
                  priority={true}
                  alt="Fidge Logo"
                  className="mr-2"
                  width={35}
                  height={35}
                />
                <span className="text-2xl font-bold text-[#ebebee] font-inter">FiDGE</span>
              </div>
            </div>
          </Suspense>
        </div>

        <div className="flex justify-between pt-9">
          <FooterLinks />
        </div>
      </div>
    </div>
  );
};

export default MobileMenuBarContent;
