"use client";

/** Pip positions on a 3x3 grid (0..8, row-major) for a six-sided die. */
const PIPS: Record<number, number[]> = {
  1: [4],
  2: [2, 6],
  3: [2, 4, 6],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

/** A six-sided die drawn as SVG. `rolling` adds a short tumble. */
export function DieFace({
  value,
  size = 64,
  rolling = false,
  className = "",
  label,
}: {
  value: number;
  size?: number;
  rolling?: boolean;
  className?: string;
  label?: string;
}) {
  const pips = PIPS[value] ?? [];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      role="img"
      aria-label={label ?? String(value)}
      className={`${rolling ? "animate-[spin_0.5s_ease-out]" : ""} ${className}`}
    >
      <rect x="4" y="4" width="92" height="92" rx="18" className="fill-white stroke-zinc-300 dark:fill-zinc-100" strokeWidth="3" />
      {pips.map((p) => {
        const cx = 25 + (p % 3) * 25;
        const cy = 25 + Math.floor(p / 3) * 25;
        return <circle key={p} cx={cx} cy={cy} r="9" className={value === 1 ? "fill-red-600" : "fill-zinc-900"} />;
      })}
    </svg>
  );
}
