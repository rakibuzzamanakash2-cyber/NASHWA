// The kinds of institution on Nashwa, in the order lists show them
export const INSTITUTION_TYPES = [
  "public_university",
  "private_university",
  "international_university",
  "polytechnic",
  "medical_college",
  "college",
  "school",
  "other",
] as const;
export type InstitutionType = (typeof INSTITUTION_TYPES)[number];

// One institution as lists and pickers show it
export type Institution = {
  university_uid: string;
  university_name: string;
  short_name: string | null;
  institution_type: InstitutionType;
  city: string | null;
  logo_url: string | null;
};
