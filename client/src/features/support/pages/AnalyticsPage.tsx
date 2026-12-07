import { useMemo } from "react";
import { AlertTriangle, CheckCircle, Inbox, Layers, Sparkles } from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { IssuesChart } from "@/components/charts/dashboard-charts";
import { ConfidenceGauge } from "@/components/ui/ConfidenceGauge";
import { DashboardPanel } from "@/components/ui/DashboardPanel";
import { EmptyState } from "@/components/ui/EmptyState";
import { InteractiveTrendChart } from "@/components/ui/InteractiveTrendChart";
import { LoadingState } from "@/components/ui/LoadingState";
import { MetricCard } from "@/components/ui/MetricCard";
import { ESCALATION_FLOOR } from "../constants";
import { useSupport } from "../supportCtx";

export default function AnalyticsPage() {
  const { analytics, analyticsLoading, setActiveTab } = useSupport();

  const derived = useMemo(() => {
    if (!analytics) return null;
    const total = analytics.totalTickets || 0;
    const resolutionRate = total > 0 ? (analytics.resolvedTickets / total) * 100 : 0;
    const escalationRate = total > 0 ? (analytics.escalatedTickets / total) * 100 : 0;
    const statusDist = [
      { name: "Resolved", value: analytics.resolvedTickets, color: "#5BE3A8" },
      { name: "Escalated", value: analytics.escalatedTickets, color: "#FF8A7E" },
      { name: "Open", value: analytics.openTickets, color: "#5AD1FF" },
    ].filter((d) => d.value > 0);
    return { resolutionRate, escalationRate, statusDist };
  }, [analytics]);

  return (
    <div className="mx-auto w-full max-w-7xl flex-1 space-y-6 overflow-y-auto p-4 sm:p-6 md:p-8">
      <div className="corbel-enter border-b border-[#242838] pb-5">
        <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#767c92]">
          Support desk · analytics
        </div>
        <h1 className="mt-1 text-2xl font-light tracking-tight text-[#f4f1ea] sm:text-3xl">
          Support operations analytics
        </h1>
        <p className="mt-1 text-xs text-[#a3a8bb]">
          Ticket volume, resolution and escalation rates, confidence calibration, and top inbound issue categories.
        </p>
      </div>

      {analyticsLoading || !analytics || !derived ? (
        <LoadingState label="Aggregating support analytics..." />
      ) : analytics.totalTickets === 0 ? (
        <EmptyState
          icon={Layers}
          title="No analytics data yet"
          description="Create or run support tickets to populate resolution trends, status distribution, and top issue categories."
          action={
            <button
              type="button"
              onClick={() => setActiveTab("tickets")}
              className="cursor-pointer rounded-xl bg-[#FF6B0A] px-4 py-2 text-xs font-bold text-[#05060a] hover:bg-[#E85B00]"
            >
              Go to Tickets
            </button>
          }
        />
      ) : (
        <>
          {/* Compact KPI Strip */}
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
            <MetricCard
              label="Total tickets"
              value={analytics.totalTickets}
              icon={Layers}
              tone="#F4F1EA"
              hint="All tracked tickets"
              delayMs={0}
            />
            <MetricCard
              label="Resolved tickets"
              value={analytics.resolvedTickets}
              icon={CheckCircle}
              tone="#5BE3A8"
              hint={`${derived.resolutionRate.toFixed(1)}% resolution rate`}
              delayMs={40}
            />
            <MetricCard
              label="Escalated tickets"
              value={analytics.escalatedTickets}
              icon={AlertTriangle}
              tone="#FF8A7E"
              hint={`${derived.escalationRate.toFixed(1)}% escalation rate`}
              delayMs={80}
            />
            <MetricCard
              label="Open tickets"
              value={analytics.openTickets}
              icon={Inbox}
              tone="#5AD1FF"
              hint="Active queue"
              delayMs={120}
            />
            <MetricCard
              label="Avg confidence"
              value={Math.round(analytics.averageConfidence * 100)}
              suffix="%"
              icon={Sparkles}
              tone="#FF6B0A"
              hint={`Threshold ${Math.round(ESCALATION_FLOOR * 100)}%`}
              delayMs={160}
            />
          </div>

          {/* Trend & Status Distribution */}
          <div className="grid gap-6 lg:grid-cols-12">
            <DashboardPanel
              title="Weekly ticket trends"
              subtitle="Resolved, escalated, and total tickets over the reporting window"
              delayMs={200}
              className="lg:col-span-8"
            >
              <InteractiveTrendChart data={analytics.resolutionTrends} heightClassName="h-64" />
            </DashboardPanel>

            <DashboardPanel
              title="Confidence gauge"
              subtitle="Average AI confidence vs escalation floor"
              delayMs={240}
              className="lg:col-span-4"
            >
              <ConfidenceGauge
                value={analytics.averageConfidence}
                threshold={ESCALATION_FLOOR}
                label="average"
                sampleLabel={`${analytics.totalTickets} tickets`}
              />
            </DashboardPanel>
          </div>

          {/* Issue Categories & Status Distribution */}
          <div className="grid gap-6 lg:grid-cols-12">
            <DashboardPanel
              title="Top inbound issue categories"
              subtitle="Most frequent classified intent categories"
              delayMs={280}
              className="lg:col-span-7"
            >
              {analytics.topIssues.length ? (
                <IssuesChart data={analytics.topIssues} />
              ) : (
                <div className="grid h-60 place-items-center text-xs text-[#767c92]">
                  No categorized issues recorded yet.
                </div>
              )}
            </DashboardPanel>

            <DashboardPanel
              title="Ticket status distribution"
              subtitle="Breakdown across resolved, escalated, and open states"
              delayMs={320}
              className="lg:col-span-5"
            >
              <div className="grid items-center gap-4 sm:grid-cols-2">
                <div className="h-52 w-full" role="img" aria-label="Ticket status distribution chart">
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie
                        data={derived.statusDist}
                        dataKey="value"
                        nameKey="name"
                        innerRadius="58%"
                        outerRadius="84%"
                        paddingAngle={3}
                        stroke="none"
                        animationDuration={750}
                      >
                        {derived.statusDist.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          background: "rgba(14, 16, 24, 0.94)",
                          border: "1px solid #323852",
                          borderRadius: 12,
                          fontSize: 12,
                          color: "#f4f1ea",
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="space-y-3">
                  {[
                    {
                      label: "Resolved",
                      count: analytics.resolvedTickets,
                      pct: derived.resolutionRate,
                      color: "#5BE3A8",
                    },
                    {
                      label: "Escalated",
                      count: analytics.escalatedTickets,
                      pct: derived.escalationRate,
                      color: "#FF8A7E",
                    },
                    {
                      label: "Open",
                      count: analytics.openTickets,
                      pct:
                        analytics.totalTickets > 0
                          ? (analytics.openTickets / analytics.totalTickets) * 100
                          : 0,
                      color: "#5AD1FF",
                    },
                  ].map((row) => (
                    <div
                      key={row.label}
                      className="rounded-xl border border-[#242838] bg-[#07080d] px-3 py-2.5"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-2 text-[#a3a8bb]">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: row.color }}
                          />
                          {row.label}
                        </span>
                        <span className="font-mono font-bold tabular-nums text-[#f4f1ea]">
                          {row.count}
                        </span>
                      </div>
                      <div className="mt-1 font-mono text-[10px] tabular-nums text-[#767c92]">
                        {row.pct.toFixed(1)}% of total
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </DashboardPanel>
          </div>
        </>
      )}
    </div>
  );
}
