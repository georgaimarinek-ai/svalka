import "server-only";
import { sql } from "drizzle-orm";
import { getDb } from "@/db";
import type { ReportReason } from "@/lib/reports/types";

export type OpenReport = {
  id: string;
  reason: ReportReason;
  comment: string | null;
  createdAt: Date;
  reporterId: string;
  reporterName: string;
  /** Жалоба на объявление: само объявление и его автор. */
  listingId: string | null;
  listingTitle: string | null;
  listingHidden: boolean;
  /** Пользователь, на которого жалуются, или автор объявления. */
  userId: string;
  userName: string;
  userBlocked: boolean;
};

/** Неразобранные жалобы, старые сверху. */
export async function getOpenReports(): Promise<OpenReport[]> {
  const result = await getDb().execute<
    Omit<OpenReport, "createdAt"> & { createdAt: string }
  >(sql`
    select
      r.id, r.reason, r.comment, r.created_at as "createdAt",
      rep.id as "reporterId", rep.name as "reporterName",
      l.id as "listingId", l.title as "listingTitle",
      l.hidden_at is not null as "listingHidden",
      u.id as "userId", u.name as "userName",
      u.blocked_at is not null as "userBlocked"
    from reports r
    join users rep on rep.id = r.reporter_id
    left join listings l on l.id = r.listing_id
    join users u on u.id = coalesce(r.target_user_id, l.user_id)
    where r.resolved_at is null
    order by r.created_at
    limit 200
  `);
  return result.rows.map((row) => ({
    ...row,
    createdAt: new Date(row.createdAt),
  }));
}

export async function getOpenReportCount(): Promise<number> {
  const result = await getDb().execute<{ count: number }>(
    sql`select count(*)::int as count from reports where resolved_at is null`,
  );
  return result.rows[0]?.count ?? 0;
}

export type HiddenListing = {
  id: string;
  title: string;
  reason: string | null;
  ownerId: string;
  ownerName: string;
};

export async function getHiddenListings(): Promise<HiddenListing[]> {
  const result = await getDb().execute<HiddenListing>(sql`
    select l.id, l.title, l.hidden_reason as reason,
      u.id as "ownerId", u.name as "ownerName"
    from listings l join users u on u.id = l.user_id
    where l.hidden_at is not null
    order by l.hidden_at desc
    limit 200
  `);
  return result.rows;
}

export type BlockedUser = {
  id: string;
  name: string;
  email: string;
  reason: string | null;
};

export async function getBlockedUsers(): Promise<BlockedUser[]> {
  const result = await getDb().execute<BlockedUser>(sql`
    select id, name, email, blocked_reason as reason
    from users
    where blocked_at is not null
    order by blocked_at desc
    limit 200
  `);
  return result.rows;
}
