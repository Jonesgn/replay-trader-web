import { details } from "@/content/site";
import { FeatureList } from "../ui/feature-list";
import { Mock, MockLine } from "../ui/mock";
import { SectionHead } from "../ui/section-head";
import { AlertLine, LocalTimes, OrderTicket, TwoMarkets } from "./details-mocks";

const COSTS = [
  { name: "Spread", detail: "0.2 pips", amount: "$0.80" },
  { name: "Commission", detail: "both sides", amount: "$2.40" },
  { name: "Slippage", detail: "entry and stop", amount: "$0.80" },
  { name: "Swap", detail: "Wednesday, triple", amount: "$7.80" },
];

const SAVED_SESSION = [
  { label: "Stopped at", value: "14 Mar 2023, 10:25" },
  { label: "Balance", value: "$10,842.30" },
  { label: "Trades so far", value: "61" },
  { label: "Open positions", value: "1" },
  { label: "Pending orders", value: "2" },
];

export function Details() {
  return (
    <section id="details">
      <SectionHead
        title="Manage trades the way you do live"
        intro="A test that ignores costs will look better than your real results. Here you size each trade by risk, pay spread, commission and swap, and move stops or take partials as you would with real money."
      />
      <div className="frame mocks num" data-reveal="">
        <Mock title="Size by risk" text="Type lots, or a risk % and let the stop distance decide the size.">
          <OrderTicket />
        </Mock>
        <Mock
          title="Two markets at once"
          text="Run one replay per symbol, each with its own clock and account."
        >
          <TwoMarkets />
        </Mock>
        <Mock
          title="Costs included"
          text="Spread, commission, slippage and overnight swap, with triple-swap days."
        >
          <div>
            <div className="mock-title">
              <b>Costs of one trade</b>0.40 lots
            </div>
            {COSTS.map(({ name, detail, amount }) => (
              <MockLine
                key={name}
                label={
                  <span>
                    {name} / <b>{detail}</b>
                  </span>
                }
                value={amount}
              />
            ))}
            <MockLine className="total" label={<b>Total</b>} value={<b>$11.80</b>} />
          </div>
        </Mock>
        <Mock title="Alert lines" text="Draw a horizontal line and the replay pauses when price touches it.">
          <AlertLine />
        </Mock>
        <Mock
          title="Pick up where you stopped"
          text="Sessions save themselves. Close MT5 and continue another day."
        >
          <div>
            <div className="mock-title">
              <b>london-breakout</b>
              <span className="pill">
                <span>GBPUSD</span>
              </span>
            </div>
            {SAVED_SESSION.map(({ label, value }) => (
              <MockLine key={label} label={label} value={<b>{value}</b>} />
            ))}
          </div>
        </Mock>
        <Mock
          title="Your local time"
          text="New York, London, Central Europe or Brazil, with past daylight saving changes."
        >
          <LocalTimes />
        </Mock>
      </div>
      <FeatureList items={details} />
    </section>
  );
}
