import Form from "next/form";
import Link from "next/link";
import { CityInput } from "@/components/CityInput";
import { Icon } from "@/components/Icon";
import { categories } from "@/lib/categories";
import {
  feedHref,
  feedSorts,
  hasActiveFilters,
  sortLabels,
  type FeedFilters as Filters,
} from "@/lib/listings/filters";
import { conditionLabels, listingConditions } from "@/lib/listings/types";

const inputClass =
  "w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-base outline-none focus:border-brand focus:ring-2 focus:ring-brand/20";

// На телефоне категория — плитка с подписью снизу, на компьютере — строка списка.
const tileLinkClass =
  "group flex w-[76px] shrink-0 flex-col items-center gap-1.5 text-center text-[11.5px] leading-tight font-semibold lg:w-auto lg:flex-row lg:gap-2.5 lg:rounded-[14px] lg:px-2 lg:py-1.5 lg:text-left lg:text-[14.5px] lg:font-medium lg:hover:bg-page";
const activeLinkClass =
  "lg:bg-brand-soft lg:font-semibold lg:text-brand-dark lg:hover:bg-brand-soft";
const tileClass =
  "flex h-16 w-[76px] shrink-0 items-center justify-center rounded-[22px] text-3xl transition group-hover:-translate-y-0.5 lg:size-[34px] lg:rounded-[11px] lg:text-lg lg:group-hover:translate-y-0";
const activeTileClass =
  "ring-2 ring-brand ring-offset-2 ring-offset-page lg:ring-0 lg:ring-offset-0";

/**
 * Поиск, категории и фильтры ленты. Работает без JavaScript: это GET-форма.
 * На компьютере это боковая колонка: категории списком, фильтры всегда открыты,
 * а строка поиска уезжает в шапку.
 */
