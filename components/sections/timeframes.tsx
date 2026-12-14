import { SectionHead } from "../ui/section-head";
import { TimeframesBoard } from "./timeframes-board";

export function Timeframes() {
  return (
    <section id="charts">
      <SectionHead
        title="Every timeframe moves together"
        intro="If you read the trend on D1 and enter on H1, replaying a single chart isn't enough. Open as many as you need, with your own templates and drawings. They all follow the same clock and show your orders."
      />
      <TimeframesBoard />
      <div className="facts" data-reveal="">
        <div>
          <strong className="num">218,472</strong>
          <p>one-minute candles replayed in our accuracy test: seven months of AUDUSD.</p>
        </div>
        <div>
          <strong className="num">0</strong>
          <p>{"differences from the broker's own candles."}</p>
        </div>
        <p>
          Each candle is checked on open, high, low and close. The 3,648 hourly candles built from them
          matched too.
        </p>
      </div>
    </section>
  );
}
