"use server";

import { and, eq, gt, isNull, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { listings, reports, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";
import { isUuid } from "@/lib/listings/ids";
import {
  MAX_REPORT_COMMENT,
  REPORTS_PER_DAY,
  reportReasons,
  type ReportReason,
} from "./types";

export type ReportFormState = {
  error?: string;
  sent?: boolean;
  values?: { reason?: string; comment?: string };
};

/** Отправляет жалобу на объявление или пользователя модератору. */
export async function sendReport(
  _prev: ReportFormState,
  formData: FormData,
): Promise<ReportFormState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const listingId = formData.get("listingId");
  const targetUserId = formData.get("userId");
  const reason = String(formData.get("reason") ?? "") as ReportReason;
  const comment = String(formData.get("comment") ?? "").trim();
  const values = { reason, comment };

  if (!reportReasons.includes(reason)) {
    return { error: "Выберите причину жалобы", values };
  }
  if (comment.length > MAX_REPORT_COMMENT) {
    return {
      error: `Комментарий должен быть не длиннее ${MAX_REPORT_COMMENT} символов`,
      values,
    };
  }
  if (reason === "other" && comment.length < 5) {
    return { error: "Опишите, что не так, в комментарии", values };
  }

  const db = getDb();
  let target: { listingId: string } | { targetUserId: string };
  if (typeof listingId === "string" && isUuid(listingId)) {
    const [listing] = await db
      .select({ ownerId: listings.userId })
      .from(listings)
      .where(eq(listings.id, listingId))
      .limit(1);
    if (!listing) return { error: "Объявление не найдено", values };
    if (listing.ownerId === user.id) {
      return { error: "Нельзя пожаловаться на своё объявление", values };
    }
    target = { listingId };
  } else if (typeof targetUserId === "string" && isUuid(targetUserId)) {
    if (targetUserId === user.id) {
      return { error: "Нельзя пожаловаться на себя", values };
    }
    const [found] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.id, targetUserId))
      .limit(1);
    if (!found) return { error: "Пользователь не найден", values };
    target = { targetUserId };
  } else {
    return { error: "Не указано, на что жалоба", values };
  }

  // Повторная жалоба на то же самое, пока первая не разобрана, не нужна.
  const [duplicate] = await db
    .select({ id: reports.id })
    .from(reports)
    .where(
      and(
        eq(reports.reporterId, user.id),
        isNull(reports.resolvedAt),
        "listingId" in target
          ? eq(reports.listingId, target.listingId)
          : eq(reports.targetUserId, target.targetUserId),
      ),
    )
    .limit(1);
  if (duplicate) return { sent: true };

  const [{ recent }] = await db
    .select({ recent: sql<number>`count(*)::int` })
    .from(reports)
    .where(
      and(
        eq(reports.reporterId, user.id),
        gt(reports.createdAt, sql`now() - interval '1 day'`),
      ),
    );
  if (recent >= REPORTS_PER_DAY) {
    return {
      error: "Слишком много жалоб за сутки. Попробуйте завтра.",
      values,
    };
  }

  await db.insert(reports).values({
    reporterId: user.id,
    reason,
    comment: comment || null,
    ...target,
  });
  return { sent: true };
}
