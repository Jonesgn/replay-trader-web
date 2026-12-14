"use client";

import { useEffect, useRef, useState } from "react";
import {
  drawHourlyCandle,
  drawMinuteCandles,
  HOUR_OUTCOMES,
  HOUR_SAMPLES,
  readHour,
  SAMPLES_PER_MINUTE,
} from "@/lib/inside-hour";
import { prefersReducedMotion, runWhileVisible } from "@/lib/scene";
import { Segmented } from "../ui/segmented";

const MINUTES_PER_SECOND = 8.5;
/** Pause at the end of an hour before the other one plays. */
const HOLD_SECONDS = 3.2;
const OPTIONS = HOUR_OUTCOMES.map((label, value) => ({ value, label }));

/** The same hourly candle next to what happened inside it. */
export function HourComparison() {
  const [shown, setShown] = useState({ outcome: 0, sample: 0 });
  const playback = useRef({ outcome: 0, sample: 0, held: 0, chosen: false });
  const frameRef = useRef<HTMLDivElement>(null);
  const hourRef = useRef<HTMLCanvasElement>(null);
  const minutesRef = useRef<HTMLCanvasElement>(null);

  const choose = (outcome: number) => {
    playback.current = { outcome, sample: 0, held: 0, chosen: true };
  };

  useEffect(() => {
    const hour = hourRef.current!;
    const minutes = minutesRef.current!;
    const still = prefersReducedMotion();
    let drawn = "";

    return runWhileVisible(frameRef.current!, (seconds) => {
      const state = playback.current;
      if (still) state.sample = HOUR_SAMPLES;
      else if (state.sample < HOUR_SAMPLES)
        state.sample = Math.min(
          HOUR_SAMPLES,
          state.sample + seconds * MINUTES_PER_SECOND * SAMPLES_PER_MINUTE,
        );
      else if (!state.chosen && (state.held += seconds) > HOLD_SECONDS)
        Object.assign(state, { outcome: 1 - state.outcome, sample: 0, held: 0 });

      const { outcome } = state;
      const sample = Math.floor(state.sample);
      const sizes = [hour.clientWidth, minutes.clientWidth, minutes.clientHeight, devicePixelRatio];
      const key = [outcome, sample, ...sizes].join();
      if (key === drawn) return;
      drawn = key;
      drawHourlyCandle(hour);
      drawMinuteCandles(minutes, outcome, sample);
      setShown({ outcome, sample });
    });
  }, []);

  const reading = readHour(shown.outcome, shown.sample);

  return (
    <div ref={frameRef} className="frame hour num" data-reveal="">
      <div>
        <div className="hour-head">
          <b>H1</b>What the chart shows
        </div>
        <div className="hour-chart">
          <canvas ref={hourRef} aria-label="One hourly candle that reaches both the stop and the target" />
        </div>
        <div className="hour-result">
          <strong>Win or loss?</strong>
          <span>The candle touched both levels.</span>
        </div>
      </div>
      <div>
        <div className="hour-head">
          <b>14:00 to 15:00</b>What happened inside it
          <Segmented
            label="What happened inside the hour"
            options={OPTIONS}
            value={shown.outcome}
            onChange={choose}
          />
        </div>
        <div className="hour-chart">
          <canvas ref={minutesRef} aria-label="The same hour drawn with one-minute candles" />
        </div>
        <div className="hour-result hour-result-live">
          <strong className={reading.tone}>{reading.result}</strong>
          <span>{reading.detail}</span>
        </div>
      </div>
    </div>
  );
}
