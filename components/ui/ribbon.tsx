"use client";

import { useEffect, useRef } from "react";
import { mountRibbon } from "@/lib/ribbon";

export function Ribbon() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => mountRibbon(canvas.current!), []);
  return <canvas ref={canvas} className="ribbon" aria-hidden="true" />;
}
