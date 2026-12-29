import { getCategory } from "@/lib/categories";
import { listingConditions, MAX_PRICE, type ListingCondition } from "./types";

export const feedSorts = ["new", "cheap", "expensive"] as const;
export type FeedSort = (typeof feedSorts)[number];

export const sortLabels: Record<FeedSort, string> = {
  new: "Сначала новые",
  cheap: "Сначала дешёвые",
  expensive: "Сначала дорогие",
};

export type FeedFilters = {
  q: string;
  category: string;
  city: string;
  onlyFree: boolean;
  minPrice: number | null;
  maxPrice: number | null;
  /** Пустая строка: любое состояние. */
  condition: ListingCondition | "";
  sort: FeedSort;
  page: number;
};

export type RawSearchParams = Record<string, string | string[] | undefined>;

export const FEED_PAGE_SIZE = 24;
const MAX_PAGE = 50;

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

function parsePrice(value: string): number | null {
  const digits = value.replace(/\s/g, "");
  if (!/^\d{1,9}$/.test(digits)) return null;
  return Math.min(Number(digits), MAX_PRICE);
}

/** Разбирает параметры адреса ленты. Всё непонятное отбрасывает. */
export function parseFeedFilters(params: RawSearchParams): FeedFilters {
  const category = first(params.category);
  const sort = first(params.sort) as FeedSort;
  const condition = first(params.cond) as ListingCondition;
  const page = Number(first(params.page));
  return {
    q: first(params.q).slice(0, 100),
    category: getCategory(category) ? category : "",
    city: first(params.city).slice(0, 60),
    onlyFree: first(params.free) === "1",
    minPrice: parsePrice(first(params.min)),
    maxPrice: parsePrice(first(params.max)),
    condition: listingConditions.includes(condition) ? condition : "",
    sort: feedSorts.includes(sort) ? sort : "new",
    page: Number.isInteger(page) && page >= 1 ? Math.min(page, MAX_PAGE) : 1,
  };
}

/** Есть ли хоть один фильтр, кроме сортировки и страницы. */
export function hasActiveFilters(filters: FeedFilters): boolean {
  return Boolean(
    filters.q ||
      filters.category ||
      filters.city ||
      filters.onlyFree ||
      filters.condition ||
      filters.minPrice !== null ||
      filters.maxPrice !== null,
  );
}

/** Адрес ленты с этими фильтрами. Значения по умолчанию в адрес не попадают. */
export function feedHref(
  filters: FeedFilters,
  overrides: Partial<FeedFilters> = {},
): string {
  // Смена любого фильтра возвращает на первую страницу.
  const next = { ...filters, page: 1, ...overrides };
  const params = new URLSearchParams();
  if (next.q) params.set("q", next.q);
  if (next.category) params.set("category", next.category);
  if (next.city) params.set("city", next.city);
  if (next.onlyFree) params.set("free", "1");
  if (next.minPrice !== null) params.set("min", String(next.minPrice));
  if (next.maxPrice !== null) params.set("max", String(next.maxPrice));
  if (next.condition) params.set("cond", next.condition);
  if (next.sort !== "new") params.set("sort", next.sort);
  if (next.page > 1) params.set("page", String(next.page));
  const query = params.toString();
  return query ? `/?${query}` : "/";
}
