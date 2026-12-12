import type { Dict } from "@/i18n/en";
import type { PostKind } from "@/lib/community";

// Label and colour for each kind of post. Shop updates have their own look
// so readers can tell them from people's own posts.
export const KIND_STYLE: Record<PostKind, string> = {
  discussion: "bg-page text-muted",
  question: "bg-sky-50 text-sky-800",
  recommend: "bg-amber-50 text-amber-800",
  looking_for: "bg-violet-50 text-violet-800",
  shop_update: "bg-brand/10 text-brand",
};

export const kindLabel = (t: Dict, kind: PostKind) => t.community.kinds[kind];

// The kinds a person picks when writing; shop updates only for shop owners
export const PEOPLE_KINDS: PostKind[] = ["discussion", "question", "recommend", "looking_for"];

export function timeAgo(date: string, t: Dict) {
  const diff = Date.now() - new Date(date).getTime();
  if (diff < 60_000) return t.comments.justNow;
  if (diff < 3_600_000) return t.comments.mins(Math.floor(diff / 60_000));
  if (diff < 86_400_000) return t.comments.hours(Math.floor(diff / 3_600_000));
  return t.comments.days(Math.floor(diff / 86_400_000));
}
