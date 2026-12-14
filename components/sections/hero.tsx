import Image from "next/image";
import mt5Logo from "@/assets/mt5.webp";
import { HeroDemo } from "../demo/hero-demo";
import { Ribbon } from "../ui/ribbon";

const TITLE = "Trade the past as if it were live";

export function Hero() {
  return (
    <section className="hero" id="top">
      <Ribbon />
      <h1>
        {TITLE.split(" ").flatMap((word, i) => [
          <span key={word} style={{ "--i": i }}>
            {word}
          </span>,
          " ",
        ])}
      </h1>
      <p>
        <strong className="lead">
          The manual strategy tester for{" "}
          <span className="nowrap">
            <span className="mt5-tag">
              <Image src={mt5Logo} width={20} height={20} alt="" unoptimized />
              MetaTrader&nbsp;5
            </span>
            .
          </span>
        </strong>{" "}
        {
          "Replay any date candle by candle on the charts you already use, with your own indicators and your broker's prices. At the end, a full report shows what worked and what didn't."
        }
      </p>
      <HeroDemo />
      <p className="caption">
        {
          "The demo runs in your browser on generated prices. Drag the stop, target and alert lines. The real one runs inside MetaTrader 5, on your broker's history."
        }
      </p>
    </section>
  );
}
