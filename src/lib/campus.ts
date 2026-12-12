import { cookies } from "next/headers";
import pool from "@/database/pool";

// The campus a visitor picked. Kept in a cookie so it works before
// signing in too; the home feed and the bottom bar start from it.
export const CAMPUS_COOKIE = "campus";

export interface Campus {
  university_uid: string;
  university_name: string;
  short_name: string | null;
  logo_url: string | null;
}

// The picked campus, or null when none is picked or it no longer exists
export async function getCampus(): Promise<Campus | null> {
  const uid = (await cookies()).get(CAMPUS_COOKIE)?.value;
  if (!uid) return null;
  return findCampus(uid);
}

export async function findCampus(uid: string): Promise<Campus | null> {
  if (!uid || uid.length > 50) return null;
  try {
    const res = await pool.query(
      `SELECT university_uid, university_name, short_name, logo_url
       FROM partner_university
       WHERE university_uid = $1 AND status = 'approved'`,
      [uid],
    );
    return res.rows[0] ?? null;
  } catch (error) {
    console.error("Campus lookup error:", error);
    return null;
  }
}

// Short label for tabs and chips: "UIU" rather than the full name
export function campusLabel(campus: Pick<Campus, "university_name" | "short_name">): string {
  return campus.short_name || campus.university_name;
}
