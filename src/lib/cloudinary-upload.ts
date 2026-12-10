/**
 * Client-side helper to upload a File or Blob directly to Cloudinary
 * using a signed request fetched from the local Next.js API.
 */
export async function uploadImageToCloudinary(
  fileOrBlob: File | Blob,
  folder: string = "nashwa_uploads"
): Promise<string> {
  // 1. Fetch signature from API
  const sigRes = await fetch("/api/cloudinary/signature", {
    method: "POST",
    headers: { 
      "Content-Type": "application/json",
      "X-Requested-With": "XMLHttpRequest"
    },
    body: JSON.stringify({ folder }),
  });

  if (!sigRes.ok) {
    const errorData = await sigRes.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to retrieve Cloudinary signature");
  }

  const { signature, timestamp, api_key, cloud_name } = await sigRes.json();

  if (!signature || !timestamp || !api_key || !cloud_name) {
    throw new Error("Missing required Cloudinary parameters from signature route");
  }

  // 2. Build FormData for direct upload to Cloudinary API
  const formData = new FormData();
  formData.append("file", fileOrBlob);
  formData.append("signature", signature);
  formData.append("timestamp", timestamp.toString());
  formData.append("api_key", api_key);
  formData.append("folder", folder);

  // 3. Perform upload
  const uploadRes = await fetch(
    `https://api.cloudinary.com/v1_1/${cloud_name}/image/upload`,
    {
      method: "POST",
      body: formData,
    }
  );

  const uploadData = await uploadRes.json().catch(() => ({}));

  if (!uploadRes.ok || !uploadData.secure_url) {
    const errorMsg =
      uploadData?.error?.message ||
      uploadData?.message ||
      `Cloudinary API upload returned status ${uploadRes.status}`;
    throw new Error(errorMsg);
  }

  return uploadData.secure_url;
}

export interface UploadedDocument {
  publicId: string;
  resourceType: string;
  format: string;
}

/**
 * Uploads an ID document (PDF or image) as a private file. It has no public
 * link, so this returns the file's details instead of a URL.
 */
export async function uploadPrivateDocument(file: File, kind: "nid" | "sid"): Promise<UploadedDocument> {
  const signRes = await fetch("/api/cloudinary/document", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
    body: JSON.stringify({ kind }),
  });
  const signed = await signRes.json().catch(() => ({}));
  if (!signRes.ok) throw new Error(signed.message || "Couldn't start the upload");

  const formData = new FormData();
  formData.append("file", file);
  formData.append("api_key", signed.apiKey);
  formData.append("timestamp", String(signed.timestamp));
  formData.append("signature", signed.signature);
  formData.append("public_id", signed.publicId);
  formData.append("type", signed.type);

  const uploadRes = await fetch(
    `https://api.cloudinary.com/v1_1/${signed.cloudName}/image/upload`,
    { method: "POST", body: formData },
  );
  const uploaded = await uploadRes.json().catch(() => ({}));
  if (!uploadRes.ok || !uploaded.public_id) {
    throw new Error(uploaded?.error?.message || "Document upload failed");
  }
  return {
    publicId: uploaded.public_id,
    resourceType: uploaded.resource_type,
    format: uploaded.format,
  };
}
