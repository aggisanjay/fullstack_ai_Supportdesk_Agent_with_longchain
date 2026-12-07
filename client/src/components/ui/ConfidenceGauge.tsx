import { useState } from "react";
import { AnimatedCounter } from "./AnimatedCounter";

interface ConfidenceGaugeProps {
  value: number | null | undefined;
  threshold?: number;
  label?: string;
  sampleLabel?: string;
}

export function ConfidenceGauge({
  value,
  threshold = 0.7,
  label = "Blended average",
  sampleLabel,
}: ConfidenceGaugeProps) {
  const [hovered, setHovered] = useState(false);
  const hasValue = value !== null && value !== undefined && Number.isFinite(value);
  const clamped = hasValue ? Math.max(0, Math.min(1, value)) : 0;
  const pct = Math.round(clamped * 100);
  const thresholdPct = Math.round(threshold * 100);
  const passes = clamped >= threshold;

  // Semi-circular / 240-deg arc gauge
  const size = 200;
  const cx = 100;
  const cy = 102;
  const r = 74;
  const circumference = 2 * Math.PI * r;
  const arcFraction = 240 / 360;
  const arcLength = circumference * arcFraction;
  const filledLength = arcLength * clamped;
  const startAngle = 150; // degrees

  // Threshold marker angle
  const threshAngleRad = ((startAngle + 240 * threshold) * Math.PI) / 180;
  const tx1 = cx + Math.cos(threshAngleRad) * (r - 10);
  const ty1 = cy + Math.sin(threshAngleRad) * (r - 10);
  const tx2 = cx + Math.cos(threshAngleRad) * (r + 10);
  const ty2 = cy + Math.sin(threshAngleRad) * (r + 10);

  const strokeColor = !hasValue ? "#242838" : passes ? "#5BE3A8" : "#FF6B0A";

  return (
    <div
      className="relative flex flex-col items-center justify-center py-1"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="relative h-48 w-52">
        <svg
          viewBox={`0 0 ${size} 175`}
          className="h-full w-full overflow-visible"
          role="img"
          aria-label={
            hasValue
              ? `Average AI confidence ${pct}%, escalation floor ${thresholdPct}%`
              : "No confidence data available"
          }
        >
          {/* Background track */}
          <circle
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke="#151826"
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={`${arcLength} ${circumference}`}
            transform={`rotate(${startAngle} ${cx} ${cy})`}
          />

          {/* Progress arc */}
          <circle
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke={strokeColor}
            strokeWidth={hovered ? "13.5" : "12"}
            strokeLinecap="round"
            strokeDasharray={`${filledLength} ${circumference}`}
            transform={`rotate(${startAngle} ${cx} ${cy})`}
            style={{
              transition:
                "stroke-dasharray 850ms cubic-bezier(0.22, 1, 0.36, 1), stroke-width 200ms ease",
            }}
          />

          {/* Escalation threshold marker */}
          <line
            x1={tx1}
            y1={ty1}
            x2={tx2}
            y2={ty2}
            stroke="#FFB066"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pt-3">
          <div className="text-4xl font-light tracking-tight text-[#f4f1ea]">
            {hasValue ? <AnimatedCounter value={pct} suffix="%" /> : "—"}
          </div>
          <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.16em] text-[#767c92]">
            {label}
          </div>
        </div>
      </div>

      <div className="mt-1 flex flex-wrap items-center justify-center gap-2 text-[10px] font-mono">
        <span
          className={`rounded-full border px-2.5 py-0.5 ${
            !hasValue
              ? "border-[#242838] bg-[#151826] text-[#767c92]"
              : passes
                ? "border-[#5BE3A8]/30 bg-[#5BE3A8]/10 text-[#5BE3A8]"
                : "border-[#FF6B0A]/35 bg-[#FF6B0A]/10 text-[#FFB066]"
          }`}
        >
          {!hasValue
            ? "awaiting runs"
            : passes
              ? `above ${thresholdPct}% floor`
              : `below ${thresholdPct}% floor`}
        </span>
        {sampleLabel && (
          <span className="text-[#767c92]">{sampleLabel}</span>
        )}
      </div>

      {hovered && hasValue && (
        <div className="pointer-events-none absolute top-1 right-1 rounded-lg border border-[#323852] bg-[#0e1018]/95 px-2.5 py-1.5 font-mono text-[10px] text-[#a3a8bb] shadow-lg backdrop-blur-xs">
          Floor: <span className="text-[#FFB066]">{thresholdPct}%</span> · Delta:{" "}
          <span className={passes ? "text-[#5BE3A8]" : "text-[#FF8A7E]"}>
            {pct - thresholdPct >= 0 ? "+" : ""}
            {pct - thresholdPct}%
          </span>
        </div>
      )}
    </div>
  );
}
