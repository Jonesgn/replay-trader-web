import { money, price as formatPrice } from "./format";
import {
  BAR_COUNT,
  BARS_PER_DAY,
  candleIndex,
  NEWS,
  PIP,
  priceAt,
  SPREAD,
  stamp,
  stepAt,
  STEPS_PER_BAR,
  timeAt,
} from "./market";
import { COMMISSION_PER_SIDE, ReplayEngine, UNITS_PER_LOT } from "./replay-engine";
import type { Book, Position, Side } from "./replay-engine";

/** Candle sizes on offer, in five-minute bars. */
export const TIMEFRAMES = { M15: 3, H1: 12, H4: 48, D1: BARS_PER_DAY } as const;
export type Timeframe = keyof typeof TIMEFRAMES;

/** Market seconds per real second; the last one is "as fast as it goes". */
const SPEEDS = [1, 2, 5, 10, 30, 60, 120, 300, 600, 1800, 3600, 10800, 21600, 43200, 86400, 259200, 0];
const SLOWEST = 5;
const MAX_SPEED = 86400 * 9;
const SECONDS_PER_STEP = 100;

const MAX_POSITIONS = 3;
/** How long a jump to the next candle, hour or day takes on screen. */
const GLIDE_SECONDS = 0.28;
const NOTE_MS = 6500;
const VIEW_INTERVAL = 0.1;
/** Stops and targets can't be dragged closer to the market than this. */
const MIN_DISTANCE = 2 * PIP;

const SESSION_START = stepAt(2025, 3, 3);
const SESSION_END = (BAR_COUNT - BARS_PER_DAY) * STEPS_PER_BAR;

export interface OrderTicket {
  riskPercent: number;
  stopPips: number;
  targetPips: number;
}

export interface PriceLine {
  id: string;
  kind: "stop" | "target" | "alert";
  price: number;
  label: string;
}

/** What the panel shows. A new object on every change, so React can compare it by identity. */
export interface SessionView {
  clock: string;
  nextEvent: string;
  playing: boolean;
  speed: string;
  timeframe: Timeframe;
  balance: string;
  equity: string;
  closedTrades: number;
  bid: string;
  ask: string;
  positions: { id: number; title: string; profit: number }[];
  lines: PriceLine[];
  note: string;
}

const speedName = (speed: number) =>
  !speed ? "MAX" : speed < 3600 ? `${speed}x` : speed < 86400 ? `${speed / 3600}h/s` : `${speed / 86400}d/s`;

function timeToNextEvent(step: number) {
  const event = NEWS.find((news) => news.step > step);
  if (!event) return "";
  const minutes = Math.round((timeAt(event.step) - timeAt(step)) / 6e4);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const wait = days ? `${days}d ${hours}h` : hours ? `${hours}h ${minutes % 60}m` : `${minutes}m`;
  return `${event.name} in ${wait}`;
}

/** The session the demo opens with: a few trades already taken and one still running. */
function openingEngine() {
  const engine = new ReplayEngine(SESSION_START);
  const runTo = (day: number, hour: number, minute = 0) =>
    engine.advance(stepAt(2025, 3, day, hour, minute), false);
  runTo(3, 10);
  engine.open(1, 0.5, 20, 40);
  runTo(4, 9);
  engine.open(-1, 0.5, 20, 40);
  runTo(5, 10);
  engine.open(1, 0.5, 20, 40);
  runTo(6, 9);
  for (const position of [...engine.account.positions])
    engine.close(position, engine.exitPrice(position), "Manual");
  const running = engine.open(1, 0.5, 22, 44);
  engine.account.alerts.push({ price: running.open + 15 * PIP, armed: true, once: true });
  engine.save();
  runTo(6, 10, 20);
  return engine;
}

/**
 * The demo's state and everything a visitor can do with it. It lives outside React
 * because it changes on every frame: the chart reads it directly, and the panel
 * subscribes to a view that updates ten times a second while the replay runs.
 */
export class ReplaySession {
  private readonly engine = openingEngine();
  private readonly listeners = new Set<() => void>();
  private timeframe: Timeframe = "H1";
  private speedIndex = 10;
  private playing = false;
  /** Where a jump is heading; 0 when there is none. */
  private glideTo = 0;
  private glideSpeed = 0;
  private note = "";
  private noteTimer: ReturnType<typeof setTimeout> | undefined;
  private untilNextView = 0;
  private drag: { id: string; wasPlaying: boolean } | null = null;
  private view = this.createView();

  readonly subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  readonly getView = () => this.view;

