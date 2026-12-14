import type { CSSProperties, ReactNode } from "react";

interface MockProps {
  title: string;
  text: string;
  /** A small, simplified picture of the product. Screen readers skip it. */
  children: ReactNode;
}

export function Mock({ title, text, children }: MockProps) {
  return (
    <figure>
      <div className="mock" aria-hidden="true">
        {children}
      </div>
      <figcaption>
        <h3>{title}</h3>
        <p>{text}</p>
      </figcaption>
    </figure>
  );
}

interface MockLineProps {
  label: ReactNode;
  value?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

export function MockLine({ label, value, className = "", style }: MockLineProps) {
  return (
    <div className={`mock-line ${className}`} style={style}>
      {label}
      {value}
    </div>
  );
}

export function MockField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="mock-field">
      {label}
      <span className="pill">{children}</span>
    </div>
  );
}
