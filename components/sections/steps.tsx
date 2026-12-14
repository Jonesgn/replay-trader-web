import { Mock, MockField, MockLine } from "../ui/mock";
import { SectionHead } from "../ui/section-head";

export function Steps() {
  return (
    <section id="start">
      <SectionHead
        title="Set it up in three steps"
        intro="There is no other platform to install and no data package to buy. Replay Trader reads the history your broker already gives you in MetaTrader 5."
      />
      <div className="frame mocks num" style={{ marginBottom: 0 }} data-reveal="">
        <Mock
          title="1. Add the file"
          text="Copy one file into MT5's Experts folder and refresh the Navigator."
        >
          <div>
            <div className="mock-title">
              <b>Navigator</b>
            </div>
            <MockLine label="Indicators" />
            <MockLine label={<b>Expert Advisors</b>} />
            <MockLine
              className="active"
              label={
                <b className="nested" style={{ "--d": 1 }}>
                  ReplayTrader
                </b>
              }
            />
            <MockLine label="Scripts" />
            <MockLine label="Services" />
          </div>
        </Mock>
        <Mock
          title="2. Drag it onto a chart"
          text="Choose the dates and the starting balance. The replay opens on the chart you dropped it on."
        >
          <div>
            <div className="mock-title">
              <b>Your test</b>
              <span className="pill">
                <span>EURUSD, H1</span>
              </span>
            </div>
            <MockField label="Start">3 Jan 2022</MockField>
            <MockField label="End">30 Dec 2024</MockField>
            <MockField label="Balance">$10,000</MockField>
            <MockField label="Session name">london-breakout</MockField>
          </div>
        </Mock>
        <Mock
          title="3. Press play"
          text="Trade from the panel as if the market were open. Your session saves itself as you go."
        >
          <div>
            <div className="mock-title" style={{ margin: 0 }}>
              <b>Mon 3 Jan 2022, 09:00</b>
            </div>
            <div className="mock-play">
              <span>Play</span>
              <span>1h/s</span>
            </div>
            <MockLine label="Balance" value={<b>$10,000.00</b>} />
            <MockLine label="Stop loss" value={<b>18 pips</b>} />
            <div className="mock-orders">
              <span style={{ background: "var(--sell)" }}>Sell</span>
              <span style={{ background: "var(--buy)" }}>Buy</span>
            </div>
          </div>
        </Mock>
      </div>
    </section>
  );
}
