import { ALL_TRADES, analysisViews } from "@/lib/analysis";
import { SectionHead } from "../ui/section-head";
import { AnalysisExplorer } from "./analysis-explorer";

export function Analysis() {
  return (
    <section id="analysis">
      <SectionHead
        title="See what to keep and what to cut"
        intro="One total hides a lot. A strategy can make money at one hour and give it back at another. The report splits your trades by hour, weekday, direction, exit and size of the result, so you know what to change in the next test."
      />
      <AnalysisExplorer views={analysisViews()} summary={ALL_TRADES} />
    </section>
  );
}
