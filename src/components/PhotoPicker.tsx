"use client";

import { useRef, useState } from "react";
import { compressPhoto } from "@/lib/photos/compress";
import { MAX_PHOTOS } from "@/lib/photos/limits";

type Photo = { id: string; url: string };

export function PhotoPicker({
  onBusyChange,
}: {
  onBusyChange: (busy: boolean) => void;
}) {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [uploading, setUploading] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const free = MAX_PHOTOS - photos.length - uploading;

  async function uploadOne(file: File): Promise<Photo> {
    let blob: Blob;
    try {
      blob = await compressPhoto(file);
    } catch {
      throw new Error(`Не получилось прочитать «${file.name}» как фото`);
    }
    const body = new FormData();
    body.append("file", blob, "photo.jpg");
    const response = await fetch("/api/photos", { method: "POST", body });
    const data = await response.json().catch(() => null);
    if (!response.ok || !data?.id) {
      throw new Error(data?.error ?? "Не удалось загрузить фото");
    }
    return data as Photo;
  }

  async function addFiles(fileList: FileList | null) {
    const chosen = Array.from(fileList ?? []);
    if (inputRef.current) inputRef.current.value = "";
    if (chosen.length === 0) return;

    const files = chosen.slice(0, Math.max(free, 0));
    setError(
      chosen.length > files.length
        ? `Можно добавить не больше ${MAX_PHOTOS} фото`
        : null,
    );
    if (files.length === 0) return;

    setUploading((value) => value + files.length);
    onBusyChange(true);
    // По очереди: порядок фото сохраняется, а сеть телефона не перегружается.
    for (const file of files) {
      try {
        const photo = await uploadOne(file);
        setPhotos((current) => [...current, photo]);
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Ошибка загрузки");
      } finally {
        setUploading((value) => value - 1);
      }
    }
    onBusyChange(false);
  }

  return (
    <fieldset>
      <legend className="text-sm font-medium">
        Фото{" "}
        <span className="font-normal text-muted">
          (до {MAX_PHOTOS}, первое станет обложкой)
        </span>
      </legend>

      <ul className="mt-1 grid grid-cols-3 gap-2 sm:grid-cols-5">
        {photos.map((photo, index) => (
          <li
            key={photo.id}
            className="relative aspect-square overflow-hidden rounded-lg border border-line bg-page"
          >
            <input type="hidden" name="photoIds" value={photo.id} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photo.url}
              alt={`Фото ${index + 1}`}
              className="size-full object-cover"
            />
            {index === 0 && (
              <span className="absolute bottom-1 left-1 rounded bg-ink/80 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                Обложка
              </span>
            )}
            <button
              type="button"
              onClick={() =>
                setPhotos((current) =>
                  current.filter((item) => item.id !== photo.id),
                )
              }
              aria-label={`Убрать фото ${index + 1}`}
              className="absolute top-1 right-1 flex size-7 items-center justify-center rounded-full bg-ink/80 text-sm text-white"
            >
              ✕
            </button>
          </li>
        ))}

        {Array.from({ length: uploading }, (_, index) => (
          <li
            key={`uploading-${index}`}
            className="flex aspect-square animate-pulse items-center justify-center rounded-lg border border-line bg-page text-xs text-muted"
          >
            Загрузка…
          </li>
        ))}

        {free > 0 && (
          <li>
            <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-muted/60 bg-surface text-xs font-medium text-muted hover:border-brand hover:text-brand">
              <span aria-hidden className="text-2xl leading-none">
                +
              </span>
              Добавить
              <input
                ref={inputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/*"
                multiple
                className="sr-only"
                onChange={(event) => addFiles(event.target.files)}
              />
            </label>
          </li>
        )}
      </ul>

      {error && (
        <p role="alert" className="mt-1 text-sm text-red-700">
          {error}
        </p>
      )}
    </fieldset>
  );
}
