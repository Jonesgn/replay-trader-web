import { PIP, stepAt, STEPS_PER_HOUR, timeAt } from "./market";
import { COMMISSION_PER_SIDE, ReplayEngine } from "./replay-engine";
import type { ClosedTrade, Position, Side } from "./replay-engine";

/**
 * Journal entries made by playing real orders through the generated prices, so the
 * result, the R and the distances all come out of the simulated account.
 */
export interface JournalEntry {
  trade: ClosedTrade;
  /** The order as it was placed, for the picture taken at the entry. */
  order: Position;
  /** Furthest price went each way while the trade was open, in pips. */
  against: number;
  inFavour: number;
  r: number;
  commission: number;
  minutes: number;
}

interface Plan {
  day: number;
  hour: number;
  minute: number;
  side: Side;
  stop: number;
  target: number;
  /** Closes by hand after this many hours. */
  closeAfterHours?: number;
  /** Moves the stop to the entry once the trade is this many pips ahead. */
  breakEvenAt?: number;
}

const PLANS: Plan[] = [
  { day: 10, hour: 9, minute: 35, side: -1, stop: 18, target: 36 },
  { day: 12, hour: 15, minute: 15, side: -1, stop: 18, target: 36 },
  { day: 13, hour: 15, minute: 25, side: -1, stop: 15, target: 30 },
  { day: 17, hour: 11, minute: 5, side: 1, stop: 22, target: 44 },
  { day: 18, hour: 9, minute: 15, side: 1, stop: 18, target: 36 },
  { day: 20, hour: 17, minute: 35, side: 1, stop: 15, target: 45, closeAfterHours: 9 },
  { day: 25, hour: 9, minute: 25, side: 1, stop: 18, target: 38, breakEvenAt: 30 },
];

const FIRST_ID = 41;
const RISK_DOLLARS = 75;
const DOLLARS_PER_PIP = 10;
const COMMISSION_PER_LOT = 2 * COMMISSION_PER_SIDE;
/** How often the distances are measured, in steps. */
const SAMPLE = 0.25;

function play(plan: Plan, id: number): JournalEntry {
  const { side, stop, target } = plan;
  const start = stepAt(2025, 3, plan.day, plan.hour, plan.minute);
  const engine = new ReplayEngine(start);
  const riskPerLot = stop * DOLLARS_PER_PIP + COMMISSION_PER_LOT;
  const lots = Math.round((RISK_DOLLARS / riskPerLot) * 100) / 100;
  const position = engine.open(side, lots, stop, target);
  const order = { ...position, id };
  const { history } = engine.account;

  let against = 0;
  let inFavour = 0;
  while (!history.length) {
    engine.advance(engine.step + SAMPLE, false);
    if (history.length) break;
    const pips = ((engine.exitPrice(position) - position.open) * side) / PIP;
    against = Math.min(against, pips);
    inFavour = Math.max(inFavour, pips);
    if (plan.breakEvenAt && pips > plan.breakEvenAt) position.stop = position.open;
    if (plan.closeAfterHours && engine.step >= start + plan.closeAfterHours * STEPS_PER_HOUR)
      engine.close(position, engine.exitPrice(position), "Closed by hand");
  }

  const trade = { ...history[0], id };
  const resultPips = ((trade.close - trade.open) * side) / PIP;
  return {
    trade,
    order,
    against: Math.max(0, -Math.min(against, resultPips)),
    inFavour: Math.max(0, inFavour, resultPips),
    r: trade.net / (riskPerLot * lots),
    commission: COMMISSION_PER_LOT * lots,
    minutes: (timeAt(trade.closedAt) - timeAt(trade.openedAt)) / 6e4,
  };
}

export const journalEntries = (): JournalEntry[] => PLANS.map((plan, i) => play(plan, FIRST_ID + i));
