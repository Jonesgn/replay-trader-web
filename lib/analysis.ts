import { dollars, pad2, percent, riskMultiple } from "./format";
import { averageOf, losers, profitFactor, totalProfit, TRADES, TRADING_HOURS, winners } from "./report";
import type { SampleTrade } from "./report";

/**
 * The same trades split five ways. The views are plain data, already measured and
 * formatted, so the page can work them out on the server and send only the result.
 */
interface ViewText {
  question: string;
  title: string;
  /** What the split shows, in a sentence. */
  conclusion: string;
}

export interface Column {
  label: string;
  /** Full reading, shown on hover and focus. */
  reading: string;
  top: number;
  height: number;
  negative: boolean;
  fill: string;
  caption?: { text: string; top: string };
}

export interface ColumnsView extends ViewText {
  kind: "columns";
  gridLines: { text: string; top: number; isZero: boolean }[];
  columns: Column[];
  /** Hides every other label on small screens. */
  manyLabels: boolean;
  defaultReading: string;
}

export interface RowsView extends ViewText {
  kind: "rows";
  heading: string;
  showAverage: boolean;
  /** Where zero sits along the bars, in percent. */
  zero: number;
  rows: {
    name: string;
    trades: number;
    winRate: string;
    average: string;
    net: string;
    bar: { left: number; width: number; negative: boolean };
  }[];
}

export interface CompareView extends ViewText {
  kind: "compare";
  headings: [string, string];
  rows: { measure: string; values: [string, string] }[];
}

export type AnalysisView = ColumnsView | RowsView | CompareView;

export const ALL_TRADES = `${TRADES.length} trades, all years`;

const GAIN = "linear-gradient(0deg, #3a72f0, #4fc38a)";
const LOSS = "#f0717d";
const FLAT = "#5b5f67";

const winRate = (trades: SampleTrade[]) => percent(winners(trades).length / trades.length, 0);

const GRID_STEPS = [10, 20, 50, 100, 200, 250, 500, 1e3, 2e3, 5e3];

/** Columns around a zero line. The highest and the lowest carry their value. */
function layoutColumns(
  points: { label: string; value: number; reading: string; fill?: string }[],
  format: (value: number, plus?: boolean) => string,
) {
  const values = points.map((point) => point.value);
  const min = Math.min(0, ...values);
  const max = Math.max(0, ...values);
  const range = max - min;
  const step = GRID_STEPS.find((size) => (range * 1.02) / size <= 5.2) ?? range;
  const bottom = min < 0 ? min - range * 0.1 : 0;
  const top = max + range * 0.1;
  const toTop = (value: number) => ((top - value) / (top - bottom)) * 100;
  const highest = values.indexOf(Math.max(...values));
  const lowest = values.indexOf(Math.min(...values));

  const gridLines: ColumnsView["gridLines"] = [];
  for (let value = Math.ceil(bottom / step) * step; value <= top; value += step)
    gridLines.push({ text: format(value), top: toTop(value), isZero: !value });

  const columns = points.map(({ label, value, reading, fill }, i): Column => {
    const negative = value < 0;
    const end = toTop(value);
    const labelled = i === highest || (i === lowest && negative);
    return {
      label,
      reading,
      top: negative ? toTop(0) : end,
      height: Math.abs(end - toTop(0)),
      negative,
      fill: fill ?? (negative ? LOSS : GAIN),
      caption: labelled
        ? { text: format(value, true), top: `calc(${end}% + ${negative ? 4 : -21}px)` }
        : undefined,
    };
  });
  return { gridLines, columns, defaultReading: points[highest].reading };
}

function layoutRows(groups: [string, SampleTrade[]][]): Pick<RowsView, "zero" | "rows"> {
  const totals = groups.map(([, trades]) => totalProfit(trades));
  const min = Math.min(0, ...totals);
  const range = Math.max(0, ...totals) - min;
  return {
    zero: (-min / range) * 100,
    rows: groups.map(([name, trades], i) => ({
      name,
      trades: trades.length,
      winRate: winRate(trades),
      average: dollars(averageOf(trades, "profit"), true),
      net: dollars(totals[i], true),
      bar: {
        left: ((Math.min(0, totals[i]) - min) / range) * 100,
        width: (Math.abs(totals[i]) / range) * 100,
        negative: totals[i] < 0,
      },
    })),
  };
}

function byHour(): ColumnsView {
  const groups = TRADING_HOURS.map((hour) => TRADES.filter((trade) => trade.hour === hour));
  const totals = groups.map(totalProfit);
  const windowTotal = (start: number) => totals[start] + totals[start + 1] + totals[start + 2];
  let best = 0;
  for (let start = 1; start < totals.length - 2; start++)
    if (windowTotal(start) > windowTotal(best)) best = start;
  const inWindow = windowTotal(best);
  const outside = Math.round(totalProfit(TRADES)) - Math.round(inWindow);

  return {
    kind: "columns",
    question: "What time of day works for me?",
    title: "Net result by entry hour, server time",
    conclusion: `In this sample, entries from ${pad2(TRADING_HOURS[best])}:00 to ${pad2(TRADING_HOURS[best + 2])}:59 made ${dollars(inWindow)}. The other nine hours together made ${dollars(outside)}.`,
    manyLabels: true,
    ...layoutColumns(
      TRADING_HOURS.map((hour, i) => ({
        label: pad2(hour),
        value: totals[i],
        reading: `${pad2(hour)}:00 to ${pad2(hour)}:59: ${dollars(totals[i], true)}, ${groups[i].length} trades, ${winRate(groups[i])} won`,
      })),
      dollars,
    ),
  };
}

