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
      <section className="rounded-xl bg-brand-soft p-5">
        <h1 className="text-2xl font-bold">
          Отдайте ненужное даром или продайте недорого
        </h1>
        <p className="mt-2 text-sm text-ink/80">
          Размещение объявлений бесплатное для всех.
        </p>
        <Link
          href="/listings/new"
          className="mt-4 inline-block rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark"
        >
          Разместить объявление
        </Link>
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
        <h2 id="feed-title" className="text-lg font-bold">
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
                className="rounded-lg border border-line bg-surface px-4 py-2.5 hover:border-brand"
              >
                ← Назад
              </Link>
            )}
            <span className="text-muted">Страница {filters.page}</span>
            {hasMore && (
              <Link
                href={feedHref(filters, { page: filters.page + 1 })}
                className="rounded-lg border border-line bg-surface px-4 py-2.5 hover:border-brand"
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
