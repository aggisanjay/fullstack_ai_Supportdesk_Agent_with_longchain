import { useState } from "react";
import { AlertTriangle, CheckCircle2, ChevronDown, Loader2, Minus } from "lucide-react";
import { PIPELINE_STAGES } from "../constants";
import type { Ticket } from "../types";

/** Persisted execution trace of a finished run (from ticket.detailedSteps). */
export default function StepTrace({ ticket }: { ticket: Ticket }) {
  const steps = ticket.detailedSteps || [];
  const total = steps.reduce((a, s) => a + (s.durationMs || 0), 0) || 1;
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const toggle = (id: string) =>
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));

  return (
    <div className="space-y-2.5">
      {PIPELINE_STAGES.map((stg) => {
        const d = steps.find((s) => s.stage === stg.id);
        const skipped = d?.status === "skipped";
        const failed = d?.status === "failed";
        const running = d?.status === "in_progress";
        const hasDetails = Boolean(d?.details && Object.keys(d.details).length > 0);
        const isOpen = Boolean(expanded[stg.id]);

        return (
          <div
            key={stg.id}
            className={`rounded-xl border p-3 transition-colors ${
              failed
                ? "border-[#FF8A7E]/40 bg-[#FF8A7E]/5"
                : running
                  ? "border-[#FF6B0A]/50 bg-[#FF6B0A]/5"
                  : "border-[#242838] bg-[#0b0d14]"
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2.5">
                {skipped ? (
                  <Minus className="h-4 w-4 shrink-0 text-[#767c92]" />
                ) : failed ? (
                  <AlertTriangle className="h-4 w-4 shrink-0 text-[#FF8A7E]" />
                ) : running ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#FF6B0A]" />
                ) : d ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#5BE3A8]" />
                ) : (
                  <span className="h-4 w-4 shrink-0 rounded-full border border-[#323852]" />
                )}

                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h4 className="text-xs font-bold text-[#f4f1ea]">{stg.label}</h4>
                    <span className="hidden font-mono text-[10px] text-[#767c92] sm:inline">
                      {stg.agent}
                    </span>
                  </div>
                  <p className="truncate text-[11px] text-[#a3a8bb]" title={d?.summary}>
                    {d?.summary || stg.desc}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <span
                  className={`rounded-md border px-2 py-0.5 font-mono text-[10px] tabular-nums ${
                    failed
                      ? "border-[#FF8A7E]/30 bg-[#FF8A7E]/10 text-[#FF8A7E]"
                      : skipped
                        ? "border-[#242838] bg-[#07080d] text-[#767c92]"
                        : "border-[#242838] bg-[#07080d] text-[#c9c5bb]"
                  }`}
                >
                  {d
                    ? skipped
                      ? "skipped"
                      : failed
                        ? "failed"
                        : `${d.durationMs < 10 ? d.durationMs.toFixed(1) : Math.round(d.durationMs)} ms`
                    : "n/a"}
                </span>

                {hasDetails && (
                  <button
                    type="button"
                    onClick={() => toggle(stg.id)}
                    aria-expanded={isOpen}
                    aria-label={`Toggle details for ${stg.label}`}
                    className="grid h-6 w-6 cursor-pointer place-items-center rounded-md border border-[#242838] bg-[#07080d] text-[#a3a8bb] transition hover:border-[#323852] hover:text-[#f4f1ea]"
                  >
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform duration-200 ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                )}
              </div>
            </div>

            {d && !skipped && (
              <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-[#151826]">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    failed ? "bg-[#FF8A7E]" : "bg-gradient-to-r from-[#FF6B0A] to-[#FFB066]"
                  }`}
                  style={{ width: `${Math.max(3, (d.durationMs / total) * 100)}%` }}
                />
              </div>
            )}

            {hasDetails && isOpen && d?.details && (
              <div className="mt-2.5 space-y-1.5 rounded-lg border border-[#242838] bg-[#07080d] p-2.5 font-mono text-[10.5px]">
                {Object.entries(d.details).map(([k, v]) => (
                  <div key={k} className="flex items-start justify-between gap-3">
                    <span className="shrink-0 text-[#767c92]">{k}</span>
                    <span className="break-all text-right text-[#f4f1ea]">
                      {typeof v === "object" ? JSON.stringify(v) : String(v)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
