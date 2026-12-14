import Link from "next/link";
import { ListingCard } from "@/components/ListingCard";
import { categories } from "@/lib/categories";
import { demoListings } from "@/lib/listings";

export default function HomePage() {
  return (
    <div className="flex flex-col gap-6">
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

      <section aria-labelledby="categories-title">
        <h2 id="categories-title" className="text-lg font-bold">
          Категории
        </h2>
        <ul className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          {categories.map((category) => (
            <li
              key={category.slug}
              className="flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-2 text-sm"
            >
              <span aria-hidden>{category.icon}</span>
              {category.name}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="feed-title">
        <h2 id="feed-title" className="text-lg font-bold">
          Свежие объявления
        </h2>
        <p className="mt-1 text-xs text-muted">
          Пока это примеры: настоящие объявления появятся на следующих шагах.
        </p>
        <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {demoListings.map((listing) => (
            <li key={listing.id}>
              <ListingCard listing={listing} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
