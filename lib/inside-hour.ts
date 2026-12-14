import { candle, canvasFont, crisp, dot, line, pixelRatio, playhead, triangle } from "./canvas";
import { money, pad2 } from "./format";
import { brandGradient, COLORS, gainColor, hatch, lossColor, white } from "./palette";
import { seededRandom } from "./random";

/**
 * Two hours that end up as the same hourly candle, though one reaches the stop first
 * and the other the target. Prices are pips from the entry.
 */
const HIGH = 21;
const LOW = -14;
const CLOSE = 11;
const TARGET = 18;
const STOP = -12;
const MINUTES = 60;
export const SAMPLES_PER_MINUTE = 8;
export const HOUR_SAMPLES = MINUTES * SAMPLES_PER_MINUTE;

const LOTS_PER_PIP = 7.9;
const COMMISSION = 4.74;
const TIME_AXIS_HEIGHT = 26;

type Waypoint = [minute: number, pips: number];

interface HourPath {
  /** Price at each sample. */
  prices: number[];
  wins: boolean;
  /** Sample where the trade closes, and where price reaches the other level. */
  closedAt: number;
  otherLevelAt: number;
}

export interface HourReading {
  result: string;
  tone: "" | "gain" | "loss";
  detail: string;
}

/** Candles before the entry: open, high, low, close. */
const EARLIER_HOURS: [number, number, number, number][] = [
  [-9, -3, -11, -5],
  [-5, 2, -8, -1],
  [-1, 5, -4, -3],
  [-3, 3, -7, 1],
  [1, 4, -4, 0],
];

/** A random walk tied to the waypoints at both ends of each stretch. */
function buildPath(seed: number, waypoints: Waypoint[]): HourPath {
  const random = seededRandom(seed);
  const prices = [0];
  for (let i = 1; i < waypoints.length; i++) {
    const [fromMinute, from] = waypoints[i - 1];
    const [toMinute, to] = waypoints[i];
    const samples = (toMinute - fromMinute) * SAMPLES_PER_MINUTE;
    const noise = [0];
    for (let k = 1; k <= samples; k++)
      noise.push(noise[k - 1] + (random() + random() + random() - 1.5) * 0.95);
    for (let k = 1; k <= samples; k++) {
      const price = from + ((to - from) * k) / samples + noise[k] - (noise[samples] * k) / samples;
      prices.push(Math.max(LOW, Math.min(HIGH, price)));
    }
  }
  const targetAt = prices.findIndex((price) => price >= TARGET);
  const stopAt = prices.findIndex((price) => price <= STOP);
  return {
    prices,
    wins: targetAt < stopAt,
    closedAt: Math.min(targetAt, stopAt),
    otherLevelAt: Math.max(targetAt, stopAt),
  };
}

const PATHS: HourPath[] = [
  buildPath(11, [
    [0, 0],
    [6, 4],
    [12, -5],
    [18, LOW],
    [25, -5],
    [32, 4],
    [39, 9],
    [47, HIGH],
    [53, 14],
    [60, CLOSE],
  ]),
  buildPath(23, [
    [0, 0],
    [5, -3],
    [13, 8],
    [21, HIGH],
    [29, 10],
    [37, 1],
    [45, LOW],
    [52, -2],
    [60, CLOSE],
  ]),
];
export const HOUR_OUTCOMES = ["Stop first", "Target first"];

const timeOf = (sample: number) =>
  sample < HOUR_SAMPLES ? "14:" + pad2(Math.floor(sample / SAMPLES_PER_MINUTE)) : "15:00";

export function readHour(outcome: number, sample: number): HourReading {
  const { prices, wins, closedAt, otherLevelAt } = PATHS[outcome];
  const result = (pips: number) => money(pips * LOTS_PER_PIP - COMMISSION, true);
  if (sample < closedAt)
    return { result: result(prices[sample]), tone: "", detail: "Trade open, " + timeOf(sample) };

  const closed = `${wins ? "Target" : "Stop"} hit at ${timeOf(closedAt)}`;
  const later = `. Price reached the ${wins ? "stop" : "target"} at ${timeOf(otherLevelAt)}, after the trade had closed`;
  return {
    result: result(wins ? TARGET : STOP),
    tone: wins ? "gain" : "loss",
    detail: sample < otherLevelAt ? closed : closed + later,
  };
}

