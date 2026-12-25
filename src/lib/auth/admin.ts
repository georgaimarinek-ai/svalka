import "server-only";

/**
 * Модераторы задаются переменной окружения ADMIN_EMAILS: адреса через запятую.
 * Почта при регистрации не подтверждается, поэтому в переменную вписывать
 * только адрес, с которым владелец уже зарегистрирован на сайте.
 */
export function isAdminEmail(email: string): boolean {
  const admins = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  return admins.includes(email.toLowerCase());
}
