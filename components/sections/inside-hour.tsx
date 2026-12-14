import { SectionHead } from "../ui/section-head";
import { HourComparison } from "./hour-comparison";

export function InsideHour() {
  return (
    <section id="inside">
      <SectionHead
        title="Know which came first, the stop or the target"
        intro="One hourly candle can touch both your stop and your target. Scrolling back on the chart, you can only guess if that trade won or lost. Replay Trader goes through the hour minute by minute, and can use your broker's real ticks when you want more detail."
      />
      <HourComparison />
      <p className="caption" data-reveal="">
        Two different hours that draw the same hourly candle. Buy 0.79 lots at 14:00, stop 12 pips, target 18
        pips, commission included.
      </p>
    </section>
  );
}
