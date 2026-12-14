import "server-only";
import { io } from "next/cache";
import { auth } from "@/auth";

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
};

/**
 * Текущий пользователь или null. Читает cookie сессии, поэтому вызывать
 * только внутри <Suspense> или в серверных действиях.
 */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  // Auth.js обращается к crypto до чтения запроса: явно выводим из пререндера.
  await io();
  const session = await auth();
  const user = session?.user;
  if (!user?.id || !user.email) return null;
  return { id: user.id, name: user.name ?? "", email: user.email };
}
