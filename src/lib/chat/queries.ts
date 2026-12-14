import "server-only";
import { sql } from "drizzle-orm";
import { getDb } from "@/db";
import { isUuid } from "@/lib/listings/ids";
import type { ListingStatus, ListingType } from "@/lib/listings/types";

export type ConversationSummary = {
  id: string;
  listingId: string;
  listingTitle: string;
  listingStatus: ListingStatus;
  coverUrl: string | null;
  otherName: string;
  lastBody: string;
  lastFromMe: boolean;
  lastMessageAt: Date;
  unread: number;
};

/** До какого момента этот пользователь прочитал переписку c. */
const myReadAt = (userId: string) =>
  sql`case when c.buyer_id = ${userId} then c.buyer_read_at else c.seller_read_at end`;

/** Переписки пользователя, в которых есть хотя бы одно сообщение. */
export async function getConversations(
  userId: string,
): Promise<ConversationSummary[]> {
  const result = await getDb().execute<
    Omit<ConversationSummary, "lastMessageAt"> & { lastMessageAt: string }
  >(sql`
    select
      c.id,
      l.id as "listingId",
      l.title as "listingTitle",
      l.status as "listingStatus",
      (select p.url from listing_photos p
        where p.listing_id = l.id order by p.position limit 1) as "coverUrl",
      u.name as "otherName",
      last.body as "lastBody",
      last.sender_id = ${userId} as "lastFromMe",
      c.last_message_at as "lastMessageAt",
      (select count(*)::int from messages m
        where m.conversation_id = c.id
          and m.sender_id <> ${userId}
          and m.created_at > ${myReadAt(userId)}) as unread
    from conversations c
    join listings l on l.id = c.listing_id
    join users u
      on u.id = case when c.buyer_id = ${userId} then c.seller_id else c.buyer_id end
    join lateral (
      select m.body, m.sender_id from messages m
      where m.conversation_id = c.id
      order by m.created_at desc limit 1
    ) last on true
    where c.buyer_id = ${userId} or c.seller_id = ${userId}
    order by c.last_message_at desc
    limit 100
  `);
  // Сырые запросы Drizzle отдают время строкой, а не Date.
  return result.rows.map((row) => ({
    ...row,
    lastMessageAt: new Date(row.lastMessageAt),
  }));
}

/** Сколько переписок с непрочитанными сообщениями. */
export async function getUnreadCount(userId: string): Promise<number> {
  const result = await getDb().execute<{ count: number }>(sql`
    select count(*)::int as count
    from conversations c
    where (c.buyer_id = ${userId} or c.seller_id = ${userId})
      and exists (
        select 1 from messages m
        where m.conversation_id = c.id
          and m.sender_id <> ${userId}
          and m.created_at > ${myReadAt(userId)}
      )
  `);
  return result.rows[0]?.count ?? 0;
}

export type ConversationDetails = {
  id: string;
  listingId: string;
  listingTitle: string;
  listingStatus: ListingStatus;
  listingType: ListingType;
  listingPrice: number | null;
  coverUrl: string | null;
  otherId: string;
  otherName: string;
};

/** Переписка, если пользователь в ней участвует. Иначе null. */
export async function getConversation(
  id: string,
  userId: string,
): Promise<ConversationDetails | null> {
  if (!isUuid(id)) return null;
  const result = await getDb().execute<ConversationDetails>(sql`
    select
      c.id,
      l.id as "listingId",
      l.title as "listingTitle",
      l.status as "listingStatus",
      l.type as "listingType",
      l.price as "listingPrice",
      (select p.url from listing_photos p
        where p.listing_id = l.id order by p.position limit 1) as "coverUrl",
      u.id as "otherId",
      u.name as "otherName"
    from conversations c
    join listings l on l.id = c.listing_id
    join users u
      on u.id = case when c.buyer_id = ${userId} then c.seller_id else c.buyer_id end
    where c.id = ${id} and (c.buyer_id = ${userId} or c.seller_id = ${userId})
    limit 1
  `);
  return result.rows[0] ?? null;
}

export type ChatMessage = {
  id: string;
  body: string;
  fromMe: boolean;
  createdAt: Date;
};

const MESSAGES_SHOWN = 200;

/** Последние сообщения переписки в порядке от старых к новым. */
export async function getMessages(
  conversationId: string,
  userId: string,
): Promise<ChatMessage[]> {
  const result = await getDb().execute<
    Omit<ChatMessage, "createdAt"> & { createdAt: string }
  >(sql`
    select m.id, m.body, m.sender_id = ${userId} as "fromMe",
      m.created_at as "createdAt"
    from messages m
    where m.conversation_id = ${conversationId}
    order by m.created_at desc
    limit ${MESSAGES_SHOWN}
  `);
  return result.rows
    .map((row) => ({ ...row, createdAt: new Date(row.createdAt) }))
    .reverse();
}