/** Clears the canvas, draws the three price levels and returns what both charts share. */
function prepare(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!;
  const ratio = pixelRatio();
  const width = canvas.clientWidth;
  const height = canvas.clientHeight - TIME_AXIS_HEIGHT;
  const pixelWidth = Math.round(width * ratio);
  const pixelHeight = Math.round(canvas.clientHeight * ratio);
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }
  const y = (pips: number) => ((HIGH + 6 - pips) / (HIGH - LOW + 12)) * height;

  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, width, canvas.clientHeight);
  ctx.font = canvasFont(canvas);
  ctx.textBaseline = "middle";
  ctx.lineWidth = 1;
  const levels: [number, string, number[]][] = [
    [0, white(0.32), []],
    [TARGET, gainColor(0.75), [5, 4]],
    [STOP, lossColor(0.75), [5, 4]],
  ];
  for (const [pips, color, dash] of levels) {
    ctx.strokeStyle = color;
    ctx.setLineDash(dash);
    line(ctx, 0, crisp(y(pips)), width, crisp(y(pips)));
  }
  ctx.setLineDash([]);

  const timeLabel = (x: number, text: string, align: CanvasTextAlign = "center") => {
    ctx.textAlign = align;
    ctx.fillStyle = COLORS.axis;
    ctx.fillText(text, x, height + 14);
  };
  return { ctx, width, height, y, timeLabel };
}

/** The hourly candle, which looks the same for both outcomes. */
export function drawHourlyCandle(canvas: HTMLCanvasElement) {
  const { ctx, width, height, y, timeLabel } = prepare(canvas);
  const slot = Math.min(46, width / 7.2);
  const lastX = width - slot * 1.15;
  const bodyWidth = Math.round(slot * 0.56) | 1;
  const x = (index: number) => lastX - (EARLIER_HOURS.length - index) * slot;

  ctx.fillStyle = brandGradient(ctx, 0, 0, 0, height, 0.12);
  ctx.fillRect(lastX - slot / 2, 0, slot, height);
  EARLIER_HOURS.forEach((prices, i) => candle(ctx, x(i), bodyWidth, prices, y));
  candle(ctx, lastX, bodyWidth, [0, HIGH, LOW, CLOSE], y);
  for (const i of [1, 3, 5]) timeLabel(x(i), `${9 + i}:00`);

  ctx.textAlign = "left";
  ctx.fillStyle = COLORS.gain;
  ctx.fillText("Target", 14, y(TARGET) - 11);
  ctx.fillStyle = COLORS.loss;
  ctx.fillText("Stop", 14, y(STOP) + 12);
}

/** The same hour in one-minute candles, up to `sample`. */
export function drawMinuteCandles(canvas: HTMLCanvasElement, outcome: number, sample: number) {
  const path = PATHS[outcome];
  const { ctx, width, height, y, timeLabel } = prepare(canvas);
  const slot = (width - 32) / MINUTES;
  const bodyWidth = Math.max(2, Math.round(slot * 0.62));
  const x = (minute: number) => 16 + minute * slot;
  const sampleX = (at: number) => x(at / SAMPLES_PER_MINUTE);
  const running = sample < HOUR_SAMPLES;

  if (running) {
    ctx.fillStyle = hatch(ctx);
    ctx.fillRect(sampleX(sample), 0, width - sampleX(sample), height);
  }

  for (let start = 0; start < Math.max(1, sample); start += SAMPLES_PER_MINUTE) {
    const prices = path.prices.slice(start, Math.min(sample, start + SAMPLES_PER_MINUTE) + 1);
    ctx.globalAlpha = start >= path.closedAt ? 0.36 : 1;
    candle(
      ctx,
      x(start / SAMPLES_PER_MINUTE + 0.5),
      bodyWidth,
      [prices[0], Math.max(...prices), Math.min(...prices), prices[prices.length - 1]],
      y,
    );
  }
  ctx.globalAlpha = 1;

  ctx.fillStyle = COLORS.buyMark;
  triangle(ctx, x(0), y(0) + 3, y(0) + 12);

  if (sample >= path.closedAt) {
    const exitX = sampleX(path.closedAt);
    const exitY = y(path.wins ? TARGET : STOP);
    ctx.strokeStyle = ctx.fillStyle = path.wins ? COLORS.gain : COLORS.loss;
    ctx.setLineDash([3, 3]);
    line(ctx, x(0), y(0), exitX, exitY);
    ctx.setLineDash([]);
    dot(ctx, exitX, exitY, 4.5);
    ctx.textAlign = "right";
    ctx.fillText(timeOf(path.closedAt), exitX - 10, exitY + (path.wins ? -11 : 12));
  }
  if (sample >= path.otherLevelAt) {
    const otherX = sampleX(path.otherLevelAt);
    const otherY = y(path.wins ? STOP : TARGET);
    ctx.strokeStyle = ctx.fillStyle = COLORS.neutral;
    dot(ctx, otherX, otherY, 4.5, "stroke");
    ctx.textAlign = "right";
    ctx.fillText(timeOf(path.otherLevelAt), otherX - 10, otherY + (path.wins ? 12 : -11));
  }

  for (const minute of [15, 30, 45]) timeLabel(x(minute), "14:" + minute);
  timeLabel(16, "14:00", "left");
  timeLabel(width - 16, "15:00", "right");
  if (running) playhead(ctx, crisp(sampleX(sample)), height);
}
