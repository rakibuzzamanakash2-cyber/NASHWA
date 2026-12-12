import { redirect } from "next/navigation";
import { adminAuthMe } from "@/app/admin/lib/adminAuthMe";
import { TabHeader } from "@/app/shop/dashboard/DashboardMenu";
import ModerationQueue from "@/components/community/ModerationQueue";
import { moderationQueue, type QueueItem } from "@/lib/communityModeration";
import { getT } from "@/i18n/server";

export const dynamic = "force-dynamic";

// Every board's hidden and reported posts and comments, for admins
export default async function AdminCommunityPage() {
  const { admin, clearCookies } = await adminAuthMe();
  if (clearCookies) redirect("/api/clear-cookie?admin=1");
  if (!admin) redirect("/admin/login");

  const t = await getT();
  let items: QueueItem[] = [];
  try {
    items = await moderationQueue("all");
  } catch (error) {
    console.error("Error loading community queue:", error);
  }
  return (
    <>
      <TabHeader title={t.community.modTitle} text={t.community.modAllIntro} />
      <ModerationQueue items={items} endpoint="/admin/api/community" />
    </>
  );
}
