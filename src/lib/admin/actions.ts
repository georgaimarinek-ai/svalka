"use server";

import { and, eq, inArray, isNull, or } from "drizzle-orm";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { listingPhotos, listings, reports, users } from "@/db/schema";
import { isAdminEmail } from "@/lib/auth/admin";
import { getCurrentUser } from "@/lib/auth/session";
import { isUuid } from "@/lib/listings/ids";
import { deletePhotos } from "@/lib/photos/storage";

const MAX_REASON = 300;

/** Все действия модерации доступны только владельцу площадки. */
async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!user.isAdmin) redirect("/");
  return user;
}

function readId(formData: FormData, name: string): string | null {
  const value = formData.get(name);
  return typeof value === "string" && isUuid(value) ? value : null;
}

function readReason(formData: FormData): string | null {
  const value = String(formData.get("reason") ?? "").trim();
  return value ? value.slice(0, MAX_REASON) : null;
}

/** Скрывает объявление: его видят только автор и модератор. */
export async function hideListing(formData: FormData): Promise<void> {
  await requireAdmin();
  const listingId = readId(formData, "listingId");
  if (!listingId) return;

  await getDb().transaction(async (tx) => {
    await tx
      .update(listings)
      .set({ hiddenAt: new Date(), hiddenReason: readReason(formData) })
      .where(eq(listings.id, listingId));
    await tx
      .update(reports)
      .set({ resolvedAt: new Date() })
      .where(and(eq(reports.listingId, listingId), isNull(reports.resolvedAt)));
  });
  refresh();
}

export async function restoreListing(formData: FormData): Promise<void> {
  await requireAdmin();
  const listingId = readId(formData, "listingId");
  if (!listingId) return;
  await getDb()
    .update(listings)
    .set({ hiddenAt: null, hiddenReason: null })
    .where(eq(listings.id, listingId));
  refresh();
}

/** Удаляет объявление навсегда вместе с фото, перепиской и жалобами. */
export async function deleteListing(formData: FormData): Promise<void> {
  await requireAdmin();
  const listingId = readId(formData, "listingId");
  if (!listingId) return;

  const db = getDb();
  const photos = await db
    .select({ url: listingPhotos.url })
    .from(listingPhotos)
    .where(eq(listingPhotos.listingId, listingId));
  await db.delete(listings).where(eq(listings.id, listingId));
  await deletePhotos(photos.map((photo) => photo.url));
  redirect("/admin");
}

/** Блокирует пользователя: он не может войти, его объявления не видны. */
export async function blockUser(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const userId = readId(formData, "userId");
  if (!userId || userId === admin.id) return;

  const db = getDb();
  const [target] = await db
    .select({ email: users.email })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  // Модератора заблокировать нельзя: иначе можно остаться без доступа.
  if (!target || isAdminEmail(target.email)) return;

  await db.transaction(async (tx) => {
    await tx
      .update(users)
      .set({ blockedAt: new Date(), blockedReason: readReason(formData) })
      .where(eq(users.id, userId));
    // Жалобы на самого пользователя и на его объявления считаем разобранными.
    const owned = tx
      .select({ id: listings.id })
      .from(listings)
      .where(eq(listings.userId, userId));
    await tx
      .update(reports)
      .set({ resolvedAt: new Date() })
      .where(
        and(
          isNull(reports.resolvedAt),
          or(
            eq(reports.targetUserId, userId),
            inArray(reports.listingId, owned),
          ),
        ),
      );
  });
  refresh();
}

export async function unblockUser(formData: FormData): Promise<void> {
  await requireAdmin();
  const userId = readId(formData, "userId");
  if (!userId) return;
  await getDb()
    .update(users)
    .set({ blockedAt: null, blockedReason: null })
    .where(eq(users.id, userId));
  refresh();
}

/** Закрывает жалобу без мер: нарушения нет. */
export async function dismissReport(formData: FormData): Promise<void> {
  await requireAdmin();
  const reportId = readId(formData, "reportId");
  if (!reportId) return;
  await getDb()
    .update(reports)
    .set({ resolvedAt: new Date() })
    .where(and(eq(reports.id, reportId), isNull(reports.resolvedAt)));
  refresh();
}
