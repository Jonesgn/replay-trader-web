"use client";

import { useEffect, useRef, useState } from "react";
import { useTicker } from "@/hooks/use-ticker";
import { clockTime, dayMonth, pad2, WEEKDAYS } from "@/lib/format";
import { priceAt, stepAt, timeAt } from "@/lib/market";
import { ReplayChart } from "@/lib/replay-chart";
import { ReplayEngine } from "@/lib/replay-engine";
import { prefersReducedMotion, runWhileVisible } from "@/lib/scene";
import { MockField, MockLine } from "../ui/mock";

const STOP_DISTANCES = [18, 25, 12, 40];
const RISK_DOLLARS = 100;
const COMMISSION_PER_LOT = 6;

/** The same risk with different stops, and the size each one gives. */
export function OrderTicket() {
  const [ref, count] = useTicker<HTMLDivElement>(1 / 2.6);
  const stop = STOP_DISTANCES[count % STOP_DISTANCES.length];
  const lots = Math.floor((RISK_DOLLARS * 100) / (stop * 10 + COMMISSION_PER_LOT)) / 100;
  return (
    <div ref={ref}>
      <div className="mock-title">
        <b>New order</b>
        <span className="pill">
          <span>EURUSD</span>
        </span>
      </div>
      <MockField label="Risk">
        1% <span>${RISK_DOLLARS.toFixed(2)}</span>
      </MockField>
      <MockField label="Stop distance">{stop} pips</MockField>
      <MockField label="Size">{lots.toFixed(2)} lots</MockField>
      <MockField label="Target distance">{stop * 2} pips</MockField>
    </div>
  );
}

const EURUSD_START = stepAt(2025, 3, 18, 9);
const XAUUSD_START = Date.UTC(2023, 1, 6, 14);
const LOOP = 120;

export function TwoMarkets() {
  const [ref, count] = useTicker<HTMLDivElement>(4);
  const t = count % LOOP;
  const markets = [
    {
      symbol: "EURUSD",
      balance: "$10,142.30",
      time: timeAt(EURUSD_START + t * 9),
      progress: 0.34 + t * 0.004,
    },
    { symbol: "XAUUSD", balance: "$9,876.10", time: XAUUSD_START + t * 27e5, progress: 0.6 + t * 0.002 },
  ];
  return (
    <div ref={ref} className="two-markets">
      {markets.map(({ symbol, balance, time, progress }) => {
        const date = new Date(time);
        return (
          <section key={symbol}>
            <b>{symbol}</b>
            <div>
              <b>{balance}</b>
              <small>
                {WEEKDAYS[date.getUTCDay()]} {dayMonth(date)}, {clockTime(date)}
              </small>
              <div className="progress">
                <i style={{ transform: `scaleX(${progress})` }} />
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}

/* hours on the server clock, and what they are in each region */
const REGIONS = [
  { name: "Server", hour: 15.5 },
  { name: "New York", hour: 8.5, selected: true },
  { name: "London", hour: 12.5 },
  { name: "Central Europe", hour: 13.5 },
  { name: "Brazil", hour: 9.5 },
];

export function LocalTimes() {
  const [ref, count] = useTicker<HTMLDivElement>(1.5);
  return (
    <div ref={ref}>
      <div className="mock-title">
        <b>Fri 14 Mar 2025</b>Your region
      </div>
      {REGIONS.map(({ name, hour, selected }) => {
        const minutes = hour * 60 + (count % 90);
        return (
          <MockLine
            key={name}
            className={selected ? "highlight" : ""}
            label={<span>{selected ? <b>{name}</b> : name}</span>}
            value={
              <i>
                {pad2(Math.floor(minutes / 60) % 24)}:{pad2(minutes % 60)}
              </i>
            }
          />
        );
      })}
    </div>
  );
}

const STEPS_PER_SECOND = 54;
const HOLD_SECONDS = 2.8;
/** Steps ahead that are searched for a price the replay is sure to reach. */
const LOOK_AHEAD = 42 * 9;
const REACH = 0.86;

/** Moments where price runs far enough to touch a line drawn above (1) or below (-1). */
const RUNS = (
  [
    [3, 17, 9, 1],
    [3, 26, 10, -1],
    [4, 23, 14, -1],
  ] as const
).map(([month, day, hour, direction]) => ({ start: stepAt(2025, month, day, hour), direction }));

function lineAhead(start: number, direction: 1 | -1) {
  const now = priceAt(start);
  let furthest = now;
  for (let i = 0; i < LOOK_AHEAD; i++) {
    const price = priceAt(start + i);
    if ((price - furthest) * direction > 0) furthest = price;
  }
  return now + (furthest - now) * REACH;
}

export function AlertLine() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [alert, setAlert] = useState({ message: "", above: true });

  useEffect(() => {
    const canvas = canvasRef.current!;
    const still = prefersReducedMotion();
    const chart = new ReplayChart(canvas, { size: 3, slot: 8, axis: 0, future: 0.3, news: false });
    let run = 0;
    let engine: ReplayEngine;
    let hold = 0;

    const load = () => {
      const { start, direction } = RUNS[run % RUNS.length];
      engine = new ReplayEngine(start);
      engine.account.alerts.push({ price: lineAhead(start, direction), armed: true });
    };
    load();

    return runWhileVisible(canvas, (seconds) => {
      if (hold > 0) {
        hold -= seconds;
        if (hold <= 0) {
          run++;
          load();
          setAlert((current) => ({ ...current, message: "" }));
        }
      } else {
        const event = engine.advance(engine.step + (still ? 900 : seconds * STEPS_PER_SECOND));
        if (event) {
          hold = still ? Infinity : HOLD_SECONDS;
          setAlert({ message: event.replace(/ at .*/, ""), above: RUNS[run % RUNS.length].direction > 0 });
        }
      }
      chart.draw(engine.step, engine.account, still ? 1 : 0.12);
    });
  }, []);

  return (
    <div className="mock-chart">
      <canvas ref={canvasRef} />
      <div className="toast" style={alert.above ? undefined : { top: 14, bottom: "auto" }}>
        {alert.message}
      </div>
    </div>
  );
}
