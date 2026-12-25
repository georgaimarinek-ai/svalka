import "server-only";
import { and, desc, eq } from "drizzle-orm";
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
