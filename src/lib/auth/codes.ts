import "server-only";
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { emailCodes } from "@/db/schema";
import { sendMail } from "@/lib/mail/send";

export type CodePurpose = "verify" | "reset";

export const CODE_LENGTH = 6;
const CODE_TTL_MINUTES = 15;
const MAX_ATTEMPTS = 5;
/** Как часто можно просить новое письмо. */
export const RESEND_COOLDOWN_SECONDS = 60;

function hashCode(userId: string, purpose: CodePurpose, code: string): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("Не задана переменная окружения AUTH_SECRET");
  return createHmac("sha256", secret)
    .update(`${userId}:${purpose}:${code}`)
    .digest("hex");
}

const subjects: Record<CodePurpose, string> = {
  verify: "Код подтверждения почты",
  reset: "Код для смены пароля",
};

const intros: Record<CodePurpose, string> = {
  verify: "Чтобы подтвердить почту на «Свалке», введите этот код:",
  reset: "Чтобы задать новый пароль на «Свалке», введите этот код:",
};

export type SendCodeResult = "sent" | "cooldown" | "failed";

/**
 * Создаёт новый код и отправляет письмо. Не чаще раза в минуту на адрес:
 * иначе через сайт можно было бы заваливать чужой ящик письмами.
 */
export async function sendCode(
  user: { id: string; email: string },
  purpose: CodePurpose,
): Promise<SendCodeResult> {
  const db = getDb();
  const code = String(randomInt(0, 10 ** CODE_LENGTH)).padStart(CODE_LENGTH, "0");
  const values = {
    userId: user.id,
    purpose,
    codeHash: hashCode(user.id, purpose, code),
    expiresAt: new Date(Date.now() + CODE_TTL_MINUTES * 60_000),
    attempts: 0,
    sentAt: new Date(),
  };

  // Одним запросом: вставить или заменить, только если прошла минута.
  const saved = await db
    .insert(emailCodes)
    .values(values)
    .onConflictDoUpdate({
      target: [emailCodes.userId, emailCodes.purpose],
      set: {
        codeHash: values.codeHash,
        expiresAt: values.expiresAt,
        attempts: 0,
        sentAt: values.sentAt,
      },
      setWhere: sql`${emailCodes.sentAt} < now() - make_interval(secs => ${RESEND_COOLDOWN_SECONDS})`,
    })
    .returning({ userId: emailCodes.userId });
  if (saved.length === 0) return "cooldown";

  const text = [
    intros[purpose],
    "",
    code,
    "",
    `Код действует ${CODE_TTL_MINUTES} минут.`,
    "Если вы ничего не запрашивали, просто не отвечайте на это письмо.",
  ].join("\n");
  const html = `<div style="font-family:Arial,sans-serif;font-size:16px;color:#1c1917">
<p>${intros[purpose]}</p>
<p style="font-size:32px;font-weight:bold;letter-spacing:6px;margin:16px 0">${code}</p>
<p>Код действует ${CODE_TTL_MINUTES} минут.</p>
<p style="color:#78716c;font-size:14px">Если вы ничего не запрашивали, просто не отвечайте на это письмо.</p>
</div>`;

  try {
    await sendMail({
      to: user.email,
      subject: `${code} — ${subjects[purpose]}`,
      text,
      html,
    });
  } catch (error) {
    console.error("Не удалось отправить письмо с кодом", error);
    // Письмо не ушло: убираем код, чтобы можно было сразу попробовать снова.
    await db
      .delete(emailCodes)
      .where(and(eq(emailCodes.userId, user.id), eq(emailCodes.purpose, purpose)));
    return "failed";
  }
  return "sent";
}

/**
 * Проверяет код и при успехе гасит его. После пяти неверных попыток
 * код перестаёт действовать, нужно запросить новый.
 */
export async function consumeCode(
  userId: string,
  purpose: CodePurpose,
  code: string,
): Promise<boolean> {
  if (!/^\d+$/.test(code) || code.length !== CODE_LENGTH) return false;
  const db = getDb();
  const key = and(eq(emailCodes.userId, userId), eq(emailCodes.purpose, purpose));

  // Сначала считаем попытку, потом сравниваем: параллельные запросы
  // не дадут перебрать больше MAX_ATTEMPTS вариантов.
  const [row] = await db
    .update(emailCodes)
    .set({ attempts: sql`${emailCodes.attempts} + 1` })
    .where(
      and(
        key,
        sql`${emailCodes.expiresAt} > now()`,
        sql`${emailCodes.attempts} < ${MAX_ATTEMPTS}`,
      ),
    )
    .returning({ codeHash: emailCodes.codeHash });
  if (!row) return false;

  const expected = Buffer.from(row.codeHash, "hex");
  const actual = Buffer.from(hashCode(userId, purpose, code), "hex");
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
    return false;
  }
  await db.delete(emailCodes).where(key);
  return true;
}
