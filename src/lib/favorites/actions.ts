"use server";

import { and, eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { favorites, listings } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";
import { isUuid } from "@/lib/listings/ids";
import { publiclyVisible } from "@/lib/listings/queries";

/** Добавляет объявление в избранное или убирает, если оно уже там. */
export async function toggleFavorite(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const listingId = formData.get("listingId");
  if (typeof listingId !== "string" || !isUuid(listingId)) return;

  const db = getDb();
  const removed = await db
    .delete(favorites)
    .where(
      and(eq(favorites.userId, user.id), eq(favorites.listingId, listingId)),
    )
    .returning({ listingId: favorites.listingId });

  if (removed.length === 0) {
    const [listing] = await db
      .select({ id: listings.id })
      .from(listings)
      .where(and(eq(listings.id, listingId), publiclyVisible))
      .limit(1);
    if (!listing) return;
    await db
      .insert(favorites)
      .values({ userId: user.id, listingId })
      .onConflictDoNothing();
  }
  refresh();
}
