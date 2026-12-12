import { ShieldCheck } from "@mynaui/icons-react";

// "Verified student" mark, shown next to people an admin checked
export default function VerifiedBadge({ label, compact = false }: { label: string; compact?: boolean }) {
  if (compact) {
    return (
      <span title={label} aria-label={label} className="inline-flex shrink-0 text-green-700">
        <ShieldCheck size={16} />
      </span>
    );
  }
  return (
    <span className="inline-flex w-fit items-center gap-1 rounded-full border border-green-300 bg-green-50 px-2 py-0.5 text-xs font-semibold text-green-800">
      <ShieldCheck size={14} />
      {label}
    </span>
  );
}
