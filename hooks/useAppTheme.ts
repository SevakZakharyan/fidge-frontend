import { useEffect, useState } from "react";

import { AppThemes } from "@/enums/AppThemes";
import { getAppTheme, setAppTheme } from "@/utils/app-theme";

/** The saved theme, read after mount because it lives in the browser's storage. */
export const useAppTheme = () => {
  const [theme, setTheme] = useState<string | null>(null);

  useEffect(() => {
    setTheme(getAppTheme());
  }, []);

  const changeTheme = (newTheme: AppThemes) => {
    setAppTheme(newTheme);
    setTheme(newTheme);
  };

  return { theme, changeTheme };
};
