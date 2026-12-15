export type Category = {
  slug: string;
  name: string;
  icon: string;
  /** Мягкий фон плитки категории и заглушки вместо фото. */
  tint: string;
};

export const categories: Category[] = [
  { slug: "furniture", name: "Мебель", icon: "🛋️", tint: "#e9dcc9" },
  { slug: "appliances", name: "Бытовая техника", icon: "🧺", tint: "#d5ddea" },
  { slug: "electronics", name: "Электроника", icon: "📱", tint: "#f3d9cf" },
  { slug: "clothes", name: "Одежда и обувь", icon: "👕", tint: "#d9e3ee" },
  { slug: "kids", name: "Детские товары", icon: "🧸", tint: "#f6dfc4" },
  { slug: "home", name: "Дом и сад", icon: "🪴", tint: "#d3e5c8" },
  { slug: "hobby", name: "Хобби и спорт", icon: "🚲", tint: "#cfe0d6" },
  { slug: "books", name: "Книги", icon: "📚", tint: "#eadfb8" },
  { slug: "repair", name: "Ремонт и стройка", icon: "🧰", tint: "#e3d8d0" },
  { slug: "other", name: "Другое", icon: "📦", tint: "#ece3d3" },
];

export function getCategory(slug: string): Category | undefined {
  return categories.find((category) => category.slug === slug);
}

export const defaultTint = "#ece3d3";
