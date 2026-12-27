import { useEffect, useState } from "react";
import { AppThemes } from "@/enums/AppThemes";

function getAppThemeHtmlClassName() {
  if (typeof document === "undefined") {
    return AppThemes.LIGHT;
  }

  return document.documentElement.classList.contains("dark") ? AppThemes.DARK : AppThemes.LIGHT;
}

const useThemePostfix = () => {
  const [themeBasedPostfix, setThemeBasedPostfix] = useState("-light"); // Default to light

  useEffect(() => {
    // Update the postfix when the component mounts and when theme changes
    const updateTheme = () => {
      setThemeBasedPostfix(getAppThemeHtmlClassName() === AppThemes.DARK ? "-dark" : "-light");
    };

    // Initial update
    updateTheme();

    if (typeof window !== "undefined") {
      const observer = new MutationObserver(updateTheme);
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["class"],
      });

      return () => observer.disconnect();
    }
  }, []);

  return themeBasedPostfix;
};

export default useThemePostfix;
