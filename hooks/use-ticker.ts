"use client";

import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion, runWhileVisible } from "@/lib/scene";

/** Counts up `perSecond` times a second while the element is on screen. Stays at 0 with reduced motion. */
export function useTicker<Element extends HTMLElement>(perSecond: number) {
  const ref = useRef<Element>(null);
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    let elapsed = 0;
    return runWhileVisible(ref.current!, (seconds) => {
      elapsed += seconds;
      setCount(Math.floor(elapsed * perSecond));
    });
  }, [perSecond]);

  return [ref, count] as const;
}
