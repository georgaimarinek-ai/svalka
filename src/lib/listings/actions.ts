"use server";

import { and, eq, gt, inArray, isNull, sql } from "drizzle-orm";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db";
import { listingPhotos, listings } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";
import { MAX_PHOTOS } from "@/lib/photos/limits";
import { isUuid } from "./ids";
import { LISTINGS_PER_DAY, LISTINGS_PER_HOUR } from "./limits";
import {
  listingStatuses,
  type ListingStatus,
  type ListingType,
} from "./types";
import { listingSchema } from "./validation";

export type ListingFormState = {
  /** Ошибка, не привязанная к полю: например, превышен лимит. */
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  values?: Record<string, string>;
};

export async function createListing(
  _prev: ListingFormState,
  formData: FormData,
): Promise<ListingFormState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const values: Record<string, string> = {};
  for (const [key, value] of formData) {
    if (typeof value === "string") values[key] = value;
  }

  const parsed = listingSchema.safeParse({
    title: values.title ?? "",
    description: values.description ?? "",
    categorySlug: values.categorySlug ?? "",
    city: values.city ?? "",
    district: values.district ?? "",
    condition: values.condition,
    type: values.type,
    price: values.price ?? "",
  });
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
  }

  const photoIds = [
    ...new Set(
      formData
        .getAll("photoIds")
        .filter((id): id is string => typeof id === "string" && isUuid(id)),
    ),
  ];
  if (photoIds.length > MAX_PHOTOS) {
    return {
      fieldErrors: { photoIds: [`Можно добавить не больше ${MAX_PHOTOS} фото`] },
      values,
    };
  }

  // Защита от спама: лимит на частоту и запрет одинаковых объявлений.
  const db = getDb();
  const [recent] = await db
    .select({
      hour: sql<number>`count(*) filter (where ${listings.createdAt} > now() - interval '1 hour')::int`,
      day: sql<number>`count(*)::int`,
    })
    .from(listings)
    .where(
      and(
        eq(listings.userId, user.id),
        gt(listings.createdAt, sql`now() - interval '1 day'`),
      ),
    );
  if (recent.hour >= LISTINGS_PER_HOUR || recent.day >= LISTINGS_PER_DAY) {
    return {
      message:
        recent.day >= LISTINGS_PER_DAY
          ? `За сутки можно разместить не больше ${LISTINGS_PER_DAY} объявлений. Попробуйте завтра.`
          : `За час можно разместить не больше ${LISTINGS_PER_HOUR} объявлений. Попробуйте позже.`,
      values,
    };
  }
  const [duplicate] = await db
    .select({ id: listings.id })
    .from(listings)
    .where(
      and(
        eq(listings.userId, user.id),
        inArray(listings.status, ["active", "reserved"]),
        sql`lower(${listings.title}) = lower(${parsed.data.title})`,
      ),
    )
    .limit(1);
  if (duplicate) {
    return {
      fieldErrors: {
        title: ["У вас уже есть открытое объявление с таким названием"],
      },
      values,
    };
  }

  const created = await db.transaction(async (tx) => {
    const [listing] = await tx
      .insert(listings)
      .values({ ...parsed.data, userId: user.id })
      .returning({ id: listings.id });

    // Привязываем только свои и ещё не использованные фото.
    let position = 0;
    for (const photoId of photoIds) {
      const attached = await tx
        .update(listingPhotos)
        .set({ listingId: listing.id, position })
        .where(
          and(
            eq(listingPhotos.id, photoId),
            eq(listingPhotos.userId, user.id),
            isNull(listingPhotos.listingId),
          ),
        )
        .returning({ id: listingPhotos.id });
      if (attached.length > 0) position += 1;
    }
    return listing;
  });

  redirect(`/listings/${created.id}`);
}

/** Какие статусы автор может поставить объявлению этого типа. */
function allowedStatuses(type: ListingType): ListingStatus[] {
  return ["active", "reserved", type === "free" ? "given" : "sold"];
}

/** Меняет статус объявления. Доступно только автору. */
export async function setListingStatus(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const listingId = formData.get("listingId");
  const status = formData.get("status") as ListingStatus;
  if (typeof listingId !== "string" || !isUuid(listingId)) return;
  if (!listingStatuses.includes(status)) return;

  const db = getDb();
  const [listing] = await db
    .select({ type: listings.type })
    .from(listings)
    .where(and(eq(listings.id, listingId), eq(listings.userId, user.id)))
    .limit(1);
  if (!listing || !allowedStatuses(listing.type).includes(status)) return;

  await db
    .update(listings)
    .set({ status, updatedAt: new Date() })
    .where(and(eq(listings.id, listingId), eq(listings.userId, user.id)));
  refresh();
}
