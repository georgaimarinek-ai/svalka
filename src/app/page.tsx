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
import { getFeed, getFeedCities } from "@/lib/listings/queries";

export default function HomePage({ searchParams }: PageProps<"/">) {
  return (
    <div className="flex flex-col gap-5">
      <section className="relative overflow-hidden rounded-2xl bg-brand p-6 text-white sm:p-9">
        <h1 className="max-w-[16rem] text-[27px] leading-[1.12] font-semibold sm:max-w-lg sm:text-[40px]">
          Вещам — <em>вторую жизнь</em>
        </h1>
        <p className="mt-2 max-w-[14rem] text-sm text-white/90 sm:max-w-sm sm:text-base">
          Отдайте ненужное даром или продайте недорого. Бесплатно для всех.
        </p>
        <Link
          href="/listings/new"
          className="relative z-10 mt-4 inline-block rounded-full bg-page px-5 py-3 text-sm font-bold text-ink hover:bg-white"
        >
          Разместить объявление
        </Link>
        <span
          aria-hidden
          className="pointer-events-none absolute -right-3 -bottom-5 -rotate-6 text-[104px] leading-none select-none sm:right-8 sm:-bottom-6 sm:text-[160px]"
        >
          📦
        </span>
      </section>

      <Suspense fallback={<ListingGridSkeleton />}>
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
  const [{ listings, hasMore }, cities] = await Promise.all([
    getFeed(filters),
    getFeedCities(),
  ]);
  const filtered = hasActiveFilters(filters);

  return (
    <>
      <FeedFilters filters={filters} cities={cities} />
      <section aria-labelledby="feed-title">
        <h2 id="feed-title" className="text-[21px] font-bold">
          {filtered ? "Найденные объявления" : "Свежие объявления"}
        </h2>
        <div className="mt-3">
          <ListingGrid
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
