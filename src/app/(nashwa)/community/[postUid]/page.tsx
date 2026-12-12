import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft } from "@mynaui/icons-react";
import { authMe } from "@/app/(authentication)/lib/authMe";
import PageShell from "@/components/PageShell";
import PostCard from "@/components/community/PostCard";
import CommentSection from "@/components/community/CommentSection";
import { loadComments, loadPost } from "@/lib/community";
import { moderatorOf } from "@/lib/communityModeration";
import { getT } from "@/i18n/server";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ postUid: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { postUid } = await params;
  const [post, t] = await Promise.all([loadPost(postUid, null).catch(() => null), getT()]);
  if (!post) return { title: `${t.community.title} - Nashwa` };
  const snippet = post.body.replace(/\s+/g, " ").slice(0, 150);
  return { title: `${snippet.slice(0, 60)} - Nashwa`, description: snippet };
}

// One post with its comments
export default async function PostPage({ params }: Props) {
  const { postUid } = await params;
  const { user } = await authMe();
  const [post, comments, t, modCampus] = await Promise.all([
    loadPost(postUid, user?.uid ?? null).catch(() => null),
    loadComments(postUid).catch(() => []),
    getT(),
    moderatorOf(user?.uid),
  ]);
  if (!post) notFound();

  const back = post.university_uid ? `/university/${post.university_uid}?tab=board` : "/community";

  return (
    <PageShell
      narrow
      title={
        <Link href={back} className="inline-flex items-center gap-1.5 text-sm font-normal text-muted hover:text-brand">
          <ArrowLeft size={16} /> {post.campus_name ? t.community.backToCampus(post.campus_name) : t.community.backToBoard}
        </Link>
      }
    >
      <div className="-mt-3 flex flex-col gap-3">
        <PostCard post={post} viewerUid={user?.uid ?? null} showCampus full moderatorOf={modCampus} />
        <CommentSection
          postUid={post.post_uid}
          initialComments={comments}
          viewerUid={user?.uid ?? null}
          canModerate={Boolean(modCampus && post.university_uid === modCampus)}
        />
      </div>
    </PageShell>
  );
}
