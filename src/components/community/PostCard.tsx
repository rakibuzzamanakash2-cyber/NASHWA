"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart, Message, Pin, Store, Trash } from "@mynaui/icons-react";
import Photo, { PlainPhoto } from "@/components/Photo";
import Lightbox from "@/components/Lightbox";
import VerifiedBadge from "@/components/campus/VerifiedBadge";
import { taka } from "@/lib/taka";
import { useToastStore } from "@/zustand/toastStore";
import { useT } from "@/i18n/client";
import type { BoardPost } from "@/lib/community";
import { KIND_STYLE, kindLabel, timeAgo } from "./kinds";
import PostMenu from "./PostMenu";

interface PostCardProps {
  post: BoardPost;
  viewerUid: string | null;
  /** Show which campus a post is from (on the all-Nashwa board) */
  showCampus?: boolean;
  /** On the post's own page the text is never cut and the comment button doesn't link */
  full?: boolean;
  onDeleted?: (postUid: string) => void;
  /** The campus whose board this viewer moderates */
  moderatorOf?: string | null;
}

const LONG = 400;

export default function PostCard({ post, viewerUid, showCampus = false, full = false, onDeleted, moderatorOf = null }: PostCardProps) {
  const t = useT();
  const router = useRouter();
  const addToast = useToastStore((s) => s.addToast);
  const [reacted, setReacted] = useState(post.reacted);
  const [reactions, setReactions] = useState(post.reaction_count);
  const [expanded, setExpanded] = useState(full);
  const [photo, setPhoto] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pinned, setPinned] = useState(post.is_pinned);
  const [gone, setGone] = useState(false);
  const canModerate = Boolean(moderatorOf && post.university_uid === moderatorOf);

  const asShop = post.kind === "shop_update" && post.shop_uid;
  const name = asShop ? post.shop_name ?? post.author_name : post.author_name;
  const avatar = asShop ? post.shop_photo : post.author_photo;
  const long = post.body.length > LONG;
  const text = expanded || !long ? post.body : `${post.body.slice(0, LONG).trimEnd()}…`;

  const react = async () => {
    if (!viewerUid) return addToast(t.community.signInToReact, "error");
    // show it at once; put it back if the server says no
    setReacted(!reacted);
    setReactions((n) => n + (reacted ? -1 : 1));
    try {
      const res = await fetch(`/api/community/posts/${post.post_uid}/react`, {
        method: "POST",
        headers: { "X-Requested-With": "XMLHttpRequest" },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setReacted(data.reacted);
      setReactions(data.count);
    } catch {
      setReacted(reacted);
      setReactions(post.reaction_count);
      addToast(t.community.failed, "error");
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      const res = await fetch(`/api/community/posts/${post.post_uid}`, {
        method: "DELETE",
        headers: { "X-Requested-With": "XMLHttpRequest" },
      });
      if (!res.ok) throw new Error();
      addToast(t.community.deleted, "success");
      if (onDeleted) onDeleted(post.post_uid);
      else router.push("/community");
    } catch {
      addToast(t.community.failed, "error");
    } finally {
      setBusy(false);
    }
  };

  if (gone) return null;

  return (
    <article className="card flex flex-col gap-3 p-3.5 md:p-4">
      <header className="flex items-start gap-2.5">
        <Link
          href={asShop ? `/shop/${post.shop_uid}` : "#"}
          tabIndex={-1}
          aria-hidden="true"
          className={`relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden bg-brand/10 font-bold text-brand ${asShop ? "rounded-lg" : "rounded-full pointer-events-none"}`}
        >
          <Photo src={avatar} alt="" fill sizes="40px" className="object-cover" fallback={name.charAt(0).toUpperCase()} />
        </Link>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-sm leading-tight">
            {asShop ? (
              <Link href={`/shop/${post.shop_uid}`} className="font-bold hover:text-brand">{name}</Link>
            ) : (
              <span className="font-bold">{name}</span>
            )}
            {asShop && (
              <span className="inline-flex items-center gap-0.5 rounded bg-brand/10 px-1.5 py-0.5 text-2xs font-semibold text-brand">
                <Store size={12} /> {t.community.shopBadge}
              </span>
            )}
            {!asShop && post.author_verified && <VerifiedBadge label={t.campus.verified} compact />}
            {!asShop && post.author_moderator && (
              <span className="rounded bg-green-50 px-1.5 py-0.5 text-2xs font-semibold text-green-800">{t.community.moderator}</span>
            )}
          </p>
          <p className="mt-0.5 text-xs text-muted">
            {timeAgo(post.created_at, t)}
            {showCampus && (post.campus_name ? (
              <>
                {", "}
                <Link href={`/university/${post.university_uid}?tab=board`} className="hover:text-brand hover:underline">{post.campus_name}</Link>
              </>
            ) : `, ${t.community.allNashwa}`)}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {pinned && <Pin size={16} className="text-brand" aria-label={t.community.pinned} />}
          <span className={`rounded-full px-2 py-0.5 text-2xs font-semibold ${KIND_STYLE[post.kind]}`}>{kindLabel(t, post.kind)}</span>
          <PostMenu
            postUid={post.post_uid}
            canReport={Boolean(viewerUid) && viewerUid !== post.author_uid}
            canModerate={canModerate}
            pinned={pinned}
            onChanged={(result) => {
              if (result === "gone") {
                setGone(true);
                onDeleted?.(post.post_uid);
              } else setPinned(result === "pinned");
            }}
          />
        </div>
      </header>

      <div className="text-sm leading-relaxed whitespace-pre-line wrap-break-word">
        {full ? text : <Link href={`/community/${post.post_uid}`} className="hover:text-[#1a1a1a]">{text}</Link>}
        {long && !expanded && (
          <button type="button" onClick={() => setExpanded(true)} className="ml-1 text-brand hover:underline cursor-pointer">{t.community.more}</button>
        )}
      </div>

      {post.image_urls.length > 0 && (
        <div className={`grid gap-1.5 ${post.image_urls.length === 1 ? "grid-cols-1" : "grid-cols-2"}`}>
          {post.image_urls.map((url, index) => (
            <button
              key={url}
              type="button"
              onClick={() => setPhoto(url)}
              aria-label={t.lists.viewPhoto(index + 1)}
              className={`relative overflow-hidden rounded-lg bg-[#eeecea] cursor-pointer ${post.image_urls.length === 1 ? "aspect-video" : "aspect-square"}`}
            >
              <Photo src={url} alt="" fill sizes="(max-width: 768px) 50vw, 300px" className="object-cover" />
            </button>
          ))}
        </div>
      )}

      {post.product && (
        <Link href={`/product/${post.product.product_uid}`} className="flex items-center gap-3 rounded-lg border border-line p-2 hover:border-brand">
          <span className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded bg-[#eeecea]">
            <PlainPhoto src={post.product.image_url} alt="" className="h-full w-full object-cover" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold">{post.product.title}</span>
            <span className="block text-sm font-bold">{taka(post.product.price)}</span>
            <span className="block truncate text-2xs text-muted">{post.product.shop_name}</span>
          </span>
        </Link>
      )}

      <footer className="flex items-center gap-1 border-t border-line pt-2 text-sm">
        <button
          type="button"
          onClick={react}
          aria-pressed={reacted}
          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 cursor-pointer hover:bg-page ${reacted ? "text-brand font-semibold" : "text-muted"}`}
        >
          <Heart size={18} className={reacted ? "fill-current" : ""} />
          {t.community.helpful}{reactions > 0 && ` ${reactions}`}
        </button>
        {full ? (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-muted">
            <Message size={18} /> {t.community.comments(post.comment_count)}
          </span>
        ) : (
          <Link href={`/community/${post.post_uid}`} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-muted hover:bg-page">
            <Message size={18} /> {t.community.comments(post.comment_count)}
          </Link>
        )}
        {viewerUid === post.author_uid && (
          <button
            type="button"
            disabled={busy}
            onClick={remove}
            aria-label={t.community.delete}
            className="ml-auto inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs text-muted cursor-pointer hover:bg-page hover:text-red-700"
          >
            <Trash size={16} /> {t.community.delete}
          </button>
        )}
      </footer>

      {photo && <Lightbox src={photo} onClose={() => setPhoto(null)} alt="" />}
    </article>
  );
}
