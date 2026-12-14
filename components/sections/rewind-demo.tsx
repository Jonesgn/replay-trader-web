"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { money, price } from "@/lib/format";
import { stamp } from "@/lib/market";
import { equityOf, openProfit } from "@/lib/replay-engine";
import type { Account, Position } from "@/lib/replay-engine";
import { createRewindSession } from "@/lib/rewind-session";
import { prefersReducedMotion, runWhileVisible } from "@/lib/scene";
import { ReplayChartView } from "../ui/replay-chart-view";
import { Weave } from "../ui/weave";

const SLIDER_MAX = 1000;

/** Slides back and forth on its own until the visitor takes the slider. One round takes 12 seconds. */
function autoPosition(seconds: number) {
  const FURTHEST_BACK = 0.28;
  const distance = 1 - FURTHEST_BACK;
  const t = seconds % 12;
  if (t < 1.5) return 1;
  if (t < 5.5) return 1 - ((t - 1.5) / 4) * distance;
  if (t < 7) return FURTHEST_BACK;
  if (t < 11) return FURTHEST_BACK + ((t - 7) / 4) * distance;
  return 1;
}

function ledgerRow({ id, side, lots }: Position, account: Account, step: number) {
  const open = account.positions.find((position) => position.id === id);
  const closed = account.history.find((trade) => trade.id === id);
  const profit = closed ? closed.net : open ? openProfit(open, step) : null;
  return {
    id,
    title: `#${id} ${side > 0 ? "Buy" : "Sell"} ${lots.toFixed(2)}`,
    profit,
    status: closed
      ? `${closed.reason} at ${price(closed.close)}`
      : open
        ? `Open from ${price(open.open)}`
        : "Hasn't happened",
  };
}

export function RewindDemo() {
  const [session] = useState(createRewindSession);
  const [position, setPosition] = useState(SLIDER_MAX);
  const frameRef = useRef<HTMLDivElement>(null);
  const takenRef = useRef(false);

  const step = session.start + ((session.end - session.start) * position) / SLIDER_MAX;
  const account = useMemo(() => session.engine.accountAt(step + 0.001), [session, step]);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    let elapsed = 0;
    return runWhileVisible(frameRef.current!, (seconds) => {
      if (takenRef.current) return;
      elapsed += seconds;
      setPosition(Math.round(autoPosition(elapsed) * SLIDER_MAX));
    });
  }, []);

  const take = () => {
    takenRef.current = true;
  };

  return (
    <div ref={frameRef} className="frame rewind" data-reveal="">
      <div className="chart">
        <ReplayChartView
          step={step}
          book={account}
          slot={13}
          future={0.08}
          label="Chart that follows the rewind slider"
        />
      </div>
      <aside className="weave">
        <Weave index={2} />
        <div>
          <small className="num">{stamp(step)}</small>
          <div className="equity-now num">{money(equityOf(account, step))}</div>
          <small>Account equity</small>
        </div>
        <ul className="ledger num">
          {session.positions.map((opened) => {
            const { id, title, profit, status } = ledgerRow(opened, account, step);
            return (
              <li key={id} className={profit === null ? "pending" : undefined}>
                <b>{title}</b>
                <b className={profit === null ? undefined : profit >= 0 ? "gain" : "loss"}>
                  {profit !== null && money(profit, true)}
                </b>
                <small>{status}</small>
              </li>
            );
          })}
        </ul>
      </aside>
      <div className="scrubber">
        <span>Drag back</span>
        <input
          type="range"
          min={0}
          max={SLIDER_MAX}
          value={position}
          style={{ "--p": `${position / 10}%` }}
          aria-label="Rewind the session"
          onPointerDown={take}
          onChange={(event) => {
            take();
            setPosition(event.target.valueAsNumber);
          }}
        />
      </div>
    </div>
  );
}
