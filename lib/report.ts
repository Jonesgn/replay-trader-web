import { dollars, fullDate, percent, riskMultiple } from "./format";
import { DAY_MS } from "./market";
import { seededRandom } from "./random";
import type { Side } from "./replay-engine";

/** Three years of generated trades. Every figure in the report section is computed from them. */
export interface SampleTrade {
  time: number;
  hour: number;
  weekday: number;
  side: Side;
  profit: number;
  /** Result as a multiple of the amount at risk. */
  r: number;
  reason: "Target" | "Stop" | "Closed by hand";
}

interface SampleDay {
  time: number;
  open: number;
  close: number;
  low: number;
}

export interface CurvePoint {
  time: number;
  balance: number;
  /** Distance from the peak so far, as a negative share. */
  drawdown: number;
}

export interface PeriodReport {
  metrics: { label: string; value: string; detail: string }[];
  points: CurvePoint[];
}

export const YEARS = [2022, 2023, 2024];
export const TRADING_HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19];
const STARTING_BALANCE = 1e4;
const RISK = 0.005;
const TRADING_DAYS_PER_YEAR = 252;

/* how often the sample strategy trades at each hour, and how much better or worse it does */
const FREQUENCY = [5, 9, 9, 7, 4, 4, 7, 11, 12, 10, 6, 5];
const EDGE = [0.03, 0.07, 0.07, 0.05, -0.02, -0.05, 0.03, 0.1, 0.12, 0.09, -0.04, -0.1];

function generateHistory() {
  const random = seededRandom(522);
  const totalFrequency = sum(FREQUENCY);
  const trades: SampleTrade[] = [];
  const days: SampleDay[] = [];
  let balance = STARTING_BALANCE;

  for (let time = Date.UTC(2022, 0, 3); time < Date.UTC(2025, 0, 1); time += DAY_MS) {
    const weekday = new Date(time).getUTCDay();
    if (weekday < 1 || weekday > 5) continue;
    const open = balance;
    let low = balance;

    if (random() < 0.5) {
      let pick = random() * totalFrequency;
      let slot = 0;
      while ((pick -= FREQUENCY[slot]) > 0) slot++;

      const side: Side = random() < 0.54 ? 1 : -1;
      const target = random() < 0.24 ? 2.9 : 1.92;
      const handClose = random() < 0.2;
      const weekdayEdge = weekday === 5 ? -0.13 : weekday === 1 ? -0.02 : 0.03;
      const winChance =
        0.375 + EDGE[slot] + weekdayEdge + (side > 0 ? 0.03 : -0.04) - (target > 2 ? 0.08 : 0);

      let reason: SampleTrade["reason"];
      let r: number;
      if (handClose) {
        reason = "Closed by hand";
        r = random() < 0.5 ? 0.25 + random() * 1.1 : -(0.2 + random() * 0.6);
      } else if (random() < winChance) {
        reason = "Target";
        r = target + (random() - 0.5) * 0.06;
      } else {
        reason = "Stop";
        /* some stops were moved to break-even, a few slipped, most cost what was planned */
        if (random() < 0.13) r = -0.04 - random() * 0.06;
        else if (random() < 0.02) r = -1.6 - random() * 0.3;
        else r = -1 - random() * 0.03;
      }

      const profit = balance * RISK * r;
      balance += profit;
      trades.push({ time, hour: TRADING_HOURS[slot], weekday, side, profit, r, reason });
      low = Math.min(low, balance, open - open * RISK * random() * 0.8);
    }
    days.push({ time, open, close: balance, low });
  }
  return { trades, days };
}

export const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
export const totalProfit = (trades: SampleTrade[]) => sum(trades.map((trade) => trade.profit));
export const winners = (trades: SampleTrade[]) => trades.filter((trade) => trade.profit > 0);
export const losers = (trades: SampleTrade[]) => trades.filter((trade) => trade.profit <= 0);
export const averageOf = (trades: SampleTrade[], key: "profit" | "r") =>
  sum(trades.map((trade) => trade[key])) / trades.length;
export const profitFactor = (trades: SampleTrade[]) =>
  (totalProfit(winners(trades)) / -totalProfit(losers(trades))).toFixed(2);

const yearOf = (time: number) => new Date(time).getUTCFullYear();
const squares = (values: number[]) => sum(values.map((value) => value ** 2));

