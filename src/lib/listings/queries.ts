import "server-only";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { listingPhotos, listings, users } from "@/db/schema";
import { isUuid } from "./ids";
import type { ListingSummary } from "./types";

const summaryColumns = {
  id: listings.id,
  title: listings.title,
  categorySlug: listings.categorySlug,
  city: listings.city,
  condition: listings.condition,
  type: listings.type,
  price: listings.price,
  status: listings.status,
  createdAt: listings.createdAt,
  // Имена таблиц заданы явно: Drizzle не подставляет их в sql-шаблон,
  // и "id" внутри подзапроса иначе относился бы к listing_photos.
  coverUrl: sql<string | null>`(
    select p.url from listing_photos p
    where p.listing_id = "listings"."id"
    order by p.position limit 1
  )`,
};

/** Свежие активные объявления для ленты. */
export async function getFeed(limit = 40): Promise<ListingSummary[]> {
  return getDb()
    .select(summaryColumns)
    .from(listings)
    .where(eq(listings.status, "active"))
    .orderBy(desc(listings.createdAt))
    .limit(limit);
}

export async function getListing(id: string) {
  if (!isUuid(id)) return null;
  const [row] = await getDb()
    .select({
      ...summaryColumns,
      description: listings.description,
      district: listings.district,
      sellerId: users.id,
      sellerName: users.name,
      sellerSince: users.createdAt,
    })
    .from(listings)
    .innerJoin(users, eq(listings.userId, users.id))
    .where(eq(listings.id, id))
    .limit(1);
  if (!row) return null;

  const photos = await getDb()
    .select({ id: listingPhotos.id, url: listingPhotos.url })
    .from(listingPhotos)
    .where(eq(listingPhotos.listingId, row.id))
    .orderBy(asc(listingPhotos.position));
  return { ...row, photos };
}

/** Объявления пользователя. Чужим показываем только активные. */
export async function getUserListings(
  userId: string,
  { onlyActive }: { onlyActive: boolean },
): Promise<ListingSummary[]> {
  if (!isUuid(userId)) return [];
  return getDb()
    .select(summaryColumns)
    .from(listings)
    .where(
      onlyActive
        ? and(eq(listings.userId, userId), eq(listings.status, "active"))
        : eq(listings.userId, userId),
    )
    .orderBy(desc(listings.createdAt))
    .limit(100);
}

/** Публичные данные профиля: без email. */
export async function getPublicUser(id: string) {
  if (!isUuid(id)) return null;
  const [row] = await getDb()
    .select({ id: users.id, name: users.name, createdAt: users.createdAt })
    .from(users)
    .where(eq(users.id, id))
    .limit(1);
  return row ?? null;
}
