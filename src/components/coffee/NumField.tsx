"use client";

import { useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";

/** Number input that keeps the raw text while typing ("62." stays "62."). */
export function NumField({
  id,
  value,
  onCommit,
  step = 1,
  min = 0,
  max,
  suffix,
  className,
  "data-testid": testId,
  "aria-label": ariaLabel,
}: {
  id?: string;
  value: number;
  onCommit: (v: number) => void;
  step?: number;
  min?: number;
  max?: number;
  suffix?: string;
  className?: string;
  "data-testid"?: string;
  "aria-label"?: string;
}) {
  const [text, setText] = useState(String(value));
  const focused = useRef(false);
  useEffect(() => {
    if (!focused.current) setText(String(value));
  }, [value]);
  return (
    <div className={`flex items-center gap-2 ${className ?? ""}`}>
      <Input
        id={id}
        type="number"
        inputMode="decimal"
        min={min}
        max={max}
        step={step}
        dir="ltr"
        aria-label={ariaLabel}
        data-testid={testId}
        className="h-10 tabular-nums"
        value={text}
        onFocus={(e) => {
          focused.current = true;
          e.currentTarget.select();
        }}
        onBlur={() => {
          focused.current = false;
          setText(String(value));
        }}
        onChange={(e) => {
          setText(e.target.value);
          const n = parseFloat(e.target.value);
          if (Number.isFinite(n) && n >= min && (max == null || n <= max)) onCommit(n);
        }}
      />
      {suffix && <span className="text-sm text-muted-foreground shrink-0">{suffix}</span>}
    </div>
  );
}
