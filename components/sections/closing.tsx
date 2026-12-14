import { site } from "@/content/site";
import { Globe } from "../ui/globe";
import { DownloadButton } from "./download-button";

export function Closing() {
  return (
    <section className="closing" id="get">
      <Globe />
      <div className="closing-body">
        <h2 data-reveal="">Put your strategy through a few years this week</h2>
        <p data-reveal="">Add Replay Trader to your MetaTrader 5, pick a date and press play.</p>
        {site.price && (
          <p className="price" data-reveal="">
            {site.price}
          </p>
        )}
        <DownloadButton url={site.downloadUrl}>
          <p className="caption" data-reveal="">
            For MetaTrader 5 on a computer. A demo account is enough.
          </p>
        </DownloadButton>
      </div>
    </section>
  );
}
