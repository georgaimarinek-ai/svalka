import Link from "next/link";
import { getCategory } from "@/lib/categories";
import { formatPrice } from "@/lib/format";
import {
  conditionLabels,
  statusLabels,
  type ListingSummary,
} from "@/lib/listings/types";

export function ListingCard({ listing }: { listing: ListingSummary }) {
  const category = getCategory(listing.categorySlug);
  const isFree = listing.type === "free";

  return (
    <Link
      href={`/listings/${listing.id}`}
      className="flex h-full flex-col overflow-hidden rounded-xl border border-line bg-surface hover:border-brand"
    >
      <div className="relative flex aspect-square items-center justify-center bg-page text-5xl">
        {listing.coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={listing.coverUrl}
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute inset-0 size-full object-cover"
          />
        ) : (
          <span aria-hidden>{category?.icon ?? "📦"}</span>
        )}
        {isFree && (
          <span className="absolute top-2 left-2 rounded-md bg-brand px-2 py-0.5 text-xs font-semibold text-white">
            Даром
          </span>
        )}
        {listing.status !== "active" && (
          <span className="absolute right-2 bottom-2 rounded-md bg-ink/80 px-2 py-0.5 text-xs font-semibold text-white">
            {statusLabels[listing.status]}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <p className="text-base font-bold">
          {isFree || listing.price === null
            ? "Бесплатно"
            : formatPrice(listing.price)}
        </p>
        <h3 className="line-clamp-2 text-sm">{listing.title}</h3>
        <p className="mt-auto pt-1 text-xs text-muted">
          {listing.city} · {conditionLabels[listing.condition]}
        </p>
      </div>
    </Link>
  );
}
