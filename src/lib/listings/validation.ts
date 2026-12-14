import { z } from "zod";
import { categories } from "@/lib/categories";
import { listingConditions, listingTypes, MAX_PRICE } from "./types";

const categorySlugs = categories.map((category) => category.slug);

export const listingSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, "Название должно быть не короче 3 символов")
      .max(80, "Название должно быть не длиннее 80 символов"),
    description: z
      .string()
      .trim()
      .min(10, "Опишите вещь подробнее: хотя бы 10 символов")
      .max(3000, "Описание должно быть не длиннее 3000 символов"),
    categorySlug: z
      .string()
      .refine((slug) => categorySlugs.includes(slug), "Выберите категорию"),
    city: z
      .string()
      .trim()
      .min(2, "Укажите город")
      .max(60, "Слишком длинное название города"),
    district: z.string().trim().max(60, "Слишком длинное название района"),
    condition: z.enum(listingConditions, "Выберите состояние"),
    type: z.enum(listingTypes, "Выберите тип объявления"),
    price: z.string().trim(),
  })
  .transform((data, ctx) => {
    let price: number | null = null;
    if (data.type === "sale") {
      const digits = data.price.replace(/\s/g, "");
      const value = Number(digits);
      if (!/^\d+$/.test(digits) || value < 1) {
        ctx.addIssue({
          code: "custom",
          path: ["price"],
          message: "Укажите цену в рублях целым числом",
        });
        return z.NEVER;
      }
      if (value > MAX_PRICE) {
        ctx.addIssue({
          code: "custom",
          path: ["price"],
          message: "Цена не может быть больше 10 000 000 ₽",
        });
        return z.NEVER;
      }
      price = value;
    }
    return { ...data, district: data.district || null, price };
  });
