export function SectionHead({ title, intro }: { title: string; intro: string }) {
  return (
    <div className="section-head">
      <h2 data-reveal="">{title}</h2>
      <p data-reveal="">{intro}</p>
    </div>
  );
}
