import {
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

export const emailCodePurpose = pgEnum("email_code_purpose", [
  "verify",
  "reset",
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
  /** Когда почта подтверждена кодом из письма. Пусто — ещё не подтверждена. */
  emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/**
 * Одноразовые коды из писем: подтверждение почты и сброс пароля.
 * На пользователя и назначение хранится один код, новый заменяет старый.
 */
export const emailCodes = pgTable(
  "email_codes",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    purpose: emailCodePurpose("purpose").notNull(),
    /** HMAC кода, сам код не хранится. */
    codeHash: text("code_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    /** Сколько раз код вводили неверно. */
    attempts: integer("attempts").notNull().default(0),
    /** Когда отправлено письмо: по этому времени ограничиваем повторы. */
    sentAt: timestamp("sent_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.purpose] })],
);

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
