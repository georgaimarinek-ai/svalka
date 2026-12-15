"use server";

import { eq } from "drizzle-orm";
import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { z } from "zod";
import { signIn, signOut } from "@/auth";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { isMailConfigured } from "@/lib/mail/send";
import { consumeCode, sendCode } from "./codes";
import { hashPassword, verifyPassword } from "./password";
import {
  emailSchema,
  loginSchema,
  registerSchema,
  resetSchema,
  verifySchema,
} from "./validation";

export type AuthFormState = {
  message?: string;
  /** Не ошибка, а подсказка: например, «письмо отправлено». */
  notice?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  values?: { name?: string; email?: string };
};

const AFTER_LOGIN = "/profile";
const MAIL_FAILED = "Не удалось отправить письмо. Попробуйте ещё раз чуть позже.";
const MAIL_OFF = "Отправка писем на сайте пока не настроена.";

function pageWithEmail(path: string, email: string): string {
  return `${path}?email=${encodeURIComponent(email)}`;
}

async function findUser(email: string) {
  const [user] = await getDb()
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);
  return user;
}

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

  // Пароль верный, но почта не подтверждена: шлём код и ведём его вводить.
  if (isMailConfigured()) {
    const user = await findUser(parsed.data.email);
    if (
      user &&
      !user.emailVerifiedAt &&
      (await verifyPassword(parsed.data.password, user.passwordHash))
    ) {
      const sent = await sendCode(user, "verify");
      if (sent === "failed") return { message: MAIL_FAILED, values };
      redirect(pageWithEmail("/verify", user.email));
    }
  }

  try {
    await signIn("credentials", { ...parsed.data, redirectTo: AFTER_LOGIN });
  } catch (error) {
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
  const mailOn = isMailConfigured();
  const taken = {
    fieldErrors: { email: ["Этот email уже зарегистрирован"] },
    values,
  };

  const passwordHash = await hashPassword(password);
  const existing = await findUser(email);
  let userId: string;
  if (existing) {
    // Незавершённую регистрацию можно начать заново: почту ещё никто
    // не подтвердил, значит и аккаунт пока ничей.
    if (existing.emailVerifiedAt || !mailOn) return taken;
    await db
      .update(users)
      .set({ name, passwordHash, consentAt: new Date() })
      .where(eq(users.id, existing.id));
    userId = existing.id;
  } else {
    const inserted = await db
      .insert(users)
      .values({
        name,
        email,
        passwordHash,
        consentAt: new Date(),
        // Пока почта не настроена, подтверждать нечем: считаем подтверждённой.
        emailVerifiedAt: mailOn ? null : new Date(),
      })
      .onConflictDoNothing({ target: users.email })
      .returning({ id: users.id });
    if (inserted.length === 0) return taken;
    userId = inserted[0].id;
  }

  if (!mailOn) {
    await signIn("credentials", { email, password, redirectTo: AFTER_LOGIN });
    return {};
  }

  const sent = await sendCode({ id: userId, email }, "verify");
  if (sent === "failed") return { message: MAIL_FAILED, values };
  redirect(pageWithEmail("/verify", email));
}

/** Проверяет код из письма и сразу впускает на сайт. */
export async function verifyEmail(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const raw = Object.fromEntries(formData);
  const values = { email: String(raw.email ?? "") };
  const parsed = verifySchema.safeParse(raw);
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
  }

  try {
    await signIn("credentials", { ...parsed.data, redirectTo: AFTER_LOGIN });
  } catch (error) {
    if (error instanceof AuthError) {
      return {
        message: "Код не подошёл или устарел. Проверьте цифры или запросите новый.",
        values,
      };
    }
    throw error;
  }
  return {};
}

/** Повторная отправка кода подтверждения. */
export async function resendVerifyCode(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = emailSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { message: "Не удалось отправить код" };
  if (!isMailConfigured()) return { message: MAIL_OFF };

  const user = await findUser(parsed.data.email);
  if (user && !user.emailVerifiedAt) {
    const sent = await sendCode(user, "verify");
    if (sent === "failed") return { message: MAIL_FAILED };
    if (sent === "cooldown") {
      return { message: "Письмо уже отправлено. Новое можно запросить через минуту." };
    }
  }
  return { notice: "Отправили новый код. Проверьте почту и папку «Спам»." };
}

/** Шаг 1 восстановления пароля: отправляем код на почту. */
export async function requestPasswordReset(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const raw = Object.fromEntries(formData);
  const values = { email: String(raw.email ?? "") };
  const parsed = emailSchema.safeParse(raw);
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
  }
  if (!isMailConfigured()) return { message: MAIL_OFF, values };

  // Не раскрываем, есть ли такой адрес: дальше ведём в любом случае.
  const user = await findUser(parsed.data.email);
  if (user) {
    const sent = await sendCode(user, "reset");
    if (sent === "failed") return { message: MAIL_FAILED, values };
  }
  redirect(pageWithEmail("/reset", parsed.data.email));
}

/** Шаг 2 восстановления пароля: код из письма и новый пароль. */
export async function resetPassword(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const raw = Object.fromEntries(formData);
  const values = { email: String(raw.email ?? "") };
  const parsed = resetSchema.safeParse(raw);
  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
  }
  const { email, code, password } = parsed.data;

  const user = await findUser(email);
  if (!user || !(await consumeCode(user.id, "reset", code))) {
    return {
      message: "Код не подошёл или устарел. Проверьте цифры или запросите новый.",
      values,
    };
  }

  await getDb()
    .update(users)
    .set({
      passwordHash: await hashPassword(password),
      // Код пришёл на почту, значит она заодно подтверждена.
      emailVerifiedAt: user.emailVerifiedAt ?? new Date(),
    })
    .where(eq(users.id, user.id));

  await signIn("credentials", { email, password, redirectTo: AFTER_LOGIN });
  return {};
}

export async function logout() {
  await signOut({ redirectTo: "/" });
}
