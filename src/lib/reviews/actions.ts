"use server";

import { eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { reviews } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";
import { isUuid } from "@/lib/listings/ids";
import { MAX_REVIEW_LENGTH } from "./limits";
import { getReviewDeal } from "./queries";

export type ReviewFormState = {
  error?: string;
  values?: { rating?: number; body?: string };
};

/** Оставляет отзыв собеседнику по закрытой сделке. */
export async function sendReview(
  _prev: ReviewFormState,
  formData: FormData,
): Promise<ReviewFormState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const conversationId = String(formData.get("conversationId") ?? "");
  const rating = Number(formData.get("rating"));
  const body = String(formData.get("body") ?? "").trim();
  const values = { rating, body };

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { error: "Поставьте оценку от 1 до 5", values: { body } };
  }
  if (body.length > MAX_REVIEW_LENGTH) {
    return {
      error: `Отзыв должен быть не длиннее ${MAX_REVIEW_LENGTH} символов`,
      values,
    };
  }

  const deal = await getReviewDeal(conversationId, user.id);
  if (!deal) return { error: "Отзыв по этой переписке оставить нельзя", values };

  if (!deal.reviewed) {
    await getDb()
      .insert(reviews)
      .values({
        authorId: user.id,
        targetId: deal.targetId,
        listingId: deal.listingId,
        listingTitle: deal.listingTitle,
        rating,
        body: body || null,
      })
      .onConflictDoNothing();
  }
  refresh();
  return {};
}

/** Удаляет отзыв. Доступно только модератору. */
export async function deleteReview(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!user.isAdmin) redirect("/");

  const reviewId = formData.get("reviewId");
  if (typeof reviewId !== "string" || !isUuid(reviewId)) return;
  await getDb().delete(reviews).where(eq(reviews.id, reviewId));
  refresh();
}
