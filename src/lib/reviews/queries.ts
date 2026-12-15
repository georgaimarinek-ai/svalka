import "server-only";
import { sql } from "drizzle-orm";
import { getDb } from "@/db";
import { isUuid } from "@/lib/listings/ids";

export type UserRating = {
  count: number;
  /** Средняя оценка с одним знаком после запятой или null, если отзывов нет. */
  average: number | null;
};

/** Отзывы заблокированных авторов не показываем и в рейтинге не считаем. */
const fromActiveAuthor = sql`not exists (
  select 1 from users a where a.id = r.author_id and a.blocked_at is not null
)`;

export async function getUserRating(userId: string): Promise<UserRating> {
  if (!isUuid(userId)) return { count: 0, average: null };
  const result = await getDb().execute<UserRating>(sql`
    select count(*)::int as count,
      round(avg(r.rating), 1)::float as average
    from reviews r
    where r.target_id = ${userId} and ${fromActiveAuthor}
  `);
  return result.rows[0] ?? { count: 0, average: null };
}

export type UserReview = {
  id: string;
  authorId: string;
  authorName: string;
  listingTitle: string;
  rating: number;
  body: string | null;
  createdAt: Date;
};

/** Отзывы о пользователе, новые сверху. */
export async function getUserReviews(userId: string): Promise<UserReview[]> {
  if (!isUuid(userId)) return [];
  const result = await getDb().execute<
    Omit<UserReview, "createdAt"> & { createdAt: string }
  >(sql`
    select r.id, a.id as "authorId", a.name as "authorName",
      r.listing_title as "listingTitle", r.rating, r.body,
      r.created_at as "createdAt"
    from reviews r
    join users a on a.id = r.author_id
    where r.target_id = ${userId} and ${fromActiveAuthor}
    order by r.created_at desc
    limit 100
  `);
  return result.rows.map((row) => ({
    ...row,
    createdAt: new Date(row.createdAt),
  }));
}

export type ReviewDeal = {
  listingId: string;
  listingTitle: string;
  targetId: string;
  /** Этот пользователь уже оставил отзыв по этой сделке. */
  reviewed: boolean;
};

/**
 * Сделка, по которой участник переписки может оставить отзыв собеседнику.
 * Условия: объявление закрыто («продано» или «отдано») и в переписке
 * писали обе стороны. Иначе null.
 */
export async function getReviewDeal(
  conversationId: string,
  userId: string,
): Promise<ReviewDeal | null> {
  if (!isUuid(conversationId)) return null;
  const result = await getDb().execute<ReviewDeal>(sql`
    select l.id as "listingId", l.title as "listingTitle",
      other.id as "targetId",
      exists (
        select 1 from reviews r
        where r.author_id = ${userId} and r.target_id = other.id
          and r.listing_id = l.id
      ) as reviewed
    from conversations c
    join listings l on l.id = c.listing_id
    join users other
      on other.id = case when c.buyer_id = ${userId} then c.seller_id else c.buyer_id end
    where c.id = ${conversationId}
      and (c.buyer_id = ${userId} or c.seller_id = ${userId})
      and l.status in ('sold', 'given')
      and other.blocked_at is null
      and exists (select 1 from messages m
        where m.conversation_id = c.id and m.sender_id = c.buyer_id)
      and exists (select 1 from messages m
        where m.conversation_id = c.id and m.sender_id = c.seller_id)
    limit 1
  `);
  return result.rows[0] ?? null;
}
