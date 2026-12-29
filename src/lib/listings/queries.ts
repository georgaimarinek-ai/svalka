import "server-only";
import { and, asc, desc, eq, ne, sql, type SQL } from "drizzle-orm";
import { getDb } from "@/db";
import { listingPhotos, listings, users } from "@/db/schema";
import { FEED_PAGE_SIZE, type FeedFilters } from "./filters";
import { isUuid } from "./ids";
import type { ListingSummary } from "./types";

export const summaryColumns = {
  id: listings.id,
  title: listings.title,
  categorySlug: listings.categorySlug,
  city: listings.city,
  condition: listings.condition,
  type: listings.type,
  price: listings.price,
  status: listings.status,
  hidden: sql<boolean>`"listings"."hidden_at" is not null`,
  createdAt: listings.createdAt,
  // Имена таблиц заданы явно: Drizzle не подставляет их в sql-шаблон,
  // и "id" внутри подзапроса иначе относился бы к listing_photos.
  coverUrl: sql<string | null>`(
    select p.url from listing_photos p
    where p.listing_id = "listings"."id"
    order by p.position limit 1
  )`,
};

/**
 * Объявление видно всем: не скрыто модератором и автор не заблокирован.
 * Имена таблиц заданы явно, условие годится для любого запроса по listings.
 */
export const publiclyVisible = sql`(
  "listings"."hidden_at" is null
  and not exists (
    select 1 from users bu
    where bu.id = "listings"."user_id" and bu.blocked_at is not null
  )
)`;

/** Экранирует спецсимволы LIKE, чтобы «%» и «_» искались как обычные знаки. */
function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

/** Цена для сравнения и сортировки: «даром» считается нулём. */
const effectivePrice = sql<number>`coalesce("listings"."price", 0)`;

/** Активные объявления для ленты с учётом поиска, фильтров и сортировки. */
export async function getFeed(
  filters: FeedFilters,
): Promise<{ listings: ListingSummary[]; hasMore: boolean }> {
  const conditions: SQL[] = [eq(listings.status, "active"), publiclyVisible];

  if (filters.q) {
    // Полнотекстовый поиск понимает словоформы («велосипеды» найдёт
    // «велосипед»), а ILIKE по названию ловит недописанные слова.
    conditions.push(
      sql`(
        to_tsvector('russian', "listings"."title" || ' ' || "listings"."description")
          @@ websearch_to_tsquery('russian', ${filters.q})
        or "listings"."title" ilike ${`%${escapeLike(filters.q)}%`}
      )`,
    );
  }
  if (filters.category) {
    conditions.push(eq(listings.categorySlug, filters.category));
  }
  if (filters.city) {
    // Без «%» ILIKE работает как сравнение без учёта регистра.
    conditions.push(sql`"listings"."city" ilike ${escapeLike(filters.city)}`);
  }
  if (filters.onlyFree) conditions.push(eq(listings.type, "free"));
  if (filters.condition) {
    conditions.push(eq(listings.condition, filters.condition));
  }
  if (filters.minPrice !== null) {
    conditions.push(sql`${effectivePrice} >= ${filters.minPrice}`);
  }
  if (filters.maxPrice !== null) {
    conditions.push(sql`${effectivePrice} <= ${filters.maxPrice}`);
  }

  const order =
    filters.sort === "cheap"
      ? [asc(effectivePrice), desc(listings.createdAt)]
      : filters.sort === "expensive"
        ? [desc(effectivePrice), desc(listings.createdAt)]
        : [desc(listings.createdAt)];

  // Берём на одно больше, чтобы понять, есть ли следующая страница.
  const rows = await getDb()
    .select(summaryColumns)
    .from(listings)
    .where(and(...conditions))
    .orderBy(...order, asc(listings.id))
    .limit(FEED_PAGE_SIZE + 1)
    .offset((filters.page - 1) * FEED_PAGE_SIZE);

  return {
    listings: rows.slice(0, FEED_PAGE_SIZE),
    hasMore: rows.length > FEED_PAGE_SIZE,
  };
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
      sellerBlocked: sql<boolean>`${users.blockedAt} is not null`,
      hiddenReason: listings.hiddenReason,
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

/** Похожие: активные из той же категории, сначала из того же города. */
export async function getSimilarListings(
  listing: { id: string; categorySlug: string; city: string },
  limit = 4,
): Promise<ListingSummary[]> {
  return getDb()
    .select(summaryColumns)
    .from(listings)
    .where(
      and(
        eq(listings.categorySlug, listing.categorySlug),
        eq(listings.status, "active"),
        ne(listings.id, listing.id),
        publiclyVisible,
      ),
    )
    .orderBy(
      desc(sql`"listings"."city" ilike ${escapeLike(listing.city)}`),
      desc(listings.createdAt),
    )
    .limit(limit);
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
        ? and(
            eq(listings.userId, userId),
            eq(listings.status, "active"),
            publiclyVisible,
          )
        : eq(listings.userId, userId),
    )
    .orderBy(desc(listings.createdAt))
    .limit(100);
}

/** Публичные данные профиля: без email. */
export async function getPublicUser(id: string) {
  if (!isUuid(id)) return null;
  const [row] = await getDb()
    .select({
      id: users.id,
      name: users.name,
      createdAt: users.createdAt,
      blocked: sql<boolean>`${users.blockedAt} is not null`,
      blockedReason: users.blockedReason,
    })
    .from(users)
    .where(eq(users.id, id))
    .limit(1);
  return row ?? null;
}
