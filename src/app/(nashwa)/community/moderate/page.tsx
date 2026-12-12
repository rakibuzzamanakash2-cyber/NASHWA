import { redirect } from "next/navigation";
import { authMe } from "@/app/(authentication)/lib/authMe";
import PageShell, { EmptyState } from "@/components/PageShell";
import ModerationQueue from "@/components/community/ModerationQueue";
import { moderationQueue, moderatorOf } from "@/lib/communityModeration";
import { findCampus, campusLabel } from "@/lib/campus";
import { getT } from "@/i18n/server";

export const dynamic = "force-dynamic";

// A campus moderator's list: hidden and reported posts on their board
export default async function ModeratePage() {
  const { user } = await authMe();
  if (!user) redirect("/email");
  const [t, campusUid] = await Promise.all([getT(), moderatorOf(user.uid)]);
  if (!campusUid) {
    return (
      <PageShell title={t.community.modTitle} narrow>
        <EmptyState title={t.community.notModerator} />
      </PageShell>
    );
  }
  const [campus, items] = await Promise.all([findCampus(campusUid), moderationQueue(campusUid)]);
  return (
    <PageShell title={t.community.modTitle} text={t.community.modIntro(campus ? campusLabel(campus) : "")} narrow>
      <ModerationQueue items={items} endpoint="/api/community/moderate" />
    </PageShell>
  );
}
