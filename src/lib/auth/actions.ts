"use server";

import { eq } from "drizzle-orm";
import { AuthError, CredentialsSignin } from "next-auth";
import { z } from "zod";
import { signIn, signOut } from "@/auth";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { hashPassword } from "./password";
import { loginSchema, registerSchema } from "./validation";

export type AuthFormState = {
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  values?: { name?: string; email?: string };
};

const AFTER_LOGIN = "/profile";

export async function login(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const raw = Object.fromEntries(formData);
  const values = { email: String(raw.email ?? "") };
  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
  }

  try {
    await signIn("credentials", { ...parsed.data, redirectTo: AFTER_LOGIN });
  } catch (error) {
    if (error instanceof CredentialsSignin && error.code === "blocked") {
      return {
        message:
          "Аккаунт заблокирован за нарушение правил площадки. Вход недоступен.",
        values,
      };
    }
    if (error instanceof AuthError) {
      return { message: "Неверный email или пароль", values };
    }
    throw error;
  }
  return {};
}

export async function register(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const raw = Object.fromEntries(formData);
  const values = { name: String(raw.name ?? ""), email: String(raw.email ?? "") };
  const parsed = registerSchema.safeParse(raw);
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
  }
  const { name, email, password } = parsed.data;
  const db = getDb();

  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);
  if (existing) {
    return {
      fieldErrors: { email: ["Этот email уже зарегистрирован"] },
      values,
    };
  }

  const inserted = await db
    .insert(users)
    .values({
      name,
      email,
      passwordHash: await hashPassword(password),
      consentAt: new Date(),
    })
    .onConflictDoNothing({ target: users.email })
    .returning({ id: users.id });
  if (inserted.length === 0) {
    return {
      fieldErrors: { email: ["Этот email уже зарегистрирован"] },
      values,
    };
  }

  await signIn("credentials", { email, password, redirectTo: AFTER_LOGIN });
  return {};
}

export async function logout() {
  await signOut({ redirectTo: "/" });
}
