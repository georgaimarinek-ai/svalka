import Link from "next/link";
import { Suspense } from "react";
import { FeedFilters } from "@/components/FeedFilters";
import { ListingGrid, ListingGridSkeleton } from "@/components/ListingGrid";
import {
  feedHref,
  hasActiveFilters,
  parseFeedFilters,
  type RawSearchParams,
} from "@/lib/listings/filters";
import { getCurrentUser } from "@/lib/auth/session";
import { getFavoriteIds } from "@/lib/favorites/queries";
import { feedSorts, sortLabels } from "@/lib/listings/filters";
import { getFeed } from "@/lib/listings/queries";

export default function HomePage({ searchParams }: PageProps<"/">) {
  return (
    <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[260px_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-8 lg:gap-y-6">
      {/* На компьютере баннер низкий, в одну строку: место нужнее объявлениям. */}
      <section className="relative overflow-hidden rounded-2xl bg-brand p-6 text-white sm:p-9 lg:col-start-2 lg:row-start-1 lg:flex lg:items-center lg:gap-7 lg:px-9 lg:py-6 lg:pr-40">
        <h1 className="max-w-[16rem] text-[27px] leading-[1.12] font-semibold sm:max-w-lg sm:text-[40px] lg:max-w-none lg:shrink-0 lg:text-[30px] xl:text-[32px]">
          Вещам — <em>вторую жизнь</em>
        </h1>
        <p className="mt-2 max-w-[14rem] text-sm text-white/90 sm:max-w-sm sm:text-base lg:mt-0 lg:max-w-[20rem] lg:text-[15px] lg:leading-snug">
          Отдайте ненужное даром или продайте недорого. Бесплатно для всех.
        </p>
        <Link
          href="/listings/new"
          className="relative z-10 mt-4 inline-block rounded-full bg-page px-5 py-3 text-sm font-bold whitespace-nowrap text-ink hover:bg-white lg:mt-0 lg:ml-auto lg:hidden xl:inline-block"
        >
          Разместить объявление
        </Link>
        <span
          aria-hidden
          className="pointer-events-none absolute -right-3 -bottom-5 -rotate-6 text-[104px] leading-none select-none sm:right-8 sm:-bottom-6 sm:text-[160px] lg:right-4 lg:-bottom-5 lg:text-[104px]"
        >
          📦
        </span>
      </section>

      <Suspense
        fallback={
          <div className="lg:col-start-2 lg:row-start-2">
            <ListingGridSkeleton layout="sidebar" />
          </div>
        }
      >
        <Feed searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Feed({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const filters = parseFeedFilters(await searchParams);
  const [{ listings, hasMore }, user] = await Promise.all([
    getFeed(filters),
    getCurrentUser(),
  ]);
  const favoriteIds = user
    ? await getFavoriteIds(
        user.id,
        listings.map((listing) => listing.id),
      )
    : new Set<string>();
  const filtered = hasActiveFilters(filters);

  return (
    <>
      <FeedFilters
        filters={filters}
        className="lg:col-start-1 lg:row-span-2 lg:row-start-1"
      />
      <section
        aria-labelledby="feed-title"
        className="lg:col-start-2 lg:row-start-2"
      >
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <h2 id="feed-title" className="text-[21px] font-bold lg:text-2xl">
            {filtered ? "Найденные объявления" : "Свежие объявления"}
          </h2>
          <ul
            aria-label="Сортировка"
            className="ml-auto hidden gap-1.5 text-[13.5px] font-medium lg:flex"
          >
            {feedSorts.map((sort) => (
              <li key={sort}>
                <Link
                  href={feedHref(filters, { sort })}
                  aria-current={filters.sort === sort ? "true" : undefined}
                  className={`block rounded-full px-3.5 py-2 ${
                    filters.sort === sort
                      ? "bg-ink text-white"
                      : "bg-surface shadow-card hover:shadow-md"
                  }`}
                >
                  {sortLabels[sort]}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="mt-3 lg:mt-4">
          <ListingGrid
            layout="sidebar"
            favoriteIds={favoriteIds}
            listings={listings}
            emptyText={
              filtered
                ? "Ничего не нашлось. Попробуйте изменить запрос или убрать фильтры."
                : "Объявлений пока нет. Станьте первым!"
            }
          />
        </div>
        {(filters.page > 1 || hasMore) && (
          <nav
            aria-label="Страницы"
            className="mt-4 flex items-center justify-center gap-3 text-sm font-medium"
          >
            {filters.page > 1 && (
              <Link
                href={feedHref(filters, { page: filters.page - 1 })}
                className="rounded-full bg-surface px-5 py-2.5 shadow-card hover:shadow-md"
              >
                ← Назад
              </Link>
            )}
            <span className="text-muted">Страница {filters.page}</span>
            {hasMore && (
              <Link
                href={feedHref(filters, { page: filters.page + 1 })}
                className="rounded-full bg-surface px-5 py-2.5 shadow-card hover:shadow-md"
              >
                Дальше →
              </Link>
            )}
          </nav>
        )}
      </section>
    </>
  );
}
