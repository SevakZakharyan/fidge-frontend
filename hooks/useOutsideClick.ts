import { RefObject, useEffect, useRef } from "react";

const useOutsideClick = (
  ignoredRefs: RefObject<HTMLElement | null>[] | null,
  closeModalCallback: () => void,
  modalIsOpenedState: boolean
) => {
  const ignoredRefsRef = useRef(ignoredRefs);
  ignoredRefsRef.current = ignoredRefs;

  useEffect(() => {
    if (!modalIsOpenedState) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeModalCallback();
      }
    };

    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node;
      const refs = ignoredRefsRef.current;

      if (refs && refs.some((ref) => ref.current?.contains(target))) {
        return;
      }

      closeModalCallback();
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside); // For mobile

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [closeModalCallback, modalIsOpenedState]);
};

export default useOutsideClick;
