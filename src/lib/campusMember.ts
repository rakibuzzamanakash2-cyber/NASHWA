import prisma from "@/database/prisma";

// A person's place in a campus community: which campus they joined and
// whether an admin has checked that they study there.
export type VerifyStatus = "none" | "pending" | "verified" | "rejected";

export interface Membership {
  university_uid: string;
  university_name: string;
  short_name: string | null;
  verify_status: VerifyStatus;
  reject_note: string | null;
}

export async function getMembership(userUid: string | null | undefined): Promise<Membership | null> {
  if (!userUid) return null;
  try {
    const row = await prisma.campusMember.findUnique({
      where: { user_uid: userUid },
      select: {
        university_uid: true,
        verify_status: true,
        reject_note: true,
        university: { select: { university_name: true, short_name: true } },
      },
    });
    if (!row) return null;
    return {
      university_uid: row.university_uid,
      university_name: row.university.university_name,
      short_name: row.university.short_name,
      verify_status: row.verify_status as VerifyStatus,
      reject_note: row.reject_note,
    };
  } catch (error) {
    console.error("Membership lookup error:", error);
    return null;
  }
}

export async function countMembers(universityUid: string): Promise<{ members: number; verified: number }> {
  const [members, verified] = await Promise.all([
    prisma.campusMember.count({ where: { university_uid: universityUid } }),
    prisma.campusMember.count({ where: { university_uid: universityUid, verify_status: "verified" } }),
  ]);
  return { members, verified };
}

// A seller whose shop an admin already approved at this campus showed their
// student ID then, so they count as verified without sending it again.
export async function ownsApprovedShopAt(userUid: string, universityUid: string): Promise<boolean> {
  const shop = await prisma.shopJoinUniversity.findFirst({
    where: { university_uid: universityUid, status: "approved", shop: { owner_uid: userUid, status: "approved" } },
    select: { id: true },
  });
  return Boolean(shop);
}

// Join a campus, or move to another one. Moving starts the student check over.
export async function joinCampus(userUid: string, universityUid: string): Promise<VerifyStatus> {
  const current = await prisma.campusMember.findUnique({ where: { user_uid: userUid } });
  if (current?.university_uid === universityUid) return current.verify_status as VerifyStatus;

  const verified = await ownsApprovedShopAt(userUid, universityUid);
  const data = {
    university_uid: universityUid,
    student_id: null,
    id_card_url: null,
    verify_status: verified ? "verified" : "none",
    reject_note: null,
    joined_at: new Date(),
    verified_at: verified ? new Date() : null,
  };
  await prisma.campusMember.upsert({
    where: { user_uid: userUid },
    create: { user_uid: userUid, ...data },
    update: data,
  });
  return data.verify_status as VerifyStatus;
}
