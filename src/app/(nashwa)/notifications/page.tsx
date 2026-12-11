import { getT } from "@/i18n/server";
import type { ComponentProps } from "react";
import pool from "@/database/pool";
import { authMe } from "@/app/(authentication)/lib/authMe";
import { redirect } from "next/navigation";
import NotificationsClient from "./NotificationsClient";

// The browser tab title, in the visitor's language
export async function generateMetadata() {
  const t = await getT();
  return { title: `${t.titles.notifications} - Nashwa`};
}

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const { user } = await authMe();
  if (!user) redirect("/email");

  let notifications: ComponentProps<typeof NotificationsClient>["initialNotifications"] = [];
  try {
    const res = await pool.query(
      `SELECT notif_uid, type, title, body, link, is_read, created_at
       FROM notification
       WHERE user_uid = $1 AND shop_uid IS NULL
       ORDER BY created_at DESC
       LIMIT 50`,
      [user.uid],
    );
    notifications = res.rows;
  } catch (err) {
    console.error("Notifications fetch error:", err);
  }

  return (
    <div className="flex-1 min-w-0 min-h-0 overflow-y-auto custom-scrollbar flex justify-center items-start px-2 py-3 md:px-4 md:py-5">
      <div className="w-full max-w-2xl">
        <NotificationsClient
          initialNotifications={notifications}
          userId={user.uid}
        />
      </div>
    </div>
  );
}
