import Link from "next/link";
import { Icon } from "@/components/Icon";
import { startConversation } from "@/lib/chat/actions";
import { toggleFavorite } from "@/lib/favorites/actions";
import { setListingStatus } from "@/lib/listings/actions";
import type { ListingStatus, ListingType } from "@/lib/listings/types";

const primaryClass =
  "flex h-14 w-full items-center justify-center rounded-full bg-brand px-5 text-base font-bold text-white hover:bg-brand-dark";
const secondaryClass =
  "w-full rounded-full bg-page px-5 py-3 text-sm font-semibold hover:bg-line";

/** Кнопки посетителя: написать автору и добавить в избранное. */
export function VisitorActions({
  listingId,
  status,
  favorite,
  loggedIn,
}: {
  listingId: string;
  status: ListingStatus;
  favorite: boolean;
  loggedIn: boolean;
}) {
  const closed = status === "sold" || status === "given";
  return (
    <div className="flex items-center gap-2.5">
      {closed ? (
        <p className="flex h-14 flex-1 items-center justify-center rounded-full bg-surface px-5 text-sm text-muted shadow-card lg:bg-page lg:shadow-none">
          Объявление закрыто
        </p>
      ) : loggedIn ? (
        <form action={startConversation} className="flex-1">
          <input type="hidden" name="listingId" value={listingId} />
          <button type="submit" className={primaryClass}>
            Написать
          </button>
        </form>
      ) : (
        <Link href="/login" className={`${primaryClass} flex-1`}>
          Войти, чтобы написать
        </Link>
      )}
      <form action={toggleFavorite}>
        <input type="hidden" name="listingId" value={listingId} />
        <button
          type="submit"
          aria-pressed={favorite}
          aria-label={favorite ? "Убрать из избранного" : "Добавить в избранное"}
          title={favorite ? "В избранном" : "В избранное"}
          className={`flex size-14 items-center justify-center rounded-full bg-surface shadow-card hover:shadow-md lg:bg-page lg:shadow-none lg:hover:bg-line lg:hover:shadow-none ${
            favorite ? "text-brand" : ""
          }`}
        >
          <Icon name="heart" filled={favorite} />
        </button>
      </form>
    </div>
  );
}

/** Кнопки автора: смена статуса объявления. */
export function OwnerActions({
  listingId,
  status,
  type,
}: {
  listingId: string;
  status: ListingStatus;
  type: ListingType;
}) {
  const done: ListingStatus = type === "free" ? "given" : "sold";
  const options: { status: ListingStatus; label: string }[] = [
    { status: "active", label: "Вернуть в активные" },
    { status: "reserved", label: "Забронировано" },
    { status: done, label: type === "free" ? "Отдано" : "Продано" },
  ];

  return (
    <div>
      <h2 className="font-sans text-sm font-semibold">Это ваше объявление</h2>
      <p className="mt-1 text-xs text-muted">
        В ленте видны только активные объявления.
      </p>
      <div className="mt-2 flex flex-col gap-2">
        {options
          .filter((option) => option.status !== status)
          .map((option) => (
            <form key={option.status} action={setListingStatus}>
              <input type="hidden" name="listingId" value={listingId} />
              <input type="hidden" name="status" value={option.status} />
              <button type="submit" className={secondaryClass}>
                {option.label}
              </button>
            </form>
          ))}
      </div>
    </div>
  );
}
