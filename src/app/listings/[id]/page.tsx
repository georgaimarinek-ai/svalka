import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ListingModeration } from "@/components/AdminControls";
import { Gallery } from "@/components/Gallery";
import { ListingGrid } from "@/components/ListingGrid";
import { OwnerActions, VisitorActions } from "@/components/ListingActions";
import { getCurrentUser } from "@/lib/auth/session";
import { Icon } from "@/components/Icon";
import { RatingLine } from "@/components/Stars";
import { getUserRating } from "@/lib/reviews/queries";
import { defaultTint, getCategory } from "@/lib/categories";
import { getFavoriteIds, isFavorite } from "@/lib/favorites/queries";
import { formatDate, formatPrice } from "@/lib/format";
import { feedHref, parseFeedFilters } from "@/lib/listings/filters";
import { getListing, getSimilarListings } from "@/lib/listings/queries";
import { conditionLabels, statusLabels } from "@/lib/listings/types";

export async function generateMetadata({
  params,
}: PageProps<"/listings/[id]">): Promise<Metadata> {
  const { id } = await params;
  const listing = await getListing(id);
  // Название скрытого объявления не показываем даже в заголовке вкладки.
  const visible = listing && !listing.hidden && !listing.sellerBlocked;
  return { title: visible ? listing.title : "Объявление" };
}

