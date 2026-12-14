import { candle, canvasFont, crisp, dot, line, pixelRatio, playhead, triangle } from "./canvas";
import { clockTime, dayMonth, price as formatPrice } from "./format";
import { BARS_PER_DAY, candleIndex, candles, liveCandle, NEWS, PIP, STEPS_PER_BAR, timeAt } from "./market";
import type { BarSeries, LiveBar } from "./market";
import { brandGradient, COLORS, gainColor, hatch, lossColor, white } from "./palette";
import type { Book, Side } from "./replay-engine";

/** What an overlay (an indicator, for example) needs to draw on top of a chart. */
export interface PlotArea {
  ctx: CanvasRenderingContext2D;
  candles: BarSeries;
  now: LiveBar;
  /** Candles on screen before the live one. */
  visible: number;
  /** Plot size, without the price and time axes. */
  width: number;
  height: number;
  /** Canvas width, axes included. */
  fullWidth: number;
  x: (index: number) => number;
  y: (price: number) => number;
  closeOf: (index: number) => number;
}

interface Layout extends PlotArea {
  step: number;
  book: Book;
  slot: number;
  nowX: number;
  /** Plot height plus the pane under it. */
  paneBottom: number;
}

export interface ReplayChartOptions {
  /** Candle size, in five-minute bars. */
  size?: number;
  /** Pixels per candle. */
  slot?: number;
  /** Share of the width kept empty for what hasn't happened yet. */
  future?: number;
  /** Width of the price axis; 0 hides both axes. */
  axis?: number;
  news?: boolean;
  drawUnder?: (area: PlotArea) => void;
  drawOver?: (area: PlotArea) => void;
}

const TIME_AXIS_HEIGHT = 26;
const PRICE_STEPS = [5, 10, 20, 50, 100, 200, 500, 1e3].map((pips) => pips * PIP);
const TIME_STEPS = [1, 2, 3, 4, 6, 12, 24, 48];

/** Candlestick chart of the generated market, drawn up to a given moment. */
export class ReplayChart {
  /** Candle size, in five-minute bars. */
  size: number;
  /** Height kept free under the prices for an indicator window. */
  lowerPane = 0;
  /** Where the mouse is over the chart, for the crosshair. */
  pointer: { x: number; y: number } | null = null;
  /** Canvas height, known after the first draw. */
  height = 0;
  plotHeight = 0;

  private readonly ctx: CanvasRenderingContext2D;
  private readonly options;
  private width = 0;
  private ratio = 1;
  private low = 0;
  private high = 0;
  private scaledSize = 0;

  constructor(
    readonly canvas: HTMLCanvasElement,
    {
      size = 12,
      slot = 10,
      future = 0.2,
      axis = 62,
      news = true,
      drawUnder,
      drawOver,
    }: ReplayChartOptions = {},
  ) {
    this.ctx = canvas.getContext("2d")!;
    this.size = size;
    this.options = { slot, future, axis, news, drawUnder, drawOver };
  }

  priceToY(price: number) {
    return this.plotHeight - ((price - this.low) / (this.high - this.low)) * this.plotHeight;
  }

  yToPrice(y: number) {
    return this.low + ((this.plotHeight - y) / this.plotHeight) * (this.high - this.low);
  }

  /** `ease` is how much of the way the price range moves to its new limits: 1 jumps, 0 stays. */
  draw(step: number, book: Book, ease = 1) {
    this.fitCanvas();
    if (!this.width) return;

    const { ctx, options, ratio } = this;
    const { axis } = options;
    const series = candles(this.size);
    const now = liveCandle(step, this.size);
    const width = this.width - axis;
    const paneBottom = this.height - (axis ? TIME_AXIS_HEIGHT : 0);
    const height = (this.plotHeight = paneBottom - this.lowerPane);
    const slot = options.slot * (this.width < 480 && axis ? 0.7 : 1);
    const nowX = Math.round(width * (1 - options.future));

    const layout: Layout = {
      ctx,
      step,
      book,
      candles: series,
      now,
      slot,
      nowX,
      visible: Math.min(now.index, Math.ceil(nowX / slot) + 1),
      width,
      height,
      paneBottom,
      fullWidth: this.width,
      x: (index) => nowX + (index - now.index) * slot,
      y: (price) => this.priceToY(price),
      closeOf: (index) => (index === now.index ? now.close : series.close[index]),
    };
    this.updateScale(layout, ease);

    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, this.width, this.height);
    ctx.font = canvasFont(this.canvas);
    ctx.textBaseline = "middle";
    ctx.lineWidth = 1;
    ctx.fillStyle = hatch(ctx);
    ctx.fillRect(nowX + slot / 2, 0, width - nowX - slot / 2, paneBottom);

