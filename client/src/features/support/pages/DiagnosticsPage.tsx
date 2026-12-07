import { Fragment, useMemo, useState } from "react";
import { Activity, ChevronDown, Coins, Cpu, Gauge, RefreshCw, Zap } from "lucide-react";
import { LatencyBars, ProviderDonut } from "@/components/charts/dashboard-charts";
import { DashboardPanel } from "@/components/ui/DashboardPanel";
import { EmptyState } from "@/components/ui/EmptyState";
import { LoadingState } from "@/components/ui/LoadingState";
import { MetricCard } from "@/components/ui/MetricCard";
import { SegmentedFilter } from "@/components/ui/SegmentedFilter";
import { StatusIndicator } from "@/components/ui/StatusIndicator";
import { useSupport } from "../supportCtx";

const PALETTE = ["#5ad1ff", "#5be3a8", "#ffb066", "#c9b6ff", "#ff8aa6"];
type OutcomeFilter = "all" | "success" | "fallback" | "failed";

export default function DiagnosticsPage() {
  const { metrics, metricsLoading, tickets, loadMetrics } = useSupport();
  const [outcome, setOutcome] = useState<OutcomeFilter>("all");
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);

  // Per-stage latency averages from persisted ticket telemetry
  const split = useMemo(() => {
    const lat = tickets
      .map((t) => t.telemetry?.latencies)
      .filter(Boolean) as NonNullable<NonNullable<(typeof tickets)[number]["telemetry"]>["latencies"]>[];
    const avg = (k: "intentMs" | "kbMs" | "searchMs" | "modelMs") =>
      lat.length ? lat.reduce((a, l) => a + (l[k] || 0), 0) / lat.length : 0;
    const parts = [
      { k: "Intent", v: avg("intentMs"), c: "#5AD1FF" },
      { k: "Knowledge", v: avg("kbMs"), c: "#5BE3A8" },
      { k: "Web search", v: avg("searchMs"), c: "#FFB066" },
      { k: "Model", v: avg("modelMs"), c: "#FF6B0A" },
    ];
    return { parts, total: parts.reduce((a, p) => a + p.v, 0), n: lat.length };
  }, [tickets]);

  const logs = useMemo(
    () => (metrics?.recentLogs ?? []).filter((l) => outcome === "all" || l.outcome === outcome),
    [metrics, outcome],
  );

  const bars = useMemo(
    () =>
      [...(metrics?.recentLogs ?? [])]
        .reverse()
        .map((l) => ({
          id: l.requestId.slice(0, 8),
          ms: Math.round(l.latencies?.totalMs ?? 0),
          outcome: l.outcome,
        })),
    [metrics],
  );

  const outcomeOptions = useMemo(() => {
    const all = metrics?.recentLogs ?? [];
    return [
      { value: "all" as const, label: "All", count: all.length },
      { value: "success" as const, label: "Success", count: all.filter((l) => l.outcome === "success").length },
      { value: "fallback" as const, label: "Fallback", count: all.filter((l) => l.outcome === "fallback").length },
      { value: "failed" as const, label: "Failed", count: all.filter((l) => l.outcome === "failed").length },
    ];
  }, [metrics]);

  const estimatedLogCount = useMemo(
    () => (metrics?.recentLogs ?? []).filter((l) => l.isTokenCountEstimated).length,
    [metrics],
  );

  const tokenSum = (metrics?.promptTokens ?? 0) + (metrics?.completionTokens ?? 0);
  const promptPct = tokenSum > 0 ? Math.round(((metrics?.promptTokens ?? 0) / tokenSum) * 100) : 0;

  return (
    <div className="mx-auto w-full max-w-7xl flex-1 space-y-6 overflow-y-auto p-4 sm:p-6 md:p-8">
      <div className="corbel-enter flex flex-col justify-between gap-3 border-b border-[#242838] pb-5 sm:flex-row sm:items-end">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#767c92]">
            Support desk · diagnostics
          </div>
          <h1 className="mt-1 text-2xl font-light tracking-tight text-[#f4f1ea] sm:text-3xl">
            Cost &amp; latency observability
          </h1>
          <p className="mt-1 text-xs text-[#a3a8bb]">
            Measured latencies, token accounting, estimated model spend, and provider failover telemetry.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadMetrics()}
          disabled={metricsLoading}
          className="inline-flex cursor-pointer items-center gap-2 self-start rounded-xl border border-[#242838] bg-[#0e1018] px-3.5 py-2 text-xs font-semibold text-[#f4f1ea] transition hover:bg-[#151826] disabled:opacity-60 sm:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 text-[#FF6B0A] ${metricsLoading ? "animate-spin" : ""}`} />
          {metricsLoading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {!metrics ? (
        <LoadingState label="Aggregating AI telemetry..." />
      ) : (
        <>
          {/* Headline Metric Cards */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            <MetricCard
              label="Total requests"
              value={metrics.totalRequests}
              icon={Activity}
              tone="#F4F1EA"
              hint={`${metrics.successfulRequests} ok · ${metrics.fallbackRequests} fallback · ${metrics.failedRequests} failed`}
              delayMs={0}
            />
            <MetricCard
              label="Total tokens"
              value={metrics.totalTokens}
              icon={Cpu}
              tone="#FFB066"
              hint={`${metrics.promptTokens.toLocaleString()} in · ${metrics.completionTokens.toLocaleString()} out`}
              delayMs={40}
            />
            <MetricCard
              label="Est. API cost"
              value={metrics.totalCostUsd}
              decimals={4}
              prefix="$"
              icon={Coins}
              tone="#5BE3A8"
              hint={
                metrics.totalRequests
                  ? `~$${(metrics.totalCostUsd / metrics.totalRequests).toFixed(5)} / req`
                  : "No requests yet"
              }
              delayMs={80}
            />
            <MetricCard
              label="P50 latency"
              value={metrics.p50LatencyMs}
              suffix=" ms"
              icon={Gauge}
              tone="#5AD1FF"
              hint={`Avg ${Math.round(metrics.avgLatencyMs)} ms (measured)`}
              delayMs={120}
            />
            <MetricCard
              label="P95 latency"
              value={metrics.p95LatencyMs}
              suffix=" ms"
              icon={Zap}
              tone="#FF6B0A"
              hint={`Sample size: ${metrics.sampleSize}`}
              delayMs={160}
            />
          </div>

          {/* Latency Bars & Provider Donut */}
          <div className="grid gap-6 lg:grid-cols-12">
            <DashboardPanel
              title="Latency per request"
              subtitle={`Oldest to newest across last ${bars.length} runs`}
              delayMs={200}
              className="lg:col-span-8"
              action={
                <div className="flex gap-3 font-mono text-[10px] uppercase tracking-wider text-[#a3a8bb]">
                  <span className="flex items-center gap-1.5">
                    <i className="h-2 w-2 rounded-full bg-[#5ad1ff]" />
                    ok
                  </span>
                  <span className="flex items-center gap-1.5">
                    <i className="h-2 w-2 rounded-full bg-[#ffb066]" />
                    fallback
                  </span>
                  <span className="flex items-center gap-1.5">
                    <i className="h-2 w-2 rounded-full bg-[#ff4d3d]" />
                    failed
                  </span>
                </div>
              }
            >
              {bars.length ? (
                <LatencyBars data={bars} />
              ) : (
                <EmptyState
                  icon={Activity}
                  title="No latency runs yet"
                  description="Run a ticket through the pipeline to populate per-request latency telemetry."
                />
              )}
            </DashboardPanel>

            <DashboardPanel
              title="Provider distribution"
              subtitle="Which model engine served each run"
              delayMs={240}
              className="lg:col-span-4"
            >
              <ProviderDonut dist={metrics.providerDistribution} />
              <ul className="mt-3 space-y-1.5">
                {Object.entries(metrics.providerDistribution).map(([name, n], i) => (
                  <li key={name} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-[#c9c5bb]">
                      <i
                        className="h-2 w-2 rounded-full"
                        style={{ background: PALETTE[i % PALETTE.length] }}
                      />
                      {name}
                    </span>
                    <span className="font-mono tabular-nums text-[#f4f1ea]">{n}</span>
                  </li>
                ))}
              </ul>
            </DashboardPanel>
          </div>

          {/* Token Usage & Per-Stage Latency Breakdown */}
          <div className="grid gap-6 lg:grid-cols-12">
            <DashboardPanel
              title="Token usage breakdown"
              subtitle="Prompt vs completion tokens (estimated flags noted per request)"
              delayMs={280}
              className="lg:col-span-5"
              action={
                <span className="font-mono text-[10px] text-[#767c92]">
                  {estimatedLogCount}/{metrics.recentLogs.length} est.
                </span>
              }
            >
              {tokenSum > 0 ? (
                <div className="space-y-4">
                  <div className="flex h-3 overflow-hidden rounded-full bg-[#151826]">
                    <div
                      title={`Prompt tokens: ${metrics.promptTokens.toLocaleString()}`}
                      className="bg-[#5AD1FF] transition-all duration-500"
                      style={{ width: `${promptPct}%` }}
                    />
                    <div
                      title={`Completion tokens: ${metrics.completionTokens.toLocaleString()}`}
                      className="bg-[#FF6B0A] transition-all duration-500"
                      style={{ width: `${100 - promptPct}%` }}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl border border-[#242838] bg-[#07080d] p-3">
                      <div className="flex items-center gap-2 text-[11px] text-[#a3a8bb]">
                        <i className="h-2 w-2 rounded-full bg-[#5AD1FF]" />
                        Prompt tokens
                      </div>
                      <div className="mt-1 font-mono text-lg tabular-nums text-[#f4f1ea]">
                        {metrics.promptTokens.toLocaleString()}
                      </div>
                      <div className="font-mono text-[10px] text-[#767c92]">{promptPct}%</div>
                    </div>
                    <div className="rounded-xl border border-[#242838] bg-[#07080d] p-3">
                      <div className="flex items-center gap-2 text-[11px] text-[#a3a8bb]">
                        <i className="h-2 w-2 rounded-full bg-[#FF6B0A]" />
                        Completion tokens
                      </div>
                      <div className="mt-1 font-mono text-lg tabular-nums text-[#f4f1ea]">
                        {metrics.completionTokens.toLocaleString()}
                      </div>
                      <div className="font-mono text-[10px] text-[#767c92]">{100 - promptPct}%</div>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="py-4 text-xs italic text-[#767c92]">No token counts recorded yet.</p>
              )}
            </DashboardPanel>

            <DashboardPanel
              title="Per-stage latency breakdown"
              subtitle={`Measured average across ${split.n} stored run${split.n === 1 ? "" : "s"}`}
              delayMs={320}
              className="lg:col-span-7"
            >
              {split.total > 0 ? (
                <>
                  <div className="flex h-3 overflow-hidden rounded-full bg-[#151826]">
                    {split.parts.map((p) => (
                      <div
                        key={p.k}
                        title={`${p.k}: ${Math.round(p.v)} ms`}
                        style={{ width: `${(p.v / split.total) * 100}%`, background: p.c }}
                      />
                    ))}
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
                    {split.parts.map((p) => (
                      <div key={p.k} className="rounded-xl border border-[#242838] bg-[#07080d] p-3">
                        <div className="flex items-center gap-2 text-[11px] text-[#a3a8bb]">
                          <i className="h-2 w-2 rounded-full" style={{ background: p.c }} />
                          {p.k}
                        </div>
                        <div className="mt-1 font-mono text-lg tabular-nums text-[#f4f1ea]">
                          {Math.round(p.v)}
                          <span className="text-xs text-[#767c92]"> ms</span>
                        </div>
                        <div className="font-mono text-[10px] text-[#767c92]">
                          {Math.round((p.v / split.total) * 100)}%
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <p className="py-4 text-xs italic text-[#767c92]">No stored per-stage latencies yet.</p>
              )}
            </DashboardPanel>
          </div>

          {/* Request Log Table with Outcome Filter & Expandable Details */}
          <DashboardPanel
            title="Recent request logs"
            subtitle="Click a row to inspect full request telemetry"
            delayMs={360}
            action={
              <SegmentedFilter
                options={outcomeOptions}
                value={outcome}
                onChange={setOutcome}
                ariaLabel="Filter request logs by outcome"
              />
            }
          >
            {logs.length === 0 ? (
              <div className="p-8 text-center text-xs italic text-[#767c92]">
                {metrics.recentLogs.length
                  ? "No requests match this outcome filter."
                  : "No request logs yet. Run a ticket to generate telemetry."}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#242838] text-[10px] font-bold uppercase tracking-wider text-[#767c92]">
                      <th className="w-8 px-2 py-2.5" />
                      {["Request ID", "Provider / Model", "Tokens", "Est. Cost", "Latency", "Outcome"].map((h) => (
                        <th key={h} className="px-3 py-2.5">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#242838]/70">
                    {logs.map((l) => {
                      const isExpanded = expandedLogId === l.requestId;
                      return (
                        <Fragment key={l.requestId}>
                          <tr
                            onClick={() =>
                              setExpandedLogId(isExpanded ? null : l.requestId)
                            }
                            className="cursor-pointer transition hover:bg-[#151826]/60"
                          >
                            <td className="px-2 py-2.5 text-[#767c92]">
                              <ChevronDown
                                className={`h-3.5 w-3.5 transition-transform duration-200 ${
                                  isExpanded ? "rotate-180 text-[#FF6B0A]" : ""
                                }`}
                              />
                            </td>
                            <td className="px-3 py-2.5 font-mono text-[11px] text-[#767c92]">
                              {l.requestId.slice(0, 12)}
                            </td>
                            <td className="px-3 py-2.5">
                              <div className="font-medium text-[#f4f1ea]">{l.provider}</div>
                              <div className="font-mono text-[10px] text-[#767c92]">{l.actualModel}</div>
                            </td>
                            <td className="px-3 py-2.5 font-mono tabular-nums">
                              {l.totalTokens.toLocaleString()}
                              <span className="ml-1 text-[10px] text-[#767c92]">
                                {l.isTokenCountEstimated ? "(est)" : "(meas)"}
                              </span>
                            </td>
                            <td className="px-3 py-2.5 font-mono tabular-nums text-[#5BE3A8]">
                              {l.estimatedCostUsd != null
                                ? `$${l.estimatedCostUsd.toFixed(5)}`
                                : "N/A"}
                            </td>
                            <td className="px-3 py-2.5 font-mono tabular-nums">
                              {Math.round(l.latencies?.totalMs ?? 0)} ms
                            </td>
                            <td className="px-3 py-2.5">
                              <StatusIndicator tone={l.outcome} />
                            </td>
                          </tr>

                          {isExpanded && (
                            <tr className="bg-[#07080d]">
                              <td colSpan={7} className="px-4 py-3">
                                <div className="grid gap-3 font-mono text-[11px] sm:grid-cols-4">
                                  <div>
                                    <span className="block text-[9px] uppercase text-[#767c92]">
                                      Full Request ID
                                    </span>
                                    <span className="break-all text-[#f4f1ea]">{l.requestId}</span>
                                  </div>
                                  <div>
                                    <span className="block text-[9px] uppercase text-[#767c92]">
                                      Timestamp
                                    </span>
                                    <span className="text-[#f4f1ea]">
                                      {new Date(l.timestamp).toLocaleString()}
                                    </span>
                                  </div>
                                  <div>
                                    <span className="block text-[9px] uppercase text-[#767c92]">
                                      Token Accounting
                                    </span>
                                    <span className="text-[#a3a8bb]">
                                      {l.isTokenCountEstimated ? "Estimated count" : "Provider-reported"}
                                    </span>
                                  </div>
                                  <div>
                                    <span className="block text-[9px] uppercase text-[#767c92]">
                                      Actual Model
                                    </span>
                                    <span className="text-[#FFB066]">{l.actualModel}</span>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </DashboardPanel>
        </>
      )}
    </div>
  );
}
