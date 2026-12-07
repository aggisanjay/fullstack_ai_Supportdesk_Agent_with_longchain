import { cn } from "@/lib/utils";

export type IndicatorTone =
  | "open"
  | "pending"
  | "resolved"
  | "escalated"
  | "positive"
  | "neutral"
  | "frustrated"
  | "critical"
  | "success"
  | "fallback"
  | "failed"
  | "info";

const TONE_MAP: Record<IndicatorTone, { bg: string; text: string; border: string; dot: string }> = {
  open: {
    bg: "bg-[#5AD1FF]/10",
    text: "text-[#5AD1FF]",
    border: "border-[#5AD1FF]/30",
    dot: "bg-[#5AD1FF]",
  },
  info: {
    bg: "bg-[#5AD1FF]/10",
    text: "text-[#5AD1FF]",
    border: "border-[#5AD1FF]/30",
    dot: "bg-[#5AD1FF]",
  },
  pending: {
    bg: "bg-[#FFB066]/10",
    text: "text-[#FFB066]",
    border: "border-[#FFB066]/30",
    dot: "bg-[#FFB066]",
  },
  frustrated: {
    bg: "bg-[#FFB066]/10",
    text: "text-[#FFB066]",
    border: "border-[#FFB066]/30",
    dot: "bg-[#FFB066]",
  },
  fallback: {
    bg: "bg-[#FFB066]/10",
    text: "text-[#FFB066]",
    border: "border-[#FFB066]/30",
    dot: "bg-[#FFB066]",
  },
  resolved: {
    bg: "bg-[#5BE3A8]/10",
    text: "text-[#5BE3A8]",
    border: "border-[#5BE3A8]/30",
    dot: "bg-[#5BE3A8]",
  },
  positive: {
    bg: "bg-[#5BE3A8]/10",
    text: "text-[#5BE3A8]",
    border: "border-[#5BE3A8]/30",
    dot: "bg-[#5BE3A8]",
  },
  success: {
    bg: "bg-[#5BE3A8]/10",
    text: "text-[#5BE3A8]",
    border: "border-[#5BE3A8]/30",
    dot: "bg-[#5BE3A8]",
  },
  escalated: {
    bg: "bg-[#FF8A7E]/10",
    text: "text-[#FF8A7E]",
    border: "border-[#FF8A7E]/30",
    dot: "bg-[#FF8A7E]",
  },
  critical: {
    bg: "bg-[#FF8A7E]/10",
    text: "text-[#FF8A7E]",
    border: "border-[#FF8A7E]/30",
    dot: "bg-[#FF8A7E]",
  },
  failed: {
    bg: "bg-[#FF8A7E]/10",
    text: "text-[#FF8A7E]",
    border: "border-[#FF8A7E]/30",
    dot: "bg-[#FF8A7E]",
  },
  neutral: {
    bg: "bg-[#151826]",
    text: "text-[#A3A8BB]",
    border: "border-[#242838]",
    dot: "bg-[#767C92]",
  },
};

interface StatusIndicatorProps {
  tone: string;
  label?: string;
  pulse?: boolean;
  className?: string;
}

export function StatusIndicator({
  tone,
  label,
  pulse = false,
  className,
}: StatusIndicatorProps) {
  const style = TONE_MAP[(tone as IndicatorTone) in TONE_MAP ? (tone as IndicatorTone) : "neutral"];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold capitalize tracking-tight",
        style.bg,
        style.text,
        style.border,
        className,
      )}
    >
      <span
        className={cn("h-1.5 w-1.5 shrink-0 rounded-full", style.dot, pulse && "animate-pulse")}
        aria-hidden="true"
      />
      <span>{label ?? tone}</span>
    </span>
  );
}
