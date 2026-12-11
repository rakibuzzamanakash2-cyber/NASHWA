import { INSTITUTION_TYPES, type InstitutionType } from "@/lib/institutionTypes";

export type InstitutionInput = { name: string; type: InstitutionType; city: string; shortName: string | null };

// Checks what someone typed for an institution. Returns an error message, or the cleaned input.
export function checkInstitutionInput(body: { name?: unknown; type?: unknown; city?: unknown; shortName?: unknown }): InstitutionInput | string {
  const name = typeof body.name === "string" ? body.name.replace(/\s+/g, " ").trim() : "";
  const city = typeof body.city === "string" ? body.city.replace(/\s+/g, " ").trim() : "";
  const shortName = typeof body.shortName === "string" ? body.shortName.trim() : "";
  if (name.length < 3 || name.length > 150) return "Enter the institution's full name (3 to 150 characters).";
  if (!INSTITUTION_TYPES.includes(body.type as InstitutionType)) return "Choose what kind of institution it is.";
  if (city.length < 2 || city.length > 60) return "Enter the city or district.";
  if (shortName.length > 20) return "Keep the short name under 20 characters.";
  return { name, type: body.type as InstitutionType, city, shortName: shortName || null };
}

// A readable id from the name, with a few random letters so it never clashes
export function institutionId(name: string): string {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 36) || "institution";
  return `${slug}-${crypto.randomUUID().slice(0, 6)}`;
}
