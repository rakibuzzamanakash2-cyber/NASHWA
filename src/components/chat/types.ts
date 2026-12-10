export interface OrderFormData {
  status: string;
  product_uid: string;
  product_title: string;
  unit_price: number;
  quantity: number;
  inside_delivery_charge: number;
  outside_delivery_charge: number;
  free_on_campus_delivery: boolean;
  order_uid?: string;
  customer_name?: string;
  customer_phone?: string;
  delivery_address?: string;
  city?: string;
  postal_code?: string;
  delivery_type?: string;
  delivery_charge?: number;
  total_amount?: number;
}

export interface ChatMessage {
  message_uid: string;
  sender_uid: string;
  receiver_uid: string;
  shop_uid: string;
  sender_role: string;
  message_text: string;
  message_type: string;
  image_url: string | null;
  form_data: OrderFormData | string | null;
  product_ref_uid: string | null;
  created_at: string;
}

const DAY: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" };

// "Today", "Yesterday" or the date
export function dayLabel(date: string): string {
  const day = new Date(date);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (day.toDateString() === today.toDateString()) return "Today";
  if (day.toDateString() === yesterday.toDateString()) return "Yesterday";
  return day.toLocaleDateString("en-GB", day.getFullYear() === today.getFullYear() ? DAY : { ...DAY, year: "numeric" });
}

export function timeLabel(date: string): string {
  return new Date(date).toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true });
}