  get step() {
    return this.engine.step;
  }

  get book(): Book {
    return this.engine.account;
  }

  get dragging() {
    return this.drag !== null;
  }

  get candleSize(): number {
    return TIMEFRAMES[this.timeframe];
  }

  /** Moves the clock by the time that passed on screen. */
  tick(seconds: number) {
    const { engine } = this;
    if (!this.playing && !this.glideTo) return;

    const speed = this.glideTo ? this.glideSpeed : (SPEEDS[this.speedIndex] || MAX_SPEED) / SECONDS_PER_STEP;
    const next = Math.min(SESSION_END, this.glideTo || Infinity, engine.step + speed * seconds);
    const event = engine.advance(next);

    if (event) {
      this.playing = false;
      this.glideTo = 0;
      this.say(event);
    } else if (this.glideTo && engine.step >= this.glideTo - 1e-6) {
      this.glideTo = 0;
      this.publish();
    }
    if (engine.step >= SESSION_END - 1) {
      this.playing = false;
      this.say("End of the sample data");
    }
    this.untilNextView -= seconds;
    if (this.untilNextView <= 0) this.publish();
  }

  /* playback */

  play() {
    this.setPlaying(true);
  }

  togglePlay() {
    if (this.engine.step >= SESSION_END - 1) return this.say("End of the sample data. Press B to go back");
    this.setPlaying(!this.playing);
  }

  slower() {
    this.speedIndex = Math.max(SLOWEST, this.speedIndex - 1);
    this.publish();
  }

  faster() {
    this.speedIndex = Math.min(SPEEDS.length - 1, this.speedIndex + 1);
    this.publish();
  }

  setTimeframe(timeframe: Timeframe) {
    this.timeframe = timeframe;
    this.publish();
  }

  back() {
    const { engine } = this;
    const target = this.startOfCandle(0) - 0.01;
    if (target < SESSION_START) return this.say("This is the start of the session");
    const tradeCount = () => engine.account.history.length + engine.account.positions.length;
    const before = tradeCount();
    this.setPlaying(false);
    engine.rewind(target);
    this.say(tradeCount() < before ? "Back one candle. The trade after it is undone" : "Back one candle");
  }

  nextCandle() {
    this.glide(() => this.startOfCandle(1));
  }

  nextHour() {
    this.glide(() => this.startOfCandle(1, TIMEFRAMES.H1));
  }

  nextDay() {
    this.glide(() => this.startOfCandle(1, TIMEFRAMES.D1));
  }

  /* orders */

  trade(side: Side, ticket: OrderTicket) {
    const { engine } = this;
    if (engine.account.positions.length >= MAX_POSITIONS)
      return this.say("This demo holds up to three positions");
    const position = engine.open(side, this.sizeFor(ticket), ticket.stopPips, ticket.targetPips);
    this.say(`${side > 0 ? "Bought" : "Sold"} ${position.lots.toFixed(2)} at ${formatPrice(position.open)}`);
  }

  closeAll() {
    const { engine } = this;
    const open = [...engine.account.positions];
    if (!open.length) return this.say("No open positions");
    let result = 0;
    for (const position of open) {
      const price = engine.exitPrice(position);
      result += resultAt(position, price);
      engine.close(position, price, "Manual");
    }
    engine.save();
    this.say(`Closed ${open.length} ${open.length > 1 ? "positions" : "position"}, ${money(result, true)}`);
  }

  closePosition(id: number, half = false) {
    const { engine } = this;
    const position = engine.account.positions.find((open) => open.id === id);
    if (!position) return;
    const lots = half ? Math.floor(position.lots * 50) / 100 : position.lots;
    if (lots < 0.01) return this.say("Position is already at the minimum size");
    const price = engine.exitPrice(position);
    const result = resultAt(position, price, lots);
    engine.close(position, price, "Manual", lots);
    engine.save();
    this.say(`${half ? "Closed half of" : "Closed"} #${id}, ${money(result, true)}`);
  }

  moveStopsToEntry() {
    const { engine } = this;
    const inProfit = engine.account.positions.filter(
      (position) => (engine.exitPrice(position) - position.open) * position.side > 2 * PIP,
    );
    for (const position of inProfit) position.stop = position.open;
    engine.save();
    this.say(inProfit.length ? "Stop moved to entry" : "No position in profit yet");
  }

  /* lines on the chart */

  grabLine(id: string) {
    this.drag = { id, wasPlaying: this.playing };
    this.playing = false;
    this.publish();
  }

  dragLine(id: string, price: number) {
    if (this.drag?.id === id) this.moveLine(id, price);
  }

