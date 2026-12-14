"use client";

import { useMemo, useState } from "react";
import type { PointerEvent, ReactNode } from "react";
import { fullDate, money, percent } from "@/lib/format";
import { curvePaths, reportFor, YEARS } from "@/lib/report";
import { Segmented } from "../ui/segmented";
import { Weave } from "../ui/weave";

const ALL_YEARS = 0;
const PERIODS = [
  { value: ALL_YEARS, label: "All years" },
  ...YEARS.map((year) => ({ value: year, label: `${year}` })),
];

/** Metrics and equity curve for the chosen year. `children` is what stays the same for every period. */
export function ReportExplorer({ children }: { children: ReactNode }) {
  const [year, setYear] = useState(ALL_YEARS);
  const [hovered, setHovered] = useState<number | null>(null);
  const { metrics, points, paths } = useMemo(() => {
    const report = reportFor(year || undefined);
    return { ...report, paths: curvePaths(report.points) };
  }, [year]);

  const last = points.length - 1;
  const point = points[hovered ?? last];
  const belowPeak = hovered !== null && point.drawdown < -0.0005;

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const share = (event.clientX - bounds.left) / bounds.width;
    setHovered(Math.max(0, Math.min(last, Math.round(share * last))));
  };

  return (
    <div className="frame report weave" data-reveal="">
      <Weave index={3} />
      <div className="report-head">
        <span>Sample report, generated trades</span>
        <Segmented
          label="Year"
          options={PERIODS}
          value={year}
          onChange={(period) => {
            setHovered(null);
            setYear(period);
          }}
        />
      </div>
      <dl className="metrics num">
        {metrics.map(({ label, value, detail }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>
              {value}
              <small>{detail}</small>
            </dd>
          </div>
        ))}
      </dl>
      <div className="equity" onPointerMove={onPointerMove} onPointerLeave={() => setHovered(null)}>
        <svg viewBox="0 0 1000 270" preserveAspectRatio="none" aria-label="Equity curve">
          <defs>
            <linearGradient id="equity-level" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="250" y2="45">
              <stop stopColor="#f0717d" />
              <stop offset=".2" stopColor="#f2c46d" />
              <stop offset=".42" stopColor="#4fc38a" />
              <stop offset=".7" stopColor="#3a72f0" />
              <stop offset="1" stopColor="#a9c7ff" />
            </linearGradient>
          </defs>
          <path d={paths.area} fill="url(#equity-level)" fillOpacity=".1" />
          <path
            className="curve-glow"
            d={paths.line}
            fill="none"
            stroke="url(#equity-level)"
            strokeWidth="5"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={paths.line}
            fill="none"
            stroke="url(#equity-level)"
            strokeWidth="1.8"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <svg className="drawdown" viewBox="0 0 1000 84" preserveAspectRatio="none" aria-label="Drawdown">
          <path
            d={paths.drawdown}
            fill="rgba(240,113,125,.16)"
            stroke="#f0717d"
            strokeWidth="1.2"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <span className="drawdown-label">Drawdown</span>
        {hovered !== null && (
          <div className="cursor" style={{ display: "block", left: `${(hovered / last) * 100}%` }} />
        )}
        <div className="reading num">
          {fullDate(point.time)}: {money(point.balance)}
          {belowPeak && `, ${percent(-point.drawdown)} below the peak`}
        </div>
      </div>
      {children}
    </div>
  );
}
