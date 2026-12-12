import { redirect } from "next/navigation";
import prisma from "@/database/prisma";
import { adminAuthMe } from "@/app/admin/lib/adminAuthMe";
import AdminStudentsClient, { type StudentRequest } from "./AdminStudentsClient";

export const dynamic = "force-dynamic";

// People who sent a student ID card to get the verified student badge
export default async function AdminStudentsPage() {
  const { admin, clearCookies } = await adminAuthMe();
  if (clearCookies) redirect("/api/clear-cookie?admin=1");
  if (!admin) redirect("/admin/login");

  let requests: StudentRequest[] = [];
  try {
    const rows = await prisma.campusMember.findMany({
      // verified sellers got the badge without a card, so they're listed too
      where: { verify_status: { in: ["pending", "verified", "rejected"] } },
      orderBy: [{ joined_at: "desc" }],
      take: 300,
      select: {
        user_uid: true,
        student_id: true,
        verify_status: true,
        reject_note: true,
        role: true,
        id_card_url: true,
        joined_at: true,
        verified_at: true,
        user: { select: { username: true, email: true } },
        university: { select: { university_name: true } },
      },
    });
    requests = rows.map((row) => ({
      user_uid: row.user_uid,
      username: row.user.username,
      email: row.user.email,
      university_name: row.university.university_name,
      student_id: row.student_id,
      verify_status: row.verify_status,
      reject_note: row.reject_note,
      role: row.role,
      has_card: Boolean(row.id_card_url),
      sent_at: (row.joined_at ?? new Date()).toISOString(),
    }));
  } catch (error) {
    console.error("Error loading student checks:", error);
  }

  return <AdminStudentsClient requests={requests} />;
}
