import { z } from "zod";

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Введите корректный email").max(254));

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Введите пароль").max(200),
});

const password = z
  .string()
  .min(8, "Пароль должен быть не короче 8 символов")
  .max(200, "Пароль слишком длинный");

const code = z
  .string()
  .trim()
  .regex(/^\d{6}$/, "Введите 6 цифр из письма");

export const emailSchema = z.object({ email });

export const verifySchema = z.object({ email, code });

export const resetSchema = z.object({ email, code, password });

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Имя должно быть не короче 2 символов")
    .max(50, "Имя должно быть не длиннее 50 символов"),
  email,
  password,
  consent: z.literal("on", "Нужно согласие на обработку персональных данных"),
});
