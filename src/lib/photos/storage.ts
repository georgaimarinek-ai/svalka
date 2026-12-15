import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { del, put } from "@vercel/blob";

export type ImageKind = { ext: "jpg" | "png" | "webp"; contentType: string };

const LOCAL_DIR = path.join(process.cwd(), ".data", "uploads");
const LOCAL_PATH_PATTERN =
  /^listings\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|webp)$/;

/** Определяет формат по первым байтам файла, а не по имени или заголовку. */
export function detectImage(bytes: Buffer): ImageKind | null {
  if (bytes.length < 12) return null;
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { ext: "jpg", contentType: "image/jpeg" };
  }
  if (bytes.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"))) {
    return { ext: "png", contentType: "image/png" };
  }
  if (
    bytes.subarray(0, 4).toString("latin1") === "RIFF" &&
    bytes.subarray(8, 12).toString("latin1") === "WEBP"
  ) {
    return { ext: "webp", contentType: "image/webp" };
  }
  return null;
}

/** Локальная папка вместо Vercel Blob: только для разработки без токена. */
function isLocalStorage(): boolean {
  return !process.env.BLOB_READ_WRITE_TOKEN && !process.env.VERCEL;
}

export class StorageNotConfiguredError extends Error {}

/** Сохраняет фото и возвращает его публичный адрес. */
export async function savePhoto(
  userId: string,
  bytes: Buffer,
  kind: ImageKind,
): Promise<string> {
  const pathname = `listings/${userId}/${randomUUID()}.${kind.ext}`;

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const blob = await put(pathname, bytes, {
      access: "public",
      contentType: kind.contentType,
      cacheControlMaxAge: 365 * 24 * 60 * 60,
    });
    return blob.url;
  }

  if (!isLocalStorage()) {
    throw new StorageNotConfiguredError("Не задан BLOB_READ_WRITE_TOKEN");
  }
  const file = path.join(LOCAL_DIR, pathname);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, bytes);
  return `/uploads/${pathname}`;
}

/** Читает файл из локальной папки. В production с Vercel Blob не используется. */
export async function readLocalPhoto(
  pathname: string,
): Promise<{ bytes: Buffer; contentType: string } | null> {
  if (!isLocalStorage() || !LOCAL_PATH_PATTERN.test(pathname)) return null;
  try {
    const bytes = await readFile(path.join(LOCAL_DIR, pathname));
    const kind = detectImage(bytes);
    return kind ? { bytes, contentType: kind.contentType } : null;
  } catch {
    return null;
  }
}

/**
 * Удаляет файлы фото из хранилища. Ошибки не пробрасывает: запись в базе
 * уже удалена, а лишний файл никому не виден.
 */
export async function deletePhotos(urls: string[]): Promise<void> {
  if (urls.length === 0) return;
  try {
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      await del(urls.filter((url) => url.startsWith("https://")));
      return;
    }
    if (!isLocalStorage()) return;
    for (const url of urls) {
      const pathname = url.replace(/^\/uploads\//, "");
      if (!LOCAL_PATH_PATTERN.test(pathname)) continue;
      await unlink(path.join(LOCAL_DIR, pathname)).catch(() => {});
    }
  } catch (error) {
    console.error("Не удалось удалить фото из хранилища", error);
  }
}
