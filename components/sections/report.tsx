import { MONTHS } from "@/lib/format";
import { monthlyReturns } from "@/lib/report";
import { SectionHead } from "../ui/section-head";
import { ReportExplorer } from "./report-explorer";

export function Report() {
  return (
    <section id="report">
      <SectionHead
        title="Find out if the strategy holds up"
        intro="It's easy to remember the winners and trust a strategy too soon. When the period ends you get a full report, and you can ask for one at any point before that. Worst day is measured on open equity, like a prop firm's daily loss rule."
      />
      <ReportExplorer>
        <MonthlyReturns />
      </ReportExplorer>
      <p className="caption" data-reveal="">
        The report has more than 40 measures in all. Among them are Sortino, Calmar, recovery factor, longest
        losing streak, longest time below the peak, time in the market, and what you paid in commission and
        swap.
      </p>
    </section>
  );
}

function MonthlyReturns() {
  return (
    <div className="table-scroll" tabIndex={0} role="region" aria-label="Monthly returns">
      <table className="monthly num">
        <tbody>
          <tr>
            <th>%</th>
            {MONTHS.map((month) => (
              <th key={month}>{month}</th>
            ))}
            <th>Year</th>
          </tr>
          {monthlyReturns().map(({ year, months, total }) => (
            <tr key={year}>
              <th>{year}</th>
              {months.map((value, month) => (
                <ReturnCell key={month} value={value} />
              ))}
              <ReturnCell value={total} strength={0.1} />
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ReturnCell({ value, strength }: { value: number | null; strength?: number }) {
  if (value === null) return <td />;
  const alpha = strength ?? Math.min(0.5, 0.06 + Math.abs(value) * 0.075);
  const color = value >= 0 ? "79, 195, 138" : "240, 113, 125";
  return (
    <td style={{ background: `rgba(${color}, ${alpha.toFixed(2)})` }}>
      {value < 0 && "−"}
      {Math.abs(value).toFixed(1)}
    </td>
  );
}
