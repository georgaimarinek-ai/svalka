import { ListingCard } from "@/components/ListingCard";
import type { ListingSummary } from "@/lib/listings/types";

export function ListingGrid({
  listings,
  emptyText,
}: {
  listings: ListingSummary[];
  emptyText: string;
}) {
  if (listings.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-line bg-surface p-6 text-center text-sm text-muted">
        {emptyText}
      </p>
    );
  }
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {listings.map((listing) => (
        <li key={listing.id}>
          <ListingCard listing={listing} />
        </li>
      ))}
    </ul>
  );
}

export function ListingGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <ul
      aria-hidden
      className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4"
    >
      {Array.from({ length: count }, (_, index) => (
        <li
          key={index}
          className="aspect-[3/4] animate-pulse rounded-xl border border-line bg-surface"
        />
      ))}
    </ul>
  );
}
