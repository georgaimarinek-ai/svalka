import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ListingModeration } from "@/components/AdminControls";
import { OwnerActions, VisitorActions } from "@/components/ListingActions";
import { getCurrentUser } from "@/lib/auth/session";
import { Icon } from "@/components/Icon";
import { RatingLine } from "@/components/Stars";
import { getUserRating } from "@/lib/reviews/queries";
import { defaultTint, getCategory } from "@/lib/categories";
import { isFavorite } from "@/lib/favorites/queries";
import { formatDate, formatPrice } from "@/lib/format";
import { getListing } from "@/lib/listings/queries";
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

  return (
    <article className="mx-auto grid max-w-3xl gap-4 sm:grid-cols-2 sm:gap-6">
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
        <div>
          <ul className="flex snap-x snap-mandatory gap-2 overflow-x-auto rounded-2xl [scrollbar-width:none]">
            {listing.photos.map((photo, index) => (
              <li
                key={photo.id}
                className="aspect-square w-full shrink-0 snap-center overflow-hidden rounded-2xl"
                style={{ background: tint }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photo.url}
                  alt={`${listing.title}, фото ${index + 1}`}
                  loading={index === 0 ? "eager" : "lazy"}
                  className="size-full object-contain"
                />
              </li>
            ))}
          </ul>
          {listing.photos.length > 1 && (
            <p className="mt-1.5 text-center text-xs text-muted">
              {listing.photos.length} фото, листайте вбок
            </p>
          )}
        </div>
      ) : (
        <div
          className="flex aspect-square items-center justify-center rounded-2xl text-9xl"
          style={{ background: tint }}
        >
          <span aria-hidden>{category?.icon ?? "📦"}</span>
        </div>
      )}

      <div className="flex flex-col gap-4">
        <div className="px-1 pt-1">
          {listing.status !== "active" && (
            <p className="mb-2 inline-block rounded-full bg-ink/85 px-3 py-1 text-xs font-semibold text-white">
              {statusLabels[listing.status]}
            </p>
          )}
          <p className="font-display text-[32px] leading-tight font-bold">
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
            <li className="rounded-full bg-surface px-3.5 py-2 shadow-card">
              <span aria-hidden>{category?.icon ?? "📦"}</span>{" "}
              {category?.name ?? "Другое"}
            </li>
            <li className="rounded-full bg-surface px-3.5 py-2 shadow-card">
              Состояние: {conditionLabels[listing.condition].toLowerCase()}
            </li>
          </ul>
        </div>

        <div>
          {isOwner ? (
            <div className="rounded-xl bg-surface p-5 shadow-card">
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
      </div>

      <div className="rounded-xl bg-surface p-5 shadow-card sm:col-span-2">
        <h2 className="text-[17px] font-bold">Описание</h2>
        <p className="mt-2 text-sm leading-relaxed break-words whitespace-pre-line">
          {listing.description}
        </p>
      </div>

      {!isOwner && !restricted && (
        <p className="text-center sm:col-span-2">
          <Link
            href={user ? `/report?listing=${listing.id}` : "/login"}
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[13px] text-muted hover:text-ink"
          >
            <Icon name="flag" size={15} />
            Пожаловаться на объявление
          </Link>
        </p>
      )}
    </article>
  );
}
