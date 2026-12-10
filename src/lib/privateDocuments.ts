import { cloudinary } from "@/lib/cloudinary";

// ID documents are uploaded as "authenticated" files: the normal link does not
// open them. Admins get a temporary link that stops working after 5 minutes.
export const DOCUMENT_FOLDERS = {
  nid: "nashwa_shop_NID",
  sid: "nashwa_university_requests",
} as const;

export type DocumentKind = keyof typeof DOCUMENT_FOLDERS;

const LINK_MINUTES = 5;

export function signDocumentUpload(kind: DocumentKind, userUid: string) {
  const timestamp = Math.round(Date.now() / 1000);
  const publicId = `${DOCUMENT_FOLDERS[kind]}/${userUid}_${crypto.randomUUID()}`;
  const type = "authenticated";
  return {
    timestamp,
    publicId,
    type,
    signature: cloudinary.utils.api_sign_request(
      { timestamp, public_id: publicId, type },
      process.env.CLOUDINARY_API_SECRET!,
    ),
    apiKey: process.env.CLOUDINARY_API_KEY!,
    cloudName: process.env.CLOUDINARY_CLOUD_NAME!,
  };
}

// Turns an uploaded file's details into the text saved in the database, after
// checking that this user uploaded it. Returns null when something is wrong.
export function toDocumentRef(document: unknown, kind: DocumentKind, userUid: string): string | null {
  const { publicId, resourceType, format } = (document ?? {}) as Record<string, unknown>;
  if (typeof publicId !== "string" || typeof resourceType !== "string" || typeof format !== "string") {
    return null;
  }
  const prefix = `${DOCUMENT_FOLDERS[kind]}/${userUid}_`;
  if (!publicId.startsWith(prefix) || !/^[\w-]+$/.test(publicId.slice(prefix.length))) return null;
  if (resourceType !== "image" || !["pdf", "jpg", "jpeg", "png", "webp"].includes(format)) return null;
  return `private:${resourceType}:${format}:${publicId}`;
}

// Documents saved before this change are still normal links
export function getDocumentLink(saved: string): string | null {
  if (!saved.startsWith("private:")) {
    return saved.startsWith("https://res.cloudinary.com/") ? saved : null;
  }
  const [, resourceType, format, ...rest] = saved.split(":");
  return cloudinary.utils.private_download_url(rest.join(":"), format, {
    resource_type: resourceType,
    type: "authenticated",
    expires_at: Math.round(Date.now() / 1000) + LINK_MINUTES * 60,
  });
}
