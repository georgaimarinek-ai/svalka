import Link from "next/link";
import { Icon } from "@/components/Icon";
import { defaultTint, getCategory } from "@/lib/categories";
import { toggleFavorite } from "@/lib/favorites/actions";
import { formatPrice } from "@/lib/format";
import {
  conditionLabels,
  statusLabels,
  type ListingSummary,
} from "@/lib/listings/types";

export function ListingCard({
  listing,
  favorite = false,
  showFavorite = false,
}: {
  listing: ListingSummary;
  favorite?: boolean;
  /** Сердечко поверх фото. Только на компьютере: на телефоне плитка мала. */
  showFavorite?: boolean;
}) {
  const category = getCategory(listing.categorySlug);
  const isFree = listing.type === "free";

  return (
    <div className="group relative h-full transition hover:-translate-y-0.5">
      <Link
        href={`/listings/${listing.id}`}
        className="flex h-full flex-col rounded-xl bg-surface p-1.5 pb-3.5 shadow-card transition group-hover:shadow-md"
      >
        <div
          className="relative flex aspect-square items-center justify-center overflow-hidden rounded-[19px] text-6xl"
          style={{ background: category?.tint ?? defaultTint }}
        >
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
            <span className="absolute top-2 left-2 rounded-full bg-free px-2.5 py-1 text-[11.5px] font-bold text-white">
              Даром
            </span>
          )}
          {listing.hidden ? (
            <span className="absolute right-2 bottom-2 rounded-full bg-red-700 px-2.5 py-1 text-[11.5px] font-semibold text-white">
              Скрыто
            </span>
          ) : (
            listing.status !== "active" && (
              <span className="absolute right-2 bottom-2 rounded-full bg-ink/85 px-2.5 py-1 text-[11.5px] font-semibold text-white">
                {statusLabels[listing.status]}
              </span>
            )
          )}
        </div>
        <div className="flex flex-1 flex-col px-2 pt-2.5">
          <p className={`text-base font-bold ${isFree ? "text-free" : ""}`}>
            {isFree || listing.price === null
              ? "Бесплатно"
              : formatPrice(listing.price)}
          </p>
          <h3 className="mt-0.5 line-clamp-2 text-[13.5px] leading-snug">
            {listing.title}
          </h3>
          <p className="mt-auto pt-1.5 text-xs text-muted">
            {listing.city} · {conditionLabels[listing.condition]}
          </p>
        </div>
      </Link>
      {showFavorite && (
        <form
          action={toggleFavorite}
          className="absolute top-3.5 right-3.5 hidden lg:block"
        >
          <input type="hidden" name="listingId" value={listing.id} />
          <button
            type="submit"
            aria-pressed={favorite}
            aria-label={
              favorite ? "Убрать из избранного" : "Добавить в избранное"
            }
            title={favorite ? "В избранном" : "В избранное"}
            className={`flex size-9 items-center justify-center rounded-full bg-surface shadow-sm transition hover:scale-110 ${
              favorite ? "text-brand" : ""
            }`}
          >
            <Icon name="heart" size={19} filled={favorite} />
          </button>
        </form>
      )}
    </div>
  );
}
