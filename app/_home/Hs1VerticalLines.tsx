"use client";

import { useEffect, useState } from "react";

const Hs1VerticalLines = () => {
  const [height, setHeight] = useState("100%");
  useEffect(() => {
    const page = document.querySelector("main");
    if (page) setHeight(`${page.scrollHeight - 1800}px`);
  }, []);

  return (
    <>
      <div className="lg:block hidden hs1-left-bdash" style={{ height: height }}></div>
      <div className="lg:block hidden hs1-right-bdash" style={{ height: height }}></div>
    </>
  );
};

export default Hs1VerticalLines;
