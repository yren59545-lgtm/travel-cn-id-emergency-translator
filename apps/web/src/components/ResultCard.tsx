import type { ReactNode } from "react";

interface ResultCardProps {
  title: string;
  children: ReactNode;
}

export function ResultCard({ title, children }: ResultCardProps) {
  return (
    <section className="result-card" aria-labelledby={`${title}-title`}>
      <h3 id={`${title}-title`}>{title}</h3>
      {children}
    </section>
  );
}
