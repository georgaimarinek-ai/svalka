"use server";

import { and, eq, gt, or, sql } from "drizzle-orm";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { conversations, listings, messages } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";
import { isUuid } from "@/lib/listings/ids";
import { publiclyVisible } from "@/lib/listings/queries";
import {
  CONVERSATIONS_PER_HOUR,
  MAX_MESSAGE_LENGTH,
  MESSAGES_PER_MINUTE,
} from "./limits";

/** Открывает переписку с автором объявления, при необходимости создаёт её. */
export async function startConversation(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const listingId = formData.get("listingId");
  if (typeof listingId !== "string" || !isUuid(listingId)) return;

  const db = getDb();
  const [listing] = await db
    .select({ id: listings.id, sellerId: listings.userId })
    .from(listings)
    .where(and(eq(listings.id, listingId), publiclyVisible))
    .limit(1);
  // Самому себе писать нельзя.
  if (!listing || listing.sellerId === user.id) return;

  const mine = and(
    eq(conversations.listingId, listingId),
    eq(conversations.buyerId, user.id),
  );
  let [conversation] = await db
    .select({ id: conversations.id })
    .from(conversations)
    .where(mine)
    .limit(1);

  if (!conversation) {
    // Защита от рассылок: лимит на новые переписки.
    const [{ recent }] = await db
      .select({ recent: sql<number>`count(*)::int` })
      .from(conversations)
      .where(
        and(
          eq(conversations.buyerId, user.id),
          gt(conversations.createdAt, sql`now() - interval '1 hour'`),
        ),
      );
    if (recent >= CONVERSATIONS_PER_HOUR) {
      redirect(`/listings/${listingId}?limit=chats`);
    }
    await db
      .insert(conversations)
      .values({ listingId, buyerId: user.id, sellerId: listing.sellerId })
      .onConflictDoNothing();
    [conversation] = await db
      .select({ id: conversations.id })
      .from(conversations)
      .where(mine)
      .limit(1);
  }
  if (!conversation) return;
  redirect(`/chats/${conversation.id}`);
}

export type SendMessageState = {
  error?: string;
  /** Текст, который не удалось отправить: возвращаем его в поле ввода. */
  draft?: string;
  /** Меняется после каждой успешной отправки: по нему форма очищается. */
  sentAt?: number;
};

export async function sendMessage(
  _prev: SendMessageState,
  formData: FormData,
): Promise<SendMessageState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const conversationId = formData.get("conversationId");
  const rawBody = formData.get("body");
  if (typeof conversationId !== "string" || !isUuid(conversationId)) {
    return { error: "Переписка не найдена" };
  }
  const body = typeof rawBody === "string" ? rawBody.trim() : "";
  if (!body) return { error: "Напишите сообщение" };
  if (body.length > MAX_MESSAGE_LENGTH) {
    return {
      error: `Сообщение должно быть не длиннее ${MAX_MESSAGE_LENGTH} символов`,
      draft: body,
    };
  }

  const db = getDb();
  // Писать могут только два участника переписки.
  const [conversation] = await db
    .select({ id: conversations.id, buyerId: conversations.buyerId })
    .from(conversations)
    .where(
      and(
        eq(conversations.id, conversationId),
        or(
          eq(conversations.buyerId, user.id),
          eq(conversations.sellerId, user.id),
        ),
      ),
    )
    .limit(1);
  if (!conversation) return { error: "Переписка не найдена" };

  const [{ recent }] = await db
    .select({ recent: sql<number>`count(*)::int` })
    .from(messages)
    .where(
      and(
        eq(messages.senderId, user.id),
        gt(messages.createdAt, sql`now() - interval '1 minute'`),
      ),
    );
  if (recent >= MESSAGES_PER_MINUTE) {
    return { error: "Слишком много сообщений. Подождите минуту.", draft: body };
  }

  await db.transaction(async (tx) => {
    await tx
      .insert(messages)
      .values({ conversationId, senderId: user.id, body });
    // Своё сообщение отправитель уже видел.
    await tx
      .update(conversations)
      .set({
        lastMessageAt: sql`now()`,
        ...(conversation.buyerId === user.id
          ? { buyerReadAt: sql`now()` }
          : { sellerReadAt: sql`now()` }),
      })
      .where(eq(conversations.id, conversationId));
  });

  refresh();
  return { sentAt: Date.now() };
}

/** Отмечает переписку прочитанной. Вызывается, пока она открыта на экране. */
export async function markRead(conversationId: string): Promise<void> {
  const user = await getCurrentUser();
  if (!user || !isUuid(conversationId)) return;
  await getDb()
    .update(conversations)
    .set({
      buyerReadAt: sql`case when ${conversations.buyerId} = ${user.id} then now() else ${conversations.buyerReadAt} end`,
      sellerReadAt: sql`case when ${conversations.sellerId} = ${user.id} then now() else ${conversations.sellerReadAt} end`,
    })
    .where(
      and(
        eq(conversations.id, conversationId),
        or(
          eq(conversations.buyerId, user.id),
          eq(conversations.sellerId, user.id),
        ),
      ),
    );
}
