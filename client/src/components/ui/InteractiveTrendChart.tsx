import { useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export interface TrendPoint {
  date: string;
  resolved: number;
  escalated: number;
  total: number;
}

interface InteractiveTrendChartProps {
  data: TrendPoint[];
  heightClassName?: string;
}

const AXIS_STYLE = {
  fontSize: 10,
  fill: "#767c92",
  fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
};

export function InteractiveTrendChart({
  data,
  heightClassName = "h-60",
}: InteractiveTrendChartProps) {
  const [showResolved, setShowResolved] = useState(true);
  const [showEscalated, setShowEscalated] = useState(true);
  const [showTotal, setShowTotal] = useState(false);

  if (!data.length) {
    return (
      <div className={`grid ${heightClassName} place-items-center text-xs text-[#767c92]`}>
        No trend data available yet.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => setShowResolved((v) => !v)}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider transition ${
            showResolved
              ? "border-[#5BE3A8]/35 bg-[#5BE3A8]/10 text-[#5BE3A8]"
              : "border-[#242838] bg-[#07080d] text-[#767c92]"
          }`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-[#5BE3A8]" />
          Resolved
        </button>
        <button
          type="button"
          onClick={() => setShowEscalated((v) => !v)}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider transition ${
            showEscalated
              ? "border-[#FF6B0A]/35 bg-[#FF6B0A]/10 text-[#FFB066]"
              : "border-[#242838] bg-[#07080d] text-[#767c92]"
          }`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-[#FF6B0A]" />
          Escalated
        </button>
        <button
          type="button"
          onClick={() => setShowTotal((v) => !v)}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider transition ${
            showTotal
              ? "border-[#5AD1FF]/35 bg-[#5AD1FF]/10 text-[#5AD1FF]"
              : "border-[#242838] bg-[#07080d] text-[#767c92]"
          }`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-[#5AD1FF]" />
          Total
        </button>
      </div>

      <div className={`${heightClassName} w-full`} role="img" aria-label="Ticket resolution and escalation trend chart">
        <ResponsiveContainer>
          <AreaChart data={data} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
            <defs>
              <linearGradient id="corbelGradResolved" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#5BE3A8" stopOpacity={0.38} />
                <stop offset="100%" stopColor="#5BE3A8" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="corbelGradEscalated" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FF6B0A" stopOpacity={0.4} />
                <stop offset="100%" stopColor="#FF6B0A" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="corbelGradTotal" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#5AD1FF" stopOpacity={0.25} />
                <stop offset="100%" stopColor="#5AD1FF" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="#242838" strokeDasharray="3 6" vertical={false} />
            <XAxis dataKey="date" tick={AXIS_STYLE} axisLine={false} tickLine={false} />
            <YAxis tick={AXIS_STYLE} axisLine={false} tickLine={false} allowDecimals={false} />
            <Tooltip
              contentStyle={{
                background: "rgba(14, 16, 24, 0.94)",
                border: "1px solid #323852",
                borderRadius: 12,
                fontSize: 12,
                color: "#f4f1ea",
                backdropFilter: "blur(8px)",
              }}
              labelStyle={{
                color: "#a3a8bb",
                fontFamily: "ui-monospace, monospace",
                fontSize: 10,
                marginBottom: 4,
              }}
              cursor={{ stroke: "#323852", strokeDasharray: "3 3" }}
            />
            {showTotal && (
              <Area
                type="monotone"
                dataKey="total"
                name="Total"
                stroke="#5AD1FF"
                strokeWidth={1.75}
                fill="url(#corbelGradTotal)"
                animationDuration={750}
              />
            )}
            {showResolved && (
              <Area
                type="monotone"
                dataKey="resolved"
                name="Resolved"
                stroke="#5BE3A8"
                strokeWidth={2}
                fill="url(#corbelGradResolved)"
                animationDuration={750}
              />
            )}
            {showEscalated && (
              <Area
                type="monotone"
                dataKey="escalated"
                name="Escalated"
                stroke="#FF6B0A"
                strokeWidth={2}
                fill="url(#corbelGradEscalated)"
                animationDuration={750}
              />
            )}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
