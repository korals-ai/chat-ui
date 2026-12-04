import { useEffect, useRef } from "react";

const SHAKE_CLASS = "ui-shake";

export function useShake<T extends HTMLElement>(signal: number) {
  const ref = useRef<T>(null);
  useEffect(() => {
    if (!signal) return;
    const el = ref.current;
    if (!el) return;
    el.classList.remove(SHAKE_CLASS);
    void el.offsetWidth;
    el.classList.add(SHAKE_CLASS);
  }, [signal]);
  return ref;
}
