import { stepAt, STEPS_PER_HOUR } from "./market";
import { ReplayEngine } from "./replay-engine";

/** Two and a half days with three trades, for the slider that goes back through them. */
export function createRewindSession() {
  const midnight = stepAt(2025, 3, 11);
  const hour = (hours: number) => midnight + hours * STEPS_PER_HOUR;
  const engine = new ReplayEngine(midnight);
  engine.advance(hour(9));
  engine.open(1, 0.4, 25, 38);
  engine.advance(hour(27), false);
  engine.open(-1, 0.4, 25, 38);
  engine.advance(hour(40), false);
  engine.open(1, 0.4, 25, 60);
  engine.advance(hour(54), false);
  return { engine, start: hour(5), end: engine.step, positions: engine.positionsSeen() };
}
