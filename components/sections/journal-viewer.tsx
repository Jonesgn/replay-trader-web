"use client";

import { useMemo, useState } from "react";
import { money, pad2, riskMultiple } from "@/lib/format";
import type { JournalEntry } from "@/lib/journal";
import { stamp } from "@/lib/market";
import { EMPTY_BOOK } from "@/lib/replay-engine";
import type { Book, ClosedTrade } from "@/lib/replay-engine";
import { ReplayChartView } from "../ui/replay-chart-view";
import { Segmented } from "../ui/segmented";

type Picture = "entry" | "exit";

const PICTURES: { value: Picture; label: string }[] = [
  { value: "entry", label: "Entry" },
  { value: "exit", label: "Exit" },
];

const titleOf = ({ id, side, lots }: ClosedTrade) => `#${id} ${side > 0 ? "Buy" : "Sell"} ${lots.toFixed(2)}`;
const shortStamp = (step: number) => stamp(step).replace(" 2025", "");
const duration = (minutes: number) =>
  minutes < 60
    ? `${Math.round(minutes)} min`
    : `${Math.floor(minutes / 60)} h ${pad2(Math.round(minutes % 60))} min`;

export function JournalViewer({ entries }: { entries: JournalEntry[] }) {
  const [selected, setSelected] = useState(1);
  const [picture, setPicture] = useState<Picture>("exit");
  const entry = entries[selected];
  const { trade, order } = entry;
  const atExit = picture === "exit";
  const step = atExit ? trade.closedAt : trade.openedAt;
  const book = useMemo<Book>(
    () => (atExit ? { ...EMPTY_BOOK, history: [trade] } : { ...EMPTY_BOOK, positions: [order] }),
    [atExit, trade, order],
  );

  const facts = [
    { label: "Exit", value: trade.reason },
    { label: "Duration", value: duration(entry.minutes) },
    { label: "Against you", value: `${entry.against.toFixed(1)} pips` },
    { label: "In your favour", value: `${entry.inFavour.toFixed(1)} pips` },
    { label: "Commission", value: money(entry.commission) },
  ];

  return (
    <div className="frame journal" data-reveal="">
      <div>
        <div className="toolbar">
          <b className="num">{titleOf(trade)}</b>
          <span className="num">
            {atExit ? "Exit" : "Entry"}, {shortStamp(step)}
          </span>
          <Segmented label="Picture" options={PICTURES} value={picture} onChange={setPicture} />
        </div>
        <div className="chart">
          <ReplayChartView
            step={step}
            book={book}
            size={3}
            slot={8}
            future={0.14}
            label="Chart picture of the selected trade"
          />
        </div>
        <dl className="num">
          {facts.map(({ label, value }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="trade-list num" role="group" aria-label="Trades">
        {entries.map(({ trade: listed, r }, i) => (
          <button key={listed.id} type="button" aria-pressed={i === selected} onClick={() => setSelected(i)}>
            <b>{titleOf(listed)}</b>
            <b>{money(listed.net, true)}</b>
            <small>{shortStamp(listed.openedAt)}</small>
            <small>{riskMultiple(r)}</small>
          </button>
        ))}
      </div>
    </div>
  );
}
