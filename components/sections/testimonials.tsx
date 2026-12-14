import type { ReactNode } from "react";
import { testimonials } from "@/content/site";

const ICONS: ReactNode[] = [
  <>
    <path d="M8 3v28M26 3v28" stroke="#f4f5f6" strokeWidth="2" />
    <path d="M3 9h10v15H3zM21 12h10v12H21z" />
  </>,
  <>
    <path d="M17 1v32" stroke="#f4f5f6" strokeWidth="2" />
    <path d="M9 7h16v20H9z" />
  </>,
];

/** Turns **words** into gradient highlights. */
const highlight = (text: string) =>
  text.split("**").map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : part));

export function Testimonials() {
  if (!testimonials.length) return null;
  return (
    <section id="quotes">
      <h2 className="sr-only">What traders say</h2>
      <div className="quotes">
        {testimonials.map(({ quote, name, role, sample }, i) => (
          <figure key={name} data-reveal="">
            {i === 0 && <CandlesBackdrop />}
            <blockquote>“{highlight(quote)}”</blockquote>
            <figcaption>
              <svg viewBox="0 0 34 34" fill="#f4f5f6" aria-hidden="true">
                {ICONS[i % ICONS.length]}
              </svg>
              <div>
                <b>
                  {name}
                  {sample && <span className="sample-tag">Sample quote</span>}
                </b>
                <span>{role}</span>
              </div>
            </figcaption>
          </figure>
        ))}
      </div>
      <div className="quotes-foot" data-reveal="">
        <span>Runs on the MetaTrader 5 you already have</span>
        <a href="#get">Get it for MT5 →</a>
      </div>
    </section>
  );
}

function CandlesBackdrop() {
  return (
    <svg className="quote-art" viewBox="0 0 540 480" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
      <path
        fill="#0e0f12"
        d="M70 300h120v180H70zM128 250h4v50h-4zM230 190h120v220H230zM288 130h4v60h-4zM288 410h4v70h-4zM390 60h150v250H390zM463 0h4v60h-4zM463 310h4v90h-4z"
      />
    </svg>
  );
}
