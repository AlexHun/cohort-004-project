import { Star } from "lucide-react";

export function StarRatingDisplay({
  average,
  count,
  size = "sm",
  className,
}: {
  average: number | null;
  count: number;
  size?: "sm" | "md";
  className?: string;
}) {
  const starSize = size === "md" ? "size-4" : "size-3.5";

  if (average === null || count === 0) {
    return null;
  }

  return (
    <span
      className={`inline-flex items-center gap-1 text-muted-foreground ${className ?? ""}`}
    >
      <Star className={`${starSize} fill-amber-400 text-amber-400`} />
      <span className="font-medium text-foreground">
        {average.toFixed(1)}
      </span>
      <span>
        ({count} {count === 1 ? "rating" : "ratings"})
      </span>
    </span>
  );
}
