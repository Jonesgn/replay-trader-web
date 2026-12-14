import type { RefObject } from "react";
import type { PriceLine } from "@/lib/replay-session";

const NAMES = { stop: "Stop", target: "Target", alert: "Alert" };
const OFF_SCREEN = { top: -40 };

interface PriceHandlesProps {
  lines: PriceLine[];
  /** Filled with each handle by line id. The chart places them on every frame, without a React render. */
  elements: RefObject<Map<string, HTMLElement>>;
  /** Price at a height on the chart. */
  toPrice: (y: number) => number;
  onGrab: (id: string) => void;
  onDrag: (id: string, price: number) => void;
  onRelease: (id: string) => void;
  onNudge: (id: string, pips: number) => void;
}

/** The stop, target and alert labels, which can be dragged or moved with the arrow keys. */
export function PriceHandles({
  lines,
  elements,
  toPrice,
  onGrab,
  onDrag,
  onRelease,
  onNudge,
}: PriceHandlesProps) {
  return lines.map(({ id, kind, price, label }) => (
    <div
      key={id}
      ref={(element) => {
        if (!element) return;
        const handles = elements.current;
        handles.set(id, element);
        return () => {
          handles.delete(id);
        };
      }}
      className={`level-handle ${kind}`}
      style={OFF_SCREEN}
      role="slider"
      tabIndex={0}
      aria-label={`${NAMES[kind]} line`}
      aria-valuenow={Number(price.toFixed(5))}
      aria-valuetext={label}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        event.preventDefault();
        onGrab(id);
      }}
      onPointerMove={(event) => {
        if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
        const stageTop = event.currentTarget.parentElement!.getBoundingClientRect().top;
        onDrag(id, toPrice(event.clientY - stageTop));
      }}
      onPointerUp={() => onRelease(id)}
      onPointerCancel={() => onRelease(id)}
      onKeyDown={(event) => {
        const pips = { ArrowUp: 1, ArrowDown: -1 }[event.key];
        if (!pips) return;
        event.preventDefault();
        onNudge(id, pips);
      }}
    >
      <span>{label}</span>
    </div>
  ));
}
