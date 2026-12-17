"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { CATEGORIES, type Category } from "@/lib/types";
import { CATEGORY_META, formatCalendarDay } from "@/lib/format";
import { CategoryIcon } from "./category-icon";
import { CalendarIcon, ChevronDownIcon, SearchIcon } from "./icons";

type DayChip = { value: string; weekday: string; day: string };

/** YYYY-MM-DD in the browser's own time zone, for the native date picker. */
function localDateValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * All filters live in the URL so results can be shared and the back button works.
 * Search, From and To share one form and one submit. Category tabs and day chips
 * are links/buttons, so they stay usable without JavaScript.
 */
export function BrowseFilters({
  category,
  q,
  from,
  to,
  date,
  sort,
  resultCount,
  days,
  placeSuggestions,
}: {
  category: Category | "all";
  q: string;
  from: string;
  to: string;
  date: string;
  sort: "soonest" | "newest" | "cheapest";
  resultCount: number;
  days: DayChip[];
  placeSuggestions: string[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [term, setTerm] = useState(q);
  const [fromTerm, setFromTerm] = useState(from);
  const [toTerm, setToTerm] = useState(to);
  const [isPending, startTransition] = useTransition();
  // Chip highlight moves on tap; the URL and results follow when the server answers.
  const [pendingCategory, setPendingCategory] = useState<Category | "all" | null>(null);
  const [pendingDate, setPendingDate] = useState<string | null>(null);
  // Set after mount so the limits follow the user's own time zone, not the server's.
  const [pickerBounds, setPickerBounds] = useState({ min: "", max: "" });

  useEffect(() => {
    setPendingCategory(null);
    setPendingDate(null);
  }, [category, date]);

  useEffect(() => {
    const today = new Date();
    const max = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 120);
    setPickerBounds({ min: localDateValue(today), max: localDateValue(max) });
  }, []);

  const shownCategory = pendingCategory ?? category;
  const shownDate = pendingDate ?? date;
  // A date outside the seven day chips shows on the picker chip itself.
  const customDate = shownDate !== "" && !days.some((day) => day.value === shownDate);
  const pickerLabel = customDate ? formatCalendarDay(shownDate) || shownDate : "Pick a date";

  function update(changes: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (!value) params.delete(key);
      else params.set(key, value);
    }
    params.delete("page");
    const query = params.toString();
    // replace + no scroll: filters do not add history entries or jump to the top.
    startTransition(() => router.replace(query ? `/browse?${query}` : "/browse", { scroll: false }));
  }

  const hasFilters = Boolean(q || from || to || date) || category !== "all";

  return (
    <div className="space-y-4" aria-busy={isPending || undefined}>
      <form
        role="search"
        aria-label="Search and filter passes"
        onSubmit={(event) => {
          event.preventDefault();
          update({
            q: term.trim() || null,
            from: fromTerm.trim() || null,
            to: toTerm.trim() || null,
          });
        }}
        className="space-y-3"
      >
        <div className="flex items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <SearchIcon
              className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted"
              aria-hidden
            />
            <input
              id="feed-search"
              name="q"
              type="search"
              aria-label="Search passes"
              value={term}
              onChange={(event) => setTerm(event.target.value)}
              placeholder="Search passes"
              className="input pl-11"
              autoComplete="off"
              enterKeyHint="search"
            />
          </div>
          <button type="submit" className="btn-primary shrink-0 px-5">
            Search
          </button>
        </div>

        <div className="flex items-center gap-2">
          <input
            id="feed-from"
            name="from"
            type="text"
            aria-label="From"
            value={fromTerm}
            onChange={(event) => setFromTerm(event.target.value)}
            placeholder="From"
            list="browse-from-places"
            className="input min-w-0 flex-1"
            autoComplete="off"
          />
          <button
            type="button"
            onClick={() => {
              setFromTerm(toTerm);
              setToTerm(fromTerm);
            }}
            aria-label="Swap From and To"
            title="Swap From and To"
            className="icon-btn size-12 shrink-0"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="size-4" aria-hidden>
              <path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7" />
            </svg>
          </button>
          <input
            id="feed-to"
            name="to"
            type="text"
            aria-label="To"
            value={toTerm}
            onChange={(event) => setToTerm(event.target.value)}
            placeholder="To"
            list="browse-to-places"
            className="input min-w-0 flex-1"
            autoComplete="off"
          />
          <datalist id="browse-from-places">
            {placeSuggestions.map((place) => (
              <option key={place} value={place} />
            ))}
          </datalist>
          <datalist id="browse-to-places">
            {placeSuggestions.map((place) => (
              <option key={place} value={place} />
            ))}
          </datalist>
        </div>
      </form>

      <div className="relative -mx-5">
        <div className="chip-row" role="tablist" aria-label="Category">
          <Link
            href="/browse"
            role="tab"
            aria-selected={shownCategory === "all"}
            scroll={false}
            onClick={() => setPendingCategory("all")}
            className={`chip chip-tall px-5 ${shownCategory === "all" ? "chip-active" : ""}`}
          >
            All
          </Link>
          {CATEGORIES.map((item) => {
            const params = new URLSearchParams(searchParams.toString());
            params.set("category", item);
            params.delete("page");
            const selected = shownCategory === item;
            return (
              <Link
                key={item}
                href={`/browse${params.toString() ? `?${params.toString()}` : ""}`}
                role="tab"
                aria-selected={selected}
                scroll={false}
                onClick={() => setPendingCategory(item)}
                className={`chip chip-tall px-5 ${selected ? "chip-active" : ""}`}
              >
                <CategoryIcon category={item} className="size-4" />
                {CATEGORY_META[item].label}
              </Link>
            );
          })}
        </div>
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-paper to-transparent"
        />
      </div>

      <div className="relative -mx-5">
        <div className="chip-row" role="group" aria-label="Date">
          <button
            type="button"
            onClick={() => {
              setPendingDate("");
              update({ date: null });
            }}
            aria-pressed={shownDate === ""}
            className={`chip chip-tall px-5 ${shownDate === "" ? "chip-active" : ""}`}
          >
            Any day
          </button>
          {days.map((day) => {
            const selected = shownDate === day.value;
            return (
            <button
              key={day.value}
              type="button"
              onClick={() => {
                setPendingDate(date === day.value ? "" : day.value);
                update({ date: date === day.value ? null : day.value });
              }}
              aria-pressed={selected}
              className={`chip day-chip ${selected ? "chip-active" : ""}`}
            >
              <span className="day-chip-weekday">{day.weekday}</span>
              <span className="day-chip-day">{day.day}</span>
            </button>
          )})}
          <label
            className={`chip chip-tall relative min-w-[8.5rem] cursor-pointer overflow-hidden px-4 ${
              customDate ? "chip-active" : ""
            }`}
          >
            <CalendarIcon className="size-4" aria-hidden />
            <span>{pickerLabel}</span>
            <input
              type="date"
              aria-label={customDate ? `${pickerLabel}. Change date` : "Pick a date"}
              min={pickerBounds.min || undefined}
              max={pickerBounds.max || undefined}
              value=""
              onChange={(event) => {
                const value = event.target.value;
                if (!value) return;
                setPendingDate(value);
                update({ date: value });
              }}
              className="absolute inset-0 size-full cursor-pointer opacity-0"
            />
          </label>
        </div>
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-paper to-transparent"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="feed-sort" className="text-xs text-muted">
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
            <Link
              href="/browse"
              scroll={false}
              onClick={() => {
                setPendingCategory(null);
                setPendingDate("");
              }}
              className="inline-flex min-h-11 items-center px-1 text-xs text-muted underline decoration-line underline-offset-4 hover:text-ink"
            >
              Clear filters
            </Link>
          )}
        </div>
        <p className="ml-auto text-xs text-muted" aria-live="polite">
          {isPending ? "Updating…" : `${resultCount} listing${resultCount === 1 ? "" : "s"}`}
        </p>
      </div>
    </div>
  );
}
