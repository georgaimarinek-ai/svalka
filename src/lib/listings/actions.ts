"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db";
import { listings } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";
import { listingSchema } from "./validation";

export type ListingFormState = {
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

  const [created] = await getDb()
    .insert(listings)
    .values({ ...parsed.data, userId: user.id })
    .returning({ id: listings.id });

  redirect(`/listings/${created.id}`);
}
