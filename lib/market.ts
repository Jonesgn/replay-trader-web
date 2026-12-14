import { clockTime, dayMonth, WEEKDAYS } from "./format";
import { gaussian, seededRandom } from "./random";

/**
 * A generated EURUSD market: five-minute bars, weekdays only.
 *
 * Time is measured in steps. One step is a third of a bar, because price walks
 * open, low, high, close when the bar rises and open, high, low, close when it falls.
 */
export const DAY_MS = 864e5;
export const PIP = 1e-4;
export const SPREAD = 2e-5;
export const BARS_PER_DAY = 288;
export const STEPS_PER_BAR = 3;
export const STEPS_PER_HOUR = 36;
export const STEPS_PER_DAY = BARS_PER_DAY * STEPS_PER_BAR;

const BAR_MS = 3e5;
/** Keeps a step that sits on a boundary from falling into the bar before it. */
const EPSILON = 1e-7;

export interface BarSeries {
  open: Float64Array;
  high: Float64Array;
  low: Float64Array;
  close: Float64Array;
}

export interface LiveBar {
  index: number;
  open: number;
  high: number;
  low: number;
  close: number;
}

export interface NewsEvent {
  step: number;
  name: string;
  highImpact: boolean;
}

const tradingDays: number[] = [];
for (let time = Date.UTC(2024, 8, 2); time < Date.UTC(2025, 6, 5); time += DAY_MS) {
  const weekday = new Date(time).getUTCDay();
  if (weekday > 0 && weekday < 6) tradingDays.push(time);
}

export const BAR_COUNT = tradingDays.length * BARS_PER_DAY;

const emptySeries = (length: number): BarSeries => ({
  open: new Float64Array(length),
  high: new Float64Array(length),
  low: new Float64Array(length),
  close: new Float64Array(length),
});

export function stepAt(year: number, month: number, day: number, hour = 0, minute = 0) {
  const midnight = Date.UTC(year, month - 1, day);
  const dayIndex = tradingDays.findIndex((time) => time >= midnight);
  return (dayIndex * BARS_PER_DAY + (hour * 60 + minute) / 5) * STEPS_PER_BAR;
}

const CALENDAR: [number, number, number, number, number, string, 1 | 2][] = [
  [2025, 2, 7, 15, 30, "Nonfarm payrolls", 2],
  [2025, 2, 12, 15, 30, "CPI", 2],
  [2025, 3, 3, 17, 0, "ISM manufacturing", 1],
  [2025, 3, 5, 17, 0, "ISM services", 1],
  [2025, 3, 6, 15, 15, "ECB rate", 2],
  [2025, 3, 7, 15, 30, "Nonfarm payrolls", 2],
  [2025, 3, 12, 15, 30, "CPI", 2],
  [2025, 3, 19, 21, 0, "Fed rate", 2],
  [2025, 4, 4, 15, 30, "Nonfarm payrolls", 2],
  [2025, 4, 10, 15, 30, "CPI", 2],
  [2025, 4, 17, 15, 15, "ECB rate", 2],
  [2025, 5, 2, 15, 30, "Nonfarm payrolls", 2],
  [2025, 5, 7, 21, 0, "Fed rate", 2],
  [2025, 5, 13, 15, 30, "CPI", 2],
  [2025, 6, 5, 15, 15, "ECB rate", 2],
  [2025, 6, 6, 15, 30, "Nonfarm payrolls", 2],
  [2025, 6, 11, 15, 30, "CPI", 2],
  [2025, 6, 18, 21, 0, "Fed rate", 2],
];

export const NEWS: NewsEvent[] = CALENDAR.map(([year, month, day, hour, minute, name, impact]) => ({
  step: stepAt(year, month, day, hour, minute),
  name,
  highImpact: impact > 1,
}));

/** Typical five-minute move by hour of the day, in pips. */
const volatility = (hour: number) =>
  hour < 8 ? 0.95 : hour < 12 ? 2.3 : hour < 15 ? 1.8 : hour < 19 ? 2.7 : hour < 22 ? 1.3 : 0.7;

