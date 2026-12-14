"use client";

import { useRef } from "react";
import { ReplayDemo } from "./replay-demo";
import type { ReplayDemoHandle } from "./replay-demo";

/** The hero's buttons and the demo one of them starts. */
export function HeroDemo() {
  const demo = useRef<ReplayDemoHandle>(null);
  return (
    <>
      <div className="cta">
        <a className="btn btn-primary" href="#get">
          Get it for MT5
        </a>
        <button type="button" className="btn btn-secondary glow" onClick={() => demo.current?.start()}>
          Try it below <kbd>Space</kbd>
        </button>
      </div>
      <div className="halo glow">
        <ReplayDemo ref={demo} />
      </div>
    </>
  );
}
