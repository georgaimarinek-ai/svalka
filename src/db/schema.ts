import {
  check,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const listingType = pgEnum("listing_type", ["free", "sale"]);

export const listingCondition = pgEnum("listing_condition", [
  "new",
  "good",
  "used",
  "broken",
]);

export const listingStatus = pgEnum("listing_status", [
  "active",
  "reserved",
  "sold",
  "given",
]);

export const reportReason = pgEnum("report_reason", [
  "prohibited",
  "fraud",
  "junk",
  "spam",
  "other",
]);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  /** Всегда в нижнем регистре. */
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  name: text("name").notNull(),
  city: text("city"),
  /** Когда пользователь дал согласие на обработку персональных данных. */
  consentAt: timestamp("consent_at", { withTimezone: true }).notNull(),
  /** Заполнено, если модератор заблокировал пользователя. */
  blockedAt: timestamp("blocked_at", { withTimezone: true }),
  blockedReason: text("blocked_reason"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const listings = pgTable(
  "listings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description").notNull(),
    categorySlug: text("category_slug").notNull(),
    city: text("city").notNull(),
    district: text("district"),
    condition: listingCondition("condition").notNull(),
    type: listingType("type").notNull(),
    /** Цена в рублях. Только для типа «продам». */
    price: integer("price"),
    status: listingStatus("status").notNull().default("active"),
    /** Заполнено, если модератор скрыл объявление. Автор снять не может. */
    hiddenAt: timestamp("hidden_at", { withTimezone: true }),
    hiddenReason: text("hidden_reason"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("listings_feed_idx").on(table.status, table.createdAt),
    index("listings_user_idx").on(table.userId),
    index("listings_category_idx").on(table.categorySlug),
    index("listings_city_idx").on(table.city),
    // Полнотекстовый поиск по названию и описанию с русской морфологией.
    // Выражение должно совпадать с тем, что в запросе ленты.
    index("listings_search_idx").using(
      "gin",
      sql`to_tsvector('russian', ${table.title} || ' ' || ${table.description})`,
    ),
  ],
);

export const listingPhotos = pgTable(
  "listing_photos",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Кто загрузил. Привязать фото к объявлению может только он. */
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** Пусто, пока фото загружено, но объявление ещё не опубликовано. */
    listingId: uuid("listing_id").references(() => listings.id, {
      onDelete: "cascade",
    }),
    url: text("url").notNull(),
    /** Порядок показа, 0 — обложка. */
    position: integer("position").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("listing_photos_listing_idx").on(table.listingId, table.position),
    index("listing_photos_user_idx").on(table.userId),
  ],
);

export const favorites = pgTable(
  "favorites",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    listingId: uuid("listing_id")
      .notNull()
      .references(() => listings.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.listingId] }),
    index("favorites_listing_idx").on(table.listingId),
  ],
);

/** Переписка покупателя с автором по одному объявлению. */
export const conversations = pgTable(
  "conversations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    listingId: uuid("listing_id")
      .notNull()
      .references(() => listings.id, { onDelete: "cascade" }),
    /** Кто написал первым. */
    buyerId: uuid("buyer_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** Автор объявления. */
    sellerId: uuid("seller_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** До какого момента каждая сторона прочитала переписку. */
    buyerReadAt: timestamp("buyer_read_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    sellerReadAt: timestamp("seller_read_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    lastMessageAt: timestamp("last_message_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique("conversations_listing_buyer_uq").on(table.listingId, table.buyerId),
    index("conversations_buyer_idx").on(table.buyerId, table.lastMessageAt),
    index("conversations_seller_idx").on(table.sellerId, table.lastMessageAt),
  ],
);

export const messages = pgTable(
  "messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    conversationId: uuid("conversation_id")
      .notNull()
      .references(() => conversations.id, { onDelete: "cascade" }),
    senderId: uuid("sender_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("messages_conversation_idx").on(table.conversationId, table.createdAt),
  ],
);

/** Жалоба на объявление или на пользователя: заполнено ровно одно из двух. */
export const reports = pgTable(
  "reports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reporterId: uuid("reporter_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    listingId: uuid("listing_id").references(() => listings.id, {
      onDelete: "cascade",
    }),
    targetUserId: uuid("target_user_id").references(() => users.id, {
      onDelete: "cascade",
    }),
    reason: reportReason("reason").notNull(),
    comment: text("comment"),
    /** Пусто, пока модератор не разобрал жалобу. */
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("reports_open_idx").on(table.resolvedAt, table.createdAt),
    index("reports_reporter_idx").on(table.reporterId, table.createdAt),
    index("reports_listing_idx").on(table.listingId),
    index("reports_target_user_idx").on(table.targetUserId),
    check(
      "reports_one_target",
      sql`(${table.listingId} is null) <> (${table.targetUserId} is null)`,
    ),
  ],
);

/** Отзыв одного участника сделки о другом. Один на пару и объявление. */
export const reviews = pgTable(
  "reviews",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    authorId: uuid("author_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    targetId: uuid("target_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** Отзыв остаётся, даже если объявление удалено. */
    listingId: uuid("listing_id").references(() => listings.id, {
      onDelete: "set null",
    }),
    /** Название объявления на момент отзыва. */
    listingTitle: text("listing_title").notNull(),
    /** Оценка от 1 до 5. */
    rating: integer("rating").notNull(),
    body: text("body"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique("reviews_author_target_listing_uq").on(
      table.authorId,
      table.targetId,
      table.listingId,
    ),
    index("reviews_target_idx").on(table.targetId, table.createdAt),
    check("reviews_rating_range", sql`${table.rating} between 1 and 5`),
  ],
);
