import { platformComparison } from "@/content/site";
import { SectionHead } from "../ui/section-head";
import { SetupChart } from "./setup-chart";

const OTHER = "A separate backtesting platform";
const OURS = "Replay Trader";

export function Setup() {
  return (
    <section id="setup">
      <SectionHead
        title="Test in the MetaTrader you already know"
        intro="Many backtesting tools are a separate platform. You have to learn a new interface, and the indicators you trade with may not come along. Replay Trader runs on your own MT5 chart. Drop it there and your indicators stay where they are."
      />
      <SetupChart />
      <p className="caption" data-reveal="">
        {
          "Indicators that read candles work as they are, and most do. The few that need the live bid and ask quote don't."
        }
      </p>
      <table className="versus" data-reveal="">
        <thead>
          <tr>
            <th>
              <span className="sr-only">Topic</span>
            </th>
            <th>{OTHER}</th>
            <th>{OURS}</th>
          </tr>
        </thead>
        <tbody>
          {platformComparison.map(({ topic, other, replayTrader }) => (
            <tr key={topic}>
              <th scope="row">{topic}</th>
              <td data-label={OTHER}>{other}</td>
              <td data-label={OURS}>{replayTrader}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