export const { trades: TRADES, days: DAYS } = generateHistory();

/** The report for one year, or for the whole period without one. */
export function reportFor(year?: number): PeriodReport {
  const inPeriod = ({ time }: { time: number }) => !year || yearOf(time) === year;
  const days = DAYS.filter(inPeriod);
  const trades = TRADES.filter(inPeriod);
  const start = days[0].open;
  const net = days[days.length - 1].close - start;

  let peak = start;
  let deepest = { drawdown: 0, amount: 0 };
  let worstDay = { change: 0, time: 0 };
  const points: CurvePoint[] = [];
  for (const day of days) {
    if (day.low / day.open - 1 < worstDay.change)
      worstDay = { change: day.low / day.open - 1, time: day.time };
    const drawdown = Math.min(0, day.low / peak - 1);
    if (drawdown < deepest.drawdown) deepest = { drawdown, amount: day.low - peak };
    peak = Math.max(peak, day.close);
    points.push({ time: day.time, balance: day.close, drawdown });
  }

  const returns = days.map((day) => day.close / day.open - 1);
  const mean = sum(returns) / returns.length;
  const deviation = Math.sqrt(squares(returns.map((value) => value - mean)) / (returns.length - 1));
  const downside = Math.sqrt(squares(returns.map((value) => Math.min(0, value))) / returns.length);
  const annualize = Math.sqrt(TRADING_DAYS_PER_YEAR);
  const years = year ? 1 : YEARS.length;

  return {
    points,
    metrics: [
      { label: "Net profit", value: dollars(net), detail: `from ${dollars(start)}` },
      { label: "Profit factor", value: profitFactor(trades), detail: "profits ÷ losses" },
      {
        label: "Win rate",
        value: percent(winners(trades).length / trades.length),
        detail: `${trades.length} trades`,
      },
      {
        label: "Average trade",
        value: dollars(averageOf(trades, "profit"), true),
        detail: `${riskMultiple(averageOf(trades, "r"), 2)} per trade`,
      },
      {
        label: "Max drawdown",
        value: percent(deepest.drawdown),
        detail: `${dollars(deepest.amount)} from the peak`,
      },
      { label: "Worst day", value: percent(worstDay.change), detail: fullDate(worstDay.time) },
      {
        label: "Sharpe ratio",
        value: ((mean / deviation) * annualize).toFixed(2),
        detail: `Sortino ${((mean / downside) * annualize).toFixed(2)}`,
      },
      {
        label: "Annual return",
        value: percent((1 + net / start) ** (1 / years) - 1),
        detail: year ? `in ${year}` : `compounded, ${years} years`,
      },
    ],
  };
}

const CURVE_WIDTH = 1000;

/** SVG paths for the equity curve and the drawdown under it. */
export function curvePaths(points: CurvePoint[]) {
  const balances = points.map((point) => point.balance);
  const low = Math.min(...balances);
  const high = Math.max(...balances);
  const deepest = Math.min(...points.map((point) => point.drawdown));
  const x = (i: number) => ((i / (points.length - 1)) * CURVE_WIDTH).toFixed(1);
  const equity = points.map(
    ({ balance }, i) => `${x(i)} ${(250 - ((balance - low) / (high - low)) * 205).toFixed(1)}`,
  );
  const drawdown = points.map((point, i) => `${x(i)} ${((point.drawdown / deepest) * 76).toFixed(1)}`);
  return {
    line: `M${equity.join("L")}`,
    area: `M0 270L${equity.join("L")}L1000 270Z`,
    drawdown: `M0 0L${drawdown.join("L")}L1000 0Z`,
  };
}

export interface MonthlyRow {
  year: number;
  /** Returns in percent; null for a month without trading days. */
  months: (number | null)[];
  total: number;
}

const returnOver = (days: SampleDay[]) => (days[days.length - 1].close / days[0].open - 1) * 100;

export const monthlyReturns = (): MonthlyRow[] =>
  YEARS.map((year) => {
    const days = DAYS.filter((day) => yearOf(day.time) === year);
    const months = Array.from({ length: 12 }, (_, month) => {
      const inMonth = days.filter((day) => new Date(day.time).getUTCMonth() === month);
      return inMonth.length ? returnOver(inMonth) : null;
    });
    return { year, months, total: returnOver(days) };
  });
