import { useMemo } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle,
  Cpu,
  Database,
  Inbox,
  Plus,
  Sparkles,
} from "lucide-react";
import { ActivityHeatmap } from "@/components/ui/ActivityHeatmap";
import { ConfidenceGauge } from "@/components/ui/ConfidenceGauge";
import { DashboardPanel } from "@/components/ui/DashboardPanel";
import { EmptyState } from "@/components/ui/EmptyState";
import { InteractiveTrendChart } from "@/components/ui/InteractiveTrendChart";
import { MetricCard } from "@/components/ui/MetricCard";
import { StatusIndicator } from "@/components/ui/StatusIndicator";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ESCALATION_FLOOR, PIPELINE_STAGES } from "../constants";
import { useSupport } from "../supportCtx";

export default function OverviewPage() {
  const {
    analytics,
    analyticsLoading,
    apiError,
    kbArticles,
    providers,
    tickets,
    ticketsLoading,
    user,
    setActiveTab,
    setSelectedTicketId,
    setIsNewTicketModalOpen,
  } = useSupport();

  const stats = useMemo(() => {
    const open = tickets.filter((t) => t.status === "open" || t.status === "pending").length;
    const resolved = tickets.filter((t) => t.status === "resolved").length;
    const escalated = tickets.filter((t) => t.status === "escalated").length;
    const total = tickets.length;
    const conf =
      analytics?.averageConfidence ??
      (total ? tickets.reduce((a, t) => a + (t.confidenceScore || 0), 0) / total : null);
    return {
      open,
      resolved,
      escalated,
      total,
      conf,
      rate: total ? Math.round((resolved / total) * 100) : 0,
    };
  }, [tickets, analytics]);

  // Attention queue: escalated first, then open/pending, lowest confidence first
  const queue = useMemo(
    () =>
      tickets
        .filter((t) => t.status === "escalated" || t.status === "open" || t.status === "pending")
        .sort(
          (a, b) =>
            Number(b.status === "escalated") - Number(a.status === "escalated") ||
            (a.confidenceScore || 0) - (b.confidenceScore || 0),
        )
        .slice(0, 5),
    [tickets],
  );

  // Real per-stage averages from persisted traces
  const stageAvg = useMemo(() => {
    return PIPELINE_STAGES.map((s) => {
      const vals = tickets.flatMap((t) =>
        (t.detailedSteps || [])
          .filter((d) => d.stage === s.id && d.status !== "skipped")
          .map((d) => d.durationMs),
      );
      return {
        ...s,
        avg: vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null,
        n: vals.length,
      };
    });
  }, [tickets]);
  const maxAvg = Math.max(1, ...stageAvg.map((s) => s.avg ?? 0));

  const kbByCat = useMemo(() => {
    const m: Record<string, number> = {};
    kbArticles.forEach((a) => {
      m[a.category] = (m[a.category] || 0) + 1;
    });
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  }, [kbArticles]);

  const ticketTimestamps = useMemo(() => tickets.map((t) => t.createdAt), [tickets]);

  const engines = providers
    ? [
        { name: providers.gemini.name, model: providers.gemini.model, ok: providers.gemini.configured, role: "primary" },
        { name: providers.openai.name, model: providers.openai.model, ok: providers.openai.configured, role: "secondary" },
        { name: providers.groq.name, model: providers.groq.model, ok: providers.groq.configured, role: "fallback" },
        { name: providers.tavily.name, model: "web grounding", ok: providers.tavily.configured, role: "search" },
      ]
    : [];

  const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const traceCount = tickets.filter((t) => t.detailedSteps?.length).length;

  return (
    <div className="mx-auto w-full max-w-7xl flex-1 space-y-6 overflow-y-auto p-4 sm:p-6 md:p-8">
      {/* Header */}
      <div className="corbel-enter flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#767c92]">
            Support desk · overview
          </div>
          <h1 className="mt-1 text-2xl font-light tracking-tight text-[#f4f1ea] sm:text-3xl">
            {greet}
            {user?.name ? `, ${user.name.split(" ")[0]}` : ""}.
          </h1>
          <p className="mt-1 text-xs text-[#a3a8bb]">
            {stats.escalated
              ? `${stats.escalated} ticket${stats.escalated > 1 ? "s" : ""} escalated and awaiting review. `
              : "No escalated tickets. "}
            {stats.open} open in the queue.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            onClick={() => setIsNewTicketModalOpen(true)}
            size="sm"
            className="cursor-pointer rounded-xl bg-[#FF6B0A] text-xs font-bold text-[#05060a] hover:bg-[#E85B00]"
          >
            <Plus className="h-3.5 w-3.5" /> Run a ticket
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setActiveTab("tickets")}
            className="cursor-pointer rounded-xl border-[#242838] bg-[#0e1018] text-xs font-semibold text-[#f4f1ea] hover:bg-[#151826]"
          >
            <Inbox className="h-3.5 w-3.5 text-[#FF6B0A]" /> Open queue
          </Button>
        </div>
      </div>

      {apiError && (
        <div
          role="alert"
          className="rounded-xl border border-[#FF8A7E]/30 bg-[#FF8A7E]/10 px-4 py-2.5 text-xs text-[#FF8A7E]"
        >
          {apiError}
        </div>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <MetricCard
          label="Open queue"
          value={stats.open}
          icon={Inbox}
          tone="#FF6B0A"
          hint="Open or pending reply"
          delayMs={0}
        />
        <MetricCard
          label="Escalated"
          value={stats.escalated}
          icon={AlertTriangle}
          tone="#FF8A7E"
          hint="Requires human lead"
          delayMs={45}
        />
        <MetricCard
          label="Resolved"
          value={stats.resolved}
          icon={CheckCircle}
          tone="#5BE3A8"
          hint={stats.total ? `${stats.rate}% of ${stats.total} tickets` : "No tickets yet"}
          delayMs={90}
        />
        <MetricCard
          label="Avg confidence"
          value={stats.conf !== null ? Math.round(stats.conf * 100) : 0}
          suffix="%"
          icon={Sparkles}
          tone="#5AD1FF"
          hint={`Escalation floor ${Math.round(ESCALATION_FLOOR * 100)}%`}
          delayMs={135}
        />
      </div>

      {/* Attention Queue & Pipeline Timing */}
      <div className="grid items-start gap-6 lg:grid-cols-12">
        <DashboardPanel
          title="Needs attention"
          subtitle="Escalated and open tickets sorted by lowest AI confidence"
          delayMs={160}
          className="lg:col-span-7"
          action={
            <button
              type="button"
              onClick={() => setActiveTab("tickets")}
              className="flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#FF6B0A] transition hover:text-[#FFB066]"
            >
              View all <ArrowUpRight className="h-3 w-3" />
            </button>
          }
        >
          {ticketsLoading ? (
            <div className="space-y-2.5">
              <Skeleton className="h-14 w-full rounded-xl bg-[#151826]" />
              <Skeleton className="h-14 w-full rounded-xl bg-[#151826]" />
              <Skeleton className="h-14 w-full rounded-xl bg-[#151826]" />
            </div>
          ) : queue.length === 0 ? (
            <EmptyState
              icon={CheckCircle}
              title={tickets.length ? "Queue is clear" : "No tickets yet"}
              description={
                tickets.length
                  ? "Every ticket in the workspace has been resolved."
                  : "Run your first ticket to watch the multi-agent pipeline classify, retrieve runbooks, and draft a response."
              }
              action={
                !tickets.length ? (
                  <Button
                    size="sm"
                    onClick={() => setIsNewTicketModalOpen(true)}
                    className="cursor-pointer rounded-xl bg-[#FF6B0A] text-xs font-bold text-[#05060a] hover:bg-[#E85B00]"
                  >
                    <Plus className="h-3.5 w-3.5" /> Run a ticket
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <ul className="divide-y divide-[#242838]/70">
              {queue.map((t) => {
                const c = Math.round((t.confidenceScore || 0) * 100);
                return (
                  <li key={t.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedTicketId(t.id)}
                      className="flex w-full cursor-pointer items-center gap-4 rounded-xl px-2.5 py-3 text-left transition hover:bg-[#151826]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B0A]"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-semibold text-[#f4f1ea]">
                          {t.title}
                        </div>
                        <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[#a3a8bb]">
                          <span className="font-mono text-[#767c92]">{t.id.slice(0, 8)}</span>
                          <span className="truncate">{t.customerName}</span>
                        </div>
                      </div>

                      <div className="hidden w-24 sm:block">
                        <div className="mb-1 flex justify-between font-mono text-[10px] text-[#767c92]">
                          <span>conf</span>
                          <span className="tabular-nums text-[#f4f1ea]">{c}%</span>
                        </div>
                        <div className="relative h-1.5 rounded-full bg-[#151826]">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${c}%`,
                              background: c >= ESCALATION_FLOOR * 100 ? "#5BE3A8" : "#FF6B0A",
                            }}
                          />
                          <span
                            className="absolute -top-0.5 h-2.5 w-px bg-[#FFB066]"
                            style={{ left: `${ESCALATION_FLOOR * 100}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-wrap justify-end gap-1.5">
                        <StatusIndicator tone={t.status} />
                        <StatusIndicator tone={t.sentiment} />
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </DashboardPanel>

        <DashboardPanel
          title="Pipeline timing"
          subtitle="Measured average latency per stage"
          delayMs={200}
          className="lg:col-span-5"
          action={
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#767c92]">
              {traceCount} trace{traceCount === 1 ? "" : "s"}
            </span>
          }
        >
          <ol className="space-y-3">
            {stageAvg.map((s, i) => (
              <li key={s.id} className="grid grid-cols-[22px_1fr_68px] items-center gap-3 text-xs">
                <span className="grid h-5 w-5 place-items-center rounded-full border border-[#323852] bg-[#151826] font-mono text-[10px] text-[#a3a8bb]">
                  {i + 1}
                </span>
                <div>
                  <div className="mb-1 flex justify-between">
                    <span className="text-[#f4f1ea]">{s.agent}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-[#151826]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#FF6B0A] to-[#FFB066] transition-all duration-500"
                      style={{
                        width: s.avg === null ? 0 : `${Math.max(3, (s.avg / maxAvg) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
                <span className="text-right font-mono text-[11px] tabular-nums text-[#a3a8bb]">
                  {s.avg === null
                    ? "n/a"
                    : `${s.avg < 10 ? s.avg.toFixed(1) : Math.round(s.avg)} ms`}
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-[11px] leading-relaxed text-[#767c92]">
            Computed from {traceCount} stored run trace{traceCount === 1 ? "" : "s"}. Web search averages only runs that executed search.
          </p>
        </DashboardPanel>
      </div>

      {/* Trends, Confidence Gauge & Heatmap */}
      <div className="grid items-start gap-6 lg:grid-cols-12">
        <DashboardPanel
          title="Weekly ticket activity"
          subtitle="Resolved vs escalated volume from analytics"
          delayMs={240}
          className="lg:col-span-5"
        >
          {analyticsLoading && !analytics ? (
            <Skeleton className="h-60 w-full rounded-xl bg-[#151826]" />
          ) : (
            <InteractiveTrendChart data={analytics?.resolutionTrends ?? []} />
          )}
        </DashboardPanel>

        <DashboardPanel
          title="Confidence calibration"
          subtitle="Blended score against escalation threshold"
          delayMs={280}
          className="lg:col-span-3"
        >
          <ConfidenceGauge
            value={stats.conf}
            threshold={ESCALATION_FLOOR}
            label="average"
            sampleLabel={stats.total ? `${stats.total} tickets` : undefined}
          />
        </DashboardPanel>

        <DashboardPanel
          title="Inbound activity heatmap"
          subtitle="Ticket creation density by day & 4h UTC/local window"
          delayMs={320}
          className="lg:col-span-4"
        >
          <ActivityHeatmap timestamps={ticketTimestamps} />
        </DashboardPanel>
      </div>

      {/* Provider Configuration & Knowledge Base Summary */}
      <div className="grid items-start gap-6 lg:grid-cols-12">
        <DashboardPanel
          title="AI provider configuration"
          subtitle="Configured LLM failover chain & web grounding"
          delayMs={360}
          className="lg:col-span-7"
          action={
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] text-[#a3a8bb]">
              <Cpu className="h-3.5 w-3.5 text-[#FF6B0A]" />
              {engines.filter((e) => e.ok).length}/{engines.length || 4} ready
            </span>
          }
        >
          {engines.length === 0 ? (
            <div className="text-xs text-[#767c92]">Loading provider status...</div>
          ) : (
            <div className="grid gap-2.5 sm:grid-cols-2">
              {engines.map((e) => (
                <div
                  key={e.name}
                  className="flex items-center justify-between rounded-xl border border-[#242838] bg-[#07080d] p-3 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${
                        e.ok ? "bg-[#5BE3A8]" : "bg-[#FF8A7E]"
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-[#f4f1ea]">{e.name}</div>
                      <div className="truncate font-mono text-[10px] text-[#767c92]">{e.model}</div>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-md border px-2 py-0.5 font-mono text-[10px] uppercase ${
                      e.ok
                        ? "border-[#242838] bg-[#151826] text-[#a3a8bb]"
                        : "border-[#FF8A7E]/30 bg-[#FF8A7E]/10 text-[#FF8A7E]"
                    }`}
                  >
                    {e.ok ? e.role : "no key"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </DashboardPanel>

        <DashboardPanel
          title="Knowledge base summary"
          subtitle="Indexed runbooks & docs by category"
          delayMs={400}
          className="lg:col-span-5"
          action={
            <button
              type="button"
              onClick={() => setActiveTab("kb")}
              className="flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#FF6B0A] transition hover:text-[#FFB066]"
            >
              <Database className="h-3.5 w-3.5" /> Manage ({kbArticles.length})
            </button>
          }
        >
          {kbByCat.length === 0 ? (
            <p className="py-4 text-xs text-[#767c92]">No knowledge articles indexed yet.</p>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              {kbByCat.map(([cat, count]) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveTab("kb")}
                  className="flex cursor-pointer items-center justify-between rounded-xl border border-[#242838] bg-[#07080d] px-3.5 py-2.5 text-left transition hover:border-[#323852] hover:bg-[#151826]"
                >
                  <span className="text-xs font-medium capitalize text-[#f4f1ea]">{cat}</span>
                  <span className="rounded-full bg-[#151826] px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums text-[#FFB066]">
                    {count}
                  </span>
                </button>
              ))}
            </div>
          )}
        </DashboardPanel>
      </div>
    </div>
  );
}
