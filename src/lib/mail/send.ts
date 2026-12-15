import "server-only";
import nodemailer, { type Transporter } from "nodemailer";

/**
 * Почта отправляется через SMTP любого сервиса (Яндекс, Mail.ru,
 * Unisender Go, Resend): достаточно поменять переменные окружения.
 */
type MailConfig = {
  host: string;
  port: number;
  user: string;
  password: string;
  from: string;
};

function readConfig(): MailConfig | null {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const password = process.env.SMTP_PASSWORD;
  if (!host || !user || !password) return null;
  return {
    host,
    port: Number(process.env.SMTP_PORT) || 465,
    user,
    password,
    from: process.env.MAIL_FROM || `Свалка <${user}>`,
  };
}

/** Пока почта не настроена, сайт работает как раньше: без кодов. */
export function isMailConfigured(): boolean {
  return readConfig() !== null;
}

const globalForMail = globalThis as unknown as { svalkaMailer?: Transporter };

function getTransporter(config: MailConfig): Transporter {
  if (!globalForMail.svalkaMailer) {
    globalForMail.svalkaMailer = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.port === 465,
      auth: { user: config.user, pass: config.password },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    });
  }
  return globalForMail.svalkaMailer;
}

export async function sendMail(message: {
  to: string;
  subject: string;
  text: string;
  html: string;
}): Promise<void> {
  const config = readConfig();
  if (!config) throw new Error("Почта не настроена: нет SMTP_HOST, SMTP_USER, SMTP_PASSWORD");
  await getTransporter(config).sendMail({ from: config.from, ...message });
}
