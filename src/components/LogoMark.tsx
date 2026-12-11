import { useId } from "react";

// The Nashwa mark: a white N on a red tile with a corner of gamcha check.
// The same drawing is the site icon (src/app/icon.svg).
export default function LogoMark({ size = 36, className = "" }: { size?: number; className?: string }) {
  // Each logo on the page needs its own clip id
  const clip = `nashwa-tile-${useId().replace(/:/g, "")}`;
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={`shrink-0 ${className}`} aria-hidden="true">
      <defs>
        <clipPath id={clip}>
          <rect width="64" height="64" rx="14" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>
        <rect width="64" height="64" fill="#b3504a" />
        <rect x="49" y="0" width="6" height="64" fill="#ffffff" fillOpacity="0.22" />
        <rect x="57.5" y="0" width="1.5" height="64" fill="#ffffff" fillOpacity="0.5" />
        <rect x="0" y="49" width="64" height="6" fill="#5a100c" fillOpacity="0.3" />
        <rect x="0" y="57.5" width="64" height="1.5" fill="#ffffff" fillOpacity="0.45" />
      </g>
      <path
        d="M18.5 43.5V17.5L40.5 43.5V17.5"
        fill="none"
        stroke="#ffffff"
        strokeWidth="6.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
