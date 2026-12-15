import { emailSchema } from "./validation";

/** Достаёт адрес почты из параметров страницы; null, если его нет или он кривой. */
export async function readEmailParam(
  searchParams: Promise<Record<string, string | string[] | undefined>>,
): Promise<string | null> {
  const { email } = await searchParams;
  const parsed = emailSchema.safeParse({ email });
  return parsed.success ? parsed.data.email : null;
}
