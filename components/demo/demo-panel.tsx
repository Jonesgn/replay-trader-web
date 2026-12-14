import type { ReactNode } from "react";
import { money } from "@/lib/format";
import type { OrderTicket, SessionView } from "@/lib/replay-session";
import { Weave } from "../ui/weave";

export type Command =
  | "play"
  | "slower"
  | "faster"
  | "back"
  | "nextCandle"
  | "nextHour"
  | "nextDay"
  | "buy"
  | "sell"
  | "closeAll"
  | "breakeven";

/** What is typed in the fields, which may not be a number yet. */
export interface TicketInput {
  risk: string;
  stop: string;
  target: string;
}

const FIELDS: { name: keyof TicketInput; label: string }[] = [
  { name: "risk", label: "Risk %" },
  { name: "stop", label: "Stop, pips" },
  { name: "target", label: "Target, pips" },
];

export function parseTicket({ risk, stop, target }: TicketInput): OrderTicket {
  const read = (text: string, fallback: number) => {
    const value = parseFloat(text.replace(",", "."));
    return Number.isFinite(value) && value >= 0 ? value : fallback;
  };
  return { riskPercent: read(risk, 1), stopPips: read(stop, 20), targetPips: read(target, 40) };
}

interface DemoPanelProps {
  view: SessionView;
  ticket: TicketInput;
  onTicketChange: (ticket: TicketInput) => void;
  onCommand: (command: Command) => void;
  onClosePosition: (id: number, half: boolean) => void;
}

export function DemoPanel({ view, ticket, onTicketChange, onCommand, onClosePosition }: DemoPanelProps) {
  return (
    <div className="panel weave">
      <Weave index={0} />
      <div>
        <div className="clock num">{view.clock}</div>
        <div className="next-event num">{view.nextEvent}</div>
      </div>
      <div className="row">
        <CommandButton command="play" onCommand={onCommand} className="key play" shortcut="Space">
          {view.playing ? "Pause" : "Play"}
        </CommandButton>
        <CommandButton command="slower" onCommand={onCommand} className="key key-small" label="Slower">
          «
        </CommandButton>
        <span className="speed num" aria-live="polite">
          {view.speed}
        </span>
        <CommandButton command="faster" onCommand={onCommand} className="key key-small" label="Faster">
          »
        </CommandButton>
      </div>
      <div className="row">
        <CommandButton command="back" onCommand={onCommand} shortcut="B" title="Back one candle">
          Back
        </CommandButton>
        <CommandButton command="nextCandle" onCommand={onCommand} shortcut="N" title="Next candle">
          Next
        </CommandButton>
        <CommandButton command="nextHour" onCommand={onCommand} shortcut="H" title="Next full hour">
          +1h
        </CommandButton>
        <CommandButton command="nextDay" onCommand={onCommand} shortcut="D" title="Next day">
          Day
        </CommandButton>
      </div>
      <div className="account num">
        <span>Balance</span>
        <b>{view.balance}</b>
        <span>Equity</span>
        <b>{view.equity}</b>
        <span>Closed trades</span>
        <b>{view.closedTrades}</b>
      </div>
      <div className="row">
        {FIELDS.map(({ name, label }) => (
          <div key={name} className="field">
            <label htmlFor={`ticket-${name}`}>{label}</label>
            <input
              id={`ticket-${name}`}
              inputMode="decimal"
              value={ticket[name]}
              onChange={(event) => onTicketChange({ ...ticket, [name]: event.target.value })}
            />
          </div>
        ))}
      </div>
      <div className="row">
        <CommandButton command="sell" onCommand={onCommand} className="order sell num">
          Sell <b>{view.bid}</b>
        </CommandButton>
        <CommandButton command="buy" onCommand={onCommand} className="order buy num">
          Buy <b>{view.ask}</b>
        </CommandButton>
      </div>
      <div className="row">
        <CommandButton command="closeAll" onCommand={onCommand} shortcut="X">
          Close all
        </CommandButton>
        <CommandButton command="breakeven" onCommand={onCommand} shortcut="E">
          Breakeven
        </CommandButton>
      </div>
      <ul className="positions num">
        {view.positions.map(({ id, title, profit }) => (
          <li key={id}>
            <span>{title}</span>
            <i className={profit >= 0 ? "gain" : "loss"}>{money(profit, true)}</i>
            <button
              type="button"
              aria-label={`Close half of position ${id}`}
              onClick={() => onClosePosition(id, true)}
            >
              ½
            </button>
            <button
              type="button"
              aria-label={`Close position ${id}`}
              onClick={() => onClosePosition(id, false)}
            >
              ×
            </button>
          </li>
        ))}
        {!view.positions.length && <li className="no-positions">No open positions</li>}
      </ul>
    </div>
  );
}

interface CommandButtonProps {
  command: Command;
  onCommand: (command: Command) => void;
  className?: string;
  shortcut?: string;
  label?: string;
  title?: string;
  children: ReactNode;
}

function CommandButton({
  command,
  onCommand,
  className = "key",
  shortcut,
  label,
  title,
  children,
}: CommandButtonProps) {
  return (
    <button
      type="button"
      className={className}
      data-command={command}
      aria-label={label}
      title={title}
      onClick={() => onCommand(command)}
    >
      {children}
      {shortcut && (
        <>
          {" "}
          <kbd>{shortcut}</kbd>
        </>
      )}
    </button>
  );
}
