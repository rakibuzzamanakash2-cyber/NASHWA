import { Calendar } from "@mynaui/icons-react";

// Shown on an event card that has no photo: a soft colour with a calendar sign.
// The red check pattern is kept for a few special places, like sign-in.
export default function EventCoverFallback() {
  return (
    <span className="absolute inset-0 flex items-center justify-center text-brand/40" aria-hidden="true">
      <Calendar size={44} stroke={1.25} />
    </span>
  );
}
