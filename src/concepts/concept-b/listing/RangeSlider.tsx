"use client";

import { useEffect, useId, useState } from "react";

/**
 * Two-handle range slider on two native range inputs (keyboard and touch work as usual). It is controlled: `low` and
 * `high` are the chosen values, and moving a handle past the other stops at it. The visible labels show the full range.
 */
export function RangeSlider({
  label,
  min,
  max,
  low: lowProp,
  high: highProp,
  step = 1,
  format,
  onChange,
}: {
  label: string;
  min: number;
  max: number;
  low: number;
  high: number;
  step?: number;
  format: (n: number) => string;
  onChange: (low: number, high: number) => void;
}) {
  const id = useId();
  /* Local copy so the handles follow the pointer or key at once; the URL catches up and re-syncs it. */
  const [low, setLow] = useState(lowProp);
  const [high, setHigh] = useState(highProp);
  useEffect(() => setLow(lowProp), [lowProp]);
  useEffect(() => setHigh(highProp), [highProp]);
  const span = Math.max(1, max - min);
  const pct = (n: number) => ((n - min) / span) * 100;
  return (
    <div>
      <div className="relative mx-2.5 h-5">
        <div aria-hidden="true" className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-line" />
        <div aria-hidden="true" className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-selected" style={{ left: `${pct(low)}%`, right: `${100 - pct(high)}%` }} />
        <input
          type="range"
          className="ds-range"
          aria-label={`${label}, minimum`}
          aria-valuetext={format(low)}
          min={min}
          max={max}
          step={step}
          value={low}
          onChange={(e) => {
            const v = Math.min(Number(e.target.value), high);
            setLow(v);
            onChange(v, high);
          }}
          style={{ zIndex: low > max - span * 0.1 ? 2 : 1 }}
        />
        <input
          type="range"
          className="ds-range"
          aria-label={`${label}, maximum`}
          aria-valuetext={format(high)}
          min={min}
          max={max}
          step={step}
          value={high}
          onChange={(e) => {
            const v = Math.max(Number(e.target.value), low);
            setHigh(v);
            onChange(low, v);
          }}
        />
      </div>
      <div className="ds-numeric mt-2 flex justify-between text-[0.8125rem] text-fg-secondary">
        <span id={`${id}-lo`}>{format(low)}</span>
        <span id={`${id}-hi`}>{format(high)}</span>
      </div>
    </div>
  );
}
