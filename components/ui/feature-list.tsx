interface Feature {
  title: string;
  text: string;
}

export function FeatureList({ items }: { items: Feature[] }) {
  return (
    <div className="feature-list" data-reveal="">
      {items.map(({ title, text }) => (
        <div key={title}>
          <h3>{title}</h3>
          <p>{text}</p>
        </div>
      ))}
    </div>
  );
}
