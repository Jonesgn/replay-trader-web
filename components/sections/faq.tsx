import { questions } from "@/content/site";

export function Faq() {
  return (
    <section id="faq">
      <div className="split">
        <h2 data-reveal="">Questions</h2>
        <div data-reveal="">
          {questions.map(({ question, answer }, i) => (
            <details key={question} open={i === 0}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
