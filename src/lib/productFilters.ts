// The admin's product list filters (shared by the page and its API)
export const PRODUCT_FILTERS = ["all", "reported", "review", "removed"] as const;
export type ProductFilter = (typeof PRODUCT_FILTERS)[number];

// How many different people must report a product before it is hidden for a
// check. Kept here (not in productModeration.ts) so pages can show it too.
export const REVIEW_THRESHOLD_FOR_DISPLAY = 3;
