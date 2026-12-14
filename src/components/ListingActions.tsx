import Link from "next/link";
import { startConversation } from "@/lib/chat/actions";
import { toggleFavorite } from "@/lib/favorites/actions";
import { setListingStatus } from "@/lib/listings/actions";
import type { ListingStatus, ListingType } from "@/lib/listings/types";

const primaryClass =
  "w-full rounded-lg bg-brand px-4 py-3 text-base font-semibold text-white hover:bg-brand-dark";
const secondaryClass =
  "w-full rounded-lg border border-line bg-surface px-4 py-2.5 text-sm font-medium hover:border-brand";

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
    <div className="flex flex-col gap-2">
      {closed ? (
        <p className="rounded-lg bg-page px-4 py-3 text-center text-sm text-muted">
          Объявление закрыто
        </p>
      ) : loggedIn ? (
        <form action={startConversation}>
          <input type="hidden" name="listingId" value={listingId} />
          <button type="submit" className={primaryClass}>
            Написать
          </button>
        </form>
      ) : (
        <Link href="/login" className={`${primaryClass} text-center`}>
          Войти, чтобы написать
        </Link>
      )}
      <form action={toggleFavorite}>
        <input type="hidden" name="listingId" value={listingId} />
        <button type="submit" aria-pressed={favorite} className={secondaryClass}>
          {favorite ? "♥ В избранном" : "♡ В избранное"}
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
      <h2 className="text-sm font-medium text-muted">Это ваше объявление</h2>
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
