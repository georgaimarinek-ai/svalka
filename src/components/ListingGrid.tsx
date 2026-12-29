import { ListingCard } from "@/components/ListingCard";
import type { ListingSummary } from "@/lib/listings/types";

/** Сколько карточек в ряд: рядом с боковой колонкой ленты места меньше. */
const columns = {
  full: "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6",
  sidebar:
    "grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5",
  four: "grid-cols-2 sm:grid-cols-3 xl:grid-cols-4",
};

export type GridLayout = keyof typeof columns;

export function ListingGrid({
  listings,
  emptyText,
  layout = "full",
  favoriteIds,
}: {
  listings: ListingSummary[];
  emptyText: string;
  layout?: GridLayout;
  /** Если задано, на карточках на компьютере есть сердечко «в избранное». */
  favoriteIds?: Set<string>;
}) {
  if (listings.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-line bg-surface p-6 text-center text-sm text-muted">
        {emptyText}
      </p>
    );
  }
  return (
    <ul className={`grid gap-3 lg:gap-4 ${columns[layout]}`}>
      {listings.map((listing) => (
        <li key={listing.id}>
          <ListingCard
            listing={listing}
            favorite={favoriteIds?.has(listing.id)}
            showFavorite={Boolean(favoriteIds)}
          />
        </li>
      ))}
    </ul>
  );
}

export function ListingGridSkeleton({
  count = 4,
  layout = "full",
}: {
  count?: number;
  layout?: GridLayout;
}) {
  return (
    <ul aria-hidden className={`grid gap-3 lg:gap-4 ${columns[layout]}`}>
      {Array.from({ length: count }, (_, index) => (
        <li
          key={index}
          className="aspect-[3/4] animate-pulse rounded-xl bg-surface shadow-card"
        />
      ))}
    </ul>
  );
}
