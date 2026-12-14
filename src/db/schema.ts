import {
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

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

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  /** Всегда в нижнем регистре. */
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  name: text("name").notNull(),
  city: text("city"),
  /** Когда пользователь дал согласие на обработку персональных данных. */
  consentAt: timestamp("consent_at", { withTimezone: true }).notNull(),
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
