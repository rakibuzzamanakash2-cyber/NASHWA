import { isOurPhotoUrl, isShortList, tooLong } from "@/lib/inputRules";

const MAX_PHOTOS = 10;
// A photo sent as data from the browser (older forms do this): about 6 MB at most
const MAX_PHOTO_DATA = 8_000_000;

// Checks the text, lists and photos of a product. Returns a message, or null when fine.
export function checkProductInput(product: {
  title: unknown;
  description?: unknown;
  category?: unknown;
  variants?: unknown;
  productDetails?: unknown;
  images?: unknown;
  allowUploads: boolean;
}): string | null {
  const lengthError = tooLong({
    Title: [product.title, 150],
    Description: [product.description, 5000],
    Category: [product.category, 60],
  });
  if (lengthError) return lengthError;
  if (typeof product.title !== "string") return "Title is required";

  if (!isShortList(product.variants ?? [], 20, 100)) return "Too many choices, or a choice is too long";
  if (!isShortList(product.productDetails ?? [], 30, 300)) return "Too many details, or a detail is too long";

  const images = product.images ?? [];
  if (!Array.isArray(images) || images.length > MAX_PHOTOS) return `Add at most ${MAX_PHOTOS} photos`;
  for (const image of images) {
    const isUpload =
      product.allowUploads && typeof image === "string" && image.startsWith("data:image/") && image.length <= MAX_PHOTO_DATA;
    if (!isUpload && !isOurPhotoUrl(image)) return "A photo was not uploaded. Try again.";
  }
  return null;
}
