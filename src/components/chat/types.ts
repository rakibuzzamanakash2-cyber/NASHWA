import { en } from "@/i18n/en";
import { bn } from "@/i18n/bn";
import { dateLocale, type Lang } from "@/i18n/types";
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

export function isToday(date: string): boolean {
  return new Date(date).toDateString() === new Date().toDateString();
}

// "Today", "Yesterday" or the date, in the visitor's language
export function dayLabel(date: string, lang: Lang = "en"): string {
  const t = lang === "bn" ? bn : en;
  const day = new Date(date);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (day.toDateString() === today.toDateString()) return t.chat.today;
  if (day.toDateString() === yesterday.toDateString()) return t.chat.yesterday;
  return day.toLocaleDateString(dateLocale(lang), day.getFullYear() === today.getFullYear() ? DAY : { ...DAY, year: "numeric" });
}

export function timeLabel(date: string, lang: Lang = "en"): string {
  return new Date(date).toLocaleTimeString(dateLocale(lang), { hour: "numeric", minute: "2-digit", hour12: true });
}
