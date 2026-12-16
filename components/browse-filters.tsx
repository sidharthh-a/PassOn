"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { CATEGORIES, type Category } from "@/lib/types";
import { CATEGORY_META } from "@/lib/format";
import { CategoryIcon } from "./category-icon";
import { ChevronDownIcon, SearchIcon } from "./icons";

type DayChip = { value: string; weekday: string; day: string };

/**
 * All filters live in the URL so results can be shared and the back button works.
 * Category tabs and day chips are plain links/buttons, so they stay usable without JavaScript.
 */
export function BrowseFilters({
  category,
  q,
  date,
  sort,
  resultCount,
  days,
}: {
  category: Category | "all";
  q: string;
  date: string;
  sort: "soonest" | "newest" | "cheapest";
  resultCount: number;
  days: DayChip[];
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
    <div className="space-y-4">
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
          <SearchIcon
            className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted"
            aria-hidden
          />
          <input
            id="feed-search"
            name="q"
            type="search"
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            placeholder="Search route, venue or show"
            className="input pl-11"
            autoComplete="off"
          />
        </div>
        <button type="submit" className="btn-primary min-h-12 shrink-0 px-5">
          Search
        </button>
      </form>

      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]" role="tablist" aria-label="Category">
        <Link
          href="/browse"
          role="tab"
          aria-selected={category === "all"}
          scroll={false}
          className={`chip shrink-0 ${category === "all" ? "chip-active" : ""}`}
        >
          All
        </Link>
        {CATEGORIES.map((item) => {
          const params = new URLSearchParams(searchParams.toString());
          params.set("category", item);
          return (
            <Link
              key={item}
              href={`/browse${params.toString() ? `?${params.toString()}` : ""}`}
              role="tab"
              aria-selected={category === item}
              scroll={false}
              className={`chip shrink-0 ${category === item ? "chip-active" : ""}`}
            >
              <CategoryIcon category={item} className="size-4" />
              {CATEGORY_META[item].label}
            </Link>
          );
        })}
      </div>

      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]" role="group" aria-label="Date">
        <button
          type="button"
          onClick={() => update({ date: null })}
          aria-pressed={!date}
          className={`chip shrink-0 ${!date ? "chip-active" : ""}`}
        >
          Any day
        </button>
        {days.map((day) => (
          <button
            key={day.value}
            type="button"
            onClick={() => update({ date: date === day.value ? null : day.value })}
            aria-pressed={date === day.value}
            className={`flex min-w-14 shrink-0 flex-col items-center gap-0.5 rounded-full border px-3 py-1.5 text-[11px] transition ${
              date === day.value
                ? "border-ink bg-solid text-solid-ink"
                : "border-line text-muted hover:text-ink"
            }`}
          >
            <span className="tracking-[0.08em]">{day.weekday}</span>
            <span className="text-sm font-medium tabular-nums">{day.day}</span>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <label htmlFor="feed-sort" className="sr-only">
            Sort
          </label>
          <div className="relative">
            <select
              id="feed-sort"
              value={sort}
              onChange={(event) => update({ sort: event.target.value })}
              className="h-11 appearance-none rounded-full border border-line bg-card pr-9 pl-4 text-xs text-ink focus:border-ink focus:outline-none"
            >
              <option value="soonest">Soonest first</option>
              <option value="newest">Recently posted</option>
              <option value="cheapest">Lowest price</option>
            </select>
            <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-3 size-3.5 -translate-y-1/2 text-muted" />
          </div>
          {hasFilters && (
            <Link href="/browse" className="inline-flex min-h-11 items-center text-xs text-muted underline decoration-line underline-offset-4 hover:text-ink">
              Clear filters
            </Link>
          )}
        </div>
        <p className="text-xs text-muted" aria-live="polite">
          {isPending ? "Updating…" : `${resultCount} listing${resultCount === 1 ? "" : "s"}`}
        </p>
      </div>
    </div>
  );
}
