export const FIELD = "w-full border border-line bg-white px-3 py-2.5 text-sm font-normal text-[#1a1a1a] outline-none focus:border-brand disabled:bg-page disabled:text-muted";

interface FieldProps {
  label: string;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}

export default function Field({ label, hint, className = "", children }: FieldProps) {
  return (
    <label className={`flex flex-col gap-1 text-sm font-semibold ${className}`}>
      {label}
      {children}
      {hint && <span className="text-xs font-normal text-muted">{hint}</span>}
    </label>
  );
}
