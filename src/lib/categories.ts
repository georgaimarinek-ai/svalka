export type Category = {
  slug: string;
  name: string;
  icon: string;
};

export const categories: Category[] = [
  { slug: "furniture", name: "Мебель", icon: "🛋️" },
  { slug: "appliances", name: "Бытовая техника", icon: "🧺" },
  { slug: "electronics", name: "Электроника", icon: "📱" },
  { slug: "clothes", name: "Одежда и обувь", icon: "👕" },
  { slug: "kids", name: "Детские товары", icon: "🧸" },
  { slug: "home", name: "Дом и сад", icon: "🪴" },
  { slug: "hobby", name: "Хобби и спорт", icon: "🚲" },
  { slug: "books", name: "Книги", icon: "📚" },
  { slug: "repair", name: "Ремонт и стройка", icon: "🧰" },
  { slug: "other", name: "Другое", icon: "📦" },
];

export function getCategory(slug: string): Category | undefined {
  return categories.find((category) => category.slug === slug);
}
