import { getCategory } from "@/lib/categories";
import { formatPrice } from "@/lib/format";
import { conditionLabels, type Listing } from "@/lib/listings";

export function ListingCard({ listing }: { listing: Listing }) {
  const category = getCategory(listing.categorySlug);
  const isFree = listing.type === "free";

  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-line bg-surface">
      <div className="relative flex aspect-square items-center justify-center bg-page text-5xl">
        <span aria-hidden>{category?.icon ?? "📦"}</span>
        {isFree && (
          <span className="absolute top-2 left-2 rounded-md bg-brand px-2 py-0.5 text-xs font-semibold text-white">
            Даром
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <p className="text-base font-bold">
          {isFree || listing.price === undefined
            ? "Бесплатно"
            : formatPrice(listing.price)}
        </p>
        <h3 className="line-clamp-2 text-sm">{listing.title}</h3>
        <p className="mt-auto pt-1 text-xs text-muted">
          {listing.city} · {conditionLabels[listing.condition]}
        </p>
      </div>
    </article>
  );
}
