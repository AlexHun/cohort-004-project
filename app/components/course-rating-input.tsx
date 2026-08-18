import { useState } from "react";
import { useFetcher } from "react-router";
import { Star } from "lucide-react";

export function CourseRatingInput({
  currentRating,
}: {
  currentRating: number | null;
}) {
  const fetcher = useFetcher({ key: "rate-course" });
  const [hovered, setHovered] = useState<number | null>(null);

  const pendingRating = fetcher.formData?.get("rating");
  const optimisticRating = pendingRating ? Number(pendingRating) : null;
  const displayRating = hovered ?? optimisticRating ?? currentRating ?? 0;

  return (
    <div>
      <p className="mb-1 text-sm font-medium">
        {currentRating ? "Your rating" : "Rate this course"}
      </p>
      <fetcher.Form
        method="post"
        className="flex items-center gap-1"
        onMouseLeave={() => setHovered(null)}
      >
        <input type="hidden" name="intent" value="rate-course" />
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="submit"
            name="rating"
            value={star}
            onMouseEnter={() => setHovered(star)}
            className="p-0.5"
            aria-label={`Rate ${star} star${star > 1 ? "s" : ""}`}
          >
            <Star
              className={`size-6 transition-colors ${
                star <= displayRating
                  ? "fill-amber-400 text-amber-400"
                  : "text-muted-foreground"
              }`}
            />
          </button>
        ))}
      </fetcher.Form>
    </div>
  );
}
