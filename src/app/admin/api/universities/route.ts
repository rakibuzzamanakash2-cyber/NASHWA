import { NextResponse } from "next/server";
import pool from "@/database/pool";
import { adminAuthMe } from "@/app/admin/lib/adminAuthMe";
import { isOurPhotoUrl } from "@/lib/inputRules";
import { checkInstitutionInput, institutionId } from "@/lib/institutionInput";
import { sendNotification } from "@/lib/notify";

// The admin's institutions: universities, colleges, schools, polytechnics…
// (The address still says "universities" so older links keep working.)

async function guard(request: Request) {
  if (request.method !== "GET" && request.headers.get("x-requested-with") !== "XMLHttpRequest") {
    return NextResponse.json({ message: "Security check failed." }, { status: 403 });
  }
  const { admin } = await adminAuthMe();
  if (!admin) return NextResponse.json({ message: "Unauthorized admin access." }, { status: 401 });
  return null;
}

export async function GET(request: Request) {
  const denied = await guard(request);
  if (denied) return denied;
  try {
    const res = await pool.query("SELECT * FROM partner_university ORDER BY university_name");
    return NextResponse.json({ success: true, universities: res.rows });
  } catch (error) {
    console.error("Admin Universities GET error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}

// POST { name, type, city, shortName?, description?, logo_url? } — add an institution
export async function POST(request: Request) {
  const denied = await guard(request);
  if (denied) return denied;
  try {
    const body = await request.json();
    const input = checkInstitutionInput(body);
    if (typeof input === "string") return NextResponse.json({ message: input }, { status: 400 });
    if (body.logo_url && !isOurPhotoUrl(body.logo_url)) {
      return NextResponse.json({ message: "The logo was not uploaded. Try again." }, { status: 400 });
    }
    const uid = institutionId(input.name);
    const res = await pool.query(
      `INSERT INTO partner_university (university_uid, university_name, short_name, institution_type, city, description, logo_url)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT DO NOTHING
       RETURNING *`,
      [uid, input.name, input.shortName, input.type, input.city, body.description || null, body.logo_url || null],
    );
    if (!res.rowCount) return NextResponse.json({ message: "This institution is already on the list." }, { status: 409 });
    return NextResponse.json({ success: true, message: `Community "${input.name}" created successfully.`, university: res.rows[0] });
  } catch (error) {
    console.error("Admin Universities POST error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}

// PATCH { university_uid, …fields } — edit; or { university_uid, decision: approve|reject } — answer a request
export async function PATCH(request: Request) {
  const denied = await guard(request);
  if (denied) return denied;
  try {
    const body = await request.json();
    const uid = body.university_uid;
    if (!uid) return NextResponse.json({ message: "University UID is required." }, { status: 400 });

    if (body.decision === "approve" || body.decision === "reject") {
      const found = await pool.query(
        "SELECT university_name, requested_by FROM partner_university WHERE university_uid = $1 AND status = 'pending'",
        [uid],
      );
      const request_ = found.rows[0];
      if (!request_) return NextResponse.json({ message: "Request not found." }, { status: 404 });
      if (body.decision === "approve") {
        await pool.query("UPDATE partner_university SET status = 'approved' WHERE university_uid = $1", [uid]);
      } else {
        // A rejected request is removed, so the name can be asked for again correctly
        await pool.query("DELETE FROM partner_university WHERE university_uid = $1 AND status = 'pending'", [uid]);
      }
      if (request_.requested_by) {
        await sendNotification({
          userUid: request_.requested_by,
          type: "institution_request",
          title: body.decision === "approve" ? "Institution added" : "Institution not added",
          body: body.decision === "approve"
            ? `"${request_.university_name}" is now on Nashwa. You can choose it.`
            : `We couldn't add "${request_.university_name}". Check the name and ask again.`,
          link: body.decision === "approve" ? `/university/${uid}` : "/university",
        });
      }
      return NextResponse.json({ success: true, message: body.decision === "approve" ? "Request successfully approved." : "Request successfully rejected." });
    }

    const updates: string[] = [];
    const values: unknown[] = [];
    const set = (column: string, value: unknown) => {
      values.push(value);
      updates.push(`${column} = $${values.length}`);
    };

    if (body.logo_url && !isOurPhotoUrl(body.logo_url)) {
      return NextResponse.json({ message: "The logo was not uploaded. Try again." }, { status: 400 });
    }
    if (body.logo_url !== undefined) set("logo_url", body.logo_url || null);
    if (body.description !== undefined) set("description", body.description || null);
    if (body.university_name !== undefined || body.type !== undefined || body.city !== undefined || body.shortName !== undefined) {
      const input = checkInstitutionInput({ name: body.university_name, type: body.type, city: body.city, shortName: body.shortName });
      if (typeof input === "string") return NextResponse.json({ message: input }, { status: 400 });
      set("university_name", input.name);
      set("institution_type", input.type);
      set("city", input.city);
      set("short_name", input.shortName);
    }
    if (updates.length === 0) return NextResponse.json({ message: "No fields to update." }, { status: 400 });

    values.push(uid);
    const res = await pool.query(
      `UPDATE partner_university SET ${updates.join(", ")} WHERE university_uid = $${values.length} RETURNING *`,
      values,
    );
    if (!res.rowCount) return NextResponse.json({ message: "University not found." }, { status: 404 });
    return NextResponse.json({ success: true, message: "University details updated successfully.", university: res.rows[0] });
  } catch (error) {
    if ((error as { code?: string }).code === "23505") {
      return NextResponse.json({ message: "This institution is already on the list." }, { status: 409 });
    }
    console.error("Admin Universities PATCH error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}

// DELETE { university_uid } — remove a wrong entry that no shop has joined
export async function DELETE(request: Request) {
  const denied = await guard(request);
  if (denied) return denied;
  try {
    const { university_uid } = await request.json();
    const used = await pool.query("SELECT 1 FROM shop_join_university WHERE university_uid = $1 LIMIT 1", [university_uid]);
    if (used.rowCount) {
      return NextResponse.json({ message: "Shops belong to this institution, so it can't be removed. Edit it instead." }, { status: 409 });
    }
    const res = await pool.query("DELETE FROM partner_university WHERE university_uid = $1", [university_uid]);
    if (!res.rowCount) return NextResponse.json({ message: "University not found." }, { status: 404 });
    return NextResponse.json({ success: true, message: "Institution removed." });
  } catch (error) {
    console.error("Admin Universities DELETE error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