function generateMarket(): BarSeries {
  const random = seededRandom(20);
  const series = emptySeries(BAR_COUNT);
  const impactAt = new Map(NEWS.map((event) => [event.step / STEPS_PER_BAR, event.highImpact ? 2 : 1]));
  let last = 1.0612;
  let trend = 0;
  let heat = 0;

  for (let i = 0; i < BAR_COUNT; i++) {
    const hour = (i % BARS_PER_DAY) / 12;
    if (i % 72 === 0) trend = trend * 0.8 + gaussian(random) * 0.085;
    heat = impactAt.get(i) ?? heat;
    const spread = volatility(hour) * (1 + heat * 1.5) * PIP;
    heat *= 0.86;

    const open = last;
    const drift = (trend + (1.066 - last) * 9) * PIP * (hour < 8 ? 0.6 : 1.3);
    const close = open + gaussian(random) * spread + drift;
    series.open[i] = open;
    series.close[i] = close;
    series.high[i] = Math.max(open, close) + Math.abs(gaussian(random)) * spread * 0.5;
    series.low[i] = Math.min(open, close) - Math.abs(gaussian(random)) * spread * 0.5;
    last = close;
  }
  return series;
}

const market = generateMarket();

/** Price at one of the four corners (0 to 3) a bar walks through. */
function corner(bar: number, position: number) {
  if (position === 0) return market.open[bar];
  if (position === 3) return market.close[bar];
  const rising = market.close[bar] >= market.open[bar];
  return (position === 1) === rising ? market.low[bar] : market.high[bar];
}

export function priceAt(step: number) {
  const whole = Math.floor(step + EPSILON);
  const bar = Math.floor(whole / STEPS_PER_BAR);
  if (bar >= BAR_COUNT) return market.close[BAR_COUNT - 1];
  const position = whole - bar * STEPS_PER_BAR;
  const from = corner(bar, position);
  return from + (corner(bar, position + 1) - from) * Math.max(0, step - whole);
}

export function timeAt(step: number) {
  const bar = Math.min(BAR_COUNT - 1, Math.floor(step / STEPS_PER_BAR + EPSILON));
  const within = (step / STEPS_PER_BAR - bar) * BAR_MS;
  return (
    tradingDays[Math.floor(bar / BARS_PER_DAY)] +
    (bar % BARS_PER_DAY) * BAR_MS +
    Math.min(BAR_MS - 1, Math.max(0, within))
  );
}

/** Mon 3 Mar 2025, 09:00 */
export function stamp(step: number) {
  const date = new Date(timeAt(step));
  return `${WEEKDAYS[date.getUTCDay()]} ${dayMonth(date)} ${date.getUTCFullYear()}, ${clockTime(date)}`;
}

/** Index of the candle a step belongs to, when a candle holds `size` five-minute bars. */
export const candleIndex = (step: number, size: number) => Math.floor(step / STEPS_PER_BAR / size + EPSILON);

const seriesBySize = new Map<number, BarSeries>();

export function candles(size: number): BarSeries {
  const cached = seriesBySize.get(size);
  if (cached) return cached;

  const series = emptySeries(Math.floor(BAR_COUNT / size));
  for (let k = 0; k < series.open.length; k++) {
    const first = k * size;
    const last = first + size - 1;
    let high = -Infinity;
    let low = Infinity;
    for (let i = first; i <= last; i++) {
      high = Math.max(high, market.high[i]);
      low = Math.min(low, market.low[i]);
    }
    series.open[k] = market.open[first];
    series.close[k] = market.close[last];
    series.high[k] = high;
    series.low[k] = low;
  }
  seriesBySize.set(size, series);
  return series;
}

/** The candle still forming at `step`, built only from prices the clock has reached. */
export function liveCandle(step: number, size: number): LiveBar {
  const whole = Math.floor(step + EPSILON);
  const bar = Math.floor(whole / STEPS_PER_BAR);
  const index = Math.floor(bar / size);
  const close = priceAt(step);
  let high = close;
  let low = close;
  for (let i = index * size; i < bar; i++) {
    high = Math.max(high, market.high[i]);
    low = Math.min(low, market.low[i]);
  }
  for (let position = 0; position <= whole - bar * STEPS_PER_BAR; position++) {
    const reached = corner(bar, position);
    high = Math.max(high, reached);
    low = Math.min(low, reached);
  }
  return { index, open: market.open[index * size], high, low, close };
}
