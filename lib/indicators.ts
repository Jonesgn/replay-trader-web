import { crisp, line, polyline } from "./canvas";
import { PIP } from "./market";
import { brandGradient, COLORS, gainColor, lossColor, white } from "./palette";
import type { PlotArea } from "./replay-chart";

/**
 * Indicators for the "your setup" chart. Like the real product, they only read
 * candles the replay clock has already reached.
 */
export type IndicatorId = "averages" | "bands" | "zones" | "rsi";
/** 0 is off and 1 is on; values in between are a switch fading in or out. */
export type IndicatorOpacity = Record<IndicatorId, number>;

const VISIBLE = 0.01;
const ZONE_PIVOT = 6;
const ZONES_PER_SIDE = 4;
const ZONE_MIN_HEIGHT = 5 * PIP;
const BAND_PERIOD = 20;
const RSI_PERIOD = 14;
/** Candles read before the first visible one, so the RSI has settled by then. */
const RSI_WARMUP = 80;

const firstVisible = ({ now, visible }: PlotArea) => now.index - visible;

function average({ closeOf }: PlotArea, index: number, period: number) {
  let sum = 0;
  for (let i = index - period + 1; i <= index; i++) sum += closeOf(i);
  return sum / period;
}

function deviation({ closeOf }: PlotArea, index: number, period: number, mean: number) {
  let sum = 0;
  for (let i = index - period + 1; i <= index; i++) sum += (closeOf(i) - mean) ** 2;
  return Math.sqrt(sum / period);
}

function clipped({ ctx, width, height }: PlotArea, draw: () => void) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, width, height);
  ctx.clip();
  draw();
  ctx.restore();
}

export function drawUnderPrices(area: PlotArea, opacity: IndicatorOpacity) {
  clipped(area, () => {
    if (opacity.zones > VISIBLE) drawZones(area, opacity.zones);
    if (opacity.bands > VISIBLE) drawBands(area, opacity.bands);
  });
}

export function drawOverPrices(area: PlotArea, opacity: IndicatorOpacity, paneHeight: number) {
  area.ctx.lineJoin = "round";
  if (opacity.averages > VISIBLE) clipped(area, () => drawAverages(area, opacity.averages));
  if (paneHeight > 6) drawRsi(area, opacity.rsi, paneHeight);
}

/** Supply above a swing high and demand below a swing low, until a candle closes through them. */
function drawZones(area: PlotArea, opacity: number) {
  const { ctx, candles, now, width, x, y, closeOf } = area;
  const found = { supply: 0, demand: 0 };

  const isPivot = (prices: Float64Array, index: number, side: 1 | -1) => {
    for (let i = index - ZONE_PIVOT; i <= index + ZONE_PIVOT; i++)
      if (i !== index && (prices[i] - prices[index]) * side >= 0) return false;
    return true;
  };
  const firstCloseThrough = (index: number, edge: number, side: 1 | -1) => {
    for (let i = index + 1; i <= now.index; i++) if ((closeOf(i) - edge) * side > 0) return i;
    return null;
  };

  for (let i = now.index - ZONE_PIVOT - 1; i > firstVisible(area) - 60 && i > ZONE_PIVOT; i--)
    for (const side of [1, -1] as const) {
      const kind = side > 0 ? "supply" : "demand";
      const prices = side > 0 ? candles.high : candles.low;
      if (found[kind] >= ZONES_PER_SIDE || !isPivot(prices, i, side)) continue;
      found[kind]++;

      const edge = prices[i];
      const body =
        side > 0 ? Math.max(candles.open[i], candles.close[i]) : Math.min(candles.open[i], candles.close[i]);
      const inner =
        side > 0 ? Math.min(body, edge - ZONE_MIN_HEIGHT) : Math.max(body, edge + ZONE_MIN_HEIGHT);
      const brokenAt = firstCloseThrough(i, edge, side);

      const left = x(i);
      const zoneWidth = (brokenAt ? x(brokenAt) : width) - left;
      const top = y(Math.max(edge, inner));
      const zoneHeight = y(Math.min(edge, inner)) - top;
      const color = side > 0 ? lossColor : gainColor;
      ctx.fillStyle = color((brokenAt ? 0.06 : 0.15) * opacity);
      ctx.fillRect(left, top, zoneWidth, zoneHeight);
      ctx.fillStyle = color((brokenAt ? 0.16 : 0.6) * opacity);
      ctx.fillRect(left, side > 0 ? top : top + zoneHeight - 1, zoneWidth, 1);
    }
}