export default function ListingPage({
  params,
  searchParams,
}: PageProps<"/listings/[id]">) {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Загрузка…</p>}>
      <ListingDetails params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function ListingDetails({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: PageProps<"/listings/[id]">["searchParams"];
}) {
  const { id } = await params;
  const chatLimitHit = (await searchParams).limit === "chats";
  const listing = await getListing(id);
  if (!listing) notFound();

  const user = await getCurrentUser();
  const isOwner = user?.id === listing.sellerId;
  const isAdmin = Boolean(user?.isAdmin);
  // Скрытое модератором или объявление заблокированного автора
  // для посторонних не существует.
  const restricted = listing.hidden || listing.sellerBlocked;
  if (restricted && !isOwner && !isAdmin) notFound();
  const favorite =
    user && !isOwner ? await isFavorite(user.id, listing.id) : false;

  const sellerRating = await getUserRating(listing.sellerId);
  const category = getCategory(listing.categorySlug);
  const isFree = listing.type === "free" || listing.price === null;
  const place = [listing.city, listing.district].filter(Boolean).join(", ");

  const tint = category?.tint ?? defaultTint;

  const similar = restricted ? [] : await getSimilarListings(listing);
  const similarFavorites = user
    ? await getFavoriteIds(
        user.id,
        similar.map((item) => item.id),
      )
    : new Set<string>();

  const reportLink = !isOwner && !restricted && (
    <Link
      href={user ? `/report?listing=${listing.id}` : "/login"}
      className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[13px] text-muted hover:text-ink"
    >
      <Icon name="flag" size={15} />
      Пожаловаться на объявление
    </Link>
  );

  return (
    // На компьютере слева крупное фото, описание и похожие, справа закреплённая
    // панель с ценой и продавцом. На телефоне всё идёт одной колонкой.
    <article className="mx-auto grid max-w-3xl gap-4 sm:grid-cols-2 sm:gap-6 lg:max-w-none lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start lg:gap-x-8">
      <nav
        aria-label="Раздел"
        className="-mb-2 hidden text-[13.5px] text-muted lg:col-span-2 lg:block"
      >
        <Link href="/" className="hover:text-ink">
          Все вещи
        </Link>
        {category && (
          <>
            {" › "}
            <Link
              href={feedHref(parseFeedFilters({ category: category.slug }))}
              className="hover:text-ink"
            >
              {category.name}
            </Link>
          </>
        )}
        {" › "}
        <span>{listing.title}</span>
      </nav>
      {chatLimitHit && (
        <p
          role="alert"
          className="rounded-xl bg-red-50 p-4 text-sm text-red-800 sm:col-span-2"
        >
          Вы начали слишком много переписок за час. Попробуйте позже.
        </p>
      )}
      {restricted && (
        <div
          role="status"
          className="rounded-xl bg-red-50 p-4 text-sm text-red-800 sm:col-span-2"
        >
          <p className="font-semibold">
            {listing.hidden
              ? "Объявление скрыто модератором"
              : "Автор объявления заблокирован"}
          </p>
          <p className="mt-0.5">
            {listing.hiddenReason && `Причина: ${listing.hiddenReason}. `}
            Другие пользователи его не видят.
          </p>
        </div>
      )}
      {isAdmin && (
        <div className="rounded-xl bg-surface p-4 shadow-card sm:col-span-2">
          <h2 className="mb-2 font-sans text-sm font-semibold">Модерация</h2>
          <ListingModeration listingId={listing.id} hidden={listing.hidden} />
        </div>
      )}
      {listing.photos.length > 0 ? (
        <div className="lg:col-start-1">
          <Gallery photos={listing.photos} title={listing.title} tint={tint} />
        </div>
      ) : (
        <div
          className="flex aspect-square items-center justify-center rounded-2xl text-9xl lg:col-start-1 lg:aspect-[4/3] lg:text-[200px]"
          style={{ background: tint }}
        >
          <span aria-hidden>{category?.icon ?? "📦"}</span>
        </div>
      )}

      <div className="flex flex-col gap-4 lg:sticky lg:top-[100px] lg:col-start-2 lg:row-span-3 lg:gap-3.5">
        <div className="flex flex-col gap-4 lg:gap-5 lg:rounded-2xl lg:bg-surface lg:p-6 lg:shadow-card">
        <div className="px-1 pt-1 lg:p-0">
          {listing.status !== "active" && (
            <p className="mb-2 inline-block rounded-full bg-ink/85 px-3 py-1 text-xs font-semibold text-white">
              {statusLabels[listing.status]}
            </p>
          )}
          <p className="font-display text-[32px] leading-tight font-bold lg:text-4xl">
            {isFree ? (
              <span className="text-free">Даром</span>
            ) : (
              formatPrice(listing.price!)
            )}
          </p>
          <h1 className="mt-0.5 font-sans text-xl font-semibold tracking-normal">
            {listing.title}
          </h1>
          <p className="mt-2 flex items-center gap-1.5 text-sm text-muted">
            <Icon name="pin" size={15} className="shrink-0" />
            <span>
              {place} · {formatDate(listing.createdAt)}
            </span>
          </p>
          <ul className="mt-3.5 flex flex-wrap gap-2 text-[12.5px] font-semibold">
            <li className="rounded-full bg-surface px-3.5 py-2 shadow-card lg:bg-page lg:shadow-none">
              <span aria-hidden>{category?.icon ?? "📦"}</span>{" "}
              {category?.name ?? "Другое"}
            </li>
            <li className="rounded-full bg-surface px-3.5 py-2 shadow-card lg:bg-page lg:shadow-none">
              Состояние: {conditionLabels[listing.condition].toLowerCase()}
            </li>
          </ul>
        </div>

        <div>
          {isOwner ? (
            <div className="rounded-xl bg-surface p-5 shadow-card lg:rounded-none lg:border-t lg:border-line lg:p-0 lg:pt-5 lg:shadow-none">
              <OwnerActions
                listingId={listing.id}
                status={listing.status}
                type={listing.type}
              />
            </div>
          ) : restricted ? null : (
            <VisitorActions
              listingId={listing.id}
              status={listing.status}
              favorite={favorite}
              loggedIn={Boolean(user)}
            />
          )}
        </div>
        </div>

        <Link
          href={`/users/${listing.sellerId}`}
          className="flex items-center gap-3 rounded-xl bg-surface p-4 shadow-card hover:shadow-md"
        >
          <span
            aria-hidden
            className="flex size-12 shrink-0 items-center justify-center rounded-full bg-brand-soft text-lg font-bold text-brand"
          >
            {listing.sellerName.trim().charAt(0).toUpperCase() || "?"}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[15px] font-semibold">
              {listing.sellerName}
            </span>
            <span className="block text-xs text-muted">
              {isFree ? "Отдаёт" : "Продаёт"} · на Свалке с{" "}
              {formatDate(listing.sellerSince)}
            </span>
            <span className="mt-0.5 block text-xs">
              <RatingLine
                count={sellerRating.count}
                average={sellerRating.average}
              />
            </span>
          </span>
        </Link>
        <p className="hidden rounded-[20px] bg-free-soft px-[18px] py-3.5 text-[13.5px] leading-snug font-medium text-free lg:block">
          Встречайтесь в людных местах и не переводите предоплату незнакомым
          людям.
        </p>
        {reportLink && (
          <p className="hidden text-center lg:block">{reportLink}</p>
        )}
      </div>

      <div className="rounded-xl bg-surface p-5 shadow-card sm:col-span-2 lg:col-span-1 lg:col-start-1 lg:p-6">
        <h2 className="text-[17px] font-bold lg:text-xl">Описание</h2>
        <p className="mt-2 text-sm leading-relaxed break-words whitespace-pre-line lg:text-[15px]">
          {listing.description}
        </p>
      </div>

      {similar.length > 0 && (
        <section
          aria-labelledby="similar-title"
          className="sm:col-span-2 lg:col-span-1 lg:col-start-1 lg:mt-2"
        >
          <h2 id="similar-title" className="text-[19px] font-bold lg:text-[22px]">
            Похожие объявления
          </h2>
          <div className="mt-3">
            <ListingGrid
              layout="four"
              listings={similar}
              favoriteIds={similarFavorites}
              emptyText=""
            />
          </div>
        </section>
      )}

      {reportLink && (
        <p className="text-center sm:col-span-2 lg:hidden">{reportLink}</p>
      )}
    </article>
  );
}
