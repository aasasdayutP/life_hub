import Motif from "@/components/Motif";
import { getTier, type Tier } from "@/lib/drink";

export const TIER_COLOR: Record<Tier, string> = {
  S: "bg-sun text-ink",
  A: "bg-forest text-white",
  B: "bg-indigo text-white",
  C: "bg-plum text-ink",
  D: "bg-line text-ink",
};

export function StarIcon({ filled }: { filled: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="h-full w-full"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={1.5}
    >
      <path d="m12 2.5 2.9 6.2 6.8.8-5 4.6 1.3 6.7-6-3.4-6 3.4 1.3-6.7-5-4.6 6.8-.8Z" />
    </svg>
  );
}

export function Stars({ rating }: { rating: number }) {
  return (
    <span
      role="img"
      aria-label={`${rating} จาก 5 ดาว`}
      className="flex gap-0.5 text-ink"
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <span key={star} className="h-4 w-4">
          <StarIcon filled={star <= rating} />
        </span>
      ))}
    </span>
  );
}

export function TierBadge({
  rating,
  className = "h-10 w-10 text-xl",
}: {
  rating: number;
  className?: string;
}) {
  const tier = getTier(rating);

  return (
    <span
      className={`flex shrink-0 items-center justify-center font-display ${TIER_COLOR[tier]} ${className}`}
    >
      <span className="sr-only">Tier </span>
      {tier}
    </span>
  );
}

export function Tags({ tags }: { tags: string[] }) {
  return (
    <span className="flex flex-wrap gap-1.5">
      {tags.map((tag) => (
        <span
          key={tag}
          className="max-w-full truncate bg-canvas px-2 py-1 text-xs font-medium text-ink"
        >
          #{tag}
        </span>
      ))}
    </span>
  );
}

// ไม่มีรูปจะแสดงลายแก้วแทน
export function DrinkImage({
  src,
  className,
}: {
  src: string | null;
  className: string;
}) {
  if (!src) {
    return (
      <div
        className={`flex items-center justify-center bg-sand text-ink ${className}`}
      >
        <Motif name="drink" className="h-1/2 max-h-24 w-1/2" strokeWidth={3} />
      </div>
    );
  }

  // รูปต้องใช้ cookie ของผู้ใช้ next/image ย่อให้ไม่ได้
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" loading="lazy" className={`bg-canvas ${className}`} />
  );
}
