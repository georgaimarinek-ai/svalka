import Form from "next/form";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { categories } from "@/lib/categories";
import {
  feedHref,
  feedSorts,
  hasActiveFilters,
  sortLabels,
  type FeedFilters as Filters,
} from "@/lib/listings/filters";

const inputClass =
  "w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-base outline-none focus:border-brand focus:ring-2 focus:ring-brand/20";

const tileLinkClass =
  "group flex w-[76px] shrink-0 flex-col items-center gap-1.5 text-center text-[11.5px] leading-tight font-semibold";
const tileClass =
  "flex h-16 w-[76px] items-center justify-center rounded-[22px] text-3xl transition group-hover:-translate-y-0.5";
const activeTileClass = "ring-2 ring-brand ring-offset-2 ring-offset-page";

/** Поиск, категории и фильтры ленты. Работает без JavaScript: это GET-форма. */
export function FeedFilters({
  filters,
  cities,
}: {
  filters: Filters;
  cities: string[];
}) {
  const filtersOpen =
    Boolean(filters.city) ||
    filters.onlyFree ||
    filters.minPrice !== null ||
    filters.maxPrice !== null ||
    filters.sort !== "new";

  return (
    <div className="flex flex-col gap-3">
      <Form action="/" className="flex flex-col gap-3">
        {filters.category && (
          <input type="hidden" name="category" value={filters.category} />
        )}
        <div className="flex items-center gap-2 rounded-full bg-surface py-1.5 pr-1.5 pl-4 shadow-card focus-within:ring-2 focus-within:ring-brand/30">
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

        <details
          open={filtersOpen}
          className="rounded-xl bg-surface shadow-card"
        >
          <summary className="cursor-pointer px-5 py-3.5 text-sm font-semibold">
            Фильтры и сортировка
          </summary>
          <div className="grid gap-3 border-t border-line p-5 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block text-sm font-medium">
              Город
              <input
                type="text"
                name="city"
                list="feed-cities"
                defaultValue={filters.city}
                maxLength={60}
                placeholder="Любой"
                className={`mt-1 ${inputClass}`}
              />
              <datalist id="feed-cities">
                {cities.map((city) => (
                  <option key={city} value={city} />
                ))}
              </datalist>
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
            <label className="flex items-center gap-2 self-end py-2.5 text-sm font-medium">
              <input
                type="checkbox"
                name="free"
                value="1"
                defaultChecked={filters.onlyFree}
                className="size-5 accent-brand"
              />
              Только даром
            </label>
            <div className="flex items-center gap-3 sm:col-span-2 lg:col-span-4">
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
        </details>
      </Form>

      <nav aria-label="Категории">
        <ul className="-mx-4 flex gap-2.5 overflow-x-auto px-4 pt-1 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
          <li>
            <Link
              href={feedHref(filters, { category: "" })}
              aria-current={filters.category ? undefined : "true"}
              className={tileLinkClass}
            >
              <span
                className={`${tileClass} bg-surface font-display text-lg font-bold shadow-card ${
                  filters.category ? "" : activeTileClass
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
                  className={tileLinkClass}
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
