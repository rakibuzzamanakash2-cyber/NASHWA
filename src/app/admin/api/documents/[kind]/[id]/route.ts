import { NextResponse } from "next/server";
import pool from "@/database/pool";
import { adminAuthMe } from "@/app/admin/lib/adminAuthMe";
import { getDocumentLink } from "@/lib/privateDocuments";

// GET — opens an ID document for an admin through a temporary link
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ kind: string; id: string }> },
) {
  const { admin } = await adminAuthMe();
  if (!admin) {
    return NextResponse.json({ message: "Unauthorized admin access." }, { status: 401 });
  }

  const { kind, id } = await params;
  let saved: string | undefined;
  if (kind === "nid") {
    const res = await pool.query("SELECT nid_pdf_url AS saved FROM shop WHERE shop_uid = $1", [id]);
    saved = res.rows[0]?.saved;
  } else if (kind === "sid" && /^\d{1,9}$/.test(id)) {
    const res = await pool.query("SELECT sid_pdf_url AS saved FROM shop_join_university WHERE id = $1", [id]);
    saved = res.rows[0]?.saved;
  } else if (kind === "member") {
    // a student ID card sent to become a verified student
    const res = await pool.query("SELECT id_card_url AS saved FROM campus_member WHERE user_uid = $1", [id]);
    saved = res.rows[0]?.saved;
  }

  const link = saved ? getDocumentLink(saved) : null;
  if (!link) return NextResponse.json({ message: "Document not found." }, { status: 404 });

  const response = NextResponse.redirect(link);
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}
