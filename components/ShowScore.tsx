import { Star } from "lucide-react";

interface ShowScoreProps {
  score?: string;
  compact?: boolean;
}

export default function ShowScore({ score, compact = false }: ShowScoreProps) {
  const value = score?.trim() || "N/A";
  const unavailable = value.toUpperCase() === "N/A";

  return (
    <span
      aria-label={unavailable ? "Score unavailable" : `Score ${value}`}
      className={`show-score${compact ? " show-score--compact" : ""}${unavailable ? " show-score--unavailable" : ""}`}
      title="Catalog score"
    >
      {!unavailable && <Star aria-hidden="true" fill="currentColor" size={compact ? 11 : 13} />}
      {value}
    </span>
  );
}
