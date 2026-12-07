import { useMemo, useState } from "react";

interface ActivityHeatmapProps {
  timestamps: string[];
}

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const SLOTS = ["00–04", "04–08", "08–12", "12–16", "16–20", "20–24"];

export function ActivityHeatmap({ timestamps }: ActivityHeatmapProps) {
  const [hoveredCell, setHoveredCell] = useState<{ day: string; slot: string; count: number } | null>(null);

  const { grid, maxCount, validTotal } = useMemo(() => {
    const matrix: number[][] = Array.from({ length: 7 }, () => Array(6).fill(0));
    let valid = 0;

    for (const ts of timestamps) {
      const d = new Date(ts);
      if (Number.isNaN(d.getTime())) continue;
      // JS getDay(): 0 = Sun -> map to Mon(0)..Sun(6)
      const dayIdx = (d.getDay() + 6) % 7;
      const slotIdx = Math.min(5, Math.floor(d.getHours() / 4));
      matrix[dayIdx][slotIdx] += 1;
      valid += 1;
    }

    const max = Math.max(0, ...matrix.flat());
    return { grid: matrix, maxCount: max, validTotal: valid };
  }, [timestamps]);

  const cellColor = (count: number) => {
    if (count === 0 || maxCount === 0) return "bg-[#151826] border-[#242838]";
    const ratio = count / maxCount;
    if (ratio >= 0.75) return "bg-[#FF6B0A] border-[#FF6B0A]";
    if (ratio >= 0.45) return "bg-[#FF6B0A]/65 border-[#FF6B0A]/70";
    if (ratio >= 0.2) return "bg-[#FF6B0A]/35 border-[#FF6B0A]/45";
    return "bg-[#FF6B0A]/18 border-[#FF6B0A]/30";
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-[11px] text-[#a3a8bb]">
        <span className="font-mono text-[10px] text-[#767c92]">
          {validTotal} timestamped ticket{validTotal === 1 ? "" : "s"}
        </span>
        <span className="min-h-4 font-mono text-[10px] text-[#FFB066]">
          {hoveredCell
            ? `${hoveredCell.day} ${hoveredCell.slot}h: ${hoveredCell.count} ticket${hoveredCell.count === 1 ? "" : "s"}`
            : "Hover a cell to inspect"}
        </span>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[280px] space-y-1.5">
          <div className="grid grid-cols-[36px_repeat(6,1fr)] gap-1.5 font-mono text-[9px] text-[#767c92]">
            <span />
            {SLOTS.map((slot) => (
              <span key={slot} className="text-center">
                {slot}
              </span>
            ))}
          </div>

          {DAYS.map((day, dIdx) => (
            <div key={day} className="grid grid-cols-[36px_repeat(6,1fr)] items-center gap-1.5">
              <span className="font-mono text-[10px] text-[#a3a8bb]">{day}</span>
              {SLOTS.map((slot, sIdx) => {
                const count = grid[dIdx][sIdx];
                return (
                  <button
                    key={`${day}-${slot}`}
                    type="button"
                    onMouseEnter={() => setHoveredCell({ day, slot, count })}
                    onMouseLeave={() => setHoveredCell(null)}
                    onFocus={() => setHoveredCell({ day, slot, count })}
                    onBlur={() => setHoveredCell(null)}
                    aria-label={`${day} ${slot} hours: ${count} tickets`}
                    className={`h-5 w-full rounded-md border transition-transform duration-150 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B0A] ${cellColor(count)}`}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-end gap-1.5 pt-1 font-mono text-[9px] text-[#767c92]">
        <span>Less</span>
        <span className="h-2.5 w-2.5 rounded-xs border border-[#242838] bg-[#151826]" />
        <span className="h-2.5 w-2.5 rounded-xs border border-[#FF6B0A]/30 bg-[#FF6B0A]/18" />
        <span className="h-2.5 w-2.5 rounded-xs border border-[#FF6B0A]/45 bg-[#FF6B0A]/35" />
        <span className="h-2.5 w-2.5 rounded-xs border border-[#FF6B0A]/70 bg-[#FF6B0A]/65" />
        <span className="h-2.5 w-2.5 rounded-xs border border-[#FF6B0A] bg-[#FF6B0A]" />
        <span>More</span>
      </div>
    </div>
  );
}
