"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpDown,
  Check,
  CheckCircle2,
  FileText,
  Filter,
  Layers,
  Play,
  Plus,
  Search,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { getYouTubeThumbnail } from "@/lib/youtube";

export interface LibraryMaterialDTO {
  id: string;
  type: "MATERI" | "VIDEO";
  title: string;
  authorName: string;
  tags: string[];
  youtubeVideoId: string | null;
  createdAtIso: string;
  href: string;
  isCompleted?: boolean;
}

export function ResourceLibraryClient({
  items,
  canCreate,
}: {
  items: LibraryMaterialDTO[];
  canCreate: boolean;
}) {
  const [tab, setTab] = useState<"MATERI" | "VIDEO">("MATERI");
  const [search, setSearch] = useState("");
  const [tagFilter, setTagFilter] = useState<string>("ALL");
  const [groupBy, setGroupBy] = useState<"none" | "tag" | "author">("none");
  const [sortBy, setSortBy] = useState<"newest" | "title">("newest");

  const allTags = useMemo(() => {
    const set = new Set<string>();
    for (const item of items) {
      if (item.type === tab) {
        item.tags.forEach((t) => set.add(t));
      }
    }
    return Array.from(set).sort();
  }, [items, tab]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items
      .filter((item) => {
        if (item.type !== tab) return false;
        if (tagFilter !== "ALL" && !item.tags.includes(tagFilter)) return false;
        if (!q) return true;
        return (
          item.title.toLowerCase().includes(q) ||
          item.authorName.toLowerCase().includes(q) ||
          item.tags.some((t) => t.toLowerCase().includes(q))
        );
      })
      .sort((a, b) =>
        sortBy === "title"
          ? a.title.localeCompare(b.title)
          : new Date(b.createdAtIso).getTime() -
            new Date(a.createdAtIso).getTime()
      );
  }, [items, tab, tagFilter, search, sortBy]);

  const grouped = useMemo(() => {
    if (groupBy === "none") {
      return [["", filtered] as const];
    }
    const map = new Map<string, LibraryMaterialDTO[]>();
    for (const item of filtered) {
      const key =
        groupBy === "author"
          ? item.authorName
          : item.tags[0]
            ? `#${item.tags[0]}`
            : "Tanpa Tag";
      const list = map.get(key) ?? [];
      list.push(item);
      map.set(key, list);
    }
    return Array.from(map.entries());
  }, [filtered, groupBy]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[24px] sm:text-[28px] font-bold tracking-[-0.025em] leading-tight">
          Resource Library
        </h1>

        {canCreate && (
          <Link
            href="/library/new"
            className={buttonVariants({ variant: "primary", size: "md" })}
          >
            <Plus className="h-4 w-4" strokeWidth={1.6} />
            Tambah Resource
          </Link>
        )}
      </div>

      {/* Tabs + Clean Responsive Toolbar (Filter · Group · Sort · Search) */}
      <div className="space-y-3">
        <div
          role="tablist"
          aria-label="Jenis resource"
          className="flex items-center gap-1 border-b border-border overflow-x-auto no-scrollbar"
        >
          {[
            {
              id: "MATERI",
              label: `Materi (${items.filter((i) => i.type === "MATERI").length})`,
            },
            {
              id: "VIDEO",
              label: `Video (${items.filter((i) => i.type === "VIDEO").length})`,
            },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => {
                setTab(t.id as "MATERI" | "VIDEO");
                setTagFilter("ALL");
              }}
              className={cn(
                "px-3 py-2 text-[13.5px] border-b-2 -mb-px transition-colors whitespace-nowrap cursor-pointer",
                tab === t.id
                  ? "border-foreground font-medium text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-2">
          <div className="relative flex items-center col-span-3 sm:w-[210px] sm:order-last sm:ml-auto">
            <Search
              className="h-3.5 w-3.5 text-subtle-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={1.6}
            />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari judul atau tag..."
              aria-label="Cari resource"
              className="h-9 sm:h-8 pl-7 pr-2.5 w-full text-[12.5px]"
            />
          </div>

          <div className="flex items-center gap-1.5 min-w-0 sm:w-[140px]">
            <Filter className="h-3.5 w-3.5 text-subtle-foreground shrink-0 hidden sm:block" strokeWidth={1.6} />
            <Select
              value={tagFilter}
              onChange={(e) => setTagFilter(e.target.value)}
              className="h-9 sm:h-8 text-[12px] py-0"
              aria-label="Filter tag"
            >
              <option value="ALL">Semua Tag</option>
              {allTags.map((tag) => (
                <option key={tag} value={tag}>
                  #{tag}
                </option>
              ))}
            </Select>
          </div>

          <div className="flex items-center gap-1.5 min-w-0 sm:w-[148px]">
            <Layers className="h-3.5 w-3.5 text-subtle-foreground shrink-0 hidden sm:block" strokeWidth={1.6} />
            <Select
              value={groupBy}
              onChange={(e) => setGroupBy(e.target.value as typeof groupBy)}
              className="h-9 sm:h-8 text-[12px] py-0"
              aria-label="Group resource"
            >
              <option value="none">Tanpa Group</option>
              <option value="tag">Group: Tag</option>
              <option value="author">Group: Penulis</option>
            </Select>
          </div>

          <div className="flex items-center gap-1.5 min-w-0 sm:w-[132px]">
            <ArrowUpDown className="h-3.5 w-3.5 text-subtle-foreground shrink-0 hidden sm:block" strokeWidth={1.6} />
            <Select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="h-9 sm:h-8 text-[12px] py-0"
              aria-label="Urutkan resource"
            >
              <option value="newest">Terbaru</option>
              <option value="title">Judul (A–Z)</option>
            </Select>
          </div>
        </div>
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <p className="text-[13.5px] text-muted-foreground py-8 text-center border-y border-border">
          Tidak ada resource yang cocok.
        </p>
      ) : (
        <div className="space-y-6">
          {grouped.map(([groupName, groupItems]) => (
            <section key={groupName || "all"} className="space-y-2.5">
              {groupName && (
                <div className="flex items-center gap-2">
                  <Badge tone="gray">{groupName}</Badge>
                  <span className="text-[12px] text-subtle-foreground">
                    {groupItems.length}
                  </span>
                </div>
              )}

              {tab === "MATERI" ? (
                <div className="divide-y divide-border border-y border-border">
                  {groupItems.map((item) => (
                    <Link
                      key={item.id}
                      href={item.href}
                      className={cn(
                        "flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-4 py-3.5 px-2 -mx-2 rounded-[var(--radius-sm)] hover:bg-secondary/60 transition-colors",
                        item.isCompleted &&
                          "border-l-2 border-l-[var(--badge-green-fg)] pl-3"
                      )}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        {item.isCompleted ? (
                          <CheckCircle2
                            className="h-4 w-4 text-[var(--badge-green-fg)] mt-0.5 shrink-0"
                            strokeWidth={2}
                          />
                        ) : (
                          <FileText
                            className="h-4 w-4 text-subtle-foreground mt-0.5 shrink-0"
                            strokeWidth={1.6}
                          />
                        )}
                        <div className="min-w-0">
                          <p className="text-[14px] font-medium text-foreground sm:truncate leading-snug">
                            {item.title}
                          </p>
                          <p className="text-[12px] text-subtle-foreground mt-0.5">
                            {item.authorName}
                            {item.isCompleted && (
                              <span className="text-[var(--badge-green-fg)]">
                                {" "}
                                · Sudah dibaca
                              </span>
                            )}
                          </p>
                        </div>
                      </div>
                      {item.tags.length > 0 && (
                        <div className="flex items-center gap-1.5 flex-wrap pl-7 sm:pl-0 sm:shrink-0">
                          {item.tags.map((t) => (
                            <Badge key={t} tone="gray">
                              #{t}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {groupItems.map((item) => (
                    <Link
                      key={item.id}
                      href={item.href}
                      className="group rounded-[var(--radius)] border border-border overflow-hidden bg-background hover:border-foreground/20 transition-colors"
                    >
                      <div className="relative aspect-video bg-secondary overflow-hidden">
                        {item.youtubeVideoId && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={getYouTubeThumbnail(item.youtubeVideoId)}
                            alt={item.title}
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover"
                          />
                        )}
                        <div className="absolute inset-0 bg-foreground/15 flex items-center justify-center group-hover:bg-foreground/25 transition-colors">
                          <span className="h-9 w-9 rounded-full bg-background/95 text-foreground flex items-center justify-center shadow-sm">
                            <Play className="h-4 w-4 fill-current ml-0.5" />
                          </span>
                        </div>
                        {item.isCompleted && (
                          <>
                            <span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-[var(--radius-sm)] bg-[var(--badge-green-bg)] text-[var(--badge-green-fg)] border border-[var(--badge-green-border)] px-1.5 py-0.5 text-[11px] font-medium">
                              <Check className="h-3 w-3" strokeWidth={2.2} />
                              Ditonton
                            </span>
                            <div className="absolute bottom-0 inset-x-0 h-1 bg-[var(--badge-green-fg)]" />
                          </>
                        )}
                      </div>
                      <div className="p-3 space-y-1.5">
                        <p className="text-[13.5px] font-medium text-foreground line-clamp-2 leading-snug">
                          {item.title}
                        </p>
                        <p className="text-[12px] text-subtle-foreground">
                          {item.authorName}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