  releaseLine(id: string) {
    if (this.drag?.id !== id) return;
    this.playing = this.drag.wasPlaying;
    this.drag = null;
    this.engine.save();
    this.publish();
  }

  nudgeLine(id: string, pips: number) {
    const current = this.lines().find((line) => line.id === id);
    if (!current) return;
    this.moveLine(id, current.price + pips * PIP);
    this.engine.save();
  }

  private moveLine(id: string, price: number) {
    const { positions, alerts } = this.engine.account;
    const [kind, key] = id.split("-");
    if (kind === "alert") {
      Object.assign(alerts[Number(key)], { price, armed: true });
      return this.publish();
    }

    const position = positions.find((open) => open.id === Number(key));
    if (!position) return;
    const market = this.engine.exitPrice(position);
    const isBuy = position.side > 0;
    /* below the market for a buy's stop and a sell's target, above it for the other two */
    const allowed =
      (kind === "stop") === isBuy
        ? Math.min(price, market - MIN_DISTANCE)
        : Math.max(price, market + MIN_DISTANCE);
    if (kind === "stop") position.stop = allowed;
    else position.target = allowed;
    this.publish();
  }

  private lines(): PriceLine[] {
    const { positions, alerts } = this.engine.account;
    const lines: PriceLine[] = [];
    for (const position of positions) {
      const { id, stop, target } = position;
      const result = (price: number) => money(resultAt(position, price), true);
      if (stop) lines.push({ id: `stop-${id}`, kind: "stop", price: stop, label: `Stop ${result(stop)}` });
      if (target)
        lines.push({ id: `target-${id}`, kind: "target", price: target, label: `Target ${result(target)}` });
    }
    alerts.forEach(({ price }, i) =>
      lines.push({ id: `alert-${i}`, kind: "alert", price, label: `Alert ${formatPrice(price)}` }),
    );
    return lines;
  }

  private setPlaying(playing: boolean) {
    this.playing = playing;
    this.glideTo = 0;
    if (playing) this.say("");
    else this.publish();
  }

  /** A second press while still gliding finishes the first jump, so fast presses all count. */
  private glide(target: () => number) {
    const { engine } = this;
    if (this.glideTo) {
      const event = engine.advance(this.glideTo);
      this.glideTo = 0;
      if (event) return this.say(event);
    }
    this.playing = false;
    this.glideTo = Math.min(SESSION_END, target() + 0.05);
    this.glideSpeed = (this.glideTo - engine.step) / GLIDE_SECONDS;
    this.say("");
  }

  /** Step where the current candle starts, or one `ahead` of it. */
  private startOfCandle(ahead: number, size: number = this.candleSize) {
    return (candleIndex(this.engine.step, size) + ahead) * size * STEPS_PER_BAR;
  }

  private sizeFor({ riskPercent, stopPips }: OrderTicket) {
    if (!stopPips) return 0.1;
    const risk = (this.engine.account.balance * riskPercent) / 100;
    return Math.max(0.01, Math.min(50, Math.floor((risk / (stopPips * 10)) * 100) / 100));
  }

  private say(note: string) {
    this.note = note;
    clearTimeout(this.noteTimer);
    if (note) this.noteTimer = setTimeout(() => this.say(""), NOTE_MS);
    this.publish();
  }

  private publish() {
    this.untilNextView = VIEW_INTERVAL;
    this.view = this.createView();
    for (const listener of this.listeners) listener();
  }

  private createView(): SessionView {
    const { engine } = this;
    const { account, step } = engine;
    const bid = priceAt(step);
    return {
      clock: stamp(step),
      nextEvent: timeToNextEvent(step),
      playing: this.playing,
      speed: speedName(SPEEDS[this.speedIndex]),
      timeframe: this.timeframe,
      balance: money(account.balance),
      equity: money(engine.equity),
      closedTrades: account.history.length,
      bid: formatPrice(bid),
      ask: formatPrice(bid + SPREAD),
      positions: account.positions.map((position) => ({
        id: position.id,
        title: `#${position.id} ${position.side > 0 ? "Buy" : "Sell"} ${position.lots.toFixed(2)}`,
        profit: engine.openProfit(position),
      })),
      lines: this.lines(),
      note: this.note,
    };
  }
}

/** What closing at `price` would leave, with commission on both sides. */
const resultAt = (position: Position, price: number, lots = position.lots) =>
  (price - position.open) * position.side * lots * UNITS_PER_LOT - 2 * COMMISSION_PER_SIDE * lots;
