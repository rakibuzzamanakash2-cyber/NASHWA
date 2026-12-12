"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PlainPhoto } from "@/components/Photo";
import VerifiedBadge from "@/components/campus/VerifiedBadge";
import { btnPrimary } from "@/lib/buttons";
import { connectSocket } from "@/lib/socket-client";
import { useToastStore } from "@/zustand/toastStore";
import { useT } from "@/i18n/client";
import type { BoardComment } from "@/lib/community";
import { timeAgo } from "./kinds";
import PostMenu from "./PostMenu";

const COMMENT_MAX = 1000;

interface CommentSectionProps {
  postUid: string;
  initialComments: BoardComment[];
  viewerUid: string | null;
  /** This viewer moderates the post's campus board */
  canModerate?: boolean;
}

// Comments under a post, with one level of replies. New ones arrive live.
export default function CommentSection({ postUid, initialComments, viewerUid, canModerate = false }: CommentSectionProps) {
  const t = useT();
  const [comments, setComments] = useState(initialComments);
  const [replyTo, setReplyTo] = useState<BoardComment | null>(null);

  const add = (comment: BoardComment | null) => {
    if (!comment) return;
    setComments((prev) => (prev.some((c) => c.comment_uid === comment.comment_uid) ? prev : [...prev, comment]));
  };

  useEffect(() => {
    const live = connectSocket();
    const onComment = (data: unknown) => add(data as BoardComment);
    live.on("community:comment", onComment);
    live.emit("join:post", { postId: postUid });
    return () => {
      live.off("community:comment", onComment);
      live.emit("leave:post", { postId: postUid });
    };
  }, [postUid]);

  const top = comments.filter((c) => !c.parent_uid);
  const repliesOf = (uid: string) => comments.filter((c) => c.parent_uid === uid);
  const removeLocal = (uid: string) => setComments((prev) => prev.filter((c) => c.comment_uid !== uid && c.parent_uid !== uid));

  return (
    <section className="card flex flex-col gap-4 p-3.5 md:p-4" aria-label={t.community.commentsTitle}>
      <h2 className="text-base font-bold">{t.community.comments(comments.length)}</h2>

      {viewerUid ? (
        <CommentForm postUid={postUid} onSent={add} />
      ) : (
        <p className="text-sm text-muted">
          <Link href="/email" className="text-brand hover:underline">{t.nav.signIn}</Link> {t.community.toComment}
        </p>
      )}

      {top.length === 0 ? (
        <p className="py-4 text-center text-sm text-muted">{t.community.noComments}</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {top.map((comment) => (
            <li key={comment.comment_uid} className="flex flex-col gap-3">
              <CommentRow postUid={postUid} comment={comment} viewerUid={viewerUid} canModerate={canModerate} onReply={() => setReplyTo(comment)} onDeleted={removeLocal} />
              {(repliesOf(comment.comment_uid).length > 0 || replyTo?.comment_uid === comment.comment_uid) && (
                <ul className="ml-9 flex flex-col gap-3 border-l border-line pl-3">
                  {repliesOf(comment.comment_uid).map((reply) => (
                    <li key={reply.comment_uid}>
                      <CommentRow postUid={postUid} comment={reply} viewerUid={viewerUid} canModerate={canModerate} onReply={() => setReplyTo(comment)} onDeleted={removeLocal} />
                    </li>
                  ))}
                  {replyTo?.comment_uid === comment.comment_uid && viewerUid && (
                    <li>
                      <CommentForm
                        postUid={postUid}
                        parentUid={comment.comment_uid}
                        placeholder={t.comments.replyTo(comment.author_name)}
                        onSent={(c) => { add(c); setReplyTo(null); }}
                        onCancel={() => setReplyTo(null)}
                      />
                    </li>
                  )}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function CommentRow({
  postUid,
  comment,
  viewerUid,
  canModerate,
  onReply,
  onDeleted,
}: {
  postUid: string;
  comment: BoardComment;
  viewerUid: string | null;
  canModerate: boolean;
  onReply: () => void;
  onDeleted: (uid: string) => void;
}) {
  const t = useT();
  const addToast = useToastStore((s) => s.addToast);

  const remove = async () => {
    try {
      const res = await fetch(`/api/community/comments/${comment.comment_uid}`, {
        method: "DELETE",
        headers: { "X-Requested-With": "XMLHttpRequest" },
      });
      if (!res.ok) throw new Error();
      onDeleted(comment.comment_uid);
    } catch {
      addToast(t.community.failed, "error");
    }
  };

  return (
    <div className="flex gap-2.5">
      <span className="relative flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand/10 text-xs font-bold text-brand">
        <PlainPhoto src={comment.author_photo} alt="" className="h-full w-full object-cover" fallback={comment.author_name.charAt(0).toUpperCase()} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-1.5 text-sm">
          <span className="font-semibold">{comment.author_name}</span>
          {comment.author_verified && <VerifiedBadge label={t.campus.verified} compact />}
          {comment.author_moderator && <span className="rounded bg-green-50 px-1.5 py-0.5 text-2xs font-semibold text-green-800">{t.community.moderator}</span>}
          <span className="text-xs text-muted">{timeAgo(comment.created_at, t)}</span>
          <span className="ml-auto">
            <PostMenu
              postUid={postUid}
              commentUid={comment.comment_uid}
              canReport={Boolean(viewerUid) && viewerUid !== comment.author_uid}
              canModerate={canModerate}
              onChanged={() => onDeleted(comment.comment_uid)}
            />
          </span>
        </p>
        <p className="text-sm whitespace-pre-line wrap-break-word">{comment.body}</p>
        <div className="mt-0.5 flex gap-3 text-xs">
          {viewerUid && <button type="button" onClick={onReply} className="text-muted hover:text-brand cursor-pointer">{t.community.reply}</button>}
          {viewerUid === comment.author_uid && (
            <button type="button" onClick={remove} className="text-muted hover:text-red-700 cursor-pointer">{t.community.delete}</button>
          )}
        </div>
      </div>
    </div>
  );
}

function CommentForm({
  postUid,
  parentUid,
  placeholder,
  onSent,
  onCancel,
}: {
  postUid: string;
  parentUid?: string;
  placeholder?: string;
  onSent: (comment: BoardComment | null) => void;
  onCancel?: () => void;
}) {
  const t = useT();
  const addToast = useToastStore((s) => s.addToast);
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim()) return;
    setSending(true);
    try {
      const res = await fetch(`/api/community/posts/${postUid}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
        body: JSON.stringify({ body, parentUid }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || t.community.failed);
      setBody("");
      onSent(data.comment ?? null);
    } catch (error) {
      addToast((error instanceof Error && error.message) || t.community.failed, "error");
    } finally {
      setSending(false);
    }
  };

  return (
    <form onSubmit={send} className="flex flex-col gap-2">
      <textarea
        autoFocus={Boolean(parentUid)}
        value={body}
        maxLength={COMMENT_MAX}
        rows={2}
        onChange={(e) => setBody(e.target.value)}
        placeholder={placeholder ?? t.community.writeComment}
        aria-label={placeholder ?? t.community.writeComment}
        className="w-full resize-y rounded-lg border border-line bg-white px-3 py-2 text-sm outline-none focus:border-brand"
      />
      <div className="flex justify-end gap-2">
        {onCancel && <button type="button" onClick={onCancel} className="px-2.5 py-1.5 text-sm text-muted hover:text-brand cursor-pointer">{t.dash.cancel}</button>}
        <button type="submit" disabled={sending || !body.trim()} className={btnPrimary}>{sending ? t.community.posting : t.community.send}</button>
      </div>
    </form>
  );
}
