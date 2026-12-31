import { type RefObject, useEffect } from "react";

/** Calls more() when the element is scrolled to within a screen of its end. */
export function useNearEnd(ref: RefObject<HTMLElement | null>, more: () => void) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => {
      if (el.scrollHeight - el.scrollTop - el.clientHeight < el.clientHeight) more();
    };
    el.addEventListener("scroll", check, { passive: true });
    return () => el.removeEventListener("scroll", check);
  }, [ref, more]);
}
