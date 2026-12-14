export type ListingType = "free" | "sale";

export type ListingCondition = "new" | "good" | "used" | "broken";

export const conditionLabels: Record<ListingCondition, string> = {
  new: "Новое",
  good: "Хорошее",
  used: "Б/у",
  broken: "Требует ремонта",
};

export type Listing = {
  id: string;
  title: string;
  categorySlug: string;
  city: string;
  condition: ListingCondition;
  type: ListingType;
  /** Цена в рублях. Только для типа «продам». */
  price?: number;
  createdAt: string;
};

/**
 * Примеры объявлений для вёрстки ленты.
 * Будут заменены данными из базы, когда появится бэкенд.
 */
export const demoListings: Listing[] = [
  {
    id: "demo-1",
    title: "Диван-книжка, самовывоз",
    categorySlug: "furniture",
    city: "Москва",
    condition: "used",
    type: "free",
    createdAt: "2026-12-14",
  },
  {
    id: "demo-2",
    title: "Детский велосипед 16 дюймов",
    categorySlug: "hobby",
    city: "Казань",
    condition: "good",
    type: "sale",
    price: 1500,
    createdAt: "2026-12-13",
  },
  {
    id: "demo-3",
    title: "Коробка книг: классика и детективы",
    categorySlug: "books",
    city: "Санкт-Петербург",
    condition: "good",
    type: "free",
    createdAt: "2026-12-13",
  },
  {
    id: "demo-4",
    title: "Микроволновка Samsung",
    categorySlug: "appliances",
    city: "Екатеринбург",
    condition: "used",
    type: "sale",
    price: 900,
    createdAt: "2026-12-12",
  },
  {
    id: "demo-5",
    title: "Зимний комбинезон на 2 года",
    categorySlug: "kids",
    city: "Новосибирск",
    condition: "good",
    type: "sale",
    price: 500,
    createdAt: "2026-12-12",
  },
  {
    id: "demo-6",
    title: "Остатки ламината, 4 кв. м",
    categorySlug: "repair",
    city: "Москва",
    condition: "new",
    type: "free",
    createdAt: "2026-12-11",
  },
];
