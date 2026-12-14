"use client";

import { useEffect, useRef } from "react";
import { mountWeave } from "@/lib/weave";

/** Moving texture for a panel. Goes inside an element with the `weave` class; `index` gives each panel its own pattern. */
export function Weave({ index }: { index: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const host = canvas.current?.parentElement;
    if (canvas.current && host) return mountWeave(canvas.current, host, index);
  }, [index]);

  return <canvas ref={canvas} className="weave-canvas" aria-hidden="true" />;
}
