"use client";

import { useState } from "react";
import { CityInput } from "@/components/CityInput";
import { PhotoPicker } from "@/components/PhotoPicker";
import { categories } from "@/lib/categories";
import {
  createListing,
  type ListingFormState,
} from "@/lib/listings/actions";
import {
  conditionLabels,
  listingConditions,
  type ListingType,
} from "@/lib/listings/types";
import { useFormAction } from "@/lib/useFormAction";

const inputClass =
  "mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-base font-normal outline-none focus:border-brand focus:ring-2 focus:ring-brand/20";

function FieldError({ errors }: { errors?: string[] }) {
  if (!errors?.length) return null;
  return (
    <p role="alert" className="mt-1 text-sm font-normal text-red-700">
      {errors[0]}
    </p>
  );
}

export function ListingForm() {
  const { state, formProps, pending } = useFormAction<ListingFormState>(
    createListing,
    {},
  );
  const values = state.values ?? {};
  const errors = state.fieldErrors ?? {};
  const [type, setType] = useState<ListingType>(
    values.type === "sale" ? "sale" : "free",
  );
  const [photosBusy, setPhotosBusy] = useState(false);

  return (
    <form {...formProps} className="flex flex-col gap-4" noValidate>
      <fieldset>
        <legend className="text-sm font-medium">Тип объявления</legend>
        <div className="mt-1 grid grid-cols-2 gap-2">
          {(
            [
              ["free", "Отдам даром"],
              ["sale", "Продам"],
            ] as const
          ).map(([value, label]) => (
            <label
              key={value}
              className={`cursor-pointer rounded-full border px-3 py-2.5 text-center text-sm font-semibold ${
                type === value
                  ? "border-brand bg-brand-soft text-brand-dark"
                  : "border-line bg-surface"
              }`}
            >
              <input
                type="radio"
                name="type"
                value={value}
                checked={type === value}
                onChange={() => setType(value)}
                className="sr-only"
              />
              {label}
            </label>
          ))}
        </div>
        <FieldError errors={errors.type} />
      </fieldset>

      {type === "sale" && (
        <label className="block text-sm font-medium">
          Цена, ₽
          <input
            name="price"
            type="text"
            inputMode="numeric"
            defaultValue={values.price}
            placeholder="Например, 500"
            className={inputClass}
          />
          <FieldError errors={errors.price} />
        </label>
      )}

      <div>
        <PhotoPicker onBusyChange={setPhotosBusy} />
        {errors.photoIds?.[0] && (
          <p role="alert" className="mt-1 text-sm text-red-700">
            {errors.photoIds[0]}
          </p>
        )}
      </div>

      <label className="block text-sm font-medium">
        Название
        <input
          name="title"
          type="text"
          maxLength={80}
          defaultValue={values.title}
          placeholder="Например, детский велосипед"
          className={inputClass}
        />
        <FieldError errors={errors.title} />
      </label>

      <label className="block text-sm font-medium">
        Категория
        <select
          name="categorySlug"
          defaultValue={values.categorySlug ?? ""}
          className={inputClass}
        >
          <option value="" disabled>
            Выберите категорию
          </option>
          {categories.map((category) => (
            <option key={category.slug} value={category.slug}>
              {category.name}
            </option>
          ))}
        </select>
        <FieldError errors={errors.categorySlug} />
      </label>

      <label className="block text-sm font-medium">
        Состояние
        <select
          name="condition"
          defaultValue={values.condition ?? ""}
          className={inputClass}
        >
          <option value="" disabled>
            Выберите состояние
          </option>
          {listingConditions.map((condition) => (
            <option key={condition} value={condition}>
              {conditionLabels[condition]}
            </option>
          ))}
        </select>
        <FieldError errors={errors.condition} />
      </label>

      <label className="block text-sm font-medium">
        Описание
        <textarea
          name="description"
          rows={5}
          maxLength={3000}
          defaultValue={values.description}
          placeholder="Что за вещь, в каком состоянии, как забрать"
          className={inputClass}
        />
        <FieldError errors={errors.description} />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          Город
          <CityInput
            name="city"
            defaultValue={values.city}
            placeholder="Начните вводить"
            className={inputClass}
          />
          <FieldError errors={errors.city} />
        </label>
        <label className="block text-sm font-medium">
          Район{" "}
          <span className="font-normal text-muted">(необязательно)</span>
          <input
            name="district"
            type="text"
            maxLength={60}
            defaultValue={values.district}
            className={inputClass}
          />
          <FieldError errors={errors.district} />
        </label>
      </div>

      {state.message && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {state.message}
        </p>
      )}

      <button
        type="submit"
        disabled={pending || photosBusy}
        className="rounded-full bg-brand px-5 py-3.5 text-base font-bold text-white hover:bg-brand-dark disabled:opacity-60"
      >
        {pending
          ? "Публикуем…"
          : photosBusy
            ? "Фото загружаются…"
            : "Опубликовать"}
      </button>
    </form>
  );
}
