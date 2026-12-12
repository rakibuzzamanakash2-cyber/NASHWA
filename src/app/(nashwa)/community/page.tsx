import Link from "next/link";
import type { Metadata } from "next";
import { authMe } from "@/app/(authentication)/lib/authMe";
import PageShell from "@/components/PageShell";
import CommunityBoard from "@/components/community/CommunityBoard";
import { getCampus, campusLabel } from "@/lib/campus";
import { getMembership } from "@/lib/campusMember";
import { loadBoard, postingShop } from "@/lib/community";
import { moderationQueue, moderatorOf } from "@/lib/communityModeration";
import { getT } from "@/i18n/server";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: `${t.community.title} - Nashwa`, description: t.community.intro };
}

// The community board for all of Nashwa, with a switch to your own campus's board
export default async function CommunityPage({ searchParams }: { searchParams: Promise<{ board?: string }> }) {
  const { board: boardParam } = await searchParams;
  const [{ user, activeShopUid }, picked, t] = await Promise.all([authMe(), getCampus(), getT()]);
  const [membership, modCampus] = await Promise.all([getMembership(user?.uid), moderatorOf(user?.uid)]);
  const waiting = modCampus ? (await moderationQueue(modCampus).catch(() => [])).length : 0;

  // Your campus: the one you joined, otherwise the one you picked
  const mine = membership
    ? { uid: membership.university_uid, label: membership.short_name || membership.university_name }
    : picked
      ? { uid: picked.university_uid, label: campusLabel(picked) }
      : null;
  const board = boardParam === "campus" && mine ? mine.uid : null;

  const [page, shop] = await Promise.all([
    loadBoard({ board, viewerUid: user?.uid ?? null }).catch(() => ({ posts: [], hasMore: false })),
    user ? postingShop(user.uid, activeShopUid) : null,
  ]);

  const posting = !user
    ? ({ allowed: false, reason: "signIn" } as const)
    : board && membership?.university_uid !== board
      ? ({ allowed: false, reason: "join" } as const)
      : ({ allowed: true, asShop: Boolean(shop) } as const);

  const tabClass = (active: boolean) =>
    `shrink-0 whitespace-nowrap rounded-lg px-3 py-2 font-semibold transition-colors ${active ? "bg-brand/10 text-brand" : "text-muted hover:text-brand"}`;

  return (
    <PageShell title={t.community.title} text={t.community.intro} narrow>
      {mine && (
        <nav className="card -mt-2 flex gap-1 px-2 py-1.5 text-sm leading-none">
          <Link href="/community" aria-current={!board ? "page" : undefined} className={tabClass(!board)}>{t.community.allNashwa}</Link>
          <Link href="/community?board=campus" aria-current={board ? "page" : undefined} className={tabClass(Boolean(board))}>{mine.label}</Link>
        </nav>
      )}
      <CommunityBoard
        key={board ?? "all"}
        board={board}
        initialPosts={page.posts}
        initialHasMore={page.hasMore}
        viewerUid={user?.uid ?? null}
        posting={posting}
        moderation={modCampus ? { campus: modCampus, waiting } : null}
        joinAction={board ? <Link href={`/university/${board}`} className="px-3.5 py-2 rounded-lg bg-brand text-white text-sm font-semibold hover:bg-brand-dark">{t.campus.join}</Link> : undefined}
      />
    </PageShell>
  );
}
