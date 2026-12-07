import { type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface DashboardPanelProps {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  delayMs?: number;
  className?: string;
  contentClassName?: string;
}

export function DashboardPanel({
  title,
  subtitle,
  action,
  children,
  delayMs = 0,
  className,
  contentClassName,
}: DashboardPanelProps) {
  return (
    <section
      className={cn(
        "saas-card corbel-enter rounded-2xl p-5 sm:p-6",
        className,
      )}
      style={{ animationDelay: `${delayMs}ms` }}
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-[#242838] pb-3.5">
        <div className="min-w-0">
          <h2 className="text-sm font-bold tracking-tight text-[#f4f1ea]">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-0.5 text-[11px] text-[#767c92]">{subtitle}</p>
          )}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      <div className={contentClassName}>{children}</div>
    </section>
  );
}
