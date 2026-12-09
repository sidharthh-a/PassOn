import type { ComponentType, SVGProps } from "react";
import { BusIcon, EventIcon, FilmIcon, TrainIcon } from "./icons";
import type { Category } from "@/lib/types";

const MAP: Record<Category, ComponentType<SVGProps<SVGSVGElement>>> = {
  train: TrainIcon,
  bus: BusIcon,
  movie: FilmIcon,
  event: EventIcon,
};

/** Thin-line icon for a category, in place of the old emoji. */
export function CategoryIcon({ category, className }: { category: Category; className?: string }) {
  const Icon = MAP[category];
  return <Icon className={className} aria-hidden />;
}
