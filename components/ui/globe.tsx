"use client";

import { useEffect, useRef, useState } from "react";
import { mountGlobe } from "@/lib/globe";

/** Fills the section it is in. */
export function Globe() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const [exchange, setExchange] = useState({ city: "", opens: "" });

  useEffect(() => {
    const canvas = canvasRef.current!;
    return mountGlobe({
      canvas,
      host: canvas.parentElement!,
      label: labelRef.current!,
      onArrive: setExchange,
    });
  }, []);

  return (
    <>
      <canvas ref={canvasRef} className="globe" aria-hidden="true" data-reveal="" />
      <div ref={labelRef} className="globe-chip num" aria-hidden="true">
        <svg width="22" height="22" viewBox="0 0 22 22">
          <defs>
            <linearGradient
              id="chip-playhead"
              gradientUnits="userSpaceOnUse"
              x1="0"
              x2="0"
              y1="4.5"
              y2="17.5"
            >
              <stop stopColor="#a9c7ff" />
              <stop offset=".26" stopColor="#3a72f0" />
              <stop offset=".5" stopColor="#4fc38a" />
              <stop offset=".74" stopColor="#f2c46d" />
              <stop offset="1" stopColor="#f0717d" />
            </linearGradient>
          </defs>
          <rect width="22" height="22" rx="4" fill="#26282e" />
          <path d="M6.5 6v10M11 4.5v10" stroke="#f4f5f6" strokeWidth="1.2" />
          <path d="M5 8.5h3v5H5zM9.5 6.5h3v5.5h-3z" fill="#f4f5f6" />
          <path d="M16.2 4.5v13" stroke="url(#chip-playhead)" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
        <span>
          <b>{exchange.city}</b> opens {exchange.opens}
        </span>
      </div>
    </>
  );
}
