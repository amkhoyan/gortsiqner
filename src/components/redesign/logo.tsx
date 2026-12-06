/** Logo option C "Gear globe": an 8-tooth gear (ink) around an orange globe. */
export const GEAR_PATH =
  "M54.0 27.2 L59.7 28.2 L59.7 35.8 L54.0 36.8 L50.9 44.1 L54.3 48.9 L48.9 54.3 L44.1 50.9 L36.8 54.0 L35.8 59.7 L28.2 59.7 L27.2 54.0 L19.9 50.9 L15.1 54.3 L9.7 48.9 L13.1 44.1 L10.0 36.8 L4.3 35.8 L4.3 28.2 L10.0 27.2 L13.1 19.9 L9.7 15.1 L15.1 9.7 L19.9 13.1 L27.2 10.0 L28.2 4.3 L35.8 4.3 L36.8 10.0 L44.1 13.1 L48.9 9.7 L54.3 15.1 L50.9 19.9Z";

export function GearGlobe({ size = 30, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
      className={className}
      style={{ display: "block", flexShrink: 0 }}
    >
      <path
        d={GEAR_PATH}
        stroke="currentColor"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <circle cx="32" cy="32" r="13" fill="#FF8A1F" />
      <ellipse cx="32" cy="32" rx="5.5" ry="13" fill="none" stroke="#FFFFFF" strokeWidth="2.8" />
      <path d="M19 32h26" stroke="#FFFFFF" strokeWidth="2.8" />
    </svg>
  );
}
