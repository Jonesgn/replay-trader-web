import { journalFiles } from "@/content/site";
import { journalEntries } from "@/lib/journal";
import { FeatureList } from "../ui/feature-list";
import { SectionHead } from "../ui/section-head";
import { JournalViewer } from "./journal-viewer";

export function Journal() {
  return (
    <section id="journal">
      <SectionHead
        title="Review each trade with its chart"
        intro="A week later you won't remember why you took it. Replay Trader saves a picture of the chart when you enter and another when you exit, and keeps them with the result, the costs and how far price went each way."
      />
      <JournalViewer entries={journalEntries()} />
      <div className="files" data-reveal="">
        <h3>Four files stay on your computer, next to the pictures</h3>
        <FeatureList items={journalFiles} />
      </div>
    </section>
  );
}
