import "server-only";
import { and, desc, eq, inArray } from "drizzle-orm";
import { getDb } from "@/db";
import { favorites, listings } from "@/db/schema";
import { isUuid } from "@/lib/listings/ids";
import { publiclyVisible, summaryColumns } from "@/lib/listings/queries";
import type { ListingSummary } from "@/lib/listings/types";

export async function isFavorite(
  userId: string,
  listingId: string,
): Promise<boolean> {
  if (!isUuid(listingId)) return false;
  const [row] = await getDb()
    .select({ listingId: favorites.listingId })
    .from(favorites)
    .where(
      and(eq(favorites.userId, userId), eq(favorites.listingId, listingId)),
    )
    .limit(1);
  return Boolean(row);
}

/** Избранное пользователя, недавно добавленные сверху. Любого статуса, кроме скрытых. */
export async function getFavorites(userId: string): Promise<ListingSummary[]> {
  return getDb()
    .select(summaryColumns)
    .from(favorites)
    .innerJoin(listings, eq(favorites.listingId, listings.id))
    .where(and(eq(favorites.userId, userId), publiclyVisible))
    .orderBy(desc(favorites.createdAt))
    .limit(200);
}

/** Какие из этих объявлений уже в избранном у пользователя. */
export async function getFavoriteIds(
  userId: string,
  listingIds: string[],
): Promise<Set<string>> {
  if (listingIds.length === 0) return new Set();
  const rows = await getDb()
    .select({ listingId: favorites.listingId })
    .from(favorites)
    .where(
      and(
        eq(favorites.userId, userId),
        inArray(favorites.listingId, listingIds),
      ),
    );
  return new Set(rows.map((row) => row.listingId));
}
