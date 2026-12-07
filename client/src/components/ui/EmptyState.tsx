import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Skeleton } from "./skeleton";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-[#242838] bg-[#0b0d14]/60 px-6 py-12 text-center",
        className,
      )}
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#242838] bg-[#151826] text-[#a3a8bb]">
        <Icon className="h-5 w-5" />
      </div>
      <div className="space-y-1">
        <h3 className="text-sm font-bold text-[#f4f1ea]">{title}</h3>
        <p className="mx-auto max-w-sm text-xs leading-relaxed text-[#a3a8bb]">
          {description}
        </p>
      </div>
      {action && <div className="pt-1">{action}</div>}
    </div>
  );
}

interface LoadingStateProps {
  label?: string;
  rows?: number;
  variant?: "spinner" | "skeleton";
  className?: string;
}

export function LoadingState({
  label = "Loading data...",
  rows = 3,
  variant = "spinner",
  className,
}: LoadingStateProps) {
  if (variant === "skeleton") {
    return (
      <div className={cn("space-y-3", className)} aria-busy="true" aria-label={label}>
        {Array.from({ length: rows }).map((_, i) => (
          <Skeleton key={i} className="h-20 w-full rounded-2xl bg-[#151826]" />
        ))}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-2.5 py-14 text-center text-xs text-[#a3a8bb]",
        className,
      )}
      aria-busy="true"
    >
      <Loader2 className="h-5 w-5 animate-spin text-[#FF6B0A]" />
      <span>{label}</span>
    </div>
  );
}
