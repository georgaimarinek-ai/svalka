export const listingTypes = ["free", "sale"] as const;
export type ListingType = (typeof listingTypes)[number];

export const listingConditions = ["new", "good", "used", "broken"] as const;
export type ListingCondition = (typeof listingConditions)[number];

export const listingStatuses = ["active", "reserved", "sold", "given"] as const;
export type ListingStatus = (typeof listingStatuses)[number];

export const conditionLabels: Record<ListingCondition, string> = {
  new: "Новое",
  good: "Хорошее",
  used: "Б/у",
  broken: "Требует ремонта",
};

export const statusLabels: Record<ListingStatus, string> = {
  active: "Активно",
  reserved: "Забронировано",
  sold: "Продано",
  given: "Отдано",
};

/** Данные для карточки в ленте. */
export type ListingSummary = {
  id: string;
  title: string;
  categorySlug: string;
  city: string;
  condition: ListingCondition;
  type: ListingType;
  /** Цена в рублях. Только для типа «продам». */
  price: number | null;
  status: ListingStatus;
  /** Скрыто модератором: видят только автор и модератор. */
  hidden: boolean;
  createdAt: Date;
  /** Адрес первого фото или null, если фото нет. */
  coverUrl: string | null;
};

export const MAX_PRICE = 10_000_000;
