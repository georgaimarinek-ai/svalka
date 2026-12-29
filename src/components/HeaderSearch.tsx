"use client";

import Form from "next/form";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Icon } from "@/components/Icon";

/** Фильтры ленты, которые поиск из шапки сохраняет, если мы уже на главной. */
const carried = ["category", "city", "free", "min", "max", "cond", "sort"];

/**
 * Поиск в шапке для широких экранов. На телефоне его нет: там поиск
 * стоит на главной странице под баннером.
 */
export function HeaderSearch() {
  return (
    <Suspense fallback={<SearchForm query="" hidden={[]} />}>
      <CurrentSearch />
    </Suspense>
  );
}

function CurrentSearch() {
  const pathname = usePathname();
  const params = useSearchParams();
  const onFeed = pathname === "/";
  const hidden = onFeed
    ? carried.flatMap((name) => {
        const value = params.get(name);
        return value ? [[name, value] as [string, string]] : [];
      })
    : [];
  const query = onFeed ? (params.get("q") ?? "") : "";
  return <SearchForm key={query} query={query} hidden={hidden} />;
}

function SearchForm({
  query,
  hidden,
}: {
  query: string;
  hidden: [string, string][];
}) {
  return (
    <Form
      action="/"
      role="search"
      className="hidden min-w-0 flex-1 items-center gap-2 rounded-full bg-surface py-1.5 pr-1.5 pl-5 shadow-card focus-within:ring-2 focus-within:ring-brand/30 lg:flex"
    >
      {hidden.map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <Icon name="search" size={19} className="shrink-0 text-muted" />
      <input
        type="search"
        name="q"
        defaultValue={query}
        maxLength={100}
        placeholder="Что ищете? Например, диван"
        aria-label="Поиск по объявлениям"
        className="min-w-0 flex-1 bg-transparent py-2 text-base outline-none placeholder:text-muted"
      />
      <button
        type="submit"
        className="shrink-0 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white hover:bg-ink/85"
      >
        Найти
      </button>
    </Form>
  );
}
