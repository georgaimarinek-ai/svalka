import { and, count, eq, isNull } from "drizzle-orm";
import { getDb } from "@/db";
import { listingPhotos } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";
import { MAX_PHOTO_BYTES } from "@/lib/photos/limits";
import {
  detectImage,
  savePhoto,
  StorageNotConfiguredError,
} from "@/lib/photos/storage";

/** Сколько загруженных, но не опубликованных фото может накопить пользователь. */
const MAX_PENDING_PHOTOS = 40;

function error(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return error("Войдите, чтобы загружать фото", 401);

  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (declaredLength > MAX_PHOTO_BYTES + 64 * 1024) {
    return error("Фото слишком большое", 413);
  }

  let file: FormDataEntryValue | null;
  try {
    file = (await request.formData()).get("file");
  } catch {
    return error("Не удалось прочитать файл", 400);
  }
  if (!(file instanceof File)) return error("Файл не передан", 400);
  if (file.size > MAX_PHOTO_BYTES) return error("Фото слишком большое", 413);

  const bytes = Buffer.from(await file.arrayBuffer());
  const kind = detectImage(bytes);
  if (!kind) return error("Подойдут фото в формате JPEG, PNG или WebP", 415);

  const db = getDb();
  const [pending] = await db
    .select({ value: count() })
    .from(listingPhotos)
    .where(
      and(eq(listingPhotos.userId, user.id), isNull(listingPhotos.listingId)),
    );
  if (pending.value >= MAX_PENDING_PHOTOS) {
    return error("Слишком много загруженных фото. Попробуйте позже", 429);
  }

  let url: string;
  try {
    url = await savePhoto(user.id, bytes, kind);
  } catch (cause) {
    if (cause instanceof StorageNotConfiguredError) {
      return error("Хранилище фото не настроено", 503);
    }
    console.error("Не удалось сохранить фото", cause);
    return error("Не удалось сохранить фото. Попробуйте ещё раз", 502);
  }

  const [photo] = await db
    .insert(listingPhotos)
    .values({ userId: user.id, url })
    .returning({ id: listingPhotos.id, url: listingPhotos.url });

  return Response.json(photo, { status: 201 });
}
