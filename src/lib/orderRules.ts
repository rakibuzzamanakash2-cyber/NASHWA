// Rules shared by the checkout page and the server, so both show the same total

export const PLATFORM_FEE_PERCENT = 0.05;
export const MAX_QUANTITY = 1000;

type DeliverySettings = {
  inside_delivery_charge: string | number | null;
  outside_delivery_charge: string | number | null;
  free_on_campus_delivery?: boolean | null;
};

// On-campus orders use the inside charge (or nothing when the shop offers it
// free). Standard home delivery always uses the outside charge.
export function getDeliveryCharge(product: DeliverySettings, deliveryType: string): number {
  if (deliveryType === "on_campus") {
    return product.free_on_campus_delivery ? 0 : Number(product.inside_delivery_charge ?? 0);
  }
  return Number(product.outside_delivery_charge ?? 0);
}

export function isValidQuantity(value: unknown): value is number {
  return Number.isInteger(value) && Number(value) >= 1 && Number(value) <= MAX_QUANTITY;
}

// A finished or cancelled order can't change any more
const NEXT_STATUSES: Record<string, string[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["completed", "cancelled"],
};

export function canChangeStatus(current: string, next: string): boolean {
  return NEXT_STATUSES[current]?.includes(next) ?? false;
}

// Returns a message for the seller when a product's numbers are wrong
export function checkProductNumbers(product: {
  price: unknown;
  originalPrice?: unknown;
  discountPercent?: unknown;
  insideDeliveryCharge?: unknown;
  outsideDeliveryCharge?: unknown;
}): string | null {
  const price = Number(product.price);
  if (!Number.isFinite(price) || price <= 0 || price > 9_999_999) {
    return "Price must be more than 0";
  }
  if (product.originalPrice != null) {
    const original = Number(product.originalPrice);
    if (!Number.isFinite(original) || original < price) {
      return "The original price can't be lower than the sale price";
    }
  }
  const discount = Number(product.discountPercent ?? 0);
  if (!Number.isFinite(discount) || discount < 0 || discount >= 100) {
    return "Discount must be between 0 and 99%";
  }
  for (const charge of [product.insideDeliveryCharge, product.outsideDeliveryCharge]) {
    const value = Number(charge ?? 0);
    if (!Number.isFinite(value) || value < 0) return "Delivery charge can't be negative";
  }
  return null;
}
