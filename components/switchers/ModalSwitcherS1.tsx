"use client";

import React, { useEffect, useState } from "react";

interface ModalSwitcherS1Props {
  checkedState: (state: boolean) => void;
  defaultState: boolean;
}

const ModalSwitcherS1: React.FC<ModalSwitcherS1Props> = ({
  checkedState,
  defaultState = false,
}) => {
  const [state, setState] = useState<boolean>(defaultState);

  useEffect(() => {
    setState(defaultState);
  }, [defaultState]);

  const changeState = (newState: boolean) => {
    checkedState(newState);
    setState(newState);
  };

  return (
    <>
      <div className="flex items-center">
        <label className="relative flex items-center cursor-pointer h-8">
          <input
            type="checkbox"
            className="sr-only peer"
            checked={state}
            onChange={(e) => changeState(e.target.checked)}
          />
          <div
            className="w-14 h-8 dark:bg-[#292c44] bg-[rgba(46, 50, 77, 0.05)] rounded-full border  border-[#474B66] transition-all duration-300 ease-in-out
                 peer-checked:border-[#6439d5] dark:peer-checked:bg-[#1f2133] peer-checked:bg-[#E7E0F8]"
          ></div>
          <div
            className="w-5 h-5 bg-[#5c5f77] rounded-full absolute left-[5px] top-[6px] transition-all duration-300 ease-in-out peer-checked:translate-x-6 peer-checked:bg-[#6439d5]
                  shadow-md peer-checked:shadow-lg"
          ></div>
        </label>
      </div>
    </>
  );
};

export default ModalSwitcherS1;
