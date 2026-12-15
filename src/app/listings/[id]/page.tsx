import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { OwnerActions, VisitorActions } from "@/components/ListingActions";
import { getCurrentUser } from "@/lib/auth/session";
import { getCategory } from "@/lib/categories";
import { isFavorite } from "@/lib/favorites/queries";
import { formatDate, formatPrice } from "@/lib/format";
import { getListing } from "@/lib/listings/queries";
import { conditionLabels, statusLabels } from "@/lib/listings/types";

export async function generateMetadata({
  params,
}: PageProps<"/listings/[id]">): Promise<Metadata> {
  const { id } = await params;
  const listing = await getListing(id);
  return { title: listing?.title ?? "Объявление не найдено" };
}

export default function ListingPage({ params }: PageProps<"/listings/[id]">) {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Загрузка…</p>}>
      <ListingDetails params={params} />
    </Suspense>
  );
}

async function ListingDetails({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const listing = await getListing(id);
  if (!listing) notFound();

  const user = await getCurrentUser();
  const isOwner = user?.id === listing.sellerId;
  const favorite =
    user && !isOwner ? await isFavorite(user.id, listing.id) : false;

  const category = getCategory(listing.categorySlug);
  const isFree = listing.type === "free" || listing.price === null;
  const place = [listing.city, listing.district].filter(Boolean).join(", ");

  return (
    <article className="mx-auto grid max-w-3xl gap-4 sm:grid-cols-2">
      {listing.photos.length > 0 ? (
        <div>
          <ul className="flex snap-x snap-mandatory gap-2 overflow-x-auto rounded-xl">
            {listing.photos.map((photo, index) => (
              <li
                key={photo.id}
                className="aspect-square w-full shrink-0 snap-center overflow-hidden rounded-xl border border-line bg-surface"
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
            <p className="mt-1 text-center text-xs text-muted">
              {listing.photos.length} фото, листайте вбок
            </p>
          )}
        </div>
      ) : (
        <div className="flex aspect-square items-center justify-center rounded-xl border border-line bg-surface text-8xl">
          <span aria-hidden>{category?.icon ?? "📦"}</span>
        </div>
      )}

      <div className="flex flex-col gap-4">
        <div className="rounded-xl border border-line bg-surface p-5">
          {listing.status !== "active" && (
            <p className="mb-2 inline-block rounded-md bg-ink/80 px-2 py-0.5 text-xs font-semibold text-white">
              {statusLabels[listing.status]}
            </p>
          )}
          <p className="text-2xl font-bold">
            {isFree ? (
              <span className="text-brand">Даром</span>
            ) : (
              formatPrice(listing.price!)
            )}
          </p>
          <h1 className="mt-1 text-xl font-semibold">{listing.title}</h1>
          <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
            <dt className="text-muted">Категория</dt>
            <dd>{category?.name ?? "Другое"}</dd>
            <dt className="text-muted">Состояние</dt>
            <dd>{conditionLabels[listing.condition]}</dd>
            <dt className="text-muted">Где</dt>
            <dd>{place}</dd>
            <dt className="text-muted">Размещено</dt>
            <dd>{formatDate(listing.createdAt)}</dd>
          </dl>
        </div>

        <div className="rounded-xl border border-line bg-surface p-5">
          {isOwner ? (
            <OwnerActions
              listingId={listing.id}
              status={listing.status}
              type={listing.type}
            />
          ) : (
            <VisitorActions
              listingId={listing.id}
              status={listing.status}
              favorite={favorite}
              loggedIn={Boolean(user)}
            />
          )}
        </div>

        <div className="rounded-xl border border-line bg-surface p-5">
          <h2 className="text-sm font-medium text-muted">
            {isFree ? "Отдаёт" : "Продаёт"}
          </h2>
          <Link
            href={`/users/${listing.sellerId}`}
            className="mt-1 block text-base font-semibold text-brand"
          >
            {listing.sellerName}
          </Link>
          <p className="text-xs text-muted">
            На Свалке с {formatDate(listing.sellerSince)}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-line bg-surface p-5 sm:col-span-2">
        <h2 className="text-base font-bold">Описание</h2>
        <p className="mt-2 text-sm break-words whitespace-pre-line">
          {listing.description}
        </p>
      </div>
    </article>
  );
}
