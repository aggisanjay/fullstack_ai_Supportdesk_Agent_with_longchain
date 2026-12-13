import { BookOpen, ExternalLink, Link2, ShieldAlert } from "lucide-react";
import { DashboardPanel } from "@/components/ui/DashboardPanel";
import { StatusIndicator } from "@/components/ui/StatusIndicator";
import type { Ticket } from "../types";

function webLink(value: string) {
  try {
    const parsed = new URL(value);
    if (parsed.username || parsed.password || !["http:", "https:"].includes(parsed.protocol)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export default function TicketEvidence({ ticket }: { ticket: Ticket }) {
  const check = ticket.telemetry?.citationCheck;
  const tools = ticket.telemetry?.toolExecutions ?? [];
  const kb = tools.find(run => run.tool === "search_knowledge_base");
  const results = ticket.searchResults ?? [];
  const recorded = [...new Set(ticket.sources ?? [])];
  const links = recorded.flatMap(value => {
    const url = webLink(value);
    if (!url) return [];
    const match = results.find(result => result.url === value);
    return [{ url, title: match?.title || url.hostname }];
  });
  const candidates = results.filter(result => !recorded.includes(result.url));
  const total = ticket.sourceCount ?? 0;
  const hasEvidence = total > 0 || links.length > 0 || (kb?.resultCount ?? 0) > 0;

  return (
    <DashboardPanel
      title="Sources and checks"
      subtitle={hasEvidence ? "Review the evidence behind this draft." : "No supporting sources were recorded for this ticket."}
      action={<StatusIndicator tone={hasEvidence ? "info" : "fallback"}
        label={hasEvidence ? "Sources recorded" : "No sources"} />}
    >
      <div className="space-y-4 text-xs leading-relaxed text-[#c1c6d5]">
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="rounded-xl border border-[#292d40] bg-[#090a10] p-3">
            <div className="mb-1 flex items-center gap-2 text-[#b1b9ce]">
              <BookOpen size={15} /> {kb ? "Knowledge base" : "All sources"}
            </div>
            <strong className="text-sm text-[#faf5ef]">
              {kb ? (kb.status === "failed" ? "Lookup failed" : kb.resultCount + " matched") : total + " recorded"}
            </strong>
          </div>
          <div className="rounded-xl border border-[#292d40] bg-[#090a10] p-3">
            <div className="mb-1 flex items-center gap-2 text-[#b1b9ce]"><Link2 size={15} /> Web citations</div>
            <strong className="text-sm text-[#faf5ef]">
              {check ? check.accepted + " matched search results" : "No check recorded"}
            </strong>
          </div>
        </div>
        {check && check.rejected > 0 && (
          <p className="flex items-start gap-2 rounded-lg bg-[#ff8a7e]/10 p-3 text-[#ffad9d]">
            <ShieldAlert size={16} className="shrink-0" />
            {check.rejected} {check.rejected === 1 ? "link was" : "links were"} excluded because the search results did not contain them.
          </p>
        )}
        {links.length > 0 && (
          <div>
            <h3 className="mb-1 font-semibold text-[#f4f1ea]">{check ? "Cited links" : "Saved links"}</h3>
            {links.map(({ url, title }, i) => (
              <a key={i} href={url.href} target="_blank" rel="noopener noreferrer"
                className="flex items-center justify-between gap-3 border-b border-[#292d40] py-2.5 hover:underline focus-visible:underline">
                <span className="min-w-0 break-words text-[#80d5ff]">
                  {title}
                  <span className="block break-all text-[#aaaec1]">{url.hostname}</span>
                </span>
                <ExternalLink size={14} className="shrink-0" />
              </a>
            ))}
          </div>
        )}
        {ticket.searchQuery && <p className="break-words">Search query · {ticket.searchQuery}</p>}
        {candidates.length > 0 && (
          <details>
            <summary className="cursor-pointer font-medium text-[#e7e6ec]">
              Other search results ({candidates.length})
            </summary>
            <p className="mt-2">These results were retrieved but are absent from the saved source list.</p>
            {candidates.map((item, index) => (
              <div key={index} className="mt-3 break-words border-l-2 border-[#383f57] pl-3">
                <strong>{item.title || webLink(item.url)?.hostname || "Search result"}</strong>
                <p>{item.snippet}</p>
              </div>
            ))}
          </details>
        )}
      </div>
    </DashboardPanel>
  );
}
