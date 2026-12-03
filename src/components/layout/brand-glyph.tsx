/**
 * BrandGlyph — the Gortsikner chili mark (the spicy look). Full colour on purpose (the
 * chili is the mascot); `className`/`size` keep the old call signature.
 */
export function BrandGlyph({
  size = 16,
  className,
}: {
  size?: number;
  strokeWidth?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M40 14c-3-6-1-10 4-12"
        fill="none"
        stroke="#1f9d55"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path d="M30 16c6-5 16-4 20 2-4 1-8 0-10-1-3 2-7 2-10-1z" fill="#2fbf6b" />
      <path
        d="M47 20c6 9 4 24-6 33C31 62 15 63 6 58c-2-1-1-3 1-3 11-1 19-6 23-14 4-7 4-15 7-20 2-3 7-5 10-1z"
        fill="#ff3d2e"
      />
      <path
        d="M40 25c2 6 0 14-5 20"
        fill="none"
        stroke="#ffd3a1"
        strokeWidth="3.5"
        strokeLinecap="round"
        opacity=".85"
      />
    </svg>
  );
}
