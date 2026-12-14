import { navigation } from "@/content/site";
import { Logo } from "./ui/logo";

export function SiteFooter() {
  return (
    <footer>
      <div>
        <Logo />
        <ul>
          {navigation.map(({ label, href }) => (
            <li key={href}>
              <a href={href}>{label}</a>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <p>
          {
            "Replay Trader is a simulator for practice and research. Simulated results are hypothetical and don't guarantee future performance. Trading involves risk of loss."
          }
        </p>
        <p>
          MetaTrader 5 is a trademark of MetaQuotes Ltd. Replay Trader is independent and not affiliated with
          MetaQuotes or any broker.
        </p>
      </div>
    </footer>
  );
}
