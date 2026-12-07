import type { LucideIcon } from "lucide-react";
import { AnimatedCounter } from "./AnimatedCounter";
import { cn } from "@/lib/utils";

interface MetricCardProps {
  label: string;
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  hint?: string;
  icon?: LucideIcon;
  tone?: string;
  delayMs?: number;
  className?: string;
  valueClassName?: string;
}

export function MetricCard({
  label,
  value,
  decimals = 0,
  prefix = "",
  suffix = "",
  hint,
  icon: Icon,
  tone = "#FF6B0A",
  delayMs = 0,
  className,
  valueClassName,
}: MetricCardProps) {
  return (
    <div
      className={cn(
        "saas-card corbel-enter relative overflow-hidden rounded-2xl p-5",
        className,
      )}
      style={{ animationDelay: `${delayMs}ms` }}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#767c92]">
          {label}
        </span>
        {Icon && (
          <span
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#242838] bg-[#151826]"
            aria-hidden="true"
          >
            <Icon className="h-3.5 w-3.5" style={{ color: tone }} />
          </span>
        )}
      </div>

      <div
        className={cn(
          "mt-3 text-3xl font-light tracking-tight text-[#f4f1ea] sm:text-4xl",
          valueClassName,
        )}
      >
        <AnimatedCounter
          value={value}
          decimals={decimals}
          prefix={prefix}
          suffix={suffix}
        />
      </div>

      {hint && (
        <div className="mt-1.5 text-[11px] leading-snug text-[#a3a8bb]">
          {hint}
        </div>
      )}

      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px opacity-75"
        style={{
          background: `linear-gradient(90deg, transparent, ${tone}80, transparent)`,
        }}
      />
    </div>
  );
}
