import { brandGradient, COLORS } from "./palette";

type Ctx = CanvasRenderingContext2D;

/** Canvases are drawn at up to twice the CSS size; more than that costs time nobody can see. */
export const pixelRatio = () => Math.min(2, devicePixelRatio || 1);

/** Half-pixel positions keep one-pixel lines sharp. */
export const crisp = (value: number) => Math.round(value) + 0.5;

/** Canvas text uses the page's own font, whatever name the font loader gave it. */
export const canvasFont = (canvas: HTMLCanvasElement) => "12px " + getComputedStyle(canvas).fontFamily;

export function line(ctx: Ctx, x1: number, y1: number, x2: number, y2: number) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

export function polyline(ctx: Ctx, points: [number, number][]) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
}

export function dot(ctx: Ctx, x: number, y: number, radius: number, style: "fill" | "stroke" = "fill") {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 7);
  ctx[style]();
}

export function triangle(ctx: Ctx, x: number, tip: number, base: number) {
  ctx.beginPath();
  ctx.moveTo(x, tip);
  ctx.lineTo(x - 5, base);
  ctx.lineTo(x + 5, base);
  ctx.fill();
}

/** A candle body with its wick. `toY` turns a price into a height on the canvas. */
export function candle(
  ctx: Ctx,
  x: number,
  bodyWidth: number,
  [open, high, low, close]: [number, number, number, number],
  toY: (price: number) => number,
) {
  const left = Math.round(x);
  const wickTop = toY(high);
  const bodyTop = toY(Math.max(open, close));
  const bodyBottom = toY(Math.min(open, close));
  ctx.fillStyle = close >= open ? COLORS.candleUp : COLORS.candleDown;
  ctx.fillRect(left, wickTop, 1, Math.max(1, toY(low) - wickTop));
  ctx.fillRect(left - Math.floor(bodyWidth / 2), bodyTop, bodyWidth, Math.max(1, bodyBottom - bodyTop));
}

/** The vertical line that marks the present moment. */
export function playhead(ctx: Ctx, x: number, height: number) {
  ctx.strokeStyle = brandGradient(ctx, 0, 0, 0, height);
  ctx.lineWidth = 1.5;
  line(ctx, x, 0, x, height);
  ctx.lineWidth = 1;
  ctx.fillStyle = COLORS.ink;
  triangle(ctx, x, 7, 0);
}