function byWeekday(): RowsView {
  const names = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
  const groups = names.map((name, i): [string, SampleTrade[]] => [
    name,
    TRADES.filter((trade) => trade.weekday === i + 1),
  ]);
  const friday = totalProfit(groups[4][1]);
  const otherDays = Math.round(totalProfit(TRADES)) - Math.round(friday);
  return {
    kind: "rows",
    question: "Which weekday costs me money?",
    title: "Net result by weekday of entry",
    conclusion: `In this sample, Monday to Thursday made ${dollars(otherDays)} and Friday gave ${dollars(-friday)} of it back.`,
    heading: "Weekday",
    showAverage: false,
    ...layoutRows(groups),
  };
}

function bySide(): CompareView {
  const buys = TRADES.filter((trade) => trade.side > 0);
  const sells = TRADES.filter((trade) => trade.side < 0);
  const profits = (trades: SampleTrade[]) => trades.map((trade) => trade.profit);
  const measures: [string, (trades: SampleTrade[]) => string][] = [
    ["Trades", (trades) => String(trades.length)],
    ["Win rate", (trades) => percent(winners(trades).length / trades.length)],
    ["Net result", (trades) => dollars(totalProfit(trades), true)],
    ["Profit factor", profitFactor],
    ["Average trade", (trades) => dollars(averageOf(trades, "profit"), true)],
    ["Average R", (trades) => riskMultiple(averageOf(trades, "r"), 2)],
    ["Largest win", (trades) => dollars(Math.max(...profits(trades)), true)],
    ["Largest loss", (trades) => dollars(Math.min(...profits(trades)))],
  ];
  return {
    kind: "compare",
    question: "Am I better at buying or selling?",
    title: "Buys and sells side by side",
    conclusion: `In this sample, buys made ${dollars(totalProfit(buys))} and sells ${dollars(totalProfit(sells))}, so most of the profit came from one side.`,
    headings: ["Buys", "Sells"],
    rows: measures.map(([measure, read]) => ({ measure, values: [read(buys), read(sells)] })),
  };
}

function byExit(): RowsView {
  const reasons = ["Target", "Stop", "Closed by hand"] as const;
  const groups = reasons.map((reason): [string, SampleTrade[]] => [
    reason,
    TRADES.filter((trade) => trade.reason === reason),
  ]);
  return {
    kind: "rows",
    question: "How do my exits perform?",
    title: "Net result by exit reason",
    conclusion: `In this sample, trades closed by hand averaged ${dollars(averageOf(groups[2][1], "profit"))} each. The whole strategy averaged ${dollars(averageOf(TRADES, "profit"))}.`,
    heading: "Exit",
    showAverage: true,
    ...layoutRows(groups),
  };
}

function bySize(): ColumnsView {
  const bins = [
    { upTo: -1.5, label: "<−1.5", name: "worse than −1.5R", fill: LOSS },
    { upTo: -0.5, label: "−1", name: "around −1R", fill: LOSS },
    { upTo: 0.5, label: "0", name: "around break-even", fill: FLAT },
    { upTo: 1.5, label: "+1", name: "around +1R", fill: GAIN },
    { upTo: 2.5, label: "+2", name: "around +2R", fill: GAIN },
    { upTo: 3.5, label: "+3", name: "around +3R", fill: GAIN },
    { upTo: Infinity, label: ">3.5", name: "above +3.5R", fill: GAIN },
  ];
  const counts = bins.map(() => 0);
  for (const trade of TRADES) counts[bins.findIndex((bin) => trade.r < bin.upTo)]++;
  const averageWin = averageOf(winners(TRADES), "r").toFixed(1);
  const averageLoss = (-averageOf(losers(TRADES), "r")).toFixed(1);
  return {
    kind: "columns",
    question: "Are my winners big enough?",
    title: "Trades by result in R, where 1R is the amount at risk",
    conclusion: `In this sample only ${winRate(TRADES)} of the trades win. The average win is ${averageWin}R and the average loss ${averageLoss}R, which is why it still ends in profit.`,
    manyLabels: false,
    ...layoutColumns(
      bins.map(({ label, name, fill }, i) => ({
        label,
        fill,
        value: counts[i],
        reading: `${counts[i]} trades ${name}`,
      })),
      String,
    ),
  };
}

export const analysisViews = (): AnalysisView[] => [byHour(), byWeekday(), bySide(), byExit(), bySize()];