    if (axis) {
      this.drawPriceAxis(layout);
      this.drawTimeAxis(layout);
    }
    options.drawUnder?.(layout);
    ctx.lineWidth = 1;
    this.drawCandles(layout);
    options.drawOver?.(layout);
    ctx.lineWidth = 1;
    if (options.news) this.drawNews(layout);
    this.drawHistory(layout);
    this.drawOrders(layout);
    this.drawPresent(layout);
    this.drawCrosshair(layout);
  }

  private fitCanvas() {
    const { clientWidth, clientHeight } = this.canvas;
    const ratio = pixelRatio();
    if (this.width === clientWidth && this.height === clientHeight && this.ratio === ratio) return;
    this.width = clientWidth;
    this.height = clientHeight;
    this.ratio = ratio;
    this.canvas.width = clientWidth * ratio;
    this.canvas.height = clientHeight * ratio;
    this.low = 0;
  }

  private updateScale({ book, candles: series, now, visible }: Layout, ease: number) {
    let { low, high } = now;
    const include = (price: number) => {
      low = Math.min(low, price);
      high = Math.max(high, price);
    };
    for (let i = now.index - visible; i < now.index; i++) {
      include(series.low[i]);
      include(series.high[i]);
    }
    for (const { stop, target, open } of book.positions)
      [stop, target, open].filter(Boolean).forEach(include);
    for (const alert of book.alerts) include(alert.price);

    const margin = (high - low) * 0.09;
    low -= margin;
    high += margin * (this.options.axis ? 1.3 : 1);

    const firstDraw = !this.low || this.scaledSize !== this.size;
    const share = firstDraw ? 1 : Math.min(1, ease);
    this.low += (low - this.low) * share;
    this.high += (high - this.high) * share;
    this.scaledSize = this.size;
  }

  private drawPriceAxis({ ctx, width, height }: Layout) {
    const interval = PRICE_STEPS.find((step) => (step / (this.high - this.low)) * height > 46) ?? 0.1;
    ctx.textAlign = "left";
    for (let price = Math.ceil(this.low / interval) * interval; price < this.high; price += interval) {
      const y = crisp(this.priceToY(price));
      if (y > height - 8 || y < 8) continue;
      ctx.strokeStyle = white(0.045);
      line(ctx, 0, y, width, y);
      ctx.fillStyle = COLORS.axis;
      ctx.fillText(price.toFixed(4), width + 9, y);
    }
  }

  private drawTimeAxis({ ctx, candles: series, now, visible, slot, width, paneBottom, x }: Layout) {
    const multiple = this.size === 3 ? 4 : 1;
    const interval = TIME_STEPS.map((step) => step * multiple).find((step) => step * slot > 84) ?? 96;
    const first = Math.ceil((now.index - visible) / interval) * interval;
    let lastDay = -1;
    ctx.textAlign = "center";
    ctx.fillStyle = COLORS.axis;
    for (let i = first; x(i) < width - 30; i += interval) {
      if (i >= series.open.length || x(i) <= 30) continue;
      const date = new Date(timeAt(i * this.size * STEPS_PER_BAR));
      const day = date.getUTCDate();
      const label = day !== lastDay || this.size === BARS_PER_DAY ? dayMonth(date) : clockTime(date);
      ctx.fillText(label, x(i), paneBottom + 14);
      lastDay = day;
    }
  }

  private drawCandles({ ctx, candles: series, now, visible, slot, nowX, x, y }: Layout) {
    const bodyWidth = Math.max(1, Math.round(slot * 0.64));
    for (let i = now.index - visible; i < now.index; i++)
      candle(ctx, x(i), bodyWidth, [series.open[i], series.high[i], series.low[i], series.close[i]], y);
    candle(ctx, nowX, bodyWidth, [now.open, now.high, now.low, now.close], y);
  }

  private drawNews({ ctx, step, width, height, x }: Layout) {
    let lastLabelX = Infinity;
    /* from the latest to the earliest, so a name is skipped when the next one is too close */
    for (const event of NEWS.toReversed()) {
      const at = x(candleIndex(event.step, this.size));
      if (at < 8 || at > width - 6) continue;
      const upcoming = event.step > step;
      if (upcoming) {
        ctx.strokeStyle = white(0.2);
        ctx.setLineDash([2, 4]);
        line(ctx, at + 0.5, 0, at + 0.5, height);
        ctx.setLineDash([]);
      }
      ctx.fillStyle = event.highImpact ? COLORS.loss : COLORS.neutral;
      dot(ctx, at, height - 9, 4);

      if (!upcoming || !this.options.axis) continue;
      if (lastLabelX - at > 16) {
        ctx.save();
        ctx.translate(at - 9, height - 22);
        ctx.rotate(-Math.PI / 2);
        ctx.textAlign = "left";
        ctx.fillStyle = COLORS.label;
        ctx.fillText(event.name, 0, 0);
        ctx.restore();
      }
      lastLabelX = at;
    }
  }

  private drawHistory({ ctx, book, x, y }: Layout) {
    for (const trade of book.history) {
      const entryX = x(candleIndex(trade.openedAt, this.size));
      const exitX = x(candleIndex(trade.closedAt, this.size));
      if (exitX < 0) continue;
      const color = trade.net >= 0 ? COLORS.gain : COLORS.loss;
      ctx.strokeStyle = color;
      ctx.setLineDash([3, 3]);
      line(ctx, entryX, y(trade.open), exitX, y(trade.close));
      ctx.setLineDash([]);
      this.drawEntry(entryX, y(trade.open), trade.side);
      ctx.fillStyle = color;
      dot(ctx, exitX, y(trade.close), 3.5);
    }
  }

  private drawOrders({ book, width, x, y }: Layout) {
    for (const { open, stop, target, side, openedAt } of book.positions) {
      this.drawLevel(open, white(0.32), [], width);
      this.drawEntry(x(candleIndex(openedAt, this.size)), y(open), side);
      if (stop) this.drawLevel(stop, lossColor(0.75), [5, 4], width);
      if (target) this.drawLevel(target, gainColor(0.75), [5, 4], width);
    }
    for (const alert of book.alerts) this.drawLevel(alert.price, white(alert.armed ? 0.6 : 0.25), [], width);
  }

  private drawPresent({ ctx, now, nowX, slot, width, paneBottom }: Layout) {
    playhead(ctx, crisp(nowX + slot / 2), paneBottom);
    this.drawLevel(now.close, brandGradient(ctx, 0, 0, width, 0, 0.6), [1, 3], width);
    this.drawPriceTag(now.close, COLORS.tag, width, true);
  }

  private drawCrosshair({ ctx, candles: series, now, slot, nowX, width, height, x }: Layout) {
    const { pointer } = this;
    if (!pointer || pointer.x >= width || pointer.y >= height) return;
    const index = now.index + Math.round((pointer.x - nowX) / slot);
    ctx.strokeStyle = white(0.22);
    line(ctx, x(index) + 0.5, 0, x(index) + 0.5, height);
    line(ctx, 0, pointer.y + 0.5, width, pointer.y + 0.5);
    this.drawPriceTag(this.yToPrice(pointer.y), COLORS.tagHover, width);

    if (index > now.index || index < 0) return;
    const { open, high, low, close } =
      index === now.index
        ? now
        : {
            open: series.open[index],
            high: series.high[index],
            low: series.low[index],
            close: series.close[index],
          };
    const reading = Object.entries({ O: open, H: high, L: low, C: close });
    ctx.textAlign = "left";
    ctx.fillStyle = COLORS.label;
    ctx.fillText(reading.map(([name, value]) => `${name} ${formatPrice(value)}`).join("   "), 14, 18);
  }

  private drawLevel(price: number, color: string | CanvasGradient, dash: number[], width: number) {
    const y = crisp(this.priceToY(price));
    this.ctx.strokeStyle = color;
    this.ctx.setLineDash(dash);
    line(this.ctx, 0, y, width, y);
    this.ctx.setLineDash([]);
  }

  private drawPriceTag(price: number, background: string, width: number, highlighted = false) {
    const { ctx } = this;
    const { axis } = this.options;
    if (!axis) return;
    const y = Math.min(this.plotHeight - 10, Math.max(10, this.priceToY(price)));
    ctx.fillStyle = background;
    ctx.beginPath();
    ctx.roundRect(width + 2, y - 10, axis - 5, 20, 5);
    ctx.fill();
    if (highlighted) {
      ctx.strokeStyle = brandGradient(ctx, width + 2, 0, width + axis - 3, 0);
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.lineWidth = 1;
    }
    ctx.fillStyle = COLORS.ink;
    ctx.textAlign = "left";
    ctx.fillText(formatPrice(price), width + 7, y + 0.5);
  }

  private drawEntry(x: number, y: number, side: Side) {
    this.ctx.fillStyle = side > 0 ? COLORS.buyMark : COLORS.loss;
    triangle(this.ctx, x, y + side * 2, y + side * 11);
  }
}
