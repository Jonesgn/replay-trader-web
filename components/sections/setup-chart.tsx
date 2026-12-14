"use client";

import { useEffect, useRef, useState } from "react";
import { drawOverPrices, drawUnderPrices } from "@/lib/indicators";
import type { IndicatorId } from "@/lib/indicators";
import { BAR_COUNT, BARS_PER_DAY, stepAt, STEPS_PER_BAR } from "@/lib/market";
import { ReplayChart } from "@/lib/replay-chart";
import { EMPTY_BOOK } from "@/lib/replay-engine";
import { prefersReducedMotion, runWhileVisible } from "@/lib/scene";
import { Weave } from "../ui/weave";

const INDICATORS: { id: IndicatorId; name: string; detail: string; swatch: string }[] = [
  {
    id: "averages",
    name: "Moving averages",
    detail: "20 and 50",
    swatch:
      "linear-gradient(90deg,#d5d7db 46%,transparent 46%),linear-gradient(90deg,transparent 46%,#a9c7ff 46%,#3a72f0 62%,#4fc38a 78%,#f0717d)",
  },
  { id: "bands", name: "Bollinger Bands", detail: "20, 2", swatch: "#5c8eff" },
  {
    id: "zones",
    name: "Supply and demand zones",
    detail: "Custom indicator",
    swatch: "linear-gradient(90deg,#f0717d 50%,#4fc38a 50%)",
  },
  { id: "rsi", name: "RSI", detail: "14, in its own window", swatch: "#4fc38a" },
];

const START = stepAt(2025, 3, 26, 16);
const END = (BAR_COUNT - BARS_PER_DAY * 2) * STEPS_PER_BAR;
const STEPS_PER_SECOND = 62;
/** How fast an indicator fades in or out. */
const FADE_RATE = 9;

export function SetupChart() {
  const [enabled, setEnabled] = useState({ averages: true, bands: false, zones: true, rsi: true });
  const enabledRef = useRef(enabled);
  const frameRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const toggle = (id: IndicatorId) => {
    enabledRef.current = { ...enabled, [id]: !enabled[id] };
    setEnabled(enabledRef.current);
  };

  useEffect(() => {
    const canvas = canvasRef.current!;
    const still = prefersReducedMotion();
    const opacity = { averages: 1, bands: 0, zones: 1, rsi: 1 };
    const chart = new ReplayChart(canvas, {
      slot: 11,
      future: 0.1,
      news: false,
      drawUnder: (area) => drawUnderPrices(area, opacity),
      drawOver: (area) => drawOverPrices(area, opacity, chart.lowerPane),
    });
    let step = START;

    return runWhileVisible(frameRef.current!, (seconds) => {
      if (!still) step += seconds * STEPS_PER_SECOND;
      if (step > END) step = START;
      for (const { id } of INDICATORS) {
        const target = Number(enabledRef.current[id]);
        opacity[id] += (target - opacity[id]) * (still ? 1 : 1 - Math.exp(-seconds * FADE_RATE));
      }
      chart.lowerPane = Math.round(opacity.rsi * (canvas.clientHeight < 380 ? 74 : 104));
      chart.draw(step, EMPTY_BOOK, still ? 1 : 0.14);
    });
  }, []);

  return (
    <div ref={frameRef} className="frame setup" data-reveal="">
      <aside className="weave">
        <Weave index={1} />
        <small>On your chart</small>
        <ul className="toggles">
          {INDICATORS.map(({ id, name, detail, swatch }) => (
            <li key={id}>
              <button
                type="button"
                role="switch"
                aria-checked={enabled[id]}
                style={{ "--swatch": swatch }}
                onClick={() => toggle(id)}
              >
                <i />
                <span>
                  <b>{name}</b>
                  {detail}
                </span>
                <em />
              </button>
            </li>
          ))}
        </ul>
      </aside>
      <div className="chart">
        <canvas ref={canvasRef} aria-label="Replay chart with the indicators you switch on" />
      </div>
    </div>
  );
}
