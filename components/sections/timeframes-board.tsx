"use client";

import { useEffect, useRef } from "react";
import { BAR_COUNT, BARS_PER_DAY, stepAt, STEPS_PER_BAR } from "@/lib/market";
import { ReplayChart } from "@/lib/replay-chart";
import { EMPTY_BOOK } from "@/lib/replay-engine";
import { prefersReducedMotion, runWhileVisible } from "@/lib/scene";

const CHARTS = [
  { name: "D1", role: "Trend", size: BARS_PER_DAY },
  { name: "H4", role: "Structure", size: 48 },
  { name: "H1", role: "Entry", size: 12 },
];
const START = stepAt(2025, 4, 8, 9);
const END = (BAR_COUNT - BARS_PER_DAY * 2) * STEPS_PER_BAR;
const STEPS_PER_SECOND = 108;

/** Three charts on one clock. */
export function TimeframesBoard() {
  const boardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const board = boardRef.current!;
    const still = prefersReducedMotion();
    const charts = [...board.querySelectorAll("canvas")].map(
      (canvas, i) =>
        new ReplayChart(canvas, { size: CHARTS[i].size, slot: 9, axis: 0, future: 0.12, news: false }),
    );
    let step = START;
    return runWhileVisible(board, (seconds) => {
      if (!still) step += seconds * STEPS_PER_SECOND;
      if (step > END) step = START;
      for (const chart of charts) chart.draw(step, EMPTY_BOOK, 0.12);
    });
  }, []);

  return (
    <div ref={boardRef} className="frame timeframes" data-reveal="">
      {CHARTS.map(({ name, role }) => (
        <figure key={name}>
          <figcaption>
            <b>{name}</b>
            {role}
          </figcaption>
          <div>
            <canvas aria-label={`${name} chart`} />
          </div>
        </figure>
      ))}
    </div>
  );
}
