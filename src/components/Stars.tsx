import { Icon } from "@/components/Icon";

/** Пять звёзд, закрашено столько, сколько в оценке. */
export function Stars({ rating, size = 15 }: { rating: number; size?: number }) {
  return (
    <span
      role="img"
      aria-label={`Оценка ${rating} из 5`}
      className="inline-flex gap-0.5 align-middle"
    >
      {[1, 2, 3, 4, 5].map((value) => (
        <Icon
          key={value}
          name="star"
          size={size}
          filled={value <= rating}
          className={value <= rating ? "text-[#e0a100]" : "text-line"}
        />
      ))}
    </span>
  );
}

const ratingFormatter = new Intl.NumberFormat("ru-RU", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

function reviewsWord(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return "отзыв";
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return "отзыва";
  return "отзывов";
}

/** Короткая строка рейтинга: «★ 4,8 · 12 отзывов» или «Нет отзывов». */
export function RatingLine({
  count,
  average,
}: {
  count: number;
  average: number | null;
}) {
  if (count === 0 || average === null) {
    return <span className="text-muted">Пока нет отзывов</span>;
  }
  return (
    <span className="inline-flex items-center gap-1">
      <Icon name="star" size={14} filled className="text-[#e0a100]" />
      <span className="font-semibold">{ratingFormatter.format(average)}</span>
      <span className="text-muted">
        · {count} {reviewsWord(count)}
      </span>
    </span>
  );
}
