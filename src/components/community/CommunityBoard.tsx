"use client";

import { useState } from "react";
import Link from "next/link";
import { EmptyState } from "@/components/PageShell";
import { btnPlain, btnPrimary } from "@/lib/buttons";
import { useT } from "@/i18n/client";
import type { BoardPost, PostKind } from "@/lib/community";
import PostCard from "./PostCard";
import PostComposer from "./PostComposer";
import { kindLabel } from "./kinds";

const FILTERS: (PostKind | null)[] = [null, "question", "recommend", "looking_for", "discussion", "shop_update"];

interface CommunityBoardProps {
  /** Campus id, or null for the all-Nashwa board */
  board: string | null;
  initialPosts: BoardPost[];
  initialHasMore: boolean;
  viewerUid: string | null;
  /** Whether this person can write here; otherwise why not */
  posting: { allowed: true; asShop: boolean } | { allowed: false; reason: "signIn" | "join" };
  /** Join button for a campus board, drawn by the campus page */
  joinAction?: React.ReactNode;
  /** The campus whose board this viewer moderates, and how much waits for them */
  moderation?: { campus: string; waiting: number } | null;
}

export default function CommunityBoard({ board, initialPosts, initialHasMore, viewerUid, posting, joinAction, moderation = null }: CommunityBoardProps) {
  const t = useT();
  const [posts, setPosts] = useState(initialPosts);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [kind, setKind] = useState<PostKind | null>(null);
  const [loading, setLoading] = useState(false);

  const load = async (nextKind: PostKind | null, before: string | null) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ board: board ?? "all" });
      if (nextKind) params.set("kind", nextKind);
      if (before) params.set("before", before);
      const res = await fetch(`/api/community/posts?${params}`);
      if (!res.ok) throw new Error();
      const data = (await res.json()) as { posts: BoardPost[]; hasMore: boolean };
      setPosts((prev) => {
        if (!before) return data.posts;
        const shown = new Set(prev.map((p) => p.post_uid));
        return [...prev, ...data.posts.filter((p) => !shown.has(p.post_uid))];
      });
      setHasMore(data.hasMore);
    } catch {
      // the list stays as it was
    } finally {
      setLoading(false);
    }
  };

  const pickKind = (next: PostKind | null) => {
    setKind(next);
    load(next, null);
  };

  return (
    <div className="flex flex-col gap-3">
      {posting.allowed ? (
        <PostComposer board={board} canPostAsShop={posting.asShop} onPosted={() => load(kind, null)} />
      ) : (
        <div className="card flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <p className="text-sm text-muted">{posting.reason === "signIn" ? t.community.signInToPost : t.community.joinToPost}</p>
          {posting.reason === "signIn" ? <Link href="/email" className={btnPrimary}>{t.nav.signIn}</Link> : joinAction}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-1 text-xs">
        {moderation && (
          <Link href="/community/moderate" className="font-semibold text-brand hover:underline">{t.community.moderation(moderation.waiting)}</Link>
        )}
        <Link href="/community/rules" className="text-muted hover:text-brand hover:underline">{t.community.rules}</Link>
      </div>

      <div className="flex gap-1.5 overflow-x-auto custom-scrollbar" role="tablist" aria-label={t.community.filterLabel}>
        {FILTERS.map((k) => (
          <button
            key={k ?? "all"}
            type="button"
            role="tab"
            aria-selected={kind === k}
            onClick={() => pickKind(k)}
            className={`shrink-0 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              kind === k ? "border-brand bg-brand/10 text-brand" : "border-line bg-white text-muted hover:border-brand"
            }`}
          >
            {k ? kindLabel(t, k) : t.community.allPosts}
          </button>
        ))}
      </div>

      {posts.length === 0 && !loading ? (
        <EmptyState title={t.community.emptyTitle} text={kind ? t.community.emptyKindText : t.community.emptyText} />
      ) : (
        <div className={`flex flex-col gap-2.5 ${loading && posts.length === 0 ? "opacity-50" : ""}`}>
          {posts.map((post) => (
            <PostCard
              key={post.post_uid}
              post={post}
              viewerUid={viewerUid}
              showCampus={board === null}
              moderatorOf={moderation?.campus ?? null}
              onDeleted={(id) => setPosts((prev) => prev.filter((p) => p.post_uid !== id))}
            />
          ))}
        </div>
      )}

      {hasMore && (
        <button
          type="button"
          disabled={loading}
          onClick={() => load(kind, posts[posts.length - 1]?.created_at ?? null)}
          className={`${btnPlain} self-center`}
        >
          {loading ? t.community.loading : t.community.loadMore}
        </button>
      )}
    </div>
  );
}
