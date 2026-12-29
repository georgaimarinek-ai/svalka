"use client";

import { useRef, useState } from "react";

type Photo = { id: string; url: string };

const arrowClass =
  "absolute top-1/2 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full bg-surface/90 text-xl shadow-md hover:bg-surface disabled:opacity-0 lg:flex";

/**
 * Фото объявления. На телефоне листаются пальцем, как и раньше. На компьютере
 * добавляются стрелки и миниатюры: мышью ленту вбок не пролистать.
 */
export function Gallery({
  photos,
  title,
  tint,
}: {
  photos: Photo[];
  title: string;
  tint: string;
}) {
  const listRef = useRef<HTMLUListElement>(null);
  const [current, setCurrent] = useState(0);
  const many = photos.length > 1;

  function show(index: number) {
    const list = listRef.current;
    const slide = list?.children[index] as HTMLElement | undefined;
    if (!list || !slide) return;
    list.scrollTo({ left: slide.offsetLeft - list.offsetLeft, behavior: "smooth" });
  }

  function onScroll() {
    const list = listRef.current;
    if (!list) return;
    // Текущее фото: то, чей левый край ближе всего к левому краю ленты.
    let nearest = 0;
    let best = Infinity;
    Array.from(list.children).forEach((child, index) => {
      const offset = (child as HTMLElement).offsetLeft - list.offsetLeft;
      const distance = Math.abs(offset - list.scrollLeft);
      if (distance < best) {
        best = distance;
        nearest = index;
      }
    });
    setCurrent(nearest);
  }

  return (
    <div>
      <div className="relative">
        <ul
          ref={listRef}
          onScroll={onScroll}
          className="flex snap-x snap-mandatory gap-2 overflow-x-auto rounded-2xl [scrollbar-width:none]"
        >
          {photos.map((photo, index) => (
            <li
              key={photo.id}
              className="aspect-square w-full shrink-0 snap-center overflow-hidden rounded-2xl lg:aspect-[4/3]"
              style={{ background: tint }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.url}
                alt={`${title}, фото ${index + 1}`}
                loading={index === 0 ? "eager" : "lazy"}
                className="size-full object-contain"
              />
            </li>
          ))}
        </ul>
        {many && (
          <>
            <button
              type="button"
              aria-label="Предыдущее фото"
              disabled={current === 0}
              onClick={() => show(current - 1)}
              className={`${arrowClass} left-3`}
            >
              ←
            </button>
            <button
              type="button"
              aria-label="Следующее фото"
              disabled={current === photos.length - 1}
              onClick={() => show(current + 1)}
              className={`${arrowClass} right-3`}
            >
              →
            </button>
            <p
              aria-hidden
              className="absolute right-4 bottom-4 hidden rounded-full bg-ink/85 px-3 py-1 text-[13px] font-semibold text-white lg:block"
            >
              {current + 1} / {photos.length}
            </p>
          </>
        )}
      </div>
      {many && (
        <>
          <p className="mt-1.5 text-center text-xs text-muted lg:hidden">
            {photos.length} фото, листайте вбок
          </p>
          <ul className="mt-2.5 hidden flex-wrap gap-2.5 lg:flex">
            {photos.map((photo, index) => (
              <li key={photo.id}>
                <button
                  type="button"
                  aria-label={`Показать фото ${index + 1}`}
                  aria-current={index === current ? "true" : undefined}
                  onClick={() => show(index)}
                  className={`block size-[84px] overflow-hidden rounded-[18px] ${
                    index === current
                      ? "ring-2 ring-brand ring-offset-2 ring-offset-page"
                      : "opacity-80 hover:opacity-100"
                  }`}
                  style={{ background: tint }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo.url}
                    alt=""
                    loading="lazy"
                    className="size-full object-cover"
                  />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
