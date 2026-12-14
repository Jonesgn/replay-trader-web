"use client";

import { useEffect, useRef } from "react";
import { ReplayChart } from "@/lib/replay-chart";
import type { Book } from "@/lib/replay-engine";
import { runWhileVisible } from "@/lib/scene";

interface ReplayChartViewProps {
  step: number;
  book: Book;
  label: string;
  size?: number;
  slot?: number;
  future?: number;
}

/** A chart that stands still: it only redraws when its data or its size changes. */
export function ReplayChartView({ step, book, label, size, slot, future }: ReplayChartViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const shown = useRef({ step, book });

  useEffect(() => {
    shown.current = { step, book };
  }, [step, book]);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const chart = new ReplayChart(canvas, { size, slot, future, news: false });
    let drawn: typeof shown.current | undefined;
    let width = 0;
    let height = 0;
    return runWhileVisible(canvas, () => {
      const { clientWidth, clientHeight } = canvas;
      if (drawn === shown.current && clientWidth === width && clientHeight === height) return;
      drawn = shown.current;
      width = clientWidth;
      height = clientHeight;
      chart.draw(drawn.step, drawn.book);
    });
  }, [size, slot, future]);

  return <canvas ref={canvasRef} aria-label={label} />;
}
