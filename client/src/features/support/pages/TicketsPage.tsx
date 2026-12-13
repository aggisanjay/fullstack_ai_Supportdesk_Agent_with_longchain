import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Bot,
  Check,
  CheckCircle,
  Copy,
  Cpu,
  ExternalLink,
  Globe,
  Inbox,
  Loader2,
  Mail,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  User,
} from "lucide-react";
import { DashboardPanel } from "@/components/ui/DashboardPanel";
import { EmptyState } from "@/components/ui/EmptyState";
import { SegmentedFilter } from "@/components/ui/SegmentedFilter";
import { StatusIndicator } from "@/components/ui/StatusIndicator";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import StepTrace from "../components/StepTrace";
import { ESCALATION_FLOOR, SAMPLE_PRESETS } from "../constants";
import { useSupport } from "../supportCtx";
import type { ProviderId } from "../types";

type TicketStatusFilter = "all" | "open" | "pending" | "resolved" | "escalated";

export default function TicketsPage() {
  const {
    actionLoading,
    activeTicket,
    apiError,
    copiedResponse,
    filteredTickets,
    handleCopyResponse,
    handleCreateTicket,
    handleRegenerateDraft,
    isLiveGenerating,
    liveElapsedMs,
    newTicketForm,
    newTicketProvider,
    setNewTicketForm,
    setNewTicketProvider,
    setSelectedTicketId,
    setTicketFilter,
    setTicketSearch,
    ticketFilter,
    ticketSearch,
    tickets,
    ticketsLoading,
    updateTicketStatus,
    user,
  } = useSupport();

  const [composerOpen, setComposerOpen] = useState(false);

  const statusCounts = useMemo(() => {
    const counts: Record<TicketStatusFilter, number> = {
      all: tickets.length,
      open: 0,
      pending: 0,
      resolved: 0,
      escalated: 0,
    };
    for (const t of tickets) {
      if (t.status in counts) counts[t.status] += 1;
    }
    return counts;
  }, [tickets]);

  const filterOptions = useMemo(
    () => [
      { value: "all" as const, label: "All", count: statusCounts.all },
      { value: "open" as const, label: "Open", count: statusCounts.open },
      { value: "pending" as const, label: "Pending", count: statusCounts.pending },
      { value: "escalated" as const, label: "Escalated", count: statusCounts.escalated },
      { value: "resolved" as const, label: "Resolved", count: statusCounts.resolved },
    ],
    [statusCounts],
  );

  const canUpdateStatus = (user as { role?: string } | null)?.role !== "customer";
  const latestAiMessage = activeTicket
    ? [...activeTicket.messages].reverse().find((m) => m.sender === "ai")
    : undefined;

  return (
    <div className="flex-1 overflow-y-auto bg-[#07080d] p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Top bar */}
        <div className="corbel-enter flex flex-col justify-between gap-4 border-b border-[#242838] pb-5 sm:flex-row sm:items-end">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#767c92]">
              Support desk · queue
            </div>
            <h1 className="mt-1 text-2xl font-light tracking-tight text-[#f4f1ea] sm:text-3xl">
              Ticket workspace
            </h1>
            <p className="mt-1 text-xs text-[#a3a8bb]">
              Inspect AI triage, knowledge grounding, execution traces, and customer conversation history.
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={() => setComposerOpen((v) => !v)}
            className="cursor-pointer self-start rounded-xl bg-[#FF6B0A] text-xs font-bold text-[#05060a] hover:bg-[#E85B00] sm:self-auto"
          >
            <Plus className="h-3.5 w-3.5" />
            {composerOpen ? "Hide Ticket Sender" : "Inbound Ticket Sender"}
          </Button>
        </div>

        {apiError && (
          <div
            role="alert"
            className="rounded-xl border border-[#FF8A7E]/30 bg-[#FF8A7E]/10 px-4 py-2.5 text-xs text-[#FF8A7E]"
          >
            {apiError}
          </div>
        )}

        {/* Collapsible Inbound Ticket Sender */}
        {composerOpen && (
          <DashboardPanel
            title="Inbound Ticket Sender"
            subtitle="Simulate customer inquiries with real-time LangGraph agent triage"
            action={
              <Badge variant="neutral" className="bg-[#151826] text-[10px] text-[#f4f1ea]">
                AI Auto-Triage
              </Badge>
            }
          >
            <div className="space-y-4">
              <div className="space-y-1.5">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-[#767c92]">
                  Quick test scenarios
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {SAMPLE_PRESETS.map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() =>
                        setNewTicketForm({
                          title: preset.title,
                          customerName: preset.customerName,
                          customerEmail: preset.customerEmail,
                          text: preset.text,
                        })
                      }
                      className="cursor-pointer rounded-lg border border-[#242838] bg-[#07080d] px-2.5 py-1 text-left text-[11px] font-medium text-[#f4f1ea] transition hover:border-[#FF6B0A]/40 hover:bg-[#FF6B0A]/10 hover:text-[#FFB066]"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <form onSubmit={handleCreateTicket} className="grid gap-3 md:grid-cols-12">
                <div className="md:col-span-3">
                  <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#a3a8bb]">
                    Customer Name
                  </label>
                  <input
                    type="text"
                    value={newTicketForm.customerName}
                    onChange={(e) => setNewTicketForm({ ...newTicketForm, customerName: e.target.value })}
                    placeholder="e.g. Alice Chen"
                    className="saas-input w-full rounded-xl px-3 py-2 text-xs"
                  />
                </div>
                <div className="md:col-span-3">
                  <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#a3a8bb]">
                    Customer Email
                  </label>
                  <input
                    type="email"
                    value={newTicketForm.customerEmail}
                    onChange={(e) => setNewTicketForm({ ...newTicketForm, customerEmail: e.target.value })}
                    placeholder="alice@company.io"
                    className="saas-input w-full rounded-xl px-3 py-2 text-xs"
                  />
                </div>
                <div className="md:col-span-6">
                  <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#a3a8bb]">
                    Subject / Title
                  </label>
                  <input
                    type="text"
                    value={newTicketForm.title}
                    onChange={(e) => setNewTicketForm({ ...newTicketForm, title: e.target.value })}
                    placeholder="e.g. OAuth callback redirect_uri mismatch"
                    className="saas-input w-full rounded-xl px-3 py-2 text-xs"
                  />
                </div>

                <div className="md:col-span-8">
                  <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#a3a8bb]">
                    Inbound Message <span className="text-[#FF8A7E]">*</span>
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={newTicketForm.text}
                    onChange={(e) => setNewTicketForm({ ...newTicketForm, text: e.target.value })}
                    placeholder="Paste or describe the customer issue or error log..."
                    className="saas-input w-full resize-none rounded-xl px-3 py-2 text-xs leading-relaxed"
                  />
                </div>

                <div className="flex flex-col justify-end gap-2.5 md:col-span-4">
                  <div>
                    <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#767c92]">
                      Model Engine
                    </label>
                    <select
                      value={newTicketProvider}
                      onChange={(e) => setNewTicketProvider(e.target.value as ProviderId)}
                      className="custom-select saas-input w-full cursor-pointer rounded-xl px-3 py-2 text-xs font-medium"
                    >
                      <option value="gemini">Gemini 2.5 Flash</option>
                      <option value="groq">Qwen 3.8B (Groq)</option>
                      <option value="openai">GPT-4o mini</option>
                    </select>
                  </div>
                  <Button
                    type="submit"
                    disabled={actionLoading || isLiveGenerating || !newTicketForm.text.trim()}
                    className="w-full cursor-pointer rounded-xl bg-[#FF6B0A] py-2 text-xs font-bold text-[#05060a] hover:bg-[#E85B00]"
                  >
                    {isLiveGenerating || actionLoading ? (
                      <span className="flex items-center gap-1.5">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Orchestrating...
                      </span>
                    ) : (
                      <span className="flex items-center gap-1.5">
                        <Send className="h-3.5 w-3.5" />
                        Send & Run Agent
                      </span>
                    )}
                  </Button>
                </div>
              </form>
            </div>
          </DashboardPanel>
        )}

        {/* Filter & Search Bar */}
        <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
          <SegmentedFilter
            options={filterOptions}
            value={(ticketFilter as TicketStatusFilter) || "all"}
            onChange={(val) => setTicketFilter(val)}
            ariaLabel="Filter tickets by status"
          />
          <div className="relative w-full lg:w-80">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#767c92]" />
            <input
              type="text"
              value={ticketSearch}
              onChange={(e) => setTicketSearch(e.target.value)}
              placeholder="Search by ID, title, or customer..."
              className="saas-input w-full rounded-xl py-2 pl-9 pr-3 text-xs placeholder:text-[#767c92]"
            />
          </div>
        </div>

        {/* Main Split Layout: Ticket Queue (5 cols) + Selected Ticket Detail (7 cols) */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Ticket Queue */}
          <DashboardPanel
            title="Ticket queue"
            subtitle={`${filteredTickets.length} of ${tickets.length} tickets shown`}
            className="lg:col-span-5"
          >
            {ticketsLoading ? (
              <div className="space-y-2.5">
                <Skeleton className="h-20 w-full rounded-xl bg-[#151826]" />
                <Skeleton className="h-20 w-full rounded-xl bg-[#151826]" />
                <Skeleton className="h-20 w-full rounded-xl bg-[#151826]" />
              </div>
            ) : filteredTickets.length === 0 ? (
              <EmptyState
                icon={Inbox}
                title={tickets.length === 0 ? "No tickets yet" : "No matching tickets"}
                description={
                  tickets.length === 0
                    ? "Open the Inbound Ticket Sender above to submit your first ticket."
                    : "Adjust your search query or status filter."
                }
              />
            ) : (
              <div className="max-h-[680px] space-y-2.5 overflow-y-auto pr-1">
                {filteredTickets.map((t) => {
                  const isSelected = activeTicket?.id === t.id;
                  const confPct = Math.round((t.confidenceScore || 0) * 100);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setSelectedTicketId(t.id)}
                      className={`w-full cursor-pointer rounded-xl border p-3.5 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B0A] ${
                        isSelected
                          ? "border-[#FF6B0A] bg-[#FF6B0A]/10 shadow-xs"
                          : "border-[#242838] bg-[#0b0d14] hover:border-[#323852] hover:bg-[#151826]/60"
                      }`}
                    >
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] font-bold text-[#767c92]">
                          #{t.id.slice(0, 10)}
                        </span>
                        <span className="font-mono text-[10px] text-[#767c92]">
                          {new Date(t.createdAt).toLocaleString([], {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>

                      <h3 className="line-clamp-1 text-xs font-bold text-[#f4f1ea]">
                        {t.title}
                      </h3>

                      <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-[#a3a8bb]">
                        <span className="truncate">{t.customerName}</span>
                        <span className="shrink-0 font-mono text-[10px] text-[#767c92]">
                          {t.intentCategory || "general"}
                        </span>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StatusIndicator tone={t.status} />
                          <StatusIndicator tone={t.sentiment} />
                        </div>
                        <span
                          className={`font-mono text-[10px] font-bold tabular-nums ${
                            confPct >= ESCALATION_FLOOR * 100 ? "text-[#5BE3A8]" : "text-[#FFB066]"
                          }`}
                        >
                          {confPct}% conf
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </DashboardPanel>

          {/* Selected Ticket Details */}
          <div className="space-y-6 lg:col-span-7">
            {activeTicket ? (
              <>
                {/* Ticket Header & Supported Status Actions */}
                <DashboardPanel
                  title={activeTicket.title}
                  subtitle={`#${activeTicket.id} · Created ${new Date(activeTicket.createdAt).toLocaleString()}`}
                  action={
                    <div className="flex flex-wrap items-center gap-1.5">
                      <StatusIndicator tone={activeTicket.status} />
                      <StatusIndicator tone={activeTicket.sentiment} />
                    </div>
                  }
                >
                  <div className="space-y-4">
                    <div className="grid gap-3 sm:grid-cols-3">
                      <div className="rounded-xl border border-[#242838] bg-[#07080d] p-3">
                        <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#767c92]">
                          <User className="h-3 w-3 text-[#FF6B0A]" /> Customer
                        </div>
                        <div className="mt-1 truncate text-xs font-semibold text-[#f4f1ea]">
                          {activeTicket.customerName}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1 truncate font-mono text-[10px] text-[#767c92]">
                          <Mail className="h-2.5 w-2.5 shrink-0" />
                          <span className="truncate">{activeTicket.customerEmail}</span>
                        </div>
                      </div>

                      <div className="rounded-xl border border-[#242838] bg-[#07080d] p-3">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-[#767c92]">
                          Intent Category
                        </div>
                        <div className="mt-1 text-xs font-semibold text-[#f4f1ea]">
                          {activeTicket.intentCategory || "general"}
                        </div>
                        {activeTicket.intentSummary && (
                          <div className="mt-0.5 line-clamp-2 text-[10px] text-[#a3a8bb]">
                            {activeTicket.intentSummary}
                          </div>
                        )}
                      </div>

                      <div className="rounded-xl border border-[#242838] bg-[#07080d] p-3">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-[#767c92]">
                          AI Confidence
                        </div>
                        <div className="mt-1 font-mono text-base font-bold tabular-nums text-[#FF6B0A]">
                          {Math.round((activeTicket.confidenceScore ?? 0) * 100)}%
                        </div>
                        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#151826]">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${Math.round((activeTicket.confidenceScore ?? 0) * 100)}%`,
                              background:
                                (activeTicket.confidenceScore ?? 0) >= ESCALATION_FLOOR
                                  ? "#5BE3A8"
                                  : "#FF6B0A",
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    {canUpdateStatus && (
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#242838] pt-3">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-[#767c92]">
                          Status actions
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                          {activeTicket.status !== "resolved" && (
                            <Button
                              type="button"
                              size="sm"
                              disabled={actionLoading}
                              onClick={() => updateTicketStatus(activeTicket.id, "resolved")}
                              className="cursor-pointer rounded-xl bg-[#5BE3A8]/15 text-xs font-semibold text-[#5BE3A8] border border-[#5BE3A8]/30 hover:bg-[#5BE3A8]/25"
                            >
                              <CheckCircle className="h-3.5 w-3.5" /> Mark Resolved
                            </Button>
                          )}
                          {activeTicket.status !== "escalated" && (
                            <Button
                              type="button"
                              size="sm"
                              disabled={actionLoading}
                              onClick={() => updateTicketStatus(activeTicket.id, "escalated")}
                              className="cursor-pointer rounded-xl bg-[#FF8A7E]/15 text-xs font-semibold text-[#FF8A7E] border border-[#FF8A7E]/30 hover:bg-[#FF8A7E]/25"
                            >
                              <AlertTriangle className="h-3.5 w-3.5" /> Escalate
                            </Button>
                          )}
                          {activeTicket.status !== "open" && (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={actionLoading}
                              onClick={() => updateTicketStatus(activeTicket.id, "open")}
                              className="cursor-pointer rounded-xl border-[#242838] bg-[#07080d] text-xs font-semibold text-[#f4f1ea] hover:bg-[#151826]"
                            >
                              Reopen
                            </Button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </DashboardPanel>

                {/* Escalation Info (when present) */}
                {activeTicket.escalation && (
                  <DashboardPanel
                    title="Escalation handoff"
                    subtitle="Confidence fell below threshold; human review recommended"
                    action={<StatusIndicator tone="escalated" label="Tier-2 Escalation" />}
                  >
                    <div className="space-y-3 text-xs">
                      {activeTicket.escalation.recommendedResponse && (
                        <div className="rounded-xl border border-[#FF8A7E]/25 bg-[#FF8A7E]/5 p-3 text-[#f4f1ea] leading-relaxed">
                          <div className="mb-1 font-mono text-[10px] uppercase tracking-wider text-[#FF8A7E]">
                            Recommended Guidance
                          </div>
                          {activeTicket.escalation.recommendedResponse}
                        </div>
                      )}
                      {activeTicket.escalation.suggestedActions?.length > 0 && (
                        <ul className="space-y-1.5">
                          {activeTicket.escalation.suggestedActions.map((act: string, i: number) => (
                            <li
                              key={i}
                              className="flex items-start gap-2 rounded-lg border border-[#242838] bg-[#07080d] px-3 py-2 text-[#a3a8bb]"
                            >
                              <span className="mt-0.5 font-mono text-[10px] text-[#FFB066]">
                                0{i + 1}
                              </span>
                              <span>{act}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </DashboardPanel>
                )}

                {/* Conversation History */}
                <DashboardPanel
                  title="Conversation history"
                  subtitle={`${activeTicket.messages.length} message${activeTicket.messages.length === 1 ? "" : "s"}`}
                  action={<MessageSquare className="h-4 w-4 text-[#FF6B0A]" />}
                >
                  {activeTicket.messages.length === 0 ? (
                    <p className="text-xs text-[#767c92]">No messages recorded for this ticket.</p>
                  ) : (
                    <div className="space-y-3">
                      {activeTicket.messages.map((m) => {
                        const isCustomer = m.sender === "customer";
                        const isAi = m.sender === "ai";
                        return (
                          <div
                            key={m.id}
                            className={`rounded-xl border p-3.5 text-xs ${
                              isAi
                                ? "border-[#FF6B0A]/30 bg-[#FF6B0A]/5"
                                : isCustomer
                                  ? "border-[#242838] bg-[#07080d]"
                                  : "border-[#5AD1FF]/30 bg-[#5AD1FF]/5"
                            }`}
                          >
                            <div className="mb-1.5 flex items-center justify-between">
                              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#FFB066]">
                                {isCustomer ? activeTicket.customerName : isAi ? "AI Draft" : "Support Agent"}
                              </span>
                              <span className="font-mono text-[10px] text-[#767c92]">
                                {new Date(m.createdAt).toLocaleString()}
                              </span>
                            </div>
                            <p className="whitespace-pre-wrap leading-relaxed text-[#f4f1ea]">{m.text}</p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </DashboardPanel>

                {/* Generated AI Response & Telemetry Strip */}
                <DashboardPanel
                  title="Generated response"
                  subtitle={`Model: ${activeTicket.telemetry?.model || "configured engine"}`}
                  action={
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => handleCopyResponse(latestAiMessage?.text || "")}
                        className="cursor-pointer rounded-xl border border-[#242838] bg-[#07080d] text-xs font-bold text-[#f4f1ea] hover:bg-[#151826]"
                      >
                        {copiedResponse ? (
                          <span className="flex items-center gap-1.5 text-[#5BE3A8]">
                            <Check className="h-3.5 w-3.5" />
                            Copied!
                          </span>
                        ) : (
                          <span className="flex items-center gap-1.5">
                            <Copy className="h-3.5 w-3.5" />
                            Copy Response
                          </span>
                        )}
                      </Button>

                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        disabled={actionLoading || isLiveGenerating}
                        onClick={handleRegenerateDraft}
                        className="cursor-pointer rounded-xl border border-[#242838] bg-[#07080d] text-xs font-bold text-[#f4f1ea] hover:bg-[#151826]"
                      >
                        <RefreshCw className={`mr-1 h-3.5 w-3.5 ${isLiveGenerating ? "animate-spin" : ""}`} />
                        Regenerate
                      </Button>
                    </div>
                  }
                >
                  <div className="space-y-4">
                    <div className="rounded-xl border border-[#242838] bg-[#07080d] p-4 text-xs leading-relaxed whitespace-pre-wrap text-[#f4f1ea]">
                      {latestAiMessage?.text || "No generated response recorded for this ticket."}
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                      <div className="rounded-xl border border-[#242838] bg-[#07080d] p-2.5">
                        <span className="mb-0.5 block text-[10px] font-bold uppercase text-[#767c92]">
                          Total Latency
                        </span>
                        <span className="font-mono text-xs font-bold tabular-nums text-[#f4f1ea]">
                          {activeTicket.telemetry?.latencies?.totalMs !== undefined
                            ? `${Math.round(activeTicket.telemetry.latencies.totalMs)} ms`
                            : isLiveGenerating
                              ? `${liveElapsedMs} ms`
                              : "n/a"}
                        </span>
                      </div>

                      <div className="rounded-xl border border-[#242838] bg-[#07080d] p-2.5">
                        <span className="mb-0.5 block text-[10px] font-bold uppercase text-[#767c92]">
                          Est. Cost (USD)
                        </span>
                        <span className="font-mono text-xs font-bold tabular-nums text-[#5BE3A8]">
                          {activeTicket.telemetry?.formattedCost || "n/a"}
                        </span>
                      </div>

                      <div className="rounded-xl border border-[#242838] bg-[#07080d] p-2.5">
                        <span className="mb-0.5 block text-[10px] font-bold uppercase text-[#767c92]">
                          Tokens (In / Out)
                        </span>
                        <span className="font-mono text-xs font-bold tabular-nums text-[#f4f1ea]">
                          {activeTicket.telemetry
                            ? `${activeTicket.telemetry.promptTokens} / ${activeTicket.telemetry.completionTokens}`
                            : "n/a"}
                        </span>
                      </div>

                      <div className="rounded-xl border border-[#242838] bg-[#07080d] p-2.5">
                        <span className="mb-0.5 block text-[10px] font-bold uppercase text-[#767c92]">
                          Confidence
                        </span>
                        <span className="font-mono text-xs font-bold tabular-nums text-[#FF6B0A]">
                          {Math.round((activeTicket.confidenceScore ?? 0) * 100)}%
                        </span>
                      </div>
                    </div>
                  </div>
                </DashboardPanel>

                {/* Knowledge & Web Search Grounding */}
                <DashboardPanel
                  title="Knowledge & web grounding"
                  subtitle="Internal runbooks and live Tavily web search sources"
                  action={
                    activeTicket.searchResults && activeTicket.searchResults.length > 0 ? (
                      <StatusIndicator
                        tone="success"
                        label={`${activeTicket.searchResults.length} Web Sources`}
                      />
                    ) : (
                      <StatusIndicator tone="info" label="Runbook Grounded" />
                    )
                  }
                >
                  <div className="space-y-3">
                    {activeTicket.searchQuery && (
                      <div className="flex items-start gap-2 rounded-xl border border-[#242838] bg-[#07080d] p-3 text-xs">
                        <Search className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FF6B0A]" />
                        <div>
                          <span className="font-bold text-[#f4f1ea]">Search Query: </span>
                          <span className="font-mono text-[#a3a8bb]">"{activeTicket.searchQuery}"</span>
                        </div>
                      </div>
                    )}

                    {activeTicket.sources && activeTicket.sources.length > 0 && (
                      <div className="rounded-xl border border-[#242838] bg-[#07080d] p-3">
                        <div className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#5BE3A8]">
                          <Bot className="h-3.5 w-3.5" /> Cited Knowledge Sources
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {activeTicket.sources.map((src, idx) => (
                            <span
                              key={idx}
                              className="rounded-lg border border-[#242838] bg-[#151826] px-2.5 py-1 font-mono text-[10px] text-[#f4f1ea]"
                            >
                              {src}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {activeTicket.searchResults && activeTicket.searchResults.length > 0 ? (
                      <div className="space-y-2.5">
                        {activeTicket.searchResults.map((res, i) => (
                          <div
                            key={i}
                            className="space-y-1.5 rounded-xl border border-[#242838] bg-[#0b0d14] p-3.5 transition hover:border-[#323852]"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <a
                                href={res.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-1.5 line-clamp-1 text-xs font-bold text-[#FF6B0A] hover:underline"
                              >
                                {res.title}
                                <ExternalLink className="h-3 w-3 shrink-0" />
                              </a>
                              <span className="shrink-0 rounded bg-[#151826] px-2 py-0.5 font-mono text-[10px] text-[#767c92]">
                                {(() => {
                                  try {
                                    return new URL(res.url).hostname;
                                  } catch {
                                    return "web";
                                  }
                                })()}
                              </span>
                            </div>
                            <p className="line-clamp-3 text-[11px] leading-relaxed text-[#a3a8bb]">
                              {res.snippet}
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="rounded-xl border border-[#242838] bg-[#07080d] p-4 text-xs text-[#a3a8bb]">
                        <div className="mb-1 flex items-center gap-2 font-semibold text-[#5BE3A8]">
                          <Globe className="h-3.5 w-3.5" />
                          External web search bypassed
                        </div>
                        Internal knowledge runbooks provided sufficient context for this ticket.
                      </div>
                    )}
                  </div>
                </DashboardPanel>

                {/* Agent Orchestrator Trace */}
                <DashboardPanel
                  title="Agent orchestrator trace"
                  subtitle="Multi-agent pipeline execution & per-stage latency"
                  action={
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#242838] bg-[#151826] px-2.5 py-1 font-mono text-[10px] font-bold text-[#f4f1ea]">
                      <Cpu className="h-3 w-3 text-[#FF6B0A]" />
                      {isLiveGenerating
                        ? `${liveElapsedMs} ms running...`
                        : activeTicket.telemetry?.latencies?.totalMs !== undefined
                          ? `${Math.round(activeTicket.telemetry.latencies.totalMs)} ms total`
                          : "Completed"}
                    </span>
                  }
                >
                  <StepTrace ticket={activeTicket} />
                </DashboardPanel>
              </>
            ) : (
              <EmptyState
                icon={Sparkles}
                title="No ticket selected"
                description="Select a ticket from the queue on the left or open the Inbound Ticket Sender to run a new ticket through the AI pipeline."
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