export function FeedFilters({
  filters,
  className = "",
}: {
  filters: Filters;
  className?: string;
}) {
  const filtersOpen =
    Boolean(filters.city) ||
    filters.onlyFree ||
    Boolean(filters.condition) ||
    filters.minPrice !== null ||
    filters.maxPrice !== null ||
    filters.sort !== "new";

  return (
    <div className={`flex flex-col gap-3 lg:gap-4 ${className}`}>
      <Form action="/" className="flex flex-col gap-3 lg:order-2">
        {filters.category && (
          <input type="hidden" name="category" value={filters.category} />
        )}
        {/* Скрытое на компьютере поле всё равно отправляется: запрос не теряется. */}
        <div className="flex items-center gap-2 rounded-full bg-surface py-1.5 pr-1.5 pl-4 shadow-card focus-within:ring-2 focus-within:ring-brand/30 lg:hidden">
          <Icon name="search" size={19} className="shrink-0 text-muted" />
          <input
            type="search"
            name="q"
            defaultValue={filters.q}
            maxLength={100}
            placeholder="Что ищете? Например, диван"
            aria-label="Поиск по объявлениям"
            className="min-w-0 flex-1 bg-transparent py-2 text-base outline-none placeholder:text-muted"
          />
          <button
            type="submit"
            className="shrink-0 rounded-full bg-ink px-4 py-2.5 text-sm font-semibold text-white hover:bg-ink/85"
          >
            Найти
          </button>
        </div>

        {/* Раскрытие без JavaScript: флажок без имени в адрес не попадает. */}
        <div className="rounded-xl bg-surface shadow-card">
          <input
            type="checkbox"
            id="feed-filters-toggle"
            defaultChecked={filtersOpen}
            className="peer sr-only"
          />
          <label
            htmlFor="feed-filters-toggle"
            className="flex cursor-pointer items-center justify-between rounded-xl px-5 py-3.5 text-sm font-semibold peer-checked:[&>span]:rotate-180 peer-focus-visible:ring-2 peer-focus-visible:ring-brand/40 lg:hidden"
          >
            Фильтры и сортировка
            <span aria-hidden className="text-muted transition">
              ▾
            </span>
          </label>
          <div className="hidden gap-3 border-t border-line p-5 peer-checked:grid sm:grid-cols-2 lg:grid lg:grid-cols-1 lg:border-t-0 lg:p-4">
            <label className="flex items-center gap-2 py-1 text-sm font-semibold sm:order-last sm:self-end sm:py-2.5 lg:order-none lg:py-1 lg:text-[14.5px]">
              <input
                type="checkbox"
                name="free"
                value="1"
                defaultChecked={filters.onlyFree}
                className="size-5 accent-free"
              />
              Только даром
            </label>
            <label className="block text-sm font-medium">
              Город
              <CityInput
                name="city"
                defaultValue={filters.city}
                placeholder="Любой"
                className={`mt-1 ${inputClass}`}
              />
            </label>
            <fieldset>
              <legend className="text-sm font-medium">Цена, ₽</legend>
              <div className="mt-1 flex items-center gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  name="min"
                  defaultValue={filters.minPrice ?? ""}
                  placeholder="от"
                  aria-label="Цена от"
                  className={inputClass}
                />
                <input
                  type="text"
                  inputMode="numeric"
                  name="max"
                  defaultValue={filters.maxPrice ?? ""}
                  placeholder="до"
                  aria-label="Цена до"
                  className={inputClass}
                />
              </div>
            </fieldset>
            <label className="block text-sm font-medium">
              Состояние
              <select
                name="cond"
                defaultValue={filters.condition}
                className={`mt-1 ${inputClass}`}
              >
                <option value="">Любое</option>
                {listingConditions.map((condition) => (
                  <option key={condition} value={condition}>
                    {conditionLabels[condition]}
                  </option>
                ))}
              </select>
            </label>
            {/* На компьютере сортировка стоит кнопками над лентой. */}
            <label className="block text-sm font-medium lg:hidden">
              Сортировка
              <select
                name="sort"
                defaultValue={filters.sort}
                className={`mt-1 ${inputClass}`}
              >
                {feedSorts.map((sort) => (
                  <option key={sort} value={sort}>
                    {sortLabels[sort]}
                  </option>
                ))}
              </select>
            </label>
            <div className="order-last flex items-center gap-3 sm:col-span-2 lg:col-span-1 lg:pt-1">
              <button
                type="submit"
                className="rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark"
              >
                Показать
              </button>
              {(hasActiveFilters(filters) || filters.sort !== "new") && (
                <Link href="/" className="text-sm font-medium text-brand">
                  Сбросить всё
                </Link>
              )}
            </div>
          </div>
        </div>
      </Form>

      <nav aria-label="Категории" className="lg:order-1">
        <ul className="-mx-4 flex gap-2.5 overflow-x-auto px-4 pt-1 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0 lg:flex-col lg:flex-nowrap lg:gap-0.5 lg:overflow-visible lg:rounded-xl lg:bg-surface lg:p-3.5 lg:shadow-card">
          <li>
            <Link
              href={feedHref(filters, { category: "" })}
              aria-current={filters.category ? undefined : "true"}
              className={`${tileLinkClass} ${filters.category ? "" : activeLinkClass}`}
            >
              <span
                className={`${tileClass} bg-surface font-display text-lg font-bold shadow-card lg:text-[13px] lg:shadow-none ${
                  filters.category ? "lg:bg-page" : activeTileClass
                }`}
              >
                Все
              </span>
              Все вещи
            </Link>
          </li>
          {categories.map((category) => {
            const active = filters.category === category.slug;
            return (
              <li key={category.slug}>
                <Link
                  href={feedHref(filters, { category: category.slug })}
                  aria-current={active ? "true" : undefined}
                  className={`${tileLinkClass} ${active ? activeLinkClass : ""}`}
                >
                  <span
                    aria-hidden
                    className={`${tileClass} ${active ? activeTileClass : ""}`}
                    style={{ background: category.tint }}
                  >
                    {category.icon}
                  </span>
                  {category.name}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
