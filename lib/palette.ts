/** Canvas counterparts of the colours in styles/base.css. */
type Rgb = [number, number, number];

export const BRAND: Rgb[] = [
  [169, 199, 255],
  [58, 114, 240],
  [79, 195, 138],
  [242, 196, 109],
  [240, 113, 125],
];
const BRAND_STOPS = [0, 0.26, 0.5, 0.74, 1];

export const COLORS = {
  ink: "#f4f5f6",
  axis: "#7d8189",
  label: "#b9bcc2",
  neutral: "#9b9ea5",
  candleUp: "#eceded",
  candleDown: "#5b5f67",
  buyMark: "#6f9bff",
  gain: "#4fc38a",
  loss: "#f0717d",
  tag: "#17181b",
  tagHover: "#2b2e33",
} as const;

export const white = (alpha: number) => `rgba(255,255,255,${alpha})`;
export const gainColor = (alpha: number) => `rgba(79,195,138,${alpha})`;
export const lossColor = (alpha: number) => `rgba(240,113,125,${alpha})`;

/** The brand gradient along a line, for strokes and fills. */
export function brandGradient(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  alpha = 1,
) {
  const gradient = ctx.createLinearGradient(x1, y1, x2, y2);
  BRAND.forEach((color, i) => gradient.addColorStop(BRAND_STOPS[i], `rgba(${color},${alpha})`));
  return gradient;
}

let hatchTile: HTMLCanvasElement | undefined;

/** Thin diagonal lines: the part of a chart that hasn't happened yet. */
export function hatch(ctx: CanvasRenderingContext2D) {
  if (!hatchTile) {
    hatchTile = document.createElement("canvas");
    hatchTile.width = hatchTile.height = 8;
    const tile = hatchTile.getContext("2d")!;
    tile.strokeStyle = white(0.055);
    tile.beginPath();
    tile.moveTo(-2, 10);
    tile.lineTo(10, -2);
    tile.moveTo(-2, 2);
    tile.lineTo(2, -2);
    tile.moveTo(6, 10);
    tile.lineTo(10, 6);
    tile.stroke();
  }
  return ctx.createPattern(hatchTile, "repeat")!;
}
