import { SectionHead } from "../ui/section-head";
import { RewindDemo } from "./rewind-demo";

export function Rewind() {
  return (
    <section id="rewind">
      <SectionHead
        title="Go back one candle and your account goes back too"
        intro="A wrong click shouldn't cost you the whole session. Press B and the last candle never happened. Trades opened after it disappear, closed trades reopen, and the balance and journal return to what they were."
      />
      <RewindDemo />
    </section>
  );
}
