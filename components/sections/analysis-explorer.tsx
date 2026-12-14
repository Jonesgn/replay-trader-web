"use client";

import { useState } from "react";
import type { AnalysisView, ColumnsView, CompareView, RowsView } from "@/lib/analysis";

interface AnalysisExplorerProps {
  views: AnalysisView[];
  /** Shown next to the title when there is no single bar to read. */
  summary: string;
}

/** Five questions about the same trades, each with its own chart or table. */
export function AnalysisExplorer({ views, summary }: AnalysisExplorerProps) {
  const [selected, setSelected] = useState(0);
  const [reading, setReading] = useState<string | null>(null);
  const view = views[selected];
  const defaultReading = view.kind === "columns" ? view.defaultReading : summary;

  return (
    <div className="analysis" data-reveal="">
      <div className="questions" role="group" aria-label="Questions the report answers">
        {views.map(({ question }, i) => (
          <button
            key={question}
            type="button"
            aria-pressed={i === selected}
            onClick={() => {
              setSelected(i);
              setReading(null);
            }}
          >
            {question}
          </button>
        ))}
      </div>
      <div className="frame analysis-panel num">
        <div className="analysis-head">
          <b>{view.title}</b>
          <span role="status">{reading ?? defaultReading}</span>
        </div>
        {/* the key restarts the bars' animation when the question changes */}
        {view.kind === "columns" && <Columns key={view.question} view={view} onRead={setReading} />}
        {view.kind === "rows" && <Rows key={view.question} view={view} />}
        {view.kind === "compare" && <Compare key={view.question} view={view} />}
      </div>
      <p className="caption num" aria-live="polite">
        {view.conclusion}
      </p>
    </div>
  );
}

function Columns({ view, onRead }: { view: ColumnsView; onRead: (reading: string | null) => void }) {
  const width = 100 / view.columns.length;
  return (
    <div className="columns" onPointerLeave={() => onRead(null)}>
      {view.gridLines.map(({ text, top, isZero }) => (
        <i key={text} className={isZero ? "zero" : undefined} style={{ top: `${top}%` }}>
          <span>{text}</span>
        </i>
      ))}
      {view.columns.map(({ label, reading, top, height, negative, fill, caption }, i) => (
        <button
          key={label}
          type="button"
          style={{ left: `${i * width}%`, width: `${width}%` }}
          aria-label={reading}
          onPointerOver={() => onRead(reading)}
          onFocus={() => onRead(reading)}
        >
          <span className="plot">
            <u
              className={negative ? "negative" : undefined}
              style={{
                background: fill,
                top: `${top}%`,
                height: `${height}%`,
                animationDelay: `${i * 18}ms`,
              }}
            />
            {caption && <em style={{ top: caption.top }}>{caption.text}</em>}
          </span>
          <small className={view.manyLabels ? "alternate" : undefined}>{label}</small>
        </button>
      ))}
    </div>
  );
}

const MAX_ROW_HEIGHT = 96;
const TABLE_HEIGHT = 340;

function Rows({ view }: { view: RowsView }) {
  const rowHeight = Math.min(MAX_ROW_HEIGHT, TABLE_HEIGHT / view.rows.length);
  return (
    <table className="breakdown" style={{ "--z": `${view.zero}%`, "--rh": `${rowHeight}px` }}>
      <thead>
        <tr>
          <th>{view.heading}</th>
          <th>Trades</th>
          <th>Win rate</th>
          {view.showAverage && <th className="average">Average</th>}
          <th>Net</th>
          <th className="bar-cell" />
        </tr>
      </thead>
      <tbody>
        {view.rows.map(({ name, trades, winRate, average, net, bar }, i) => (
          <tr key={name}>
            <th>{name}</th>
            <td>{trades}</td>
            <td>{winRate}</td>
            {view.showAverage && <td className="average">{average}</td>}
            <td>{net}</td>
            <td className="bar-cell">
              <div>
                <u
                  className={bar.negative ? "negative" : undefined}
                  style={{
                    background: bar.negative ? "var(--dn)" : "linear-gradient(90deg, var(--buy), var(--up))",
                    left: `${bar.left}%`,
                    width: `${bar.width}%`,
                    animationDelay: `${i * 40}ms`,
                  }}
                />
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Compare({ view }: { view: CompareView }) {
  return (
    <table className="breakdown compare">
      <thead>
        <tr>
          <th>
            <span className="sr-only">Measure</span>
          </th>
          {view.headings.map((heading) => (
            <th key={heading}>{heading}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {view.rows.map(({ measure, values }) => (
          <tr key={measure}>
            <th>{measure}</th>
            <td>{values[0]}</td>
            <td>{values[1]}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
