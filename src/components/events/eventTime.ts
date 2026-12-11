// The server may run in another time zone, so events always show Dhaka time.
export function dhakaTime(date: Date, options: Intl.DateTimeFormatOptions, locale = "en-GB") {
  return date.toLocaleString(locale, { timeZone: "Asia/Dhaka", ...options });
}

export const EVENT_WHEN_FORMAT: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true };
