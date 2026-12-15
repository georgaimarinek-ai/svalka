import { MAX_PHOTO_SIDE } from "./limits";

/**
 * Уменьшает фото и перекодирует в JPEG прямо в браузере.
 * Заодно удаляет EXIF: в нём бывают координаты места съёмки.
 */
export async function compressPhoto(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, {
    imageOrientation: "from-image",
  });
  try {
    const scale = Math.min(
      1,
      MAX_PHOTO_SIDE / Math.max(bitmap.width, bitmap.height),
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas недоступен");
    // Белый фон вместо прозрачности: JPEG её не поддерживает.
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) =>
          blob ? resolve(blob) : reject(new Error("Не удалось сжать фото")),
        "image/jpeg",
        0.82,
      );
    });
  } finally {
    bitmap.close();
  }
}
