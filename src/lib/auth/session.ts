import "server-only";
import { eq } from "drizzle-orm";
import { io } from "next/cache";
import { cache } from "react";
import { auth } from "@/auth";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { isAdminEmail } from "./admin";

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  /** Владелец площадки: email указан в переменной ADMIN_EMAILS. */
  isAdmin: boolean;
};

/** Один запрос к базе на страницу, сколько бы раз ни спросили пользователя. */
const loadUser = cache(async (id: string) => {
  const [row] = await getDb()
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      blockedAt: users.blockedAt,
    })
    .from(users)
    .where(eq(users.id, id))
    .limit(1);
  return row ?? null;
});

/**
 * Текущий пользователь или null. Читает cookie сессии, поэтому вызывать
 * только внутри <Suspense> или в серверных действиях.
 * Заблокированный или удалённый пользователь считается не вошедшим:
 * сессия живёт в cookie, поэтому блокировку сверяем с базой.
 */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  // Auth.js обращается к crypto до чтения запроса: явно выводим из пререндера.
  await io();
  const session = await auth();
  const id = session?.user?.id;
  if (!id) return null;
  const user = await loadUser(id);
  if (!user || user.blockedAt) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    isAdmin: isAdminEmail(user.email),
  };
}
