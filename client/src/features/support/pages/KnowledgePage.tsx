import { useMemo } from "react";
import { BookOpen, Edit3, Plus, Search, Trash2 } from "lucide-react";
import { DashboardPanel } from "@/components/ui/DashboardPanel";
import { EmptyState } from "@/components/ui/EmptyState";
import { LoadingState } from "@/components/ui/LoadingState";
import { MetricCard } from "@/components/ui/MetricCard";
import { SegmentedFilter } from "@/components/ui/SegmentedFilter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useSupport } from "../supportCtx";

type KbCategoryFilter = "all" | "faq" | "documentation" | "internal" | "troubleshooting";

export default function KnowledgePage() {
  const {
    filteredKbArticles,
    kbArticles,
    kbFilter,
    kbLoading,
    kbSearch,
    openArticleModal,
    setDeleteConfirmId,
    setKbFilter,
    setKbSearch,
  } = useSupport();

  const counts = useMemo(() => {
    const c: Record<KbCategoryFilter, number> = {
      all: kbArticles.length,
      faq: 0,
      documentation: 0,
      internal: 0,
      troubleshooting: 0,
    };
    for (const a of kbArticles) {
      if (a.category in c) c[a.category] += 1;
    }
    return c;
  }, [kbArticles]);

  const filterOptions = useMemo(
    () => [
      { value: "all" as const, label: "All", count: counts.all },
      { value: "faq" as const, label: "FAQ", count: counts.faq },
      { value: "documentation" as const, label: "Documentation", count: counts.documentation },
      { value: "internal" as const, label: "Internal", count: counts.internal },
      { value: "troubleshooting" as const, label: "Troubleshooting", count: counts.troubleshooting },
    ],
    [counts],
  );

  return (
    <div className="mx-auto w-full max-w-6xl flex-1 space-y-6 overflow-y-auto p-4 sm:p-6 md:p-8">
      <div className="corbel-enter flex flex-col justify-between gap-4 border-b border-[#242838] pb-5 sm:flex-row sm:items-end">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#767c92]">
            Support desk · knowledge base
          </div>
          <h1 className="mt-1 text-2xl font-light tracking-tight text-[#f4f1ea] sm:text-3xl">
            Knowledge base workspace
          </h1>
          <p className="mt-1 text-xs text-[#a3a8bb]">
            Manage runbooks, documentation, FAQs, and troubleshooting guides used for vector grounding.
          </p>
        </div>

        <Button
          type="button"
          onClick={() => openArticleModal()}
          size="sm"
          className="cursor-pointer self-start rounded-xl bg-[#FF6B0A] text-xs font-bold text-[#05060a] hover:bg-[#E85B00] sm:self-auto"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Create New Article</span>
        </Button>
      </div>

      {/* Category Distribution Summary */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
        <MetricCard label="Total Articles" value={counts.all} tone="#FF6B0A" delayMs={0} />
        <MetricCard label="FAQ" value={counts.faq} tone="#5AD1FF" delayMs={40} />
        <MetricCard label="Documentation" value={counts.documentation} tone="#5BE3A8" delayMs={80} />
        <MetricCard label="Internal" value={counts.internal} tone="#FFB066" delayMs={120} />
        <MetricCard label="Troubleshooting" value={counts.troubleshooting} tone="#FF8A7E" delayMs={160} />
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <SegmentedFilter
          options={filterOptions}
          value={(kbFilter as KbCategoryFilter) || "all"}
          onChange={(val) => setKbFilter(val)}
          ariaLabel="Filter knowledge articles by category"
        />

        <div className="relative w-full lg:w-80">
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#767c92]" />
          <input
            type="text"
            value={kbSearch}
            onChange={(e) => setKbSearch(e.target.value)}
            placeholder="Search articles by title or keyword..."
            className="saas-input w-full rounded-xl py-2 pl-9 pr-4 text-xs text-[#f4f1ea] placeholder:text-[#767c92]"
          />
        </div>
      </div>

      {/* Articles Grid */}
      <DashboardPanel
        title="Indexed articles"
        subtitle={`${filteredKbArticles.length} matching article${filteredKbArticles.length === 1 ? "" : "s"}`}
      >
        {kbLoading ? (
          <LoadingState variant="skeleton" rows={3} label="Loading knowledge base..." />
        ) : filteredKbArticles.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No articles found"
            description={
              kbArticles.length === 0
                ? "Create your first runbook or FAQ article to enable pgvector grounding."
                : "Try adjusting your search query or category filter."
            }
            action={
              kbArticles.length === 0 ? (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => openArticleModal()}
                  className="cursor-pointer rounded-xl bg-[#FF6B0A] text-xs font-bold text-[#05060a] hover:bg-[#E85B00]"
                >
                  <Plus className="h-3.5 w-3.5" /> Create Article
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {filteredKbArticles.map((art) => (
              <article
                key={art.id}
                className="flex flex-col justify-between rounded-2xl border border-[#242838] bg-[#0b0d14] p-5 transition-colors hover:border-[#323852]"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="category" className="capitalize">
                          {art.category}
                        </Badge>
                        <span className="font-mono text-[10px] text-[#767c92]">
                          {art.id.slice(0, 10)}
                        </span>
                      </div>
                      <h3 className="mt-2 text-sm font-bold text-[#f4f1ea]">{art.title}</h3>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openArticleModal(art)}
                        className="cursor-pointer rounded-lg p-1.5 text-[#a3a8bb] transition hover:bg-[#151826] hover:text-[#f4f1ea] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B0A]"
                        title="Edit article"
                        aria-label={`Edit ${art.title}`}
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteConfirmId(art.id)}
                        className="cursor-pointer rounded-lg p-1.5 text-[#a3a8bb] transition hover:bg-[#FF8A7E]/10 hover:text-[#FF8A7E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B0A]"
                        title="Delete article"
                        aria-label={`Delete ${art.title}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <p className="line-clamp-4 whitespace-pre-wrap text-xs leading-relaxed text-[#a3a8bb]">
                    {art.content}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#242838] pt-3 font-mono text-[10px] text-[#767c92]">
                  <span>Indexed {new Date(art.createdAt).toLocaleDateString()}</span>
                  {art.updatedAt && (
                    <span>Updated {new Date(art.updatedAt).toLocaleDateString()}</span>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </DashboardPanel>
    </div>
  );
}
