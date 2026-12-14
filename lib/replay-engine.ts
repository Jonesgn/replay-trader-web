import { money, price as formatPrice } from "./format";
import { PIP, priceAt, SPREAD } from "./market";

export type Side = 1 | -1;

export interface Position {
  id: number;
  side: Side;
  lots: number;
  open: number;
  /** 0 when the position has no stop or no target. */
  stop: number;
  target: number;
  openedAt: number;
}

export interface ClosedTrade {
  id: number;
  side: Side;
  lots: number;
  open: number;
  close: number;
  openedAt: number;
  closedAt: number;
  net: number;
  reason: string;
}

export interface PriceAlert {
  price: number;
  armed: boolean;
  /** A one-time alert doesn't arm again after price moves away. */
  once?: boolean;
}

/** Everything the chart needs to draw orders and trades. */
export interface Book {
  positions: Position[];
  history: ClosedTrade[];
  alerts: PriceAlert[];
}

export interface Account extends Book {
  balance: number;
  nextId: number;
}

interface Level {
  price: number;
  /** 1 triggers on the way up, -1 on the way down, 0 both ways. */
  direction: Side | 0;
  trigger: () => string;
}

export const UNITS_PER_LOT = 1e5;
export const COMMISSION_PER_SIDE = 3;
/** Pips price has to move away before an alert can ring again. */
const REARM_PIPS = 7;

export const EMPTY_BOOK: Book = { positions: [], history: [], alerts: [] };

const exitPrice = (position: Position, step: number) =>
  position.side > 0 ? priceAt(step) : priceAt(step) + SPREAD;

export const openProfit = (position: Position, step: number) =>
  (exitPrice(position, step) - position.open) * position.side * position.lots * UNITS_PER_LOT;

export const equityOf = (account: Account, step: number) =>
  account.positions.reduce((sum, position) => sum + openProfit(position, step), account.balance);

/**
 * A simulated account on a clock. Every change is saved with its time, so the
 * account can go back to any moment exactly as it was.
 */
export class ReplayEngine {
  step: number;
  account: Account = { balance: 1e4, positions: [], history: [], alerts: [], nextId: 1 };
  private snapshots: { step: number; account: string }[] = [];

  constructor(step: number) {
    this.step = step;
    this.save(step - 1);
  }

  save(step = this.step) {
    this.snapshots.push({ step, account: JSON.stringify(this.account) });
  }

  get equity() {
    return equityOf(this.account, this.step);
  }

  exitPrice(position: Position) {
    return exitPrice(position, this.step);
  }

  openProfit(position: Position) {
    return openProfit(position, this.step);
  }

  open(side: Side, lots: number, stopPips: number, targetPips: number) {
    const bid = priceAt(this.step);
    const open = side > 0 ? bid + SPREAD : bid;
    const position: Position = {
      id: this.account.nextId++,
      side,
      lots,
      open,
      stop: stopPips ? open - side * stopPips * PIP : 0,
      target: targetPips ? open + side * targetPips * PIP : 0,
      openedAt: this.step,
    };
    this.account.positions.push(position);
    this.account.balance -= COMMISSION_PER_SIDE * lots;
    this.save();
    return position;
  }

  close(position: Position, at: number, reason: string, lots = position.lots) {
    const { account } = this;
    const gross = (at - position.open) * position.side * lots * UNITS_PER_LOT;
    account.balance += gross - COMMISSION_PER_SIDE * lots;
    account.history.push({
      id: position.id,
      side: position.side,
      lots,
      open: position.open,
      close: at,
      openedAt: position.openedAt,
      closedAt: this.step,
      net: gross - 2 * COMMISSION_PER_SIDE * lots,
      reason,
    });
    if (lots < position.lots - 1e-9) position.lots = Number((position.lots - lots).toFixed(2));
    else account.positions.splice(account.positions.indexOf(position), 1);
  }

  /**
   * Moves the clock to `target`, walking every price on the way. Stops at the first
   * stop, target or alert it meets and returns what happened; with `pause` off it
   * handles the event and keeps going.
   */
  advance(target: number, pause = true) {
    let event = "";
    let levels = this.levels();

    while (this.step < target - 1e-9) {
      const next = Math.min(Math.floor(this.step + 1e-7) + 1, target);
      const from = priceAt(this.step);
      const to = priceAt(next);

      let first: Level | undefined;
      let firstAt = 2;
      for (const level of levels) {
        const up = from < level.price && to >= level.price;
        const down = from > level.price && to <= level.price;
        if ((up && level.direction >= 0) || (down && level.direction <= 0)) {
          const reachedAt = (level.price - from) / (to - from);
          if (reachedAt < firstAt) {
            firstAt = reachedAt;
            first = level;
          }
        }
      }

      if (first) {
        this.step += (next - this.step) * firstAt;
        event = first.trigger();
        this.save();
        levels = this.levels();
        if (pause) return event;
        continue;
      }

      this.step = next;
      for (const alert of this.account.alerts)
        if (!alert.armed && !alert.once && Math.abs(to - alert.price) > REARM_PIPS * PIP) {
          alert.armed = true;
          levels = this.levels();
        }
    }
    return event;
  }

  /** The account as it was at `step`, without moving the clock. */
  accountAt(step: number): Account {
    return JSON.parse(this.snapshots[this.snapshotIndex(step)].account);
  }

  rewind(step: number) {
    const index = this.snapshotIndex(step);
    this.account = JSON.parse(this.snapshots[index].account);
    this.snapshots.length = index + 1;
    this.step = step;
  }

  /** Every position that was open at some point, by id. */
  positionsSeen() {
    const seen = new Map<number, Position>();
    for (const snapshot of this.snapshots)
      for (const position of (JSON.parse(snapshot.account) as Account).positions)
        seen.set(position.id, position);
    return [...seen.values()];
  }

  private snapshotIndex(step: number) {
    let index = this.snapshots.length - 1;
    while (index > 0 && this.snapshots[index].step >= step) index--;
    return index;
  }

  private levels() {
    const levels: Level[] = [];
    for (const position of this.account.positions) {
      /* a sell closes at the ask, so its levels trigger one spread earlier */
      const offset = position.side > 0 ? 0 : SPREAD;
      const { stop, target, side } = position;
      if (stop)
        levels.push({
          price: stop - offset,
          direction: -side as Side,
          trigger: () => this.fill(position, stop, "Stop"),
        });
      if (target)
        levels.push({
          price: target - offset,
          direction: side,
          trigger: () => this.fill(position, target, "Target"),
        });
    }
    for (const alert of this.account.alerts)
      if (alert.armed)
        levels.push({
          price: alert.price,
          direction: 0,
          trigger: () => {
            alert.armed = false;
            return "Paused: price touched your line at " + formatPrice(alert.price);
          },
        });
    return levels;
  }

  private fill(position: Position, at: number, reason: "Stop" | "Target") {
    this.close(position, at, reason);
    const { id, net } = this.account.history[this.account.history.length - 1];
    return `Paused: ${reason.toLowerCase()} hit on #${id}, ${money(net, true)}`;
  }
}
