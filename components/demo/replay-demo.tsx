"use client";

import {
  useEffect,
  useEffectEvent,
  useImperativeHandle,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { KeyboardEvent as ReactKeyboardEvent, MouseEvent, PointerEvent, Ref } from "react";
import { ReplayChart } from "@/lib/replay-chart";
import { ReplaySession, TIMEFRAMES } from "@/lib/replay-session";
import type { Timeframe } from "@/lib/replay-session";
import { prefersReducedMotion, runWhileVisible } from "@/lib/scene";
import { Segmented } from "../ui/segmented";
import { DemoPanel, parseTicket } from "./demo-panel";
import type { Command, TicketInput } from "./demo-panel";
import { PriceHandles } from "./price-handles";

export interface ReplayDemoHandle {
  /** Scrolls to the demo and plays it. */
  start: () => void;
}

const SHORTCUTS: Record<string, Command> = {
  p: "play",
  b: "back",
  n: "nextCandle",
  h: "nextHour",
  d: "nextDay",
  c: "buy",
  v: "sell",
  x: "closeAll",
  e: "breakeven",
  ",": "slower",
  ".": "faster",
};
const TIMEFRAME_OPTIONS = (Object.keys(TIMEFRAMES) as Timeframe[]).map((value) => ({ value, label: value }));

/** Long enough for the opening animation to finish first. */
const AUTOPLAY_SECONDS = 2.4;
const HEADER_HEIGHT = 64;
const SCALE_EASE = 0.16;

const hasModifier = (event: KeyboardEvent | ReactKeyboardEvent) =>
  event.ctrlKey || event.metaKey || event.altKey;

export function ReplayDemo({ ref }: { ref?: Ref<ReplayDemoHandle> }) {
  const [session] = useState(() => new ReplaySession());
  const view = useSyncExternalStore(session.subscribe, session.getView, session.getView);
  const [ticket, setTicket] = useState<TicketInput>({ risk: "1", stop: "20", target: "40" });

  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartRef = useRef<ReplayChart>(null);
  const handlesRef = useRef(new Map<string, HTMLElement>());
  /** True once the visitor does anything, so the demo stops acting on its own. */
  const touchedRef = useRef(false);

  const commands: Record<Command, () => void> = {
    play: () => session.togglePlay(),
    slower: () => session.slower(),
    faster: () => session.faster(),
    back: () => session.back(),
    nextCandle: () => session.nextCandle(),
    nextHour: () => session.nextHour(),
    nextDay: () => session.nextDay(),
    buy: () => session.trade(1, parseTicket(ticket)),
    sell: () => session.trade(-1, parseTicket(ticket)),
    closeAll: () => session.closeAll(),
    breakeven: () => session.moveStopsToEntry(),
  };
  const run = (command: Command) => {
    touchedRef.current = true;
    commands[command]();
  };

  /** Keyboard focus without the focus ring, for visitors who came here with the mouse. */
  const takeFocus = () => {
    const root = rootRef.current!;
    root.dataset.held = "";
    root.focus({ preventScroll: true });
  };

  const start = () => {
    touchedRef.current = true;
    takeFocus();
    rootRef.current!.scrollIntoView({
      behavior: prefersReducedMotion() ? "auto" : "smooth",
      block: "center",
    });
    if (!session.getView().playing) session.togglePlay();
  };
  useImperativeHandle(ref, () => ({ start }));

  useEffect(() => {
    const chart = new ReplayChart(canvasRef.current!);
    const handles = handlesRef.current;
    const still = prefersReducedMotion();
    let untilAutoplay = AUTOPLAY_SECONDS;
    chartRef.current = chart;

    return runWhileVisible(rootRef.current!, (seconds) => {
      if (!still && !touchedRef.current && untilAutoplay > 0) {
        untilAutoplay -= seconds;
        if (untilAutoplay <= 0) session.play();
      }
      session.tick(seconds);
      chart.size = session.candleSize;
      chart.draw(session.step, session.book, session.dragging ? 0 : still ? 1 : SCALE_EASE);
      for (const { id, price } of session.getView().lines)
        handles.get(id)?.style.setProperty("top", `${chart.priceToY(price)}px`);
    });
  }, [session]);

  /**
   * Space plays and pauses from anywhere on the page while the demo is ahead or on screen;
   * past it, Space scrolls as usual. A button reached with Tab keeps its own Space.
   * Returns whether the key was used.
   */
  const onSpace = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== " " || event.defaultPrevented || hasModifier(event) || event.shiftKey) return false;
    const root = rootRef.current!;
    const control = (event.target as Element).closest?.<HTMLElement>(
      "button, summary, input, select, textarea, [contenteditable]",
    );
    const isDemoInput = control?.matches("input") && root.contains(control);
    if (control && control.dataset.command !== "play" && !isDemoInput) return false;

    const bounds = root.getBoundingClientRect();
    const middle = bounds.top + bounds.height / 2;
    if (middle < HEADER_HEIGHT) return false;

    event.preventDefault();
    if (event.repeat) return true;
    if (middle > innerHeight) start();
    else {
      if (!control) takeFocus();
      run("play");
    }
    return true;
  });

  useEffect(() => {
    let used = false;
    const onKeyDown = (event: KeyboardEvent) => {
      used = onSpace(event) || used;
    };
    /* a focused button would click when the key goes up */
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.key !== " " || !used) return;
      used = false;
      event.preventDefault();
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("keyup", onKeyUp);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("keyup", onKeyUp);
    };
  }, []);

  const onShortcut = (event: ReactKeyboardEvent) => {
    if ((event.target as Element).matches("input") || hasModifier(event)) return;
    const command = SHORTCUTS[event.key.toLowerCase()];
    if (!command) return;
    event.preventDefault();
    if (event.repeat && command === "play") return;
    run(command);
  };

  /* a button pressed with the mouse hands the focus back, so the shortcuts keep working */
  const onClick = (event: MouseEvent) => {
    if (event.detail && (event.target as Element).closest("button")) takeFocus();
  };

  const onPointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
    if (event.pointerType !== "mouse" || !chartRef.current) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    chartRef.current.pointer = { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
  };
  const onPointerLeave = () => {
    if (chartRef.current) chartRef.current.pointer = null;
  };

  return (
    <div
      ref={rootRef}
      className="demo frame"
      tabIndex={0}
      role="group"
      aria-label="Interactive replay demo. Keys: Space play, B back one candle, N next candle, H next hour, D next day, C buy, V sell, X close all, E breakeven."
      onKeyDown={onShortcut}
      onClick={onClick}
      onBlur={(event) => {
        if (event.target === event.currentTarget) delete event.currentTarget.dataset.held;
      }}
    >
      <div className="demo-bar">
        <b>EURUSD_RP</b>
        <Segmented
          label="Timeframe"
          options={TIMEFRAME_OPTIONS}
          value={view.timeframe}
          onChange={(timeframe) => {
            touchedRef.current = true;
            session.setTimeframe(timeframe);
          }}
        />
        <span className="status num">{view.playing ? `Playing at ${view.speed}` : "Paused"}</span>
      </div>
      <div className="demo-body">
        <DemoPanel
          view={view}
          ticket={ticket}
          onTicketChange={setTicket}
          onCommand={run}
          onClosePosition={(id, half) => {
            touchedRef.current = true;
            session.closePosition(id, half);
          }}
        />
        <div className="stage">
          <canvas
            ref={canvasRef}
            aria-label="Replay price chart"
            onClick={takeFocus}
            onPointerMove={onPointerMove}
            onPointerLeave={onPointerLeave}
          />
          <PriceHandles
            lines={view.lines}
            elements={handlesRef}
            toPrice={(y) => {
              const chart = chartRef.current!;
              return chart.yToPrice(Math.max(4, Math.min(chart.plotHeight - 4, y)));
            }}
            onGrab={(id) => {
              touchedRef.current = true;
              session.grabLine(id);
            }}
            onDrag={(id, price) => session.dragLine(id, price)}
            onRelease={(id) => session.releaseLine(id)}
            onNudge={(id, pips) => session.nudgeLine(id, pips)}
          />
          <div className="toast" role="status">
            {view.note}
          </div>
        </div>
      </div>
    </div>
  );
}
