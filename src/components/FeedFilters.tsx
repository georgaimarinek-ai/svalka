import Form from "next/form";
import Link from "next/link";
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

const chipClass =
  "flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-2 text-sm whitespace-nowrap";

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
        <div className="flex gap-2">
          <input
            type="search"
            name="q"
            defaultValue={filters.q}
            maxLength={100}
            placeholder="Что ищете? Например, диван"
            aria-label="Поиск по объявлениям"
            className={inputClass}
          />
          <button
            type="submit"
            className="shrink-0 rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark"
          >
            Найти
          </button>
        </div>

        <details
          open={filtersOpen}
          className="rounded-xl border border-line bg-surface"
        >
          <summary className="cursor-pointer px-4 py-3 text-sm font-medium">
            Фильтры и сортировка
          </summary>
          <div className="grid gap-3 border-t border-line p-4 sm:grid-cols-2 lg:grid-cols-4">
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
                className="rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark"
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
        <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          <li>
            <Link
              href={feedHref(filters, { category: "" })}
              aria-current={filters.category ? undefined : "true"}
              className={`${chipClass} ${
                filters.category
                  ? "border-line bg-surface"
                  : "border-brand bg-brand-soft font-semibold text-brand-dark"
              }`}
            >
              Все
            </Link>
          </li>
          {categories.map((category) => {
            const active = filters.category === category.slug;
            return (
              <li key={category.slug}>
                <Link
                  href={feedHref(filters, { category: category.slug })}
                  aria-current={active ? "true" : undefined}
                  className={`${chipClass} ${
                    active
                      ? "border-brand bg-brand-soft font-semibold text-brand-dark"
                      : "border-line bg-surface"
                  }`}
                >
                  <span aria-hidden>{category.icon}</span>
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
