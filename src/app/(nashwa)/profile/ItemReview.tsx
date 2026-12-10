import { Star } from "@mynaui/icons-react";
import { btnPrimary } from "@/lib/buttons";

export function Stars({ rating }: { rating: number }) {
  return (
    <span className="flex gap-0.5 text-amber-500" role="img" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star key={star} size={15} fill={star <= rating ? "currentColor" : "none"} />
      ))}
    </span>
  );
}

interface ItemReviewProps {
  review?: { rating: number; review_text: string | null };
  form?: { rating: number; text: string; submitting?: boolean };
  onChange: (change: { rating?: number; text?: string }) => void;
  onSubmit: () => void;
}

// Under a delivered product: the customer's review, or the form to write one
export default function ItemReview({ review, form, onChange, onSubmit }: ItemReviewProps) {
  if (review) {
    return (
      <div className="rounded-lg bg-page px-3 py-2.5 text-sm">
        <Stars rating={review.rating} />
        {review.review_text && <p className="mt-1 wrap-break-word">{review.review_text}</p>}
      </div>
    );
  }

  const rating = form?.rating ?? 0;
  return (
    <div className="flex flex-col gap-2 rounded-lg bg-page px-3 py-2.5 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <span className="font-semibold">How was it?</span>
        <div className="flex">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              aria-label={`${star} ${star === 1 ? "star" : "stars"}`}
              aria-pressed={rating === star}
              onClick={() => onChange({ rating: star })}
              className={`p-1.5 cursor-pointer ${star <= rating ? "text-amber-500" : "text-[#a09b97] hover:text-amber-500"}`}
            >
              <Star size={22} fill={star <= rating ? "currentColor" : "none"} />
            </button>
          ))}
        </div>
      </div>
      {rating > 0 && (
        <>
          <textarea
            value={form?.text ?? ""}
            onChange={(e) => onChange({ text: e.target.value })}
            rows={2}
            aria-label="Your review"
            placeholder="What should other people know?"
            className="w-full resize-none border border-line bg-white px-3 py-2 outline-none focus:border-brand"
          />
          <button type="button" disabled={form?.submitting} onClick={onSubmit} className={`${btnPrimary} self-end`}>
            {form?.submitting ? "Sending..." : "Post review"}
          </button>
        </>
      )}
    </div>
  );
}
