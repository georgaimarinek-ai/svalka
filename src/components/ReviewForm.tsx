"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";
import { sendReview, type ReviewFormState } from "@/lib/reviews/actions";
import { MAX_REVIEW_LENGTH } from "@/lib/reviews/limits";
import { useFormAction } from "@/lib/useFormAction";

const ratingNames = ["Ужасно", "Плохо", "Нормально", "Хорошо", "Отлично"];

export function ReviewForm({
  conversationId,
  targetName,
}: {
  conversationId: string;
  targetName: string;
}) {
  const { state, formProps, pending } = useFormAction<ReviewFormState>(
    sendReview,
    {},
  );
  const [rating, setRating] = useState(0);

  return (
    <form {...formProps} className="flex flex-col gap-3">
      <input type="hidden" name="conversationId" value={conversationId} />
      <fieldset>
        <legend className="text-sm font-semibold">
          Как прошла сделка? Оцените пользователя {targetName}
        </legend>
        <div className="mt-2 flex items-center gap-1">
          {ratingNames.map((name, index) => {
            const value = index + 1;
            return (
              <label key={value} className="cursor-pointer" title={name}>
                <input
                  type="radio"
                  name="rating"
                  value={value}
                  required
                  checked={rating === value}
                  onChange={() => setRating(value)}
                  aria-label={`${value} из 5, ${name.toLowerCase()}`}
                  className="peer sr-only"
                />
                <span className="flex size-11 items-center justify-center rounded-full peer-focus-visible:ring-2 peer-focus-visible:ring-brand">
                  <Icon
                    name="star"
                    size={30}
                    filled={value <= rating}
                    className={value <= rating ? "text-[#e0a100]" : "text-line"}
                  />
                </span>
              </label>
            );
          })}
          {rating > 0 && (
            <span className="ml-1 text-sm text-muted">
              {ratingNames[rating - 1]}
            </span>
          )}
        </div>
      </fieldset>
      <textarea
        name="body"
        rows={2}
        maxLength={MAX_REVIEW_LENGTH}
        defaultValue={state.values?.body}
        placeholder="Пара слов о человеке, необязательно"
        aria-label="Текст отзыва"
        className="w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-base outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
      />
      {state.error && (
        <p role="alert" className="text-sm text-red-700">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="self-start rounded-full bg-brand px-5 py-3 text-sm font-bold text-white hover:bg-brand-dark disabled:opacity-60"
      >
        {pending ? "Подождите…" : "Оставить отзыв"}
      </button>
    </form>
  );
}
