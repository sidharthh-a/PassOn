"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { CATEGORIES, type Category } from "@/lib/types";
import { CATEGORY_META } from "@/lib/format";
import { SearchIcon } from "./icons";

/**
 * All filters live in the URL so results can be shared and the back button works.
 * Category tabs are plain links, which keeps them usable without JavaScript.
 */
export function BrowseFilters({
  category,
  q,
  date,
  sort,
  resultCount,
}: {
  category: Category | "all";
  q: string;
  date: string;
  sort: "soonest" | "newest" | "cheapest";
  resultCount: number;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [term, setTerm] = useState(q);
  const [isPending, startTransition] = useTransition();

  function update(changes: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (!value) params.delete(key);
      else params.set(key, value);
    }
    const query = params.toString();
    startTransition(() => router.push(query ? `/browse?${query}` : "/browse"));
  }

  const hasFilters = Boolean(q || date) || category !== "all";

  return (
    <div className="space-y-3">
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          update({ q: term.trim() || null });
        }}
        className="flex gap-2"
      >
        <label htmlFor="feed-search" className="sr-only">
          Search passes
        </label>
        <div className="relative flex-1">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <input
            id="feed-search"
            name="q"
            type="search"
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            placeholder="Search route, venue or show"
            className="input pl-10"
            autoComplete="off"
          />
        </div>
        <button type="submit" className="btn-primary shrink-0 px-4">
          Search
        </button>
      </form>

      <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Category">
        <a
          href="/browse"
          role="tab"
          aria-selected={category === "all"}
          className={`chip shrink-0 ${category === "all" ? "chip-active" : ""}`}
        >
          All
        </a>
        {CATEGORIES.map((item) => {
          const params = new URLSearchParams(searchParams.toString());
          params.set("category", item);
          return (
            <a
              key={item}
              href={`/browse${params.toString() ? `?${params.toString()}` : ""}`}
              role="tab"
              aria-selected={category === item}
              className={`chip shrink-0 ${category === item ? "chip-active" : ""}`}
            >
              <span aria-hidden>{CATEGORY_META[item].emoji}</span>
              {CATEGORY_META[item].label}
            </a>
          );
        })}
      </div>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap items-end gap-2">
          <div>
            <label htmlFor="feed-date" className="mb-1 block text-xs font-medium text-muted">
              Date
            </label>
            <input
              id="feed-date"
              type="date"
              defaultValue={date}
              onChange={(event) => update({ date: event.target.value || null })}
              className="input min-h-10 py-1.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="feed-sort" className="mb-1 block text-xs font-medium text-muted">
              Sort
            </label>
            <select
              id="feed-sort"
              value={sort}
              onChange={(event) => update({ sort: event.target.value })}
              className="input min-h-10 py-1.5 text-sm"
            >
              <option value="soonest">Soonest first</option>
              <option value="newest">Recently posted</option>
              <option value="cheapest">Lowest price</option>
            </select>
          </div>
          {hasFilters && (
            <a href="/browse" className="btn-ghost text-xs">
              Clear filters
            </a>
          )}
        </div>
        <p className="text-xs text-muted" aria-live="polite">
          {isPending ? "Updating…" : `${resultCount} listing${resultCount === 1 ? "" : "s"}`}
        </p>
      </div>
    </div>
  );
}
