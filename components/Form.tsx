import type { Result } from "@/lib/stats";

export default function Form({ results }: { results: Result[] }) {
  return (
    <span className="form">
      {results.map((r, i) => (
        <span key={i} className={`dot ${r}`}>
          {r}
        </span>
      ))}
    </span>
  );
}
