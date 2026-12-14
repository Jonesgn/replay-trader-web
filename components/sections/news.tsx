import { SectionHead } from "../ui/section-head";
import { NewsCalendar } from "./news-calendar";

export function News() {
  return (
    <section id="news">
      <SectionHead
        title="The news calendar doesn't spoil the ending"
        intro="Any strategy looks good when you already know the number. Here releases appear on the chart days ahead, with forecast and previous, and the actual one shows up only when the replay clock reaches it. You can also have the replay pause before high-impact news."
      />
      <NewsCalendar />
      <p className="caption" data-reveal="">
        {"Illustrative values. Event history comes from MetaTrader 5's own economic calendar."}
      </p>
    </section>
  );
}
