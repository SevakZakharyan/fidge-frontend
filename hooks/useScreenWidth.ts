import { useLayoutEffect, useState } from "react";

/**
 * Tracks `window.innerWidth`. Uses lazy init + `useLayoutEffect` so the first **painted** frame
 * already matches the real viewport (avoids a flash of the wrong layout, e.g. desktop token modal
 * then mobile sheet when `useEffect` ran after paint).
 */
function useScreenWidth() {
  const [width, setWidth] = useState(() => (typeof window !== "undefined" ? window.innerWidth : 0));

  useLayoutEffect(() => {
    const handleResize = () => setWidth(window.innerWidth);

    handleResize();
    window.addEventListener("resize", handleResize);

    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return width;
}

export default useScreenWidth;