function drawBands(area: PlotArea, opacity: number) {
  const { ctx, now, x, y } = area;
  const upper: [number, number][] = [];
  const lower: [number, number][] = [];
  for (let i = firstVisible(area); i <= now.index; i++) {
    const mean = average(area, i, BAND_PERIOD);
    const spread = deviation(area, i, BAND_PERIOD, mean) * 2;
    upper.push([x(i), y(mean + spread)]);
    lower.push([x(i), y(mean - spread)]);
  }
  ctx.fillStyle = `rgba(58,114,240,${0.1 * opacity})`;
  polyline(ctx, [...upper, ...lower.toReversed()]);
  ctx.fill();
  ctx.strokeStyle = `rgba(92,142,255,${0.85 * opacity})`;
  ctx.lineWidth = 1.2;
  for (const band of [upper, lower]) {
    polyline(ctx, band);
    ctx.stroke();
  }
}

function drawAverages(area: PlotArea, opacity: number) {
  const { ctx, now, width, x, y } = area;
  const drawAverage = (period: number, color: string | CanvasGradient) => {
    const points: [number, number][] = [];
    for (let i = firstVisible(area); i <= now.index; i++) points.push([x(i), y(average(area, i, period))]);
    ctx.strokeStyle = color;
    polyline(ctx, points);
    ctx.stroke();
  };
  ctx.globalAlpha = opacity;
  ctx.lineWidth = 1.6;
  drawAverage(50, brandGradient(ctx, 0, 0, width, 0));
  drawAverage(20, "#d5d7db");
}

function relativeStrength(area: PlotArea) {
  const { now, closeOf } = area;
  const first = firstVisible(area);
  const values: { index: number; value: number }[] = [];
  let gain = 0;
  let loss = 0;
  for (let i = Math.max(RSI_PERIOD + 1, first - RSI_WARMUP); i <= now.index; i++) {
    const change = closeOf(i) - closeOf(i - 1);
    gain = (gain * (RSI_PERIOD - 1) + Math.max(change, 0)) / RSI_PERIOD;
    loss = (loss * (RSI_PERIOD - 1) + Math.max(-change, 0)) / RSI_PERIOD;
    if (i >= first) values.push({ index: i, value: gain + loss ? (100 * gain) / (gain + loss) : 50 });
  }
  return values;
}

/** The RSI in its own window under the prices. */
function drawRsi(area: PlotArea, opacity: number, paneHeight: number) {
  const { ctx, width, height, fullWidth, x } = area;
  const toY = (value: number) => height + 8 + (1 - (value - 12) / 76) * (paneHeight - 12);
  const values = relativeStrength(area);

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, height, fullWidth, paneHeight);
  ctx.clip();
  ctx.globalAlpha = opacity;
  ctx.lineWidth = 1;
  ctx.strokeStyle = white(0.1);
  line(ctx, 0, height + 0.5, fullWidth, height + 0.5);

  ctx.setLineDash([2, 4]);
  ctx.strokeStyle = white(0.2);
  ctx.fillStyle = COLORS.axis;
  ctx.textAlign = "left";
  for (const level of [70, 30]) {
    const levelY = crisp(toY(level));
    line(ctx, 0, levelY, width, levelY);
    ctx.fillText(String(level), width + 9, levelY);
  }
  ctx.setLineDash([]);

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, height, width, paneHeight);
  ctx.clip();
  ctx.strokeStyle = COLORS.gain;
  ctx.lineWidth = 1.5;
  polyline(
    ctx,
    values.map(({ index, value }) => [x(index), toY(value)]),
  );
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = COLORS.label;
  ctx.fillText(`RSI ${RSI_PERIOD}   ${values[values.length - 1].value.toFixed(1)}`, 12, height + 15);
  ctx.restore();
}
